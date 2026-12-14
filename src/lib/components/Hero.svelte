<script lang="ts">
	import type { Snippet } from 'svelte';
	import Graphic from './Graphic.svelte';
	import InkGrow from './InkGrow.svelte';
	import { revealOnView, revealWords } from './reveal-words';

	/**
	 * The opening of the horizontal story: graphic 2 as the centrepiece, then the studio: graphic 1
	 * with its strokes glowing in colour near the ink's source, Aileen at work over its right end
	 * with light rising from her hands, and the introduction text (pass it in as children).
	 * Renders two .panel sections, so it must sit directly inside <HorizontalStory>.
	 * On phones the story stacks, and the studio lies underneath graphic 2.
	 * Images: scripts/build-studio-assets.mjs and scripts/build-magic-light.mjs.
	 */
	let { children }: { children?: Snippet } = $props();

	/**
	 * Colour in the studio: the glow on the ink's strokes, and the light from her hands in colour.
	 * Off for now: no ink glow, and the light shows in black and white. Set to true to bring the
	 * colour back (images and styles are all still there).
	 */
	const SHOW_COLOUR = false;

	/**
	 * Intro layers from scripts/build-hero-intro.mjs: graphic 2 drawn up in its own path order.
	 * The last frame is the whole figure and stays; on wide screens it replaces the <Graphic> below.
	 */
	const BUILD_FRAMES = [1, 2, 3, 4, 5, 6] as const;
	const FINAL_FRAME = BUILD_FRAMES.at(-1);

</script>

<section class="panel panel-hero" id="intro" aria-labelledby="hero-name">
	<p class="hero-tag">Visual artist based in the North-West of Ireland</p>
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
			alt="A soft grey figure built from overlapping circles, curled up like a sleeping animal"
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
	<!-- dark ink pouring down between the figure and the studio (see .home-ink) -->
	<img
		class="home-ink"
		src="/images/graphics/story/home-ink-1920.webp"
		srcset="/images/graphics/story/home-ink-1920.webp 1920w, /images/graphics/story/home-ink-2880.webp 2880w"
		sizes="180vh"
		alt=""
		width="1920"
		height="1080"
		decoding="async"
	/>
	<h1 class="hero-name" id="hero-name">Aileen<br />Roper</h1>
	<p class="scroll-hint" aria-hidden="true">Scroll &rarr;</p>
</section>

<section class="panel panel-hero-ink" data-part="intro" aria-label="About Aileen">
	<!-- on wide screens the ink grows out from one patch before the page settles (see .ink-art) -->
	<div class="ink-art">
		<Graphic
			n={1}
			alt="Rough ink texture, like scraped paint or a torn wall"
			sizes="180vh"
			class="ink-texture"
		/>
		<InkGrow />
		{#if SHOW_COLOUR}
			<!-- the ink's own strokes take the glow's colours near its source (see .ink-glow) -->
			<div class="ink-glow" aria-hidden="true"></div>
		{/if}
	</div>
	<figure class="studio-portrait" use:revealOnView>
		<img
			src="/images/graphics/studio/portrait-900.webp"
			srcset="/images/graphics/studio/portrait-900.webp 429w, /images/graphics/studio/portrait-1600.webp 763w"
			sizes="(max-width: 640px) 80vw, 50vh"
			alt="Aileen Roper in her studio, pouring paint at the worktable"
			width="763"
			height="1600"
			loading="lazy"
			decoding="async"
		/>
	</figure>
	<!-- light rising from her hands, curling out over the ink and past her (see .studio-magic) -->
	<img
		class="studio-magic"
		class:mono={!SHOW_COLOUR}
		src="/images/graphics/studio/magic.webp"
		alt=""
		width="1700"
		height="950"
		loading="lazy"
		decoding="async"
	/>
	<!-- people walking up from her portrait towards the gallery (see .gallery-walkers) -->
	<img
		class="gallery-walkers"
		src="/images/graphics/story/walkers.webp"
		alt=""
		width="1096"
		height="792"
		loading="lazy"
		decoding="async"
		use:revealOnView
	/>
	{#if children}
		<div class="hero-intro" use:revealWords>{@render children()}</div>
	{/if}
</section>
