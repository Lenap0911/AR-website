import type { Artwork } from './types';

/** An artwork document as the GROQ projection in sanity.ts returns it. */
export interface SanityArtworkDoc {
	_id: string;
	slug: string | null;
	title: string | null;
	medium: string | null;
	size?: string | null;
	year?: number | null;
	status?: 'forSale' | 'sold' | 'portfolio' | null;
	priceEur?: number | null;
	showInGallery?: boolean | null;
	alt?: string | null;
	assetId?: string | null;
	width?: number | null;
	height?: number | null;
}

/** Builds a CDN url for an image asset at a given max width (undefined = original size). */
export type ImageUrlFor = (assetId: string, width?: number) => string;

const SMALL_WIDTH = 640;
const MEDIUM_WIDTH = 1280;

const orUndefined = <T>(v: T | null | undefined): T | undefined => v ?? undefined;

/** null for drafts that are missing required fields, so a half-filled piece never breaks the site. */
export function toArtwork(doc: SanityArtworkDoc, urlFor: ImageUrlFor): Artwork | null {
	if (!doc.slug || !doc.title || !doc.medium) return null;
	const year = orUndefined(doc.year);
	const base: Artwork = {
		slug: doc.slug,
		title: doc.title,
		medium: doc.medium,
		size: orUndefined(doc.size),
		year,
		priceEur: doc.status === 'forSale' ? orUndefined(doc.priceEur) : undefined,
		imageAlt: doc.alt || [doc.title, doc.medium, year].filter(Boolean).join(', ')
	};
	if (!doc.assetId) return { ...base, placeholderLabel: doc.title };
	return {
		...base,
		image: urlFor(doc.assetId, MEDIUM_WIDTH),
		imageSmall: urlFor(doc.assetId, SMALL_WIDTH),
		imageLarge: urlFor(doc.assetId),
		imageWidth: orUndefined(doc.width),
		imageHeight: orUndefined(doc.height)
	};
}

/**
 * Hanging order: pieces in the gallery-order list first (in that order), then any other piece
 * marked showInGallery, newest first. Pieces not marked showInGallery are left out even if listed.
 */
export function orderGallery(
	orderedIds: readonly string[],
	docs: readonly SanityArtworkDoc[]
): SanityArtworkDoc[] {
	const shown = docs.filter((d) => d.showInGallery !== false);
	const byId = new Map(shown.map((d) => [d._id, d]));
	const listed = [...new Set(orderedIds)].flatMap((id) => byId.get(id) ?? []);
	const listedIds = new Set(listed.map((d) => d._id));
	const rest = shown
		.filter((d) => !listedIds.has(d._id))
		.toSorted((a, b) => (b.year ?? 0) - (a.year ?? 0));
	return [...listed, ...rest];
}

export const mapAll = (docs: readonly SanityArtworkDoc[], urlFor: ImageUrlFor): Artwork[] =>
	docs.flatMap((d) => toArtwork(d, urlFor) ?? []);
