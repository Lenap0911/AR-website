import { redirect } from '@sveltejs/kit';

// the portfolio is now the 3D gallery on the home page; old links land there
export const load = () => redirect(308, '/#gallery');
