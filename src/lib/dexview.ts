// Pure helpers for the dex grid's script (src/components/DexGrid.astro):
// range marking and bulk marks. No DOM, so tests/dexview.test.ts covers them.

/**
 * The ids from position `from` to `to` (either order, both included) among
 * the cards that are shown (`shown[i]`). Shift-click marks these.
 */
export function rangeIds(ids: readonly number[], shown: readonly boolean[], from: number, to: number): number[] {
  const lo = Math.max(0, Math.min(from, to));
  const hi = Math.min(ids.length - 1, Math.max(from, to));
  const out: number[] = [];
  for (let i = lo; i <= hi; i++) if (shown[i]) out.push(ids[i]);
  return [...new Set(out)];
}

/**
 * What a bulk mark actually adds: the ids that don't have the mark yet.
 * `already` is what the cards show, so on the national dex a mark that
 * comes only from a game (locked there) is left alone, not copied into the
 * national marks.
 */
export function toMark(ids: readonly number[], already: Iterable<number>): number[] {
  const have = new Set(already);
  return [...new Set(ids)].filter((id) => !have.has(id));
}

// ---------------------------------------------------------------- filters in the URL

/** What a dex shows: the filter box, status, types and sections (chips). */
export interface View {
  q: string;
  status: string;
  types: string[];
  /** Section keys: generation numbers on the national dex, dex slugs in a game. */
  groups: string[];
}
export const VIEW_PARAMS = ['q', 'status', 'types', 'dex'] as const;
const list = (v: string | null) => (v ?? '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);

/**
 * The view a URL asks for (`?q=&status=&types=&dex=`), or null if it has
 * none of those, so saved prefs apply. Unknown statuses, types and sections
 * are dropped; missing parts are the defaults.
 */
export function parseView(search: string, known: { statuses: readonly string[]; types: readonly string[]; groups: readonly string[] }): View | null {
  const p = new URLSearchParams(search);
  if (!VIEW_PARAMS.some((k) => p.has(k))) return null;
  const raw = (p.get('status') ?? '').toLowerCase();
  const status = raw === 'not-caught' ? 'missing' : raw;
  return {
    q: (p.get('q') ?? '').trim(),
    status: known.statuses.includes(status) ? status : 'all',
    types: [...new Set(list(p.get('types')).filter((t) => known.types.includes(t)))],
    groups: [...new Set(list(p.get('dex')).filter((g) => known.groups.includes(g)))],
  };
}

/**
 * `search` (the current query string) with the view's filters written in
 * and defaults left out; other parameters are kept. "" if nothing is left.
 */
export function viewSearch(view: View, search = ''): string {
  const p = new URLSearchParams(search);
  for (const k of VIEW_PARAMS) p.delete(k);
  if (view.q) p.set('q', view.q);
  if (view.status && view.status !== 'all') p.set('status', view.status);
  if (view.types.length) p.set('types', view.types.join(','));
  if (view.groups.length) p.set('dex', view.groups.join(','));
  const s = p.toString().replace(/%2C/g, ',');
  return s ? `?${s}` : '';
}
