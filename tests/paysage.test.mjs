// Téléphone paysage (capture Quentin 25/12 08:00, plein écran) :
// 1. Panneau boost plus haut que l'écran, bouton de validation inatteignable.
// 2. Bloc exact façon Modeler « 0,38 × Foreuse Mk.3 », panneau « 1 machine (38 %) » :
//    garder l'exact, ajouter le nombre à construire quand il diffère.
// Lancer : node tests/paysage.test.mjs — aucun réseau.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(root + p, 'utf8');
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

const css = read('public/css/app.css');
const landscape = css.slice(css.indexOf('/* ===== Téléphone paysage'));

test('panneau boost : hauteur bornée 100dvh + défilement interne au doigt', () => {
  const block = css.slice(css.indexOf('.node-boost-popover {'),
                          css.indexOf('.node-boost-head'));
  assert.ok(/max-height: calc\(100dvh - 24px - env\(safe-area-inset-top/.test(block),
    'max-height 100dvh moins marges et safe areas');
  assert.ok(/overflow-y: auto/.test(block), 'défilement interne');
  assert.ok(/-webkit-overflow-scrolling: touch/.test(block), 'défilement fluide iOS');
  assert.ok(/overscroll-behavior: contain/.test(block), 'pas de chaînage au schéma');
  assert.ok(/touch-action: pan-y/.test(block), 'geste vertical pour le panneau');
  assert.ok(/box-sizing: border-box/.test(block), 'padding inclus dans la hauteur');
});

test('paysage hauteur faible : panneau compact, titre une ligne', () => {
  assert.ok(landscape.includes('@media (orientation: landscape) and (max-height: 500px)'),
    'media query paysage téléphone');
  assert.ok(/\.node-boost-popover \{[^}]*max-height: calc\(100dvh - 16px/.test(landscape),
    'hauteur encore bornée en paysage');
  assert.ok(/\.node-boost-head strong \{[^}]*white-space: nowrap/.test(landscape),
    'titre sur une ligne');
  assert.ok(/\.node-boost-popover \{[^}]*padding: \.55rem/.test(landscape),
    'espacements resserrés');
  assert.ok(/\.node-target-label input \{[^}]*min-height: 2\.15rem/.test(landscape),
    'champ débit compact mais lisible');
});

test('autres panneaux blindés : compte, assistant, partage, avis, carte', () => {
  const modal = css.slice(css.indexOf('.modal-card {'), css.indexOf('.modal-head'));
  assert.ok(/max-height: calc\(100dvh/.test(modal) && /overflow-y: auto/.test(modal),
    'modale compte bornée et défilante');
  assert.ok(/\.assistant-panel \{[^}]*max-height: min\(620px, calc\(100dvh/.test(css),
    'assistant borné à la hauteur visible');
  assert.ok(/\.assistant-messages \{[^}]*min-height: 0/.test(css),
    'messages assistant défilants sans pousser le formulaire dehors');
  assert.ok(/\.assistant-panel \{[^}]*max-height: calc\(100dvh - 76px/.test(landscape),
    'assistant paysage borné');
  assert.ok(/\.share-box \{[^}]*flex-wrap: wrap/.test(css),
    'partage : champ et bouton passent à la ligne si besoin');
  assert.ok(/\.reviews-form textarea \{[^}]*min-height: 3rem/.test(landscape),
    'avis compact en paysage');
  assert.ok(/\.map-popup \{[^}]*max-height: calc\(100dvh - 90px\)[^}]*overflow-y: auto/.test(landscape),
    'popup carte bornée et défilante');
});

test('app.js : panneau rouvert en haut, validation ramenée à l’écran au focus', () => {
  const app = read('public/js/app.js');
  assert.ok(app.includes('pop.scrollTop = 0'), 'défilement repart du haut');
  assert.ok(app.includes('targetBtn.scrollIntoView'), 'bouton visible quand le clavier monte');
});

/* ---------- Libellé machines : arrondi supérieur + utilisation ---------- */
const sb = { document: { documentElement: {},
  createElementNS: () => ({ setAttribute() {}, appendChild() {} }),
  createElement: () => ({ getContext: () => ({ measureText: (s) => ({ width: s.length * 7 }) }) }) },
  localStorage: { getItem: () => 'fr', setItem: () => {} }, navigator: {} };
sb.window = sb;
vm.createContext(sb);
vm.runInContext(read('public/js/i18n.js'), sb);
vm.runInContext(read('public/js/diagram.js'), sb);
const ctx = { fmt: sb.I18N.fmt, t: sb.I18N.t };
const label = sb.Diagram.machineLabel;

test('bloc : exact gardé, « 0,38 × Foreuse Mk.3 (1 à construire) »', () => {
  assert.equal(label({ machines: 0.375, machinesRounded: 1, machineName: 'Foreuse Mk.3' }, ctx),
    '0,38 × Foreuse Mk.3 (1 à construire)');
  assert.equal(label({ machines: 0.03, machineName: 'Foreuse Mk.2' }, ctx),
    '0,03 × Foreuse Mk.2 (1 à construire)');
});

test('bloc : entiers pleins sans parenthèse, partiels exact + à construire', () => {
  assert.equal(label({ machines: 16, machinesRounded: 16, machineName: 'Haut fourneau' }, ctx),
    '16 × Haut fourneau');
  assert.equal(label({ machines: 3, machineName: 'Constructeur' }, ctx),
    '3 × Constructeur');
  assert.equal(label({ machines: 2.5, machineName: 'Assembleuse' }, ctx),
    '2,5 × Assembleuse (3 à construire)');
  assert.equal(label({ machines: 0, machineName: 'Assembleuse' }, ctx), '');
  assert.equal(label({ machines: 1.2 }, ctx), '1,2 machine(s) (2 à construire)');
});

test('schéma, infobulle, export PNG et vue Détail : même libellé', () => {
  const diagram = read('public/js/diagram.js');
  assert.ok(diagram.includes('foot.push(machinesTxt)'), 'pied de bloc via machineLabel');
  assert.ok(diagram.includes("machineLabel(n, ctx) ? ' · ' + machineLabel(n, ctx)"),
    'infobulle via machineLabel');
  assert.ok(diagram.includes("ctx.fmt(n.machines) + ' × ' + n.machineName + buildTxt"),
    'exact en premier dans le schéma (donc aussi dans le PNG, qui réutilise le SVG)');
  const html = read('public/index.html');
  assert.ok(html.includes('machinesToBuildShort'), 'sentinelle anti-mélange pour la nouvelle clé');
  const app = read('public/js/app.js');
  assert.ok(app.includes('window.Diagram.machineLabel(n, diagramCtx())'),
    'vue Détail alignée sur le schéma');
});

test('« à construire » court traduit dans les 5 langues', () => {
  for (const lang of sb.I18N.LANGS) {
    const v = sb.I18N.DICT[lang].machinesToBuildShort;
    assert.ok(typeof v === 'string' && v.includes('{n}'), 'machinesToBuildShort en ' + lang);
  }
});

test('cache-busting 20261225k', () => {
  const html = read('public/index.html');
  assert.ok(html.includes("var V = '20261225k'"));
  assert.ok(html.includes('css/app.css?v=20261225k'));
  assert.ok(!html.includes('20261225j'), 'ancienne version abandonnée');
});

console.log('\npaysage: ' + passed + ' tests OK');
