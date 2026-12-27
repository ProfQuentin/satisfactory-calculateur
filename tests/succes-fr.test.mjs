// Succès/trophées FR officiels (retour Quentin 26/12 : descriptions en
// anglais, noms français non officiels). Noms/descriptions FR et ES = listes
// officielles Steam FR/ES et trophées PS5 FR/ES ; AR/SQ sans localisation
// officielle du jeu : noms en anglais officiel (repli), descriptions traduites.
// Identifiants inchangés pour ne pas casser les cases cochées. Aucun réseau.
// Lancer : node tests/succes-fr.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(root + p, 'utf8');
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

const sb = { document: { documentElement: {} },
  localStorage: { getItem: () => 'fr', setItem: () => {} }, navigator: {} };
sb.window = sb;
vm.createContext(sb);
vm.runInContext(read('public/js/data-world.js'), sb);
vm.runInContext(read('public/js/i18n.js'), sb);
const ach = sb.SAT_WORLD.achievements;

const PC_IDS = ['build_foundations','built_space_elevator','built_manufacturers',
  'complete_all_research_trees','complete_first_research_tree','complete_gamephase1',
  'complete_gamephase2','complete_gamephase3','complete_gamephase4','complete_gamephase5',
  'complete_onboarding','drink_coffee','entered_cyberwagon','floor_is_lava','fuse_reset',
  'gathered_all_slug_types','gathered_harddrives','jumped_on_space_giraffe',
  'knocked_creature_with_vehicle','built_conveyor_belt','pipeline_placed','railway_placed',
  'picked_up_boomtape','num_player_knocked_over','petted_manta','picked_up_consumables',
  'picked_up_first_mercer','picked_up_first_somersloop','picked_up_x_mercer',
  'picked_up_x_somersloop','placed_portable_miner','printed_coupon','purchased_nut',
  'reached_highest_peak','setup_train_schedule','survived_fall_1hp','tamed_lizard_doggo',
  'too_fast','unlock_first_alt_recipe','picked_up_slug','reach_max_world_height',
  'unlock_all_milestones','destroy_foliage','visit_starting_biomes'];

test('44 succès PC + 45 trophées PS5, identifiants inchangés', () => {
  assert.equal(ach.pc.length, 44);
  assert.equal(ach.ps5.length, 45);
  assert.deepEqual([...ach.pc.map((a) => a.id)], PC_IDS);
  assert.deepEqual([...ach.ps5.map((a) => a.id)], ['satisfactory-performance', ...PC_IDS]);
  const grades = {};
  for (const a of ach.ps5) grades[a.grade] = (grades[a.grade] || 0) + 1;
  assert.deepEqual(grades, { platinum: 1, bronze: 33, silver: 8, gold: 3 });
});

test('noms FR officiels du jeu (échantillon des captures et des pièges)', () => {
  const byId = Object.fromEntries(ach.ps5.map((a) => [a.id, a]));
  const expected = {
    'satisfactory-performance': 'Performance remarquable',
    'build_foundations': 'Une base solide',
    'built_manufacturers': 'Plus grand. Plus fort. FICSIT.',
    'complete_all_research_trees': '... mais pas dans Satisfactory',
    'complete_first_research_tree': 'La curiosité est un vilain défaut…',
    'complete_gamephase1': 'Pionnière médiocre',
    'complete_gamephase3': 'Pionnière plutôt habile',
    'complete_gamephase5': 'Sauver la mise, peut-être',
    'floor_is_lava': 'Chat perché',
    'gathered_harddrives': 'Gestion des données',
    'knocked_creature_with_vehicle': "C'est qui le patron ?",
    'built_conveyor_belt': 'Spécialiste des spaghetti',
    'pipeline_placed': 'Sacré tuyau',
    'picked_up_first_mercer': 'Un rôle critique',
    'picked_up_slug': 'Hop !',
    'reach_max_world_height': 'Quelle émotion !',
    'destroy_foliage': 'Prends ça, la nature !',
    'unlock_first_alt_recipe': 'Master Chef',
    'too_fast': 'Fast & Factory',
    'placed_portable_miner': 'Rock and stone !',
  };
  for (const [id, name] of Object.entries(expected)) {
    assert.equal(byId[id].name.fr, name, id);
  }
  // Aucun ancien nom maison ne subsiste.
  const allFr = ach.ps5.map((a) => a.name.fr).join(' | ');
  for (const old of ['Un exemple concret', 'Pionnier médiocre', 'Performance Satisfactory',
                     'Maître des spaghettis', 'Chef étoilé', 'Yoink']) {
    assert.ok(!allFr.includes(old), 'ancien nom absent : ' + old);
  }
});

test('descriptions FR officielles, aucune anglaise résiduelle', () => {
  const byId = Object.fromEntries(ach.ps5.map((a) => [a.id, a]));
  assert.equal(byId.build_foundations.description.fr, 'Construisez 5 000 fondations.');
  assert.equal(byId.built_space_elevator.description.fr, "Construisez l'ascenseur orbital.");
  assert.equal(byId.gathered_all_slug_types.description.fr,
    "Récupérez les trois types d'électrolimace.");
  assert.equal(byId.purchased_nut.description.fr,
    "Construisez la statue de noix d'or de la boutique A.W.E.S.O.M.E.");
  const english = /\b(Build|Complete|Gather|Drink|Drive|Avoid|Reach|Unlock|Destroy|Visit|Place|Print|Tame|Move|Bounce|Hit|Find|Survive|Pet)\b/;
  for (const plat of ['pc', 'ps5']) {
    for (const a of ach[plat]) {
      assert.ok(a.description.fr && a.description.fr.trim(), a.id + ' desc FR');
      assert.notEqual(a.description.fr, a.description.en, a.id + ' desc FR != EN');
      assert.ok(!english.test(a.description.fr), a.id + ' desc FR sans anglais : ' + a.description.fr);
    }
  }
});

test('ES officiel, AR/SQ descriptions traduites et noms en repli anglais', () => {
  const byId = Object.fromEntries(ach.ps5.map((a) => [a.id, a]));
  assert.equal(byId.build_foundations.name.es, 'Un buen cono-cimiento');
  assert.equal(byId['satisfactory-performance'].name.es, 'Rendimiento satisfactorio');
  assert.equal(byId.picked_up_slug.name.es, '¡Zap!');
  for (const plat of ['pc', 'ps5']) {
    for (const a of ach[plat]) {
      for (const lang of ['fr', 'es', 'ar', 'sq']) {
        assert.ok(a.description[lang] && a.description[lang].trim(),
          `${a.id} description ${lang}`);
        assert.notEqual(a.description[lang], a.description.en,
          `${a.id} description ${lang} traduite`);
      }
      assert.ok(a.name.fr && a.name.es, a.id + ' noms FR/ES');
      // Pas de localisation officielle AR/SQ : pas de nom inventé.
      assert.equal(a.name.ar, undefined, a.id + ' pas de nom AR inventé');
      assert.equal(a.name.sq, undefined, a.id + ' pas de nom SQ inventé');
    }
  }
  // Le repli d'affichage donne le nom anglais officiel en AR/SQ.
  for (const lang of ['ar', 'sq']) {
    sb.I18N.setLang(lang);
    assert.equal(sb.I18N.localName(byId.build_foundations, ''), 'A Concrete Example');
    assert.equal(sb.I18N.localName({ name: byId.build_foundations.description }, ''),
      byId.build_foundations.description[lang]);
  }
  sb.I18N.setLang('fr');
  assert.equal(sb.I18N.localName(byId.build_foundations, ''), 'Une base solide');
});

test('cache-busting 20261227c + sentinelle succès FR dans le chargeur', () => {
  const html = read('public/index.html');
  assert.ok(html.includes("var V = '20261227c'"), 'chargeur version c');
  assert.ok(html.includes('css/app.css?v=20261227c'), 'CSS version c');
  assert.ok(html.includes('Performance remarquable'), 'sentinelle succès FR');
  assert.ok(html.includes("'js/data-world.js',\n    'js/engine.js'"),
    'data-world rechargeable en réparation');
  assert.ok(read('public/js/data-world.js').includes('var SAT_WORLD'),
    'data-world en var (rechargeable)');
});

console.log(`succes-fr: ${passed} tests OK`);
