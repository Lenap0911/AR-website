<script lang="ts">
	import { onMount } from 'svelte';
	import { Canvas } from '@threlte/core';

	let { image }: { image: string } = $props();

	// three.js + the scene are only downloaded on pages that show one
	let Scene = $state.raw<typeof import('./ArtworkScene.svelte').default | null>(null);
	onMount(async () => {
		Scene = (await import('./ArtworkScene.svelte')).default;
	});
</script>

<div class="artwork-canvas">
	{#if Scene}
		<Canvas>
			{#key image}
				<Scene {image} />
			{/key}
		</Canvas>
	{/if}
</div>

<style>
	.artwork-canvas {
		width: 100%;
		aspect-ratio: 4 / 3;
		max-height: 70vh;
		touch-action: none;
	}
</style>
