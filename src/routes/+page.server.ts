import { content } from '#lib/content/index.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const source = content();
	const [available, gallery, story] = await Promise.all([
		source.listAvailable(),
		source.listGallery(),
		source.getStory()
	]);
	return { available, gallery, story };
};
