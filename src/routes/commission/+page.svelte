<script lang="ts">
	import SpikeHero from '#lib/components/SpikeHero.svelte';
	import ContactBlock from '#lib/components/ContactBlock.svelte';
	import InquiryForm from '#lib/components/InquiryForm.svelte';

	let { data, form } = $props();
</script>

<svelte:head>
	<title>commission me — aileen roper</title>
	<meta name="description" content="commission an original artwork from aileen roper." />
</svelte:head>

<SpikeHero
	title="commission me"
	subtitle="tell me a bit about what you have in mind and i'll get back to you."
/>

<main class="wrap">
	<div class="form-page">
		<InquiryForm kind="commission" {form} />
	</div>

	<ContactBlock heading="or reach out directly" contact={data.contact} />
</main>
