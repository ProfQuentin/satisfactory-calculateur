/* diagram.js — schéma SVG de production.
   Matières premières à gauche, produit(s) final(aux) vert(s) à droite,
   flèches à angles droits uniquement, débits sur les flèches sans chevauchement,
   zoom / pan / ajuster à l'écran, icônes dans les boîtes.
   Entrée tolérante : result = {nodes, edges, totalPowerMW, rawInputs}
   node = {id?, itemId|item, rate|outputRate, machines|machineCount, machine|machineId,
           recipeId|recipe, isRaw|raw, isFinal|final, powerMW|power}
   edge = {from|source, to|target, itemId|item, rate}
   ctx  = {itemById(id), itemName(item), iconOf(item), fmt(n), t(key)} */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var BOX_W = 190, BOX_H = 64, COL_GAP = 120, ROW_GAP = 34, PAD = 30;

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
  function truncate(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

  function normalize(result, ctx) {
    var rawNodes = (result && result.nodes) || [];
    var rawEdges = (result && result.edges) || [];
    var nodes = [], byKey = {};
    rawNodes.forEach(function (rn, i) {
      if (!rn) return;
      var itemId = rn.itemId || rn.item || rn.id;
      var key = rn.key || rn.nodeId || (rn.id && rn.id !== itemId ? rn.id : null) || ('n' + i + ':' + itemId);
      var item = ctx.itemById(itemId) || rn.itemData || null;
      var node = {
        key: String(key), itemId: itemId, item: item,
        name: ctx.itemName(item, rn.name || itemId),
        rate: num(rn.rate != null ? rn.rate : rn.outputRate != null ? rn.outputRate : rn.amount),
        machines: num(rn.machines != null ? rn.machines : rn.machineCount != null ? rn.machineCount : rn.count),
        machinesRounded: num(rn.machinesRounded),
        surplus: num(rn.surplus),
        machineName: rn.machineName || (rn.machine && typeof rn.machine === 'object' ? ctx.itemName(rn.machine)
          : ctx.machineNameOf ? ctx.machineNameOf(rn.machine || rn.machineId) : rn.machine || rn.machineId) || '',
        recipeName: rn.recipeName || (rn.recipe && typeof rn.recipe === 'object' ? ctx.itemName(rn.recipe) : rn.recipe) || rn.recipeId || '',
        isRaw: !!(rn.isRaw || rn.raw || rn.isRawMaterial || (item && (item.raw || item.isRaw || item.rawMaterial))),
        isFinal: !!(rn.isFinal || rn.final || rn.isProduct),
        power: num(rn.powerMW != null ? rn.powerMW : rn.power),
        depth: 0, x: 0, y: 0
      };
      nodes.push(node); byKey[node.key] = node;
      if (!byKey[itemId]) byKey[itemId] = node; /* les arêtes référencent souvent l'item */
    });
    var edges = [];
    rawEdges.forEach(function (re) {
      if (!re) return;
      var from = byKey[re.from || re.source || re.fromId];
      var to = byKey[re.to || re.target || re.toId];
      if (!from || !to || from === to) return;
      var itemId = re.itemId || re.item || from.itemId;
      var item = ctx.itemById(itemId);
      edges.push({
        from: from, to: to, itemId: itemId,
        label: ctx.fmt(num(re.rate != null ? re.rate : re.amount)) + ' ' + ctx.t('perMin'),
        itemName: ctx.itemName(item, itemId)
      });
    });
    /* Profondeur = plus long chemin depuis une source (matières premières à gauche). */
    var incoming = {}, outgoing = {};
    nodes.forEach(function (n) { incoming[n.key] = []; outgoing[n.key] = []; });
    edges.forEach(function (e) { incoming[e.to.key].push(e); outgoing[e.from.key].push(e); });
    var changed = true, guard = 0;
    while (changed && guard++ < nodes.length + 2) {
      changed = false;
      edges.forEach(function (e) {
        if (e.to.depth < e.from.depth + 1) { e.to.depth = e.from.depth + 1; changed = true; }
      });
    }
    /* Produits finaux : nœuds marqués, sinon puits non bruts, forcés en dernière colonne. */
    var finals = nodes.filter(function (n) { return n.isFinal; });
    if (!finals.length) finals = nodes.filter(function (n) { return !n.isRaw && !outgoing[n.key].length; });
    finals.forEach(function (n) { n.isFinal = true; });
    var maxDepth = nodes.reduce(function (m, n) { return Math.max(m, n.depth); }, 0);
    finals.forEach(function (n) { n.depth = maxDepth; });
    nodes.forEach(function (n) { if (n.isRaw) n.depth = 0; });
    return { nodes: nodes, edges: edges, incoming: incoming, outgoing: outgoing, maxDepth: maxDepth };
  }
  function num(v) { var n = parseFloat(v); return isNaN(n) ? null : n; }

  function layout(g) {
    var cols = [];
    g.nodes.forEach(function (n) { (cols[n.depth] = cols[n.depth] || []).push(n); });
    /* Tri barycentrique simple pour limiter les croisements. */
    for (var pass = 0; pass < 3; pass++) {
      cols.forEach(function (col, d) {
        if (!col) return;
        col.sort(function (a, b) {
          var ka = bary(a, g, pass % 2 === 0), kb = bary(b, g, pass % 2 === 0);
          if (ka !== kb) return ka - kb;
          return String(a.name).localeCompare(String(b.name));
        });
        col.forEach(function (n, i) { n.row = i; });
      });
    }
    var maxRows = cols.reduce(function (m, c) { return Math.max(m, c ? c.length : 0); }, 1);
    var height = PAD * 2 + maxRows * BOX_H + (maxRows - 1) * ROW_GAP;
    cols.forEach(function (col, d) {
      if (!col) return;
      var colH = col.length * BOX_H + (col.length - 1) * ROW_GAP;
      var y0 = (height - colH) / 2;
      col.forEach(function (n, i) {
        n.x = PAD + d * (BOX_W + COL_GAP);
        n.y = y0 + i * (BOX_H + ROW_GAP);
      });
    });
    var width = PAD * 2 + (g.maxDepth + 1) * BOX_W + g.maxDepth * COL_GAP;
    return { width: width, height: height };
  }
  function bary(node, g, useIncoming) {
    var list = (useIncoming ? g.incoming[node.key] : g.outgoing[node.key]) || [];
    if (!list.length) return node.row || 0;
    var sum = 0, c = 0;
    list.forEach(function (e) {
      var other = useIncoming ? e.from : e.to;
      if (other.row != null) { sum += other.row; c++; }
    });
    return c ? sum / c : (node.row || 0);
  }

  function render(container, result, ctx) {
    container.innerHTML = '';
    var g = normalize(result, ctx);
    if (!g.nodes.length) {
      var p = document.createElement('p');
      p.className = 'empty-state';
      p.textContent = ctx.t('pickItemHint');
      container.appendChild(p);
      return null;
    }
    var size = layout(g);

    var toolbar = document.createElement('div');
    toolbar.className = 'diagram-toolbar';
    var hint = document.createElement('span');
    hint.className = 'hint'; hint.textContent = ctx.t('diagramHint');
    toolbar.appendChild(hint);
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
    toolbar.appendChild(btns);
    container.appendChild(toolbar);

    var viewport = document.createElement('div');
    viewport.className = 'diagram-viewport';
    container.appendChild(viewport);

    var svg = el('svg', { 'class': 'diagram-svg', role: 'img' }, viewport);
    var defs = el('defs', null, svg);
    var marker = el('marker', {
      id: 'dg-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5,
      markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse'
    }, defs);
    el('path', { d: 'M0,0 L10,5 L0,10 z', 'class': 'diagram-arrowhead' }, marker);
    var world = el('g', null, svg);

    /* --- Arêtes orthogonales : sortie droite → verticale → entrée gauche. --- */
    var edgeLayer = el('g', { 'class': 'diagram-edges' }, world);
    var labelLayer = el('g', { 'class': 'diagram-labels' }, world);
    /* Répartir les points d'ancrage verticaux sur chaque boîte. */
    var outCount = {}, inCount = {}, outIdx = {}, inIdx = {};
    g.edges.forEach(function (e) {
      outCount[e.from.key] = (outCount[e.from.key] || 0) + 1;
      inCount[e.to.key] = (inCount[e.to.key] || 0) + 1;
    });
    var labels = [];
    g.edges.forEach(function (e, ei) {
      var oi = outIdx[e.from.key] = (outIdx[e.from.key] || 0) + 1;
      var ii = inIdx[e.to.key] = (inIdx[e.to.key] || 0) + 1;
      var x1 = e.from.x + BOX_W;
      var y1 = e.from.y + BOX_H * oi / (outCount[e.from.key] + 1);
      var x2 = e.to.x;
      var y2 = e.to.y + BOX_H * ii / (inCount[e.to.key] + 1);
      /* Couloir vertical décalé par arête pour éviter les superpositions. */
      var lane = ((ei % 5) - 2) * 9;
      var midX = Math.max(x1 + 14, Math.min(x2 - 14, (x1 + x2) / 2 + lane));
      var d = 'M' + x1 + ',' + y1 + ' H' + midX + ' V' + y2 + ' H' + x2;
      el('path', { d: d, 'class': 'diagram-edge', 'marker-end': 'url(#dg-arrow)' }, edgeLayer);
      labels.push({ x: midX, y: (y1 + y2) / 2, text: e.label, title: e.itemName });
    });
    /* Anti-chevauchement des étiquettes de débit : tri par x puis y, poussée verticale. */
    labels.sort(function (a, b) { return Math.abs(a.x - b.x) > 70 ? a.x - b.x : a.y - b.y; });
    var placed = [];
    labels.forEach(function (l) {
      var moved = true, guard = 0;
      while (moved && guard++ < 60) {
        moved = false;
        for (var i = 0; i < placed.length; i++) {
          var q = placed[i];
          if (Math.abs(q.x - l.x) < 76 && Math.abs(q.y - l.y) < 17) { l.y = q.y + 17; moved = true; }
        }
      }
      placed.push(l);
      var w = Math.max(44, l.text.length * 6.4 + 10);
      var grp = el('g', { 'class': 'diagram-label' }, labelLayer);
      var title = el('title', null, grp); title.textContent = l.title;
      el('rect', { x: l.x - w / 2, y: l.y - 9, width: w, height: 18, rx: 4 }, grp);
      txt(grp, l.x, l.y + 4, l.text, '', 'middle');
    });

    /* --- Boîtes --- */
    var nodeLayer = el('g', { 'class': 'diagram-nodes' }, world);
    g.nodes.forEach(function (n) {
      var cls = 'diagram-node' + (n.isFinal ? ' is-final' : '') + (n.isRaw ? ' is-raw' : '');
      var grp = el('g', { 'class': cls, transform: 'translate(' + n.x + ',' + n.y + ')' }, nodeLayer);
      var title = el('title', null, grp);
      title.textContent = n.name + (n.rate != null ? ' — ' + ctx.fmt(n.rate) + ' ' + ctx.t('perMin') : '');
      el('rect', { x: 0, y: 0, width: BOX_W, height: BOX_H, rx: 8 }, grp);
      var icon = ctx.iconOf(n.item);
      if (icon) {
        var img = el('image', { x: 8, y: 12, width: 40, height: 40, href: icon, preserveAspectRatio: 'xMidYMid meet' }, grp);
        img.addEventListener('error', function () { img.remove(); drawInitials(grp, n.name); });
      } else drawInitials(grp, n.name);
      txt(grp, 56, 24, truncate(n.name, 21), 'diagram-node-name');
      var sub = [];
      if (n.rate != null) sub.push(ctx.fmt(n.rate) + ' ' + ctx.t('perMin'));
      if (n.machines != null && n.machines > 0) sub.push('× ' + ctx.fmt(n.machines) + (n.machineName ? ' ' + truncate(n.machineName, 14) : ''));
      else if (n.isRaw) sub.push(ctx.t('rawMaterial'));
      else if (n.isFinal) sub.push(ctx.t('finalProduct'));
      txt(grp, 56, 42, truncate(sub.join(' · '), 30), 'diagram-node-sub');
      if (n.power != null && n.power > 0)
        txt(grp, 56, 57, ctx.fmt(n.power) + ' ' + ctx.t('mw'), 'diagram-node-power');
    });

    /* --- Zoom / pan --- */
    var view = { x: 0, y: 0, k: 1 };
    function apply() {
      world.setAttribute('transform', 'translate(' + view.x + ',' + view.y + ') scale(' + view.k + ')');
    }
    function fit() {
      var r = viewport.getBoundingClientRect();
      var w = Math.max(r.width, 280), h = Math.max(r.height, 320);
      view.k = Math.min(w / size.width, h / size.height, 1.4);
      if (!(view.k > 0)) view.k = 1;
      view.x = (w - size.width * view.k) / 2;
      view.y = (h - size.height * view.k) / 2;
      apply();
    }
    function zoomBy(f, cx, cy) {
      var r = viewport.getBoundingClientRect();
      cx = cx == null ? r.width / 2 : cx; cy = cy == null ? r.height / 2 : cy;
      var k2 = Math.max(0.12, Math.min(3.5, view.k * f));
      view.x = cx - (cx - view.x) * (k2 / view.k);
      view.y = cy - (cy - view.y) * (k2 / view.k);
      view.k = k2; apply();
    }
    viewport.addEventListener('wheel', function (ev) {
      ev.preventDefault();
      var r = viewport.getBoundingClientRect();
      zoomBy(ev.deltaY < 0 ? 1.12 : 1 / 1.12, ev.clientX - r.left, ev.clientY - r.top);
    }, { passive: false });
    var pointers = {}, pinchDist = 0, last = null;
    viewport.addEventListener('pointerdown', function (ev) {
      viewport.setPointerCapture(ev.pointerId);
      pointers[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      last = { x: ev.clientX, y: ev.clientY };
      viewport.classList.add('is-panning');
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
      } else if (last) {
        view.x += ev.clientX - last.x; view.y += ev.clientY - last.y;
        last = { x: ev.clientX, y: ev.clientY }; apply();
      }
    });
    function endPointer(ev) {
      delete pointers[ev.pointerId];
      if (!Object.keys(pointers).length) { last = null; pinchDist = 0; viewport.classList.remove('is-panning'); }
    }
    viewport.addEventListener('pointerup', endPointer);
    viewport.addEventListener('pointercancel', endPointer);
    viewport.addEventListener('dblclick', fit);

    requestAnimationFrame(fit);
    return { fit: fit, graph: g };
  }
  function drawInitials(grp, name) {
    el('circle', { cx: 28, cy: 32, r: 19, 'class': 'diagram-initials-bg' }, grp);
    txt(grp, 28, 37, initials(name), 'diagram-initials', 'middle');
  }

  window.Diagram = { render: render, normalize: normalize };
})();
