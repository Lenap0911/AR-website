import type { Artwork, ContactInfo, ContentSource, SiteSettings, StoryText } from './types';
import generatedGallery from './artworks.generated.json';

// Pieces available to buy, each with a price (priceEur). Nothing is available yet, so the
// "available now" part of the site and its nav link stay hidden until something is added here
// (or, once Sanity is in, until a piece is marked available there).
const available: readonly Artwork[] = [];

// The 3D gallery on the home page, hung left to right in this order. Generated from the photos
// in static/images/Portfolio by `node scripts/optimize-artworks.mjs`: re-run it after adding or
// renaming a photo, never edit the JSON by hand. Add priceEur in a piece here to sell it.
const gallery: readonly Artwork[] = generatedGallery;

const contact: ContactInfo = { email: 'aileenroper02@gmail.com', instagram: 'dextail_' };

// set portrait to '/images/portrait.jpg' once that file is in static/images
const settings: SiteSettings = { portrait: undefined };

const story: StoryText = {
	introFirst:
		'Aileen Roper is a visual artist working across multiple mediums, with a primary focus on oil paint.',
	introSecond:
		'Her intuitive and experimental work explores distorted textures and patterns that replicate nature, alongside darker works exploring perception and interpersonal turmoil.'
};

export const localSource: ContentSource = {
	listAvailable: async () => [...available],
	listGallery: async () => [...gallery],
	getArtwork: async (slug) => [...available, ...gallery].find((a) => a.slug === slug) ?? null,
	getContact: async () => ({ ...contact }),
	getSettings: async () => ({ ...settings }),
	getStory: async () => ({ ...story })
};
