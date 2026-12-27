/* Test export PNG blueprint + coût de construction.
   Vérifie : données de coût (wiki) complètes et cohérentes, nom de fichier,
   échelle plafonnée, SVG blueprint (grille, cartouche, logo, coût, adresse),
   bouton Exporter dans la barre du schéma. */
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import assert from 'node:assert';

const require = createRequire(import.meta.url);
Object.assign(globalThis, require('../public/js/data-items.js'));
Object.assign(globalThis, require('../public/js/data-recipes.js'));
Object.assign(globalThis, require('../public/js/data-alt.js'));
const { calculate } = require('../public/js/engine.js');

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

/* --- Données de coût de construction --- */
test('coûts: chaque machine a un coût, chaque matériau existe avec icône', () => {
  const itemIds = new Set(SAT_ITEMS.map(i => i.id));
  for (const machineId of Object.keys(SAT_MACHINES)) {
    const cost = SAT_BUILD_COSTS[machineId];
    assert.ok(cost && Object.keys(cost).length, 'coût manquant: ' + machineId);
    for (const [itemId, amount] of Object.entries(cost)) {
      assert.ok(itemIds.has(itemId), `matériau inconnu ${itemId} (${machineId})`);
      assert.ok(amount > 0, 'quantité positive');
      const icon = SAT_ITEMS.find(i => i.id === itemId).icon;
      assert.ok(existsSync(new URL('../public/img/icons/' + icon, import.meta.url)),
        'icône absente: ' + icon);
    }
  }
  /* Valeurs wiki connues (recettes inBuildGun) */
  assert.deepEqual(SAT_BUILD_COSTS['constructor'], { 'reinforced-iron-plate': 2, 'cable': 8 });
  assert.deepEqual(SAT_BUILD_COSTS['miner-mk2'],
    { 'portable-miner': 2, 'encased-industrial-beam': 10, 'steel-pipe': 20, 'modular-frame': 10 });
});

test('coût total: 10 plaques renforcées/min (foreuse Mk2)', () => {
  const r = calculate([{ item: 'reinforced-iron-plate', rate: 10 }]);
  const totals = {};
  for (const n of r.nodes) {
    const count = n.machinesRounded;
    if (!count) continue;
    const cost = SAT_BUILD_COSTS[n.machine];
    assert.ok(cost, 'machine sans coût: ' + n.machine);
    for (const [itemId, amount] of Object.entries(cost))
      totals[itemId] = (totals[itemId] || 0) + amount * count;
  }
  /* 1 foreuse Mk2 + 4 hauts fourneaux + 3+3+2 constructeurs + 2 assembleuses */
  assert.equal(totals['portable-miner'], 2);
  assert.equal(totals['iron-rod'], 20);            /* 4 fonderies x 5 */
  assert.equal(totals['wire'], 32);                /* 4 fonderies x 8 */
  assert.equal(totals['reinforced-iron-plate'], 8 * 2 + 8 * 2); /* constructeurs + assembleuses */
  assert.equal(totals['cable'], 8 * 8 + 2 * 10);
  assert.equal(totals['rotor'], 2 * 4);
});

/* --- Diagramme : helpers d'export --- */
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
  fetch: () => Promise.reject(new Error('offline test')),
  navigator: { userAgent: 'node-test' },
  window: {}
};
sandbox.window.document = documentStub;
vm.createContext(sandbox);
vm.runInContext(readFileSync(new URL('../public/js/diagram.js', import.meta.url), 'utf8'), sandbox);
const Diagram = sandbox.window.Diagram;
const X = Diagram._export;
assert.ok(X && X.blueprintSvg, 'helpers export exposés');

test('nom de fichier parlant, accents retirés', () => {
  assert.equal(
    X.exportFilename([{ name: 'Plaque de fer renforcée', rate: 10 }], 'schema'),
    'satisfactory-plaque-de-fer-renforcee-10-min-schema.png');
  assert.equal(
    X.exportFilename([{ name: 'Plaque de fer renforcée', rate: 10 }], 'infos'),
    'satisfactory-plaque-de-fer-renforcee-10-min-infos.png');
  assert.equal(
    X.exportFilename([{ name: 'Rotor', rate: 5 }, { name: 'Moteur', rate: 2.5 }]),
    'satisfactory-rotor-5-min-et-moteur-2-5-min.png');
  assert.equal(X.slugify('É.M.E. réanimée'), 'e-m-e-reanimee');
});

test('échelle x2 plafonnée pour gros schémas', () => {
  assert.equal(X.exportScale(1400, 800), 2);
  const s = X.exportScale(6000, 4000);
  assert.ok(6000 * s * 4000 * s <= 16000001, 'pixels plafonnés');
  assert.ok(s < 1, 'réduit si énorme');
});

test('SVG blueprint: grille, cartouche, logo, coût, adresse', () => {
  const built = X.blueprintSvg({
    worldInner: '<g class="diagram-nodes"><g class="diagram-node" transform="translate(0,0)">' +
      '<rect x="0" y="0" width="248" height="86" rx="8"/><text x="64" y="30" class="diagram-node-name">Plaque</text></g></g>',
    bounds: { x: 0, y: 0, width: 1200, height: 500 },
    titleLines: ['Plaque de fer renforcée — 10 /min'],
    subtitle: 'Puissance totale : 90 MW',
    planLabel: 'PLAN D’USINE', dateLabel: '25/12/2026',
    logo: 'data:image/png;base64,LOGO',
    costTitle: 'Coût de construction de l’usine',
    costItems: [
      { name: 'Câble', amountText: '84', icon: 'data:image/png;base64,ICON' },
      { name: 'Mineur portable', amountText: '2', icon: null }
    ],
    costNotes: ['Convoyeurs et tuyaux non comptés.'],
    siteAddress: 'satisfactory-calculateur.pages.dev'
  });
  const svg = built.svg;
  assert.ok(svg.includes('bp-grid'), 'grille blueprint');
  assert.ok(svg.includes('#27619f') && svg.includes('#173f73'), 'fond bleu');
  assert.ok(svg.includes('Plaque de fer renforcée — 10 /min'), 'titre plan');
  assert.ok(svg.includes('Puissance totale : 90 MW'), 'puissance');
  assert.ok(svg.includes('data:image/png;base64,LOGO'), 'logo SC intégré');
  assert.ok(svg.includes('Coût de construction'), 'cartouche coût');
  assert.ok(svg.includes('× 84') && svg.includes('Câble'), 'puce coût');
  assert.ok(svg.includes('satisfactory-calculateur.pages.dev'), 'adresse du site');
  assert.ok(built.width >= 1200 && built.height > 500, 'dimensions');
});

test('bouton Exporter en images dans la barre du schéma', () => {
  const items = { ore: { id: 'ore', category: 'raw' }, plate: { id: 'plate' } };
  const names = { ore: 'Minerai', plate: 'Plaque' };
  let toastMsg = null;
  const ctx = {
    itemById: id => items[id] || null,
    itemName: (it, id) => names[id] || id,
    iconOf: () => null,
    fmt: n => String(Math.round(n * 100) / 100),
    t: k => ({ perMin: '/min', mw: 'MW', rawMaterial: 'Brut', finalProduct: 'Final',
      diagramHint: 'hint', zoomIn: '+', zoomOut: '-', fitScreen: 'Ajuster',
      resetLayout: 'Réinitialiser la disposition', exportImages: 'Exporter en images',
      exportDone: 'OK', exportError: 'Échec export', totalPower: 'Puissance totale',
      factoryPlan: 'PLAN D’USINE', buildCost: 'Coût de construction',
      pickItemHint: 'Choisissez' }[k] || k),
    machineNameOf: () => 'Constructeur',
    positions: {}, onPositionsChange: () => {},
    toast: m => { toastMsg = m; },
    exportInfo: { plans: [{ name: 'Plaque', rate: 10 }], totalPowerMW: 90,
      buildCost: { items: [] }, buildCostNotes: [] }
  };
  const container = new El('div');
  Diagram.render(container, {
    nodes: [
      { itemId: 'ore', rate: 90, machines: 1, isRaw: true, powerMW: 30 },
      { itemId: 'plate', rate: 10, machines: 2, isFinal: true, powerMW: 60 }
    ],
    edges: [{ from: 'ore', to: 'plate', rate: 90 }],
    totalPowerMW: 90
  }, ctx);
  const btn = container.findAll(e => e.tagName === 'button' &&
    e.textContent.includes('Exporter en images'))[0];
  assert.ok(btn, 'bouton export présent');
});

test('grosse usine: le cartouche coût grandit sans écraser schéma ni pied de page', () => {
  /* 61 blocs / 22 matériaux de coût (cas extrême 8 plans fin de jeu) :
     la hauteur totale doit absorber les rangées de puces, le cartouche
     coût reste sous le schéma et le pied de page sous le cartouche. */
  const costItems = Array.from({ length: 22 }, (_, i) => ({
    name: 'Matériau de construction numéro ' + (i + 1),
    amountText: String(1000 + i * 137), icon: null
  }));
  const built = X.blueprintSvg({
    worldInner: '<g class="diagram-nodes"></g>',
    bounds: { x: 0, y: 0, width: 3400, height: 1400 },
    titleLines: Array.from({ length: 8 }, (_, i) => 'Plan fin de jeu ' + (i + 1) + ' — 5 /min'),
    subtitle: 'Puissance totale : 26000 MW',
    planLabel: 'PLAN D’USINE', dateLabel: '25/12/2026',
    logo: 'data:image/png;base64,LOGO',
    costTitle: 'Coût de construction de l’usine',
    costItems,
    costNotes: ['Note un.', 'Pressuriseur de puits non compté.'],
    siteAddress: 'satisfactory-calculateur.pages.dev'
  });
  const svg = built.svg;
  /* Toutes les puces présentes, aucune ne déborde à droite du cadre. */
  assert.equal((svg.match(/Matériau de construction numéro/g) || []).length, 22);
  for (const m of svg.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="38"/g))
    assert.ok(+m[1] + +m[3] <= built.width - 28, 'puce dans le cadre');
  /* Ordre vertical : titre < schéma < coût < adresse, sans chevauchement.
     Le cartouche coût est le rect pleine largeur juste avant son titre. */
  const costTitleY = +svg.match(/<text x="54" y="([\d.]+)"[^>]*>Coût de construction/)[1];
  const costRect = [...svg.matchAll(/<rect x="28" y="([\d.]+)" width="[\d.]+" height="([\d.]+)"/g)]
    .map(m => ({ y: +m[1], h: +m[2] })).find(r => Math.abs(r.y + 32 - costTitleY) < 1);
  assert.ok(costRect, 'cartouche coût trouvé');
  const diagramBottom = 28 + Math.max(40 + 8 * 34 + 30, 128) + 26 + 1400;
  assert.ok(costRect.y >= diagramBottom, 'coût sous le schéma');
  const footerY = +svg.match(/<line x1="28" y1="([\d.]+)"/)[1];
  assert.ok(footerY >= costRect.y + costRect.h, 'pied de page sous le coût');
  assert.ok(built.height >= footerY + 46, 'hauteur totale absorbe tout');
  /* Échelle toujours >= 1 : lisible une fois posté sur Discord. */
  assert.ok(X.exportScale(built.width, built.height) >= 1, 'échelle lisible');
});


test('cas Quentin: plaques + vis + plaques renforcées, la Mk.3 explique les matériaux de fin de jeu', () => {
  /* Quentin trouvait illogique de voir cadres fusionnés, superordinateurs
     et turbomoteurs pour une petite usine fer. Cause : la foreuse par
     défaut du site est la Mk.3, dont le coût de construction dans le jeu
     contient exactement ces matériaux. Le calcul est juste ; l'UI affiche
     désormais le récap des machines pour le rendre évident. */
  const plans = [
    { item: 'iron-plate', rate: 10 },
    { item: 'screws', rate: 10 },
    { item: 'reinforced-iron-plate', rate: 10 }
  ];
  function machinesAndCost(drillMk) {
    const r = calculate(plans, { drillMk });
    const machines = Object.create(null), totals = Object.create(null);
    for (const n of r.nodes) {
      if (!n.machine || !(n.machinesRounded > 0)) continue;
      machines[n.machine] = (machines[n.machine] || 0) + n.machinesRounded;
      for (const [itemId, amount] of Object.entries(SAT_BUILD_COSTS[n.machine]))
        totals[itemId] = (totals[itemId] || 0) + amount * n.machinesRounded;
    }
    return { machines, totals };
  }
  const mk3 = machinesAndCost(3); /* défaut actuel du site */
  assert.deepEqual(mk3.machines,
    { constructor: 11, assembler: 2, smelter: 5, 'miner-mk3': 1 });
  assert.equal(mk3.totals['fused-modular-frame'], 10);  /* 1 seule foreuse Mk.3 */
  assert.equal(mk3.totals['supercomputer'], 5);
  assert.equal(mk3.totals['turbo-motor'], 3);
  assert.equal(mk3.totals['portable-miner'], 3);
  assert.equal(mk3.totals['cable'], 108);
  const mk1 = machinesAndCost(1);
  assert.equal(mk1.machines['miner-mk1'], 3);
  assert.ok(!mk1.totals['fused-modular-frame'] && !mk1.totals['supercomputer']
    && !mk1.totals['turbo-motor'], 'en Mk.1, aucun matériau de fin de jeu');
});

test('SVG blueprint: récap machines au-dessus des matériaux', () => {
  const built = X.blueprintSvg({
    worldInner: '<g class="diagram-nodes"></g>',
    bounds: { x: 0, y: 0, width: 1200, height: 400 },
    titleLines: ['Plaque de fer — 10 /min'],
    subtitle: 'Puissance totale : 101 MW',
    planLabel: 'PLAN D’USINE', dateLabel: '25/12/2026',
    logo: 'data:image/png;base64,LOGO',
    costTitle: 'Coût de construction — matériaux à prévoir',
    machinesTitle: 'Machines à construire',
    materialsTitle: 'Matériaux à prévoir',
    machineItems: [
      { name: 'Constructeur', amountText: '11', icon: null },
      { name: 'Foreuse Mk.3', amountText: '1', icon: null }
    ],
    costItems: [{ name: 'Superordinateur', amountText: '5', icon: null }],
    costNotes: ['Convoyeurs et tuyaux non comptés.'],
    siteAddress: 'satisfactory-calculateur.pages.dev'
  });
  const svg = built.svg;
  const yMachines = svg.indexOf('Machines à construire');
  const yForeuse = svg.indexOf('Foreuse Mk.3');
  const yMateriaux = svg.indexOf('Matériaux à prévoir');
  const ySuper = svg.indexOf('Superordinateur');
  assert.ok(yMachines > 0 && yForeuse > yMachines, 'machines listées');
  assert.ok(yMateriaux > yForeuse && ySuper > yMateriaux, 'matériaux après les machines');
  assert.ok(svg.includes('× 11') && svg.includes('Constructeur'), 'puce machine');
});

console.log(`\n${passed} tests export PNG OK`);
