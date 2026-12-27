/* Sous-produits visibles : moteur (produit/réutilisé/surplus, flèches
   producteur -> consommateur), schéma (ligne sur le bloc, flèches
   pointillées, sortie surplus), détail et export blueprint. Mini-DOM. */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
Object.assign(globalThis, require('../public/js/data-items.js'));
Object.assign(globalThis, require('../public/js/data-recipes.js'));
Object.assign(globalThis, require('../public/js/data-alt.js'));
const { calculate } = require('../public/js/engine.js');
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6, `${msg}: ${a} vs ${b}`);
const node = (r, id) => r.nodes.find(n => n.item === id);
const bal = (r, id) => (r.byproducts || []).find(b => b.item === id);
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('plastique 60 : +30 résidu de pétrole lourd en surplus', () => {
  const r = calculate([{ item: 'plastic', rate: 60 }]);
  const b = node(r, 'plastic').byproducts[0];
  assert.equal(b.item, 'heavy-oil-residue');
  near(b.rate, 30, 'produit'); near(b.consumed, 0, 'réutilisé'); near(b.surplus, 30, 'surplus');
  near(bal(r, 'heavy-oil-residue').surplus, 30, 'bilan surplus');
  near(node(r, 'heavy-oil-residue').surplus, 30, 'nœud surplus');
});

test('aluminium 60 : eau et silice réutilisées, flèches vers consommateurs', () => {
  const r = calculate([{ item: 'aluminum-ingot', rate: 60 }]);
  near(bal(r, 'water').produced, 30, 'eau produite');
  near(bal(r, 'water').consumed, 30, 'eau réutilisée');
  near(bal(r, 'water').surplus, 0, 'eau surplus');
  near(bal(r, 'silica').produced, 25, 'silice produite');
  near(bal(r, 'silica').consumed, 25, 'silice réutilisée');
  const by = r.edges.filter(e => e.kind === 'byproduct');
  assert.ok(by.some(e => e.from === 'aluminum-scrap' && e.to === 'alumina-solution' && e.item === 'water'),
    'flèche eau scrap -> solution d’alumine');
  assert.ok(by.some(e => e.from === 'alumina-solution' && e.to === 'aluminum-ingot' && e.item === 'silica'),
    'flèche silice solution -> lingot');
  near(r.rawInputs.water, 60, 'eau nette inchangée');
});

test('batterie 20 : eau éjectée réutilisée dans la chaîne', () => {
  const r = calculate([{ item: 'battery', rate: 20 }]);
  const b = node(r, 'battery').byproducts.find(x => x.item === 'water');
  near(b.rate, 30, 'eau batterie'); near(b.consumed, 30, 'eau réinjectée');
  assert.ok(r.edges.some(e => e.kind === 'byproduct' && e.from === 'battery' && e.item === 'water'));
});

test('cellules uranium : acide rendu et réinjecté (pas de flèche en boucle)', () => {
  const r = calculate([{ item: 'encased-uranium-cell', rate: 25 }]);
  const b = node(r, 'encased-uranium-cell').byproducts[0];
  assert.equal(b.item, 'sulfuric-acid');
  near(b.rate, 10, 'acide rendu'); near(b.consumed, 10, 'acide réinjecté');
  assert.ok(!r.edges.some(e => e.kind === 'byproduct' && e.from === e.to));
});

test('carburant / solution d’alumine seule : surplus étiquetable', () => {
  near(bal(calculate([{ item: 'fuel', rate: 40 }]), 'polymer-resin').surplus, 30, 'résine surplus');
  near(bal(calculate([{ item: 'alumina-solution', rate: 120 }]), 'silica').surplus, 50, 'silice surplus');
});

test('recette alternative à sous-produit : scrap instantané', () => {
  const r = calculate([{ item: 'aluminum-scrap', rate: 60 }],
    { altChoices: { 'aluminum-scrap': 'instant-scrap' } });
  const b = node(r, 'aluminum-scrap').byproducts.find(x => x.item === 'water');
  assert.ok(b && b.rate > 0, 'eau du scrap instantané tracée');
});

/* --- Schéma en mini-DOM --- */
class El {
  constructor(tag) {
    this.tagName = tag; this.children = []; this.parent = null;
    this.attrs = {}; this.listeners = {}; this.style = {}; this._text = '';
    this.clientWidth = 1400; this.clientHeight = 800;
    const self = this;
    this.classList = {
      add(c) { const s = new Set((self.attrs.class || '').split(/\s+/).filter(Boolean)); s.add(c); self.attrs.class = [...s].join(' '); },
      remove(c) { const s = new Set((self.attrs.class || '').split(/\s+/).filter(Boolean)); s.delete(c); self.attrs.class = [...s].join(' '); },
      contains(c) { return (self.attrs.class || '').split(/\s+/).includes(c); }
    };
  }
  set className(v) { this.attrs.class = String(v); }
  get className() { return this.attrs.class || ''; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  appendChild(c) { if (c.parent) c.parent.removeChild(c); c.parent = this; this.children.push(c); return c; }
  removeChild(c) { this.children = this.children.filter(x => x !== c); c.parent = null; return c; }
  get firstChild() { return this.children[0] || null; }
  set innerHTML(v) { if (v === '') { this.children.forEach(c => c.parent = null); this.children = []; } }
  get innerHTML() { return ''; }
  set textContent(v) { this._text = String(v); this.children = []; }
  get textContent() { return this._text + this.children.map(c => c.textContent).join(''); }
  addEventListener(t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); }
  setPointerCapture() {}
  getBoundingClientRect() { return { width: 1400, height: 800, left: 0, top: 0 }; }
  closest(sel) {
    let n = this;
    while (n) { if (sel.startsWith('.') && n.classList && n.classList.contains(sel.slice(1))) return n; n = n.parent; }
    return null;
  }
  findAll(pred, out = []) {
    if (pred(this)) out.push(this);
    this.children.forEach(c => c.findAll(pred, out));
    return out;
  }
}
const documentStub = { createElement: t => new El(t), createElementNS: (ns, t) => new El(t), documentElement: {} };
const sandbox = { document: documentStub, console, requestAnimationFrame: fn => fn(), window: {}, setTimeout, clearTimeout };
sandbox.window.document = documentStub;
vm.createContext(sandbox);
vm.runInContext(readFileSync(new URL('../public/js/i18n.js', import.meta.url), 'utf8'), sandbox);
vm.runInContext(readFileSync(new URL('../public/js/diagram.js', import.meta.url), 'utf8'), sandbox);
const Diagram = sandbox.window.Diagram;
const I18N = sandbox.window.I18N;
I18N.setLang('fr');
const ctx = {
  itemById: id => SAT_ITEMS.find(i => i.id === id) || null,
  itemName: (it, id) => (it && it.name && it.name.fr) || id,
  iconOf: it => (it && it.icon) || null,
  fmt: I18N.fmt, t: I18N.t,
  machineNameOf: () => 'Raffinerie', positions: {}
};

test('schéma plastique : ligne sous-produit, aucun boîtier bleu, note rejets sous le schéma', () => {
  const c = new El('div');
  const out = Diagram.render(c, calculate([{ item: 'plastic', rate: 60 }]), ctx);
  const texts = c.findAll(e => e.classList.contains('diagram-node-byproduct')).map(e => e.textContent);
  assert.ok(texts.some(t => t.includes('Résidu de pétrole lourd') && t.includes('30')),
    'ligne sous-produit sur le bloc plastique : ' + texts.join(' | '));
  assert.ok(!out.graph.nodes.some(n => n.key === 'heavy-oil-residue'),
    'plus de bloc surplus dans le schéma');
  assert.ok(!c.findAll(e => e.classList.contains('is-surplus')).length,
    'aucun boîtier bleu surplus');
  assert.ok(!c.findAll(e => e.classList.contains('diagram-edge'))
    .some(e => e.getAttribute('data-kind') === 'byproduct-surplus'),
    'aucune flèche surplus vers le vide');
  const note = c.findAll(e => e.classList.contains('diagram-rejects'))[0];
  assert.ok(note, 'note rejets présente sous le schéma');
  assert.ok(note.textContent.includes('Rejets à évacuer'), 'titre note : ' + note.textContent);
  assert.ok(note.textContent.includes('Résidu de pétrole lourd') && note.textContent.includes('30'),
    'rejet chiffré dans la note : ' + note.textContent);
  const plasticNode = out.graph.nodes.find(n => n.key === 'plastic');
  assert.ok(plasticNode.h > 86, 'bloc producteur plus haut');
  /* Le Détail (normalize sans option) garde le nœud surplus. */
  const gDetail = Diagram.normalize(calculate([{ item: 'plastic', rate: 60 }]), ctx);
  assert.ok(gDetail.nodes.some(n => n.key === 'heavy-oil-residue' && n.isSurplusOnly),
    'détail inchangé : nœud surplus toujours là');
});

test('schéma sans surplus : pas de note rejets', () => {
  const c = new El('div');
  Diagram.render(c, calculate([{ item: 'iron-plate', rate: 60 }]), ctx);
  assert.ok(!c.findAll(e => e.classList.contains('diagram-rejects')).length,
    'aucune note sans rejet');
});

test('schéma aluminium : flèches sous-produit nommées vers consommateurs', () => {
  const c = new El('div');
  Diagram.render(c, calculate([{ item: 'aluminum-ingot', rate: 60 }]), ctx);
  const labels = c.findAll(e => e.classList.contains('diagram-label')).map(e => e.textContent);
  assert.ok(labels.some(t => t.includes('Eau') && t.includes('30')), 'étiquette eau : ' + labels.join(' | '));
  assert.ok(labels.some(t => t.includes('Silice') && t.includes('25')), 'étiquette silice');
  const byEdges = c.findAll(e => e.classList.contains('diagram-edge'))
    .filter(e => e.getAttribute('data-kind') === 'byproduct');
  assert.equal(byEdges.length, 2, 'deux flèches sous-produit');
});

test('export blueprint : styles sous-produit présents', () => {
  const src = readFileSync(new URL('../public/js/diagram.js', import.meta.url), 'utf8');
  const bp = src.slice(src.indexOf('BLUEPRINT_CSS'), src.indexOf('function blueprintSvg'));
  assert.ok(bp.includes('is-byproduct') && bp.includes('is-surplus') &&
    bp.includes('diagram-node-byproduct'), 'blueprint montre les sous-produits');
  assert.ok(src.includes('dg-arrow-by'), 'marqueur flèche sous-produit export');
});

test('détail + i18n 5 langues + cache-busting', () => {
  const app = readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
  assert.ok(app.includes("t('byproducts')") && app.includes("t('byproductBalance')") &&
    app.includes("t('byproductDrainHint')"), 'colonne et bilan détail câblés');
  for (const lang of ['fr', 'en', 'es', 'ar', 'sq']) {
    I18N.setLang(lang);
    for (const k of ['byproducts', 'surplusShort', 'surplusToDrain', 'rejectsToDrain', 'exportImages', 'factoryInfo', 'infoPlans', 'infoResources', 'infoTransport', 'infoReused', 'byproductBalance',
      'byproductProduced', 'byproductReused', 'byproductDrainHint'])
      assert.notEqual(I18N.t(k), k, `${lang}.${k} traduit`);
  }
  const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.ok(html.includes("var V = '20261227h'") && html.includes("i18n.t('surplusToDrain')"),
    'cache-busting + sentinelle');
});

console.log(`\nsous-produits: ${passed} tests OK`);
