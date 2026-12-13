import type { Artwork } from './types';

/** "oil on canvas · 40 x 50 cm · €250" — only the parts that exist. */
export function artworkMeta(a: Artwork): string {
	return [a.medium, a.size, a.year?.toString(), a.priceEur != null ? `€${a.priceEur}` : undefined]
		.filter(Boolean)
		.join(' · ');
}
