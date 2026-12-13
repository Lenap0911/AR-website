/**
 * The colours of the studio glows (scripts/build-studio-assets.mjs, scripts/build-magic-light.mjs),
 * after a soft neon reference (references/54d57b735ea5db0c82d45275b2d734fc.jpg): colour only in
 * the outer band of a glow, a warm bone inside, nearly white at the core.
 */

/** Colour by closeness to the glow's source: 0 = far (nothing), 1 = the core. */
export const GLOW_STOPS = [
	{ at: 0.0, rgb: [190, 232, 160], a: 0 },
	{ at: 0.1, rgb: [190, 232, 160], a: 0.12 }, // soft lime, near the site's accent
	{ at: 0.28, rgb: [168, 156, 252], a: 0.26 }, // lavender
	{ at: 0.46, rgb: [250, 150, 196], a: 0.38 }, // pink
	{ at: 0.62, rgb: [255, 200, 178], a: 0.46 }, // peach
	{ at: 0.82, rgb: [244, 236, 224], a: 0.6 }, // bone
	{ at: 1.0, rgb: [255, 250, 242], a: 0.8 }
];

export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);
export const clamp01 = (t) => Math.min(1, Math.max(0, t));

/** { rgb, a } for a closeness 0..1, eased between the stops. */
export function glowColour(v) {
	const i = GLOW_STOPS.findIndex((stop) => stop.at >= v);
	if (i <= 0) return { rgb: GLOW_STOPS[0].rgb, a: GLOW_STOPS[0].a };
	const lo = GLOW_STOPS[i - 1];
	const hi = GLOW_STOPS[i];
	const t = smooth((v - lo.at) / (hi.at - lo.at));
	return { rgb: lo.rgb.map((c, k) => mix(c, hi.rgb[k], t)), a: mix(lo.a, hi.a, t) };
}

/**
 * RGBA pixels for a closeness field (one byte per pixel). A whisper of random noise breaks up
 * 8-bit banding in the smooth gradients.
 */
export function colourField(field) {
	const out = Buffer.alloc(field.length * 4);
	for (let i = 0; i < field.length; i++) {
		const dither = (Math.random() - 0.5) / 255;
		const { rgb, a } = glowColour(clamp01(field[i] / 255 + dither));
		out[i * 4] = rgb[0];
		out[i * 4 + 1] = rgb[1];
		out[i * 4 + 2] = rgb[2];
		out[i * 4 + 3] = Math.round(a * 255);
	}
	return out;
}
