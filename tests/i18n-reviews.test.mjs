// Parité i18n : toute clé utilisée par la page Avis (et les data-i18n du HTML)
// doit exister, non vide, dans les 5 langues. Évite les clés brutes à l'écran
// (bug du 25/12/2026 : vieux i18n.js en cache navigateur).
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert';

const root = new URL('..', import.meta.url).pathname;
const i18nSrc = readFileSync(root + 'public/js/i18n.js', 'utf8');
const appSrc = readFileSync(root + 'public/js/app.js', 'utf8');
const html = readFileSync(root + 'public/index.html', 'utf8');

const sandbox = { window: {}, document: { documentElement: {} }, localStorage: { getItem: () => null, setItem: () => {} }, navigator: {} };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(i18nSrc, sandbox);
const DICT = sandbox.I18N.DICT;
const LANGS = sandbox.I18N.LANGS;
assert.deepStrictEqual([...LANGS].sort(), ['ar', 'en', 'es', 'fr', 'sq']);

// Clés avis : toutes celles du dictionnaire FR commençant par review/reviews/stars/leave/yourRating/loadMore/errReview
const reviewKeys = Object.keys(DICT.fr).filter((k) =>
  /^(reviews?|leaveReview|yourRating|publishReview|updateReview|deleteReview|loadMoreReviews|starsLabel|errReview)/.test(k));
assert.ok(reviewKeys.length >= 25, 'clés avis trouvées: ' + reviewKeys.length);

// Clés réellement utilisées dans app.js autour des avis + data-i18n du HTML
const used = new Set();
for (const m of appSrc.matchAll(/\bt\('([A-Za-z0-9_]+)'/g)) used.add(m[1]);
for (const m of html.matchAll(/data-i18n(?:-ph)?="([A-Za-z0-9_]+)"/g)) used.add(m[1]);
const reviewUsed = [...used].filter((k) => reviewKeys.includes(k) || /review|stars/i.test(k));
assert.ok(reviewUsed.length >= 15, 'clés avis utilisées: ' + reviewUsed.length);

let checks = 0;
for (const key of new Set([...reviewKeys, ...reviewUsed])) {
  for (const lang of LANGS) {
    const v = DICT[lang][key];
    assert.ok(typeof v === 'string' && v.trim().length > 0, `clé ${key} manquante/vide en ${lang}`);
    assert.notStrictEqual(v, key, `clé ${key} non traduite en ${lang}`);
    checks++;
  }
}

// Parité globale : mêmes clés partout
const frKeys = Object.keys(DICT.fr).sort();
for (const lang of LANGS) {
  assert.deepStrictEqual(Object.keys(DICT[lang]).sort(), frKeys, `parité des clés ${lang}`);
}

// Cache-busting : css versionné + chargeur JS versionné avec sentinelle
// anti-mélange de versions (évite vieux fichiers en cache après un patch)
assert.match(html, /css\/app\.css\?v=[^"]+/, 'app.css versionné');
assert.match(html, /var V = '[^']+'/, 'chargeur JS versionné');
assert.ok(html.includes('calculateInverse') && html.includes('&fresh='),
  'chargeur : sentinelle + rechargement anti-cache');
const headers = readFileSync(root + 'public/_headers', 'utf8');
assert.ok(headers.includes('/js/*') && headers.includes('Cache-Control: no-cache'),
  '_headers no-cache sur les JS');

console.log(`i18n-reviews: OK (${checks} vérifications de clés avis × 5 langues, parité globale ${frKeys.length} clés)`);
