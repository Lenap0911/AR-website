import type { Inquiry } from '#lib/inquiry/schema.ts';
import { db } from './sql';

export async function insertInquiry(id: string, data: Inquiry, imageNames: string[]) {
	const sql = db();
	await sql`
		insert into inquiries (id, kind, name, email, data, image_names)
		values (${id}::uuid, ${data.kind}, ${data.name}, ${data.email}, ${JSON.stringify(data)}::jsonb, ${imageNames})`;
}

export async function markEmailed(id: string) {
	const sql = db();
	await sql`update inquiries set emailed = true where id = ${id}::uuid`;
}
