/* Rejets hors du schéma + export en deux photos (demande Quentin 27/12) :
   plus de boîtier bleu surplus ni de flèche vers le vide, note
   « Rejets à évacuer » sous le schéma, photo 1 = schéma seul sans
   cartouche coût, photo 2 = fiche d'informations complète. */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
Object.assign(globalThis, require('../public/js/data-items.js'));
Object.assign(globalThis, require('../public/js/data-recipes.js'));
Object.assign(globalThis, require('../public/js/data-alt.js'));
const { calculate } = require('../public/js/engine.js');
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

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

test('plastique : schéma sans boîtier bleu, note rejets chiffrée, ligne + sur le bloc', () => {
  const c = new El('div');
  const out = Diagram.render(c, calculate([{ item: 'plastic', rate: 60 }]), ctx);
  assert.ok(!out.graph.nodes.some(n => n.isSurplusOnly), 'aucun nœud surplus dans le graphe');
  assert.ok(!c.findAll(e => e.classList.contains('is-surplus')).length, 'aucun boîtier bleu');
  assert.ok(!out.graph.edges.some(e => e.kind === 'byproduct-surplus'), 'aucune flèche surplus');
  const note = c.findAll(e => e.classList.contains('diagram-rejects'))[0];
  assert.ok(note && note.textContent.includes('Rejets à évacuer') &&
    note.textContent.includes('Résidu de pétrole lourd') && note.textContent.includes('30'),
    'note rejets : ' + (note && note.textContent));
  const bpLine = c.findAll(e => e.classList.contains('diagram-node-byproduct'))
    .map(e => e.textContent).join(' | ');
  assert.ok(bpLine.includes('Résidu de pétrole lourd'), 'ligne + sous-produit gardée sur le bloc');
});

test('aluminium : flèches réutilisées gardées, pas de note (aucun rejet)', () => {
  const c = new El('div');
  const out = Diagram.render(c, calculate([{ item: 'aluminum-ingot', rate: 60 }]), ctx);
  assert.equal(out.graph.edges.filter(e => e.kind === 'byproduct').length, 2,
    'deux flèches pointillées vers consommateurs');
  assert.ok(!c.findAll(e => e.classList.contains('diagram-rejects')).length,
    'pas de note sans rejet');
});

test('photo 1 : schéma seul, aucun cartouche coût', () => {
  const built = Diagram._export.blueprintSvg({
    worldInner: '<g class="diagram-nodes"></g>',
    bounds: { x: 0, y: 0, width: 1200, height: 500 },
    titleLines: ['Plastique — 60 /min'], subtitle: 'Puissance totale : 120 MW',
    planLabel: 'PLAN D’USINE', dateLabel: '27/12/2026',
    logo: 'data:image/png;base64,LOGO', siteAddress: 'satisfactory-calculateur.pages.dev'
  });
  assert.ok(!built.svg.includes('Coût de construction'), 'pas de cartouche coût sur la photo schéma');
  assert.ok(built.svg.includes('Plastique — 60 /min'), 'titre présent');
  assert.ok(built.height < 900, 'hauteur resserrée sur le schéma : ' + built.height);
});

const plasticSections = [
  { title: 'Plan(s) et débits visés', items: [{ name: 'Plastique', detail: '60 /min', icon: null }] },
  { title: 'Ressources nécessaires', items: [
    { name: 'Pétrole brut', detail: '90 /min · 1 × Extracteur de pétrole · pureté normale', icon: null }] },
  { title: 'Convoyeurs et tuyaux', items: [
    { name: 'Convoyeur Mk.4 (480 /min)', detail: '2 flux, max 1 ligne(s) sur un flux', icon: null },
    { name: 'Tuyau Mk.2 (600 /min)', detail: '2 flux, max 1 ligne(s) sur un flux', icon: null }] },
  { title: 'Machines à construire', items: [{ name: 'Raffinerie', detail: '× 3', icon: null }] },
  { title: 'Matériaux à prévoir', items: [{ name: 'Cadre modulaire', detail: '× 30', icon: null }] },
  { title: 'Rejets à évacuer', accent: '#37d5e8', items: [
    { name: 'Résidu de pétrole lourd', detail: '+30 /min', icon: null }] },
  { title: 'Puissance', items: [{ name: 'Puissance totale', detail: '120 MW', icon: null }] }
];

test('photo 2 : fiche complète plastique, sections et rejets présents', () => {
  const built = Diagram._export.infoSvg({
    titleLines: ['Plastique — 60 /min'], subtitle: 'Puissance totale : 120 MW',
    planLabel: 'FICHE D’INFORMATIONS', dateLabel: '27/12/2026',
    logo: 'data:image/png;base64,LOGO', sections: plasticSections,
    notes: ['Convoyeurs, tuyaux et fondations non comptés dans les matériaux.'],
    siteAddress: 'satisfactory-calculateur.pages.dev'
  });
  for (const txt of ['FICHE D’INFORMATIONS', 'Ressources nécessaires', 'pureté normale',
    'Convoyeur Mk.4', 'Tuyau Mk.2', 'Machines à construire', 'Matériaux à prévoir',
    'Rejets à évacuer', 'Résidu de pétrole lourd', '+30 /min', 'Puissance totale',
    'satisfactory-calculateur.pages.dev'])
    assert.ok(built.svg.includes(txt), 'fiche contient : ' + txt);
});

test('photo 2 grosse usine : sections sans chevauchement, tout dans le cadre', () => {
  const sections = Array.from({ length: 8 }, (_, si) => ({
    title: 'Section ' + (si + 1),
    items: Array.from({ length: 6 + si * 3 }, (_, i) => ({
      name: 'Matériau de construction au nom assez long numéro ' + (i + 1),
      detail: '× ' + (1000 + i * 137) + ' · détail qui peut passer à la ligne si besoin',
      icon: null
    }))
  }));
  const built = Diagram._export.infoSvg({
    titleLines: Array.from({ length: 8 }, (_, i) => 'Plan fin de jeu ' + (i + 1) + ' — 5 /min'),
    subtitle: 'Puissance totale : 26000 MW · ◆ 120 Éclats de puissance',
    planLabel: 'FICHE D’INFORMATIONS', dateLabel: '27/12/2026',
    logo: 'data:image/png;base64,LOGO', sections,
    notes: ['Note un.', 'Pressuriseur de puits non compté.'],
    siteAddress: 'satisfactory-calculateur.pages.dev'
  });
  /* Rectangles de section : pleine colonne, dans le cadre, deux à deux disjoints. */
  const rects = [...built.svg.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="(7\d\d(?:\.\d+)?)" height="([\d.]+)"/g)]
    .map(m => ({ x: +m[1], y: +m[2], w: +m[3], h: +m[4] }));
  assert.equal(rects.length, 8, 'huit sections dessinées');
  for (const r of rects) {
    assert.ok(r.x >= 28 && r.x + r.w <= built.width - 28, 'section dans le cadre horizontal');
    assert.ok(r.y + r.h <= built.height - 60, 'section au-dessus du pied de page');
  }
  for (let i = 0; i < rects.length; i++)
    for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i], b = rects[j];
      const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
      assert.ok(!overlap, `sections ${i + 1} et ${j + 1} disjointes`);
    }
  assert.ok(Diagram._export.exportScale(built.width, built.height) >= 1, 'échelle lisible');
});

test('noms de fichiers des deux photos + partage des deux ensemble', () => {
  const X = Diagram._export;
  assert.equal(X.exportFilename([{ name: 'Plastique', rate: 60 }], 'schema'),
    'satisfactory-plastique-60-min-schema.png');
  assert.equal(X.exportFilename([{ name: 'Plastique', rate: 60 }], 'infos'),
    'satisfactory-plastique-60-min-infos.png');
  const src = readFileSync(new URL('../public/js/diagram.js', import.meta.url), 'utf8');
  assert.ok(src.includes("exportFilename(plans, 'schema')") &&
    src.includes("exportFilename(plans, 'infos')"), 'deux fichiers générés');
  assert.ok(src.includes('canShare({ files: fileObjs })') &&
    src.includes('navigator.share({ files: fileObjs'), 'partage natif des deux images');
  assert.ok(src.includes("ctx.t('exportImages')"), 'bouton « Exporter en images »');
});

test('app.js prépare les sections de la fiche + i18n 5 langues + cache', () => {
  const app = readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
  for (const k of ['infoPlans', 'infoResources', 'infoTransport', 'machinesToBuild',
    'buildMaterials', 'rejectsToDrain', 'infoReused'])
    assert.ok(app.includes("t('" + k + "')"), 'section câblée : ' + k);
  assert.ok(app.includes('sections: exportInfoSections(buildCostData())'), 'sections transmises à l’export');
  for (const lang of ['fr', 'en', 'es', 'ar', 'sq']) {
    I18N.setLang(lang);
    for (const k of ['rejectsToDrain', 'exportImages', 'exportDoneImages', 'factoryInfo',
      'infoPlans', 'infoResources', 'infoTransport', 'infoReused', 'infoTransportDetail',
      'infoNodePurity'])
      assert.notEqual(I18N.t(k), k, `${lang}.${k} traduit`);
  }
  const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.ok(html.includes("var V = '20261227g'") && html.includes('css/app.css?v=20261227g') &&
    html.includes("i18n.t('rejectsToDrain')") && html.includes("i18n.t('exportImages')"),
    'cache-busting + sentinelles');
});

console.log(`\nrejets-deux-photos: ${passed} tests OK`);
