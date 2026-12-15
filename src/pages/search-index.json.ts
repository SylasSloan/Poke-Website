// Prebuilt global search index: one compact row per searchable thing.
// Row shape: [kind, name, url, tag, meta]
//   kind: 0 Pokémon, 1 move, 2 ability, 3 item; tag is a type slug or a label.
import type { APIRoute } from 'astro';
import { getSpecies, defaultForm, dexNumber, getMoves, getAbilities, getItems } from '../lib/data';
import { url } from '../lib/url';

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
  return new Response(JSON.stringify(rows), { headers: { 'Content-Type': 'application/json' } });
};
