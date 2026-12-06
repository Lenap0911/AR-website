import { dev } from '$app/environment';
import { injectAnalytics } from '@vercel/analytics/sveltekit';
import { content } from '$lib/content';
import type { LayoutLoad } from './$types';

// page views go to Vercel Web Analytics; in dev it only logs to the console
injectAnalytics({ mode: dev ? 'development' : 'production' });

// every page is static HTML unless it opts out (the form pages do)
export const prerender = true;

export const load: LayoutLoad = async () => ({ contact: await content().getContact() });
