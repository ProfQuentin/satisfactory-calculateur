/* diagram.js — schéma SVG de production.
   Matières premières à gauche, produit(s) final(aux) vert(s) à droite,
   colonnes par profondeur de production, flèches à angles droits uniquement
   (les arêtes longues / de recyclage passent par un couloir au-dessus ou
   en dessous, jamais à travers les boîtes), débits sur les flèches sans
   chevauchement avec les boîtes ni entre eux, zoom / pan / ajuster à l'écran,
   icônes dans les boîtes.
   Entrée : result = {nodes, edges, totalPowerMW, rawInputs}
   node = {item|itemId, rate, machines, machine|machineId, isRaw, isFinal, powerMW}
   edge = {from, to, rate}   (flux d'ingrédient from -> to)
   ctx  = {itemById(id), itemName(item), iconOf(item), fmt(n), t(key), machineNameOf(id)}
   ATTENTION : dans app.js, item.raw contient les DONNÉES d'origine de l'objet
   (un objet, toujours truthy) — ce n'est PAS un drapeau « matière première ».
   Seuls isRaw === true et category === 'raw' comptent. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var BOX_W = 248, BOX_H = 86, COL_GAP = 104, ROW_GAP = 38, PAD = 30;
  var TEXT_X = 64, TEXT_W = BOX_W - TEXT_X - 12; /* place du texte dans la boîte */

  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(n);
    return n;
  }
  function txt(parent, x, y, str, cls, anchor) {
    var n = el('text', { x: x, y: y, 'class': cls || '', 'text-anchor': anchor || 'start' }, parent);
    n.textContent = str;
    return n;
  }
  function initials(name) {
    return String(name || '?').split(/[\s-]+/).filter(Boolean).slice(0, 2)
      .map(function (w) { return w.charAt(0).toUpperCase(); }).join('') || '?';
  }
  function num(v) { var n = parseFloat(v); return isNaN(n) ? null : n; }

  /* Mesure de texte réelle (canvas) pour ne jamais déborder des boîtes. */
  var measureCtx = null;
  function textWidth(str, font) {
    try {
      if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
      measureCtx.font = font;
      return measureCtx.measureText(str).width;
    } catch (e) {
      return String(str).length * 7;
    }
  }
  /* Découpe un nom en 2 lignes max tenant dans TEXT_W ; réduit la police si besoin. */
  function wrapName(name) {
    var font = '700 14px system-ui, sans-serif';
    if (textWidth(name, font) <= TEXT_W) return { lines: [name], size: 14 };
    var words = String(name).split(/\s+/), lines = [''], li = 0;
    words.forEach(function (w) {
      var trial = lines[li] ? lines[li] + ' ' + w : w;
      if (textWidth(trial, font) <= TEXT_W || !lines[li]) lines[li] = trial;
      else if (li === 0) { li = 1; lines[1] = w; }
      else lines[1] += ' ' + w;
    });
    var widest = Math.max.apply(null, lines.map(function (l) { return textWidth(l, font); }));
    var size = widest > TEXT_W ? Math.max(10.5, 14 * TEXT_W / widest) : 14;
    return { lines: lines, size: size };
  }
  /* Police réduite si une ligne secondaire dépasse la boîte. */
  function fitSize(str, base, weight) {
    var w = textWidth(str, weight + ' ' + base + 'px system-ui, sans-serif');
    return w > TEXT_W ? Math.max(8.5, base * TEXT_W / w) : base;
  }


  /* Nombre EXACT de machines en premier, comme Satisfactory Modeler
     (préférence de Quentin) : « 0,38 × Foreuse Mk.3 ». Quand le nombre à
     construire (arrondi supérieur) diffère, on l'ajoute entre parenthèses
     pour faire le lien avec le panneau boost (« 1 machine à construire,
     utilisation 38 % ») : « 0,38 × Foreuse Mk.3 (1 à construire) ».
     Nombre entier plein : aucune parenthèse parasite. */
  function machineLabel(n, ctx) {
    if (!n || n.machines == null || !(n.machines > 0)) return '';
    var built = n.machinesRounded != null && n.machinesRounded > 0
      ? Math.ceil(n.machinesRounded - 1e-9)
      : Math.ceil(n.machines - 1e-9);
    if (!(built > 0)) built = 1;
    var buildTxt = Math.abs(built - n.machines) > 0.005
      ? ' (' + ctx.t('machinesToBuildShort', { n: ctx.fmt(built, 0) }) + ')'
      : '';
    if (n.machineName)
      return ctx.fmt(n.machines) + ' × ' + n.machineName + buildTxt;
    return ctx.t('machinesCount', { n: ctx.fmt(n.machines) }) + buildTxt;
  }

  function normalize(result, ctx) {
    /* Schéma (demande Quentin 27/12) : pas de boîtier bleu « surplus »
       ni de flèche vers le vide ; les rejets sont listés en note sous le
       schéma. Le Détail, lui, garde les nœuds surplus (normalize sans
       cette option). */
    var hideSurplus = !!(ctx && ctx.hideSurplusNodes);
    var rawNodes = (result && result.nodes) || [];
    var rawEdges = (result && result.edges) || [];
    var nodes = [], byKey = {};
    rawNodes.forEach(function (rn, i) {
      if (!rn) return;
      var itemId = rn.itemId || rn.item || rn.id;
      var key = String(rn.key || rn.nodeId || itemId || ('n' + i));
      if (byKey[key]) key = key + '#' + i;
      var item = ctx.itemById(itemId) || null;
      var node = {
        key: key, itemId: itemId, item: item,
        name: ctx.itemName(item, rn.name || itemId),
        rate: num(rn.rate != null ? rn.rate : rn.outputRate != null ? rn.outputRate : rn.amount),
        machines: num(rn.machines != null ? rn.machines : rn.machineCount != null ? rn.machineCount : rn.count),
        machinesRounded: num(rn.machinesRounded),
        clockPercent: num(rn.clockPercent), clockCustom: rn.clockCustom === true,
        powerShards: num(rn.powerShards),
        surplus: num(rn.surplus),
        recipeName: rn.recipeName || '',
        machineName: rn.machineName || (ctx.machineNameOf ? ctx.machineNameOf(rn.machine || rn.machineId) : rn.machine || rn.machineId) || '',
        /* isRaw strict : item.raw est l'objet de données d'origine, pas un drapeau. */
        isRaw: rn.isRaw === true || !!(item && (item.isRaw === true || item.category === 'raw')),
        isFinal: rn.isFinal === true || rn.final === true,
        power: num(rn.powerMW != null ? rn.powerMW : rn.power),
        /* Sous-produits éjectés par cette machine (moteur) : affichés sur
           le bloc, avec flèches pointillées vers le consommateur ou le surplus. */
        byproducts: (Array.isArray(rn.byproducts) ? rn.byproducts : [])
          .filter(function (b) { return b && (b.item || b.itemId) && num(b.rate) > 0.0005; })
          .map(function (b) {
            var bid = b.item || b.itemId;
            return { itemId: bid, name: ctx.itemName(ctx.itemById(bid), bid),
              rate: num(b.rate), consumed: num(b.consumed) || 0,
              surplus: num(b.surplus) || 0 };
          }),
        depth: 0, row: i, x: 0, y: 0, h: BOX_H
      };
      node.h = BOX_H + (node.byproducts.length ? 22 * Math.min(node.byproducts.length, 2) : 0);
      /* Bloc qui ne fait que recevoir un surplus (débit propre nul) :
         c'est une sortie à évacuer, pas une matière première. */
      node.isSurplusOnly = !(node.rate > 0.0005) && node.surplus > 0.0005 && !node.isFinal;
      if (node.isSurplusOnly) node.isRaw = false;
      nodes.push(node); byKey[node.key] = node;
      if (itemId && !byKey[itemId]) byKey[itemId] = node;
    });
    var edges = [], seenEdge = {};
    rawEdges.forEach(function (re) {
      if (!re) return;
      var from = byKey[re.from || re.source || re.fromId];
      var to = byKey[re.to || re.target || re.toId];
      if (!from || !to || from === to) return;
      if (hideSurplus && (from.isSurplusOnly || to.isSurplusOnly)) return;
      var rate = num(re.rate != null ? re.rate : re.amount);
      var itemId = re.itemId || re.item || from.itemId;
      var kind = re.kind === 'byproduct' ? 'byproduct' : 'ingredient';
      var k = kind + '|' + from.key + '|' + to.key + '|' + itemId;
      if (seenEdge[k]) { seenEdge[k].rate = (seenEdge[k].rate || 0) + (rate || 0); return; }
      var itemName = ctx.itemName(ctx.itemById(itemId), itemId);
      var e = {
        from: from, to: to, itemId: itemId, rate: rate, kind: kind,
        label: kind === 'byproduct'
          ? itemName + ' +' + ctx.fmt(rate) + ' ' + ctx.t('perMin')
          : ctx.fmt(rate) + ' ' + ctx.t('perMin'),
        itemName: itemName
      };
      seenEdge[k] = e; edges.push(e);
    });
    /* Flèches surplus : la part de sous-produit non réutilisée part vers le
       bloc de l'objet (sortie étiquetée surplus, à évacuer sinon blocage). */
    nodes.forEach(function (n) {
      n.byproducts.forEach(function (b) {
        if (hideSurplus) return; /* rejets en note sous le schéma, pas en flèche */
        if (!(b.surplus > 0.0005)) return;
        var target = byKey[b.itemId];
        if (!target || target === n) return;
        edges.push({ from: n, to: target, itemId: b.itemId, rate: b.surplus,
          kind: 'byproduct-surplus',
          label: '+' + ctx.fmt(b.surplus) + ' ' + ctx.t('perMin') + ' · ' + ctx.t('surplusShort'),
          itemName: b.name });
      });
    });
    if (hideSurplus) nodes = nodes.filter(function (n) { return !n.isSurplusOnly; });
    var incoming = {}, outgoing = {};
    nodes.forEach(function (n) { incoming[n.key] = []; outgoing[n.key] = []; });
    edges.forEach(function (e) { incoming[e.to.key].push(e); outgoing[e.from.key].push(e); });

    /* Profondeur = plus long chemin depuis une source. DFS qui ignore les
       arêtes retour (recyclage) pour ne pas gonfler les colonnes en boucle. */
    nodes.forEach(function (n) { n.depth = n.isRaw ? 0 : -1; });
    function visit(node, stack) {
      stack[node.key] = true;
      outgoing[node.key].forEach(function (e) {
        if (e.kind !== 'ingredient') return; /* les sous-produits ne placent pas les colonnes */
        var to = e.to;
        if (stack[to.key] || to.isRaw) return;
        if (to.depth < node.depth + 1) {
          to.depth = node.depth + 1;
          visit(to, stack);
        }
      });
      delete stack[node.key];
    }
    nodes.filter(function (n) {
        return n.isRaw || !incoming[n.key].some(function (e) { return e.kind === 'ingredient'; });
      })
      .forEach(function (n) { if (n.depth < 0) n.depth = 0; visit(n, {}); });
    nodes.forEach(function (n) { if (n.depth < 0) { n.depth = 0; visit(n, {}); } });

    /* Produits finaux : marqués, sinon puits non bruts. Les finaux qui sont
       aussi ingrédient d'un autre plan gardent leur colonne naturelle. */
    var finals = nodes.filter(function (n) { return n.isFinal; });
    function hasIngredientOut(n) {
      return outgoing[n.key].some(function (e) { return e.kind === 'ingredient'; });
    }
    if (!finals.length) finals = nodes.filter(function (n) {
      return !n.isRaw && !n.isSurplusOnly && !hasIngredientOut(n);
    });
    finals.forEach(function (n) { n.isFinal = true; });
    var maxDepth = nodes.reduce(function (m, n) { return Math.max(m, n.depth); }, 0);
    finals.forEach(function (n) { if (!hasIngredientOut(n)) n.depth = maxDepth; });
    nodes.forEach(function (n) { if (n.isRaw) n.depth = 0; });
    /* Sortie surplus : juste après son producteur, à droite, bien visible. */
    nodes.forEach(function (n) {
      if (!n.isSurplusOnly) return;
      var producers = incoming[n.key].filter(function (e) { return e.kind !== 'ingredient'; });
      if (producers.length)
        n.depth = Math.max.apply(null, producers.map(function (e) { return e.from.depth; })) + 1;
    });

    /* Compression en colonnes consécutives (pas de colonne vide). */
    var depths = [];
    nodes.forEach(function (n) { if (depths.indexOf(n.depth) < 0) depths.push(n.depth); });
    depths.sort(function (a, b) { return a - b; });
    var colOf = {};
    depths.forEach(function (d, i) { colOf[d] = i; });
    nodes.forEach(function (n) { n.depth = colOf[n.depth]; });
    maxDepth = depths.length - 1;

    return { nodes: nodes, edges: edges, incoming: incoming, outgoing: outgoing, maxDepth: maxDepth };
  }

  function layout(g) {
    var cols = [];
    g.nodes.forEach(function (n) { (cols[n.depth] = cols[n.depth] || []).push(n); });
    cols.forEach(function (col) {
      if (col) col.forEach(function (n, i) { n.row = i; });
    });
    /* Tri barycentrique pour limiter les croisements : plusieurs passes
       aller-retour, on garde l'ordre qui croise le moins entre colonnes
       voisines (les grosses usines y gagnent beaucoup). */
    function crossingScore() {
      var score = 0;
      for (var d = 0; d < g.maxDepth; d++) {
        var list = g.edges.filter(function (e) {
          return e.kind === 'ingredient' && e.from.depth === d && e.to.depth === d + 1;
        });
        for (var i = 0; i < list.length; i++)
          for (var j = i + 1; j < list.length; j++) {
            var df = list[i].from.row - list[j].from.row;
            var dt = list[i].to.row - list[j].to.row;
            if (df * dt < 0) score++;
          }
      }
      return score;
    }
    var bestScore = Infinity, bestOrder = null;
    for (var pass = 0; pass < 10; pass++) {
      var order = cols.map(function (_, d) { return d; });
      if (pass % 2) order.reverse();
      order.forEach(function (d) {
        var col = cols[d];
        if (!col) return;
        var useIncoming = pass % 2 === 0;
        col.sort(function (a, b) {
          var ka = bary(a, g, useIncoming), kb = bary(b, g, useIncoming);
          if (Math.abs(ka - kb) > 0.001) return ka - kb;
          return String(a.name).localeCompare(String(b.name));
        });
        col.forEach(function (n, i) { n.row = i; });
      });
      var score = crossingScore();
      if (score < bestScore) {
        bestScore = score;
        bestOrder = cols.map(function (col) { return col ? col.slice() : col; });
      }
    }
    if (bestOrder) {
      cols = bestOrder;
      cols.forEach(function (col) {
        if (col) col.forEach(function (n, i) { n.row = i; });
      });
    }
    /* Couloirs pour les arêtes non adjacentes (longues, retour, même
       colonne) : chaque arête a SA voie horizontale, jamais partagée.
       Haut ou bas selon la position des blocs (une arête entre blocs du
       haut passe par le haut, sans traverser toute l'usine) ; les arêtes
       courtes prennent les voies proches des boîtes. */
    var longEdges = g.edges.filter(function (e) { return e.to.depth - e.from.depth !== 1; });
    function rowFrac(n) {
      var col = cols[n.depth];
      return col && col.length > 1 ? n.row / (col.length - 1) : 0.5;
    }
    longEdges.forEach(function (e, i) {
      var avg = (rowFrac(e.from) + rowFrac(e.to)) / 2;
      e.channel = avg < 0.42 ? 'top' : avg > 0.58 ? 'bottom' : (i % 2 === 0 ? 'bottom' : 'top');
    });
    ['top', 'bottom'].forEach(function (side) {
      longEdges.filter(function (e) { return e.channel === side; })
        .sort(function (a, b) {
          return Math.abs(a.to.depth - a.from.depth) - Math.abs(b.to.depth - b.from.depth);
        })
        .forEach(function (e, i) { e.channelLane = i; });
    });
    var topLanes = longEdges.filter(function (e) { return e.channel === 'top'; }).length;
    var bottomLanes = longEdges.length - topLanes;
    var topPad = PAD + topLanes * 20;
    var bottomPad = PAD + bottomLanes * 20;

    /* Largeur de chaque couloir entre colonnes, adaptée au nombre de
       segments verticaux qui doivent y passer (flèches adjacentes +
       montées/descentes des arêtes longues) : chaque segment a sa voie,
       espacée d'au moins ~12 px, au lieu de se superposer. */
    var gapVerticals = [];
    g.edges.forEach(function (e) {
      if (e.to.depth - e.from.depth === 1) {
        gapVerticals[e.from.depth] = (gapVerticals[e.from.depth] || 0) + 1;
      } else {
        if (e.from.depth < g.maxDepth)
          gapVerticals[e.from.depth] = (gapVerticals[e.from.depth] || 0) + 1;
        if (e.to.depth > 0)
          gapVerticals[e.to.depth - 1] = (gapVerticals[e.to.depth - 1] || 0) + 1;
      }
    });
    var gapW = [], colX = [PAD];
    for (var gd = 0; gd < g.maxDepth; gd++) {
      var nv = gapVerticals[gd] || 0;
      gapW[gd] = Math.max(COL_GAP, Math.min(330, 36 + nv * 11));
      colX[gd + 1] = colX[gd] + BOX_W + gapW[gd];
    }
    g.colX = colX; g.gapW = gapW; g.topPad = topPad;

    function colHeight(col) {
      if (!col || !col.length) return 0;
      return col.reduce(function (sum, n) { return sum + (n.h || BOX_H); }, 0)
        + (col.length - 1) * ROW_GAP;
    }
    var contentH = cols.reduce(function (m, c) { return Math.max(m, colHeight(c)); }, BOX_H);
    g.contentBottom = topPad + contentH;
    var height = topPad + contentH + bottomPad;
    cols.forEach(function (col, d) {
      if (!col) return;
      var y0 = topPad + (contentH - colHeight(col)) / 2;
      var y = y0;
      col.forEach(function (n) {
        n.x = colX[d]; n.y = y;
        y += (n.h || BOX_H) + ROW_GAP;
        n.autoX = n.x; n.autoY = n.y; n.custom = false;
      });
    });
    var width = colX[g.maxDepth] + BOX_W + PAD;
    return { width: width, height: height, topPad: topPad, bottomPad: bottomPad };
  }
  function bary(node, g, useIncoming) {
    var list = ((useIncoming ? g.incoming[node.key] : g.outgoing[node.key]) || [])
      .filter(function (e) { return e.kind === 'ingredient'; });
    if (!list.length) return node.row || 0;
    var sum = 0, c = 0;
    list.forEach(function (e) {
      var other = useIncoming ? e.from : e.to;
      if (other.row != null) { sum += other.row; c++; }
    });
    return c ? sum / c : (node.row || 0);
  }

  /* ================= Export PNG « plan d'architecte » (blueprint) =================
     Fond bleu, grille + petites croix, traits blancs, cartouche titre,
     coût de construction et adresse du site. Le site garde son thème ;
     seul l'export change de style. */
  var SITE_ADDRESS = 'satisfactory-calculateur.pages.dev';
  function slugify(str) {
    return String(str || '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'plan';
  }
  function exportFilename(plans, suffix) {
    var parts = (plans || []).filter(function (p) { return p && p.name; }).map(function (p) {
      var rate = p.rate != null ? '-' + String(parseFloat((Math.round(p.rate * 10000) / 10000).toFixed(4))).replace('.', '-') + '-min' : '';
      return slugify(p.name) + rate;
    });
    var base = 'satisfactory-' + (parts.length ? parts.join('-et-') : 'schema');
    if (base.length > 90) base = base.slice(0, 90).replace(/-+$/, '');
    return base + (suffix ? '-' + suffix : '') + '.png';
  }
  /* Échelle nette (x2) plafonnée pour les gros schémas et Safari iOS. */
  function exportScale(w, h) {
    var MAX_DIM = 8192, MAX_PIXELS = 16000000;
    var s = Math.min(2, MAX_DIM / Math.max(w, h), Math.sqrt(MAX_PIXELS / (w * h)));
    return Math.max(0.25, s);
  }
  function escXml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  /* Sérialise un nœud SVG du DOM (marche aussi sur le mini-DOM des tests).
     iconData : { hrefOrigine: dataURI | null } — null = icône retirée. */
  function serializeSvgNode(node, iconData) {
    if (!node || !node.tagName) return '';
    var tag = String(node.tagName).toLowerCase();
    var attrs = node.attrs || {};
    if (!node.attrs && node.attributes) {
      attrs = {};
      for (var i = 0; i < node.attributes.length; i++)
        attrs[node.attributes[i].name] = node.attributes[i].value;
    }
    if (tag === 'image' && iconData && Object.prototype.hasOwnProperty.call(iconData, attrs.href)) {
      if (!iconData[attrs.href]) return '';
      attrs = Object.assign({}, attrs, { href: iconData[attrs.href] });
    }
    var out = '<' + tag;
    Object.keys(attrs).forEach(function (k) {
      if (attrs[k] == null) return;
      out += ' ' + k + '="' + escXml(attrs[k]) + '"';
    });
    var children = node.children || node.childNodes || [];
    var inner = '';
    if (tag === 'title' || tag === 'text') inner = escXml(node.textContent || '');
    else for (var j = 0; j < children.length; j++) inner += serializeSvgNode(children[j], iconData);
    return out + '>' + inner + '</' + tag + '>';
  }
  function wrapLines(text, font, maxW) {
    var words = String(text || '').split(/\s+/).filter(Boolean), lines = [], cur = '';
    words.forEach(function (w) {
      var trial = cur ? cur + ' ' + w : w;
      if (textWidth(trial, font) <= maxW || !cur) cur = trial;
      else { lines.push(cur); cur = w; }
    });
    if (cur) lines.push(cur);
    return lines.length ? lines : [''];
  }
  var BLUEPRINT_CSS = [
    'text { font-family: "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif; }',
    '.diagram-edge { fill: none; stroke: #ffffff; stroke-width: 2; opacity: .92; }',
    '.diagram-arrowhead { fill: #ffffff; }',
    '.diagram-label rect { fill: #1d4e89; stroke: rgba(255,255,255,.85); stroke-width: 1; }',
    '.diagram-label text { fill: #ffffff; font-size: 11.5px; font-weight: 700; }',
    '.diagram-label-leader { fill: none; stroke: rgba(255,255,255,.7); stroke-width: 1; stroke-dasharray: 3 3; }',
    '.diagram-node rect { fill: rgba(255,255,255,.09); stroke: #ffffff; stroke-width: 1.8; }',
    '.diagram-node.is-raw rect { fill: rgba(255,255,255,.05); stroke: rgba(255,255,255,.85); stroke-dasharray: 6 4; }',
    '.diagram-node.is-final rect { fill: rgba(140,255,170,.16); stroke: #c9ffd6; stroke-width: 2.8; stroke-dasharray: none; }',
    '.diagram-node-name { fill: #ffffff; font-size: 14px; font-weight: 700; }',
    '.diagram-node-sub { fill: rgba(255,255,255,.88); font-size: 12px; }',
    '.diagram-node-power { fill: #ffe9a8; font-size: 11.5px; font-weight: 600; }',
    '.diagram-initials-bg { fill: rgba(255,255,255,.9); }',
    '.diagram-initials { fill: #173f73; font-size: 13px; font-weight: 800; }',
    '.diagram-clock-badge rect { fill: rgba(255,233,168,.22); stroke: #ffe9a8; stroke-width: 1.2; }',
    '.diagram-clock-badge text { fill: #ffe9a8; font-size: 11px; font-weight: 800; }',
    '.diagram-clock-badge.is-custom rect { fill: #fa9549; stroke: #fa9549; }',
    '.diagram-clock-badge.is-custom text { fill: #173f73; }',
    '.diagram-edge.is-byproduct, .diagram-edge.is-byproduct-surplus { stroke: #7fe7f2; stroke-dasharray: 7 5; }',
    '.diagram-arrowhead-by { fill: #7fe7f2; }',
    '.diagram-label.is-byproduct rect, .diagram-label.is-byproduct-surplus rect { fill: #14586b; stroke: #7fe7f2; }',
    '.diagram-node.is-surplus rect { fill: rgba(127,231,242,.13); stroke: #7fe7f2; stroke-dasharray: 7 4; }',
    '.diagram-node-byproduct { fill: #7fe7f2; font-size: 11.5px; font-weight: 700; }'
  ].join('\n');
  /* Construit le SVG blueprint complet (chaîne). o = { worldInner, bounds,
     titleLines, subtitle, planLabel, dateLabel, costTitle, costItems
     [{name, amountText, icon}], costNotes, siteAddress } */
  function blueprintSvg(o) {
    var PADX = 44;
    var width = Math.max(780, Math.ceil(o.bounds.width) + PADX * 2);
    var innerW = width - PADX * 2;
    var logoSize = o.logo ? 104 : 0;
    var titleLines = [];
    (o.titleLines || []).forEach(function (line) {
      wrapLines(line, '700 27px system-ui, sans-serif', innerW - 36 - (logoSize ? logoSize + 18 : 0))
        .forEach(function (l) { titleLines.push(l); });
    });
    if (!titleLines.length) titleLines = ['Satisfactory'];
    var headerH = Math.max(40 + titleLines.length * 34 + (o.subtitle ? 30 : 8), logoSize ? logoSize + 24 : 0);
    var diagramY = 28 + headerH + 26;
    var diagramH = Math.ceil(o.bounds.height);
    /* Cartouche coût de construction : d'abord les machines à construire,
       puis les matériaux à prévoir, en puces icône + quantité par rangées.
       Sans le récap machines, les matériaux semblent sortir de nulle part
       (une seule foreuse Mk.3 = superordinateurs, cadres fusionnés…). */
    function chipRowsOf(list) {
      var rows = [], row = [], rowW = 0;
      (list || []).forEach(function (it) {
        var label = '× ' + it.amountText + '  ' + it.name;
        var w = Math.ceil(textWidth(label, '600 15px system-ui, sans-serif')) + 56;
        if (row.length && rowW + 10 + w > innerW) { rows.push(row); row = []; rowW = 0; }
        var chip = { label: label, icon: it.icon || null, w: w, x: rowW ? rowW + 10 : 0 };
        row.push(chip); rowW = chip.x + w;
      });
      if (row.length) rows.push(row);
      return rows;
    }
    var machineRows = chipRowsOf(o.machineItems);
    var chipRows = chipRowsOf(o.costItems);
    var noteLines = [];
    (o.costNotes || []).forEach(function (note) {
      wrapLines(note, '13px system-ui, sans-serif', innerW - 8)
        .forEach(function (l) { noteLines.push(l); });
    });
    var costH = (chipRows.length || machineRows.length)
      ? 44 + (machineRows.length ? 30 + machineRows.length * 48 + 30 : 0)
        + chipRows.length * 48 + noteLines.length * 19 + 14 : 0;
    var costY = diagramY + diagramH + 22;
    var footerY = costY + costH + 18;
    var height = footerY + 46;
    var dx = PADX + Math.max(0, (innerW - o.bounds.width) / 2) - o.bounds.x;
    var dy = diagramY - o.bounds.y;

    var s = '';
    s += '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height +
      '" viewBox="0 0 ' + width + ' ' + height + '">';
    s += '<defs>'
      + '<linearGradient id="bp-bg" x1="0" y1="0" x2="1" y2="1">'
      + '<stop offset="0" stop-color="#27619f"/><stop offset="1" stop-color="#173f73"/></linearGradient>'
      + '<pattern id="bp-grid" width="28" height="28" patternUnits="userSpaceOnUse">'
      + '<path d="M28,0 H0 V28" fill="none" stroke="rgba(255,255,255,.13)" stroke-width="1"/>'
      + '<path d="M14,9 V19 M9,14 H19" stroke="rgba(255,255,255,.28)" stroke-width="1"/></pattern>'
      + '<pattern id="bp-grid-major" width="140" height="140" patternUnits="userSpaceOnUse">'
      + '<path d="M140,0 H0 V140" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1"/></pattern>'
      + '<marker id="dg-arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">'
      + '<path d="M0,0 L10,5 L0,10 z" class="diagram-arrowhead"/></marker>'
      + '<marker id="dg-arrow-by" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">'
      + '<path d="M0,0 L10,5 L0,10 z" class="diagram-arrowhead-by"/></marker>'
      + '</defs>';
    s += '<style>' + BLUEPRINT_CSS + '</style>';
    s += '<rect x="0" y="0" width="' + width + '" height="' + height + '" fill="url(#bp-bg)"/>';
    s += '<rect x="0" y="0" width="' + width + '" height="' + height + '" fill="url(#bp-grid)"/>';
    s += '<rect x="0" y="0" width="' + width + '" height="' + height + '" fill="url(#bp-grid-major)"/>';
    /* Cadre fin + coins marqués, esprit plan d'architecte. */
    s += '<rect x="14" y="14" width="' + (width - 28) + '" height="' + (height - 28) +
      '" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="2"/>';
    [[14, 14, 1, 1], [width - 14, 14, -1, 1], [14, height - 14, 1, -1], [width - 14, height - 14, -1, -1]]
      .forEach(function (c) {
        s += '<path d="M' + (c[0] + 34 * c[2]) + ',' + c[1] + ' H' + c[0] + ' V' + (c[1] + 34 * c[3]) +
          '" fill="none" stroke="#ffffff" stroke-width="5"/>';
      });
    /* Cartouche titre. */
    s += '<rect x="28" y="28" width="' + (width - 56) + '" height="' + headerH +
      '" fill="rgba(10,35,70,.35)" stroke="#ffffff" stroke-width="2"/>';
    s += '<rect x="28" y="28" width="8" height="' + headerH + '" fill="#fa9549"/>';
    s += '<text x="54" y="58" fill="rgba(255,255,255,.75)" font-size="13" font-weight="700" letter-spacing="4">' +
      escXml(o.planLabel || 'PLAN') + '</text>';
    if (o.dateLabel)
      s += '<text x="' + (width - 54 - (logoSize ? logoSize + 16 : 0)) + '" y="58" text-anchor="end" fill="rgba(255,255,255,.75)" font-size="13">' +
        escXml(o.dateLabel) + '</text>';
    if (o.logo) {
      var logoX = width - 28 - 12 - logoSize, logoY = 28 + (headerH - logoSize) / 2;
      s += '<rect x="' + (logoX - 3) + '" y="' + (logoY - 3) + '" width="' + (logoSize + 6) +
        '" height="' + (logoSize + 6) + '" rx="14" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="2"/>';
      s += '<image x="' + logoX + '" y="' + logoY + '" width="' + logoSize + '" height="' + logoSize +
        '" href="' + escXml(o.logo) + '" preserveAspectRatio="xMidYMid slice"/>';
    }
    titleLines.forEach(function (line, i) {
      s += '<text x="54" y="' + (94 + i * 34) + '" fill="#ffffff" font-size="27" font-weight="700">' +
        escXml(line) + '</text>';
    });
    if (o.subtitle)
      s += '<text x="54" y="' + (94 + titleLines.length * 34) + '" fill="#ffe9a8" font-size="17" font-weight="600">' +
        escXml(o.subtitle) + '</text>';
    /* Schéma. */
    s += '<g transform="translate(' + dx + ',' + dy + ')">' + (o.worldInner || '') + '</g>';
    /* Coût de construction : machines à construire, puis matériaux. */
    if (chipRows.length || machineRows.length) {
      s += '<rect x="28" y="' + costY + '" width="' + (width - 56) + '" height="' + costH +
        '" fill="rgba(10,35,70,.35)" stroke="rgba(255,255,255,.85)" stroke-width="1.6"/>';
      s += '<text x="54" y="' + (costY + 32) + '" fill="#ffffff" font-size="18" font-weight="700" letter-spacing="1">' +
        escXml(o.costTitle || '') + '</text>';
      var cy = costY + 46;
      function drawChipRows(rows, accent) {
        rows.forEach(function (r) {
          r.forEach(function (chip) {
            var x = PADX + chip.x;
            s += '<rect x="' + x + '" y="' + cy + '" width="' + chip.w + '" height="38" rx="6" ' +
              'fill="rgba(255,255,255,.10)" stroke="' + (accent ? '#fa9549' : 'rgba(255,255,255,.8)') + '" stroke-width="1.2"/>';
            if (chip.icon)
              s += '<image x="' + (x + 7) + '" y="' + (cy + 5) + '" width="28" height="28" href="' +
                escXml(chip.icon) + '" preserveAspectRatio="xMidYMid meet"/>';
            s += '<text x="' + (x + 42) + '" y="' + (cy + 25) + '" fill="#ffffff" font-size="15" font-weight="600">' +
              escXml(chip.label) + '</text>';
          });
          cy += 48;
        });
      }
      if (machineRows.length) {
        s += '<text x="54" y="' + (cy + 16) + '" fill="#ffd9ae" font-size="14" font-weight="700" letter-spacing="1">' +
          escXml(o.machinesTitle || '') + '</text>';
        cy += 30;
        drawChipRows(machineRows, true);
        s += '<text x="54" y="' + (cy + 16) + '" fill="#ffd9ae" font-size="14" font-weight="700" letter-spacing="1">' +
          escXml(o.materialsTitle || '') + '</text>';
        cy += 30;
      }
      drawChipRows(chipRows, false);
      noteLines.forEach(function (line, i) {
        s += '<text x="54" y="' + (cy + 16 + i * 19) +
          '" fill="rgba(255,255,255,.78)" font-size="13">' + escXml(line) + '</text>';
      });
    }
    /* Pied de page : adresse du site. */
    s += '<line x1="28" y1="' + footerY + '" x2="' + (width - 28) + '" y2="' + footerY +
      '" stroke="rgba(255,255,255,.6)" stroke-width="1"/>';
    s += '<text x="' + (width / 2) + '" y="' + (footerY + 30) + '" text-anchor="middle" ' +
      'fill="#ffffff" font-size="16" font-weight="700" letter-spacing="1">' +
      escXml(o.siteAddress || SITE_ADDRESS) + '</text>';
    s += '</svg>';
    return { svg: s, width: width, height: height };
  }


  /* Fiche d'informations (photo 2 de l'export) : même esprit blueprint,
     sections en deux colonnes équilibrées, aucune hauteur devinée —
     chaque rangée est mesurée avant d'être dessinée, donc pas de
     chevauchement même sur les grosses usines.
     o = { titleLines, subtitle, planLabel, dateLabel, logo,
           sections: [{title, accent, items:[{name, detail, icon}]}],
           notes: [..], siteAddress } */
  function infoSvg(o) {
    var width = 1600, PADX = 44, innerW = width - PADX * 2;
    var colGap = 28, colW = (innerW - colGap) / 2;
    var logoSize = o.logo ? 104 : 0;
    var titleLines = [];
    (o.titleLines || []).forEach(function (line) {
      wrapLines(line, '700 27px system-ui, sans-serif', innerW - 36 - (logoSize ? logoSize + 18 : 0))
        .forEach(function (l) { titleLines.push(l); });
    });
    if (!titleLines.length) titleLines = ['Satisfactory'];
    var headerH = Math.max(40 + titleLines.length * 34 + (o.subtitle ? 30 : 8), logoSize ? logoSize + 24 : 0);
    var topY = 28 + headerH + 26;
    /* Mesure des sections. */
    var sections = (o.sections || []).filter(function (sec) {
      return sec && sec.items && sec.items.length;
    }).map(function (sec) {
      var rows = sec.items.map(function (it) {
        var text = it.detail ? it.name + ' — ' + it.detail : it.name;
        var lines = wrapLines(text, '600 16px system-ui, sans-serif', colW - 78);
        return { icon: it.icon || null, lines: lines, h: Math.max(42, lines.length * 21 + 14) };
      });
      var h = 48 + rows.reduce(function (sum, r) { return sum + r.h; }, 0) + 12;
      return { title: sec.title || '', accent: sec.accent || '#fa9549', rows: rows, h: h };
    });
    var cols = [[], []], colH = [0, 0];
    sections.forEach(function (sec) {
      var c = colH[0] <= colH[1] ? 0 : 1;
      sec.x = PADX + c * (colW + colGap);
      sec.y = topY + colH[c];
      cols[c].push(sec);
      colH[c] += sec.h + 20;
    });
    var bodyH = Math.max(colH[0], colH[1], 60);
    var noteLines = [];
    (o.notes || []).forEach(function (note) {
      wrapLines(note, '13px system-ui, sans-serif', innerW - 8)
        .forEach(function (l) { noteLines.push(l); });
    });
    var notesY = topY + bodyH + (noteLines.length ? 6 : 0);
    var footerY = notesY + noteLines.length * 19 + 22;
    var height = footerY + 46;
    var s = '';
    s += '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height +
      '" viewBox="0 0 ' + width + ' ' + height + '">';
    s += '<defs>'
      + '<linearGradient id="bp-bg" x1="0" y1="0" x2="1" y2="1">'
      + '<stop offset="0" stop-color="#27619f"/><stop offset="1" stop-color="#173f73"/></linearGradient>'
      + '<pattern id="bp-grid" width="28" height="28" patternUnits="userSpaceOnUse">'
      + '<path d="M28,0 H0 V28" fill="none" stroke="rgba(255,255,255,.13)" stroke-width="1"/>'
      + '<path d="M14,9 V19 M9,14 H19" stroke="rgba(255,255,255,.28)" stroke-width="1"/></pattern>'
      + '<pattern id="bp-grid-major" width="140" height="140" patternUnits="userSpaceOnUse">'
      + '<path d="M140,0 H0 V140" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1"/></pattern>'
      + '</defs>';
    s += '<style>text { font-family: "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif; }</style>';
    s += '<rect x="0" y="0" width="' + width + '" height="' + height + '" fill="url(#bp-bg)"/>';
    s += '<rect x="0" y="0" width="' + width + '" height="' + height + '" fill="url(#bp-grid)"/>';
    s += '<rect x="0" y="0" width="' + width + '" height="' + height + '" fill="url(#bp-grid-major)"/>';
    s += '<rect x="14" y="14" width="' + (width - 28) + '" height="' + (height - 28) +
      '" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="2"/>';
    [[14, 14, 1, 1], [width - 14, 14, -1, 1], [14, height - 14, 1, -1], [width - 14, height - 14, -1, -1]]
      .forEach(function (c) {
        s += '<path d="M' + (c[0] + 34 * c[2]) + ',' + c[1] + ' H' + c[0] + ' V' + (c[1] + 34 * c[3]) +
          '" fill="none" stroke="#ffffff" stroke-width="5"/>';
      });
    s += '<rect x="28" y="28" width="' + (width - 56) + '" height="' + headerH +
      '" fill="rgba(10,35,70,.35)" stroke="#ffffff" stroke-width="2"/>';
    s += '<rect x="28" y="28" width="8" height="' + headerH + '" fill="#fa9549"/>';
    s += '<text x="54" y="58" fill="rgba(255,255,255,.75)" font-size="13" font-weight="700" letter-spacing="4">' +
      escXml(o.planLabel || 'INFOS') + '</text>';
    if (o.dateLabel)
      s += '<text x="' + (width - 54 - (logoSize ? logoSize + 16 : 0)) + '" y="58" text-anchor="end" fill="rgba(255,255,255,.75)" font-size="13">' +
        escXml(o.dateLabel) + '</text>';
    if (o.logo) {
      var logoX = width - 28 - 12 - logoSize, logoY = 28 + (headerH - logoSize) / 2;
      s += '<rect x="' + (logoX - 3) + '" y="' + (logoY - 3) + '" width="' + (logoSize + 6) +
        '" height="' + (logoSize + 6) + '" rx="14" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="2"/>';
      s += '<image x="' + logoX + '" y="' + logoY + '" width="' + logoSize + '" height="' + logoSize +
        '" href="' + escXml(o.logo) + '" preserveAspectRatio="xMidYMid slice"/>';
    }
    titleLines.forEach(function (line, i) {
      s += '<text x="54" y="' + (94 + i * 34) + '" fill="#ffffff" font-size="27" font-weight="700">' +
        escXml(line) + '</text>';
    });
    if (o.subtitle)
      s += '<text x="54" y="' + (94 + titleLines.length * 34) + '" fill="#ffe9a8" font-size="17" font-weight="600">' +
        escXml(o.subtitle) + '</text>';
    sections.forEach(function (sec) {
      s += '<rect x="' + sec.x + '" y="' + sec.y + '" width="' + colW + '" height="' + sec.h +
        '" fill="rgba(10,35,70,.35)" stroke="rgba(255,255,255,.85)" stroke-width="1.6"/>';
      s += '<rect x="' + sec.x + '" y="' + sec.y + '" width="8" height="' + sec.h +
        '" fill="' + sec.accent + '"/>';
      s += '<text x="' + (sec.x + 24) + '" y="' + (sec.y + 32) +
        '" fill="#ffffff" font-size="18" font-weight="700" letter-spacing="1">' +
        escXml(sec.title) + '</text>';
      var ry = sec.y + 48;
      sec.rows.forEach(function (row) {
        if (row.icon)
          s += '<image x="' + (sec.x + 18) + '" y="' + (ry + (row.h - 30) / 2) +
            '" width="30" height="30" href="' + escXml(row.icon) +
            '" preserveAspectRatio="xMidYMid meet"/>';
        var ty = ry + row.h / 2 - (row.lines.length - 1) * 10.5 + 5.5;
        row.lines.forEach(function (line, li) {
          s += '<text x="' + (sec.x + 58) + '" y="' + (ty + li * 21) +
            '" fill="#ffffff" font-size="16" font-weight="600">' + escXml(line) + '</text>';
        });
        ry += row.h;
      });
    });
    noteLines.forEach(function (line, i) {
      s += '<text x="54" y="' + (notesY + 16 + i * 19) +
        '" fill="rgba(255,255,255,.78)" font-size="13">' + escXml(line) + '</text>';
    });
    s += '<line x1="28" y1="' + footerY + '" x2="' + (width - 28) + '" y2="' + footerY +
      '" stroke="rgba(255,255,255,.6)" stroke-width="1"/>';
    s += '<text x="' + (width / 2) + '" y="' + (footerY + 30) + '" text-anchor="middle" ' +
      'fill="#ffffff" font-size="16" font-weight="700" letter-spacing="1">' +
      escXml(o.siteAddress || SITE_ADDRESS) + '</text>';
    s += '</svg>';
    return { svg: s, width: width, height: height };
  }

  function render(container, result, ctx) {
    /* Plein écran : le panneau boost, le toast et le message paysage vivent
       dans le conteneur, ils doivent survivre au re-rendu. */
    var restorePreserved = window.FullscreenView ? window.FullscreenView.preserve(container) : null;
    container.innerHTML = '';
    var g = normalize(result, Object.assign({}, ctx, { hideSurplusNodes: true }));
    if (!g.nodes.length) {
      var p = document.createElement('p');
      p.className = 'empty-state';
      p.textContent = ctx.t('pickItemHint');
      container.appendChild(p);
      if (restorePreserved) restorePreserved();
      return null;
    }
    var size = layout(g);
    /* Positions personnalisées (blocs déplacés à la main) : réappliquées
       aux nœuds toujours présents, les nouveaux gardent le layout auto. */
    var savedPos = (ctx && ctx.positions) || {};
    g.nodes.forEach(function (n) {
      var sp = savedPos[n.key];
      if (sp && isFinite(sp.x) && isFinite(sp.y)) { n.x = +sp.x; n.y = +sp.y; n.custom = true; }
    });
    function notifyPositions() {
      if (!ctx || typeof ctx.onPositionsChange !== 'function') return;
      var out = {};
      g.nodes.forEach(function (n) { if (n.custom) out[n.key] = { x: Math.round(n.x), y: Math.round(n.y) }; });
      ctx.onPositionsChange(out);
    }

    var toolbar = document.createElement('div');
    toolbar.className = 'diagram-toolbar';
    /* Aide du schéma : icône info discrète, bulle fermée par défaut
       (le gros texte permanent prenait toute la hauteur, demande Quentin). */
    var helpBtn = document.createElement('button');
    helpBtn.className = 'btn btn-small btn-ghost diagram-help-btn';
    helpBtn.type = 'button';
    helpBtn.innerHTML = '<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="8" r="0.6" fill="currentColor"/></svg>';
    helpBtn.title = ctx.t('diagramHelp');
    helpBtn.setAttribute('aria-label', ctx.t('diagramHelp'));
    helpBtn.setAttribute('aria-expanded', 'false');
    var helpBubble = document.createElement('p');
    helpBubble.className = 'diagram-help-bubble';
    helpBubble.textContent = ctx.t('diagramHint');
    helpBubble.hidden = true;
    helpBtn.addEventListener('click', function () {
      helpBubble.hidden = !helpBubble.hidden;
      helpBtn.setAttribute('aria-expanded', helpBubble.hidden ? 'false' : 'true');
    });
    toolbar.appendChild(helpBtn);
    /* Légende de lecture guidée en surimpression dans le cadre du schéma,
       jamais dans la barre d'outils : son apparition au survol décalait
       tout le schéma vers le bas (clignotement vu par Quentin sur PC). */
    var chainBarEl = document.createElement('div');
    chainBarEl.className = 'diagram-chain-bar';
    chainBarEl.style.display = 'none';
    var chainLegendEl = document.createElement('span');
    chainLegendEl.className = 'diagram-chain-legend';
    chainBarEl.appendChild(chainLegendEl);
    var chainResetEl = document.createElement('button');
    chainResetEl.className = 'btn btn-small btn-ghost diagram-chain-reset';
    chainResetEl.type = 'button';
    chainResetEl.textContent = ctx.t('chainHighlightReset');
    chainResetEl.addEventListener('click', function () { clearHighlight(); });
    chainResetEl.addEventListener('pointerdown', function (ev) { ev.stopPropagation(); });
    chainBarEl.appendChild(chainResetEl);
    var btns = document.createElement('span'); btns.className = 'diagram-btns';
    [['−', ctx.t('zoomOut'), 1 / 1.25], ['+', ctx.t('zoomIn'), 1.25]].forEach(function (b) {
      var btn = document.createElement('button');
      btn.className = 'btn btn-small btn-ghost'; btn.textContent = b[0]; btn.title = b[1]; btn.setAttribute('aria-label', b[1]);
      btn.addEventListener('click', function () { zoomBy(b[2]); });
      btns.appendChild(btn);
    });
    var fitBtn = document.createElement('button');
    fitBtn.className = 'btn btn-small'; fitBtn.textContent = ctx.t('fitScreen');
    fitBtn.addEventListener('click', fit);
    btns.appendChild(fitBtn);
    var resetBtn = document.createElement('button');
    resetBtn.className = 'btn btn-small btn-ghost'; resetBtn.textContent = ctx.t('resetLayout');
    resetBtn.addEventListener('click', function () {
      g.nodes.forEach(function (n) {
        n.x = n.autoX; n.y = n.autoY; n.custom = false;
        if (n.el) n.el.setAttribute('transform', 'translate(' + n.x + ',' + n.y + ')');
      });
      redrawEdges(); notifyPositions(); fit();
    });
    btns.appendChild(resetBtn);
    if (ctx && ctx.hasNodeBoosts && typeof ctx.onResetBoosts === 'function') {
      var resetBoostsBtn = document.createElement('button');
      resetBoostsBtn.className = 'btn btn-small btn-ghost';
      resetBoostsBtn.textContent = ctx.t('resetAllBoosts');
      resetBoostsBtn.addEventListener('click', function () { ctx.onResetBoosts(); });
      btns.appendChild(resetBoostsBtn);
    }
    if (ctx && typeof ctx.onSavePlan === 'function') {
      var saveBtn = document.createElement('button');
      saveBtn.className = 'btn btn-small diagram-save-plan';
      saveBtn.innerHTML = '<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/></svg>';
      var saveLabel = document.createElement('span'); saveLabel.textContent = ctx.t('saveThisPlan'); saveBtn.appendChild(saveLabel);
      saveBtn.addEventListener('click', function () { ctx.onSavePlan(saveBtn); });
      btns.appendChild(saveBtn);
    }
    var exportBtn = document.createElement('button');
    exportBtn.className = 'btn btn-small';
    exportBtn.innerHTML = '<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M4.5 17.5 10 12l3.5 3.5L17 12l2.5 2.5"/></svg>';
    var exportLabel = document.createElement('span'); exportLabel.textContent = ctx.t('exportImages'); exportBtn.appendChild(exportLabel);
    exportBtn.addEventListener('click', function () { exportPng(exportBtn); });
    btns.appendChild(exportBtn);
    if (ctx && typeof ctx.onShare === 'function') {
      var shareBtn = document.createElement('button');
      shareBtn.className = 'btn btn-small btn-ghost';
      shareBtn.innerHTML = '<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M10 14a4.2 4.2 0 0 0 6 0l3-3a4.24 4.24 0 1 0-6-6l-1.5 1.5"/><path d="M14 10a4.2 4.2 0 0 0-6 0l-3 3a4.24 4.24 0 1 0 6 6l1.5-1.5"/></svg>';
      var shareLabel = document.createElement('span'); shareLabel.textContent = ctx.t('sharePlan'); shareBtn.appendChild(shareLabel);
      shareBtn.addEventListener('click', function () { ctx.onShare(); });
      btns.appendChild(shareBtn);
    }
    if (window.FullscreenView) {
      var fsBtn = document.createElement('button');
      fsBtn.className = 'btn btn-small btn-ghost';
      var fsIcon = '<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
      var fsIconExit = '<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';
      var fsLabel = document.createElement('span');
      function syncFsBtn() {
        var on = window.FullscreenView.isActive(container);
        fsBtn.innerHTML = on ? fsIconExit : fsIcon;
        fsLabel.textContent = ctx.t(on ? 'exitFullscreen' : 'fullscreen');
        fsBtn.appendChild(fsLabel);
        fsBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      }
      syncFsBtn();
      fsBtn.addEventListener('click', function () {
        window.FullscreenView.toggle(container, {
          rotateText: ctx.t('rotatePhone'),
          onChange: function () {
            if (fsBtn.isConnected) syncFsBtn();
            /* Laisser le navigateur appliquer la nouvelle taille, puis ajuster. */
            requestAnimationFrame(function () { fit(); });
            setTimeout(fit, 180);
          },
          onResize: function () { fit(); }
        });
      });
      btns.appendChild(fsBtn);
    }
    toolbar.appendChild(btns);
    container.appendChild(toolbar);
    container.appendChild(helpBubble);

    var viewport = document.createElement('div');
    viewport.className = 'diagram-viewport';
    viewport.appendChild(chainBarEl);
    container.appendChild(viewport);
    /* Note des rejets sous le schéma (remplace les boîtiers bleus) :
       seulement s'il y a un surplus non réutilisé. */
    var rejects = [];
    if (result && Array.isArray(result.byproducts)) {
      result.byproducts.forEach(function (b) {
        if (b && (b.item || b.itemId) && num(b.surplus) > 0.0005)
          rejects.push({ itemId: b.item || b.itemId, rate: num(b.surplus) });
      });
    }
    if (!rejects.length) {
      var agg = {};
      g.nodes.forEach(function (n) {
        n.byproducts.forEach(function (b) {
          if (b.surplus > 0.0005) agg[b.itemId] = (agg[b.itemId] || 0) + b.surplus;
        });
      });
      rejects = Object.keys(agg).map(function (id) { return { itemId: id, rate: agg[id] }; });
    }
    if (rejects.length) {
      var note = document.createElement('div');
      note.className = 'diagram-rejects';
      var noteTitle = document.createElement('span');
      noteTitle.className = 'diagram-rejects-title';
      noteTitle.textContent = ctx.t('rejectsToDrain') + ' :';
      note.appendChild(noteTitle);
      rejects.sort(function (a, b) { return b.rate - a.rate; }).forEach(function (r) {
        var chip = document.createElement('span');
        chip.className = 'diagram-rejects-chip';
        var rIcon = ctx.iconOf(ctx.itemById(r.itemId));
        if (rIcon) {
          var rImg = document.createElement('img');
          rImg.src = rIcon; rImg.alt = ''; rImg.className = 'icon-sm-img';
          chip.appendChild(rImg);
        }
        var rTxt = document.createElement('span');
        rTxt.textContent = ctx.itemName(ctx.itemById(r.itemId), r.itemId) + ' ' +
          ctx.fmt(r.rate) + ' ' + ctx.t('perMin');
        chip.appendChild(rTxt);
        note.appendChild(chip);
      });
      var noteHint = document.createElement('span');
      noteHint.className = 'diagram-rejects-hint';
      noteHint.textContent = ctx.t('byproductDrainHint');
      note.appendChild(noteHint);
      container.appendChild(note);
    }
    /* Hauteur du cadre adaptée au schéma : pas de grand vide sous les boîtes. */
    var cw = viewport.clientWidth || container.clientWidth || 900;
    var fitH = size.height * Math.min(1, cw / size.width) + 44;
    viewport.style.height = Math.round(Math.max(320, Math.min(640, fitH))) + 'px';

    var svg = el('svg', { 'class': 'diagram-svg', role: 'img' }, viewport);
    var defs = el('defs', null, svg);
    var marker = el('marker', {
      id: 'dg-arrow', viewBox: '0 0 10 10', refX: 8.5, refY: 5,
      markerWidth: 6.5, markerHeight: 6.5, orient: 'auto'
    }, defs);
    el('path', { d: 'M0,0 L10,5 L0,10 z', 'class': 'diagram-arrowhead' }, marker);
    var markerBy = el('marker', {
      id: 'dg-arrow-by', viewBox: '0 0 10 10', refX: 8.5, refY: 5,
      markerWidth: 6.5, markerHeight: 6.5, orient: 'auto'
    }, defs);
    el('path', { d: 'M0,0 L10,5 L0,10 z', 'class': 'diagram-arrowhead-by' }, markerBy);
    var world = el('g', null, svg);

    /* Lecture guidée, deux niveaux (retour Quentin 27/12 : au survol sur
       une grosse usine, la chaîne complète allumait presque tout et le
       reste devenait fantôme, illisible) :
       - survol souris : liens DIRECTS seulement (un pas en amont/aval),
         estompage léger, aucun re-rendu, aucune transition ;
       - appui long : chaîne complète épinglée, estompage modéré.
       Le clic court garde le panneau boost, le glisser déplace le bloc. */
    var highlight = { hover: null, pinned: null };
    function chainOf(key, maxDepth) {
      var nodes = {}, edgeSet = [];
      nodes[key] = true;
      function walk(start, map, next) {
        var seen = {}, queue = [{ key: start, depth: 0 }];
        seen[start] = true;
        while (queue.length) {
          var cur = queue.shift();
          if (cur.depth >= maxDepth) continue;
          (map[cur.key] || []).forEach(function (e) {
            edgeSet.push(e);
            var other = next(e);
            if (!seen[other.key]) {
              seen[other.key] = true; nodes[other.key] = true;
              queue.push({ key: other.key, depth: cur.depth + 1 });
            }
          });
        }
      }
      walk(key, g.incoming, function (e) { return e.from; });
      walk(key, g.outgoing, function (e) { return e.to; });
      return { nodes: nodes, edges: edgeSet };
    }
    var chainLegend = chainLegendEl, chainBar = chainBarEl;
    function applyHighlight() {
      var pinned = !!highlight.pinned;
      var key = highlight.pinned || highlight.hover;
      var chain = key ? chainOf(key, pinned ? Infinity : 1) : null;
      viewport.classList[key ? 'add' : 'remove']('has-highlight');
      viewport.classList[pinned ? 'add' : 'remove']('is-pinned-chain');
      g.nodes.forEach(function (n) {
        if (!n.el) return;
        var on = !chain || !!chain.nodes[n.key];
        n.el.classList[on ? 'add' : 'remove']('is-chain');
        n.el.classList[on ? 'remove' : 'add']('is-dim');
        n.el.classList[n.key === key ? 'add' : 'remove']('is-selected');
      });
      g.edges.forEach(function (e) {
        var on = !chain || chain.edges.indexOf(e) >= 0;
        [e.el, e.labelEl].forEach(function (elm) {
          if (!elm) return;
          elm.classList[on ? 'add' : 'remove']('is-chain');
          elm.classList[on ? 'remove' : 'add']('is-dim');
        });
      });
      if (chainLegend) {
        var node = key && g.nodes.filter(function (n) { return n.key === key; })[0];
        chainLegend.textContent = node
          ? ctx.t(pinned ? 'chainHighlight' : 'chainHover', { name: node.name }) : '';
      }
      if (chainBar) chainBar.style.display = key ? '' : 'none';
    }
    function clearHighlight() {
      highlight.hover = null; highlight.pinned = null; applyHighlight();
    }

    var edgeLayer = el('g', { 'class': 'diagram-edges' }, world);
    var labelLayer = el('g', { 'class': 'diagram-labels' }, world);

    /* Recalcule ancrages, flèches orthogonales et étiquettes d'après les
       positions actuelles des boîtes (appelée pendant le drag des blocs). */
    function redrawEdges() {
      while (edgeLayer.firstChild) edgeLayer.removeChild(edgeLayer.firstChild);
      while (labelLayer.firstChild) labelLayer.removeChild(labelLayer.firstChild);
      var outEdges = {}, inEdges = {};
      g.edges.forEach(function (e) {
        (outEdges[e.from.key] = outEdges[e.from.key] || []).push(e);
        (inEdges[e.to.key] = inEdges[e.to.key] || []).push(e);
      });
      Object.keys(outEdges).forEach(function (k) {
        outEdges[k].slice().sort(function (a, b) { return a.to.y - b.to.y; })
          .forEach(function (e, i) { e.y1 = e.from.y + (e.from.h || BOX_H) * (i + 1) / (outEdges[k].length + 1); });
      });
      Object.keys(inEdges).forEach(function (k) {
        inEdges[k].slice().sort(function (a, b) { return a.from.y - b.from.y; })
          .forEach(function (e, i) { e.y2 = e.to.y + (e.to.h || BOX_H) * (i + 1) / (inEdges[k].length + 1); });
      });
      /* Routage en couloirs : chaque segment vertical (coude d'une flèche
         adjacente, montée/descente d'une arête longue) reçoit sa PROPRE
         voie X dans le couloir entre colonnes, ordonnée selon la hauteur
         visée pour limiter les croisements. Avant, les voies étaient
         écrêtées à ±34 px : sur les grosses usines, des dizaines de
         segments se superposaient exactement. */
      var verticals = {}; /* gap -> [{edge, kind, midY, xMin, xMax}] */
      function addVertical(gap, edge, kind, yA, yB, xMin, xMax) {
        if (gap < 0 || gap >= g.maxDepth) {
          edge[kind] = Math.max(xMin, Math.min(xMax, (xMin + xMax) / 2));
          return;
        }
        (verticals[gap] = verticals[gap] || []).push({
          edge: edge, kind: kind, midY: (yA + yB) / 2, xMin: xMin, xMax: xMax
        });
      }
      g.edges.forEach(function (e) {
        var x1 = e.from.x + BOX_W, y1 = e.y1;
        var x2 = e.to.x, y2 = e.y2;
        e.adjacent = x2 - x1 >= 70 && e.to.depth - e.from.depth === 1;
        if (e.adjacent) {
          addVertical(e.from.depth, e, 'midX', y1, y2, x1 + 14, x2 - 14);
        } else {
          var lane = e.channelLane || 0;
          /* Voie horizontale absolue (une par arête, jamais deux sur la
             même ligne) : relative aux boîtes, deux voies différentes
             pouvaient retomber exactement l'une sur l'autre. */
          e.cy = e.channel === 'top'
            ? g.topPad - 26 - lane * 20
            : g.contentBottom + 26 + lane * 20;
          addVertical(e.from.depth, e, 'ax', y1, e.cy, x1 + 14, x1 + 400);
          addVertical(e.to.depth - 1, e, 'bx', y2, e.cy, x2 - 400, x2 - 14);
        }
      });
      Object.keys(verticals).forEach(function (gapKey) {
        var gap = +gapKey;
        var list = verticals[gap].sort(function (a, b) { return a.midY - b.midY; });
        var left = g.colX[gap] + BOX_W + 12;
        var right = g.colX[gap + 1] - 12;
        var n = list.length;
        var step = n > 1 ? Math.min(24, (right - left) / (n + 1)) : 0;
        var startX = (left + right) / 2 - step * (n - 1) / 2;
        list.forEach(function (v, i) {
          var x = n > 1 ? startX + i * step : (left + right) / 2;
          v.edge[v.kind] = Math.max(v.xMin, Math.min(v.xMax, x));
          /* Micro-décalage vertical des ancrages : deux flèches de blocs
             alignés ne partent plus exactement sur la même ligne. */
          if (v.kind !== 'bx') v.edge.anchorShift = ((i % 5) - 2) * 2.5;
        });
      });
      /* Déconflit des segments horizontaux d'ancrage : deux flèches de
         blocs alignés (hauteurs variables comprises) ne doivent jamais
         partir/arriver exactement sur la même ligne dans le même couloir. */
      g.edges.forEach(function (e) {
        e.y1Shift = e.anchorShift || 0; e.y2Shift = e.anchorShift || 0;
      });
      var stubs = [];
      g.edges.forEach(function (e) {
        if (!e.adjacent && e.cy != null)
          stubs.push({ fixed: true, y: e.cy,
            x1: Math.min(e.ax, e.bx), x2: Math.max(e.ax, e.bx) });
      });
      var movable = [];
      g.edges.forEach(function (e) {
        var x1 = e.from.x + BOX_W, x2 = e.to.x;
        movable.push({ e: e, end: 'y1Shift', base: e.y1, box: e.from,
          x1: x1, x2: e.adjacent ? e.midX : e.ax });
        movable.push({ e: e, end: 'y2Shift', base: e.y2, box: e.to,
          x1: e.adjacent ? e.midX : e.bx, x2: x2 });
      });
      movable.sort(function (a, b) { return a.base - b.base || a.x1 - b.x1; });
      movable.forEach(function (st) {
        var lo = Math.min(st.x1, st.x2), hi = Math.max(st.x1, st.x2);
        var offsets = [0, 4, -4, 8, -8, 12, -12, 16, -16];
        for (var oi = 0; oi < offsets.length; oi++) {
          var y = st.base + (st.e[st.end] || 0) + offsets[oi];
          if (y < st.box.y + 7 || y > st.box.y + (st.box.h || BOX_H) - 7) continue;
          var clash = stubs.some(function (q) {
            return Math.abs(q.y - y) < 3 && Math.min(q.x2, hi) - Math.max(q.x1, lo) > 0.5;
          });
          if (!clash) { st.e[st.end] = (st.e[st.end] || 0) + offsets[oi]; break; }
        }
        stubs.push({ y: st.base + (st.e[st.end] || 0), x1: lo, x2: hi });
      });
      var labels = [];
      g.edges.forEach(function (e) {
        var x1 = e.from.x + BOX_W, y1 = e.y1 + (e.y1Shift || 0);
        var x2 = e.to.x, y2 = e.y2 + (e.y2Shift || 0);
        var d, lx, ly;
        if (e.adjacent) {
          d = 'M' + x1 + ',' + y1 + ' H' + e.midX + ' V' + y2 + ' H' + x2;
          lx = Math.max(x1 + 38, Math.min(x2 - 38, e.midX));
          ly = (y1 + y2) / 2;
        } else {
          d = 'M' + x1 + ',' + y1 + ' H' + e.ax + ' V' + e.cy + ' H' + e.bx + ' V' + y2 + ' H' + x2;
          lx = (e.ax + e.bx) / 2; ly = e.cy;
        }
        e.el = el('path', {
          d: d, 'class': 'diagram-edge' + (e.kind !== 'ingredient' ? ' is-' + e.kind : ''),
          'marker-end': e.kind !== 'ingredient' ? 'url(#dg-arrow-by)' : 'url(#dg-arrow)',
          'data-from': e.from.key, 'data-to': e.to.key, 'data-kind': e.kind
        }, edgeLayer);
        labels.push({ x: lx, y: ly, ax: lx, ay: ly, text: e.label, edge: e,
          title: e.itemName + (e.kind !== 'ingredient' ? ' — ' + ctx.t('byproduct') +
            (e.kind === 'byproduct-surplus' ? ' · ' + ctx.t('surplusToDrain') : '') : '') });
      });
      /* Étiquettes de débit : aucun chevauchement avec les boîtes ni entre elles. */
      var boxes = g.nodes.map(function (n) {
        return { x1: n.x - 3, y1: n.y - 3, x2: n.x + BOX_W + 3, y2: n.y + (n.h || BOX_H) + 3 };
      });
      labels.forEach(function (l) {
        l.w = Math.max(48, textWidth(l.text, '700 11.5px system-ui, sans-serif') + 14);
        l.h = 19;
      });
      labels.sort(function (a, b) { return a.x - b.x || a.y - b.y; });
      var placed = [];
      labels.forEach(function (l) {
        function collides(x, y) {
          var r = { x1: x - l.w / 2, y1: y - l.h / 2, x2: x + l.w / 2, y2: y + l.h / 2 };
          return boxes.concat(placed).some(function (q) {
            return r.x1 < q.x2 && r.x2 > q.x1 && r.y1 < q.y2 && r.y2 > q.y1;
          });
        }
        if (collides(l.x, l.y)) {
          var found = false;
          for (var step = 1; step <= 14 && !found; step++) {
            var dy = step * 20;
            if (!collides(l.x, l.y + dy)) { l.y += dy; found = true; }
            else if (!collides(l.x, l.y - dy)) { l.y -= dy; found = true; }
          }
          if (!found) l.y += 20;
        }
        placed.push({ x1: l.x - l.w / 2, y1: l.y - l.h / 2, x2: l.x + l.w / 2, y2: l.y + l.h / 2 });
        if (Math.abs(l.y - l.ay) > 26)
          el('path', { d: 'M' + l.ax + ',' + l.ay + ' V' + l.y, 'class': 'diagram-label-leader' }, labelLayer);
        var grp = el('g', { 'class': 'diagram-label' +
          (l.edge && l.edge.kind !== 'ingredient' ? ' is-' + l.edge.kind : '') }, labelLayer);
        if (l.edge) l.edge.labelEl = grp;
        var title = el('title', null, grp); title.textContent = l.title;
        el('rect', { x: l.x - l.w / 2, y: l.y - l.h / 2, width: l.w, height: l.h, rx: 4 }, grp);
        txt(grp, l.x, l.y + 4, l.text, '', 'middle');
      });
      applyHighlight();
    }
    redrawEdges();

    /* --- Boîtes --- */
    var nodeLayer = el('g', { 'class': 'diagram-nodes' }, world);
    g.nodes.forEach(function (n) {
      var cls = 'diagram-node' + (n.isFinal ? ' is-final' : '') + (n.isRaw ? ' is-raw' : '') +
        (n.isSurplusOnly ? ' is-surplus' : '') + (n.clockCustom ? ' is-boost-custom' : '');
      var grp = el('g', { 'class': cls, 'data-key': n.key, transform: 'translate(' + n.x + ',' + n.y + ')' }, nodeLayer);
      n.el = grp;
      var title = el('title', null, grp);
      title.textContent = n.name +
        (n.isSurplusOnly
          ? ' — ' + ctx.t('surplusToDrain') + ' +' + ctx.fmt(n.surplus) + ' ' + ctx.t('perMin')
          : (n.rate != null ? ' — ' + ctx.fmt(n.rate) + ' ' + ctx.t('perMin') : '')) +
        (machineLabel(n, ctx) ? ' · ' + machineLabel(n, ctx) : '') +
        (n.power != null && n.power > 0 ? ' · ' + ctx.fmt(n.power) + ' ' + ctx.t('mw') : '') +
        n.byproducts.map(function (b) {
          return ' · ' + ctx.t('byproduct') + ' +' + b.name + ' ' + ctx.fmt(b.rate) + ' ' + ctx.t('perMin') +
            (b.surplus > 0.0005 ? ' (' + ctx.t('surplusShort') + ' ' + ctx.fmt(b.surplus) + ')' : '');
        }).join('');
      el('rect', { x: 0, y: 0, width: BOX_W, height: n.h || BOX_H, rx: 8 }, grp);
      var icon = ctx.iconOf(n.item);
      if (icon) {
        var img = el('image', { x: 9, y: ((n.h || BOX_H) - 44) / 2, width: 44, height: 44, href: icon, preserveAspectRatio: 'xMidYMid meet' }, grp);
        img.addEventListener('error', function () { img.remove(); drawInitials(grp, n.name, n.h); });
      } else drawInitials(grp, n.name, n.h);

      var wrapped = wrapName(n.name);
      var nameY = wrapped.lines.length > 1 ? 24 : 30;
      wrapped.lines.forEach(function (line, i) {
        var tEl = txt(grp, TEXT_X, nameY + i * 17, line, 'diagram-node-name');
        tEl.setAttribute('font-size', wrapped.size);
      });
      var subY = wrapped.lines.length > 1 ? 58 : 50;
      /* Lisibilité : le débit seul sur sa ligne (avec le rôle du bloc),
         puis le nombre de machines COLLÉ au nom de la machine, puissance
         ensuite : « 480 /min » / « 16 × Fonderie · 64 MW » (arrondi supérieur +
         nombre à construire si différent : « 0,38 × Foreuse Mk.3 (1 à construire) »). */
      var sub = [];
      if (n.isSurplusOnly) {
        sub.push('+' + ctx.fmt(n.surplus) + ' ' + ctx.t('perMin'));
        sub.push(ctx.t('surplusToDrain'));
      } else {
        if (n.rate != null) sub.push(ctx.fmt(n.rate) + ' ' + ctx.t('perMin'));
        if (n.isRaw) sub.push(ctx.t('rawMaterial'));
        else if (n.isFinal) sub.push(ctx.t('finalProduct'));
      }
      var subStr = sub.join(' · ');
      var subEl = txt(grp, TEXT_X, subY, subStr, 'diagram-node-sub');
      subEl.setAttribute('font-size', fitSize(subStr, 12, '400'));
      var foot = [];
      if (n.isSurplusOnly) foot.push(ctx.t('byproduct'));
      var machinesTxt = machineLabel(n, ctx);
      if (machinesTxt) foot.push(machinesTxt);
      else if (n.machineName) foot.push(n.machineName);
      if (n.power != null && n.power > 0) foot.push(ctx.fmt(n.power) + ' ' + ctx.t('mw'));
      if (n.powerShards != null && n.powerShards > 0) foot.push('◆ ' + ctx.fmt(n.powerShards, 0));
      if (foot.length) {
        var footStr = foot.join(' · ');
        var footEl = txt(grp, TEXT_X, subY + 17, footStr, 'diagram-node-power');
        footEl.setAttribute('font-size', fitSize(footStr, 11.5, '600'));
      }
      /* Ligne(s) sous-produit éjecté par la machine, icône officielle. */
      n.byproducts.slice(0, 2).forEach(function (b, bi) {
        var byY = subY + 36 + bi * 20;
        var bIcon = ctx.iconOf(ctx.itemById(b.itemId));
        if (bIcon) el('image', { x: TEXT_X, y: byY - 13, width: 17, height: 17,
          href: bIcon, preserveAspectRatio: 'xMidYMid meet' }, grp);
        var bStr = '+ ' + b.name + ' ' + ctx.fmt(b.rate) + ' ' + ctx.t('perMin') +
          (b.surplus > 0.0005
            ? ' · ' + ctx.t('surplusShort') + (b.consumed > 0.0005 ? ' ' + ctx.fmt(b.surplus) : '')
            : '');
        /* Nom long : on lâche le suffixe surplus (la flèche l'indique déjà)
           plutôt que de déborder de la boîte. */
        if (textWidth(bStr, '700 11.5px system-ui, sans-serif') > TEXT_W - 21 &&
            b.surplus > 0.0005 && !(b.consumed > 0.0005))
          bStr = '+ ' + b.name + ' ' + ctx.fmt(b.rate) + ' ' + ctx.t('perMin');
        var bEl = txt(grp, TEXT_X + 21, byY, bStr, 'diagram-node-byproduct');
        var bw2 = textWidth(bStr, '700 11.5px system-ui, sans-serif') * 1.08;
        if (bw2 > TEXT_W - 21)
          bEl.setAttribute('style', 'font-size:' +
            Math.max(8, 11.5 * (TEXT_W - 21) / bw2).toFixed(1) + 'px');
      });
      /* Badge boost en haut à droite du bloc (visible aussi en export PNG).
         Plein orange = réglage propre au bloc ; contour = réglage global. */
      if (n.clockPercent != null && n.clockPercent > 100) {
        var badgeText = '⚡ ' + ctx.fmt(n.clockPercent, 0) + ' %';
        var bw = Math.max(52, textWidth(badgeText, '800 11px system-ui, sans-serif') + 16);
        var badge = el('g', { 'class': 'diagram-clock-badge' + (n.clockCustom ? ' is-custom' : '') }, grp);
        el('rect', { x: BOX_W - bw - 7, y: 7, width: bw, height: 20, rx: 10 }, badge);
        txt(badge, BOX_W - bw / 2 - 7, 21, badgeText, '', 'middle');
      }
    });

    applyHighlight();

    /* --- Zoom / pan --- */
    var view = { x: 0, y: 0, k: 1 };
    function apply() {
      world.setAttribute('transform', 'translate(' + view.x + ',' + view.y + ') scale(' + view.k + ')');
    }
    function bounds() {
      var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      g.nodes.forEach(function (n) {
        minX = Math.min(minX, n.x); minY = Math.min(minY, n.y);
        maxX = Math.max(maxX, n.x + BOX_W); maxY = Math.max(maxY, n.y + (n.h || BOX_H));
      });
      /* Marge pour les couloirs de retour et les étiquettes. */
      return { x: minX - PAD, y: minY - PAD - 40, width: (maxX - minX) + PAD * 2, height: (maxY - minY) + PAD * 2 + 80 };
    }
    /* Cadre d'export resserré sur les boîtes (+ couloirs/étiquettes). */
    function exportBounds() {
      var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      g.nodes.forEach(function (n) {
        minX = Math.min(minX, n.x); minY = Math.min(minY, n.y);
        maxX = Math.max(maxX, n.x + BOX_W); maxY = Math.max(maxY, n.y + (n.h || BOX_H));
      });
      return { x: minX - 40, y: minY - 78, width: (maxX - minX) + 80, height: (maxY - minY) + 156 };
    }
    function fit() {
      var r = viewport.getBoundingClientRect();
      var w = Math.max(r.width, 280), h = Math.max(r.height, 300);
      var b = bounds();
      view.k = Math.min(w / b.width, h / b.height, 1.4);
      if (!(view.k > 0)) view.k = 1;
      view.x = (w - b.width * view.k) / 2 - b.x * view.k;
      view.y = (h - b.height * view.k) / 2 - b.y * view.k;
      apply();
    }
    /* Vue initiale lisible : ajustée si elle reste lisible, sinon zoom
       confortable ancré à gauche (matières premières) et pan pour explorer. */
    function initial() {
      var r = viewport.getBoundingClientRect();
      var w = Math.max(r.width, 280), h = Math.max(r.height, 300);
      var b = bounds();
      var fitK = Math.min(w / b.width, h / b.height);
      if (fitK >= 0.78) { fit(); return; }
      view.k = Math.min(0.88, Math.max(0.6, w / 480));
      view.x = 10 - b.x * view.k;
      view.y = Math.min(10, (h - b.height * view.k) / 2) - b.y * view.k;
      apply();
    }
    function zoomBy(f, cx, cy) {
      var r = viewport.getBoundingClientRect();
      cx = cx == null ? r.width / 2 : cx; cy = cy == null ? r.height / 2 : cy;
      var k2 = Math.max(0.1, Math.min(3.5, view.k * f));
      view.x = cx - (cx - view.x) * (k2 / view.k);
      view.y = cy - (cy - view.y) * (k2 / view.k);
      view.k = k2; apply();
    }
    viewport.addEventListener('wheel', function (ev) {
      ev.preventDefault();
      var r = viewport.getBoundingClientRect();
      zoomBy(ev.deltaY < 0 ? 1.12 : 1 / 1.12, ev.clientX - r.left, ev.clientY - r.top);
    }, { passive: false });
    var pointers = {}, pinchDist = 0, last = null, panStart = null;
    var nodeDrag = null, redrawQueued = false;
    function queueRedraw() {
      if (redrawQueued) return;
      redrawQueued = true;
      requestAnimationFrame(function () { redrawQueued = false; redrawEdges(); });
    }
    function nodeFromEvent(ev) {
      var t = ev.target;
      var grp = t && t.closest ? t.closest('.diagram-node') : null;
      if (!grp) return null;
      var key = grp.getAttribute('data-key');
      for (var i = 0; i < g.nodes.length; i++) if (g.nodes[i].key === key) return g.nodes[i];
      return null;
    }
    viewport.addEventListener('pointerdown', function (ev) {
      if (ev.pointerType === 'mouse' && ev.button > 0) return;
      viewport.setPointerCapture(ev.pointerId);
      pointers[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      var ids = Object.keys(pointers);
      if (ids.length === 1) {
        var node = nodeFromEvent(ev);
        if (node) {
          /* Drag sur un bloc : il bouge, le fond ne pan pas. */
          nodeDrag = { node: node, id: ev.pointerId, startX: ev.clientX, startY: ev.clientY, origX: node.x, origY: node.y, moved: false, longPressed: false };
          /* Appui long sans bouger : chaîne du bloc épinglée en évidence
             (le relâchement n'ouvrira pas le panneau boost). */
          nodeDrag.pressTimer = setTimeout(function () {
            if (nodeDrag && !nodeDrag.moved) {
              nodeDrag.longPressed = true;
              highlight.pinned = node.key;
              applyHighlight();
            }
          }, 500);
          node.el.classList.add('is-dragging');
          nodeLayer.appendChild(node.el); /* au premier plan */
          last = null;
          return;
        }
        panStart = { x: ev.clientX, y: ev.clientY, moved: false };
      } else if (nodeDrag) {
        /* Deuxième doigt : on bascule en pinch zoom, drag annulé proprement. */
        clearTimeout(nodeDrag.pressTimer);
        nodeDrag.node.el.classList.remove('is-dragging');
        if (nodeDrag.moved) notifyPositions();
        nodeDrag = null;
      }
      last = { x: ev.clientX, y: ev.clientY };
      viewport.classList.add('is-panning');
    });
    /* Survol souris : liens directs du bloc, sans épingler. Petit délai
       de grâce quand la souris traverse une flèche ou une étiquette entre
       deux blocs : sans lui, l'évidence s'éteignait et se rallumait à
       chaque traversée (clignotement). Sortie du cadre = retour immédiat. */
    var hoverClearTimer = null;
    viewport.addEventListener('pointerover', function (ev) {
      if (ev.pointerType && ev.pointerType !== 'mouse') return;
      if (highlight.pinned) return;
      var node = nodeFromEvent(ev);
      if (node) {
        if (hoverClearTimer) { clearTimeout(hoverClearTimer); hoverClearTimer = null; }
        if (node.key !== highlight.hover) { highlight.hover = node.key; applyHighlight(); }
      } else if (highlight.hover && !hoverClearTimer) {
        hoverClearTimer = setTimeout(function () {
          hoverClearTimer = null;
          if (highlight.hover && !highlight.pinned) { highlight.hover = null; applyHighlight(); }
        }, 90);
      }
    });
    viewport.addEventListener('pointerleave', function () {
      if (hoverClearTimer) { clearTimeout(hoverClearTimer); hoverClearTimer = null; }
      if (highlight.hover) { highlight.hover = null; applyHighlight(); }
    });
    viewport.addEventListener('pointermove', function (ev) {
      if (!pointers[ev.pointerId]) return;
      pointers[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      var ids = Object.keys(pointers);
      if (ids.length === 2) {
        var a = pointers[ids[0]], b = pointers[ids[1]];
        var dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchDist > 0 && dist > 0) {
          var r = viewport.getBoundingClientRect();
          zoomBy(dist / pinchDist, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
        }
        pinchDist = dist; last = null;
      } else if (nodeDrag && ev.pointerId === nodeDrag.id) {
        /* Clic sans déplacement = panneau boost ; glisser = déplacer.
           Le bloc ne bouge pas avant le seuil, pour qu'un clic un peu
           tremblé ne décale pas le schéma. */
        if (!nodeDrag.moved &&
            Math.hypot(ev.clientX - nodeDrag.startX, ev.clientY - nodeDrag.startY) > 6) {
          nodeDrag.moved = true;
          clearTimeout(nodeDrag.pressTimer);
        }
        if (nodeDrag.moved) {
          var dx = (ev.clientX - nodeDrag.startX) / view.k;
          var dy = (ev.clientY - nodeDrag.startY) / view.k;
          nodeDrag.node.x = nodeDrag.origX + dx;
          nodeDrag.node.y = nodeDrag.origY + dy;
          nodeDrag.node.custom = true;
          nodeDrag.node.el.setAttribute('transform', 'translate(' + nodeDrag.node.x + ',' + nodeDrag.node.y + ')');
          queueRedraw();
        }
      } else if (last) {
        if (panStart && Math.hypot(ev.clientX - panStart.x, ev.clientY - panStart.y) > 6)
          panStart.moved = true;
        view.x += ev.clientX - last.x; view.y += ev.clientY - last.y;
        last = { x: ev.clientX, y: ev.clientY }; apply();
      }
    });
    function endPointer(ev) {
      delete pointers[ev.pointerId];
      if (nodeDrag && ev.pointerId === nodeDrag.id) {
        var drag = nodeDrag;
        clearTimeout(drag.pressTimer);
        drag.node.el.classList.remove('is-dragging');
        redrawEdges();
        if (drag.moved) notifyPositions();
        else if (drag.longPressed) { /* chaîne épinglée, pas de panneau boost */ }
        else if (ev.type === 'pointerup' && ctx && typeof ctx.onNodeClick === 'function' &&
                 drag.node.machines != null && drag.node.machines > 0) {
          /* Tap / clic sur un bloc machine ou extracteur : boost du bloc.
             (Récolte manuelle sans machine : rien à booster.) */
          ctx.onNodeClick({
            itemId: drag.node.itemId, key: drag.node.key, name: drag.node.name,
            machines: drag.node.machines, machinesRounded: drag.node.machinesRounded,
            clockPercent: drag.node.clockPercent, clockCustom: drag.node.clockCustom,
            powerShards: drag.node.powerShards, isRaw: drag.node.isRaw,
            machineName: drag.node.machineName
          }, ev.clientX, ev.clientY);
        }
        nodeDrag = null;
      } else if (panStart && ev.type === 'pointerup' && !panStart.moved && highlight.pinned) {
        /* Clic / tap dans le vide : retour à la vue normale. */
        clearHighlight();
      }
      if (!Object.keys(pointers).length) { last = null; pinchDist = 0; panStart = null; viewport.classList.remove('is-panning'); }
      else last = null;
    }
    viewport.addEventListener('pointerup', endPointer);
    viewport.addEventListener('pointercancel', endPointer);
    viewport.addEventListener('dblclick', fit);


    /* Export PNG blueprint : SVG autonome (styles + icônes en data URI),
       dessiné sur canvas x2 plafonné, téléchargement ou partage natif iOS. */
    var iconDataCache = {};
    function iconToDataUri(href) {
      if (!href) return Promise.resolve(null);
      if (/^data:/.test(href)) return Promise.resolve(href);
      if (iconDataCache[href]) return iconDataCache[href];
      iconDataCache[href] = fetch(href).then(function (res) {
        if (!res.ok) throw new Error('icon ' + res.status);
        return res.blob();
      }).then(function (blob) {
        return new Promise(function (resolve, reject) {
          var reader = new FileReader();
          reader.onload = function () { resolve(reader.result); };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      }).catch(function () { return null; });
      return iconDataCache[href];
    }
    /* Export en DEUX photos (demande Quentin 27/12) : 1) le schéma seul,
       propre, sans cartouche coût ; 2) la fiche d'informations complète.
       Partage natif des deux ensemble si possible, sinon deux
       téléchargements aux noms clairs (…-schema.png, …-infos.png). */
    function exportPng(btn) {
      var info = (ctx && ctx.exportInfo) || {};
      var plans = info.plans && info.plans.length ? info.plans
        : g.nodes.filter(function (n) { return n.isFinal; })
            .map(function (n) { return { name: n.name, rate: n.rate }; });
      var power = info.totalPowerMW != null ? info.totalPowerMW
        : (result && result.totalPowerMW != null ? result.totalPowerMW
          : g.nodes.reduce(function (sum, n) { return sum + (n.power || 0); }, 0));
      var shards = info.totalPowerShards != null ? info.totalPowerShards
        : (result && result.totalPowerShards) || 0;
      var cost = info.buildCost || { items: [] };
      var hrefs = {};
      g.nodes.forEach(function (n) {
        var ic = ctx.iconOf(n.item); if (ic) hrefs[ic] = true;
        n.byproducts.forEach(function (b) {
          var bic = ctx.iconOf(ctx.itemById(b.itemId)); if (bic) hrefs[bic] = true;
        });
      });
      (cost.items || []).forEach(function (it) { if (it.icon) hrefs[it.icon] = true; });
      (cost.machines || []).forEach(function (m) { if (m.icon) hrefs[m.icon] = true; });
      (info.sections || []).forEach(function (sec) {
        (sec.items || []).forEach(function (it) { if (it.icon) hrefs[it.icon] = true; });
      });
      hrefs['img/logo-sc.png'] = true;
      if (btn) btn.disabled = true;
      Promise.all(Object.keys(hrefs).map(function (href) {
        return iconToDataUri(href).then(function (data) { return [href, data]; });
      })).then(function (pairs) {
        var iconData = {};
        pairs.forEach(function (pr) { iconData[pr[0]] = pr[1]; });
        var worldInner = '';
        for (var i = 0; i < world.children.length; i++)
          worldInner += serializeSvgNode(world.children[i], iconData);
        var titleLines = plans.map(function (pl) {
          return pl.name + (pl.rate != null ? ' — ' + ctx.fmt(pl.rate) + ' ' + ctx.t('perMin') : '');
        });
        var subtitle = ctx.t('totalPower') + ' : ' + ctx.fmt(power) + ' ' + ctx.t('mw') +
          (shards > 0 ? ' · ◆ ' + ctx.fmt(shards, 0) + ' ' + ctx.t('powerShards') : '');
        var dateLabel = new Date().toLocaleDateString();
        var logo = iconData['img/logo-sc.png'] || null;
        /* Photo 1 : schéma seul, aucun cartouche coût. */
        var schemaBuilt = blueprintSvg({
          worldInner: worldInner, bounds: exportBounds(),
          titleLines: titleLines, subtitle: subtitle,
          planLabel: ctx.t('factoryPlan'), dateLabel: dateLabel,
          siteAddress: SITE_ADDRESS, logo: logo
        });
        /* Photo 2 : fiche d'informations (sections préparées par app.js ;
           repli : machines + matériaux du coût de construction). */
        var sections = (info.sections || []).map(function (sec) {
          return { title: sec.title, accent: sec.accent,
            items: (sec.items || []).map(function (it) {
              return { name: it.name, detail: it.detail || '',
                icon: it.icon ? iconData[it.icon] : null };
            }) };
        });
        if (!sections.length) {
          sections = [
            { title: ctx.t('machinesToBuild'), items: (cost.machines || []).map(function (m) {
                return { name: m.name, detail: '× ' + ctx.fmt(m.count, 0),
                  icon: m.icon ? iconData[m.icon] : null }; }) },
            { title: ctx.t('buildMaterials'), items: (cost.items || []).map(function (it) {
                return { name: it.name, detail: '× ' + ctx.fmt(it.amount, 0),
                  icon: it.icon ? iconData[it.icon] : null }; }) }
          ];
        }
        var infoBuilt = infoSvg({
          titleLines: titleLines, subtitle: subtitle,
          planLabel: ctx.t('factoryInfo'), dateLabel: dateLabel,
          sections: sections, notes: info.buildCostNotes || [],
          siteAddress: SITE_ADDRESS, logo: logo
        });
        return Promise.all([svgToPngBlob(schemaBuilt), svgToPngBlob(infoBuilt)]);
      }).then(function (blobs) {
        if (!blobs[0] || !blobs[1]) throw new Error('png vide');
        return deliverPngs([
          { blob: blobs[0], filename: exportFilename(plans, 'schema') },
          { blob: blobs[1], filename: exportFilename(plans, 'infos') }
        ]);
      }).then(function () {
        if (ctx && ctx.toast) ctx.toast(ctx.t('exportDoneImages'));
      }).catch(function (err) {
        if (err && err.name === 'AbortError') return; /* partage annulé par l'utilisateur */
        console.warn('Export PNG échoué', err);
        if (ctx && ctx.toast) ctx.toast(ctx.t('exportError'));
      }).then(function () { if (btn) btn.disabled = false; });
    }
    function svgToPngBlob(built) {
      return new Promise(function (resolve, reject) {
        var url = URL.createObjectURL(new Blob([built.svg], { type: 'image/svg+xml;charset=utf-8' }));
        var img = new Image();
        img.onload = function () {
          try {
            var scale = exportScale(built.width, built.height);
            var canvas = document.createElement('canvas');
            canvas.width = Math.round(built.width * scale);
            canvas.height = Math.round(built.height * scale);
            var c2d = canvas.getContext('2d');
            c2d.fillStyle = '#1d4e89';
            c2d.fillRect(0, 0, canvas.width, canvas.height);
            c2d.drawImage(img, 0, 0, canvas.width, canvas.height);
            URL.revokeObjectURL(url);
            if (canvas.toBlob) canvas.toBlob(resolve, 'image/png');
            else { /* très vieux Safari */
              var bin = atob(canvas.toDataURL('image/png').split(',')[1]);
              var bytes = new Uint8Array(bin.length);
              for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
              resolve(new Blob([bytes], { type: 'image/png' }));
            }
          } catch (e) { URL.revokeObjectURL(url); reject(e); }
        };
        img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('svg illisible')); };
        img.src = url;
      });
    }
    function deliverPngs(files) {
      var fileObjs = files.map(function (f) {
        try { return new File([f.blob], f.filename, { type: 'image/png' }); }
        catch (e) { return null; }
      }).filter(Boolean);
      var isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent || '');
      if (isIOS && fileObjs.length === files.length && navigator.share &&
          navigator.canShare && navigator.canShare({ files: fileObjs })) {
        return navigator.share({ files: fileObjs, title: files[0].filename });
      }
      /* Téléchargement des deux, légèrement décalé pour que le navigateur
         ne bloque pas le second. */
      return files.reduce(function (chain, f, i) {
        return chain.then(function () {
          return new Promise(function (resolve) {
            setTimeout(function () {
              var url = URL.createObjectURL(f.blob);
              var a = document.createElement('a');
              if ('download' in a) {
                a.href = url; a.download = f.filename;
                document.body.appendChild(a); a.click(); a.remove();
                setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
              } else {
                window.open(url, '_blank');
                setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
              }
              resolve();
            }, i * 450);
          });
        });
      }, Promise.resolve());
    }

    if (restorePreserved) restorePreserved();
    /* En plein écran, le schéma occupe tout l'écran : ajusté, pas ancré à gauche. */
    if (window.FullscreenView && window.FullscreenView.isActive(container))
      requestAnimationFrame(fit);
    else requestAnimationFrame(initial);
    return { fit: fit, graph: g };
  }
  function drawInitials(grp, name, h) {
    var hh = h || BOX_H;
    el('circle', { cx: 31, cy: hh / 2, r: 20, 'class': 'diagram-initials-bg' }, grp);
    txt(grp, 31, hh / 2 + 5, initials(name), 'diagram-initials', 'middle');
  }

  window.Diagram = { render: render, normalize: normalize, machineLabel: machineLabel,
    _export: { slugify: slugify, exportFilename: exportFilename, exportScale: exportScale,
               blueprintSvg: blueprintSvg, infoSvg: infoSvg, serializeSvgNode: serializeSvgNode } };
})();
