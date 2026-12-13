/**
 * One-time move of the local content into Sanity.
 *
 *   node scripts/import-to-sanity.mjs            import
 *   node scripts/import-to-sanity.mjs --dry-run  only show what would happen
 *
 * Reads   src/lib/content/artworks.generated.json and static/images/art/<slug>-full.webp
 * Needs   PUBLIC_SANITY_PROJECT_ID, PUBLIC_SANITY_DATASET and SANITY_WRITE_TOKEN (editor role) in .env
 *
 * Safe to re-run: every document is only created if it does not exist yet, so nothing Aileen
 * has edited in the Studio is overwritten. Sanity de-duplicates identical images.
 */
import { createReadStream, existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { createClient } from '@sanity/client';

const MANIFEST = 'src/lib/content/artworks.generated.json';
const ART_DIR = 'static/images/art';
const DRY_RUN = process.argv.includes('--dry-run');

// keep in step with src/lib/content/local.ts
const CONTACT = { email: 'aileenroper02@gmail.com', instagram: 'dextail_' };
const STORY = {
	introFirst:
		'Aileen Roper is a visual artist working across multiple mediums, with a primary focus on oil paint.',
	introSecond:
		'Her intuitive and experimental work explores distorted textures and patterns that replicate nature, alongside darker works exploring perception and interpersonal turmoil.'
};

function requireEnv(name) {
	const value = process.env[name]?.trim();
	if (!value) throw new Error(`${name} is not set (add it to .env)`);
	return value;
}

const artworkId = (slug) => `artwork-${slug}`;

function imagePathFor(art) {
	const file = path.join(ART_DIR, `${art.slug}-full.webp`);
	if (!existsSync(file)) throw new Error(`missing image for "${art.slug}": ${file}`);
	return file;
}

async function importArtwork(client, art) {
	const _id = artworkId(art.slug);
	if (await client.getDocument(_id)) return 'exists';
	if (DRY_RUN) return 'would create';
	const file = imagePathFor(art);
	const asset = await client.assets.upload('image', createReadStream(file), {
		filename: path.basename(file)
	});
	await client.createIfNotExists({
		_id,
		_type: 'artwork',
		title: art.title,
		slug: { _type: 'slug', current: art.slug },
		medium: art.medium,
		size: art.size,
		year: art.year,
		status: art.priceEur != null ? 'forSale' : 'portfolio',
		priceEur: art.priceEur,
		showInGallery: true,
		image: { _type: 'image', asset: { _type: 'reference', _ref: asset._id }, alt: art.imageAlt }
	});
	return 'created';
}

async function main() {
	process.loadEnvFile?.('.env');
	const client = createClient({
		projectId: requireEnv('PUBLIC_SANITY_PROJECT_ID'),
		dataset: process.env.PUBLIC_SANITY_DATASET?.trim() || 'production',
		token: requireEnv('SANITY_WRITE_TOKEN'),
		apiVersion: '2026-12-01',
		useCdn: false
	});

	const artworks = JSON.parse(await readFile(MANIFEST, 'utf8'));
	artworks.forEach(imagePathFor); // fail before uploading anything if a file is missing

	for (const [i, art] of artworks.entries()) {
		const result = await importArtwork(client, art);
		console.log(`[${i + 1}/${artworks.length}] ${art.slug}: ${result}`);
	}

	const singletons = [
		{
			_id: 'galleryOrder',
			_type: 'galleryOrder',
			artworks: artworks.map((a) => ({
				_key: a.slug,
				_type: 'reference',
				_ref: artworkId(a.slug)
			}))
		},
		{ _id: 'siteSettings', _type: 'siteSettings', ...CONTACT },
		{ _id: 'storyText', _type: 'storyText', ...STORY }
	];
	if (DRY_RUN) {
		console.log(`would create if missing: ${singletons.map((s) => s._id).join(', ')}`);
		return;
	}
	const tx = singletons.reduce((t, doc) => t.createIfNotExists(doc), client.transaction());
	await tx.commit();
	console.log(`singletons ensured: ${singletons.map((s) => s._id).join(', ')}`);
}

main().catch((error) => {
	console.error(`import failed: ${error instanceof Error ? error.message : error}`);
	process.exitCode = 1;
});
