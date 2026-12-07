/**
 * Shared state for the horizontal one-page story, so the nav can show where you are
 * and jump to a part. HorizontalStory registers the scroll function when it mounts.
 */
export const storyPanels = [
	{ id: 'intro', label: 'home' },
	{ id: 'about', label: 'about' },
	{ id: 'gallery', label: 'gallery' },
	{ id: 'for-sale', label: 'for sale' },
	{ id: 'portfolio', label: 'portfolio' },
	{ id: 'commission', label: 'commission me' },
	{ id: 'contact', label: 'contact' }
] as const;

export type PanelId = (typeof storyPanels)[number]['id'];

export const isPanelId = (v: string): v is PanelId => storyPanels.some((p) => p.id === v);

interface StoryState {
	/** panel currently in view, or null when not on the story page */
	current: PanelId | null;
	/** 0..1, how far along the story you are */
	progress: number;
	/** px the track is shifted left; panels that pin content (the gallery) follow it */
	offset: number;
	/** set while HorizontalStory is mounted */
	goTo: ((id: PanelId) => void) | null;
}

export const story: StoryState = $state({ current: null, progress: 0, offset: 0, goTo: null });
