/* Satisfactory — données générées depuis le wiki officiel satisfactory.wiki.gg
   (Template:DocsItems.json / DocsRecipes.json / DocsBuildings.json, branche stable,
   récupérés le 2026-12-25) + tables de traduction FR/ES/AR/SQ (approximatives hors EN/FR).
   Format : const globales navigateur ; en Node, charger via vm (voir tests/engine.test.mjs)
   ou require() grâce à l'export conditionnel en fin de fichier. */
/* SAT_RECIPES : recette standard par objet fabriqué. powerMW = consommation de la
   machine de base ; pour les machines à puissance variable (accélérateur, convertisseur,
   encodeur quantique, et recettes spéciales type Fusée de distorsion), moyenne (min+max)/2
   du wiki. Centrale nucléaire : 0 compté (elle produit 2500 MW, voir SAT_MACHINES).
   dissolved-silica : pas de recette propre, obtenu en sous-produit de Quartz Purification.
   ficsite-ingot : variante aluminium retenue comme standard (variantes fer/caterium non listées). */
const SAT_MACHINES = {
 "smelter": {
  "name": {
   "fr": "Haut fourneau",
   "en": "Smelter",
   "es": "Fundidora",
   "ar": "مصهر",
   "sq": "Shkrirës"
  },
  "powerMW": 4,
  "icon": "smelter.png"
 },
 "foundry": {
  "name": {
   "fr": "Fonderie",
   "en": "Foundry",
   "es": "Fundición",
   "ar": "مسبك",
   "sq": "Fonderi"
  },
  "powerMW": 16,
  "icon": "foundry.png"
 },
 "constructor": {
  "name": {
   "fr": "Constructeur",
   "en": "Constructor",
   "es": "Constructor",
   "ar": "منشئ",
   "sq": "Konstruktues"
  },
  "powerMW": 4,
  "icon": "constructor.png"
 },
 "assembler": {
  "name": {
   "fr": "Assembleuse",
   "en": "Assembler",
   "es": "Ensambladora",
   "ar": "مجمّع",
   "sq": "Montues"
  },
  "powerMW": 15,
  "icon": "assembler.png"
 },
 "manufacturer": {
  "name": {
   "fr": "Façonneuse",
   "en": "Manufacturer",
   "es": "Fabricante",
   "ar": "مصنّع",
   "sq": "Prodhues"
  },
  "powerMW": 55,
  "icon": "manufacturer.png"
 },
 "refinery": {
  "name": {
   "fr": "Raffinerie",
   "en": "Refinery",
   "es": "Refinería",
   "ar": "مصفاة",
   "sq": "Rafineri"
  },
  "powerMW": 30,
  "icon": "refinery.png"
 },
 "blender": {
  "name": {
   "fr": "Mélangeur",
   "en": "Blender",
   "es": "Mezcladora",
   "ar": "خلاط",
   "sq": "Përzierës"
  },
  "powerMW": 75,
  "icon": "blender.png"
 },
 "packager": {
  "name": {
   "fr": "Conditionneur",
   "en": "Packager",
   "es": "Envasadora",
   "ar": "معبئ",
   "sq": "Paketues"
  },
  "powerMW": 10,
  "icon": "packager.png"
 },
 "particle-accelerator": {
  "name": {
   "fr": "Accélérateur de particules",
   "en": "Particle Accelerator",
   "es": "Acelerador de partículas",
   "ar": "مسرّع جسيمات",
   "sq": "Përshpejtues grimcash"
  },
  "powerMW": null,
  "icon": "particle-accelerator.png",
  "variablePower": true
 },
 "converter": {
  "name": {
   "fr": "Convertisseur",
   "en": "Converter",
   "es": "Convertidor",
   "ar": "محول",
   "sq": "Konvertues"
  },
  "powerMW": null,
  "icon": "converter.png",
  "variablePower": true
 },
 "quantum-encoder": {
  "name": {
   "fr": "Encodeur quantique",
   "en": "Quantum Encoder",
   "es": "Codificador cuántico",
   "ar": "مشفر كمومي",
   "sq": "Kodues kuantik"
  },
  "powerMW": null,
  "icon": "quantum-encoder.png",
  "variablePower": true
 },
 "nuclear-power-plant": {
  "name": {
   "fr": "Centrale nucléaire",
   "en": "Nuclear Power Plant",
   "es": "Central nuclear",
   "ar": "محطة طاقة نووية",
   "sq": "Central bërthamor"
  },
  "powerMW": 0,
  "icon": "nuclear-power-plant.png",
  "powerGeneratedMW": 2500
 },
 "miner-mk1": {
  "name": {
   "fr": "Foreuse Mk.1",
   "en": "Miner Mk.1",
   "es": "Minero Mk.1",
   "ar": "معدّن Mk.1",
   "sq": "Minator Mk.1"
  },
  "powerMW": 5,
  "icon": "miner-mk-1.png"
 },
 "miner-mk2": {
  "name": {
   "fr": "Foreuse Mk.2",
   "en": "Miner Mk.2",
   "es": "Minero Mk.2",
   "ar": "معدّن Mk.2",
   "sq": "Minator Mk.2"
  },
  "powerMW": 12,
  "icon": "miner-mk-2.png"
 },
 "miner-mk3": {
  "name": {
   "fr": "Foreuse Mk.3",
   "en": "Miner Mk.3",
   "es": "Minero Mk.3",
   "ar": "معدّن Mk.3",
   "sq": "Minator Mk.3"
  },
  "powerMW": 30,
  "icon": "miner-mk-3.png"
 },
 "water-extractor": {
  "name": {
   "fr": "Pompe à eau",
   "en": "Water Extractor",
   "es": "Extractor de agua",
   "ar": "مستخرج ماء",
   "sq": "Nxjerrës uji"
  },
  "powerMW": 20,
  "icon": "water-extractor.png"
 },
 "oil-extractor": {
  "name": {
   "fr": "Pompe à pétrole",
   "en": "Oil Extractor",
   "es": "Extractor de petróleo",
   "ar": "مستخرج نفط",
   "sq": "Nxjerrës nafte"
  },
  "powerMW": 40,
  "icon": "oil-extractor.png"
 },
 "resource-well-pressurizer": {
  "name": {
   "fr": "Pressuriseur de puits de ressources",
   "en": "Resource Well Pressurizer",
   "es": "Presurizador de pozo de recursos",
   "ar": "ضاغط بئر موارد",
   "sq": "Presurizues pusi burimesh"
  },
  "powerMW": 150,
  "icon": "resource-well-pressurizer.png"
 },
 "resource-well-extractor": {
  "name": {
   "fr": "Extracteur de puits de ressources",
   "en": "Resource Well Extractor",
   "es": "Extractor de pozo de recursos",
   "ar": "مستخرج بئر موارد",
   "sq": "Nxjerrës pusi burimesh"
  },
  "powerMW": 0,
  "icon": "resource-well-extractor.png"
 }
};
const SAT_RECIPES = {
 "dissolved-silica": {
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
  "powerMW": 30
 },
 "packaged-water": {
  "machine": "packager",
  "time": 2,
  "inputs": {
   "water": 2,
   "empty-canister": 2
  },
  "outputs": {
   "packaged-water": 2
  },
  "powerMW": 10
 },
 "packaged-fuel": {
  "machine": "packager",
  "time": 3,
  "inputs": {
   "fuel": 2,
   "empty-canister": 2
  },
  "outputs": {
   "packaged-fuel": 2
  },
  "powerMW": 10
 },
 "packaged-turbofuel": {
  "machine": "packager",
  "time": 6,
  "inputs": {
   "turbofuel": 2,
   "empty-canister": 2
  },
  "outputs": {
   "packaged-turbofuel": 2
  },
  "powerMW": 10
 },
 "packaged-rocket-fuel": {
  "machine": "packager",
  "time": 1,
  "inputs": {
   "rocket-fuel": 2,
   "empty-fluid-tank": 1
  },
  "outputs": {
   "packaged-rocket-fuel": 1
  },
  "powerMW": 10
 },
 "packaged-nitrogen-gas": {
  "machine": "packager",
  "time": 1,
  "inputs": {
   "nitrogen-gas": 4,
   "empty-fluid-tank": 1
  },
  "outputs": {
   "packaged-nitrogen-gas": 1
  },
  "powerMW": 10
 },
 "black-powder": {
  "machine": "assembler",
  "time": 4,
  "inputs": {
   "coal": 1,
   "sulfur": 1
  },
  "outputs": {
   "black-powder": 2
  },
  "powerMW": 15
 },
 "iron-ingot": {
  "machine": "smelter",
  "time": 2,
  "inputs": {
   "iron-ore": 1
  },
  "outputs": {
   "iron-ingot": 1
  },
  "powerMW": 4
 },
 "copper-ingot": {
  "machine": "smelter",
  "time": 2,
  "inputs": {
   "copper-ore": 1
  },
  "outputs": {
   "copper-ingot": 1
  },
  "powerMW": 4
 },
 "steel-ingot": {
  "machine": "foundry",
  "time": 4,
  "inputs": {
   "iron-ore": 3,
   "coal": 3
  },
  "outputs": {
   "steel-ingot": 3
  },
  "powerMW": 16
 },
 "caterium-ingot": {
  "machine": "smelter",
  "time": 4,
  "inputs": {
   "caterium-ore": 3
  },
  "outputs": {
   "caterium-ingot": 1
  },
  "powerMW": 4
 },
 "aluminum-ingot": {
  "machine": "foundry",
  "time": 4,
  "inputs": {
   "aluminum-scrap": 6,
   "silica": 5
  },
  "outputs": {
   "aluminum-ingot": 4
  },
  "powerMW": 16
 },
 "ficsite-ingot": {
  "machine": "converter",
  "time": 2,
  "inputs": {
   "reanimated-sam": 2,
   "aluminum-ingot": 4
  },
  "outputs": {
   "ficsite-ingot": 1
  },
  "powerMW": 250
 },
 "iron-plate": {
  "machine": "constructor",
  "time": 6,
  "inputs": {
   "iron-ingot": 3
  },
  "outputs": {
   "iron-plate": 2
  },
  "powerMW": 4
 },
 "iron-rod": {
  "machine": "constructor",
  "time": 4,
  "inputs": {
   "iron-ingot": 1
  },
  "outputs": {
   "iron-rod": 1
  },
  "powerMW": 4
 },
 "screws": {
  "machine": "constructor",
  "time": 6,
  "inputs": {
   "iron-rod": 1
  },
  "outputs": {
   "screws": 4
  },
  "powerMW": 4
 },
 "reinforced-iron-plate": {
  "machine": "assembler",
  "time": 12,
  "inputs": {
   "iron-plate": 6,
   "screws": 12
  },
  "outputs": {
   "reinforced-iron-plate": 1
  },
  "powerMW": 15
 },
 "modular-frame": {
  "machine": "assembler",
  "time": 60,
  "inputs": {
   "reinforced-iron-plate": 3,
   "iron-rod": 12
  },
  "outputs": {
   "modular-frame": 2
  },
  "powerMW": 15
 },
 "copper-sheet": {
  "machine": "constructor",
  "time": 6,
  "inputs": {
   "copper-ingot": 2
  },
  "outputs": {
   "copper-sheet": 1
  },
  "powerMW": 4
 },
 "wire": {
  "machine": "constructor",
  "time": 4,
  "inputs": {
   "copper-ingot": 1
  },
  "outputs": {
   "wire": 2
  },
  "powerMW": 4
 },
 "cable": {
  "machine": "constructor",
  "time": 2,
  "inputs": {
   "wire": 2
  },
  "outputs": {
   "cable": 1
  },
  "powerMW": 4
 },
 "concrete": {
  "machine": "constructor",
  "time": 4,
  "inputs": {
   "limestone": 3
  },
  "outputs": {
   "concrete": 1
  },
  "powerMW": 4
 },
 "silica": {
  "machine": "constructor",
  "time": 8,
  "inputs": {
   "raw-quartz": 3
  },
  "outputs": {
   "silica": 5
  },
  "powerMW": 4
 },
 "quartz-crystal": {
  "machine": "constructor",
  "time": 8,
  "inputs": {
   "raw-quartz": 5
  },
  "outputs": {
   "quartz-crystal": 3
  },
  "powerMW": 4
 },
 "quickwire": {
  "machine": "constructor",
  "time": 5,
  "inputs": {
   "caterium-ingot": 1
  },
  "outputs": {
   "quickwire": 5
  },
  "powerMW": 4
 },
 "steel-beam": {
  "machine": "constructor",
  "time": 4,
  "inputs": {
   "steel-ingot": 4
  },
  "outputs": {
   "steel-beam": 1
  },
  "powerMW": 4
 },
 "steel-pipe": {
  "machine": "constructor",
  "time": 6,
  "inputs": {
   "steel-ingot": 3
  },
  "outputs": {
   "steel-pipe": 2
  },
  "powerMW": 4
 },
 "encased-industrial-beam": {
  "machine": "assembler",
  "time": 10,
  "inputs": {
   "steel-beam": 3,
   "concrete": 6
  },
  "outputs": {
   "encased-industrial-beam": 1
  },
  "powerMW": 15
 },
 "heavy-modular-frame": {
  "machine": "manufacturer",
  "time": 30,
  "inputs": {
   "modular-frame": 5,
   "steel-pipe": 20,
   "encased-industrial-beam": 5,
   "screws": 120
  },
  "outputs": {
   "heavy-modular-frame": 1
  },
  "powerMW": 55
 },
 "fused-modular-frame": {
  "machine": "blender",
  "time": 40,
  "inputs": {
   "heavy-modular-frame": 1,
   "aluminum-casing": 50,
   "nitrogen-gas": 25
  },
  "outputs": {
   "fused-modular-frame": 1
  },
  "powerMW": 75
 },
 "aluminum-casing": {
  "machine": "constructor",
  "time": 2,
  "inputs": {
   "aluminum-ingot": 3
  },
  "outputs": {
   "aluminum-casing": 2
  },
  "powerMW": 4
 },
 "alclad-aluminum-sheet": {
  "machine": "assembler",
  "time": 6,
  "inputs": {
   "aluminum-ingot": 3,
   "copper-ingot": 1
  },
  "outputs": {
   "alclad-aluminum-sheet": 3
  },
  "powerMW": 15
 },
 "heat-sink": {
  "machine": "assembler",
  "time": 8,
  "inputs": {
   "alclad-aluminum-sheet": 5,
   "copper-sheet": 3
  },
  "outputs": {
   "heat-sink": 1
  },
  "powerMW": 15
 },
 "cooling-system": {
  "machine": "blender",
  "time": 10,
  "inputs": {
   "heat-sink": 2,
   "rubber": 2,
   "water": 5,
   "nitrogen-gas": 25
  },
  "outputs": {
   "cooling-system": 1
  },
  "powerMW": 75
 },
 "empty-canister": {
  "machine": "constructor",
  "time": 4,
  "inputs": {
   "plastic": 2
  },
  "outputs": {
   "empty-canister": 4
  },
  "powerMW": 4
 },
 "empty-fluid-tank": {
  "machine": "constructor",
  "time": 1,
  "inputs": {
   "aluminum-ingot": 1
  },
  "outputs": {
   "empty-fluid-tank": 1
  },
  "powerMW": 4
 },
 "fabric": {
  "machine": "assembler",
  "time": 4,
  "inputs": {
   "mycelia": 1,
   "biomass": 5
  },
  "outputs": {
   "fabric": 1
  },
  "powerMW": 15
 },
 "biomass": {
  "machine": "constructor",
  "time": 5,
  "inputs": {
   "leaves": 10
  },
  "outputs": {
   "biomass": 5
  },
  "powerMW": 4
 },
 "solid-biofuel": {
  "machine": "constructor",
  "time": 4,
  "inputs": {
   "biomass": 8
  },
  "outputs": {
   "solid-biofuel": 4
  },
  "powerMW": 4
 },
 "liquid-biofuel": {
  "machine": "refinery",
  "time": 4,
  "inputs": {
   "solid-biofuel": 6,
   "water": 3
  },
  "outputs": {
   "liquid-biofuel": 4
  },
  "powerMW": 30
 },
 "alien-dna-capsule": {
  "machine": "constructor",
  "time": 6,
  "inputs": {
   "alien-protein": 1
  },
  "outputs": {
   "alien-dna-capsule": 1
  },
  "powerMW": 4
 },
 "polymer-resin": {
  "machine": "refinery",
  "time": 6,
  "inputs": {
   "crude-oil": 6
  },
  "outputs": {
   "polymer-resin": 13,
   "heavy-oil-residue": 2
  },
  "powerMW": 30
 },
 "plastic": {
  "machine": "refinery",
  "time": 6,
  "inputs": {
   "crude-oil": 3
  },
  "outputs": {
   "plastic": 2,
   "heavy-oil-residue": 1
  },
  "powerMW": 30
 },
 "rubber": {
  "machine": "refinery",
  "time": 6,
  "inputs": {
   "crude-oil": 3
  },
  "outputs": {
   "rubber": 2,
   "heavy-oil-residue": 2
  },
  "powerMW": 30
 },
 "petroleum-coke": {
  "machine": "refinery",
  "time": 6,
  "inputs": {
   "heavy-oil-residue": 4
  },
  "outputs": {
   "petroleum-coke": 12
  },
  "powerMW": 30
 },
 "compacted-coal": {
  "machine": "assembler",
  "time": 12,
  "inputs": {
   "coal": 5,
   "sulfur": 5
  },
  "outputs": {
   "compacted-coal": 5
  },
  "powerMW": 15
 },
 "heavy-oil-residue": {
  "machine": "refinery",
  "time": 6,
  "inputs": {
   "crude-oil": 3
  },
  "outputs": {
   "heavy-oil-residue": 4,
   "polymer-resin": 2
  },
  "powerMW": 30
 },
 "fuel": {
  "machine": "refinery",
  "time": 6,
  "inputs": {
   "crude-oil": 6
  },
  "outputs": {
   "fuel": 4,
   "polymer-resin": 3
  },
  "powerMW": 30
 },
 "turbofuel": {
  "machine": "refinery",
  "time": 16,
  "inputs": {
   "fuel": 6,
   "compacted-coal": 4
  },
  "outputs": {
   "turbofuel": 5
  },
  "powerMW": 30
 },
 "rocket-fuel": {
  "machine": "blender",
  "time": 6,
  "inputs": {
   "turbofuel": 6,
   "nitric-acid": 1
  },
  "outputs": {
   "rocket-fuel": 10,
   "compacted-coal": 1
  },
  "powerMW": 75
 },
 "ionized-fuel": {
  "machine": "refinery",
  "time": 24,
  "inputs": {
   "rocket-fuel": 16,
   "power-shard": 1
  },
  "outputs": {
   "ionized-fuel": 16,
   "compacted-coal": 2
  },
  "powerMW": 30
 },
 "alumina-solution": {
  "machine": "refinery",
  "time": 6,
  "inputs": {
   "bauxite": 12,
   "water": 18
  },
  "outputs": {
   "alumina-solution": 12,
   "silica": 5
  },
  "powerMW": 30
 },
 "aluminum-scrap": {
  "machine": "refinery",
  "time": 1,
  "inputs": {
   "alumina-solution": 4,
   "coal": 2
  },
  "outputs": {
   "aluminum-scrap": 6,
   "water": 2
  },
  "powerMW": 30
 },
 "sulfuric-acid": {
  "machine": "refinery",
  "time": 6,
  "inputs": {
   "sulfur": 5,
   "water": 5
  },
  "outputs": {
   "sulfuric-acid": 5
  },
  "powerMW": 30
 },
 "nitric-acid": {
  "machine": "blender",
  "time": 6,
  "inputs": {
   "nitrogen-gas": 12,
   "water": 3,
   "iron-plate": 1
  },
  "outputs": {
   "nitric-acid": 3
  },
  "powerMW": 75
 },
 "circuit-board": {
  "machine": "assembler",
  "time": 8,
  "inputs": {
   "copper-sheet": 2,
   "plastic": 4
  },
  "outputs": {
   "circuit-board": 1
  },
  "powerMW": 15
 },
 "ai-limiter": {
  "machine": "assembler",
  "time": 12,
  "inputs": {
   "copper-sheet": 5,
   "quickwire": 20
  },
  "outputs": {
   "ai-limiter": 1
  },
  "powerMW": 15
 },
 "high-speed-connector": {
  "machine": "manufacturer",
  "time": 16,
  "inputs": {
   "quickwire": 56,
   "cable": 10,
   "circuit-board": 1
  },
  "outputs": {
   "high-speed-connector": 1
  },
  "powerMW": 55
 },
 "computer": {
  "machine": "manufacturer",
  "time": 24,
  "inputs": {
   "circuit-board": 4,
   "cable": 8,
   "plastic": 16
  },
  "outputs": {
   "computer": 1
  },
  "powerMW": 55
 },
 "supercomputer": {
  "machine": "manufacturer",
  "time": 32,
  "inputs": {
   "computer": 4,
   "ai-limiter": 2,
   "high-speed-connector": 3,
   "plastic": 28
  },
  "outputs": {
   "supercomputer": 1
  },
  "powerMW": 55
 },
 "crystal-oscillator": {
  "machine": "manufacturer",
  "time": 120,
  "inputs": {
   "quartz-crystal": 36,
   "cable": 28,
   "reinforced-iron-plate": 5
  },
  "outputs": {
   "crystal-oscillator": 2
  },
  "powerMW": 55
 },
 "radio-control-unit": {
  "machine": "manufacturer",
  "time": 48,
  "inputs": {
   "aluminum-casing": 32,
   "crystal-oscillator": 1,
   "computer": 2
  },
  "outputs": {
   "radio-control-unit": 2
  },
  "powerMW": 55
 },
 "stator": {
  "machine": "assembler",
  "time": 12,
  "inputs": {
   "steel-pipe": 3,
   "wire": 8
  },
  "outputs": {
   "stator": 1
  },
  "powerMW": 15
 },
 "rotor": {
  "machine": "assembler",
  "time": 15,
  "inputs": {
   "iron-rod": 5,
   "screws": 25
  },
  "outputs": {
   "rotor": 1
  },
  "powerMW": 15
 },
 "motor": {
  "machine": "assembler",
  "time": 12,
  "inputs": {
   "rotor": 2,
   "stator": 2
  },
  "outputs": {
   "motor": 1
  },
  "powerMW": 15
 },
 "turbo-motor": {
  "machine": "manufacturer",
  "time": 32,
  "inputs": {
   "cooling-system": 4,
   "radio-control-unit": 2,
   "motor": 4,
   "rubber": 24
  },
  "outputs": {
   "turbo-motor": 1
  },
  "powerMW": 55
 },
 "electromagnetic-control-rod": {
  "machine": "assembler",
  "time": 30,
  "inputs": {
   "stator": 3,
   "ai-limiter": 2
  },
  "outputs": {
   "electromagnetic-control-rod": 2
  },
  "powerMW": 15
 },
 "battery": {
  "machine": "blender",
  "time": 3,
  "inputs": {
   "sulfuric-acid": 2.5,
   "alumina-solution": 2,
   "aluminum-casing": 1
  },
  "outputs": {
   "battery": 1,
   "water": 1.5
  },
  "powerMW": 75
 },
 "pressure-conversion-cube": {
  "machine": "assembler",
  "time": 60,
  "inputs": {
   "fused-modular-frame": 1,
   "radio-control-unit": 2
  },
  "outputs": {
   "pressure-conversion-cube": 1
  },
  "powerMW": 15
 },
 "copper-powder": {
  "machine": "constructor",
  "time": 6,
  "inputs": {
   "copper-ingot": 30
  },
  "outputs": {
   "copper-powder": 5
  },
  "powerMW": 4
 },
 "power-shard": {
  "machine": "constructor",
  "time": 8,
  "inputs": {
   "power-slug": 1
  },
  "outputs": {
   "power-shard": 1
  },
  "powerMW": 4
 },
 "encased-uranium-cell": {
  "machine": "blender",
  "time": 12,
  "inputs": {
   "uranium": 10,
   "concrete": 3,
   "sulfuric-acid": 8
  },
  "outputs": {
   "encased-uranium-cell": 5,
   "sulfuric-acid": 2
  },
  "powerMW": 75
 },
 "non-fissile-uranium": {
  "machine": "blender",
  "time": 24,
  "inputs": {
   "uranium-waste": 15,
   "silica": 10,
   "nitric-acid": 6,
   "sulfuric-acid": 6
  },
  "outputs": {
   "non-fissile-uranium": 20,
   "water": 6
  },
  "powerMW": 75
 },
 "plutonium-pellet": {
  "machine": "particle-accelerator",
  "time": 60,
  "inputs": {
   "non-fissile-uranium": 100,
   "uranium-waste": 25
  },
  "outputs": {
   "plutonium-pellet": 30
  },
  "powerMW": 500
 },
 "encased-plutonium-cell": {
  "machine": "assembler",
  "time": 12,
  "inputs": {
   "plutonium-pellet": 2,
   "concrete": 4
  },
  "outputs": {
   "encased-plutonium-cell": 1
  },
  "powerMW": 15
 },
 "uranium-fuel-rod": {
  "machine": "manufacturer",
  "time": 150,
  "inputs": {
   "encased-uranium-cell": 50,
   "encased-industrial-beam": 3,
   "electromagnetic-control-rod": 5
  },
  "outputs": {
   "uranium-fuel-rod": 1
  },
  "powerMW": 55
 },
 "plutonium-fuel-rod": {
  "machine": "manufacturer",
  "time": 240,
  "inputs": {
   "encased-plutonium-cell": 30,
   "steel-beam": 18,
   "electromagnetic-control-rod": 6,
   "heat-sink": 10
  },
  "outputs": {
   "plutonium-fuel-rod": 1
  },
  "powerMW": 55
 },
 "ficsonium": {
  "machine": "particle-accelerator",
  "time": 6,
  "inputs": {
   "plutonium-waste": 1,
   "singularity-cell": 1,
   "dark-matter-residue": 20
  },
  "outputs": {
   "ficsonium": 1
  },
  "powerMW": 1000
 },
 "ficsonium-fuel-rod": {
  "machine": "quantum-encoder",
  "time": 24,
  "inputs": {
   "ficsonium": 2,
   "electromagnetic-control-rod": 2,
   "ficsite-trigon": 40,
   "excited-photonic-matter": 20
  },
  "outputs": {
   "ficsonium-fuel-rod": 1,
   "dark-matter-residue": 20
  },
  "powerMW": 1000
 },
 "uranium-waste": {
  "machine": "nuclear-power-plant",
  "time": 300,
  "inputs": {
   "uranium-fuel-rod": 1,
   "water": 1200
  },
  "outputs": {
   "uranium-waste": 50
  },
  "powerMW": 0
 },
 "plutonium-waste": {
  "machine": "nuclear-power-plant",
  "time": 600,
  "inputs": {
   "plutonium-fuel-rod": 1,
   "water": 2400
  },
  "outputs": {
   "plutonium-waste": 10
  },
  "powerMW": 0
 },
 "reanimated-sam": {
  "machine": "constructor",
  "time": 2,
  "inputs": {
   "sam": 4
  },
  "outputs": {
   "reanimated-sam": 1
  },
  "powerMW": 4
 },
 "sam-fluctuator": {
  "machine": "manufacturer",
  "time": 6,
  "inputs": {
   "reanimated-sam": 6,
   "wire": 5,
   "steel-pipe": 3
  },
  "outputs": {
   "sam-fluctuator": 1
  },
  "powerMW": 55
 },
 "diamonds": {
  "machine": "particle-accelerator",
  "time": 2,
  "inputs": {
   "coal": 20
  },
  "outputs": {
   "diamonds": 1
  },
  "powerMW": 500
 },
 "time-crystal": {
  "machine": "converter",
  "time": 10,
  "inputs": {
   "diamonds": 2
  },
  "outputs": {
   "time-crystal": 1
  },
  "powerMW": 250
 },
 "dark-matter-crystal": {
  "machine": "particle-accelerator",
  "time": 2,
  "inputs": {
   "diamonds": 1,
   "dark-matter-residue": 5
  },
  "outputs": {
   "dark-matter-crystal": 1
  },
  "powerMW": 1000
 },
 "dark-matter-residue": {
  "machine": "converter",
  "time": 6,
  "inputs": {
   "reanimated-sam": 5
  },
  "outputs": {
   "dark-matter-residue": 10
  },
  "powerMW": 250
 },
 "excited-photonic-matter": {
  "machine": "converter",
  "time": 3,
  "inputs": {},
  "outputs": {
   "excited-photonic-matter": 10
  },
  "powerMW": 250
 },
 "ficsite-trigon": {
  "machine": "constructor",
  "time": 6,
  "inputs": {
   "ficsite-ingot": 1
  },
  "outputs": {
   "ficsite-trigon": 3
  },
  "powerMW": 4
 },
 "superposition-oscillator": {
  "machine": "quantum-encoder",
  "time": 12,
  "inputs": {
   "dark-matter-crystal": 6,
   "crystal-oscillator": 1,
   "alclad-aluminum-sheet": 9,
   "excited-photonic-matter": 25
  },
  "outputs": {
   "superposition-oscillator": 1,
   "dark-matter-residue": 25
  },
  "powerMW": 1000
 },
 "neural-quantum-processor": {
  "machine": "quantum-encoder",
  "time": 20,
  "inputs": {
   "time-crystal": 5,
   "supercomputer": 1,
   "ficsite-trigon": 15,
   "excited-photonic-matter": 25
  },
  "outputs": {
   "neural-quantum-processor": 1,
   "dark-matter-residue": 25
  },
  "powerMW": 1000
 },
 "singularity-cell": {
  "machine": "manufacturer",
  "time": 60,
  "inputs": {
   "nuclear-pasta": 1,
   "dark-matter-crystal": 20,
   "iron-plate": 100,
   "concrete": 200
  },
  "outputs": {
   "singularity-cell": 10
  },
  "powerMW": 0
 },
 "alien-power-matrix": {
  "machine": "quantum-encoder",
  "time": 24,
  "inputs": {
   "sam-fluctuator": 5,
   "power-shard": 3,
   "superposition-oscillator": 3,
   "excited-photonic-matter": 24
  },
  "outputs": {
   "alien-power-matrix": 1,
   "dark-matter-residue": 24
  },
  "powerMW": 1000
 },
 "smart-plating": {
  "machine": "assembler",
  "time": 30,
  "inputs": {
   "reinforced-iron-plate": 1,
   "rotor": 1
  },
  "outputs": {
   "smart-plating": 1
  },
  "powerMW": 15
 },
 "versatile-framework": {
  "machine": "assembler",
  "time": 24,
  "inputs": {
   "modular-frame": 1,
   "steel-beam": 12
  },
  "outputs": {
   "versatile-framework": 2
  },
  "powerMW": 15
 },
 "automated-wiring": {
  "machine": "assembler",
  "time": 24,
  "inputs": {
   "stator": 1,
   "cable": 20
  },
  "outputs": {
   "automated-wiring": 1
  },
  "powerMW": 15
 },
 "modular-engine": {
  "machine": "manufacturer",
  "time": 60,
  "inputs": {
   "motor": 2,
   "rubber": 15,
   "smart-plating": 2
  },
  "outputs": {
   "modular-engine": 1
  },
  "powerMW": 55
 },
 "adaptive-control-unit": {
  "machine": "manufacturer",
  "time": 60,
  "inputs": {
   "automated-wiring": 5,
   "circuit-board": 5,
   "heavy-modular-frame": 1,
   "computer": 2
  },
  "outputs": {
   "adaptive-control-unit": 1
  },
  "powerMW": 55
 },
 "magnetic-field-generator": {
  "machine": "assembler",
  "time": 120,
  "inputs": {
   "versatile-framework": 5,
   "electromagnetic-control-rod": 2
  },
  "outputs": {
   "magnetic-field-generator": 2
  },
  "powerMW": 15
 },
 "assembly-director-system": {
  "machine": "assembler",
  "time": 80,
  "inputs": {
   "adaptive-control-unit": 2,
   "supercomputer": 1
  },
  "outputs": {
   "assembly-director-system": 1
  },
  "powerMW": 15
 },
 "thermal-propulsion-rocket": {
  "machine": "manufacturer",
  "time": 120,
  "inputs": {
   "modular-engine": 5,
   "turbo-motor": 2,
   "cooling-system": 6,
   "fused-modular-frame": 2
  },
  "outputs": {
   "thermal-propulsion-rocket": 2
  },
  "powerMW": 55
 },
 "nuclear-pasta": {
  "machine": "particle-accelerator",
  "time": 120,
  "inputs": {
   "copper-powder": 200,
   "pressure-conversion-cube": 1
  },
  "outputs": {
   "nuclear-pasta": 1
  },
  "powerMW": 1000
 },
 "biochemical-sculptor": {
  "machine": "blender",
  "time": 120,
  "inputs": {
   "assembly-director-system": 1,
   "ficsite-trigon": 80,
   "water": 20
  },
  "outputs": {
   "biochemical-sculptor": 4
  },
  "powerMW": 1000
 },
 "ballistic-warp-drive": {
  "machine": "manufacturer",
  "time": 60,
  "inputs": {
   "thermal-propulsion-rocket": 1,
   "singularity-cell": 5,
   "superposition-oscillator": 2,
   "dark-matter-crystal": 40
  },
  "outputs": {
   "ballistic-warp-drive": 1
  },
  "powerMW": 1000
 },
 "ai-expansion-server": {
  "machine": "quantum-encoder",
  "time": 15,
  "inputs": {
   "magnetic-field-generator": 1,
   "neural-quantum-processor": 1,
   "superposition-oscillator": 1,
   "excited-photonic-matter": 25
  },
  "outputs": {
   "ai-expansion-server": 1,
   "dark-matter-residue": 25
  },
  "powerMW": 1000
 }
};

/* SAT_BUILD_COSTS : coût de construction de chaque machine/extracteur,
   recettes « inBuildGun » du wiki officiel (Template:DocsRecipes.json,
   branche stable, récupéré le 2026-12-25), ingrédients convertis en ids
   d'objets du site. Le pressuriseur de puits n'est pas compté par le
   calculateur (dépend du puits exploité) : signalé dans l'interface. */
const SAT_BUILD_COSTS = {
 "smelter": { "iron-rod": 5, "wire": 8 },
 "foundry": { "modular-frame": 10, "rotor": 10, "concrete": 20 },
 "constructor": { "reinforced-iron-plate": 2, "cable": 8 },
 "assembler": { "reinforced-iron-plate": 8, "rotor": 4, "cable": 10 },
 "manufacturer": { "motor": 10, "modular-frame": 20, "plastic": 50, "cable": 50 },
 "refinery": { "motor": 10, "encased-industrial-beam": 10, "steel-pipe": 30, "copper-sheet": 20 },
 "blender": { "computer": 10, "heavy-modular-frame": 10, "motor": 20, "aluminum-casing": 50 },
 "packager": { "steel-beam": 20, "rubber": 10, "plastic": 10 },
 "particle-accelerator": { "turbo-motor": 10, "supercomputer": 10, "fused-modular-frame": 25, "cooling-system": 50, "quickwire": 500 },
 "converter": { "fused-modular-frame": 10, "cooling-system": 25, "radio-control-unit": 50, "sam-fluctuator": 100 },
 "quantum-encoder": { "turbo-motor": 20, "supercomputer": 20, "cooling-system": 50, "time-crystal": 50, "ficsite-trigon": 100 },
 "nuclear-power-plant": { "supercomputer": 10, "heavy-modular-frame": 25, "alclad-aluminum-sheet": 100, "cable": 200, "concrete": 250 },
 "miner-mk1": { "portable-miner": 1, "iron-plate": 10, "concrete": 10 },
 "miner-mk2": { "portable-miner": 2, "encased-industrial-beam": 10, "steel-pipe": 20, "modular-frame": 10 },
 "miner-mk3": { "portable-miner": 3, "steel-pipe": 50, "supercomputer": 5, "fused-modular-frame": 10, "turbo-motor": 3 },
 "water-extractor": { "copper-sheet": 20, "reinforced-iron-plate": 10, "rotor": 10 },
 "oil-extractor": { "motor": 15, "encased-industrial-beam": 20, "cable": 60 },
 "resource-well-pressurizer": { "radio-control-unit": 10, "heavy-modular-frame": 25, "motor": 50, "alclad-aluminum-sheet": 50, "rubber": 100 },
 "resource-well-extractor": { "steel-beam": 10, "aluminum-casing": 10 }
};

if (typeof module !== 'undefined') module.exports = { SAT_MACHINES, SAT_RECIPES, SAT_BUILD_COSTS };
