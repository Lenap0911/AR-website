import { describe, expect, it } from 'vitest';
import { orderGallery, toArtwork, type SanityArtworkDoc } from './sanity-map';

const urlFor = (id: string, w?: number) => `cdn/${id}${w ? `?w=${w}` : ''}`;

const doc = (over: Partial<SanityArtworkDoc> = {}): SanityArtworkDoc => ({
	_id: 'a',
	slug: 'a-piece',
	title: 'a piece',
	medium: 'oil on linen',
	year: 2026,
	status: 'portfolio',
	showInGallery: true,
	assetId: 'image-abc-100x200-jpg',
	width: 100,
	height: 200,
	...over
});

describe('toArtwork', () => {
	it('maps fields and builds three image sizes', () => {
		expect(toArtwork(doc({ alt: 'red', size: '50 x 70 cm' }), urlFor)).toEqual({
			slug: 'a-piece',
			title: 'a piece',
			medium: 'oil on linen',
			size: '50 x 70 cm',
			year: 2026,
			priceEur: undefined,
			imageAlt: 'red',
			image: 'cdn/image-abc-100x200-jpg?w=1280',
			imageSmall: 'cdn/image-abc-100x200-jpg?w=640',
			imageLarge: 'cdn/image-abc-100x200-jpg',
			imageWidth: 100,
			imageHeight: 200
		});
	});

	it('only keeps the price while the piece is for sale', () => {
		expect(toArtwork(doc({ status: 'forSale', priceEur: 300 }), urlFor)?.priceEur).toBe(300);
		expect(toArtwork(doc({ status: 'sold', priceEur: 300 }), urlFor)?.priceEur).toBeUndefined();
	});

	it('falls back to a generated alt text', () => {
		expect(toArtwork(doc({ alt: null }), urlFor)?.imageAlt).toBe('a piece, oil on linen, 2026');
	});

	it('skips pieces missing required fields', () => {
		expect(toArtwork(doc({ slug: null }), urlFor)).toBeNull();
		expect(toArtwork(doc({ medium: null }), urlFor)).toBeNull();
	});

	it('shows a placeholder when there is no image', () => {
		const a = toArtwork(doc({ assetId: null }), urlFor);
		expect(a?.image).toBeUndefined();
		expect(a?.placeholderLabel).toBe('a piece');
	});
});

describe('orderGallery', () => {
	const docs = [
		doc({ _id: 'old', year: 2020 }),
		doc({ _id: 'new', year: 2026 }),
		doc({ _id: 'hidden', showInGallery: false }),
		doc({ _id: 'listed', year: 2001 })
	];

	it('puts listed pieces first, then the rest newest first, hiding unticked ones', () => {
		const ids = orderGallery(['listed', 'hidden', 'missing'], docs).map((d) => d._id);
		expect(ids).toEqual(['listed', 'new', 'old']);
	});

	it('ignores duplicate entries in the order list', () => {
		expect(orderGallery(['old', 'old'], docs).map((d) => d._id)).toEqual(['old', 'new', 'listed']);
	});
});
