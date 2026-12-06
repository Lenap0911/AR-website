<script lang="ts">
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';

	const links = [
		{ href: '/', label: 'home' },
		{ href: '/for-sale', label: 'for sale' },
		{ href: '/portfolio', label: 'portfolio' },
		{ href: '/commission', label: 'commission me' }
	];

	let open = $state(false);
	afterNavigate(() => (open = false));
</script>

<nav class="navbar">
	<a class="logo" href="/">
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
		{#each links as link (link.href)}
			<li>
				<a href={link.href} aria-current={page.url.pathname === link.href ? 'page' : undefined}>
					{link.label}
				</a>
			</li>
		{/each}
	</ul>
</nav>
