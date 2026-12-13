<script lang="ts">
	import type { PanzoomObject } from '@panzoom/panzoom';
	import { artworkMeta, type Artwork } from '#lib/content/index.ts';

	/**
	 * One piece on its own, full screen, with zoom. Opens when `index` is a number; closing sets it
	 * back to null. It is a plain fixed overlay moved onto <body> (not a native <dialog>), so
	 * opening and closing never touch the page's scroll: the story stays exactly where it was.
	 * While open, the page behind is inert and does not scroll. Zoom: scroll wheel, pinch, double click/tap, or the + / − buttons; drag to look
	 * around once zoomed. As soon as it zooms in, the full-resolution file replaces the screen-sized
	 * one, so the detail is as sharp as the photo allows.
	 */
	interface Props {
		artworks: readonly Artwork[];
		index: number | null;
		/**
		 * asked to close (the close button, Escape): the gallery flies the piece back to the wall
		 * and then sets `index` to null. Without it the view just closes.
		 */
		onrequestclose?: () => void;
	}
	let { artworks, index = $bindable(), onrequestclose }: Props = $props();

	function requestClose() {
		if (onrequestclose) onrequestclose();
		else index = null;
	}

	const MAX_SCALE = 5;
	const DOUBLE_TAP_SCALE = 2.5;

	/** keys that would scroll the page behind the overlay */
	const SCROLL_KEYS = new Set([' ', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown']);

	let closeButton = $state<HTMLButtonElement>();
	let stage = $state<HTMLElement>();
	let target = $state<HTMLElement>();
	let panzoom: PanzoomObject | null = null;
	let scale = $state(1);
	let hiRes = $state(false);

	const piece = $derived(index == null ? undefined : artworks[index]);
	const count = $derived(artworks.length);
	const src = $derived(piece && (hiRes ? (piece.imageLarge ?? piece.image) : piece.image));
	const srcset = $derived(
		!hiRes && piece?.imageSmall && piece.image
			? `${piece.imageSmall} 640w, ${piece.image} 1280w`
			: undefined
	);

	/** what had focus before the view opened: it gets focus back, without scrolling, on close */
	let returnFocus: HTMLElement | null = null;

	const isOpen = $derived(index != null);

	/** Render the overlay on <body>: outside the story's moving track, so `fixed` means the screen. */
	function portal(node: HTMLElement) {
		document.body.append(node);
		return { destroy: () => node.remove() };
	}

	/** Wheel and touch over the overlay must not scroll the page behind (zoom handles its own). */
	function holdPage(node: HTMLElement) {
		const stop = (e: Event) => {
			if (e.cancelable) e.preventDefault();
		};
		node.addEventListener('wheel', stop, { passive: false });
		node.addEventListener('touchmove', stop, { passive: false });
		return {
			destroy() {
				node.removeEventListener('wheel', stop);
				node.removeEventListener('touchmove', stop);
			}
		};
	}

	// while open: the page behind is inert (focus stays in here), and on close focus goes back
	// to what had it, without scrolling, so the story does not jump
	$effect(() => {
		if (!isOpen) return;
		returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		const behind = [...document.body.children].filter(
			(el) => !el.classList.contains('viewer') && !el.hasAttribute('inert')
		);
		behind.forEach((el) => el.setAttribute('inert', ''));
		queueMicrotask(() => closeButton?.focus({ preventScroll: true }));
		return () => {
			behind.forEach((el) => el.removeAttribute('inert'));
			const back = returnFocus;
			returnFocus = null;
			if (!back?.isConnected) return;
			// marked so the story does not scroll to it (HorizontalStory's onFocusIn)
			back.setAttribute('data-quiet-focus', '');
			back.focus({ preventScroll: true });
			back.removeAttribute('data-quiet-focus');
		};
	});

	// a new piece starts unzoomed, from the screen-sized file
	$effect(() => {
		void index;
		hiRes = false;
		scale = 1;
		panzoom?.reset({ animate: false });
	});

	// panzoom is only downloaded once someone actually opens a piece
	$effect(() => {
		if (!target || !stage || index == null) return;
		const el = target;
		const wheelArea = stage;
		let cancelled = false;
		let onWheel: ((e: WheelEvent) => void) | undefined;
		const onZoom = (e: Event) => {
			scale = (e as CustomEvent<{ scale: number }>).detail.scale;
			if (scale > 1.05) hiRes = true;
		};

		import('@panzoom/panzoom')
			.then(({ default: Panzoom }) => {
				if (cancelled) return;
				panzoom = Panzoom(el, {
					minScale: 1,
					maxScale: MAX_SCALE,
					step: 0.5,
					panOnlyWhenZoomed: true,
					cursor: 'zoom-in'
				});
				onWheel = (e) => panzoom?.zoomWithWheel(e);
				wheelArea.addEventListener('wheel', onWheel, { passive: false });
				el.addEventListener('panzoomzoom', onZoom);
			})
			.catch((error: unknown) => console.warn('viewer: zoom unavailable', error));

		return () => {
			cancelled = true;
			if (onWheel) wheelArea.removeEventListener('wheel', onWheel);
			el.removeEventListener('panzoomzoom', onZoom);
			panzoom?.destroy();
			panzoom = null;
		};
	});

	function step(by: number) {
		if (index == null || count === 0) return;
		index = (index + by + count) % count;
	}

	function toggleZoom(e: MouseEvent) {
		if (!panzoom) return;
		if (scale > 1.05) panzoom.reset();
		else panzoom.zoomToPoint(DOUBLE_TAP_SCALE, { clientX: e.clientX, clientY: e.clientY });
	}

	function onKey(e: KeyboardEvent) {
		if (e.key === 'Escape') requestClose();
		else if (SCROLL_KEYS.has(e.key) && !(e.target instanceof HTMLButtonElement && e.key === ' ')) {
			// keep the page behind still (space still presses a focused button)
		} else if (e.key === 'ArrowRight') step(1);
		else if (e.key === 'ArrowLeft') step(-1);
		else if (e.key === '+' || e.key === '=') panzoom?.zoomIn();
		else if (e.key === '-') panzoom?.zoomOut();
		else return;
		e.preventDefault();
	}
</script>

{#if piece}
	<div
		class="viewer"
		role="dialog"
		aria-modal="true"
		aria-label={`${piece.title}, ${artworkMeta(piece)}`}
		tabindex="-1"
		use:portal
		use:holdPage
		onkeydown={onKey}
	>
		<div class="viewer-bar">
			<span class="count">{(index ?? 0) + 1} / {count}</span>
			<button type="button" class="close" bind:this={closeButton} onclick={requestClose}>
				Close
			</button>
		</div>

		<div class="viewer-stage" bind:this={stage} class:zoomed={scale > 1.05}>
			<div class="viewer-target" bind:this={target} ondblclick={toggleZoom} role="presentation">
				<img
					{src}
					{srcset}
					sizes="(min-width: 800px) 70vw, 100vw"
					alt={piece.imageAlt ?? piece.title}
					width={piece.imageWidth}
					height={piece.imageHeight}
					draggable="false"
				/>
			</div>
		</div>

		<div class="viewer-foot">
			<div class="caption">
				<span class="title">{piece.title}</span>
				<span class="meta">{artworkMeta(piece)}</span>
				{#if piece.priceEur != null}
					<a class="enquire" href="/inquire?artwork={encodeURIComponent(piece.slug)}">
						Ask about this piece
					</a>
				{/if}
			</div>
			<div class="controls">
				<button type="button" onclick={() => panzoom?.zoomOut()} disabled={scale <= 1.01}>
					<span aria-hidden="true">&minus;</span><span class="sr-only">Zoom out</span>
				</button>
				<button type="button" onclick={() => panzoom?.zoomIn()} disabled={scale >= MAX_SCALE}>
					<span aria-hidden="true">+</span><span class="sr-only">Zoom in</span>
				</button>
				<button type="button" onclick={() => step(-1)}>
					<span aria-hidden="true">&larr;</span><span class="sr-only">Previous piece</span>
				</button>
				<button type="button" onclick={() => step(1)}>
					<span aria-hidden="true">&rarr;</span><span class="sr-only">Next piece</span>
				</button>
			</div>
		</div>
	</div>
{/if}

<style>
	/* covers the whole screen, above the nav; the page behind does not move */
	.viewer {
		position: fixed;
		inset: 0;
		z-index: 1000;
		display: grid;
		grid-template-rows: auto 1fr auto;
		background: var(--bg-color);
		color: var(--text-color);
		overscroll-behavior: contain;
		outline: none;
	}

	.viewer-bar,
	.viewer-foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		padding: 16px 24px;
	}

	.count {
		color: var(--muted-color);
		font-size: 0.85rem;
	}

	.viewer-stage {
		position: relative;
		min-height: 0;
		overflow: hidden;
	}

	/* absolutely placed so the image's max-height can resolve against a real height */
	.viewer-target {
		position: absolute;
		inset: 0 24px;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.viewer-stage.zoomed .viewer-target {
		cursor: grab;
	}

	.viewer-stage.zoomed .viewer-target:active {
		cursor: grabbing;
	}

	.viewer img {
		max-width: 100%;
		max-height: 100%;
		width: auto;
		height: auto;
		object-fit: contain;
		user-select: none;
		/* the piece flies between the wall and here (see morph.ts) */
		view-transition-name: artwork;
		/* a soft drop, as if the piece were lifted off the wall */
		box-shadow: 0 24px 60px -20px rgb(0 0 0 / 0.8);
	}

	.caption {
		display: grid;
		gap: 2px;
		font-size: 0.9rem;
	}

	.caption .title {
		font-family: var(--font-heading);
		text-transform: lowercase; /* Patchwork is always lowercase; only the handwriting is cased */
		letter-spacing: normal;
		word-spacing: normal;
		font-size: 1.3rem;
	}

	.caption .meta {
		color: var(--muted-color);
	}

	.caption .enquire {
		margin-top: 4px;
		text-decoration: underline;
	}

	.controls {
		display: flex;
		gap: 8px;
	}

	.viewer button {
		min-width: 44px;
		height: 44px;
		padding: 0 12px;
		border: 1px solid var(--border-color);
		background: var(--surface-color);
		color: var(--text-color);
		font: inherit;
		cursor: pointer;
		transition:
			border-color 0.2s ease,
			color 0.2s ease;
	}

	.viewer button:hover:not(:disabled) {
		border-color: var(--accent-color);
		color: var(--accent-color);
	}

	.viewer button:disabled {
		opacity: 0.35;
		cursor: default;
	}

	@media (max-width: 640px) {
		.viewer-bar,
		.viewer-foot {
			padding: 12px 16px;
		}
		.viewer-foot {
			flex-direction: column;
			align-items: stretch;
		}
		.controls {
			justify-content: space-between;
		}
	}
</style>
