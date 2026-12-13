<script lang="ts">
	import SpikeHero from '#lib/components/SpikeHero.svelte';
	import ContactBlock from '#lib/components/ContactBlock.svelte';
	import InquiryForm from '#lib/components/InquiryForm.svelte';

	let { data, form } = $props();
</script>

<svelte:head>
	<title>Commission me — Aileen Roper</title>
	<meta name="description" content="Commission an original artwork from Aileen Roper." />
</svelte:head>

<SpikeHero
	title="Commission me"
	subtitle="Tell me a bit about what you have in mind and I'll get back to you."
/>

<main class="wrap">
	<div class="form-page">
		<InquiryForm kind="commission" {form} />
	</div>

	<ContactBlock heading="Or reach out directly" contact={data.contact} />
</main>
