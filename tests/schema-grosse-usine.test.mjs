/* Lisibilité des schémas sur grosses usines : routage en couloirs
   (aucun segment superposé) + lecture guidée (chaîne d'un bloc en
   évidence au survol / appui long, retour vue normale au clic fond).
   Mini-DOM, faute de navigateur headless. */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
Object.assign(globalThis, require('../public/js/data-items.js'));
Object.assign(globalThis, require('../public/js/data-recipes.js'));
Object.assign(globalThis, require('../public/js/data-alt.js'));
const { calculate } = require('../public/js/engine.js');

class El {
  constructor(tag) {
    this.tagName = tag; this.children = []; this.parent = null;
    this.attrs = {}; this.listeners = {}; this.style = {};
    this._text = ''; this.clientWidth = 1400; this.clientHeight = 800;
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
  dispatch(t, ev) { (this.listeners[t] || []).forEach(fn => fn(ev)); }
  click() { this.dispatch('click', {}); }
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
const documentStub = {
  createElement: t => new El(t),
  createElementNS: (ns, t) => new El(t),
  readyState: 'complete'
};
const sandbox = { document: documentStub, console, requestAnimationFrame: fn => fn(), window: {}, setTimeout, clearTimeout };
sandbox.window.document = documentStub;
vm.createContext(sandbox);
vm.runInContext(readFileSync(new URL('../public/js/diagram.js', import.meta.url), 'utf8'), sandbox);
const Diagram = sandbox.window.Diagram;
assert.ok(Diagram && Diagram.render, 'Diagram.render exposé');

const itemById = id => SAT_ITEMS.find(i => i.id === id) || null;
let nodeClicks = 0;
function makeCtx() {
  return {
    itemById,
    itemName: (it, id) => (it && it.name && it.name.fr) || id,
    iconOf: () => null,
    fmt: n => String(Math.round(n * 100) / 100).replace('.', ','),
    t: (k, v) => {
      let s = { perMin: '/min', mw: 'MW', rawMaterial: 'Matière première', finalProduct: 'Produit final',
        diagramHint: 'hint', zoomIn: '+', zoomOut: '-', fitScreen: 'Ajuster',
        resetLayout: 'Réinitialiser la disposition', pickItemHint: 'Choisissez',
        machinesToBuildShort: '{n} à construire', machinesCount: '{n} machines',
        chainHighlight: 'Chaîne de {name} mise en évidence', chainHover: 'Liens directs de {name}', chainHighlightReset: 'Vue normale' }[k] || k;
      if (v) for (const key in v) s = s.replace('{' + key + '}', v[key]);
      return s;
    },
    machineNameOf: () => 'Machine',
    positions: {},
    onNodeClick: () => { nodeClicks++; }
  };
}
function render(plans) {
  const container = new El('div');
  const out = Diagram.render(container, calculate(plans), makeCtx());
  return { container, out };
}
function segments(d) {
  const toks = d.match(/[MHV]|-?\d+(?:\.\d+)?/g);
  let x = 0, y = 0, cmd = null; const segs = [];
  for (let i = 0; i < toks.length;) {
    if (/[MHV]/.test(toks[i])) { cmd = toks[i++]; continue; }
    const v = parseFloat(toks[i++]);
    if (cmd === 'M') { x = v; y = parseFloat(toks[i++]); cmd = null; }
    else if (cmd === 'H') { if (v !== x) segs.push({ x1: Math.min(x, v), x2: Math.max(x, v), y1: y, y2: y, h: true }); x = v; }
    else if (cmd === 'V') { if (v !== y) segs.push({ x1: x, x2: x, y1: Math.min(y, v), y2: Math.max(y, v), h: false }); y = v; }
  }
  return segs;
}
function overlaps(container) {
  const paths = container.findAll(e => e.classList && e.classList.contains('diagram-edge'))
    .map(e => e.getAttribute('d'));
  const all = paths.map(segments);
  let pairs = 0, len = 0;
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    for (const a of all[i]) for (const b of all[j]) {
      if (a.h && b.h && Math.abs(a.y1 - b.y1) < 0.5) {
        const ov = Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1);
        if (ov > 0.5) { pairs++; len += ov; }
      } else if (!a.h && !b.h && Math.abs(a.x1 - b.x1) < 0.5) {
        const ov = Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1);
        if (ov > 0.5) { pairs++; len += ov; }
      }
    }
  }
  return { pairs, len, edges: paths.length };
}

let passed = 0;
function test(name, fn) { return Promise.resolve().then(fn).then(() => { passed++; console.log('ok -', name); }); }

const CASES = [
  ['superordinateur 5 + turbomoteur 5', [{ item: 'supercomputer', rate: 5 }, { item: 'turbo-motor', rate: 5 }]],
  ['8 plans fin de jeu', [
    { item: 'supercomputer', rate: 2 }, { item: 'turbo-motor', rate: 2 },
    { item: 'fused-modular-frame', rate: 2 }, { item: 'cooling-system', rate: 2 },
    { item: 'radio-control-unit', rate: 2 }, { item: 'battery', rate: 5 },
    { item: 'assembly-director-system', rate: 1 }, { item: 'magnetic-field-generator', rate: 1 }
  ]],
  ['moteur 10/min', [{ item: 'motor', rate: 10 }]]
];
for (const [name, plans] of CASES) {
  await test('aucun segment superposé : ' + name, () => {
    const { container, out } = render(plans);
    const o = overlaps(container);
    console.log(`   ${name} : ${out.graph.nodes.length} blocs, ${o.edges} flèches, superposés=${o.pairs}`);
    assert.equal(o.pairs, 0, 'segments superposés sur ' + name);
  });
}

await test('survol : liens directs seulement, stable, légende en surimpression', async () => {
  const { container } = render([{ item: 'reinforced-iron-plate', rate: 10 }, { item: 'rotor', rate: 5 }]);
  const viewport = container.findAll(e => e.classList.contains('diagram-viewport'))[0];
  const nodeEl = key => container.findAll(e => e.getAttribute && e.getAttribute('data-key') === key)[0];
  const ingot = nodeEl('iron-ingot');
  const edgesBefore = container.findAll(e => e.classList.contains('diagram-edge')).map(e => e.getAttribute('d'));
  viewport.dispatch('pointerover', { pointerType: 'mouse', target: ingot.children[0] });
  assert.ok(viewport.classList.contains('has-highlight'), 'mode évidence actif');
  assert.ok(!viewport.classList.contains('is-pinned-chain'), 'survol = niveau doux, pas épinglé');
  assert.ok(ingot.classList.contains('is-selected'), 'bloc survolé sélectionné');
  assert.ok(nodeEl('iron-ore').classList.contains('is-chain'), 'amont direct (minerai) en évidence');
  assert.ok(nodeEl('iron-plate').classList.contains('is-chain'), 'aval direct (plaque) en évidence');
  assert.ok(!nodeEl('reinforced-iron-plate').classList.contains('is-chain'),
    'aval indirect (plaque renforcée) PAS allumé au survol : grosse usine lisible');
  assert.ok(nodeEl('reinforced-iron-plate').classList.contains('is-dim'), 'reste estompé légèrement');
  const edges = container.findAll(e => e.classList.contains('diagram-edge'));
  assert.ok(edges.some(e => e.classList.contains('is-chain')), 'flèches directes en évidence');
  assert.deepEqual(edges.map(e => e.getAttribute('d')), edgesBefore,
    'aucun re-rendu / aucun saut de disposition au survol');
  const legend = container.findAll(e => e.classList.contains('diagram-chain-legend'))[0];
  assert.ok(legend.textContent.includes('Liens directs de Lingot de fer'), 'légende liens directs : ' + legend.textContent);
  const bar = container.findAll(e => e.classList.contains('diagram-chain-bar'))[0];
  assert.equal(bar.parent, viewport, 'légende en surimpression dans le cadre, pas dans la barre (zéro décalage)');
  /* Traverser une flèche entre deux blocs ne doit pas éteindre/rallumer. */
  viewport.dispatch('pointerover', { pointerType: 'mouse', target: edges[0] });
  assert.ok(viewport.classList.contains('has-highlight'), 'traversée de flèche : pas de clignotement');
  viewport.dispatch('pointerover', { pointerType: 'mouse', target: ingot.children[0] });
  await new Promise(r => setTimeout(r, 130));
  assert.ok(viewport.classList.contains('has-highlight'), 'retour dans le bloc : évidence maintenue');
  viewport.dispatch('pointerleave', {});
  assert.ok(!viewport.classList.contains('has-highlight'), 'sortie du cadre = vue normale immédiate');
});

await test('appui long : chaîne épinglée, pas de panneau boost, clic fond = retour', async () => {
  nodeClicks = 0;
  const { container } = render([{ item: 'motor', rate: 10 }]);
  const viewport = container.findAll(e => e.classList.contains('diagram-viewport'))[0];
  const stator = container.findAll(e => e.getAttribute && e.getAttribute('data-key') === 'stator')[0];
  viewport.dispatch('pointerdown', { type: 'pointerdown', pointerId: 1, pointerType: 'touch', button: 0, clientX: 500, clientY: 300, target: stator.children[0] });
  await new Promise(r => setTimeout(r, 600));
  assert.ok(viewport.classList.contains('has-highlight') && viewport.classList.contains('is-pinned-chain'), 'appui long épingle la chaîne complète');
  const motor = container.findAll(e => e.getAttribute && e.getAttribute('data-key') === 'motor')[0];
  assert.ok(motor.classList.contains('is-chain'), 'chaîne complète épinglée : aval indirect allumé');
  assert.ok(stator.classList.contains('is-selected'), 'bloc épinglé sélectionné');
  viewport.dispatch('pointerup', { type: 'pointerup', pointerId: 1, pointerType: 'touch', clientX: 500, clientY: 300, target: stator.children[0] });
  assert.equal(nodeClicks, 0, 'pas de panneau boost après appui long');
  /* Clic court sur un bloc : panneau boost toujours là. */
  viewport.dispatch('pointerdown', { type: 'pointerdown', pointerId: 2, pointerType: 'touch', button: 0, clientX: 500, clientY: 300, target: stator.children[0] });
  viewport.dispatch('pointerup', { type: 'pointerup', pointerId: 2, pointerType: 'touch', clientX: 500, clientY: 300, target: stator.children[0] });
  assert.equal(nodeClicks, 1, 'clic court = panneau boost');
  /* Clic dans le vide : retour vue normale. */
  viewport.dispatch('pointerdown', { type: 'pointerdown', pointerId: 3, pointerType: 'touch', button: 0, clientX: 100, clientY: 100, target: viewport });
  viewport.dispatch('pointerup', { type: 'pointerup', pointerId: 3, pointerType: 'touch', clientX: 100, clientY: 100, target: viewport });
  assert.ok(!viewport.classList.contains('has-highlight'), 'clic fond = vue normale');
});

await test('export blueprint : aucune classe d’estompage dans le CSS d’export', () => {
  const src = readFileSync(new URL('../public/js/diagram.js', import.meta.url), 'utf8');
  const bp = src.slice(src.indexOf('BLUEPRINT_CSS'), src.indexOf('function blueprintSvg'));
  assert.ok(!bp.includes('is-dim') && !bp.includes('is-chain'), 'blueprint toujours en vue normale complète');
});

await test('cache-busting 20261227h + sentinelle chainHighlight', () => {
  const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.ok(html.includes("var V = '20261227h'"), 'chargeur version 20261227h');
  assert.ok(html.includes('css/app.css?v=20261227h'), 'CSS version 20261227h');
  assert.ok(html.includes("i18n.t('chainHighlight')") && html.includes("i18n.t('chainHover')"), 'sentinelles clés chaîne');
  const css = readFileSync(new URL('../public/css/app.css', import.meta.url), 'utf8');
  assert.ok(!css.includes('.diagram-node, .diagram-edge, .diagram-label { transition'), 'aucune transition sur le schéma (clignotement au survol)');
  assert.ok(css.includes('.diagram-viewport.has-highlight .diagram-node.is-dim { opacity: .45; }'),
    'survol : estompage léger, reste lisible');
  assert.ok(css.includes('.diagram-chain-bar { position: absolute;'), 'légende en surimpression absolue');
});

console.log(`\nschema-grosse-usine: ${passed} tests OK`);
