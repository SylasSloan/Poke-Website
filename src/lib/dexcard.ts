// One dex card's markup, and the compact JSON the dex grid ships its cards
// in. Shared by the build (DexGrid.astro renders the first cards with
// cardHtml) and the browser (src/scripts/dexgrid.ts renders the rest from
// the JSON as you scroll or filter), so both make exactly the same card.
// Pure; tested in tests/dexcard.test.ts.
import { TYPE_COLOR, isType, typeInk, typeName } from './types.ts';
import { url } from './url.ts';

export interface GridCard {
  id: number;
  slug: string;
  name: string;
  /** The number shown on the card: "#0006" nationally, "#006" in a regional dex. */
  number: string;
  types: string[];
  sprite: string | null;
  /** Pixel art (scaled without smoothing) or a render. */
  pixel: boolean;
  /** A form other than the regular one (a game's regional form), for the link. */
  formSlug: string | null;
  /** Ability names, for the filter box. */
  abilities: string[];
  /** Game dexes: where to find it there ("Route 1, Route 22…"), shown in the Missing view. */
  where?: string | null;
}

/** Lower-case text the filter box matches: name, both numbers (no "#" or leading zeros), abilities. */
export const cardSearch = (c: GridCard) =>
  [c.name, String(c.id), c.number.replace(/^#0*/, ''), ...c.abilities].join('|').toLowerCase();

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => ESC[ch]);

/** Where a card links: its Pokémon page, with its form, and on a game's dex the game. */
export function cardHref(c: GridCard, scope: string): string {
  const query = [c.formSlug && `form=${c.formSlug}`, scope !== 'national' && `game=${scope}`].filter(Boolean).join('&');
  return url(`/pokemon/${c.slug}/${query ? `?${query}` : ''}`);
}

/**
 * A card as HTML (an `<li>`; `i` is its place in the dex, for the script).
 * Marks start unpressed; the script paints them from the save.
 */
export function cardHtml(c: GridCard, i: number, scope: string): string {
  const name = esc(c.name);
  const first = c.types[0];
  const tint = isType(first) ? `${TYPE_COLOR[first]}24` : 'var(--table-head)';
  const badges = c.types.map((t) => isType(t)
    ? `<span class="type-badge sm" style="--badge-bg:${TYPE_COLOR[t]};--badge-ink:${typeInk(t)}">${typeName(t)}</span>`
    : `<span class="type-badge sm">${esc(typeName(t))}</span>`).join('');
  const mark = (act: string, label: string, text: string, extra = '') =>
    `<button type="button" class="mark${extra}" data-act="${act}" aria-pressed="false" aria-label="${label} ${name}"${act === 'shiny' ? ' title="Shiny"' : ''}>${text}</button>`;
  return `<li class="poke-card" data-i="${i}" data-id="${c.id}">` +
    `<div class="art" style="background:${tint}">` +
    (c.sprite ? `<img src="${esc(c.sprite)}" alt="" width="96" height="96" loading="lazy" decoding="async"${c.pixel ? '' : ' class="smooth"'}>` : '') +
    `<button type="button" class="fav" data-act="favorite" aria-pressed="false" aria-label="Favorite ${name}">★</button></div>` +
    `<div class="body"><span class="label num">${esc(c.number)}</span>` +
    `<a class="name" href="${esc(cardHref(c, scope))}">${name}</a>` +
    `<span class="types">${badges}</span>` +
    `<span class="marks">${mark('seen', 'Seen', 'Seen')}${mark('caught', 'Caught', 'Caught')}${mark('shiny', 'Shiny', '✦', ' shiny')}</span>` +
    (scope === 'national' ? '<span class="via muted" hidden></span>' : '') +
    (c.where ? `<span class="where muted"><span class="visually-hidden">Where to find: </span>${esc(c.where)}</span>` : '') +
    '</div></li>';
}

// ---------------------------------------------------------------- compact JSON

/**
 * One card: [id, slug (0: the name in lower case), name, number (0: the
 * national "#0006"), types ("grass poison"), sprite ([folder index, file],
 * file 0: "<id>.png"; 0: none), pixel (1/0), form slug (or 0), ability
 * indexes, where (or 0)].
 */
type Row = [number, string | 0, string, string | 0, string, [number, string | 0] | 0, 0 | 1, string | 0, number[], string | 0];
export interface PackedDex {
  /** [section key, number of cards], in page order; the rows follow the same order. */
  sections: [string, number][];
  folders: string[];
  abilities: string[];
  rows: Row[];
}

const nationalNumber = (id: number) => '#' + String(id).padStart(4, '0');

export function pack(sections: { key: string; cards: GridCard[] }[]): PackedDex {
  const folders: string[] = [], abilities: string[] = [];
  const index = (list: string[], v: string) => { let i = list.indexOf(v); if (i < 0) i = list.push(v) - 1; return i; };
  const rows = sections.flatMap((s) => s.cards.map((c): Row => {
    let sprite: Row[5] = 0;
    if (c.sprite) {
      const cut = c.sprite.lastIndexOf('/') + 1;
      const file = c.sprite.slice(cut);
      sprite = [index(folders, c.sprite.slice(0, cut)), file === `${c.id}.png` ? 0 : file];
    }
    return [
      c.id, c.slug === c.name.toLowerCase() ? 0 : c.slug, c.name, c.number === nationalNumber(c.id) ? 0 : c.number,
      c.types.join(' '), sprite, c.pixel ? 1 : 0, c.formSlug ?? 0, c.abilities.map((a) => index(abilities, a)), c.where ?? 0,
    ];
  }));
  return { sections: sections.map((s) => [s.key, s.cards.length]), folders, abilities, rows };
}

/** The cards back, each with its section key, in page order. */
export function unpack(p: PackedDex): (GridCard & { group: string })[] {
  const groups = p.sections.flatMap(([key, n]) => Array<string>(n).fill(key));
  return p.rows.map(([id, slug, name, number, types, sprite, pixel, formSlug, abil, where], i) => ({
    id, slug: slug || name.toLowerCase(), name, number: number || nationalNumber(id), types: types.split(' '),
    sprite: sprite ? p.folders[sprite[0]] + (sprite[1] || `${id}.png`) : null,
    pixel: pixel === 1, formSlug: formSlug || null, abilities: abil.map((a) => p.abilities[a]), where: where || null,
    group: groups[i],
  }));
}
