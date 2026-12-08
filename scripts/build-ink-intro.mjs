/**
 * Builds the "growing ink" map for graphic 1 in the home page intro (src/lib/components/InkGrow.svelte).
 *
 * The ink spreads out from one dense patch the way ink bleeds: fast along connected strokes,
 * slower across bare paper. That is a shortest-path "arrival time" over the image (Dijkstra,
 * cheap through ink, dear through gaps). The times are evened out so the same amount of ink
 * arrives every moment, and saved as a small greyscale map: black arrives first, white last.
 * The page draws graphic 1 wherever the growth has arrived, smoothly, on the graphics card.
 *
 *   node scripts/build-ink-intro.mjs   -> static/images/graphics/intro/ink-arrival.png
 */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const SRC = 'static/images/GRAPHIC1 01 Artboard 1.svg';
const OUT_DIR = 'static/images/graphics/intro';
const WIDTH = 1920;
const HEIGHT = 1080;

/** where the ink starts: the dense patch that shows at the right edge of the opening screen */
const ORIGIN = { x: 170, y: 730 };
/** the arrival map is worked out at 1/STEP size (plenty for a soft growing edge) */
const STEP = 2;
/** cost of a move through ink vs bare paper: higher = ink races along its strokes */
const COST_INK = 1;
const COST_GAP = 4;
/**
 * Only the left part of graphic 1 is on screen while the intro plays (the rest is further along
 * the sideways story). The growth is evened out over that part, so what can be seen grows for
 * the whole intro; ink further right is reached by the end and is all there when scrolled to.
 */
const ON_SCREEN_MAX_X = 680;

/** Arrival time of the growth at every cell of a w x h ink grid (Dial's bucket queue). */
function arrivalTimes(ink, w, h, origin) {
	const time = new Float64Array(w * h).fill(Infinity);
	const buckets = [];
	const push = (i, t) => {
		(buckets[t] ??= []).push(i);
	};
	const start = origin.y * w + origin.x;
	time[start] = 0;
	push(start, 0);
	// 8 neighbours; straight moves cost 5, diagonal 7 (~5 * sqrt 2), times the ink/gap factor
	const moves = [
		[1, 0, 5], [-1, 0, 5], [0, 1, 5], [0, -1, 5],
		[1, 1, 7], [1, -1, 7], [-1, 1, 7], [-1, -1, 7]
	];
	for (let t = 0; t < buckets.length; t++) {
		const bucket = buckets[t];
		if (!bucket) continue;
		for (const i of bucket) {
			if (time[i] !== t) continue; // already reached sooner
			const x = i % w;
			const y = (i - x) / w;
			for (const [dx, dy, step] of moves) {
				const nx = x + dx;
				const ny = y + dy;
				if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
				const j = ny * w + nx;
				const next = t + step * (ink[j] ? COST_INK : COST_GAP);
				if (next < time[j]) {
					time[j] = next;
					push(j, next);
				}
			}
		}
		buckets[t] = undefined;
	}
	return time;
}

/** Share (0..1) of the sorted ink times that are below `t`: evens the growth out over time. */
function shareBefore(sortedInkTimes, t) {
	let lo = 0;
	let hi = sortedInkTimes.length;
	while (lo < hi) {
		const mid = (lo + hi) >> 1;
		if (sortedInkTimes[mid] < t) lo = mid + 1;
		else hi = mid;
	}
	return lo / sortedInkTimes.length;
}

async function main() {
	await mkdir(OUT_DIR, { recursive: true });
	const full = await sharp(SRC, { density: 72 * (WIDTH / 1920) })
		.resize({ width: WIDTH })
		.ensureAlpha()
		.raw()
		.toBuffer({ resolveWithObject: true });
	if (full.info.width !== WIDTH || full.info.height !== HEIGHT) {
		throw new Error(`${SRC}: expected ${WIDTH}x${HEIGHT}, got ${full.info.width}x${full.info.height}`);
	}

	// ink grid at 1/STEP size: a cell is ink if its pixel is mostly opaque
	const w = WIDTH / STEP;
	const h = HEIGHT / STEP;
	const ink = new Uint8Array(w * h);
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			ink[y * w + x] = full.data[((y * STEP) * WIDTH + x * STEP) * 4 + 3] > 128 ? 1 : 0;
		}
	}
	const origin = { x: Math.round(ORIGIN.x / STEP), y: Math.round(ORIGIN.y / STEP) };
	const time = arrivalTimes(ink, w, h, origin);
	const onScreen = (i) => (i % w) * STEP < ON_SCREEN_MAX_X;
	const inkTimes = Float64Array.from(time.filter((_, i) => ink[i] && onScreen(i))).sort();

	const map = Buffer.alloc(w * h);
	for (let i = 0; i < w * h; i++) map[i] = Math.round(255 * shareBefore(inkTimes, time[i]));
	const out = path.join(OUT_DIR, 'ink-arrival.png');
	const info = await sharp(map, { raw: { width: w, height: h, channels: 1 } })
		.png({ compressionLevel: 9 })
		.toFile(out);
	console.log(`ink arrival map ${w}x${h}: ${(info.size / 1024) | 0} KB -> ${out}`);
}

await main();
