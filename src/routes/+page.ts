import { content } from '#lib/content/index.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async () => {
	const source = content();
	const [available, gallery] = await Promise.all([
		source.listAvailable(),
		source.listGallery()
	]);
	return { available, gallery };
};
