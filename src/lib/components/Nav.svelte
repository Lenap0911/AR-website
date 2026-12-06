<script lang="ts">
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { story, storyPanels, type PanelId } from '$lib/story/story.svelte';

	let open = $state(false);
	afterNavigate(() => (open = false));

	const onStory = $derived(page.url.pathname === '/');

	/** On the story page, slide to the part instead of reloading; elsewhere it's a normal link to /#id. */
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
		<span>aileen roper</span>
	</a>
	<button
		class="nav-toggle"
		aria-label="toggle menu"
		aria-expanded={open}
		aria-controls="nav-links"
		onclick={() => (open = !open)}
	>
		menu
	</button>
	<ul class="nav-links" class:open id="nav-links">
		{#each storyPanels as panel (panel.id)}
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
