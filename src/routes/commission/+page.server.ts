import { handleInquiry } from '#lib/server/inquiryAction.ts';
import type { Actions } from './$types';

export const prerender = false;

export const actions: Actions = {
	default: ({ request }) => handleInquiry(request)
};
