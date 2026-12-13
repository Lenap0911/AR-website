/**
 * Pure maths for the 3D gallery walk, kept apart from three.js so it can be unit-tested.
 * Scene units are metres: a 40 x 50 cm painting is 0.4 x 0.5 units on the wall.
 */
import { clamp } from '#lib/story/geometry.ts';

/** Size used when an artwork has no (readable) size yet. */
export const DEFAULT_SIZE_M = { width: 0.825, height: 1.1 } as const;
/**
 * Shortest the longer side of a piece may be on the wall. Smaller pieces are scaled up (keeping
 * their shape) so they read clearly from the camera instead of looking like stamps.
 */
export const MIN_LONG_SIDE_M = 1.1;
/** Empty wall between two neighbouring paintings. */
export const WALL_GAP_M = 1.1;
/** Centre height of every painting, the usual museum hanging line. */
export const HANG_HEIGHT_M = 1.5;

export interface SizeM {
	width: number;
	height: number;
}

/**
 * Reads "40 x 50 cm", "21x29.7cm", "40 × 50" or "1 x 1.2 m" as width x height in metres.
 * Returns null when the text is missing or not a size, so callers can fall back.
 */
export function parseSizeM(size: string | undefined): SizeM | null {
	const match = size?.match(/(\d+(?:[.,]\d+)?)\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*(cm|mm|m)?/i);
	if (!match) return null;
	const unit = (match[3] ?? 'cm').toLowerCase();
	const perMetre = unit === 'm' ? 1 : unit === 'mm' ? 1000 : 100;
	const width = Number(match[1].replace(',', '.')) / perMetre;
	const height = Number(match[2].replace(',', '.')) / perMetre;
	if (!(width > 0 && height > 0)) return null;
	return { width, height };
}

/**
 * Size on the wall: the stated size; else the image's shape fitted inside a square as tall
 * as the default (so an unsized wide image cannot crowd its neighbours); else the default.
 */
export function wallSize(size: string | undefined, imageAspect?: number): SizeM {
	return atLeastMinimum(naturalWallSize(size, imageAspect));
}

/** Scales a size up, keeping its shape, until its longer side is MIN_LONG_SIDE_M. */
function atLeastMinimum(size: SizeM): SizeM {
	const scale = MIN_LONG_SIDE_M / Math.max(size.width, size.height);
	return scale > 1 ? { width: size.width * scale, height: size.height * scale } : size;
}

function naturalWallSize(size: string | undefined, imageAspect?: number): SizeM {
	const parsed = parseSizeM(size);
	if (parsed) return parsed;
	if (imageAspect && imageAspect > 0) {
		const side = DEFAULT_SIZE_M.height;
		return imageAspect >= 1
			? { width: side, height: side / imageAspect }
			: { width: side * imageAspect, height: side };
	}
	return { ...DEFAULT_SIZE_M };
}

/** x position of each painting's centre, hung left to right with WALL_GAP_M between frames. */
export function hangPositions(widths: readonly number[], gap = WALL_GAP_M): number[] {
	return widths.reduce<number[]>((xs, width, i) => {
		const x = i === 0 ? 0 : xs[i - 1] + widths[i - 1] / 2 + gap + width / 2;
		return [...xs, x];
	}, []);
}

/**
 * How far through the gallery walk the page is (0..1), from where the gallery panel sits.
 * `panelLeft` is the panel's left edge on screen; the walk runs while the panel's extra width
 * (beyond one screen) scrolls past.
 */
export function walkProgress(panelLeft: number, panelWidth: number, viewportWidth: number) {
	const travel = panelWidth - viewportWidth;
	if (travel <= 0) return 0;
	return clamp(-panelLeft, 0, travel) / travel;
}

/** How far the pinned view must shift right inside the panel to stay on screen. */
export function pinShift(panelLeft: number, panelWidth: number, viewportWidth: number) {
	return clamp(-panelLeft, 0, Math.max(0, panelWidth - viewportWidth));
}

/** Eases 0..1 so motion slows to a stop at both ends. */
const smootherstep = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

/**
 * Camera x for a walk progress: it glides between neighbouring paintings and lingers in
 * front of each one, instead of sliding past at constant speed.
 */
export function cameraX(xs: readonly number[], progress: number): number {
	if (xs.length === 0) return 0;
	if (xs.length === 1) return xs[0];
	const t = clamp(progress, 0, 1) * (xs.length - 1);
	const i = Math.min(Math.floor(t), xs.length - 2);
	const eased = smootherstep(t - i);
	return xs[i] + (xs[i + 1] - xs[i]) * eased;
}

/** Index of the painting the walk is closest to. */
export function focusIndex(count: number, progress: number): number {
	if (count <= 1) return 0;
	return Math.round(clamp(progress, 0, 1) * (count - 1));
}

/** Walk progress that stops exactly in front of painting `index`. */
export function progressFor(index: number, count: number): number {
	if (count <= 1) return 0;
	return clamp(index, 0, count - 1) / (count - 1);
}

/** brightness of a piece out of the spotlight (1 = its true colours) */
export const SPOT_DIM = 0.32;
/** within this distance of the camera (m) a piece is fully lit */
const SPOT_FULL_M = 0.35;
/** beyond this distance (m) a piece is at SPOT_DIM; the next piece along hangs about 2 m away */
const SPOT_EDGE_M = 1.7;

/**
 * How lit a piece is (SPOT_DIM..1) at `distance` metres along the wall from the camera: the
 * piece in front of you is in the light, its neighbours fall back into the dark.
 */
export function spotlightLevel(distance: number): number {
	const t = clamp((Math.abs(distance) - SPOT_FULL_M) / (SPOT_EDGE_M - SPOT_FULL_M), 0, 1);
	return 1 - (1 - SPOT_DIM) * smootherstep(t);
}
