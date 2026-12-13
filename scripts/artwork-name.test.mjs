import { describe, expect, it } from 'vitest';
import { orientSize, parseArtworkName } from './artwork-name.mjs';

describe('parseArtworkName', () => {
	it('reads order, title, year, medium and a cm size', () => {
		expect(parseArtworkName('1 Untitled 2026 Oil on paper 56x76cm.png')).toEqual({
			order: 1,
			slug: '1-untitled-2026',
			title: 'untitled',
			year: 2026,
			medium: 'oil on paper',
			widthCm: 56,
			heightCm: 76,
			paper: undefined
		});
	});

	it('copes with a missing space after the number', () => {
		const piece = parseArtworkName('25Untitled 2026 Ink and Soft pastel A3 paper.png');
		expect(piece?.order).toBe(25);
		expect(piece?.title).toBe('untitled');
	});

	it('turns a paper size into cm and keeps the paper name', () => {
		const piece = parseArtworkName('21 Self Portrait 2026 Soft Pastel A4 paper.png');
		expect(piece).toMatchObject({
			title: 'self portrait',
			medium: 'soft pastel on paper',
			widthCm: 21,
			heightCm: 29.7,
			paper: 'A4'
		});
	});

	it('squashes double spaces in the medium', () => {
		const piece = parseArtworkName('22 Untitled 2026 Ink and Soft Pastel  A2 paper.png');
		expect(piece?.medium).toBe('ink and soft pastel on paper');
	});

	it('keeps a medium with no size', () => {
		const piece = parseArtworkName('5 Untitled 2026 Oil on canvas.png');
		expect(piece).toMatchObject({ medium: 'oil on canvas', widthCm: undefined });
	});

	it('returns null for files that do not follow the pattern', () => {
		expect(parseArtworkName('notes.txt')).toBeNull();
		expect(parseArtworkName('Untitled 2026 Oil.png')).toBeNull();
	});
});

describe('orientSize', () => {
	it('swaps a portrait size for a landscape photo', () => {
		expect(orientSize(20, 30, 1126 / 930)).toEqual({ widthCm: 30, heightCm: 20 });
	});

	it('leaves a matching size alone', () => {
		expect(orientSize(56, 76, 933 / 1280)).toEqual({ widthCm: 56, heightCm: 76 });
	});

	it('leaves square photos alone', () => {
		expect(orientSize(30, 30, 1)).toEqual({ widthCm: 30, heightCm: 30 });
	});
});
