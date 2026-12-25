// Plein écran schéma / carte : clés 5 langues, branchement, repli iPhone
// (overlay CSS) et sortie propre, avec un mini-DOM. Aucun réseau.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(root + p, 'utf8');

/* --- Clés i18n dans les 5 langues --- */
const sandbox = { window: {}, document: { documentElement: {} }, localStorage: { getItem: () => null, setItem: () => {} }, navigator: {} };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(read('public/js/i18n.js'), sandbox);
const { DICT, LANGS } = sandbox.I18N;
for (const key of ['fullscreen', 'exitFullscreen', 'rotatePhone']) {
  for (const lang of LANGS) {
    const v = DICT[lang][key];
    assert.ok(typeof v === 'string' && v.trim(), `clé ${key} manquante en ${lang}`);
    assert.notStrictEqual(v, key, `clé ${key} non traduite en ${lang}`);
  }
}
assert.strictEqual(DICT.fr.fullscreen, 'Plein écran');

/* --- Branchement : script chargé avant diagram/map, boutons présents --- */
const html = read('public/index.html');
const fsPos = html.indexOf('js/fullscreen.js');
assert.ok(fsPos > 0 && fsPos < html.indexOf('js/diagram.js'), 'fullscreen.js avant diagram.js');
assert.ok(fsPos < html.indexOf('js/map.js'), 'fullscreen.js avant map.js');
const versions = new Set([(html.match(/css\/app\.css\?v=([^"]+)/) || [])[1], (html.match(/var V = '([^']+)'/) || [])[1]]);
assert.strictEqual(versions.size, 1, 'une seule version ?v= : ' + [...versions].join(','));
for (const file of ['public/js/diagram.js', 'public/js/map.js']) {
  const src = read(file);
  assert.ok(src.includes('FullscreenView.toggle'), `${file} : bouton plein écran branché`);
  assert.ok(src.includes("'exitFullscreen' : 'fullscreen'"),
    `${file} : libellés plein écran traduits`);
  assert.ok(src.includes('ico-svg'), `${file} : icône SVG dessinée`);
}
const css = read('public/css/app.css');
for (const sel of ['.is-fullscreen-view', '.is-fs-fallback', '.fs-rotate-hint',
                   'orientation: portrait', '.is-fullscreen-view .build-cost']) {
  assert.ok(css.includes(sel), `CSS plein écran : ${sel}`);
}

/* --- Mini-DOM : repli sans API (cas iPhone) + sortie propre --- */
class El {
  constructor(tag) {
    this.tagName = tag; this.children = []; this.parentNode = null;
    this.attrs = {}; this.className = ''; this.textContent = ''; this.innerHTML = '';
    const self = this;
    this.classList = {
      add: (...cs) => cs.forEach((c) => { if (!self._cls().includes(c)) self.className = (self.className + ' ' + c).trim(); }),
      remove: (...cs) => { self.className = self._cls().filter((c) => !cs.includes(c)).join(' '); },
      contains: (c) => self._cls().includes(c),
    };
  }
  _cls() { return this.className.split(/\s+/).filter(Boolean); }
  setAttribute(k, v) { this.attrs[k] = v; }
  getAttribute(k) { return this.attrs[k]; }
  removeAttribute(k) { delete this.attrs[k]; }
  appendChild(el) { el.remove(); el.parentNode = this; this.children.push(el); return el; }
  insertBefore(el, ref) {
    el.remove(); el.parentNode = this;
    const i = this.children.indexOf(ref);
    if (i < 0) this.children.push(el); else this.children.splice(i, 0, el);
    return el;
  }
  remove() {
    if (this.parentNode) {
      const i = this.parentNode.children.indexOf(this);
      if (i >= 0) this.parentNode.children.splice(i, 1);
      this.parentNode = null;
    }
  }
  get nextSibling() {
    if (!this.parentNode) return null;
    const i = this.parentNode.children.indexOf(this);
    return this.parentNode.children[i + 1] || null;
  }
  contains(el) { let n = el; while (n) { if (n === this) return true; n = n.parentNode; } return false; }
  querySelectorAll(sel) {
    assert.strictEqual(sel, ':scope > [data-fs-preserve]');
    return this.children.filter((c) => c.attrs['data-fs-preserve']);
  }
}
const body = new El('body');
const wrap = new El('div'); body.appendChild(wrap);
const pop = new El('div'); body.appendChild(pop);
const toast = new El('div'); body.appendChild(toast);
const footer = new El('footer'); body.appendChild(footer);
const listeners = {};
const fakeDoc = {
  body, fullscreenElement: null, webkitFullscreenElement: null,
  getElementById: (id) => ({ 'node-boost-popover': pop, toast })[id] || null,
  createElement: (tag) => new El(tag),
  addEventListener: (t, fn) => { (listeners[t] = listeners[t] || []).push(fn); },
  removeEventListener: (t, fn) => { listeners[t] = (listeners[t] || []).filter((f) => f !== fn); },
};
const fakeWin = {
  addEventListener: () => {}, removeEventListener: () => {},
};
const sb2 = { window: fakeWin, document: fakeDoc, screen: {}, console, setTimeout, clearTimeout };
fakeWin.window = fakeWin;
vm.createContext(sb2);
vm.runInContext(read('public/js/fullscreen.js'), sb2);
const FS = fakeWin.FullscreenView;
assert.ok(FS && FS.toggle && FS.preserve, 'FullscreenView exposé');

let changes = [];
FS.toggle(wrap, { rotateText: 'Tournez', onChange: (on) => changes.push(on) });
assert.ok(FS.isActive(wrap), 'actif après toggle');
assert.ok(wrap.classList.contains('is-fullscreen-view'), 'classe plein écran');
assert.ok(wrap.classList.contains('is-fs-fallback'), 'repli overlay sans API (iPhone)');
assert.ok(body.classList.contains('fs-view-open'), 'scroll du fond bloqué');
assert.strictEqual(pop.parentNode, wrap, 'panneau boost embarqué dans le plein écran');
assert.strictEqual(toast.parentNode, wrap, 'toast embarqué dans le plein écran');
const hint = wrap.children.find((c) => c.className === 'fs-rotate-hint');
assert.ok(hint, 'message paysage présent');
assert.strictEqual(hint.children[0].textContent, 'Tournez', 'message paysage traduit passé en option');

/* Re-rendu du schéma pendant le plein écran : les éléments préservés survivent. */
const restore = FS.preserve(wrap);
wrap.children = wrap.children.filter(() => false); // simule innerHTML = ''
restore();
assert.strictEqual(pop.parentNode, wrap, 'panneau boost survit au re-rendu');
assert.ok(wrap.children.includes(hint), 'message paysage survit au re-rendu');

FS.toggle(wrap, {});
assert.ok(!FS.isActive(wrap), 'inactif après second toggle');
assert.ok(!wrap.classList.contains('is-fullscreen-view'), 'classe retirée à la sortie');
assert.ok(!body.classList.contains('fs-view-open'), 'scroll restauré');
assert.strictEqual(pop.parentNode, body, 'panneau boost remis à sa place');
assert.strictEqual(toast.parentNode, body, 'toast remis à sa place');
assert.ok(body.children.indexOf(pop) < body.children.indexOf(footer), 'ordre d’origine restauré');
assert.ok(!wrap.children.includes(hint), 'message paysage retiré');
assert.deepStrictEqual(changes, [true, true, false], 'onChange entrée (x2 : immédiat + repli) puis sortie');

console.log(`fullscreen: OK (3 clés × 5 langues, branchement schéma+carte, repli iPhone, sortie propre, ?v=${[...versions][0]})`);
