<script lang="ts">
	/**
	 * One of Aileen's graphics, from the renders made by scripts/optimize-graphics.mjs.
	 * The browser picks AVIF (or WebP) at the width it needs; the raw SVGs are far too heavy to show.
	 */
	const WIDTHS = [960, 1920, 2880] as const;

	interface Props {
		/** the N in "GRAPHIC<N> 01 Artboard 1.svg" */
		n: 1 | 2 | 3 | 4;
		alt: string;
		/** how wide it is shown, as a CSS `sizes` value */
		sizes?: string;
		/** true for the first thing on screen: load it straight away */
		priority?: boolean;
		class?: string;
	}

	let { n, alt, sizes = '100vw', priority = false, class: className }: Props = $props();

	const srcset = (format: 'avif' | 'webp') =>
		WIDTHS.map((w) => `/images/graphics/graphic-${n}-${w}.${format} ${w}w`).join(', ');
</script>

<picture class={className}>
	<source type="image/avif" srcset={srcset('avif')} {sizes} />
	<source type="image/webp" srcset={srcset('webp')} {sizes} />
	<img
		src="/images/graphics/graphic-{n}-1920.webp"
		{alt}
		width="1920"
		height="1080"
		loading={priority ? 'eager' : 'lazy'}
		fetchpriority={priority ? 'high' : 'auto'}
		decoding="async"
	/>
</picture>
