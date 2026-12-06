import { Resend } from 'resend';
import { RESEND_API_KEY, INQUIRY_FROM, INQUIRY_TO } from '$app/env/private';
import type { Inquiry } from '#lib/inquiry/schema.ts';
import { renderEmail, subject } from '#lib/inquiry/email.ts';

export interface Attachment {
	filename: string;
	content: Buffer;
	contentType: string;
}
export const hasMail = () => !!RESEND_API_KEY;

/** Sends the inquiry to Aileen's inbox, with reply-to set to the visitor. */
export async function sendInquiryMail(
	d: Inquiry,
	id: string,
	attachments: Attachment[],
	artworkTitle?: string
) {
	if (!RESEND_API_KEY) throw new Error('RESEND_API_KEY is not set');
	const resend = new Resend(RESEND_API_KEY);
	const { error } = await resend.emails.send({
		from: INQUIRY_FROM || 'aileen roper website <onboarding@resend.dev>',
		to: INQUIRY_TO || 'aileenroper02@gmail.com',
		replyTo: d.email,
		subject: subject(d, artworkTitle),
		html: renderEmail(d, id, artworkTitle, attachments.length),
		attachments
	});
	if (error) throw new Error(`Resend: ${error.message}`);
}
