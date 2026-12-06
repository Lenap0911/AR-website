import { redirect } from '@sveltejs/kit';

// the site is one horizontal page now; old links land on the right part of it
export const load = () => redirect(308, '/#portfolio');
