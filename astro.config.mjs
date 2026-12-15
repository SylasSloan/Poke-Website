// @ts-check
import { defineConfig } from 'astro/config';

// The old site ran under VS Code Live Server at 127.0.0.1:5500. Browsers keep
// localStorage per origin, so serving the new site from the same host and port
// lets it find (and migrate) the progress the old site saved.
export default defineConfig({
  server: { host: '127.0.0.1', port: 5500 },
  // strictPort: fail instead of silently moving to another port, which would
  // hide the old progress. Stop VS Code Live Server first if it holds 5500.
  // Astro's own `server` block has no such option; it is set on Vite.
  vite: { server: { strictPort: true }, preview: { strictPort: true } },
  output: 'static',
  // Hosting below a sub-path (GitHub Pages serves /<repo>/): build with
  // SITE_BASE=/Poke-Website/ and every link goes through src/lib/url.ts.
  base: process.env.SITE_BASE || '/',
  site: process.env.SITE_URL || undefined,
});
