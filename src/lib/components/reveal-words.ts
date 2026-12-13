/**
 * Svelte action: shows a block of text word by word, like it is being typed, the first time it
 * scrolls into view. Without JS, or with reduced motion, the text is simply there.
 *
 *   <div use:revealWords>...</div>
 */

const WORD_CLASS = 'reveal-word';
/** how much of the block must be on screen before it starts */
const VISIBLE_SHARE = 0.4;

/** Wraps every word under `root` in a span carrying its position as --i. */
function wrapWords(root: HTMLElement): number {
	const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
	const texts: Text[] = [];
	for (let node = walker.nextNode(); node; node = walker.nextNode()) texts.push(node as Text);

	let index = 0;
	for (const text of texts) {
		const parts = (text.textContent ?? '').split(/(\s+)/);
		if (!parts.some((part) => part.trim())) continue;
		const pieces = parts.map((part) => {
			if (!part.trim()) return document.createTextNode(part);
			const word = document.createElement('span');
			word.className = WORD_CLASS;
			word.style.setProperty('--i', String(index++));
			word.textContent = part;
			return word;
		});
		text.replaceWith(...pieces);
	}
	return index;
}

export function revealWords(node: HTMLElement) {
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
	if (!('IntersectionObserver' in window)) return;

	wrapWords(node);
	node.classList.add('reveal-pending');

	const watch = new IntersectionObserver(
		([entry]) => {
			if (!entry.isIntersecting) return;
			node.classList.add('revealed');
			watch.disconnect();
		},
		{ threshold: VISIBLE_SHARE }
	);
	watch.observe(node);

	return {
		destroy() {
			watch.disconnect();
		}
	};
}

/**
 * Svelte action: adds `in-view` the first time the element scrolls into view, for CSS to
 * transition from. Without JS, or with reduced motion, it is added straight away.
 */
export function revealOnView(node: HTMLElement, visibleShare = 0.25) {
	if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
		node.classList.add('in-view');
		return;
	}
	node.classList.add('reveal-pending');
	const watch = new IntersectionObserver(
		([entry]) => {
			if (!entry.isIntersecting) return;
			node.classList.add('in-view');
			watch.disconnect();
		},
		{ threshold: visibleShare }
	);
	watch.observe(node);
	return {
		destroy() {
			watch.disconnect();
		}
	};
}
