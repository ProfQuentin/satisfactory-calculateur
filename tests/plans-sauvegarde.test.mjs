// Noms machines FR officiels + sauvegarde de plan visible (27/12) :
// Smelter = « Fonderie », Foundry = « Haut fourneau » : inversion
// demandée explicitement par Quentin (27/12), contre la localisation
// officielle du jeu qui dit l'inverse. Identifiants inchangés.
// Bouton « Sauvegarder ce plan » dans la barre du schéma, connexion
// guidée si invité, sauvegarde auto après connexion, écraser un plan.
// Lancer : node tests/plans-sauvegarde.test.mjs — aucun réseau.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(root + p, 'utf8');
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

const app = read('public/js/app.js');
const diagram = read('public/js/diagram.js');
const html = read('public/index.html');
const guide = read('public/js/data-guide.js');

const sb = { document: { documentElement: {} },
  localStorage: { getItem: () => 'fr', setItem: () => {} }, navigator: {} };
sb.window = sb;
vm.createContext(sb);
vm.runInContext(read('public/js/i18n.js'), sb);
vm.runInContext(read('public/js/data-recipes.js') + ';globalThis.SAT_MACHINES = SAT_MACHINES;', sb);

test('machines FR : Fonderie/Haut fourneau inversés à la demande de Quentin', () => {
  const M = sb.SAT_MACHINES;
  const expected = {
    smelter: 'Fonderie', foundry: 'Haut fourneau', constructor: 'Constructeur',
    assembler: 'Assembleuse', manufacturer: 'Façonneuse', refinery: 'Raffinerie',
    blender: 'Mélangeur', packager: 'Conditionneur',
    'particle-accelerator': 'Accélérateur de particules',
    converter: 'Convertisseur', 'quantum-encoder': 'Encodeur quantique',
    'miner-mk1': 'Foreuse Mk.1', 'water-extractor': 'Pompe à eau',
    'oil-extractor': 'Pompe à pétrole'
  };
  for (const [id, fr] of Object.entries(expected))
    assert.equal(M[id].name.fr, fr, `${id} = ${fr}`);
  assert.equal(M.smelter.icon, 'smelter.png');
  assert.equal(M.foundry.icon, 'foundry.png');
  assert.equal(M.smelter.powerMW, 4);
  assert.equal(M.foundry.powerMW, 16);
});

test('i18n : clés sauvegarde traduites dans les 5 langues', () => {
  for (const lang of ['fr', 'en', 'es', 'ar', 'sq']) {
    sb.I18N.setLang(lang);
    for (const k of ['saveThisPlan', 'savePlanLoginHint', 'overwritePlan',
                     'planOverwritten', 'confirmOverwritePlan']) {
      const v = sb.I18N.t(k, { name: 'X' });
      assert.ok(v && v !== k, `${lang}/${k} traduit`);
      assert.ok(!v.includes('{name}'), `${lang}/${k} interpole`);
    }
  }
});

test('bouton Sauvegarder ce plan dans la barre du schéma', () => {
  assert.ok(diagram.includes('ctx.onSavePlan'), 'diagram appelle onSavePlan');
  assert.ok(diagram.includes("ctx.t('saveThisPlan')"), 'libellé i18n');
  assert.ok(app.includes('onSavePlan: savePlanFromDiagram'), 'app branche le bouton');
});

test('parcours : invité guidé, sauvegarde après connexion, écraser', () => {
  assert.ok(app.includes('pendingPlanSave = true'), 'intention mémorisée');
  assert.ok(app.includes("t('savePlanLoginHint')"), 'explication dans la modale');
  assert.ok(app.includes('maybeSavePendingPlan()'), 'sauvegarde après connexion');
  assert.ok(app.includes("sessionStorage.setItem('sat-pending-plan-save'"),
    'survit au retour Discord');
  assert.ok(app.includes("method: 'PUT', body: { data: currentPlanData() }"),
    'écraser via PUT');
  assert.ok(app.includes("t('confirmOverwritePlan'"), 'confirmation avant écraser');
  assert.ok(app.includes("toast(t('planSaved'))"), 'confirmation visible');
});

test('guide FR/EN et cache-busting à jour', () => {
  assert.ok(guide.includes('Sauvegarder ce plan'), 'guide FR');
  assert.ok(guide.includes('Save this plan'), 'guide EN');
  assert.ok(html.includes("var V = '20261227c'"), 'version chargeur');
  assert.ok(html.includes('css/app.css?v=20261227c'), 'version CSS');
  assert.ok(html.includes("i18n.t('saveThisPlan')"), 'sentinelle anti-mélange');
});

console.log(`plans-sauvegarde: ${passed} tests OK`);
