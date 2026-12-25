/* Partage de plan par lien : tout le plan est encodé dans le fragment
   d'URL (#plan=...), donc rien n'est envoyé au serveur.
   Fonctions pures (testables en Node), utilisées par app.js.

   Format v1 (JSON minifié, clés courtes, base64url) :
     { v:1,
       p:[[itemId, débit], ...],            // 1 à 8 plans
       r:{ itemId: altRecipeId, ... },      // recettes alternatives choisies
       o:[foreuse, convoyeur, tuyau, pureté(0/1/2), boostExt, boostMach],
       d:{ itemId:[x, y], ... },            // blocs déplacés à la main
       b:{ itemId: % },                     // boost par bloc (100-250)
       m:0|1,                               // mode : 0 normal, 1 inversé
       g:{ rawId:[nb, pureté(0/1/2)]        // gisements (mode inversé)
           ou rawId:[0, 0, débit] },        // récolte : débit direct
       t:[itemId, débit] }                  // débit visé tapé sur un bloc
   r, d, b, g sont omis quand ils sont vides, m quand il vaut 0.
   Anciens liens sans b/m/g : mode normal, aucun boost par bloc.
   Ancien format toléré (v0, celui des plans sauvegardés du compte) :
     { plans:[{itemId, rate}], options:{...}, diagramPositions:{...} } */
(function (global) {
  'use strict';

  var MAX_PLANS = 8;
  var ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
  var PURITIES = ['impure', 'normal', 'pure'];

  function clampInt(v, min, max, fallback) {
    var n = parseInt(v, 10);
    if (!isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }
  function clampClock(v) {
    var n = parseFloat(v);
    if (!isFinite(n)) return 100;
    return Math.min(250, Math.max(100, n));
  }
  function validId(v) { return typeof v === 'string' && ID_RE.test(v); }

  /* Nettoie un plan venu d'un lien (ou du site avant encodage).
     Retourne null si rien d'exploitable : lien corrompu, tronqué,
     version future inconnue, aucun plan valide. */
  function sanitizeSharedPlan(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    if (raw.v != null && raw.v !== 1) return null; /* version inconnue */

    var rawPlans = null, rawChoices = null, rawOptions = null, rawPos = null;
    var rawNodeClocks = null, rawMode = null, rawDeposits = null, rawDriven = null;
    if (Array.isArray(raw.p)) { /* format v1 compact */
      rawPlans = raw.p.map(function (p) {
        return Array.isArray(p) ? { itemId: p[0], rate: p[1] } : null;
      });
      rawChoices = raw.r;
      if (Array.isArray(raw.o)) {
        rawOptions = {
          minerMk: raw.o[0], beltMk: raw.o[1], pipeMk: raw.o[2],
          purity: PURITIES[raw.o[3]] || 'normal',
          overclockExtractors: raw.o[4], overclockMachines: raw.o[5]
        };
      }
      rawPos = raw.d;
      rawNodeClocks = raw.b;
      rawMode = raw.m;
      rawDeposits = raw.g;
      rawDriven = raw.t;
    } else if (Array.isArray(raw.plans)) { /* ancien format v0 */
      rawPlans = raw.plans;
      rawOptions = raw.options || {};
      rawChoices = rawOptions.recipeChoices;
      rawPos = raw.diagramPositions;
      rawNodeClocks = raw.nodeClocks || rawOptions.nodeClocks;
      rawMode = raw.calcMode != null ? raw.calcMode : rawOptions.calcMode;
      rawDeposits = raw.deposits || rawOptions.deposits;
      rawDriven = raw.drivenTarget || rawOptions.drivenTarget;
    } else {
      return null;
    }

    var plans = [];
    rawPlans.slice(0, MAX_PLANS).forEach(function (p) {
      if (!p) return;
      var itemId = p.itemId || p.item || p.id;
      var rate = parseFloat(p.rate);
      if (validId(itemId) && isFinite(rate) && rate > 0 && rate <= 1000000) {
        plans.push({ itemId: itemId, rate: rate });
      }
    });
    if (!plans.length) return null;

    var recipeChoices = {};
    if (rawChoices && typeof rawChoices === 'object' && !Array.isArray(rawChoices)) {
      Object.keys(rawChoices).slice(0, 200).forEach(function (itemId) {
        if (validId(itemId) && validId(rawChoices[itemId])) {
          recipeChoices[itemId] = rawChoices[itemId];
        }
      });
    }

    var o = rawOptions || {};
    var options = {
      minerMk: clampInt(o.minerMk, 1, 3, 2),
      beltMk: clampInt(o.beltMk, 1, 6, 4),
      pipeMk: clampInt(o.pipeMk, 1, 2, 2),
      purity: PURITIES.indexOf(o.purity) >= 0 ? o.purity : 'normal',
      overclockExtractors: clampClock(o.overclockExtractors),
      overclockMachines: clampClock(o.overclockMachines),
      recipeChoices: recipeChoices
    };

    var diagramPositions = {};
    if (rawPos && typeof rawPos === 'object' && !Array.isArray(rawPos)) {
      Object.keys(rawPos).slice(0, 300).forEach(function (itemId) {
        if (!validId(itemId)) return;
        var v = rawPos[itemId];
        var x = Array.isArray(v) ? parseFloat(v[0]) : parseFloat(v && v.x);
        var y = Array.isArray(v) ? parseFloat(v[1]) : parseFloat(v && v.y);
        if (isFinite(x) && isFinite(y)) {
          diagramPositions[itemId] = {
            x: Math.min(100000, Math.max(-100000, x)),
            y: Math.min(100000, Math.max(-100000, y))
          };
        }
      });
    }

    /* Boost par bloc : seuls les % 100-250 sur des ids valides passent. */
    var nodeClocks = {};
    if (rawNodeClocks && typeof rawNodeClocks === 'object' && !Array.isArray(rawNodeClocks)) {
      Object.keys(rawNodeClocks).slice(0, 200).forEach(function (itemId) {
        var c = parseFloat(rawNodeClocks[itemId]);
        if (validId(itemId) && isFinite(c) && c >= 100 && c <= 250) nodeClocks[itemId] = c;
      });
    }
    var calcMode = (rawMode === 1 || rawMode === 'inverse') ? 'inverse' : 'normal';
    /* Gisements du mode inversé. */
    var deposits = {};
    if (rawDeposits && typeof rawDeposits === 'object' && !Array.isArray(rawDeposits)) {
      Object.keys(rawDeposits).slice(0, 50).forEach(function (rawId) {
        if (!validId(rawId)) return;
        var v = rawDeposits[rawId];
        var dep = null;
        if (Array.isArray(v)) {
          dep = { count: parseFloat(v[0]), purity: PURITIES[v[1]] || 'normal',
                  rate: parseFloat(v[2]) };
        } else if (v && typeof v === 'object') {
          dep = { count: parseFloat(v.count),
                  purity: PURITIES.indexOf(v.purity) >= 0 ? v.purity : 'normal',
                  rate: parseFloat(v.rate) };
        }
        if (!dep) return;
        var clean = { count: 0, purity: dep.purity };
        if (isFinite(dep.count) && dep.count > 0 && dep.count <= 10000) clean.count = dep.count;
        if (isFinite(dep.rate) && dep.rate > 0 && dep.rate <= 1000000) clean.rate = dep.rate;
        if (clean.count > 0 || clean.rate > 0) deposits[rawId] = clean;
      });
    }

    /* Débit visé sur un bloc : [itemId, débit] ou {itemId, rate}. */
    var drivenTarget = null;
    if (Array.isArray(rawDriven)) {
      if (validId(rawDriven[0]) && isFinite(parseFloat(rawDriven[1])) &&
          parseFloat(rawDriven[1]) > 0 && parseFloat(rawDriven[1]) <= 1000000)
        drivenTarget = { itemId: rawDriven[0], rate: parseFloat(rawDriven[1]) };
    } else if (rawDriven && typeof rawDriven === 'object') {
      var dr = parseFloat(rawDriven.rate);
      if (validId(rawDriven.itemId) && isFinite(dr) && dr > 0 && dr <= 1000000)
        drivenTarget = { itemId: rawDriven.itemId, rate: dr };
    }
    if (drivenTarget) calcMode = 'inverse';
    return { plans: plans, options: options, diagramPositions: diagramPositions,
             nodeClocks: nodeClocks, calcMode: calcMode, deposits: deposits,
             drivenTarget: drivenTarget };
  }

  /* ---- base64url UTF-8, sans dépendance ---- */
  function bytesToBase64Url(bytes) {
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    var b64 = typeof btoa === 'function'
      ? btoa(bin)
      : Buffer.from(bin, 'binary').toString('base64');
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function base64UrlToBytes(text) {
    var b64 = String(text).replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    var bin = typeof atob === 'function'
      ? atob(b64)
      : Buffer.from(b64, 'base64').toString('binary');
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  function utf8Encode(text) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(text);
    var bin = unescape(encodeURIComponent(text));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  function utf8Decode(bytes) {
    if (typeof TextDecoder !== 'undefined') return new TextDecoder().decode(bytes);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return decodeURIComponent(escape(bin));
  }

  /* payload : { plans:[{itemId,rate}], options:{...}, diagramPositions:{} }
     Retourne la chaîne à mettre après #plan= , ou null si plan invalide. */
  function encodePlan(payload) {
    var clean = sanitizeSharedPlan({
      plans: payload && payload.plans,
      options: payload && payload.options,
      diagramPositions: payload && payload.diagramPositions,
      nodeClocks: payload && payload.nodeClocks,
      calcMode: payload && payload.calcMode,
      deposits: payload && payload.deposits,
      drivenTarget: payload && payload.drivenTarget
    });
    if (!clean) return null;
    var compact = {
      v: 1,
      p: clean.plans.map(function (p) { return [p.itemId, p.rate]; }),
      o: [clean.options.minerMk, clean.options.beltMk, clean.options.pipeMk,
        PURITIES.indexOf(clean.options.purity),
        clean.options.overclockExtractors, clean.options.overclockMachines]
    };
    if (Object.keys(clean.options.recipeChoices).length) {
      compact.r = clean.options.recipeChoices;
    }
    var boostKeys = Object.keys(clean.nodeClocks);
    if (boostKeys.length) compact.b = clean.nodeClocks;
    if (clean.calcMode === 'inverse') {
      compact.m = 1;
      if (clean.drivenTarget) compact.t = [clean.drivenTarget.itemId, clean.drivenTarget.rate];
      var depKeys = Object.keys(clean.deposits);
      if (depKeys.length) {
        compact.g = {};
        depKeys.forEach(function (k) {
          var d = clean.deposits[k];
          compact.g[k] = d.rate > 0 && !(d.count > 0)
            ? [0, 0, d.rate]
            : [d.count, PURITIES.indexOf(d.purity)];
        });
      }
    }
    var posKeys = Object.keys(clean.diagramPositions);
    if (posKeys.length) {
      compact.d = {};
      posKeys.forEach(function (k) {
        var v = clean.diagramPositions[k];
        compact.d[k] = [Math.round(v.x), Math.round(v.y)];
      });
    }
    return bytesToBase64Url(utf8Encode(JSON.stringify(compact)));
  }

  /* Chaîne après #plan= -> plan nettoyé, ou null si lien illisible. */
  function decodePlan(text) {
    if (typeof text !== 'string' || !text || text.length > 20000) return null;
    if (!/^[A-Za-z0-9_-]+$/.test(text)) return null;
    try {
      return sanitizeSharedPlan(JSON.parse(utf8Decode(base64UrlToBytes(text))));
    } catch (e) {
      return null;
    }
  }

  /* Extrait le plan d'un fragment d'URL complet ("#plan=...").
     Retourne { present:false } si pas de plan dans le lien,
     { present:true, plan:null } si lien de plan corrompu. */
  function planFromHash(hash) {
    var m = /^#plan=([A-Za-z0-9_-]+)$/.exec(String(hash || ''));
    if (!m) {
      return { present: /^#plan=/.test(String(hash || '')), plan: null };
    }
    return { present: true, plan: decodePlan(m[1]) };
  }

  var api = {
    MAX_PLANS: MAX_PLANS,
    sanitizeSharedPlan: sanitizeSharedPlan,
    encodePlan: encodePlan,
    decodePlan: decodePlan,
    planFromHash: planFromHash
  };
  global.SAT_SHARE = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
