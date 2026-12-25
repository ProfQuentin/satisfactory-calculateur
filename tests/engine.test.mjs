// Tests du moteur — lancer : node tests/engine.test.mjs
// Charge les données (module.exports conditionnel) dans les globales, puis engine.js.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
Object.assign(globalThis, require('../public/js/data-items.js'));
Object.assign(globalThis, require('../public/js/data-recipes.js'));
Object.assign(globalThis, require('../public/js/data-alt.js'));
const { calculate } = require('../public/js/engine.js');

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
const node = (r, id) => r.nodes.find(n => n.item === id);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);

// Couverture des données
test('données: 97 objets sélectionnables, 113 alt dont 101 utilisables', () => {
  assert.equal(SAT_ITEMS.filter(i => i.selectable).length, 97);
  assert.equal(SAT_ALT.length, 113);
  assert.equal(SAT_ALT.filter(a => a.usableInCalc).length, 101);
  for (const i of SAT_ITEMS.filter(i => i.selectable))
    assert.ok(SAT_RECIPES[i.id], 'recette standard manquante: ' + i.id);
});

// Cas historique de l'appli : 10 plaques de fer renforcées/min, foreuse Mk2,
// pureté normale = 90 MW exactement.
// Détail : 2 assembleuses (30) + 3 constructeurs plaques (12) + 3 vis (12)
// + 2 tiges (8) + 4 fonderies fer (16) + 1 foreuse Mk2 pour 120 minerai/min (12) = 90.
test('défaut: 10 plaques renforcées/min = 90 MW exactement', () => {
  const r = calculate([{ item: 'reinforced-iron-plate', rate: 10 }]);
  near(r.totalPowerMW, 90, 1e-9, 'puissance totale');
  near(r.rawInputs['iron-ore'], 120, 1e-9, 'minerai de fer');
  assert.equal(node(r, 'reinforced-iron-plate').machines, 2);
  assert.equal(node(r, 'iron-ore').machine, 'miner-mk2');
});

test('10 moteurs/min ≈ 425 MW (±5)', () => {
  const r = calculate([{ item: 'motor', rate: 10 }]);
  console.log('   moteurs:', r.totalPowerMW.toFixed(2), 'MW, bruts:', r.rawInputs);
  near(r.totalPowerMW, 425, 5, 'puissance moteurs');
});

test('plaque de fer recouverte: le plastique apparaît dans les intrants', () => {
  const std = calculate([{ item: 'iron-plate', rate: 75 }]);
  assert.ok(!node(std, 'plastic'), 'pas de plastique en recette standard');
  const alt = calculate([{ item: 'iron-plate', rate: 75 }],
    { altChoices: { 'iron-plate': 'coated-iron-plate' } });
  assert.ok(node(alt, 'plastic') && node(alt, 'plastic').rate > 0, 'plastique requis');
  assert.ok(alt.rawInputs['crude-oil'] > 0, 'pétrole brut requis via le plastique');
  assert.ok(alt.rawInputs['iron-ore'] < std.rawInputs['iron-ore'], 'moins de fer');
});

test('recette alternative appliquée au produit final', () => {
  const r = calculate([{ item: 'iron-ingot', rate: 100 }],
    { altChoices: { 'iron-ingot': 'pure-iron-ingot' } });
  assert.ok(r.rawInputs['water'] > 0, 'lingot pur consomme de l’eau');
  assert.equal(node(r, 'iron-ingot').machine, 'refinery');
});

test('multi-plans: les lingots communs fusionnent en un seul nœud', () => {
  const r = calculate([
    { item: 'reinforced-iron-plate', rate: 10 },
    { item: 'iron-rod', rate: 30 },
  ]);
  const ingots = r.nodes.filter(n => n.item === 'iron-ingot');
  assert.equal(ingots.length, 1, 'un seul nœud lingot de fer');
  near(ingots[0].rate, 150, 1e-9, '120 (plaques) + 30 (tiges)');
  near(r.rawInputs['iron-ore'], 150, 1e-9, 'minerai total');
});

test('sous-produit compensé: boucle eau de l’aluminium', () => {
  const r = calculate([{ item: 'aluminum-ingot', rate: 60 }]);
  // solution d’alumine: 90 eau/min demandée, le scrap en rend 30 -> net 60
  near(r.rawInputs['water'], 60, 1e-6, 'eau nette');
  // silice: 75/min demandée par la fonderie, 25 fournie en sous-produit -> 50 à produire
  near(node(r, 'silica').rate, 50, 1e-6, 'silice nette après compensation');
});

test('recyclage plastique/caoutchouc: converge sans boucle infinie', () => {
  const r = calculate([{ item: 'plastic', rate: 60 }],
    { altChoices: { 'plastic': 'recycled-plastic', 'rubber': 'recycled-rubber' } });
  assert.ok(r.totalPowerMW > 0 && r.rawInputs['crude-oil'] > 0);
  console.log('   plastique recyclé:', r.totalPowerMW.toFixed(1), 'MW, pétrole',
    r.rawInputs['crude-oil'].toFixed(1), '/min');
});

test('limites: >8 plans et alt non utilisable rejetés', () => {
  assert.throws(() => calculate(Array(9).fill({ item: 'iron-plate', rate: 1 })));
  assert.throws(() => calculate([{ item: 'coal', rate: 10 }],
    { altChoices: { 'coal': 'biocoal' } }));
});

console.log(`\n${passed} tests OK`);
