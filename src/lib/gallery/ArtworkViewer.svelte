<script lang="ts">
	import type { PanzoomObject } from '@panzoom/panzoom';
	import { artworkMeta, type Artwork } from '#lib/content/index.ts';

	/**
	 * One piece on its own, full screen, with zoom. Opens when `index` is a number; closing sets it
	 * back to null. Zoom: scroll wheel, pinch, double click/tap, or the + / − buttons; drag to look
	 * around once zoomed. As soon as it zooms in, the full-resolution file replaces the screen-sized
	 * one, so the detail is as sharp as the photo allows.
	 */
	interface Props {
		artworks: readonly Artwork[];
		index: number | null;
	}
	let { artworks, index = $bindable() }: Props = $props();

	const MAX_SCALE = 5;
	const DOUBLE_TAP_SCALE = 2.5;

	let dialog: HTMLDialogElement;
	let stage = $state<HTMLElement>();
	let target = $state<HTMLElement>();
	let panzoom: PanzoomObject | null = null;
	let scale = $state(1);
	let hiRes = $state(false);

	const piece = $derived(index == null ? undefined : artworks[index]);
	const count = $derived(artworks.length);
	const src = $derived(piece && (hiRes ? (piece.imageLarge ?? piece.image) : piece.image));
	const srcset = $derived(
		!hiRes && piece?.imageSmall && piece.image ? `${piece.imageSmall} 640w, ${piece.image} 1280w` : undefined
	);

	// open and close the native dialog with `index`
	$effect(() => {
		if (index != null && !dialog.open) dialog.showModal();
		if (index == null && dialog.open) dialog.close();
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
		if (e.key === 'ArrowRight') step(1);
		else if (e.key === 'ArrowLeft') step(-1);
		else if (e.key === '+' || e.key === '=') panzoom?.zoomIn();
		else if (e.key === '-') panzoom?.zoomOut();
		else return;
		e.preventDefault();
	}
</script>

<dialog
	bind:this={dialog}
	class="viewer"
	aria-label={piece ? `${piece.title}, ${artworkMeta(piece)}` : 'artwork'}
	onclose={() => (index = null)}
	onkeydown={onKey}
>
	{#if piece}
		<div class="viewer-bar">
			<span class="count">{(index ?? 0) + 1} / {count}</span>
			<button type="button" class="close" onclick={() => (index = null)}>close</button>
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
						ask about this piece
					</a>
				{/if}
			</div>
			<div class="controls">
				<button type="button" onclick={() => panzoom?.zoomOut()} disabled={scale <= 1.01}>
					<span aria-hidden="true">&minus;</span><span class="sr-only">zoom out</span>
				</button>
				<button type="button" onclick={() => panzoom?.zoomIn()} disabled={scale >= MAX_SCALE}>
					<span aria-hidden="true">+</span><span class="sr-only">zoom in</span>
				</button>
				<button type="button" onclick={() => step(-1)}>
					<span aria-hidden="true">&larr;</span><span class="sr-only">previous piece</span>
				</button>
				<button type="button" onclick={() => step(1)}>
					<span aria-hidden="true">&rarr;</span><span class="sr-only">next piece</span>
				</button>
			</div>
		</div>
	{/if}
</dialog>

<style>
	.viewer {
		width: 100vw;
		max-width: none;
		height: 100dvh;
		max-height: none;
		margin: 0;
		padding: 0;
		border: 0;
		background: var(--bg-color);
		color: var(--text-color);
	}

	.viewer[open] {
		display: grid;
		grid-template-rows: auto 1fr auto;
	}

	.viewer::backdrop {
		background: var(--bg-color);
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
