// Tout cocher / tout décocher (retour joueur, 26/12) :
// 1. Recettes alternatives : boutons sur les recettes AFFICHÉES (recherche
//    respectée), nombre dans le libellé, confirmation avant décocher >= 5.
// 2. Carte : tout afficher/masquer les filtres (affichage seulement) ;
//    tout marquer/décocher les collectibles, global + par type,
//    confirmation avant d'effacer une progression, sauvegarde en une fois.
// Lancer : node tests/tout-cocher.test.mjs — aucun réseau.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(root + p, 'utf8');
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

const app = read('public/js/app.js');
const map = read('public/js/map.js');
const html = read('public/index.html');
const css = read('public/css/app.css');

/* ---------- i18n : nouvelles clés dans les 5 langues ---------- */
const sb = { document: { documentElement: {} },
  localStorage: { getItem: () => 'fr', setItem: () => {} }, navigator: {} };
sb.window = sb;
vm.createContext(sb);
vm.runInContext(read('public/js/i18n.js'), sb);
const NEW_KEYS = ['selectAllShown', 'deselectAllShown', 'selectAll', 'deselectAll',
  'confirmUncheckAlt', 'altBulkChecked', 'altBulkUnchecked', 'showAllLayers',
  'hideAllLayers', 'markAllCollected', 'unmarkAllCollected',
  'confirmUncheckCollectibles', 'collectiblesBulkDone'];

test('i18n : 13 nouvelles clés traduites dans les 5 langues, aucun texte brut', () => {
  for (const lang of ['fr', 'en', 'es', 'ar', 'sq']) {
    sb.I18N.setLang(lang);
    for (const k of NEW_KEYS) {
      const v = sb.I18N.t(k, { n: 3 });
      assert.ok(v && v !== k, `${lang}/${k} traduit`);
      assert.ok(!v.includes('{n}'), `${lang}/${k} interpole {n}`);
    }
  }
  sb.I18N.setLang('fr');
  assert.equal(sb.I18N.t('selectAllShown', { n: 113 }), 'Tout cocher les affichées (113)');
});

/* ---------- Recettes alternatives ---------- */
test('recettes : boutons sur les affichées, recherche respectée, compteurs', () => {
  assert.ok(html.includes('id="alt-bulk"'), 'conteneur boutons dans index');
  assert.ok(app.includes('renderAltBulk(list)'), 'renderAlt passe la liste filtrée');
  assert.ok(app.includes("t('selectAllShown', { n: fmt(toCheck.length, 0) })"),
    'libellé tout cocher avec nombre restant');
  assert.ok(app.includes("t('deselectAllShown', { n: fmt(toUncheck.length, 0) })"),
    'libellé tout décocher avec nombre coché');
  assert.ok(app.includes('checkBtn.disabled = !toCheck.length'), 'désactivé si rien à cocher');
  assert.ok(app.includes('uncheckBtn.disabled = !toUncheck.length'), 'désactivé si rien à décocher');
});

test('recettes : confirmation avant décocher en masse, choix calculateur nettoyés', () => {
  assert.ok(app.includes('toUncheck.length >= 5'), 'seuil de confirmation');
  assert.ok(app.includes("window.confirm(t('confirmUncheckAlt'"), 'confirmation traduite');
  assert.ok(app.includes('if (removed[options.recipeChoices[itemId]]) delete options.recipeChoices[itemId];'),
    'recettes décochées retirées des choix du calculateur');
  const bulk = app.slice(app.indexOf('function renderAltBulk'), app.indexOf('function renderAltCountersOnly'));
  assert.equal((bulk.match(/stateChanged\(\)/g) || []).length, 2, 'sauvegarde compte/local à chaque action');
  assert.equal((bulk.match(/recalc\(\)/g) || []).length, 2, 'calculateur recalculé');
  assert.equal((bulk.match(/renderAlt\(\)/g) || []).length, 2, 'liste et compteurs rafraîchis');
});

/* ---------- Carte : filtres ---------- */
test('carte filtres : tout afficher / tout masquer, couches + puretés', () => {
  assert.ok(map.includes("ctx.t('showAllLayers')") && map.includes("ctx.t('hideAllLayers')"),
    'boutons traduits');
  assert.ok(map.includes('function setAllLayers(on)'), 'action globale');
  assert.ok(map.includes('layerState[k].checkbox.checked = on'), 'cases couches synchronisées');
  assert.ok(map.includes('purityOn = [on, on, on]'), 'puretés incluses');
  assert.ok(map.includes('purityCbs.forEach'), 'cases puretés synchronisées');
  const bulk = map.slice(map.indexOf('function setAllLayers'), map.indexOf('showAllBtn.addEventListener'));
  assert.ok(!bulk.includes('hideCollected'), 'masquer les collectés reste à part');
  assert.ok(!bulk.includes('confirm'), 'affichage seulement : pas de confirmation');
});

/* ---------- Carte : collectibles ---------- */
test('carte collectibles : global + par type, confirmation, sauvegarde unique', () => {
  assert.ok(map.includes("ctx.t('markAllCollected')") && map.includes("ctx.t('unmarkAllCollected')"),
    'boutons globaux traduits');
  assert.ok(map.includes("setCollectibles(def.key, true)") && map.includes("setCollectibles(def.key, false)"),
    'boutons par type sur chaque carte');
  assert.ok(map.includes("setCollectibles(null, true)") && map.includes("setCollectibles(null, false)"),
    'boutons globaux branchés');
  assert.ok(map.includes("window.confirm(\n            ctx.t('confirmUncheckCollectibles'") ||
            map.includes("ctx.t('confirmUncheckCollectibles'"), 'confirmation avant effacer');
  assert.ok(map.includes('ctx.onCollectiblesBulk(collected, counters)'),
    'sauvegarde en une fois côté app');
  assert.ok(app.includes('onCollectiblesBulk: function (collected, counters)'),
    'app reçoit le bulk');
  assert.ok(app.includes('state.collected = collected;'), 'marqueurs collectés remplacés');
  const bulk = map.slice(map.indexOf('function setCollectibles'), map.indexOf('var collBulk'));
  assert.ok(bulk.includes('counters[k] = on ?'), 'compteurs à jour (total ou 0)');
  assert.ok(bulk.includes('refreshMarkers()'), 'marqueurs rafraîchis');
  assert.ok(bulk.includes('counterRefreshers.forEach'), 'compteurs affichés rafraîchis');
  assert.ok(map.includes('markAllBtn.disabled = allFull'), 'tout marquer désactivé si complet');
  assert.ok(map.includes('unmarkAllBtn.disabled = !any'), 'tout décocher désactivé si vide');
});

/* ---------- Style / mobile / cache ---------- */
test('style boutons groupés, retour à la ligne mobile, cache-busting', () => {
  assert.ok(/\.bulk-actions \{ display: flex; gap: \.5rem; flex-wrap: wrap;/.test(css),
    'boutons flexibles, passent à la ligne en 390px');
  assert.ok(/\.bulk-actions \.btn \{ min-height: 2\.2rem; \}/.test(css), 'cibles tactiles');
  assert.ok(html.includes("var V = '20261227e'"), 'chargeur version 20261227e');
  assert.ok(html.includes('css/app.css?v=20261227e'), 'CSS version 20261227e');
  assert.ok(html.includes("i18n.t('selectAllShown') === 'selectAllShown'"),
    'sentinelle anti-mélange sur la nouvelle clé');
});

console.log(`tout-cocher: OK (${passed} tests)`);
