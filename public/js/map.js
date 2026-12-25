/* map.js — carte schématique zoomable (biomes, collectibles) + bestiaire.
   Données tolérantes (SAT_WORLD) :
     biomes: [{id, name:{…}|name, x?,y?,w?,h?, color?, description?}]
     collectibles: {somersloop:{total,icon?}, mercer:{…}, drives:{…}, slugs:{…}}
                   | [{id|key, name, total|count, icon}]
     creatures|bestiary: [{id, name, img|image, health|hp, damage, hostile|behavior, description, drops}]
   ctx = {t, fmt, localName, state, onCollectible(key, value), iconFallback(name)}
   state.collectibles = {somersloop:n, mercer:n, drives:n, slugs:n} (clés libres tolérées) */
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
  var BIOME_COLORS = ['#3f6b4f', '#8a6d3b', '#5b7a99', '#7a4a56', '#4f7a72', '#96702f',
    '#5d5a8a', '#6e8a3f', '#99684a', '#476b8a', '#7d5a3a', '#557a4f', '#8a5a7a', '#3f7a7a',
    '#a07a3f', '#6a6e4f', '#7a6a99', '#4a8a6b', '#995a4a', '#5a7a3f'];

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
    /* compteurs simples {somersloop:106,…} */
    if (raw && !Array.isArray(raw)) Object.keys(raw).forEach(function (k) {
      var key = KEY_ALIASES[k] || k;
      if (typeof raw[k] === 'number' && defs[key]) defs[key].total = raw[k];
    });
    return order.map(function (k) { return defs[k]; });
  }

  function render(container, world, ctx) {
    container.innerHTML = '';
    world = world || {};
    var biomes = asArray(world.biomes);
    var creatures = asArray(world.creatures || world.bestiary);
    var defs = collectibleDefs(world, ctx);
    if (!ctx.state.collectibles) ctx.state.collectibles = {};

    container.appendChild(h('p', 'hint', ctx.t('mapHint')));

    /* Filtres */
    var filters = h('div', 'map-filters');
    var showBiomes = true, showCollectibles = true;
    function filterToggle(label, initial, onChange) {
      var lab = h('label', 'check-label');
      var cb = document.createElement('input');
      cb.type = 'checkbox'; cb.checked = initial;
      cb.addEventListener('change', function () { onChange(cb.checked); });
      lab.appendChild(cb); lab.appendChild(h('span', null, label));
      return lab;
    }
    filters.appendChild(h('strong', null, ctx.t('filters') + ' :'));
    filters.appendChild(filterToggle(ctx.t('showBiomes'), true, function (v) {
      showBiomes = v; biomeLayer.style.display = v ? '' : 'none';
      legend.style.display = v ? '' : 'none';
    }));
    filters.appendChild(filterToggle(ctx.t('showCollectibles'), true, function (v) {
      showCollectibles = v; countersBox.style.display = v ? '' : 'none';
    }));
    container.appendChild(filters);

    /* --- Carte schématique SVG --- */
    var viewport = h('div', 'map-viewport');
    container.appendChild(viewport);
    var W = 1000, H = 760;
    var svg = svgEl('svg', { 'class': 'map-svg', role: 'img', 'aria-label': ctx.t('mapBestiary') }, viewport);
    var worldG = svgEl('g', null, svg);
    /* fond + grille */
    svgEl('rect', { x: 0, y: 0, width: W, height: H, 'class': 'map-bg' }, worldG);
    for (var gx = 0; gx <= W; gx += 100) svgEl('line', { x1: gx, y1: 0, x2: gx, y2: H, 'class': 'map-grid' }, worldG);
    for (var gy = 0; gy <= H; gy += 100) svgEl('line', { x1: 0, y1: gy, x2: W, y2: gy, 'class': 'map-grid' }, worldG);

    var biomeLayer = svgEl('g', { 'class': 'map-biomes' }, worldG);
    var legend = h('ul', 'biome-legend');
    if (biomes.length) {
      var cols = Math.ceil(Math.sqrt(biomes.length * W / H));
      var rows = Math.ceil(biomes.length / cols);
      biomes.forEach(function (b, i) {
        var name = ctx.localName(b, b.id || '');
        var color = b.color || BIOME_COLORS[i % BIOME_COLORS.length];
        var hasPos = isFinite(b.x) && isFinite(b.y);
        /* positions normalisées 0..1 ou en pixels de la carte 1000×760 */
        var cx, cy, rx, ry;
        if (hasPos) {
          cx = b.x <= 1 ? b.x * W : b.x;
          cy = b.y <= 1 ? b.y * H : b.y;
          rx = (isFinite(b.w) ? (b.w <= 1 ? b.w * W : b.w) : W / cols) / 2;
          ry = (isFinite(b.h) ? (b.h <= 1 ? b.h * H : b.h) : H / rows) / 2;
        } else {
          var col = i % cols, row = Math.floor(i / cols);
          cx = (col + 0.5) * W / cols; cy = (row + 0.5) * H / rows;
          rx = W / cols / 2 - 6; ry = H / rows / 2 - 6;
        }
        var g = svgEl('g', { 'class': 'map-biome' }, biomeLayer);
        var title = svgEl('title', null, g);
        title.textContent = name + (b.description ? ' — ' + ctx.localName({ name: b.description }, '') : '');
        svgEl('ellipse', { cx: cx, cy: cy, rx: Math.max(rx, 30), ry: Math.max(ry, 24), fill: color }, g);
        var label = svgEl('text', { x: cx, y: cy + 4, 'text-anchor': 'middle', 'class': 'map-biome-label' }, g);
        label.textContent = name.length > 22 ? name.slice(0, 21) + '…' : name;
        var li = h('li');
        var dot = h('span', 'biome-dot'); dot.style.background = color;
        li.appendChild(dot); li.appendChild(h('span', null, name));
        legend.appendChild(li);
      });
    } else {
      var t = svgEl('text', { x: W / 2, y: H / 2, 'text-anchor': 'middle', 'class': 'map-empty' }, biomeLayer);
      t.textContent = ctx.t('noData');
    }

    /* zoom / pan carte */
    var view = { x: 0, y: 0, k: 1 };
    function apply() { worldG.setAttribute('transform', 'translate(' + view.x + ',' + view.y + ') scale(' + view.k + ')'); }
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
      var k2 = Math.max(0.15, Math.min(6, view.k * f));
      view.x = cx - (cx - view.x) * (k2 / view.k);
      view.y = cy - (cy - view.y) * (k2 / view.k);
      view.k = k2; apply();
    }
    var mapTools = h('div', 'map-tools');
    [['−', ctx.t('zoomOut'), 1 / 1.3], ['+', ctx.t('zoomIn'), 1.3]].forEach(function (b) {
      var btn = h('button', 'btn btn-small btn-ghost', b[0]);
      btn.title = b[1]; btn.setAttribute('aria-label', b[1]);
      btn.addEventListener('click', function () { zoomBy(b[2]); });
      mapTools.appendChild(btn);
    });
    var fitBtn = h('button', 'btn btn-small', ctx.t('fitScreen'));
    fitBtn.addEventListener('click', fit);
    mapTools.appendChild(fitBtn);
    container.appendChild(mapTools);
    viewport.addEventListener('wheel', function (ev) {
      ev.preventDefault();
      var r = viewport.getBoundingClientRect();
      zoomBy(ev.deltaY < 0 ? 1.15 : 1 / 1.15, ev.clientX - r.left, ev.clientY - r.top);
    }, { passive: false });
    var pointers = {}, pinch = 0, last = null;
    viewport.addEventListener('pointerdown', function (ev) {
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
    requestAnimationFrame(fit);
    container.appendChild(legend);

    /* --- Compteurs collectibles --- */
    var countersBox = h('div', 'panel');
    countersBox.appendChild(h('h2', 'sub-title', ctx.t('collectibles')));
    var grid = h('div', 'collectibles-grid');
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
      minus.addEventListener('click', function () { refresh(value - 1, true); });
      plus.addEventListener('click', function () { refresh(value + 1, true); });
      input.addEventListener('change', function () { refresh(parseInt(input.value, 10) || 0, true); });
      line.appendChild(minus); line.appendChild(input); line.appendChild(totalSpan); line.appendChild(plus);
      info.appendChild(line); info.appendChild(bar);
      card.appendChild(info);
      grid.appendChild(card);
      refresh(value, false);
    });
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
