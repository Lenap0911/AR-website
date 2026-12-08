<script lang="ts">
	import type { Snippet } from 'svelte';
	import Graphic from './Graphic.svelte';
	import InkGrow from './InkGrow.svelte';
	import { revealWords } from './reveal-words';

	/**
	 * The opening of the horizontal story: graphic 2 as the centrepiece, then graphic 1 sliding in
	 * from the right and melting into it, carrying the introduction text (pass it in as children).
	 * Renders two .panel sections, so it must sit directly inside <HorizontalStory>.
	 * On phones the story stacks, and graphic 1 simply lies underneath graphic 2.
	 */
	let { children }: { children?: Snippet } = $props();

	/**
	 * Intro layers from scripts/build-hero-intro.mjs: graphic 2 drawn up in its own path order.
	 * The last frame is the whole figure and stays; on wide screens it replaces the <Graphic> below.
	 */
	const BUILD_FRAMES = [1, 2, 3, 4, 5, 6] as const;
	const FINAL_FRAME = BUILD_FRAMES.at(-1);

</script>

<section class="panel panel-hero" id="intro" aria-labelledby="hero-name">
	<p class="hero-tag">visual artist, amsterdam / donegal</p>
	<!-- the intro opens on the eyes, then builds the figure up around them (see .hero-art) -->
	<div class="hero-art">
		{#each BUILD_FRAMES as k (k)}
			<img
				class="hero-layer hero-build"
				style:--step={k}
				src="/images/graphics/intro/build-{k}.webp"
				alt=""
				width="1920"
				height="1080"
				fetchpriority={k === FINAL_FRAME ? 'high' : 'auto'}
				decoding="async"
			/>
		{/each}
		<Graphic
			n={2}
			alt="a soft grey figure built from overlapping circles, curled up like a sleeping animal"
			sizes="100vw"
			priority
		/>
		<img
			class="hero-layer hero-eyes"
			src="/images/graphics/intro/eyes.webp"
			alt=""
			width="3840"
			height="2160"
			fetchpriority="high"
			decoding="async"
		/>
	</div>
	<h1 class="hero-name" id="hero-name">aileen<br />roper</h1>
	<p class="scroll-hint" aria-hidden="true">scroll &rarr;</p>
</section>

<section class="panel panel-hero-ink" data-part="intro" aria-label="introduction">
	<!-- on wide screens the ink grows out from one patch before the page settles (see .ink-art) -->
	<div class="ink-art">
		<Graphic
			n={1}
			alt="rough ink texture, like scraped paint or a torn wall"
			sizes="180vh"
			class="ink-texture"
		/>
		<InkGrow />
	</div>
	{#if children}
		<div class="hero-intro" use:revealWords>{@render children()}</div>
	{/if}
</section>
