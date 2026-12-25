/* Satisfactory — moteur de calcul de production (vanilla JS, sans build).
   Dépend des globales SAT_ITEMS, SAT_RECIPES, SAT_MACHINES, SAT_ALT
   (charger data-items.js, data-recipes.js, data-alt.js avant ce fichier).
   En Node : les fichiers data s'exportent via module.exports ; engine.js aussi
   (voir bas de fichier) — mais il lit les globales, donc en Node il faut d'abord
   poser global.SAT_ITEMS etc. (voir tests/engine.test.mjs).

   calculate(plans, options)
     plans   : [{item, rate}] rate en unités/min, 1 à 8 plans.
     options : { altChoices: {itemId: altId},   // recette alternative par produit,
                                                    // y compris le produit final
                 drillMk: 1|2|3 (défaut 2), purity: 'impure'|'normal'|'pure' (défaut 'normal'),
                 beltMk: 1..6 (défaut 5), pipeMk: 1|2 (défaut 2),
                 overclockExtractors: % (défaut 100, max 250),
                 overclockMachines: % (défaut 100, max 250) }
   Retour : { nodes: [{item, rate, machines, machinesRounded, machine, powerMW,
                       isRaw, isFinal, surplus, clockPercent, shardsPerMachine,
                       powerShards}],
              edges: [{from, to, rate}],       // flux d'ingrédient from -> to, /min
              totalPowerMW, totalPowerShards, rawInputs: {itemId: rate/min},
              warnings: [...] }
   - Surcadence : débit par machine x (clock/100), puissance unitaire
     x (clock/100)^1.321928, éclats = ceil((clock-100)/50) par machine
     construite (machinesRounded) si clock > 100, sinon 0.
   - machines = nombre fractionnaire à 100 % ; powerMW du nœud = machines * puissance
     unitaire (fractionnaire, pas l'arrondi) — c'est ce qui donne les totaux historiques.
   - Sous-produits : crédités dans un stock qui compense les demandes ultérieures
     (ordre profondeur d'abord, crédit avant expansion des intrants : la boucle
     eau alumine/scrap se compense). Le surplus non consommé est reporté (node.surplus).
   - Recyclage (plastique/caoutchouc recyclés, etc.) : expansion itérative jusqu'à
     convergence géométrique (seuil 1e-9, plafond d'itérations anti-boucle infinie).
   - Matières premières : solides minés par foreuse (Mk1 60, Mk2 120, Mk3 240 /min en
     pureté normale ; impure x0,5, pure x2 ; 5/12/30 MW), eau 120/min par extracteur
     (20 MW), pétrole comme une foreuse pour le débit (40 MW), azote : extracteur de
     puits 60/min avec part du pressuriseur répartie (150 MW / 240 m3/min = 37,5 MW
     par extracteur, approximation assumée). Récolte (feuilles, bois, mycélium,
     protéine alien, limace) : 0 machine, 0 MW.
   - beltMk/pipeMk servent aux avertissements de capacité (pas au calcul des débits). */
(function (global) {
  'use strict';
  var BELT_CAPACITY = { 1: 60, 2: 120, 3: 270, 4: 480, 5: 780, 6: 1200 };
  var PIPE_CAPACITY = { 1: 300, 2: 600 };
  var DRILL = { 1: { rate: 60, powerMW: 5, machine: 'miner-mk1' },
                2: { rate: 120, powerMW: 12, machine: 'miner-mk2' },
                3: { rate: 240, powerMW: 30, machine: 'miner-mk3' } };
  var PURITY = { impure: 0.5, normal: 1, pure: 2 };
  var MINED = { 'iron-ore': 1, 'copper-ore': 1, 'limestone': 1, 'coal': 1,
    'caterium-ore': 1, 'raw-quartz': 1, 'sulfur': 1, 'bauxite': 1, 'uranium': 1, 'sam': 1 };
  var EPS = 1e-9;
  var POWER_EXPONENT = 1.321928;

  function itemIndex() {
    var idx = {};
    (global.SAT_ITEMS || []).forEach(function (it) { idx[it.id] = it; });
    return idx;
  }
  function altIndex() {
    var idx = {};
    (global.SAT_ALT || []).forEach(function (a) { idx[a.id] = a; });
    return idx;
  }

  function calculate(plans, options) {
    options = options || {};
    if (!Array.isArray(plans) || plans.length === 0) throw new Error('plans: tableau non vide requis');
    if (plans.length > 8) throw new Error('plans: 8 maximum');
    var items = itemIndex(), alts = altIndex();
    var altChoices = options.altChoices || {};
    var drill = DRILL[options.drillMk || 2];
    if (!drill) throw new Error('drillMk invalide: ' + options.drillMk);
    var purity = PURITY[options.purity || 'normal'];
    if (!purity) throw new Error('purity invalide: ' + options.purity);
    var beltCap = BELT_CAPACITY[options.beltMk || 5];
    var pipeCap = PIPE_CAPACITY[options.pipeMk || 2];
    function parseClock(value, name) {
      if (value == null) return 100;
      var c = parseFloat(value);
      if (!isFinite(c) || c < 1 || c > 250) throw new Error(name + ' invalide: ' + value + ' (1 à 250 %)');
      return c;
    }
    var clockExtractors = parseClock(options.overclockExtractors, 'overclockExtractors');
    var clockMachines = parseClock(options.overclockMachines, 'overclockMachines');
    var factorExtractors = clockExtractors / 100;
    var factorMachines = clockMachines / 100;

    function recipeFor(itemId) {
      var altId = altChoices[itemId];
      if (altId) {
        var alt = alts[altId];
        if (!alt) throw new Error('recette alternative inconnue: ' + altId);
        if (alt.product !== itemId) throw new Error('recette ' + altId + ' ne produit pas ' + itemId);
        if (!alt.usableInCalc) throw new Error('recette ' + altId + ' non utilisable dans le calculateur');
        return alt;
      }
      return (global.SAT_RECIPES || {})[itemId] || null;
    }
    function isRaw(itemId) {
      var it = items[itemId];
      return !it || it.raw === true || !recipeFor(itemId);
    }

    var nodes = {};   // itemId -> node agrégé (fusion entre plans et branches)
    var edges = {};   // from|to -> {from,to,rate}
    var stock = {};   // sous-produits disponibles pour compenser une demande
    var finalItems = {};
    plans.forEach(function (p) { finalItems[p.item] = true; });

    function nodeFor(itemId) {
      if (!nodes[itemId]) {
        nodes[itemId] = { item: itemId, rate: 0, machines: 0, machinesRounded: 0,
          machine: null, powerMW: 0, isRaw: isRaw(itemId),
          isFinal: !!finalItems[itemId], surplus: 0, _unitPower: 0,
          clockPercent: 100, shardsPerMachine: 0, powerShards: 0 };
      }
      return nodes[itemId];
    }
    function addEdge(from, to, rate) {
      var k = from + '|' + to;
      if (!edges[k]) edges[k] = { from: from, to: to, rate: 0 };
      edges[k].rate += rate;
    }

    // File de demandes [itemId, rate/min, consommateur|null] — profondeur d'abord
    // via pile : on empile les intrants après avoir crédité les sous-produits.
    var stack = [];
    for (var i = plans.length - 1; i >= 0; i--) {
      if (!(plans[i].rate > 0)) throw new Error('rate doit être > 0 pour ' + plans[i].item);
      stack.push([plans[i].item, plans[i].rate, null]);
    }
    var guard = 0;
    while (stack.length) {
      if (++guard > 200000) throw new Error('boucle de calcul trop longue (recyclage divergent ?)');
      var job = stack.pop(), itemId = job[0], rate = job[1], consumer = job[2];
      if (rate <= EPS) continue;
      if (consumer) addEdge(itemId, consumer, rate);
      // compensation par les sous-produits déjà produits
      var fromStock = Math.min(stock[itemId] || 0, rate);
      if (fromStock > 0) { stock[itemId] -= fromStock; rate -= fromStock; }
      if (rate <= EPS) continue;
      var node = nodeFor(itemId);
      node.rate += rate;
      if (node.isRaw) {
        var ext = extraction(itemId, drill, purity);
        node.machine = ext.machine;
        if (ext.machine && ext.ratePerMachine) {
          node.clockPercent = clockExtractors;
          node.machines += rate / (ext.ratePerMachine * factorExtractors);
          node._unitPower = ext.powerMW * Math.pow(factorExtractors, POWER_EXPONENT);
        } else { /* récolte manuelle : pas de machine, pas de boost */
          node.clockPercent = 100;
          node._unitPower = 0;
        }
        continue;
      }
      var rec = recipeFor(itemId);
      var outPerCycle = rec.outputs[itemId];
      if (!outPerCycle) throw new Error('la recette de ' + itemId + ' ne le produit pas');
      var machines = rate / (outPerCycle * 60 / rec.time * factorMachines);
      node.machine = rec.machine;
      node.clockPercent = clockMachines;
      node.machines += machines;
      node._unitPower = rec.powerMW * Math.pow(factorMachines, POWER_EXPONENT);
      // crédit des sous-produits AVANT d'empiler les intrants (boucles eau, etc.)
      // (machines est déjà le nombre à la cadence choisie : débit réel =
      // machines x débit unitaire 100 % x facteur de cadence)
      Object.keys(rec.outputs).forEach(function (outId) {
        if (outId === itemId) return;
        var produced = machines * factorMachines * rec.outputs[outId] * 60 / rec.time;
        stock[outId] = (stock[outId] || 0) + produced;
        nodeFor(outId); // le nœud existe même si tout part en surplus
      });
      var inputs = Object.keys(rec.inputs);
      for (var j = inputs.length - 1; j >= 0; j--) {
        var inId = inputs[j];
        stack.push([inId, machines * factorMachines * rec.inputs[inId] * 60 / rec.time, itemId]);
      }
    }

    function extraction(itemId, drill, purity) {
      if (MINED[itemId]) return { machine: drill.machine, ratePerMachine: drill.rate * purity, powerMW: drill.powerMW };
      if (itemId === 'water') return { machine: 'water-extractor', ratePerMachine: 120, powerMW: 20 };
      if (itemId === 'crude-oil') return { machine: 'oil-extractor', ratePerMachine: drill.rate * purity, powerMW: 40 };
      if (itemId === 'nitrogen-gas') return { machine: 'resource-well-extractor', ratePerMachine: 60 * purity, powerMW: 37.5 };
      return { machine: null, ratePerMachine: 0, powerMW: 0 }; // récolte manuelle
    }

    var nodeList = Object.keys(nodes).map(function (id) {
      var n = nodes[id];
      n.surplus = stock[id] || 0;
      if (n.rate <= EPS && n.surplus <= EPS) return null;
      n.machinesRounded = Math.ceil(n.machines - 1e-9);
      n.powerMW = n.machines * n._unitPower;
      n.shardsPerMachine = n.machine && n.clockPercent > 100
        ? Math.ceil((n.clockPercent - 100) / 50 - 1e-9) : 0;
      n.powerShards = n.machinesRounded * n.shardsPerMachine;
      delete n._unitPower;
      return n;
    }).filter(Boolean);
    // ordre : produits finaux d'abord, puis par débit décroissant
    nodeList.sort(function (a, b) {
      if (a.isFinal !== b.isFinal) return a.isFinal ? -1 : 1;
      return b.rate - a.rate;
    });
    var edgeList = Object.keys(edges).map(function (k) { return edges[k]; })
      .filter(function (e) { return e.rate > EPS; });
    var rawInputs = {}, totalPowerMW = 0, totalPowerShards = 0, warnings = [];
    nodeList.forEach(function (n) {
      totalPowerMW += n.powerMW;
      totalPowerShards += n.powerShards || 0;
      if (n.isRaw && n.rate > EPS) rawInputs[n.item] = n.rate;
    });
    edgeList.forEach(function (e) {
      var fluid = items[e.from] && items[e.from].fluid;
      var cap = fluid ? pipeCap : beltCap;
      if (cap && e.rate > cap + EPS) {
        warnings.push({ type: fluid ? 'pipe-capacity' : 'belt-capacity',
          from: e.from, to: e.to, rate: e.rate, capacity: cap,
          lines: Math.ceil(e.rate / cap) });
      }
    });
    return { nodes: nodeList, edges: edgeList, totalPowerMW: totalPowerMW,
             totalPowerShards: totalPowerShards,
             overclock: { extractors: clockExtractors, machines: clockMachines },
             rawInputs: rawInputs, warnings: warnings };
  }

  global.SAT_ENGINE = { calculate: calculate, BELT_CAPACITY: BELT_CAPACITY, PIPE_CAPACITY: PIPE_CAPACITY,
    POWER_EXPONENT: POWER_EXPONENT };
  if (typeof module !== 'undefined') module.exports = global.SAT_ENGINE;
})(typeof window !== 'undefined' ? window : globalThis);
