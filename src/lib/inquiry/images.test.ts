import { describe, expect, it } from 'vitest';
import { sniffImage } from './images';

const bytes = (...b: number[]) => new Uint8Array([...b, ...new Array(16).fill(0)]);

describe('sniffImage', () => {
	it('recognises jpeg, png and webp by their first bytes', () => {
		expect(sniffImage(bytes(0xff, 0xd8, 0xff))).toEqual({ type: 'image/jpeg', ext: 'jpg' });
		expect(sniffImage(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toEqual({
			type: 'image/png',
			ext: 'png'
		});
		const webp = new TextEncoder().encode('RIFF\0\0\0\0WEBPVP8 ');
		expect(sniffImage(webp)).toEqual({ type: 'image/webp', ext: 'webp' });
	});

	it('rejects anything else, whatever it claims to be', () => {
		expect(sniffImage(new TextEncoder().encode('MZ\x90\0 this is an exe'))).toBeNull();
		expect(sniffImage(new Uint8Array([]))).toBeNull();
	});
});
