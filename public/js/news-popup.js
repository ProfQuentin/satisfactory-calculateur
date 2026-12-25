/* Pop-up « Nouvelle mise à jour Satisfactory » : logique vu / non vu.
   Fonction pure (testable en Node), utilisée par app.js.

   Comportement choisi (le plus propre pour les visiteurs) :
   - Première visite : la news la plus récente est mémorisée
     silencieusement comme référence, SANS pop-up. On n'agresse pas
     un nouveau visiteur avec une vieille news présentée comme neuve.
   - Visites suivantes : pop-up uniquement si une news plus récente
     que la référence est sortie depuis.
   - Fermer (ou aller voir l'actualité) marque la news comme vue :
     elle ne réapparaîtra pas. */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'sat-news-seen';

  /* Identifiant stable d'une news : date + id Steam si présent. */
  function newsKey(item) {
    if (!item || !isFinite(item.date) || item.date <= 0) return null;
    return String(item.date) + ':' + (item.id ? String(item.id) : '');
  }
  function keyDate(key) {
    var n = parseInt(String(key || '').split(':')[0], 10);
    return isFinite(n) && n > 0 ? n : null;
  }

  /* latest : news la plus récente {date, id?} ou null.
     stored : valeur localStorage (clé de la dernière news vue) ou null.
     Retourne { action: 'baseline'|'show'|'none', store: clé|null } :
     - baseline : première visite, mémoriser sans afficher ;
     - show     : nouvelle news jamais vue, afficher le pop-up ;
     - none     : rien de nouveau (ou pas de news), ne rien faire. */
  function decideNewsPopup(latest, stored) {
    var key = newsKey(latest);
    if (!key) return { action: 'none', store: null };
    var seenDate = keyDate(stored);
    if (seenDate == null) return { action: 'baseline', store: key };
    if (latest.date > seenDate) return { action: 'show', store: key };
    return { action: 'none', store: null };
  }

  var api = {
    STORAGE_KEY: STORAGE_KEY,
    newsKey: newsKey,
    decideNewsPopup: decideNewsPopup
  };
  global.SAT_NEWS_POPUP = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
