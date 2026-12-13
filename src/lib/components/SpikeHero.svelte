<script lang="ts">
	// png2, rotated: the heading nests in the gap between two of its spikes (see .spike-hero in layout.css)
	let { title, subtitle, level = 1 }: { title: string; subtitle: string; level?: 1 | 2 } = $props();
</script>

<section class="spike-hero">
	<div class="spike-visual">
		<img src="/images/png2-spike.PNG" alt="" />
		<div class="spike-text">
			<svelte:element this={`h${level}`} class="spike-title">{title}</svelte:element>
			<p>{subtitle}</p>
		</div>
	</div>
</section>
