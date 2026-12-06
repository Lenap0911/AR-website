<script lang="ts">
	import type { Artwork } from '#lib/content/index.ts';

	let { artwork }: { artwork: Artwork } = $props();
</script>

{#if artwork.image}
	<img src={artwork.image} alt={artwork.imageAlt ?? artwork.title} loading="lazy" />
{:else}
	<div class="placeholder-img">{artwork.placeholderLabel ?? artwork.title}</div>
{/if}
