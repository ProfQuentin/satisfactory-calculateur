// Menu regroupé en 4 sections : clés présentes dans les 5 langues,
// libellés courts avec majuscule initiale, structure HTML dans l'ordre.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert';

const root = new URL('..', import.meta.url).pathname;
const sandbox = { window: {}, document: { documentElement: {} }, localStorage: { getItem: () => null, setItem: () => {} }, navigator: {} };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(readFileSync(root + 'public/js/i18n.js', 'utf8'), sandbox);
const { DICT, LANGS } = sandbox.I18N;
const html = readFileSync(root + 'public/index.html', 'utf8');

const sectionKeys = ['menuFactory', 'menuAdventure', 'menuTeam', 'menuDiscover'];
const labelKeys = ['calculator', 'mapBestiary', 'altRecipes', 'myProgress', 'achievements', 'collab', 'guide', 'lore', 'reviews', 'about', 'language'];
for (const key of [...sectionKeys, ...labelKeys]) {
  for (const lang of LANGS) {
    const v = DICT[lang][key];
    assert.ok(typeof v === 'string' && v.trim(), `clé ${key} manquante en ${lang}`);
    assert.notStrictEqual(v, key, `clé ${key} non traduite en ${lang}`);
    if (lang !== 'ar') { // l'arabe n'a pas de majuscules
      const first = [...v].find((c) => /\p{L}/u.test(c));
      assert.strictEqual(first, first.toUpperCase(), `${key} en ${lang} doit commencer par une majuscule : ${v}`);
    }
  }
}
// Libellés courts décidés
assert.strictEqual(DICT.fr.guide, 'Guide');
assert.strictEqual(DICT.fr.reviews, 'Avis des joueurs');
assert.strictEqual(DICT.fr.menuFactory, 'L’usine');
assert.strictEqual(DICT.fr.menuAdventure, 'Mon aventure');
assert.strictEqual(DICT.fr.menuDiscover, 'Découvrir');
assert.strictEqual(DICT.fr.menuTeam, 'En équipe');
assert.strictEqual(DICT.fr.collab, 'Espace collaboratif');

// Structure : 4 sections dans l'ordre, vues regroupées, langue + à propos en bas
const order = ['menuFactory', 'data-view="calc"', 'data-view="alt"', 'data-view="map"',
  'menuAdventure', 'data-view="progress"', 'data-view="achievements"',
  'menuTeam', 'data-view="collab"',
  'menuDiscover', 'data-view="guide"', 'data-view="lore"', 'data-view="reviews"',
  'id="lang-select"', 'data-view="about"'];
let pos = -1;
for (const token of order) {
  const next = html.indexOf(token, pos + 1);
  assert.ok(next > pos, `ordre du menu : ${token} introuvable ou mal placé`);
  pos = next;
}
assert.strictEqual((html.match(/class="drawer-section"/g) || []).length, 4, '4 titres de section');
// Titres de page = mêmes clés que le menu (cohérence majuscules)
for (const key of ['calculator', 'mapBestiary', 'altRecipes', 'myProgress', 'achievements', 'collab', 'guide', 'lore', 'reviews', 'about']) {
  assert.ok(html.includes(`<h1 class="view-title" data-i18n="${key}">`), `h1 ${key}`);
}
// Cache-busting uniforme
const versions = new Set([(html.match(/css\/app\.css\?v=([^"]+)/) || [])[1], (html.match(/var V = '([^']+)'/) || [])[1]]);
assert.strictEqual(versions.size, 1, 'une seule version ?v= : ' + [...versions].join(','));

// Icônes SVG dessinées : aucun émoji dans le menu, une icône par entrée
const drawer = html.slice(html.indexOf('id="drawer"'), html.indexOf('</nav>'));
assert.strictEqual((drawer.match(/class="drawer-ico"[^>]*><svg class="ico-svg"/g) || []).length, 10,
  '10 icônes SVG dans les pastilles du menu');
for (const emoji of ['⚙', '🧪', '🗺', '📈', '🏆', '📖', '📜', '⭐', 'ℹ', '☰', '✕', '♪']) {
  assert.ok(!drawer.includes(emoji), `émoji ${emoji} encore présent dans le menu`);
}
assert.ok(html.includes('id="btn-menu"') && /id="btn-menu"[^>]*><svg class="ico-svg"/.test(html),
  'bouton menu en SVG');
const diagram = readFileSync(root + 'public/js/diagram.js', 'utf8');
assert.ok(!diagram.includes('🖼') && !diagram.includes('🔗'), 'exporter/partager sans émoji');

console.log(`i18n-menu: OK (4 sections + ${labelKeys.length} libellés × 5 langues, majuscules, ordre, icônes SVG, ?v=${[...versions][0]})`);
