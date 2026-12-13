<script lang="ts">
	import './layout.css';
	import { page } from '$app/state';
	import { dev } from '$app/env';
	import Nav from '#lib/components/Nav.svelte';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href="/images/png1.PNG" type="image/png" />
	<meta property="og:site_name" content="Aileen Roper" />
	<meta property="og:type" content="website" />
	<!--
		Vercel Web Analytics, the plain-script install (no npm package: @vercel/analytics does not
		support SvelteKit 3 yet). Vercel serves this path once Analytics is enabled for the project;
		the script also counts client-side page changes. Not loaded in dev, where the path does not exist.
	-->
	{#if !dev}
		<script>
			window.va =
				window.va ||
				function () {
					(window.vaq = window.vaq || []).push(arguments);
				};
		</script>
		<script defer src="/_vercel/insights/script.js"></script>
	{/if}
</svelte:head>

<Nav />

{@render children()}

<!-- the story page has its own footer line in the last panel -->
{#if page.url.pathname !== '/'}
	<footer>&copy; Aileen Roper</footer>
{/if}
