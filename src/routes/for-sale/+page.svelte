<script lang="ts">
	import SpikeHero from '$lib/components/SpikeHero.svelte';
	import ArtworkCard from '$lib/components/ArtworkCard.svelte';
	import ContactBlock from '$lib/components/ContactBlock.svelte';

	let { data } = $props();
</script>

<svelte:head>
	<title>for sale — aileen roper</title>
	<meta name="description" content="original artworks by aileen roper, currently available." />
</svelte:head>

<SpikeHero title="for sale" subtitle="original artworks currently available" />

<main class="wrap">
	<div class="card-grid">
		{#each data.artworks as artwork (artwork.slug)}
			<ArtworkCard {artwork} enquire />
		{/each}
	</div>

	<ContactBlock heading="interested in a piece?" contact={data.contact} />
</main>
