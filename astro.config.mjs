// @ts-check
import { defineConfig } from 'astro/config';

// The old site ran under VS Code Live Server at 127.0.0.1:5500. Browsers keep
// localStorage per origin, so serving the new site from the same host and port
// lets it find (and migrate) the progress the old site saved.
export default defineConfig({
  server: { host: '127.0.0.1', port: 5500 },
  output: 'static',
});
