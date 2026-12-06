<script lang="ts">
	// Not linked from the nav: a sandbox for trying 3D ideas before they go on real pages.
	import ArtworkCanvas from '#lib/three/ArtworkCanvas.svelte';
</script>

<svelte:head>
	<title>lab — aileen roper</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="wrap">
	<h1>lab</h1>
	<p>3d test scene (three.js + threlte). drag to orbit, scroll to zoom.</p>
	<ArtworkCanvas image="/images/png2.PNG" />
</main>
