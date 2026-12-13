import { describe, expect, it, vi } from 'vitest';
import { HONEYPOT, submitInquiry, type InquiryDeps, type Upload } from './submit';

const valid = {
	kind: 'commission',
	name: 'Sam',
	email: 'sam@example.com',
	message: 'a portrait',
	medium: 'oil',
	budget: '150-300'
};

const upload = (over: Partial<Upload> = {}): Upload => ({
	name: 'ref.jpg',
	type: 'image/jpeg',
	size: 10,
	bytes: async () => new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]).buffer,
	...over
});

function deps(over: Partial<InquiryDeps> = {}): InquiryDeps {
	return {
		store: vi.fn(async () => {}),
		mail: vi.fn(async () => {}),
		markEmailed: vi.fn(async () => {}),
		artworkTitle: async (slug) => (slug === 'yo-mama' ? 'yo mama' : null),
		newId: () => 'id-1',
		log: vi.fn(),
		...over
	};
}

describe('submitInquiry', () => {
	it('stores and emails a valid inquiry', async () => {
		const d = deps();
		expect(await submitInquiry(valid, [upload()], d)).toEqual({ ok: true });
		expect(d.store).toHaveBeenCalledWith('id-1', expect.objectContaining({ name: 'Sam' }), [
			'reference-1.jpg'
		]);
		expect(d.mail).toHaveBeenCalledWith(expect.objectContaining({ name: 'Sam' }), 'id-1', [
			expect.objectContaining({ filename: 'reference-1.jpg', contentType: 'image/jpeg' })
		]);
		expect(d.markEmailed).toHaveBeenCalledWith('id-1');
	});

	it('silently accepts honeypot submissions without delivering them', async () => {
		const d = deps();
		expect(await submitInquiry({ ...valid, [HONEYPOT]: 'spam.com' }, [], d)).toEqual({ ok: true });
		expect(d.store).not.toHaveBeenCalled();
		expect(d.mail).not.toHaveBeenCalled();
	});

	it('returns field errors and the entered values', async () => {
		const r = await submitInquiry({ ...valid, email: 'bad' }, [], deps());
		expect(r).toMatchObject({
			ok: false,
			status: 400,
			errors: { email: 'email' },
			values: { name: 'Sam' }
		});
	});

	it('rejects bad uploads and ignores empty file inputs', async () => {
		const r = await submitInquiry(valid, [upload({ type: 'text/plain' })], deps());
		expect(r).toMatchObject({ ok: false, errors: { references: 'image' } });
		expect(await submitInquiry(valid, [upload({ size: 0, type: '' })], deps())).toEqual({
			ok: true
		});
	});

	it('rejects inquiries about artworks that do not exist', async () => {
		const base = { kind: 'artwork', name: 'Sam', email: 'sam@example.com', message: 'hi' };
		expect(await submitInquiry({ ...base, artwork: 'yo-mama' }, [], deps())).toEqual({ ok: true });
		expect(await submitInquiry({ ...base, artwork: 'fake' }, [], deps())).toMatchObject({
			ok: false,
			errors: { artwork: 'required' }
		});
	});

	it('succeeds with email only (no database configured)', async () => {
		const d = deps({ store: undefined });
		expect(await submitInquiry(valid, [], d)).toEqual({ ok: true });
		expect(d.markEmailed).not.toHaveBeenCalled();
	});

	it('still succeeds when the email fails but the database kept it', async () => {
		const d = deps({
			mail: vi.fn(async () => {
				throw new Error('resend down');
			})
		});
		expect(await submitInquiry(valid, [], d)).toEqual({ ok: true });
		expect(d.log).toHaveBeenCalledWith('[inquiry] mail failed for id-1', expect.any(Error));
	});

	it('fails with 500 when nothing could keep the message', async () => {
		const r = await submitInquiry(valid, [], deps({ store: undefined, mail: undefined }));
		expect(r).toMatchObject({ ok: false, status: 500 });
	});

	it('rejects files that only pretend to be images', async () => {
		const fake = upload({
			bytes: async () => new TextEncoder().encode('MZ not an image').buffer as ArrayBuffer
		});
		const d = deps();
		expect(await submitInquiry(valid, [fake], d)).toMatchObject({
			ok: false,
			errors: { references: 'image' }
		});
		expect(d.mail).not.toHaveBeenCalled();
	});

	it('turns unexpected validation messages into codes the form can show', async () => {
		const r = await submitInquiry({ ...valid, kind: 'spam' }, [], deps());
		expect(r).toMatchObject({ ok: false, status: 400, errors: { kind: 'required' } });
	});

	it('logs honeypot hits instead of dropping them silently', async () => {
		const d = deps();
		await submitInquiry({ ...valid, [HONEYPOT]: 'x' }, [], d);
		expect(d.log).toHaveBeenCalledWith(expect.stringContaining('honeypot'));
	});
});
