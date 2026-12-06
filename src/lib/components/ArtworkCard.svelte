<script lang="ts">
	import { artworkMeta, type Artwork } from '#lib/content/index.ts';
	import ArtworkImage from './ArtworkImage.svelte';

	let { artwork, enquire = false }: { artwork: Artwork; enquire?: boolean } = $props();
</script>

<div class="card">
	<ArtworkImage {artwork} />
	<div class="caption">
		<div class="title">{artwork.title}</div>
		<div class="meta">{artworkMeta(artwork)}</div>
		{#if enquire}
			<a class="enquire" href="/inquire?artwork={encodeURIComponent(artwork.slug)}">
				ask about this piece
			</a>
		{/if}
	</div>
</div>
