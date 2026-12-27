// Renommage des plans (27/12) : nom modifiable à la sauvegarde
// (pré-rempli avec le nom automatique, vide = automatique), bouton
// Renommer dans Mes plans, nom choisi en invité conservé jusqu'après
// la connexion (retour Discord compris), écraser garde le nom.
// Lancer : node tests/plans-renommage.test.mjs — aucun réseau.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(root + p, 'utf8');
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

const app = read('public/js/app.js');
const html = read('public/index.html');
const css = read('public/css/app.css');
const fullscreen = read('public/js/fullscreen.js');
const guide = read('public/js/data-guide.js');

const sb = { document: { documentElement: {} },
  localStorage: { getItem: () => 'fr', setItem: () => {} }, navigator: {} };
sb.window = sb;
vm.createContext(sb);
vm.runInContext(read('public/js/i18n.js'), sb);

test('i18n : clés renommage traduites dans les 5 langues', () => {
  for (const lang of ['fr', 'en', 'es', 'ar', 'sq']) {
    sb.I18N.setLang(lang);
    for (const k of ['renamePlan', 'planRenamed', 'emptyAutoName']) {
      const v = sb.I18N.t(k);
      assert.ok(v && v !== k, `${lang}/${k} traduit`);
    }
  }
});

test('fenêtre de nom : modale, champ 80 max, Sauvegarder/Annuler, Échap/Entrée', () => {
  assert.ok(html.includes('id="plan-name-modal"'), 'modale dans index.html');
  assert.ok(app.includes('function askPlanName('), 'askPlanName');
  assert.ok(app.includes('input.maxLength = 80'), 'limite 80 côté client');
  assert.ok(app.includes("t('save')") && app.includes("t('cancel')"), 'boutons');
  assert.ok(app.includes("ev.key === 'Escape'") && app.includes("ev.key === 'Enter'"),
    'Échap annule, Entrée valide');
  assert.ok(css.includes('.plan-name-modal { z-index: 140; }'),
    'au-dessus de la modale compte');
  assert.ok(css.includes('.plan-name-actions .btn { min-height: 44px; }'),
    'boutons tactiles accessibles clavier mobile');
  assert.ok(fullscreen.includes("'plan-name-modal'"), 'suit en plein écran');
});

test('sauvegarde : nom pré-rempli automatique, vide = automatique, annuler = rien', () => {
  assert.ok(app.includes("askPlanName(defaultPlanName(), 'saveThisPlan', 'emptyAutoName')"),
    'pré-rempli avec produit + date');
  assert.ok(app.includes('cleanPlanName(name, defaultPlanName())'),
    'vide retombe sur le nom automatique');
  assert.ok(app.includes('if (name === null) return;'), 'annulation sans sauvegarde');
  assert.ok(app.includes("replace(/\\s+/g, ' ')"), 'espaces resserrés');
});

test('invité : le nom choisi survit à la connexion et au retour Discord', () => {
  assert.ok(app.includes("sessionStorage.setItem('sat-pending-plan-name', chosen)"),
    'nom mémorisé avant connexion');
  assert.ok(app.includes("sessionStorage.getItem('sat-pending-plan-name')"),
    'nom relu après connexion');
  assert.ok(app.includes("sessionStorage.removeItem('sat-pending-plan-name')"),
    'nom effacé après usage');
  assert.ok(app.includes('doSavePlan(name, null)'), 'sauvegarde auto avec ce nom');
});

test('Mes plans : bouton Renommer, PUT nom seul, toast, écraser garde le nom', () => {
  assert.ok(app.includes("t('renamePlan')"), 'bouton Renommer');
  assert.ok(app.includes("method: 'PUT', body: { name: chosen }"),
    'renommage sans toucher aux données');
  assert.ok(app.includes("toast(t('planRenamed'))"), 'confirmation visible');
  assert.ok(app.includes("method: 'PUT', body: { data: currentPlanData() }"),
    'écraser envoie les données seules, le nom est gardé côté serveur');
  assert.ok(app.includes('cleanPlanName(name, saved.name'),
    'renommage vide = nom actuel conservé');
});

test('guide FR/EN et cache-busting à jour', () => {
  assert.ok(guide.includes('les renommer'), 'guide FR');
  assert.ok(guide.includes('rename them'), 'guide EN');
  assert.ok(html.includes("var V = '20261227g'"), 'version chargeur');
  assert.ok(html.includes('css/app.css?v=20261227g'), 'version CSS');
  assert.ok(html.includes("i18n.t('renamePlan')"), 'sentinelle anti-mélange');
});

console.log(`plans-renommage: OK (${passed} tests)`);
