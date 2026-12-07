<script lang="ts">
	import { onMount } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { Canvas } from '@threlte/core';
	import { artworkMeta, type Artwork } from '#lib/content/index.ts';
	import ArtworkCard from '#lib/components/ArtworkCard.svelte';
	import { story } from '#lib/story/story.svelte.ts';
	import { focusIndex, pinShift, progressFor, walkProgress } from './layout';

	/**
	 * The 3D gallery panel of the home story. The panel is several screens wide; while it scrolls
	 * past, the 3D view stays pinned on screen and the page's own scroll walks the camera along
	 * the wall. When the story stacks (phones) the panel is one screen tall and the buttons walk.
	 */
	let { artworks }: { artworks: readonly Artwork[] } = $props();

	/** scroll distance per piece, in screen widths */
	const SCREENS_PER_PIECE = 0.7;

	const stacked = new MediaQuery('max-width: 640px');
	const reducedMotion = new MediaQuery('prefers-reduced-motion: reduce');

	let panel: HTMLElement;
	// where the panel sits on the story track, measured on resize (transforms do not move these)
	let box = $state({ left: 0, width: 0, viewport: 1 });
	let stackedIndex = $state(0);
	let pointer = $state({ x: 0, y: 0 });
	let near = $state(false);
	let webgl = $state<boolean | null>(null);

	// three.js and the scene are only downloaded once the gallery is close to the screen
	let Scene = $state.raw<typeof import('./GalleryScene.svelte').default | null>(null);

	// Follows story.offset, the same value that moves the track, so the pinned view moves in the
	// very same frame as the panels (measuring the panel on scroll lags a frame and drifts).
	const panelLeft = $derived(box.left - story.offset);
	const shift = $derived(stacked.current ? 0 : pinShift(panelLeft, box.width, box.viewport));
	const scrollProgress = $derived(walkProgress(panelLeft, box.width, box.viewport));

	const count = $derived(artworks.length);
	const progress = $derived(stacked.current ? progressFor(stackedIndex, count) : scrollProgress);
	const focus = $derived(focusIndex(count, progress));
	const current = $derived(artworks[focus]);
	const width = $derived(
		stacked.current ? undefined : `${100 * (1 + Math.max(0, count - 1) * SCREENS_PER_PIECE)}vw`
	);

	function measure() {
		box = { left: panel.offsetLeft, width: panel.offsetWidth, viewport: window.innerWidth };
	}

	/** Walk to a piece: on the sideways story by scrolling the page, when stacked directly. */
	function goTo(index: number) {
		const target = Math.max(0, Math.min(index, count - 1));
		if (stacked.current) {
			stackedIndex = target;
			return;
		}
		const travel = box.width - box.viewport;
		const delta = progressFor(target, count) * travel - shift;
		window.scrollBy({ top: delta, behavior: reducedMotion.current ? 'instant' : 'smooth' });
	}

	function onPointerMove(e: PointerEvent) {
		const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
		pointer = {
			x: ((e.clientX - box.left) / box.width) * 2 - 1,
			y: ((e.clientY - box.top) / box.height) * 2 - 1
		};
	}

	function hasWebGL() {
		try {
			return !!document.createElement('canvas').getContext('webgl2');
		} catch {
			return false;
		}
	}

	onMount(() => {
		webgl = hasWebGL();
		// the panel's place on the track changes when anything before it or the window resizes
		const resize = new ResizeObserver(measure);
		resize.observe(panel.parentElement ?? panel);
		resize.observe(document.documentElement);
		measure();

		// mount the 3D view within about a screen of being visible, drop it when far away
		const watch = new IntersectionObserver(
			([entry]) => {
				near = entry.isIntersecting;
				if (near && webgl && !Scene) {
					import('./GalleryScene.svelte')
						.then((m) => (Scene = m.default))
						.catch((error: unknown) => {
							console.warn('gallery: could not load the 3D scene', error);
							webgl = false;
						});
				}
			},
			{ rootMargin: '100% 100% 100% 100%' }
		);
		watch.observe(panel);

		return () => {
			resize.disconnect();
			watch.disconnect();
		};
	});

	$effect(() => {
		void stacked.current;
		if (panel) measure();
	});
</script>

<section
	class="panel panel-gallery"
	id="gallery"
	aria-labelledby="gallery-heading"
	bind:this={panel}
	style:width
>
	<div class="gallery-view" style:transform="translate3d({shift}px, 0, 0)">
		{#if webgl === false}
			<!-- no WebGL: the same pieces as a plain row -->
			<div class="gallery-fallback card-row">
				{#each artworks as artwork (artwork.slug)}
					<ArtworkCard {artwork} enquire={artwork.priceEur != null} />
				{/each}
			</div>
		{:else}
			<div class="gallery-canvas" aria-hidden="true" onpointermove={onPointerMove}>
				{#if Scene && near}
					<Canvas shadows dpr={[1, 1.75]}>
						<Scene {artworks} {progress} {pointer} reducedMotion={reducedMotion.current} />
					</Canvas>
				{/if}
			</div>
			<div class="gallery-grain" aria-hidden="true"></div>
		{/if}

		<header class="gallery-head">
			<h2 id="gallery-heading">gallery</h2>
			<p>
				{stacked.current ? 'use the arrows to walk the wall' : 'keep scrolling to walk the wall'}
			</p>
		</header>

		{#if current && webgl !== false}
			<div class="gallery-label" aria-live="polite">
				<span class="count">{focus + 1} / {count}</span>
				<span class="title">{current.title}</span>
				<span class="meta">{artworkMeta(current)}</span>
				{#if current.priceEur != null}
					<a class="enquire" href="/inquire?artwork={encodeURIComponent(current.slug)}">
						ask about this piece
					</a>
				{/if}
			</div>

			<div class="gallery-steps">
				<button type="button" onclick={() => goTo(focus - 1)} disabled={focus === 0}>
					<span aria-hidden="true">&larr;</span>
					<span class="sr-only">previous piece</span>
				</button>
				<button type="button" onclick={() => goTo(focus + 1)} disabled={focus >= count - 1}>
					<span aria-hidden="true">&rarr;</span>
					<span class="sr-only">next piece</span>
				</button>
			</div>
		{/if}
	</div>

	<!-- the 3D view is hidden from screen readers; this list is what they get -->
	{#if webgl !== false}
		<ul class="sr-only">
			{#each artworks as artwork (artwork.slug)}
				<li>{artwork.title}, {artworkMeta(artwork)}</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	/* the room is lit its own way, so its text keeps fixed colours whatever the site theme is */
	.panel-gallery {
		--gallery-ink: #1a1a1a;
		--gallery-ink-dim: #5f5a54;
		--gallery-plate: rgb(255 255 255 / 0.88);
		--gallery-line: #d4cec6;
		padding: 0 !important;
		overflow: hidden;
		color: var(--gallery-ink);
	}

	.gallery-view {
		position: absolute;
		inset: 0 auto 0 0;
		width: 100vw;
		will-change: transform;
		background: #e9e5df;
	}

	.gallery-canvas {
		position: absolute;
		inset: 0;
		touch-action: pan-y;
	}

	/* film grain over the scene (CSS only, no post-processing library) */
	.gallery-grain {
		position: absolute;
		inset: -50%;
		pointer-events: none;
		opacity: 0.09;
		mix-blend-mode: multiply;
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
		animation: grain 0.9s steps(4) infinite;
	}

	@keyframes grain {
		0% {
			transform: translate(0, 0);
		}
		25% {
			transform: translate(-3%, 2%);
		}
		50% {
			transform: translate(2%, -3%);
		}
		75% {
			transform: translate(-2%, -1%);
		}
	}

	.gallery-head {
		position: absolute;
		top: 24px;
		left: 6vw;
		pointer-events: none;
	}

	.gallery-head h2 {
		font-size: clamp(1.3rem, 2.4vw, 2rem);
		margin: 0 0 4px;
		color: var(--gallery-ink);
	}

	.gallery-head p {
		margin: 0;
		color: var(--gallery-ink-dim);
	}

	/* the museum wall label */
	.gallery-label {
		position: absolute;
		left: 6vw;
		bottom: 40px;
		display: grid;
		gap: 2px;
		max-width: 280px;
		padding: 12px 16px;
		background: var(--gallery-plate);
		border: 1px solid var(--gallery-line);
		font-size: 0.85rem;
	}

	.gallery-label .count {
		color: var(--gallery-ink-dim);
		font-size: 0.75rem;
		letter-spacing: 0.08em;
	}

	.gallery-label .title {
		font-weight: bold;
	}

	.gallery-label .meta {
		color: var(--gallery-ink-dim);
	}

	.gallery-label .enquire {
		margin-top: 6px;
		color: var(--gallery-ink);
		text-decoration: underline;
	}

	.gallery-steps {
		position: absolute;
		right: 6vw;
		bottom: 40px;
		display: flex;
		gap: 8px;
	}

	.gallery-steps button {
		width: 44px;
		height: 44px;
		border: 1px solid var(--gallery-ink);
		background: var(--gallery-plate);
		color: var(--gallery-ink);
		font-size: 1.1rem;
		cursor: pointer;
	}

	.gallery-steps button:disabled {
		opacity: 0.35;
		cursor: default;
	}

	.gallery-fallback {
		position: absolute;
		inset: 96px 6vw 40px;
		overflow-x: auto;
		align-items: center;
	}

	@media (max-width: 640px) {
		.panel-gallery {
			height: 85svh !important;
		}
		.gallery-view {
			width: 100%;
		}
		.gallery-head {
			left: 24px;
		}
		.gallery-label {
			left: 24px;
			right: 96px;
			bottom: 24px;
		}
		.gallery-steps {
			right: 24px;
			bottom: 24px;
			flex-direction: column;
		}
		.panel-gallery:has(.gallery-fallback) {
			height: auto !important;
		}
		.panel-gallery:has(.gallery-fallback) .gallery-view {
			position: static;
		}
		.gallery-fallback {
			position: static;
			padding: 96px 24px 24px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.gallery-grain {
			animation: none;
		}
	}
</style>
