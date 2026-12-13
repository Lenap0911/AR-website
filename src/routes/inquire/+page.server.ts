import { error } from '@sveltejs/kit';
import { content } from '#lib/content/index.ts';
import { handleInquiry } from '#lib/server/inquiryAction.ts';
import type { Actions, PageServerLoad } from './$types';

export const prerender = false;

/** /inquire?artwork=<slug>: a question about one specific artwork. */
export const load: PageServerLoad = async ({ url }) => {
	const slug = url.searchParams.get('artwork') ?? '';
	const artwork = slug ? await content().getArtwork(slug) : null;
	if (!artwork) error(404, 'artwork not found');
	return { artwork };
};

export const actions: Actions = {
	default: ({ request }) => handleInquiry(request)
};
