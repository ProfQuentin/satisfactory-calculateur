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
                 overclockMachines: % (défaut 100, max 250),
                 nodeClocks: {itemId: %}  // boost PAR BLOC : surcharge le
                                            // boost global pour ce seul nœud
                                            // (100 à 250 %) }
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
     Traçabilité pour l'affichage : chaque lot de stock garde son producteur, donc
     node.byproducts = [{item, rate (produit), consumed (réutilisé), surplus}] et
     les flèches kind:'byproduct' relient le producteur au consommateur réel ;
     result.byproducts = bilan par objet {item, produced, consumed, surplus}.
   - Recyclage (plastique/caoutchouc recyclés, etc.) : expansion itérative jusqu'à
     convergence géométrique (seuil 1e-9, plafond d'itérations anti-boucle infinie).
   - Matières premières : solides minés par foreuse (Mk1 60, Mk2 120, Mk3 240 /min en
     pureté normale ; impure x0,5, pure x2 ; 5/12/30 MW), eau 120/min par extracteur
     (20 MW), pétrole comme une foreuse pour le débit (40 MW), azote : extracteur de
     puits 60/min avec part du pressuriseur répartie (150 MW / 240 m3/min = 37,5 MW
     par extracteur, approximation assumée). Récolte (feuilles, bois, mycélium,
     protéine alien, limace) : 0 machine, 0 MW.
   - beltMk/pipeMk : avertissements de capacité en mode normal ; en mode
     inversé, plafond par gisement (un extracteur sort sur un seul tapis
     ou tuyau : un Mk.3 pur boosté ne peut pas dépasser le tapis choisi). */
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

  /* Extraction d'une matière première : machine, débit/min par machine à
     100 % (pureté incluse), puissance. Récolte manuelle : machine null. */
  function extraction(itemId, drill, purity) {
    if (MINED[itemId]) return { machine: drill.machine, ratePerMachine: drill.rate * purity, powerMW: drill.powerMW };
    if (itemId === 'water') return { machine: 'water-extractor', ratePerMachine: 120, powerMW: 20 };
    if (itemId === 'crude-oil') return { machine: 'oil-extractor', ratePerMachine: drill.rate * purity, powerMW: 40 };
    if (itemId === 'nitrogen-gas') return { machine: 'resource-well-extractor', ratePerMachine: 60 * purity, powerMW: 37.5 };
    return { machine: null, ratePerMachine: 0, powerMW: 0 }; // récolte manuelle
  }
  /* Info d'extraction pour l'interface (mode inversé : gisements).
     harvested = pas de machine (bois, feuilles…) : débit direct. */
  function extractionInfo(itemId, drillMk, purityName) {
    var drill = DRILL[drillMk || 2];
    if (!drill) throw new Error('drillMk invalide: ' + drillMk);
    var purity = PURITY[purityName || 'normal'];
    if (!purity) throw new Error('purity invalide: ' + purityName);
    var ext = extraction(itemId, drill, purity);
    return { machine: ext.machine, ratePerMachine: ext.ratePerMachine,
             powerMW: ext.powerMW, harvested: !ext.machine };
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
    /* Boost par bloc : {itemId: %} surcharge le boost global du nœud.
       Seuls les blocs réglés individuellement paient des éclats en plus ;
       les autres gardent le réglage global (100 % par défaut). */
    var nodeClocks = {};
    if (options.nodeClocks && typeof options.nodeClocks === 'object') {
      Object.keys(options.nodeClocks).forEach(function (id) {
        var c = parseFloat(options.nodeClocks[id]);
        if (!isFinite(c) || c < 100 || c > 250)
          throw new Error('nodeClocks[' + id + '] invalide: ' + options.nodeClocks[id] + ' (100 à 250 %)');
        nodeClocks[id] = c;
      });
    }
    /* Pureté par matière (mode inversé : chaque gisement a la sienne) :
       surcharge la pureté globale pour le nombre d'extracteurs. */
    var rawPurities = {};
    if (options.rawPurities && typeof options.rawPurities === 'object') {
      Object.keys(options.rawPurities).forEach(function (id) {
        if (!PURITY[options.rawPurities[id]])
          throw new Error('rawPurities[' + id + '] invalide: ' + options.rawPurities[id]);
        rawPurities[id] = PURITY[options.rawPurities[id]];
      });
    }
    function clockFor(itemId, raw) {
      if (nodeClocks[itemId] != null) return nodeClocks[itemId];
      return raw ? clockExtractors : clockMachines;
    }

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
    var edges = {};   // from|to -> {from,to,rate} (ingrédients)
    var byEdges = {}; // producteur|consommateur|objet -> flèche sous-produit
    var stock = {};   // sous-produits disponibles pour compenser une demande
    var stockLots = {}; // itemId -> [{producer, amount}] (qui a produit quoi)
    var byStats = {};   // producteur|objet -> {producer,item,rate,consumed,surplus}
    var finalItems = {};
    plans.forEach(function (p) { finalItems[p.item] = true; });

    function nodeFor(itemId) {
      if (!nodes[itemId]) {
        nodes[itemId] = { item: itemId, rate: 0, machines: 0, machinesRounded: 0,
          machine: null, powerMW: 0, isRaw: isRaw(itemId),
          isFinal: !!finalItems[itemId], surplus: 0, _unitPower: 0,
          clockPercent: 100, clockCustom: false, shardsPerMachine: 0, powerShards: 0 };
      }
      return nodes[itemId];
    }
    function addEdge(from, to, rate) {
      var k = from + '|' + to;
      if (!edges[k]) edges[k] = { from: from, to: to, rate: 0 };
      edges[k].rate += rate;
    }
    function byStat(producer, itemId) {
      var k = producer + '|' + itemId;
      if (!byStats[k]) byStats[k] = { producer: producer, item: itemId,
        rate: 0, consumed: 0, surplus: 0 };
      return byStats[k];
    }
    /* Consomme le stock en FIFO en gardant la trace producteur -> consommateur.
       Consommation par la machine productrice elle-même (ex. cellules d'uranium
       qui rendent de l'acide sulfurique réinjecté) : comptée dans consumed,
       mais pas de flèche en boucle sur le schéma, le bloc l'indique. */
    function consumeStock(itemId, amount, consumer) {
      var lots = stockLots[itemId] || [];
      var left = amount;
      while (left > EPS && lots.length) {
        var lot = lots[0];
        var take = Math.min(lot.amount, left);
        lot.amount -= take; left -= take;
        byStat(lot.producer, itemId).consumed += take;
        if (consumer && lot.producer !== consumer) {
          var k = lot.producer + '|' + consumer + '|' + itemId;
          if (!byEdges[k]) byEdges[k] = { from: lot.producer, to: consumer,
            item: itemId, kind: 'byproduct', rate: 0 };
          byEdges[k].rate += take;
        }
        if (lot.amount <= EPS) lots.shift();
      }
      stockLots[itemId] = lots;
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
      if (fromStock > 0) {
        stock[itemId] -= fromStock; rate -= fromStock;
        consumeStock(itemId, fromStock, consumer || itemId);
      }
      if (rate <= EPS) continue;
      var node = nodeFor(itemId);
      node.rate += rate;
      if (node.isRaw) {
        var ext = extraction(itemId, drill, rawPurities[itemId] != null ? rawPurities[itemId] : purity);
        node.machine = ext.machine;
        if (ext.machine && ext.ratePerMachine) {
          var rawClock = clockFor(itemId, true);
          node.clockPercent = rawClock;
          node.clockCustom = nodeClocks[itemId] != null;
          node.machines += rate / (ext.ratePerMachine * rawClock / 100);
          node._unitPower = ext.powerMW * Math.pow(rawClock / 100, POWER_EXPONENT);
        } else { /* récolte manuelle : pas de machine, pas de boost */
          node.clockPercent = 100;
          node.clockCustom = false;
          node._unitPower = 0;
        }
        continue;
      }
      var rec = recipeFor(itemId);
      var outPerCycle = rec.outputs[itemId];
      if (!outPerCycle) throw new Error('la recette de ' + itemId + ' ne le produit pas');
      var nodeClock = clockFor(itemId, false);
      var factorNode = nodeClock / 100;
      var machines = rate / (outPerCycle * 60 / rec.time * factorNode);
      node.machine = rec.machine;
      node.clockPercent = nodeClock;
      node.clockCustom = nodeClocks[itemId] != null;
      node.machines += machines;
      node._unitPower = rec.powerMW * Math.pow(factorNode, POWER_EXPONENT);
      // crédit des sous-produits AVANT d'empiler les intrants (boucles eau, etc.)
      // (machines est déjà le nombre à la cadence choisie : débit réel =
      // machines x débit unitaire 100 % x facteur de cadence)
      Object.keys(rec.outputs).forEach(function (outId) {
        if (outId === itemId) return;
        var produced = machines * factorNode * rec.outputs[outId] * 60 / rec.time;
        stock[outId] = (stock[outId] || 0) + produced;
        (stockLots[outId] = stockLots[outId] || []).push(
          { producer: itemId, amount: produced });
        byStat(itemId, outId).rate += produced;
        nodeFor(outId); // le nœud existe même si tout part en surplus
      });
      var inputs = Object.keys(rec.inputs);
      for (var j = inputs.length - 1; j >= 0; j--) {
        var inId = inputs[j];
        stack.push([inId, machines * factorNode * rec.inputs[inId] * 60 / rec.time, itemId]);
      }
    }

    /* Surplus restant attribué à chaque producteur (lots non consommés). */
    Object.keys(stockLots).forEach(function (outId) {
      (stockLots[outId] || []).forEach(function (lot) {
        if (lot.amount > EPS) byStat(lot.producer, outId).surplus += lot.amount;
      });
    });
    var byproductList = Object.keys(byStats).map(function (k) { return byStats[k]; })
      .filter(function (b) { return b.rate > EPS; });
    byproductList.forEach(function (b) {
      var producerNode = nodes[b.producer];
      if (producerNode) (producerNode.byproducts = producerNode.byproducts || []).push(
        { item: b.item, rate: b.rate, consumed: b.consumed, surplus: b.surplus });
    });
    var byproductBalance = {};
    byproductList.forEach(function (b) {
      var bal = byproductBalance[b.item] || (byproductBalance[b.item] =
        { item: b.item, produced: 0, consumed: 0, surplus: 0 });
      bal.produced += b.rate; bal.consumed += b.consumed; bal.surplus += b.surplus;
    });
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
      .concat(Object.keys(byEdges).map(function (k) { return byEdges[k]; }))
      .filter(function (e) { return e.rate > EPS; });
    var rawInputs = {}, totalPowerMW = 0, totalPowerShards = 0, warnings = [];
    nodeList.forEach(function (n) {
      totalPowerMW += n.powerMW;
      totalPowerShards += n.powerShards || 0;
      if (n.isRaw && n.rate > EPS) rawInputs[n.item] = n.rate;
    });
    edgeList.forEach(function (e) {
      var fluid = items[e.item || e.from] && items[e.item || e.from].fluid;
      var cap = fluid ? pipeCap : beltCap;
      if (cap && e.rate > cap + EPS) {
        warnings.push({ type: fluid ? 'pipe-capacity' : 'belt-capacity',
          from: e.from, to: e.to, rate: e.rate, capacity: cap,
          lines: Math.ceil(e.rate / cap) });
      }
    });
    return { nodes: nodeList, edges: edgeList, totalPowerMW: totalPowerMW,
             totalPowerShards: totalPowerShards,
             overclock: { extractors: clockExtractors, machines: clockMachines,
                          nodeClocks: nodeClocks },
             rawInputs: rawInputs, warnings: warnings,
             byproducts: Object.keys(byproductBalance).map(function (k) {
               return byproductBalance[k];
             }).sort(function (a, b) { return b.surplus - a.surplus; }) };
  }

  /* ===== Mode inversé : des gisements vers le produit fini =====
     calculateInverse(itemId, deposits, options)
       deposits : { rawId: { count: nb de gisements/extracteurs,
                             purity: 'impure'|'normal'|'pure',
                             rate: débit direct /min (récolte manuelle) } }
       options  : mêmes options que calculate() (foreuse, recettes
                  alternatives, boosts global et par bloc…).
     Principe : on calcule la chaîne pour 1/min de produit, ce qui donne
     le besoin en chaque matière première (ratios, sous-produits compensés
     compris). Le débit max = min(apport / ratio) sur toutes les matières ;
     la matière qui donne ce minimum est le facteur limitant. Booster un
     extracteur (global ou par bloc) augmente son apport, donc le max ;
     booster une machine de production ne change que son nombre.
     Retour si un gisement manque : { ok:false, missing:[rawId…],
       requiredRaw:[…], ratios:{rawId: besoin pour 1/min} } — aucun
       résultat inventé. Sinon { ok:true, item, rate (max/min), limiting,
       limitingAll:[…], supplies:{rawId:{supply, used, count, purity,
       perDeposit}}, result: calculate(...) au débit max }. */
  function calculateInverse(itemId, deposits, options) {
    options = options || {};
    deposits = deposits || {};
    var drill = DRILL[options.drillMk || 2];
    if (!drill) throw new Error('drillMk invalide: ' + options.drillMk);
    /* Plafond transport : les réglages simples existants (convoyeur /
       tuyau choisis, suivi de progression) ne changent pas ; ils servent
       juste de plafond par gisement en mode inversé. */
    var beltMk = options.beltMk || 5, pipeMk = options.pipeMk || 2;
    var beltCap = BELT_CAPACITY[beltMk], pipeCap = PIPE_CAPACITY[pipeMk];
    if (!beltCap) throw new Error('beltMk invalide: ' + options.beltMk);
    if (!pipeCap) throw new Error('pipeMk invalide: ' + options.pipeMk);
    var items = itemIndex();
    var rawPurities = {};
    Object.keys(deposits).forEach(function (id) {
      if (deposits[id] && deposits[id].purity) rawPurities[id] = deposits[id].purity;
    });
    var calcOptions = Object.assign({}, options, { rawPurities: rawPurities });
    var probe = calculate([{ item: itemId, rate: 1 }], calcOptions);
    var ratios = probe.rawInputs || {};
    var requiredRaw = Object.keys(ratios).filter(function (id) { return ratios[id] > EPS; });
    var supplies = {}, missing = [];
    requiredRaw.forEach(function (rawId) {
      var dep = deposits[rawId] || {};
      var purityName = dep.purity || options.purity || 'normal';
      var purity = PURITY[purityName];
      if (!purity) throw new Error('purity invalide: ' + purityName);
      var ext = extraction(rawId, drill, purity);
      var supply = 0, perDeposit = 0, perDepositUncapped = 0, count = parseFloat(dep.count);
      var fluid = !!(items[rawId] && items[rawId].fluid) ||
        rawId === 'water' || rawId === 'crude-oil' || rawId === 'nitrogen-gas';
      var transportCapacity = fluid ? pipeCap : beltCap;
      var transportMk = fluid ? pipeMk : beltMk;
      var transportType = fluid ? 'pipe' : 'belt';
      if (ext.machine && ext.ratePerMachine) {
        var clock = (options.nodeClocks && options.nodeClocks[rawId] != null)
          ? parseFloat(options.nodeClocks[rawId])
          : (options.overclockExtractors != null ? parseFloat(options.overclockExtractors) : 100);
        if (!isFinite(clock) || clock < 100 || clock > 250)
          throw new Error('boost extracteur invalide pour ' + rawId + ': ' + clock);
        perDepositUncapped = ext.ratePerMachine * clock / 100;
        /* Un extracteur = un tapis (ou un tuyau) de sortie : le convoyeur
           choisi plafonne chaque gisement, boost compris. */
        perDeposit = Math.min(perDepositUncapped, transportCapacity);
        if (isFinite(count) && count > 0) supply = count * perDeposit;
      } else {
        /* Récolte manuelle : pas de gisement, l'apport est un débit direct. */
        var direct = parseFloat(dep.rate);
        if (isFinite(direct) && direct > 0) supply = direct;
        count = 0;
      }
      supplies[rawId] = { supply: supply, used: 0, count: isFinite(count) ? count : 0,
                          purity: purityName, perDeposit: perDeposit,
                          perDepositUncapped: perDepositUncapped,
                          transportCapacity: transportCapacity,
                          transportMk: transportMk, transportType: transportType,
                          transportCapped: perDepositUncapped > transportCapacity + EPS,
                          harvested: !ext.machine };
      if (!(supply > EPS)) missing.push(rawId);
    });
    if (missing.length) {
      return { ok: false, item: itemId, missing: missing,
               requiredRaw: requiredRaw, ratios: ratios, supplies: supplies };
    }
    var rate = Infinity, limitingAll = [];
    requiredRaw.forEach(function (rawId) {
      var max = supplies[rawId].supply / ratios[rawId];
      if (max < rate - 1e-9) { rate = max; limitingAll = [rawId]; }
      else if (Math.abs(max - rate) <= 1e-9) limitingAll.push(rawId);
    });
    if (!isFinite(rate) || rate <= 0) {
      return { ok: false, item: itemId, missing: requiredRaw.slice(),
               requiredRaw: requiredRaw, ratios: ratios, supplies: supplies };
    }
    var result = calculate([{ item: itemId, rate: rate }], calcOptions);
    requiredRaw.forEach(function (rawId) {
      supplies[rawId].used = (result.rawInputs || {})[rawId] || 0;
    });
    /* Extracteur plafonné par le tapis : la machine tourne quand même à
       sa cadence (le tapis refoule), donc nombre de machines et puissance
       comptent l'extracteur entier, pas la fraction débit/plafond. */
    result.nodes.forEach(function (n) {
      var sup = supplies[n.item];
      if (!sup || !sup.transportCapped || !(sup.perDeposit > 0)) return;
      var ratio = sup.perDepositUncapped / sup.perDeposit;
      result.totalPowerMW += n.powerMW * (ratio - 1);
      n.machines *= ratio;
      n.powerMW *= ratio;
      n.machinesRounded = Math.ceil(n.machines - 1e-9);
      n.powerShards = n.machinesRounded * (n.shardsPerMachine || 0);
    });
    result.totalPowerShards = result.nodes.reduce(function (sum, n) {
      return sum + (n.powerShards || 0);
    }, 0);
    /* Le tapis limite-t-il vraiment ? Oui si une matière limitante est
       plafonnée par son convoyeur/tuyau : sans ce plafond, le max serait
       plus haut. On le signale explicitement à l'interface. */
    var transportLimits = limitingAll.filter(function (rawId) {
      return supplies[rawId].transportCapped;
    }).map(function (rawId) {
      var sup = supplies[rawId];
      return { rawId: rawId, type: sup.transportType, mk: sup.transportMk,
               capacity: sup.transportCapacity,
               perDepositUncapped: sup.perDepositUncapped };
    });
    /* Sortie finale : pas de plafond dur (on peut répartir sur plusieurs
       tapis), mais on indique combien de tapis/tuyaux il faudra. */
    var outFluid = !!(items[itemId] && items[itemId].fluid);
    var outCap = outFluid ? pipeCap : beltCap;
    var outputTransport = { type: outFluid ? 'pipe' : 'belt',
      mk: outFluid ? pipeMk : beltMk, capacity: outCap,
      linesNeeded: Math.max(1, Math.ceil(rate / outCap - 1e-9)) };
    return { ok: true, item: itemId, rate: rate, limiting: limitingAll[0],
             limitingAll: limitingAll, requiredRaw: requiredRaw,
             ratios: ratios, supplies: supplies, result: result,
             transportLimited: transportLimits.length > 0,
             transportLimits: transportLimits,
             outputTransport: outputTransport };
  }


  /* ===== Débit visé sur un bloc : piloter la chaîne depuis un nœud =====
     calculateFromNode(itemId, targetItemId, targetRate, options)
     Ex. produit final plaque de fer, cible minerai de fer à 480/min :
     on sonde la chaîne pour 1/min de produit, le ratio du bloc cible
     donne le débit final exact, puis calculate() au débit déduit.
     Même moteur que le mode inversé ; le débit tapé est respecté tel
     quel (si un seul tapis ne suffit pas, on indique combien de lignes
     prévoir au lieu de plafonner en silence). */
  function calculateFromNode(itemId, targetItemId, targetRate, options) {
    options = options || {};
    targetRate = parseFloat(targetRate);
    if (!isFinite(targetRate) || targetRate <= 0 || targetRate > 1000000)
      throw new Error('débit visé invalide: ' + targetRate);
    var beltMk = options.beltMk || 5, pipeMk = options.pipeMk || 2;
    var beltCap = BELT_CAPACITY[beltMk], pipeCap = PIPE_CAPACITY[pipeMk];
    if (!beltCap) throw new Error('beltMk invalide: ' + options.beltMk);
    if (!pipeCap) throw new Error('pipeMk invalide: ' + options.pipeMk);
    var items = itemIndex();
    var probe = calculate([{ item: itemId, rate: 1 }], options);
    var ratio = 0;
    if (targetItemId === itemId) ratio = 1;
    else if (probe.rawInputs && probe.rawInputs[targetItemId] > EPS) ratio = probe.rawInputs[targetItemId];
    else {
      var node = null;
      probe.nodes.forEach(function (n) { if (n.item === targetItemId) node = n; });
      if (node && node.rate > EPS) ratio = node.rate;
    }
    if (!(ratio > EPS)) {
      return { ok: false, item: itemId, driven: true, targetItem: targetItemId,
               targetRate: targetRate, missing: [targetItemId],
               requiredRaw: Object.keys(probe.rawInputs || {}) };
    }
    var rate = targetRate / ratio;
    var result = calculate([{ item: itemId, rate: rate }], options);
    var requiredRaw = Object.keys(result.rawInputs || {}).filter(function (id) {
      return result.rawInputs[id] > EPS;
    });
    var supplies = {};
    requiredRaw.forEach(function (rawId) {
      supplies[rawId] = { supply: result.rawInputs[rawId], used: result.rawInputs[rawId],
                          harvested: false, perDeposit: 0 };
    });
    function transportFor(id, r) {
      var fluid = !!(items[id] && items[id].fluid);
      var cap = fluid ? pipeCap : beltCap;
      return { type: fluid ? 'pipe' : 'belt', mk: fluid ? pipeMk : beltMk,
               capacity: cap, linesNeeded: Math.max(1, Math.ceil(r / cap - 1e-9)) };
    }
    return { ok: true, item: itemId, rate: rate, driven: true,
             targetItem: targetItemId, targetRate: targetRate, ratio: ratio,
             limiting: targetItemId, limitingAll: [targetItemId],
             requiredRaw: requiredRaw, supplies: supplies, result: result,
             transportLimited: false, transportLimits: [],
             targetTransport: transportFor(targetItemId, targetRate),
             outputTransport: transportFor(itemId, rate) };
  }

  global.SAT_ENGINE = { calculate: calculate, calculateInverse: calculateInverse,
    calculateFromNode: calculateFromNode,
    extractionInfo: extractionInfo,
    BELT_CAPACITY: BELT_CAPACITY, PIPE_CAPACITY: PIPE_CAPACITY,
    POWER_EXPONENT: POWER_EXPONENT };
  if (typeof module !== 'undefined') module.exports = global.SAT_ENGINE;
})(typeof window !== 'undefined' ? window : globalThis);
