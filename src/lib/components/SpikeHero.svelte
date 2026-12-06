<script lang="ts">
	// png2, rotated: the heading nests in the gap between two of its spikes (see .spike-hero in layout.css)
	let { title, subtitle }: { title: string; subtitle: string } = $props();
</script>

<section class="spike-hero">
	<div class="spike-visual">
		<img src="/images/png2-spike.PNG" alt="" />
		<div class="spike-text">
			<h1>{title}</h1>
			<p>{subtitle}</p>
		</div>
	</div>
</section>
