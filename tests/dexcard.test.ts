// Run with `npm test`. Dex card markup and the compact card JSON (src/lib/dexcard.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cardHtml, cardHref, cardSearch, pack, unpack, type GridCard } from '../src/lib/dexcard.ts';

const SPRITES = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';
const card = (over: Partial<GridCard>): GridCard => ({
  id: 1, slug: 'bulbasaur', name: 'Bulbasaur', number: '#0001', types: ['grass', 'poison'], sprite: `${SPRITES}1.png`,
  pixel: true, formSlug: null, abilities: ['Overgrow', 'Chlorophyll'], where: null, ...over,
});
const cards = [
  card({}),
  card({ id: 19, slug: 'rattata', name: 'Rattata', number: '#019', types: ['dark', 'normal'], sprite: `${SPRITES}10091.png`, formSlug: 'rattata-alola', abilities: ['Gluttony'], where: 'Route 1, Route 2…' }),
  card({ id: 122, slug: 'mr-mime', name: 'Mr. Mime', number: '#0122', types: ['psychic', 'fairy'], sprite: `${SPRITES}versions/generation-vii/122.png`, pixel: false }),
  card({ id: 1000, slug: 'gholdengo', name: 'Gholdengo', number: '#0999', types: ['steel', 'ghost'], sprite: null, abilities: [] }),
];

test('pack / unpack gives back every card with its section', () => {
  const sections = [{ key: '1', cards: cards.slice(0, 2) }, { key: 'galar', cards: cards.slice(2) }];
  const out = unpack(JSON.parse(JSON.stringify(pack(sections))));
  assert.deepEqual(out, [
    { ...cards[0], group: '1' }, { ...cards[1], group: '1' }, { ...cards[2], group: 'galar' }, { ...cards[3], group: 'galar' },
  ]);
  const packed = pack(sections);
  assert.equal(packed.folders.length, 2, 'sprite folders are shared');
  assert.deepEqual(packed.rows[0], [1, 0, 'Bulbasaur', 0, 'grass poison', [0, 0], 1, 0, [0, 1], 0], 'defaults are 0');
});

test('cardSearch: name, both numbers and abilities', () => {
  assert.equal(cardSearch(cards[1]), 'rattata|19|19|gluttony');
  assert.equal(cardSearch(cards[3]), 'gholdengo|1000|999');
});

test('cardHtml: links, labels, escaping and the national-only line', () => {
  const html = cardHtml(cards[1], 7, 'sun-moon');
  assert.match(html, /^<li class="poke-card" data-i="7" data-id="19">/);
  assert.match(html, /href="\/pokemon\/rattata\/\?form=rattata-alola&amp;game=sun-moon"/);
  for (const label of ['Favorite Rattata', 'Seen Rattata', 'Caught Rattata', 'Shiny Rattata']) assert.ok(html.includes(`aria-label="${label}"`), label);
  assert.match(html, /Where to find: <\/span>Route 1, Route 2…/);
  assert.ok(!html.includes('class="via'), 'game dexes have no "Caught in" line');
  assert.ok(cardHtml(cards[0], 0, 'national').includes('<span class="via muted" hidden></span>'));
  assert.ok(cardHtml(cards[2], 0, 'national').includes('class="smooth"'));
  assert.ok(cardHtml(card({ name: 'A<b>"&\'' }), 0, 'national').includes('A&lt;b&gt;&quot;&amp;&#39;'));
  assert.equal(cardHref(cards[0], 'national'), '/pokemon/bulbasaur/');
  assert.equal(cardHref(cards[0], 'red-blue'), '/pokemon/bulbasaur/?game=red-blue');
});
