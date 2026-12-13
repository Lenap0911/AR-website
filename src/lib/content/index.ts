import { PUBLIC_SANITY_DATASET, PUBLIC_SANITY_PROJECT_ID } from '$app/env/public';
import type { ContentSource } from './types';
import { localSource } from './local';
import { createSanitySource } from './sanity';

export type { Artwork, ContactInfo, ContentSource, SiteSettings, StoryText } from './types';
export { artworkMeta } from './format';

let sanitySource: ContentSource | undefined;

/**
 * The one place that decides where content comes from: Sanity when PUBLIC_SANITY_PROJECT_ID is
 * set, otherwise the local data in local.ts.
 */
export function content(): ContentSource {
	if (!PUBLIC_SANITY_PROJECT_ID) return localSource;
	sanitySource ??= createSanitySource({
		projectId: PUBLIC_SANITY_PROJECT_ID,
		dataset: PUBLIC_SANITY_DATASET ?? 'production'
	});
	return sanitySource;
}
