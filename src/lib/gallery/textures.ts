/**
 * Textures for the paintings. Browser-only: imported by the lazily loaded scene.
 * Until an artwork has an `image`, it hangs as a striped placeholder card, the 3D twin of
 * the .placeholder-img boxes used elsewhere on the site.
 */
import { CanvasTexture, SRGBColorSpace, TextureLoader, type Texture } from 'three';
import type { Artwork } from '#lib/content/index.ts';

const PLACEHOLDER_PX = 512;
const STRIPE_PX = 18;

export function placeholderTexture(artwork: Artwork, aspect: number): Texture {
	const canvas = document.createElement('canvas');
	canvas.width = PLACEHOLDER_PX;
	canvas.height = Math.round(PLACEHOLDER_PX / aspect);
	const ctx = canvas.getContext('2d');
	if (ctx) {
		ctx.fillStyle = '#f4f4f4';
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		ctx.strokeStyle = '#e4e4e4';
		ctx.lineWidth = STRIPE_PX / 2;
		for (let x = -canvas.height; x < canvas.width; x += STRIPE_PX) {
			ctx.beginPath();
			ctx.moveTo(x, canvas.height);
			ctx.lineTo(x + canvas.height, 0);
			ctx.stroke();
		}
		ctx.fillStyle = '#6b6b6b';
		ctx.font = '28px system-ui, sans-serif';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(artwork.placeholderLabel ?? artwork.title, canvas.width / 2, canvas.height / 2);
	}
	const texture = new CanvasTexture(canvas);
	texture.colorSpace = SRGBColorSpace;
	return texture;
}

const loader = new TextureLoader();

/** Loads an artwork's real image. Rejects if the file is missing, so the placeholder stays. */
export async function imageTexture(url: string): Promise<Texture> {
	const texture = await loader.loadAsync(url);
	texture.colorSpace = SRGBColorSpace;
	texture.anisotropy = 8;
	return texture;
}
