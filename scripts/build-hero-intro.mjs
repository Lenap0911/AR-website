/**
 * Builds the layers for the home page intro from graphic 2 (see .hero-art in src/routes/layout.css).
 *
 * The SVG is an Illustrator image trace: ~28k flat grey paths, stacked light to dark, so drawing
 * them in file order fills the figure in from its torn outline towards the middle (that is the
 * "filling up" a viewer shows while it slowly draws the file). This script renders:
 *
 *   eyes.webp      just the two eyes, as soft islands on transparency (high-res: it is shown zoomed)
 *   build-<k>.webp the figure drawn up to BUILD_STEPS[k] of its paths, on transparency; the
 *                  last one is the whole figure, and stays on screen after the intro
 *
 * Every layer covers the full 1920x1080 artboard, so they line up with graphic-2-*.{avif,webp}.
 *
 *   node scripts/build-hero-intro.mjs   -> static/images/graphics/intro/
 */
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const SRC = 'static/images/GRAPHIC2 01 Artboard 1.svg';
const OUT_DIR = 'static/images/graphics/intro';
const ARTBOARD = { width: 1920, height: 1080 };

/** share of the paths drawn in each build-up frame; the last is the finished figure */
const BUILD_STEPS = [0.12, 0.3, 0.5, 0.7, 0.88, 1];
const BUILD_WIDTH = 1920;
/** the finished figure stays on screen, so it gets more pixels for sharp (hi-dpi) screens */
const FINAL_WIDTH = 2880;

/** the two eyes on the face, in artboard pixels; `r` is where the soft edge has faded out */
const EYES = [
	{ x: 930, y: 344, r: 34 }, // the small mark in the middle of the face
	{ x: 1080, y: 330, r: 34 } // the eye inside the dark oval
];
const EYES_SCALE = 2; // rendered at 2x: the intro opens zoomed in on them

const options = (scale) => ({
	density: 72 * scale,
	unlimited: true,
	limitInputPixels: false
});

/** Splits the export into the part before the first path and the paths themselves. */
function splitPaths(svg) {
	const start = svg.indexOf('<path');
	const paths = svg.match(/<path[^>]*\/>/g);
	if (start < 0 || !paths?.length) throw new Error(`${SRC}: no <path> elements found`);
	return { head: svg.slice(0, start), paths };
}

async function buildFrames({ head, paths }) {
	for (const [k, share] of BUILD_STEPS.entries()) {
		const doc = `${head}${paths.slice(0, Math.round(paths.length * share)).join('\n')}</g></svg>`;
		const out = path.join(OUT_DIR, `build-${k + 1}.webp`);
		const width = share === 1 ? FINAL_WIDTH : BUILD_WIDTH;
		const info = await sharp(Buffer.from(doc), options(width / ARTBOARD.width))
			.resize({ width })
			.webp({ quality: 70, alphaQuality: 80 })
			.toFile(out);
		console.log(`build ${k + 1} (${Math.round(share * 100)}% of paths): ${(info.size / 1024) | 0} KB`);
	}
}

async function buildEyes(svg) {
	const width = ARTBOARD.width * EYES_SCALE;
	const height = ARTBOARD.height * EYES_SCALE;
	const spots = EYES.map(
		({ x, y, r }, i) => `
		<radialGradient id="e${i}" cx="${x}" cy="${y}" r="${r}" gradientUnits="userSpaceOnUse">
			<stop offset="0.45" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
		</radialGradient>
		<circle cx="${x}" cy="${y}" r="${r}" fill="url(#e${i})"/>`
	).join('');
	const mask = Buffer.from(
		`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"
			viewBox="0 0 ${ARTBOARD.width} ${ARTBOARD.height}">${spots}</svg>`
	);
	const figure = await sharp(Buffer.from(svg), options(EYES_SCALE)).resize({ width }).png().toBuffer();
	const info = await sharp(figure)
		.composite([{ input: mask, blend: 'dest-in' }])
		.webp({ quality: 80, alphaQuality: 90 })
		.toFile(path.join(OUT_DIR, 'eyes.webp'));
	console.log(`eyes: ${(info.size / 1024) | 0} KB`);
}

await mkdir(OUT_DIR, { recursive: true });
const svg = await readFile(SRC, 'utf8');
await buildEyes(svg);
await buildFrames(splitPaths(svg));
