import { describe, expect, it } from 'vitest';
import { artworkMeta } from './format';
import { localSource } from './local';

describe('artworkMeta', () => {
	it('joins medium, size and price for a piece for sale', () => {
		expect(
			artworkMeta({
				slug: 'a',
				title: 'a',
				medium: 'oil on canvas',
				size: '40 x 50 cm',
				priceEur: 250
			})
		).toBe('oil on canvas · 40 x 50 cm · €250');
	});

	it('shows medium and year for a portfolio piece', () => {
		expect(artworkMeta({ slug: 'b', title: 'b', medium: 'ink on paper', year: 2023 })).toBe(
			'ink on paper · 2023'
		);
	});

	it('keeps a price of 0', () => {
		expect(artworkMeta({ slug: 'c', title: 'c', medium: 'ink', priceEur: 0 })).toBe('ink · €0');
	});
});

describe('localSource', () => {
	it('finds artworks by slug', async () => {
		const [first] = await localSource.listGallery();
		expect((await localSource.getArtwork(first.slug))?.title).toBe(first.title);
		expect(await localSource.getArtwork('nope')).toBeNull();
	});

	it('has nothing available yet, so that part of the site stays hidden', async () => {
		expect(await localSource.listAvailable()).toEqual([]);
	});

	it('returns copies, so callers cannot change the source data', async () => {
		const list = await localSource.listGallery();
		const count = list.length;
		list.pop();
		expect(await localSource.listGallery()).toHaveLength(count);
	});

	it('gives every artwork a unique slug', async () => {
		const all = [...(await localSource.listAvailable()), ...(await localSource.listGallery())];
		expect(new Set(all.map((a) => a.slug)).size).toBe(all.length);
	});
});
