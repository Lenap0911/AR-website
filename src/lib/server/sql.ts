import { neon } from '@neondatabase/serverless';
import { env } from '$env/dynamic/private';

/** True when a Neon database is configured; the database is optional for this site. */
export const hasDatabase = () => !!env.DATABASE_URL;

export function db() {
	if (!env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
	return neon(env.DATABASE_URL);
}
