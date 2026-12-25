// Panneau boost + arrondis (captures Quentin 25/12 07:47) :
// 1. « Débit visé /min pour ce bloc » un mot par ligne, champ minuscule.
// 2. Débit « 239,9999999 » au retour du mode inversé vers normal.
// 3. « 1 machine(s) (0,03) » incompréhensible, ligne répétée deux fois.
// Lancer : node tests/panneau-boost.test.mjs — aucun réseau.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(root + p, 'utf8');
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

const sb = { document: { documentElement: {} },
  localStorage: { getItem: () => 'fr', setItem: () => {} }, navigator: {} };
sb.window = sb;
vm.createContext(sb);
vm.runInContext(read('public/js/i18n.js'), sb);
const { DICT, LANGS, t, fmt, cleanNum } = sb.I18N;

/* ---------- 2. Arrondis propres ---------- */
test('cleanNum : 239,9999999 -> 240, aucun flottant brut', () => {
  assert.equal(cleanNum(239.9999999), 240);
  assert.equal(String(cleanNum(239.9999999)), '240');
  assert.equal(cleanNum(480.0000001), 480);
  assert.equal(cleanNum(37.5), 37.5);
  assert.equal(cleanNum(12.345678), 12.3457);
  assert.equal(cleanNum(-0.0000001), 0);
  assert.equal(cleanNum('abc'), 0);
  assert.equal(fmt(239.9999999), '240');
  assert.equal(fmt(0.03), '0,03');
  assert.equal(fmt(0.003), '0,003'); // pas un « 0 » trompeur
});

test('app.js : champs débit et retour inversé passent par cleanNum', () => {
  const app = read('public/js/app.js');
  assert.ok(app.includes('first.rate = cleanNum(inverseInfo.rate)'),
    'retour inversé -> normal arrondi');
  assert.ok(app.includes('rate.value = String(cleanNum(plan.rate))'),
    'champ Débit/min du plan arrondi');
  assert.ok(app.includes('String(cleanNum(dep.rate'),
    'champ débit des gisements arrondi');
  assert.ok(app.includes('String(cleanNum(node.rate))'),
    'champ débit visé du panneau arrondi');
  assert.ok(!app.includes('rate.value = String(plan.rate)'),
    'plus aucun débit brut dans un champ');
});

/* ---------- 3. Ligne machines claire, sans doublon ---------- */
test('machines à construire + utilisation, 5 langues', () => {
  for (const lang of LANGS) {
    for (const key of ['machinesBuildUsage', 'machinesBuildOnly']) {
      const v = DICT[lang][key];
      assert.ok(typeof v === 'string' && v.includes('{n}'), key + ' en ' + lang);
    }
    assert.ok(DICT[lang].machinesBuildUsage.includes('{p}'),
      'utilisation {p} en ' + lang);
  }
  assert.equal(t('machinesBuildUsage', { n: 1, p: '3,0' }),
    '1 machine(s) à construire (utilisation : 3,0 %)');
  const app = read('public/js/app.js');
  const pop = app.slice(app.indexOf('function openNodeBoost'),
                        app.indexOf('function buildCostData'));
  assert.ok(pop.includes("t('machinesBuildUsage'"), 'ligne utilisation utilisée');
  assert.ok(pop.includes("t('machinesBuildOnly'"), 'ligne pleine utilisation');
  assert.ok(!pop.includes("t('machinesCount'"),
    'plus de « n machine(s) (exact) » ni de doublon dans le panneau');
  assert.ok(!pop.includes("' (' + fmt("), 'plus d’exact entre parenthèses');
});

/* ---------- 1. Mise en page débit visé ---------- */
test('CSS : libellé au-dessus, champ large, bouton pleine largeur', () => {
  const css = read('public/css/app.css');
  const block = css.slice(css.indexOf('.node-target {'),
                          css.indexOf('/* ===== Assistant'));
  assert.ok(/\.node-target \{[^}]*flex-direction: column/.test(block),
    'colonne : libellé, champ, bouton empilés');
  assert.ok(/\.node-target \{[^}]*align-items: stretch/.test(block),
    'pleine largeur du panneau (desktop + mobile 390px)');
  assert.ok(/\.node-target-label input \{[^}]*width: 100%/.test(block),
    'champ de saisie large');
  assert.ok(/\.node-target-label input \{[^}]*min-height:/.test(block),
    'champ assez haut pour lire 480');
  assert.ok(/\.node-target \.btn \{[^}]*width: 100%/.test(block),
    'bouton en dessous, n’écrase plus le champ');
  assert.ok(!/\.node-target \{[^}]*align-items: end/.test(block),
    'ancienne ligne écrasante abandonnée');
});

test('cache-busting 20261225j + sentinelles nouvelles', () => {
  const html = read('public/index.html');
  assert.ok(html.includes("var V = '20261225j'"));
  assert.ok(html.includes('css/app.css?v=20261225j'));
  assert.ok(html.includes('machinesBuildUsage'), 'sentinelle nouvelle clé');
  assert.ok(html.includes('cleanNum'), 'sentinelle cleanNum');
});

console.log('\npanneau-boost: ' + passed + ' tests OK');
