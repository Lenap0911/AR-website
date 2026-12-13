/**
 * Content shapes shared by every content source (local data today, Sanity later).
 * Field names are chosen to map 1:1 onto Sanity document fields.
 */
export interface Artwork {
	/** url-safe id, e.g. "yo-mama"; becomes Sanity's slug.current */
	slug: string;
	title: string;
	medium: string;
	/** free text, e.g. "40 x 50 cm" */
	size?: string;
	year?: number;
	/** whole euros; only set on pieces that are available to buy */
	priceEur?: number;
	/** /images/... path or a CDN url; undefined shows the striped placeholder */
	image?: string;
	/** a smaller copy (about 640px), for the 3D wall and thumbnails */
	imageSmall?: string;
	/** the full-resolution copy, only loaded when someone zooms in */
	imageLarge?: string;
	/** pixel size of imageLarge */
	imageWidth?: number;
	imageHeight?: number;
	imageAlt?: string;
	/** placeholder label shown until a real image exists */
	placeholderLabel?: string;
}

export interface ContactInfo {
	email: string;
	instagram: string;
}

/** Site-wide bits; becomes a Sanity singleton document. */
export interface SiteSettings {
	/** /images/... path or a CDN url; undefined shows the striped placeholder */
	portrait?: string;
}

/** The two intro paragraphs at the start of the home page; a Sanity singleton (storyText). */
export interface StoryText {
	introFirst: string;
	introSecond: string;
}

/** Repository-style interface: pages only talk to this, never to a specific backend. */
export interface ContentSource {
	/**
	 * Pieces available to buy right now, with a price. Usually copies of gallery pieces: a piece
	 * stays in the gallery and is also listed here. Empty = the "available now" part is hidden.
	 */
	listAvailable(): Promise<Artwork[]>;
	/** pieces hung in the 3D gallery on the home page, in hanging order */
	listGallery(): Promise<Artwork[]>;
	getArtwork(slug: string): Promise<Artwork | null>;
	getContact(): Promise<ContactInfo>;
	getSettings(): Promise<SiteSettings>;
	getStory(): Promise<StoryText>;
}
