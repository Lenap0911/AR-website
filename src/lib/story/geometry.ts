/** Pure maths for the horizontal story, kept apart so it can be unit-tested. */

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * How far the track is shifted left, given how far the story's top edge has scrolled
 * past the sticky line (`scrolledPast`) and how much wider the track is than the screen.
 */
export const trackOffset = (scrolledPast: number, distance: number) =>
	clamp(scrolledPast, 0, Math.max(0, distance));

/** Height the outer wrapper needs so that scrolling it fully moves the track by `distance`. */
export const wrapperHeight = (distance: number, stageHeight: number) =>
	Math.max(0, distance) + stageHeight;

/**
 * Which panel counts as "current": the last one whose left edge has passed
 * the middle of the screen, or the very last panel once the story has reached its end
 * (a narrow last panel never gets to the middle). `lefts` are panel offsets inside the track.
 */
export function currentPanel(
	lefts: readonly number[],
	offset: number,
	viewportWidth: number,
	distance: number
) {
	if (lefts.length && offset >= distance - 1) return lefts.length - 1;
	const line = offset + viewportWidth / 2;
	let index = 0;
	lefts.forEach((left, i) => {
		if (left <= line) index = i;
	});
	return index;
}
