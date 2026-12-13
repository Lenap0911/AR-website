import { budgets, labelOf, mediums, type Inquiry } from './schema';

/** Escapes text for the HTML email body. */
export const esc = (v: string | number) =>
	String(v)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;')
		.replace(/\n/g, '<br>');

type Row = [label: string, value: string];

function rows(d: Inquiry, artworkTitle?: string): Row[] {
	const base: Row[] = [
		['name', d.name],
		['email', d.email]
	];
	if (d.kind === 'artwork') return [...base, ['artwork', artworkTitle ?? d.artwork]];
	return [
		...base,
		['medium', labelOf(mediums, d.medium)],
		['size', d.size],
		['budget', labelOf(budgets, d.budget)],
		['deadline', d.deadline]
	];
}

export function subject(d: Inquiry, artworkTitle?: string) {
	return d.kind === 'artwork'
		? `inquiry about "${artworkTitle ?? d.artwork}" from ${d.name}`
		: `commission request from ${d.name}`;
}

/** Plain, client-safe HTML email: every user value is escaped. */
export function renderEmail(d: Inquiry, id: string, artworkTitle?: string, imageCount = 0) {
	const table = rows(d, artworkTitle)
		.filter(([, v]) => v !== '')
		.map(
			([k, v]) =>
				`<tr><td style="padding:4px 16px 4px 0;color:#6b6b6b;vertical-align:top">${esc(k)}</td><td style="padding:4px 0">${esc(v)}</td></tr>`
		)
		.join('');
	const images = imageCount
		? `<p style="color:#6b6b6b">${imageCount} reference image(s) attached.</p>`
		: '';
	return `<div style="font-family:system-ui,sans-serif;color:#1a1a1a;max-width:640px">
		<h2 style="font-size:18px;margin:0 0 12px">${esc(subject(d, artworkTitle))}</h2>
		<table style="border-collapse:collapse;font-size:14px">${table}</table>
		<p style="margin:20px 0 0;font-size:14px">${esc(d.message)}</p>
		${images}
		<p style="margin-top:28px;font:11px monospace;color:#6b6b6b">reply to this email to answer ${esc(d.name)} directly · id ${esc(id)}</p>
	</div>`;
}
