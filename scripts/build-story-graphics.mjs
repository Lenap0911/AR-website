/**
 * Web images for the two story graphics Aileen added in December 2026:
 *
 * - "Home page graphic": dark ink on a transparent artboard, between graphic 2 and the studio
 *   (see .home-ink in src/routes/layout.css). Rendered as-is at two widths.
 * - "Gallery graphic": black walking figures on a white sheet. On the dark site the sheet has to
 *   go: the figures become light (the studio's bone tone) on transparent, cropped tight to the
 *   group, so they can walk up from Aileen's portrait towards the gallery (see .gallery-walkers).
 *
 * The walkers are then split into one image per figure (walker-1..5.webp, back of the line
 * first), each in its original shape, so the page can stand them along a path and bring them in
 * one by one with the scroll (src/lib/components/GalleryWalkers.svelte). Their sizes and where
 * their feet are go to src/lib/components/walkers.generated.json.
 *
 *   node scripts/build-story-graphics.mjs   -> static/images/graphics/story/*.webp
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const SRC_DIR = 'static/images/graphics';
const OUT_DIR = 'static/images/graphics/story';
const HOME_SRC = path.join(SRC_DIR, 'Home page graphic 01 Artboard 1.svg');
const WALKERS_SRC = path.join(SRC_DIR, 'Gallery graphic 01 Artboard 1.svg');
const HOME_WIDTHS = [1920, 2880];

/** how wide the walkers are rendered before cropping (artboard is 1920 wide) */
const WALKERS_RENDER_WIDTH = 2400;
/** the figures' colour on the dark page: the same bone as the toned portrait */
const WALKER_TONE = [214, 205, 188];
/** darkness below this (0..255) counts as paper; above it fades in to full ink */
const PAPER = 24;
const INK = 170;
/** empty margin kept around the cropped group, in px */
const CROP_PAD = 24;

/**
 * The five figures, back of the line first: a few points (in walkers.webp pixels) on each one's
 * parts. Every separate shape of ink goes to the figure with the nearest point, so loose bits
 * (a raised arm, a head, a foot) stay with their owner.
 */
const FIGURE_SEEDS = [
	[[233, 456], [89, 419], [305, 235], [354, 50], [327, 185]],
	[[477, 480], [524, 246], [304, 674], [442, 526]],
	[[730, 395], [655, 597]],
	[[902, 396]],
	[[1026, 422]]
];
/** pixels at least this opaque (0..255) make up the shapes; fainter edge pixels join their neighbour */
const SOLID = 40;
/** gap (px) bridged when tracing a shape, so a stroke broken by a hair stays one piece */
const BRIDGE = 3;
const FIGURE_PAD = 6;
const MANIFEST = 'src/lib/components/walkers.generated.json';

/** Rasterise an artboard SVG at `width` pixels across. */
const render = (file, width) =>
	sharp(file, { density: Math.ceil((72 * width) / 1920), unlimited: true, limitInputPixels: false })
		.resize({ width });

async function buildHome() {
	for (const width of HOME_WIDTHS) {
		const out = path.join(OUT_DIR, `home-ink-${width}.webp`);
		const info = await render(HOME_SRC, width).webp({ quality: 80, alphaQuality: 90 }).toFile(out);
		console.log(`home ink @${width}: ${(info.size / 1024) | 0} KB`);
	}
}

/** Black-on-white figures -> light figures on transparent: alpha follows how dark the ink is. */
async function buildWalkers() {
	const { data, info } = await render(WALKERS_SRC, WALKERS_RENDER_WIDTH)
		.flatten({ background: '#ffffff' })
		.greyscale()
		.raw()
		.toBuffer({ resolveWithObject: true });
	const { width, height } = info;
	const rgba = Buffer.alloc(width * height * 4);
	for (let i = 0; i < width * height; i++) {
		const darkness = 255 - data[i];
		const alpha = Math.max(0, Math.min(1, (darkness - PAPER) / (INK - PAPER)));
		rgba[i * 4] = WALKER_TONE[0];
		rgba[i * 4 + 1] = WALKER_TONE[1];
		rgba[i * 4 + 2] = WALKER_TONE[2];
		rgba[i * 4 + 3] = Math.round(alpha * 255);
	}
	const trimmed = await sharp(rgba, { raw: { width, height, channels: 4 } })
		.trim({ threshold: 1 })
		.png()
		.toBuffer({ resolveWithObject: true });
	const out = path.join(OUT_DIR, 'walkers.webp');
	const padded = sharp(trimmed.data)
		.extend({
			top: CROP_PAD,
			bottom: CROP_PAD,
			left: CROP_PAD,
			right: CROP_PAD,
			background: { r: 0, g: 0, b: 0, alpha: 0 }
		});
	const group = await padded.clone().raw().toBuffer({ resolveWithObject: true });
	const result = await padded.webp({ quality: 82, alphaQuality: 90 }).toFile(out);
	console.log(`walkers: ${result.width}x${result.height}, ${(result.size / 1024) | 0} KB`);
	await splitWalkers(group.data, group.info.width, group.info.height);
}

/** Label every separate shape (flood fill over solid pixels, bridging hair-thin gaps). */
function traceShapes(alphaAt, width, height) {
	const label = new Int32Array(width * height);
	const shapes = [];
	for (let start = 0; start < width * height; start++) {
		if (alphaAt(start) <= SOLID || label[start]) continue;
		const id = shapes.length + 1;
		const shape = { id, sumX: 0, sumY: 0, count: 0 };
		const stack = [start];
		label[start] = id;
		while (stack.length) {
			const p = stack.pop();
			const x = p % width;
			const y = (p - x) / width;
			shape.sumX += x;
			shape.sumY += y;
			shape.count++;
			for (let dy = -BRIDGE; dy <= BRIDGE; dy++) {
				for (let dx = -BRIDGE; dx <= BRIDGE; dx++) {
					const nx = x + dx;
					const ny = y + dy;
					if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
					const q = ny * width + nx;
					if (alphaAt(q) > SOLID && !label[q]) {
						label[q] = id;
						stack.push(q);
					}
				}
			}
		}
		shapes.push(shape);
	}
	return { label, shapes };
}

/** Which figure a shape belongs to: the one with a seed point nearest to the shape's middle. */
function ownerOf(shape) {
	const cx = shape.sumX / shape.count;
	const cy = shape.sumY / shape.count;
	let best = 0;
	let bestDist = Infinity;
	FIGURE_SEEDS.forEach((seeds, figure) => {
		for (const [sx, sy] of seeds) {
			const dist = (sx - cx) ** 2 + (sy - cy) ** 2;
			if (dist < bestDist) {
				bestDist = dist;
				best = figure;
			}
		}
	});
	return best;
}

/** Write one image per figure, cropped to it, plus where its feet are (lowest ink, its middle). */
async function splitWalkers(rgba, width, height) {
	const alphaAt = (i) => rgba[i * 4 + 3];
	const { label, shapes } = traceShapes(alphaAt, width, height);
	const owner = shapes.map(ownerOf);
	// faint edge pixels take the figure of a solid neighbour
	const figureAt = (i) => {
		if (label[i]) return owner[label[i] - 1];
		const x = i % width;
		const y = (i - x) / width;
		for (let r = 1; r <= BRIDGE + 1; r++) {
			for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, -r], [r, -r], [-r, r]]) {
				const nx = x + dx;
				const ny = y + dy;
				if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
				const q = ny * width + nx;
				if (label[q]) return owner[label[q] - 1];
			}
		}
		return -1;
	};

	const manifest = [];
	for (let figure = 0; figure < FIGURE_SEEDS.length; figure++) {
		const own = Buffer.alloc(rgba.length);
		let minX = width;
		let maxX = 0;
		let minY = height;
		let maxY = 0;
		for (let i = 0; i < width * height; i++) {
			if (!alphaAt(i) || figureAt(i) !== figure) continue;
			rgba.copy(own, i * 4, i * 4, i * 4 + 4);
			const x = i % width;
			const y = (i - x) / width;
			minX = Math.min(minX, x);
			maxX = Math.max(maxX, x);
			minY = Math.min(minY, y);
			maxY = Math.max(maxY, y);
		}
		const left = Math.max(0, minX - FIGURE_PAD);
		const top = Math.max(0, minY - FIGURE_PAD);
		const cropW = Math.min(width, maxX + FIGURE_PAD + 1) - left;
		const cropH = Math.min(height, maxY + FIGURE_PAD + 1) - top;
		const file = `walker-${figure + 1}.webp`;
		const info = await sharp(own, { raw: { width, height, channels: 4 } })
			.extract({ left, top, width: cropW, height: cropH })
			.webp({ quality: 82, alphaQuality: 90 })
			.toFile(path.join(OUT_DIR, file));
		manifest.push({
			src: `/images/graphics/story/${file}`,
			width: cropW,
			height: cropH,
			// the feet: horizontally the figure's middle, vertically its lowest ink (fraction of the image)
			feetX: 0.5,
			feetY: (maxY - top) / cropH
		});
		console.log(`walker ${figure + 1}: ${cropW}x${cropH}, ${(info.size / 1024) | 0} KB`);
	}
	await writeFile(MANIFEST, `${JSON.stringify(manifest, null, '\t')}\n`);
}

try {
	await mkdir(OUT_DIR, { recursive: true });
	await buildHome();
	await buildWalkers();
} catch (error) {
	console.error('build-story-graphics failed:', error instanceof Error ? error.message : error);
	process.exit(1);
}
