/// <reference types="vitest/config" />
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/** Pages anyone can open without logging in. These go in the sitemap; account pages don't. */
const PUBLIC_PAGES = ['/', '/register', '/login', '/privacy', '/terms', '/cookies'];

// Public pages can be indexed. Account pages need a login and hold personal data.
const ROBOTS = ['User-agent: *', 'Allow: /', 'Disallow: /bookings', 'Disallow: /profile', 'Disallow: /admin', 'Disallow: /events/', ''].join('\n');

/**
 * When VITE_SITE_URL is set (the deployed address, e.g. https://departures.vercel.app), adds the
 * canonical link and the social preview image to index.html and writes sitemap.xml. robots.txt is
 * always written, and points to the sitemap when there is one. Search engines
 * and link previews need full addresses, so without it these are left out.
 */
function seo(siteUrl: string | undefined): Plugin {
  const base = siteUrl?.replace(/\/$/, '');
  return {
    name: 'departures-seo',
    transformIndexHtml() {
      if (!base) return [];
      return [
        { tag: 'link', attrs: { rel: 'canonical', href: `${base}/` }, injectTo: 'head' },
        { tag: 'meta', attrs: { property: 'og:url', content: `${base}/` }, injectTo: 'head' },
        { tag: 'meta', attrs: { property: 'og:image', content: `${base}/og-image.png` }, injectTo: 'head' },
      ];
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: ROBOTS + (base ? `\nSitemap: ${base}/sitemap.xml\n` : '') });
      if (!base) return;
      const urls = PUBLIC_PAGES.map((path) => `  <url><loc>${base}${path}</loc></url>`).join('\n');
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      });
    },
  };
}

/** VITE_SITE_URL if set; on Vercel, the project's production address, which Vercel provides. */
function siteUrl(mode: string): string | undefined {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return loadEnv(mode, process.cwd(), 'VITE_').VITE_SITE_URL || (vercel ? `https://${vercel}` : undefined);
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), seo(siteUrl(mode))],
  server: {
    port: 5173,
    // In development the API runs on :4000; proxying avoids CORS and keeps URLs relative.
    proxy: { '/api': 'http://localhost:4000' },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
    css: false,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/main.tsx', 'src/test/**', 'src/**/*.test.{ts,tsx}', 'src/vite-env.d.ts'],
      reporter: ['text', 'html', 'json-summary'],
    },
  },
}));
