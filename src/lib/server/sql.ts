import { neon } from '@neondatabase/serverless';
import { DATABASE_URL } from '$app/env/private';

/** True when a Neon database is configured; the database is optional for this site. */
export const hasDatabase = () => !!DATABASE_URL;

export function db() {
	if (!DATABASE_URL) throw new Error('DATABASE_URL is not set');
	return neon(DATABASE_URL);
}
