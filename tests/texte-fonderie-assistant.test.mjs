// Texte d'aide schéma retiré (icône info), Fonderie/Haut fourneau
// inversés à la demande de Quentin, assistant chiffres du jeu (27/12).
// Lancer : node tests/texte-fonderie-assistant.test.mjs — aucun réseau.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
Object.assign(globalThis, require('../public/js/data-items.js'));
Object.assign(globalThis, require('../public/js/data-recipes.js'));
Object.assign(globalThis, require('../public/js/data-alt.js'));
const ASSISTANT = require('../public/js/assistant.js');

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(root + p, 'utf8');
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

const diagram = read('public/js/diagram.js');
const css = read('public/css/app.css');
const html = read('public/index.html');

const data = {
  items: globalThis.SAT_ITEMS, recipes: globalThis.SAT_RECIPES,
  machines: globalThis.SAT_MACHINES, alt: globalThis.SAT_ALT,
  map: require('../public/js/data-map.js').SAT_MAP,
  world: require('../public/js/data-world.js').SAT_WORLD,
  guide: require('../public/js/data-guide.js').SAT_GUIDE,
};

test('schéma : plus de gros texte permanent, icône info + bulle fermée', () => {
  assert.ok(!diagram.includes("hint.className = 'hint'; hint.textContent = ctx.t('diagramHint')"),
    'ancien hint permanent retiré');
  assert.ok(diagram.includes('diagram-help-btn'), 'bouton info présent');
  assert.ok(diagram.includes('diagram-help-bubble'), 'bulle présente');
  assert.ok(diagram.includes('helpBubble.hidden = true'), 'bulle fermée par défaut');
  assert.ok(diagram.includes("ctx.t('diagramHint')"), 'texte conservé dans la bulle');
  assert.ok(css.includes('.diagram-help-bubble'), 'style bulle');
  assert.ok(!css.includes('.diagram-toolbar .hint'), 'ancien style colonne retiré');
});

test('i18n : diagramHelp traduit dans les 5 langues', () => {
  const sb = { document: { documentElement: {} },
    localStorage: { getItem: () => 'fr', setItem: () => {} }, navigator: {} };
  sb.window = sb;
  vm.createContext(sb);
  vm.runInContext(read('public/js/i18n.js'), sb);
  for (const lang of ['fr', 'en', 'es', 'ar', 'sq']) {
    sb.I18N.setLang(lang);
    const v = sb.I18N.t('diagramHelp');
    assert.ok(v && v !== 'diagramHelp', `${lang}/diagramHelp traduit`);
    assert.ok(sb.I18N.t('diagramHint') !== 'diagramHint', `${lang}/diagramHint conservé`);
  }
});

test('noms FR inversés partout, identifiants et chiffres inchangés', () => {
  const M = globalThis.SAT_MACHINES;
  assert.equal(M.smelter.name.fr, 'Fonderie');
  assert.equal(M.foundry.name.fr, 'Haut fourneau');
  assert.equal(M.smelter.name.en, 'Smelter');
  assert.equal(M.foundry.name.en, 'Foundry');
  assert.equal(M.smelter.powerMW, 4);
  assert.equal(M.foundry.powerMW, 16);
  assert.equal(M.smelter.icon, 'smelter.png');
  assert.equal(M.foundry.icon, 'foundry.png');
  // Aucun autre fichier public ne fige les anciens noms
  for (const f of ['public/js/app.js', 'public/js/assistant.js',
                   'public/js/data-guide.js', 'public/js/data-alt.js',
                   'public/js/data-world.js', 'public/index.html']) {
    const s = read(f);
    assert.ok(!s.includes('Haut fourneau') || f.endsWith('assistant.js'),
      `${f} : pas d'ancien nom figé`);
  }
  // L'assistant utilise les nouveaux noms dans l'exemple Somersloop
  const r = ASSISTANT.answer('Effet Somersloop production ?', data, 'fr');
  assert.ok(r.text.includes('Fonderie') && r.text.includes('Haut fourneau'), r.text);
});

test('assistant chiffres : convoyeur Mk.3 = 270/min, formulations naturelles', () => {
  for (const q of ['Un convoyeur Mk.3 transporte combien par minute ?',
                   'convoyeur mk3 combien', 'débit tapis mk4',
                   'tapis mk.5 combien par minute']) {
    const r = ASSISTANT.answer(q, data, 'fr');
    assert.equal(r.topic, 'numbers-belt', q + ' -> ' + r.text);
  }
  assert.ok(ASSISTANT.answer('convoyeur mk3 combien', data, 'fr').text.includes('270'));
  assert.ok(ASSISTANT.answer('débit tapis mk4', data, 'fr').text.includes('480'));
  const all = ASSISTANT.answer('Débits des convoyeurs ?', data, 'fr');
  for (const n of ['60', '120', '270', '480', '780', '1200'])
    assert.ok(all.text.includes(n), 'palier ' + n);
  const en = ASSISTANT.answer('How much does a Mk.6 belt carry?', data, 'en');
  assert.ok(en.text.includes('1200'), en.text);
});

test('assistant chiffres : tuyau Mk.2 = 600 m³/min, foreuse par pureté', () => {
  const pipe = ASSISTANT.answer('Tuyau Mk.2 : quel débit ?', data, 'fr');
  assert.equal(pipe.topic, 'numbers-pipe');
  assert.ok(pipe.text.includes('600') && pipe.text.includes('300'), pipe.text);
  const drill = ASSISTANT.answer('Foreuse Mk.2 débit pur ?', data, 'fr');
  assert.equal(drill.topic, 'numbers-drill');
  assert.ok(drill.text.includes('60 / 120 / 240'), drill.text);
  assert.ok(drill.text.includes('12 MW'), drill.text);
  const drills = ASSISTANT.answer('Débits des foreuses ?', data, 'fr');
  assert.ok(drills.text.includes('30 / 60 / 120'), drills.text);
  assert.ok(drills.text.includes('120 / 240 / 480'), drills.text);
});

test('assistant chiffres : pompes, surcadence, limaces, machines', () => {
  const pump = ASSISTANT.answer('Pompe Mk.1 hauteur ?', data, 'fr');
  assert.equal(pump.topic, 'numbers-pump');
  assert.ok(pump.text.includes('20 m') && pump.text.includes('50 m'), pump.text);
  assert.ok(pump.text.includes('120 m³/min'), pump.text);
  const oc = ASSISTANT.answer('Combien d’éclats pour 250 % de surcadence ?', data, 'fr');
  assert.equal(oc.topic, 'numbers-overclock');
  assert.ok(oc.text.includes('150') && oc.text.includes('250'), oc.text);
  const slug = ASSISTANT.answer('Limace violette combien d’éclats ?', data, 'fr');
  assert.equal(slug.topic, 'numbers-slug');
  assert.ok(slug.text.includes('violette = 5'), slug.text);
  const mach = ASSISTANT.answer('Puissance des machines ?', data, 'fr');
  assert.equal(mach.topic, 'numbers-machines');
  assert.ok(mach.text.includes('Fonderie : 4 MW'), mach.text);
  assert.ok(mach.text.includes('Haut fourneau : 16 MW'), mach.text);
});

test('assistant : suggestions chiffres présentes, anciennes réponses intactes', () => {
  assert.ok(ASSISTANT.LABELS.fr.suggestions.some(s => s.includes('convoyeur Mk.3')));
  assert.ok(ASSISTANT.LABELS.fr.suggestions.some(s => s.includes('Tuyau Mk.2')));
  const recipe = ASSISTANT.answer('Recette de la plaque de fer renforcée', data, 'fr');
  assert.equal(recipe.topic, 'recipe');
  const somer = ASSISTANT.answer("C'est quoi un Somersloop ?", data, 'fr');
  assert.equal(somer.topic, 'collectible');
  const steel = ASSISTANT.answer('Recette du tuyau en acier', data, 'fr');
  assert.notEqual(steel.topic, 'numbers-pipe', steel.text);
});

test('cache-busting 20261227f + sentinelle diagramHelp', () => {
  assert.ok(html.includes("var V = '20261227f'"), 'chargeur version c');
  assert.ok(html.includes('css/app.css?v=20261227f'), 'CSS version c');
  assert.ok(html.includes("i18n.t('diagramHelp')"), 'sentinelle nouvelle clé');
});

console.log(`\ntexte-fonderie-assistant: ${passed} tests OK`);
