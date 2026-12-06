import { handleInquiry } from '$lib/server/inquiryAction';
import type { Actions } from './$types';

export const prerender = false;

export const actions: Actions = {
	default: ({ request }) => handleInquiry(request)
};
