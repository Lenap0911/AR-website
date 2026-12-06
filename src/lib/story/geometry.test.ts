import { describe, expect, it } from 'vitest';
import { currentPanel, trackOffset, wrapperHeight } from './geometry';

describe('trackOffset', () => {
	it('follows the scroll between the start and the end of the story', () => {
		expect(trackOffset(-50, 3000)).toBe(0);
		expect(trackOffset(1200, 3000)).toBe(1200);
		expect(trackOffset(5000, 3000)).toBe(3000);
	});

	it('never shifts when the track fits on screen', () => {
		expect(trackOffset(400, -200)).toBe(0);
	});
});

describe('wrapperHeight', () => {
	it('adds the horizontal distance to the stage height', () => {
		expect(wrapperHeight(3000, 800)).toBe(3800);
		expect(wrapperHeight(-100, 800)).toBe(800);
	});
});

describe('currentPanel', () => {
	const lefts = [0, 1400, 2400, 4000];

	it('picks the panel crossing the middle of the screen', () => {
		expect(currentPanel(lefts, 0, 1400, 4000)).toBe(0);
		expect(currentPanel(lefts, 700, 1400, 4000)).toBe(1);
		expect(currentPanel(lefts, 1600, 1400, 4000)).toBe(1);
		expect(currentPanel(lefts, 1800, 1400, 4000)).toBe(2);
	});

	it('counts the last panel as current at the end of the story, even if it is narrow', () => {
		// last panel starts at 4000 but the story ends at 3000: it never reaches the middle line
		expect(currentPanel(lefts, 3000, 1400, 3000)).toBe(3);
		expect(currentPanel(lefts, 2990, 1400, 3000)).toBe(2);
	});
});
