/* progress.js — sauvegarde de la progression (recettes alternatives
   débloquées, palier, succès, collectibles, réglages).
   Fonctions pures, testables en Node, utilisées par app.js.

   Règle d'or (retour Quentin, 27/12) : on ne perd jamais une coche.
   - Invité : tout est gardé dans le navigateur (localStorage), pas
     seulement les réglages comme avant.
   - Connexion après des coches en invité : FUSION (union) entre
     l'état local et l'état du compte, jamais d'écrasement silencieux.
   - Décocher reste possible : la fusion ne se fait qu'au moment de
     la connexion, ensuite l'état courant fait foi partout. */
(function (global) {
  'use strict';

  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }

  function cleanIdList(v) {
    if (!Array.isArray(v)) return [];
    var seen = {}, out = [];
    v.forEach(function (id) {
      id = String(id == null ? '' : id);
      if (id && !seen[id]) { seen[id] = true; out.push(id); }
    });
    return out;
  }
  function cleanBoolMap(v) {
    var out = {};
    if (!isObj(v)) return out;
    Object.keys(v).forEach(function (k) { if (v[k]) out[k] = true; });
    return out;
  }
  function cleanAchievements(v) {
    var out = { pc: {}, ps5: {} };
    if (Array.isArray(v)) { /* ancien format plat */
      cleanIdList(v).forEach(function (id) { out.pc[id] = true; out.ps5[id] = true; });
      return out;
    }
    if (!isObj(v)) return out;
    if (v.pc || v.ps5) {
      out.pc = cleanBoolMap(v.pc);
      out.ps5 = cleanBoolMap(v.ps5);
    } else {
      Object.keys(v).forEach(function (k) {
        if (v[k]) { out.pc[k] = true; out.ps5[k] = true; }
      });
    }
    return out;
  }
  function cleanCounters(v) {
    var out = {};
    if (!isObj(v)) return out;
    Object.keys(v).forEach(function (k) {
      var n = parseInt(v[k], 10);
      if (isFinite(n) && n > 0) out[k] = n;
    });
    return out;
  }
  function cleanTier(v) {
    if (v === null || v === undefined) return null;
    var n = parseInt(v, 10);
    return isFinite(n) && n >= 0 && n <= 9 ? n : null;
  }

  /* Nettoie un état venu du navigateur, du compte ou d'un code importé.
     Retourne toujours un état complet et sûr. */
  function sanitizeState(raw) {
    var s = isObj(raw) ? raw : {};
    return {
      tier: cleanTier(s.tier),
      altUnlocked: cleanIdList(s.altUnlocked),
      achievements: cleanAchievements(s.achievements),
      collectibles: cleanCounters(s.collectibles),
      collected: cleanBoolMap(s.collected),
      settings: isObj(s.settings) ? s.settings : null
    };
  }

  function unionList(a, b) { return cleanIdList((a || []).concat(b || [])); }
  function unionMap(a, b) {
    var out = cleanBoolMap(a);
    Object.keys(cleanBoolMap(b)).forEach(function (k) { out[k] = true; });
    return out;
  }

  /* Fusion sans perte local + compte, au moment de la connexion :
     - recettes débloquées, succès, collectibles cochés : union ;
     - compteurs de collectibles : le plus grand des deux ;
     - palier : le plus avancé des deux (null = aucun filtre) ;
     - réglages : ceux du compte s'ils existent (ils suivent
       l'utilisateur d'un appareil à l'autre), sinon ceux du navigateur. */
  function mergeStates(local, server) {
    var l = sanitizeState(local), s = sanitizeState(server);
    var collectibles = {};
    [l.collectibles, s.collectibles].forEach(function (map) {
      Object.keys(map).forEach(function (k) {
        collectibles[k] = Math.max(collectibles[k] || 0, map[k]);
      });
    });
    return {
      tier: l.tier === null ? s.tier
        : s.tier === null ? l.tier
        : Math.max(l.tier, s.tier),
      altUnlocked: unionList(l.altUnlocked, s.altUnlocked),
      achievements: {
        pc: unionMap(l.achievements.pc, s.achievements.pc),
        ps5: unionMap(l.achievements.ps5, s.achievements.ps5)
      },
      collectibles: collectibles,
      collected: unionMap(l.collected, s.collected),
      settings: s.settings || l.settings
    };
  }

  /* Filtre des recettes alternatives : 'all' | 'unlocked' | 'locked'.
     Combinable avec la recherche et les catégories (appliqué après). */
  function filterAlt(list, unlockedIds, mode) {
    var unlocked = {};
    cleanIdList(unlockedIds).forEach(function (id) { unlocked[id] = true; });
    return (list || []).filter(function (r) {
      if (mode === 'unlocked') return !!unlocked[r.id];
      if (mode === 'locked') return !unlocked[r.id];
      return true;
    });
  }

  var api = {
    sanitizeState: sanitizeState,
    mergeStates: mergeStates,
    filterAlt: filterAlt
  };
  global.SAT_PROGRESS = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
