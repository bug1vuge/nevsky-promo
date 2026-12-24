import { defineConfig } from 'vite';

// base: './' — страница работает и на GitHub Pages (/nevsky-promo/), и в любой папке хостинга
export default defineConfig({
	base: './',
	build: {
		target: 'es2020',
		assetsInlineLimit: 0,
	},
});
