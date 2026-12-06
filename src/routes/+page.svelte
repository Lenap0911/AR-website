<script lang="ts">
	import SpikeHero from '$lib/components/SpikeHero.svelte';
	import ContactBlock from '$lib/components/ContactBlock.svelte';

	let { data } = $props();
</script>

<svelte:head>
	<title>aileen roper</title>
	<meta
		name="description"
		content="aileen roper, visual artist based in amsterdam, the netherlands and donegal, ireland."
	/>
</svelte:head>

<SpikeHero
	title="aileen roper"
	subtitle="visual artist — amsterdam, the netherlands & donegal, ireland"
/>

<main class="wrap">
	<section class="about-section">
		<div class="photo">
			<!-- png3: add the file to static/images and set `portrait` in src/lib/content/local.ts -->
			{#if data.settings.portrait}
				<img src={data.settings.portrait} alt="portrait of aileen roper" />
			{:else}
				<div class="placeholder-img">portrait.jpg (png3) goes here</div>
			{/if}
		</div>
		<div class="text">
			<h2>about me</h2>
			<p>
				hi! my name is aileen roper, a visual artist based in amsterdam, the netherlands and
				donegal, ireland.
			</p>
			<p>
				i like an intuitive process of taking in the nature and colours around me to inspire my
				work. i also allow the medium to guide me, therefore organic patterns and faces usually show
				up. working primarily with oil paints, pastels and ink, being a self taught artist allows me
				to follow my instincts. i enjoy constant experimentation and testing different mediums.
			</p>
		</div>
	</section>

	<ContactBlock heading="contact me" contact={data.contact} id="contact" />
</main>
