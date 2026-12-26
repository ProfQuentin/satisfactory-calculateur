/* map.js — carte interactive réelle du monde Satisfactory + bestiaire.
   Fond : img/map.jpg (wiki officiel), marqueurs : SAT_MAP (data-map.js,
   positions du niveau du jeu 1.2.4) — 459 nœuds de ressources par type et
   pureté, 118 puits + 17 cœurs, 31 geysers, 106 Somersloops, 298 sphères
   Mercer, 118 disques durs, 1 242 limaces de puissance.
   ctx = {t, fmt, localName, itemName, state, onCollectible(key, value),
          onMarkerCollected(key, id, collected)}
   state.collectibles = compteurs par catégorie ; state.collected = {id: true}
   pour le suivi marqueur par marqueur (synchronisé avec le compte). */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var DEFAULT_TOTALS = { somersloop: 106, mercer: 298, drives: 118, slugs: 1242 };
  var DEFAULT_ICONS = {
    somersloop: 'img/icons/somersloop.png',
    mercer: 'img/icons/mercer-sphere.png',
    drives: 'img/icons/hard-drive.png',
    slugs: 'img/icons/power-slug.png'
  };
  var KEY_ALIASES = {
    somersloops: 'somersloop', somersloop: 'somersloop',
    mercer: 'mercer', mercers: 'mercer', mercerSphere: 'mercer', mercerSpheres: 'mercer',
    'mercer-sphere': 'mercer',
    drives: 'drives', drive: 'drives', hardDrives: 'drives', hardDrive: 'drives',
    'hard-drive': 'drives',
    slugs: 'slugs', slug: 'slugs', powerSlugs: 'slugs', 'power-slug': 'slugs'
  };
  /* Couches de marqueurs : clé SAT_MAP, objet pour le nom localisé, couleur. */
  var NODE_LAYERS = [
    ['iron', 'iron-ore', '#c8ccd4'], ['copper', 'copper-ore', '#e08a4c'],
    ['limestone', 'limestone', '#e6ddc8'], ['coal', 'coal', '#4a4a52'],
    ['caterium', 'caterium-ore', '#f2c94c'], ['quartz', 'raw-quartz', '#f2a7c3'],
    ['sulfur', 'sulfur', '#f7e731'], ['bauxite', 'bauxite', '#c96f4a'],
    ['uranium', 'uranium', '#7ee787'], ['sam', 'sam', '#b388ff'],
    ['oil', 'crude-oil', '#8e6cc8']
  ];
  var WELL_LAYERS = [
    ['well-water', 'water', '#4cc3ff'], ['well-nitrogen', 'nitrogen-gas', '#7ee0d2'],
    ['well-oil', 'crude-oil', '#8e6cc8']
  ];
  var COLLECT_LAYERS = [
    ['somersloop', 'somersloop', 'img/icons/somersloop.png', true],
    ['mercer', 'mercer', 'img/icons/mercer-sphere.png', true],
    ['harddrive', 'drives', 'img/icons/hard-drive.png', true],
    ['slug-blue', 'slugs', 'img/icons/blue-power-slug.png', false],
    ['slug-yellow', 'slugs', 'img/icons/yellow-power-slug.png', false],
    ['slug-purple', 'slugs', 'img/icons/purple-power-slug.png', false]
  ];

  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function svgEl(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(n);
    return n;
  }
  function asArray(v) {
    if (!v) return [];
    if (Array.isArray(v)) return v;
    return Object.keys(v).map(function (k) {
      var o = v[k];
      return o && typeof o === 'object' ? Object.assign({ id: k }, o) : { id: k, value: o };
    });
  }
  function initials(name) {
    return String(name || '?').split(/[\s-]+/).filter(Boolean).slice(0, 2)
      .map(function (w) { return w.charAt(0).toUpperCase(); }).join('') || '?';
  }
  function iconImg(src, name, cls) {
    var wrap = h('span', 'icon-wrap ' + (cls || ''));
    if (src) {
      var img = document.createElement('img');
      img.src = src; img.alt = ''; img.loading = 'lazy';
      img.addEventListener('error', function () {
        wrap.innerHTML = ''; wrap.appendChild(h('span', 'icon-initials', initials(name)));
      });
      wrap.appendChild(img);
    } else wrap.appendChild(h('span', 'icon-initials', initials(name)));
    return wrap;
  }

  function collectibleDefs(world, ctx) {
    var raw = world && world.collectibles;
    var defs = {}, order = ['somersloop', 'mercer', 'drives', 'slugs'];
    order.forEach(function (k) {
      defs[k] = { key: k, total: DEFAULT_TOTALS[k], icon: DEFAULT_ICONS[k], name: ctx.t(k) };
    });
    asArray(raw).forEach(function (c) {
      if (!c) return;
      var key = KEY_ALIASES[c.id || c.key] || c.id || c.key;
      if (!key) return;
      if (!defs[key]) { defs[key] = { key: key, total: 0, icon: null, name: key }; order.push(key); }
      var total = parseInt(c.total != null ? c.total : c.count, 10);
      if (!isNaN(total) && total > 0) defs[key].total = total;
      if (c.icon) defs[key].icon = String(c.icon).indexOf('/') >= 0 ? c.icon : 'img/icons/' + c.icon;
      var nm = ctx.localName(c, null);
      if (nm && nm !== c.id) defs[key].name = nm;
    });
    if (raw && !Array.isArray(raw)) Object.keys(raw).forEach(function (k) {
      var key = KEY_ALIASES[k] || k;
      if (typeof raw[k] === 'number' && defs[key]) defs[key].total = raw[k];
    });
    return order.map(function (k) { return defs[k]; });
  }

  function render(container, world, ctx) {
    container.innerHTML = '';
    world = world || {};
    var creatures = asArray(world.creatures || world.bestiary);
    var defs = collectibleDefs(world, ctx);
    if (!ctx.state.collectibles) ctx.state.collectibles = {};
    if (!ctx.state.collected) ctx.state.collected = {};
    var MAP = (typeof SAT_MAP !== 'undefined') ? SAT_MAP : null;

    container.appendChild(h('p', 'hint', ctx.t('mapHint')));
    if (!MAP) {
      container.appendChild(h('p', 'empty-state', ctx.t('noData')));
      return { fit: function () {} };
    }
    var B = MAP.bounds, W = 1000, H = 1000;
    function px(x) { return (x - B.minX) / B.size * W; }
    function py(y) { return (y - B.minY) / B.size * H; }
    /* nom de biome localisé : correspondance par nom anglais avec data-world */
    var biomeLocal = {};
    asArray(world.biomes).forEach(function (b) {
      var en = b.name && b.name.en;
      if (en) biomeLocal[en] = ctx.localName(b, en);
    });
    function biomeName(idx) {
      var en = MAP.biomes[idx] || '';
      return biomeLocal[en] || en;
    }
    function layerLabel(key, itemId) {
      if (key === 'geyser') return ctx.t('geysers');
      if (key === 'cores') return ctx.t('wellCores');
      if (key.indexOf('well-') === 0) return ctx.t('resourceWell') + ' — ' + ctx.itemName(itemId);
      if (key === 'somersloop') return ctx.t('somersloop');
      if (key === 'mercer') return ctx.t('mercer');
      if (key === 'harddrive') return ctx.t('drives');
      if (key === 'slug-blue') return ctx.t('slugBlue');
      if (key === 'slug-yellow') return ctx.t('slugYellow');
      if (key === 'slug-purple') return ctx.t('slugPurple');
      return ctx.itemName(itemId);
    }

    /* --- Recherche --- */
    var searchWrap = h('div', 'map-search');
    var search = document.createElement('input');
    search.type = 'search'; search.placeholder = ctx.t('mapSearch');
    search.setAttribute('aria-label', ctx.t('mapSearch'));
    var searchResults = h('div', 'map-search-results');
    searchWrap.appendChild(search); searchWrap.appendChild(searchResults);
    container.appendChild(searchWrap);

    /* --- Filtres --- */
    var filtersWrap = document.createElement('details');
    filtersWrap.className = 'panel map-filters-wrap';
    if (window.innerWidth > 640) filtersWrap.open = true;
    var filtersSummary = h('summary', 'map-filters-summary', ctx.t('filters'));
    filtersWrap.appendChild(filtersSummary);
    var filters = h('div', 'map-filters');
    filtersWrap.appendChild(filters);
    var layerState = {};   /* key -> {on, group, purityFilter} */
    var purityOn = [true, true, true];
    var purityCbs = [];
    /* Tout afficher / tout masquer : couches + puretés d'un coup.
       Affichage seulement (rien n'est sauvegardé), donc pas de
       confirmation. « Masquer les collectés » reste un réglage à part. */
    var filterBulk = h('div', 'bulk-actions map-filter-bulk');
    var showAllBtn = h('button', 'btn btn-small', ctx.t('showAllLayers'));
    var hideAllBtn = h('button', 'btn btn-small btn-ghost', ctx.t('hideAllLayers'));
    function setAllLayers(on) {
      Object.keys(layerState).forEach(function (k) {
        layerState[k].on = on;
        if (layerState[k].checkbox) layerState[k].checkbox.checked = on;
      });
      purityOn = [on, on, on];
      purityCbs.forEach(function (cb) { cb.checked = on; });
      refreshMarkers();
    }
    showAllBtn.addEventListener('click', function () { setAllLayers(true); });
    hideAllBtn.addEventListener('click', function () { setAllLayers(false); });
    filterBulk.appendChild(showAllBtn); filterBulk.appendChild(hideAllBtn);
    filtersWrap.appendChild(filterBulk);
    var hideCollected = false;
    function filterGroup(titleKey) {
      var box = h('div', 'map-filter-group');
      box.appendChild(h('strong', 'map-filter-title', ctx.t(titleKey)));
      var list = h('div', 'map-filter-list');
      box.appendChild(list); filters.appendChild(box);
      return list;
    }
    function layerToggle(list, key, label, count, initial, color) {
      var lab = h('label', 'check-label');
      var cb = document.createElement('input');
      cb.type = 'checkbox'; cb.checked = initial;
      cb.dataset.layer = key;
      cb.addEventListener('change', function () {
        layerState[key].on = cb.checked; refreshMarkers();
      });
      lab.appendChild(cb);
      if (color) { var dot = h('span', 'biome-dot'); dot.style.background = color; lab.appendChild(dot); }
      lab.appendChild(h('span', null, label + ' (' + ctx.fmt(count, 0) + ')'));
      list.appendChild(lab);
      layerState[key] = { on: initial, checkbox: cb };
      return cb;
    }
    var resList = filterGroup('resources');
    NODE_LAYERS.forEach(function (l) {
      layerToggle(resList, l[0], layerLabel(l[0], l[1]), (MAP.layers[l[0]] || []).length, true, l[2]);
    });
    var purityBox = h('div', 'map-filter-group');
    purityBox.appendChild(h('strong', 'map-filter-title', ctx.t('purity')));
    var purityList = h('div', 'map-filter-list');
    ['impure', 'normal', 'pure'].forEach(function (p, i) {
      var lab = h('label', 'check-label');
      var cb = document.createElement('input');
      cb.type = 'checkbox'; cb.checked = true;
      cb.addEventListener('change', function () { purityOn[i] = cb.checked; refreshMarkers(); });
      purityCbs.push(cb);
      lab.appendChild(cb); lab.appendChild(h('span', null, ctx.t(p)));
      purityList.appendChild(lab);
    });
    purityBox.appendChild(purityList); filters.appendChild(purityBox);
    var wellList = filterGroup('wellsGeysers');
    WELL_LAYERS.forEach(function (l) {
      layerToggle(wellList, l[0], layerLabel(l[0], l[1]), (MAP.layers[l[0]] || []).length, true, l[2]);
    });
    layerToggle(wellList, 'cores', layerLabel('cores'), (MAP.layers.cores || []).length, true, '#ffd166');
    layerToggle(wellList, 'geyser', layerLabel('geyser'), (MAP.layers.geyser || []).length, true, '#ff9f6e');
    var collList = filterGroup('collectibles');
    COLLECT_LAYERS.forEach(function (l) {
      layerToggle(collList, l[0], layerLabel(l[0]), (MAP.layers[l[0]] || []).length, l[3], null);
    });
    var hideLab = h('label', 'check-label');
    var hideCb = document.createElement('input');
    hideCb.type = 'checkbox';
    hideCb.addEventListener('change', function () { hideCollected = hideCb.checked; refreshMarkers(); });
    hideLab.appendChild(hideCb); hideLab.appendChild(h('span', null, ctx.t('hideCollected')));
    collList.appendChild(hideLab);
    container.appendChild(filtersWrap);

    /* --- Carte --- */
    /* Coque plein écran : carte + boutons, sans la recherche ni les filtres. */
    var mapShell = h('div', 'map-shell');
    container.appendChild(mapShell);
    var viewport = h('div', 'map-viewport');
    mapShell.appendChild(viewport);
    var svg = svgEl('svg', { 'class': 'map-svg', role: 'img', 'aria-label': ctx.t('mapBestiary') }, viewport);
    var worldG = svgEl('g', null, svg);
    svgEl('rect', { x: -200, y: -200, width: W + 400, height: H + 400, 'class': 'map-sea' }, worldG);
    var mapImg = svgEl('image', { x: 0, y: 0, width: W, height: H, href: 'img/map.jpg',
      preserveAspectRatio: 'none', 'class': 'map-image' }, worldG);
    var labelLayer = svgEl('g', { 'class': 'map-labels' }, worldG);
    (MAP.labels || []).forEach(function (l) {
      var t = svgEl('text', { x: px(l[1]), y: py(l[2]), 'text-anchor': 'middle', 'class': 'map-biome-label' }, labelLayer);
      t.textContent = biomeName(l[0]);
    });
    var markerLayer = svgEl('g', { 'class': 'map-markers' }, worldG);
    var popup = h('div', 'map-popup'); popup.hidden = true;
    viewport.appendChild(popup);

    var markers = [];  /* {key, data, el, collectKey, id} */
    function isCollected(m) { return !!(m.id && ctx.state.collected[m.id]); }
    function addMarker(key, data, build) {
      var g = svgEl('g', { 'class': 'map-marker', 'data-layer': key }, markerLayer);
      var m = { key: key, data: data, el: g, id: null, collectKey: null };
      build(g, m);
      g.addEventListener('click', function (ev) { ev.stopPropagation(); openPopup(m); });
      markers.push(m);
      return m;
    }
    function nodeMarker(key, itemId, color) {
      (MAP.layers[key] || []).forEach(function (d) {
        addMarker(key, d, function (g, m) {
          m.itemId = itemId; m.purity = d[3];
          var c = svgEl('circle', { cx: px(d[0]), cy: py(d[1]), r: 8, fill: color,
            'class': 'map-node purity-' + d[3] }, g);
          m.shape = c;
          var title = svgEl('title', null, g);
          title.textContent = layerLabel(key, itemId) + ' — ' + ctx.t(['impure', 'normal', 'pure'][d[3]]);
        });
      });
    }
    NODE_LAYERS.forEach(function (l) { nodeMarker(l[0], l[1], l[2]); });
    WELL_LAYERS.forEach(function (l) { nodeMarker(l[0], l[1], l[2]); });
    (MAP.layers.geyser || []).forEach(function (d) {
      addMarker('geyser', d, function (g, m) {
        m.purity = d[3];
        m.shape = svgEl('circle', { cx: px(d[0]), cy: py(d[1]), r: 8, fill: '#ff9f6e',
          'class': 'map-node map-geyser purity-' + d[3] }, g);
      });
    });
    (MAP.layers.cores || []).forEach(function (d) {
      addMarker('cores', d, function (g, m) {
        m.coreType = d[3];
        m.shape = svgEl('rect', { x: px(d[0]) - 7, y: py(d[1]) - 7, width: 14, height: 14,
          fill: '#ffd166', 'class': 'map-core' }, g);
      });
    });
    COLLECT_LAYERS.forEach(function (l) {
      (MAP.layers[l[0]] || []).forEach(function (d) {
        addMarker(l[0], d, function (g, m) {
          m.id = d[3]; m.collectKey = l[1];
          var img = svgEl('image', { x: px(d[0]) - 11, y: py(d[1]) - 11, width: 22, height: 22,
            href: l[2], 'class': 'map-collect-icon' }, g);
          m.shape = img; m.cx = px(d[0]); m.cy = py(d[1]);
          var title = svgEl('title', null, g);
          title.textContent = layerLabel(l[0]);
        });
      });
    });

    /* zoom / pan */
    var view = { x: 0, y: 0, k: 1 };
    function apply() {
      worldG.setAttribute('transform', 'translate(' + view.x + ',' + view.y + ') scale(' + view.k + ')');
      var r = Math.max(3.2, Math.min(10, 7.5 / view.k));
      markers.forEach(function (m) {
        if (!m.shape) return;
        if (m.shape.tagName === 'circle') m.shape.setAttribute('r', r);
        else if (m.shape.tagName === 'image') {
          var s = Math.max(12, Math.min(30, 20 / view.k));
          m.shape.setAttribute('width', s); m.shape.setAttribute('height', s);
          m.shape.setAttribute('x', m.cx - s / 2); m.shape.setAttribute('y', m.cy - s / 2);
        } else if (m.shape.tagName === 'rect') {
          var s2 = r * 1.7;
          m.shape.setAttribute('width', s2); m.shape.setAttribute('height', s2);
          m.shape.setAttribute('x', px(m.data[0]) - s2 / 2);
          m.shape.setAttribute('y', py(m.data[1]) - s2 / 2);
        }
      });
      labelLayer.style.display = view.k > 2.6 ? 'none' : '';
    }
    function fit() {
      var r = viewport.getBoundingClientRect();
      var w = Math.max(r.width, 280), hh = Math.max(r.height, 300);
      view.k = Math.min(w / W, hh / H);
      view.x = (w - W * view.k) / 2; view.y = (hh - H * view.k) / 2;
      apply();
    }
    function zoomBy(f, cx, cy) {
      var r = viewport.getBoundingClientRect();
      cx = cx == null ? r.width / 2 : cx; cy = cy == null ? r.height / 2 : cy;
      var k2 = Math.max(0.2, Math.min(14, view.k * f));
      view.x = cx - (cx - view.x) * (k2 / view.k);
      view.y = cy - (cy - view.y) * (k2 / view.k);
      view.k = k2; apply();
    }
    function zoomTo(x, y, k) {
      var r = viewport.getBoundingClientRect();
      view.k = k || 2.4;
      view.x = r.width / 2 - px(x) * view.k;
      view.y = r.height / 2 - py(y) * view.k;
      apply();
    }
    function refreshMarkers() {
      markers.forEach(function (m) {
        var on = layerState[m.key] && layerState[m.key].on;
        if (on && m.purity != null && !purityOn[m.purity]) on = false;
        var collected = isCollected(m);
        if (on && collected && hideCollected) on = false;
        m.el.style.display = on ? '' : 'none';
        m.el.classList.toggle('is-collected', collected);
      });
    }

    /* popup marqueur */
    function openPopup(m) {
      var d = m.data;
      popup.innerHTML = '';
      var close = h('button', 'map-popup-close'); close.innerHTML = '<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      close.addEventListener('click', function () { popup.hidden = true; });
      popup.appendChild(close);
      var title = m.key === 'cores' ? layerLabel('cores') + ' — ' + ctx.itemName(
          m.coreType === 'water' ? 'water' : m.coreType === 'nitrogen' ? 'nitrogen-gas' : 'crude-oil')
        : layerLabel(m.key, m.itemId);
      popup.appendChild(h('strong', 'map-popup-title', title));
      var lines = [];
      if (m.purity != null) lines.push(ctx.t('purity') + ' : ' + ctx.t(['impure', 'normal', 'pure'][m.purity]));
      lines.push(ctx.t('biome') + ' : ' + biomeName(d[m.key === 'cores' ? 4 : (m.id ? 4 : 4)]));
      lines.push(ctx.t('coordinates') + ' : ' + ctx.fmt(d[0], 0) + ', ' + ctx.fmt(d[1], 0) +
        ' · ' + ctx.t('altitude') + ' ' + ctx.fmt(d[2], 0) + ' m');
      if (m.key === 'harddrive') {
        if (d[5] === 0) lines.push(ctx.t('unlockFree'));
        else if (d[5] === 1) lines.push(ctx.t('unlockPower') + ' : ' + ctx.fmt(d[6], 0) + ' MW');
        else lines.push(ctx.t('unlockItems') + ' : ' + ctx.fmt(d[6], 0) + ' × ' + (MAP.items[d[7]] || ''));
        var guards = d[8] >= 0 ? (MAP.guards[d[8]] || []) : [];
        if (guards.length) lines.push(ctx.t('guards') + ' : ' +
          guards.map(function (gi) { return MAP.threats[gi] || ''; }).filter(Boolean).join(', '));
      }
      lines.forEach(function (line) { popup.appendChild(h('p', 'map-popup-line', line)); });
      if (m.id && m.collectKey) {
        var collected = isCollected(m);
        var btn = h('button', 'btn btn-small' + (collected ? ' btn-ghost' : ''),
          collected ? ctx.t('markNotCollected') : ctx.t('markCollected'));
        btn.addEventListener('click', function () {
          var now = !isCollected(m);
          if (ctx.onMarkerCollected) ctx.onMarkerCollected(m.collectKey, m.id, now);
          refreshMarkers();
          openPopup(m);
          if (window.__satRefreshCounters) window.__satRefreshCounters();
        });
        popup.appendChild(btn);
      }
      popup.hidden = false;
    }
    viewport.addEventListener('click', function (ev) {
      if (ev.target === svg || ev.target === mapImg) popup.hidden = true;
    });

    var mapTools = h('div', 'map-tools');
    [['−', ctx.t('zoomOut'), 1 / 1.35], ['+', ctx.t('zoomIn'), 1.35]].forEach(function (b) {
      var btn = h('button', 'btn btn-small btn-ghost', b[0]);
      btn.title = b[1]; btn.setAttribute('aria-label', b[1]);
      btn.addEventListener('click', function () { zoomBy(b[2]); });
      mapTools.appendChild(btn);
    });
    var fitBtn = h('button', 'btn btn-small', ctx.t('fitScreen'));
    fitBtn.addEventListener('click', fit);
    mapTools.appendChild(fitBtn);
    if (window.FullscreenView) {
      var fsBtn = h('button', 'btn btn-small btn-ghost');
      var fsIcon = '<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
      var fsIconExit = '<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';
      var fsLabel = document.createElement('span');
      function syncFsBtn() {
        var on = window.FullscreenView.isActive(mapShell);
        fsBtn.innerHTML = on ? fsIconExit : fsIcon;
        fsLabel.textContent = ctx.t(on ? 'exitFullscreen' : 'fullscreen');
        fsBtn.appendChild(fsLabel);
        fsBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      }
      syncFsBtn();
      fsBtn.addEventListener('click', function () {
        window.FullscreenView.toggle(mapShell, {
          rotateText: ctx.t('rotatePhone'),
          onChange: function () {
            if (fsBtn.isConnected) syncFsBtn();
            requestAnimationFrame(fit);
            setTimeout(fit, 180);
          },
          onResize: function () { fit(); }
        });
      });
      mapTools.appendChild(fsBtn);
    }
    mapShell.appendChild(mapTools);
    viewport.addEventListener('wheel', function (ev) {
      ev.preventDefault();
      var r = viewport.getBoundingClientRect();
      zoomBy(ev.deltaY < 0 ? 1.16 : 1 / 1.16, ev.clientX - r.left, ev.clientY - r.top);
    }, { passive: false });
    var pointers = {}, pinch = 0, last = null;
    viewport.addEventListener('pointerdown', function (ev) {
      if (ev.target.closest && ev.target.closest('.map-marker, .map-popup')) return;
      viewport.setPointerCapture(ev.pointerId);
      pointers[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      last = { x: ev.clientX, y: ev.clientY };
    });
    viewport.addEventListener('pointermove', function (ev) {
      if (!pointers[ev.pointerId]) return;
      pointers[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      var ids = Object.keys(pointers);
      if (ids.length === 2) {
        var a = pointers[ids[0]], b = pointers[ids[1]];
        var dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch > 0 && dist > 0) {
          var r = viewport.getBoundingClientRect();
          zoomBy(dist / pinch, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
        }
        pinch = dist; last = null;
      } else if (last) {
        view.x += ev.clientX - last.x; view.y += ev.clientY - last.y;
        last = { x: ev.clientX, y: ev.clientY }; apply();
      }
    });
    function endP(ev) {
      delete pointers[ev.pointerId];
      if (!Object.keys(pointers).length) { last = null; pinch = 0; }
    }
    viewport.addEventListener('pointerup', endP);
    viewport.addEventListener('pointercancel', endP);
    viewport.addEventListener('dblclick', fit);

    /* recherche : couches + biomes */
    var searchIndex = [];
    NODE_LAYERS.concat(WELL_LAYERS).forEach(function (l) {
      searchIndex.push({ label: layerLabel(l[0], l[1]), key: l[0] });
    });
    [['geyser'], ['cores']].forEach(function (l) {
      searchIndex.push({ label: layerLabel(l[0]), key: l[0] });
    });
    COLLECT_LAYERS.forEach(function (l) {
      searchIndex.push({ label: layerLabel(l[0]), key: l[0] });
    });
    (MAP.labels || []).forEach(function (l) {
      searchIndex.push({ label: biomeName(l[0]), biome: l });
    });
    search.addEventListener('input', function () {
      var q = search.value.trim().toLowerCase();
      searchResults.innerHTML = '';
      if (q.length < 2) return;
      searchIndex.filter(function (e) { return e.label.toLowerCase().indexOf(q) >= 0; })
        .slice(0, 8).forEach(function (e) {
          var btn = h('button', 'btn btn-small btn-ghost', e.label);
          btn.addEventListener('click', function () {
            searchResults.innerHTML = '';
            if (e.biome) { zoomTo(e.biome[1], e.biome[2], 1.6); return; }
            if (layerState[e.key] && !layerState[e.key].on) {
              layerState[e.key].on = true;
              layerState[e.key].checkbox.checked = true;
              refreshMarkers();
            }
            var first = markers.filter(function (m) { return m.key === e.key; })[0];
            if (first) { zoomTo(first.data[0], first.data[1], 2.4); openPopup(first); }
          });
          searchResults.appendChild(btn);
        });
    });

    refreshMarkers();
    requestAnimationFrame(fit);
    /* --- Compteurs collectibles --- */
    var countersBox = h('div', 'panel');
    countersBox.appendChild(h('h2', 'sub-title', ctx.t('collectibles')));
    /* Tout marquer / tout décocher les collectibles : global ici, et par
       type sur chaque carte. Décocher efface une progression longue à
       refaire : confirmation dès qu'un compteur est > 0. Sauvegarde en
       une fois via ctx.onCollectiblesBulk (compte/local comme le reste). */
    var collectIds = {};
    COLLECT_LAYERS.forEach(function (l) {
      collectIds[l[1]] = collectIds[l[1]] || [];
      (MAP.layers[l[0]] || []).forEach(function (d) { if (d[3]) collectIds[l[1]].push(d[3]); });
    });
    var bulkStateRefreshers = [];
    function refreshBulkStates() { bulkStateRefreshers.forEach(function (f) { f(); }); }
    function setCollectibles(key, on) {
      var keys = key ? [key] : defs.map(function (d) { return d.key; });
      if (!on) {
        var current = keys.reduce(function (sum, k) {
          return sum + (parseInt(ctx.state.collectibles[k], 10) || 0);
        }, 0);
        if (current > 0 && !window.confirm(
            ctx.t('confirmUncheckCollectibles', { n: ctx.fmt(current, 0) }))) return;
      }
      var collected = Object.assign({}, ctx.state.collected);
      var counters = {};
      keys.forEach(function (k) {
        var def = defs.filter(function (d) { return d.key === k; })[0];
        (collectIds[k] || []).forEach(function (id) {
          if (on) collected[id] = true; else delete collected[id];
        });
        counters[k] = on ? (def ? def.total : (collectIds[k] || []).length) : 0;
      });
      if (ctx.onCollectiblesBulk) ctx.onCollectiblesBulk(collected, counters);
      else {
        ctx.state.collected = collected;
        Object.keys(counters).forEach(function (k) { ctx.state.collectibles[k] = counters[k]; });
      }
      refreshMarkers();
      counterRefreshers.forEach(function (f) { f(); });
      refreshBulkStates();
      if (ctx.toast) ctx.toast(ctx.t('collectiblesBulkDone'));
    }
    var collBulk = h('div', 'bulk-actions');
    var markAllBtn = h('button', 'btn btn-small', ctx.t('markAllCollected'));
    var unmarkAllBtn = h('button', 'btn btn-small btn-ghost', ctx.t('unmarkAllCollected'));
    markAllBtn.addEventListener('click', function () { setCollectibles(null, true); });
    unmarkAllBtn.addEventListener('click', function () { setCollectibles(null, false); });
    collBulk.appendChild(markAllBtn); collBulk.appendChild(unmarkAllBtn);
    countersBox.appendChild(collBulk);
    bulkStateRefreshers.push(function () {
      var allFull = defs.every(function (d) {
        return (parseInt(ctx.state.collectibles[d.key], 10) || 0) >= d.total;
      });
      var any = defs.some(function (d) {
        return (parseInt(ctx.state.collectibles[d.key], 10) || 0) > 0;
      });
      markAllBtn.disabled = allFull;
      unmarkAllBtn.disabled = !any;
    });
    var grid = h('div', 'collectibles-grid');
    var counterRefreshers = [];
    defs.forEach(function (def) {
      var card = h('div', 'collectible-card');
      card.appendChild(iconImg(def.icon, def.name, 'icon-lg'));
      var info = h('div', 'collectible-info');
      info.appendChild(h('strong', null, def.name));
      var value = clamp(ctx.state.collectibles[def.key] || 0, def.total);
      var line = h('div', 'collectible-line');
      var minus = h('button', 'btn btn-small btn-ghost', '−');
      var plus = h('button', 'btn btn-small btn-ghost', '+');
      var input = document.createElement('input');
      input.type = 'number'; input.min = '0'; input.max = String(def.total); input.value = String(value);
      input.setAttribute('aria-label', def.name);
      var totalSpan = h('span', 'collectible-total', '/ ' + ctx.fmt(def.total, 0));
      var bar = h('div', 'progress-bar'); var fill = h('div', 'progress-fill');
      bar.appendChild(fill);
      function refresh(v, notify) {
        value = clamp(v, def.total);
        input.value = String(value);
        fill.style.width = (def.total ? value / def.total * 100 : 0) + '%';
        card.classList.toggle('is-complete', def.total > 0 && value >= def.total);
        if (notify) ctx.onCollectible(def.key, value);
      }
      minus.addEventListener('click', function () { refresh(value - 1, true); refreshBulkStates(); });
      plus.addEventListener('click', function () { refresh(value + 1, true); refreshBulkStates(); });
      input.addEventListener('change', function () { refresh(parseInt(input.value, 10) || 0, true); refreshBulkStates(); });
      line.appendChild(minus); line.appendChild(input); line.appendChild(totalSpan); line.appendChild(plus);
      info.appendChild(line); info.appendChild(bar);
      var cardBulk = h('div', 'bulk-actions bulk-actions-card');
      var cardAll = h('button', 'btn btn-small btn-ghost', ctx.t('selectAll'));
      var cardNone = h('button', 'btn btn-small btn-ghost', ctx.t('deselectAll'));
      cardAll.addEventListener('click', function () { setCollectibles(def.key, true); });
      cardNone.addEventListener('click', function () { setCollectibles(def.key, false); });
      cardBulk.appendChild(cardAll); cardBulk.appendChild(cardNone);
      info.appendChild(cardBulk);
      bulkStateRefreshers.push(function () {
        var v = parseInt(ctx.state.collectibles[def.key], 10) || 0;
        cardAll.disabled = v >= def.total;
        cardNone.disabled = v <= 0;
      });
      card.appendChild(info);
      grid.appendChild(card);
      refresh(value, false);
      counterRefreshers.push(function () { refresh(ctx.state.collectibles[def.key] || 0, false); });
    });
    window.__satRefreshCounters = function () {
      counterRefreshers.forEach(function (f) { f(); });
      refreshBulkStates();
    };
    refreshBulkStates();
    countersBox.appendChild(grid);
    container.appendChild(countersBox);

    /* --- Bestiaire --- */
    var best = h('div', 'panel');
    best.appendChild(h('h2', 'sub-title', ctx.t('bestiary') + ' — ' + ctx.fmt(creatures.length, 0) + ' ' + ctx.t('creatures').toLowerCase()));
    if (!creatures.length) best.appendChild(h('p', 'empty-state', ctx.t('noData')));
    var bgrid = h('div', 'bestiary-grid');
    creatures.forEach(function (c) {
      var name = ctx.localName(c, c.id || '');
      var card = h('article', 'creature-card');
      var imgSrc = c.img || c.image || c.photo || null;
      if (imgSrc && String(imgSrc).indexOf('/') < 0) imgSrc = 'img/creatures/' + imgSrc;
      var media = h('div', 'creature-media');
      if (imgSrc) {
        var img = document.createElement('img');
        img.src = imgSrc; img.alt = name; img.loading = 'lazy';
        img.addEventListener('error', function () {
          media.innerHTML = ''; media.appendChild(h('span', 'icon-initials icon-initials-lg', initials(name)));
        });
        media.appendChild(img);
      } else media.appendChild(h('span', 'icon-initials icon-initials-lg', initials(name)));
      card.appendChild(media);
      var body = h('div', 'creature-body');
      body.appendChild(h('h3', null, name));
      var behavior = behaviorOf(c, ctx);
      if (behavior) {
        var badge = h('span', 'badge badge-' + behavior.key, behavior.label);
        body.appendChild(badge);
      }
      var stats = [];
      var hp = c.health != null ? c.health : c.hp;
      if (hp != null) stats.push(ctx.t('health') + ' : ' + ctx.fmt(hp, 0));
      if (c.damage != null) stats.push(ctx.t('damage') + ' : ' + ctx.fmt(c.damage, 0));
      if (stats.length) body.appendChild(h('p', 'creature-stats', stats.join(' · ')));
      var desc = typeof c.description === 'object' ? ctx.localName({ name: c.description }, '')
        : c.description || c.desc || '';
      if (desc) body.appendChild(h('p', 'creature-desc', desc));
      var drops = c.drops || c.loot;
      if (drops) {
        var dropText = (Array.isArray(drops) ? drops : [drops]).map(function (d) {
          return ctx.itemName ? ctx.itemName(d, d) : d;
        }).join(', ');
        body.appendChild(h('p', 'creature-drops', ctx.t('drops') + ' : ' + dropText));
      }
      if (c.habitat) body.appendChild(h('p', 'creature-desc', '📍 ' + c.habitat));
      card.appendChild(body);
      bgrid.appendChild(card);
    });
    best.appendChild(bgrid);
    container.appendChild(best);
    return { fit: fit };
  }
  function clamp(v, total) {
    v = parseInt(v, 10); if (isNaN(v) || v < 0) v = 0;
    if (total > 0 && v > total) v = total;
    return v;
  }
  function behaviorOf(c, ctx) {
    if (c.danger != null && !c.behavior) {
      if (c.danger >= 2) return { key: 'hostile', label: ctx.t('hostile') };
      if (c.danger === 1) return { key: 'neutral', label: ctx.t('neutral') };
      return { key: 'passive', label: ctx.t('passive') };
    }
    var raw = String(c.behavior || c.aggression || (c.hostile ? 'hostile' : c.passive ? 'passive' : '')).toLowerCase();
    if (!raw) return null;
    if (/hostile|aggress|hostil/.test(raw)) return { key: 'hostile', label: ctx.t('hostile') };
    if (/passive|passif|pacif/.test(raw)) return { key: 'passive', label: ctx.t('passive') };
    if (/neutral|neutre/.test(raw)) return { key: 'neutral', label: ctx.t('neutral') };
    return { key: 'neutral', label: raw };
  }

  window.MapView = { render: render, collectibleDefs: collectibleDefs, DEFAULT_TOTALS: DEFAULT_TOTALS };
})();
