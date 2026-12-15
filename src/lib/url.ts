// Every internal link goes through url(), so the site also works below a
// sub-path (GitHub Pages serves it at /<repo>/). The base comes from Astro's
// `base` option (astro.config.mjs, SITE_BASE); it is "/" by default, locally,
// and in the unit tests, which run without Vite.
const env = (import.meta as { env?: { BASE_URL?: string } }).env;
const BASE = (env?.BASE_URL ?? '/').replace(/\/?$/, '/');

/** A site path ("/moves/protect/") with the base path in front. */
export const url = (path = '/') => BASE + path.replace(/^\//, '');
