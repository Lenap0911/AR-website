/**
 * Turns Aileen's Illustrator SVG exports into light web images.
 *
 * The raw exports are 1-12 MB of vector paths; a browser stalls for seconds drawing them, so the
 * site uses AVIF + WebP renders at a few widths instead. Re-run after replacing a graphic:
 *
 *   node scripts/optimize-graphics.mjs                 -> static/images/graphics/graphic-N-<width>.{avif,webp}
 *   node scripts/optimize-graphics.mjs --preview DIR   -> one small PNG per graphic in DIR (to look at)
 *
 * Source files: static/images/GRAPHIC<N> 01 Artboard 1.svg (kept as the originals).
 */
import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const SRC_DIR = 'static/images';
const OUT_DIR = 'static/images/graphics';
const WIDTHS = [960, 1920, 2880];
const SOURCE = /^GRAPHIC(\d+) 01 Artboard 1\.svg$/i;

/** Rasterise at a density that gives at least `width` pixels across (artboards are 1920px wide). */
const render = (file, width) =>
	sharp(file, { density: Math.ceil((72 * width) / 1920), unlimited: true, limitInputPixels: false })
		.resize({ width })
		.withMetadata({ density: 72 });

async function sources() {
	const names = await readdir(SRC_DIR);
	return names
		.map((name) => ({ name, match: SOURCE.exec(name) }))
		.filter((f) => f.match)
		.map((f) => ({ file: path.join(SRC_DIR, f.name), n: Number(f.match[1]) }))
		.sort((a, b) => a.n - b.n);
}

async function preview(dir) {
	await mkdir(dir, { recursive: true });
	for (const { file, n } of await sources()) {
		const started = Date.now();
		const out = path.join(dir, `graphic-${n}.png`);
		await render(file, 960).png().toFile(out);
		const { isOpaque } = await sharp(out).stats();
		console.log(`graphic ${n}: ${Date.now() - started}ms, ${isOpaque ? 'opaque' : 'has transparency'} -> ${out}`);
	}
}

async function build() {
	await mkdir(OUT_DIR, { recursive: true });
	for (const { file, n } of await sources()) {
		for (const width of WIDTHS) {
			const base = path.join(OUT_DIR, `graphic-${n}-${width}`);
			const avif = await render(file, width).avif({ quality: 55, effort: 6 }).toFile(`${base}.avif`);
			const webp = await render(file, width).webp({ quality: 80, alphaQuality: 90 }).toFile(`${base}.webp`);
			console.log(
				`graphic ${n} @${width}: avif ${(avif.size / 1024) | 0} KB, webp ${(webp.size / 1024) | 0} KB`
			);
		}
	}
}

const previewAt = process.argv.indexOf('--preview');
try {
	await (previewAt >= 0 ? preview(process.argv[previewAt + 1] ?? 'graphics-preview') : build());
} catch (error) {
	console.error('optimize-graphics failed:', error instanceof Error ? error.message : error);
	process.exit(1);
}
