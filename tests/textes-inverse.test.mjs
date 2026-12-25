// Textes bruts + mode inversé vide (bug 25/12, captures de Quentin) :
// mélange de versions pendant la propagation (nouvel index/app.js avec
// anciens i18n.js/engine.js en cache Safari). Aucun réseau.
// Lancer : node tests/textes-inverse.test.mjs
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(root + p, 'utf8');
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
async function atest(name, fn) { await fn(); passed++; console.log('ok -', name); }

/* ---------- 1. Toutes les clés utilisées existent dans les 5 langues ---------- */
const sbI18n = { document: { documentElement: {} },
  localStorage: { getItem: () => 'fr', setItem: () => {} }, navigator: {} };
sbI18n.window = sbI18n;
vm.createContext(sbI18n);
vm.runInContext(read('public/js/i18n.js'), sbI18n);
const { DICT, LANGS } = sbI18n.I18N;

test('scan t()/data-i18n : aucune clé absente des 5 langues', () => {
  const used = new Set();
  for (const f of ['app', 'assistant', 'diagram', 'map', 'fullscreen',
                   'news-popup', 'share', 'settings']) {
    const src = read(`public/js/${f}.js`);
    for (const m of src.matchAll(/(?:\bt|ctx\.t|\.t)\('([A-Za-z0-9_]+)'/g)) used.add(m[1]);
    // Clés passées en variable/ternaire : t(actif ? 'exitFullscreen' : 'fullscreen')
    for (const m of src.matchAll(/'([A-Za-z][A-Za-z0-9_]{2,})'/g)) {
      if (Object.hasOwn(DICT.fr, m[1])) used.add(m[1]);
    }
  }
  const html = read('public/index.html');
  for (const m of html.matchAll(/data-i18n(?:-ph)?="([A-Za-z0-9_]+)"/g)) used.add(m[1]);
  assert.ok(used.size >= 240, 'clés utilisées scannées : ' + used.size);
  // « altitude » est le vrai mot en français et en anglais.
  const sameAsKeyOk = new Set(['altitude']);
  for (const key of used) {
    for (const lang of LANGS) {
      const v = DICT[lang][key];
      assert.ok(typeof v === 'string' && v.trim(), `clé ${key} absente/vide en ${lang}`);
      if (!sameAsKeyOk.has(key)) assert.notEqual(v, key, `clé ${key} brute en ${lang}`);
    }
  }
  // Les clés des captures de Quentin, nommément.
  for (const key of ['nodeBoostTitle', 'machinesCount', 'nodeBoostShards',
    'targetRate', 'applyTargetRate', 'nodeBoostReset', 'resetAllBoosts',
    'exitFullscreen', 'fullscreen', 'assistantTitle', 'calcModeNormal',
    'calcModeInverse', 'calcModeInverseHint', 'depositsTitle', 'depositsHint']) {
    assert.ok(used.has(key), key + ' utilisée dans le code');
    assert.notEqual(DICT.fr[key], key, key + ' traduite en français');
  }
});

/* ---------- 2. _headers + version + chargeur auto-réparateur ---------- */
test('_headers no-cache HTML/JS/CSS, version 20261225h, chargeur sentinelle', () => {
  assert.ok(existsSync(root + 'public/_headers'), 'public/_headers présent');
  const headers = read('public/_headers');
  for (const path of ['/index.html', '/', '/js/*', '/css/*']) {
    assert.ok(headers.includes(path), '_headers couvre ' + path);
  }
  assert.ok((headers.match(/Cache-Control: no-cache/g) || []).length >= 4,
    'no-cache sur HTML, JS et CSS');
  const html = read('public/index.html');
  assert.ok(!html.includes('20261225g'), 'ancienne version g abandonnée');
  assert.ok(html.includes("var V = '20261225h'"), 'chargeur en version h');
  assert.ok(html.includes('css/app.css?v=20261225h'), 'CSS en version h');
  for (const needle of ['calcModeInverse', 'calculateInverse', 'SAT_ASSISTANT',
                        '&fresh=', 'REPAIR']) {
    assert.ok(html.includes(needle), 'chargeur : ' + needle);
  }
  // Ordre de chargement préservé (fullscreen avant diagram/map, app en dernier).
  assert.ok(html.indexOf('js/fullscreen.js') < html.indexOf('js/diagram.js'));
  assert.ok(html.indexOf('js/assistant.js') < html.indexOf('js/app.js'));
});

/* ---------- 3. Chargeur exécuté : anciens fichiers -> réparation ---------- */
await atest('chargeur : mélange de versions détecté et réparé une fois', async () => {
  const html = read('public/index.html');
  const loader = html.match(/<script>\n(\(function \(\) \{[\s\S]*?\}\)\(\);)\n<\/script>/)[1];
  const loads = [];
  const cssEl = { href: 'css/app.css?v=20261225h' };
  const fakeWindow = {};
  const fakeDocument = {
    getElementById: (id) => (id === 'app-css' ? cssEl : null),
    createElement: () => ({}),
    body: {
      appendChild(el) {
        loads.push(el.src);
        const fresh = el.src.includes('&fresh=');
        // Premier passage : anciens i18n/engine en cache, assistant absent.
        // Passage réparation (fresh) : fichiers à jour.
        if (el.src.includes('js/i18n.js')) {
          fakeWindow.I18N = fresh
            ? { t: (k) => 'traduit:' + k }
            : { t: (k) => k };
        }
        if (el.src.includes('js/engine.js')) {
          fakeWindow.SAT_ENGINE = fresh
            ? { calculateInverse() {}, calculateFromNode() {}, extractionInfo() {} }
            : { calculate() {} };
        }
        if (fresh && el.src.includes('js/assistant.js')) fakeWindow.SAT_ASSISTANT = {};
        if (fresh && el.src.includes('js/fullscreen.js')) fakeWindow.FullscreenView = {};
        if (fresh && el.src.includes('js/diagram.js')) fakeWindow.Diagram = {};
        if (el.src.includes('js/settings.js')) {
          fakeWindow.SAT_SETTINGS = fresh
            ? { sanitizeSettings: (s) => ({ calcMode: s.calcMode }) }
            : { sanitizeSettings: () => ({}) };
        }
        queueMicrotask(() => el.onload && el.onload());
        return el;
      },
    },
  };
  const sb = { window: fakeWindow, document: fakeDocument, console, Date, Promise };
  vm.createContext(sb);
  vm.runInContext(loader, sb);
  await new Promise((r) => setTimeout(r, 30));
  const freshLoads = loads.filter((src) => src.includes('&fresh='));
  assert.ok(freshLoads.some((src) => src.includes('js/i18n.js')), 'i18n rechargé frais');
  assert.ok(freshLoads.some((src) => src.includes('js/engine.js')), 'engine rechargé frais');
  assert.ok(cssEl.href.includes('&fresh='), 'CSS rechargé frais');
  assert.ok(loads[loads.length - 1].startsWith('js/app.js?v=20261225h&fresh='),
    'app.js chargé en dernier, frais : ' + loads[loads.length - 1]);
  assert.equal(loads.filter((src) => src.includes('js/app.js')).length, 1,
    'app.js chargé une seule fois, pas de boucle');
  assert.ok(!loads.some((src) => src.includes('data-items') && src.includes('&fresh=')),
    'fichiers data (const) jamais rechargés');
});

/* ---------- 4. Mode inversé : repli local + état ancien malformé ---------- */
function loadAppSandbox() {
  const sb = {
    console, setTimeout, clearTimeout, URLSearchParams,
    navigator: {},
    localStorage: { getItem: () => null, setItem: () => {} },
    document: {
      readyState: 'loading',
      documentElement: {},
      addEventListener: () => {},
      querySelector: () => null,
      querySelectorAll: () => [],
    },
    location: { hash: '#calc', search: '', pathname: '/' },
    history: { replaceState: () => {} },
    fetch: () => Promise.reject(new Error('offline')),
  };
  sb.window = sb;
  vm.createContext(sb);
  for (const f of ['data-items', 'data-recipes', 'data-alt', 'data-world',
                   'data-map', 'data-guide', 'settings', 'share', 'i18n']) {
    vm.runInContext(read(`public/js/${f}.js`), sb, { filename: f + '.js' });
  }
  // Ancien engine.js : calculate seulement, pas de mode inversé.
  sb.SAT_ENGINE = { calculate: () => ({ nodes: [] }) };
  vm.runInContext(read('public/js/app.js'), sb, { filename: 'app.js' });
  sb.SAT_APP_DEBUG.loadData();
  return sb;
}

test('inversé repli : Plaque de fer, gisements par défaut, résultat', () => {
  const sb = loadAppSandbox();
  const dbg = sb.SAT_APP_DEBUG;
  dbg.setDeposits({});
  const inv = dbg.inverseFallback('iron-plate');
  assert.equal(inv.ok, true);
  assert.deepEqual([...inv.requiredRaw], ['iron-ore']);
  // Défaut : 1 gisement normal, foreuse Mk.3 (240/min) -> 160 plaques/min.
  assert.equal(dbg.getDeposits()['iron-ore'].count, 1);
  assert.ok(Math.abs(inv.rate - 160) < 1e-6, '160 plaques/min, obtenu ' + inv.rate);
  assert.ok(inv.result.nodes.length > 0, 'schéma calculé');
});

test('inversé repli : état ancien malformé normalisé, pas de boîte vide', () => {
  const sb = loadAppSandbox();
  const dbg = sb.SAT_APP_DEBUG;
  dbg.setDeposits({
    'iron-ore': { count: '1', purity: 'pure' },
    'coal': { count: -5, purity: 'nimporte', rate: 'abc' },
    'copper-ore': null,
    'water': 'pas-un-objet',
  });
  dbg.normalizeDeposits();
  const dep = dbg.getDeposits();
  assert.equal(dep['iron-ore'].count, 1);
  assert.equal(dep['iron-ore'].purity, 'pure');
  assert.equal(dep['coal'].count, 0);
  assert.ok(!('rate' in dep['coal']), 'rate invalide retiré');
  assert.ok(!('copper-ore' in dep) && !('water' in dep), 'entrées invalides retirées');
  const inv = dbg.inverseFallback('iron-plate');
  assert.equal(inv.ok, true);
  // 1 fer pur, foreuse Mk.3 : 480 minerais/min -> 320 plaques/min.
  assert.ok(Math.abs(inv.rate - 320) < 1e-6, '320 plaques/min, obtenu ' + inv.rate);
  // Gisement explicitement à 0 : message clair, gisements quand même listés.
  dbg.setDeposits({ 'iron-ore': { count: 0, purity: 'normal' } });
  const missing = dbg.inverseFallback('iron-plate');
  assert.equal(missing.ok, false);
  assert.deepEqual([...missing.missing], ['iron-ore']);
  assert.deepEqual([...missing.requiredRaw], ['iron-ore']);
  // Débit visé 480 sur le minerai -> 320 plaques/min, même en repli.
  const driven = dbg.drivenFallback('iron-plate', 'iron-ore', 480);
  assert.equal(driven.ok, true);
  assert.ok(Math.abs(driven.rate - 320) < 1e-6);
});

test('app : garde-fous câblés (normalisation, repli, message inversé)', () => {
  const app = read('public/js/app.js');
  for (const needle of ['normalizeOptions()', 'normalizeDeposits()',
    'inverseFallback(first.itemId)', 'drivenFallback(first.itemId',
    'inverseEmptyMessage()', 'ensureDefaultDeposits']) {
    assert.ok(app.includes(needle), 'app.js : ' + needle);
  }
});

console.log(`\ntextes-inverse: ${passed} tests OK`);
