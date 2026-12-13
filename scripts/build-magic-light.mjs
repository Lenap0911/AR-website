/**
 * Builds the light that rises from Aileen's hands in the studio part of the home page
 * (.studio-magic in src/routes/layout.css), as if she were working magic.
 *
 * A plume of light: bright at her hands, curling up and out in uneven tendrils, reaching far
 * over the ink and the text on one side and past her on the other, with only a short soft fade
 * below (so the bottom of the screen can never cut it off). The shape comes from noise:
 * a warped, lopsided falloff around the core, threaded with wisps. Coloured with the shared
 * glow palette (scripts/lib/glow-palette.mjs).
 *
 *   node scripts/build-magic-light.mjs   -> static/images/graphics/studio/magic.webp
 *
 * The image is made for a CSS box of 1.7 x 0.95 stage heights; see .studio-magic.
 */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { clamp01, colourField, smooth } from './lib/glow-palette.mjs';

const OUT = 'static/images/graphics/studio/magic.webp';
const SIZE = { width: 1700, height: 950 };
/** the field is worked out at this share of SIZE, then smoothly upscaled (it is all soft) */
const WORK_SCALE = 0.5;

/** where her hands are, as a share of the image (x from the left, y from the top) */
const CORE = { x: 0.42, y: 0.8 };
/** how far the light reaches from the core, in image heights: far up and out, a little down */
const REACH = { left: 0.75, right: 0.95, up: 0.72, down: 0.17 };
/** how much the reach varies by direction (0 = an even oval): the lopsided lobes */
const LOBES = 0.45;
/** how far the noise bends the shape, in image heights: the curls */
const WARP = 0.22;
/** the bright glow right at her hands, in reach units (1 = the whole light) */
const CORE_SIZE = 0.3;
/** the tendrils: their size (lower = longer curves), sharpness, and brightness */
const TENDRIL_SCALE = 2.4;
const TENDRIL_SHARPNESS = 7;
const TENDRIL_STRENGTH = 0.85;
/** a faint haze around everything, so the tendrils float in light rather than on black */
const HAZE = 0.15;
/** everything fades out within this share of the image's border */
const BORDER = 0.05;
const SEED = 7;

/** Repeatable pseudo-random 0..1 for a lattice point. */
function hash(x, y) {
	const s = Math.sin(x * 127.1 + y * 311.7 + SEED * 74.7) * 43758.5453;
	return s - Math.floor(s);
}

/** Smooth value noise, 0..1. */
function noise(x, y) {
	const ix = Math.floor(x);
	const iy = Math.floor(y);
	const fx = smooth(x - ix);
	const fy = smooth(y - iy);
	const top = hash(ix, iy) + (hash(ix + 1, iy) - hash(ix, iy)) * fx;
	const bottom = hash(ix, iy + 1) + (hash(ix + 1, iy + 1) - hash(ix, iy + 1)) * fx;
	return top + (bottom - top) * fy;
}

/** Fractal noise (four octaves), 0..1. */
function fbm(x, y) {
	let sum = 0;
	let amp = 0.5;
	let freq = 1;
	for (let o = 0; o < 4; o++) {
		sum += amp * noise(x * freq, y * freq);
		freq *= 2;
		amp *= 0.5;
	}
	return sum / 0.9375;
}

/** Closeness to the light's source at (u, v), 0..1, for a w-by-h image. */
function closeness(u, v, aspect) {
	// work in image heights, so the noise is not stretched
	const x = u * aspect;
	const y = v;
	const px = x + (fbm(x * 1.7 + 3.1, y * 1.7 + 1.7) - 0.5) * 2 * WARP;
	const py = y + (fbm(x * 1.7 + 8.3, y * 1.7 + 4.9) - 0.5) * 2 * WARP;
	const dx = px - CORE.x * aspect;
	const dy = py - CORE.y;
	const angle = Math.atan2(dy, dx);
	const lobe = 1 + LOBES * (fbm(Math.cos(angle) * 1.3 + 5, Math.sin(angle) * 1.3 + 9) - 0.5) * 2;
	const rx = dx < 0 ? REACH.left : REACH.right;
	const ry = dy < 0 ? REACH.up : REACH.down;
	const d = Math.sqrt((dx / rx) ** 2 + (dy / ry) ** 2) / lobe;
	const reach = smooth(clamp01(1 - d)); // 1 at the core, 0 at the light's edge
	const core = smooth(clamp01(1 - d / CORE_SIZE)) ** 1.5;
	// ridged noise: thin bright lines where the noise crosses its middle, bent by the warp
	const ridge = 1 - Math.abs(2 * fbm(px * TENDRIL_SCALE + 11, py * TENDRIL_SCALE + 2) - 1);
	const tendrils = ridge ** TENDRIL_SHARPNESS * reach ** 0.7 * TENDRIL_STRENGTH;
	const light = Math.max(core, tendrils, reach ** 2 * HAZE);
	const border = smooth(clamp01(Math.min(u, 1 - u, v, 1 - v) / BORDER));
	return clamp01(light) * border;
}

async function main() {
	const w = Math.round(SIZE.width * WORK_SCALE);
	const h = Math.round(SIZE.height * WORK_SCALE);
	const aspect = w / h;
	const field = Buffer.alloc(w * h);
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) field[y * w + x] = Math.round(255 * closeness(x / w, y / h, aspect));
	}
	const big = await sharp(field, { raw: { width: w, height: h, channels: 1 } })
		.resize(SIZE.width, SIZE.height, { kernel: 'lanczos3' })
		.blur(4)
		.extractChannel(0)
		.raw()
		.toBuffer();
	await mkdir(path.dirname(OUT), { recursive: true });
	const info = await sharp(colourField(big), {
		raw: { width: SIZE.width, height: SIZE.height, channels: 4 }
	})
		.webp({ quality: 82, alphaQuality: 85 })
		.toFile(OUT);
	console.log(`magic light ${info.width}x${info.height}: ${(info.size / 1024) | 0} KB -> ${OUT}`);
}

await main();
