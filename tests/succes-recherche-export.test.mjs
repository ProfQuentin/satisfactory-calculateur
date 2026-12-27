// Recherche succès + tout cocher succès + export image des succès
// (demande Quentin, 26/12) et recherche recettes toutes langues/accents.
// Lancer : node tests/succes-recherche-export.test.mjs — aucun réseau.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(root + p, 'utf8');
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

const app = read('public/js/app.js');
const html = read('public/index.html');

/* ---------- i18n : 10 nouvelles clés dans les 5 langues ---------- */
const sb = { document: { documentElement: {} },
  localStorage: { getItem: () => 'fr', setItem: () => {} }, navigator: {} };
sb.window = sb;
vm.createContext(sb);
vm.runInContext(read('public/js/i18n.js'), sb);
const NEW_KEYS = ['searchAchievement', 'achSelectAllShown', 'achDeselectAllShown',
  'confirmUncheckAch', 'achBulkChecked', 'achBulkUnchecked', 'achExportDone',
  'achLegendEarned', 'achLegendMissing', 'achShownCount'];

test('i18n : 10 nouvelles clés traduites dans les 5 langues', () => {
  for (const lang of ['fr', 'en', 'es', 'ar', 'sq']) {
    sb.I18N.setLang(lang);
    for (const k of NEW_KEYS) {
      const v = sb.I18N.t(k, { n: 3 });
      assert.ok(v && v !== k, `${lang}/${k} traduit`);
      assert.ok(!v.includes('{n}'), `${lang}/${k} interpole {n}`);
    }
  }
  sb.I18N.setLang('fr');
  assert.equal(sb.I18N.t('achSelectAllShown', { n: 44 }), 'Tout cocher les affichés (44)');
});

/* ---------- Fonctions réelles extraites de app.js ---------- */
function extractFn(name) {
  const start = app.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' présente dans app.js');
  let depth = 0, i = app.indexOf('{', start);
  for (let j = i; j < app.length; j++) {
    if (app[j] === '{') depth++;
    else if (app[j] === '}' && --depth === 0) return app.slice(start, j + 1);
  }
  throw new Error(name + ' illisible');
}
const ctx = { localName: sb.I18N.localName, console };
vm.createContext(ctx);
vm.runInContext([
  extractFn('searchNorm'), extractFn('allLangTexts'), extractFn('searchMatches'),
  extractFn('isPlatinum'), extractFn('syncPlatinum')
].join('\n'), ctx);

test('recherche : accents, casse, toutes langues, mots multiples', () => {
  const ach = { name: { fr: 'Attrapez-les toutes', en: 'Get All The Things' },
    description: { fr: 'Récupérez les trois types d’électrolimace.',
      en: 'Gather all three Power Slug types.' } };
  const texts = ctx.allLangTexts(ach);
  assert.ok(ctx.searchMatches(texts, 'electrolimace'), 'sans accent trouve électrolimace');
  assert.ok(ctx.searchMatches(texts, 'ÉLECTROLIMACE'), 'casse + accents');
  assert.ok(ctx.searchMatches(texts, 'power slug'), 'nom/description EN depuis le FR');
  assert.ok(ctx.searchMatches(texts, 'trois types'), 'plusieurs mots');
  assert.ok(!ctx.searchMatches(texts, 'fondations'), 'pas de faux positif');
});

test('platine : automatique, par onglet, jamais à la main', () => {
  const ps5 = [{ id: 'a' }, { id: 'b' },
    { id: 'satisfactory-performance', grade: 'platinum',
      name: { fr: 'Performance remarquable' } }];
  const done = { a: true };
  ctx.syncPlatinum(ps5, done);
  assert.ok(!done['satisfactory-performance'], 'platine absent tant qu’il en manque');
  done.b = true; ctx.syncPlatinum(ps5, done);
  assert.ok(done['satisfactory-performance'], 'platine dès que tout le reste est coché');
  delete done.a; ctx.syncPlatinum(ps5, done);
  assert.ok(!done['satisfactory-performance'], 'platine retiré si on décoche');
  const pc = [{ id: 'a' }, { id: 'b' }]; /* pas de platine sur PC */
  const donePc = { a: true, b: true };
  ctx.syncPlatinum(pc, donePc);
  assert.deepEqual(Object.keys(donePc).sort(), ['a', 'b'], 'PC sans platine');
});

/* ---------- Branchement page Succès ---------- */
test('succès : recherche, compteur, aucun résultat, boutons sur les affichés', () => {
  assert.ok(html.includes('id="ach-search"'), 'barre de recherche dans index');
  assert.ok(html.includes('data-i18n-ph="searchAchievement"'), 'placeholder traduit');
  assert.ok(html.includes('id="ach-bulk"'), 'conteneur tout cocher');
  assert.ok(html.includes('id="ach-export"'), 'bouton export image');
  assert.ok(app.includes("$('#ach-search').addEventListener('input', renderAchievements)"),
    'recherche branchée');
  assert.ok(app.includes("t('achShownCount'"), 'compteur de résultats');
  assert.ok(app.includes("t('noResult')"), 'message aucun résultat');
  assert.ok(app.includes('renderAchBulk(shown, list, done)'), 'boutons sur la liste affichée');
  assert.ok(app.includes('shown.filter(function (a) { return !isPlatinum(a); })'),
    'platine exclu du tout cocher manuel');
  assert.ok(app.includes("window.confirm(t('confirmUncheckAch'"), 'confirmation avant décocher');
  assert.ok(app.includes('stateChanged(); renderAchievements();'), 'sauvegarde compte/local');
});

test('recettes : recherche nom FR + EN + ingrédients/produit, accents', () => {
  assert.ok(app.includes('allLangTexts(r.raw || r)'), 'noms de recette toutes langues');
  assert.ok(app.includes('itemAllNames(o.itemId)'), 'produit toutes langues');
  assert.ok(app.includes('itemAllNames(i.itemId)'), 'ingrédients toutes langues');
  assert.ok(app.includes('searchMatches(texts, query)'), 'comparaison normalisée');
});

/* ---------- Export image des succès ---------- */
const sb2 = {}; sb2.window = sb2;
vm.createContext(sb2);
vm.runInContext(read('public/js/achievements-export.js'), sb2);
const EXP = sb2.SAT_ACH_EXPORT;

test('export : image complète obtenus/manquants, pseudo, compteur, pied', () => {
  const items = Array.from({ length: 45 }, (_, i) => ({
    name: 'Succès numéro ' + (i + 1) + ' avec un nom assez long',
    desc: 'Description du succès ' + (i + 1) + ' qui explique la condition.',
    done: i < 27, platinum: i === 0
  }));
  const built = EXP.buildSvg({
    title: 'Succès & trophées', platformLabel: 'PS5', username: 'ProfQuentin',
    dateLabel: '26/12/2026', doneCount: 27, total: 45, percentText: '60 %',
    earnedLabel: 'Obtenus', missingLabel: 'Manquants',
    siteAddress: 'satisfactory-calculateur.pages.dev',
    logo: 'data:image/png;base64,AAAA', items
  });
  assert.ok(built.svg.startsWith('<svg'), 'SVG autonome');
  assert.equal(built.width, 1680);
  assert.ok(built.height > 1500, 'assez grande pour 45 entrées : ' + built.height);
  for (const s of ['ProfQuentin', 'PS5', '27 / 45', '60 %', 'Obtenus', 'Manquants',
    'satisfactory-calculateur.pages.dev', 'Succès numéro 45'])
    assert.ok(built.svg.includes(s), 'contient ' + s);
  assert.ok(built.svg.includes('#fa9549'), 'orange du site, cases obtenues');
  assert.ok(built.svg.includes('#8fd8e8'), 'bordure platine');
  assert.ok(built.svg.includes('data:image/png;base64,AAAA'), 'logo SC embarqué');
  assert.equal(EXP.filename('ps5', 'Prof Quentin'), 'succes-satisfactory-ps5-prof-quentin.png');
  assert.equal(EXP.filename('pc', ''), 'succes-satisfactory-pc.png');
});

test('export : branchement app (pseudo, partage natif, téléchargement)', () => {
  assert.ok(app.includes('window.SAT_ACH_EXPORT.buildSvg'), 'générateur utilisé');
  assert.ok(app.includes('user && user.username'), 'pseudo si connecté');
  assert.ok(app.includes('navigator.canShare({ files: [file] })'), 'partage natif mobile');
  assert.ok(app.includes("a.download = filename"), 'téléchargement sinon');
  assert.ok(html.includes("'js/achievements-export.js'"), 'chargé par le chargeur');
  assert.ok(html.includes('!window.SAT_ACH_EXPORT'), 'sentinelle anti-mélange');
  assert.ok(html.includes("i18n.t('searchAchievement') === 'searchAchievement'"),
    'sentinelle nouvelle clé');
});

test('cache-busting 20261227d', () => {
  assert.ok(html.includes("var V = '20261227d'"));
  assert.ok(html.includes('css/app.css?v=20261227d'));
});

console.log(`succes-recherche-export: ${passed} tests OK`);
