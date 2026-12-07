<script lang="ts">
	import type { Snippet } from 'svelte';
	import Graphic from './Graphic.svelte';

	/**
	 * The opening of the horizontal story: graphic 2 as the centrepiece, then graphic 1 sliding in
	 * from the right and melting into it, carrying the introduction text (pass it in as children).
	 * Renders two .panel sections, so it must sit directly inside <HorizontalStory>.
	 * On phones the story stacks, and graphic 1 simply lies underneath graphic 2.
	 */
	let { children }: { children?: Snippet } = $props();
</script>

<section class="panel panel-hero" id="intro" aria-labelledby="hero-name">
	<p class="hero-tag">visual artist, amsterdam / donegal</p>
	<Graphic
		n={2}
		alt="a soft grey figure built from overlapping circles, curled up like a sleeping animal"
		sizes="100vw"
		priority
	/>
	<h1 class="hero-name" id="hero-name">aileen<br />roper</h1>
	<p class="scroll-hint" aria-hidden="true">scroll &rarr;</p>
</section>

<section class="panel panel-hero-ink" data-part="intro" aria-label="introduction">
	<Graphic
		n={1}
		alt="rough ink texture, like scraped paint or a torn wall"
		sizes="180vh"
		class="ink-texture"
	/>
	{#if children}
		<div class="hero-intro">{@render children()}</div>
	{/if}
</section>
