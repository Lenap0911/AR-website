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
		content="aileen roper, visual artist based in amsterdam, the netherlands and donegal, ireland."
	/>
</svelte:head>

<HorizontalStory>
	<!-- draft intro text: aileen to rewrite -->
	<Hero>
		<p>paintings, pastels and ink, made by feel.</p>
		<p>
			faces and organic patterns turn up whether i invite them or not. this is where they end up.
		</p>
	</Hero>

	<section class="panel panel-about" id="about" aria-labelledby="about-heading">
		<div class="about-section">
			<div class="photo">
				<!-- png3: add the file to static/images and set `portrait` in src/lib/content/local.ts -->
				{#if data.settings.portrait}
					<img src={data.settings.portrait} alt="portrait of aileen roper" />
				{:else}
					<div class="placeholder-img">portrait.jpg (png3) goes here</div>
				{/if}
			</div>
			<div class="text">
				<h2 id="about-heading">about me</h2>
				<p>
					hi! my name is aileen roper, a visual artist based in amsterdam, the netherlands and
					donegal, ireland.
				</p>
				<p>
					i like an intuitive process of taking in the nature and colours around me to inspire my
					work. i also allow the medium to guide me, therefore organic patterns and faces usually
					show up. working primarily with oil paints, pastels and ink, being a self taught artist
					allows me to follow my instincts. i enjoy constant experimentation and testing different
					mediums.
				</p>
			</div>
		</div>
	</section>

	{#if data.gallery.length}
		<GalleryPanel artworks={data.gallery} />
	{/if}

	<section class="panel panel-works" id="for-sale" aria-labelledby="for-sale-heading">
		<header class="panel-head">
			<h2 id="for-sale-heading">for sale</h2>
			<p>original artworks currently available</p>
		</header>
		<div class="card-row">
			{#each data.forSale as artwork (artwork.slug)}
				<ArtworkCard {artwork} enquire />
			{/each}
		</div>
	</section>

	<section class="panel panel-works" id="portfolio" aria-labelledby="portfolio-heading">
		<header class="panel-head">
			<h2 id="portfolio-heading">portfolio</h2>
			<p>a selection of past work</p>
		</header>
		<div class="card-row">
			{#each data.portfolio as artwork (artwork.slug)}
				<ArtworkCard {artwork} />
			{/each}
		</div>
	</section>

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
