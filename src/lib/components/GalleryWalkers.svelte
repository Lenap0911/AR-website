<script lang="ts">
	import { onMount } from 'svelte';
	import { story } from '#lib/story/story.svelte.ts';
	import walkers from './walkers.generated.json';

	/**
	 * Five people walking up from the lower right of Aileen's portrait towards the gallery's name,
	 * each in its original shape (cut apart by scripts/build-story-graphics.mjs). They stand like
	 * steps along a path that climbs into the distance, so the further ones are smaller. They come
	 * in one by one as the story scrolls towards the gallery, and leave again one by one when it
	 * scrolls back. The path itself is set in layout.css (.gallery-walkers).
	 */

	/** where each figure's feet stand along the path: 0 = the portrait's corner, 1 = under the name */
	const STEPS = [0.04, 0.27, 0.5, 0.72, 0.92] as const;
	/** perspective: further up the path is further away, so smaller */
	const SCALES = [1.15, 1, 0.88, 0.78, 0.7] as const;
	/** size of one source pixel, in stage heights (the whole group drawn 0.65 of a stage wide) */
	const PIXEL = 0.65 / 1096;
	/** a figure appears once its middle has come this far in from the right of the screen */
	const REVEAL_AT = 0.8;

	const figures: HTMLImageElement[] = [];
	let shown = $state(0);

	/** How many figures, from the back of the line, have reached the reveal line. */
	function update() {
		const line = window.innerWidth * REVEAL_AT;
		let count = 0;
		for (const img of figures) {
			const box = img?.getBoundingClientRect();
			if (!box || box.width === 0 || box.left + box.width / 2 > line) break;
			count++;
		}
		shown = count;
	}

	// the story moves sideways with the page's scroll; story.offset follows it frame by frame
	$effect(() => {
		void story.offset;
		update();
	});

	onMount(() => {
		window.addEventListener('resize', update);
		update();
		return () => window.removeEventListener('resize', update);
	});
</script>

<div class="gallery-walkers" aria-hidden="true">
	{#each walkers as walker, i (walker.src)}
		<img
			bind:this={figures[i]}
			class:shown={i < shown}
			src={walker.src}
			alt=""
			width={walker.width}
			height={walker.height}
			loading="lazy"
			decoding="async"
			style:--t={STEPS[i]}
			style:--fw={walker.width * SCALES[i] * PIXEL}
			style:--fh={walker.height * SCALES[i] * PIXEL}
			style:--feet-y={walker.feetY}
		/>
	{/each}
</div>
