import { z } from 'zod';

/**
 * Inquiry schema, shared by the form (field names/options) and the server action (validation).
 * Two kinds: a commission request, or a question about a specific artwork.
 * Error messages are short codes; the page turns them into copy.
 */
export const errorCodes = [
	'required',
	'email',
	'date',
	'past',
	'too_long',
	'image',
	'too_many',
	'total'
] as const;
export type ErrorCode = (typeof errorCodes)[number];
export const isErrorCode = (v: unknown): v is ErrorCode => errorCodes.includes(v as ErrorCode);

/**
 * Honeypot field name: hidden from people, filled in by bots. Deliberately not a name browsers
 * autofill (like "website" or "company"), so real visitors never trip it by accident.
 */
export const HONEYPOT = 'hp_x7_leave_blank';

export const mediums = [
	{ value: 'oil', label: 'Oil paint' },
	{ value: 'pastel', label: 'Pastel' },
	{ value: 'ink', label: 'Ink' },
	{ value: 'mixed', label: 'Mixed media' },
	{ value: 'not-sure', label: 'Not sure yet' }
] as const;

export const budgets = [
	{ value: 'under-150', label: 'Under €150' },
	{ value: '150-300', label: '€150 – €300' },
	{ value: '300-600', label: '€300 – €600' },
	{ value: '600-plus', label: '€600+' }
] as const;

type Values<T extends readonly { value: string }[]> = T[number]['value'];
const enumOf = <T extends readonly { value: string }[]>(opts: T) =>
	z.enum(opts.map((o) => o.value) as [Values<T>, ...Values<T>[]], 'required');

// missing fields (no-JS submits, bots) report 'required' instead of zod's default copy
const str = z.string('required').trim();
const required = (max: number) => str.min(1, 'required').max(max, 'too_long');
const optional = (max: number) => str.max(max, 'too_long').optional().default('');
/** single-line text: line breaks/control chars become spaces (they end up in email subjects) */
const oneLine = <T extends z.ZodType<string>>(s: T) =>
	s.transform((v) => v.replace(/\p{Cc}+/gu, ' '));

/** YYYY-MM-DD that exists on the calendar */
const isRealDate = (v: string) => {
	const d = new Date(`${v}T00:00:00Z`);
	return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};
/** yesterday (UTC) as YYYY-MM-DD: one day of slack for visitors in other time zones */
const yesterday = () => new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);

const contact = {
	name: oneLine(required(200)),
	// no , ; < > " : the address goes into reply-to, where those could add extra recipients
	email: required(320).regex(/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/, 'email'),
	message: required(5000)
};

export const commissionSchema = z.object({
	kind: z.literal('commission'),
	...contact,
	medium: enumOf(mediums),
	size: oneLine(optional(100)),
	budget: enumOf(budgets),
	deadline: z
		.union([
			z.literal(''),
			str
				.regex(/^\d{4}-\d{2}-\d{2}$/, 'date')
				.refine(isRealDate, 'date')
				.refine((v) => v >= yesterday(), 'past')
		])
		.optional()
		.default('')
});

export const artworkInquirySchema = z.object({
	kind: z.literal('artwork'),
	...contact,
	artwork: required(200)
});

export const inquirySchema = z.discriminatedUnion('kind', [commissionSchema, artworkInquirySchema]);

export type Inquiry = z.infer<typeof inquirySchema>;
export type CommissionInquiry = z.infer<typeof commissionSchema>;

export const labelOf = (opts: readonly { value: string; label: string }[], value: string) =>
	opts.find((o) => o.value === value)?.label ?? value;

/** Reference images: sent as email attachments. Vercel rejects request bodies over 4.5 MB before our code runs. */
export const MAX_IMAGES = 3;
export const MAX_IMAGE_BYTES = 1.2 * 1024 * 1024;
/** all images together, leaving room for the text fields and multipart overhead */
export const MAX_TOTAL_BYTES = 3.5 * 1024 * 1024;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export interface ImageFile {
	name: string;
	type: string;
	size: number;
}

/** Checks the uploaded files; returns an error code or null. Empty file inputs are ignored by the caller. */
export function checkImages(files: readonly ImageFile[]): ErrorCode | null {
	if (files.length > MAX_IMAGES) return 'too_many';
	const bad = files.some((f) => !IMAGE_TYPES.includes(f.type) || f.size > MAX_IMAGE_BYTES);
	if (bad) return 'image';
	return files.reduce((sum, f) => sum + f.size, 0) > MAX_TOTAL_BYTES ? 'total' : null;
}
