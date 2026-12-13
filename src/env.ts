import { defineEnvVars } from '@sveltejs/kit/env';

/**
 * Server-only settings. All are optional (the site works without email or a database),
 * but a value that IS set must look right, so a typo fails at startup instead of silently
 * losing inquiries.
 */
const optional =
	(check: (v: string) => boolean, hint: string) =>
	(input: string | undefined): string | undefined => {
		const value = input?.trim();
		if (!value) return undefined;
		if (!check(value)) throw new Error(hint);
		return value;
	};

export const variables = defineEnvVars({
	RESEND_API_KEY: {
		schema: optional((v) => v.startsWith('re_'), 'RESEND_API_KEY should start with "re_"')
	},
	INQUIRY_FROM: {
		schema: optional(
			(v) => /@/.test(v),
			'INQUIRY_FROM should be an address, e.g. "aileen roper <hello@yourdomain.com>"'
		)
	},
	INQUIRY_TO: {
		schema: optional(
			(v) => /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(v),
			'INQUIRY_TO should be a single email address'
		)
	},
	DATABASE_URL: {
		schema: optional(
			(v) => /^postgres(ql)?:\/\//.test(v),
			'DATABASE_URL should be a postgres:// connection string (from Neon)'
		)
	},
	// Sanity CMS. No project id = content comes from src/lib/content/local.ts. Inlined at build
	// time (pages are prerendered), and public because the ids are not secret.
	PUBLIC_SANITY_PROJECT_ID: {
		public: true,
		static: true,
		schema: optional((v) => /^[a-z0-9]+$/.test(v), 'PUBLIC_SANITY_PROJECT_ID looks like "koqk0zco"')
	},
	PUBLIC_SANITY_DATASET: {
		public: true,
		static: true,
		schema: optional(
			(v) => /^[a-z0-9_-]+$/.test(v),
			'PUBLIC_SANITY_DATASET should be a dataset name, e.g. "production"'
		)
	}
});
