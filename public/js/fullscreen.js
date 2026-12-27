/* fullscreen.js — plein écran pour le schéma et la carte.
   PC/Mac : vrai plein écran navigateur (Fullscreen API) sur le conteneur.
   Téléphone : Android utilise l'API + verrouillage paysage si possible ;
   iPhone Safari ne permet pas le plein écran d'un élément, donc repli
   propre : overlay CSS qui occupe tout l'écran + invitation à tourner
   le téléphone en paysage (le message disparaît en paysage).
   Le panneau boost et le toast vivent hors du conteneur : on les déplace
   dedans pendant le plein écran (sinon invisibles en vrai plein écran),
   puis on les remet exactement à leur place à la sortie. */
(function () {
  'use strict';
  var active = null; /* { target, opts, moved: [{el, parent, next}], hint, native } */

  function isActive(target) {
    return !!(active && (!target || active.target === target));
  }

  /* À appeler avant un re-rendu qui vide le conteneur (innerHTML = '') :
     détache les éléments à préserver, renvoie la fonction qui les remet. */
  function preserve(container) {
    var kept = [];
    if (container && container.querySelectorAll) {
      var nodes = container.querySelectorAll(':scope > [data-fs-preserve]');
      for (var i = 0; i < nodes.length; i++) kept.push(nodes[i]);
    }
    kept.forEach(function (el) { el.remove(); });
    return function restore() {
      kept.forEach(function (el) { container.appendChild(el); });
    };
  }

  function notify() {
    if (active && active.opts && typeof active.opts.onChange === 'function') {
      try { active.opts.onChange(true); } catch (e) { /* jamais bloquant */ }
    }
  }
  var resizeTimer = null;
  function onResize() {
    if (!active) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (active && active.opts && typeof active.opts.onResize === 'function') {
        try { active.opts.onResize(); } catch (e) { /* jamais bloquant */ }
      }
    }, 120);
  }
  function onKey(ev) {
    if (ev.key === 'Escape' && active && !active.native) exit();
  }
  function onFsChange() {
    if (!active) return;
    var fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (active.native && fsEl !== active.target) {
      /* Sortie par Échap ou par le navigateur : nettoyage complet. */
      cleanup();
    } else if (fsEl === active.target) {
      active.native = true;
      active.target.classList.remove('is-fs-fallback');
      notify();
    }
  }

  function lockLandscape() {
    try {
      if (screen.orientation && screen.orientation.lock) {
        var p = screen.orientation.lock('landscape');
        if (p && p.catch) p.catch(function () { /* refusé : le message guide l'utilisateur */ });
      }
    } catch (e) { /* non supporté (iPhone) : repli message paysage */ }
  }
  function unlockOrientation() {
    try {
      if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
    } catch (e) { /* rien à déverrouiller */ }
  }

  function enter(target, opts) {
    if (active) exit();
    active = { target: target, opts: opts || {}, moved: [], hint: null, native: false };
    target.classList.add('is-fullscreen-view');
    document.body.classList.add('fs-view-open');

    /* Panneau boost + toast : embarqués dans le conteneur plein écran. */
    ['node-boost-popover', 'toast', 'plan-name-modal'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && !target.contains(el)) {
        active.moved.push({ el: el, parent: el.parentNode, next: el.nextSibling });
        el.setAttribute('data-fs-preserve', '1');
        target.appendChild(el);
      }
    });

    /* Invitation paysage (visible seulement en portrait sur petit écran). */
    var hint = document.createElement('div');
    hint.className = 'fs-rotate-hint';
    hint.setAttribute('data-fs-preserve', '1');
    hint.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      '<rect x="7" y="2.5" width="10" height="19" rx="2"/>' +
      '<path d="M3.5 9a8.5 8.5 0 0 1 3-3.2M20.5 15a8.5 8.5 0 0 1-3 3.2"/>' +
      '<path d="M6.8 2.8v3.4H3.4M17.2 21.2v-3.4h3.4"/></svg>';
    var span = document.createElement('span');
    span.textContent = (opts && opts.rotateText) || '';
    hint.appendChild(span);
    target.appendChild(hint);
    active.hint = hint;

    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);

    var req = target.requestFullscreen || target.webkitRequestFullscreen;
    if (req) {
      try {
        var p = req.call(target, { navigationUI: 'hide' });
        if (p && p.then) {
          p.then(function () {
            if (!active || active.target !== target) return;
            active.native = true;
            target.classList.remove('is-fs-fallback');
            lockLandscape();
            notify();
          }).catch(function () { fallback(target); });
        } else {
          /* Ancienne API synchrone (Safari Mac) : vérifier après coup. */
          setTimeout(function () {
            if (!active || active.target !== target) return;
            if ((document.fullscreenElement || document.webkitFullscreenElement) === target) {
              active.native = true;
              lockLandscape();
              notify();
            } else fallback(target);
          }, 60);
        }
      } catch (e) { fallback(target); }
    } else {
      fallback(target);
    }
    notify();
  }

  function fallback(target) {
    if (!active || active.target !== target) return;
    active.native = false;
    target.classList.add('is-fs-fallback');
    lockLandscape();
    notify();
  }

  function cleanup() {
    if (!active) return;
    var done = active;
    active = null;
    done.target.classList.remove('is-fullscreen-view', 'is-fs-fallback');
    document.body.classList.remove('fs-view-open');
    if (done.hint) done.hint.remove();
    /* Ordre inverse : le toast d'abord, sinon le panneau boost, dont le
       voisin d'origine est le toast, finit après le pied de page. */
    done.moved.slice().reverse().forEach(function (m) {
      m.el.removeAttribute('data-fs-preserve');
      if (m.parent) {
        if (m.next && m.next.parentNode === m.parent) m.parent.insertBefore(m.el, m.next);
        else m.parent.appendChild(m.el);
      }
    });
    document.removeEventListener('fullscreenchange', onFsChange);
    document.removeEventListener('webkitfullscreenchange', onFsChange);
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('orientationchange', onResize);
    unlockOrientation();
    if (done.opts && typeof done.opts.onChange === 'function') {
      try { done.opts.onChange(false); } catch (e) { /* jamais bloquant */ }
    }
  }

  function exit() {
    if (!active) return;
    var fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (fsEl) {
      var p = null;
      try {
        p = document.exitFullscreen ? document.exitFullscreen()
          : document.webkitExitFullscreen && document.webkitExitFullscreen();
      } catch (e) { p = null; }
      /* Le fullscreenchange fera le nettoyage ; filet de sécurité si absent. */
      setTimeout(function () { if (active && !document.fullscreenElement) cleanup(); }, 350);
      if (p && p.catch) p.catch(function () { cleanup(); });
    } else {
      cleanup();
    }
  }

  function toggle(target, opts) {
    if (!target) return;
    if (active && active.target === target) exit();
    else enter(target, opts);
  }

  window.FullscreenView = { toggle: toggle, exit: exit, isActive: isActive, preserve: preserve };
})();
