/* Assistant du site — gratuit, local, sans IA externe.
   Il répond uniquement à partir des données du calculateur
   (objets, recettes, carte, guide, lore, progression) par recherche
   de mots-clés tolérante aux accents et aux petites fautes.
   Aucun chiffre inventé : tous les nombres viennent des données.
   Fonctions pures testables en Node (answer), UI montée par app.js. */
(function (global) {
  'use strict';

  var LABELS = {
    fr: { openMap: 'Ouvrir la carte', seeAlt: 'Voir les recettes alternatives',
      calculate: 'Calculer', openGuide: 'Ouvrir le guide', openLore: 'Lire l’histoire',
      openReviews: 'Voir les avis', openProgress: 'Ma progression',
      openAchievements: 'Voir les succès', openAccount: 'Mon compte',
      unknown: 'Je ne sais pas répondre à ça avec les données du site. Je peux aider sur : les recettes et ingrédients d’un objet, les recettes alternatives, les machines, les chiffres du jeu (convoyeurs, tuyaux, foreuses), où trouver une ressource, le guide du site, l’histoire du jeu, la progression et les succès, les avis, le compte et le partage de plans. Pour le reste, contacte Quentin sur Discord : @tintin_001.',
      suggestions: ['Recette de la plaque de fer renforcée', 'Où trouver du charbon ?',
        'Comment booster un seul bloc ?', 'C’est quoi un Somersloop ?',
        'Un convoyeur Mk.3 transporte combien par minute ?', 'Tuyau Mk.2 : quel débit ?'] },
    en: { openMap: 'Open the map', seeAlt: 'See alternate recipes',
      calculate: 'Calculate', openGuide: 'Open the guide', openLore: 'Read the story',
      openReviews: 'See reviews', openProgress: 'My progress',
      openAchievements: 'See achievements', openAccount: 'My account',
      unknown: 'I can’t answer that from the site data. I can help with: an item’s recipe and ingredients, alternate recipes, machines, game numbers (belts, pipes, miners), where to find a resource, the site guide, the game story, progress and achievements, reviews, account and plan sharing. For anything else, contact Quentin on Discord: @tintin_001.',
      suggestions: ['Reinforced Iron Plate recipe', 'Where can I find coal?',
        'How do I boost a single block?', 'What is a Somersloop?',
        'How much does a Mk.3 belt carry per minute?', 'Mk.2 pipeline flow rate?'] },
    es: { openMap: 'Abrir el mapa', seeAlt: 'Ver recetas alternativas',
      calculate: 'Calcular', openGuide: 'Abrir la guía', openLore: 'Leer la historia',
      openReviews: 'Ver opiniones', openProgress: 'Mi progreso',
      openAchievements: 'Ver logros', openAccount: 'Mi cuenta',
      unknown: 'No sé responder a eso con los datos del sitio. Puedo ayudar con recetas, máquinas, dónde encontrar un recurso, la guía, la historia, el progreso, los logros, las opiniones y la cuenta. Para lo demás, contacta a Quentin en Discord: @tintin_001.',
      suggestions: ['Receta de la placa de hierro reforzada', '¿Dónde encontrar carbón?',
        '¿Cómo potenciar un solo bloque?', '¿Qué es un Somersloop?',
        '¿Cuánto transporta una cinta Mk.3 por minuto?', '¿Caudal de la tubería Mk.2?'] },
    ar: { openMap: 'فتح الخريطة', seeAlt: 'عرض الوصفات البديلة',
      calculate: 'احسب', openGuide: 'فتح الدليل', openLore: 'قراءة القصة',
      openReviews: 'عرض الآراء', openProgress: 'تقدمي',
      openAchievements: 'عرض الإنجازات', openAccount: 'حسابي',
      unknown: 'لا أعرف الإجابة من بيانات الموقع. أستطيع المساعدة في الوصفات والآلات وأماكن الموارد والدليل والقصة والتقدم والإنجازات والآراء والحساب. لغير ذلك، تواصل مع Quentin على Discord: @tintin_001.',
      suggestions: ['وصفة صفيحة الحديد المقواة', 'أين أجد الفحم؟',
        'كيف أعزز كتلة واحدة؟', 'ما هو Somersloop؟',
        'كم ينقل حزام Mk.3 في الدقيقة؟', 'سرعة أنبوب Mk.2؟'] },
    sq: { openMap: 'Hap hartën', seeAlt: 'Shiko recetat alternative',
      calculate: 'Llogarit', openGuide: 'Hap udhëzuesin', openLore: 'Lexo historinë',
      openReviews: 'Shiko vlerësimet', openProgress: 'Progresi im',
      openAchievements: 'Shiko sukseset', openAccount: 'Llogaria ime',
      unknown: 'Nuk di të përgjigjem nga të dhënat e faqes. Mund të ndihmoj me receta, makina, ku gjendet një burim, udhëzuesin, historinë, progresin, sukseset, vlerësimet dhe llogarinë. Për tjetër, kontakto Quentin në Discord: @tintin_001.',
      suggestions: ['Receta e pllakës së hekurit të përforcuar', 'Ku gjendet qymyri?',
        'Si të përforcoj një bllok?', 'Çfarë është Somersloop?',
        'Sa transporton një rrip Mk.3 në minutë?', 'Shpejtësia e tubit Mk.2?'] }
  };

  function norm(s) {
    return String(s == null ? '' : s).toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[’']/g, ' ').replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  var STOP = {};
  ('le la les de des du un une et ou a au aux en dans sur pour par avec sans est sont c quoi que qui comment pourquoi quand ou je tu il elle nous vous on me te se mon ma mes ton ta tes son sa ses ce cet cette ces faire fait peux peut veux voudrais savoir dis dit moi the a an and or of to in on for with is are what how where when why can i you me my do does please el los las una unos unas y o de en para con es son que como donde cuando quiero puedo i te se me mi tu su një dhe ose në për me është janë çfarë si ku kur dua mundem')
    .split(' ').forEach(function (w) { STOP[norm(w)] = true; });
  function tokens(s) {
    return norm(s).split(' ').filter(function (w) { return w && !STOP[w]; });
  }
  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 99;
    var prev = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      var cur = [i];
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1,
          prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[b.length];
  }
  function tokenMatch(q, w) {
    if (q === w) return 2;
    if (q.length >= 4 && w.length >= 4 && (w.indexOf(q) === 0 || q.indexOf(w) === 0)) return 1.5;
    if (q.length >= 5 && lev(q, w) <= 1) return 1.2;
    if (q.length >= 8 && lev(q, w) <= 2) return 1;
    return 0;
  }
  function nameOf(obj, lang) {
    if (!obj) return '';
    var n = obj.name;
    if (typeof n === 'string') return n;
    if (n && typeof n === 'object') return n[lang] || n.fr || n.en || '';
    return obj.id || '';
  }
  function allNames(obj) {
    var out = [obj.id || ''];
    var n = obj.name;
    if (typeof n === 'string') out.push(n);
    else if (n && typeof n === 'object') Object.keys(n).forEach(function (k) { out.push(n[k]); });
    return out;
  }
  /* Meilleur objet/machine/créature cité dans la question. */
  function findNamed(list, question) {
    var qn = ' ' + norm(question) + ' ';
    var qt = tokens(question);
    var best = null, bestScore = 0;
    (list || []).forEach(function (obj) {
      var score = 0;
      allNames(obj).forEach(function (name) {
        var nn = norm(name);
        if (!nn) return;
        if (qn.indexOf(' ' + nn + ' ') >= 0) score = Math.max(score, 10 + nn.length / 10);
        var nt = tokens(name);
        if (!nt.length) return;
        var s = 0, matched = 0;
        nt.forEach(function (w) {
          var m = 0;
          qt.forEach(function (q) { m = Math.max(m, tokenMatch(q, w)); });
          if (m > 0) matched++;
          s += m;
        });
        if (matched === nt.length) s += 2;
        /* Pénalise les noms longs à peine cités (plaque vs plaque renforcée). */
        s = s * (0.55 + 0.45 * matched / nt.length);
        score = Math.max(score, s);
      });
      if (score > bestScore) { bestScore = score; best = obj; }
    });
    return bestScore >= 2 ? { obj: best, score: bestScore } : null;
  }
  function hasAny(qn, words) {
    return words.some(function (w) { return qn.indexOf(norm(w)) >= 0; });
  }
  function fmt(n, lang) {
    var v = Math.round(n * 1000) / 1000;
    var s = String(parseFloat(v.toFixed(3))); /* jamais de flottant brut */
    if (lang === 'fr' || lang === 'es' || lang === 'sq') s = s.replace('.', ',');
    return s;
  }
  function ioText(io, data, lang) {
    return Object.keys(io || {}).map(function (id) {
      var item = (data.items || []).filter(function (i) { return i.id === id; })[0];
      return { id: id, amount: io[id], name: item ? nameOf(item, lang) : id };
    });
  }
  function formula(recipe, data, lang) {
    var t = recipe.time || 60;
    function part(x) { return fmt(x.amount * 60 / t, lang) + ' ' + x.name + '/min'; }
    var machine = data.machines && data.machines[recipe.machine];
    return ioText(recipe.inputs, data, lang).map(part).join(' + ') + ' → ' +
      ioText(recipe.outputs, data, lang).map(part).join(' + ') +
      (machine ? ' · ' + nameOf(machine, lang) : '');
  }
  function guideSection(data, kind, lang, id) {
    var sections = data.guide && data.guide[kind] &&
      (data.guide[kind][lang] || data.guide[kind].fr || data.guide[kind].en) || [];
    return sections.filter(function (s) { return s.id === id; })[0] || null;
  }
  function bestParagraph(section, question) {
    if (!section || !section.body || !section.body.length) return '';
    var qt = tokens(question);
    var best = section.body[0], bestScore = -1;
    section.body.forEach(function (p) {
      var pt = tokens(p), s = 0;
      qt.forEach(function (q) {
        pt.forEach(function (w) { s += tokenMatch(q, w); });
      });
      if (s > bestScore) { bestScore = s; best = p; }
    });
    return best;
  }
  function searchDoc(data, kind, lang, question) {
    var sections = data.guide && data.guide[kind] &&
      (data.guide[kind][lang] || data.guide[kind].fr || data.guide[kind].en) || [];
    var qt = tokens(question), best = null, bestScore = 0;
    sections.forEach(function (sec) {
      var text = sec.title + ' ' + (sec.body || []).join(' ');
      var tt = tokens(text), s = 0;
      qt.forEach(function (q) {
        var m = 0;
        tt.forEach(function (w) { m = Math.max(m, tokenMatch(q, w)); });
        s += m;
      });
      if (s > bestScore) { bestScore = s; best = sec; }
    });
    return bestScore >= 2 ? best : null;
  }

  var LAYER_BY_ITEM = {
    'iron-ore': 'iron', 'copper-ore': 'copper', 'limestone': 'limestone',
    'coal': 'coal', 'caterium-ore': 'caterium', 'raw-quartz': 'quartz',
    'sulfur': 'sulfur', 'bauxite': 'bauxite', 'uranium': 'uranium',
    'sam': 'sam', 'crude-oil': 'oil', 'water': 'well-water',
    'nitrogen-gas': 'well-nitrogen'
  };
  var PURITY_WORDS = {
    fr: ['impur', 'normal', 'pur'], en: ['impure', 'normal', 'pure'],
    es: ['impuro', 'normal', 'puro'], ar: ['غير نقي', 'عادي', 'نقي'],
    sq: ['i papastër', 'normal', 'i pastër']
  };

  function answer(question, data, lang) {
    lang = LABELS[lang] ? lang : 'fr';
    var L = LABELS[lang];
    data = data || {};
    var q = String(question || '').trim();
    var qn = norm(q);
    function out(text, actions, topic) {
      return { text: text, actions: actions || [], topic: topic || 'unknown' };
    }
    function act(type, extra) {
      var a = { type: type };
      if (extra) Object.keys(extra).forEach(function (k) { a[k] = extra[k]; });
      a.label = L[a.labelKey] || a.labelKey || type;
      delete a.labelKey;
      return a;
    }
    if (!q) return out(L.unknown, [], 'unknown');

    var itemHit = findNamed(data.items, q);
    var item = itemHit && itemHit.obj;
    var machineList = Object.keys(data.machines || {}).map(function (id) {
      var m = data.machines[id]; return { id: id, name: m.name, powerMW: m.powerMW };
    });
    var machineHit = findNamed(machineList, q);

    /* ===== Chiffres du jeu : convoyeurs, tuyaux, foreuses, pompes,
       surcadence, Somersloops (valeurs wiki = constantes du moteur) ===== */
    var BELT = { 1: 60, 2: 120, 3: 270, 4: 480, 5: 780, 6: 1200 };
    var PIPE = { 1: 300, 2: 600 };
    var DRILL_RATE = { 1: 60, 2: 120, 3: 240 };
    var DRILL_MW = { 1: 5, 2: 12, 3: 30 };
    var mkMatch = /mk\s*([1-6])/.exec(qn);
    var mk = mkMatch ? parseInt(mkMatch[1], 10) : null;
    function pick(fr, en, es, ar, sq) {
      return lang === 'en' ? en : lang === 'es' ? (es || fr) :
        lang === 'ar' ? (ar || fr) : lang === 'sq' ? (sq || fr) : fr;
    }
    function beltLine(n) {
      return 'Mk.' + n + ' : ' + BELT[n] + pick(' objets/min', ' items/min',
        ' objetos/min', ' عنصر/دقيقة', ' objekte/min');
    }
    if (hasAny(qn, ['convoyeur', 'tapis', 'conveyor', 'belt', 'cinta transportadora', 'rrip transportues', 'حزام'])) {
      if (mk && BELT[mk]) {
        return out(pick('Un convoyeur ', 'A ', 'Una cinta ', 'حزام ', 'Një rrip ') +
          beltLine(mk) + pick('. Tous les paliers : ', '. All tiers: ',
          '. Todos los niveles: ', '. كل المستويات: ', '. Të gjitha nivelet: ') +
          [1, 2, 3, 4, 5, 6].map(beltLine).join(' · ') + '.',
          [act('view', { view: 'calc', labelKey: 'calculate' })], 'numbers-belt');
      }
      return out(pick('Débits des convoyeurs : ', 'Conveyor belt rates: ',
        'Caudales de las cintas: ', 'سرعات الأحزمة: ', 'Shpejtësitë e rripave: ') +
        [1, 2, 3, 4, 5, 6].map(beltLine).join(' · ') + '.',
        [act('view', { view: 'calc', labelKey: 'calculate' })], 'numbers-belt');
    }
    if (hasAny(qn, ['tuyau', 'pipeline', 'tuberia', 'tubacion', 'أنبوب']) &&
        (mk || hasAny(qn, ['debit', 'combien', 'capacite', 'transport', 'flow', 'cuanto', 'sa '])) ||
        (hasAny(qn, ['pipe']) && mk)) {
      if (mk && PIPE[mk]) {
        return out(pick('Un tuyau Mk.', 'A Mk.', 'Una tubería Mk.', 'أنبوب Mk.', 'Një tub Mk.') +
          mk + pick(' transporte ', ' pipeline carries ', ' transporta ', ' ينقل ', ' transporton ') +
          PIPE[mk] + ' m³/min. ' +
          pick('Mk.1 : 300 m³/min · Mk.2 : 600 m³/min.',
               'Mk.1: 300 m³/min · Mk.2: 600 m³/min.',
               'Mk.1: 300 m³/min · Mk.2: 600 m³/min.',
               'Mk.1: 300 م³/دقيقة · Mk.2: 600 م³/دقيقة.',
               'Mk.1: 300 m³/min · Mk.2: 600 m³/min.'),
          [act('view', { view: 'calc', labelKey: 'calculate' })], 'numbers-pipe');
      }
      return out(pick('Débits des tuyaux : Mk.1 : 300 m³/min · Mk.2 : 600 m³/min. Les pompes ajoutent de la hauteur de refoulement, pas du débit.',
        'Pipeline rates: Mk.1: 300 m³/min · Mk.2: 600 m³/min. Pumps add head lift, not flow.',
        'Caudales de tuberías: Mk.1: 300 m³/min · Mk.2: 600 m³/min.',
        'سرعات الأنابيب: Mk.1: 300 م³/دقيقة · Mk.2: 600 م³/دقيقة.',
        'Shpejtësitë e tubave: Mk.1: 300 m³/min · Mk.2: 600 m³/min.'),
        [act('view', { view: 'calc', labelKey: 'calculate' })], 'numbers-pipe');
    }
    if (hasAny(qn, ['foreuse', 'miner', 'minero', 'minator', 'حفارة']) &&
        (mk || hasAny(qn, ['debit', 'combien', 'purete', 'pur', 'impur', 'rate', 'cuanto', 'sa ']))) {
      function drillLine(n) {
        return pick('Foreuse Mk.', 'Miner Mk.', 'Minero Mk.', 'حفارة Mk.', 'Minator Mk.') + n +
          ' : ' + (DRILL_RATE[n] / 2) + ' / ' + DRILL_RATE[n] + ' / ' + (DRILL_RATE[n] * 2) +
          pick(' par min (impur/normal/pur), ', '/min (impure/normal/pure), ',
            '/min (impuro/normal/puro), ', ' في الدقيقة، ', '/min, ') +
          DRILL_MW[n] + ' MW';
      }
      if (mk && DRILL_RATE[mk]) {
        return out(drillLine(mk) + '. ' +
          pick('La pureté multiplie le débit : impur ×0,5, normal ×1, pur ×2.',
               'Purity multiplies the rate: impure ×0.5, normal ×1, pure ×2.',
               'La pureza multiplica el caudal: impuro ×0,5, normal ×1, puro ×2.',
               'النقاء يضاعف السرعة: غير نقي ×0.5، عادي ×1، نقي ×2.',
               'Pastërtia shumëzon shpejtësinë: ×0,5 / ×1 / ×2.'),
          [act('view', { view: 'calc', labelKey: 'calculate' })], 'numbers-drill');
      }
      return out([1, 2, 3].map(drillLine).join(' · ') + '.',
        [act('view', { view: 'calc', labelKey: 'calculate' })], 'numbers-drill');
    }
    if (hasAny(qn, ['pompe', 'pump', 'bomba', 'pompa', 'مضخة'])) {
      return out(pick('Pompe de tuyau Mk.1 : 20 m de hauteur de refoulement, 4 MW · Mk.2 : 50 m, 8 MW (elles n’augmentent pas le débit). Pompe à eau : 120 m³/min, 20 MW. Pompe à pétrole : comme une foreuse selon la pureté (60/120/240 m³/min en Mk.1/2/3 sur gisement normal), 40 MW.',
        'Pipeline Pump Mk.1: 20 m head lift, 4 MW · Mk.2: 50 m, 8 MW (they do not increase flow). Water Extractor: 120 m³/min, 20 MW. Oil Extractor: like a miner by purity (60/120/240 m³/min at Mk.1/2/3 on a normal node), 40 MW.',
        'Bomba Mk.1: 20 m, 4 MW · Mk.2: 50 m, 8 MW. Extractor de agua: 120 m³/min, 20 MW.',
        'مضخة Mk.1: 20 م، 4 MW · Mk.2: 50 م، 8 MW. مستخرج الماء: 120 م³/دقيقة، 20 MW.',
        'Pompë Mk.1: 20 m, 4 MW · Mk.2: 50 m, 8 MW. Nxjerrësi i ujit: 120 m³/min, 20 MW.'),
        [act('view', { view: 'calc', labelKey: 'calculate' })], 'numbers-pump');
    }
    if (hasAny(qn, ['somersloop']) &&
        hasAny(qn, ['double', 'effet', 'production', 'puissance', 'amplif', 'effect', 'power', 'output'])) {
      return out(pick('Un Somersloop amplifie la production : emplacements pleins = production ×2 pour les mêmes ingrédients, mais puissance ×4. Emplacements : 1 (Constructeur, Fonderie), 2 (Assembleuse, Haut fourneau, Raffinerie, Convertisseur), 4 (Façonneuse, Mélangeur, Accélérateur de particules, Encodeur quantique). 106 sur la carte.',
        'A Somersloop amplifies production: full slots = ×2 output for the same ingredients, but ×4 power. Slots: 1 (Constructor, Smelter), 2 (Assembler, Foundry, Refinery, Converter), 4 (Manufacturer, Blender, Particle Accelerator, Quantum Encoder). 106 on the map.',
        'Un Somersloop duplica la producción (×2) con potencia ×4. Hay 106 en el mapa.',
        'Somersloop يضاعف الإنتاج ×2 مع طاقة ×4. يوجد 106 على الخريطة.',
        'Somersloop dyfishon prodhimin ×2 me fuqi ×4. Ka 106 në hartë.'),
        [act('view', { view: 'map', labelKey: 'openMap' })], 'numbers-somersloop');
    }
    if (hasAny(qn, ['limace', 'power slug', 'slug', 'babosa']) &&
        hasAny(qn, ['eclat', 'shard', 'combien', 'donne', 'how many', 'cuanto'])) {
      return out(pick('Limaces de puissance : bleue = 1 éclat de puissance, jaune = 2, violette = 5. Chaque éclat permet +50 % de surcadence sur une machine (max 3 éclats, 250 %).',
        'Power Slugs: blue = 1 Power Shard, yellow = 2, purple = 5. Each shard allows +50% overclock on a machine (max 3 shards, 250%).',
        'Babosas: azul = 1 fragmento, amarilla = 2, violeta = 5. Cada fragmento: +50 % de sobrecarga (máx. 250 %).',
        'البزاقات: الزرقاء = 1 شظية، الصفراء = 2، البنفسجية = 5. كل شظية +50٪ (الحد 250٪).',
        'Kërmijtë: blu = 1 copëz, e verdhë = 2, vjollcë = 5. Çdo copëz +50% (maks. 250%).'),
        [act('view', { view: 'map', labelKey: 'openMap' })], 'numbers-slug');
    }
    if (hasAny(qn, ['eclat', 'power shard']) ||
        (hasAny(qn, ['surcadence', 'overclock']) &&
         hasAny(qn, ['combien', 'seuil', 'max', 'pourcent', 'how', 'cuanto']))) {
      return out(pick('Surcadence : 100 % = normal. 1 éclat de puissance = jusqu’à 150 %, 2 éclats = 200 %, 3 éclats = 250 % maximum. La production suit le pourcentage, mais la consommation électrique grimpe plus vite (puissance ^1,321928).',
        'Overclocking: 100% = normal. 1 Power Shard = up to 150%, 2 shards = 200%, 3 shards = 250% maximum. Output follows the percentage, but power draw climbs faster (power ^1.321928).',
        'Sobrecarga: 1 fragmento = 150 %, 2 = 200 %, 3 = 250 % máximo.',
        'رفع التردد: شظية = 150٪، شظيتان = 200٪، 3 = 250٪ كحد أقصى.',
        'Mbikarkesa: 1 copëz = 150%, 2 = 200%, 3 = 250% maksimum.'),
        [act('view', { view: 'calc', labelKey: 'calculate' })], 'numbers-overclock');
    }
    if (hasAny(qn, ['puissance des machines', 'consommation des machines', 'machine power', 'power of machines'])) {
      var mainMachines = ['smelter', 'foundry', 'constructor', 'assembler', 'manufacturer',
        'refinery', 'blender', 'packager'];
      var lines = mainMachines.filter(function (id) {
        return data.machines && data.machines[id];
      }).map(function (id) {
        return nameOf(data.machines[id], lang) + ' : ' +
          fmt(data.machines[id].powerMW || 0, lang) + ' MW';
      });
      if (lines.length) return out(lines.join(' · ') + '.',
        [act('view', { view: 'calc', labelKey: 'calculate' })], 'numbers-machines');
    }

    /* Collectibles / artefacts */
    var collectibleKeys = [
      ['somersloop', ['somersloop']], ['mercer-sphere', ['mercer', 'sphere mercer']],
      ['hard-drive', ['disque dur', 'hard drive', 'disco duro']],
      ['power-slug', ['limace', 'power slug', 'slug', 'babosa']],
      ['geyser', ['geyser', 'geiser']]
    ];
    for (var ci = 0; ci < collectibleKeys.length; ci++) {
      if (hasAny(qn, collectibleKeys[ci][1])) {
        var cid = collectibleKeys[ci][0];
        var coll = ((data.world && data.world.collectibles) || [])
          .filter(function (c) { return c.id === cid; })[0];
        var lore = guideSection(data, 'lore', lang, 'artifacts');
        var parts = [];
        if (coll) parts.push(nameOf(coll, lang) + ' : ' + coll.count +
          (lang === 'en' ? ' on the map.' : lang === 'es' ? ' en el mapa.' :
           lang === 'ar' ? ' على الخريطة.' : lang === 'sq' ? ' në hartë.' : ' sur la carte.'));
        if (coll && coll.byColor) parts.push(Object.keys(coll.byColor).map(function (k) {
          return k + ' : ' + coll.byColor[k];
        }).join(' · ') + '.');
        if (lore && lore.body && lore.body[0]) parts.push(lore.body[0]);
        return out(parts.join(' '), [
          act('view', { view: 'map', labelKey: 'openMap' }),
          act('view', { view: 'lore', labelKey: 'openLore' })
        ], 'collectible');
      }
    }

    /* Où trouver une ressource */
    var whereIntent = hasAny(qn, ['ou trouver', 'ou est', 'ou sont', 'trouver', 'gisement',
      'where', 'find', 'node', 'donde', 'encontrar', 'yacimient', 'ku gjendet', 'ku eshte',
      'أين', 'gisement de', 'resource']);
    if (item && whereIntent && LAYER_BY_ITEM[item.id]) {
      var layer = data.map && data.map.layers && data.map.layers[LAYER_BY_ITEM[item.id]];
      if (layer && layer.length) {
        var counts = [0, 0, 0];
        layer.forEach(function (d) { if (counts[d[3]] != null) counts[d[3]]++; });
        var pw = PURITY_WORDS[lang] || PURITY_WORDS.fr;
        var total = layer.length;
        var txt = nameOf(item, lang) + ' : ' + total + ' ' +
          (lang === 'en' ? 'nodes on the map' : lang === 'es' ? 'yacimientos en el mapa' :
           lang === 'ar' ? 'عقدة على الخريطة' : lang === 'sq' ? 'nyje në hartë' :
           'gisements sur la carte') + ' (' + counts.map(function (c, i) {
             return c + ' ' + pw[i];
           }).join(', ') + ').';
        return out(txt, [act('view', { view: 'map', labelKey: 'openMap' })], 'resource');
      }
    }

    /* Recettes alternatives d'un objet */
    var altIntent = hasAny(qn, ['alternative', 'alternatif', 'alt recipe', 'receta alternativa',
      'بديلة', 'alternative recipe']);
    if (altIntent && item) {
      var alts = (data.alt || []).filter(function (a) { return a.product === item.id; });
      if (!alts.length) {
        return out(nameOf(item, lang) + (lang === 'en'
          ? ': no alternate recipe in the site data.'
          : ' : aucune recette alternative dans les données du site.'),
          [act('view', { view: 'alt', labelKey: 'seeAlt' })], 'alt');
      }
      var lines = alts.slice(0, 5).map(function (a) {
        return nameOf(a, lang) + ' — ' + formula(a, data, lang);
      });
      return out(nameOf(item, lang) + ' : ' + alts.length + ' ' +
        (lang === 'en' ? 'alternate recipe(s). ' : 'recette(s) alternative(s). ') +
        lines.join(' ; ') + (alts.length > 5 ? '…' : ''),
        [act('alt', { itemId: item.id, labelKey: 'seeAlt' })], 'alt');
    }

    /* Boost par bloc / surcadence */
    if (hasAny(qn, ['boost', 'surcadence', 'overclock', 'eclat', 'power shard', 'bloc',
      'potenciar', 'përforcoj', 'تعزيز'])) {
      var adv = guideSection(data, 'guide', lang, 'advanced');
      var para = adv && adv.body && adv.body[3] ? adv.body[3] : bestParagraph(adv, q);
      return out(para, [act('view', { view: 'calc', labelKey: 'calculate' }),
        act('view', { view: 'guide', labelKey: 'openGuide' })], 'boost');
    }
    /* Mode inversé / débit visé */
    if (hasAny(qn, ['inverse', 'inversé', 'inverso', 'debit vise', 'target rate',
      'partir du gisement', 'production maximale', 'maximum production'])) {
      var adv2 = guideSection(data, 'guide', lang, 'advanced');
      var para2 = adv2 && adv2.body && adv2.body[4] ? adv2.body[4] : bestParagraph(adv2, q);
      if (adv2 && adv2.body && adv2.body[5]) para2 += ' ' + adv2.body[5];
      return out(para2, [act('view', { view: 'calc', labelKey: 'calculate' })], 'inverse');
    }
    /* Avis */
    if (hasAny(qn, ['avis', 'review', 'opinion', 'valoracion', 'vleresim', 'آراء', 'note du site', 'etoile'])) {
      var rev = guideSection(data, 'guide', lang, 'reviews');
      return out(bestParagraph(rev, q),
        [act('view', { view: 'reviews', labelKey: 'openReviews' })], 'reviews');
    }
    /* Compte / plans / partage */
    if (hasAny(qn, ['compte', 'account', 'cuenta', 'llogari', 'حساب', 'pin', 'discord',
      'partager', 'partage', 'share', 'compartir', 'sauvegarder', 'save plan', 'plan sauvegarde'])) {
      var acc = guideSection(data, 'guide', lang, 'account');
      var shareTxt = lang === 'en'
        ? ' To share a plan, use “Share this plan” above the diagram: the whole plan fits in the link, nothing is sent to the server.'
        : ' Pour partager un plan, bouton « Partager ce plan » au-dessus du schéma : tout le plan tient dans le lien, rien n’est envoyé au serveur.';
      return out(bestParagraph(acc, q) + shareTxt,
        [act('account', { labelKey: 'openAccount' }),
         act('view', { view: 'calc', labelKey: 'calculate' })], 'account');
    }
    /* Succès */
    if (hasAny(qn, ['succes', 'achievement', 'trophee', 'trophy', 'logro', 'sukses', 'إنجاز'])) {
      var ach = data.world && data.world.achievements;
      if (ach) {
        return out((lang === 'en'
          ? 'The site tracks ' + ach.pc.length + ' PC Steam achievements and ' +
            ach.ps5.length + ' PS5 trophies (platinum included, it unlocks automatically).'
          : 'Le site suit ' + ach.pc.length + ' succès Steam PC et ' + ach.ps5.length +
            ' trophées PS5 (platine inclus, il se débloque tout seul).'),
          [act('view', { view: 'achievements', labelKey: 'openAchievements' })], 'achievements');
      }
    }
    /* Progression / paliers / phases */
    if (hasAny(qn, ['progression', 'palier', 'tier', 'phase', 'ascenseur', 'elevator',
      'progreso', 'progres', 'تقدم'])) {
      var tiers = (data.world && data.world.tiers) || [];
      var phases = (data.world && data.world.elevatorPhases) || [];
      var num = /(\d+)/.exec(q);
      if (num && hasAny(qn, ['phase'])) {
        var ph = phases.filter(function (p) { return p.phase === parseInt(num[1], 10); })[0];
        if (ph) {
          var partsTxt = Object.keys(ph.parts).map(function (id) {
            var it = (data.items || []).filter(function (i) { return i.id === id; })[0];
            return (it ? nameOf(it, lang) : id) + ' × ' + ph.parts[id];
          }).join(', ');
          return out('Phase ' + ph.phase + ' — ' + nameOf(ph, lang) + ' : ' + partsTxt + '.',
            [act('view', { view: 'progress', labelKey: 'openProgress' })], 'progress');
        }
      }
      if (num && hasAny(qn, ['palier', 'tier'])) {
        var ti = tiers.filter(function (x) { return x.tier === parseInt(num[1], 10); })[0];
        if (ti) return out((lang === 'en' ? 'Tier ' : 'Palier ') + ti.tier + ' — ' +
          nameOf(ti, lang) + '.',
          [act('view', { view: 'progress', labelKey: 'openProgress' })], 'progress');
      }
      var prog = guideSection(data, 'guide', lang, 'progress');
      return out(bestParagraph(prog, q) + (tiers.length
        ? ' (' + tiers.length + ' ' + (lang === 'en' ? 'tiers, ' : 'paliers, ') +
          phases.length + ' phases.)' : ''),
        [act('view', { view: 'progress', labelKey: 'openProgress' })], 'progress');
    }
    /* Créatures */
    var creatureHit = findNamed(data.world && data.world.creatures, q);
    if (creatureHit && creatureHit.score >= 4) {
      var c = creatureHit.obj;
      var bits = [nameOf(c, lang)];
      if (c.hp != null) bits.push('PV : ' + c.hp);
      if (c.danger != null) bits.push((lang === 'en' ? 'danger' : 'danger') + ' : ' + c.danger);
      if (c.habitat) bits.push(String(c.habitat));
      return out(bits.join(' · ') + '.',
        [act('view', { view: 'map', labelKey: 'openMap' })], 'creature');
    }
    /* Histoire / lore */
    if (hasAny(qn, ['histoire', 'lore', 'story', 'ada', 'ficsit', 'planete', 'planet',
      'massage', 'historia', 'histori', 'قصة'])) {
      var loreSec = searchDoc(data, 'lore', lang, q) || guideSection(data, 'lore', lang, 'ficsit');
      if (loreSec) return out(loreSec.title + ' — ' + bestParagraph(loreSec, q),
        [act('view', { view: 'lore', labelKey: 'openLore' })], 'lore');
    }
    /* Machine */
    var machineIntent = hasAny(qn, ['machine', 'consommation', 'power', 'mw', 'puissance',
      'maquina', 'makine', 'آلة']);
    if (machineHit && (machineIntent || !item)) {
      var m = machineHit.obj;
      var usedBy = Object.keys(data.recipes || {}).filter(function (id) {
        return data.recipes[id].machine === m.id;
      });
      var examples = usedBy.slice(0, 4).map(function (id) {
        var it = (data.items || []).filter(function (i) { return i.id === id; })[0];
        return it ? nameOf(it, lang) : id;
      });
      return out(nameOf(m, lang) + ' : ' + fmt(m.powerMW || 0, lang) + ' MW' +
        (usedBy.length ? ' · ' + usedBy.length + ' ' +
          (lang === 'en' ? 'standard recipes' : 'recettes standard') +
          (examples.length ? ' (' + examples.join(', ') + '…)' : '') : '') + '.',
        [act('view', { view: 'calc', labelKey: 'calculate' })], 'machine');
    }
    /* Recette / objet */
    if (item) {
      var recipe = data.recipes && data.recipes[item.id];
      var altCount = (data.alt || []).filter(function (a) { return a.product === item.id; }).length;
      var actions = [];
      if (item.selectable) actions.push(act('calculate', { itemId: item.id, rate: 10, labelKey: 'calculate' }));
      if (altCount) actions.push(act('alt', { itemId: item.id, labelKey: 'seeAlt' }));
      if (LAYER_BY_ITEM[item.id]) actions.push(act('view', { view: 'map', labelKey: 'openMap' }));
      if (recipe) {
        return out(nameOf(item, lang) +
          (item.tier != null ? ' (' + (lang === 'en' ? 'tier ' : 'palier ') + item.tier + ')' : '') +
          ' : ' + formula(recipe, data, lang) + '.' +
          (altCount ? ' ' + altCount + ' ' +
            (lang === 'en' ? 'alternate recipe(s) available.' : 'recette(s) alternative(s) disponible(s).') : ''),
          actions, 'recipe');
      }
      if (item.category === 'raw' && LAYER_BY_ITEM[item.id]) {
        var layer2 = data.map && data.map.layers && data.map.layers[LAYER_BY_ITEM[item.id]];
        if (layer2) {
          var counts2 = [0, 0, 0];
          layer2.forEach(function (d) { if (counts2[d[3]] != null) counts2[d[3]]++; });
          var pw2 = PURITY_WORDS[lang] || PURITY_WORDS.fr;
          return out(nameOf(item, lang) + ' : ' + layer2.length + ' ' +
            (lang === 'en' ? 'nodes on the map' : 'gisements sur la carte') + ' (' +
            counts2.map(function (cc, i) { return cc + ' ' + pw2[i]; }).join(', ') + ').',
            actions, 'resource');
        }
      }
      return out(nameOf(item, lang) +
        (item.tier != null ? ' (' + (lang === 'en' ? 'tier ' : 'palier ') + item.tier + ')' : '') +
        (lang === 'en' ? ': no standard recipe in the site data (raw or special item).'
                       : ' : pas de recette standard dans les données du site (matière première ou objet spécial).'),
        actions, 'item');
    }
    /* Guide du site, en dernier recours avant l'aveu */
    var guideSec = searchDoc(data, 'guide', lang, q);
    if (guideSec && hasAny(qn, ['comment', 'how', 'como', 'si', 'guide', 'site', 'calculateur',
      'calculator', 'export', 'png', 'image', 'carte', 'map', 'schema', 'diagram'])) {
      return out(guideSec.title + ' — ' + bestParagraph(guideSec, q),
        [act('view', { view: 'guide', labelKey: 'openGuide' })], 'guide');
    }
    return out(L.unknown, [
      act('view', { view: 'guide', labelKey: 'openGuide' }),
      act('view', { view: 'map', labelKey: 'openMap' })
    ], 'unknown');
  }

  /* ===== Interface : bouton flottant + panneau ===== */
  function mount(ctx) {
    if (typeof document === 'undefined' || !ctx) return null;
    function h(tag, cls, text) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = text;
      return n;
    }
    var btn = h('button', 'assistant-fab');
    btn.type = 'button';
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      '<path d="M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4z"/>' +
      '<circle cx="8.5" cy="9.5" r="1.15" class="assistant-dot"/>' +
      '<circle cx="12" cy="9.5" r="1.15" class="assistant-dot"/>' +
      '<circle cx="15.5" cy="9.5" r="1.15" class="assistant-dot"/></svg>';
    var fabLabel = h('span', null, ctx.t('assistantTitle'));
    btn.appendChild(fabLabel);
    btn.setAttribute('aria-haspopup', 'dialog');

    var panel = h('section', 'assistant-panel');
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', ctx.t('assistantTitle'));
    var head = h('div', 'assistant-head');
    var headText = h('div');
    var title = h('strong', null, ctx.t('assistantTitle'));
    var subtitle = h('p', 'assistant-subtitle', ctx.t('assistantSubtitle'));
    headText.appendChild(title); headText.appendChild(subtitle);
    var closeBtn = h('button', 'icon-btn');
    closeBtn.type = 'button';
    closeBtn.innerHTML = '<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    closeBtn.setAttribute('aria-label', ctx.t('assistantClose'));
    head.appendChild(headText); head.appendChild(closeBtn);
    panel.appendChild(head);
    var messages = h('div', 'assistant-messages');
    messages.setAttribute('aria-live', 'polite');
    panel.appendChild(messages);
    var chips = h('div', 'assistant-chips');
    panel.appendChild(chips);
    var form = h('form', 'assistant-form');
    var input = document.createElement('input');
    input.type = 'text'; input.autocomplete = 'off';
    input.placeholder = ctx.t('assistantPlaceholder');
    input.setAttribute('aria-label', ctx.t('assistantPlaceholder'));
    var send = h('button', 'btn btn-small', ctx.t('assistantSend'));
    send.type = 'submit';
    form.appendChild(input); form.appendChild(send);
    panel.appendChild(form);
    document.body.appendChild(btn);
    document.body.appendChild(panel);

    function scrollDown() { messages.scrollTop = messages.scrollHeight; }
    function addMessage(text, who, actions) {
      var wrap = h('div', 'assistant-msg is-' + who);
      wrap.appendChild(h('p', null, text));
      if (actions && actions.length) {
        var row = h('div', 'assistant-actions');
        actions.forEach(function (a) {
          var b = h('button', 'btn btn-small btn-ghost', a.label);
          b.type = 'button';
          b.addEventListener('click', function () {
            if (ctx.onAction) ctx.onAction(a);
            if (a.type !== 'calculate') close();
          });
          row.appendChild(b);
        });
        wrap.appendChild(row);
      }
      messages.appendChild(wrap);
      scrollDown();
    }
    function ask(q) {
      q = String(q || '').trim();
      if (!q) return;
      addMessage(q, 'user');
      var res = answer(q, ctx.data, ctx.lang());
      addMessage(res.text, 'bot', res.actions);
    }
    function renderChips() {
      chips.innerHTML = '';
      var lang = LABELS[ctx.lang()] ? ctx.lang() : 'fr';
      LABELS[lang].suggestions.forEach(function (sug) {
        var chip = h('button', 'assistant-chip', sug);
        chip.type = 'button';
        chip.addEventListener('click', function () { ask(sug); });
        chips.appendChild(chip);
      });
    }
    var greeted = false;
    function open() {
      panel.hidden = false;
      btn.classList.add('is-open');
      if (!greeted) { greeted = true; addMessage(ctx.t('assistantWelcome'), 'bot'); }
      renderChips();
      setTimeout(function () { input.focus(); }, 30);
    }
    function close() {
      panel.hidden = true;
      btn.classList.remove('is-open');
    }
    btn.addEventListener('click', function () { panel.hidden ? open() : close(); });
    closeBtn.addEventListener('click', close);
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      ask(input.value);
      input.value = '';
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !panel.hidden) close();
    });
    return {
      open: open, close: close, ask: ask,
      refresh: function () {
        fabLabel.textContent = ctx.t('assistantTitle');
        title.textContent = ctx.t('assistantTitle');
        subtitle.textContent = ctx.t('assistantSubtitle');
        input.placeholder = ctx.t('assistantPlaceholder');
        send.textContent = ctx.t('assistantSend');
        closeBtn.setAttribute('aria-label', ctx.t('assistantClose'));
        renderChips();
      }
    };
  }

  var api = { answer: answer, mount: mount, LABELS: LABELS, _norm: norm };
  global.SAT_ASSISTANT = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
