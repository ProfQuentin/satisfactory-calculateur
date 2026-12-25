/* Satisfactory — données générées depuis le wiki officiel satisfactory.wiki.gg
   (Template:DocsItems.json / DocsRecipes.json / DocsBuildings.json, branche stable,
   récupérés le 2026-12-25) + tables de traduction FR/ES/AR/SQ (approximatives hors EN/FR).
   Format : const globales navigateur ; en Node, charger via vm (voir tests/engine.test.mjs)
   ou require() grâce à l'export conditionnel en fin de fichier. */
const SAT_ITEMS = [
 {
  "id": "iron-ore",
  "name": {
   "fr": "Minerai de fer",
   "en": "Iron Ore",
   "es": "Mineral de hierro",
   "ar": "خام الحديد",
   "sq": "Mineral hekuri"
  },
  "tier": 0,
  "category": "raw",
  "icon": "iron-ore.png",
  "selectable": false
 },
 {
  "id": "copper-ore",
  "name": {
   "fr": "Minerai de cuivre",
   "en": "Copper Ore",
   "es": "Mineral de cobre",
   "ar": "خام النحاس",
   "sq": "Mineral bakri"
  },
  "tier": 0,
  "category": "raw",
  "icon": "copper-ore.png",
  "selectable": false
 },
 {
  "id": "limestone",
  "name": {
   "fr": "Calcaire",
   "en": "Limestone",
   "es": "Caliza",
   "ar": "الحجر الجيري",
   "sq": "Gëlqeror"
  },
  "tier": 0,
  "category": "raw",
  "icon": "limestone.png",
  "selectable": false
 },
 {
  "id": "coal",
  "name": {
   "fr": "Charbon",
   "en": "Coal",
   "es": "Carbón",
   "ar": "الفحم",
   "sq": "Qymyr"
  },
  "tier": 3,
  "category": "raw",
  "icon": "coal.png",
  "selectable": false
 },
 {
  "id": "caterium-ore",
  "name": {
   "fr": "Minerai de caterium",
   "en": "Caterium Ore",
   "es": "Mineral de caterio",
   "ar": "خام الكاتيريوم",
   "sq": "Mineral kateriumi"
  },
  "tier": 3,
  "category": "raw",
  "icon": "caterium-ore.png",
  "selectable": false
 },
 {
  "id": "raw-quartz",
  "name": {
   "fr": "Quartz brut",
   "en": "Raw Quartz",
   "es": "Cuarzo en bruto",
   "ar": "الكوارتز الخام",
   "sq": "Kuarc i papërpunuar"
  },
  "tier": 3,
  "category": "raw",
  "icon": "raw-quartz.png",
  "selectable": false
 },
 {
  "id": "sulfur",
  "name": {
   "fr": "Soufre",
   "en": "Sulfur",
   "es": "Azufre",
   "ar": "الكبريت",
   "sq": "Squfur"
  },
  "tier": 5,
  "category": "raw",
  "icon": "sulfur.png",
  "selectable": false
 },
 {
  "id": "bauxite",
  "name": {
   "fr": "Bauxite",
   "en": "Bauxite",
   "es": "Bauxita",
   "ar": "البوكسيت",
   "sq": "Boksit"
  },
  "tier": 7,
  "category": "raw",
  "icon": "bauxite.png",
  "selectable": false
 },
 {
  "id": "uranium",
  "name": {
   "fr": "Uranium",
   "en": "Uranium",
   "es": "Uranio",
   "ar": "اليورانيوم",
   "sq": "Uranium"
  },
  "tier": 8,
  "category": "raw",
  "icon": "uranium.png",
  "selectable": false
 },
 {
  "id": "sam",
  "name": {
   "fr": "SAM",
   "en": "SAM",
   "es": "SAM",
   "ar": "SAM",
   "sq": "SAM"
  },
  "tier": 9,
  "category": "raw",
  "icon": "sam.png",
  "selectable": false
 },
 {
  "id": "water",
  "name": {
   "fr": "Eau",
   "en": "Water",
   "es": "Agua",
   "ar": "الماء",
   "sq": "Ujë"
  },
  "tier": 3,
  "category": "raw",
  "icon": "water.png",
  "selectable": false,
  "fluid": true
 },
 {
  "id": "crude-oil",
  "name": {
   "fr": "Pétrole brut",
   "en": "Crude Oil",
   "es": "Petróleo crudo",
   "ar": "النفط الخام",
   "sq": "Naftë bruto"
  },
  "tier": 5,
  "category": "raw",
  "icon": "crude-oil.png",
  "selectable": false,
  "fluid": true
 },
 {
  "id": "nitrogen-gas",
  "name": {
   "fr": "Azote gazeux",
   "en": "Nitrogen Gas",
   "es": "Nitrógeno gaseoso",
   "ar": "غاز النيتروجين",
   "sq": "Gaz azoti"
  },
  "tier": 7,
  "category": "raw",
  "icon": "nitrogen-gas.png",
  "selectable": false,
  "fluid": true
 },
 {
  "id": "leaves",
  "name": {
   "fr": "Feuilles",
   "en": "Leaves",
   "es": "Hojas",
   "ar": "أوراق",
   "sq": "Gjethe"
  },
  "tier": 0,
  "category": "raw",
  "icon": "leaves.png",
  "selectable": false
 },
 {
  "id": "wood",
  "name": {
   "fr": "Bois",
   "en": "Wood",
   "es": "Madera",
   "ar": "خشب",
   "sq": "Dru"
  },
  "tier": 0,
  "category": "raw",
  "icon": "wood.png",
  "selectable": false
 },
 {
  "id": "mycelia",
  "name": {
   "fr": "Mycélium",
   "en": "Mycelia",
   "es": "Micelio",
   "ar": "غزل فطري",
   "sq": "Micel"
  },
  "tier": 0,
  "category": "raw",
  "icon": "mycelia.png",
  "selectable": false
 },
 {
  "id": "alien-protein",
  "name": {
   "fr": "Protéine alien",
   "en": "Alien Protein",
   "es": "Proteína alienígena",
   "ar": "بروتين فضائي",
   "sq": "Proteinë aliene"
  },
  "tier": 3,
  "category": "raw",
  "icon": "alien-protein.png",
  "selectable": false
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
  "tier": 1,
  "category": "raw",
  "icon": "power-slug.png",
  "selectable": false
 },
 {
  "id": "dissolved-silica",
  "name": {
   "fr": "Silice dissoute",
   "en": "Dissolved Silica",
   "es": "Sílice disuelta",
   "ar": "سيليكا مذابة",
   "sq": "Silicë e tretur"
  },
  "tier": 7,
  "category": "intermediate",
  "icon": "dissolved-silica.png",
  "selectable": false,
  "fluid": true
 },
 {
  "id": "packaged-water",
  "name": {
   "fr": "Eau conditionnée",
   "en": "Packaged Water",
   "es": "Agua envasada",
   "ar": "ماء معبأ",
   "sq": "Ujë i paketuar"
  },
  "tier": 5,
  "category": "intermediate",
  "icon": "packaged-water.png",
  "selectable": false
 },
 {
  "id": "packaged-fuel",
  "name": {
   "fr": "Carburant conditionné",
   "en": "Packaged Fuel",
   "es": "Combustible envasado",
   "ar": "وقود معبأ",
   "sq": "Karburant i paketuar"
  },
  "tier": 5,
  "category": "intermediate",
  "icon": "packaged-fuel.png",
  "selectable": false
 },
 {
  "id": "packaged-turbofuel",
  "name": {
   "fr": "Turbocarburant conditionné",
   "en": "Packaged Turbofuel",
   "es": "Turbocombustible envasado",
   "ar": "وقود توربو معبأ",
   "sq": "Turbokarburant i paketuar"
  },
  "tier": 5,
  "category": "intermediate",
  "icon": "packaged-turbofuel.png",
  "selectable": false
 },
 {
  "id": "packaged-rocket-fuel",
  "name": {
   "fr": "Carburant de fusée conditionné",
   "en": "Packaged Rocket Fuel",
   "es": "Combustible de cohete envasado",
   "ar": "وقود صواريخ معبأ",
   "sq": "Karburant rakete i paketuar"
  },
  "tier": 7,
  "category": "intermediate",
  "icon": "packaged-rocket-fuel.png",
  "selectable": false
 },
 {
  "id": "packaged-nitrogen-gas",
  "name": {
   "fr": "Azote conditionné",
   "en": "Packaged Nitrogen Gas",
   "es": "Nitrógeno envasado",
   "ar": "نيتروجين معبأ",
   "sq": "Azot i paketuar"
  },
  "tier": 7,
  "category": "intermediate",
  "icon": "packaged-nitrogen-gas.png",
  "selectable": false
 },
 {
  "id": "black-powder",
  "name": {
   "fr": "Poudre noire",
   "en": "Black Powder",
   "es": "Pólvora negra",
   "ar": "بارود أسود",
   "sq": "Pluhur i zi"
  },
  "tier": 3,
  "category": "intermediate",
  "icon": "black-powder.png",
  "selectable": false
 },
 {
  "id": "portable-miner",
  "name": {
   "fr": "Foreuse portable",
   "en": "Portable Miner",
   "es": "Minero portátil",
   "ar": "معدّن محمول",
   "sq": "Minator portativ"
  },
  "tier": 0,
  "category": "intermediate",
  "icon": "portable-miner.png",
  "selectable": false
 },
 {
  "id": "iron-ingot",
  "name": {
   "fr": "Lingot de fer",
   "en": "Iron Ingot",
   "es": "Lingote de hierro",
   "ar": "سبيكة حديد",
   "sq": "Shufër hekuri"
  },
  "tier": 0,
  "category": "ingot",
  "icon": "iron-ingot.png",
  "selectable": true
 },
 {
  "id": "copper-ingot",
  "name": {
   "fr": "Lingot de cuivre",
   "en": "Copper Ingot",
   "es": "Lingote de cobre",
   "ar": "سبيكة نحاس",
   "sq": "Shufër bakri"
  },
  "tier": 0,
  "category": "ingot",
  "icon": "copper-ingot.png",
  "selectable": true
 },
 {
  "id": "steel-ingot",
  "name": {
   "fr": "Lingot d’acier",
   "en": "Steel Ingot",
   "es": "Lingote de acero",
   "ar": "سبيكة فولاذ",
   "sq": "Shufër çeliku"
  },
  "tier": 3,
  "category": "ingot",
  "icon": "steel-ingot.png",
  "selectable": true
 },
 {
  "id": "caterium-ingot",
  "name": {
   "fr": "Lingot de caterium",
   "en": "Caterium Ingot",
   "es": "Lingote de caterio",
   "ar": "سبيكة كاتيريوم",
   "sq": "Shufër kateriumi"
  },
  "tier": 3,
  "category": "ingot",
  "icon": "caterium-ingot.png",
  "selectable": true
 },
 {
  "id": "aluminum-ingot",
  "name": {
   "fr": "Lingot d’aluminium",
   "en": "Aluminum Ingot",
   "es": "Lingote de aluminio",
   "ar": "سبيكة ألمنيوم",
   "sq": "Shufër alumini"
  },
  "tier": 7,
  "category": "ingot",
  "icon": "aluminum-ingot.png",
  "selectable": true
 },
 {
  "id": "ficsite-ingot",
  "name": {
   "fr": "Lingot de ficsite",
   "en": "Ficsite Ingot",
   "es": "Lingote de ficsita",
   "ar": "سبيكة فيكسايت",
   "sq": "Shufër fiksiti"
  },
  "tier": 9,
  "category": "ingot",
  "icon": "ficsite-ingot.png",
  "selectable": true
 },
 {
  "id": "iron-plate",
  "name": {
   "fr": "Plaque de fer",
   "en": "Iron Plate",
   "es": "Placa de hierro",
   "ar": "صفيحة حديد",
   "sq": "Pllakë hekuri"
  },
  "tier": 0,
  "category": "basic",
  "icon": "iron-plate.png",
  "selectable": true
 },
 {
  "id": "iron-rod",
  "name": {
   "fr": "Tige de fer",
   "en": "Iron Rod",
   "es": "Varilla de hierro",
   "ar": "قضيب حديد",
   "sq": "Shufër hekuri e hollë"
  },
  "tier": 0,
  "category": "basic",
  "icon": "iron-rod.png",
  "selectable": true
 },
 {
  "id": "screws",
  "name": {
   "fr": "Vis",
   "en": "Screws",
   "es": "Tornillos",
   "ar": "براغي",
   "sq": "Vida"
  },
  "tier": 0,
  "category": "basic",
  "icon": "screws.png",
  "selectable": true
 },
 {
  "id": "reinforced-iron-plate",
  "name": {
   "fr": "Plaque de fer renforcée",
   "en": "Reinforced Iron Plate",
   "es": "Placa de hierro reforzada",
   "ar": "صفيحة حديد مقواة",
   "sq": "Pllakë hekuri e përforcuar"
  },
  "tier": 0,
  "category": "basic",
  "icon": "reinforced-iron-plate.png",
  "selectable": true
 },
 {
  "id": "modular-frame",
  "name": {
   "fr": "Cadre modulaire",
   "en": "Modular Frame",
   "es": "Marco modular",
   "ar": "إطار معياري",
   "sq": "Kornizë modulare"
  },
  "tier": 2,
  "category": "mechanical",
  "icon": "modular-frame.png",
  "selectable": true
 },
 {
  "id": "copper-sheet",
  "name": {
   "fr": "Feuille de cuivre",
   "en": "Copper Sheet",
   "es": "Lámina de cobre",
   "ar": "لوح نحاس",
   "sq": "Fletë bakri"
  },
  "tier": 2,
  "category": "basic",
  "icon": "copper-sheet.png",
  "selectable": true
 },
 {
  "id": "wire",
  "name": {
   "fr": "Fil électrique",
   "en": "Wire",
   "es": "Cable",
   "ar": "سلك",
   "sq": "Tel"
  },
  "tier": 0,
  "category": "basic",
  "icon": "wire.png",
  "selectable": true
 },
 {
  "id": "cable",
  "name": {
   "fr": "Câble",
   "en": "Cable",
   "es": "Cable grueso",
   "ar": "كابل",
   "sq": "Kabllo"
  },
  "tier": 0,
  "category": "basic",
  "icon": "cable.png",
  "selectable": true
 },
 {
  "id": "concrete",
  "name": {
   "fr": "Béton",
   "en": "Concrete",
   "es": "Hormigón",
   "ar": "خرسانة",
   "sq": "Beton"
  },
  "tier": 0,
  "category": "basic",
  "icon": "concrete.png",
  "selectable": true
 },
 {
  "id": "silica",
  "name": {
   "fr": "Silice",
   "en": "Silica",
   "es": "Sílice",
   "ar": "سيليكا",
   "sq": "Silicë"
  },
  "tier": 3,
  "category": "basic",
  "icon": "silica.png",
  "selectable": true
 },
 {
  "id": "quartz-crystal",
  "name": {
   "fr": "Cristal de quartz",
   "en": "Quartz Crystal",
   "es": "Cristal de cuarzo",
   "ar": "بلورة كوارتز",
   "sq": "Kristal kuarci"
  },
  "tier": 3,
  "category": "basic",
  "icon": "quartz-crystal.png",
  "selectable": true
 },
 {
  "id": "quickwire",
  "name": {
   "fr": "Fil rapide",
   "en": "Quickwire",
   "es": "Cable rápido",
   "ar": "سلك سريع",
   "sq": "Tel i shpejtë"
  },
  "tier": 3,
  "category": "basic",
  "icon": "quickwire.png",
  "selectable": true
 },
 {
  "id": "steel-beam",
  "name": {
   "fr": "Poutre en acier",
   "en": "Steel Beam",
   "es": "Viga de acero",
   "ar": "عارضة فولاذية",
   "sq": "Tra çeliku"
  },
  "tier": 3,
  "category": "mechanical",
  "icon": "steel-beam.png",
  "selectable": true
 },
 {
  "id": "steel-pipe",
  "name": {
   "fr": "Tuyau en acier",
   "en": "Steel Pipe",
   "es": "Tubo de acero",
   "ar": "أنبوب فولاذي",
   "sq": "Tub çeliku"
  },
  "tier": 3,
  "category": "mechanical",
  "icon": "steel-pipe.png",
  "selectable": true
 },
 {
  "id": "encased-industrial-beam",
  "name": {
   "fr": "Poutre industrielle gainée",
   "en": "Encased Industrial Beam",
   "es": "Viga industrial encapsulada",
   "ar": "عارضة صناعية مغلفة",
   "sq": "Tra industrial i veshur"
  },
  "tier": 4,
  "category": "mechanical",
  "icon": "encased-industrial-beam.png",
  "selectable": true
 },
 {
  "id": "heavy-modular-frame",
  "name": {
   "fr": "Cadre modulaire lourd",
   "en": "Heavy Modular Frame",
   "es": "Marco modular pesado",
   "ar": "إطار معياري ثقيل",
   "sq": "Kornizë modulare e rëndë"
  },
  "tier": 5,
  "category": "mechanical",
  "icon": "heavy-modular-frame.png",
  "selectable": true
 },
 {
  "id": "fused-modular-frame",
  "name": {
   "fr": "Cadre modulaire fusionné",
   "en": "Fused Modular Frame",
   "es": "Marco modular fusionado",
   "ar": "إطار معياري منصهر",
   "sq": "Kornizë modulare e shkrirë"
  },
  "tier": 7,
  "category": "mechanical",
  "icon": "fused-modular-frame.png",
  "selectable": true
 },
 {
  "id": "aluminum-casing",
  "name": {
   "fr": "Boîtier en aluminium",
   "en": "Aluminum Casing",
   "es": "Carcasa de aluminio",
   "ar": "غلاف ألمنيوم",
   "sq": "Karkasë alumini"
  },
  "tier": 7,
  "category": "mechanical",
  "icon": "aluminum-casing.png",
  "selectable": true
 },
 {
  "id": "alclad-aluminum-sheet",
  "name": {
   "fr": "Tôle d’aluminium alclad",
   "en": "Alclad Aluminum Sheet",
   "es": "Lámina de aluminio alclad",
   "ar": "لوح ألمنيوم مكسو",
   "sq": "Fletë alumini alklad"
  },
  "tier": 7,
  "category": "basic",
  "icon": "alclad-aluminum-sheet.png",
  "selectable": true
 },
 {
  "id": "heat-sink",
  "name": {
   "fr": "Dissipateur thermique",
   "en": "Heat Sink",
   "es": "Disipador de calor",
   "ar": "مشتت حراري",
   "sq": "Radiator nxehtësie"
  },
  "tier": 7,
  "category": "mechanical",
  "icon": "heat-sink.png",
  "selectable": true
 },
 {
  "id": "cooling-system",
  "name": {
   "fr": "Système de refroidissement",
   "en": "Cooling System",
   "es": "Sistema de refrigeración",
   "ar": "نظام تبريد",
   "sq": "Sistem ftohjeje"
  },
  "tier": 7,
  "category": "mechanical",
  "icon": "cooling-system.png",
  "selectable": true
 },
 {
  "id": "empty-canister",
  "name": {
   "fr": "Bidon vide",
   "en": "Empty Canister",
   "es": "Bidón vacío",
   "ar": "علبة فارغة",
   "sq": "Kanistër bosh"
  },
  "tier": 5,
  "category": "basic",
  "icon": "empty-canister.png",
  "selectable": true
 },
 {
  "id": "empty-fluid-tank",
  "name": {
   "fr": "Réservoir de fluide vide",
   "en": "Empty Fluid Tank",
   "es": "Tanque de fluido vacío",
   "ar": "خزان سوائل فارغ",
   "sq": "Depozitë lëngu bosh"
  },
  "tier": 7,
  "category": "basic",
  "icon": "empty-fluid-tank.png",
  "selectable": true
 },
 {
  "id": "fabric",
  "name": {
   "fr": "Tissu",
   "en": "Fabric",
   "es": "Tela",
   "ar": "قماش",
   "sq": "Pëlhurë"
  },
  "tier": 2,
  "category": "basic",
  "icon": "fabric.png",
  "selectable": true
 },
 {
  "id": "biomass",
  "name": {
   "fr": "Biomasse",
   "en": "Biomass",
   "es": "Biomasa",
   "ar": "كتلة حيوية",
   "sq": "Biomasë"
  },
  "tier": 0,
  "category": "basic",
  "icon": "biomass.png",
  "selectable": true
 },
 {
  "id": "solid-biofuel",
  "name": {
   "fr": "Biocarburant solide",
   "en": "Solid Biofuel",
   "es": "Biocombustible sólido",
   "ar": "وقود حيوي صلب",
   "sq": "Biokarburant i ngurtë"
  },
  "tier": 2,
  "category": "petrochemical",
  "icon": "solid-biofuel.png",
  "selectable": true
 },
 {
  "id": "liquid-biofuel",
  "name": {
   "fr": "Biocarburant liquide",
   "en": "Liquid Biofuel",
   "es": "Biocombustible líquido",
   "ar": "وقود حيوي سائل",
   "sq": "Biokarburant i lëngshëm"
  },
  "tier": 5,
  "category": "petrochemical",
  "icon": "liquid-biofuel.png",
  "selectable": true,
  "fluid": true
 },
 {
  "id": "alien-dna-capsule",
  "name": {
   "fr": "Capsule d’ADN alien",
   "en": "Alien DNA Capsule",
   "es": "Cápsula de ADN alienígena",
   "ar": "كبسولة حمض نووي فضائي",
   "sq": "Kapsulë ADN-je aliene"
  },
  "tier": 3,
  "category": "basic",
  "icon": "alien-dna-capsule.png",
  "selectable": false
 },
 {
  "id": "polymer-resin",
  "name": {
   "fr": "Résine polymère",
   "en": "Polymer Resin",
   "es": "Resina polimérica",
   "ar": "راتنج بوليمر",
   "sq": "Rrëshirë polimeri"
  },
  "tier": 5,
  "category": "petrochemical",
  "icon": "polymer-resin.png",
  "selectable": true
 },
 {
  "id": "plastic",
  "name": {
   "fr": "Plastique",
   "en": "Plastic",
   "es": "Plástico",
   "ar": "بلاستيك",
   "sq": "Plastikë"
  },
  "tier": 5,
  "category": "petrochemical",
  "icon": "plastic.png",
  "selectable": true
 },
 {
  "id": "rubber",
  "name": {
   "fr": "Caoutchouc",
   "en": "Rubber",
   "es": "Goma",
   "ar": "مطاط",
   "sq": "Gomë"
  },
  "tier": 5,
  "category": "petrochemical",
  "icon": "rubber.png",
  "selectable": true
 },
 {
  "id": "petroleum-coke",
  "name": {
   "fr": "Coke de pétrole",
   "en": "Petroleum Coke",
   "es": "Coque de petróleo",
   "ar": "فحم بترولي",
   "sq": "Koks nafte"
  },
  "tier": 5,
  "category": "petrochemical",
  "icon": "petroleum-coke.png",
  "selectable": true
 },
 {
  "id": "compacted-coal",
  "name": {
   "fr": "Charbon compacté",
   "en": "Compacted Coal",
   "es": "Carbón compactado",
   "ar": "فحم مضغوط",
   "sq": "Qymyr i ngjeshur"
  },
  "tier": 3,
  "category": "petrochemical",
  "icon": "compacted-coal.png",
  "selectable": true
 },
 {
  "id": "heavy-oil-residue",
  "name": {
   "fr": "Résidu de pétrole lourd",
   "en": "Heavy Oil Residue",
   "es": "Residuo de petróleo pesado",
   "ar": "بقايا نفط ثقيلة",
   "sq": "Mbetje nafte e rëndë"
  },
  "tier": 5,
  "category": "petrochemical",
  "icon": "heavy-oil-residue.png",
  "selectable": true,
  "fluid": true
 },
 {
  "id": "fuel",
  "name": {
   "fr": "Carburant",
   "en": "Fuel",
   "es": "Combustible",
   "ar": "وقود",
   "sq": "Karburant"
  },
  "tier": 5,
  "category": "petrochemical",
  "icon": "fuel.png",
  "selectable": true,
  "fluid": true
 },
 {
  "id": "turbofuel",
  "name": {
   "fr": "Turbocarburant",
   "en": "Turbofuel",
   "es": "Turbocombustible",
   "ar": "وقود توربو",
   "sq": "Turbokarburant"
  },
  "tier": 5,
  "category": "petrochemical",
  "icon": "turbofuel.png",
  "selectable": true,
  "fluid": true
 },
 {
  "id": "rocket-fuel",
  "name": {
   "fr": "Carburant de fusée",
   "en": "Rocket Fuel",
   "es": "Combustible de cohete",
   "ar": "وقود صواريخ",
   "sq": "Karburant rakete"
  },
  "tier": 7,
  "category": "petrochemical",
  "icon": "rocket-fuel.png",
  "selectable": true,
  "fluid": true
 },
 {
  "id": "ionized-fuel",
  "name": {
   "fr": "Carburant ionisé",
   "en": "Ionized Fuel",
   "es": "Combustible ionizado",
   "ar": "وقود مؤين",
   "sq": "Karburant i jonizuar"
  },
  "tier": 8,
  "category": "petrochemical",
  "icon": "ionized-fuel.png",
  "selectable": true,
  "fluid": true
 },
 {
  "id": "alumina-solution",
  "name": {
   "fr": "Solution d’alumine",
   "en": "Alumina Solution",
   "es": "Solución de alúmina",
   "ar": "محلول الألومينا",
   "sq": "Tretësirë alumine"
  },
  "tier": 7,
  "category": "fluid",
  "icon": "alumina-solution.png",
  "selectable": true,
  "fluid": true
 },
 {
  "id": "aluminum-scrap",
  "name": {
   "fr": "Rebut d’aluminium",
   "en": "Aluminum Scrap",
   "es": "Chatarra de aluminio",
   "ar": "خردة ألمنيوم",
   "sq": "Mbetje alumini"
  },
  "tier": 7,
  "category": "basic",
  "icon": "aluminum-scrap.png",
  "selectable": true
 },
 {
  "id": "sulfuric-acid",
  "name": {
   "fr": "Acide sulfurique",
   "en": "Sulfuric Acid",
   "es": "Ácido sulfúrico",
   "ar": "حمض الكبريتيك",
   "sq": "Acid sulfurik"
  },
  "tier": 7,
  "category": "fluid",
  "icon": "sulfuric-acid.png",
  "selectable": true,
  "fluid": true
 },
 {
  "id": "nitric-acid",
  "name": {
   "fr": "Acide nitrique",
   "en": "Nitric Acid",
   "es": "Ácido nítrico",
   "ar": "حمض النيتريك",
   "sq": "Acid nitrik"
  },
  "tier": 7,
  "category": "fluid",
  "icon": "nitric-acid.png",
  "selectable": true,
  "fluid": true
 },
 {
  "id": "circuit-board",
  "name": {
   "fr": "Circuit imprimé",
   "en": "Circuit Board",
   "es": "Placa de circuito",
   "ar": "لوحة دوائر",
   "sq": "Pllakë qarku"
  },
  "tier": 5,
  "category": "electronic",
  "icon": "circuit-board.png",
  "selectable": true
 },
 {
  "id": "ai-limiter",
  "name": {
   "fr": "Limiteur d’IA",
   "en": "AI Limiter",
   "es": "Limitador de IA",
   "ar": "محدد ذكاء اصطناعي",
   "sq": "Kufizues IA"
  },
  "tier": 5,
  "category": "electronic",
  "icon": "ai-limiter.png",
  "selectable": true
 },
 {
  "id": "high-speed-connector",
  "name": {
   "fr": "Connecteur haute vitesse",
   "en": "High-Speed Connector",
   "es": "Conector de alta velocidad",
   "ar": "موصل عالي السرعة",
   "sq": "Lidhës me shpejtësi të lartë"
  },
  "tier": 5,
  "category": "electronic",
  "icon": "high-speed-connector.png",
  "selectable": true
 },
 {
  "id": "computer",
  "name": {
   "fr": "Ordinateur",
   "en": "Computer",
   "es": "Ordenador",
   "ar": "حاسوب",
   "sq": "Kompjuter"
  },
  "tier": 5,
  "category": "electronic",
  "icon": "computer.png",
  "selectable": true
 },
 {
  "id": "supercomputer",
  "name": {
   "fr": "Superordinateur",
   "en": "Supercomputer",
   "es": "Superordenador",
   "ar": "حاسوب فائق",
   "sq": "Superkompjuter"
  },
  "tier": 7,
  "category": "electronic",
  "icon": "supercomputer.png",
  "selectable": true
 },
 {
  "id": "crystal-oscillator",
  "name": {
   "fr": "Oscillateur à cristal",
   "en": "Crystal Oscillator",
   "es": "Oscilador de cristal",
   "ar": "مذبذب بلوري",
   "sq": "Oshilator kristali"
  },
  "tier": 5,
  "category": "electronic",
  "icon": "crystal-oscillator.png",
  "selectable": true
 },
 {
  "id": "radio-control-unit",
  "name": {
   "fr": "Unité de radiocommande",
   "en": "Radio Control Unit",
   "es": "Unidad de radiocontrol",
   "ar": "وحدة تحكم لاسلكي",
   "sq": "Njësi radiokontrolli"
  },
  "tier": 7,
  "category": "electronic",
  "icon": "radio-control-unit.png",
  "selectable": true
 },
 {
  "id": "stator",
  "name": {
   "fr": "Stator",
   "en": "Stator",
   "es": "Estátor",
   "ar": "عضو ثابت",
   "sq": "Stator"
  },
  "tier": 4,
  "category": "mechanical",
  "icon": "stator.png",
  "selectable": true
 },
 {
  "id": "rotor",
  "name": {
   "fr": "Rotor",
   "en": "Rotor",
   "es": "Rotor",
   "ar": "دوار",
   "sq": "Rotor"
  },
  "tier": 2,
  "category": "mechanical",
  "icon": "rotor.png",
  "selectable": true
 },
 {
  "id": "motor",
  "name": {
   "fr": "Moteur",
   "en": "Motor",
   "es": "Motor",
   "ar": "محرك",
   "sq": "Motor"
  },
  "tier": 4,
  "category": "mechanical",
  "icon": "motor.png",
  "selectable": true
 },
 {
  "id": "turbo-motor",
  "name": {
   "fr": "Turbomoteur",
   "en": "Turbo Motor",
   "es": "Turbomotor",
   "ar": "محرك توربو",
   "sq": "Turbomotor"
  },
  "tier": 7,
  "category": "mechanical",
  "icon": "turbo-motor.png",
  "selectable": true
 },
 {
  "id": "electromagnetic-control-rod",
  "name": {
   "fr": "Barre de contrôle électromagnétique",
   "en": "Electromagnetic Control Rod",
   "es": "Varilla de control electromagnético",
   "ar": "قضيب تحكم كهرومغناطيسي",
   "sq": "Shufër kontrolli elektromagnetik"
  },
  "tier": 7,
  "category": "electronic",
  "icon": "electromagnetic-control-rod.png",
  "selectable": true
 },
 {
  "id": "battery",
  "name": {
   "fr": "Batterie",
   "en": "Battery",
   "es": "Batería",
   "ar": "بطارية",
   "sq": "Bateri"
  },
  "tier": 7,
  "category": "electronic",
  "icon": "battery.png",
  "selectable": true
 },
 {
  "id": "pressure-conversion-cube",
  "name": {
   "fr": "Cube de conversion de pression",
   "en": "Pressure Conversion Cube",
   "es": "Cubo de conversión de presión",
   "ar": "مكعب تحويل الضغط",
   "sq": "Kub konvertimi presioni"
  },
  "tier": 7,
  "category": "mechanical",
  "icon": "pressure-conversion-cube.png",
  "selectable": true
 },
 {
  "id": "copper-powder",
  "name": {
   "fr": "Poudre de cuivre",
   "en": "Copper Powder",
   "es": "Polvo de cobre",
   "ar": "مسحوق نحاس",
   "sq": "Pluhur bakri"
  },
  "tier": 7,
  "category": "basic",
  "icon": "copper-powder.png",
  "selectable": true
 },
 {
  "id": "power-shard",
  "name": {
   "fr": "Éclat d’énergie",
   "en": "Power Shard",
   "es": "Fragmento de energía",
   "ar": "شظية طاقة",
   "sq": "Copëz energjie"
  },
  "tier": 1,
  "category": "electronic",
  "icon": "power-shard.png",
  "selectable": true
 },
 {
  "id": "encased-uranium-cell",
  "name": {
   "fr": "Cellule d’uranium gainée",
   "en": "Encased Uranium Cell",
   "es": "Celda de uranio encapsulada",
   "ar": "خلية يورانيوم مغلفة",
   "sq": "Qelizë uraniumi e veshur"
  },
  "tier": 8,
  "category": "nuclear",
  "icon": "encased-uranium-cell.png",
  "selectable": true
 },
 {
  "id": "non-fissile-uranium",
  "name": {
   "fr": "Uranium non fissile",
   "en": "Non-Fissile Uranium",
   "es": "Uranio no fisible",
   "ar": "يورانيوم غير انشطاري",
   "sq": "Uranium jofisil"
  },
  "tier": 8,
  "category": "nuclear",
  "icon": "non-fissile-uranium.png",
  "selectable": true
 },
 {
  "id": "plutonium-pellet",
  "name": {
   "fr": "Pastille de plutonium",
   "en": "Plutonium Pellet",
   "es": "Pastilla de plutonio",
   "ar": "حبيبة بلوتونيوم",
   "sq": "Kokërr plutoniumi"
  },
  "tier": 8,
  "category": "nuclear",
  "icon": "plutonium-pellet.png",
  "selectable": true
 },
 {
  "id": "encased-plutonium-cell",
  "name": {
   "fr": "Cellule de plutonium gainée",
   "en": "Encased Plutonium Cell",
   "es": "Celda de plutonio encapsulada",
   "ar": "خلية بلوتونيوم مغلفة",
   "sq": "Qelizë plutoniumi e veshur"
  },
  "tier": 8,
  "category": "nuclear",
  "icon": "encased-plutonium-cell.png",
  "selectable": true
 },
 {
  "id": "uranium-fuel-rod",
  "name": {
   "fr": "Barre de combustible d’uranium",
   "en": "Uranium Fuel Rod",
   "es": "Varilla de combustible de uranio",
   "ar": "قضيب وقود يورانيوم",
   "sq": "Shufër karburanti uraniumi"
  },
  "tier": 8,
  "category": "nuclear",
  "icon": "uranium-fuel-rod.png",
  "selectable": true
 },
 {
  "id": "plutonium-fuel-rod",
  "name": {
   "fr": "Barre de combustible de plutonium",
   "en": "Plutonium Fuel Rod",
   "es": "Varilla de combustible de plutonio",
   "ar": "قضيب وقود بلوتونيوم",
   "sq": "Shufër karburanti plutoniumi"
  },
  "tier": 8,
  "category": "nuclear",
  "icon": "plutonium-fuel-rod.png",
  "selectable": true
 },
 {
  "id": "ficsonium",
  "name": {
   "fr": "Ficsonium",
   "en": "Ficsonium",
   "es": "Ficsonio",
   "ar": "فيكسونيوم",
   "sq": "Fiksonium"
  },
  "tier": 9,
  "category": "nuclear",
  "icon": "ficsonium.png",
  "selectable": true
 },
 {
  "id": "ficsonium-fuel-rod",
  "name": {
   "fr": "Barre de combustible de ficsonium",
   "en": "Ficsonium Fuel Rod",
   "es": "Varilla de combustible de ficsonio",
   "ar": "قضيب وقود فيكسونيوم",
   "sq": "Shufër karburanti fiksoniumi"
  },
  "tier": 9,
  "category": "nuclear",
  "icon": "ficsonium-fuel-rod.png",
  "selectable": true
 },
 {
  "id": "uranium-waste",
  "name": {
   "fr": "Déchets d’uranium",
   "en": "Uranium Waste",
   "es": "Residuos de uranio",
   "ar": "نفايات يورانيوم",
   "sq": "Mbetje uraniumi"
  },
  "tier": 8,
  "category": "nuclear",
  "icon": "uranium-waste.png",
  "selectable": true
 },
 {
  "id": "plutonium-waste",
  "name": {
   "fr": "Déchets de plutonium",
   "en": "Plutonium Waste",
   "es": "Residuos de plutonio",
   "ar": "نفايات بلوتونيوم",
   "sq": "Mbetje plutoniumi"
  },
  "tier": 8,
  "category": "nuclear",
  "icon": "plutonium-waste.png",
  "selectable": true
 },
 {
  "id": "reanimated-sam",
  "name": {
   "fr": "SAM réanimé",
   "en": "Reanimated SAM",
   "es": "SAM reanimado",
   "ar": "SAM مُعاد إحياؤه",
   "sq": "SAM i ringjallur"
  },
  "tier": 9,
  "category": "quantum",
  "icon": "reanimated-sam.png",
  "selectable": true
 },
 {
  "id": "sam-fluctuator",
  "name": {
   "fr": "Fluctuateur SAM",
   "en": "SAM Fluctuator",
   "es": "Fluctuador SAM",
   "ar": "مذبذب SAM",
   "sq": "Luhatës SAM"
  },
  "tier": 9,
  "category": "quantum",
  "icon": "sam-fluctuator.png",
  "selectable": true
 },
 {
  "id": "diamonds",
  "name": {
   "fr": "Diamants",
   "en": "Diamonds",
   "es": "Diamantes",
   "ar": "ألماس",
   "sq": "Diamante"
  },
  "tier": 9,
  "category": "quantum",
  "icon": "diamonds.png",
  "selectable": true
 },
 {
  "id": "time-crystal",
  "name": {
   "fr": "Cristal temporel",
   "en": "Time Crystal",
   "es": "Cristal temporal",
   "ar": "بلورة زمنية",
   "sq": "Kristal kohe"
  },
  "tier": 9,
  "category": "quantum",
  "icon": "time-crystal.png",
  "selectable": true
 },
 {
  "id": "dark-matter-crystal",
  "name": {
   "fr": "Cristal de matière noire",
   "en": "Dark Matter Crystal",
   "es": "Cristal de materia oscura",
   "ar": "بلورة مادة مظلمة",
   "sq": "Kristal lënde të errët"
  },
  "tier": 9,
  "category": "quantum",
  "icon": "dark-matter-crystal.png",
  "selectable": true
 },
 {
  "id": "dark-matter-residue",
  "name": {
   "fr": "Résidu de matière noire",
   "en": "Dark Matter Residue",
   "es": "Residuo de materia oscura",
   "ar": "بقايا مادة مظلمة",
   "sq": "Mbetje lënde të errët"
  },
  "tier": 9,
  "category": "quantum",
  "icon": "dark-matter-residue.png",
  "selectable": true,
  "fluid": true
 },
 {
  "id": "excited-photonic-matter",
  "name": {
   "fr": "Matière photonique excitée",
   "en": "Excited Photonic Matter",
   "es": "Materia fotónica excitada",
   "ar": "مادة فوتونية مثارة",
   "sq": "Lëndë fotonike e ngacmuar"
  },
  "tier": 9,
  "category": "quantum",
  "icon": "excited-photonic-matter.png",
  "selectable": true,
  "fluid": true
 },
 {
  "id": "ficsite-trigon",
  "name": {
   "fr": "Trigone de ficsite",
   "en": "Ficsite Trigon",
   "es": "Trígono de ficsita",
   "ar": "مثلث فيكسايت",
   "sq": "Trigon fiksiti"
  },
  "tier": 9,
  "category": "quantum",
  "icon": "ficsite-trigon.png",
  "selectable": true
 },
 {
  "id": "superposition-oscillator",
  "name": {
   "fr": "Oscillateur de superposition",
   "en": "Superposition Oscillator",
   "es": "Oscilador de superposición",
   "ar": "مذبذب تراكب",
   "sq": "Oshilator mbivendosjeje"
  },
  "tier": 9,
  "category": "quantum",
  "icon": "superposition-oscillator.png",
  "selectable": true
 },
 {
  "id": "neural-quantum-processor",
  "name": {
   "fr": "Processeur neuro-quantique",
   "en": "Neural-Quantum Processor",
   "es": "Procesador neurocuántico",
   "ar": "معالج عصبي كمومي",
   "sq": "Procesor neuro-kuantik"
  },
  "tier": 9,
  "category": "quantum",
  "icon": "neural-quantum-processor.png",
  "selectable": true
 },
 {
  "id": "singularity-cell",
  "name": {
   "fr": "Cellule de singularité",
   "en": "Singularity Cell",
   "es": "Celda de singularidad",
   "ar": "خلية تفرد",
   "sq": "Qelizë singulariteti"
  },
  "tier": 9,
  "category": "quantum",
  "icon": "singularity-cell.png",
  "selectable": true
 },
 {
  "id": "alien-power-matrix",
  "name": {
   "fr": "Matrice d’énergie alien",
   "en": "Alien Power Matrix",
   "es": "Matriz de energía alienígena",
   "ar": "مصفوفة طاقة فضائية",
   "sq": "Matricë energjie aliene"
  },
  "tier": 9,
  "category": "quantum",
  "icon": "alien-power-matrix.png",
  "selectable": true
 },
 {
  "id": "smart-plating",
  "name": {
   "fr": "Plaque intelligente",
   "en": "Smart Plating",
   "es": "Blindaje inteligente",
   "ar": "تصفيح ذكي",
   "sq": "Veshje inteligjente"
  },
  "tier": 2,
  "category": "space-elevator",
  "icon": "smart-plating.png",
  "selectable": true
 },
 {
  "id": "versatile-framework",
  "name": {
   "fr": "Structure polyvalente",
   "en": "Versatile Framework",
   "es": "Estructura versátil",
   "ar": "هيكل متعدد الاستخدامات",
   "sq": "Strukturë shumëpërdorimëshe"
  },
  "tier": 3,
  "category": "space-elevator",
  "icon": "versatile-framework.png",
  "selectable": true
 },
 {
  "id": "automated-wiring",
  "name": {
   "fr": "Câblage automatisé",
   "en": "Automated Wiring",
   "es": "Cableado automatizado",
   "ar": "أسلاك آلية",
   "sq": "Kabllim i automatizuar"
  },
  "tier": 4,
  "category": "space-elevator",
  "icon": "automated-wiring.png",
  "selectable": true
 },
 {
  "id": "modular-engine",
  "name": {
   "fr": "Moteur modulaire",
   "en": "Modular Engine",
   "es": "Motor modular",
   "ar": "محرك معياري",
   "sq": "Motor modular"
  },
  "tier": 6,
  "category": "space-elevator",
  "icon": "modular-engine.png",
  "selectable": true
 },
 {
  "id": "adaptive-control-unit",
  "name": {
   "fr": "Unité de contrôle adaptative",
   "en": "Adaptive Control Unit",
   "es": "Unidad de control adaptativa",
   "ar": "وحدة تحكم تكيفية",
   "sq": "Njësi kontrolli adaptive"
  },
  "tier": 6,
  "category": "space-elevator",
  "icon": "adaptive-control-unit.png",
  "selectable": true
 },
 {
  "id": "magnetic-field-generator",
  "name": {
   "fr": "Générateur de champ magnétique",
   "en": "Magnetic Field Generator",
   "es": "Generador de campo magnético",
   "ar": "مولد مجال مغناطيسي",
   "sq": "Gjenerator fushe magnetike"
  },
  "tier": 8,
  "category": "space-elevator",
  "icon": "magnetic-field-generator.png",
  "selectable": true
 },
 {
  "id": "assembly-director-system",
  "name": {
   "fr": "Système directeur d’assemblage",
   "en": "Assembly Director System",
   "es": "Sistema director de ensamblaje",
   "ar": "نظام مدير التجميع",
   "sq": "Sistem drejtues montimi"
  },
  "tier": 8,
  "category": "space-elevator",
  "icon": "assembly-director-system.png",
  "selectable": true
 },
 {
  "id": "thermal-propulsion-rocket",
  "name": {
   "fr": "Fusée à propulsion thermique",
   "en": "Thermal Propulsion Rocket",
   "es": "Cohete de propulsión térmica",
   "ar": "صاروخ دفع حراري",
   "sq": "Raketë shtytjeje termike"
  },
  "tier": 8,
  "category": "space-elevator",
  "icon": "thermal-propulsion-rocket.png",
  "selectable": true
 },
 {
  "id": "nuclear-pasta",
  "name": {
   "fr": "Pâte nucléaire",
   "en": "Nuclear Pasta",
   "es": "Pasta nuclear",
   "ar": "معكرونة نووية",
   "sq": "Pastë bërthamore"
  },
  "tier": 8,
  "category": "space-elevator",
  "icon": "nuclear-pasta.png",
  "selectable": true
 },
 {
  "id": "biochemical-sculptor",
  "name": {
   "fr": "Sculpteur biochimique",
   "en": "Biochemical Sculptor",
   "es": "Escultor bioquímico",
   "ar": "نحات كيميائي حيوي",
   "sq": "Skulptor biokimik"
  },
  "tier": 9,
  "category": "space-elevator",
  "icon": "biochemical-sculptor.png",
  "selectable": true
 },
 {
  "id": "ballistic-warp-drive",
  "name": {
   "fr": "Propulseur de distorsion balistique",
   "en": "Ballistic Warp Drive",
   "es": "Motor de curvatura balístico",
   "ar": "محرك اعوجاج باليستي",
   "sq": "Motor deformimi balistik"
  },
  "tier": 9,
  "category": "space-elevator",
  "icon": "ballistic-warp-drive.png",
  "selectable": true
 },
 {
  "id": "ai-expansion-server",
  "name": {
   "fr": "Serveur d’expansion IA",
   "en": "AI Expansion Server",
   "es": "Servidor de expansión de IA",
   "ar": "خادم توسع ذكاء اصطناعي",
   "sq": "Server zgjerimi IA"
  },
  "tier": 9,
  "category": "space-elevator",
  "icon": "ai-expansion-server.png",
  "selectable": true
 }
];
if (typeof module !== 'undefined') module.exports = { SAT_ITEMS };
