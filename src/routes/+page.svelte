<script lang="ts">
	import Hero from '#lib/components/Hero.svelte';
	import ArtworkCard from '#lib/components/ArtworkCard.svelte';
	import InquiryForm from '#lib/components/InquiryForm.svelte';
	import HorizontalStory from '#lib/story/HorizontalStory.svelte';
	import GalleryPanel from '#lib/gallery/GalleryPanel.svelte';

	let { data } = $props();
</script>

<svelte:head>
	<title>aileen roper</title>
	<meta
		name="description"
		content="aileen roper, visual artist based in the north-west of ireland. paintings, pastels and ink."
	/>
</svelte:head>

<HorizontalStory>
	<!-- aileen's intro, in two holders placed in open patches of the ink (see .hero-intro) -->
	<Hero>
		<p class="intro-first">
			Aileen Roper is a visual artist working across multiple mediums, with a primary focus on
			oil paint.
		</p>
		<p class="intro-second">
			Her intuitive and experimental work explores distorted textures and patterns that replicate
			nature, alongside darker works exploring perception and interpersonal turmoil.
		</p>
	</Hero>

	{#if data.gallery.length}
		<GalleryPanel artworks={data.gallery} />
	{/if}

	{#if data.available.length}
		<section class="panel panel-works" id="available" aria-labelledby="available-heading">
			<header class="panel-head">
				<h2 id="available-heading">available now</h2>
				<p>original pieces you can take home</p>
			</header>
			<div class="card-row">
				{#each data.available as artwork (artwork.slug)}
					<ArtworkCard {artwork} enquire />
				{/each}
			</div>
		</section>
	{/if}

	<section class="panel panel-commission" id="commission" aria-labelledby="commission-heading">
		<header class="panel-head">
			<h2 id="commission-heading">commission me</h2>
			<p>tell me a bit about what you have in mind and i'll get back to you.</p>
		</header>
		<InquiryForm kind="commission" action="/commission" form={null} />
	</section>

	<section class="panel panel-contact" id="contact" aria-labelledby="contact-heading">
		<h2 id="contact-heading">say hi</h2>
		<div class="details">
			<a href="mailto:{data.contact.email}">{data.contact.email}</a>
			<a href="https://instagram.com/{data.contact.instagram}" rel="noopener" target="_blank">
				@{data.contact.instagram}
			</a>
		</div>
		<p class="copyright">&copy; aileen roper</p>
	</section>
</HorizontalStory>
