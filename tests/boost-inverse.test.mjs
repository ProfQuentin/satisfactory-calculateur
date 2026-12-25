// Boost par bloc + mode inversé + débit visé + assistant du site.
// Lancer : node tests/boost-inverse.test.mjs — aucun réseau.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
Object.assign(globalThis, require('../public/js/data-items.js'));
Object.assign(globalThis, require('../public/js/data-recipes.js'));
Object.assign(globalThis, require('../public/js/data-alt.js'));
const ENG = require('../public/js/engine.js');
const SHARE = require('../public/js/share.js');
const SETTINGS = require('../public/js/settings.js');
const ASSISTANT = require('../public/js/assistant.js');

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
const node = (r, id) => r.nodes.find(n => n.item === id);
const near = (a, b, tol = 1e-6) =>
  assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b} (±${tol})`);

/* ---------- Boost par bloc ---------- */
test('boost par bloc : seul le bloc choisi est boosté, éclats uniquement là', () => {
  const base = ENG.calculate([{ item: 'reinforced-iron-plate', rate: 10 }],
    { drillMk: 2, beltMk: 4, pipeMk: 2 });
  near(base.totalPowerMW, 90);
  const r = ENG.calculate([{ item: 'reinforced-iron-plate', rate: 10 }],
    { drillMk: 2, beltMk: 4, pipeMk: 2,
      nodeClocks: { 'reinforced-iron-plate': 200 } });
  const rip = node(r, 'reinforced-iron-plate');
  assert.equal(rip.machinesRounded, 1, '2 assembleuses -> 1 à 200 %');
  assert.equal(rip.clockPercent, 200);
  assert.equal(rip.clockCustom, true);
  assert.equal(rip.powerShards, 2, '1 machine × 2 éclats');
  for (const n of r.nodes) {
    if (n.item === 'reinforced-iron-plate') continue;
    assert.equal(n.clockPercent, 100, n.item + ' reste à 100 %');
    assert.equal(n.powerShards, 0, n.item + ' : aucun éclat');
  }
  assert.equal(r.totalPowerShards, 2);
  near(r.totalPowerMW, 90 - 30 + 15 * Math.pow(2, 1.321928), 0.01);
});

test('boost par bloc : surcharge le global, le global reste le défaut', () => {
  const r = ENG.calculate([{ item: 'reinforced-iron-plate', rate: 10 }],
    { drillMk: 2, beltMk: 4, pipeMk: 2, overclockMachines: 150,
      nodeClocks: { 'reinforced-iron-plate': 100 } });
  assert.equal(node(r, 'reinforced-iron-plate').clockPercent, 100);
  assert.equal(node(r, 'reinforced-iron-plate').powerShards, 0);
  assert.equal(node(r, 'iron-plate').clockPercent, 150);
  assert.ok(node(r, 'iron-plate').powerShards > 0);
});

test('boost par bloc : % invalide rejeté', () => {
  assert.throws(() => ENG.calculate([{ item: 'iron-plate', rate: 10 }],
    { nodeClocks: { 'iron-plate': 300 } }));
  assert.throws(() => ENG.calculate([{ item: 'iron-plate', rate: 10 }],
    { nodeClocks: { 'iron-plate': 50 } }));
});

/* ---------- Mode inversé ---------- */
test('inversé : 1 fer pur + foreuse Mk.2 = 240 minerai -> 160 plaques/min', () => {
  const inv = ENG.calculateInverse('iron-plate',
    { 'iron-ore': { count: 1, purity: 'pure' } },
    { drillMk: 2, beltMk: 5, pipeMk: 2 });
  assert.equal(inv.ok, true);
  near(inv.supplies['iron-ore'].supply, 240);
  near(inv.rate, 160);
  assert.equal(inv.limiting, 'iron-ore');
  assert.equal(inv.transportLimited, false);
  assert.equal(node(inv.result, 'iron-plate').machinesRounded, 8);
  assert.equal(node(inv.result, 'iron-ingot').machinesRounded, 8);
  assert.equal(node(inv.result, 'iron-ore').machinesRounded, 1);
  near(inv.result.totalPowerMW, 76);
});

test('inversé : booster l’extracteur augmente le max, éclats comptés', () => {
  const inv = ENG.calculateInverse('iron-plate',
    { 'iron-ore': { count: 1, purity: 'pure' } },
    { drillMk: 2, beltMk: 5, pipeMk: 2, nodeClocks: { 'iron-ore': 200 } });
  near(inv.rate, 320);
  assert.equal(node(inv.result, 'iron-ore').machinesRounded, 1);
  assert.equal(inv.result.totalPowerShards, 2);
});

test('inversé : le tapis Mk.3 plafonne et c’est signalé', () => {
  const inv = ENG.calculateInverse('iron-plate',
    { 'iron-ore': { count: 1, purity: 'pure' } },
    { drillMk: 3, beltMk: 3, pipeMk: 2 });
  near(inv.rate, 180, 1e-6);
  assert.equal(inv.transportLimited, true);
  assert.equal(inv.transportLimits[0].type, 'belt');
  assert.equal(inv.transportLimits[0].mk, 3);
  assert.equal(inv.transportLimits[0].capacity, 270);
  assert.equal(inv.transportLimits[0].perDepositUncapped, 480);
  assert.equal(node(inv.result, 'iron-ore').machinesRounded, 1);
  near(inv.result.totalPowerMW, 102);
  // Même plafond si on booste l’extracteur à 250 % (600 -> 270).
  const boosted = ENG.calculateInverse('iron-plate',
    { 'iron-ore': { count: 1, purity: 'pure' } },
    { drillMk: 2, beltMk: 3, pipeMk: 2, nodeClocks: { 'iron-ore': 250 } });
  near(boosted.rate, 180);
  assert.equal(boosted.transportLimited, true);
});

test('inversé : gisement manquant = message, pas de faux résultat', () => {
  const inv = ENG.calculateInverse('automated-wiring',
    { 'iron-ore': { count: 1, purity: 'pure' } },
    { drillMk: 2, beltMk: 5, pipeMk: 2 });
  assert.equal(inv.ok, false);
  assert.ok(inv.missing.includes('copper-ore'));
  assert.ok(inv.missing.includes('coal'));
});

test('inversé multi-matières : le facteur limitant est identifié', () => {
  const inv = ENG.calculateInverse('automated-wiring', {
    'iron-ore': { count: 10, purity: 'pure' },
    'copper-ore': { count: 1, purity: 'normal' },
    'coal': { count: 10, purity: 'pure' },
  }, { drillMk: 2, beltMk: 5, pipeMk: 2 });
  assert.equal(inv.ok, true);
  near(inv.rate, 5);
  assert.equal(inv.limiting, 'copper-ore');
  near(inv.supplies['copper-ore'].used, 120);
  near(inv.supplies['iron-ore'].used, 22.5);
});

test('inversé : recette alternative respectée', () => {
  const inv = ENG.calculateInverse('iron-plate', {
    'iron-ore': { count: 1, purity: 'pure' },
    'crude-oil': { count: 1, purity: 'normal' },
  }, { drillMk: 2, beltMk: 5, pipeMk: 2,
       altChoices: { 'iron-plate': 'coated-iron-plate' } });
  assert.equal(inv.ok, true);
  near(inv.rate, 480);
  assert.equal(inv.limiting, 'iron-ore');
  assert.ok(!inv.requiredRaw.includes('water'));
});

/* ---------- Débit visé tapé sur un bloc ---------- */
test('débit visé : 480 minerais/min sur le bloc fer -> 320 plaques/min', () => {
  const d = ENG.calculateFromNode('iron-plate', 'iron-ore', 480,
    { drillMk: 2, beltMk: 4, pipeMk: 2 });
  assert.equal(d.ok, true);
  assert.equal(d.driven, true);
  near(d.rate, 320);
  near(node(d.result, 'iron-ore').rate, 480);
  near(node(d.result, 'iron-ingot').rate, 480);
  assert.equal(node(d.result, 'iron-plate').machinesRounded, 16);
  assert.equal(d.targetTransport.linesNeeded, 1, 'tapis Mk.4 = 480/min');
  const small = ENG.calculateFromNode('iron-plate', 'iron-ore', 480,
    { drillMk: 2, beltMk: 3, pipeMk: 2 });
  assert.equal(small.targetTransport.linesNeeded, 2, 'tapis Mk.3 : 2 lignes à prévoir');
  near(small.rate, 320, 1e-6);
});

test('débit visé : bloc intermédiaire et produit final', () => {
  const d = ENG.calculateFromNode('reinforced-iron-plate', 'screws', 360,
    { drillMk: 2, beltMk: 4, pipeMk: 2 });
  near(d.rate, 30);
  near(node(d.result, 'screws').rate, 360);
  const fin = ENG.calculateFromNode('iron-plate', 'iron-plate', 45,
    { drillMk: 2, beltMk: 4, pipeMk: 2 });
  near(fin.rate, 45);
  const bad = ENG.calculateFromNode('iron-plate', 'copper-ore', 60,
    { drillMk: 2, beltMk: 4, pipeMk: 2 });
  assert.equal(bad.ok, false, 'bloc absent de la chaîne : pas de faux résultat');
  assert.throws(() => ENG.calculateFromNode('iron-plate', 'iron-ore', 0, {}));
});

/* ---------- Partage / sauvegarde rétrocompatibles ---------- */
test('partage : boosts par bloc, mode inversé, gisements, débit visé', () => {
  const encoded = SHARE.encodePlan({
    plans: [{ itemId: 'iron-plate', rate: 160 }],
    options: { minerMk: 2, beltMk: 4, pipeMk: 2, purity: 'normal',
      overclockExtractors: 100, overclockMachines: 100, recipeChoices: {} },
    diagramPositions: {},
    nodeClocks: { 'iron-ore': 200, 'iron-plate': 150 },
    calcMode: 'inverse',
    deposits: { 'iron-ore': { count: 1, purity: 'pure' } },
    drivenTarget: { itemId: 'iron-ore', rate: 480 },
  });
  const decoded = SHARE.decodePlan(encoded);
  assert.deepEqual(decoded.nodeClocks, { 'iron-ore': 200, 'iron-plate': 150 });
  assert.equal(decoded.calcMode, 'inverse');
  assert.deepEqual(decoded.deposits['iron-ore'], { count: 1, purity: 'pure' });
  assert.deepEqual(decoded.drivenTarget, { itemId: 'iron-ore', rate: 480 });
});

test('partage : ancien lien sans b/m/g/t = mode normal, aucun boost', () => {
  const old = SHARE.sanitizeSharedPlan({
    plans: [{ itemId: 'iron-plate', rate: 60 }],
    options: { minerMk: 2, beltMk: 4, pipeMk: 2, purity: 'normal' },
    diagramPositions: {},
  });
  assert.equal(old.calcMode, 'normal');
  assert.deepEqual(old.nodeClocks, {});
  assert.deepEqual(old.deposits, {});
  assert.equal(old.drivenTarget, null);
});

test('réglages : calcMode nettoyé, défaut normal', () => {
  const base = { minerMk: 2, beltMk: 4, pipeMk: 2, purity: 'normal' };
  assert.equal(SETTINGS.sanitizeSettings({ ...base, calcMode: 'inverse' }).calcMode, 'inverse');
  assert.equal(SETTINGS.sanitizeSettings({ ...base, calcMode: 'nimporte' }).calcMode, 'normal');
  assert.equal(SETTINGS.sanitizeSettings(base).calcMode, 'normal');
});

/* ---------- i18n + câblage statique ---------- */
const root = new URL('..', import.meta.url).pathname;
const sandbox = { document: { documentElement: {} },
  localStorage: { getItem: () => null, setItem: () => {} }, navigator: {} };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(readFileSync(root + 'public/js/i18n.js', 'utf8'), sandbox);
const { DICT, LANGS } = sandbox.I18N;

test('i18n : nouvelles clés présentes et non vides dans les 5 langues', () => {
  const keys = ['calcModeNormal', 'calcModeInverse', 'depositsTitle', 'depositCount',
    'maxProduction', 'limitingFactor', 'nodeBoostTitle', 'nodeBoostReset',
    'resetAllBoosts', 'beltLimiting', 'pipeLimiting', 'targetRate',
    'applyTargetRate', 'drivenBy', 'backToDeposits', 'assistantTitle',
    'assistantSubtitle', 'assistantPlaceholder', 'assistantSend', 'assistantWelcome'];
  for (const key of keys) for (const lang of LANGS) {
    const v = DICT[lang][key];
    assert.ok(typeof v === 'string' && v.trim() && v !== key, `${key} en ${lang}`);
  }
  const counts = LANGS.map(l => Object.keys(DICT[l]).length);
  assert.ok(counts.every(c => c === counts[0]), 'parité des clés : ' + counts.join(','));
});

test('statique : badge boost, clic bloc, débit visé, assistant, cache-busting', () => {
  const html = readFileSync(root + 'public/index.html', 'utf8');
  const app = readFileSync(root + 'public/js/app.js', 'utf8');
  const diagram = readFileSync(root + 'public/js/diagram.js', 'utf8');
  assert.ok(html.includes('js/assistant.js'), 'assistant chargé');
  const versions = new Set([(html.match(/css\/app\.css\?v=([^"]+)/) || [])[1], (html.match(/var V = '([^']+)'/) || [])[1]]);
  assert.equal(versions.size, 1, 'une seule version ?v=');
  assert.ok([...versions][0] > '20261225d', 'cache-busting incrémenté : ' + [...versions][0]);
  assert.ok(diagram.includes('onNodeClick'), 'clic bloc câblé');
  assert.ok(/clockCustom|badge/.test(diagram), 'badge % sur bloc boosté');
  assert.ok(app.includes('calculateFromNode'), 'débit visé câblé');
  assert.ok(app.includes('SAT_ASSISTANT.mount'), 'assistant monté');
  assert.ok(app.includes("t('targetRate')"), 'champ débit visé dans le panneau');
});

/* ---------- Assistant du site ---------- */
const data = {
  items: SAT_ITEMS, recipes: SAT_RECIPES, machines: SAT_MACHINES, alt: SAT_ALT,
  map: require('../public/js/data-map.js').SAT_MAP,
  world: require('../public/js/data-world.js').SAT_WORLD,
  guide: require('../public/js/data-guide.js').SAT_GUIDE,
};

test('assistant : recette plaque renforcée avec les bons chiffres', () => {
  const r = ASSISTANT.answer('Recette de la plaque de fer renforcée', data, 'fr');
  assert.equal(r.topic, 'recipe');
  assert.ok(r.text.includes('30 Plaque de fer/min'), r.text);
  assert.ok(r.text.includes('60 Vis/min'), r.text);
  assert.ok(r.text.includes('5 Plaque de fer renforcée/min'), r.text);
  assert.ok(r.text.includes('Assembleuse'), r.text);
  assert.ok(r.actions.some(a => a.type === 'calculate' &&
    a.itemId === 'reinforced-iron-plate'));
  // Tolérance accents / formulation courte
  const r2 = ASSISTANT.answer('recette plaque renforcee', data, 'fr');
  assert.ok(r2.text.includes('Plaque de fer renforcée'), r2.text);
});

test('assistant : où trouver du charbon (gisements par pureté)', () => {
  const r = ASSISTANT.answer('Où trouver du charbon ?', data, 'fr');
  assert.equal(r.topic, 'resource');
  assert.ok(r.text.includes('62 gisements'), r.text);
  assert.ok(r.text.includes('15 impur') && r.text.includes('31 normal') &&
    r.text.includes('16 pur'), r.text);
  assert.ok(r.actions.some(a => a.type === 'view' && a.view === 'map'));
  const typo = ASSISTANT.answer('ou trouver du charbonn', data, 'fr');
  assert.equal(typo.topic, 'resource', typo.text);
  const en = ASSISTANT.answer('Where can I find coal?', data, 'en');
  assert.ok(en.text.includes('62 nodes'), en.text);
});

test('assistant : booster un bloc + Somersloop', () => {
  const boost = ASSISTANT.answer('Comment booster un seul bloc ?', data, 'fr');
  assert.equal(boost.topic, 'boost');
  assert.ok(/cliquez un bloc/i.test(boost.text), boost.text);
  assert.ok(/éclats ne sont payés que pour les blocs boostés/i.test(boost.text), boost.text);
  const somer = ASSISTANT.answer("C'est quoi un Somersloop ?", data, 'fr');
  assert.equal(somer.topic, 'collectible');
  assert.ok(somer.text.includes('106'), somer.text);
  assert.ok(somer.actions.some(a => a.view === 'map'));
});

test('assistant : question inconnue = aveu honnête + Discord', () => {
  const r = ASSISTANT.answer('Quelle est la capitale de la France ?', data, 'fr');
  assert.equal(r.topic, 'unknown');
  assert.ok(/je ne sais pas/i.test(r.text), r.text);
  assert.ok(r.text.includes('@tintin_001'), r.text);
  assert.ok(!/Paris/.test(r.text), 'aucun chiffre/fait inventé');
});

test('assistant : suggestions dans les 5 langues', () => {
  for (const lang of ['fr', 'en', 'es', 'ar', 'sq']) {
    assert.equal(ASSISTANT.LABELS[lang].suggestions.length, 4, lang);
    assert.ok(ASSISTANT.LABELS[lang].unknown.includes('@tintin_001'), lang);
  }
});

console.log(`\nboost-inverse: ${passed} tests OK`);
