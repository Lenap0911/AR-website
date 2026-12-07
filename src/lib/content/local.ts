import type { Artwork, ContactInfo, ContentSource, SiteSettings } from './types';
import generatedGallery from './artworks.generated.json';

// Placeholder data carried over from the static skeleton. Replace with real work,
// or move it into Sanity once the studio exists.
const forSale: readonly Artwork[] = [
	{
		slug: 'yo-mama',
		title: 'yo mama',
		medium: 'oil on canvas',
		size: '40 x 50 cm',
		priceEur: 250,
		placeholderLabel: 'artwork-1.jpg'
	},
	{
		slug: 'bitch-on-bitch',
		title: 'bitch on bitch',
		medium: 'ink & pastel on paper',
		size: '30 x 40 cm',
		priceEur: 150,
		placeholderLabel: 'artwork-2.jpg'
	},
	{
		slug: 'beutiful-paiting',
		title: 'beutiful paiting',
		medium: 'oil on board',
		size: '25 x 35 cm',
		priceEur: 180,
		placeholderLabel: 'artwork-3.jpg'
	},
	{
		slug: 'beer-and-fart',
		title: 'beer and fart',
		medium: 'mixed media on paper',
		size: '21 x 29.7 cm',
		priceEur: 90,
		placeholderLabel: 'artwork-4.jpg'
	},
	{
		slug: 'spoiled-childhood',
		title: 'spoiled childhood',
		medium: 'oil on canvas',
		size: '50 x 60 cm',
		priceEur: 320,
		placeholderLabel: 'artwork-5.jpg'
	}
];

const portfolio: readonly Artwork[] = [
	{
		slug: 'bruh',
		title: 'bruh',
		medium: 'oil on canvas',
		year: 2023,
		placeholderLabel: 'portfolio-1.jpg'
	},
	{
		slug: 'mini-broom',
		title: 'mini broom',
		medium: 'ink on paper',
		year: 2023,
		placeholderLabel: 'portfolio-2.jpg'
	},
	{
		slug: 'i-eat-you',
		title: 'i eat you',
		medium: 'pastel on paper',
		year: 2024,
		placeholderLabel: 'portfolio-3.jpg'
	},
	{
		slug: 'mamamia-ripoff',
		title: 'mamamia ripoff',
		medium: 'oil on board',
		year: 2024,
		placeholderLabel: 'portfolio-4.jpg'
	},
	{
		slug: 'mega-super-hiper-bowl-of-fruits',
		title: 'mega super hiper bowl of fruits',
		medium: 'mixed media',
		year: 2025,
		placeholderLabel: 'portfolio-5.jpg'
	}
];

// The 3D gallery on the home page, hung left to right in this order. Generated from the photos
// in static/images/Portfolio by `node scripts/optimize-artworks.mjs`: re-run it after adding or
// renaming a photo, never edit the JSON by hand. Add priceEur in a piece here to sell it.
const gallery: readonly Artwork[] = generatedGallery;

const contact: ContactInfo = { email: 'aileenroper02@gmail.com', instagram: 'dextail_' };

// set portrait to '/images/portrait.jpg' once that file is in static/images
const settings: SiteSettings = { portrait: undefined };

export const localSource: ContentSource = {
	listForSale: async () => [...forSale],
	listPortfolio: async () => [...portfolio],
	listGallery: async () => [...gallery],
	getArtwork: async (slug) =>
		[...forSale, ...portfolio, ...gallery].find((a) => a.slug === slug) ?? null,
	getContact: async () => ({ ...contact }),
	getSettings: async () => ({ ...settings })
};
