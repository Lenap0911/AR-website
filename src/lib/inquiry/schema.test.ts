import { describe, expect, it } from 'vitest';
import { checkImages, inquirySchema, MAX_IMAGE_BYTES } from './schema';

const commission = {
	kind: 'commission',
	name: 'Sam',
	email: 'sam@example.com',
	message: 'a portrait of my dog',
	medium: 'oil',
	budget: '150-300'
};

const errorsOf = (input: unknown) => {
	const r = inquirySchema.safeParse(input);
	return r.success
		? {}
		: Object.fromEntries(r.error.issues.map((i) => [i.path.join('.'), i.message]));
};

describe('inquirySchema', () => {
	it('accepts a minimal commission and fills optional fields', () => {
		const r = inquirySchema.parse(commission);
		expect(r).toMatchObject({ kind: 'commission', size: '', deadline: '' });
	});

	it('trims whitespace', () => {
		expect(inquirySchema.parse({ ...commission, name: '  Sam  ' }).name).toBe('Sam');
	});

	it('rejects a bad email and blank required fields with codes', () => {
		expect(errorsOf({ ...commission, email: 'nope', message: '   ' })).toEqual({
			email: 'email',
			message: 'required'
		});
	});

	it('rejects unknown medium/budget values', () => {
		expect(errorsOf({ ...commission, medium: 'crayon', budget: 'free' })).toEqual({
			medium: 'required',
			budget: 'required'
		});
	});

	it('validates the deadline format but allows it empty', () => {
		expect(errorsOf({ ...commission, deadline: 'tomorrow' })).toEqual({ deadline: 'date' });
		expect(errorsOf({ ...commission, deadline: '' })).toEqual({});
		expect(errorsOf({ ...commission, deadline: '2099-01-31' })).toEqual({});
	});

	it('reports missing fields as required (no-JS / bot submits)', () => {
		expect(errorsOf({ kind: 'commission' })).toMatchObject({ name: 'required', email: 'required' });
	});

	it('rejects overly long input', () => {
		expect(errorsOf({ ...commission, message: 'x'.repeat(5001) })).toEqual({ message: 'too_long' });
	});

	it('accepts an artwork inquiry without commission fields', () => {
		const r = inquirySchema.parse({
			kind: 'artwork',
			artwork: 'yo-mama',
			name: 'Sam',
			email: 'sam@example.com',
			message: 'is it still available?'
		});
		expect(r.kind).toBe('artwork');
	});

	it('requires the artwork on an artwork inquiry', () => {
		expect(
			errorsOf({ kind: 'artwork', name: 'Sam', email: 'sam@example.com', message: 'hi' })
		).toEqual({ artwork: 'required' });
	});

	it('rejects an unknown kind', () => {
		expect(inquirySchema.safeParse({ ...commission, kind: 'spam' }).success).toBe(false);
	});
});

describe('checkImages', () => {
	const img = (over = {}) => ({ name: 'a.jpg', type: 'image/jpeg', size: 1000, ...over });

	it('accepts up to three small images', () => {
		expect(checkImages([])).toBeNull();
		expect(checkImages([img(), img(), img()])).toBeNull();
	});

	it('rejects too many, too big or wrong type', () => {
		expect(checkImages([img(), img(), img(), img()])).toBe('too_many');
		expect(checkImages([img({ size: MAX_IMAGE_BYTES + 1 })])).toBe('image');
		expect(checkImages([img({ type: 'application/pdf' })])).toBe('image');
	});
});

describe('review fixes', () => {
	it('rejects impossible and past deadlines', () => {
		expect(errorsOf({ ...commission, deadline: '2099-02-31' })).toEqual({ deadline: 'date' });
		expect(errorsOf({ ...commission, deadline: '2020-01-01' })).toEqual({ deadline: 'past' });
	});

	it('rejects emails that smuggle in extra addresses', () => {
		expect(errorsOf({ ...commission, email: 'a@b.co,x@y.co' })).toEqual({ email: 'email' });
		expect(errorsOf({ ...commission, email: 'a@b.co;x@y.co' })).toEqual({ email: 'email' });
	});

	it('flattens line breaks in single-line fields', () => {
		expect(inquirySchema.parse({ ...commission, name: 'Sam\r\nBcc: x' }).name).toBe('Sam Bcc: x');
	});

	it('rejects uploads that are too big together', () => {
		const big = { name: 'a.jpg', type: 'image/jpeg', size: MAX_IMAGE_BYTES };
		expect(checkImages([big, big, big, big].slice(0, 3))).toBe('total');
	});
});
