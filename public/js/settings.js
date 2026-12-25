/* Réglages avancés du calculateur : sauvegarde + suivi de progression.
   Fonctions pures (testables en Node), utilisées par app.js.

   Paliers de déblocage (jalons du HUB, vérifiés le 2026-12-25 sur
   satisfactorybase.com/guides/tiers-milestones et bloxodes.com/wiki/
   satisfactory/buildings, cohérents avec le wiki officiel) :
   - Foreuse : Mk.1 palier 0, Mk.2 palier 4 (Advanced Steel Production),
     Mk.3 palier 8 (Leading-edge Production).
   - Convoyeur : Mk.1 palier 0, Mk.2 palier 2 (Logistics Mk.2),
     Mk.3 palier 4 (Logistics Mk.3), Mk.4 palier 5 (Logistics Mk.4),
     Mk.5 palier 7 (Logistics Mk.5), Mk.6 palier 9.
   - Tuyau : Mk.1 palier 3 (Coal Power), Mk.2 palier 6
     (Pipeline Engineering Mk.2).
   Exemple : palier 6 -> convoyeur Mk.4, foreuse Mk.2, tuyau Mk.2
   (pas encore Mk.5 ni foreuse Mk.3). */
(function (global) {
  'use strict';

  var UNLOCK_TIER = {
    minerMk: { 1: 0, 2: 4, 3: 8 },
    beltMk: { 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9 },
    pipeMk: { 1: 3, 2: 6 }
  };
  var PURITIES = { impure: true, normal: true, pure: true };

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

  /* Maximum débloqué à un palier de progression (0-9).
     tier null/invalide -> null (aucun auto : on garde les valeurs en cours). */
  function defaultsForTier(tier) {
    if (tier == null) return null;
    var t = parseInt(tier, 10);
    if (!isFinite(t) || t < 0 || t > 9) return null;
    function best(table, min) {
      var result = min;
      Object.keys(table).forEach(function (mk) {
        if (t >= table[mk]) result = Math.max(result, parseInt(mk, 10));
      });
      return result;
    }
    return {
      minerMk: best(UNLOCK_TIER.minerMk, 1),
      beltMk: best(UNLOCK_TIER.beltMk, 1),
      pipeMk: best(UNLOCK_TIER.pipeMk, 1)
    };
  }

  /* Nettoie un objet réglages venu du compte, du navigateur ou d'un ancien
     état. Retourne null si rien d'exploitable (ancien état sans réglages). */
  function sanitizeSettings(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    var has = ['minerMk', 'beltMk', 'pipeMk', 'purity',
      'overclockExtractors', 'overclockMachines', 'followProgress', 'calcMode']
      .some(function (k) { return raw[k] != null; });
    if (!has) return null;
    return {
      minerMk: clampInt(raw.minerMk, 1, 3, 2),
      beltMk: clampInt(raw.beltMk, 1, 6, 5),
      pipeMk: clampInt(raw.pipeMk, 1, 2, 2),
      purity: PURITIES[raw.purity] ? raw.purity : 'normal',
      overclockExtractors: clampClock(raw.overclockExtractors),
      overclockMachines: clampClock(raw.overclockMachines),
      /* Suivi de progression actif par défaut ; seul un false explicite
         (modification manuelle) le désactive. */
      followProgress: raw.followProgress !== false,
      /* Mode du calculateur : 'normal' (débit voulu) ou 'inverse'
         (gisements de départ -> production maximale). */
      calcMode: raw.calcMode === 'inverse' ? 'inverse' : 'normal'
    };
  }

  /* Applique le maximum du palier aux trois réglages auto (foreuse,
     convoyeur, tuyau) si le suivi est actif. Pureté et boost inchangés.
     Retourne un nouvel objet, ou les réglages inchangés si pas d'auto. */
  function applyTierDefaults(settings, tier) {
    var s = sanitizeSettings(settings);
    if (!s) return null;
    if (!s.followProgress) return s;
    var d = defaultsForTier(tier);
    if (!d) return s;
    return Object.assign({}, s, d);
  }

  /* Résolution à l'ouverture : choix manuel sauvegardé > auto palier >
     valeurs de repli du site. saved = réglages compte ou navigateur. */
  function resolveSettings(saved, tier, fallback) {
    var s = sanitizeSettings(saved);
    if (s) return applyTierDefaults(s, tier);
    var base = sanitizeSettings(Object.assign({ followProgress: true }, fallback || {}));
    return applyTierDefaults(base, tier);
  }

  var api = {
    UNLOCK_TIER: UNLOCK_TIER,
    defaultsForTier: defaultsForTier,
    sanitizeSettings: sanitizeSettings,
    applyTierDefaults: applyTierDefaults,
    resolveSettings: resolveSettings
  };
  global.SAT_SETTINGS = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
