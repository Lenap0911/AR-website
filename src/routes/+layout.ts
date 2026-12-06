import { content } from '#lib/content/index.ts';
import type { LayoutLoad } from './$types';

// every page is static HTML unless it opts out (the form pages do)
export const prerender = true;

export const load: LayoutLoad = async () => ({ contact: await content().getContact() });
