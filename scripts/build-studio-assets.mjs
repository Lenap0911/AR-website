/**
 * Builds the images of the "studio" part of the home page (the panel after the eyes, see
 * .panel-hero-ink in src/routes/layout.css):
 *
 *   portrait-<w>.webp  Aileen at work, cropped to her, toned into the site's warm dark-to-bone
 *                      range (damped, so it sits with the graphics instead of shouting), with
 *                      soft edges that dissolve into the page
 *   glow-1920.webp     the ink-arrival map (scripts/build-ink-intro.mjs) turned inside out: a
 *                      smoke that glows out of the dark from graphic 1's dense ink patch, in the
 *                      colours of scripts/lib/glow-palette.mjs (lights the ink's own strokes)
 *
 * The light at her hands is scripts/build-magic-light.mjs.
 *
 *   node scripts/build-studio-assets.mjs   -> static/images/graphics/studio/
 */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { clamp01, colourField, mix, smooth } from './lib/glow-palette.mjs';

const OUT_DIR = 'static/images/graphics/studio';

/** the original photo; kept out of static/ so the 12 MB file is never published */
const PORTRAIT_SRC = 'references/IMG_1358.PNG';
/** the part of the 3024 x 4032 photo with her in it (she stands on the right, at the table) */
const PORTRAIT_CROP = { left: 1100, top: 0, width: 1924, height: 4032 };
const PORTRAIT_HEIGHTS = [900, 1600];
/** duotone ends: the page's ground (so the edges melt into it) and a damped bone */
const TONE_DARK = [16, 14, 11];
const TONE_LIGHT = [214, 205, 188];
/** 0..1: lower = flatter, quieter photo */
const TONE_CONTRAST = 0.85;

const ARRIVAL_SRC = 'static/images/graphics/intro/ink-arrival.png';
const GLOW_SIZE = { width: 1920, height: 1080 };
/**
 * < 1 stretches the faint outer part of the smoke, so the colour band is wide and soft instead
 * of a thin ring where the map drops off steeply
 */
const GLOW_SPREAD = 0.55;
/** blur of the arrival map before colouring, in px at 1920 wide: softens it into haze */
const GLOW_BLUR = 26;

async function buildGlow() {
	const { width, height } = GLOW_SIZE;
	// upscale the arrival map smoothly; a little blur hides its grid
	const map = await sharp(ARRIVAL_SRC)
		.greyscale()
		.resize(width, height, { kernel: 'lanczos3' })
		.blur(GLOW_BLUR)
		.raw()
		.toBuffer();
	const field = Buffer.alloc(width * height);
	for (let i = 0; i < width * height; i++) {
		field[i] = Math.round(255 * (1 - map[i] / 255) ** GLOW_SPREAD);
	}
	const out = colourField(field);
	const info = await sharp(out, { raw: { width, height, channels: 4 } })
		.webp({ quality: 82, alphaQuality: 85 })
		.toFile(path.join(OUT_DIR, 'glow-1920.webp'));
	console.log(`glow: ${(info.size / 1024) | 0} KB`);
}

/** where the photo stays solid: an off-centre ellipse, in 0..1 of the crop */
const PORTRAIT_FOCUS = { x: 0.58, y: 0.36, rx: 0.56, ry: 0.66 };
/**
 * each crop edge fades to nothing over this share of the photo, so she melts into the page on
 * every side. The top and right stay narrower: her hair and face are close to them.
 */
const PORTRAIT_BORDER = { top: 0.13, right: 0.24, bottom: 0.26, left: 0.26 };
/** how much the smoke noise wobbles the border fade, so the edges are not a straight frame */
const BORDER_WOBBLE = 0.9;

/** Greyscale fractal noise the size of the photo, to fray its edges like smoke. */
async function smokeNoise(width, height) {
	const svg = `
		<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
			<filter id="n" x="0" y="0" width="100%" height="100%">
				<feTurbulence type="fractalNoise" baseFrequency="0.0035" numOctaves="3" seed="11"/>
				<feColorMatrix type="saturate" values="0"/>
			</filter>
			<rect width="100%" height="100%" filter="url(#n)"/>
		</svg>`;
	return sharp(Buffer.from(svg)).greyscale().raw().toBuffer();
}

/** Alpha 0..255 per pixel: solid in the focus, dissolving into smoke towards the edges. */
async function smokeMask(width, height) {
	const noise = await smokeNoise(width, height);
	const mask = Buffer.alloc(width * height);
	const f = PORTRAIT_FOCUS;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			// right of the focus nothing frays: that is her side of the photo
			const dx = Math.min(0, x / width - f.x) / f.rx;
			// above the focus only the sides fray: the top keeps her hair
			const dy = Math.max(0, y / height - f.y) / f.ry;
			const d = Math.sqrt(dx * dx + dy * dy); // 1 = the ellipse edge
			const n = noise[y * width + x] / 255 - 0.5; // -0.5..0.5
			const edge = clamp01((1.1 - d + n * 0.6) / 0.7);
			const u = x / width;
			const v = y / height;
			const border = clamp01(
				Math.min(
					v / PORTRAIT_BORDER.top,
					(1 - u) / PORTRAIT_BORDER.right,
					(1 - v) / PORTRAIT_BORDER.bottom,
					u / PORTRAIT_BORDER.left
				) *
					(1 + n * BORDER_WOBBLE)
			);
			mask[y * width + x] = Math.round(smooth(edge) * smooth(border) * 255);
		}
	}
	return mask;
}

async function buildPortrait() {
	const graded = await sharp(PORTRAIT_SRC)
		.rotate() // respect the phone's orientation flag
		.extract(PORTRAIT_CROP)
		.greyscale()
		.linear(TONE_CONTRAST, (1 - TONE_CONTRAST) * 128)
		.raw()
		.toBuffer({ resolveWithObject: true });
	const { width, height } = graded.info;
	const toned = Buffer.alloc(width * height * 3);
	for (let i = 0; i < width * height; i++) {
		const t = graded.data[i * graded.info.channels] / 255;
		for (let k = 0; k < 3; k++) toned[i * 3 + k] = Math.round(mix(TONE_DARK[k], TONE_LIGHT[k], t));
	}
	const mask = await smokeMask(width, height);
	const rgba = Buffer.alloc(width * height * 4);
	for (let i = 0; i < width * height; i++) {
		rgba[i * 4] = toned[i * 3];
		rgba[i * 4 + 1] = toned[i * 3 + 1];
		rgba[i * 4 + 2] = toned[i * 3 + 2];
		rgba[i * 4 + 3] = mask[i];
	}
	const feathered = await sharp(rgba, { raw: { width, height, channels: 4 } }).png().toBuffer();
	for (const h of PORTRAIT_HEIGHTS) {
		const info = await sharp(feathered)
			.resize({ height: h })
			.webp({ quality: 80, alphaQuality: 85 })
			.toFile(path.join(OUT_DIR, `portrait-${h}.webp`));
		console.log(`portrait @${h}px: ${info.width}x${info.height}, ${(info.size / 1024) | 0} KB`);
	}
}

await mkdir(OUT_DIR, { recursive: true });
await buildGlow();
await buildPortrait();
