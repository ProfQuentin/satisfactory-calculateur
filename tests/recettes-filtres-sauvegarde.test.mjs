// Recettes alternatives : filtres débloquées / pas encore + sauvegarde
// qui ne s'efface pas (demande Quentin en vocal, 27/12 : il venait de
// tout cocher à la main par rapport à sa partie).
// Cause corrigée : en invité, palier/recettes/succès/collectibles ne
// vivaient qu'en mémoire (seuls les réglages allaient dans le
// navigateur) et s'effaçaient au rechargement ; à la connexion, l'état
// du compte écrasait les coches faites en invité.
// Lancer : node tests/recettes-filtres-sauvegarde.test.mjs — aucun réseau.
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

/* ---------- Fonctions pures : fusion sans perte + filtre ---------- */
const sb = { console };
sb.window = sb;
vm.createContext(sb);
vm.runInContext(read('public/js/progress.js'), sb);
const P = sb.SAT_PROGRESS;

test('fusion connexion : union des recettes, aucune coche perdue', () => {
  const local = { tier: 6, altUnlocked: ['a', 'b', 'b'], achievements: { pc: { x: true }, ps5: {} },
    collectibles: { slugs: 10 }, collected: { m1: true }, settings: { minerMk: 2 } };
  const server = { tier: 5, altUnlocked: ['b', 'c'], achievements: { pc: {}, ps5: { y: true } },
    collectibles: { slugs: 4, mercer: 2 }, collected: { m2: true }, settings: { minerMk: 3 } };
  const m = P.mergeStates(local, server);
  assert.deepEqual([...m.altUnlocked].sort(), ['a', 'b', 'c'], 'union recettes invité + compte');
  assert.equal(m.tier, 6, 'palier le plus avancé');
  assert.ok(m.achievements.pc.x && m.achievements.ps5.y, 'succès union');
  assert.equal(m.collectibles.slugs, 10, 'compteur = max');
  assert.equal(m.collectibles.mercer, 2);
  assert.ok(m.collected.m1 && m.collected.m2, 'collectibles union');
  assert.equal(m.settings.minerMk, 3, 'réglages du compte priment');
});

test('fusion : compte neuf ou état vide ne perd rien du local', () => {
  const local = { tier: null, altUnlocked: ['a'], settings: { beltMk: 4 } };
  for (const server of [null, {}, { altUnlocked: [] }]) {
    const m = P.mergeStates(local, server);
    assert.deepEqual([...m.altUnlocked], ['a']);
    assert.equal(m.settings.beltMk, 4, 'réglages navigateur gardés');
  }
  const m2 = P.mergeStates({}, { tier: 3, altUnlocked: ['z'] });
  assert.equal(m2.tier, 3);
  assert.deepEqual([...m2.altUnlocked], ['z']);
});

test('sanitize : anciens formats et valeurs douteuses nettoyés', () => {
  const s = P.sanitizeState({ tier: 99, altUnlocked: ['a', 'a', '', null, 42],
    achievements: ['old1'], collectibles: { slugs: '7', bad: -2 }, collected: { m: 1, n: 0 } });
  assert.equal(s.tier, null);
  assert.deepEqual([...s.altUnlocked], ['a', '42']);
  assert.ok(s.achievements.pc.old1 && s.achievements.ps5.old1, 'ancien format plat réparti');
  assert.equal(s.collectibles.slugs, 7);
  assert.equal(s.collectibles.bad, undefined);
  assert.deepEqual([...Object.keys(s.collected)], ['m']);
});

test('filtre : toutes / débloquées / pas encore', () => {
  const list = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  assert.deepEqual([...P.filterAlt(list, ['b'], 'all').map((r) => r.id)], ['a', 'b', 'c']);
  assert.deepEqual([...P.filterAlt(list, ['b'], 'unlocked').map((r) => r.id)], ['b']);
  assert.deepEqual([...P.filterAlt(list, ['b'], 'locked').map((r) => r.id)], ['a', 'c']);
  assert.equal(P.filterAlt(list, [], 'unlocked').length, 0);
  assert.equal(P.filterAlt(list, ['a', 'b', 'c'], 'locked').length, 0);
});

/* ---------- i18n : nouvelles clés dans les 5 langues ---------- */
const sb2 = { document: { documentElement: {} },
  localStorage: { getItem: () => 'fr', setItem: () => {} }, navigator: {} };
sb2.window = sb2;
vm.createContext(sb2);
vm.runInContext(read('public/js/i18n.js'), sb2);
const NEW_KEYS = ['altFilterAll', 'altFilterUnlocked', 'altFilterLocked',
  'altNoneUnlocked', 'altAllUnlocked', 'altSavedBrowser', 'altSavedAccount',
  'altSaving', 'altSaveError', 'altLoginToSync'];

test('i18n : 10 nouvelles clés traduites dans les 5 langues', () => {
  for (const lang of ['fr', 'en', 'es', 'ar', 'sq']) {
    sb2.I18N.setLang(lang);
    for (const k of NEW_KEYS) {
      const v = sb2.I18N.t(k, { n: 3, time: '11:32' });
      assert.ok(v && v !== k, `${lang}/${k} traduit`);
      assert.ok(!v.includes('{n}') && !v.includes('{time}'), `${lang}/${k} interpole`);
    }
  }
  sb2.I18N.setLang('fr');
  assert.equal(sb2.I18N.t('altFilterLocked', { n: 40 }), 'Pas encore débloquées (40)');
  assert.ok(sb2.I18N.t('altSavedBrowser', { time: '11:32' }).includes('11:32'));
});

/* ---------- Interface : filtres combinés recherche/catégories ---------- */
test('filtres dans la page, combinés à la recherche, compteurs', () => {
  assert.ok(html.includes('id="alt-filter"'), 'barre de filtre');
  for (const mode of ['all', 'unlocked', 'locked'])
    assert.ok(html.includes(`data-alt-filter="${mode}"`), `bouton ${mode}`);
  assert.ok(html.includes('id="alt-save-status"'), 'indicateur de sauvegarde');
  const render = app.slice(app.indexOf('function renderAlt()'), app.indexOf('function renderAltBulk'));
  assert.ok(render.includes('PROGRESS.filterAlt(searched, state.altUnlocked, altFilter)'),
    'filtre appliqué après la recherche');
  assert.ok(render.includes("t('altFilterLocked'"), 'compteur pas encore débloquées');
  assert.ok(render.includes("'altNoneUnlocked'") && render.includes("'altAllUnlocked'"),
    'messages vides spécifiques');
  assert.ok(app.includes("altFilter = btn.dataset.altFilter;"), 'clic filtre branché');
  assert.ok(app.includes("if (altFilter !== 'all') renderAlt();"),
    'cocher/décocher sous filtre met la liste à jour');
});

/* ---------- Sauvegarde : locale immédiate, compte, fusion ---------- */
test('persistance invité : état complet dans le navigateur, chargé au démarrage', () => {
  assert.ok(app.includes("var STATE_KEY = 'sat-progress-v1';"), 'clé navigateur');
  const persist = app.slice(app.indexOf('function persistLocalState'), app.indexOf('function loadLocalState'));
  assert.ok(persist.includes('localStorage.setItem(STATE_KEY'), 'écriture navigateur');
  assert.ok(persist.includes('state: personalSnapshot()'), 'état personnel complet, recettes comprises (jamais celui de l’usine)');
  const changed = app.slice(app.indexOf('function stateChanged()'), app.indexOf('/* ================= API comptes'));
  assert.ok(changed.includes('persistLocalState();'), 'sauvegarde locale à chaque changement');
  assert.ok(changed.indexOf('persistLocalState();') < changed.indexOf('if (!user) return;'),
    'locale même en invité, avant le retour invité');
  assert.ok(app.includes('loadLocalState(); /* progression sauvegardée'),
    'rechargée au démarrage');
  const load = app.slice(app.indexOf('function loadLocalState'), app.indexOf('function saveTimeText'));
  assert.ok(load.includes('PROGRESS.sanitizeState'), 'état local nettoyé');
  assert.ok(load.includes('applyState(saved)'), 'état local appliqué');
});

test('connexion : fusion sans perte puis renvoi au compte', () => {
  const login = app.slice(app.indexOf('function afterLogin()'), app.indexOf('function updateAccountBtn'));
  assert.ok(login.includes('var localBefore = JSON.parse(JSON.stringify(state));'),
    'état invité capturé avant connexion');
  assert.ok(login.includes('PROGRESS.mergeStates(localBefore, s || {})'), 'fusion union');
  assert.ok(!login.includes('applyState(s);'), 'plus d’écrasement par le compte');
  assert.ok(login.includes("api('/api/state', { method: 'PUT', body: personalSnapshot() })"),
    'fusion renvoyée au compte');
});

test('indicateur sauvegardé : navigateur/compte, heure, invitation connexion', () => {
  const status = app.slice(app.indexOf('function renderAltSaveStatus'), app.indexOf('var syncTimer'));
  assert.ok(status.includes("'altSavedAccount' : 'altSavedBrowser'"), 'lieu de sauvegarde');
  assert.ok(status.includes('saveTimeText(saveStatus.at)'), 'heure affichée');
  assert.ok(status.includes("t('altLoginToSync')"), 'invitation si invité');
  assert.ok(status.includes("t('altSaveError')"), 'erreur compte signalée, coches gardées');
  const changed = app.slice(app.indexOf('function stateChanged()'), app.indexOf('/* ================= API comptes'));
  assert.ok(changed.includes("saveStatus = { kind: 'error'"), 'échec réseau non silencieux');
});

test('import de code : fusion, pas de remplacement', () => {
  const imp = app.slice(app.indexOf('function importCode'), app.indexOf('/* ================= Succès'));
  assert.ok(imp.includes('PROGRESS.mergeStates(state, imported)'), 'import en union');
});

/* ---------- Style / mobile / cache ---------- */
test('style filtre + indicateur, retour à la ligne mobile, cache-busting', () => {
  assert.ok(/\.alt-filter \{ display: flex; gap: \.5rem; flex-wrap: wrap;/.test(css),
    'filtres flexibles 390px');
  assert.ok(/\.alt-filter \.btn\.is-active \{ background: var\(--accent\);/.test(css),
    'filtre actif orange');
  assert.ok(/\.alt-save-status \{ display: flex;/.test(css), 'indicateur flexible');
  assert.ok(html.includes("var V = '20261227h'"), 'chargeur version 20261227h');
  assert.ok(html.includes('css/app.css?v=20261227h'), 'CSS version 20261227h');
  assert.ok(html.includes("i18n.t('altFilterUnlocked') === 'altFilterUnlocked'"),
    'sentinelle anti-mélange nouvelle clé');
  assert.equal((html.match(/js\/progress\.js/g) || []).length, 2,
    'progress.js chargé + rechargeable anti-cache');
  assert.ok(html.includes('window.SAT_PROGRESS.mergeStates'), 'sentinelle module');
});

console.log(`recettes-filtres-sauvegarde: OK (${passed} tests)`);
