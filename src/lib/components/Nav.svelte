<script lang="ts">
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { story, storyPanels, type PanelId } from '#lib/story/story.svelte.ts';

	let open = $state(false);

	afterNavigate(({ shallow, type }) => {
		if (shallow && type === 'goto') return;

		return (open = false);
	});

	const onStory = $derived(page.url.pathname === '/');
	// "available now" only shows while something is available (see the root +layout.ts)
	const links = $derived(
		storyPanels.filter((panel) => panel.id !== 'available' || page.data.hasAvailable)
	);

	function jump(e: MouseEvent, id: PanelId) {
		if (!onStory || !story.goTo) return;
		e.preventDefault();
		open = false;
		story.goTo(id);
	}
</script>

<nav class="navbar">
	<a class="logo" href="/#intro" onclick={(e) => jump(e, 'intro')}>
		<img src="/images/png1.PNG" alt="" />
		<span>Aileen Roper</span>
	</a>
	<button
		class="nav-toggle"
		aria-label="Toggle menu"
		aria-expanded={open}
		aria-controls="nav-links"
		onclick={() => (open = !open)}
	>
		menu
	</button>

	<ul class="nav-links" class:open id="nav-links">
		{#each links as panel (panel.id)}
			<li>
				<a
					href="/#{panel.id}"
					onclick={(e) => jump(e, panel.id)}
					aria-current={onStory && story.current === panel.id ? 'location' : undefined}
				>
					{panel.label}
				</a>
			</li>
		{/each}
	</ul>
</nav>
