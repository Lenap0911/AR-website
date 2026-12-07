import { content } from '#lib/content/index.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async () => {
	const source = content();
	const [settings, forSale, portfolio, gallery] = await Promise.all([
		source.getSettings(),
		source.listForSale(),
		source.listPortfolio(),
		source.listGallery()
	]);
	return { settings, forSale, portfolio, gallery };
};
