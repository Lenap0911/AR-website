import { describe, expect, it } from 'vitest';
import { isOnScreen } from './morph';

describe('isOnScreen', () => {
	const W = 1000;
	const H = 800;

	it('is true for a rect fully inside the viewport', () => {
		expect(isOnScreen({ left: 100, top: 100, width: 200, height: 300 }, W, H)).toBe(true);
	});

	it('is false for a rect fully outside', () => {
		expect(isOnScreen({ left: 1200, top: 100, width: 200, height: 300 }, W, H)).toBe(false);
		expect(isOnScreen({ left: -400, top: 100, width: 200, height: 300 }, W, H)).toBe(false);
	});

	it('needs a good share of the rect to be visible', () => {
		// only 10% of it sticks into the viewport
		expect(isOnScreen({ left: 980, top: 100, width: 200, height: 300 }, W, H)).toBe(false);
		// half of it is visible
		expect(isOnScreen({ left: 900, top: 100, width: 200, height: 300 }, W, H)).toBe(true);
	});

	it('is false for an empty rect', () => {
		expect(isOnScreen({ left: 10, top: 10, width: 0, height: 100 }, W, H)).toBe(false);
	});
});
