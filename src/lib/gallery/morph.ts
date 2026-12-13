/**
 * The piece itself flies between its place on the 3D wall and the full-screen view, with the
 * browser's View Transitions API. The wall is a WebGL canvas, so there is no element there for
 * the browser to track: a stand-in <img> of the piece is laid exactly over the painting on
 * screen and carries the transition's name, and the viewer's own <img> carries it on the other
 * side. Browsers without view transitions, or people who ask for reduced motion, get the plain
 * switch.
 */

/** the view-transition-name shared by the stand-in and the viewer's image (see ArtworkViewer) */
export const MORPH_NAME = 'artwork';

export interface ScreenRect {
	left: number;
	top: number;
	width: number;
	height: number;
}

/** True when a good part of `rect` is inside a `width` x `height` viewport. */
export function isOnScreen(rect: ScreenRect, width: number, height: number, share = 0.3): boolean {
	if (rect.width <= 0 || rect.height <= 0) return false;
	const visibleW = Math.min(rect.left + rect.width, width) - Math.max(rect.left, 0);
	const visibleH = Math.min(rect.top + rect.height, height) - Math.max(rect.top, 0);
	if (visibleW <= 0 || visibleH <= 0) return false;
	return (visibleW * visibleH) / (rect.width * rect.height) >= share;
}

function canMorph(rect: ScreenRect | null | undefined): rect is ScreenRect {
	return (
		!!rect &&
		typeof document !== 'undefined' &&
		'startViewTransition' in document &&
		!window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
		isOnScreen(rect, window.innerWidth, window.innerHeight)
	);
}

/** A fixed <img> on <body> (outside the story's transformed track), exactly over `rect`. */
async function standIn(rect: ScreenRect, src: string): Promise<HTMLImageElement> {
	const img = document.createElement('img');
	img.src = src;
	img.alt = '';
	img.setAttribute('aria-hidden', 'true');
	Object.assign(img.style, {
		position: 'fixed',
		left: `${rect.left}px`,
		top: `${rect.top}px`,
		width: `${rect.width}px`,
		height: `${rect.height}px`,
		margin: '0',
		objectFit: 'fill',
		pointerEvents: 'none',
		zIndex: '2147483647',
		viewTransitionName: MORPH_NAME
	});
	document.body.append(img);
	// the browser snapshots it straight away: it has to be drawn by then
	await img.decode().catch(() => undefined);
	return img;
}

/**
 * Open the viewer: the stand-in starts on the wall, `update` opens the viewer, and the browser
 * flies the piece from one to the other.
 */
export async function morphOpen(
	rect: ScreenRect | null | undefined,
	src: string | undefined,
	update: () => Promise<void>
): Promise<void> {
	if (!src || !canMorph(rect)) return update();
	const img = await standIn(rect, src);
	try {
		const transition = document.startViewTransition(async () => {
			img.remove();
			await update();
		});
		await transition.finished;
	} catch (error) {
		console.warn('gallery: open transition skipped', error);
	} finally {
		img.remove();
	}
}

/**
 * Close the viewer: `update` closes it, the stand-in lands on the wall, and the browser flies
 * the piece back. The stand-in goes once the flight is over (the wall shows the same piece).
 */
export async function morphClose(
	rect: ScreenRect | null | undefined,
	src: string | undefined,
	update: () => Promise<void>
): Promise<void> {
	if (!src || !canMorph(rect)) return update();
	let img: HTMLImageElement | undefined;
	try {
		const transition = document.startViewTransition(async () => {
			await update();
			img = await standIn(rect, src);
		});
		await transition.finished;
	} catch (error) {
		console.warn('gallery: close transition skipped', error);
		await update();
	} finally {
		img?.remove();
	}
}
