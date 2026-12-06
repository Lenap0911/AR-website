<script lang="ts">
	import SpikeHero from '$lib/components/SpikeHero.svelte';
	import ArtworkCard from '$lib/components/ArtworkCard.svelte';

	let { data } = $props();
</script>

<svelte:head>
	<title>portfolio — aileen roper</title>
	<meta name="description" content="a selection of past work by aileen roper." />
</svelte:head>

<SpikeHero title="portfolio" subtitle="a selection of past work" />

<main class="wrap">
	<div class="card-grid">
		{#each data.artworks as artwork (artwork.slug)}
			<ArtworkCard {artwork} />
		{/each}
	</div>
</main>
