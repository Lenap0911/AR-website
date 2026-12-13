import { createClient } from '@sanity/client';
import { createImageUrlBuilder } from '@sanity/image-url';
import type { ContentSource, StoryText } from './types';
import { localSource } from './local';
import { mapAll, orderGallery, toArtwork, type ImageUrlFor, type SanityArtworkDoc } from './sanity-map';

export interface SanityConfig {
	projectId: string;
	dataset: string;
}

const API_VERSION = '2026-12-01';

const ARTWORK_FIELDS = `
	_id,
	"slug": slug.current,
	title, medium, size, year, status, priceEur, showInGallery,
	"alt": image.alt,
	"assetId": image.asset._ref,
	"width": image.asset->metadata.dimensions.width,
	"height": image.asset->metadata.dimensions.height
`;

const Q_AVAILABLE = `*[_type == "artwork" && status == "forSale" && defined(priceEur)] | order(year desc) {${ARTWORK_FIELDS}}`;
const Q_GALLERY = `{
	"order": *[_id == "galleryOrder"][0].artworks[]._ref,
	"docs": *[_type == "artwork" && showInGallery != false] {${ARTWORK_FIELDS}}
}`;
const Q_ONE = `*[_type == "artwork" && slug.current == $slug][0] {${ARTWORK_FIELDS}}`;
const Q_SETTINGS = `*[_id == "siteSettings"][0] { email, instagram, "portrait": portrait.asset._ref }`;
const Q_STORY = `*[_id == "storyText"][0] { introFirst, introSecond }`;

/** Reads published content from Sanity. Singletons not filled in yet fall back to the local values. */
export function createSanitySource({ projectId, dataset }: SanityConfig): ContentSource {
	const client = createClient({
		projectId,
		dataset,
		apiVersion: API_VERSION,
		useCdn: true,
		perspective: 'published'
	});
	const builder = createImageUrlBuilder({ projectId, dataset });
	const urlFor: ImageUrlFor = (assetId, width) => {
		const img = builder.image(assetId).auto('format').fit('max');
		return (width ? img.width(width) : img).url();
	};

	const fetchOr = async <T>(query: string, params: Record<string, string> = {}): Promise<T> => {
		try {
			return await client.fetch<T>(query, params);
		} catch (error: unknown) {
			// fail the build/request loudly rather than publishing a site with missing work
			const reason = error instanceof Error ? error.message : String(error);
			throw new Error(`Sanity query failed (${projectId}/${dataset}): ${reason}`);
		}
	};

	return {
		listAvailable: async () => mapAll(await fetchOr<SanityArtworkDoc[]>(Q_AVAILABLE), urlFor),
		listGallery: async () => {
			const { order, docs } = await fetchOr<{ order: string[] | null; docs: SanityArtworkDoc[] }>(
				Q_GALLERY
			);
			return mapAll(orderGallery(order ?? [], docs), urlFor);
		},
		getArtwork: async (slug) => {
			const doc = await fetchOr<SanityArtworkDoc | null>(Q_ONE, { slug });
			return doc ? toArtwork(doc, urlFor) : null;
		},
		getContact: async () => {
			const s = await fetchOr<{ email?: string; instagram?: string } | null>(Q_SETTINGS);
			const fallback = await localSource.getContact();
			return { email: s?.email || fallback.email, instagram: s?.instagram || fallback.instagram };
		},
		getSettings: async () => {
			const s = await fetchOr<{ portrait?: string } | null>(Q_SETTINGS);
			return { portrait: s?.portrait ? urlFor(s.portrait, 900) : undefined };
		},
		getStory: async () => {
			const s = await fetchOr<Partial<StoryText> | null>(Q_STORY);
			const fallback = await localSource.getStory();
			return {
				introFirst: s?.introFirst?.trim() || fallback.introFirst,
				introSecond: s?.introSecond?.trim() || fallback.introSecond
			};
		}
	};
}
