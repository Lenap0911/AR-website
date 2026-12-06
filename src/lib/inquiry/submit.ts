import { z } from 'zod';
import {
	checkImages,
	HONEYPOT,
	inquirySchema,
	isErrorCode,
	type ErrorCode,
	type Inquiry
} from './schema';

export { HONEYPOT };
import { sniffImage } from './images';

export interface Upload {
	name: string;
	type: string;
	size: number;
	bytes: () => Promise<ArrayBuffer>;
}

export interface Attachment {
	filename: string;
	content: Buffer;
	contentType: string;
}

/** Side effects, injected so the flow can be tested without Neon or Resend. */
export interface InquiryDeps {
	/** undefined = no database configured */
	store?: (id: string, d: Inquiry, imageNames: string[]) => Promise<void>;
	/** undefined = no email configured */
	mail?: (d: Inquiry, id: string, files: Attachment[]) => Promise<void>;
	markEmailed?: (id: string) => Promise<void>;
	/** artwork slug -> title, or null if it does not exist */
	artworkTitle: (slug: string) => Promise<string | null>;
	newId: () => string;
	log: (msg: string, err?: unknown) => void;
}

export type SubmitResult =
	| { ok: true }
	| {
			ok: false;
			status: 400 | 500;
			errors: Record<string, ErrorCode>;
			values: Record<string, string>;
	  };

/** Field errors as codes the form knows; anything unexpected (e.g. a tampered `kind`) becomes 'required'. */
function fieldErrors(error: z.ZodError): Record<string, ErrorCode> {
	const flat: Record<string, string[] | undefined> = z.flattenError(error).fieldErrors;
	return Object.fromEntries(
		Object.entries(flat).flatMap(([k, msgs]): [string, ErrorCode][] => {
			const first = msgs?.[0];
			if (!first) return [];
			return [[k, isErrorCode(first) ? first : 'required']];
		})
	);
}

/**
 * Reads the uploads and checks their real format from the bytes (the browser's type and name are
 * not trusted). Files are renamed reference-1.jpg, reference-2.png, ...
 */
async function readImages(files: Upload[]): Promise<Attachment[] | null> {
	const read = await Promise.all(
		files.map(async (f, i) => {
			const bytes = new Uint8Array(await f.bytes());
			const kind = sniffImage(bytes);
			return kind
				? {
						filename: `reference-${i + 1}.${kind.ext}`,
						content: Buffer.from(bytes),
						contentType: kind.type
					}
				: null;
		})
	);
	return read.every((a) => a !== null) ? (read as Attachment[]) : null;
}

/**
 * Validates and delivers one inquiry. The visitor gets success if at least one of
 * (database, email) took it; it only fails when nothing could keep the message.
 */
export async function submitInquiry(
	fields: Record<string, string>,
	uploads: Upload[],
	deps: InquiryDeps
): Promise<SubmitResult> {
	const { [HONEYPOT]: trap, ...values } = fields;
	if (trap) {
		// pretend it worked so bots don't retry, but leave a trace in the logs
		deps.log(`[inquiry] honeypot filled, dropped submission from "${values.email ?? '?'}"`);
		return { ok: true };
	}

	const parsed = inquirySchema.safeParse(values);
	const errors: Record<string, ErrorCode> = parsed.success ? {} : fieldErrors(parsed.error);

	const files = uploads.filter((u) => u.size > 0);
	const imageError = checkImages(files);
	if (imageError) errors.references = imageError;

	if (parsed.success && parsed.data.kind === 'artwork') {
		const title = await deps.artworkTitle(parsed.data.artwork);
		if (!title) errors.artwork = 'required';
	}

	const attachments = Object.keys(errors).length ? [] : await readImages(files);
	if (attachments === null) errors.references = 'image';

	if (!parsed.success || !attachments || Object.keys(errors).length) {
		return { ok: false, status: 400, errors, values };
	}

	const data = parsed.data;
	const id = deps.newId();
	let stored = false;
	let emailed = false;

	if (deps.store) {
		try {
			await deps.store(
				id,
				data,
				attachments.map((a) => a.filename)
			);
			stored = true;
		} catch (e) {
			deps.log(`[inquiry] store failed for ${id}`, e);
		}
	}

	if (deps.mail) {
		try {
			await deps.mail(data, id, attachments);
			emailed = true;
		} catch (e) {
			deps.log(`[inquiry] mail failed for ${id}`, e);
		}
	}

	if (stored && emailed && deps.markEmailed) {
		await deps.markEmailed(id).catch((e) => deps.log(`[inquiry] markEmailed failed for ${id}`, e));
	}

	if (!stored && !emailed) {
		deps.log(`[inquiry] ${id} was not delivered anywhere (database or email missing/failing)`);
		return { ok: false, status: 500, errors: {}, values };
	}
	return { ok: true };
}
