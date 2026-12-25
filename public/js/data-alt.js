/* Satisfactory — données générées depuis le wiki officiel satisfactory.wiki.gg
   (Template:DocsItems.json / DocsRecipes.json / DocsBuildings.json, branche stable,
   récupérés le 2026-12-25) + tables de traduction FR/ES/AR/SQ (approximatives hors EN/FR).
   Format : const globales navigateur ; en Node, charger via vm (voir tests/engine.test.mjs)
   ou require() grâce à l'export conditionnel en fin de fichier. */
/* 113 recettes alternatives : 108 marquées "alternate" dans les données du wiki
   + 5 transmutations du convertisseur (produit = matière première, hors calculateur).
   101 utilisables dans le calculateur ; 12 non utilisables : produit hors des 97 objets
   (foreuse portable, carburant conditionné, poudre noire, charbon x2, 5 transmutations)
   ou déjà recette standard (résidu de pétrole lourd, résine polymère).
   Noms FR/ES/AR/SQ traduits mot à mot depuis l'EN (approximatif, non officiel). */
const SAT_ALT_CATEGORIES = {
 "ingots-raw": {
  "fr": "Lingots et matériaux bruts",
  "en": "Ingots & raw materials",
  "es": "Lingotes y materiales brutos",
  "ar": "سبائك ومواد خام",
  "sq": "Shufra dhe materiale të papërpunuara"
 },
 "basic": {
  "fr": "Pièces de base",
  "en": "Basic parts",
  "es": "Piezas básicas",
  "ar": "قطع أساسية",
  "sq": "Pjesë bazë"
 },
 "mechanical": {
  "fr": "Mécanique et structures",
  "en": "Mechanical & structures",
  "es": "Mecánica y estructuras",
  "ar": "ميكانيكا وهياكل",
  "sq": "Mekanikë dhe struktura"
 },
 "electronic": {
  "fr": "Électronique",
  "en": "Electronics",
  "es": "Electrónica",
  "ar": "إلكترونيات",
  "sq": "Elektronikë"
 },
 "petrochemical": {
  "fr": "Pétrochimie et carburants",
  "en": "Petrochemicals & fuels",
  "es": "Petroquímica y combustibles",
  "ar": "بتروكيماويات ووقود",
  "sq": "Petrokimi dhe karburante"
 },
 "nuclear-dark": {
  "fr": "Nucléaire et matière noire",
  "en": "Nuclear & dark matter",
  "es": "Nuclear y materia oscura",
  "ar": "نووي ومادة مظلمة",
  "sq": "Bërthamore dhe lëndë e errët"
 }
};
const SAT_ALT = [
 {
  "id": "adhered-iron-plate",
  "name": {
   "fr": "Plaque de fer adhérente",
   "en": "Adhered Iron Plate",
   "es": "adherido de hierro placa",
   "ar": "ملصق حديدي صفيحة",
   "sq": "i ngjitur hekuri pllakë"
  },
  "product": "reinforced-iron-plate",
  "machine": "assembler",
  "time": 16,
  "inputs": {
   "iron-plate": 3,
   "rubber": 1
  },
  "outputs": {
   "reinforced-iron-plate": 1
  },
  "powerMW": 15,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "alclad-casing",
  "name": {
   "fr": "Boîtiers en alliage Alclad",
   "en": "Alclad Casing",
   "es": "alclad carcasa",
   "ar": "مكسو غلاف",
   "sq": "alklad karkasë"
  },
  "product": "aluminum-casing",
  "machine": "assembler",
  "time": 8,
  "inputs": {
   "aluminum-ingot": 20,
   "copper-ingot": 10
  },
  "outputs": {
   "aluminum-casing": 15
  },
  "powerMW": 15,
  "category": "mechanical",
  "usableInCalc": true
 },
 {
  "id": "aluminum-beam",
  "name": {
   "fr": "Poutre en aluminium",
   "en": "Aluminum Beam",
   "es": "de aluminio viga",
   "ar": "ألمنيوم عارضة",
   "sq": "alumini tra"
  },
  "product": "steel-beam",
  "machine": "constructor",
  "time": 8,
  "inputs": {
   "aluminum-ingot": 3
  },
  "outputs": {
   "steel-beam": 3
  },
  "powerMW": 4,
  "category": "mechanical",
  "usableInCalc": true
 },
 {
  "id": "aluminum-rod",
  "name": {
   "fr": "Barre d'aluminium",
   "en": "Aluminum Rod",
   "es": "de aluminio varilla",
   "ar": "ألمنيوم قضيب",
   "sq": "alumini shufër"
  },
  "product": "iron-rod",
  "machine": "constructor",
  "time": 8,
  "inputs": {
   "aluminum-ingot": 1
  },
  "outputs": {
   "iron-rod": 7
  },
  "powerMW": 4,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "automated-miner",
  "name": {
   "fr": "Mineur automatisé",
   "en": "Automated Miner",
   "es": "automatizado minero",
   "ar": "آلي معدّن",
   "sq": "i automatizuar minator"
  },
  "product": "portable-miner",
  "machine": "assembler",
  "time": 60,
  "inputs": {
   "steel-pipe": 4,
   "iron-plate": 4
  },
  "outputs": {
   "portable-miner": 1
  },
  "powerMW": 15,
  "category": "nuclear-dark",
  "usableInCalc": false
 },
 {
  "id": "automated-speed-wiring",
  "name": {
   "fr": "Filactif automatisé",
   "en": "Automated Speed Wiring",
   "es": "automatizado velocidad cableado",
   "ar": "آلي سرعة أسلاك",
   "sq": "i automatizuar shpejtësie kabllim"
  },
  "product": "automated-wiring",
  "machine": "manufacturer",
  "time": 32,
  "inputs": {
   "stator": 2,
   "wire": 40,
   "high-speed-connector": 1
  },
  "outputs": {
   "automated-wiring": 4
  },
  "powerMW": 55,
  "category": "nuclear-dark",
  "usableInCalc": true
 },
 {
  "id": "basic-iron-ingot",
  "name": {
   "fr": "Lingot de fer basique",
   "en": "Basic Iron Ingot",
   "es": "básico de hierro lingote",
   "ar": "أساسي حديدي سبيكة",
   "sq": "bazik hekuri shufër"
  },
  "product": "iron-ingot",
  "machine": "foundry",
  "time": 12,
  "inputs": {
   "iron-ore": 5,
   "limestone": 8
  },
  "outputs": {
   "iron-ingot": 10
  },
  "powerMW": 16,
  "category": "ingots-raw",
  "usableInCalc": true
 },
 {
  "id": "biocoal",
  "name": {
   "fr": "Charbon de biomasse",
   "en": "Biocoal",
   "es": "biocarbón",
   "ar": "فحم حيوي",
   "sq": "bioqymyr"
  },
  "product": "coal",
  "machine": "constructor",
  "time": 8,
  "inputs": {
   "biomass": 5
  },
  "outputs": {
   "coal": 6
  },
  "powerMW": 4,
  "category": "ingots-raw",
  "usableInCalc": false
 },
 {
  "id": "bolted-frame",
  "name": {
   "fr": "Cadre boulonné",
   "en": "Bolted Frame",
   "es": "atornillado marco",
   "ar": "مثبت بمسامير إطار",
   "sq": "i bulonuar kornizë"
  },
  "product": "modular-frame",
  "machine": "assembler",
  "time": 24,
  "inputs": {
   "reinforced-iron-plate": 3,
   "screws": 56
  },
  "outputs": {
   "modular-frame": 2
  },
  "powerMW": 15,
  "category": "mechanical",
  "usableInCalc": true
 },
 {
  "id": "bolted-iron-plate",
  "name": {
   "fr": "Plaque de fer boulonnée",
   "en": "Bolted Iron Plate",
   "es": "atornillado de hierro placa",
   "ar": "مثبت بمسامير حديدي صفيحة",
   "sq": "i bulonuar hekuri pllakë"
  },
  "product": "reinforced-iron-plate",
  "machine": "assembler",
  "time": 12,
  "inputs": {
   "iron-plate": 18,
   "screws": 50
  },
  "outputs": {
   "reinforced-iron-plate": 3
  },
  "powerMW": 15,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "cast-screws",
  "name": {
   "fr": "Vis moulée",
   "en": "Cast Screws",
   "es": "fundido tornillos",
   "ar": "مصبوب براغي",
   "sq": "i derdhur vida"
  },
  "product": "screws",
  "machine": "constructor",
  "time": 24,
  "inputs": {
   "iron-ingot": 5
  },
  "outputs": {
   "screws": 20
  },
  "powerMW": 4,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "caterium-circuit-board",
  "name": {
   "fr": "Circuit imprimé en caterium",
   "en": "Caterium Circuit Board",
   "es": "de caterio circuito placa",
   "ar": "كاتيريوم دائرة لوحة",
   "sq": "kateriumi qark pllakë"
  },
  "product": "circuit-board",
  "machine": "assembler",
  "time": 48,
  "inputs": {
   "plastic": 10,
   "quickwire": 30
  },
  "outputs": {
   "circuit-board": 7
  },
  "powerMW": 15,
  "category": "electronic",
  "usableInCalc": true
 },
 {
  "id": "caterium-computer",
  "name": {
   "fr": "Ordinateur en caterium",
   "en": "Caterium Computer",
   "es": "de caterio ordenador",
   "ar": "كاتيريوم حاسوب",
   "sq": "kateriumi kompjuter"
  },
  "product": "computer",
  "machine": "manufacturer",
  "time": 16,
  "inputs": {
   "circuit-board": 4,
   "quickwire": 14,
   "rubber": 6
  },
  "outputs": {
   "computer": 1
  },
  "powerMW": 55,
  "category": "electronic",
  "usableInCalc": true
 },
 {
  "id": "caterium-wire",
  "name": {
   "fr": "Fil de caterium",
   "en": "Caterium Wire",
   "es": "de caterio cable",
   "ar": "كاتيريوم سلك",
   "sq": "kateriumi tel"
  },
  "product": "wire",
  "machine": "constructor",
  "time": 4,
  "inputs": {
   "caterium-ingot": 1
  },
  "outputs": {
   "wire": 8
  },
  "powerMW": 4,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "charcoal",
  "name": {
   "fr": "Charbon de bois",
   "en": "Charcoal",
   "es": "carbón vegetal",
   "ar": "فحم نباتي",
   "sq": "qymyr druri"
  },
  "product": "coal",
  "machine": "constructor",
  "time": 4,
  "inputs": {
   "wood": 1
  },
  "outputs": {
   "coal": 10
  },
  "powerMW": 4,
  "category": "ingots-raw",
  "usableInCalc": false
 },
 {
  "id": "cheap-silica",
  "name": {
   "fr": "Silice bon marché",
   "en": "Cheap Silica",
   "es": "barato sílice",
   "ar": "رخيص سيليكا",
   "sq": "i lirë silicë"
  },
  "product": "silica",
  "machine": "assembler",
  "time": 8,
  "inputs": {
   "raw-quartz": 3,
   "limestone": 5
  },
  "outputs": {
   "silica": 7
  },
  "powerMW": 15,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "classic-battery",
  "name": {
   "fr": "Batterie classique",
   "en": "Classic Battery",
   "es": "clásico batería",
   "ar": "كلاسيكي بطارية",
   "sq": "klasik bateri"
  },
  "product": "battery",
  "machine": "manufacturer",
  "time": 8,
  "inputs": {
   "sulfur": 6,
   "alclad-aluminum-sheet": 7,
   "plastic": 8,
   "wire": 12
  },
  "outputs": {
   "battery": 4
  },
  "powerMW": 55,
  "category": "electronic",
  "usableInCalc": true
 },
 {
  "id": "cloudy-diamonds",
  "name": {
   "fr": "Diamants laiteux",
   "en": "Cloudy Diamonds",
   "es": "nublado diamantes",
   "ar": "غائم ألماس",
   "sq": "me re diamante"
  },
  "product": "diamonds",
  "machine": "particle-accelerator",
  "time": 3,
  "inputs": {
   "coal": 12,
   "limestone": 24
  },
  "outputs": {
   "diamonds": 1
  },
  "powerMW": 500,
  "category": "nuclear-dark",
  "usableInCalc": true
 },
 {
  "id": "coated-cable",
  "name": {
   "fr": "Câble recouvert",
   "en": "Coated Cable",
   "es": "recubierto cable",
   "ar": "مغطى كابل",
   "sq": "i veshur kabllo"
  },
  "product": "cable",
  "machine": "refinery",
  "time": 8,
  "inputs": {
   "wire": 5,
   "heavy-oil-residue": 2
  },
  "outputs": {
   "cable": 9
  },
  "powerMW": 30,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "coated-iron-canister",
  "name": {
   "fr": "Bidon en fer recouvert",
   "en": "Coated Iron Canister",
   "es": "recubierto de hierro bidón",
   "ar": "مغطى حديدي علبة",
   "sq": "i veshur hekuri kanistër"
  },
  "product": "empty-canister",
  "machine": "assembler",
  "time": 4,
  "inputs": {
   "iron-plate": 2,
   "copper-sheet": 1
  },
  "outputs": {
   "empty-canister": 4
  },
  "powerMW": 15,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "coated-iron-plate",
  "name": {
   "fr": "Plaque de fer recouverte",
   "en": "Coated Iron Plate",
   "es": "recubierto de hierro placa",
   "ar": "مغطى حديدي صفيحة",
   "sq": "i veshur hekuri pllakë"
  },
  "product": "iron-plate",
  "machine": "assembler",
  "time": 8,
  "inputs": {
   "iron-ingot": 5,
   "plastic": 1
  },
  "outputs": {
   "iron-plate": 10
  },
  "powerMW": 15,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "coke-steel-ingot",
  "name": {
   "fr": "Lingot de coke d'acier",
   "en": "Coke Steel Ingot",
   "es": "coque de acero lingote",
   "ar": "فحم فولاذي سبيكة",
   "sq": "koks çeliku shufër"
  },
  "product": "steel-ingot",
  "machine": "foundry",
  "time": 12,
  "inputs": {
   "iron-ore": 15,
   "petroleum-coke": 15
  },
  "outputs": {
   "steel-ingot": 20
  },
  "powerMW": 16,
  "category": "ingots-raw",
  "usableInCalc": true
 },
 {
  "id": "compacted-steel-ingot",
  "name": {
   "fr": "Lingot d'acier compacté",
   "en": "Compacted Steel Ingot",
   "es": "compactado de acero lingote",
   "ar": "مضغوط فولاذي سبيكة",
   "sq": "i ngjeshur çeliku shufër"
  },
  "product": "steel-ingot",
  "machine": "foundry",
  "time": 24,
  "inputs": {
   "iron-ore": 2,
   "compacted-coal": 1
  },
  "outputs": {
   "steel-ingot": 4
  },
  "powerMW": 16,
  "category": "ingots-raw",
  "usableInCalc": true
 },
 {
  "id": "cooling-device",
  "name": {
   "fr": "Refroidisseur",
   "en": "Cooling Device",
   "es": "Cooling dispositivo",
   "ar": "Cooling جهاز",
   "sq": "Cooling pajisje"
  },
  "product": "cooling-system",
  "machine": "blender",
  "time": 24,
  "inputs": {
   "heat-sink": 4,
   "motor": 1,
   "nitrogen-gas": 24
  },
  "outputs": {
   "cooling-system": 2
  },
  "powerMW": 75,
  "category": "mechanical",
  "usableInCalc": true
 },
 {
  "id": "copper-alloy-ingot",
  "name": {
   "fr": "Lingot d'alliage de cuivre",
   "en": "Copper Alloy Ingot",
   "es": "de cobre aleación lingote",
   "ar": "نحاسي سبيكة سبيكة",
   "sq": "bakri aliazh shufër"
  },
  "product": "copper-ingot",
  "machine": "foundry",
  "time": 6,
  "inputs": {
   "copper-ore": 5,
   "iron-ore": 5
  },
  "outputs": {
   "copper-ingot": 10
  },
  "powerMW": 16,
  "category": "ingots-raw",
  "usableInCalc": true
 },
 {
  "id": "copper-rotor",
  "name": {
   "fr": "Rotor en cuivre",
   "en": "Copper Rotor",
   "es": "de cobre rotor",
   "ar": "نحاسي دوار",
   "sq": "bakri rotor"
  },
  "product": "rotor",
  "machine": "assembler",
  "time": 16,
  "inputs": {
   "copper-sheet": 6,
   "screws": 52
  },
  "outputs": {
   "rotor": 3
  },
  "powerMW": 15,
  "category": "mechanical",
  "usableInCalc": true
 },
 {
  "id": "crystal-computer",
  "name": {
   "fr": "Ordinateur à cristaux",
   "en": "Crystal Computer",
   "es": "cristal ordenador",
   "ar": "بلوري حاسوب",
   "sq": "kristal kompjuter"
  },
  "product": "computer",
  "machine": "assembler",
  "time": 36,
  "inputs": {
   "circuit-board": 3,
   "crystal-oscillator": 1
  },
  "outputs": {
   "computer": 2
  },
  "powerMW": 15,
  "category": "electronic",
  "usableInCalc": true
 },
 {
  "id": "dark-matter-crystallization",
  "name": {
   "fr": "Matière noire cristallisée",
   "en": "Dark Matter Crystallization",
   "es": "materia oscura cristalización",
   "ar": "مادة مظلمة بلورة",
   "sq": "lëndë e errët kristalizim"
  },
  "product": "dark-matter-crystal",
  "machine": "particle-accelerator",
  "time": 3,
  "inputs": {
   "dark-matter-residue": 10
  },
  "outputs": {
   "dark-matter-crystal": 1
  },
  "powerMW": 1000,
  "category": "nuclear-dark",
  "usableInCalc": true
 },
 {
  "id": "dark-matter-trap",
  "name": {
   "fr": "Piège à matière noire",
   "en": "Dark Matter Trap",
   "es": "materia oscura trampa",
   "ar": "مادة مظلمة فخ",
   "sq": "lëndë e errët kurth"
  },
  "product": "dark-matter-crystal",
  "machine": "particle-accelerator",
  "time": 2,
  "inputs": {
   "time-crystal": 1,
   "dark-matter-residue": 5
  },
  "outputs": {
   "dark-matter-crystal": 2
  },
  "powerMW": 1000,
  "category": "nuclear-dark",
  "usableInCalc": true
 },
 {
  "id": "dark-ion-fuel",
  "name": {
   "fr": "Carburant d'ions noirs",
   "en": "Dark-Ion Fuel",
   "es": "ión oscuro combustible",
   "ar": "أيون مظلم وقود",
   "sq": "jon i errët karburant"
  },
  "product": "ionized-fuel",
  "machine": "converter",
  "time": 3,
  "inputs": {
   "packaged-rocket-fuel": 12,
   "dark-matter-crystal": 4
  },
  "outputs": {
   "ionized-fuel": 10,
   "compacted-coal": 2
  },
  "powerMW": 250,
  "category": "petrochemical",
  "usableInCalc": true
 },
 {
  "id": "diluted-fuel",
  "name": {
   "fr": "Carburant dilué",
   "en": "Diluted Fuel",
   "es": "diluido combustible",
   "ar": "مخفف وقود",
   "sq": "i holluar karburant"
  },
  "product": "fuel",
  "machine": "blender",
  "time": 6,
  "inputs": {
   "heavy-oil-residue": 5,
   "water": 10
  },
  "outputs": {
   "fuel": 10
  },
  "powerMW": 75,
  "category": "petrochemical",
  "usableInCalc": true
 },
 {
  "id": "diluted-packaged-fuel",
  "name": {
   "fr": "Carburant dilué conditionné",
   "en": "Diluted Packaged Fuel",
   "es": "diluido envasado combustible",
   "ar": "مخفف معبأ وقود",
   "sq": "i holluar i paketuar karburant"
  },
  "product": "packaged-fuel",
  "machine": "refinery",
  "time": 2,
  "inputs": {
   "heavy-oil-residue": 1,
   "packaged-water": 2
  },
  "outputs": {
   "packaged-fuel": 2
  },
  "powerMW": 30,
  "category": "nuclear-dark",
  "usableInCalc": false
 },
 {
  "id": "distilled-silica",
  "name": {
   "fr": "Silice distillée",
   "en": "Distilled Silica",
   "es": "destilado sílice",
   "ar": "مقطر سيليكا",
   "sq": "i distiluar silicë"
  },
  "product": "silica",
  "machine": "blender",
  "time": 6,
  "inputs": {
   "dissolved-silica": 12,
   "limestone": 5,
   "water": 10
  },
  "outputs": {
   "silica": 27,
   "water": 8
  },
  "powerMW": 75,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "electric-motor",
  "name": {
   "fr": "Moteur électrique",
   "en": "Electric Motor",
   "es": "eléctrico motor",
   "ar": "كهربائي محرك",
   "sq": "elektrik motor"
  },
  "product": "motor",
  "machine": "assembler",
  "time": 16,
  "inputs": {
   "electromagnetic-control-rod": 1,
   "rotor": 2
  },
  "outputs": {
   "motor": 2
  },
  "powerMW": 15,
  "category": "mechanical",
  "usableInCalc": true
 },
 {
  "id": "electrode-aluminum-scrap",
  "name": {
   "fr": "Électrode en rebuts d'aluminium",
   "en": "Electrode Aluminum Scrap",
   "es": "electrodo de aluminio chatarra",
   "ar": "قطب ألمنيوم خردة",
   "sq": "elektrodë alumini mbetje"
  },
  "product": "aluminum-scrap",
  "machine": "refinery",
  "time": 4,
  "inputs": {
   "alumina-solution": 12,
   "petroleum-coke": 4
  },
  "outputs": {
   "aluminum-scrap": 20,
   "water": 7
  },
  "powerMW": 30,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "electrode-circuit-board",
  "name": {
   "fr": "Circuit imprimé à électrodes",
   "en": "Electrode Circuit Board",
   "es": "electrodo circuito placa",
   "ar": "قطب دائرة لوحة",
   "sq": "elektrodë qark pllakë"
  },
  "product": "circuit-board",
  "machine": "assembler",
  "time": 12,
  "inputs": {
   "rubber": 4,
   "petroleum-coke": 8
  },
  "outputs": {
   "circuit-board": 1
  },
  "powerMW": 15,
  "category": "electronic",
  "usableInCalc": true
 },
 {
  "id": "electromagnetic-connection-rod",
  "name": {
   "fr": "Tige de connexion électromagnétique",
   "en": "Electromagnetic Connection Rod",
   "es": "electromagnético conexión varilla",
   "ar": "كهرومغناطيسي اتصال قضيب",
   "sq": "elektromagnetik lidhjeje shufër"
  },
  "product": "electromagnetic-control-rod",
  "machine": "assembler",
  "time": 15,
  "inputs": {
   "stator": 2,
   "high-speed-connector": 1
  },
  "outputs": {
   "electromagnetic-control-rod": 2
  },
  "powerMW": 15,
  "category": "electronic",
  "usableInCalc": true
 },
 {
  "id": "encased-industrial-pipe",
  "name": {
   "fr": "Tuyau industriel renforcé",
   "en": "Encased Industrial Pipe",
   "es": "encapsulado Industrial tubo",
   "ar": "مغلف Industrial أنبوب",
   "sq": "i veshur Industrial tub"
  },
  "product": "encased-industrial-beam",
  "machine": "assembler",
  "time": 15,
  "inputs": {
   "steel-pipe": 6,
   "concrete": 5
  },
  "outputs": {
   "encased-industrial-beam": 1
  },
  "powerMW": 15,
  "category": "mechanical",
  "usableInCalc": true
 },
 {
  "id": "fertile-uranium",
  "name": {
   "fr": "Uranium fertile",
   "en": "Fertile Uranium",
   "es": "fértil uranio",
   "ar": "خصب يورانيوم",
   "sq": "pjellor uranium"
  },
  "product": "non-fissile-uranium",
  "machine": "blender",
  "time": 12,
  "inputs": {
   "uranium": 5,
   "uranium-waste": 5,
   "nitric-acid": 3,
   "sulfuric-acid": 5
  },
  "outputs": {
   "non-fissile-uranium": 20,
   "water": 8
  },
  "powerMW": 75,
  "category": "nuclear-dark",
  "usableInCalc": true
 },
 {
  "id": "fine-black-powder",
  "name": {
   "fr": "Poudre noire fine",
   "en": "Fine Black Powder",
   "es": "fino negro polvo",
   "ar": "ناعم أسود مسحوق",
   "sq": "i imët i zi pluhur"
  },
  "product": "black-powder",
  "machine": "assembler",
  "time": 8,
  "inputs": {
   "sulfur": 1,
   "compacted-coal": 2
  },
  "outputs": {
   "black-powder": 6
  },
  "powerMW": 15,
  "category": "nuclear-dark",
  "usableInCalc": false
 },
 {
  "id": "fine-concrete",
  "name": {
   "fr": "Béton fin",
   "en": "Fine Concrete",
   "es": "fino hormigón",
   "ar": "ناعم خرسانة",
   "sq": "i imët beton"
  },
  "product": "concrete",
  "machine": "assembler",
  "time": 12,
  "inputs": {
   "silica": 3,
   "limestone": 12
  },
  "outputs": {
   "concrete": 10
  },
  "powerMW": 15,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "flexible-framework",
  "name": {
   "fr": "Structure flexible",
   "en": "Flexible Framework",
   "es": "flexible estructura",
   "ar": "مرن هيكل",
   "sq": "fleksibël strukturë"
  },
  "product": "versatile-framework",
  "machine": "manufacturer",
  "time": 16,
  "inputs": {
   "modular-frame": 1,
   "steel-beam": 6,
   "rubber": 8
  },
  "outputs": {
   "versatile-framework": 2
  },
  "powerMW": 55,
  "category": "nuclear-dark",
  "usableInCalc": true
 },
 {
  "id": "fused-quartz-crystal",
  "name": {
   "fr": "Cristal de quartz fusionné",
   "en": "Fused Quartz Crystal",
   "es": "fusionado cuarzo cristal",
   "ar": "منصهر كوارتز بلوري",
   "sq": "i shkrirë kuarci kristal"
  },
  "product": "quartz-crystal",
  "machine": "foundry",
  "time": 20,
  "inputs": {
   "raw-quartz": 25,
   "coal": 12
  },
  "outputs": {
   "quartz-crystal": 18
  },
  "powerMW": 16,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "fused-quickwire",
  "name": {
   "fr": "Filactif fusionné",
   "en": "Fused Quickwire",
   "es": "fusionado cable rápido",
   "ar": "منصهر سلك سريع",
   "sq": "i shkrirë tel i shpejtë"
  },
  "product": "quickwire",
  "machine": "assembler",
  "time": 8,
  "inputs": {
   "caterium-ingot": 1,
   "copper-ingot": 5
  },
  "outputs": {
   "quickwire": 12
  },
  "powerMW": 15,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "fused-wire",
  "name": {
   "fr": "Fil fusionné",
   "en": "Fused Wire",
   "es": "fusionado cable",
   "ar": "منصهر سلك",
   "sq": "i shkrirë tel"
  },
  "product": "wire",
  "machine": "assembler",
  "time": 20,
  "inputs": {
   "copper-ingot": 4,
   "caterium-ingot": 1
  },
  "outputs": {
   "wire": 30
  },
  "powerMW": 15,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "heat-exchanger",
  "name": {
   "fr": "Échangeur thermique",
   "en": "Heat Exchanger",
   "es": "térmico intercambiador",
   "ar": "حراري مبادل",
   "sq": "nxehtësie këmbyes"
  },
  "product": "heat-sink",
  "machine": "assembler",
  "time": 6,
  "inputs": {
   "aluminum-casing": 3,
   "rubber": 3
  },
  "outputs": {
   "heat-sink": 1
  },
  "powerMW": 15,
  "category": "mechanical",
  "usableInCalc": true
 },
 {
  "id": "heat-fused-frame",
  "name": {
   "fr": "Cadre fusionné à chaud",
   "en": "Heat-Fused Frame",
   "es": "termofusionado marco",
   "ar": "منصهر حرارياً إطار",
   "sq": "i shkrirë me nxehtësi kornizë"
  },
  "product": "fused-modular-frame",
  "machine": "blender",
  "time": 20,
  "inputs": {
   "heavy-modular-frame": 1,
   "aluminum-ingot": 50,
   "nitric-acid": 8,
   "fuel": 10
  },
  "outputs": {
   "fused-modular-frame": 1
  },
  "powerMW": 75,
  "category": "mechanical",
  "usableInCalc": true
 },
 {
  "id": "heavy-encased-frame",
  "name": {
   "fr": "Cadre de protection lourd",
   "en": "Heavy Encased Frame",
   "es": "pesado encapsulado marco",
   "ar": "ثقيل مغلف إطار",
   "sq": "i rëndë i veshur kornizë"
  },
  "product": "heavy-modular-frame",
  "machine": "manufacturer",
  "time": 64,
  "inputs": {
   "modular-frame": 8,
   "encased-industrial-beam": 10,
   "steel-pipe": 36,
   "concrete": 22
  },
  "outputs": {
   "heavy-modular-frame": 3
  },
  "powerMW": 55,
  "category": "mechanical",
  "usableInCalc": true
 },
 {
  "id": "heavy-flexible-frame",
  "name": {
   "fr": "Cadre flexible lourd",
   "en": "Heavy Flexible Frame",
   "es": "pesado flexible marco",
   "ar": "ثقيل مرن إطار",
   "sq": "i rëndë fleksibël kornizë"
  },
  "product": "heavy-modular-frame",
  "machine": "manufacturer",
  "time": 16,
  "inputs": {
   "modular-frame": 5,
   "encased-industrial-beam": 3,
   "rubber": 20,
   "screws": 104
  },
  "outputs": {
   "heavy-modular-frame": 1
  },
  "powerMW": 55,
  "category": "mechanical",
  "usableInCalc": true
 },
 {
  "id": "heavy-oil-residue",
  "name": {
   "fr": "Résidus de pétrole lourd",
   "en": "Heavy Oil Residue",
   "es": "petróleo pesado Residue",
   "ar": "نفط ثقيل Residue",
   "sq": "naftë e rëndë Residue"
  },
  "product": "heavy-oil-residue",
  "machine": "refinery",
  "time": 6,
  "inputs": {
   "crude-oil": 3
  },
  "outputs": {
   "heavy-oil-residue": 4,
   "polymer-resin": 2
  },
  "powerMW": 30,
  "category": "petrochemical",
  "usableInCalc": false
 },
 {
  "id": "infused-uranium-cell",
  "name": {
   "fr": "Cellule d'uranium infusée",
   "en": "Infused Uranium Cell",
   "es": "infusionado uranio celda",
   "ar": "منقوع يورانيوم خلية",
   "sq": "i infuzuar uranium qelizë"
  },
  "product": "encased-uranium-cell",
  "machine": "manufacturer",
  "time": 12,
  "inputs": {
   "uranium": 5,
   "silica": 3,
   "sulfur": 5,
   "quickwire": 15
  },
  "outputs": {
   "encased-uranium-cell": 4
  },
  "powerMW": 55,
  "category": "nuclear-dark",
  "usableInCalc": true
 },
 {
  "id": "instant-plutonium-cell",
  "name": {
   "fr": "Cellule de plutonium instantanée",
   "en": "Instant Plutonium Cell",
   "es": "instantáneo plutonio celda",
   "ar": "فوري بلوتونيوم خلية",
   "sq": "i menjëhershëm plutonium qelizë"
  },
  "product": "encased-plutonium-cell",
  "machine": "particle-accelerator",
  "time": 120,
  "inputs": {
   "non-fissile-uranium": 150,
   "aluminum-casing": 20
  },
  "outputs": {
   "encased-plutonium-cell": 20
  },
  "powerMW": 500,
  "category": "nuclear-dark",
  "usableInCalc": true
 },
 {
  "id": "instant-scrap",
  "name": {
   "fr": "Rebut instantané",
   "en": "Instant Scrap",
   "es": "instantáneo chatarra",
   "ar": "فوري خردة",
   "sq": "i menjëhershëm mbetje"
  },
  "product": "aluminum-scrap",
  "machine": "blender",
  "time": 6,
  "inputs": {
   "bauxite": 15,
   "coal": 10,
   "sulfuric-acid": 5,
   "water": 6
  },
  "outputs": {
   "aluminum-scrap": 30,
   "water": 5
  },
  "powerMW": 75,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "insulated-cable",
  "name": {
   "fr": "Câble isolé",
   "en": "Insulated Cable",
   "es": "aislado cable",
   "ar": "معزول كابل",
   "sq": "i izoluar kabllo"
  },
  "product": "cable",
  "machine": "assembler",
  "time": 12,
  "inputs": {
   "wire": 9,
   "rubber": 6
  },
  "outputs": {
   "cable": 20
  },
  "powerMW": 15,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "insulated-crystal-oscillator",
  "name": {
   "fr": "Oscillateur à cristal isolé",
   "en": "Insulated Crystal Oscillator",
   "es": "aislado cristal oscilador",
   "ar": "معزول بلوري مذبذب",
   "sq": "i izoluar kristal oshilator"
  },
  "product": "crystal-oscillator",
  "machine": "manufacturer",
  "time": 32,
  "inputs": {
   "quartz-crystal": 10,
   "rubber": 7,
   "ai-limiter": 1
  },
  "outputs": {
   "crystal-oscillator": 1
  },
  "powerMW": 55,
  "category": "electronic",
  "usableInCalc": true
 },
 {
  "id": "iron-alloy-ingot",
  "name": {
   "fr": "Lingot d'alliage de fer",
   "en": "Iron Alloy Ingot",
   "es": "de hierro aleación lingote",
   "ar": "حديدي سبيكة سبيكة",
   "sq": "hekuri aliazh shufër"
  },
  "product": "iron-ingot",
  "machine": "foundry",
  "time": 12,
  "inputs": {
   "iron-ore": 8,
   "copper-ore": 2
  },
  "outputs": {
   "iron-ingot": 15
  },
  "powerMW": 16,
  "category": "ingots-raw",
  "usableInCalc": true
 },
 {
  "id": "iron-pipe",
  "name": {
   "fr": "Tuyau en fer",
   "en": "Iron Pipe",
   "es": "de hierro tubo",
   "ar": "حديدي أنبوب",
   "sq": "hekuri tub"
  },
  "product": "steel-pipe",
  "machine": "constructor",
  "time": 12,
  "inputs": {
   "iron-ingot": 20
  },
  "outputs": {
   "steel-pipe": 5
  },
  "powerMW": 4,
  "category": "mechanical",
  "usableInCalc": true
 },
 {
  "id": "iron-wire",
  "name": {
   "fr": "Fil de fer",
   "en": "Iron Wire",
   "es": "de hierro cable",
   "ar": "حديدي سلك",
   "sq": "hekuri tel"
  },
  "product": "wire",
  "machine": "constructor",
  "time": 24,
  "inputs": {
   "iron-ingot": 5
  },
  "outputs": {
   "wire": 9
  },
  "powerMW": 4,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "leached-caterium-ingot",
  "name": {
   "fr": "Lingot de caterium lessivé",
   "en": "Leached Caterium Ingot",
   "es": "lixiviado de caterio lingote",
   "ar": "مغسول كاتيريوم سبيكة",
   "sq": "i shpëlarë kateriumi shufër"
  },
  "product": "caterium-ingot",
  "machine": "refinery",
  "time": 10,
  "inputs": {
   "caterium-ore": 9,
   "sulfuric-acid": 5
  },
  "outputs": {
   "caterium-ingot": 6
  },
  "powerMW": 30,
  "category": "ingots-raw",
  "usableInCalc": true
 },
 {
  "id": "leached-copper-ingot",
  "name": {
   "fr": "Lingot de cuivre lessivé",
   "en": "Leached Copper Ingot",
   "es": "lixiviado de cobre lingote",
   "ar": "مغسول نحاسي سبيكة",
   "sq": "i shpëlarë bakri shufër"
  },
  "product": "copper-ingot",
  "machine": "refinery",
  "time": 12,
  "inputs": {
   "copper-ore": 9,
   "sulfuric-acid": 5
  },
  "outputs": {
   "copper-ingot": 22
  },
  "powerMW": 30,
  "category": "ingots-raw",
  "usableInCalc": true
 },
 {
  "id": "leached-iron-ingot",
  "name": {
   "fr": "Lingot de fer lessivé",
   "en": "Leached Iron Ingot",
   "es": "lixiviado de hierro lingote",
   "ar": "مغسول حديدي سبيكة",
   "sq": "i shpëlarë hekuri shufër"
  },
  "product": "iron-ingot",
  "machine": "refinery",
  "time": 6,
  "inputs": {
   "iron-ore": 5,
   "sulfuric-acid": 1
  },
  "outputs": {
   "iron-ingot": 10
  },
  "powerMW": 30,
  "category": "ingots-raw",
  "usableInCalc": true
 },
 {
  "id": "molded-beam",
  "name": {
   "fr": "Poutre moulée",
   "en": "Molded Beam",
   "es": "moldeado viga",
   "ar": "مقولب عارضة",
   "sq": "i formuar tra"
  },
  "product": "steel-beam",
  "machine": "foundry",
  "time": 12,
  "inputs": {
   "steel-ingot": 24,
   "concrete": 16
  },
  "outputs": {
   "steel-beam": 9
  },
  "powerMW": 16,
  "category": "mechanical",
  "usableInCalc": true
 },
 {
  "id": "molded-steel-pipe",
  "name": {
   "fr": "Tuyau en acier moulé",
   "en": "Molded Steel Pipe",
   "es": "moldeado de acero tubo",
   "ar": "مقولب فولاذي أنبوب",
   "sq": "i formuar çeliku tub"
  },
  "product": "steel-pipe",
  "machine": "foundry",
  "time": 6,
  "inputs": {
   "steel-ingot": 5,
   "concrete": 3
  },
  "outputs": {
   "steel-pipe": 5
  },
  "powerMW": 16,
  "category": "mechanical",
  "usableInCalc": true
 },
 {
  "id": "nitro-rocket-fuel",
  "name": {
   "fr": "Carburant nitro de fusée",
   "en": "Nitro Rocket Fuel",
   "es": "nitro Rocket combustible",
   "ar": "نيترو Rocket وقود",
   "sq": "nitro Rocket karburant"
  },
  "product": "rocket-fuel",
  "machine": "blender",
  "time": 2.4,
  "inputs": {
   "fuel": 4,
   "nitrogen-gas": 3,
   "sulfur": 4,
   "coal": 2
  },
  "outputs": {
   "rocket-fuel": 6,
   "compacted-coal": 1
  },
  "powerMW": 75,
  "category": "petrochemical",
  "usableInCalc": true
 },
 {
  "id": "oc-supercomputer",
  "name": {
   "fr": "Superordinateur surcadencé",
   "en": "OC Supercomputer",
   "es": "sobrecargado superordenador",
   "ar": "مفرط التردد حاسوب فائق",
   "sq": "i mbingarkuar superkompjuter"
  },
  "product": "supercomputer",
  "machine": "assembler",
  "time": 20,
  "inputs": {
   "radio-control-unit": 2,
   "cooling-system": 2
  },
  "outputs": {
   "supercomputer": 1
  },
  "powerMW": 15,
  "category": "electronic",
  "usableInCalc": true
 },
 {
  "id": "oil-based-diamonds",
  "name": {
   "fr": "Diamants à base de pétrole",
   "en": "Oil-Based Diamonds",
   "es": "a base de petróleo diamantes",
   "ar": "قائم على النفط ألماس",
   "sq": "me bazë nafte diamante"
  },
  "product": "diamonds",
  "machine": "particle-accelerator",
  "time": 3,
  "inputs": {
   "crude-oil": 10
  },
  "outputs": {
   "diamonds": 2
  },
  "powerMW": 500,
  "category": "nuclear-dark",
  "usableInCalc": true
 },
 {
  "id": "petroleum-diamonds",
  "name": {
   "fr": "Diamants de pétrole",
   "en": "Petroleum Diamonds",
   "es": "petróleo diamantes",
   "ar": "بترولي ألماس",
   "sq": "nafte diamante"
  },
  "product": "diamonds",
  "machine": "particle-accelerator",
  "time": 2,
  "inputs": {
   "petroleum-coke": 24
  },
  "outputs": {
   "diamonds": 1
  },
  "powerMW": 500,
  "category": "nuclear-dark",
  "usableInCalc": true
 },
 {
  "id": "pink-diamonds",
  "name": {
   "fr": "Diamants roses",
   "en": "Pink Diamonds",
   "es": "rosa diamantes",
   "ar": "وردي ألماس",
   "sq": "rozë diamante"
  },
  "product": "diamonds",
  "machine": "converter",
  "time": 4,
  "inputs": {
   "coal": 8,
   "quartz-crystal": 3
  },
  "outputs": {
   "diamonds": 1
  },
  "powerMW": 250,
  "category": "nuclear-dark",
  "usableInCalc": true
 },
 {
  "id": "plastic-ai-limiter",
  "name": {
   "fr": "Contrôleur d'I.A. en plastique",
   "en": "Plastic AI Limiter",
   "es": "de plástico IA limitador",
   "ar": "بلاستيكي ذكاء اصطناعي محدد",
   "sq": "plastike IA kufizues"
  },
  "product": "ai-limiter",
  "machine": "assembler",
  "time": 15,
  "inputs": {
   "quickwire": 30,
   "plastic": 7
  },
  "outputs": {
   "ai-limiter": 2
  },
  "powerMW": 15,
  "category": "electronic",
  "usableInCalc": true
 },
 {
  "id": "plastic-smart-plating",
  "name": {
   "fr": "Placage en plastique intelligent",
   "en": "Plastic Smart Plating",
   "es": "de plástico inteligente blindaje",
   "ar": "بلاستيكي ذكي تصفيح",
   "sq": "plastike inteligjent veshje"
  },
  "product": "smart-plating",
  "machine": "manufacturer",
  "time": 24,
  "inputs": {
   "reinforced-iron-plate": 1,
   "rotor": 1,
   "plastic": 3
  },
  "outputs": {
   "smart-plating": 2
  },
  "powerMW": 55,
  "category": "nuclear-dark",
  "usableInCalc": true
 },
 {
  "id": "plutonium-fuel-unit",
  "name": {
   "fr": "Unité de plutonium",
   "en": "Plutonium Fuel Unit",
   "es": "plutonio combustible unidad",
   "ar": "بلوتونيوم وقود وحدة",
   "sq": "plutonium karburant njësi"
  },
  "product": "plutonium-fuel-rod",
  "machine": "assembler",
  "time": 120,
  "inputs": {
   "encased-plutonium-cell": 20,
   "pressure-conversion-cube": 1
  },
  "outputs": {
   "plutonium-fuel-rod": 1
  },
  "powerMW": 15,
  "category": "nuclear-dark",
  "usableInCalc": true
 },
 {
  "id": "polymer-resin",
  "name": {
   "fr": "Résine polymère",
   "en": "Polymer Resin",
   "es": "polimérica resina",
   "ar": "بوليمر راتنج",
   "sq": "polimeri rrëshirë"
  },
  "product": "polymer-resin",
  "machine": "refinery",
  "time": 6,
  "inputs": {
   "crude-oil": 6
  },
  "outputs": {
   "polymer-resin": 13,
   "heavy-oil-residue": 2
  },
  "powerMW": 30,
  "category": "petrochemical",
  "usableInCalc": false
 },
 {
  "id": "pure-aluminum-ingot",
  "name": {
   "fr": "Lingot d'aluminium pur",
   "en": "Pure Aluminum Ingot",
   "es": "puro de aluminio lingote",
   "ar": "نقي ألمنيوم سبيكة",
   "sq": "i pastër alumini shufër"
  },
  "product": "aluminum-ingot",
  "machine": "smelter",
  "time": 2,
  "inputs": {
   "aluminum-scrap": 2
  },
  "outputs": {
   "aluminum-ingot": 1
  },
  "powerMW": 4,
  "category": "ingots-raw",
  "usableInCalc": true
 },
 {
  "id": "pure-caterium-ingot",
  "name": {
   "fr": "Lingot de caterium pur",
   "en": "Pure Caterium Ingot",
   "es": "puro de caterio lingote",
   "ar": "نقي كاتيريوم سبيكة",
   "sq": "i pastër kateriumi shufër"
  },
  "product": "caterium-ingot",
  "machine": "refinery",
  "time": 5,
  "inputs": {
   "caterium-ore": 2,
   "water": 2
  },
  "outputs": {
   "caterium-ingot": 1
  },
  "powerMW": 30,
  "category": "ingots-raw",
  "usableInCalc": true
 },
 {
  "id": "pure-copper-ingot",
  "name": {
   "fr": "Lingot de cuivre pur",
   "en": "Pure Copper Ingot",
   "es": "puro de cobre lingote",
   "ar": "نقي نحاسي سبيكة",
   "sq": "i pastër bakri shufër"
  },
  "product": "copper-ingot",
  "machine": "refinery",
  "time": 24,
  "inputs": {
   "copper-ore": 6,
   "water": 4
  },
  "outputs": {
   "copper-ingot": 15
  },
  "powerMW": 30,
  "category": "ingots-raw",
  "usableInCalc": true
 },
 {
  "id": "pure-iron-ingot",
  "name": {
   "fr": "Lingot de fer pur",
   "en": "Pure Iron Ingot",
   "es": "puro de hierro lingote",
   "ar": "نقي حديدي سبيكة",
   "sq": "i pastër hekuri shufër"
  },
  "product": "iron-ingot",
  "machine": "refinery",
  "time": 12,
  "inputs": {
   "iron-ore": 7,
   "water": 4
  },
  "outputs": {
   "iron-ingot": 13
  },
  "powerMW": 30,
  "category": "ingots-raw",
  "usableInCalc": true
 },
 {
  "id": "pure-quartz-crystal",
  "name": {
   "fr": "Cristal de quartz pur",
   "en": "Pure Quartz Crystal",
   "es": "puro cuarzo cristal",
   "ar": "نقي كوارتز بلوري",
   "sq": "i pastër kuarci kristal"
  },
  "product": "quartz-crystal",
  "machine": "refinery",
  "time": 8,
  "inputs": {
   "raw-quartz": 9,
   "water": 5
  },
  "outputs": {
   "quartz-crystal": 7
  },
  "powerMW": 30,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "quartz-purification",
  "name": {
   "fr": "Quartz purifié",
   "en": "Quartz Purification",
   "es": "cuarzo purificación",
   "ar": "كوارتز تنقية",
   "sq": "kuarci pastrim"
  },
  "product": "quartz-crystal",
  "machine": "refinery",
  "time": 12,
  "inputs": {
   "raw-quartz": 24,
   "nitric-acid": 2
  },
  "outputs": {
   "quartz-crystal": 15,
   "dissolved-silica": 12
  },
  "powerMW": 30,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "quickwire-cable",
  "name": {
   "fr": "Câble filactif",
   "en": "Quickwire Cable",
   "es": "cable rápido cable",
   "ar": "سلك سريع كابل",
   "sq": "tel i shpejtë kabllo"
  },
  "product": "cable",
  "machine": "assembler",
  "time": 24,
  "inputs": {
   "quickwire": 3,
   "rubber": 2
  },
  "outputs": {
   "cable": 11
  },
  "powerMW": 15,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "quickwire-stator",
  "name": {
   "fr": "Stator en filactif",
   "en": "Quickwire Stator",
   "es": "cable rápido estátor",
   "ar": "سلك سريع عضو ثابت",
   "sq": "tel i shpejtë stator"
  },
  "product": "stator",
  "machine": "assembler",
  "time": 15,
  "inputs": {
   "steel-pipe": 4,
   "quickwire": 15
  },
  "outputs": {
   "stator": 2
  },
  "powerMW": 15,
  "category": "mechanical",
  "usableInCalc": true
 },
 {
  "id": "radio-connection-unit",
  "name": {
   "fr": "Unité de connexion radio",
   "en": "Radio Connection Unit",
   "es": "radio conexión unidad",
   "ar": "لاسلكي اتصال وحدة",
   "sq": "radio lidhjeje njësi"
  },
  "product": "radio-control-unit",
  "machine": "manufacturer",
  "time": 16,
  "inputs": {
   "heat-sink": 4,
   "high-speed-connector": 2,
   "quartz-crystal": 12
  },
  "outputs": {
   "radio-control-unit": 1
  },
  "powerMW": 55,
  "category": "electronic",
  "usableInCalc": true
 },
 {
  "id": "radio-control-system",
  "name": {
   "fr": "Système de contrôle radio",
   "en": "Radio Control System",
   "es": "radio control sistema",
   "ar": "لاسلكي تحكم نظام",
   "sq": "radio kontrolli sistem"
  },
  "product": "radio-control-unit",
  "machine": "manufacturer",
  "time": 40,
  "inputs": {
   "crystal-oscillator": 1,
   "circuit-board": 10,
   "aluminum-casing": 60,
   "rubber": 30
  },
  "outputs": {
   "radio-control-unit": 3
  },
  "powerMW": 55,
  "category": "electronic",
  "usableInCalc": true
 },
 {
  "id": "recycled-plastic",
  "name": {
   "fr": "Plastique recyclé",
   "en": "Recycled Plastic",
   "es": "reciclado de plástico",
   "ar": "معاد تدويره بلاستيكي",
   "sq": "i ricikluar plastike"
  },
  "product": "plastic",
  "machine": "refinery",
  "time": 12,
  "inputs": {
   "rubber": 6,
   "fuel": 6
  },
  "outputs": {
   "plastic": 12
  },
  "powerMW": 30,
  "category": "petrochemical",
  "usableInCalc": true
 },
 {
  "id": "recycled-rubber",
  "name": {
   "fr": "Caoutchouc recyclé",
   "en": "Recycled Rubber",
   "es": "reciclado de goma",
   "ar": "معاد تدويره مطاطي",
   "sq": "i ricikluar gome"
  },
  "product": "rubber",
  "machine": "refinery",
  "time": 12,
  "inputs": {
   "plastic": 6,
   "fuel": 6
  },
  "outputs": {
   "rubber": 12
  },
  "powerMW": 30,
  "category": "petrochemical",
  "usableInCalc": true
 },
 {
  "id": "rigor-motor",
  "name": {
   "fr": "Moteur rigide",
   "en": "Rigor Motor",
   "es": "rigor motor",
   "ar": "صرامة محرك",
   "sq": "rigor motor"
  },
  "product": "motor",
  "machine": "manufacturer",
  "time": 48,
  "inputs": {
   "rotor": 3,
   "stator": 3,
   "crystal-oscillator": 1
  },
  "outputs": {
   "motor": 6
  },
  "powerMW": 55,
  "category": "mechanical",
  "usableInCalc": true
 },
 {
  "id": "rubber-concrete",
  "name": {
   "fr": "Béton de caoutchouc",
   "en": "Rubber Concrete",
   "es": "de goma hormigón",
   "ar": "مطاطي خرسانة",
   "sq": "gome beton"
  },
  "product": "concrete",
  "machine": "assembler",
  "time": 6,
  "inputs": {
   "limestone": 10,
   "rubber": 2
  },
  "outputs": {
   "concrete": 9
  },
  "powerMW": 15,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "silicon-circuit-board",
  "name": {
   "fr": "Circuit imprimé en silicium",
   "en": "Silicon Circuit Board",
   "es": "de silicio circuito placa",
   "ar": "سيليكون دائرة لوحة",
   "sq": "silici qark pllakë"
  },
  "product": "circuit-board",
  "machine": "assembler",
  "time": 24,
  "inputs": {
   "copper-sheet": 11,
   "silica": 11
  },
  "outputs": {
   "circuit-board": 5
  },
  "powerMW": 15,
  "category": "electronic",
  "usableInCalc": true
 },
 {
  "id": "silicon-high-speed-connector",
  "name": {
   "fr": "Connecteur haute vitesse en silicium",
   "en": "Silicon High-Speed Connector",
   "es": "de silicio alta velocidad conector",
   "ar": "سيليكون عالي السرعة موصل",
   "sq": "silici shpejtësi e lartë lidhës"
  },
  "product": "high-speed-connector",
  "machine": "manufacturer",
  "time": 40,
  "inputs": {
   "quickwire": 60,
   "silica": 25,
   "circuit-board": 2
  },
  "outputs": {
   "high-speed-connector": 2
  },
  "powerMW": 55,
  "category": "electronic",
  "usableInCalc": true
 },
 {
  "id": "sloppy-alumina",
  "name": {
   "fr": "Alumine bâclée",
   "en": "Sloppy Alumina",
   "es": "descuidado alúmina",
   "ar": "غير دقيق ألومينا",
   "sq": "i përafërt aluminë"
  },
  "product": "alumina-solution",
  "machine": "refinery",
  "time": 3,
  "inputs": {
   "bauxite": 10,
   "water": 10
  },
  "outputs": {
   "alumina-solution": 12
  },
  "powerMW": 30,
  "category": "petrochemical",
  "usableInCalc": true
 },
 {
  "id": "solid-steel-ingot",
  "name": {
   "fr": "Lingot d'acier solide",
   "en": "Solid Steel Ingot",
   "es": "sólido de acero lingote",
   "ar": "صلب فولاذي سبيكة",
   "sq": "i ngurtë çeliku shufër"
  },
  "product": "steel-ingot",
  "machine": "foundry",
  "time": 3,
  "inputs": {
   "iron-ingot": 2,
   "coal": 2
  },
  "outputs": {
   "steel-ingot": 3
  },
  "powerMW": 16,
  "category": "ingots-raw",
  "usableInCalc": true
 },
 {
  "id": "steamed-copper-sheet",
  "name": {
   "fr": "Tôle de cuivre recuite",
   "en": "Steamed Copper Sheet",
   "es": "al vapor de cobre Sheet",
   "ar": "بالبخار نحاسي Sheet",
   "sq": "me avull bakri Sheet"
  },
  "product": "copper-sheet",
  "machine": "refinery",
  "time": 8,
  "inputs": {
   "copper-ingot": 3,
   "water": 3
  },
  "outputs": {
   "copper-sheet": 3
  },
  "powerMW": 30,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "steel-canister",
  "name": {
   "fr": "Bidon en acier",
   "en": "Steel Canister",
   "es": "de acero bidón",
   "ar": "فولاذي علبة",
   "sq": "çeliku kanistër"
  },
  "product": "empty-canister",
  "machine": "constructor",
  "time": 6,
  "inputs": {
   "steel-ingot": 4
  },
  "outputs": {
   "empty-canister": 4
  },
  "powerMW": 4,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "steel-cast-plate",
  "name": {
   "fr": "Plaque d'acier coulé",
   "en": "Steel Cast Plate",
   "es": "de acero fundido placa",
   "ar": "فولاذي مصبوب صفيحة",
   "sq": "çeliku i derdhur pllakë"
  },
  "product": "iron-plate",
  "machine": "foundry",
  "time": 4,
  "inputs": {
   "iron-ingot": 1,
   "steel-ingot": 1
  },
  "outputs": {
   "iron-plate": 3
  },
  "powerMW": 16,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "steel-rod",
  "name": {
   "fr": "Tige d'acier",
   "en": "Steel Rod",
   "es": "de acero varilla",
   "ar": "فولاذي قضيب",
   "sq": "çeliku shufër"
  },
  "product": "iron-rod",
  "machine": "constructor",
  "time": 5,
  "inputs": {
   "steel-ingot": 1
  },
  "outputs": {
   "iron-rod": 4
  },
  "powerMW": 4,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "steel-rotor",
  "name": {
   "fr": "Rotor en acier",
   "en": "Steel Rotor",
   "es": "de acero rotor",
   "ar": "فولاذي دوار",
   "sq": "çeliku rotor"
  },
  "product": "rotor",
  "machine": "assembler",
  "time": 12,
  "inputs": {
   "steel-pipe": 2,
   "wire": 6
  },
  "outputs": {
   "rotor": 1
  },
  "powerMW": 15,
  "category": "mechanical",
  "usableInCalc": true
 },
 {
  "id": "steel-screws",
  "name": {
   "fr": "Vis en acier",
   "en": "Steel Screws",
   "es": "de acero tornillos",
   "ar": "فولاذي براغي",
   "sq": "çeliku vida"
  },
  "product": "screws",
  "machine": "constructor",
  "time": 12,
  "inputs": {
   "steel-beam": 1
  },
  "outputs": {
   "screws": 52
  },
  "powerMW": 4,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "steeled-frame",
  "name": {
   "fr": "Cadre en acier",
   "en": "Steeled Frame",
   "es": "acero marco",
   "ar": "فولاذي إطار",
   "sq": "çeliku kornizë"
  },
  "product": "modular-frame",
  "machine": "assembler",
  "time": 60,
  "inputs": {
   "reinforced-iron-plate": 2,
   "steel-pipe": 10
  },
  "outputs": {
   "modular-frame": 3
  },
  "powerMW": 15,
  "category": "mechanical",
  "usableInCalc": true
 },
 {
  "id": "stitched-iron-plate",
  "name": {
   "fr": "Plaque de fer soudée",
   "en": "Stitched Iron Plate",
   "es": "cosido de hierro placa",
   "ar": "مخيط حديدي صفيحة",
   "sq": "i qepur hekuri pllakë"
  },
  "product": "reinforced-iron-plate",
  "machine": "assembler",
  "time": 32,
  "inputs": {
   "iron-plate": 10,
   "wire": 20
  },
  "outputs": {
   "reinforced-iron-plate": 3
  },
  "powerMW": 15,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "super-state-computer",
  "name": {
   "fr": "Ordinateur à superétat",
   "en": "Super-State Computer",
   "es": "superestado ordenador",
   "ar": "حالة فائقة حاسوب",
   "sq": "supergjendje kompjuter"
  },
  "product": "supercomputer",
  "machine": "manufacturer",
  "time": 25,
  "inputs": {
   "computer": 3,
   "electromagnetic-control-rod": 1,
   "battery": 10,
   "wire": 25
  },
  "outputs": {
   "supercomputer": 1
  },
  "powerMW": 55,
  "category": "electronic",
  "usableInCalc": true
 },
 {
  "id": "tempered-caterium-ingot",
  "name": {
   "fr": "Lingot de caterium trempé",
   "en": "Tempered Caterium Ingot",
   "es": "templado de caterio lingote",
   "ar": "مقسى كاتيريوم سبيكة",
   "sq": "i temperuar kateriumi shufër"
  },
  "product": "caterium-ingot",
  "machine": "foundry",
  "time": 8,
  "inputs": {
   "caterium-ore": 6,
   "petroleum-coke": 2
  },
  "outputs": {
   "caterium-ingot": 3
  },
  "powerMW": 16,
  "category": "ingots-raw",
  "usableInCalc": true
 },
 {
  "id": "tempered-copper-ingot",
  "name": {
   "fr": "Lingot de cuivre trempé",
   "en": "Tempered Copper Ingot",
   "es": "templado de cobre lingote",
   "ar": "مقسى نحاسي سبيكة",
   "sq": "i temperuar bakri shufër"
  },
  "product": "copper-ingot",
  "machine": "foundry",
  "time": 12,
  "inputs": {
   "copper-ore": 5,
   "petroleum-coke": 8
  },
  "outputs": {
   "copper-ingot": 12
  },
  "powerMW": 16,
  "category": "ingots-raw",
  "usableInCalc": true
 },
 {
  "id": "turbo-blend-fuel",
  "name": {
   "fr": "Turbocarburant mélangé",
   "en": "Turbo Blend Fuel",
   "es": "turbo mezcla combustible",
   "ar": "توربو مزيج وقود",
   "sq": "turbo përzierje karburant"
  },
  "product": "turbofuel",
  "machine": "blender",
  "time": 8,
  "inputs": {
   "fuel": 2,
   "heavy-oil-residue": 4,
   "sulfur": 3,
   "petroleum-coke": 3
  },
  "outputs": {
   "turbofuel": 6
  },
  "powerMW": 75,
  "category": "petrochemical",
  "usableInCalc": true
 },
 {
  "id": "turbo-diamonds",
  "name": {
   "fr": "Diamants turbo",
   "en": "Turbo Diamonds",
   "es": "turbo diamantes",
   "ar": "توربو ألماس",
   "sq": "turbo diamante"
  },
  "product": "diamonds",
  "machine": "particle-accelerator",
  "time": 3,
  "inputs": {
   "coal": 30,
   "packaged-turbofuel": 2
  },
  "outputs": {
   "diamonds": 3
  },
  "powerMW": 500,
  "category": "nuclear-dark",
  "usableInCalc": true
 },
 {
  "id": "turbo-electric-motor",
  "name": {
   "fr": "Turbomoteur électrique",
   "en": "Turbo Electric Motor",
   "es": "turbo eléctrico motor",
   "ar": "توربو كهربائي محرك",
   "sq": "turbo elektrik motor"
  },
  "product": "turbo-motor",
  "machine": "manufacturer",
  "time": 64,
  "inputs": {
   "motor": 7,
   "radio-control-unit": 9,
   "electromagnetic-control-rod": 5,
   "rotor": 7
  },
  "outputs": {
   "turbo-motor": 3
  },
  "powerMW": 55,
  "category": "mechanical",
  "usableInCalc": true
 },
 {
  "id": "turbo-heavy-fuel",
  "name": {
   "fr": "Turbocarburant lourd",
   "en": "Turbo Heavy Fuel",
   "es": "turbo pesado combustible",
   "ar": "توربو ثقيل وقود",
   "sq": "turbo i rëndë karburant"
  },
  "product": "turbofuel",
  "machine": "refinery",
  "time": 8,
  "inputs": {
   "heavy-oil-residue": 5,
   "compacted-coal": 4
  },
  "outputs": {
   "turbofuel": 4
  },
  "powerMW": 30,
  "category": "petrochemical",
  "usableInCalc": true
 },
 {
  "id": "turbo-pressure-motor",
  "name": {
   "fr": "Turbomoteur pressurisé",
   "en": "Turbo Pressure Motor",
   "es": "turbo presión motor",
   "ar": "توربو ضغط محرك",
   "sq": "turbo presioni motor"
  },
  "product": "turbo-motor",
  "machine": "manufacturer",
  "time": 32,
  "inputs": {
   "motor": 4,
   "pressure-conversion-cube": 1,
   "packaged-nitrogen-gas": 24,
   "stator": 8
  },
  "outputs": {
   "turbo-motor": 2
  },
  "powerMW": 55,
  "category": "mechanical",
  "usableInCalc": true
 },
 {
  "id": "uranium-fuel-unit",
  "name": {
   "fr": "Unité d'uranium",
   "en": "Uranium Fuel Unit",
   "es": "uranio combustible unidad",
   "ar": "يورانيوم وقود وحدة",
   "sq": "uranium karburant njësi"
  },
  "product": "uranium-fuel-rod",
  "machine": "manufacturer",
  "time": 300,
  "inputs": {
   "encased-uranium-cell": 100,
   "electromagnetic-control-rod": 10,
   "crystal-oscillator": 3,
   "rotor": 10
  },
  "outputs": {
   "uranium-fuel-rod": 3
  },
  "powerMW": 55,
  "category": "nuclear-dark",
  "usableInCalc": true
 },
 {
  "id": "wet-concrete",
  "name": {
   "fr": "Béton humide",
   "en": "Wet Concrete",
   "es": "húmedo hormigón",
   "ar": "رطب خرسانة",
   "sq": "i lagësht beton"
  },
  "product": "concrete",
  "machine": "refinery",
  "time": 3,
  "inputs": {
   "limestone": 6,
   "water": 5
  },
  "outputs": {
   "concrete": 4
  },
  "powerMW": 30,
  "category": "basic",
  "usableInCalc": true
 },
 {
  "id": "iron-ore-limestone",
  "name": {
   "fr": "Minerai de fer (calcaire)",
   "en": "Iron Ore (Limestone)",
   "es": "de hierro Ore (Limestone)",
   "ar": "حديدي Ore (Limestone)",
   "sq": "hekuri Ore (Limestone)"
  },
  "product": "iron-ore",
  "machine": "converter",
  "time": 6,
  "inputs": {
   "reanimated-sam": 1,
   "limestone": 24
  },
  "outputs": {
   "iron-ore": 12
  },
  "powerMW": 250,
  "category": "ingots-raw",
  "usableInCalc": false
 },
 {
  "id": "coal-iron",
  "name": {
   "fr": "Charbon (fer)",
   "en": "Coal (Iron)",
   "es": "Coal (Iron)",
   "ar": "Coal (Iron)",
   "sq": "Coal (Iron)"
  },
  "product": "coal",
  "machine": "converter",
  "time": 6,
  "inputs": {
   "reanimated-sam": 1,
   "iron-ore": 18
  },
  "outputs": {
   "coal": 12
  },
  "powerMW": 250,
  "category": "ingots-raw",
  "usableInCalc": false
 },
 {
  "id": "copper-ore-quartz",
  "name": {
   "fr": "Minerai de cuivre (quartz)",
   "en": "Copper Ore (Quartz)",
   "es": "de cobre Ore (Quartz)",
   "ar": "نحاسي Ore (Quartz)",
   "sq": "bakri Ore (Quartz)"
  },
  "product": "copper-ore",
  "machine": "converter",
  "time": 6,
  "inputs": {
   "reanimated-sam": 1,
   "raw-quartz": 10
  },
  "outputs": {
   "copper-ore": 12
  },
  "powerMW": 250,
  "category": "ingots-raw",
  "usableInCalc": false
 },
 {
  "id": "bauxite-copper",
  "name": {
   "fr": "Bauxite (cuivre)",
   "en": "Bauxite (Copper)",
   "es": "Bauxite (Copper)",
   "ar": "Bauxite (Copper)",
   "sq": "Bauxite (Copper)"
  },
  "product": "bauxite",
  "machine": "converter",
  "time": 6,
  "inputs": {
   "reanimated-sam": 1,
   "copper-ore": 18
  },
  "outputs": {
   "bauxite": 12
  },
  "powerMW": 250,
  "category": "ingots-raw",
  "usableInCalc": false
 },
 {
  "id": "uranium-ore-bauxite",
  "name": {
   "fr": "Minerai d'uranium (bauxite)",
   "en": "Uranium Ore (Bauxite)",
   "es": "uranio Ore (Bauxite)",
   "ar": "يورانيوم Ore (Bauxite)",
   "sq": "uranium Ore (Bauxite)"
  },
  "product": "uranium",
  "machine": "converter",
  "time": 6,
  "inputs": {
   "reanimated-sam": 1,
   "bauxite": 48
  },
  "outputs": {
   "uranium": 12
  },
  "powerMW": 250,
  "category": "ingots-raw",
  "usableInCalc": false
 }
];
if (typeof module !== 'undefined') module.exports = { SAT_ALT, SAT_ALT_CATEGORIES };
