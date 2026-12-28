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
