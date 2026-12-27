/* app.js — application Satisfactory autonome (vanilla, aucun build, aucune ressource externe).
   Données globales attendues (chargées avant ce fichier) :
     SAT_ITEMS, SAT_RECIPES, SAT_ALT, SAT_MACHINES, SAT_WORLD, calculate(plans, options)
   Tout est lu défensivement : tableau ou objet, noms {fr,en,es,ar,sq} ou chaîne,
   icône absente = pastille avec initiales, moteur absent = calcul de secours local. */
(function () {
  'use strict';
  var t = window.I18N.t, fmt = window.I18N.fmt, localName = window.I18N.localName;
  /* Arrondi propre (239,9999999 -> 240) ; repli si i18n ancien en cache. */
  var cleanNum = window.I18N.cleanNum || function (n, d) {
    var f = Math.pow(10, d == null ? 4 : d);
    return Math.round((parseFloat(n) || 0) * f) / f;
  };
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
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

  /* ================= Données normalisées ================= */
  var ITEMS = [], ITEM_BY_ID = {}, RECIPES = [], ALT = [], MACHINES = {}, WORLD = {}, BUILD_COSTS = {};
  var ALT_CATEGORIES = {};
  var DEFAULT_RECIPE_BY_ITEM = {}, ALT_BY_ID = {}, ALT_BY_ITEM = {};
  /* Les fichiers data déclarent des `const` globales : accessibles en nom nu,
     mais pas via window.*. On lit les deux, et on repose les valeurs sur window
     pour le moteur (engine.js lit global.SAT_ITEMS etc.). */
  function readGlobal(name) {
    try {
      var v = eval('typeof ' + name + " !== 'undefined' ? " + name + ' : undefined');
      if (v !== undefined) return v;
    } catch (e) { /* nom inconnu */ }
    return window[name];
  }
  function iconPath(icon) {
    if (!icon) return null;
    icon = String(icon);
    if (/^(https?:|data:|\/)/.test(icon) || icon.indexOf('/') >= 0) return icon;
    return 'img/icons/' + icon; /* les données donnent le nom de fichier seul */
  }

  function ioList(v) {
    /* [{item|itemId|id, amount|qty|rate|count}] ou {itemId: amount} */
    if (!v) return [];
    if (!Array.isArray(v)) return Object.keys(v).map(function (k) { return { itemId: k, amount: parseFloat(v[k]) || 0 }; });
    return v.map(function (e) {
      if (!e) return null;
      if (typeof e === 'string') return { itemId: e, amount: 1 };
      return {
        itemId: e.itemId || e.item || e.id,
        amount: parseFloat(e.amount != null ? e.amount : e.qty != null ? e.qty : e.rate != null ? e.rate : e.count) || 0
      };
    }).filter(function (e) { return e && e.itemId; });
  }
  function normalizeRecipe(r, isAlt) {
    if (!r) return null;
    /* r.outputs est un objet {itemId: quantité} (data-alt.js) ou une liste :
       ioList gère les deux. Ne pas court-circuiter avec r.product, sinon la
       quantité de sortie retombe à 1 (bug Vis moulées: 2,5/min au lieu de 50). */
    var outputs = ioList(r.outputs);
    if (!outputs.length) {
      var single = r.output || r.product || r.item || r.itemId || r.produces;
      if (typeof single === 'string') outputs = [{ itemId: single, amount: parseFloat(r.outputAmount || r.amount || r.qty) || 1 }];
      else if (single && typeof single === 'object') outputs = ioList([single]);
    }
    return {
      id: String(r.id || (isAlt ? 'alt-' : 'rec-') + Math.random().toString(36).slice(2, 8)),
      raw: r, isAlt: !!isAlt,
      name: r.name || r.names || null,
      machineId: r.machineId || (typeof r.machine === 'string' ? r.machine : r.machine && r.machine.id) || null,
      machineName: r.machineName || (r.machine && typeof r.machine === 'object' ? r.machine : null),
      time: parseFloat(r.time != null ? r.time : r.duration != null ? r.duration : r.craftTime) || null,
      inputs: ioList(r.inputs || r.ingredients || r.input),
      outputs: outputs,
      category: r.category || r.cat || r.type || null,
      usableInCalc: r.usableInCalc !== false && r.usable !== false,
      tier: r.tier != null ? r.tier : null
    };
  }
  function loadData() {
    var rawItems = readGlobal('SAT_ITEMS'), rawRecipes = readGlobal('SAT_RECIPES'),
      rawAlt = readGlobal('SAT_ALT'), rawMachines = readGlobal('SAT_MACHINES'),
      rawBuildCosts = readGlobal('SAT_BUILD_COSTS');
    /* Pont const -> window, indispensable pour engine.js */
    if (rawItems) window.SAT_ITEMS = rawItems;
    if (rawRecipes) window.SAT_RECIPES = rawRecipes;
    if (rawAlt) window.SAT_ALT = rawAlt;
    if (rawMachines) window.SAT_MACHINES = rawMachines;
    ALT_CATEGORIES = readGlobal('SAT_ALT_CATEGORIES') || {};
    ITEMS = asArray(rawItems).filter(Boolean).map(function (it) {
      return {
        id: String(it.id || it.key || localName(it, '')),
        raw: it, name: it.name || it.names || null,
        icon: iconPath(it.icon || it.img || it.image),
        tier: it.tier != null ? parseInt(it.tier, 10) : null,
        /* it.raw === true seulement : `raw` sert aussi de conteneur de données d'origine ci-dessus */
        isRaw: !!(it.raw === true || it.isRaw === true || it.rawMaterial === true || it.category === 'raw'),
        selectable: it.selectable !== false,
        category: it.category || null
      };
    }).filter(function (it) { return it.id; });
    ITEM_BY_ID = {};
    ITEMS.forEach(function (it) { ITEM_BY_ID[it.id] = it; });
    MACHINES = {};
    asArray(rawMachines).forEach(function (m) {
      if (!m) return;
      var id = String(m.id || m.key || localName(m, ''));
      MACHINES[id] = {
        id: id, raw: m, name: m.name || m.names || null,
        power: parseFloat(m.power != null ? m.power : m.powerMW) || 0,
        icon: iconPath(m.icon || m.img)
      };
    });
    RECIPES = asArray(rawRecipes).map(function (r) { return normalizeRecipe(r, false); }).filter(Boolean);
    ALT = asArray(rawAlt).map(function (r) { return normalizeRecipe(r, true); }).filter(Boolean);
    WORLD = readGlobal('SAT_WORLD') || {};
    BUILD_COSTS = rawBuildCosts || {};
    DEFAULT_RECIPE_BY_ITEM = {}; ALT_BY_ID = {}; ALT_BY_ITEM = {};
    RECIPES.forEach(function (r) {
      r.outputs.forEach(function (o) {
        if (!DEFAULT_RECIPE_BY_ITEM[o.itemId]) DEFAULT_RECIPE_BY_ITEM[o.itemId] = r;
      });
    });
    ALT.forEach(function (r) {
      ALT_BY_ID[r.id] = r;
      r.outputs.forEach(function (o) { (ALT_BY_ITEM[o.itemId] = ALT_BY_ITEM[o.itemId] || []).push(r); });
    });
  }
  function itemById(id) { return ITEM_BY_ID[id] || null; }
  function itemName(item, fallback) {
    if (!item) return fallback || '';
    if (typeof item === 'string') item = ITEM_BY_ID[item] || { id: item };
    return localName(item.raw || item, fallback || item.id);
  }
  function recipeName(r) {
    if (!r) return '';
    var n = localName(r.raw || r, null);
    if (n && n !== r.id) return n;
    var out = r.outputs[0];
    return out ? itemName(out.itemId) : r.id;
  }
  function machineName(r) {
    if (!r) return '';
    if (r.machineId && MACHINES[r.machineId]) return localName(MACHINES[r.machineId].raw, r.machineId);
    if (r.machineName) return typeof r.machineName === 'string' ? r.machineName : localName(r.machineName, '');
    return r.machineId || '';
  }
  function iconOf(item) {
    if (!item) return null;
    if (typeof item === 'string') item = ITEM_BY_ID[item];
    if (!item) return null;
    return iconPath(item.icon || (item.raw && (item.raw.icon || item.raw.img)));
  }
  function machineNameOf(id) {
    if (!id) return '';
    if (MACHINES[id]) return localName(MACHINES[id].raw, id);
    var miner = /^miner-mk(\d)$/.exec(id);
    if (miner) return t('minerMk') + ' Mk.' + miner[1];
    if (id === 'water-extractor') return t('extraction') + ' 💧';
    if (id === 'oil-extractor') return t('extraction') + ' 🛢';
    if (/extractor|pressurizer/.test(id)) return t('extraction');
    return id;
  }
  function iconEl(item, cls) {
    var name = itemName(item);
    var wrap = h('span', 'icon-wrap ' + (cls || ''));
    var src = iconOf(item);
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
  function formulaText(r) {
    if (!r) return '';
    /* Débits par minute pour 1 machine à 100 %, comme dans le jeu
       (quantité × 60 / temps de fabrication), plutôt que le temps en secondes. */
    function part(io) {
      if (r.time > 0) return fmt(io.amount * 60 / r.time, 3) + ' ' + itemName(io.itemId) + t('perMin');
      return fmt(io.amount) + '× ' + itemName(io.itemId);
    }
    var ins = r.inputs.map(part).join(' + ');
    var outs = r.outputs.map(part).join(' + ');
    var mid = machineName(r);
    return (ins || '—') + '  →  ' + (outs || '—') + (mid ? '  ·  ' + mid : '');
  }

  /* ================= État ================= */
  var state = { tier: null, altUnlocked: [], achievements: { pc: {}, ps5: {} }, collectibles: {}, collected: {}, settings: null };
  var plans = [{ itemId: null, rate: 60 }];
  var options = { minerMk: 3, purity: 'normal', beltMk: 5, pipeMk: 2, recipeChoices: {},
    overclockExtractors: 100, overclockMachines: 100 };
  var diagramPositions = {}; /* blocs du schéma déplacés à la main, par itemId */
  /* Boost par bloc (clic sur un bloc du schéma) : {itemId: %} surcharge
     le boost global pour ce seul bloc. Gisements du mode inversé :
     {rawId: {count, purity, rate?}}. */
  var calcMode = 'normal'; /* 'normal' | 'inverse' */
  var nodeClocks = {};
  var deposits = {};
  var drivenTarget = null; /* débit visé tapé sur un bloc : {itemId, rate} */
  var inverseInfo = null; /* dernier résultat calculateInverse */
  /* Plan reçu par lien partagé (#plan=...) : appliqué à la session
     seulement. Il ne doit écraser ni le compte ni les réglages
     sauvegardés de la personne qui ouvre le lien : au rechargement
     sans le fragment, elle retrouve ses propres réglages. */
  var sharedPlanActive = false;
  var sharedAltIds = {}; /* recettes du plan partagé, même non débloquées ici */
  var assistantInstance = null;
  var user = null, lastResult = null, currentView = 'calc', currentTab = 'schema', achPlatform = 'pc';
  var pendingPlanSave = false;
  var pendingPlanName = null; /* nom choisi avant connexion, survit au retour Discord */
  var altFilter = 'all'; /* 'all' | 'unlocked' | 'locked' (recettes alternatives) */
  var PROGRESS = window.SAT_PROGRESS || null;
  var STATE_KEY = 'sat-progress-v1';
  var saveStatus = { kind: 'idle', at: null }; /* idle|saving|saved|error */
  var MAX_PLANS = 8;

  /* ===== Réglages avancés sauvegardés + suivi de progression =====
     Sauvegarde dès changement : état du compte (synchronisé Mac/téléphone,
     même mécanisme que progression/succès) + navigateur pour les invités.
     « Suivre ma progression » (coché par défaut) : foreuse/convoyeur/tuyau
     = maximum débloqué au palier choisi (palier 6 -> Mk.2/Mk.4/Mk.2).
     Modification manuelle d'un de ces trois réglages = suivi désactivé,
     choix sauvegardé et jamais écrasé par l'auto. Charger un plan
     sauvegardé ne touche pas aux réglages par défaut (aucun événement
     de changement n'est émis, saveSettings n'est pas appelé). */
  var SETTINGS = window.SAT_SETTINGS || null;
  var SETTINGS_KEY = 'sat-settings';
  function snapshotSettings() {
    return {
      minerMk: options.minerMk, beltMk: options.beltMk, pipeMk: options.pipeMk,
      purity: options.purity,
      overclockExtractors: options.overclockExtractors,
      overclockMachines: options.overclockMachines,
      followProgress: state.settings ? state.settings.followProgress !== false : true,
      /* Un plan partagé ne doit pas écraser le mode sauvegardé du visiteur. */
      calcMode: sharedPlanActive && state.settings ? (state.settings.calcMode || 'normal') : calcMode
    };
  }
  function applySettingsToOptions(s) {
    if (!s) return;
    options.minerMk = s.minerMk; options.beltMk = s.beltMk; options.pipeMk = s.pipeMk;
    options.purity = s.purity;
    options.overclockExtractors = s.overclockExtractors;
    options.overclockMachines = s.overclockMachines;
    if (!sharedPlanActive) calcMode = s.calcMode === 'inverse' ? 'inverse' : 'normal';
    var box = $('#opt-follow-progress');
    if (box) box.checked = s.followProgress !== false;
    if ($('#opt-miner')) syncOptionInputs();
  }
  function saveSettings() {
    state.settings = snapshotSettings();
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings)); } catch (e) { /* ignore */ }
    stateChanged(); /* synchronise le compte si connecté (débounce 800 ms) */
  }
  function loadLocalSettings() {
    if (!SETTINGS) return;
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null'); } catch (e) { /* ignore */ }
    var s = SETTINGS.sanitizeSettings(raw);
    if (s) { state.settings = s; applySettingsToOptions(s); }
  }
  /* Recalcule le maximum du palier si le suivi est actif.
     Retourne true si un réglage a changé. */
  function applyAutoTier() {
    if (!SETTINGS || sharedPlanActive) return false;
    var current = state.settings || snapshotSettings();
    if (current.followProgress === false) return false;
    var next = SETTINGS.applyTierDefaults(current, state.tier);
    if (!next) return false;
    var changed = next.minerMk !== options.minerMk || next.beltMk !== options.beltMk
      || next.pipeMk !== options.pipeMk;
    state.settings = next;
    applySettingsToOptions(next);
    return changed;
  }

  function applyState(s) {
    if (!s || typeof s !== 'object') return;
    if (s.tier === null || (s.tier >= 0 && s.tier <= 9)) state.tier = s.tier;
    if (Array.isArray(s.altUnlocked)) state.altUnlocked = s.altUnlocked.map(String);
    if (s.collected && typeof s.collected === 'object' && !Array.isArray(s.collected)) {
      state.collected = {};
      Object.keys(s.collected).forEach(function (k) { if (s.collected[k]) state.collected[k] = true; });
    }
    if (s.collectibles && typeof s.collectibles === 'object' && !Array.isArray(s.collectibles)) {
      state.collectibles = {};
      Object.keys(s.collectibles).forEach(function (k) {
        var v = parseInt(s.collectibles[k], 10);
        if (!isNaN(v)) state.collectibles[k] = v;
      });
    }
    if (SETTINGS && s.settings) {
      var savedSettings = SETTINGS.sanitizeSettings(s.settings);
      if (savedSettings) {
        /* Le compte prime sur le navigateur ; si le suivi est actif, le
           maximum est recalculé pour le palier du compte. */
        state.settings = SETTINGS.applyTierDefaults(savedSettings, state.tier);
        /* Plan partagé en cours : les réglages du compte sont gardés
           pour plus tard, mais n'écrasent pas le plan affiché. */
        if (!sharedPlanActive) applySettingsToOptions(state.settings);
        try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings)); } catch (e) { /* ignore */ }
      }
    } else if (!state.settings && !sharedPlanActive) {
      /* Ancien état sans réglages : maximum du palier en attendant un choix. */
      applyAutoTier();
    }
    if (Array.isArray(s.achievements)) {
      state.achievements = { pc: {}, ps5: {} };
      s.achievements.forEach(function (id) {
        state.achievements.pc[id] = true; state.achievements.ps5[id] = true;
      });
    } else if (s.achievements && typeof s.achievements === 'object') {
      var a = s.achievements;
      if (a.pc || a.ps5) {
        state.achievements = { pc: a.pc || {}, ps5: a.ps5 || {} };
      } else { /* format plat {id:true} → réparti sur les deux listes */
        state.achievements = { pc: {}, ps5: {} };
        Object.keys(a).forEach(function (k) {
          if (a[k]) { state.achievements.pc[k] = true; state.achievements.ps5[k] = true; }
        });
      }
    }
  }
  /* ===== Sauvegarde de la progression : jamais de coche perdue =====
     Avant le 27/12, seul le compte sauvegardait palier/recettes/succès/
     collectibles : en invité, tout vivait en mémoire et s'effaçait au
     rechargement (seuls les réglages allaient dans le navigateur), et à
     la connexion l'état du compte écrasait les coches faites en invité.
     Maintenant : sauvegarde locale immédiate à chaque changement,
     compte en plus si connecté, fusion (union) à la connexion. */
  function persistLocalState() {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(
        { v: 1, savedAt: Date.now(), state: personalSnapshot() }));
      if (saveStatus.kind !== 'saving') saveStatus = { kind: 'saved', at: Date.now() };
    } catch (e) { /* navigateur plein ou bloqué : le compte reste le filet */ }
    renderAltSaveStatus();
  }
  function loadLocalState() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(STATE_KEY) || 'null'); } catch (e) { /* ignore */ }
    if (!raw || typeof raw !== 'object') return;
    var saved = raw.state || raw;
    if (PROGRESS) saved = PROGRESS.sanitizeState(saved);
    applyState(saved);
    if (raw.savedAt) saveStatus = { kind: 'saved', at: raw.savedAt };
  }
  function saveTimeText(at) {
    var locales = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', ar: 'ar', sq: 'sq' };
    try {
      return new Intl.DateTimeFormat(locales[window.I18N.lang] || 'fr-FR',
        { hour: '2-digit', minute: '2-digit' }).format(new Date(at || Date.now()));
    } catch (e) { return ''; }
  }
  function renderAltSaveStatus() {
    var el = $('#alt-save-status');
    if (!el) return;
    el.innerHTML = '';
    el.classList.toggle('is-error', saveStatus.kind === 'error');
    if (saveStatus.kind === 'saving') {
      el.appendChild(h('span', null, t('altSaving')));
    } else if (saveStatus.kind === 'error') {
      el.appendChild(h('span', null, t('altSaveError')));
    } else {
      el.appendChild(h('span', null, activeFactory
        ? t('altSavedFactory', { name: activeFactory.name, time: saveTimeText(saveStatus.at) })
        : t(user ? 'altSavedAccount' : 'altSavedBrowser', { time: saveTimeText(saveStatus.at) })));
    }
    if (!user) {
      el.appendChild(h('span', null, t('altLoginToSync')));
      var btn = h('button', 'btn btn-small btn-ghost', t('login'));
      btn.type = 'button';
      btn.addEventListener('click', openAccount);
      el.appendChild(btn);
    }
  }
  var syncTimer = null;
  function stateChanged() {
    updateExportCode();
    persistLocalState(); /* immédiat, invité comme connecté */
    scheduleFactoryProgressSync(); /* progression partagée si contexte usine */
    if (!user) return;
    saveStatus = { kind: 'saving', at: saveStatus.at };
    renderAltSaveStatus();
    clearTimeout(syncTimer);
    syncTimer = setTimeout(function () {
      api('/api/state', { method: 'PUT', body: personalSnapshot() }).then(function () {
        saveStatus = { kind: 'saved', at: Date.now() };
        renderAltSaveStatus();
      }).catch(function () {
        /* Les coches restent dans le navigateur ; réessai au prochain changement. */
        saveStatus = { kind: 'error', at: saveStatus.at };
        renderAltSaveStatus();
      });
    }, 800);
  }

  /* ================= API comptes ================= */
  function api(path, opts) {
    opts = opts || {};
    return fetch(path, {
      method: opts.method || 'GET',
      credentials: 'same-origin',
      headers: opts.body ? { 'Content-Type': 'application/json' } : undefined,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (res) {
      return res.text().then(function (txt) {
        var data = null;
        try { data = txt ? JSON.parse(txt) : null; } catch (e) { /* réponse non JSON */ }
        if (!res.ok) {
          var err = new Error((data && data.error) || ('HTTP_' + res.status));
          err.code = (data && data.error) || 'HTTP_' + res.status;
          err.status = res.status;
          err.data = data;
          throw err;
        }
        return data;
      });
    });
  }
  function errorText(err) {
    var code = String((err && err.code) || '').toUpperCase();
    if (code === 'INVALID_CODE') return t('errInvalidCode');
    if (code === 'FACTORY_FULL') return t('errFactoryFull');
    if (code === 'FACTORY_LIMIT') return t('errFactoryLimit');
    if (code === 'INVALID_FACTORY_NAME') return t('errInvalidFactoryName');
    if (code === 'COLLAB_NOT_READY') return t('collabNotReady');
    if (code === 'MESSAGE_TOO_LONG') return t('errMessageTooLong');
    if (code === 'REVIEW_LINK') return t('errReviewLink');
    if (code === 'REVIEW_SPAM') return t('errReviewSpam');
    if (code === 'REVIEW_TOO_LONG') return t('errReviewTooLong');
    if (code === 'REVIEWS_NOT_READY') return t('reviewsSoon');
    if (/CREDENTIAL|PASSWORD|PIN.*(WRONG|INCORRECT)|WRONG/.test(code)) return t('errBadCredentials');
    if (/EXIST|TAKEN|CONFLICT/.test(code)) return t('errUserExists');
    if (/INVALID_PIN|PIN_FORMAT|PIN_LENGTH/.test(code)) return t('errInvalidPin');
    if (/INVALID_USER|USERNAME/.test(code)) return t('errInvalidUsername');
    if (/RATE|TOO_MANY|LOCK/.test(code)) return t('errRateLimited');
    if (/UNAUTHORIZED|SESSION/.test(code) || (err && err.status === 401)) return t('errUnauthorized');
    if (/LIMIT/.test(code)) return t('errPlanLimit');
    if (err && err.name === 'TypeError') return t('errNetwork');
    return t('errGeneric') + (code ? ' (' + code + ')' : '');
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg; el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 3200);
  }

  /* ================= Moteur : engine.js ou secours local ================= */
  function engineOptArgs() {
    return {
      drillMk: options.minerMk, purity: options.purity,
      beltMk: options.beltMk, pipeMk: options.pipeMk,
      overclockExtractors: options.overclockExtractors,
      overclockMachines: options.overclockMachines,
      nodeClocks: Object.assign({}, nodeClocks),
      altChoices: Object.assign({}, options.recipeChoices)
    };
  }

  /* ===== Blindage mode inversé / état ancien =====
     Bug 25/12 : navigateur avec ancien engine.js (sans calculateInverse)
     + nouvel app.js -> inverseInfo restait null, boîte gisements vide et
     « Choisissez un objet » alors qu'un objet était sélectionné. Même
     symptôme si un état sauvegardé ancien/malformé fait échouer le moteur.
     On normalise donc options/gisements/boosts, on réessaie le moteur
     sans choix douteux, et en dernier recours on calcule l'inversé
     localement à partir du calcul de secours. Plus jamais de boîte vide. */
  var MINED_RAW = { 'iron-ore': 1, 'copper-ore': 1, 'limestone': 1, 'coal': 1,
    'caterium-ore': 1, 'raw-quartz': 1, 'sulfur': 1, 'bauxite': 1,
    'uranium': 1, 'sam': 1 };
  function normalizeOptions() {
    options.minerMk = [1, 2, 3].indexOf(parseInt(options.minerMk, 10)) >= 0
      ? parseInt(options.minerMk, 10) : 2;
    options.beltMk = Math.min(6, Math.max(1, parseInt(options.beltMk, 10) || 4));
    options.pipeMk = Math.min(2, Math.max(1, parseInt(options.pipeMk, 10) || 2));
    if (['impure', 'normal', 'pure'].indexOf(options.purity) < 0) options.purity = 'normal';
    options.overclockExtractors = clampClock(options.overclockExtractors);
    options.overclockMachines = clampClock(options.overclockMachines);
    if (!options.recipeChoices || typeof options.recipeChoices !== 'object' ||
        Array.isArray(options.recipeChoices)) options.recipeChoices = {};
    Object.keys(nodeClocks).forEach(function (k) {
      var c = parseFloat(nodeClocks[k]);
      if (!isFinite(c)) delete nodeClocks[k];
      else nodeClocks[k] = clampClock(c);
    });
  }
  function normalizeDeposits() {
    if (!deposits || typeof deposits !== 'object' || Array.isArray(deposits)) deposits = {};
    Object.keys(deposits).forEach(function (rawId) {
      var dep = deposits[rawId];
      if (!dep || typeof dep !== 'object' || Array.isArray(dep)) { delete deposits[rawId]; return; }
      var count = parseFloat(dep.count);
      dep.count = isFinite(count) && count > 0 ? Math.min(count, 10000) : 0;
      if (['impure', 'normal', 'pure'].indexOf(dep.purity) < 0) dep.purity = options.purity;
      var rate = parseFloat(dep.rate);
      if (isFinite(rate) && rate > 0) dep.rate = Math.min(rate, 1000000);
      else delete dep.rate;
    });
  }
  function isHarvestedRaw(rawId) {
    return !MINED_RAW[rawId] && rawId !== 'water' && rawId !== 'crude-oil' &&
      rawId !== 'nitrogen-gas';
  }
  function ensureDefaultDeposits(requiredRaw) {
    var created = false;
    (requiredRaw || []).forEach(function (rawId) {
      if (!deposits[rawId]) {
        deposits[rawId] = isHarvestedRaw(rawId)
          ? { count: 0, purity: options.purity, rate: 60 }
          : { count: 1, purity: options.purity };
        created = true;
      }
    });
    return created;
  }
  function depositSupplyFallback(rawId) {
    var dep = deposits[rawId] || { count: 0, purity: options.purity };
    if (isHarvestedRaw(rawId)) {
      return { supply: dep.rate > 0 ? dep.rate : 0, perDeposit: 0,
        perDepositUncapped: 0, harvested: true };
    }
    var purityFactor = { impure: 0.5, normal: 1, pure: 2 }[dep.purity] || 1;
    var drillRate = { 1: 60, 2: 120, 3: 240 }[options.minerMk] || 120;
    var base = rawId === 'water' ? 120
      : rawId === 'nitrogen-gas' ? 60 * purityFactor
      : drillRate * purityFactor;
    var clock = nodeClocks[rawId] != null ? nodeClocks[rawId]
      : (options.overclockExtractors || 100);
    var uncapped = base * clock / 100;
    var cap = (rawId === 'water' || rawId === 'crude-oil' || rawId === 'nitrogen-gas')
      ? ({ 1: 300, 2: 600 }[options.pipeMk] || 600)
      : ({ 1: 60, 2: 120, 3: 270, 4: 480, 5: 780, 6: 1200 }[options.beltMk] || 480);
    var perDeposit = Math.min(uncapped, cap);
    return { supply: (dep.count || 0) * perDeposit, perDeposit: perDeposit,
      perDepositUncapped: uncapped, harvested: false };
  }
  function inverseFallback(itemId) {
    var probe = fallbackCalculate([{ itemId: itemId, rate: 1 }]);
    var perUnit = {};
    (probe.rawInputs || []).forEach(function (r) {
      if (r.rate > 0) perUnit[r.itemId] = (perUnit[r.itemId] || 0) + r.rate;
    });
    var requiredRaw = Object.keys(perUnit);
    ensureDefaultDeposits(requiredRaw);
    normalizeDeposits();
    var supplies = {}, missing = [], rate = Infinity, limitingAll = [];
    requiredRaw.forEach(function (rawId) {
      var sup = depositSupplyFallback(rawId);
      supplies[rawId] = sup;
      if (!(sup.supply > 0)) missing.push(rawId);
      else rate = Math.min(rate, sup.supply / perUnit[rawId]);
    });
    if (missing.length || !isFinite(rate)) {
      return { ok: false, item: itemId, missing: missing.length ? missing : requiredRaw,
        requiredRaw: requiredRaw, supplies: supplies, fallback: true };
    }
    requiredRaw.forEach(function (rawId) {
      supplies[rawId].used = perUnit[rawId] * rate;
      if (Math.abs(supplies[rawId].supply - supplies[rawId].used) < 1e-6)
        limitingAll.push(rawId);
    });
    return { ok: true, item: itemId, rate: rate, requiredRaw: requiredRaw,
      supplies: supplies, missing: [], limiting: limitingAll[0] || null,
      limitingAll: limitingAll, transportLimits: [], outputTransport: null,
      result: fallbackCalculate([{ itemId: itemId, rate: rate }]), fallback: true };
  }
  function drivenFallback(itemId, targetId, targetRate) {
    var probe = fallbackCalculate([{ itemId: itemId, rate: 1 }]);
    var node = (probe.nodes || []).filter(function (n) {
      return (n.item || n.itemId) === targetId;
    })[0];
    var requiredRaw = (probe.rawInputs || []).map(function (r) { return r.itemId; });
    if (!node || !(node.rate > 0)) {
      return { ok: false, item: itemId, missing: [targetId],
        requiredRaw: requiredRaw, supplies: {}, fallback: true };
    }
    var rate = targetRate / node.rate;
    var result = fallbackCalculate([{ itemId: itemId, rate: rate }]);
    var supplies = {};
    (result.rawInputs || []).forEach(function (r) {
      supplies[r.itemId] = { supply: r.rate, used: r.rate, perDeposit: 0,
        harvested: isHarvestedRaw(r.itemId) };
    });
    return { ok: true, driven: true, item: itemId, rate: rate,
      targetItem: targetId, targetRate: targetRate, requiredRaw: requiredRaw,
      supplies: supplies, missing: [], limitingAll: [], transportLimits: [],
      outputTransport: null, targetTransport: null, result: result, fallback: true };
  }
  function inverseEmptyMessage() {
    if (calcMode === 'inverse' && inverseInfo && !inverseInfo.ok &&
        inverseInfo.missing && inverseInfo.missing.length) {
      return t('inverseMissing', {
        names: inverseInfo.missing.map(function (id) { return itemName(id); }).join(', ')
      });
    }
    var first = plans.filter(function (p) { return p.itemId && ITEM_BY_ID[p.itemId]; })[0];
    if (calcMode === 'inverse' && first) {
      return t('inverseMissing', { names: itemName(first.itemId) });
    }
    return ITEMS.length ? t('pickItemHint') : t('noData');
  }

  function runCalculate() {
    inverseInfo = null;
    normalizeOptions();
    normalizeDeposits();
    if (calcMode === 'inverse') {
      var first = plans.filter(function (p) {
        return p.itemId && ITEM_BY_ID[p.itemId];
      })[0];
      if (!first) return null;
      var eng = window.SAT_ENGINE;
      var engineInverse = eng && typeof eng.calculateInverse === 'function' &&
        (!drivenTarget || typeof eng.calculateFromNode === 'function');
      if (engineInverse) {
        /* Deux essais : réglages tels quels, puis sans choix de recettes /
           boosts douteux (état ancien). Échec des deux = repli local. */
        for (var attempt = 0; attempt < 2 && !inverseInfo; attempt++) {
          try {
            var args = engineOptArgs();
            if (attempt === 1) { args.altChoices = {}; args.nodeClocks = {}; }
            var info = drivenTarget
              ? eng.calculateFromNode(first.itemId, drivenTarget.itemId,
                  drivenTarget.rate, args)
              : eng.calculateInverse(first.itemId, deposits, args);
            if (!drivenTarget && info && ensureDefaultDeposits(info.requiredRaw)) {
              normalizeDeposits();
              info = eng.calculateInverse(first.itemId, deposits, args);
            }
            if (info && (info.ok || (info.missing && info.missing.length) ||
                (info.requiredRaw && info.requiredRaw.length))) inverseInfo = info;
          } catch (e) {
            console.warn('Calcul inversé moteur en échec (essai ' + (attempt + 1) + ').', e);
          }
        }
      }
      if (!inverseInfo) {
        /* Ancien engine.js en cache ou moteur en échec : calcul local,
           gisements et résultat restent affichés. */
        inverseInfo = drivenTarget
          ? drivenFallback(first.itemId, drivenTarget.itemId, drivenTarget.rate)
          : inverseFallback(first.itemId);
      }
      if (!inverseInfo.ok) return null; /* message clair dans le panneau */
      first.rate = cleanNum(inverseInfo.rate); /* cohérent et propre (240, pas 239,9999999) si retour en mode normal */
      return inverseInfo.result;
    }
    var active = plans.filter(function (p) { return p.itemId && p.rate > 0; });
    if (!active.length) return null;
    var planArgs = active.map(function (p) {
      return { itemId: p.itemId, item: p.itemId, id: p.itemId, rate: p.rate, ratePerMin: p.rate, amount: p.rate };
    });
    var optArgs = {
      drillMk: options.minerMk, minerMk: options.minerMk, miner: options.minerMk,
      purity: options.purity,
      beltMk: options.beltMk, belt: options.beltMk,
      pipeMk: options.pipeMk, pipe: options.pipeMk,
      overclockExtractors: options.overclockExtractors,
      overclockMachines: options.overclockMachines,
      nodeClocks: Object.assign({}, nodeClocks),
      tier: state.tier, altUnlocked: state.altUnlocked.slice(),
      recipeChoices: Object.assign({}, options.recipeChoices),
      altChoices: Object.assign({}, options.recipeChoices),
      selectedAltRecipes: Object.keys(options.recipeChoices).map(function (k) { return options.recipeChoices[k]; })
    };
    var engineFn = typeof window.calculate === 'function' ? window.calculate
      : (window.SAT_ENGINE && typeof window.SAT_ENGINE.calculate === 'function'
        ? window.SAT_ENGINE.calculate : null);
    if (engineFn) {
      try {
        var res = engineFn(planArgs, optArgs);
        if (res && Array.isArray(res.nodes) && res.nodes.length) return res;
      } catch (e) { console.warn('calculate() a échoué, calcul de secours utilisé.', e); }
    }
    return fallbackCalculate(active);
  }
  function fallbackCalculate(active) {
    var nodes = {}, edges = {}, finalIds = {};
    active.forEach(function (p) { finalIds[p.itemId] = true; });
    var minerRate = { 1: 60, 2: 120, 3: 240 }[options.minerMk] || 240;
    var purityFactor = { impure: 0.5, normal: 1, pure: 2 }[options.purity] || 1;
    var minerPower = { 1: 5, 2: 12, 3: 30 }[options.minerMk] || 30;
    function clockOf(itemId, raw) {
      if (nodeClocks[itemId] != null) return nodeClocks[itemId];
      return raw ? (options.overclockExtractors || 100) : (options.overclockMachines || 100);
    }
    var OC_EXP = 1.321928;
    function ensure(itemId) {
      if (!nodes[itemId]) {
        var item = ITEM_BY_ID[itemId];
        nodes[itemId] = {
          id: itemId, itemId: itemId, rate: 0, machines: 0, powerMW: 0,
          clockPercent: 100, shardsPerMachine: 0, powerShards: 0,
          isRaw: !!(item && item.isRaw) || !DEFAULT_RECIPE_BY_ITEM[itemId],
          isFinal: !!finalIds[itemId], machineName: '', recipeName: ''
        };
      }
      return nodes[itemId];
    }
    function expand(itemId, rate, depth, seen) {
      var node = ensure(itemId);
      node.rate += rate;
      var chosenAlt = options.recipeChoices[itemId] && ALT_BY_ID[options.recipeChoices[itemId]];
      var recipe = (chosenAlt && chosenAlt.usableInCalc) ? chosenAlt : DEFAULT_RECIPE_BY_ITEM[itemId];
      if (!recipe || node.isRaw && !chosenAlt || depth > 40 || seen[itemId]) {
        if (node.isRaw) {
          node.machine = node.itemId === 'water' ? 'water-extractor'
            : node.itemId === 'crude-oil' ? 'oil-extractor'
            : node.itemId === 'nitrogen-gas' ? 'resource-well-extractor'
            : 'miner-mk' + options.minerMk;
          var extClock = clockOf(node.itemId, true);
          node.machines = node.rate / (minerRate * purityFactor * extClock / 100);
          node.powerMW = node.machines * minerPower * Math.pow(extClock / 100, OC_EXP);
          node.clockPercent = extClock;
          node.clockCustom = nodeClocks[node.itemId] != null;
          node.machineName = machineNameOf(node.machine);
        }
        return;
      }
      var out = recipe.outputs.filter(function (o) { return o.itemId === itemId; })[0] || recipe.outputs[0];
      var perMin = recipe.time ? out.amount * 60 / recipe.time : out.amount;
      var machClock = clockOf(itemId, false);
      var machines = perMin > 0 ? rate / (perMin * machClock / 100) : 0;
      node.machines += machines;
      node.clockPercent = machClock;
      node.clockCustom = nodeClocks[itemId] != null;
      node.machineName = machineName(recipe);
      node.machine = recipe.machineId || null;
      node.recipeName = recipeName(recipe);
      var machine = recipe.machineId && MACHINES[recipe.machineId];
      if (machine) node.powerMW += machines * machine.power * Math.pow(machClock / 100, OC_EXP);
      var batchesPerMin = out.amount > 0 ? rate / out.amount : 0;
      /* Sous-produits éjectés (secours local : pas de compensation, tout
         part en surplus, fidèle aux chiffres de ce calcul de secours). */
      recipe.outputs.forEach(function (o) {
        if (o.itemId === itemId) return;
        var produced = o.amount * batchesPerMin;
        if (!(produced > 0)) return;
        node.byproducts = node.byproducts || [];
        var entry = node.byproducts.filter(function (b) { return b.item === o.itemId; })[0];
        if (!entry) { entry = { item: o.itemId, rate: 0, consumed: 0, surplus: 0 }; node.byproducts.push(entry); }
        entry.rate += produced; entry.surplus += produced;
        ensure(o.itemId).surplus = (ensure(o.itemId).surplus || 0) + produced;
      });
      seen[itemId] = true;
      recipe.inputs.forEach(function (inp) {
        var inRate = inp.amount * batchesPerMin;
        var key = inp.itemId + '→' + itemId;
        if (!edges[key]) edges[key] = { from: inp.itemId, to: itemId, itemId: inp.itemId, rate: 0 };
        edges[key].rate += inRate;
        expand(inp.itemId, inRate, depth + 1, seen);
      });
      delete seen[itemId];
    }
    active.forEach(function (p) { expand(p.itemId, p.rate, 0, {}); });
    var nodeList = Object.keys(nodes).map(function (k) { return nodes[k]; });
    nodeList.forEach(function (n) {
      n.machinesRounded = Math.ceil(n.machines - 1e-9);
      n.shardsPerMachine = n.clockPercent > 100 ? Math.ceil((n.clockPercent - 100) / 50 - 1e-9) : 0;
      n.powerShards = n.machinesRounded * n.shardsPerMachine;
    });
    var rawInputs = nodeList.filter(function (n) { return n.isRaw; })
      .map(function (n) { return { itemId: n.itemId, rate: n.rate }; });
    var byBalance = {};
    nodeList.forEach(function (n) {
      (n.byproducts || []).forEach(function (b) {
        var bal = byBalance[b.item] || (byBalance[b.item] =
          { item: b.item, produced: 0, consumed: 0, surplus: 0 });
        bal.produced += b.rate; bal.consumed += b.consumed; bal.surplus += b.surplus;
      });
    });
    return {
      nodes: nodeList,
      byproducts: Object.keys(byBalance).map(function (k) { return byBalance[k]; }),
      edges: Object.keys(edges).map(function (k) { return edges[k]; }),
      totalPowerMW: nodeList.reduce(function (s, n) { return s + (n.powerMW || 0); }, 0),
      totalPowerShards: nodeList.reduce(function (s, n) { return s + (n.powerShards || 0); }, 0),
      rawInputs: rawInputs
    };
  }

  /* ================= Calculateur : plans ================= */
  function visibleItems() {
    return ITEMS.filter(function (it) {
      if (!it.selectable) return false;
      if (state.tier == null || it.tier == null) return true;
      return it.tier <= state.tier;
    });
  }
  function itemMatches(it, q) {
    if (!q) return true;
    q = q.toLowerCase();
    var names = [];
    var bag = it.raw && (it.raw.name || it.raw.names);
    if (bag && typeof bag === 'object') names = Object.keys(bag).map(function (k) { return bag[k]; });
    names.push(itemName(it), it.id);
    return names.some(function (n) { return String(n).toLowerCase().indexOf(q) >= 0; });
  }
  function renderPlans() {
    var box = $('#plans');
    box.innerHTML = '';
    /* Mode inversé : un seul produit final, pas de débit à saisir. */
    var shown = calcMode === 'inverse' ? plans.slice(0, 1) : plans;
    shown.forEach(function (plan, idx) {
      var card = h('div', 'plan-card');
      var head = h('div', 'plan-head');
      head.appendChild(h('strong', null, t('plan') + ' ' + (idx + 1)));
      if (calcMode !== 'inverse' && plans.length > 1) {
        var rm = h('button', 'icon-btn icon-btn-danger'); rm.innerHTML = '<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>';
        rm.title = t('removePlan'); rm.setAttribute('aria-label', t('removePlan'));
        rm.addEventListener('click', function () {
          plans.splice(idx, 1); renderPlans(); recalc();
        });
        head.appendChild(rm);
      }
      card.appendChild(head);

      var row = h('div', 'plan-row');
      /* Sélecteur d'objet avec recherche + icônes */
      var picker = h('div', 'item-picker');
      var inputWrap = h('div', 'item-input-wrap');
      var iconSlot = h('span', 'item-icon-slot');
      var input = document.createElement('input');
      input.type = 'search'; input.placeholder = t('searchItem');
      input.setAttribute('aria-label', t('item'));
      input.autocomplete = 'off';
      var dropdown = h('div', 'item-dropdown');
      dropdown.hidden = true;
      function refreshIcon() {
        iconSlot.innerHTML = '';
        if (plan.itemId) iconSlot.appendChild(iconEl(plan.itemId, 'icon-md'));
      }
      function openDropdown() {
        var q = input.value.trim();
        var list = visibleItems().filter(function (it) { return itemMatches(it, q); }).slice(0, 80);
        dropdown.innerHTML = '';
        if (!list.length) dropdown.appendChild(h('p', 'empty-state', t('noResult')));
        list.forEach(function (it) {
          var opt = h('button', 'item-option');
          opt.type = 'button';
          opt.appendChild(iconEl(it, 'icon-md'));
          var label = h('span', 'item-option-name', itemName(it));
          opt.appendChild(label);
          if (it.tier != null) opt.appendChild(h('span', 'badge badge-tier', t('tier') + ' ' + it.tier));
          opt.addEventListener('mousedown', function (ev) {
            ev.preventDefault();
            plan.itemId = it.id;
            if (idx === 0) drivenTarget = null;
            input.value = itemName(it);
            dropdown.hidden = true;
            refreshIcon(); closeNodeBoost(); recalc();
          });
          dropdown.appendChild(opt);
        });
        dropdown.hidden = false;
      }
      input.addEventListener('focus', function () { input.select(); openDropdown(); });
      input.addEventListener('input', openDropdown);
      input.addEventListener('blur', function () {
        setTimeout(function () {
          dropdown.hidden = true;
          input.value = plan.itemId ? itemName(plan.itemId) : '';
        }, 150);
      });
      input.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape') dropdown.hidden = true;
        if (ev.key === 'Enter') {
          var first = $('.item-option', dropdown);
          if (first) first.dispatchEvent(new MouseEvent('mousedown'));
        }
      });
      if (plan.itemId) input.value = itemName(plan.itemId);
      refreshIcon();
      inputWrap.appendChild(iconSlot); inputWrap.appendChild(input);
      picker.appendChild(inputWrap); picker.appendChild(dropdown);
      row.appendChild(picker);

      var rateWrap = h('label', 'rate-wrap');
      if (calcMode === 'inverse') rateWrap.hidden = true;
      rateWrap.appendChild(h('span', null, t('ratePerMin')));
      var rate = document.createElement('input');
      rate.type = 'number'; rate.min = '0'; rate.step = 'any'; rate.value = String(cleanNum(plan.rate));
      rate.addEventListener('input', function () {
        plan.rate = parseFloat(rate.value) || 0;
        recalcSoon();
      });
      rateWrap.appendChild(rate);
      row.appendChild(rateWrap);
      card.appendChild(row);
      box.appendChild(card);
    });
    $('#btn-add-plan').disabled = plans.length >= MAX_PLANS;
    $('#btn-add-plan').style.display =
      (calcMode === 'inverse' || plans.length >= MAX_PLANS) ? 'none' : '';
  }

  /* ================= Calculateur : schéma / détail / choix de recettes ================= */
  var recalcTimer = null;
  function recalcSoon() { clearTimeout(recalcTimer); recalcTimer = setTimeout(recalc, 180); }

  /* ================= Mode normal / inversé + gisements =================
     Les réglages simples existants (foreuse/convoyeur/tuyau, suivi de
     progression) ne changent pas : en mode inversé, le convoyeur choisi
     sert en plus de plafond par gisement (un extracteur = un tapis). */
  function syncCalcModeUI() {
    $$('.calc-mode-btn').forEach(function (btn) {
      var active = btn.dataset.calcMode === calcMode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-checked', String(active));
    });
    var hint = $('#calc-mode-hint');
    if (hint) hint.textContent = t(calcMode === 'inverse' ? 'calcModeInverseHint' : 'calcModeNormalHint');
    var panel = $('#inverse-panel');
    if (panel) panel.hidden = calcMode !== 'inverse';
  }
  function setCalcMode(mode, save) {
    drivenTarget = null; /* choix manuel du mode : on repart des gisements/débit */
    calcMode = mode === 'inverse' ? 'inverse' : 'normal';
    closeNodeBoost();
    syncCalcModeUI();
    renderPlans();
    if (save && !sharedPlanActive) saveSettings();
    recalc();
  }
  var depositsSignature = '';
  function renderDeposits() {
    var panel = $('#inverse-panel'), box = $('#deposits');
    if (!panel || !box) return;
    panel.hidden = calcMode !== 'inverse';
    if (calcMode !== 'inverse') { depositsSignature = ''; return; }
    var required = inverseInfo && inverseInfo.requiredRaw ? inverseInfo.requiredRaw : [];
    var sig = required.join(',') + '|' + window.I18N.lang + '|' + options.minerMk +
      '|' + (drivenTarget ? drivenTarget.itemId + ':' + drivenTarget.rate : '');
    if (sig !== depositsSignature) {
      depositsSignature = sig;
      box.innerHTML = '';
      if (drivenTarget) {
        box.appendChild(h('p', 'hint', t('drivenHint')));
        var backBtn = h('button', 'btn btn-small btn-ghost', t('backToDeposits'));
        backBtn.type = 'button';
        backBtn.addEventListener('click', function () {
          drivenTarget = null; depositsSignature = ''; recalc();
        });
        box.appendChild(backBtn);
        updateInverseUI();
        return;
      }
      if (plans.length > 1) box.appendChild(h('p', 'hint', t('inverseOnlyFirst')));
      if (!required.length) box.appendChild(h('p', 'hint', inverseEmptyMessage()));
      required.forEach(function (rawId) {
        if (!deposits[rawId]) deposits[rawId] = { count: 1, purity: options.purity };
        var dep = deposits[rawId];
        var info = window.SAT_ENGINE &&
            typeof window.SAT_ENGINE.extractionInfo === 'function'
          ? window.SAT_ENGINE.extractionInfo(rawId, options.minerMk, dep.purity || options.purity)
          : { harvested: isHarvestedRaw(rawId) };
        var row = h('div', 'deposit-row');
        row.dataset.rawId = rawId;
        var name = h('span', 'deposit-name');
        name.appendChild(iconEl(rawId, 'icon-sm'));
        name.appendChild(h('span', null, itemName(rawId)));
        var badge = h('span', 'deposit-limiting-badge', '★');
        badge.hidden = true;
        name.appendChild(badge);
        row.appendChild(name);
        if (info.harvested) {
          var rateLab = h('label', null);
          rateLab.appendChild(h('span', null, t('harvestedRate')));
          var rateIn = document.createElement('input');
          rateIn.type = 'number'; rateIn.min = '0'; rateIn.step = 'any';
          rateIn.value = String(cleanNum(dep.rate != null ? dep.rate : 60));
          rateIn.addEventListener('input', function () {
            dep.rate = parseFloat(rateIn.value) || 0;
            recalcSoon();
          });
          rateLab.appendChild(rateIn);
          row.appendChild(rateLab);
          row.appendChild(h('span'));
        } else {
          var countLab = h('label', null);
          countLab.appendChild(h('span', null, t('depositCount')));
          var countIn = document.createElement('input');
          countIn.type = 'number'; countIn.min = '0'; countIn.step = '1';
          countIn.value = String(dep.count != null ? dep.count : 1);
          countIn.addEventListener('input', function () {
            dep.count = parseFloat(countIn.value) || 0;
            recalcSoon();
          });
          countLab.appendChild(countIn);
          row.appendChild(countLab);
          if (rawId === 'water') {
            row.appendChild(h('span'));
          } else {
            var purLab = h('label', null);
            purLab.appendChild(h('span', null, t('purity')));
            var purSel = document.createElement('select');
            [['impure', t('impure')], ['normal', t('normal')], ['pure', t('pure')]].forEach(function (o) {
              var opt = document.createElement('option');
              opt.value = o[0]; opt.textContent = o[1];
              purSel.appendChild(opt);
            });
            purSel.value = dep.purity || options.purity;
            purSel.addEventListener('change', function () {
              dep.purity = purSel.value;
              recalc();
            });
            purLab.appendChild(purSel);
            row.appendChild(purLab);
          }
        }
        var supply = h('span', 'deposit-supply');
        supply.dataset.depositSupply = rawId;
        row.appendChild(supply);
        box.appendChild(row);
      });
    }
    updateInverseUI();
  }
  function updateInverseUI() {
    var box = $('#inverse-result');
    if (!box) return;
    box.innerHTML = '';
    box.classList.remove('is-missing');
    if (calcMode !== 'inverse' || !inverseInfo) return;
    /* Apports + badge du facteur limitant, sans reconstruire les champs
       (on ne perd pas le focus pendant la saisie). */
    $$('.deposit-row').forEach(function (row) {
      var rawId = row.dataset.rawId;
      var sup = inverseInfo.supplies && inverseInfo.supplies[rawId];
      var limiting = inverseInfo.ok && inverseInfo.limitingAll.indexOf(rawId) >= 0;
      row.classList.toggle('is-limiting', !!limiting);
      var badge = $('.deposit-limiting-badge', row);
      if (badge) badge.hidden = !limiting;
      var supplyEl = $('[data-deposit-supply]', row);
      if (supplyEl && sup) {
        var txt = t('depositSupply', { rate: fmt(sup.supply) });
        if (!sup.harvested && sup.perDeposit > 0)
          txt += ' · ' + t('depositEach', { rate: fmt(sup.perDeposit) });
        if (inverseInfo.ok && sup.supply - sup.used > 0.01)
          txt += ' · ' + t('inverseSurplus', { rate: fmt(sup.supply - sup.used) });
        supplyEl.textContent = txt;
      }
    });
    if (!inverseInfo.ok) {
      box.classList.add('is-missing');
      box.appendChild(h('strong', null, t('inverseMissing', {
        names: inverseInfo.missing.map(function (id) { return itemName(id); }).join(', ')
      })));
      return;
    }
    var maxLine = h('div');
    maxLine.appendChild(h('span', 'inverse-max',
      t('maxProduction') + ' : ' + fmt(inverseInfo.rate) + ' ' + t('perMin') +
      ' — ' + itemName(inverseInfo.item)));
    box.appendChild(maxLine);
    var limLine = h('p');
    if (inverseInfo.driven) {
      limLine.appendChild(h('span', 'inverse-limiting', t('drivenBy', {
        name: itemName(inverseInfo.targetItem), rate: fmt(inverseInfo.targetRate)
      })));
      box.appendChild(limLine);
      if (inverseInfo.targetTransport && inverseInfo.targetTransport.linesNeeded > 1) {
        var tt = inverseInfo.targetTransport;
        box.appendChild(h('p', null, t(
          tt.type === 'pipe' ? 'outputTransportLinesPipe' : 'outputTransportLines', {
            rate: fmt(inverseInfo.targetRate), n: fmt(tt.linesNeeded, 0),
            mk: tt.mk, cap: fmt(tt.capacity, 0)
          })));
      }
    } else {
      limLine.appendChild(h('span', 'inverse-limiting', t('limitingFactor', {
        name: inverseInfo.limitingAll.map(function (id) { return itemName(id); }).join(' + ')
      })));
      box.appendChild(limLine);
    }
    /* Si c'est le tapis (ou le tuyau) qui plafonne, le dire clairement. */
    (inverseInfo.transportLimits || []).forEach(function (lim) {
      box.appendChild(h('p', 'inverse-limiting', t(
        lim.type === 'pipe' ? 'pipeLimiting' : 'beltLimiting', {
          mk: lim.mk, name: itemName(lim.rawId),
          cap: fmt(lim.capacity, 0), uncapped: fmt(lim.perDepositUncapped, 0)
        })));
    });
    if (inverseInfo.outputTransport && inverseInfo.outputTransport.linesNeeded > 1) {
      var ot = inverseInfo.outputTransport;
      box.appendChild(h('p', null, t(
        ot.type === 'pipe' ? 'outputTransportLinesPipe' : 'outputTransportLines', {
          rate: fmt(inverseInfo.rate), n: fmt(ot.linesNeeded, 0),
          mk: ot.mk, cap: fmt(ot.capacity, 0)
        })));
    }
  }

  /* ================= Boost par bloc (clic sur un bloc) =================
     Ergonomie type réglage fin par nœud : on clique le bloc, on règle
     son % à lui, les éclats ne sont payés que pour ce bloc. */
  var nodeBoostState = null;
  function closeNodeBoost() {
    var pop = $('#node-boost-popover');
    if (pop) pop.hidden = true;
    nodeBoostState = null;
  }
  function openNodeBoost(node, clientX, clientY) {
    var pop = $('#node-boost-popover');
    if (!pop || !node || !node.itemId) return;
    var globalClock = node.isRaw ? options.overclockExtractors : options.overclockMachines;
    var current = nodeClocks[node.itemId] != null ? nodeClocks[node.itemId] : globalClock;
    /* Machines à 100 % : base pour l'aperçu en direct du popover. */
    var baseMachines = (node.machines || 0) * (node.clockPercent || current) / 100;
    nodeBoostState = { itemId: node.itemId, baseMachines: baseMachines };
    pop.innerHTML = '';
    var head = h('div', 'node-boost-head');
    var titleWrap = h('div');
    titleWrap.appendChild(h('strong', null, t('nodeBoostTitle') + ' — ' + node.name));
    /* Sous-titre : machine + débit du bloc. Le nombre de machines à
       construire n'apparaît qu'une fois, dans la ligne sous les
       préréglages (avant : même info répétée, exact illisible). */
    titleWrap.appendChild(h('p', 'node-boost-sub',
      (node.machineName || '') +
      (node.rate > 0 ? (node.machineName ? ' · ' : '') + fmt(node.rate) + ' ' + t('perMin') : '')));
    head.appendChild(titleWrap);
    var closeBtn = h('button', 'icon-btn');
    closeBtn.innerHTML = '<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    closeBtn.setAttribute('aria-label', t('close'));
    closeBtn.addEventListener('click', closeNodeBoost);
    head.appendChild(closeBtn);
    pop.appendChild(head);
    var valueLine = h('div');
    var valueEl = h('span', 'node-boost-value', fmt(current, 0) + ' %');
    valueLine.appendChild(valueEl);
    pop.appendChild(valueLine);
    var slider = document.createElement('input');
    slider.type = 'range'; slider.min = '100'; slider.max = '250'; slider.step = '5';
    slider.value = String(current);
    slider.setAttribute('aria-label', t('nodeBoostTitle'));
    pop.appendChild(slider);
    var presets = h('span', 'oc-presets');
    [100, 150, 200, 250].forEach(function (v) {
      var b = h('button', 'oc-preset' + (v === current ? ' is-active' : ''), v + ' %');
      b.type = 'button';
      b.addEventListener('click', function () { applyNodeClock(v, true); });
      presets.appendChild(b);
    });
    pop.appendChild(presets);
    var meta = h('div', 'node-boost-meta');
    var shardsEl = h('span');
    var globalEl = h('span', null, t('nodeBoostGlobal', { n: fmt(globalClock, 0) }));
    meta.appendChild(shardsEl); meta.appendChild(globalEl);
    pop.appendChild(meta);
    /* Débit visé : taper ex. 480 sur le minerai pilote toute la chaîne. */
    var targetWrap = h('div', 'node-target');
    var targetLab = h('label', 'node-target-label', t('targetRate'));
    var targetIn = document.createElement('input');
    targetIn.type = 'number'; targetIn.min = '0'; targetIn.step = 'any';
    targetIn.value = node.rate > 0 ? String(cleanNum(node.rate)) : '';
    targetIn.setAttribute('aria-label', t('targetRate'));
    targetLab.appendChild(targetIn);
    targetWrap.appendChild(targetLab);
    var targetBtn = h('button', 'btn btn-small', t('applyTargetRate'));
    targetBtn.type = 'button';
    function applyTarget() {
      var v = parseFloat(String(targetIn.value).replace(',', '.'));
      if (!isFinite(v) || v <= 0) { targetIn.focus(); return; }
      drivenTarget = { itemId: node.itemId, rate: v };
      calcMode = 'inverse';
      depositsSignature = '';
      closeNodeBoost();
      syncCalcModeUI(); renderPlans();
      if (!sharedPlanActive) saveSettings();
      recalc();
      var panel = $('#inverse-panel');
      if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    targetBtn.addEventListener('click', applyTarget);
    targetIn.addEventListener('focus', function () {
      setTimeout(function () {
        targetBtn.scrollIntoView({ block: 'nearest' });
      }, 60);
    });
    targetIn.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); applyTarget(); }
    });
    targetWrap.appendChild(targetBtn);
    pop.appendChild(targetWrap);
    var actions = h('div', 'node-boost-actions');
    var resetBtn = h('button', 'btn btn-small btn-ghost', t('nodeBoostReset'));
    resetBtn.type = 'button';
    resetBtn.addEventListener('click', function () {
      delete nodeClocks[node.itemId];
      slider.value = String(globalClock);
      refreshMeta(globalClock);
      recalc();
    });
    actions.appendChild(resetBtn);
    pop.appendChild(actions);
    function refreshMeta(v) {
      valueEl.textContent = fmt(v, 0) + ' %';
      var machines = baseMachines / (v / 100);
      var rounded = Math.ceil(machines - 1e-9);
      var shards = v > 100 ? rounded * Math.ceil((v - 100) / 50 - 1e-9) : 0;
      /* « 1 machine à construire (utilisation : 3 %) » plutôt que
         « 1 machine(s) (0,03) » : l'exact minuscule ne parle à personne.
         Utilisation pleine (ou quasi) : on ne montre que le nombre. */
      var usage = rounded > 0 ? machines / rounded * 100 : 100;
      var machinesLine = usage >= 99.5
        ? t('machinesBuildOnly', { n: fmt(rounded, 0) })
        : t('machinesBuildUsage', { n: fmt(rounded, 0), p: fmt(usage, usage < 10 ? 1 : 0) });
      shardsEl.textContent = machinesLine +
        ' · ' + t('nodeBoostShards', { n: fmt(shards, 0) });
      $$('.oc-preset', pop).forEach(function (b) {
        b.classList.toggle('is-active', parseInt(b.textContent, 10) === v);
      });
    }
    function syncFromResult() {
      /* Après recalcul, l'aperçu suit le vrai résultat (en mode inversé,
         booster un extracteur change toute la chaîne). */
      if (!lastResult || !lastResult.nodes) return;
      var n = lastResult.nodes.filter(function (x) {
        return (x.item || x.itemId) === node.itemId;
      })[0];
      if (n) {
        baseMachines = (n.machines || 0) * (n.clockPercent || 100) / 100;
        refreshMeta(parseFloat(slider.value));
      }
    }
    function applyNodeClock(v, immediate) {
      v = clampClock(v);
      nodeClocks[node.itemId] = v;
      slider.value = String(v);
      refreshMeta(v);
      if (immediate) { recalc(); syncFromResult(); }
      else { recalcSoon(); setTimeout(syncFromResult, 280); }
    }
    slider.addEventListener('input', function () { applyNodeClock(slider.value, false); });
    refreshMeta(current);
    pop.hidden = false;
    pop.scrollTop = 0;
    /* Position près du clic, bornée à l'écran (mobile : feuille du bas en CSS). */
    var w = pop.offsetWidth || 320, hh = pop.offsetHeight || 240;
    pop.style.left = Math.max(8, Math.min(clientX + 14, window.innerWidth - w - 8)) + 'px';
    pop.style.top = Math.max(8, Math.min(clientY + 14, window.innerHeight - hh - 8)) + 'px';
  }

  /* Coût de construction : machines/extracteurs du plan (arrondis au
     supérieur) x coût de construction du jeu, additionnés par matériau.
     Éclats de puissance du boost inclus. Machine sans coût connu :
     signalée, jamais inventée. */
  function buildCostData() {
    var totals = {}, unknown = [], hasWell = false;
    /* Object.create(null) : la machine « constructor » entrerait sinon en
       collision avec Object.constructor et le compteur deviendrait du texte. */
    var machineCounts = Object.create(null);
    if (!lastResult) return { items: [], machines: [], unknown: unknown, hasWell: false };
    (lastResult.nodes || []).forEach(function (n) {
      var count = n.machinesRounded != null ? n.machinesRounded
        : Math.ceil((n.machines || 0) - 1e-9);
      if (!(count > 0)) return;
      var machineId = n.machine || n.machineId || null;
      if (machineId) machineCounts[machineId] = (machineCounts[machineId] || 0) + count;
      if (machineId === 'resource-well-extractor') hasWell = true;
      var cost = machineId && BUILD_COSTS[machineId];
      if (!cost) {
        var label = n.machineName || machineNameOf(machineId) || machineId || '?';
        if (unknown.indexOf(label) < 0) unknown.push(label);
        return;
      }
      Object.keys(cost).forEach(function (itemId) {
        totals[itemId] = (totals[itemId] || 0) + cost[itemId] * count;
      });
    });
    var shards = lastResult.totalPowerShards || 0;
    if (shards > 0) totals['power-shard'] = (totals['power-shard'] || 0) + shards;
    var items = Object.keys(totals).map(function (itemId) {
      return { itemId: itemId, name: itemName(itemId), amount: totals[itemId], icon: iconOf(itemId) };
    }).sort(function (a, b) { return b.amount - a.amount || String(a.name).localeCompare(String(b.name)); });
    /* Récap des machines à construire : sans lui, la liste de matériaux
       semble sortie de nulle part (ex. une seule foreuse Mk.3 explique à
       elle seule superordinateurs, cadres fusionnés et turbomoteurs). */
    var machines = Object.keys(machineCounts).map(function (machineId) {
      return { machineId: machineId, name: machineNameOf(machineId),
        count: machineCounts[machineId],
        icon: MACHINES[machineId] ? MACHINES[machineId].icon : null };
    }).sort(function (a, b) { return b.count - a.count || String(a.name).localeCompare(String(b.name)); });
    return { items: items, machines: machines, unknown: unknown, hasWell: hasWell };
  }
  function buildCostNotes(cost) {
    var notes = [t('buildCostNote')];
    if (cost.hasWell) notes.push(t('buildCostWellNote'));
    if (cost.unknown.length) notes.push(t('buildCostUnknown', { names: cost.unknown.join(', ') }));
    return notes;
  }
  function renderBuildCost(wrap) {
    var cost = buildCostData();
    if (!cost.items.length && !cost.unknown.length) return;
    var section = h('section', 'build-cost');
    section.appendChild(h('h3', 'sub-title', '🏗 ' + t('buildCost')));
    if (cost.machines && cost.machines.length) {
      section.appendChild(h('p', 'build-cost-sublabel', '⚙ ' + t('machinesToBuild')));
      var mChips = h('div', 'build-cost-chips');
      cost.machines.forEach(function (m) {
        var chip = h('span', 'build-cost-chip build-cost-chip-machine');
        if (m.icon) {
          var img = document.createElement('img');
          img.src = m.icon; img.alt = ''; img.loading = 'lazy'; img.className = 'icon-sm-img';
          chip.appendChild(img);
        }
        chip.appendChild(h('span', null, m.name + ' × ' + fmt(m.count, 0)));
        mChips.appendChild(chip);
      });
      section.appendChild(mChips);
      section.appendChild(h('p', 'build-cost-sublabel', '🧱 ' + t('buildMaterials')));
    }
    var chips = h('div', 'build-cost-chips');
    cost.items.forEach(function (it) {
      var chip = h('span', 'build-cost-chip');
      chip.appendChild(iconEl(it.itemId, 'icon-sm'));
      chip.appendChild(h('span', null, it.name + ' × ' + fmt(it.amount, 0)));
      chips.appendChild(chip);
    });
    section.appendChild(chips);
    buildCostNotes(cost).forEach(function (note) {
      section.appendChild(h('p', 'hint build-cost-note', note));
    });
    wrap.appendChild(section);
  }

  /* Fiche d'informations de l'export (photo 2) : sections prêtes à
     dessiner par diagram.js — plans/débits, ressources et pureté des
     gisements, convoyeurs/tuyaux et lignes, machines, matériaux,
     rejets, sous-produits réutilisés, puissance et éclats. */
  function exportInfoSections(cost) {
    if (!lastResult) return [];
    var sections = [];
    var planItems = (calcMode === 'inverse' && inverseInfo && inverseInfo.ok
      ? [{ itemId: inverseInfo.item, rate: inverseInfo.rate }]
      : plans.filter(function (pl) { return pl.itemId && pl.rate > 0; }))
      .map(function (pl) {
        return { name: itemName(pl.itemId),
          detail: fmt(pl.rate) + ' ' + t('perMin'), icon: iconOf(pl.itemId) };
      });
    if (planItems.length) sections.push({ title: t('infoPlans'), items: planItems });
    var rawItems = (lastResult.nodes || []).filter(function (n) {
      return n.isRaw && n.rate > 0.0005;
    }).sort(function (a, b) { return b.rate - a.rate; }).map(function (n) {
      var id = n.item || n.itemId;
      var parts = [fmt(n.rate) + ' ' + t('perMin')];
      var count = n.machinesRounded != null ? n.machinesRounded
        : Math.ceil((n.machines || 0) - 1e-9);
      if (count > 0 && (n.machine || n.machineId))
        parts.push(fmt(count, 0) + ' × ' + (n.machineName || machineNameOf(n.machine || n.machineId)));
      if (id !== 'water' && count > 0) {
        var purity = (deposits[id] && deposits[id].purity) || options.purity;
        parts.push(t('infoNodePurity', { purity: t(purity).toLowerCase() }));
      }
      return { name: itemName(id), detail: parts.join(' · '), icon: iconOf(id) };
    });
    if (rawItems.length) sections.push({ title: t('infoResources'), items: rawItems });
    var beltCap = { 1: 60, 2: 120, 3: 270, 4: 480, 5: 780, 6: 1200 }[options.beltMk] || 780;
    var pipeCap = { 1: 300, 2: 600 }[options.pipeMk] || 600;
    var belt = { flows: 0, maxLines: 0 }, pipe = { flows: 0, maxLines: 0 };
    function countFlow(itemId, rate) {
      if (!(rate > 0.0005)) return;
      var fluid = ITEM_BY_ID[itemId] && ITEM_BY_ID[itemId].fluid;
      var bucket = fluid ? pipe : belt;
      var cap = fluid ? pipeCap : beltCap;
      bucket.flows++;
      bucket.maxLines = Math.max(bucket.maxLines, Math.ceil(rate / cap - 1e-9));
    }
    (lastResult.edges || []).forEach(function (e) { countFlow(e.item || e.from, e.rate); });
    /* La sortie du produit final prend aussi un convoyeur / tuyau. */
    (lastResult.nodes || []).forEach(function (n) {
      if (n.isFinal) countFlow(n.item || n.itemId, n.rate);
    });
    var transportItems = [];
    if (belt.flows) transportItems.push({
      name: t('beltMk') + ' Mk.' + options.beltMk + ' (' + fmt(beltCap, 0) + ' ' + t('perMin') + ')',
      detail: t('infoTransportDetail', { flows: fmt(belt.flows, 0), lines: fmt(belt.maxLines, 0) }),
      icon: 'img/icons/conveyor-belt.png' });
    if (pipe.flows) transportItems.push({
      name: t('pipeMk') + ' Mk.' + options.pipeMk + ' (' + fmt(pipeCap, 0) + ' ' + t('perMin') + ')',
      detail: t('infoTransportDetail', { flows: fmt(pipe.flows, 0), lines: fmt(pipe.maxLines, 0) }),
      icon: 'img/icons/pipeline.png' });
    if (transportItems.length) sections.push({ title: t('infoTransport'), items: transportItems });
    if (cost.machines && cost.machines.length) sections.push({
      title: t('machinesToBuild'),
      items: cost.machines.map(function (m) {
        return { name: m.name, detail: '× ' + fmt(m.count, 0), icon: m.icon };
      }) });
    if (cost.items && cost.items.length) sections.push({
      title: t('buildMaterials'),
      items: cost.items.map(function (it) {
        return { name: it.name, detail: '× ' + fmt(it.amount, 0), icon: it.icon };
      }) });
    var by = lastResult.byproducts || [];
    var rejectItems = by.filter(function (b) { return b.surplus > 0.0005; })
      .map(function (b) {
        return { name: itemName(b.item),
          detail: '+' + fmt(b.surplus) + ' ' + t('perMin'), icon: iconOf(b.item) };
      });
    if (rejectItems.length) sections.push({
      title: t('rejectsToDrain'), accent: '#37d5e8', items: rejectItems });
    var reusedItems = by.filter(function (b) { return b.consumed > 0.0005; })
      .map(function (b) {
        return { name: itemName(b.item),
          detail: fmt(b.produced) + ' ' + t('perMin') + ' ' + t('byproductProduced') +
            ', ' + fmt(b.consumed) + ' ' + t('byproductReused'),
          icon: iconOf(b.item) };
      });
    if (reusedItems.length) sections.push({
      title: t('infoReused'), accent: '#37d5e8', items: reusedItems });
    var powerItems = [{ name: t('totalPower'),
      detail: fmt(lastResult.totalPowerMW || 0) + ' ' + t('mw'), icon: null }];
    if ((lastResult.totalPowerShards || 0) > 0) powerItems.push({
      name: t('powerShards'), detail: '◆ ' + fmt(lastResult.totalPowerShards, 0),
      icon: iconOf('power-shard') });
    sections.push({ title: t('power'), items: powerItems });
    return sections;
  }
  function diagramCtx() {
    return {
      itemById: itemById, itemName: itemName, iconOf: iconOf, fmt: fmt, t: t,
      machineNameOf: machineNameOf,
      positions: diagramPositions,
      onPositionsChange: function (pos) { diagramPositions = pos || {}; },
      onNodeClick: openNodeBoost,
      hasNodeBoosts: Object.keys(nodeClocks).length > 0,
      onResetBoosts: function () { nodeClocks = {}; closeNodeBoost(); recalc(); },
      onShare: shareCurrentPlan,
      onSavePlan: savePlanFromDiagram,
      toast: toast,
      exportInfo: {
        plans: (calcMode === 'inverse' && inverseInfo && inverseInfo.ok
          ? [{ name: itemName(inverseInfo.item), rate: inverseInfo.rate }]
          : plans.filter(function (p) { return p.itemId && p.rate > 0; })
              .map(function (p) { return { name: itemName(p.itemId), rate: p.rate }; })),
        totalPowerMW: lastResult ? lastResult.totalPowerMW : null,
        totalPowerShards: lastResult ? (lastResult.totalPowerShards || 0) : 0,
        buildCost: buildCostData(),
        sections: exportInfoSections(buildCostData()),
        buildCostNotes: buildCostNotes(buildCostData())
      }
    };
  }
  function recalc() {
    lastResult = runCalculate();
    renderDeposits();
    renderAltChoices();
    if (currentTab === 'schema') renderDiagram();
    renderDetail();
  }
  function renderDiagram() {
    var wrap = $('#diagram-wrap');
    if (!lastResult) {
      wrap.innerHTML = '';
      var msg = inverseEmptyMessage();
      wrap.appendChild(h('p', 'empty-state', msg));
      return;
    }
    window.Diagram.render(wrap, lastResult, diagramCtx());
    renderBuildCost(wrap);
  }
  function renderDetail() {
    var wrap = $('#detail-wrap');
    wrap.innerHTML = '';
    if (!lastResult) {
      var dmsg = inverseEmptyMessage();
      wrap.appendChild(h('p', 'empty-state', dmsg));
      return;
    }
    var g = window.Diagram.normalize(lastResult, diagramCtx());
    var totalPower = lastResult.totalPowerMW != null ? lastResult.totalPowerMW
      : g.nodes.reduce(function (s, n) { return s + (n.power || 0); }, 0);

    var summary = h('div', 'summary-grid');
    var powerCard = h('div', 'summary-card');
    powerCard.appendChild(h('span', 'summary-label', t('totalPower')));
    powerCard.appendChild(h('strong', 'summary-value', fmt(totalPower) + ' ' + t('mw')));
    summary.appendChild(powerCard);
    var totalShards = lastResult.totalPowerShards != null ? lastResult.totalPowerShards
      : g.nodes.reduce(function (s, n) { return s + (n.powerShards || 0); }, 0);
    if (totalShards > 0) {
      var shardCard = h('div', 'summary-card');
      shardCard.appendChild(h('span', 'summary-label', '◆ ' + t('powerShards')));
      shardCard.appendChild(h('strong', 'summary-value', fmt(totalShards, 0)));
      summary.appendChild(shardCard);
    }
    var rawList = normalizeRawInputs(lastResult, g);
    var rawCard = h('div', 'summary-card');
    rawCard.appendChild(h('span', 'summary-label', t('rawInputs')));
    if (rawList.length) {
      var ul = h('ul', 'raw-list');
      rawList.forEach(function (r) {
        var li = h('li');
        li.appendChild(iconEl(r.itemId, 'icon-sm'));
        li.appendChild(h('span', null, itemName(r.itemId) + ' : ' + fmt(r.rate) + ' ' + t('perMin')));
        ul.appendChild(li);
      });
      rawCard.appendChild(ul);
    } else rawCard.appendChild(h('span', null, '—'));
    summary.appendChild(rawCard);
    /* Bilan des sous-produits : produits, réutilisés dans la chaîne, surplus. */
    var byBalance = (lastResult.byproducts && lastResult.byproducts.length)
      ? lastResult.byproducts : [];
    if (byBalance.length) {
      var byCard = h('div', 'summary-card');
      byCard.appendChild(h('span', 'summary-label', t('byproductBalance')));
      var byUl = h('ul', 'raw-list');
      byBalance.forEach(function (b) {
        var li = h('li');
        li.appendChild(iconEl(b.item, 'icon-sm'));
        var txt = itemName(b.item) + ' : ' + fmt(b.produced) + ' ' + t('perMin') + ' ' +
          t('byproductProduced') + ', ' + fmt(b.consumed) + ' ' + t('byproductReused');
        li.appendChild(h('span', null, txt));
        if (b.surplus > 0.0005)
          li.appendChild(h('span', 'byproduct-surplus',
            t('surplusShort') + ' +' + fmt(b.surplus) + ' ' + t('perMin')));
        byUl.appendChild(li);
      });
      byCard.appendChild(byUl);
      if (byBalance.some(function (b) { return b.surplus > 0.0005; }))
        byCard.appendChild(h('p', 'hint', t('byproductDrainHint')));
      summary.appendChild(byCard);
    }
    wrap.appendChild(summary);

    var warnings = (lastResult.warnings || []).filter(Boolean);
    if (warnings.length) {
      var warnBox = h('div', 'warnings-box');
      warnings.forEach(function (w) {
        warnBox.appendChild(h('p', 'warning-line',
          '⚠ ' + itemName(w.from) + ' → ' + itemName(w.to) + ' : ' + fmt(w.rate) + ' ' + t('perMin') +
          ' > ' + fmt(w.capacity) + ' ' + t('perMin') + ' — ' + t('capacityWarning') +
          (w.lines ? ' (×' + fmt(w.lines, 0) + ')' : '')));
      });
      wrap.appendChild(warnBox);
    }

    var tableWrap = h('div', 'table-wrap');
    var table = h('table', 'detail-table');
    var thead = h('thead'); var trh = h('tr');
    [t('step'), t('production'), t('byproducts'), t('machines'), t('recipe'), t('power')].forEach(function (label) {
      trh.appendChild(h('th', null, label));
    });
    thead.appendChild(trh); table.appendChild(thead);
    var tbody = h('tbody');
    g.nodes.slice().sort(function (a, b) { return a.depth - b.depth || String(a.name).localeCompare(String(b.name)); })
      .forEach(function (n) {
        var tr = h('tr', n.isFinal ? 'is-final' : n.isSurplusOnly ? 'is-surplus' : n.isRaw ? 'is-raw' : '');
        var tdItem = h('td');
        tdItem.appendChild(iconEl(n.itemId, 'icon-sm'));
        tdItem.appendChild(h('span', null, ' ' + n.name));
        if (n.isFinal) tdItem.appendChild(h('span', 'badge badge-final', t('finalProduct')));
        if (n.isRaw) tdItem.appendChild(h('span', 'badge badge-raw', t('rawMaterial')));
        if (n.isSurplusOnly)
          tdItem.appendChild(h('span', 'badge badge-byproduct', t('surplusToDrain')));
        else if (n.surplus != null && n.surplus > 0.001)
          tdItem.appendChild(h('span', 'badge badge-byproduct',
            t('surplusShort') + ' +' + fmt(n.surplus) + ' ' + t('perMin')));
        tr.appendChild(tdItem);
        tr.appendChild(h('td', null, n.isSurplusOnly
          ? '+' + fmt(n.surplus) + ' ' + t('perMin')
          : n.rate != null ? fmt(n.rate) + ' ' + t('perMin') : '—'));
        var tdBy = h('td');
        if (n.byproducts && n.byproducts.length) {
          var byBox = h('div', 'byproduct-cell');
          n.byproducts.forEach(function (b) {
            var line = h('span', 'byproduct-line');
            line.appendChild(iconEl(b.itemId, 'icon-sm'));
            line.appendChild(h('span', null,
              '+ ' + b.name + ' ' + fmt(b.rate) + ' ' + t('perMin')));
            if (b.consumed > 0.0005)
              line.appendChild(h('span', 'hint',
                '(' + fmt(b.consumed) + ' ' + t('byproductReused') + ')'));
            if (b.surplus > 0.0005)
              line.appendChild(h('span', 'byproduct-surplus',
                t('surplusShort') + ' +' + fmt(b.surplus) + ' ' + t('perMin')));
            byBox.appendChild(line);
          });
          tdBy.appendChild(byBox);
        } else tdBy.textContent = '—';
        tr.appendChild(tdBy);
        tr.appendChild(h('td', null, n.machines != null && n.machines > 0
          ? window.Diagram.machineLabel(n, diagramCtx())
            + (n.clockPercent != null && n.clockPercent > 100
              ? ' · ⚡' + fmt(n.clockPercent, 0) + ' %' +
                (n.clockCustom ? ' (' + t('boostCustom') + ')' : '') : '')
            + (n.powerShards != null && n.powerShards > 0
              ? ' · ◆ ' + fmt(n.powerShards, 0) : '') : '—'));
        tr.appendChild(h('td', null, n.recipeName || '—'));
        tr.appendChild(h('td', null, n.power != null && n.power > 0 ? fmt(n.power) + ' ' + t('mw') : '—'));
        tbody.appendChild(tr);
      });
    table.appendChild(tbody);
    tableWrap.appendChild(table);
    wrap.appendChild(tableWrap);
  }
  function normalizeRawInputs(result, g) {
    var raw = result.rawInputs;
    var list = [];
    if (Array.isArray(raw)) list = raw.map(function (r) {
      return r && typeof r === 'object'
        ? { itemId: r.itemId || r.item || r.id, rate: parseFloat(r.rate != null ? r.rate : r.amount) || 0 }
        : { itemId: r, rate: 0 };
    });
    else if (raw && typeof raw === 'object') list = Object.keys(raw).map(function (k) {
      return { itemId: k, rate: parseFloat(raw[k]) || 0 };
    });
    list = list.filter(function (r) { return r.itemId; });
    if (!list.length && g) list = g.nodes.filter(function (n) { return n.isRaw; })
      .map(function (n) { return { itemId: n.itemId, rate: n.rate || 0 }; });
    return list;
  }
  function renderAltChoices() {
    var box = $('#alt-choices');
    box.innerHTML = '';
    var stepIds = [], seen = {};
    /* produit(s) final(aux) d'abord, puis chaque étape du calcul */
    plans.forEach(function (p) { if (p.itemId && !seen[p.itemId]) { seen[p.itemId] = true; stepIds.push(p.itemId); } });
    if (lastResult && Array.isArray(lastResult.nodes)) {
      lastResult.nodes.forEach(function (n) {
        var id = n.itemId || n.item || n.id;
        if (id && !seen[id] && !(n.isRaw || n.raw)) { seen[id] = true; stepIds.push(id); }
      });
    }
    var rows = 0;
    stepIds.forEach(function (itemId) {
      var alts = (ALT_BY_ITEM[itemId] || []).filter(function (r) { return r.usableInCalc; });
      if (!alts.length) return;
      rows++;
      var unlocked = alts.filter(function (r) {
        return state.altUnlocked.indexOf(r.id) >= 0 || sharedAltIds[r.id];
      });
      var row = h('div', 'alt-choice-row');
      var label = h('label', 'alt-choice-label');
      label.appendChild(iconEl(itemId, 'icon-sm'));
      label.appendChild(h('span', null, itemName(itemId)));
      row.appendChild(label);
      var select = document.createElement('select');
      var def = document.createElement('option');
      def.value = ''; def.textContent = t('defaultRecipe');
      select.appendChild(def);
      unlocked.forEach(function (r) {
        var opt = document.createElement('option');
        opt.value = r.id; opt.textContent = recipeName(r);
        select.appendChild(opt);
      });
      select.value = options.recipeChoices[itemId] || '';
      if (select.value !== (options.recipeChoices[itemId] || '')) {
        delete options.recipeChoices[itemId]; select.value = '';
      }
      var formula = h('p', 'formula');
      function refreshFormula() {
        var chosen = select.value ? ALT_BY_ID[select.value] : DEFAULT_RECIPE_BY_ITEM[itemId];
        formula.textContent = chosen ? formulaText(chosen) : '';
        if (alts.length > unlocked.length) {
          formula.textContent += '  (' + t('unlockedCount', { a: unlocked.length, b: alts.length }) + ')';
        }
      }
      select.addEventListener('change', function () {
        if (select.value) options.recipeChoices[itemId] = select.value;
        else delete options.recipeChoices[itemId];
        refreshFormula(); recalc();
      });
      refreshFormula();
      var right = h('div', 'alt-choice-right');
      right.appendChild(select); right.appendChild(formula);
      row.appendChild(right);
      box.appendChild(row);
    });
    if (!rows) box.appendChild(h('p', 'empty-state', t('pickItemHint')));
  }

  /* ================= Recettes alternatives ================= */
  var CAT_ORDER = ['standard', 'pure', 'alloy', 'efficiency', 'byproduct', 'other'];
  function categoryKey(r) {
    var c = String(r.category || '').toLowerCase();
    if (ALT_CATEGORIES[c]) return c;
    if (/pure|pur/.test(c)) return 'pure';
    if (/alloy|alliage/.test(c)) return 'alloy';
    if (/efficien|efficac|rendement/.test(c)) return 'efficiency';
    if (/by.?product|sous.?produit|recycl/.test(c)) return 'byproduct';
    if (/standard|default|défaut|classique/.test(c)) return 'standard';
    if (c) return c;
    var name = recipeName(r).toLowerCase();
    if (/^pure |pur\(|pur /.test(name)) return 'pure';
    if (/alloy|alliage/.test(name)) return 'alloy';
    return 'other';
  }
  function categoryLabel(key) {
    if (ALT_CATEGORIES[key]) return localName({ name: ALT_CATEGORIES[key] }, key);
    var map = {
      standard: 'catStandard', pure: 'catPure', alloy: 'catAlloy',
      efficiency: 'catEfficiency', byproduct: 'catByproduct', other: 'catOther'
    };
    return map[key] ? t(map[key]) : key;
  }
  /* Recherche insensible aux accents et à la casse, toutes langues :
     « vis » trouve « Vis moulées », « screw » aussi, « electrolimace »
     trouve « électrolimace ». Chaque mot tapé doit être présent. */
  function searchNorm(s) {
    return String(s == null ? '' : s).toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/œ/g, 'oe').replace(/æ/g, 'ae');
  }
  function allLangTexts(obj) {
    var texts = [];
    if (!obj) return texts;
    ['name', 'names', 'description', 'desc'].forEach(function (k) {
      var v = obj[k];
      if (typeof v === 'string') texts.push(v);
      else if (v && typeof v === 'object')
        Object.keys(v).forEach(function (lang) { if (v[lang]) texts.push(v[lang]); });
    });
    if (obj.nameEn) texts.push(obj.nameEn);
    if (obj.nameFr) texts.push(obj.nameFr);
    return texts;
  }
  function searchMatches(haystackTexts, query) {
    var hay = searchNorm(haystackTexts.join(' '));
    return searchNorm(query).split(/\s+/).filter(Boolean)
      .every(function (word) { return hay.indexOf(word) >= 0; });
  }
  function itemAllNames(itemId) {
    var it = ITEM_BY_ID[itemId];
    return it ? allLangTexts(it.raw || it).concat([itemName(it), it.id]) : [itemId];
  }
  function renderAltFilterButtons() {
    var unlocked = state.altUnlocked.length;
    var counts = { all: ALT.length, unlocked: unlocked, locked: ALT.length - unlocked };
    var keys = { all: 'altFilterAll', unlocked: 'altFilterUnlocked', locked: 'altFilterLocked' };
    $$('#alt-filter [data-alt-filter]').forEach(function (btn) {
      var mode = btn.dataset.altFilter;
      var active = altFilter === mode;
      btn.textContent = t(keys[mode], { n: fmt(counts[mode], 0) });
      btn.classList.toggle('is-active', active);
      btn.classList.toggle('btn-ghost', !active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }
  function renderAlt() {
    var query = ($('#alt-search').value || '').trim();
    var searched = ALT.filter(function (r) {
      if (!query) return true;
      var texts = allLangTexts(r.raw || r).concat([recipeName(r), r.id, machineName(r)]);
      r.outputs.forEach(function (o) { texts = texts.concat(itemAllNames(o.itemId)); });
      r.inputs.forEach(function (i) { texts = texts.concat(itemAllNames(i.itemId)); });
      return searchMatches(texts, query);
    });
    /* Filtre débloquées / pas encore, combiné à la recherche. */
    var list = PROGRESS ? PROGRESS.filterAlt(searched, state.altUnlocked, altFilter) : searched;
    var usable = ALT.filter(function (r) { return r.usableInCalc; }).length;
    $('#alt-counters').textContent =
      t('unlockedCount', { a: state.altUnlocked.length, b: ALT.length }) +
      ' · ' + t('altFilterLocked', { n: fmt(ALT.length - state.altUnlocked.length, 0) }) +
      ' · ' + t('shownCount', { n: list.length }) +
      (usable !== ALT.length ? ' · ' + fmt(usable, 0) + ' / ' + fmt(ALT.length, 0) + ' ⚙' : '');
    renderAltFilterButtons();
    renderAltSaveStatus();
    renderAltBulk(list);
    var box = $('#alt-list');
    box.innerHTML = '';
    if (!ALT.length) { box.appendChild(h('p', 'empty-state', t('noData'))); return; }
    if (!list.length) {
      var emptyKey = !query && altFilter === 'unlocked' ? 'altNoneUnlocked'
        : !query && altFilter === 'locked' ? 'altAllUnlocked' : 'noResult';
      box.appendChild(h('p', 'empty-state', t(emptyKey)));
      return;
    }
    var groups = {};
    list.forEach(function (r) { var k = categoryKey(r); (groups[k] = groups[k] || []).push(r); });
    var preferred = Object.keys(ALT_CATEGORIES).length ? Object.keys(ALT_CATEGORIES) : CAT_ORDER;
    var keys = preferred.filter(function (k) { return groups[k]; })
      .concat(Object.keys(groups).filter(function (k) { return preferred.indexOf(k) < 0; }).sort());
    keys.forEach(function (key) {
      var section = h('div', 'alt-category');
      var unlockedInCat = groups[key].filter(function (r) { return state.altUnlocked.indexOf(r.id) >= 0; }).length;
      section.appendChild(h('h2', 'sub-title',
        categoryLabel(key) + ' — ' + t('unlockedCount', { a: unlockedInCat, b: groups[key].length })));
      var grid = h('div', 'alt-grid');
      groups[key].slice().sort(function (a, b) { return recipeName(a).localeCompare(recipeName(b)); })
        .forEach(function (r) {
          var card = h('article', 'alt-card' + (state.altUnlocked.indexOf(r.id) >= 0 ? ' is-unlocked' : ''));
          var head = h('div', 'alt-card-head');
          var out = r.outputs[0];
          if (out) head.appendChild(iconEl(out.itemId, 'icon-md'));
          head.appendChild(h('h3', null, recipeName(r)));
          card.appendChild(head);
          card.appendChild(h('p', 'formula', formulaText(r)));
          var lab = h('label', 'check-label');
          var cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.checked = state.altUnlocked.indexOf(r.id) >= 0;
          cb.addEventListener('change', function () {
            if (cb.checked) { if (state.altUnlocked.indexOf(r.id) < 0) state.altUnlocked.push(r.id); }
            else {
              state.altUnlocked = state.altUnlocked.filter(function (id) { return id !== r.id; });
              Object.keys(options.recipeChoices).forEach(function (itemId) {
                if (options.recipeChoices[itemId] === r.id) delete options.recipeChoices[itemId];
              });
            }
            card.classList.toggle('is-unlocked', cb.checked);
            stateChanged();
            if (altFilter !== 'all') renderAlt(); else renderAltCountersOnly();
            recalc();
          });
          lab.appendChild(cb);
          lab.appendChild(h('span', null, t('unlocked')));
          card.appendChild(lab);
          grid.appendChild(card);
        });
      section.appendChild(grid);
      box.appendChild(section);
    });
  }
  /* Tout cocher / décocher : agit sur les recettes AFFICHÉES (recherche
     respectée), libellé avec le nombre pour que ce soit sans ambiguïté.
     Confirmation avant de décocher en masse (>= 5) : progression longue
     à recocher un par un. */
  function renderAltBulk(list) {
    var wrap = $('#alt-bulk');
    if (!wrap) return;
    wrap.innerHTML = '';
    var toCheck = list.filter(function (r) { return state.altUnlocked.indexOf(r.id) < 0; });
    var toUncheck = list.filter(function (r) { return state.altUnlocked.indexOf(r.id) >= 0; });
    var checkBtn = h('button', 'btn btn-small', t('selectAllShown', { n: fmt(toCheck.length, 0) }));
    checkBtn.disabled = !toCheck.length;
    checkBtn.addEventListener('click', function () {
      toCheck.forEach(function (r) { state.altUnlocked.push(r.id); });
      stateChanged(); renderAlt(); recalc();
      toast(t('altBulkChecked', { n: fmt(toCheck.length, 0) }));
    });
    var uncheckBtn = h('button', 'btn btn-small btn-ghost', t('deselectAllShown', { n: fmt(toUncheck.length, 0) }));
    uncheckBtn.disabled = !toUncheck.length;
    uncheckBtn.addEventListener('click', function () {
      if (toUncheck.length >= 5 &&
          !window.confirm(t('confirmUncheckAlt', { n: fmt(toUncheck.length, 0) }))) return;
      var removed = {};
      toUncheck.forEach(function (r) { removed[r.id] = true; });
      state.altUnlocked = state.altUnlocked.filter(function (id) { return !removed[id]; });
      Object.keys(options.recipeChoices).forEach(function (itemId) {
        if (removed[options.recipeChoices[itemId]]) delete options.recipeChoices[itemId];
      });
      stateChanged(); renderAlt(); recalc();
      toast(t('altBulkUnchecked', { n: fmt(toUncheck.length, 0) }));
    });
    wrap.appendChild(checkBtn); wrap.appendChild(uncheckBtn);
  }
  function renderAltCountersOnly() {
    var usable = ALT.filter(function (r) { return r.usableInCalc; }).length;
    var shown = $$('.alt-card').length;
    $('#alt-counters').textContent =
      t('unlockedCount', { a: state.altUnlocked.length, b: ALT.length }) +
      ' · ' + t('altFilterLocked', { n: fmt(ALT.length - state.altUnlocked.length, 0) }) +
      ' · ' + t('shownCount', { n: shown }) +
      (usable !== ALT.length ? ' · ' + fmt(usable, 0) + ' / ' + fmt(ALT.length, 0) + ' ⚙' : '');
    renderAltFilterButtons();
  }
  function renderMaterials() {
    var query = ($('#mat-search').value || '').trim().toLowerCase();
    var box = $('#materials-grid');
    box.innerHTML = '';
    var list = ITEMS.filter(function (it) { return !query || itemMatches(it, query); });
    if (!list.length) { box.appendChild(h('p', 'empty-state', t('noResult'))); return; }
    list.slice().sort(function (a, b) { return itemName(a).localeCompare(itemName(b)); }).forEach(function (it) {
      var card = h('div', 'material-card');
      card.appendChild(iconEl(it, 'icon-lg'));
      card.appendChild(h('span', 'material-name', itemName(it)));
      if (it.tier != null) card.appendChild(h('span', 'badge badge-tier', t('tier') + ' ' + it.tier));
      if (it.isRaw) card.appendChild(h('span', 'badge badge-raw', t('rawMaterial')));
      card.title = itemName(it);
      card.addEventListener('click', function () {
        plans[0].itemId = it.id;
        switchView('calc'); renderPlans(); recalc();
      });
      box.appendChild(card);
    });
  }

  /* ================= Carte ================= */
  function renderMap() {
    window.MapView.render($('#map-wrap'), WORLD, {
      t: t, fmt: fmt, localName: localName, state: state, itemName: itemName, toast: toast,
      onCollectible: function (key, value) {
        state.collectibles[key] = value;
        stateChanged();
      },
      onCollectiblesBulk: function (collected, counters) {
        state.collected = collected;
        Object.keys(counters).forEach(function (k) { state.collectibles[k] = counters[k]; });
        stateChanged();
      },
      onMarkerCollected: function (key, id, collected) {
        if (!state.collected) state.collected = {};
        if (collected) state.collected[id] = true; else delete state.collected[id];
        var totals = { somersloop: 106, mercer: 298, drives: 118, slugs: 1242 };
        var cur = parseInt(state.collectibles[key], 10) || 0;
        state.collectibles[key] = Math.max(0, Math.min(totals[key] || 9999, cur + (collected ? 1 : -1)));
        stateChanged();
      }
    });
  }

  /* ================= Progression / export-import ================= */
  function tierName(n) {
    var tiers = asArray(WORLD.tiers);
    var found = tiers.filter(function (x) { return parseInt(x.id != null ? x.id : x.tier, 10) === n; })[0]
      || tiers[n];
    if (found) {
      var name = localName(found, null);
      if (name && name !== String(found.id)) return name;
    }
    return t('tier') + ' ' + n;
  }
  function renderProgress() {
    var grid = $('#tier-grid');
    grid.innerHTML = '';
    var allBtn = h('button', 'tier-btn' + (state.tier == null ? ' is-active' : ''), t('allTiers'));
    allBtn.addEventListener('click', function () { setTier(null); });
    grid.appendChild(allBtn);
    for (var n = 0; n <= 9; n++) {
      (function (n) {
        var btn = h('button', 'tier-btn' + (state.tier === n ? ' is-active' : ''));
        btn.appendChild(h('strong', null, String(n)));
        btn.appendChild(h('span', null, tierName(n)));
        btn.addEventListener('click', function () { setTier(n); });
        grid.appendChild(btn);
      })(n);
    }
    updateExportCode();
  }
  function setTier(n) {
    state.tier = n;
    /* Suivi de progression : les réglages auto passent au maximum du
       nouveau palier, sauf choix manuel sauvegardé. */
    if (applyAutoTier()) saveSettings();
    stateChanged(); renderProgress(); renderPlans(); recalc();
  }
  function exportCode() {
    try {
      return btoa(unescape(encodeURIComponent(JSON.stringify({ v: 1, state: personalSnapshot() }))));
    } catch (e) { return ''; }
  }
  function updateExportCode() {
    var el = $('#export-code');
    if (el) el.value = exportCode();
  }
  function importCode(code) {
    var parsed = JSON.parse(decodeURIComponent(escape(atob(String(code).trim()))));
    var imported = parsed.state || parsed;
    /* Fusion sans perte : importer un vieux code n'efface pas les
       coches faites depuis. */
    applyState(PROGRESS ? PROGRESS.mergeStates(state, imported) : imported);
    stateChanged();
    renderAll();
  }

  /* ================= Succès ================= */
  function achievementLists() {
    var a = WORLD.achievements || WORLD.trophies || {};
    var pc = asArray(a.pc || a.PC || WORLD.achievementsPc || WORLD.achievementsPC);
    var ps5 = asArray(a.ps5 || a.PS5 || a.playstation || WORLD.achievementsPs5 || WORLD.trophiesPs5);
    if (!pc.length && !ps5.length && Array.isArray(a)) {
      pc = a.filter(function (x) { return !x.platform || /pc|steam|epic/i.test(x.platform); });
      ps5 = a.filter(function (x) { return x.platform && /ps5|playstation/i.test(x.platform); });
      if (!ps5.length) ps5 = pc.slice();
    }
    return { pc: pc, ps5: ps5 };
  }
  function isPlatinum(ach) {
    if (ach.platinum || ach.isPlatinum || ach.grade === 'platinum') return true;
    return /platine|platinum/i.test(localName(ach, '') + ' ' + (ach.id || ''));
  }
  function achNameDesc(ach) {
    var id = String(ach.id || localName(ach, ''));
    var desc = typeof ach.description === 'object' ? localName({ name: ach.description }, '')
      : ach.description || ach.desc || '';
    return { id: id, name: localName(ach, id), desc: desc };
  }
  /* Platine automatique : coché seulement si tous les autres le sont. */
  function syncPlatinum(list, done) {
    var others = list.filter(function (a) { return !isPlatinum(a); });
    var platinum = list.filter(isPlatinum)[0];
    if (platinum && others.length && others.every(function (a) { return done[a.id]; }))
      done[platinum.id] = true;
    else if (platinum) delete done[platinum.id];
  }
  function renderAchievements() {
    var lists = achievementLists();
    var list = lists[achPlatform] || [];
    var done = state.achievements[achPlatform] || (state.achievements[achPlatform] = {});
    syncPlatinum(list, done);
    var doneCount = list.filter(function (a) { return done[a.id]; }).length;
    var searchEl = $('#ach-search');
    var query = searchEl ? (searchEl.value || '').trim() : '';
    var shown = list.filter(function (ach) {
      if (!query) return true;
      var nd = achNameDesc(ach);
      return searchMatches(allLangTexts(ach).concat([nd.name, nd.desc, nd.id]), query);
    });
    $('#ach-counters').textContent = list.length
      ? t('doneCount', { a: doneCount, b: list.length }) +
        (query ? ' · ' + t('achShownCount', { n: fmt(shown.length, 0) }) : '')
      : t('noData');
    renderAchBulk(shown, list, done);
    var box = $('#ach-list');
    box.innerHTML = '';
    if (!list.length) { box.appendChild(h('p', 'empty-state', t('noData'))); return; }
    if (!shown.length) { box.appendChild(h('p', 'empty-state', t('noResult'))); return; }
    shown.forEach(function (ach) {
      var nd = achNameDesc(ach), id = nd.id;
      var plat = isPlatinum(ach);
      var card = h('label', 'ach-card' + (done[id] ? ' is-done' : '') + (plat ? ' is-platinum' : ''));
      var cb = document.createElement('input');
      cb.type = 'checkbox'; cb.checked = !!done[id]; cb.disabled = plat;
      cb.addEventListener('change', function () {
        if (cb.checked) done[id] = true; else delete done[id];
        stateChanged(); renderAchievements();
      });
      card.appendChild(cb);
      if (ach.icon || ach.img) {
        var wrap = h('span', 'icon-wrap icon-md');
        var img = document.createElement('img');
        img.src = ach.icon || ach.img; img.alt = ''; img.loading = 'lazy';
        img.addEventListener('error', function () { wrap.remove(); });
        wrap.appendChild(img); card.appendChild(wrap);
      } else card.appendChild(h('span', 'ach-trophy', plat ? '🏆' : '🏅'));
      var body = h('span', 'ach-body');
      body.appendChild(h('strong', null, nd.name));
      var desc = nd.desc;
      if (plat) desc = (desc ? desc + ' ' : '') + t('platinumAuto');
      if (desc) body.appendChild(h('span', 'ach-desc', desc));
      card.appendChild(body);
      box.appendChild(card);
    });
  }
  /* Tout cocher / décocher les succès AFFICHÉS de l'onglet actif
     (recherche respectée, nombre dans le libellé). Le platine n'est
     jamais coché à la main : il suit automatiquement les autres. */
  function renderAchBulk(shown, list, done) {
    var wrap = $('#ach-bulk');
    if (!wrap) return;
    wrap.innerHTML = '';
    var manual = shown.filter(function (a) { return !isPlatinum(a); });
    var toCheck = manual.filter(function (a) { return !done[a.id]; });
    var toUncheck = manual.filter(function (a) { return done[a.id]; });
    var checkBtn = h('button', 'btn btn-small', t('achSelectAllShown', { n: fmt(toCheck.length, 0) }));
    checkBtn.disabled = !toCheck.length;
    checkBtn.addEventListener('click', function () {
      toCheck.forEach(function (a) { done[a.id] = true; });
      syncPlatinum(list, done);
      stateChanged(); renderAchievements();
      toast(t('achBulkChecked', { n: fmt(toCheck.length, 0) }));
    });
    var uncheckBtn = h('button', 'btn btn-small btn-ghost', t('achDeselectAllShown', { n: fmt(toUncheck.length, 0) }));
    uncheckBtn.disabled = !toUncheck.length;
    uncheckBtn.addEventListener('click', function () {
      if (!window.confirm(t('confirmUncheckAch', { n: fmt(toUncheck.length, 0) }))) return;
      toUncheck.forEach(function (a) { delete done[a.id]; });
      syncPlatinum(list, done);
      stateChanged(); renderAchievements();
      toast(t('achBulkUnchecked', { n: fmt(toUncheck.length, 0) }));
    });
    wrap.appendChild(checkBtn); wrap.appendChild(uncheckBtn);
  }
  /* Export en image des succès de l'onglet actif : obtenus et manquants,
     pseudo si connecté, compteur et pourcentage, pour comparer entre
     joueurs. Même livraison que l'export schéma (partage natif iPhone,
     sinon téléchargement). */
  function exportAchievements(btn) {
    var lists = achievementLists();
    var list = lists[achPlatform] || [];
    if (!list.length || !window.SAT_ACH_EXPORT) { toast(t('noData')); return; }
    var done = state.achievements[achPlatform] || {};
    syncPlatinum(list, done);
    var doneCount = list.filter(function (a) { return done[a.id]; }).length;
    var pct = list.length ? Math.round(1000 * doneCount / list.length) / 10 : 0;
    if (btn) btn.disabled = true;
    fetch('img/logo-sc.png').then(function (r) { return r.ok ? r.blob() : null; })
      .then(function (blob) {
        if (!blob) return null;
        return new Promise(function (resolve) {
          var reader = new FileReader();
          reader.onload = function () { resolve(reader.result); };
          reader.onerror = function () { resolve(null); };
          reader.readAsDataURL(blob);
        });
      }).catch(function () { return null; })
      .then(function (logo) {
        var built = window.SAT_ACH_EXPORT.buildSvg({
          title: t('achievements'),
          platformLabel: achPlatform === 'ps5' ? 'PS5' : 'PC',
          username: user && user.username ? user.username : '',
          dateLabel: new Date().toLocaleDateString(),
          doneCount: doneCount, total: list.length,
          percentText: fmt(pct, 1) + ' %',
          earnedLabel: t('achLegendEarned'), missingLabel: t('achLegendMissing'),
          siteAddress: 'satisfactory-calculateur.pages.dev',
          logo: logo,
          items: list.map(function (ach) {
            var nd = achNameDesc(ach);
            return { name: nd.name, desc: nd.desc, done: !!done[nd.id],
                     platinum: isPlatinum(ach) };
          })
        });
        return achSvgToPngBlob(built);
      }).then(function (blob) {
        if (!blob) throw new Error('png vide');
        return deliverAchPng(blob,
          window.SAT_ACH_EXPORT.filename(achPlatform, user && user.username));
      }).then(function () {
        toast(t('achExportDone'));
      }).catch(function (err) {
        if (err && err.name === 'AbortError') return;
        console.warn('Export succès échoué', err);
        toast(t('exportError'));
      }).then(function () { if (btn) btn.disabled = false; });
  }
  function achSvgToPngBlob(built) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(new Blob([built.svg], { type: 'image/svg+xml;charset=utf-8' }));
      var img = new Image();
      img.onload = function () {
        try {
          var canvas = document.createElement('canvas');
          canvas.width = built.width; canvas.height = built.height;
          var c2d = canvas.getContext('2d');
          c2d.fillStyle = '#101218';
          c2d.fillRect(0, 0, canvas.width, canvas.height);
          c2d.drawImage(img, 0, 0, canvas.width, canvas.height);
          URL.revokeObjectURL(url);
          if (canvas.toBlob) canvas.toBlob(resolve, 'image/png');
          else {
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
  function deliverAchPng(blob, filename) {
    var file = null;
    try { file = new File([blob], filename, { type: 'image/png' }); } catch (e) { /* File non dispo */ }
    var isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent || '');
    if (isIOS && file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] }))
      return navigator.share({ files: [file], title: filename });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    if ('download' in a) {
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    } else {
      window.open(url, '_blank');
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    }
    return Promise.resolve();
  }

  /* ================= Partage de plan par lien =================
     Tout le plan tient dans le fragment #plan=... (share.js) :
     rien n'est envoyé au serveur, le lien marche pour les invités. */
  /* Applique les données d'un plan sauvegardé (compte ou usine)
     au calculateur. Retourne true si le plan était lisible. */
  function applyPlanData(data) {
    if (typeof data === 'string') { try { data = JSON.parse(data); } catch (e) { data = null; } }
    if (!data || !Array.isArray(data.plans) || !data.plans.length) return false;
    plans = data.plans.slice(0, MAX_PLANS).map(function (p) {
      return { itemId: p.itemId || p.item || null, rate: parseFloat(p.rate) || 0 };
    });
    if (data.options) {
      options.minerMk = data.options.minerMk || options.minerMk;
      options.purity = data.options.purity || options.purity;
      options.beltMk = data.options.beltMk || options.beltMk;
      options.pipeMk = data.options.pipeMk || options.pipeMk;
      options.recipeChoices = data.options.recipeChoices || {};
      options.overclockExtractors = clampClock(data.options.overclockExtractors);
      options.overclockMachines = clampClock(data.options.overclockMachines);
      syncOptionInputs();
    }
    diagramPositions = {};
    if (data.diagramPositions && typeof data.diagramPositions === 'object') {
      Object.keys(data.diagramPositions).forEach(function (k) {
        var v = data.diagramPositions[k];
        if (v && isFinite(v.x) && isFinite(v.y)) diagramPositions[k] = { x: +v.x, y: +v.y };
      });
    }
    var clean = window.SAT_SHARE ? window.SAT_SHARE.sanitizeSharedPlan(data) : null;
    nodeClocks = clean ? Object.assign({}, clean.nodeClocks) : {};
    calcMode = clean && clean.calcMode === 'inverse' ? 'inverse' : 'normal';
    deposits = clean ? Object.assign({}, clean.deposits) : {};
    drivenTarget = clean ? (clean.drivenTarget || null) : null;
    depositsSignature = '';
    closeNodeBoost();
    syncCalcModeUI();
    renderPlans(); recalc();
    return true;
  }
  /* Fenêtre de sauvegarde : nom + destination (Mon compte ou une
     usine). Résout {name, destination} ou null si annulé.
     destination : {kind:'account'} |
       {kind:'factory-new', factoryId, factoryName} |
       {kind:'factory-update', factoryId, factoryName, planId, planName, revision} */
  function askSavePlan(initial) {
    return loadCollabFactories(false).then(function (factories) {
      return new Promise(function (resolve) {
        var modal = $('#plan-name-modal'), body = $('#plan-name-body');
        $('#plan-name-title').textContent = t('saveThisPlan');
        body.innerHTML = '';
        var input = document.createElement('input');
        input.type = 'text'; input.maxLength = 80; input.value = initial || '';
        input.className = 'plan-name-input'; input.autocomplete = 'off';
        input.setAttribute('aria-label', t('planName'));
        body.appendChild(field(t('planName'), input));
        body.appendChild(h('p', 'hint', t('emptyAutoName')));
        var destinations = [{ kind: 'account' }];
        var select = document.createElement('select');
        select.className = 'plan-name-input';
        select.setAttribute('aria-label', t('saveDestination'));
        function addOption(label, dest) {
          var opt = document.createElement('option');
          opt.value = String(destinations.length - 1);
          opt.textContent = label;
          select.appendChild(opt);
          return opt;
        }
        var accountOpt = document.createElement('option');
        accountOpt.value = '0'; accountOpt.textContent = t('destMyAccount');
        select.appendChild(accountOpt);
        var defaultIndex = 0;
        if (currentCollabPlan) {
          destinations.push({
            kind: 'factory-update', factoryId: currentCollabPlan.factoryId,
            factoryName: currentCollabPlan.factoryName, planId: currentCollabPlan.planId,
            planName: currentCollabPlan.planName, revision: currentCollabPlan.revision
          });
          addOption(t('destUpdatePlan', { name: currentCollabPlan.planName, factory: currentCollabPlan.factoryName }),
            destinations[destinations.length - 1]);
          defaultIndex = destinations.length - 1;
        }
        (factories || []).forEach(function (f) {
          destinations.push({ kind: 'factory-new', factoryId: f.id, factoryName: f.name });
          addOption(t('destNewPlanInFactory', { name: f.name }), destinations[destinations.length - 1]);
          if (!currentCollabPlan && activeFactory && activeFactory.id === f.id) {
            defaultIndex = destinations.length - 1;
          }
        });
        select.value = String(defaultIndex);
        if (destinations.length > 1) body.appendChild(field(t('saveDestination'), select));
        var row = h('div', 'btn-row plan-name-actions');
        var okBtn = h('button', 'btn', t('save'));
        var cancelBtn = h('button', 'btn btn-ghost', t('cancel'));
        row.appendChild(okBtn); row.appendChild(cancelBtn);
        body.appendChild(row);
        modal.hidden = false;
        function done(value) {
          modal.hidden = true;
          modal.removeEventListener('click', onBackdrop);
          document.removeEventListener('keydown', onKey, true);
          resolve(value);
        }
        function onBackdrop(ev) { if (ev.target === modal) done(null); }
        function onKey(ev) {
          if (ev.key === 'Escape') { ev.stopPropagation(); done(null); }
          else if (ev.key === 'Enter' && document.activeElement === input) {
            done({ name: input.value, destination: destinations[parseInt(select.value, 10)] || destinations[0] });
          }
        }
        okBtn.addEventListener('click', function () {
          done({ name: input.value, destination: destinations[parseInt(select.value, 10)] || destinations[0] });
        });
        cancelBtn.addEventListener('click', function () { done(null); });
        modal.addEventListener('click', onBackdrop);
        document.addEventListener('keydown', onKey, true);
        setTimeout(function () { input.focus(); input.select(); }, 30);
      });
    });
  }
  /* Conflit : un pote a modifié le plan entre-temps. On propose de
     voir sa version d'abord ou d'écraser quand même, jamais en silence. */
  function askPlanConflict(conflictPlan, chosenName, destination, btn, onDone) {
    var modal = $('#plan-name-modal'), body = $('#plan-name-body');
    $('#plan-name-title').textContent = t('conflictTitle');
    body.innerHTML = '';
    body.appendChild(h('p', 'hint', t('conflictText', {
      name: (conflictPlan && conflictPlan.updatedByName) || '—',
      date: collabDate(conflictPlan && conflictPlan.updatedAt)
    })));
    var row = h('div', 'btn-row plan-name-actions');
    var viewBtn = h('button', 'btn', t('viewTheirVersion'));
    var overwriteBtn = h('button', 'btn btn-ghost', t('overwriteAnyway'));
    var cancelBtn = h('button', 'btn btn-ghost', t('cancel'));
    row.appendChild(viewBtn); row.appendChild(overwriteBtn); row.appendChild(cancelBtn);
    body.appendChild(row);
    modal.hidden = false;
    function close() { modal.hidden = true; }
    cancelBtn.addEventListener('click', close);
    viewBtn.addEventListener('click', function () {
      close();
      api('/api/collab/factories/' + encodeURIComponent(destination.factoryId) +
          '/plans/' + encodeURIComponent(destination.planId))
        .then(function (data) {
          if (data.plan && data.plan.data) applyPlanData(data.plan.data);
          currentCollabPlan = {
            factoryId: destination.factoryId, factoryName: destination.factoryName,
            planId: destination.planId, planName: data.plan.name, revision: data.plan.revision
          };
          switchView('calc');
          toast(t('planLoaded'));
        }).catch(function (err) { toast(errorText(err)); });
    });
    overwriteBtn.addEventListener('click', function () {
      close();
      var retry = Object.assign({}, destination, { revision: conflictPlan.revision });
      doSavePlan(chosenName, btn, onDone, retry);
    });
  }
  function currentPlanData() {
    return { plans: plans, options: options, diagramPositions: diagramPositions,
             nodeClocks: nodeClocks, calcMode: calcMode, deposits: deposits,
             drivenTarget: drivenTarget };
  }
  function shareCurrentPlan() {
    var SHARE = window.SAT_SHARE;
    if (!SHARE) return;
    var encoded = SHARE.encodePlan({
      plans: plans.filter(function (pl) { return pl.itemId && pl.rate > 0; }),
      options: options,
      diagramPositions: diagramPositions,
      nodeClocks: nodeClocks, calcMode: calcMode, deposits: deposits,
      drivenTarget: drivenTarget
    });
    if (!encoded) { toast(t('pickItemHint')); return; }
    var url = window.location.origin + window.location.pathname + '#plan=' + encoded;
    var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (coarse && navigator.share) {
      navigator.share({ title: 'Satisfactory — ' + t('calculator'), url: url })
        .catch(function () { /* partage annulé par l'utilisateur */ });
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () {
        toast(t('shareLinkCopied'));
      }).catch(function () { showShareBox(url); });
    } else {
      showShareBox(url);
    }
  }
  function showShareBox(url) {
    var box = $('#share-box'), input = $('#share-link');
    if (!box || !input) return;
    input.value = url;
    box.hidden = false;
    input.focus(); input.select();
  }
  function applySharedPlan(shared) {
    plans = shared.plans.slice(0, MAX_PLANS);
    options.minerMk = shared.options.minerMk;
    options.beltMk = shared.options.beltMk;
    options.pipeMk = shared.options.pipeMk;
    options.purity = shared.options.purity;
    options.overclockExtractors = shared.options.overclockExtractors;
    options.overclockMachines = shared.options.overclockMachines;
    options.recipeChoices = Object.assign({}, shared.options.recipeChoices);
    diagramPositions = Object.assign({}, shared.diagramPositions);
    nodeClocks = Object.assign({}, shared.nodeClocks || {});
    calcMode = shared.calcMode === 'inverse' ? 'inverse' : 'normal';
    deposits = Object.assign({}, shared.deposits || {});
    drivenTarget = shared.drivenTarget || null;
    depositsSignature = '';
    sharedAltIds = {};
    Object.keys(options.recipeChoices).forEach(function (k) {
      sharedAltIds[options.recipeChoices[k]] = true;
    });
    sharedPlanActive = true;
    /* Aucune sauvegarde ici : ni saveSettings, ni stateChanged. */
  }
  function renderSharedBanner() {
    var banner = $('#shared-banner');
    if (!banner) return;
    banner.hidden = !sharedPlanActive;
    var saveBtn = $('#btn-save-shared');
    if (saveBtn) saveBtn.hidden = !user; /* proposé seulement si connecté */
  }
  function defaultPlanName() {
    var first = plans.filter(function (pl) { return pl.itemId; })[0];
    return (first ? itemName(first.itemId) : t('plan')) + ' — ' + new Date().toLocaleDateString();
  }
  /* Nom de plan propre : espaces resserrés, 80 caractères max (comme le
     serveur), repli sur le nom automatique si vide. */
  function cleanPlanName(name, fallback) {
    var clean = String(name == null ? '' : name).replace(/\s+/g, ' ').trim().slice(0, 80).trim();
    return clean || fallback || '';
  }
  /* Petite fenêtre de nom, réutilisée pour sauvegarder et renommer.
     Résout avec le nom saisi (peut être vide), ou null si annulé. */
  function askPlanName(initial, titleKey, hintKey) {
    return new Promise(function (resolve) {
      var modal = $('#plan-name-modal'), body = $('#plan-name-body');
      $('#plan-name-title').textContent = t(titleKey);
      body.innerHTML = '';
      var input = document.createElement('input');
      input.type = 'text'; input.maxLength = 80; input.value = initial || '';
      input.className = 'plan-name-input'; input.autocomplete = 'off';
      input.setAttribute('aria-label', t('planName'));
      body.appendChild(field(t('planName'), input));
      if (hintKey) body.appendChild(h('p', 'hint', t(hintKey)));
      var row = h('div', 'btn-row plan-name-actions');
      var okBtn = h('button', 'btn', t('save'));
      var cancelBtn = h('button', 'btn btn-ghost', t('cancel'));
      row.appendChild(okBtn); row.appendChild(cancelBtn);
      body.appendChild(row);
      modal.hidden = false;
      function done(value) {
        modal.hidden = true;
        modal.removeEventListener('click', onBackdrop);
        document.removeEventListener('keydown', onKey, true);
        resolve(value);
      }
      function onBackdrop(ev) { if (ev.target === modal) done(null); }
      function onKey(ev) {
        if (ev.key === 'Escape') { ev.stopPropagation(); done(null); }
        else if (ev.key === 'Enter' && document.activeElement === input) done(input.value);
      }
      okBtn.addEventListener('click', function () { done(input.value); });
      cancelBtn.addEventListener('click', function () { done(null); });
      modal.addEventListener('click', onBackdrop);
      document.addEventListener('keydown', onKey, true);
      setTimeout(function () { input.focus(); input.select(); }, 30);
    });
  }
  function doSavePlan(name, btn, onDone, destination) {
    if (btn) btn.disabled = true;
    var chosen = cleanPlanName(name, defaultPlanName());
    var dest = destination || { kind: 'account' };
    var request;
    if (dest.kind === 'factory-new') {
      request = api('/api/collab/factories/' + encodeURIComponent(dest.factoryId) + '/plans', {
        method: 'POST', body: { name: chosen, data: currentPlanData() }
      }).then(function (data) {
        currentCollabPlan = {
          factoryId: dest.factoryId, factoryName: dest.factoryName,
          planId: data.plan.id, planName: data.plan.name, revision: data.plan.revision
        };
        collabFactories = null;
        toast(t('planSavedInFactory'));
      });
    } else if (dest.kind === 'factory-update') {
      request = api('/api/collab/factories/' + encodeURIComponent(dest.factoryId) +
          '/plans/' + encodeURIComponent(dest.planId), {
        method: 'PUT',
        body: { name: chosen, data: currentPlanData(), baseRevision: dest.revision }
      }).then(function (data) {
        currentCollabPlan = {
          factoryId: dest.factoryId, factoryName: dest.factoryName,
          planId: dest.planId, planName: data.plan.name, revision: data.plan.revision
        };
        toast(t('planSavedInFactory'));
      }).catch(function (err) {
        if (err && err.code === 'PLAN_CONFLICT' && err.data && err.data.plan) {
          askPlanConflict(err.data.plan, chosen, dest, btn, onDone);
          return;
        }
        throw err;
      });
    } else {
      request = api('/api/plans', { method: 'POST', body: { name: chosen, data: currentPlanData() } })
        .then(function () { toast(t('planSaved')); });
    }
    request.then(function () { if (onDone) onDone(); })
      .catch(function (err) { toast(errorText(err)); })
      .then(function () { if (btn) btn.disabled = false; });
  }
  function savePlanFromDiagram(btn) {
    var first = plans.filter(function (pl) { return pl.itemId && pl.rate > 0; })[0];
    if (!first) { toast(t('pickItemHint')); return; }
    if (!user) {
      /* On demande le nom d'abord, même en invité : il survit à la
         connexion, retour Discord compris. */
      askPlanName(defaultPlanName(), 'saveThisPlan', 'emptyAutoName').then(function (name) {
        if (name === null) return;
        var chosen = cleanPlanName(name, defaultPlanName());
        pendingPlanSave = true;
        pendingPlanName = chosen;
        try {
          sessionStorage.setItem('sat-pending-plan-save', '1');
          sessionStorage.setItem('sat-pending-plan-name', chosen);
        } catch (e) { /* ignore */ }
        openAccount();
      });
      return;
    }
    askSavePlan(currentCollabPlan ? currentCollabPlan.planName : defaultPlanName())
      .then(function (choice) {
        if (!choice) return; /* annulé : rien n'est sauvegardé */
        doSavePlan(choice.name, btn, null, choice.destination);
      });
  }
  function maybeSavePendingPlan() {
    var pending = pendingPlanSave;
    var name = pendingPlanName;
    try {
      pending = pending || sessionStorage.getItem('sat-pending-plan-save') === '1';
      name = name || sessionStorage.getItem('sat-pending-plan-name');
    } catch (e) { /* ignore */ }
    if (!pending || !user) return;
    pendingPlanSave = false;
    pendingPlanName = null;
    try {
      sessionStorage.removeItem('sat-pending-plan-save');
      sessionStorage.removeItem('sat-pending-plan-name');
    } catch (e) { /* ignore */ }
    doSavePlan(name, null);
    if (!$('#account-modal').hidden) renderAccount();
  }
  function saveSharedPlan() {
    if (!user) return;
    var btn = $('#btn-save-shared');
    askSavePlan(defaultPlanName()).then(function (choice) {
      if (!choice) return;
      doSavePlan(choice.name, btn, function () {
        sharedPlanActive = false;
        renderSharedBanner();
      }, choice.destination);
    });
  }

  /* ================= Espace collaboratif =================
     Usines partagées entre amis : plans communs modifiables par tous
     les membres, discussion sous chaque plan, progression partagée
     (palier + recettes débloquées).
     Contexte d'usine : quand on « travaille dans » une usine,
     state.tier / state.altUnlocked portent la progression DE
     L'USINE (le calculateur, les recettes et le palier l'utilisent
     donc tels quels, bannière à l'écran), tandis que la progression
     personnelle est mise de côté (personalProgress) et continue
     d'être sauvegardée telle quelle, jamais écrasée par l'usine.
     Succès, collectibles et réglages restent toujours personnels. */
  var collabFactories = null;      /* cache liste (null = pas chargé) */
  var collabAvailable = true;
  var collabDetail = null;         /* {factory, members, plans} ouvert */
  var collabDiscussions = {};      /* planId -> {open, messages, hasMore, loading} */
  var collabPollTimer = null;
  var activeFactory = null;        /* {id,name,platform,role,progressRevision} */
  var personalProgress = null;     /* {tier, altUnlocked} mis de côté */
  var currentCollabPlan = null;    /* {factoryId, factoryName, planId, planName, revision} */
  var collabProgressTimer = null;
  var collabProgressDirty = false;
  var ACTIVE_FACTORY_KEY = 'sat-active-factory';

  function personalSnapshot() {
    var snap = JSON.parse(JSON.stringify(state));
    if (activeFactory && personalProgress) {
      snap.tier = personalProgress.tier;
      snap.altUnlocked = personalProgress.altUnlocked.slice();
    }
    return snap;
  }
  function collabDate(ts) {
    if (!ts) return '';
    var locales = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', ar: 'ar', sq: 'sq' };
    try {
      return new Intl.DateTimeFormat(locales[window.I18N.lang] || 'fr-FR',
        { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(ts));
    } catch (e) { return ''; }
  }
  function renderFactoryBanner() {
    var el = $('#factory-banner');
    if (!el) return;
    el.innerHTML = '';
    el.hidden = !activeFactory;
    if (!activeFactory) return;
    el.appendChild(h('span', 'factory-banner-text',
      t('workingInFactory', { name: activeFactory.name })));
    var openBtn = h('button', 'btn btn-small btn-ghost', t('openFactory'));
    openBtn.type = 'button';
    openBtn.addEventListener('click', function () {
      collabDetail = null;
      switchView('collab');
      openCollabFactory(activeFactory.id);
    });
    var exitBtn = h('button', 'btn btn-small', t('exitFactoryContext'));
    exitBtn.type = 'button';
    exitBtn.addEventListener('click', function () { exitFactoryContext(); });
    el.appendChild(openBtn);
    el.appendChild(exitBtn);
  }
  function applyFactoryProgress(progress) {
    if (!progress) return;
    state.tier = (progress.tier === null || progress.tier === undefined) ? null : progress.tier;
    state.altUnlocked = Array.isArray(progress.altUnlocked) ? progress.altUnlocked.map(String) : [];
    applyAutoTier();
    syncOptionInputs();
  }
  function activateFactory(factory) {
    if (!factory) return;
    if (!activeFactory) {
      personalProgress = { tier: state.tier, altUnlocked: state.altUnlocked.slice() };
    }
    activeFactory = {
      id: factory.id, name: factory.name, platform: factory.platform,
      role: factory.role, progressRevision: factory.progressRevision
    };
    collabProgressDirty = false;
    applyFactoryProgress(factory.progress);
    try { localStorage.setItem(ACTIVE_FACTORY_KEY, factory.id); } catch (e) { /* ignore */ }
    renderFactoryBanner();
    renderPlans(); recalc(); renderAlt(); renderProgress();
  }
  function exitFactoryContext() {
    if (!activeFactory) return;
    activeFactory = null;
    currentCollabPlan = null;
    collabProgressDirty = false;
    clearTimeout(collabProgressTimer);
    if (personalProgress) {
      state.tier = personalProgress.tier;
      state.altUnlocked = personalProgress.altUnlocked.slice();
      personalProgress = null;
    }
    try { localStorage.removeItem(ACTIVE_FACTORY_KEY); } catch (e) { /* ignore */ }
    applyAutoTier();
    syncOptionInputs();
    renderFactoryBanner();
    renderPlans(); recalc(); renderAlt(); renderProgress();
    if (currentView === 'collab') renderCollab();
  }
  /* Envoi débouncé de la progression partagée (appelé par stateChanged). */
  function scheduleFactoryProgressSync() {
    if (!activeFactory || !user) return;
    collabProgressDirty = true;
    clearTimeout(collabProgressTimer);
    collabProgressTimer = setTimeout(function () {
      if (!activeFactory) return;
      var factoryId = activeFactory.id;
      api('/api/collab/factories/' + encodeURIComponent(factoryId) + '/progress', {
        method: 'PUT',
        body: {
          progress: { tier: state.tier, altUnlocked: state.altUnlocked.slice() },
          baseRevision: activeFactory.progressRevision
        }
      }).then(function (data) {
        if (!activeFactory || activeFactory.id !== factoryId) return;
        activeFactory.progressRevision = data.progressRevision;
        collabProgressDirty = false;
        saveStatus = { kind: 'saved', at: Date.now() };
        /* Fusion concurrente : le serveur a pu ajouter des coches
           d'un pote, on les prend sans rien perdre. */
        if (data.merged && data.progress &&
            JSON.stringify(data.progress.altUnlocked.slice().sort()) !==
            JSON.stringify(state.altUnlocked.slice().sort())) {
          applyFactoryProgress(data.progress);
          renderPlans(); recalc(); renderAlt(); renderProgress();
        }
        renderAltSaveStatus();
      }).catch(function () {
        saveStatus = { kind: 'error', at: saveStatus.at };
        renderAltSaveStatus();
      });
    }, 800);
  }
  function loadCollabFactories(force) {
    if (!user) { collabFactories = null; return Promise.resolve([]); }
    if (collabFactories && !force) return Promise.resolve(collabFactories);
    return api('/api/collab/factories').then(function (data) {
      collabAvailable = !data || data.available !== false;
      collabFactories = (data && data.factories) || [];
      return collabFactories;
    }).catch(function () {
      collabFactories = collabFactories || [];
      return collabFactories;
    });
  }
  function restoreActiveFactory() {
    if (!user || activeFactory) return Promise.resolve();
    var id = null;
    try { id = localStorage.getItem(ACTIVE_FACTORY_KEY); } catch (e) { /* ignore */ }
    if (!id) return Promise.resolve();
    return api('/api/collab/factories/' + encodeURIComponent(id)).then(function (detail) {
      if (detail && detail.factory) activateFactory(detail.factory);
    }).catch(function () {
      try { localStorage.removeItem(ACTIVE_FACTORY_KEY); } catch (e) { /* ignore */ }
    });
  }
  function stopCollabPolling() {
    if (collabPollTimer) { clearInterval(collabPollTimer); collabPollTimer = null; }
  }
  function startCollabPolling(factoryId, planId) {
    stopCollabPolling();
    collabPollTimer = setInterval(function () {
      if (currentView !== 'collab') { stopCollabPolling(); return; }
      var disc = collabDiscussions[planId];
      if (!disc || !disc.open || !disc.messages.length) return;
      var last = disc.messages[disc.messages.length - 1];
      api('/api/collab/factories/' + encodeURIComponent(factoryId) +
          '/plans/' + encodeURIComponent(planId) + '/messages?after=' + last.createdAt)
        .then(function (data) {
          var fresh = ((data && data.messages) || []).filter(function (m) {
            return !disc.messages.some(function (x) { return x.id === m.id; });
          });
          if (fresh.length) {
            disc.messages = disc.messages.concat(fresh);
            paintDiscussion(factoryId, planId);
          }
        }).catch(function () { /* on réessaiera au prochain tour */ });
    }, 15000);
  }

  function renderCollab() {
    var box = $('#collab-content');
    if (!box) return;
    stopCollabPolling();
    box.innerHTML = '';
    if (!user) {
      var panel = h('div', 'panel');
      panel.appendChild(h('p', 'hint', t('collabLoginNeeded')));
      var loginBtn = h('button', 'btn', t('login'));
      loginBtn.type = 'button';
      loginBtn.addEventListener('click', openAccount);
      panel.appendChild(loginBtn);
      box.appendChild(panel);
      return;
    }
    if (collabDetail) { paintCollabDetail(box); return; }
    box.appendChild(h('p', 'empty-state', '…'));
    loadCollabFactories(true).then(function () {
      if (currentView !== 'collab' || collabDetail) return;
      box.innerHTML = '';
      if (!collabAvailable) {
        var panel = h('div', 'panel');
        panel.appendChild(h('p', 'hint', t('collabNotReady')));
        box.appendChild(panel);
        return;
      }
      paintCollabHome(box);
    });
  }

  function factoryCard(factory) {
    var card = h('article', 'collab-card');
    var title = h('h3', null, factory.name);
    if (factory.isAdmin) title.appendChild(h('span', 'collab-badge', t('adminBadge')));
    if (activeFactory && activeFactory.id === factory.id) {
      title.appendChild(h('span', 'collab-badge collab-badge-soft', t('workInFactory')));
    }
    card.appendChild(title);
    card.appendChild(h('p', 'collab-meta',
      (factory.platform === 'pc' ? 'PC' : 'PS5') + ' · ' +
      t('membersCount', { a: factory.memberCount, b: factory.maxMembers }) + ' · ' +
      t('plansCount', { n: factory.planCount })));
    card.appendChild(h('p', 'collab-meta collab-progress-line',
      (factory.progress && factory.progress.tier != null
        ? t('factoryTier', { n: factory.progress.tier }) : t('factoryTierAll')) + ' · ' +
      t('unlockedRecipesCount', { n: factory.progress ? factory.progress.altUnlocked.length : 0 })));
    var actions = h('div', 'collab-actions');
    var openBtn = h('button', 'btn btn-small', t('openFactory'));
    openBtn.type = 'button';
    openBtn.addEventListener('click', function () { openCollabFactory(factory.id); });
    actions.appendChild(openBtn);
    card.appendChild(actions);
    return card;
  }

  function paintCollabHome(box) {
    box.appendChild(h('h2', 'sub-title', t('myFactories')));
    if (!collabFactories || !collabFactories.length) {
      box.appendChild(h('p', 'empty-state', t('noFactories')));
    } else {
      var grid = h('div', 'collab-grid');
      collabFactories.forEach(function (f) { grid.appendChild(factoryCard(f)); });
      box.appendChild(grid);
    }
    var forms = h('div', 'collab-forms');
    /* Créer une usine */
    var createPanel = h('div', 'panel');
    createPanel.appendChild(h('h3', 'sub-title', t('createFactory')));
    var nameInput = textInput('text');
    nameInput.maxLength = 40; nameInput.placeholder = t('factoryNamePh');
    createPanel.appendChild(field(t('factoryName'), nameInput));
    var platformSel = document.createElement('select');
    [['ps5', t('platformPs5')], ['pc', t('platformPc')]].forEach(function (o) {
      var opt = document.createElement('option');
      opt.value = o[0]; opt.textContent = o[1];
      platformSel.appendChild(opt);
    });
    createPanel.appendChild(field(t('platform'), platformSel));
    var createBtn = h('button', 'btn', t('createFactory'));
    createBtn.type = 'button';
    createBtn.addEventListener('click', function () {
      var snap = personalSnapshot();
      createBtn.disabled = true;
      api('/api/collab/factories', {
        method: 'POST',
        body: {
          name: nameInput.value, platform: platformSel.value,
          progress: { tier: snap.tier, altUnlocked: snap.altUnlocked }
        }
      }).then(function (detail) {
        collabFactories = null;
        toast(t('factoryCreated'));
        collabDetail = detail;
        renderCollab();
      }).catch(function (err) { toast(errorText(err)); })
        .then(function () { createBtn.disabled = false; });
    });
    createPanel.appendChild(createBtn);
    forms.appendChild(createPanel);
    /* Rejoindre avec un code */
    var joinPanel = h('div', 'panel');
    joinPanel.appendChild(h('h3', 'sub-title', t('joinFactory')));
    var codeInput = textInput('text');
    codeInput.maxLength = 12; codeInput.placeholder = t('joinCodePh');
    codeInput.autocomplete = 'off';
    joinPanel.appendChild(field(t('inviteCode'), codeInput));
    var joinBtn = h('button', 'btn', t('join'));
    joinBtn.type = 'button';
    joinBtn.addEventListener('click', function () {
      var snap = personalSnapshot();
      joinBtn.disabled = true;
      api('/api/collab/join', {
        method: 'POST',
        body: { code: codeInput.value, progress: { tier: snap.tier, altUnlocked: snap.altUnlocked } }
      }).then(function (detail) {
        collabFactories = null;
        toast(detail.alreadyMember ? t('alreadyMember')
          : t('factoryJoined', { name: detail.factory.name }));
        collabDetail = detail;
        renderCollab();
      }).catch(function (err) { toast(errorText(err)); })
        .then(function () { joinBtn.disabled = false; });
    });
    joinPanel.appendChild(joinBtn);
    forms.appendChild(joinPanel);
    box.appendChild(forms);
  }

  function openCollabFactory(factoryId) {
    return api('/api/collab/factories/' + encodeURIComponent(factoryId)).then(function (detail) {
      collabDetail = detail;
      /* Si on travaille déjà dans cette usine et qu'un pote a coché
         des recettes entre-temps, on récupère la progression fraîche
         (sauf modifications locales pas encore envoyées). */
      if (activeFactory && activeFactory.id === factoryId && !collabProgressDirty &&
          detail.factory.progressRevision !== activeFactory.progressRevision) {
        activeFactory.progressRevision = detail.factory.progressRevision;
        applyFactoryProgress(detail.factory.progress);
        renderPlans(); recalc(); renderAlt(); renderProgress();
      }
      if (currentView === 'collab') renderCollab();
      return detail;
    }).catch(function (err) { toast(errorText(err)); });
  }

  function paintCollabDetail(box) {
    var detail = collabDetail, factory = detail.factory;
    var backBtn = h('button', 'btn btn-small btn-ghost', t('backToFactories'));
    backBtn.type = 'button';
    backBtn.addEventListener('click', function () {
      collabDetail = null; collabFactories = null; renderCollab();
    });
    box.appendChild(backBtn);
    var title = h('h2', 'sub-title', factory.name + ' · ' + (factory.platform === 'pc' ? 'PC' : 'PS5'));
    if (factory.isAdmin) title.appendChild(h('span', 'collab-badge', t('adminBadge')));
    box.appendChild(title);

    var head = h('div', 'panel');
    head.appendChild(h('p', 'collab-progress-line',
      t('sharedProgress') + ' : ' +
      (factory.progress.tier != null ? t('factoryTier', { n: factory.progress.tier }) : t('factoryTierAll')) +
      ' · ' + t('unlockedRecipesCount', { n: factory.progress.altUnlocked.length })));
    var codeRow = h('div', 'collab-code-row');
    codeRow.appendChild(h('span', null, t('inviteCode') + ' :'));
    codeRow.appendChild(h('span', 'collab-code', factory.inviteCode));
    var copyBtn = h('button', 'btn btn-small btn-ghost', t('copy'));
    copyBtn.type = 'button';
    copyBtn.addEventListener('click', function () {
      copyText(factory.inviteCode, function () { toast(t('copied')); });
    });
    codeRow.appendChild(copyBtn);
    head.appendChild(codeRow);
    head.appendChild(h('p', 'hint', t('shareInviteHint')));
    var headActions = h('div', 'collab-actions');
    if (activeFactory && activeFactory.id === factory.id) {
      var exitBtn = h('button', 'btn btn-small btn-ghost', t('exitFactoryContext'));
      exitBtn.type = 'button';
      exitBtn.addEventListener('click', function () { exitFactoryContext(); });
      headActions.appendChild(exitBtn);
    } else {
      var workBtn = h('button', 'btn btn-small', t('workInFactory'));
      workBtn.type = 'button';
      workBtn.addEventListener('click', function () {
        activateFactory(factory);
        switchView('calc');
      });
      headActions.appendChild(workBtn);
    }
    if (!factory.isAdmin) {
      var leaveBtn = h('button', 'btn btn-small btn-danger', t('leaveFactory'));
      leaveBtn.type = 'button';
      leaveBtn.addEventListener('click', function () {
        if (!window.confirm(t('confirmLeave', { name: factory.name }))) return;
        api('/api/collab/factories/' + encodeURIComponent(factory.id) + '/leave', { method: 'POST', body: {} })
          .then(function () {
            if (activeFactory && activeFactory.id === factory.id) exitFactoryContext();
            collabDetail = null; collabFactories = null; renderCollab();
          }).catch(function (err) { toast(errorText(err)); });
      });
      headActions.appendChild(leaveBtn);
    }
    head.appendChild(headActions);
    box.appendChild(head);

    /* Membres */
    var membersPanel = h('div', 'panel');
    membersPanel.appendChild(h('h3', 'sub-title',
      t('members') + ' · ' + t('membersCount', { a: detail.members.length, b: factory.maxMembers })));
    detail.members.forEach(function (m) {
      var row = h('div', 'collab-member-row');
      if (m.avatarUrl) {
        var img = document.createElement('img');
        img.src = m.avatarUrl; img.alt = ''; img.className = 'collab-avatar';
        img.width = 28; img.height = 28;
        row.appendChild(img);
      }
      var label = h('span', 'collab-member-name', m.username +
        (user && m.userId === user.id ? ' (' + t('youBadge') + ')' : ''));
      if (m.role === 'admin') label.appendChild(h('span', 'collab-badge', t('adminBadge')));
      row.appendChild(label);
      row.appendChild(h('span', 'collab-meta', t('joinedOn', { date: collabDate(m.joinedAt) })));
      if (factory.isAdmin && m.role !== 'admin') {
        var kickBtn = h('button', 'btn btn-small btn-danger', t('kickMember'));
        kickBtn.type = 'button';
        kickBtn.addEventListener('click', function () {
          if (!window.confirm(t('confirmKick', { name: m.username }))) return;
          api('/api/collab/factories/' + encodeURIComponent(factory.id) +
              '/members/' + encodeURIComponent(m.userId), { method: 'DELETE' })
            .then(function () { openCollabFactory(factory.id); })
            .catch(function (err) { toast(errorText(err)); });
        });
        row.appendChild(kickBtn);
      }
      membersPanel.appendChild(row);
    });
    box.appendChild(membersPanel);

    /* Plans */
    var plansPanel = h('div', 'panel');
    plansPanel.appendChild(h('h3', 'sub-title', t('factoryPlans')));
    plansPanel.appendChild(h('p', 'hint', t('factoryPlansHint')));
    if (!detail.plans.length) {
      plansPanel.appendChild(h('p', 'empty-state', t('noFactoryPlans')));
    }
    detail.plans.forEach(function (plan) {
      plansPanel.appendChild(collabPlanRow(factory, plan));
      var discBox = h('div', 'collab-discussion');
      discBox.id = 'collab-disc-' + plan.id;
      discBox.hidden = !(collabDiscussions[plan.id] && collabDiscussions[plan.id].open);
      plansPanel.appendChild(discBox);
      if (!discBox.hidden) paintDiscussion(factory.id, plan.id);
    });
    box.appendChild(plansPanel);

    /* Administration */
    if (factory.isAdmin) {
      var adminPanel = h('div', 'panel collab-danger');
      adminPanel.appendChild(h('h3', 'sub-title', t('factoryAdmin')));
      var adminActions = h('div', 'collab-actions');
      var regenBtn = h('button', 'btn btn-small btn-ghost', t('regenerateCode'));
      regenBtn.type = 'button';
      regenBtn.addEventListener('click', function () {
        if (!window.confirm(t('confirmRegen'))) return;
        api('/api/collab/factories/' + encodeURIComponent(factory.id) + '/regenerate-code',
          { method: 'POST', body: {} })
          .then(function () { openCollabFactory(factory.id); })
          .catch(function (err) { toast(errorText(err)); });
      });
      var delBtn = h('button', 'btn btn-small btn-danger', t('deleteFactory'));
      delBtn.type = 'button';
      delBtn.addEventListener('click', function () {
        /* Confirmation en deux temps : question, puis nom à taper. */
        if (!window.confirm(t('confirmDeleteFactory', { name: factory.name }))) return;
        var typed = window.prompt(t('confirmDeleteFactory2'), '');
        if (typed === null || typed.trim() !== factory.name) return;
        api('/api/collab/factories/' + encodeURIComponent(factory.id), { method: 'DELETE' })
          .then(function () {
            if (activeFactory && activeFactory.id === factory.id) exitFactoryContext();
            collabDetail = null; collabFactories = null; renderCollab();
          }).catch(function (err) { toast(errorText(err)); });
      });
      adminActions.appendChild(regenBtn);
      adminActions.appendChild(delBtn);
      adminPanel.appendChild(adminActions);
      box.appendChild(adminPanel);
    }
  }

  function collabPlanRow(factory, plan) {
    var row = h('div', 'collab-plan-row');
    var label = h('span', 'collab-plan-name', plan.name);
    label.appendChild(h('span', 'collab-plan-sub',
      t('planBy', { name: plan.authorName || '—' }) + ' · ' +
      t('planModifiedBy', { name: plan.updatedByName || '—', date: collabDate(plan.updatedAt) })));
    row.appendChild(label);
    var openBtn = h('button', 'btn btn-small', t('load'));
    openBtn.type = 'button';
    openBtn.addEventListener('click', function () { openCollabPlan(factory, plan); });
    row.appendChild(openBtn);
    var renameBtn = h('button', 'btn btn-small btn-ghost', t('renamePlan'));
    renameBtn.type = 'button';
    renameBtn.addEventListener('click', function () {
      askPlanName(plan.name, 'renamePlan', null).then(function (name) {
        if (name === null) return;
        var chosen = cleanPlanName(name, plan.name);
        if (!chosen || chosen === plan.name) return;
        api('/api/collab/factories/' + encodeURIComponent(factory.id) +
            '/plans/' + encodeURIComponent(plan.id), {
          method: 'PUT', body: { name: chosen, baseRevision: plan.revision }
        }).then(function () {
          toast(t('planRenamed'));
          if (currentCollabPlan && currentCollabPlan.planId === plan.id) {
            currentCollabPlan.planName = chosen;
            currentCollabPlan.revision = plan.revision + 1;
          }
          openCollabFactory(factory.id);
        }).catch(function (err) {
          toast(errorText(err));
          openCollabFactory(factory.id);
        });
      });
    });
    row.appendChild(renameBtn);
    var discBtn = h('button', 'btn btn-small btn-ghost', t('discussion'));
    discBtn.type = 'button';
    discBtn.addEventListener('click', function () { toggleDiscussion(factory.id, plan.id); });
    row.appendChild(discBtn);
    if (factory.isAdmin || (user && plan.authorId === user.id)) {
      var delBtn = h('button', 'btn btn-small btn-danger', t('delete'));
      delBtn.type = 'button';
      delBtn.addEventListener('click', function () {
        if (!window.confirm(t('confirmDeleteCollabPlan', { name: plan.name }))) return;
        api('/api/collab/factories/' + encodeURIComponent(factory.id) +
            '/plans/' + encodeURIComponent(plan.id), { method: 'DELETE' })
          .then(function () {
            delete collabDiscussions[plan.id];
            if (currentCollabPlan && currentCollabPlan.planId === plan.id) currentCollabPlan = null;
            openCollabFactory(factory.id);
          }).catch(function (err) { toast(errorText(err)); });
      });
      row.appendChild(delBtn);
    }
    return row;
  }

  function openCollabPlan(factory, plan) {
    api('/api/collab/factories/' + encodeURIComponent(factory.id) +
        '/plans/' + encodeURIComponent(plan.id))
      .then(function (data) {
        /* Ouvrir un plan d'usine = travailler dans cette usine :
           sa progression partagée s'applique au calculateur. */
        activateFactory(data.factory || factory);
        if (data.plan && data.plan.data) applyPlanData(data.plan.data);
        currentCollabPlan = {
          factoryId: factory.id, factoryName: factory.name,
          planId: plan.id, planName: data.plan.name, revision: data.plan.revision
        };
        switchView('calc');
        toast(t('planLoaded'));
      }).catch(function (err) { toast(errorText(err)); });
  }

  function toggleDiscussion(factoryId, planId) {
    var disc = collabDiscussions[planId] ||
      (collabDiscussions[planId] = { open: false, messages: [], hasMore: false, loading: false });
    disc.open = !disc.open;
    var box = document.getElementById('collab-disc-' + planId);
    if (box) box.hidden = !disc.open;
    if (!disc.open) { stopCollabPolling(); return; }
    if (!disc.messages.length && !disc.loading) {
      disc.loading = true;
      paintDiscussion(factoryId, planId);
      api('/api/collab/factories/' + encodeURIComponent(factoryId) +
          '/plans/' + encodeURIComponent(planId) + '/messages?limit=50')
        .then(function (data) {
          disc.messages = (data && data.messages) || [];
          disc.hasMore = !!(data && data.hasMore);
        }).catch(function (err) { toast(errorText(err)); })
        .then(function () {
          disc.loading = false;
          paintDiscussion(factoryId, planId);
          startCollabPolling(factoryId, planId);
        });
    } else {
      paintDiscussion(factoryId, planId);
      startCollabPolling(factoryId, planId);
    }
  }

  function paintDiscussion(factoryId, planId) {
    var box = document.getElementById('collab-disc-' + planId);
    var disc = collabDiscussions[planId];
    if (!box || !disc) return;
    var wasAtBottom = true;
    var oldList = box.querySelector('.collab-messages');
    if (oldList) wasAtBottom = oldList.scrollTop + oldList.clientHeight >= oldList.scrollHeight - 30;
    box.innerHTML = '';
    if (disc.hasMore) {
      var moreBtn = h('button', 'btn btn-small btn-ghost', t('loadOlderMessages'));
      moreBtn.type = 'button';
      moreBtn.addEventListener('click', function () {
        var first = disc.messages[0];
        if (!first) return;
        moreBtn.disabled = true;
        api('/api/collab/factories/' + encodeURIComponent(factoryId) +
            '/plans/' + encodeURIComponent(planId) + '/messages?limit=50&before=' + first.createdAt)
          .then(function (data) {
            var older = ((data && data.messages) || []).filter(function (m) {
              return !disc.messages.some(function (x) { return x.id === m.id; });
            });
            disc.messages = older.concat(disc.messages);
            disc.hasMore = !!(data && data.hasMore);
            paintDiscussion(factoryId, planId);
          }).catch(function (err) { toast(errorText(err)); moreBtn.disabled = false; });
      });
      box.appendChild(moreBtn);
    }
    var list = h('div', 'collab-messages');
    if (disc.loading && !disc.messages.length) {
      list.appendChild(h('p', 'empty-state', '…'));
    } else if (!disc.messages.length) {
      list.appendChild(h('p', 'empty-state', t('noMessages')));
    }
    disc.messages.forEach(function (m) {
      var item = h('div', 'collab-msg' + (m.mine ? ' is-mine' : ''));
      var head = h('div', 'collab-msg-head');
      head.appendChild(h('span', 'collab-msg-author', m.authorName || '—'));
      head.appendChild(h('span', 'collab-msg-date', collabDate(m.createdAt)));
      var isAdmin = collabDetail && collabDetail.factory.isAdmin;
      if (m.mine || isAdmin) {
        var delBtn = h('button', 'btn btn-small btn-ghost collab-msg-del', t('delete'));
        delBtn.type = 'button';
        delBtn.setAttribute('aria-label', t('deleteMessage'));
        delBtn.addEventListener('click', function () {
          if (!window.confirm(t('confirmDeleteMessage'))) return;
          api('/api/collab/factories/' + encodeURIComponent(factoryId) +
              '/plans/' + encodeURIComponent(planId) +
              '/messages/' + encodeURIComponent(m.id), { method: 'DELETE' })
            .then(function () {
              disc.messages = disc.messages.filter(function (x) { return x.id !== m.id; });
              paintDiscussion(factoryId, planId);
            }).catch(function (err) { toast(errorText(err)); });
        });
        head.appendChild(delBtn);
      }
      item.appendChild(head);
      item.appendChild(h('p', 'collab-msg-body', m.body));
      list.appendChild(item);
    });
    box.appendChild(list);
    var write = h('div', 'collab-write');
    var input = document.createElement('textarea');
    input.rows = 2; input.maxLength = 500;
    input.placeholder = t('writeMessagePh');
    input.setAttribute('aria-label', t('writeMessagePh'));
    var sendBtn = h('button', 'btn btn-small', t('sendMessage'));
    sendBtn.type = 'button';
    function send() {
      var text = input.value.trim();
      if (!text) return;
      sendBtn.disabled = true;
      api('/api/collab/factories/' + encodeURIComponent(factoryId) +
          '/plans/' + encodeURIComponent(planId) + '/messages', {
        method: 'POST', body: { body: text }
      }).then(function (data) {
        if (data && data.message) disc.messages.push(data.message);
        paintDiscussion(factoryId, planId);
        var newInput = box.querySelector('textarea');
        if (newInput) newInput.focus();
      }).catch(function (err) { toast(errorText(err)); sendBtn.disabled = false; });
    }
    sendBtn.addEventListener('click', send);
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); send(); }
    });
    write.appendChild(input);
    write.appendChild(sendBtn);
    box.appendChild(write);
    if (wasAtBottom) list.scrollTop = list.scrollHeight;
  }

  /* ================= Actualités officielles (fil Steam) =================
     /api/news renvoie les annonces officielles nettoyées (cache 1 h
     côté serveur). Si Steam est injoignable, liste vide : on garde
     simplement la section statique ci-dessous, sans erreur visible.
     Les news restent en anglais, c'est indiqué dans l'interface. */
  var newsCache = null, newsLoading = false;
  /* Pop-up nouvelle mise à jour : reporté à la visite suivante si on
     arrive par un retour Discord ou un lien de plan partagé, pour ne
     pas empiler les écrans. La news n'est alors pas marquée vue. */
  var newsPopupDeferred = false;
  var highlightLatestNews = false;
  function loadNews() {
    if (newsCache || newsLoading) return;
    newsLoading = true;
    api('/api/news').then(function (data) {
      newsCache = data && Array.isArray(data.news) ? data.news : [];
    }).catch(function () {
      newsCache = []; /* aucun pop-up, aucune erreur visible */
    }).then(function () {
      newsLoading = false;
      if (currentView === 'about') renderAbout();
      maybeShowNewsPopup();
    });
  }
  function formatNewsDate(item) {
    var locale = { fr: 'fr-FR', en: 'en-US', es: 'es-ES', ar: 'ar-EG', sq: 'sq-AL' }[window.I18N.lang] || 'fr-FR';
    try {
      return new Intl.DateTimeFormat(locale, { dateStyle: 'long' })
        .format(new Date(item.date * 1000));
    } catch (e) { return ''; }
  }
  function maybeShowNewsPopup() {
    var POPUP = window.SAT_NEWS_POPUP;
    if (!POPUP || !newsCache || !newsCache.length || newsPopupDeferred) return;
    var latest = newsCache[0];
    var stored = null;
    try { stored = localStorage.getItem(POPUP.STORAGE_KEY); } catch (e) { /* ignore */ }
    var decision = POPUP.decideNewsPopup(latest, stored);
    if (decision.action === 'baseline') {
      /* Première visite : référence silencieuse, pas de pop-up. */
      try { localStorage.setItem(POPUP.STORAGE_KEY, decision.store); } catch (e) { /* ignore */ }
      return;
    }
    if (decision.action !== 'show') return;
    /* Jamais par-dessus l'animation d'ouverture : on attend sa fin. */
    var tries = 0;
    (function waitIntro() {
      var intro = document.getElementById('intro');
      if (intro && !intro.classList.contains('is-done') && tries++ < 40) {
        setTimeout(waitIntro, 250);
        return;
      }
      showNewsPopup(latest, decision.store);
    })();
  }
  function showNewsPopup(latest, storeKey) {
    var modal = $('#news-modal');
    if (!modal || !modal.hidden) return;
    $('#news-modal-date').textContent = formatNewsDate(latest);
    $('#news-modal-headline').textContent = latest.title;
    modal.dataset.storeKey = storeKey || '';
    modal.hidden = false;
    var btn = $('#btn-news-view');
    if (btn) btn.focus();
  }
  function closeNewsPopup(markSeen) {
    var modal = $('#news-modal');
    if (!modal || modal.hidden) return;
    if (markSeen && modal.dataset.storeKey && window.SAT_NEWS_POPUP) {
      try {
        localStorage.setItem(window.SAT_NEWS_POPUP.STORAGE_KEY, modal.dataset.storeKey);
      } catch (e) { /* ignore */ }
    }
    modal.hidden = true;
  }
  function renderNewsBlock(patch) {
    if (!newsCache || !newsCache.length) return;
    var block = h('div', 'news-block');
    block.appendChild(h('h3', 'sub-title', '📰 ' + t('latestNews')));
    block.appendChild(h('p', 'hint', t('newsSourceNote')));
    newsCache.forEach(function (n, idx) {
      var item = h('article', 'patch-item news-item' +
        (highlightLatestNews && idx === 0 ? ' is-highlight' : ''));
      var dateText = formatNewsDate(n);
      if (dateText) item.appendChild(h('p', 'news-date', dateText));
      var title = h('strong', 'news-title');
      var link = h('a', null, n.title); /* textContent : jamais de HTML Steam injecté */
      link.href = n.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
      title.appendChild(link);
      item.appendChild(title);
      if (n.summary) item.appendChild(h('p', null, n.summary));
      var more = h('p', 'hint');
      var moreLink = h('a', null, t('readOnSteam') + ' ↗');
      moreLink.href = n.url; moreLink.target = '_blank'; moreLink.rel = 'noopener noreferrer';
      more.appendChild(moreLink);
      item.appendChild(more);
      block.appendChild(item);
    });
    patch.appendChild(block);
  }

  /* ================= À propos ================= */
  function renderAbout() {
    var patch = $('#patch-content');
    patch.innerHTML = '';
    loadNews();
    renderNewsBlock(patch);
    patch.appendChild(h('p', null, t('aboutPatchText')));
    if (WORLD.patch12) {
      var p12 = WORLD.patch12;
      var item12 = h('div', 'patch-item');
      item12.appendChild(h('strong', null, 'Patch ' + (p12.version || '') +
        (p12.experimentalDate ? ' — ' + p12.experimentalDate : '')));
      asArray(p12.highlights).forEach(function (hl) {
        item12.appendChild(h('p', null, '• ' + hl));
      });
      if (p12.source) item12.appendChild(h('p', 'hint', p12.source));
      patch.appendChild(item12);
    }
    if (WORLD.dlcCoreValues) {
      var dlc = WORLD.dlcCoreValues;
      var dlcItem = h('div', 'patch-item');
      dlcItem.appendChild(h('strong', null, 'DLC — ' + (dlc.name || 'Core Values')));
      if (dlc.description) dlcItem.appendChild(h('p', null, dlc.description));
      patch.appendChild(dlcItem);
    }
    var notes = asArray(WORLD.patchNotes || WORLD.news || WORLD.patch);
    notes.forEach(function (n) {
      var item = h('div', 'patch-item');
      var title = localName(n, n.title || n.version || '');
      if (title) item.appendChild(h('strong', null, title));
      var body = typeof n.body === 'object' ? localName({ name: n.body }, '')
        : n.body || n.text || n.description || '';
      if (body) item.appendChild(h('p', null, body));
      patch.appendChild(item);
    });
    var sources = $('#sources-content');
    sources.innerHTML = '';
    sources.appendChild(h('p', null, t('aboutSourcesText')));
    asArray(WORLD.sources).forEach(function (s) {
      var url = s.url || s.href || (typeof s === 'string' ? s : null);
      var label = localName(s, s.label || url || '');
      if (!label) return;
      var p = h('p');
      if (url && /^https?:\/\//.test(url)) {
        var a = h('a', null, label);
        a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        p.appendChild(a);
      } else p.appendChild(h('span', null, label));
      sources.appendChild(p);
    });
  }

  /* ================= Compte ================= */
  function openAccount() {
    $('#account-modal').hidden = false;
    renderAccount();
  }
  function closeAccount() { $('#account-modal').hidden = true; }
  function field(labelText, input) {
    var lab = h('label', 'form-field');
    lab.appendChild(h('span', null, labelText));
    lab.appendChild(input);
    return lab;
  }
  function textInput(type, autocomplete) {
    var i = document.createElement('input');
    i.type = type || 'text';
    if (autocomplete) i.autocomplete = autocomplete;
    return i;
  }
  function pinInput(autocomplete) {
    var i = textInput('password', autocomplete || 'current-password');
    i.inputMode = 'numeric'; i.pattern = '[0-9]{4,6}'; i.maxLength = 6;
    i.placeholder = '••••';
    return i;
  }
  function renderAccount() {
    var body = $('#account-body');
    body.innerHTML = '';
    var msg = h('p', 'msg'); msg.setAttribute('role', 'status');
    function showMsg(text, isError) {
      msg.textContent = text;
      msg.className = 'msg' + (isError ? ' msg-error' : ' msg-ok');
    }
    if (!user) {
      body.appendChild(h('p', 'hint', t('guestMode')));
      if (pendingPlanSave) body.appendChild(h('p', 'hint save-plan-hint', t('savePlanLoginHint')));
      var username = textInput('text', 'username');
      username.maxLength = 24;
      var pin = pinInput();
      body.appendChild(field(t('username'), username));
      body.appendChild(field(t('pin'), pin));
      body.appendChild(h('p', 'pin-warning', t('pinWarning')));
      var row = h('div', 'btn-row');
      var loginBtn = h('button', 'btn', t('login'));
      var registerBtn = h('button', 'btn btn-ghost', t('register'));
      function credentials() {
        var u = username.value.trim(), p = pin.value.trim();
        if (u.length < 3 || u.length > 24) { showMsg(t('errInvalidUsername'), true); return null; }
        if (!/^\d{4,6}$/.test(p)) { showMsg(t('errInvalidPin'), true); return null; }
        return { username: u, pin: p };
      }
      function auth(path) {
        var cred = credentials();
        if (!cred) return;
        loginBtn.disabled = registerBtn.disabled = true;
        api(path, { method: 'POST', body: cred }).then(function (data) {
          user = (data && data.user) || { username: cred.username };
          return afterLogin();
        }).then(function () {
          renderAccount(); toast(t('connectedAs', { name: user.username })); maybeSavePendingPlan();
        }).catch(function (err) {
          showMsg(errorText(err), true);
        }).then(function () { loginBtn.disabled = registerBtn.disabled = false; });
      }
      loginBtn.addEventListener('click', function () { auth('/api/login'); });
      registerBtn.addEventListener('click', function () { auth('/api/register'); });
      pin.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') auth('/api/login'); });
      row.appendChild(loginBtn); row.appendChild(registerBtn);
      body.appendChild(row);
      body.appendChild(h('p', 'or-separator', t('orSeparator')));
      var discordBtn = h('a', 'btn btn-discord', t('loginDiscord'));
      discordBtn.href = '/api/auth/discord/start';
      body.appendChild(discordBtn);
      body.appendChild(msg);
      return;
    }

    /* Connecté */
    body.appendChild(h('p', 'connected-as', t('connectedAs', { name: user.username })));
    var logoutBtn = h('button', 'btn btn-ghost', t('logout'));
    logoutBtn.addEventListener('click', function () {
      api('/api/logout', { method: 'POST', body: {} }).catch(function () { /* session déjà fermée */ })
        .then(function () { exitFactoryContext(); user = null; collabFactories = null; collabDetail = null; reviewDraftRating = 0; updateAccountBtn(); renderAccount(); renderReviewsIfActive(); renderAltSaveStatus(); if (currentView === 'collab') renderCollab(); });
    });
    body.appendChild(logoutBtn);
    if (user.discord) {
      var dRow = h('p', 'discord-linked');
      if (user.discord.avatarUrl) {
        var avatar = document.createElement('img');
        avatar.src = user.discord.avatarUrl; avatar.alt = '';
        avatar.className = 'discord-avatar'; avatar.width = 28; avatar.height = 28;
        dRow.appendChild(avatar);
      }
      dRow.appendChild(h('span', null, t('discordConnectedAs', { name: user.discord.username || '' })));
      body.appendChild(dRow);
    } else {
      var linkBtn = h('a', 'btn btn-discord', t('connectDiscord'));
      linkBtn.href = '/api/auth/discord/start';
      body.appendChild(linkBtn);
    }

    /* Mes plans */
    body.appendChild(h('h3', 'sub-title', t('myPlans')));
    var planName = textInput('text');
    planName.placeholder = t('planName'); planName.maxLength = 80;
    var saveRow = h('div', 'btn-row btn-row-stretch');
    saveRow.appendChild(planName);
    var saveBtn = h('button', 'btn', t('saveCurrentPlan'));
    saveBtn.addEventListener('click', function () {
      var name = cleanPlanName(planName.value, t('plan') + ' ' + new Date().toLocaleDateString());
      saveBtn.disabled = true;
      api('/api/plans', {
        method: 'POST',
        body: { name: name, data: currentPlanData() }
      }).then(function () {
        planName.value = ''; showMsg(t('planSaved')); loadSavedPlans();
      }).catch(function (err) { showMsg(errorText(err), true); })
        .then(function () { saveBtn.disabled = false; });
    });
    saveRow.appendChild(saveBtn);
    body.appendChild(saveRow);
    var plansList = h('div', 'saved-plans');
    plansList.appendChild(h('p', 'empty-state', '…'));
    body.appendChild(plansList);
    function loadSavedPlans() {
      api('/api/plans').then(function (data) {
        var list = Array.isArray(data) ? data : (data && data.plans) || [];
        plansList.innerHTML = '';
        if (!list.length) { plansList.appendChild(h('p', 'empty-state', t('noSavedPlans'))); return; }
        list.forEach(function (saved) {
          var row = h('div', 'saved-plan-row');
          var label = h('span', 'saved-plan-name', saved.name || t('plan'));
          row.appendChild(label);
          var loadBtn = h('button', 'btn btn-small', t('load'));
          loadBtn.addEventListener('click', function () {
            if (applyPlanData(saved.data)) {
              currentCollabPlan = null;
              closeAccount(); switchView('calc'); toast(t('planLoaded'));
            }
          });
          var overwriteBtn = h('button', 'btn btn-small btn-ghost', t('overwritePlan'));
          overwriteBtn.addEventListener('click', function () {
            if (!window.confirm(t('confirmOverwritePlan', { name: saved.name || '' }))) return;
            overwriteBtn.disabled = true;
            api('/api/plans/' + encodeURIComponent(saved.id), {
              method: 'PUT', body: { data: currentPlanData() }
            }).then(function () { showMsg(t('planOverwritten')); toast(t('planOverwritten')); loadSavedPlans(); })
              .catch(function (err) { showMsg(errorText(err), true); })
              .then(function () { overwriteBtn.disabled = false; });
          });
          var delBtn = h('button', 'btn btn-small btn-danger', t('delete'));
          delBtn.addEventListener('click', function () {
            if (!window.confirm(t('delete') + ' « ' + (saved.name || '') + ' » ?')) return;
            api('/api/plans/' + encodeURIComponent(saved.id), { method: 'DELETE' })
              .then(function () { showMsg(t('planDeleted')); loadSavedPlans(); })
              .catch(function (err) { showMsg(errorText(err), true); });
          });
          var renameBtn = h('button', 'btn btn-small btn-ghost', t('renamePlan'));
          renameBtn.addEventListener('click', function () {
            askPlanName(saved.name || '', 'renamePlan', null).then(function (name) {
              if (name === null) return;
              var chosen = cleanPlanName(name, saved.name || '');
              if (!chosen || chosen === saved.name) return; /* vide ou inchangé */
              renameBtn.disabled = true;
              api('/api/plans/' + encodeURIComponent(saved.id), {
                method: 'PUT', body: { name: chosen }
              }).then(function () { showMsg(t('planRenamed')); toast(t('planRenamed')); loadSavedPlans(); })
                .catch(function (err) { showMsg(errorText(err), true); })
                .then(function () { renameBtn.disabled = false; });
            });
          });
          row.appendChild(loadBtn); row.appendChild(renameBtn);
          row.appendChild(overwriteBtn); row.appendChild(delBtn);
          plansList.appendChild(row);
        });
      }).catch(function (err) {
        plansList.innerHTML = '';
        plansList.appendChild(h('p', 'empty-state', errorText(err)));
      });
    }
    loadSavedPlans();

    /* Changement de PIN */
    var hasPin = user.hasPin !== false;
    body.appendChild(h('h3', 'sub-title', hasPin ? t('changePin') : t('setPin')));
    var curPin = pinInput(); var newPin = pinInput('new-password');
    if (hasPin) body.appendChild(field(t('currentPin'), curPin));
    body.appendChild(field(t('newPin'), newPin));
    var changeBtn = h('button', 'btn btn-ghost', hasPin ? t('changePin') : t('setPin'));
    changeBtn.addEventListener('click', function () {
      if (!/^\d{4,6}$/.test(newPin.value.trim())) { showMsg(t('errInvalidPin'), true); return; }
      api('/api/change-pin', { method: 'POST', body: { pin: curPin.value.trim(), newPin: newPin.value.trim() } })
        .then(function () { curPin.value = newPin.value = ''; user.hasPin = true; showMsg(t('pinChanged')); renderAccount(); })
        .catch(function (err) { showMsg(errorText(err), true); });
    });
    body.appendChild(changeBtn);

    /* Suppression du compte */
    body.appendChild(h('h3', 'sub-title danger-title', t('deleteAccount')));
    body.appendChild(h('p', 'hint', t('deleteAccountConfirm')));
    var delPin = pinInput();
    if (user.hasPin !== false) body.appendChild(field(t('pin'), delPin));
    var delBtn = h('button', 'btn btn-danger', t('deleteAccount'));
    delBtn.addEventListener('click', function () {
      if (!window.confirm(t('deleteAccountConfirm'))) return;
      api('/api/delete-account', { method: 'POST', body: { pin: delPin.value.trim() } })
        .then(function () {
          exitFactoryContext(); user = null; collabFactories = null; collabDetail = null;
          updateAccountBtn(); renderAccount(); renderAltSaveStatus(); toast(t('accountDeleted'));
          if (currentView === 'collab') renderCollab();
        })
        .catch(function (err) { showMsg(errorText(err), true); });
    });
    body.appendChild(delBtn);
    body.appendChild(msg);
  }
  function afterLogin() {
    updateAccountBtn();
    reviewDraftRating = 0;
    renderReviewsIfActive();
    /* État local d'avant connexion (coches faites en invité) : il sera
       FUSIONNÉ avec celui du compte, jamais écrasé par lui. */
    var localBefore = JSON.parse(JSON.stringify(state));
    return api('/api/state').then(function (data) {
      var s = data && data.state ? data.state : data;
      var merged = PROGRESS ? PROGRESS.mergeStates(localBefore, s || {}) : (s || localBefore);
      applyState(merged);
      renderAll();
      toast(t('stateSynced'));
      /* On renvoie la fusion au compte : les coches invité y arrivent,
         et un compte neuf reçoit l'état local courant. */
      saveStatus = { kind: 'saving', at: saveStatus.at };
      renderAltSaveStatus();
      return api('/api/state', { method: 'PUT', body: personalSnapshot() }).then(function () {
        saveStatus = { kind: 'saved', at: Date.now() };
        persistLocalState();
      }).catch(function () {
        saveStatus = { kind: 'error', at: saveStatus.at };
        renderAltSaveStatus();
      });
    }).catch(function () { /* état indisponible : on garde le local, déjà sauvegardé */ });
  }
  function updateAccountBtn() {
    renderSharedBanner();
    var btn = $('#btn-account');
    btn.querySelector('span').textContent = user ? user.username : t('myAccount');
    btn.classList.toggle('is-connected', !!user);
  }
  function clampClock(v) {
    var c = parseFloat(v);
    if (!isFinite(c)) return 100;
    return Math.min(250, Math.max(100, c));
  }
  function syncOverclockUI() {
    [['overclockExtractors', '#opt-oc-extractors', '#opt-oc-extractors-value'],
     ['overclockMachines', '#opt-oc-machines', '#opt-oc-machines-value']].forEach(function (cfg) {
      var input = $(cfg[1]), label = $(cfg[2]);
      if (input) input.value = String(options[cfg[0]]);
      if (label) label.textContent = fmt(options[cfg[0]], 0) + ' %';
    });
    $$('.oc-preset').forEach(function (btn) {
      btn.classList.toggle('is-active',
        options[btn.dataset.oc] === parseInt(btn.dataset.value, 10));
    });
  }
  function syncOptionInputs() {
    var box = $('#opt-follow-progress');
    if (box) box.checked = !state.settings || state.settings.followProgress !== false;
    $('#opt-miner').value = String(options.minerMk);
    $('#opt-purity').value = options.purity;
    $('#opt-belt').value = String(options.beltMk);
    $('#opt-pipe').value = String(options.pipeMk);
    syncOverclockUI();
  }

  /* ================= Ambiance WebAudio =================
     Boucle chaleureuse générée localement : progression majeure lumineuse
     Do – Sol – La mineur – Fa, nappes douces, arpège léger, basse ronde et
     pulsation industrielle très discrète. Aucun fichier externe. */
  var audio = null;
  var ambianceVolume = 0.5;
  function ambianceLevel() { return 0.04 + ambianceVolume * 0.36; }
  function buildAmbiance() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    var ctx = new AC();
    var master = ctx.createGain(); master.gain.value = 0;
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.knee.value = 24; comp.ratio.value = 4;
    comp.attack.value = 0.01; comp.release.value = 0.25;
    master.connect(comp); comp.connect(ctx.destination);
    /* Écho doux (délai + retour filtré) pour l'espace, sans réverb externe */
    var delay = ctx.createDelay(1); delay.delayTime.value = 0.34;
    var delayGain = ctx.createGain(); delayGain.gain.value = 0.22;
    var delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass'; delayFilter.frequency.value = 1600;
    delay.connect(delayFilter); delayFilter.connect(delayGain);
    delayGain.connect(delay); delayGain.connect(master);
    var bus = ctx.createGain(); bus.gain.value = 1;
    bus.connect(master); bus.connect(delay);

    /* Accords : [basse, notes de nappe, notes d'arpège] en Hz */
    var chords = [
      { bass: 130.81, pad: [261.63, 329.63, 392.00, 493.88], arp: [523.25, 659.25, 783.99, 659.25] },
      { bass: 98.00,  pad: [246.94, 293.66, 392.00, 440.00], arp: [587.33, 783.99, 880.00, 783.99] },
      { bass: 110.00, pad: [261.63, 329.63, 440.00, 523.25], arp: [659.25, 880.00, 783.99, 659.25] },
      { bass: 87.31,  pad: [220.00, 261.63, 349.23, 440.00], arp: [523.25, 698.46, 880.00, 698.46] }
    ];
    var BAR = 4.0;          /* un accord toutes les 4 secondes */
    var STEP = BAR / 8;     /* arpège en croches douces */
    var state = { ctx: ctx, master: master, playing: false, timer: null,
                  nextTime: 0, step: 0 };

    function pad(freq, at, dur) {
      [-4, 4].forEach(function (cents) {
        var o = ctx.createOscillator(); o.type = 'triangle';
        o.frequency.value = freq; o.detune.value = cents;
        var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1500;
        var g = ctx.createGain();
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(0.05, at + 1.4);
        g.gain.setValueAtTime(0.05, at + dur - 1.4);
        g.gain.linearRampToValueAtTime(0, at + dur);
        o.connect(f); f.connect(g); g.connect(bus);
        o.start(at); o.stop(at + dur + 0.1);
      });
    }
    function bassNote(freq, at) {
      [0, BAR / 2].forEach(function (off) {
        var o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq;
        var g = ctx.createGain();
        g.gain.setValueAtTime(0, at + off);
        g.gain.linearRampToValueAtTime(0.16, at + off + 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, at + off + 1.8);
        o.connect(g); g.connect(master);
        o.start(at + off); o.stop(at + off + 1.9);
      });
    }
    function pluck(freq, at) {
      var o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq;
      var o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = freq * 2;
      var g = ctx.createGain(); var g2 = ctx.createGain(); g2.gain.value = 0.18;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(0.11, at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, at + 1.1);
      o.connect(g); o2.connect(g2); g2.connect(g); g.connect(bus);
      o.start(at); o.stop(at + 1.2); o2.start(at); o2.stop(at + 1.2);
    }
    function pulse(at, strong) {
      /* Petit souffle de machine : bruit filtré très bas, jamais agressif */
      var len = Math.floor(ctx.sampleRate * 0.09);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = ctx.createBufferSource(); src.buffer = buf;
      var f = ctx.createBiquadFilter(); f.type = 'bandpass';
      f.frequency.value = strong ? 320 : 520; f.Q.value = 0.8;
      var g = ctx.createGain(); g.gain.value = strong ? 0.035 : 0.018;
      src.connect(f); f.connect(g); g.connect(master);
      src.start(at);
    }
    function schedule() {
      while (state.nextTime < ctx.currentTime + 0.6) {
        var at = state.nextTime;
        var bar = Math.floor(state.step / 8);
        var inBar = state.step % 8;
        var chord = chords[bar % chords.length];
        if (inBar === 0) {
          chord.pad.forEach(function (f) { pad(f, at, BAR + 0.4); });
          bassNote(chord.bass, at);
        }
        if (inBar % 2 === 0) pluck(chord.arp[(inBar / 2) % chord.arp.length], at);
        if (inBar % 2 === 0) pulse(at, inBar === 0 || inBar === 4);
        state.step++;
        state.nextTime += STEP;
      }
    }
    state.start = function () {
      state.step = 0;
      state.nextTime = ctx.currentTime + 0.08;
      schedule();
      state.timer = setInterval(schedule, 180);
    };
    state.stopTimer = function () {
      if (state.timer) { clearInterval(state.timer); state.timer = null; }
    };
    return state;
  }
  function setAmbianceUI(on) {
    var btn = $('#btn-ambiance');
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.classList.toggle('is-on', on);
    var wrap = btn.closest ? btn.closest('.ambiance-wrap') : null;
    if (wrap) wrap.classList.toggle('is-on', on);
  }
  function toggleAmbiance() {
    if (audio && audio.playing) {
      var now = audio.ctx.currentTime;
      audio.master.gain.cancelScheduledValues(now);
      audio.master.gain.setValueAtTime(audio.master.gain.value, now);
      audio.master.gain.linearRampToValueAtTime(0, now + 0.7);
      var stopping = audio;
      setTimeout(function () {
        if (!stopping.playing) { stopping.stopTimer(); stopping.ctx.suspend(); }
      }, 800);
      audio.playing = false;
      setAmbianceUI(false);
      return;
    }
    if (!audio) audio = buildAmbiance();
    if (!audio) return;
    var start = function () {
      audio.start();
      var t = audio.ctx.currentTime;
      audio.master.gain.cancelScheduledValues(t);
      audio.master.gain.setValueAtTime(0, t);
      audio.master.gain.linearRampToValueAtTime(ambianceLevel(), t + 1.6);
      audio.playing = true;
      setAmbianceUI(true);
    };
    /* iOS Safari : reprendre le contexte dans le geste de l'utilisateur */
    if (audio.ctx.state === 'suspended') {
      var p = audio.ctx.resume();
      if (p && p.then) p.then(start); else start();
    } else start();
  }
  function initAmbianceVolume() {
    var slider = $('#ambiance-volume');
    if (!slider) return;
    slider.addEventListener('input', function () {
      ambianceVolume = parseInt(slider.value, 10) / 100;
      if (audio && audio.playing) {
        audio.master.gain.cancelScheduledValues(audio.ctx.currentTime);
        audio.master.gain.linearRampToValueAtTime(ambianceLevel(), audio.ctx.currentTime + 0.15);
      }
    });
  }

  /* ================= Intro ================= */
  function runIntro() {
    var intro = $('#intro');
    if (!intro) return;
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) { intro.remove(); return; }
    document.body.classList.add('intro-lock');
    var canvas = $('#intro-smoke');
    var raf = null, particles = [];
    if (canvas && canvas.getContext) {
      var ctx = canvas.getContext('2d');
      function resize() { canvas.width = intro.clientWidth; canvas.height = intro.clientHeight; }
      resize();
      for (var i = 0; i < 46; i++) particles.push({
        x: Math.random(), y: 0.55 + Math.random() * 0.5,
        r: 24 + Math.random() * 70, vy: 0.0006 + Math.random() * 0.0016,
        vx: (Math.random() - 0.5) * 0.0006, a: 0.05 + Math.random() * 0.13
      });
      var start = performance.now();
      (function draw(now) {
        var elapsed = now - start;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        particles.forEach(function (p) {
          p.y -= p.vy; p.x += p.vx;
          if (p.y < -0.15) { p.y = 1.1; p.x = Math.random(); }
          var grad = ctx.createRadialGradient(
            p.x * canvas.width, p.y * canvas.height, 0,
            p.x * canvas.width, p.y * canvas.height, p.r);
          grad.addColorStop(0, 'rgba(200,205,215,' + p.a + ')');
          grad.addColorStop(1, 'rgba(200,205,215,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x * canvas.width, p.y * canvas.height, p.r, 0, Math.PI * 2);
          ctx.fill();
        });
        if (elapsed < 2400) raf = requestAnimationFrame(draw);
      })(start);
    }
    var done = false;
    function finish() {
      if (done) return; done = true;
      if (raf) cancelAnimationFrame(raf);
      intro.classList.add('is-done');
      document.body.classList.remove('intro-lock');
      setTimeout(function () { intro.remove(); }, 450);
    }
    intro.addEventListener('click', finish);
    intro.addEventListener('keydown', finish);
    setTimeout(finish, 2150);
  }


  /* ================= Avis des joueurs ================= */
  var reviewsData = null, reviewsLoaded = false, reviewDraftRating = 0, reviewDraftComment = null;
  function starsEl(rating, cls) {
    /* Étoiles avec remplissage partiel (demi-étoiles pour la moyenne). */
    var wrap = h('span', 'stars ' + (cls || ''));
    wrap.setAttribute('role', 'img');
    wrap.setAttribute('aria-label', t('starsLabel', { n: rating }));
    var bg = h('span', 'stars-bg', '★★★★★');
    var fg = h('span', 'stars-fg', '★★★★★');
    /* Styles critiques en ligne : même avec un vieux CSS en cache navigateur,
       les étoiles restent superposées (5 visibles, jamais 10). */
    wrap.style.position = 'relative'; wrap.style.display = 'inline-block';
    wrap.style.lineHeight = '1'; wrap.style.letterSpacing = '.12em'; wrap.style.whiteSpace = 'nowrap';
    bg.style.color = 'rgba(255,255,255,.22)';
    fg.style.position = 'absolute'; fg.style.top = '0';
    fg.style[document.documentElement.dir === 'rtl' ? 'right' : 'left'] = '0';
    fg.style.overflow = 'hidden'; fg.style.whiteSpace = 'nowrap'; fg.style.color = '#ffb340';
    fg.style.width = Math.max(0, Math.min(100, rating / 5 * 100)) + '%';
    wrap.appendChild(bg); wrap.appendChild(fg);
    return wrap;
  }
  function reviewDate(ts) {
    var locale = { fr: 'fr-FR', en: 'en-US', es: 'es-ES', ar: 'ar-EG', sq: 'sq-AL' }[window.I18N.lang] || 'fr-FR';
    try { return new Date(ts).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }); }
    catch (e) { return ''; }
  }
  function renderReviews(append) {
    var box = $('#reviews-content');
    if (!box) return;
    var offset = append && reviewsData ? (reviewsData.nextOffset || 0) : 0;
    api('/api/reviews?limit=20&offset=' + offset).then(function (data) {
      if (append && reviewsData) {
        data.reviews = (reviewsData.reviews || []).concat(data.reviews || []);
      }
      reviewsData = data;
      reviewsLoaded = true;
      paintReviews();
    }).catch(function () {
      reviewsLoaded = true;
      box.innerHTML = '';
      box.appendChild(h('p', 'hint', t('reviewsSoon')));
    });
  }
  function renderReviewsIfActive() {
    if (currentView === 'reviews' || reviewsLoaded) renderReviews(false);
  }
  function paintReviews() {
    var box = $('#reviews-content');
    if (!box || !reviewsData) return;
    box.innerHTML = '';
    var data = reviewsData;
    if (!data.available) {
      box.appendChild(h('p', 'hint', t('reviewsSoon')));
      return;
    }
    /* Résumé : moyenne, nombre, répartition */
    var summary = h('div', 'panel reviews-summary');
    var avgBox = h('div', 'reviews-average');
    avgBox.appendChild(h('div', 'reviews-average-num',
      data.average == null ? '—' : data.average.toLocaleString(window.I18N.lang === 'en' ? 'en-US' : 'fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })));
    avgBox.appendChild(starsEl(data.average || 0, 'stars-big'));
    avgBox.appendChild(h('div', 'hint', t('reviewsCount', { n: data.count })));
    summary.appendChild(avgBox);
    var dist = h('div', 'reviews-dist');
    [5, 4, 3, 2, 1].forEach(function (star) {
      var n = (data.distribution && data.distribution[star]) || 0;
      var row = h('div', 'reviews-dist-row');
      row.appendChild(h('span', 'reviews-dist-label', star + ' ★'));
      var bar = h('span', 'reviews-dist-bar');
      var fill = h('span', 'reviews-dist-fill');
      fill.style.width = data.count ? Math.round(n / data.count * 100) + '%' : '0%';
      bar.appendChild(fill);
      row.appendChild(bar);
      row.appendChild(h('span', 'reviews-dist-count', String(n)));
      dist.appendChild(row);
    });
    summary.appendChild(dist);
    box.appendChild(summary);

    /* Formulaire : compte requis, un avis par compte */
    var form = h('div', 'panel reviews-form');
    form.appendChild(h('h2', 'sub-title', t('leaveReview')));
    if (!user) {
      form.appendChild(h('p', 'hint', t('reviewLoginNeeded')));
      var loginBtn = h('button', 'btn', t('login'));
      loginBtn.addEventListener('click', openAccount);
      form.appendChild(loginBtn);
    } else {
      if (!reviewDraftRating) reviewDraftRating = data.mine ? data.mine.rating : 0;
      var pick = h('div', 'reviews-pick');
      pick.appendChild(h('span', null, t('yourRating') + ' : '));
      var pickStars = h('span', 'reviews-pick-stars');
      [1, 2, 3, 4, 5].forEach(function (star) {
        var b = h('button', 'review-star-btn' + (star <= reviewDraftRating ? ' is-on' : ''), '★');
        b.type = 'button';
        b.setAttribute('aria-label', t('starsLabel', { n: star }));
        b.addEventListener('click', function () {
          var ta = form.querySelector('textarea');
          if (ta) reviewDraftComment = ta.value;
          reviewDraftRating = star; paintReviews();
        });
        b.addEventListener('mouseenter', function () {
          pickStars.querySelectorAll('.review-star-btn').forEach(function (x, i) {
            x.classList.toggle('is-hover', i < star);
          });
        });
        pickStars.appendChild(b);
      });
      pickStars.addEventListener('mouseleave', function () {
        pickStars.querySelectorAll('.is-hover').forEach(function (x) { x.classList.remove('is-hover'); });
      });
      pick.appendChild(pickStars);
      form.appendChild(pick);
      var area = document.createElement('textarea');
      area.rows = 3; area.maxLength = 500;
      area.placeholder = t('reviewCommentPh');
      area.value = reviewDraftComment != null ? reviewDraftComment : (data.mine ? (data.mine.comment || '') : '');
      area.addEventListener('input', function () { reviewDraftComment = area.value; });
      form.appendChild(area);
      var msg = h('p', 'msg'); msg.setAttribute('role', 'status');
      var row = h('div', 'btn-row');
      var submit = h('button', 'btn', data.mine ? t('updateReview') : t('publishReview'));
      submit.addEventListener('click', function () {
        if (!reviewDraftRating) { msg.textContent = t('reviewPickStars'); return; }
        submit.disabled = true;
        api('/api/reviews', { method: data.mine ? 'PUT' : 'POST', body: { rating: reviewDraftRating, comment: area.value } })
          .then(function () { reviewDraftComment = null; toast(t('reviewSaved')); renderReviews(false); })
          .catch(function (err) { submit.disabled = false; msg.textContent = errorText(err); });
      });
      row.appendChild(submit);
      if (data.mine) {
        var del = h('button', 'btn btn-ghost', t('deleteReview'));
        del.addEventListener('click', function () {
          api('/api/reviews', { method: 'DELETE', body: {} })
            .then(function () { reviewDraftRating = 0; reviewDraftComment = null; toast(t('reviewDeleted')); renderReviews(false); })
            .catch(function (err) { msg.textContent = errorText(err); });
        });
        row.appendChild(del);
      }
      form.appendChild(row);
      form.appendChild(msg);
    }
    box.appendChild(form);

    /* Liste publique */
    if (!data.reviews.length) {
      box.appendChild(h('p', 'hint', t('noReviews')));
    }
    data.reviews.forEach(function (rev) {
      var card = h('article', 'panel review-card' + (rev.hidden ? ' is-hidden-review' : ''));
      var head = h('div', 'review-head');
      if (rev.avatarUrl) {
        var img = document.createElement('img');
        img.className = 'review-avatar'; img.src = rev.avatarUrl; img.alt = '';
        img.width = 36; img.height = 36; img.loading = 'lazy';
        head.appendChild(img);
      } else {
        head.appendChild(h('span', 'review-avatar review-initials', initials(rev.username)));
      }
      var who = h('div', 'review-who');
      var nameLine = h('div', 'review-name', rev.username);
      if (rev.mine) { nameLine.appendChild(document.createTextNode(' ')); nameLine.appendChild(h('span', 'review-badge', t('reviewMine'))); }
      if (rev.hidden) { nameLine.appendChild(document.createTextNode(' ')); nameLine.appendChild(h('span', 'review-badge review-badge-hidden', t('reviewHidden'))); }
      who.appendChild(nameLine);
      var meta = h('div', 'review-meta');
      meta.appendChild(starsEl(rev.rating));
      meta.appendChild(h('span', 'hint', ' ' + reviewDate(rev.createdAt) +
        (rev.updatedAt > rev.createdAt + 60000 ? ' · ' + t('reviewEdited') : '')));
      who.appendChild(meta);
      head.appendChild(who);
      card.appendChild(head);
      if (rev.comment) {
        var comment = h('p', 'review-comment');
        comment.textContent = rev.comment;
        comment.setAttribute('dir', 'auto');
        card.appendChild(comment);
      }
      var actions = h('div', 'btn-row review-actions');
      if (user && !rev.mine) {
        var report = h('button', 'btn btn-small btn-ghost', t('reviewReport'));
        report.addEventListener('click', function () {
          report.disabled = true;
          api('/api/reviews/' + encodeURIComponent(rev.id) + '/report', { method: 'POST', body: {} })
            .then(function () { toast(t('reviewReported')); renderReviews(false); })
            .catch(function (err) { report.disabled = false; toast(errorText(err)); });
        });
        actions.appendChild(report);
      }
      if (data.isAdmin) {
        if (rev.hidden) {
          var restore = h('button', 'btn btn-small', t('reviewRestore'));
          restore.addEventListener('click', function () {
            api('/api/reviews/' + encodeURIComponent(rev.id) + '/restore', { method: 'POST', body: {} })
              .then(function () { toast(t('reviewRestored')); renderReviews(false); })
              .catch(function (err) { toast(errorText(err)); });
          });
          actions.appendChild(restore);
        }
        var adminDel = h('button', 'btn btn-small btn-ghost', t('delete'));
        adminDel.addEventListener('click', function () {
          api('/api/reviews/' + encodeURIComponent(rev.id), { method: 'DELETE' })
            .then(function () { toast(t('reviewDeleted')); renderReviews(false); })
            .catch(function (err) { toast(errorText(err)); });
        });
        actions.appendChild(adminDel);
      }
      if (actions.children.length) card.appendChild(actions);
      box.appendChild(card);
    });
    if (data.hasMore) {
      var more = h('button', 'btn btn-ghost', t('loadMoreReviews'));
      more.addEventListener('click', function () { renderReviews(true); });
      box.appendChild(more);
    }
  }

  /* ================= Navigation / i18n statique ================= */
  var VIEWS = ['calc', 'map', 'alt', 'progress', 'achievements', 'collab', 'guide', 'lore', 'reviews', 'about'];
  function switchView(view) {
    if (VIEWS.indexOf(view) < 0) view = 'calc';
    currentView = view;
    VIEWS.forEach(function (v) { $('#view-' + v).hidden = v !== view; });
    $$('.drawer-link').forEach(function (b) {
      b.classList.toggle('is-active', b.dataset.view === view);
    });
    if (location.hash !== '#' + view) history.replaceState(null, '', '#' + view);
    if (view !== 'collab') stopCollabPolling();
    if (view === 'map') renderMap();
    if (view === 'collab') renderCollab();
    if (view === 'reviews') renderReviews(false);
    if (view === 'calc' && currentTab === 'schema') renderDiagram();
    window.scrollTo({ top: 0 });
  }
  function applyStaticI18n() {
    $$('[data-i18n]').forEach(function (el) { el.textContent = t(el.dataset.i18n); });
    $$('[data-i18n-ph]').forEach(function (el) { el.placeholder = t(el.dataset.i18nPh); });
    document.title = 'Satisfactory — ' + t('calculator');
    var copyEl = $('#footer-copyright');
    if (copyEl) copyEl.textContent = t('copyright', { year: new Date().getFullYear() });
    renderSharedBanner();
    $('#lang-select').value = window.I18N.lang;
    updateAccountBtn();
  }
  function renderAll() {
    applyStaticI18n();
    syncCalcModeUI();
    renderPlans();
    recalc();
    renderAlt();
    renderMaterials();
    renderProgress();
    renderAchievements();
    renderAbout();
    renderDoc('guide'); renderDoc('lore');
    if (reviewsLoaded) renderReviews(false);
    renderFactoryBanner();
    if (currentView === 'collab') renderCollab();
    if (assistantInstance) assistantInstance.refresh();
    if (currentView === 'map') renderMap();
  }
  /* Guide / histoire : sommaire + sections depuis SAT_GUIDE */
  function renderDoc(kind) {
    var box = $('#' + kind + '-content');
    if (!box) return;
    box.innerHTML = '';
    var data = (typeof SAT_GUIDE !== 'undefined' && SAT_GUIDE[kind]) || {};
    var sections = data[window.I18N.lang] || data.fr || [];
    var toc = h('nav', 'panel doc-toc');
    toc.appendChild(h('strong', 'doc-toc-title', t('sommaire')));
    var tocList = h('ol', 'doc-toc-list');
    sections.forEach(function (sec) {
      var li = h('li');
      var btn = h('button', 'doc-toc-link', sec.icon + ' ' + sec.title);
      btn.addEventListener('click', function () {
        var target = document.getElementById(kind + '-' + sec.id);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      li.appendChild(btn); tocList.appendChild(li);
    });
    toc.appendChild(tocList);
    box.appendChild(toc);
    sections.forEach(function (sec) {
      var panel = h('article', 'panel doc-section' + (sec.id === 'spoiler' ? ' is-spoiler' : ''));
      panel.id = kind + '-' + sec.id;
      panel.appendChild(h('h2', 'sub-title', sec.icon + ' ' + sec.title));
      (sec.body || []).forEach(function (para) { panel.appendChild(h('p', 'doc-para', para)); });
      box.appendChild(panel);
    });
  }

  /* ================= Initialisation ================= */
  function init() {
    loadData();
    loadLocalState(); /* progression sauvegardée dans ce navigateur (recettes cochées comprises) */
    loadLocalSettings(); /* réglages sauvegardés, avant le premier calcul */
    window.I18N.setLang(window.I18N.detect());
    /* objet par défaut : plaque de fer si présente, sinon premier objet sélectionnable */
    var first = ITEM_BY_ID['iron-plate'] || ITEMS.filter(function (it) { return it.selectable; })[0] || ITEMS[0];
    if (first) plans[0].itemId = first.id;

    /* Retour Discord (?discord=ok|linked ou ?discord_error=...) : on lit le
       paramètre tout de suite et on saute l'animation d'ouverture. Sinon
       l'intro (plein écran, z-index 200) recouvre le site, la modale compte
       ouverte automatiquement et le toast : l'utilisateur tombe sur un écran
       vide et doit recharger. Au retour Discord, on affiche directement le
       site, connecté, avec juste le toast de confirmation. */
    /* Lien de plan partagé (#plan=...) : appliqué à la session, sans
       toucher aux réglages sauvegardés ni au compte du destinataire.
       Lien corrompu : message clair et démarrage normal. */
    var sharedFromLink = window.SAT_SHARE
      ? window.SAT_SHARE.planFromHash(window.location.hash)
      : { present: false, plan: null };
    if (sharedFromLink.present && sharedFromLink.plan) {
      applySharedPlan(sharedFromLink.plan);
    }

    var discordParam = null;
    try {
      var qs = new URLSearchParams(window.location.search);
      if (qs.get('discord') || qs.get('discord_error')) {
        discordParam = qs.get('discord_error') ? 'error:' + qs.get('discord_error') : qs.get('discord');
        qs.delete('discord'); qs.delete('discord_error');
        var clean = window.location.pathname + (qs.toString() ? '?' + qs.toString() : '');
        window.history.replaceState(null, '', clean);
      }
    } catch (e) { /* ignore */ }
    newsPopupDeferred = !!(discordParam || sharedFromLink.present);
    if (discordParam || sharedFromLink.present) {
      var introEl = $('#intro');
      if (introEl) introEl.remove();
      document.body.classList.remove('intro-lock');
    } else {
      runIntro();
    }
    applyStaticI18n();
    loadNews(); /* fil d'actualités + éventuel pop-up nouvelle mise à jour */
    renderPlans(); recalc(); renderAlt(); renderMaterials();
    renderProgress(); renderAchievements(); renderAbout();
    renderDoc('guide'); renderDoc('lore');
    if (reviewsLoaded) renderReviews(false);

    var initial = (location.hash || '#calc').slice(1);
    switchView(VIEWS.indexOf(initial) >= 0 ? initial : 'calc');
    /* switchView a remplacé #plan=... par #calc : un rechargement
       repart donc sur les réglages propres du visiteur. */
    renderSharedBanner();
    if (sharedFromLink.present) {
      toast(sharedFromLink.plan ? t('sharedPlanLoaded') : t('sharedPlanInvalid'));
    }
    $('#btn-save-shared').addEventListener('click', saveSharedPlan);
    $('#btn-dismiss-shared').addEventListener('click', function () {
      $('#shared-banner').hidden = true;
    });
    $('#btn-news-close').addEventListener('click', function () { closeNewsPopup(true); });
    $('#news-modal').addEventListener('click', function (ev) {
      if (ev.target === ev.currentTarget) closeNewsPopup(true);
    });
    $('#btn-news-view').addEventListener('click', function () {
      closeNewsPopup(true);
      highlightLatestNews = true;
      switchView('about');
      renderAbout();
      var first = $('.news-item');
      if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    $('#btn-copy-share').addEventListener('click', function () {
      var input = $('#share-link');
      copyText(input.value, function () { toast(t('shareLinkCopied')); });
      input.select();
    });

    /* Menu hamburger */
    var drawer = $('#drawer'), scrim = $('#drawer-scrim'), menuBtn = $('#btn-menu');
    function setDrawer(open) {
      drawer.classList.toggle('is-open', open);
      drawer.setAttribute('aria-hidden', String(!open));
      menuBtn.setAttribute('aria-expanded', String(open));
      scrim.hidden = !open;
    }
    menuBtn.addEventListener('click', function () { setDrawer(!drawer.classList.contains('is-open')); });
    $('#btn-drawer-close').addEventListener('click', function () { setDrawer(false); });
    scrim.addEventListener('click', function () { setDrawer(false); });
    $$('.drawer-link').forEach(function (b) {
      b.addEventListener('click', function () { switchView(b.dataset.view); setDrawer(false); });
    });
    $('#logo').addEventListener('click', function (ev) { ev.preventDefault(); switchView('calc'); });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { setDrawer(false); closeAccount(); closeNewsPopup(true); closeNodeBoost(); }
    });

    /* Langue */
    $('#lang-select').addEventListener('change', function (ev) {
      window.I18N.setLang(ev.target.value);
      renderAll();
      if (!$('#account-modal').hidden) renderAccount();
    });

    /* Calculateur */
    $$('.calc-mode-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { setCalcMode(btn.dataset.calcMode, true); });
    });
    syncCalcModeUI();
    document.addEventListener('pointerdown', function (ev) {
      var pop = $('#node-boost-popover');
      if (pop && !pop.hidden && !pop.contains(ev.target) &&
          !(ev.target.closest && ev.target.closest('.diagram-node'))) closeNodeBoost();
    });
    $('#btn-add-plan').addEventListener('click', function () {
      if (plans.length >= MAX_PLANS) return;
      plans.push({ itemId: plans[0].itemId, rate: 30 });
      renderPlans(); recalc();
    });
    [['#opt-miner', 'minerMk', true], ['#opt-belt', 'beltMk', true], ['#opt-pipe', 'pipeMk', true],
     ['#opt-purity', 'purity', false]].forEach(function (cfg) {
      $(cfg[0]).addEventListener('change', function (ev) {
        options[cfg[1]] = cfg[2] ? parseInt(ev.target.value, 10) : ev.target.value;
        /* Choix manuel foreuse/convoyeur/tuyau : le suivi de progression
           se désactive, ce choix prime et est sauvegardé. */
        if (cfg[1] !== 'purity') {
          if (!state.settings) state.settings = snapshotSettings();
          state.settings.followProgress = false;
          var box = $('#opt-follow-progress');
          if (box) box.checked = false;
        }
        saveSettings();
        recalc();
      });
    });
    $('#opt-follow-progress').addEventListener('change', function (ev) {
      if (!state.settings) state.settings = snapshotSettings();
      state.settings.followProgress = !!ev.target.checked;
      if (ev.target.checked) applyAutoTier(); /* retour immédiat au maximum du palier */
      saveSettings();
      recalc();
    });
    /* Boost / surcadence : curseurs + boutons rapides */
    [['#opt-oc-extractors', 'overclockExtractors'],
     ['#opt-oc-machines', 'overclockMachines']].forEach(function (cfg) {
      $(cfg[0]).addEventListener('input', function (ev) {
        options[cfg[1]] = clampClock(ev.target.value);
        syncOverclockUI();
        saveSettings();
        recalcSoon();
      });
    });
    $$('.oc-preset').forEach(function (btn) {
      btn.addEventListener('click', function () {
        options[btn.dataset.oc] = clampClock(btn.dataset.value);
        syncOverclockUI();
        saveSettings();
        recalc();
      });
    });
    syncOptionInputs();
    $$('#view-calc .tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        currentTab = tab.dataset.tab;
        $$('#view-calc .tab').forEach(function (x) {
          x.classList.toggle('is-active', x === tab);
          x.setAttribute('aria-selected', String(x === tab));
        });
        $('#tab-schema').hidden = currentTab !== 'schema';
        $('#tab-detail').hidden = currentTab !== 'detail';
        if (currentTab === 'schema') renderDiagram();
      });
    });

    /* Recettes alternatives / matériaux */
    $('#alt-search').addEventListener('input', renderAlt);
    $$('#alt-filter [data-alt-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        altFilter = btn.dataset.altFilter;
        renderAlt();
      });
    });
    $('#mat-search').addEventListener('input', renderMaterials);

    /* Progression : export / import */
    $('#btn-copy-code').addEventListener('click', function () {
      updateExportCode();
      copyText($('#export-code').value, function () {
        $('#export-msg').textContent = t('codeCopied');
      });
    });
    $('#btn-import-code').addEventListener('click', function () {
      try {
        importCode($('#import-code').value);
        $('#export-msg').textContent = t('codeImported');
      } catch (e) {
        $('#export-msg').textContent = t('codeInvalid');
      }
    });

    /* Succès : recherche, export en image, plateformes */
    $('#ach-search').addEventListener('input', renderAchievements);
    $('#ach-export').addEventListener('click', function () { exportAchievements(this); });
    $$('#view-achievements .tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        achPlatform = tab.dataset.platform;
        $$('#view-achievements .tab').forEach(function (x) {
          x.classList.toggle('is-active', x === tab);
          x.setAttribute('aria-selected', String(x === tab));
        });
        renderAchievements();
      });
    });

    /* Compte */
    $('#btn-account').addEventListener('click', openAccount);
    $('#btn-account-close').addEventListener('click', closeAccount);
    $('#account-modal').addEventListener('click', function (ev) {
      if (ev.target === ev.currentTarget) closeAccount();
    });
    api('/api/me').then(function (data) {
      if (data && data.user && data.user.username) {
        user = data.user;
        return afterLogin().then(function () { maybeSavePendingPlan(); return restoreActiveFactory(); });
      }
    }).catch(function () { /* invité */ }).then(function () {
      if (!discordParam) return;
      /* Pas d'ouverture automatique de la modale : le site reste visible,
         connecté, avec uniquement le toast de confirmation. */
      if (discordParam === 'ok') toast(t('discordOk'));
      else if (discordParam === 'linked') toast(t('discordLinked'));
      else if (discordParam === 'error:conflict') toast(t('discordErrConflict'));
      else if (discordParam === 'error:config' || discordParam === 'error:migration') toast(t('discordErrConfig'));
      else toast(t('discordErrGeneric'));
    });

    /* Assistant du site (gratuit, données locales uniquement) */
    if (window.SAT_ASSISTANT) {
      assistantInstance = window.SAT_ASSISTANT.mount({
        t: t,
        lang: function () { return window.I18N.lang; },
        data: {
          items: readGlobal('SAT_ITEMS') || [],
          recipes: readGlobal('SAT_RECIPES') || {},
          machines: readGlobal('SAT_MACHINES') || {},
          alt: readGlobal('SAT_ALT') || [],
          map: readGlobal('SAT_MAP') || {},
          world: readGlobal('SAT_WORLD') || {},
          guide: readGlobal('SAT_GUIDE') || {}
        },
        onAction: function (a) {
          if (a.type === 'calculate' && a.itemId) {
            plans = [{ itemId: a.itemId, rate: a.rate || 10 }];
            drivenTarget = null; calcMode = 'normal'; depositsSignature = '';
            syncCalcModeUI(); renderPlans(); recalc(); switchView('calc');
          } else if (a.type === 'alt') {
            switchView('alt');
            var search = $('#alt-search');
            if (search && a.itemId) { search.value = itemName(a.itemId); renderAlt(); }
          } else if (a.type === 'account') {
            openAccount();
          } else if (a.type === 'view' && a.view) {
            switchView(a.view);
          }
        }
      });
    }

    /* Ambiance + pied de page */
    $('#btn-ambiance').addEventListener('click', toggleAmbiance);
    initAmbianceVolume();
    $('#btn-copy-discord').addEventListener('click', function () {
      copyText('tintin_001', function () { toast(t('copied')); });
    });
  }
  function copyText(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text); done(); });
    } else { fallbackCopy(text); done(); }
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) { /* ignore */ }
    ta.remove();
  }

  window.SAT_APP_DEBUG = { loadData: loadData, loadLocalState: loadLocalState,
    persistLocalState: persistLocalState, stateChanged: stateChanged,
    getState: function () { return state; },
    getActiveFactory: function () { return activeFactory; },
    personalSnapshot: personalSnapshot,
    setAltFilter: function (m) { altFilter = m; },
    inverseFallback: inverseFallback,
    drivenFallback: drivenFallback, normalizeDeposits: normalizeDeposits,
    setDeposits: function (d) { deposits = d; },
    getDeposits: function () { return deposits; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
