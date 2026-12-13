import { fail } from '@sveltejs/kit';
import { content } from '#lib/content/index.ts';
import { submitInquiry, type Upload } from '#lib/inquiry/submit.ts';
import { hasDatabase } from './sql';
import { insertInquiry, markEmailed } from './inquiries';
import { hasMail, sendInquiryMail } from './mail';

const artworkTitle = async (slug: string) => (await content().getArtwork(slug))?.title ?? null;

/** Shared form action for /commission and /inquire. */
export async function handleInquiry(request: Request) {
	let form: FormData;
	try {
		form = await request.formData();
	} catch (e) {
		// usually an upload over the hosting body limit
		console.error('[inquiry] could not read form data', e);
		return fail(413, { errors: { references: 'image' as const }, values: {}, serverError: false });
	}

	const fields: Record<string, string> = {};
	for (const [k, v] of form) if (typeof v === 'string') fields[k] = v;

	const uploads: Upload[] = form
		.getAll('references')
		.filter((f): f is File => f instanceof File)
		.map((f) => ({ name: f.name, type: f.type, size: f.size, bytes: () => f.arrayBuffer() }));

	const result = await submitInquiry(fields, uploads, {
		store: hasDatabase() ? insertInquiry : undefined,
		mail: hasMail()
			? async (d, id, files) =>
					sendInquiryMail(
						d,
						id,
						files,
						d.kind === 'artwork' ? ((await artworkTitle(d.artwork)) ?? undefined) : undefined
					)
			: undefined,
		markEmailed,
		artworkTitle,
		newId: () => crypto.randomUUID(),
		log: (msg, err) => console.error(msg, err ?? '')
	});

	if (!result.ok) {
		return fail(result.status, {
			errors: result.errors,
			values: result.values,
			serverError: result.status === 500
		});
	}
	return { success: true as const };
}
