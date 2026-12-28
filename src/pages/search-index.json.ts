// Prebuilt global search index: one compact row per searchable thing.
// Row shape: [kind, name, url, tag, meta, also?]
//   kind: 0 Pokémon, 1 move, 2 ability, 3 item, 4 game; tag is a type slug or a
//   label; `also` is extra text that matches too (a game's region and slug words).
import type { APIRoute } from 'astro';
import { getSpecies, defaultForm, dexNumber, getMoves, getAbilities, getItems } from '../lib/data';
import { url } from '../lib/url';
import { GAMES } from '../lib/games';
import { mapFor } from '../lib/maps/index';

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

export const GET: APIRoute = () => {
  const rows: (string | number)[][] = [];
  for (const s of getSpecies()) {
    rows.push([0, s.name, url(`/pokemon/${s.slug}/`), defaultForm(s).types[0], dexNumber(s.id)]);
  }
  for (const m of getMoves()) {
    rows.push([1, m.name, url(`/moves/${m.slug}/`), m.type, m.category ? m.category[0].toUpperCase() + m.category.slice(1) : '']);
  }
  for (const a of getAbilities()) rows.push([2, a.name, url(`/abilities/${a.slug}/`), 'Ability', '']);
  for (const i of getItems()) rows.push([3, i.name, url(`/items/${i.slug}/`), i.group, '']);
  for (const g of GAMES) {
    rows.push([4, g.name, url(`/games/${g.slug}/`), 'Game', `Gen ${ROMAN[g.generation]} · ${g.region}`, `${g.region} ${g.slug.replace(/-/g, ' ')}`.toLowerCase()]);
  }
  rows.push([4, 'National Pokédex', url('/national/'), 'Dex', 'Every Pokémon', 'national pokedex all']);
  for (const g of GAMES) {
    const m = mapFor(g.slug);
    if (m) rows.push([4, `${g.name} map`, url(`/maps/${g.slug}/`), 'Map', m.name, `${m.name} ${g.slug.replace(/-/g, ' ')} map`.toLowerCase()]);
  }
  return new Response(JSON.stringify(rows), { headers: { 'Content-Type': 'application/json' } });
};
