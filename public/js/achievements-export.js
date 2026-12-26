/* achievements-export.js — image partageable des succès/trophées.
   Construit un SVG autonome (fond sombre du site, accents orange, logo SC)
   montrant obtenus et manquants, à convertir en PNG par app.js.
   Aucune ressource externe : le logo arrive en data URI. */
(function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* Découpe un texte en lignes d'au plus maxChars, maxLines lignes,
     dernière ligne tronquée avec … si nécessaire. */
  function wrapText(text, maxChars, maxLines) {
    var words = String(text || '').split(/\s+/).filter(Boolean);
    var lines = [], cur = '';
    words.forEach(function (w) {
      if (!cur) { cur = w; return; }
      if ((cur + ' ' + w).length <= maxChars) cur += ' ' + w;
      else { lines.push(cur); cur = w; }
    });
    if (cur) lines.push(cur);
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      var last = lines[maxLines - 1];
      if (last.length > maxChars - 1) last = last.slice(0, maxChars - 1);
      lines[maxLines - 1] = last.replace(/[\s,.;:]+$/, '') + '…';
    }
    return lines.length ? lines : [''];
  }
  function slugify(s) {
    return String(s || '').toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'pionnier';
  }
  function filename(platform, username) {
    return 'succes-satisfactory-' + slugify(platform) +
      (username ? '-' + slugify(username) : '') + '.png';
  }

  /* opts: {title, platformLabel, username, dateLabel, doneCount, total,
     percentText, earnedLabel, missingLabel, siteAddress, logo,
     items: [{name, desc, done, platinum}]} */
  function buildSvg(opts) {
    var items = opts.items || [];
    var W = 1680, M = 56, COLS = 3, GAP = 18;
    var colW = (W - M * 2 - GAP * (COLS - 1)) / COLS; /* 510 */
    var rowH = 112, headerH = 236, footerH = 72;
    var rows = Math.max(1, Math.ceil(items.length / COLS));
    var H = headerH + rows * rowH + (rows - 1) * GAP + footerH;
    var pct = opts.total ? Math.round(1000 * opts.doneCount / opts.total) / 10 : 0;
    var barW = W - M * 2 - 360;
    var out = [];
    out.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H +
      '" viewBox="0 0 ' + W + ' ' + H + '">');
    out.push('<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#1b1e26"/><stop offset="1" stop-color="#101218"/>' +
      '</linearGradient></defs>');
    out.push('<rect width="' + W + '" height="' + H + '" fill="url(#bg)"/>');
    /* Grille discrète façon plan, comme le schéma */
    for (var gx = M; gx < W - M; gx += 42)
      for (var gy = 42; gy < H - 30; gy += 42)
        out.push('<circle cx="' + gx + '" cy="' + gy + '" r="1.6" fill="#ffffff" opacity="0.05"/>');
    out.push('<rect x="14" y="14" width="' + (W - 28) + '" height="' + (H - 28) +
      '" fill="none" stroke="#fa9549" stroke-width="3" rx="18"/>');

    /* En-tête : logo, titre, pseudo, plateforme, date */
    if (opts.logo)
      out.push('<image href="' + opts.logo + '" x="' + M + '" y="44" width="104" height="104"/>');
    var tx = M + (opts.logo ? 128 : 0);
    out.push('<text x="' + tx + '" y="92" font-family="Arial, Helvetica, sans-serif" ' +
      'font-size="52" font-weight="800" fill="#ffffff">' + esc(opts.title) + '</text>');
    var sub = [opts.platformLabel, opts.username, opts.dateLabel].filter(Boolean).join('  ·  ');
    out.push('<text x="' + tx + '" y="134" font-family="Arial, Helvetica, sans-serif" ' +
      'font-size="30" fill="#ffb340">' + esc(sub) + '</text>');

    /* Compteur + barre de progression + légende */
    var cy = 196;
    out.push('<text x="' + M + '" y="' + (cy + 8) + '" font-family="Arial, Helvetica, sans-serif" ' +
      'font-size="44" font-weight="800" fill="#fa9549">' +
      esc(opts.doneCount + ' / ' + opts.total) + '</text>');
    out.push('<text x="' + (M + 230) + '" y="' + (cy + 8) + '" font-family="Arial, Helvetica, sans-serif" ' +
      'font-size="32" fill="#c9ced9">' + esc(opts.percentText || (pct + ' %')) + '</text>');
    var barX = M + 360;
    out.push('<rect x="' + barX + '" y="' + (cy - 16) + '" width="' + barW +
      '" height="22" rx="11" fill="#2a2e3a"/>');
    if (pct > 0)
      out.push('<rect x="' + barX + '" y="' + (cy - 16) + '" width="' +
        Math.max(22, barW * pct / 100) + '" height="22" rx="11" fill="#fa9549"/>');
    /* Légende obtenus / manquants, à droite de l'en-tête */
    var lx = W - M - 430;
    out.push('<rect x="' + lx + '" y="58" width="30" height="30" rx="7" fill="#fa9549"/>' +
      '<path d="M' + (lx + 7) + ' 73 l6 6 l11 -13" fill="none" stroke="#ffffff" stroke-width="4" ' +
      'stroke-linecap="round" stroke-linejoin="round"/>' +
      '<text x="' + (lx + 42) + '" y="83" font-family="Arial, Helvetica, sans-serif" ' +
      'font-size="28" fill="#e8ebf2">' + esc(opts.earnedLabel) + '</text>');
    out.push('<rect x="' + lx + '" y="104" width="30" height="30" rx="7" fill="none" ' +
      'stroke="#5b6274" stroke-width="3"/>' +
      '<text x="' + (lx + 42) + '" y="129" font-family="Arial, Helvetica, sans-serif" ' +
      'font-size="28" fill="#9aa1b1">' + esc(opts.missingLabel) + '</text>');

    /* Grille des succès */
    items.forEach(function (it, i) {
      var col = i % COLS, row = Math.floor(i / COLS);
      var x = M + col * (colW + GAP), y = headerH + row * (rowH + GAP);
      var done = !!it.done;
      var border = it.platinum ? '#8fd8e8' : (done ? '#4caf50' : '#333947');
      var fill = done ? 'rgba(76,175,80,0.13)' : '#1c1f27';
      out.push('<rect x="' + x + '" y="' + y + '" width="' + colW + '" height="' + rowH +
        '" rx="14" fill="' + fill + '" stroke="' + border + '" stroke-width="' +
        (it.platinum ? 3 : 2) + '"/>');
      /* Case à cocher */
      var bx = x + 18, by = y + 20;
      if (done) {
        out.push('<rect x="' + bx + '" y="' + by + '" width="34" height="34" rx="8" fill="#fa9549"/>' +
          '<path d="M' + (bx + 8) + ' ' + (by + 18) + ' l7 7 l12 -15" fill="none" ' +
          'stroke="#ffffff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>');
      } else {
        out.push('<rect x="' + bx + '" y="' + by + '" width="34" height="34" rx="8" fill="none" ' +
          'stroke="#5b6274" stroke-width="3"/>');
      }
      /* Médaille */
      var mx = x + colW - 38, my = y + 38;
      out.push('<circle cx="' + mx + '" cy="' + my + '" r="17" fill="' +
        (done ? '#ffb340' : '#2a2e3a') + '" stroke="' + (done ? '#fa9549' : '#454c5e') +
        '" stroke-width="3"/>' +
        '<path d="M' + (mx - 7) + ' ' + (my + 13) + ' l-5 16 M' + (mx + 7) + ' ' + (my + 13) +
        ' l5 16" stroke="' + (done ? '#e05252' : '#454c5e') + '" stroke-width="5" stroke-linecap="round"/>');
      /* Nom (2 lignes max) + description (1 ligne) */
      var nameLines = wrapText(it.name, 24, 2);
      var nameColor = done ? '#ffffff' : '#aeb5c4';
      nameLines.forEach(function (line, li) {
        out.push('<text x="' + (x + 68) + '" y="' + (y + 38 + li * 28) +
          '" font-family="Arial, Helvetica, sans-serif" font-size="26" font-weight="700" fill="' +
          nameColor + '">' + esc(line) + '</text>');
      });
      var descLines = wrapText(it.desc, 36, nameLines.length > 1 ? 1 : 2);
      descLines.forEach(function (line, li) {
        out.push('<text x="' + (x + 68) + '" y="' + (y + 38 + nameLines.length * 28 + 6 + li * 24) +
          '" font-family="Arial, Helvetica, sans-serif" font-size="20" fill="' +
          (done ? '#c9ced9' : '#7d8496') + '">' + esc(line) + '</text>');
      });
    });

    /* Pied : adresse du site */
    out.push('<text x="' + (W / 2) + '" y="' + (H - 34) + '" text-anchor="middle" ' +
      'font-family="Arial, Helvetica, sans-serif" font-size="27" font-weight="700" ' +
      'fill="#fa9549">' + esc(opts.siteAddress || '') + '</text>');
    out.push('</svg>');
    return { svg: out.join(''), width: W, height: H };
  }

  window.SAT_ACH_EXPORT = { buildSvg: buildSvg, filename: filename, wrapText: wrapText };
})();
