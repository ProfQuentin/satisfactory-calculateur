/* Test du déplacement des blocs du schéma (pointer events simulés sur un
   mini-DOM, faute de navigateur headless dans cet environnement).
   Vérifie : drag d'un bloc, flèches orthogonales qui suivent, positions
   remontées via onPositionsChange, réapplication des positions sauvées,
   bouton Réinitialiser la disposition. */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert';

class El {
  constructor(tag) {
    this.tagName = tag; this.children = []; this.parent = null;
    this.attrs = {}; this.listeners = {}; this.style = {};
    this._text = ''; this.clientWidth = 1100; this.clientHeight = 600;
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
  getBoundingClientRect() { return { width: 1100, height: 600, left: 0, top: 0 }; }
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
const sandbox = {
  document: documentStub, console,
  requestAnimationFrame: fn => fn(),
  setTimeout, clearTimeout,
  window: {}
};
sandbox.window.document = documentStub;
vm.createContext(sandbox);
vm.runInContext(readFileSync(new URL('../public/js/diagram.js', import.meta.url), 'utf8'), sandbox);
const Diagram = sandbox.window.Diagram;
assert.ok(Diagram && Diagram.render, 'Diagram.render exposé');

const items = { ore: { id: 'ore', category: 'raw' }, ingot: { id: 'ingot' }, plate: { id: 'plate' }, screw: { id: 'screw' }, reinf: { id: 'reinf' } };
const names = { ore: 'Minerai', ingot: 'Lingot', plate: 'Plaque', screw: 'Vis', reinf: 'Plaque renforcée' };
let saved = null;
function makeCtx(positions) {
  return {
    itemById: id => items[id] || null,
    itemName: (it, id) => names[id] || id,
    iconOf: () => null,
    fmt: n => String(Math.round(n * 100) / 100),
    t: k => ({ perMin: '/min', mw: 'MW', rawMaterial: 'Brut', finalProduct: 'Final', diagramHint: 'hint', zoomIn: '+', zoomOut: '-', fitScreen: 'Ajuster', resetLayout: 'Réinitialiser la disposition', pickItemHint: 'Choisissez' }[k] || k),
    machineNameOf: () => 'Constructeur',
    positions: positions || {},
    onPositionsChange: p => { saved = p; }
  };
}
const result = {
  nodes: [
    { itemId: 'ore', rate: 90, machines: 1, isRaw: true, powerMW: 30 },
    { itemId: 'ingot', rate: 90, machines: 3, powerMW: 12 },
    { itemId: 'plate', rate: 60, machines: 3, powerMW: 12 },
    { itemId: 'screw', rate: 120, machines: 3, powerMW: 12 },
    { itemId: 'reinf', rate: 10, machines: 2, isFinal: true, powerMW: 30 }
  ],
  edges: [
    { from: 'ore', to: 'ingot', rate: 90 }, { from: 'ingot', to: 'plate', rate: 90 },
    { from: 'ingot', to: 'screw', rate: 60 }, { from: 'plate', to: 'reinf', rate: 60 },
    { from: 'screw', to: 'reinf', rate: 120 }
  ]
};

function render(positions) {
  const container = new El('div');
  Diagram.render(container, result, makeCtx(positions));
  return container;
}
function nodeEl(container, key) {
  return container.findAll(e => e.getAttribute && e.getAttribute('data-key') === key)[0];
}
function edgePaths(container) {
  return container.findAll(e => e.classList && e.classList.contains('diagram-edge')).map(e => e.getAttribute('d'));
}

/* 1. Drag d'un bloc : il bouge, les flèches suivent en angles droits. */
const c1 = render({});
const screw = nodeEl(c1, 'screw');
const before = screw.getAttribute('transform');
const viewport = c1.findAll(e => e.classList && e.classList.contains('diagram-viewport'))[0];
const rect = screw.children.find(e => e.tagName === 'rect');
viewport.dispatch('pointerdown', { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 500, clientY: 300, target: rect });
viewport.dispatch('pointermove', { pointerId: 1, clientX: 760, clientY: 530, target: viewport });
viewport.dispatch('pointerup', { pointerId: 1, clientX: 760, clientY: 530, target: viewport });
const after = screw.getAttribute('transform');
assert.notStrictEqual(after, before, 'le bloc a bougé');
assert.ok(saved && saved.screw && isFinite(saved.screw.x), 'position remontée via onPositionsChange');
assert.strictEqual(Object.keys(saved).length, 1, 'seul le bloc déplacé est sauvegardé');
const paths = edgePaths(c1);
assert.strictEqual(paths.length, 5, '5 flèches');
paths.forEach(d => assert.ok(/^[MHV0-9.,\s-]+$/.test(d), 'flèche orthogonale : ' + d));
console.log('ok - drag bloc, flèches orthogonales, position sauvegardée', before, '->', after, JSON.stringify(saved));

/* 2. Positions sauvées réappliquées au re-rendu (recalcul). */
const c2 = render(saved);
assert.strictEqual(nodeEl(c2, 'screw').getAttribute('transform'),
  'translate(' + saved.screw.x + ',' + saved.screw.y + ')', 'position réappliquée');
console.log('ok - position réappliquée après recalcul');

/* 3. Réinitialiser la disposition : retour au layout auto, positions vidées. */
const resetBtn = c2.findAll(e => e.tagName === 'button' && e.textContent.includes('Réinitialiser'))[0];
assert.ok(resetBtn, 'bouton réinitialiser présent');
resetBtn.click();
assert.strictEqual(JSON.stringify(saved), '{}', 'positions vidées après reset');
assert.strictEqual(nodeEl(c2, 'screw').getAttribute('transform'), before, 'bloc revenu à sa place auto');
console.log('ok - réinitialiser la disposition');

/* 4. Drag du fond = pan, les blocs ne bougent pas. */
const c3 = render({});
const vp3 = c3.findAll(e => e.classList && e.classList.contains('diagram-viewport'))[0];
const world = vp3.findAll(e => e.tagName === 'g' && !e.getAttribute('class'))[0];
const worldBefore = world.getAttribute('transform');
vp3.dispatch('pointerdown', { pointerId: 2, pointerType: 'touch', clientX: 100, clientY: 100, target: vp3 });
vp3.dispatch('pointermove', { pointerId: 2, clientX: 180, clientY: 140, target: vp3 });
vp3.dispatch('pointerup', { pointerId: 2, clientX: 180, clientY: 140, target: vp3 });
assert.notStrictEqual(world.getAttribute('transform'), worldBefore, 'pan du fond');
assert.strictEqual(nodeEl(c3, 'screw').getAttribute('transform'), before, 'bloc immobile pendant le pan');
console.log('ok - pan du fond sans déplacer les blocs');

/* 5. Libellés lisibles : débit seul, nombre collé à la machine, MW après. */
function nodeTexts(container, key) {
  return nodeEl(container, key).findAll(e => e.tagName === 'text').map(e => e.textContent);
}
const ingotTexts = nodeTexts(c3, 'ingot');
assert.ok(ingotTexts.includes('90 /min'), 'débit seul : ' + ingotTexts.join(' | '));
assert.ok(ingotTexts.includes('3 × Constructeur · 12 MW'), 'nombre collé à la machine : ' + ingotTexts.join(' | '));
assert.ok(!ingotTexts.some(s => s.includes('× 3')), 'plus de « × n » ambigu');
const oreTexts = nodeTexts(c3, 'ore');
assert.ok(oreTexts.includes('90 /min · Brut'), 'matière première : ' + oreTexts.join(' | '));
assert.ok(oreTexts.includes('1 × Constructeur · 30 MW'), 'extracteur : ' + oreTexts.join(' | '));
const reinfTexts = nodeTexts(c3, 'reinf');
assert.ok(reinfTexts.includes('10 /min · Final'), 'produit final : ' + reinfTexts.join(' | '));
assert.ok(reinfTexts.includes('2 × Constructeur · 30 MW'), 'final machines : ' + reinfTexts.join(' | '));
console.log('ok - libellés blocs lisibles (débit seul, n × machine · MW)');

console.log('\ndiagram-drag tests OK');

/* Export SVG optionnel pour contrôle visuel : DUMP_SVG=/tmp/schema.svg node tests/diagram-drag.test.mjs */
if (process.env.DUMP_SVG) {
  const { writeFileSync } = await import('node:fs');
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const ser = e => {
    const attrs = Object.entries(e.attrs).map(([k, v]) => ` ${k}="${esc(v)}"`).join('');
    const inner = esc(e._text) + e.children.map(ser).join('');
    return `<${e.tagName}${attrs}>${inner}</${e.tagName}>`;
  };
  const svg = c1.findAll(e => e.tagName === 'svg')[0];
  const style = `<style>
    .diagram-edge{fill:none;stroke:#fa9549;stroke-width:2}
    .diagram-arrowhead{fill:#fa9549}
    .diagram-label rect{fill:#14161a;stroke:#444}
    .diagram-label text{fill:#eee;font:700 11.5px sans-serif}
    .diagram-node rect{fill:#23262d;stroke:#555;stroke-width:1.6}
    .diagram-node.is-final rect{fill:rgba(76,175,80,.25);stroke:#4caf50;stroke-width:2.4}
    .diagram-node.is-raw rect{fill:rgba(250,149,73,.15);stroke:#fa9549;stroke-dasharray:5 3}
    .diagram-node-name{fill:#eee;font:700 14px sans-serif}
    .diagram-node-sub{fill:#aaa;font:12px sans-serif}
    .diagram-node-power{fill:#ffd54f;font:600 11.5px sans-serif}
    .diagram-initials-bg{fill:#fa9549}.diagram-initials{fill:#1a1206;font:800 13px sans-serif}
    .diagram-label-leader{fill:none;stroke:#888;stroke-dasharray:3 3}
  </style><rect width="100%" height="100%" fill="#14161a"/>`;
  const body = ser(svg).replace(/<svg[^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="760" viewBox="0 0 1400 760">${style}`);
  writeFileSync(process.env.DUMP_SVG, body);
  console.log('SVG écrit :', process.env.DUMP_SVG);
}
