import { describe, expect, it } from 'vitest';
import { esc, renderEmail, subject } from './email';
import type { Inquiry } from './schema';

const commission: Inquiry = {
	kind: 'commission',
	name: 'Sam',
	email: 'sam@example.com',
	message: 'line one\nline two',
	medium: 'oil',
	size: '',
	budget: '150-300',
	deadline: ''
};

describe('esc', () => {
	it('escapes html and keeps line breaks', () => {
		expect(esc(`<b>"a" & 'b'</b>\nc`)).toBe(
			'&lt;b&gt;&quot;a&quot; &amp; &#39;b&#39;&lt;/b&gt;<br>c'
		);
	});
});

describe('renderEmail', () => {
	it('uses readable labels and skips empty fields', () => {
		const html = renderEmail(commission, 'id-1');
		expect(html).toContain('oil paint');
		expect(html).toContain('€150 – €300');
		expect(html).not.toContain('>size<');
		expect(html).toContain('line one<br>line two');
	});

	it('escapes user input so it cannot inject html', () => {
		const html = renderEmail({ ...commission, name: '<script>x</script>' }, 'id-1');
		expect(html).not.toContain('<script>');
		expect(html).toContain('&lt;script&gt;');
	});

	it('mentions attachments only when there are some', () => {
		expect(renderEmail(commission, 'id', undefined, 2)).toContain('2 reference image(s)');
		expect(renderEmail(commission, 'id')).not.toContain('reference image');
	});

	it('names the artwork for artwork inquiries', () => {
		const d: Inquiry = {
			kind: 'artwork',
			artwork: 'yo-mama',
			name: 'Sam',
			email: 's@x.co',
			message: 'hi'
		};
		expect(subject(d, 'yo mama')).toBe('inquiry about "yo mama" from Sam');
		expect(renderEmail(d, 'id', 'yo mama')).toContain('yo mama');
	});
});
