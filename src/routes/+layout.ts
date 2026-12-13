import { content } from '#lib/content/index.ts';
import type { LayoutLoad } from './$types';

// every page is static HTML unless it opts out (the form pages do)
export const prerender = true;

export const load: LayoutLoad = async () => {
	const source = content();
	const [contact, available] = await Promise.all([source.getContact(), source.listAvailable()]);
	// the nav only links to "available now" while something is actually available
	return { contact, hasAvailable: available.length > 0 };
};
