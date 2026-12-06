import type { ContentSource } from './types';
import { localSource } from './local';

export type { Artwork, ContactInfo, ContentSource, SiteSettings } from './types';
export { artworkMeta } from './format';

/**
 * The one place that decides where content comes from.
 * When Sanity is added: create sanity.ts implementing ContentSource and return it here.
 */
export function content(): ContentSource {
	return localSource;
}
