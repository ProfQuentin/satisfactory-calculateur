/* Tests partage de plan par lien + actualités Steam + pop-up.
   Lancer : node tests/share-news.test.mjs — aucun réseau. */
import assert from 'node:assert';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const SHARE = require('../public/js/share.js');
const POPUP = require('../public/js/news-popup.js');
const { parseSteamNews, cleanNewsText, handleNews } =
  await import('../functions/api/_news.js');
const { handleRequest } = await import('../functions/api/_lib.js');

let passed = 0;
async function test(name, fn) { await fn(); passed++; console.log('ok -', name); }

const payload = {
  plans: [
    { itemId: 'reinforced-iron-plate', rate: 10 },
    { itemId: 'rotor', rate: 5.5 },
  ],
  options: {
    minerMk: 2, beltMk: 4, pipeMk: 2, purity: 'pure',
    overclockExtractors: 250, overclockMachines: 150,
    recipeChoices: { 'iron-plate': 'alt-coated-iron-plate', screw: 'alt-cast-screw' },
  },
  diagramPositions: { screw: { x: 2550.4, y: 1350.6 }, 'iron-ore': { x: 40, y: 90 } },
};

await test('partage : aller-retour multi-plan, recettes, réglages, positions', () => {
  const encoded = SHARE.encodePlan(payload);
  assert.ok(encoded && /^[A-Za-z0-9_-]+$/.test(encoded), 'base64url sans padding');
  const decoded = SHARE.decodePlan(encoded);
  assert.deepEqual(decoded.plans, payload.plans);
  assert.equal(decoded.options.minerMk, 2);
  assert.equal(decoded.options.beltMk, 4);
  assert.equal(decoded.options.pipeMk, 2);
  assert.equal(decoded.options.purity, 'pure');
  assert.equal(decoded.options.overclockExtractors, 250);
  assert.equal(decoded.options.overclockMachines, 150);
  assert.deepEqual(decoded.options.recipeChoices, payload.options.recipeChoices);
  assert.deepEqual(decoded.diagramPositions.screw, { x: 2550, y: 1351 });
  assert.deepEqual(decoded.diagramPositions['iron-ore'], { x: 40, y: 90 });
});

await test('partage : lien court pour un plan simple', () => {
  const encoded = SHARE.encodePlan({
    plans: [{ itemId: 'iron-plate', rate: 60 }],
    options: { minerMk: 2, beltMk: 4, pipeMk: 2, purity: 'normal',
      overclockExtractors: 100, overclockMachines: 100, recipeChoices: {} },
    diagramPositions: {},
  });
  assert.ok(encoded.length < 120, `lien simple trop long : ${encoded.length}`);
  assert.deepEqual(SHARE.planFromHash('#plan=' + encoded).plan.plans,
    [{ itemId: 'iron-plate', rate: 60 }]);
});

await test('partage : lien corrompu ou tronqué -> null, site normal', () => {
  const encoded = SHARE.encodePlan(payload);
  assert.equal(SHARE.decodePlan(encoded.slice(0, 12)), null);
  assert.equal(SHARE.decodePlan('!!!pas-du-base64!!!'), null);
  assert.equal(SHARE.decodePlan(''), null);
  assert.equal(SHARE.decodePlan(null), null);
  assert.deepEqual(SHARE.planFromHash('#calc'), { present: false, plan: null });
  assert.deepEqual(SHARE.planFromHash('#plan=%%%'), { present: true, plan: null });
  /* version future inconnue : refusée proprement */
  const future = Buffer.from(JSON.stringify({ v: 99, p: [['iron-plate', 10]] }))
    .toString('base64url');
  assert.equal(SHARE.decodePlan(future), null);
});

await test('partage : ancien format v0 (plans sauvegardés) toléré', () => {
  const old = SHARE.sanitizeSharedPlan({
    plans: [{ itemId: 'motor', rate: 10 }],
    options: { minerMk: 3, beltMk: 5, pipeMk: 2, purity: 'normal',
      recipeChoices: { screw: 'alt-cast-screw' } },
    diagramPositions: { screw: { x: 10, y: 20 } },
  });
  assert.deepEqual(old.plans, [{ itemId: 'motor', rate: 10 }]);
  assert.equal(old.options.overclockExtractors, 100); // ancien plan sans boost
  assert.deepEqual(old.diagramPositions.screw, { x: 10, y: 20 });
});

await test('partage : entrées abusives bornées', () => {
  const clean = SHARE.sanitizeSharedPlan({
    v: 1,
    p: Array.from({ length: 20 }, () => ['iron-plate', 10])
      .concat([['<script>', 10], ['iron-plate', -5], ['iron-plate', 1e12]]),
    o: [99, 99, 99, 9, 9999, -50],
    r: { 'iron-plate': 'alt-ok', '<b>': 'x' },
    d: { screw: [1e12, -1e12] },
  });
  assert.equal(clean.plans.length, 8); // max 8 plans
  assert.equal(clean.options.minerMk, 3);
  assert.equal(clean.options.beltMk, 6);
  assert.equal(clean.options.purity, 'normal');
  assert.equal(clean.options.overclockExtractors, 250);
  assert.equal(clean.options.overclockMachines, 100);
  assert.deepEqual(clean.options.recipeChoices, { 'iron-plate': 'alt-ok' });
  assert.deepEqual(clean.diagramPositions.screw, { x: 100000, y: -100000 });
});

/* ---- Actualités Steam ---- */
const steamSample = {
  appnews: {
    appid: 526870,
    newsitems: [
      {
        gid: '111', title: 'Update 1.2 &amp; more',
        url: 'https://store.steampowered.com/news/app/526870/view/111',
        author: 'Coffee Stain', date: 1766000000,
        contents: '[h1]Patch notes[/h1] [img]https://x/y.png[/img] ' +
          'Fixed &lt;script&gt;alert(1)&lt;/script&gt; and [url=https://example.com]read more[/url].',
      },
      {
        gid: '222', title: 'Older news',
        url: 'https://store.steampowered.com/news/app/526870/view/222',
        author: '', date: 1765000000, contents: 'Hello   world',
      },
      { gid: '333', title: 'Bad link', url: 'javascript:alert(1)', date: 1767000000, contents: 'x' },
      { gid: '444', title: '', url: 'https://example.com', date: 1767000000, contents: 'x' },
    ],
  },
};

await test('news : parsing, tri, nettoyage BBCode/HTML, liens sûrs', () => {
  const news = parseSteamNews(steamSample);
  assert.equal(news.length, 2);
  assert.equal(news[0].id, '111');
  assert.equal(news[0].title, 'Update 1.2 & more');
  assert.ok(!news[0].summary.includes('<script>'), 'pas de HTML brut');
  assert.ok(!news[0].summary.includes('[img]'), 'pas de BBCode');
  assert.ok(news[0].summary.includes('Patch notes'));
  assert.ok(news[0].summary.includes('read more'));
  assert.equal(news[1].summary, 'Hello world');
  assert.deepEqual(parseSteamNews(null), []);
  assert.deepEqual(parseSteamNews({ appnews: {} }), []);
  assert.equal(cleanNewsText('<b>gras</b> &amp; [b]bb[/b]'), 'gras & bb');
});

await test('news : /api/news via Steam simulé, en-têtes de cache 1 h', async () => {
  const fetchFn = async (url) => {
    assert.ok(String(url).includes('appid=526870'));
    return { ok: true, json: async () => steamSample };
  };
  const res = await handleNews(new Request('https://site.example/api/news'), {}, null, fetchFn);
  assert.equal(res.status, 200);
  assert.ok((res.headers.get('Cache-Control') || '').includes('max-age=3600'));
  const data = await res.json();
  assert.equal(data.source, 'Steam');
  assert.equal(data.news.length, 2);
});

await test('news : Steam injoignable -> liste vide 200, jamais d’erreur', async () => {
  const down = async () => { throw new Error('réseau coupé'); };
  const res = await handleNews(new Request('https://site.example/api/news'), {}, null, down);
  assert.equal(res.status, 200);
  assert.deepEqual((await res.json()).news, []);
  const http500 = async () => ({ ok: false, status: 500, json: async () => ({}) });
  const res2 = await handleNews(new Request('https://site.example/api/news'), {}, null, http500);
  assert.deepEqual((await res2.json()).news, []);
});

await test('news : route /api/news sans base D1 configurée', async () => {
  /* fetch global simulé : la route ne doit pas exiger env.DB */
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, json: async () => steamSample });
  try {
    const res = await handleRequest(new Request('https://site.example/api/news'), {});
    assert.equal(res.status, 200);
    assert.equal((await res.json()).news.length, 2);
    const other = await handleRequest(new Request('https://site.example/api/me'), {});
    assert.equal(other.status, 500); // le reste exige toujours D1
  } finally {
    globalThis.fetch = originalFetch;
  }
});

/* ---- Pop-up nouvelle mise à jour ---- */
await test('pop-up : première visite = référence silencieuse, pas d’affichage', () => {
  const latest = { id: '111', date: 1766000000 };
  const d = POPUP.decideNewsPopup(latest, null);
  assert.equal(d.action, 'baseline');
  assert.equal(d.store, '1766000000:111');
});

await test('pop-up : même news déjà vue -> rien ; plus récente -> affichage', () => {
  const seen = '1766000000:111';
  assert.equal(POPUP.decideNewsPopup({ id: '111', date: 1766000000 }, seen).action, 'none');
  assert.equal(POPUP.decideNewsPopup({ id: '000', date: 1765000000 }, seen).action, 'none');
  const d = POPUP.decideNewsPopup({ id: '222', date: 1767000000 }, seen);
  assert.equal(d.action, 'show');
  assert.equal(d.store, '1767000000:222');
  /* après fermeture (store mémorisé), elle ne réapparaît pas */
  assert.equal(POPUP.decideNewsPopup({ id: '222', date: 1767000000 }, d.store).action, 'none');
});

await test('pop-up : pas de news / données invalides -> rien', () => {
  assert.equal(POPUP.decideNewsPopup(null, null).action, 'none');
  assert.equal(POPUP.decideNewsPopup({ date: 0 }, null).action, 'none');
  assert.equal(POPUP.decideNewsPopup({ date: 'demain' }, '1766000000:111').action, 'none');
  /* stockage corrompu : traité comme première visite */
  assert.equal(POPUP.decideNewsPopup({ id: '1', date: 10 }, 'nimporte-quoi').action, 'baseline');
});

console.log(`\n${passed} tests partage/news/pop-up OK`);
