<script lang="ts">
	import SpikeHero from '#lib/components/SpikeHero.svelte';
	import ArtworkImage from '#lib/components/ArtworkImage.svelte';
	import InquiryForm from '#lib/components/InquiryForm.svelte';
	import { artworkMeta } from '#lib/content/index.ts';

	let { data, form } = $props();
</script>

<svelte:head>
	<title>Ask about {data.artwork.title} — Aileen Roper</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<SpikeHero title={data.artwork.title} subtitle={artworkMeta(data.artwork)} />

<main class="wrap">
	<div class="form-page">
		<div class="card" style="max-width: 220px">
			<ArtworkImage artwork={data.artwork} />
		</div>
		<InquiryForm kind="artwork" artwork={data.artwork} {form} />
	</div>
</main>
