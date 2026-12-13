<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { currentPanel, trackOffset, wrapperHeight } from './geometry';
	import { isPanelId, story, type PanelId } from './story.svelte';

	/** dialogs and full-screen overlays: focus moving in or out of them must not scroll the story */
	const MODAL = 'dialog, [role="dialog"]';

	/**
	 * One-page story: the page scrolls vertically as normal, and a pinned stage slides the
	 * panels sideways in step. On small screens the panels simply stack vertically.
	 * Children are the panels: <section class="panel" id="...">.
	 */
	let { children }: { children: Snippet } = $props();

	const stacked = new MediaQuery('max-width: 640px');
	const reducedMotion = new MediaQuery('prefers-reduced-motion: reduce');

	let outer: HTMLElement;
	let stage: HTMLElement;
	let track: HTMLElement;

	let height = $state<string | undefined>(undefined);
	let offset = $state(0);
	let distance = 0;

	const panels = () => [...track.querySelectorAll<HTMLElement>(':scope > .panel')];

	/** Where the stage pins (its CSS `top`, i.e. under the nav). Not offsetTop: that moves while it sticks. */
	const pinTop = () => parseFloat(getComputedStyle(stage).top) || 0;

	/** Vertical scroll position at which the track has shifted by `x`. */
	const scrollYFor = (x: number) =>
		outer.getBoundingClientRect().top + window.scrollY - pinTop() + x;

	function update() {
		if (stacked.current) return;
		const scrolledPast = pinTop() - outer.getBoundingClientRect().top;
		offset = trackOffset(scrolledPast, distance);
		story.offset = offset;
		story.progress = distance > 0 ? offset / distance : 0;
		const list = panels();
		const panel =
			list[
				currentPanel(
					list.map((p) => p.offsetLeft),
					offset,
					window.innerWidth,
					distance
				)
			];
		// a panel can belong to a part without being its start, e.g. data-part="intro"
		const id = panel?.dataset.part ?? panel?.id;
		story.current = id && isPanelId(id) ? id : null;
	}

	function measure() {
		if (stacked.current) {
			height = undefined;
			offset = 0;
			story.offset = 0;
			return;
		}
		distance = track.scrollWidth - window.innerWidth;
		height = `${wrapperHeight(distance, stage.clientHeight)}px`;
		update();
	}

	function goTo(id: PanelId) {
		const panel = track.querySelector<HTMLElement>(`#${id}`);
		if (!panel) return;
		const behavior = reducedMotion.current ? 'instant' : 'smooth';
		if (stacked.current) {
			panel.scrollIntoView({ behavior });
			return;
		}
		window.scrollTo({ top: scrollYFor(Math.min(panel.offsetLeft, distance)), behavior });
	}

	/** Keyboard users: when Tab lands on something off to the side, scroll the story to it. */
	function onFocusIn(e: FocusEvent) {
		if (stacked.current || !(e.target instanceof HTMLElement)) return;
		// not for focus inside a dialog or overlay (the zoom view is fixed, always on screen),
		// nor for focus handed back when one closes: that would yank the story sideways
		if (e.target.closest(MODAL) || e.target.hasAttribute('data-quiet-focus')) return;
		if (e.relatedTarget instanceof Element && e.relatedTarget.closest(MODAL)) return;
		const box = e.target.getBoundingClientRect();
		if (box.left >= 0 && box.right <= window.innerWidth) return;
		// the element's position along the track, with a little breathing room on its left
		const x = box.left + offset - 48;
		window.scrollTo({ top: scrollYFor(Math.max(0, Math.min(x, distance))), behavior: 'instant' });
	}

	/** Sideways trackpad swipes move the story too. */
	function onWheel(e: WheelEvent) {
		// defaultPrevented: something inside (the zoom view) already used the wheel
		if (e.defaultPrevented || stacked.current || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
		window.scrollBy({ top: e.deltaX, behavior: 'instant' });
	}

	onMount(() => {
		let frame = 0;
		const onScroll = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(update);
		};
		const resize = new ResizeObserver(measure);
		resize.observe(track);
		resize.observe(document.documentElement);
		window.addEventListener('scroll', onScroll, { passive: true });

		measure();
		story.goTo = goTo;
		// arriving at /#gallery etc.
		const hash = decodeURIComponent(location.hash.slice(1));
		if (isPanelId(hash)) requestAnimationFrame(() => goTo(hash));

		return () => {
			cancelAnimationFrame(frame);
			resize.disconnect();
			window.removeEventListener('scroll', onScroll);
			story.goTo = null;
			story.current = null;
			story.progress = 0;
			story.offset = 0;
		};
	});

	// switching between stacked and sideways (rotating a tablet, resizing the window)
	$effect(() => {
		void stacked.current;
		if (track) measure();
	});
</script>

<div class="story" class:stacked={stacked.current} bind:this={outer} style:height>
	<div class="story-stage" bind:this={stage}>
		<div
			class="story-track"
			bind:this={track}
			style:transform={stacked.current ? undefined : `translate3d(${-offset}px, 0, 0)`}
			onfocusin={onFocusIn}
			onwheel={onWheel}
		>
			{@render children()}
		</div>
	</div>
</div>

{#if !stacked.current}
	<div class="story-progress" aria-hidden="true">
		<div style:transform="scaleX({story.progress})"></div>
	</div>
{/if}

<noscript>
	<!-- without JavaScript the story just stacks vertically -->
	<style>
		.story-stage {
			position: static !important;
			height: auto !important;
		}
		.story-track {
			flex-direction: column !important;
			width: auto !important;
		}
		.story .panel {
			width: auto !important;
			height: auto !important;
		}
	</style>
</noscript>
