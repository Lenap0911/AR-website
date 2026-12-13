import { defineConfig } from 'vitest/config';

// Unit tests for plain TypeScript modules (no SvelteKit plugin needed).
// `#lib/...` imports resolve through the "imports" field in package.json.
export default defineConfig({
	test: {
		include: ['src/**/*.test.ts', 'scripts/**/*.test.mjs'],
		environment: 'node'
	}
});
