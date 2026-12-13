import { describe, expect, it } from 'vitest';
import {
	DEFAULT_SIZE_M,
	MIN_LONG_SIDE_M,
	cameraX,
	focusIndex,
	hangPositions,
	parseSizeM,
	pinShift,
	progressFor,
	SPOT_DIM,
	spotlightLevel,
	walkProgress,
	wallSize
} from './layout';

describe('parseSizeM', () => {
	it('reads centimetres as metres', () => {
		expect(parseSizeM('40 x 50 cm')).toEqual({ width: 0.4, height: 0.5 });
	});

	it('reads decimals, commas, × and no spaces', () => {
		expect(parseSizeM('21x29.7cm')).toEqual({ width: 0.21, height: 0.297 });
		expect(parseSizeM('21,5 × 30')).toEqual({ width: 0.215, height: 0.3 });
	});

	it('reads metres and millimetres', () => {
		expect(parseSizeM('1 x 1.2 m')).toEqual({ width: 1, height: 1.2 });
		expect(parseSizeM('300 x 400 mm')).toEqual({ width: 0.3, height: 0.4 });
	});

	it('returns null for missing or unreadable sizes', () => {
		expect(parseSizeM(undefined)).toBeNull();
		expect(parseSizeM('large')).toBeNull();
		expect(parseSizeM('0 x 40 cm')).toBeNull();
	});
});

describe('wallSize', () => {
	it('keeps the shape of the stated size, scaled up to the minimum', () => {
		const size = wallSize('40 x 50 cm', 3);
		expect(size.height).toBeCloseTo(MIN_LONG_SIDE_M);
		expect(size.width / size.height).toBeCloseTo(0.8);
	});

	it('leaves stated sizes above the minimum alone', () => {
		expect(wallSize('1.2 x 1.5 m')).toEqual({ width: 1.2, height: 1.5 });
	});

	it('falls back to the image shape, fitted inside a square of the default height', () => {
		expect(wallSize(undefined, 2)).toEqual({ width: 1.1, height: 0.55 });
		expect(wallSize(undefined, 0.5)).toEqual({ width: 0.55, height: 1.1 });
	});

	it('falls back to the default size', () => {
		expect(wallSize(undefined)).toEqual(DEFAULT_SIZE_M);
	});
});

describe('hangPositions', () => {
	it('spaces centres by half widths plus the gap', () => {
		expect(hangPositions([1, 2, 1], 0.5)).toEqual([0, 2, 4]);
	});

	it('handles none and one', () => {
		expect(hangPositions([])).toEqual([]);
		expect(hangPositions([0.4])).toEqual([0]);
	});
});

describe('walkProgress and pinShift', () => {
	it('is 0 before the panel reaches the left edge', () => {
		expect(walkProgress(300, 4000, 1000)).toBe(0);
		expect(pinShift(300, 4000, 1000)).toBe(0);
	});

	it('follows the panel as it scrolls past', () => {
		expect(walkProgress(-1500, 4000, 1000)).toBe(0.5);
		expect(pinShift(-1500, 4000, 1000)).toBe(1500);
	});

	it('stops at the end of the panel', () => {
		expect(walkProgress(-9000, 4000, 1000)).toBe(1);
		expect(pinShift(-9000, 4000, 1000)).toBe(3000);
	});

	it('is 0 when the panel is no wider than the screen', () => {
		expect(walkProgress(-50, 800, 1000)).toBe(0);
		expect(pinShift(-50, 800, 1000)).toBe(0);
	});
});

describe('cameraX', () => {
	const xs = [0, 2, 6];

	it('stands in front of the first and last painting at the ends', () => {
		expect(cameraX(xs, 0)).toBe(0);
		expect(cameraX(xs, 1)).toBe(6);
	});

	it('stands exactly in front of each painting at its progress', () => {
		expect(cameraX(xs, 0.5)).toBe(2);
	});

	it('is halfway between two paintings halfway between them', () => {
		expect(cameraX(xs, 0.25)).toBeCloseTo(1);
	});

	it('lingers near a painting just after it', () => {
		// 10% of the way to the next painting moves the camera less than 10%
		expect(cameraX(xs, 0.05)).toBeLessThan(0.2);
	});

	it('clamps progress and handles short lists', () => {
		expect(cameraX(xs, -1)).toBe(0);
		expect(cameraX(xs, 2)).toBe(6);
		expect(cameraX([], 0.5)).toBe(0);
		expect(cameraX([3], 0.5)).toBe(3);
	});
});

describe('focusIndex and progressFor', () => {
	it('picks the nearest painting', () => {
		expect(focusIndex(5, 0)).toBe(0);
		expect(focusIndex(5, 0.3)).toBe(1);
		expect(focusIndex(5, 1)).toBe(4);
		expect(focusIndex(1, 0.7)).toBe(0);
	});

	it('round-trips with progressFor', () => {
		for (let i = 0; i < 5; i++) expect(focusIndex(5, progressFor(i, 5))).toBe(i);
		expect(progressFor(9, 5)).toBe(1);
		expect(progressFor(0, 1)).toBe(0);
	});
});

describe('spotlightLevel', () => {
	it('fully lights the piece in front of the camera', () => {
		expect(spotlightLevel(0)).toBe(1);
		expect(spotlightLevel(-0.2)).toBe(1);
	});

	it('dims pieces further along the wall, on either side', () => {
		expect(spotlightLevel(2)).toBeCloseTo(SPOT_DIM);
		expect(spotlightLevel(-2)).toBeCloseTo(SPOT_DIM);
	});

	it('falls off smoothly in between', () => {
		const mid = spotlightLevel(1);
		expect(mid).toBeLessThan(1);
		expect(mid).toBeGreaterThan(SPOT_DIM);
		expect(spotlightLevel(0.8)).toBeGreaterThan(spotlightLevel(1.2));
	});
});
