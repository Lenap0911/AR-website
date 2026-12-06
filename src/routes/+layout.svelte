<script lang="ts">
	import './layout.css';
	import Nav from '$lib/components/Nav.svelte';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href="/images/png1.PNG" type="image/png" />
	<meta property="og:site_name" content="aileen roper" />
	<meta property="og:type" content="website" />
</svelte:head>

<Nav />

{@render children()}

<footer>&copy; aileen roper</footer>
