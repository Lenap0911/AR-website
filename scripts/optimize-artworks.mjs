/**
 * Turns Aileen's artwork photos into web images and writes the gallery list from their names.
 *
 *   node scripts/optimize-artworks.mjs
 *
 * Reads   static/images/Portfolio/<order> <title> <year> <medium> <size>.png
 * Writes  static/images/art/<slug>-640.webp    small: the 3D wall texture and cards
 *         static/images/art/<slug>-1280.webp   the single-piece view
 *         static/images/art/<slug>-full.webp   full resolution, loaded only when zooming in
 *         src/lib/content/artworks.generated.json   the gallery, in hanging order
 *
 * Re-run after adding, renaming or replacing a photo. The number at the start of each file
 * name is the hanging order; the rest is read by ./artwork-name.mjs.
 */
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { orientSize, parseArtworkName } from './artwork-name.mjs';

const SRC_DIR = process.env.ART_SRC ?? 'static/images/Portfolio';
const OUT_DIR = 'static/images/art';
const PUBLIC_DIR = '/images/art';
const MANIFEST = 'src/lib/content/artworks.generated.json';
const SIZES = [
	{ suffix: '640', box: 640, quality: 80 },
	{ suffix: '1280', box: 1280, quality: 84 }
];
const FULL_QUALITY = 90;

const formatCm = (n) => String(Math.round(n * 10) / 10);

async function convert(file, piece) {
	const source = sharp(file);
	const { width, height } = await source.metadata();
	const base = path.join(OUT_DIR, piece.slug);

	for (const { suffix, box, quality } of SIZES) {
		await sharp(file)
			.resize({ width: box, height: box, fit: 'inside', withoutEnlargement: true })
			.webp({ quality, alphaQuality: 90, effort: 5 })
			.toFile(`${base}-${suffix}.webp`);
	}
	const full = await sharp(file)
		.webp({ quality: FULL_QUALITY, alphaQuality: 95, effort: 5 })
		.toFile(`${base}-full.webp`);

	return { width, height, fullKb: (full.size / 1024) | 0 };
}

function entry(piece, width, height) {
	const url = (suffix) => `${PUBLIC_DIR}/${piece.slug}-${suffix}.webp`;
	const sized = piece.widthCm && piece.heightCm;
	const { widthCm, heightCm } = sized
		? orientSize(piece.widthCm, piece.heightCm, width / height)
		: {};
	const size = sized
		? `${formatCm(widthCm)} x ${formatCm(heightCm)} cm${piece.paper ? ` (${piece.paper})` : ''}`
		: undefined;
	return {
		slug: piece.slug,
		title: piece.title,
		medium: piece.medium,
		...(size ? { size } : {}),
		year: piece.year,
		image: url('1280'),
		imageSmall: url('640'),
		imageLarge: url('full'),
		imageWidth: width,
		imageHeight: height,
		imageAlt: `${piece.title}, ${piece.medium}, ${piece.year}`
	};
}

async function build() {
	await mkdir(OUT_DIR, { recursive: true });
	const names = await readdir(SRC_DIR);
	const pieces = names
		.map((name) => ({ name, piece: parseArtworkName(name) }))
		.filter(({ name, piece }) => {
			if (!piece) console.warn(`skipped (name not understood): ${name}`);
			return piece;
		})
		.sort((a, b) => a.piece.order - b.piece.order);

	const orders = pieces.map((p) => p.piece.order);
	const repeated = orders.filter((n, i) => orders.indexOf(n) !== i);
	if (repeated.length) console.warn(`two files share the number(s): ${repeated.join(', ')}`);

	const entries = [];
	for (const { name, piece } of pieces) {
		const { width, height, fullKb } = await convert(path.join(SRC_DIR, name), piece);
		entries.push(entry(piece, width, height));
		console.log(`${piece.order}. ${piece.title} (${width}x${height}, full ${fullKb} KB)`);
	}

	await writeFile(MANIFEST, `${JSON.stringify(entries, null, '\t')}\n`);
	console.log(`\n${entries.length} pieces -> ${MANIFEST}`);
}

try {
	await build();
} catch (error) {
	console.error('optimize-artworks failed:', error instanceof Error ? error.message : error);
	process.exit(1);
}
