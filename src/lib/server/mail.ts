import { Resend } from 'resend';
import { env } from '$env/dynamic/private';
import type { Inquiry } from '$lib/inquiry/schema';
import { renderEmail, subject } from '$lib/inquiry/email';

export interface Attachment {
	filename: string;
	content: Buffer;
	contentType: string;
}

export const hasMail = () => !!env.RESEND_API_KEY;

/** Sends the inquiry to Aileen's inbox, with reply-to set to the visitor. */
export async function sendInquiryMail(
	d: Inquiry,
	id: string,
	attachments: Attachment[],
	artworkTitle?: string
) {
	if (!env.RESEND_API_KEY) throw new Error('RESEND_API_KEY is not set');
	const resend = new Resend(env.RESEND_API_KEY);
	const { error } = await resend.emails.send({
		from: env.INQUIRY_FROM || 'aileen roper website <onboarding@resend.dev>',
		to: env.INQUIRY_TO || 'aileenroper02@gmail.com',
		replyTo: d.email,
		subject: subject(d, artworkTitle),
		html: renderEmail(d, id, artworkTitle, attachments.length),
		attachments
	});
	if (error) throw new Error(`Resend: ${error.message}`);
}
