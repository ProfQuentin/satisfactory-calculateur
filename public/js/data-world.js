/* Satisfactory — monde: biomes (21, wiki World), zones de départ (4), collectibles
   (compteurs; positions exactes NON incluses — tableaux positions: [] prêts à remplir
   {x, y, ...}, notamment les 459 nœuds), bestiaire (24, wiki Creatures; Walker retiré
   du jeu, marqué removed), succès PC (44) et trophées PS5 (45 = 44 + platine;
   grades 33/8/3/1) : noms/descriptions FR et ES officiels du jeu (listes Steam
   FR/ES et trophées PS5 FR/ES, vérifiées le 26/12/2026), descriptions AR/SQ
   traduites (pas de localisation officielle AR/SQ : noms en anglais officiel),
   tiers 0-9, phases de l'ascenseur spatial (quantités wiki), patch 1.2 et DLC
   Core Values (aucune date/prix inventé: null quand non annoncé). */
var SAT_WORLD = { /* var (pas const) : rechargeable par le chargeur anti-mélange */
 "biomes": [
  {
   "id": "grass-fields",
   "name": {
    "fr": "Plaines herbeuses",
    "en": "Grass Fields",
    "es": "Praderas",
    "ar": "حقول عشبية",
    "sq": "Fusha me bar"
   },
   "startingArea": true
  },
  {
   "id": "rocky-desert",
   "name": {
    "fr": "Désert rocheux",
    "en": "Rocky Desert",
    "es": "Desierto rocoso",
    "ar": "صحراء صخرية",
    "sq": "Shkretëtirë shkëmbore"
   },
   "startingArea": true
  },
  {
   "id": "northern-forest",
   "name": {
    "fr": "Forêt du Nord",
    "en": "Northern Forest",
    "es": "Bosque del norte",
    "ar": "الغابة الشمالية",
    "sq": "Pylli Verior"
   },
   "startingArea": true
  },
  {
   "id": "dune-desert",
   "name": {
    "fr": "Désert de dunes",
    "en": "Dune Desert",
    "es": "Desierto de dunas",
    "ar": "صحراء الكثبان",
    "sq": "Shkretëtirë dunash"
   },
   "startingArea": true
  },
  {
   "id": "abyss-cliffs",
   "name": {
    "fr": "Falaises de l’abysse",
    "en": "Abyss Cliffs",
    "es": "Acantilados del abismo",
    "ar": "منحدرات الهاوية",
    "sq": "Shkëmbinj të humnerës"
   },
   "startingArea": false
  },
  {
   "id": "blue-crater",
   "name": {
    "fr": "Cratère bleu",
    "en": "Blue Crater",
    "es": "Cráter azul",
    "ar": "الحفرة الزرقاء",
    "sq": "Krateri Blu"
   },
   "startingArea": false
  },
  {
   "id": "crater-lakes",
   "name": {
    "fr": "Lacs de cratère",
    "en": "Crater Lakes",
    "es": "Lagos de cráter",
    "ar": "بحيرات الحفر",
    "sq": "Liqenet e kraterit"
   },
   "startingArea": false
  },
  {
   "id": "desert-canyons",
   "name": {
    "fr": "Canyons désertiques",
    "en": "Desert Canyons",
    "es": "Cañones del desierto",
    "ar": "أخاديد صحراوية",
    "sq": "Kanione shkretëtire"
   },
   "startingArea": false
  },
  {
   "id": "eastern-dune-forest",
   "name": {
    "fr": "Forêt de dunes orientale",
    "en": "Eastern Dune Forest",
    "es": "Bosque de dunas oriental",
    "ar": "غابة الكثبان الشرقية",
    "sq": "Pylli Lindor i Dunave"
   },
   "startingArea": false
  },
  {
   "id": "jungle-spires",
   "name": {
    "fr": "Flèches de la jungle",
    "en": "Jungle Spires",
    "es": "Agujas de la jungla",
    "ar": "أبراج الغابة",
    "sq": "Kullat e xhunglës"
   },
   "startingArea": false
  },
  {
   "id": "lake-forest",
   "name": {
    "fr": "Forêt du lac",
    "en": "Lake Forest",
    "es": "Bosque del lago",
    "ar": "غابة البحيرة",
    "sq": "Pylli i Liqenit"
   },
   "startingArea": false
  },
  {
   "id": "maze-canyons",
   "name": {
    "fr": "Canyons labyrinthe",
    "en": "Maze Canyons",
    "es": "Cañones laberinto",
    "ar": "أخاديد المتاهة",
    "sq": "Kanionet Labirint"
   },
   "startingArea": false
  },
  {
   "id": "red-bamboo-fields",
   "name": {
    "fr": "Champs de bambou rouge",
    "en": "Red Bamboo Fields",
    "es": "Campos de bambú rojo",
    "ar": "حقول الخيزران الأحمر",
    "sq": "Fushat e Bambusë së Kuqe"
   },
   "startingArea": false
  },
  {
   "id": "red-jungle",
   "name": {
    "fr": "Jungle rouge",
    "en": "Red Jungle",
    "es": "Jungla roja",
    "ar": "الغابة الحمراء",
    "sq": "Xhungla e Kuqe"
   },
   "startingArea": false
  },
  {
   "id": "snaketree-forest",
   "name": {
    "fr": "Forêt des arbres-serpents",
    "en": "Snaketree Forest",
    "es": "Bosque de árboles serpiente",
    "ar": "غابة أشجار الثعابين",
    "sq": "Pylli i Pemëve Gjarpër"
   },
   "startingArea": false
  },
  {
   "id": "southern-forest",
   "name": {
    "fr": "Forêt du Sud",
    "en": "Southern Forest",
    "es": "Bosque del sur",
    "ar": "الغابة الجنوبية",
    "sq": "Pylli Jugor"
   },
   "startingArea": false
  },
  {
   "id": "spire-coast",
   "name": {
    "fr": "Côte des flèches",
    "en": "Spire Coast",
    "es": "Costa de las agujas",
    "ar": "ساحل الأبراج",
    "sq": "Bregu i Kullave"
   },
   "startingArea": false
  },
  {
   "id": "swamp",
   "name": {
    "fr": "Marais",
    "en": "Swamp",
    "es": "Pantano",
    "ar": "المستنقع",
    "sq": "Këneta"
   },
   "startingArea": false
  },
  {
   "id": "titan-forest",
   "name": {
    "fr": "Forêt des titans",
    "en": "Titan Forest",
    "es": "Bosque de los titanes",
    "ar": "غابة العمالقة",
    "sq": "Pylli i Titanëve"
   },
   "startingArea": false
  },
  {
   "id": "western-beaches",
   "name": {
    "fr": "Plages occidentales",
    "en": "Western Beaches",
    "es": "Playas occidentales",
    "ar": "الشواطئ الغربية",
    "sq": "Plazhet Perëndimore"
   },
   "startingArea": false
  },
  {
   "id": "western-dune-forest",
   "name": {
    "fr": "Forêt de dunes occidentale",
    "en": "Western Dune Forest",
    "es": "Bosque de dunas occidental",
    "ar": "غابة الكثبان الغربية",
    "sq": "Pylli Perëndimor i Dunave"
   },
   "startingArea": false
  }
 ],
 "startingAreas": [
  {
   "id": "grass-fields",
   "name": {
    "fr": "Plaines herbeuses",
    "en": "Grass Fields",
    "es": "Praderas",
    "ar": "حقول عشبية",
    "sq": "Fusha me bar"
   },
   "difficulty": "beginner",
   "flatness": 5,
   "biomass": 3,
   "resources": 3,
   "diversity": 3
  },
  {
   "id": "rocky-desert",
   "name": {
    "fr": "Désert rocheux",
    "en": "Rocky Desert",
    "es": "Desierto rocoso",
    "ar": "صحراء صخرية",
    "sq": "Shkretëtirë shkëmbore"
   },
   "difficulty": "beginner",
   "flatness": 4,
   "biomass": 3,
   "resources": 3,
   "diversity": 4
  },
  {
   "id": "northern-forest",
   "name": {
    "fr": "Forêt du Nord",
    "en": "Northern Forest",
    "es": "Bosque del norte",
    "ar": "الغابة الشمالية",
    "sq": "Pylli Verior"
   },
   "difficulty": "experienced",
   "flatness": 1,
   "biomass": 5,
   "resources": 5,
   "diversity": 5
  },
  {
   "id": "dune-desert",
   "name": {
    "fr": "Désert de dunes",
    "en": "Dune Desert",
    "es": "Desierto de dunas",
    "ar": "صحراء الكثبان",
    "sq": "Shkretëtirë dunash"
   },
   "difficulty": "advanced",
   "flatness": 4,
   "biomass": 2,
   "resources": 5,
   "diversity": 2
  }
 ],
 "collectibles": [
  {
   "id": "somersloop",
   "name": {
    "fr": "Somersloop",
    "en": "Somersloop",
    "es": "Somersloop",
    "ar": "Somersloop",
    "sq": "Somersloop"
   },
   "icon": "somersloop.png",
   "count": 106,
   "positions": []
  },
  {
   "id": "mercer-sphere",
   "name": {
    "fr": "Sphère Mercer",
    "en": "Mercer Sphere",
    "es": "Esfera Mercer",
    "ar": "كرة ميرسر",
    "sq": "Sfera Mercer"
   },
   "icon": "mercer-sphere.png",
   "count": 298,
   "positions": []
  },
  {
   "id": "hard-drive",
   "name": {
    "fr": "Disque dur",
    "en": "Hard Drive",
    "es": "Disco duro",
    "ar": "قرص صلب",
    "sq": "Disk i fortë"
   },
   "icon": "hard-drive.png",
   "count": 118,
   "positions": []
  },
  {
   "id": "power-slug",
   "name": {
    "fr": "Limace électrique",
    "en": "Power Slug",
    "es": "Babosa de energía",
    "ar": "بزاقة الطاقة",
    "sq": "Kërmill energjie"
   },
   "icon": "power-slug.png",
   "count": 1242,
   "byColor": {
    "blue": 596,
    "yellow": 389,
    "purple": 257
   },
   "positions": []
  },
  {
   "id": "geyser",
   "name": {
    "fr": "Geyser",
    "en": "Geyser",
    "es": "Géiser",
    "ar": "سخان",
    "sq": "Gejzer"
   },
   "icon": "geyser.png",
   "count": 31,
   "positions": []
  },
  {
   "id": "resource-node",
   "name": {
    "fr": "Nœud de ressource",
    "en": "Resource Node",
    "es": "Nodo de recurso",
    "ar": "عقدة موارد",
    "sq": "Nyje burimi"
   },
   "icon": "resource-node.png",
   "count": 459,
   "positions": []
  }
 ],
 "resourceNodes": {
  "total": 459,
  "positions": [],
  "note": "Positions exactes non incluses: compteurs + structure prête (positions: [] à remplir {x,y,resource,purity})."
 },
 "creatures": [
  {
   "id": "lizard-doggo",
   "name": {
    "fr": "Chien-lézard",
    "en": "Lizard Doggo",
    "es": "Perro lagarto",
    "ar": "كلب سحلية",
    "sq": "Qen hardhuce"
   },
   "img": "img/creatures/lizard-doggo.jpg",
   "habitat": "everywhere",
   "loot": null,
   "danger": 0,
   "hp": 15
  },
  {
   "id": "non-flying-bird",
   "name": {
    "fr": "Oiseau non volant",
    "en": "Non Flying Bird",
    "es": "Ave no voladora",
    "ar": "طائر لا يطير",
    "sq": "Zog që nuk fluturon"
   },
   "img": "img/creatures/non-flying-bird.jpg",
   "habitat": "everywhere",
   "loot": null,
   "danger": 0,
   "hp": 10
  },
  {
   "id": "power-slug",
   "name": {
    "fr": "Limace électrique",
    "en": "Power Slug",
    "es": "Babosa de energía",
    "ar": "بزاقة الطاقة",
    "sq": "Kërmill energjie"
   },
   "img": "img/creatures/power-slug.jpg",
   "habitat": "everywhere",
   "loot": "power-slug",
   "danger": 0,
   "hp": null
  },
  {
   "id": "space-giraffe-tick-penguin-whale-thing",
   "name": {
    "fr": "Truc girafe-tique-pingouin-baleine spatial",
    "en": "Space Giraffe-Tick-Penguin-Whale Thing",
    "es": "Cosa jirafa-garrapata-pingüino-ballena espacial",
    "ar": "شيء زرافة-قراد-بطريق-حوت فضائي",
    "sq": "Gjëra gjirafë-rriqër-pinguin-balenë hapësinore"
   },
   "img": "img/creatures/space-giraffe-tick-penguin-whale-thing.jpg",
   "habitat": "everywhere",
   "loot": null,
   "danger": 0,
   "hp": 200
  },
  {
   "id": "giant-flying-manta",
   "name": {
    "fr": "Manta volante géante",
    "en": "Giant Flying Manta",
    "es": "Manta voladora gigante",
    "ar": "مانتا طائرة عملاقة",
    "sq": "Manta fluturuese gjigante"
   },
   "img": "img/creatures/giant-flying-manta.jpg",
   "habitat": "sky",
   "loot": null,
   "danger": 0,
   "hp": null
  },
  {
   "id": "beetle",
   "name": {
    "fr": "Scarabée",
    "en": "Beetle",
    "es": "Escarabajo",
    "ar": "خنفساء",
    "sq": "Brumbuj"
   },
   "img": "img/creatures/beetle.jpg",
   "habitat": "everywhere",
   "loot": null,
   "danger": 0,
   "hp": 100
  },
  {
   "id": "flying-bird",
   "name": {
    "fr": "Oiseau volant",
    "en": "Flying Bird",
    "es": "Ave voladora",
    "ar": "طائر طائر",
    "sq": "Zog fluturues"
   },
   "img": "img/creatures/flying-bird.jpg",
   "habitat": "sky",
   "loot": null,
   "danger": 0,
   "hp": null
  },
  {
   "id": "leaf-bug",
   "name": {
    "fr": "Insecte-feuille",
    "en": "Leaf Bug",
    "es": "Insecto hoja",
    "ar": "حشرة ورقة",
    "sq": "Insekt gjethesh"
   },
   "img": "img/creatures/leaf-bug.jpg",
   "habitat": "grass-fields",
   "loot": null,
   "danger": 0,
   "hp": null
  },
  {
   "id": "grass-sprite",
   "name": {
    "fr": "Lutin des herbes",
    "en": "Grass Sprite",
    "es": "Duende de la hierba",
    "ar": "جني العشب",
    "sq": "Sprit bari"
   },
   "img": "img/creatures/grass-sprite.jpg",
   "habitat": "grass-fields",
   "loot": null,
   "danger": 0,
   "hp": null
  },
  {
   "id": "cave-bat",
   "name": {
    "fr": "Chauve-souris des cavernes",
    "en": "Cave Bat",
    "es": "Murciélago de cueva",
    "ar": "خفاش كهف",
    "sq": "Lakuriq nate shpelle"
   },
   "img": "img/creatures/cave-bat.jpg",
   "habitat": "caves",
   "loot": null,
   "danger": 0,
   "hp": null
  },
  {
   "id": "fluffy-tailed-hog",
   "name": {
    "fr": "Sanglier à queue duveteuse",
    "en": "Fluffy-tailed Hog",
    "es": "Jabalí de cola esponjosa",
    "ar": "خنزير ذو ذيل منفوش",
    "sq": "Derr me bisht pushor"
   },
   "img": "img/creatures/fluffy-tailed-hog.jpg",
   "habitat": "everywhere",
   "loot": "alien-protein",
   "danger": 2,
   "hp": 20
  },
  {
   "id": "alpha-hog",
   "name": {
    "fr": "Sanglier alpha",
    "en": "Alpha Hog",
    "es": "Jabalí alfa",
    "ar": "خنزير ألفا",
    "sq": "Derr alfa"
   },
   "img": "img/creatures/alpha-hog.jpg",
   "habitat": "everywhere",
   "loot": "alien-protein",
   "danger": 3,
   "hp": 60
  },
  {
   "id": "cliff-hog",
   "name": {
    "fr": "Sanglier des falaises",
    "en": "Cliff Hog",
    "es": "Jabalí de acantilado",
    "ar": "خنزير المنحدرات",
    "sq": "Derr shkëmbi"
   },
   "img": "img/creatures/cliff-hog.jpg",
   "habitat": "cliffs",
   "loot": "alien-protein",
   "danger": 4,
   "hp": 100
  },
  {
   "id": "nuclear-hog",
   "name": {
    "fr": "Sanglier nucléaire",
    "en": "Nuclear Hog",
    "es": "Jabalí nuclear",
    "ar": "خنزير نووي",
    "sq": "Derr bërthamor"
   },
   "img": "img/creatures/nuclear-hog.jpg",
   "habitat": "uranium-areas",
   "loot": "alien-protein",
   "danger": 5,
   "hp": 150
  },
  {
   "id": "spitter",
   "name": {
    "fr": "Cracher",
    "en": "Spitter",
    "es": "Escupidor",
    "ar": "باصق",
    "sq": "Pështyrës"
   },
   "img": "img/creatures/spitter.jpg",
   "habitat": "everywhere",
   "loot": "alien-protein",
   "danger": 2,
   "hp": 25
  },
  {
   "id": "alpha-spitter",
   "name": {
    "fr": "Cracher alpha",
    "en": "Alpha Spitter",
    "es": "Escupidor alfa",
    "ar": "باصق ألفا",
    "sq": "Pështyrës alfa"
   },
   "img": "img/creatures/alpha-spitter.jpg",
   "habitat": "everywhere",
   "loot": "alien-protein",
   "danger": 4,
   "hp": 80
  },
  {
   "id": "baby-stinger",
   "name": {
    "fr": "Bébé piqueur",
    "en": "Baby Stinger",
    "es": "Aguijoneador bebé",
    "ar": "لادغ صغير",
    "sq": "Thumbues foshnjë"
   },
   "img": "img/creatures/baby-stinger.jpg",
   "habitat": "caves-jungle",
   "loot": "alien-protein",
   "danger": 2,
   "hp": 10
  },
  {
   "id": "alpha-stinger",
   "name": {
    "fr": "Piqueur alpha",
    "en": "Alpha Stinger",
    "es": "Aguijoneador alfa",
    "ar": "لادغ ألفا",
    "sq": "Thumbues alfa"
   },
   "img": "img/creatures/alpha-stinger.jpg",
   "habitat": "caves-jungle",
   "loot": "alien-protein",
   "danger": 4,
   "hp": 50
  },
  {
   "id": "elite-gas-stinger",
   "name": {
    "fr": "Piqueur à gaz d’élite",
    "en": "Elite Gas Stinger",
    "es": "Aguijoneador de gas de élite",
    "ar": "لادغ غاز نخبة",
    "sq": "Thumbues gazi elitë"
   },
   "img": "img/creatures/elite-gas-stinger.jpg",
   "habitat": "swamp-caves",
   "loot": "alien-protein",
   "danger": 5,
   "hp": 100
  },
  {
   "id": "flying-crab-hatcher",
   "name": {
    "fr": "Écloseur de crabes volants",
    "en": "Flying Crab Hatcher",
    "es": "Incubadora de cangrejos voladores",
    "ar": "حاضنة سرطان طائر",
    "sq": "Çelës gaforresh fluturuese"
   },
   "img": "img/creatures/flying-crab-hatcher.jpg",
   "habitat": "everywhere",
   "loot": "alien-protein",
   "danger": 2,
   "hp": 20
  },
  {
   "id": "elite-flying-crab-hatcher",
   "name": {
    "fr": "Écloseur de crabes volants d’élite",
    "en": "Elite Flying Crab Hatcher",
    "es": "Incubadora élite de cangrejos voladores",
    "ar": "حاضنة سرطان طائر نخبة",
    "sq": "Çelës elitë gaforresh fluturuese"
   },
   "img": "img/creatures/elite-flying-crab-hatcher.jpg",
   "habitat": "everywhere",
   "loot": "alien-protein",
   "danger": 3,
   "hp": 40
  },
  {
   "id": "flying-crab",
   "name": {
    "fr": "Crabe volant",
    "en": "Flying Crab",
    "es": "Cangrejo volador",
    "ar": "سرطان طائر",
    "sq": "Gaforre fluturuese"
   },
   "img": "img/creatures/flying-crab.jpg",
   "habitat": "near-hatcher",
   "loot": null,
   "danger": 1,
   "hp": 1
  },
  {
   "id": "spore-flower",
   "name": {
    "fr": "Fleur à spores",
    "en": "Spore Flower",
    "es": "Flor de esporas",
    "ar": "زهرة أبواغ",
    "sq": "Lule spore"
   },
   "img": "img/creatures/spore-flower.jpg",
   "habitat": "everywhere",
   "loot": null,
   "danger": 2,
   "hp": null
  },
  {
   "id": "walker",
   "name": {
    "fr": "Marcheur",
    "en": "Walker",
    "es": "Caminante",
    "ar": "الماشي",
    "sq": "Ecgësi"
   },
   "img": "img/creatures/walker.jpg",
   "habitat": "abyss-cliffs",
   "loot": null,
   "danger": 3,
   "hp": 100,
   "removed": true
  }
 ],
 "achievements": {
  "pc": [
   {
    "id": "build_foundations",
    "name": {
     "en": "A Concrete Example",
     "fr": "Une base solide",
     "es": "Un buen cono-cimiento"
    },
    "description": {
     "en": "Build 5000 Foundations.",
     "fr": "Construisez 5 000 fondations.",
     "es": "Construye 5000 cimientos.",
     "ar": "ابنِ 5000 أساس.",
     "sq": "Ndërtoni 5000 themele."
    },
    "hidden": false
   },
   {
    "id": "built_space_elevator",
    "name": {
     "en": "Commencing Project Assembly",
     "fr": "Début du Projet Assemblage",
     "es": "Comenzando el Proyecto Montaje"
    },
    "description": {
     "en": "Build the Space Elevator.",
     "fr": "Construisez l'ascenseur orbital.",
     "es": "Construye el ascensor espacial.",
     "ar": "ابنِ المصعد الفضائي.",
     "sq": "Ndërtoni ashensorin hapësinor."
    },
    "hidden": false
   },
   {
    "id": "built_manufacturers",
    "name": {
     "en": "Bigger. Better. FICSIT.",
     "fr": "Plus grand. Plus fort. FICSIT.",
     "es": "Más grande. Mejor. FICSIT."
    },
    "description": {
     "en": "Build your first Manufacturer.",
     "fr": "Construisez votre première façonneuse.",
     "es": "Construye tu primer productor.",
     "ar": "ابنِ أول مصنّعة لديك.",
     "sq": "Ndërtoni prodhuesin tuaj të parë."
    },
    "hidden": false
   },
   {
    "id": "complete_all_research_trees",
    "name": {
     "en": "...Satisfactory brought it back",
     "fr": "... mais pas dans Satisfactory",
     "es": "¿Satisfecho o Satisfactory?"
    },
    "description": {
     "en": "Complete all MAM research trees.",
     "fr": "Terminez tous les arbres de recherche de la M.A.M.",
     "es": "Completa todos los árboles de investigación de la MAM.",
     "ar": "أكمل جميع أشجار أبحاث MAM.",
     "sq": "Përfundoni të gjitha pemët e kërkimit të MAM-it."
    },
    "hidden": false
   },
   {
    "id": "complete_first_research_tree",
    "name": {
     "en": "Curiosity killed the cat...",
     "fr": "La curiosité est un vilain défaut…",
     "es": "La curiosidad mató al gato…"
    },
    "description": {
     "en": "Complete a MAM research tree.",
     "fr": "Terminez un arbre de recherche de la M.A.M.",
     "es": "Completa un árbol de investigación de la MAM.",
     "ar": "أكمل شجرة أبحاث في MAM.",
     "sq": "Përfundoni një pemë kërkimi të MAM-it."
    },
    "hidden": false
   },
   {
    "id": "complete_gamephase1",
    "name": {
     "en": "Mediocre pioneering",
     "fr": "Pionnière médiocre",
     "es": "Pionerismo mediocre"
    },
    "description": {
     "en": "Complete Phase 1 of the Space Elevator.",
     "fr": "Terminez la phase 1 de l'ascenseur orbital.",
     "es": "Completa la fase 1 del ascensor espacial.",
     "ar": "أكمل المرحلة 1 من المصعد الفضائي.",
     "sq": "Përfundoni fazën 1 të ashensorit hapësinor."
    },
    "hidden": false
   },
   {
    "id": "complete_gamephase2",
    "name": {
     "en": "Adequate pioneering",
     "fr": "Pionnière adéquate",
     "es": "Pionerismo adecuado"
    },
    "description": {
     "en": "Complete Phase 2 of the Space Elevator.",
     "fr": "Terminez la phase 2 de l'ascenseur orbital.",
     "es": "Completa la fase 2 del ascensor espacial.",
     "ar": "أكمل المرحلة 2 من المصعد الفضائي.",
     "sq": "Përfundoni fazën 2 të ashensorit hapësinor."
    },
    "hidden": false
   },
   {
    "id": "complete_gamephase3",
    "name": {
     "en": "Pretty good pioneering",
     "fr": "Pionnière plutôt habile",
     "es": "Pionerismo bastante bueno"
    },
    "description": {
     "en": "Complete Phase 3 of the Space Elevator.",
     "fr": "Terminez la phase 3 de l'ascenseur orbital.",
     "es": "Completa la fase 3 del ascensor espacial.",
     "ar": "أكمل المرحلة 3 من المصعد الفضائي.",
     "sq": "Përfundoni fazën 3 të ashensorit hapësinor."
    },
    "hidden": false
   },
   {
    "id": "complete_gamephase4",
    "name": {
     "en": "Efficient pioneering",
     "fr": "Pionnière efficace",
     "es": "Pionerismo eficiente"
    },
    "description": {
     "en": "Complete Phase 4 of the Space Elevator.",
     "fr": "Terminez la phase 4 de l'ascenseur orbital.",
     "es": "Completa la fase 4 del ascensor espacial.",
     "ar": "أكمل المرحلة 4 من المصعد الفضائي.",
     "sq": "Përfundoni fazën 4 të ashensorit hapësinor."
    },
    "hidden": false
   },
   {
    "id": "complete_gamephase5",
    "name": {
     "en": "Saved the Day, probably",
     "fr": "Sauver la mise, peut-être",
     "es": "Trajo esperanza, probablemente"
    },
    "description": {
     "en": "Complete Phase 5 of the Space Elevator and finish the game.",
     "fr": "Terminez la phase 5 de l'ascenseur orbital pour terminer le jeu.",
     "es": "Completa la fase 5 del ascensor espacial y termina el juego.",
     "ar": "أكمل المرحلة 5 من المصعد الفضائي وأنهِ اللعبة.",
     "sq": "Përfundoni fazën 5 të ashensorit hapësinor dhe përfundoni lojën."
    },
    "hidden": false
   },
   {
    "id": "complete_onboarding",
    "name": {
     "en": "Do you want a medal?",
     "fr": "Vous voulez une médaille ?",
     "es": "¿Quieres una medallita?"
    },
    "description": {
     "en": "Complete the Onboarding process.",
     "fr": "Terminez le processus d'intégration.",
     "es": "Completa el proceso de integración.",
     "ar": "أكمل عملية التعريف.",
     "sq": "Përfundoni procesin e integrimit."
    },
    "hidden": false
   },
   {
    "id": "drink_coffee",
    "name": {
     "en": "Are you sure that's coffee?",
     "fr": "C'est bien du café ?",
     "es": "¿Seguro que es café?"
    },
    "description": {
     "en": "Drink Coffee.",
     "fr": "Buvez un café.",
     "es": "Bebe café.",
     "ar": "اشرب قهوة.",
     "sq": "Pini kafe."
    },
    "hidden": true
   },
   {
    "id": "entered_cyberwagon",
    "name": {
     "en": "No refunds",
     "fr": "Ni repris, ni échangé",
     "es": "Sin reembolsos"
    },
    "description": {
     "en": "Drive the Cyber Wagon.",
     "fr": "Conduisez le cyberwagon.",
     "es": "Conduce el cibercoche.",
     "ar": "قُد العربة السيبرانية.",
     "sq": "Drejtoni Cyber Wagon-in."
    },
    "hidden": true
   },
   {
    "id": "floor_is_lava",
    "name": {
     "en": "The floor is lava",
     "fr": "Chat perché",
     "es": "El suelo es lava"
    },
    "description": {
     "en": "Avoid touching the ground for 30 minutes.",
     "fr": "Évitez de toucher le sol pendant 30 minutes.",
     "es": "Evita tocar el suelo durante 30 minutos.",
     "ar": "تجنّب لمس الأرض لمدة 30 دقيقة.",
     "sq": "Shmangni prekjen e tokës për 30 minuta."
    },
    "hidden": false
   },
   {
    "id": "fuse_reset",
    "name": {
     "en": "New fear unlocked",
     "fr": "Nouvelle peur débloquée",
     "es": "Nuevo miedo desbloqueado"
    },
    "description": {
     "en": "Fix blown fuse.",
     "fr": "Réparez un fusible grillé.",
     "es": "Repara el fusible fundido.",
     "ar": "أصلح منصهرًا محترقًا.",
     "sq": "Rregulloni një siguresë të djegur."
    },
    "hidden": false
   },
   {
    "id": "gathered_all_slug_types",
    "name": {
     "en": "Caught them all",
     "fr": "Attrapez-les toutes",
     "es": "Me he hecho con todas"
    },
    "description": {
     "en": "Gather all three Power Slug types.",
     "fr": "Récupérez les trois types d'électrolimace.",
     "es": "Reúne los tres tipos de electrobabosa.",
     "ar": "اجمع الأنواع الثلاثة من بزاقات الطاقة.",
     "sq": "Mblidhni të tre llojet e kërmijve të energjisë."
    },
    "hidden": false
   },
   {
    "id": "gathered_harddrives",
    "name": {
     "en": "Data driven",
     "fr": "Gestion des données",
     "es": "Disco durísimo"
    },
    "description": {
     "en": "Gather 100 Hard Drives from Crash Sites.",
     "fr": "Récupérez 100 disques durs sur des sites de crash.",
     "es": "Reúne 100 discos duros de zonas de accidente.",
     "ar": "اجمع 100 قرص صلب من مواقع التحطم.",
     "sq": "Mblidhni 100 disqe të fortë nga vendet e rrëzimit."
    },
    "hidden": false
   },
   {
    "id": "jumped_on_space_giraffe",
    "name": {
     "en": "Wheeeee!",
     "fr": "Wouhou !",
     "es": "¡Ueeee!"
    },
    "description": {
     "en": "Bounce on a Space Giraffe Tick Penguin Thing.",
     "fr": "Rebondissez sur un machin girafo-penguino-tiquesque de l'espace.",
     "es": "Rebota en una especie de pingüino garrapata jirafa espacial.",
     "ar": "اقفز على كائن الزرافة-البطريق-القراد الفضائي.",
     "sq": "Kërceni mbi një krijesë hapësinore gjirafë-pinguin-rriqër."
    },
    "hidden": false
   },
   {
    "id": "knocked_creature_with_vehicle",
    "name": {
     "en": "Establish dominance",
     "fr": "C'est qui le patron ?",
     "es": "Aquí mando yo"
    },
    "description": {
     "en": "Hit a creature with a vehicle.",
     "fr": "Renversez une créature avec un véhicule.",
     "es": "Golpea a una criatura con un vehículo.",
     "ar": "اصدم مخلوقًا بمركبة.",
     "sq": "Godisni një krijesë me një automjet."
    },
    "hidden": false
   },
   {
    "id": "built_conveyor_belt",
    "name": {
     "en": "Spaghetti master",
     "fr": "Spécialiste des spaghetti",
     "es": "Maestro espagueti"
    },
    "description": {
     "en": "Build 5 km of Conveyor Belts.",
     "fr": "Construisez 5 km de convoyeurs.",
     "es": "Construye 5 km de cintas transportadoras.",
     "ar": "ابنِ 5 كم من أحزمة النقل.",
     "sq": "Ndërtoni 5 km rripa transportues."
    },
    "hidden": false
   },
   {
    "id": "pipeline_placed",
    "name": {
     "en": "Pipe dream",
     "fr": "Sacré tuyau",
     "es": "Tuberías por un tubo"
    },
    "description": {
     "en": "Build 5 km of Pipelines.",
     "fr": "Construisez 5 km de pipelines.",
     "es": "Construye 5 km de tuberías.",
     "ar": "ابنِ 5 كم من خطوط الأنابيب.",
     "sq": "Ndërtoni 5 km tubacione."
    },
    "hidden": false
   },
   {
    "id": "railway_placed",
    "name": {
     "en": "Railroad tycoon",
     "fr": "Magnat du rail",
     "es": "Magnate del ferrocarril"
    },
    "description": {
     "en": "Build 5 km of Railway.",
     "fr": "Construisez 5 km de voies ferrées.",
     "es": "Construye 5 km de ferrocarril.",
     "ar": "ابنِ 5 كم من السكك الحديدية.",
     "sq": "Ndërtoni 5 km hekurudhë."
    },
    "hidden": false
   },
   {
    "id": "picked_up_boomtape",
    "name": {
     "en": "Thank you for the music",
     "fr": "Merci pour la musique",
     "es": "Gracias por la música"
    },
    "description": {
     "en": "Find and gather a Boombox tape in the world.",
     "fr": "Trouvez et récupérez une cassette de boombox dans le monde.",
     "es": "Encuentra y recoge una cinta del radiocasete en el mundo.",
     "ar": "اعثر على شريط بوم بوكس واجمعه في العالم.",
     "sq": "Gjeni dhe mblidhni një kasetë boombox në botë."
    },
    "hidden": false
   },
   {
    "id": "num_player_knocked_over",
    "name": {
     "en": "Look both ways next time",
     "fr": "Regardez des deux côtés",
     "es": "Mira a ambos lados la próxima vez"
    },
    "description": {
     "en": "Get knocked over by a vehicle.",
     "fr": "Faites-vous renverser par un véhicule.",
     "es": "Sé atropellado por un vehículo.",
     "ar": "دع مركبة تصدمك.",
     "sq": "Lëreni një automjet t’ju përplasë."
    },
    "hidden": false
   },
   {
    "id": "petted_manta",
    "name": {
     "en": "Wait, you can pet it?",
     "fr": "On peut la caresser ?!",
     "es": "Espera, ¿puedes acariciarla?"
    },
    "description": {
     "en": "Pet the flying Manta.",
     "fr": "Caressez la raie volante.",
     "es": "Acaricia a la manta voladora.",
     "ar": "ربّت على الشفنين الطائر.",
     "sq": "Përkëdhelni mantën fluturuese."
    },
    "hidden": true
   },
   {
    "id": "picked_up_consumables",
    "name": {
     "en": "Varied diet",
     "fr": "Régime varié",
     "es": "Dieta variada"
    },
    "description": {
     "en": "Gather all three types of edible flora.",
     "fr": "Récoltez les trois types de flore comestible.",
     "es": "Reúne los tres tipos de flora comestible.",
     "ar": "اجمع الأنواع الثلاثة من النباتات الصالحة للأكل.",
     "sq": "Mblidhni të tre llojet e florës së ngrënshme."
    },
    "hidden": false
   },
   {
    "id": "picked_up_first_mercer",
    "name": {
     "en": "I'm sure these play a Critical Role",
     "fr": "Un rôle critique",
     "es": "Seguro que es superimportante"
    },
    "description": {
     "en": "Gather a Mercer Sphere.",
     "fr": "Récoltez une sphère de Mercer.",
     "es": "Consigue una esfera de Mercer.",
     "ar": "اجمع كرة ميرسر.",
     "sq": "Mblidhni një sferë Mercer."
    },
    "hidden": false
   },
   {
    "id": "picked_up_first_somersloop",
    "name": {
     "en": "Oddly familiar",
     "fr": "Étrangement familier",
     "es": "Extrañamente familiar"
    },
    "description": {
     "en": "Gather a Somersloop.",
     "fr": "Récoltez un Somersloop.",
     "es": "Consigue un Somertoc.",
     "ar": "اجمع سومرسلوب.",
     "sq": "Mblidhni një Somersloop."
    },
    "hidden": false
   },
   {
    "id": "picked_up_x_mercer",
    "name": {
     "en": "Consume",
     "fr": "Consommez",
     "es": "Consume"
    },
    "description": {
     "en": "Gather 150 Mercer Spheres.",
     "fr": "Récoltez 150 sphères de Mercer.",
     "es": "Consigue 150 esferas de Mercer.",
     "ar": "اجمع 150 كرة ميرسر.",
     "sq": "Mblidhni 150 sfera Mercer."
    },
    "hidden": false
   },
   {
    "id": "picked_up_x_somersloop",
    "name": {
     "en": "My skin feels itchy all of a sudden...",
     "fr": "Ma peau me démange…",
     "es": "Me pica la piel de repente…"
    },
    "description": {
     "en": "Gather 50 Somersloops.",
     "fr": "Récoltez 50 Somersloops.",
     "es": "Consigue 50 Somertocs.",
     "ar": "اجمع 50 سومرسلوب.",
     "sq": "Mblidhni 50 Somersloop."
    },
    "hidden": false
   },
   {
    "id": "placed_portable_miner",
    "name": {
     "en": "Rock and stone!",
     "fr": "Rock and stone !",
     "es": "¡Roca y piedra!"
    },
    "description": {
     "en": "Place down a Portable Miner.",
     "fr": "Placez une foreuse portable.",
     "es": "Coloca un taladro portátil.",
     "ar": "ضع منقّبًا محمولًا.",
     "sq": "Vendosni një minator portativ."
    },
    "hidden": false
   },
   {
    "id": "printed_coupon",
    "name": {
     "en": "Now where to spend it...",
     "fr": "Où le dépenser ?",
     "es": "A ver dónde lo gasto…"
    },
    "description": {
     "en": "Print out your first Coupon.",
     "fr": "Imprimez votre premier bon.",
     "es": "Imprime tu primer cupón.",
     "ar": "اطبع أول قسيمة لك.",
     "sq": "Printoni kuponin tuaj të parë."
    },
    "hidden": false
   },
   {
    "id": "purchased_nut",
    "name": {
     "en": "Do you need that?",
     "fr": "Vous en avez besoin ?",
     "es": "¿Necesitas eso?"
    },
    "description": {
     "en": "Buy the Golden Nut Statue from the AWESOME Shop.",
     "fr": "Construisez la statue de noix d'or de la boutique A.W.E.S.O.M.E.",
     "es": "Compra la estatua de la nuez de oro en la Tienda FLIPANTE.",
     "ar": "اشترِ تمثال الجوزة الذهبية من متجر AWESOME.",
     "sq": "Blini statujën e arrës së artë nga dyqani AWESOME."
    },
    "hidden": false
   },
   {
    "id": "reached_highest_peak",
    "name": {
     "en": "Peak gameplay",
     "fr": "À pic",
     "es": "Jugabilidad a tope"
    },
    "description": {
     "en": "Reach the highest cliff in the world.",
     "fr": "Atteignez la plus haute falaise dans le monde.",
     "es": "Llega al acantilado más alto del mundo.",
     "ar": "اصل إلى أعلى منحدر في العالم.",
     "sq": "Arrini shkëmbin më të lartë në botë."
    },
    "hidden": false
   },
   {
    "id": "setup_train_schedule",
    "name": {
     "en": "All aboard!",
     "fr": "Tout le monde à bord !",
     "es": "¡Todos a bordo!"
    },
    "description": {
     "en": "Set up a train schedule.",
     "fr": "Établissez un itinéraire de train.",
     "es": "Establece un horario de tren.",
     "ar": "أنشئ جدول قطار.",
     "sq": "Vendosni një orar treni."
    },
    "hidden": false
   },
   {
    "id": "survived_fall_1hp",
    "name": {
     "en": "That was a close one",
     "fr": "Il s'en est fallu d'un cheveu",
     "es": "Por los pelos"
    },
    "description": {
     "en": "Survive a fall on 1 health point.",
     "fr": "Survivez à une chute avec 1 point de vie.",
     "es": "Sobrevive a una caída con 1 punto de vida.",
     "ar": "انجُ من سقوط بنقطة صحة واحدة.",
     "sq": "Mbijetoni një rënie me 1 pikë shëndeti."
    },
    "hidden": true
   },
   {
    "id": "tamed_lizard_doggo",
    "name": {
     "en": "Pioneer's best friend",
     "fr": "Le meilleur ami du pionnier",
     "es": "El mejor amigo del pionero"
    },
    "description": {
     "en": "Tame a Lizard Doggo.",
     "fr": "Apprivoisez un lézard doggo.",
     "es": "Adiestra a un can lagarto.",
     "ar": "روّض كلبًا سحلية.",
     "sq": "Zbutni një qen hardhucë."
    },
    "hidden": false
   },
   {
    "id": "too_fast",
    "name": {
     "en": "Too fast, Too factory",
     "fr": "Fast & Factory",
     "es": "Fast & Factory"
    },
    "description": {
     "en": "Move faster than 140 km/h.",
     "fr": "Déplacez-vous à plus de 140 km/h.",
     "es": "Muévete a más de 140 km/h.",
     "ar": "تحرّك بسرعة تزيد عن 140 كم/ساعة.",
     "sq": "Lëvizni më shpejt se 140 km/h."
    },
    "hidden": false
   },
   {
    "id": "unlock_first_alt_recipe",
    "name": {
     "en": "Master Chef",
     "fr": "Master Chef",
     "es": "Maestro de cocina"
    },
    "description": {
     "en": "Unlock your first alternate recipe.",
     "fr": "Débloquez votre première formule alternative.",
     "es": "Desbloquea tu primera receta alternativa.",
     "ar": "افتح أول وصفة بديلة لديك.",
     "sq": "Zhbloko recetën tuaj të parë alternative."
    },
    "hidden": false
   },
   {
    "id": "picked_up_slug",
    "name": {
     "en": "Yoink!",
     "fr": "Hop !",
     "es": "¡Zap!"
    },
    "description": {
     "en": "Gather a Power Slug.",
     "fr": "Récupérez une électrolimace.",
     "es": "Consigue una electrobabosa.",
     "ar": "اجمع بزاقة طاقة.",
     "sq": "Mblidhni një kërmill energjie."
    },
    "hidden": false
   },
   {
    "id": "reach_max_world_height",
    "name": {
     "en": "What a thrill",
     "fr": "Quelle émotion !",
     "es": "Qué emoción"
    },
    "description": {
     "en": "Reach the maximum world height.",
     "fr": "Atteignez la hauteur maximale du monde.",
     "es": "Alcanza la altura máxima del mundo.",
     "ar": "اصل إلى أقصى ارتفاع في العالم.",
     "sq": "Arrini lartësinë maksimale të botës."
    },
    "hidden": false
   },
   {
    "id": "unlock_all_milestones",
    "name": {
     "en": "Efficiency first",
     "fr": "Tout pour l'efficacité",
     "es": "La eficiencia primero"
    },
    "description": {
     "en": "Unlock all Milestones.",
     "fr": "Débloquez toutes les étapes.",
     "es": "Desbloquea todos los hitos.",
     "ar": "افتح جميع المراحل.",
     "sq": "Zhbloko të gjitha etapat."
    },
    "hidden": false
   },
   {
    "id": "destroy_foliage",
    "name": {
     "en": "Heal this, nature!",
     "fr": "Prends ça, la nature !",
     "es": "¡Cura esto, naturaleza!"
    },
    "description": {
     "en": "Destroy 1000 foliage.",
     "fr": "Détruisez 1 000 éléments de végétation.",
     "es": "Destruye 1000 elementos de vegetación.",
     "ar": "دمّر 1000 عنصر من النباتات.",
     "sq": "Shkatërroni 1000 elemente bimësie."
    },
    "hidden": false
   },
   {
    "id": "visit_starting_biomes",
    "name": {
     "en": "Let's see what's out there",
     "fr": "Voyons ce qui nous attend",
     "es": "A ver qué hay ahí fuera"
    },
    "description": {
     "en": "Visit each starting area biome once.",
     "fr": "Visitez chaque biome de zone de départ une fois.",
     "es": "Visita cada bioma del área de inicio una vez.",
     "ar": "زر كل منطقة حيوية في مناطق البداية مرة واحدة.",
     "sq": "Vizitoni çdo biom të zonës fillestare një herë."
    },
    "hidden": false
   }
  ],
  "ps5": [
   {
    "id": "satisfactory-performance",
    "name": {
     "en": "Satisfactory performance",
     "fr": "Performance remarquable",
     "es": "Rendimiento satisfactorio"
    },
    "description": {
     "en": "Obtain all other trophies.",
     "fr": "Obtenez tous les autres trophées.",
     "es": "Obtén todos los demás trofeos.",
     "ar": "احصل على جميع الجوائز الأخرى.",
     "sq": "Merrni të gjithë trofetë e tjerë."
    },
    "grade": "platinum",
    "hidden": true
   },
   {
    "id": "build_foundations",
    "name": {
     "en": "A Concrete Example",
     "fr": "Une base solide",
     "es": "Un buen cono-cimiento"
    },
    "description": {
     "en": "Build 5000 Foundations.",
     "fr": "Construisez 5 000 fondations.",
     "es": "Construye 5000 cimientos.",
     "ar": "ابنِ 5000 أساس.",
     "sq": "Ndërtoni 5000 themele."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "built_space_elevator",
    "name": {
     "en": "Commencing Project Assembly",
     "fr": "Début du Projet Assemblage",
     "es": "Comenzando el Proyecto Montaje"
    },
    "description": {
     "en": "Build the Space Elevator.",
     "fr": "Construisez l'ascenseur orbital.",
     "es": "Construye el ascensor espacial.",
     "ar": "ابنِ المصعد الفضائي.",
     "sq": "Ndërtoni ashensorin hapësinor."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "built_manufacturers",
    "name": {
     "en": "Bigger. Better. FICSIT.",
     "fr": "Plus grand. Plus fort. FICSIT.",
     "es": "Más grande. Mejor. FICSIT."
    },
    "description": {
     "en": "Build your first Manufacturer.",
     "fr": "Construisez votre première façonneuse.",
     "es": "Construye tu primer productor.",
     "ar": "ابنِ أول مصنّعة لديك.",
     "sq": "Ndërtoni prodhuesin tuaj të parë."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "complete_all_research_trees",
    "name": {
     "en": "...Satisfactory brought it back",
     "fr": "... mais pas dans Satisfactory",
     "es": "¿Satisfecho o Satisfactory?"
    },
    "description": {
     "en": "Complete all MAM research trees.",
     "fr": "Terminez tous les arbres de recherche de la M.A.M.",
     "es": "Completa todos los árboles de investigación de la MAM.",
     "ar": "أكمل جميع أشجار أبحاث MAM.",
     "sq": "Përfundoni të gjitha pemët e kërkimit të MAM-it."
    },
    "hidden": false,
    "grade": "silver"
   },
   {
    "id": "complete_first_research_tree",
    "name": {
     "en": "Curiosity killed the cat...",
     "fr": "La curiosité est un vilain défaut…",
     "es": "La curiosidad mató al gato…"
    },
    "description": {
     "en": "Complete a MAM research tree.",
     "fr": "Terminez un arbre de recherche de la M.A.M.",
     "es": "Completa un árbol de investigación de la MAM.",
     "ar": "أكمل شجرة أبحاث في MAM.",
     "sq": "Përfundoni një pemë kërkimi të MAM-it."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "complete_gamephase1",
    "name": {
     "en": "Mediocre pioneering",
     "fr": "Pionnière médiocre",
     "es": "Pionerismo mediocre"
    },
    "description": {
     "en": "Complete Phase 1 of the Space Elevator.",
     "fr": "Terminez la phase 1 de l'ascenseur orbital.",
     "es": "Completa la fase 1 del ascensor espacial.",
     "ar": "أكمل المرحلة 1 من المصعد الفضائي.",
     "sq": "Përfundoni fazën 1 të ashensorit hapësinor."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "complete_gamephase2",
    "name": {
     "en": "Adequate pioneering",
     "fr": "Pionnière adéquate",
     "es": "Pionerismo adecuado"
    },
    "description": {
     "en": "Complete Phase 2 of the Space Elevator.",
     "fr": "Terminez la phase 2 de l'ascenseur orbital.",
     "es": "Completa la fase 2 del ascensor espacial.",
     "ar": "أكمل المرحلة 2 من المصعد الفضائي.",
     "sq": "Përfundoni fazën 2 të ashensorit hapësinor."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "complete_gamephase3",
    "name": {
     "en": "Pretty good pioneering",
     "fr": "Pionnière plutôt habile",
     "es": "Pionerismo bastante bueno"
    },
    "description": {
     "en": "Complete Phase 3 of the Space Elevator.",
     "fr": "Terminez la phase 3 de l'ascenseur orbital.",
     "es": "Completa la fase 3 del ascensor espacial.",
     "ar": "أكمل المرحلة 3 من المصعد الفضائي.",
     "sq": "Përfundoni fazën 3 të ashensorit hapësinor."
    },
    "hidden": false,
    "grade": "silver"
   },
   {
    "id": "complete_gamephase4",
    "name": {
     "en": "Efficient pioneering",
     "fr": "Pionnière efficace",
     "es": "Pionerismo eficiente"
    },
    "description": {
     "en": "Complete Phase 4 of the Space Elevator.",
     "fr": "Terminez la phase 4 de l'ascenseur orbital.",
     "es": "Completa la fase 4 del ascensor espacial.",
     "ar": "أكمل المرحلة 4 من المصعد الفضائي.",
     "sq": "Përfundoni fazën 4 të ashensorit hapësinor."
    },
    "hidden": false,
    "grade": "gold"
   },
   {
    "id": "complete_gamephase5",
    "name": {
     "en": "Saved the Day, probably",
     "fr": "Sauver la mise, peut-être",
     "es": "Trajo esperanza, probablemente"
    },
    "description": {
     "en": "Complete Phase 5 of the Space Elevator and finish the game.",
     "fr": "Terminez la phase 5 de l'ascenseur orbital pour terminer le jeu.",
     "es": "Completa la fase 5 del ascensor espacial y termina el juego.",
     "ar": "أكمل المرحلة 5 من المصعد الفضائي وأنهِ اللعبة.",
     "sq": "Përfundoni fazën 5 të ashensorit hapësinor dhe përfundoni lojën."
    },
    "hidden": false,
    "grade": "gold"
   },
   {
    "id": "complete_onboarding",
    "name": {
     "en": "Do you want a medal?",
     "fr": "Vous voulez une médaille ?",
     "es": "¿Quieres una medallita?"
    },
    "description": {
     "en": "Complete the Onboarding process.",
     "fr": "Terminez le processus d'intégration.",
     "es": "Completa el proceso de integración.",
     "ar": "أكمل عملية التعريف.",
     "sq": "Përfundoni procesin e integrimit."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "drink_coffee",
    "name": {
     "en": "Are you sure that's coffee?",
     "fr": "C'est bien du café ?",
     "es": "¿Seguro que es café?"
    },
    "description": {
     "en": "Drink Coffee.",
     "fr": "Buvez un café.",
     "es": "Bebe café.",
     "ar": "اشرب قهوة.",
     "sq": "Pini kafe."
    },
    "hidden": true,
    "grade": "bronze"
   },
   {
    "id": "entered_cyberwagon",
    "name": {
     "en": "No refunds",
     "fr": "Ni repris, ni échangé",
     "es": "Sin reembolsos"
    },
    "description": {
     "en": "Drive the Cyber Wagon.",
     "fr": "Conduisez le cyberwagon.",
     "es": "Conduce el cibercoche.",
     "ar": "قُد العربة السيبرانية.",
     "sq": "Drejtoni Cyber Wagon-in."
    },
    "hidden": true,
    "grade": "silver"
   },
   {
    "id": "floor_is_lava",
    "name": {
     "en": "The floor is lava",
     "fr": "Chat perché",
     "es": "El suelo es lava"
    },
    "description": {
     "en": "Avoid touching the ground for 30 minutes.",
     "fr": "Évitez de toucher le sol pendant 30 minutes.",
     "es": "Evita tocar el suelo durante 30 minutos.",
     "ar": "تجنّب لمس الأرض لمدة 30 دقيقة.",
     "sq": "Shmangni prekjen e tokës për 30 minuta."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "fuse_reset",
    "name": {
     "en": "New fear unlocked",
     "fr": "Nouvelle peur débloquée",
     "es": "Nuevo miedo desbloqueado"
    },
    "description": {
     "en": "Fix blown fuse.",
     "fr": "Réparez un fusible grillé.",
     "es": "Repara el fusible fundido.",
     "ar": "أصلح منصهرًا محترقًا.",
     "sq": "Rregulloni një siguresë të djegur."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "gathered_all_slug_types",
    "name": {
     "en": "Caught them all",
     "fr": "Attrapez-les toutes",
     "es": "Me he hecho con todas"
    },
    "description": {
     "en": "Gather all three Power Slug types.",
     "fr": "Récupérez les trois types d'électrolimace.",
     "es": "Reúne los tres tipos de electrobabosa.",
     "ar": "اجمع الأنواع الثلاثة من بزاقات الطاقة.",
     "sq": "Mblidhni të tre llojet e kërmijve të energjisë."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "gathered_harddrives",
    "name": {
     "en": "Data driven",
     "fr": "Gestion des données",
     "es": "Disco durísimo"
    },
    "description": {
     "en": "Gather 100 Hard Drives from Crash Sites.",
     "fr": "Récupérez 100 disques durs sur des sites de crash.",
     "es": "Reúne 100 discos duros de zonas de accidente.",
     "ar": "اجمع 100 قرص صلب من مواقع التحطم.",
     "sq": "Mblidhni 100 disqe të fortë nga vendet e rrëzimit."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "jumped_on_space_giraffe",
    "name": {
     "en": "Wheeeee!",
     "fr": "Wouhou !",
     "es": "¡Ueeee!"
    },
    "description": {
     "en": "Bounce on a Space Giraffe Tick Penguin Thing.",
     "fr": "Rebondissez sur un machin girafo-penguino-tiquesque de l'espace.",
     "es": "Rebota en una especie de pingüino garrapata jirafa espacial.",
     "ar": "اقفز على كائن الزرافة-البطريق-القراد الفضائي.",
     "sq": "Kërceni mbi një krijesë hapësinore gjirafë-pinguin-rriqër."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "knocked_creature_with_vehicle",
    "name": {
     "en": "Establish dominance",
     "fr": "C'est qui le patron ?",
     "es": "Aquí mando yo"
    },
    "description": {
     "en": "Hit a creature with a vehicle.",
     "fr": "Renversez une créature avec un véhicule.",
     "es": "Golpea a una criatura con un vehículo.",
     "ar": "اصدم مخلوقًا بمركبة.",
     "sq": "Godisni një krijesë me një automjet."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "built_conveyor_belt",
    "name": {
     "en": "Spaghetti master",
     "fr": "Spécialiste des spaghetti",
     "es": "Maestro espagueti"
    },
    "description": {
     "en": "Build 5 km of Conveyor Belts.",
     "fr": "Construisez 5 km de convoyeurs.",
     "es": "Construye 5 km de cintas transportadoras.",
     "ar": "ابنِ 5 كم من أحزمة النقل.",
     "sq": "Ndërtoni 5 km rripa transportues."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "pipeline_placed",
    "name": {
     "en": "Pipe dream",
     "fr": "Sacré tuyau",
     "es": "Tuberías por un tubo"
    },
    "description": {
     "en": "Build 5 km of Pipelines.",
     "fr": "Construisez 5 km de pipelines.",
     "es": "Construye 5 km de tuberías.",
     "ar": "ابنِ 5 كم من خطوط الأنابيب.",
     "sq": "Ndërtoni 5 km tubacione."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "railway_placed",
    "name": {
     "en": "Railroad tycoon",
     "fr": "Magnat du rail",
     "es": "Magnate del ferrocarril"
    },
    "description": {
     "en": "Build 5 km of Railway.",
     "fr": "Construisez 5 km de voies ferrées.",
     "es": "Construye 5 km de ferrocarril.",
     "ar": "ابنِ 5 كم من السكك الحديدية.",
     "sq": "Ndërtoni 5 km hekurudhë."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "picked_up_boomtape",
    "name": {
     "en": "Thank you for the music",
     "fr": "Merci pour la musique",
     "es": "Gracias por la música"
    },
    "description": {
     "en": "Find and gather a Boombox tape in the world.",
     "fr": "Trouvez et récupérez une cassette de boombox dans le monde.",
     "es": "Encuentra y recoge una cinta del radiocasete en el mundo.",
     "ar": "اعثر على شريط بوم بوكس واجمعه في العالم.",
     "sq": "Gjeni dhe mblidhni një kasetë boombox në botë."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "num_player_knocked_over",
    "name": {
     "en": "Look both ways next time",
     "fr": "Regardez des deux côtés",
     "es": "Mira a ambos lados la próxima vez"
    },
    "description": {
     "en": "Get knocked over by a vehicle.",
     "fr": "Faites-vous renverser par un véhicule.",
     "es": "Sé atropellado por un vehículo.",
     "ar": "دع مركبة تصدمك.",
     "sq": "Lëreni një automjet t’ju përplasë."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "petted_manta",
    "name": {
     "en": "Wait, you can pet it?",
     "fr": "On peut la caresser ?!",
     "es": "Espera, ¿puedes acariciarla?"
    },
    "description": {
     "en": "Pet the flying Manta.",
     "fr": "Caressez la raie volante.",
     "es": "Acaricia a la manta voladora.",
     "ar": "ربّت على الشفنين الطائر.",
     "sq": "Përkëdhelni mantën fluturuese."
    },
    "hidden": true,
    "grade": "bronze"
   },
   {
    "id": "picked_up_consumables",
    "name": {
     "en": "Varied diet",
     "fr": "Régime varié",
     "es": "Dieta variada"
    },
    "description": {
     "en": "Gather all three types of edible flora.",
     "fr": "Récoltez les trois types de flore comestible.",
     "es": "Reúne los tres tipos de flora comestible.",
     "ar": "اجمع الأنواع الثلاثة من النباتات الصالحة للأكل.",
     "sq": "Mblidhni të tre llojet e florës së ngrënshme."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "picked_up_first_mercer",
    "name": {
     "en": "I'm sure these play a Critical Role",
     "fr": "Un rôle critique",
     "es": "Seguro que es superimportante"
    },
    "description": {
     "en": "Gather a Mercer Sphere.",
     "fr": "Récoltez une sphère de Mercer.",
     "es": "Consigue una esfera de Mercer.",
     "ar": "اجمع كرة ميرسر.",
     "sq": "Mblidhni një sferë Mercer."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "picked_up_first_somersloop",
    "name": {
     "en": "Oddly familiar",
     "fr": "Étrangement familier",
     "es": "Extrañamente familiar"
    },
    "description": {
     "en": "Gather a Somersloop.",
     "fr": "Récoltez un Somersloop.",
     "es": "Consigue un Somertoc.",
     "ar": "اجمع سومرسلوب.",
     "sq": "Mblidhni një Somersloop."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "picked_up_x_mercer",
    "name": {
     "en": "Consume",
     "fr": "Consommez",
     "es": "Consume"
    },
    "description": {
     "en": "Gather 150 Mercer Spheres.",
     "fr": "Récoltez 150 sphères de Mercer.",
     "es": "Consigue 150 esferas de Mercer.",
     "ar": "اجمع 150 كرة ميرسر.",
     "sq": "Mblidhni 150 sfera Mercer."
    },
    "hidden": false,
    "grade": "silver"
   },
   {
    "id": "picked_up_x_somersloop",
    "name": {
     "en": "My skin feels itchy all of a sudden...",
     "fr": "Ma peau me démange…",
     "es": "Me pica la piel de repente…"
    },
    "description": {
     "en": "Gather 50 Somersloops.",
     "fr": "Récoltez 50 Somersloops.",
     "es": "Consigue 50 Somertocs.",
     "ar": "اجمع 50 سومرسلوب.",
     "sq": "Mblidhni 50 Somersloop."
    },
    "hidden": false,
    "grade": "silver"
   },
   {
    "id": "placed_portable_miner",
    "name": {
     "en": "Rock and stone!",
     "fr": "Rock and stone !",
     "es": "¡Roca y piedra!"
    },
    "description": {
     "en": "Place down a Portable Miner.",
     "fr": "Placez une foreuse portable.",
     "es": "Coloca un taladro portátil.",
     "ar": "ضع منقّبًا محمولًا.",
     "sq": "Vendosni një minator portativ."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "printed_coupon",
    "name": {
     "en": "Now where to spend it...",
     "fr": "Où le dépenser ?",
     "es": "A ver dónde lo gasto…"
    },
    "description": {
     "en": "Print out your first Coupon.",
     "fr": "Imprimez votre premier bon.",
     "es": "Imprime tu primer cupón.",
     "ar": "اطبع أول قسيمة لك.",
     "sq": "Printoni kuponin tuaj të parë."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "purchased_nut",
    "name": {
     "en": "Do you need that?",
     "fr": "Vous en avez besoin ?",
     "es": "¿Necesitas eso?"
    },
    "description": {
     "en": "Buy the Golden Nut Statue from the AWESOME Shop.",
     "fr": "Construisez la statue de noix d'or de la boutique A.W.E.S.O.M.E.",
     "es": "Compra la estatua de la nuez de oro en la Tienda FLIPANTE.",
     "ar": "اشترِ تمثال الجوزة الذهبية من متجر AWESOME.",
     "sq": "Blini statujën e arrës së artë nga dyqani AWESOME."
    },
    "hidden": false,
    "grade": "gold"
   },
   {
    "id": "reached_highest_peak",
    "name": {
     "en": "Peak gameplay",
     "fr": "À pic",
     "es": "Jugabilidad a tope"
    },
    "description": {
     "en": "Reach the highest cliff in the world.",
     "fr": "Atteignez la plus haute falaise dans le monde.",
     "es": "Llega al acantilado más alto del mundo.",
     "ar": "اصل إلى أعلى منحدر في العالم.",
     "sq": "Arrini shkëmbin më të lartë në botë."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "setup_train_schedule",
    "name": {
     "en": "All aboard!",
     "fr": "Tout le monde à bord !",
     "es": "¡Todos a bordo!"
    },
    "description": {
     "en": "Set up a train schedule.",
     "fr": "Établissez un itinéraire de train.",
     "es": "Establece un horario de tren.",
     "ar": "أنشئ جدول قطار.",
     "sq": "Vendosni një orar treni."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "survived_fall_1hp",
    "name": {
     "en": "That was a close one",
     "fr": "Il s'en est fallu d'un cheveu",
     "es": "Por los pelos"
    },
    "description": {
     "en": "Survive a fall on 1 health point.",
     "fr": "Survivez à une chute avec 1 point de vie.",
     "es": "Sobrevive a una caída con 1 punto de vida.",
     "ar": "انجُ من سقوط بنقطة صحة واحدة.",
     "sq": "Mbijetoni një rënie me 1 pikë shëndeti."
    },
    "hidden": true,
    "grade": "bronze"
   },
   {
    "id": "tamed_lizard_doggo",
    "name": {
     "en": "Pioneer's best friend",
     "fr": "Le meilleur ami du pionnier",
     "es": "El mejor amigo del pionero"
    },
    "description": {
     "en": "Tame a Lizard Doggo.",
     "fr": "Apprivoisez un lézard doggo.",
     "es": "Adiestra a un can lagarto.",
     "ar": "روّض كلبًا سحلية.",
     "sq": "Zbutni një qen hardhucë."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "too_fast",
    "name": {
     "en": "Too fast, Too factory",
     "fr": "Fast & Factory",
     "es": "Fast & Factory"
    },
    "description": {
     "en": "Move faster than 140 km/h.",
     "fr": "Déplacez-vous à plus de 140 km/h.",
     "es": "Muévete a más de 140 km/h.",
     "ar": "تحرّك بسرعة تزيد عن 140 كم/ساعة.",
     "sq": "Lëvizni më shpejt se 140 km/h."
    },
    "hidden": false,
    "grade": "silver"
   },
   {
    "id": "unlock_first_alt_recipe",
    "name": {
     "en": "Master Chef",
     "fr": "Master Chef",
     "es": "Maestro de cocina"
    },
    "description": {
     "en": "Unlock your first alternate recipe.",
     "fr": "Débloquez votre première formule alternative.",
     "es": "Desbloquea tu primera receta alternativa.",
     "ar": "افتح أول وصفة بديلة لديك.",
     "sq": "Zhbloko recetën tuaj të parë alternative."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "picked_up_slug",
    "name": {
     "en": "Yoink!",
     "fr": "Hop !",
     "es": "¡Zap!"
    },
    "description": {
     "en": "Gather a Power Slug.",
     "fr": "Récupérez une électrolimace.",
     "es": "Consigue una electrobabosa.",
     "ar": "اجمع بزاقة طاقة.",
     "sq": "Mblidhni një kërmill energjie."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "reach_max_world_height",
    "name": {
     "en": "What a thrill",
     "fr": "Quelle émotion !",
     "es": "Qué emoción"
    },
    "description": {
     "en": "Reach the maximum world height.",
     "fr": "Atteignez la hauteur maximale du monde.",
     "es": "Alcanza la altura máxima del mundo.",
     "ar": "اصل إلى أقصى ارتفاع في العالم.",
     "sq": "Arrini lartësinë maksimale të botës."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "unlock_all_milestones",
    "name": {
     "en": "Efficiency first",
     "fr": "Tout pour l'efficacité",
     "es": "La eficiencia primero"
    },
    "description": {
     "en": "Unlock all Milestones.",
     "fr": "Débloquez toutes les étapes.",
     "es": "Desbloquea todos los hitos.",
     "ar": "افتح جميع المراحل.",
     "sq": "Zhbloko të gjitha etapat."
    },
    "hidden": false,
    "grade": "silver"
   },
   {
    "id": "destroy_foliage",
    "name": {
     "en": "Heal this, nature!",
     "fr": "Prends ça, la nature !",
     "es": "¡Cura esto, naturaleza!"
    },
    "description": {
     "en": "Destroy 1000 foliage.",
     "fr": "Détruisez 1 000 éléments de végétation.",
     "es": "Destruye 1000 elementos de vegetación.",
     "ar": "دمّر 1000 عنصر من النباتات.",
     "sq": "Shkatërroni 1000 elemente bimësie."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "visit_starting_biomes",
    "name": {
     "en": "Let's see what's out there",
     "fr": "Voyons ce qui nous attend",
     "es": "A ver qué hay ahí fuera"
    },
    "description": {
     "en": "Visit each starting area biome once.",
     "fr": "Visitez chaque biome de zone de départ une fois.",
     "es": "Visita cada bioma del área de inicio una vez.",
     "ar": "زر كل منطقة حيوية في مناطق البداية مرة واحدة.",
     "sq": "Vizitoni çdo biom të zonës fillestare një herë."
    },
    "hidden": false,
    "grade": "silver"
   }
  ]
 },
 "tiers": [
  {
   "tier": 0,
   "name": {
    "fr": "Onboarding / HUB",
    "en": "Onboarding / HUB",
    "es": "Integración / HUB",
    "ar": "التهيئة / المركز",
    "sq": "Fillimi / HUB"
   }
  },
  {
   "tier": 1,
   "name": {
    "fr": "Construction de base",
    "en": "Base Building",
    "es": "Construcción básica",
    "ar": "بناء القاعدة",
    "sq": "Ndërtimi bazë"
   }
  },
  {
   "tier": 2,
   "name": {
    "fr": "Assemblage de pièces",
    "en": "Part Assembly",
    "es": "Ensamblaje de piezas",
    "ar": "تجميع القطع",
    "sq": "Montimi i pjesëve"
   }
  },
  {
   "tier": 3,
   "name": {
    "fr": "Énergie au charbon",
    "en": "Coal Power",
    "es": "Energía de carbón",
    "ar": "طاقة الفحم",
    "sq": "Energjia me qymyr"
   }
  },
  {
   "tier": 4,
   "name": {
    "fr": "Acier avancé",
    "en": "Advanced Steel Production",
    "es": "Producción avanzada de acero",
    "ar": "إنتاج فولاذ متقدم",
    "sq": "Prodhimi i avancuar i çelikut"
   }
  },
  {
   "tier": 5,
   "name": {
    "fr": "Traitement du pétrole",
    "en": "Oil Processing",
    "es": "Procesamiento de petróleo",
    "ar": "معالجة النفط",
    "sq": "Përpunimi i naftës"
   }
  },
  {
   "tier": 6,
   "name": {
    "fr": "Fabrication industrielle",
    "en": "Industrial Manufacturing",
    "es": "Fabricación industrial",
    "ar": "تصنيع صناعي",
    "sq": "Prodhimi industrial"
   }
  },
  {
   "tier": 7,
   "name": {
    "fr": "Raffinage de la bauxite",
    "en": "Bauxite Refinement",
    "es": "Refinado de bauxita",
    "ar": "تكرير البوكسيت",
    "sq": "Rafinimi i boksitit"
   }
  },
  {
   "tier": 8,
   "name": {
    "fr": "Énergie nucléaire",
    "en": "Nuclear Power",
    "es": "Energía nuclear",
    "ar": "طاقة نووية",
    "sq": "Energjia bërthamore"
   }
  },
  {
   "tier": 9,
   "name": {
    "fr": "Conversion de matière",
    "en": "Matter Conversion",
    "es": "Conversión de materia",
    "ar": "تحويل المادة",
    "sq": "Konvertimi i lëndës"
   }
  }
 ],
 "elevatorPhases": [
  {
   "phase": 1,
   "name": {
    "fr": "Plateforme de distribution",
    "en": "Distribution Platform",
    "es": "Plataforma de distribución",
    "ar": "منصة التوزيع",
    "sq": "Platforma e shpërndarjes"
   },
   "parts": {
    "smart-plating": 50
   },
   "unlocksTiers": [
    3,
    4
   ]
  },
  {
   "phase": 2,
   "name": {
    "fr": "Dock de construction",
    "en": "Construction Dock",
    "es": "Muelle de construcción",
    "ar": "رصيف البناء",
    "sq": "Doku i ndërtimit"
   },
   "parts": {
    "smart-plating": 1000,
    "versatile-framework": 1000,
    "automated-wiring": 100
   },
   "unlocksTiers": [
    5,
    6
   ]
  },
  {
   "phase": 3,
   "name": {
    "fr": "Corps principal",
    "en": "Main Body",
    "es": "Cuerpo principal",
    "ar": "الجسم الرئيسي",
    "sq": "Trupi kryesor"
   },
   "parts": {
    "versatile-framework": 2500,
    "modular-engine": 500,
    "adaptive-control-unit": 100
   },
   "unlocksTiers": [
    7,
    8
   ]
  },
  {
   "phase": 4,
   "name": {
    "fr": "Propulsion",
    "en": "Propulsion",
    "es": "Propulsión",
    "ar": "الدفع",
    "sq": "Shtytja"
   },
   "parts": {
    "assembly-director-system": 500,
    "magnetic-field-generator": 500,
    "thermal-propulsion-rocket": 250,
    "nuclear-pasta": 100
   },
   "unlocksTiers": [
    9
   ]
  },
  {
   "phase": 5,
   "name": {
    "fr": "Assemblage",
    "en": "Assembly",
    "es": "Ensamblaje",
    "ar": "التجميع",
    "sq": "Montimi"
   },
   "parts": {
    "nuclear-pasta": 1000,
    "biochemical-sculptor": 1000,
    "ai-expansion-server": 256,
    "ballistic-warp-drive": 200
   },
   "unlocksTiers": []
  }
 ],
 "patch12": {
  "version": "1.2",
  "experimentalDate": "2026-03-17",
  "source": "satisfactory.wiki.gg Patch 1.2.0.0",
  "highlights": [
   "Météo: retour de la pluie, brouillard réglable, tonnerre",
   "Unreal Engine 5.6.1",
   "Manette: bascule dynamique et touches reconfigurables",
   "Refonte des trajets de véhicules (chemins posables comme les rails)",
   "Camion-citerne et station fluide (3200 m3, tier 5)",
   "Advanced Game Settings renommé Creative Mode",
   "Modes de jeu à la création de partie"
  ]
 },
 "dlcCoreValues": {
  "name": "Core Values",
  "status": "announced",
  "releaseDate": null,
  "price": null,
  "source": "satisfactory.wiki.gg Core Values",
  "description": "Extension souterraine de MASSAGE-2(A-B)b: nouvelles ressources et chaînes de production. Date non annoncée (pas en 2026 selon le wiki), prix non annoncé.",
  "platforms": [
   "Windows",
   "Linux (serveur dédié)",
   "PlayStation 5",
   "Xbox Series X|S"
  ]
 }
};
if (typeof module !== 'undefined') module.exports = { SAT_WORLD };
