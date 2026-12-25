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

// --- Surcadence / boost ---
test('boost 100 % explicite = défaut (90 MW, 0 éclat)', () => {
  const r = calculate([{ item: 'reinforced-iron-plate', rate: 10 }],
    { overclockExtractors: 100, overclockMachines: 100 });
  near(r.totalPowerMW, 90, 1e-9, 'puissance totale');
  assert.equal(r.totalPowerShards, 0);
  assert.ok(r.nodes.every(n => n.powerShards === 0 && n.clockPercent === 100));
});

test('foreuse 250 %: débit x2,5, puissance x2,5^1,321928, 3 éclats', () => {
  // 120 minerai/min, foreuse Mk2 (120/min, 12 MW) -> 0,4 foreuse à 250 %
  const r = calculate([{ item: 'reinforced-iron-plate', rate: 10 }],
    { overclockExtractors: 250 });
  const ore = node(r, 'iron-ore');
  near(ore.machines, 0.4, 1e-9, 'foreuses fractionnaires');
  assert.equal(ore.machinesRounded, 1);
  near(ore.powerMW, 0.4 * 12 * Math.pow(2.5, 1.321928), 1e-9, 'puissance foreuse');
  near(ore.powerMW / ore.machines, 12 * Math.pow(2.5, 1.321928), 1e-9, 'puissance par foreuse');
  assert.equal(ore.shardsPerMachine, 3);
  assert.equal(ore.powerShards, 3);
  assert.equal(r.totalPowerShards, 3);
  // les machines de production restent à 100 % : 90 - 12 + puissance foreuse boostée
  near(r.totalPowerMW, 78 + ore.powerMW, 1e-9, 'total');
});

test('machines 200 %: moitié de machines, éclats sur machines construites', () => {
  const r = calculate([{ item: 'reinforced-iron-plate', rate: 10 }],
    { overclockMachines: 200 });
  const plate = node(r, 'reinforced-iron-plate');
  near(plate.machines, 1, 1e-9, 'assembleuses 2 -> 1');
  assert.equal(plate.shardsPerMachine, 2);
  assert.equal(plate.powerShards, 2);
  near(plate.powerMW, 1 * 15 * Math.pow(2, 1.321928), 1e-9, 'puissance assembleuse');
  // intrants inchangés malgré le boost
  near(r.rawInputs['iron-ore'], 120, 1e-9, 'minerai inchangé');
  assert.equal(node(r, 'iron-ore').clockPercent, 100);
  assert.ok(r.totalPowerShards > 2, 'éclats sur toutes les étapes de production');
});

test('boost 150 %: 1 éclat/machine, arrondi des machines construites', () => {
  const r = calculate([{ item: 'iron-plate', rate: 60 }], { overclockMachines: 150 });
  const plate = node(r, 'iron-plate'); // 20/min par constructeur -> 60/(20x1,5) = 2
  near(plate.machines, 2, 1e-9, 'constructeurs');
  assert.equal(plate.powerShards, 2);
  assert.throws(() => calculate([{ item: 'iron-plate', rate: 60 }], { overclockMachines: 300 }));
  assert.throws(() => calculate([{ item: 'iron-plate', rate: 60 }], { overclockExtractors: 0 }));
});

// Recettes alternatives: débits par minute (1 machine à 100 %) conformes au jeu.
// Régression 25/12/2026: la carte Vis moulées affichait 2,5 vis/min au lieu de 50
// (normalizeRecipe dans app.js écrasait la quantité de sortie à 1).
test('recettes alternatives: débits/min connus (wiki officiel)', () => {
  const perMin = (id) => {
    const a = SAT_ALT.find(x => x.id === id);
    assert.ok(a, 'recette introuvable: ' + id);
    const conv = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v * 60 / a.time]));
    return { inputs: conv(a.inputs), outputs: conv(a.outputs), machine: a.machine };
  };
  let r = perMin('cast-screws'); // Vis moulées: 5 lingots -> 20 vis / 24 s
  near(r.inputs['iron-ingot'], 12.5, 1e-9, 'vis moulées intrant');
  near(r.outputs['screws'], 50, 1e-9, 'vis moulées sortie');
  r = perMin('charcoal'); // Charbon de bois: 1 bois -> 10 charbon / 4 s
  near(r.inputs['wood'], 15, 1e-9, 'charbon intrant');
  near(r.outputs['coal'], 150, 1e-9, 'charbon sortie');
  r = perMin('wet-concrete'); // Béton humide: 6 calcaire + 5 eau -> 4 béton / 3 s
  near(r.inputs['limestone'], 120, 1e-9, 'béton humide calcaire');
  near(r.inputs['water'], 100, 1e-9, 'béton humide eau');
  near(r.outputs['concrete'], 80, 1e-9, 'béton humide sortie');
  r = perMin('coated-iron-plate'); // Plaque recouverte
  near(r.inputs['iron-ingot'], 37.5, 1e-9, 'plaque recouverte lingot');
  near(r.inputs['plastic'], 7.5, 1e-9, 'plaque recouverte plastique');
  near(r.outputs['iron-plate'], 75, 1e-9, 'plaque recouverte sortie');
  r = perMin('steel-cast-plate'); // Plaque moulée en acier: 1+1 -> 3 / 4 s, fonderie
  near(r.inputs['iron-ingot'], 15, 1e-9, 'plaque acier lingot fer');
  near(r.inputs['steel-ingot'], 15, 1e-9, 'plaque acier lingot acier');
  near(r.outputs['iron-plate'], 45, 1e-9, 'plaque acier sortie');
  assert.equal(r.machine, 'foundry');
  // le moteur utilise les mêmes quantités: 50 vis/min = 1 constructeur, 12,5 lingots/min
  const calc = calculate([{ item: 'screws', rate: 50 }],
    { altChoices: { 'screws': 'cast-screws' } });
  near(node(calc, 'screws').machines, 1, 1e-9, 'constructeurs vis moulées');
  near(node(calc, 'iron-ingot').rate, 12.5, 1e-9, 'lingots pour 50 vis/min');
  // garde anti-régression sur l'affichage (formulaText passe par normalizeRecipe)
  const app = require('node:fs').readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
  assert.ok(app.includes('var outputs = ioList(r.outputs);'), 'normalizeRecipe doit lire r.outputs');
});

console.log(`\n${passed} tests OK`);
