/* Satisfactory — monde: biomes (21, wiki World), zones de départ (4), collectibles
   (compteurs; positions exactes NON incluses — tableaux positions: [] prêts à remplir
   {x, y, ...}, notamment les 459 nœuds), bestiaire (24, wiki Creatures; Walker retiré
   du jeu, marqué removed), succès PC (44, Template:Achievements.json du wiki; noms FR
   traduits, non officiels) et trophées PS5 (45 = 44 + platine; grades 33/8/3/1),
   tiers 0-9, phases de l'ascenseur spatial (quantités wiki), patch 1.2 et DLC
   Core Values (aucune date/prix inventé: null quand non annoncé). */
const SAT_WORLD = {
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
     "fr": "Un exemple concret"
    },
    "description": {
     "en": "Build 5000 Foundations."
    },
    "hidden": false
   },
   {
    "id": "built_space_elevator",
    "name": {
     "en": "Commencing Project Assembly",
     "fr": "Début du Projet Assemblage"
    },
    "description": {
     "en": "Build the Space Elevator."
    },
    "hidden": false
   },
   {
    "id": "built_manufacturers",
    "name": {
     "en": "Bigger. Better. FICSIT.",
     "fr": "Plus grand. Mieux. FICSIT."
    },
    "description": {
     "en": "Build your first Manufacturer."
    },
    "hidden": false
   },
   {
    "id": "complete_all_research_trees",
    "name": {
     "en": "...Satisfactory brought it back",
     "fr": "…Satisfactory l’a ramené"
    },
    "description": {
     "en": "Complete all MAM research trees."
    },
    "hidden": false
   },
   {
    "id": "complete_first_research_tree",
    "name": {
     "en": "Curiosity killed the cat...",
     "fr": "La curiosité a tué le chat…"
    },
    "description": {
     "en": "Complete a MAM research tree."
    },
    "hidden": false
   },
   {
    "id": "complete_gamephase1",
    "name": {
     "en": "Mediocre pioneering",
     "fr": "Pionnier médiocre"
    },
    "description": {
     "en": "Complete Phase 1 of the Space Elevator."
    },
    "hidden": false
   },
   {
    "id": "complete_gamephase2",
    "name": {
     "en": "Adequate pioneering",
     "fr": "Pionnier correct"
    },
    "description": {
     "en": "Complete Phase 2 of the Space Elevator."
    },
    "hidden": false
   },
   {
    "id": "complete_gamephase3",
    "name": {
     "en": "Pretty good pioneering",
     "fr": "Pionnier plutôt bon"
    },
    "description": {
     "en": "Complete Phase 3 of the Space Elevator."
    },
    "hidden": false
   },
   {
    "id": "complete_gamephase4",
    "name": {
     "en": "Efficient pioneering",
     "fr": "Pionnier efficace"
    },
    "description": {
     "en": "Complete Phase 4 of the Space Elevator."
    },
    "hidden": false
   },
   {
    "id": "complete_gamephase5",
    "name": {
     "en": "Saved the Day, probably",
     "fr": "Journée sauvée, probablement"
    },
    "description": {
     "en": "Complete Phase 5 of the Space Elevator and finish the game."
    },
    "hidden": false
   },
   {
    "id": "complete_onboarding",
    "name": {
     "en": "Do you want a medal?",
     "fr": "Tu veux une médaille ?"
    },
    "description": {
     "en": "Complete the Onboarding process."
    },
    "hidden": false
   },
   {
    "id": "drink_coffee",
    "name": {
     "en": "Are you sure that's coffee?",
     "fr": "Sûr que c’est du café ?"
    },
    "description": {
     "en": "Drink Coffee."
    },
    "hidden": true
   },
   {
    "id": "entered_cyberwagon",
    "name": {
     "en": "No refunds",
     "fr": "Aucun remboursement"
    },
    "description": {
     "en": "Drive the Cyber Wagon."
    },
    "hidden": true
   },
   {
    "id": "floor_is_lava",
    "name": {
     "en": "The floor is lava",
     "fr": "Le sol, c’est de la lave"
    },
    "description": {
     "en": "Avoid touching the ground for 30 minutes."
    },
    "hidden": false
   },
   {
    "id": "fuse_reset",
    "name": {
     "en": "New fear unlocked",
     "fr": "Nouvelle peur débloquée"
    },
    "description": {
     "en": "Fix blown fuse."
    },
    "hidden": false
   },
   {
    "id": "gathered_all_slug_types",
    "name": {
     "en": "Caught them all",
     "fr": "Attrapez-les toutes"
    },
    "description": {
     "en": "Gather all three Power Slug types."
    },
    "hidden": false
   },
   {
    "id": "gathered_harddrives",
    "name": {
     "en": "Data driven",
     "fr": "Guidé par les données"
    },
    "description": {
     "en": "Gather 100 Hard Drives from Crash Sites."
    },
    "hidden": false
   },
   {
    "id": "jumped_on_space_giraffe",
    "name": {
     "en": "Wheeeee!",
     "fr": "Youhou !"
    },
    "description": {
     "en": "Bounce on a Space Giraffe Tick Penguin Thing."
    },
    "hidden": false
   },
   {
    "id": "knocked_creature_with_vehicle",
    "name": {
     "en": "Establish dominance",
     "fr": "Établir sa domination"
    },
    "description": {
     "en": "Hit a creature with a vehicle."
    },
    "hidden": false
   },
   {
    "id": "built_conveyor_belt",
    "name": {
     "en": "Spaghetti master",
     "fr": "Maître des spaghettis"
    },
    "description": {
     "en": "Build 5 km of Conveyor Belts."
    },
    "hidden": false
   },
   {
    "id": "pipeline_placed",
    "name": {
     "en": "Pipe dream",
     "fr": "Rêve de tuyauterie"
    },
    "description": {
     "en": "Build 5 km of Pipelines."
    },
    "hidden": false
   },
   {
    "id": "railway_placed",
    "name": {
     "en": "Railroad tycoon",
     "fr": "Magnat du rail"
    },
    "description": {
     "en": "Build 5 km of Railway."
    },
    "hidden": false
   },
   {
    "id": "picked_up_boomtape",
    "name": {
     "en": "Thank you for the music",
     "fr": "Merci pour la musique"
    },
    "description": {
     "en": "Find and gather a Boombox tape in the world."
    },
    "hidden": false
   },
   {
    "id": "num_player_knocked_over",
    "name": {
     "en": "Look both ways next time",
     "fr": "Regarde des deux côtés la prochaine fois"
    },
    "description": {
     "en": "Get knocked over by a vehicle."
    },
    "hidden": false
   },
   {
    "id": "petted_manta",
    "name": {
     "en": "Wait, you can pet it?",
     "fr": "Attends, on peut la caresser ?"
    },
    "description": {
     "en": "Pet the flying Manta."
    },
    "hidden": true
   },
   {
    "id": "picked_up_consumables",
    "name": {
     "en": "Varied diet",
     "fr": "Régime varié"
    },
    "description": {
     "en": "Gather all three types of edible flora."
    },
    "hidden": false
   },
   {
    "id": "picked_up_first_mercer",
    "name": {
     "en": "I'm sure these play a Critical Role",
     "fr": "Je suis sûr qu’elles jouent un rôle critique"
    },
    "description": {
     "en": "Gather a Mercer Sphere."
    },
    "hidden": false
   },
   {
    "id": "picked_up_first_somersloop",
    "name": {
     "en": "Oddly familiar",
     "fr": "Étrangement familier"
    },
    "description": {
     "en": "Gather a Somersloop."
    },
    "hidden": false
   },
   {
    "id": "picked_up_x_mercer",
    "name": {
     "en": "Consume",
     "fr": "Consommer"
    },
    "description": {
     "en": "Gather 150 Mercer Spheres."
    },
    "hidden": false
   },
   {
    "id": "picked_up_x_somersloop",
    "name": {
     "en": "My skin feels itchy all of a sudden...",
     "fr": "Ma peau me démange d’un coup…"
    },
    "description": {
     "en": "Gather 50 Somersloops."
    },
    "hidden": false
   },
   {
    "id": "placed_portable_miner",
    "name": {
     "en": "Rock and stone!",
     "fr": "Pierre et roche !"
    },
    "description": {
     "en": "Place down a Portable Miner."
    },
    "hidden": false
   },
   {
    "id": "printed_coupon",
    "name": {
     "en": "Now where to spend it...",
     "fr": "Où dépenser ça, maintenant…"
    },
    "description": {
     "en": "Print out your first Coupon."
    },
    "hidden": false
   },
   {
    "id": "purchased_nut",
    "name": {
     "en": "Do you need that?",
     "fr": "Tu en as vraiment besoin ?"
    },
    "description": {
     "en": "Buy the Golden Nut Statue from the AWESOME Shop."
    },
    "hidden": false
   },
   {
    "id": "reached_highest_peak",
    "name": {
     "en": "Peak gameplay",
     "fr": "Gameplay au sommet"
    },
    "description": {
     "en": "Reach the highest cliff in the world."
    },
    "hidden": false
   },
   {
    "id": "setup_train_schedule",
    "name": {
     "en": "All aboard!",
     "fr": "Tous à bord !"
    },
    "description": {
     "en": "Set up a train schedule."
    },
    "hidden": false
   },
   {
    "id": "survived_fall_1hp",
    "name": {
     "en": "That was a close one",
     "fr": "C’était moins une"
    },
    "description": {
     "en": "Survive a fall on 1 health point."
    },
    "hidden": true
   },
   {
    "id": "tamed_lizard_doggo",
    "name": {
     "en": "Pioneer's best friend",
     "fr": "Le meilleur ami du pionnier"
    },
    "description": {
     "en": "Tame a Lizard Doggo."
    },
    "hidden": false
   },
   {
    "id": "too_fast",
    "name": {
     "en": "Too fast, Too factory",
     "fr": "Trop rapide, trop usine"
    },
    "description": {
     "en": "Move faster than 140 km/h."
    },
    "hidden": false
   },
   {
    "id": "unlock_first_alt_recipe",
    "name": {
     "en": "Master Chef",
     "fr": "Chef étoilé"
    },
    "description": {
     "en": "Unlock your first alternate recipe."
    },
    "hidden": false
   },
   {
    "id": "picked_up_slug",
    "name": {
     "en": "Yoink!",
     "fr": "Yoink !"
    },
    "description": {
     "en": "Gather a Power Slug."
    },
    "hidden": false
   },
   {
    "id": "reach_max_world_height",
    "name": {
     "en": "What a thrill",
     "fr": "Quel frisson"
    },
    "description": {
     "en": "Reach the maximum world height."
    },
    "hidden": false
   },
   {
    "id": "unlock_all_milestones",
    "name": {
     "en": "Efficiency first",
     "fr": "L’efficacité d’abord"
    },
    "description": {
     "en": "Unlock all Milestones."
    },
    "hidden": false
   },
   {
    "id": "destroy_foliage",
    "name": {
     "en": "Heal this, nature!",
     "fr": "Soigne ça, nature !"
    },
    "description": {
     "en": "Destroy 1000 foliage."
    },
    "hidden": false
   },
   {
    "id": "visit_starting_biomes",
    "name": {
     "en": "Let's see what's out there",
     "fr": "Voyons ce qu’il y a dehors"
    },
    "description": {
     "en": "Visit each starting area biome once."
    },
    "hidden": false
   }
  ],
  "ps5": [
   {
    "id": "satisfactory-performance",
    "name": {
     "en": "Satisfactory performance",
     "fr": "Performance Satisfactory"
    },
    "description": {
     "en": "Obtain all other trophies."
    },
    "grade": "platinum",
    "hidden": true
   },
   {
    "id": "build_foundations",
    "name": {
     "en": "A Concrete Example",
     "fr": "Un exemple concret"
    },
    "description": {
     "en": "Build 5000 Foundations."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "built_space_elevator",
    "name": {
     "en": "Commencing Project Assembly",
     "fr": "Début du Projet Assemblage"
    },
    "description": {
     "en": "Build the Space Elevator."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "built_manufacturers",
    "name": {
     "en": "Bigger. Better. FICSIT.",
     "fr": "Plus grand. Mieux. FICSIT."
    },
    "description": {
     "en": "Build your first Manufacturer."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "complete_all_research_trees",
    "name": {
     "en": "...Satisfactory brought it back",
     "fr": "…Satisfactory l’a ramené"
    },
    "description": {
     "en": "Complete all MAM research trees."
    },
    "hidden": false,
    "grade": "silver"
   },
   {
    "id": "complete_first_research_tree",
    "name": {
     "en": "Curiosity killed the cat...",
     "fr": "La curiosité a tué le chat…"
    },
    "description": {
     "en": "Complete a MAM research tree."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "complete_gamephase1",
    "name": {
     "en": "Mediocre pioneering",
     "fr": "Pionnier médiocre"
    },
    "description": {
     "en": "Complete Phase 1 of the Space Elevator."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "complete_gamephase2",
    "name": {
     "en": "Adequate pioneering",
     "fr": "Pionnier correct"
    },
    "description": {
     "en": "Complete Phase 2 of the Space Elevator."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "complete_gamephase3",
    "name": {
     "en": "Pretty good pioneering",
     "fr": "Pionnier plutôt bon"
    },
    "description": {
     "en": "Complete Phase 3 of the Space Elevator."
    },
    "hidden": false,
    "grade": "silver"
   },
   {
    "id": "complete_gamephase4",
    "name": {
     "en": "Efficient pioneering",
     "fr": "Pionnier efficace"
    },
    "description": {
     "en": "Complete Phase 4 of the Space Elevator."
    },
    "hidden": false,
    "grade": "gold"
   },
   {
    "id": "complete_gamephase5",
    "name": {
     "en": "Saved the Day, probably",
     "fr": "Journée sauvée, probablement"
    },
    "description": {
     "en": "Complete Phase 5 of the Space Elevator and finish the game."
    },
    "hidden": false,
    "grade": "gold"
   },
   {
    "id": "complete_onboarding",
    "name": {
     "en": "Do you want a medal?",
     "fr": "Tu veux une médaille ?"
    },
    "description": {
     "en": "Complete the Onboarding process."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "drink_coffee",
    "name": {
     "en": "Are you sure that's coffee?",
     "fr": "Sûr que c’est du café ?"
    },
    "description": {
     "en": "Drink Coffee."
    },
    "hidden": true,
    "grade": "bronze"
   },
   {
    "id": "entered_cyberwagon",
    "name": {
     "en": "No refunds",
     "fr": "Aucun remboursement"
    },
    "description": {
     "en": "Drive the Cyber Wagon."
    },
    "hidden": true,
    "grade": "silver"
   },
   {
    "id": "floor_is_lava",
    "name": {
     "en": "The floor is lava",
     "fr": "Le sol, c’est de la lave"
    },
    "description": {
     "en": "Avoid touching the ground for 30 minutes."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "fuse_reset",
    "name": {
     "en": "New fear unlocked",
     "fr": "Nouvelle peur débloquée"
    },
    "description": {
     "en": "Fix blown fuse."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "gathered_all_slug_types",
    "name": {
     "en": "Caught them all",
     "fr": "Attrapez-les toutes"
    },
    "description": {
     "en": "Gather all three Power Slug types."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "gathered_harddrives",
    "name": {
     "en": "Data driven",
     "fr": "Guidé par les données"
    },
    "description": {
     "en": "Gather 100 Hard Drives from Crash Sites."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "jumped_on_space_giraffe",
    "name": {
     "en": "Wheeeee!",
     "fr": "Youhou !"
    },
    "description": {
     "en": "Bounce on a Space Giraffe Tick Penguin Thing."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "knocked_creature_with_vehicle",
    "name": {
     "en": "Establish dominance",
     "fr": "Établir sa domination"
    },
    "description": {
     "en": "Hit a creature with a vehicle."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "built_conveyor_belt",
    "name": {
     "en": "Spaghetti master",
     "fr": "Maître des spaghettis"
    },
    "description": {
     "en": "Build 5 km of Conveyor Belts."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "pipeline_placed",
    "name": {
     "en": "Pipe dream",
     "fr": "Rêve de tuyauterie"
    },
    "description": {
     "en": "Build 5 km of Pipelines."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "railway_placed",
    "name": {
     "en": "Railroad tycoon",
     "fr": "Magnat du rail"
    },
    "description": {
     "en": "Build 5 km of Railway."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "picked_up_boomtape",
    "name": {
     "en": "Thank you for the music",
     "fr": "Merci pour la musique"
    },
    "description": {
     "en": "Find and gather a Boombox tape in the world."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "num_player_knocked_over",
    "name": {
     "en": "Look both ways next time",
     "fr": "Regarde des deux côtés la prochaine fois"
    },
    "description": {
     "en": "Get knocked over by a vehicle."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "petted_manta",
    "name": {
     "en": "Wait, you can pet it?",
     "fr": "Attends, on peut la caresser ?"
    },
    "description": {
     "en": "Pet the flying Manta."
    },
    "hidden": true,
    "grade": "bronze"
   },
   {
    "id": "picked_up_consumables",
    "name": {
     "en": "Varied diet",
     "fr": "Régime varié"
    },
    "description": {
     "en": "Gather all three types of edible flora."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "picked_up_first_mercer",
    "name": {
     "en": "I'm sure these play a Critical Role",
     "fr": "Je suis sûr qu’elles jouent un rôle critique"
    },
    "description": {
     "en": "Gather a Mercer Sphere."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "picked_up_first_somersloop",
    "name": {
     "en": "Oddly familiar",
     "fr": "Étrangement familier"
    },
    "description": {
     "en": "Gather a Somersloop."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "picked_up_x_mercer",
    "name": {
     "en": "Consume",
     "fr": "Consommer"
    },
    "description": {
     "en": "Gather 150 Mercer Spheres."
    },
    "hidden": false,
    "grade": "silver"
   },
   {
    "id": "picked_up_x_somersloop",
    "name": {
     "en": "My skin feels itchy all of a sudden...",
     "fr": "Ma peau me démange d’un coup…"
    },
    "description": {
     "en": "Gather 50 Somersloops."
    },
    "hidden": false,
    "grade": "silver"
   },
   {
    "id": "placed_portable_miner",
    "name": {
     "en": "Rock and stone!",
     "fr": "Pierre et roche !"
    },
    "description": {
     "en": "Place down a Portable Miner."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "printed_coupon",
    "name": {
     "en": "Now where to spend it...",
     "fr": "Où dépenser ça, maintenant…"
    },
    "description": {
     "en": "Print out your first Coupon."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "purchased_nut",
    "name": {
     "en": "Do you need that?",
     "fr": "Tu en as vraiment besoin ?"
    },
    "description": {
     "en": "Buy the Golden Nut Statue from the AWESOME Shop."
    },
    "hidden": false,
    "grade": "gold"
   },
   {
    "id": "reached_highest_peak",
    "name": {
     "en": "Peak gameplay",
     "fr": "Gameplay au sommet"
    },
    "description": {
     "en": "Reach the highest cliff in the world."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "setup_train_schedule",
    "name": {
     "en": "All aboard!",
     "fr": "Tous à bord !"
    },
    "description": {
     "en": "Set up a train schedule."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "survived_fall_1hp",
    "name": {
     "en": "That was a close one",
     "fr": "C’était moins une"
    },
    "description": {
     "en": "Survive a fall on 1 health point."
    },
    "hidden": true,
    "grade": "bronze"
   },
   {
    "id": "tamed_lizard_doggo",
    "name": {
     "en": "Pioneer's best friend",
     "fr": "Le meilleur ami du pionnier"
    },
    "description": {
     "en": "Tame a Lizard Doggo."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "too_fast",
    "name": {
     "en": "Too fast, Too factory",
     "fr": "Trop rapide, trop usine"
    },
    "description": {
     "en": "Move faster than 140 km/h."
    },
    "hidden": false,
    "grade": "silver"
   },
   {
    "id": "unlock_first_alt_recipe",
    "name": {
     "en": "Master Chef",
     "fr": "Chef étoilé"
    },
    "description": {
     "en": "Unlock your first alternate recipe."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "picked_up_slug",
    "name": {
     "en": "Yoink!",
     "fr": "Yoink !"
    },
    "description": {
     "en": "Gather a Power Slug."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "reach_max_world_height",
    "name": {
     "en": "What a thrill",
     "fr": "Quel frisson"
    },
    "description": {
     "en": "Reach the maximum world height."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "unlock_all_milestones",
    "name": {
     "en": "Efficiency first",
     "fr": "L’efficacité d’abord"
    },
    "description": {
     "en": "Unlock all Milestones."
    },
    "hidden": false,
    "grade": "silver"
   },
   {
    "id": "destroy_foliage",
    "name": {
     "en": "Heal this, nature!",
     "fr": "Soigne ça, nature !"
    },
    "description": {
     "en": "Destroy 1000 foliage."
    },
    "hidden": false,
    "grade": "bronze"
   },
   {
    "id": "visit_starting_biomes",
    "name": {
     "en": "Let's see what's out there",
     "fr": "Voyons ce qu’il y a dehors"
    },
    "description": {
     "en": "Visit each starting area biome once."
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
