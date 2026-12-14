/**
 * Web images for the two story graphics Aileen added in December 2026:
 *
 * - "Home page graphic": dark ink on a transparent artboard, between graphic 2 and the studio
 *   (see .home-ink in src/routes/layout.css). Rendered as-is at two widths.
 * - "Gallery graphic": black walking figures on a white sheet. On the dark site the sheet has to
 *   go: the figures become light (the studio's bone tone) on transparent, cropped tight to the
 *   group, so they can walk up from Aileen's portrait towards the gallery (see .gallery-walkers).
 *
 *   node scripts/build-story-graphics.mjs   -> static/images/graphics/story/*.webp
 */
import { mkdir } from 'node:fs/promises';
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
	const result = await sharp(trimmed.data)
		.extend({
			top: CROP_PAD,
			bottom: CROP_PAD,
			left: CROP_PAD,
			right: CROP_PAD,
			background: { r: 0, g: 0, b: 0, alpha: 0 }
		})
		.webp({ quality: 82, alphaQuality: 90 })
		.toFile(out);
	console.log(`walkers: ${result.width}x${result.height}, ${(result.size / 1024) | 0} KB`);
}

try {
	await mkdir(OUT_DIR, { recursive: true });
	await buildHome();
	await buildWalkers();
} catch (error) {
	console.error('build-story-graphics failed:', error instanceof Error ? error.message : error);
	process.exit(1);
}
