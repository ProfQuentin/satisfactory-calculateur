/* Tests réglages avancés sauvegardés + suivi de progression.
   Mapping palier -> maximum débloqué, priorité du choix manuel,
   ancien état sans réglages, aller-retour de sauvegarde. */
import assert from 'node:assert';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const S = require('../public/js/settings.js');

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('mapping palier -> maximum débloqué (0, 4, 6, 7, 8, 9)', () => {
  assert.deepEqual(S.defaultsForTier(0), { minerMk: 1, beltMk: 1, pipeMk: 1 });
  assert.deepEqual(S.defaultsForTier(4), { minerMk: 2, beltMk: 3, pipeMk: 1 });
  /* Cas Quentin, palier 6 : pas encore foreuse Mk.3 (palier 8)
     ni convoyeur Mk.5 (palier 7). */
  assert.deepEqual(S.defaultsForTier(6), { minerMk: 2, beltMk: 4, pipeMk: 2 });
  assert.deepEqual(S.defaultsForTier(7), { minerMk: 2, beltMk: 5, pipeMk: 2 });
  assert.deepEqual(S.defaultsForTier(8), { minerMk: 3, beltMk: 5, pipeMk: 2 });
  assert.deepEqual(S.defaultsForTier(9), { minerMk: 3, beltMk: 6, pipeMk: 2 });
  assert.equal(S.defaultsForTier(null), null);
  assert.equal(S.defaultsForTier(12), null);
});

test('suivi actif : le maximum suit le changement de palier', () => {
  let s = S.sanitizeSettings({ minerMk: 3, beltMk: 5, pipeMk: 2, followProgress: true });
  s = S.applyTierDefaults(s, 6);
  assert.deepEqual(
    { minerMk: s.minerMk, beltMk: s.beltMk, pipeMk: s.pipeMk },
    { minerMk: 2, beltMk: 4, pipeMk: 2 });
  s = S.applyTierDefaults(s, 8);
  assert.equal(s.minerMk, 3);
  assert.equal(s.beltMk, 5);
});

test('choix manuel : jamais écrasé par l’auto', () => {
  const manual = { minerMk: 1, beltMk: 2, pipeMk: 1, purity: 'pure',
    overclockExtractors: 200, overclockMachines: 150, followProgress: false };
  const after = S.applyTierDefaults(manual, 9);
  assert.deepEqual(after, S.sanitizeSettings(manual));
  /* Pureté et boost survivent aussi au suivi actif. */
  const auto = S.applyTierDefaults({ ...manual, followProgress: true }, 6);
  assert.equal(auto.purity, 'pure');
  assert.equal(auto.overclockExtractors, 200);
  assert.equal(auto.minerMk, 2);
});

test('ancien état sans réglages : null, puis maximum du palier', () => {
  assert.equal(S.sanitizeSettings(undefined), null);
  assert.equal(S.sanitizeSettings(null), null);
  assert.equal(S.sanitizeSettings({}), null);
  assert.equal(S.sanitizeSettings({ tier: 6, altUnlocked: [] }), null);
  const resolved = S.resolveSettings(null, 6,
    { minerMk: 3, beltMk: 5, pipeMk: 2, purity: 'normal' });
  assert.deepEqual(
    { minerMk: resolved.minerMk, beltMk: resolved.beltMk, pipeMk: resolved.pipeMk },
    { minerMk: 2, beltMk: 4, pipeMk: 2 });
  assert.equal(resolved.followProgress, true);
});

test('compte vs local : le sauvegardé prime, valeurs bornées', () => {
  const saved = { minerMk: 2, beltMk: 4, pipeMk: 2, purity: 'impure',
    overclockExtractors: 999, overclockMachines: 50, followProgress: false };
  const resolved = S.resolveSettings(saved, 9,
    { minerMk: 3, beltMk: 6, pipeMk: 2 });
  assert.equal(resolved.minerMk, 2, 'choix manuel du compte conservé');
  assert.equal(resolved.beltMk, 4);
  assert.equal(resolved.overclockExtractors, 250, 'boost plafonné');
  assert.equal(resolved.overclockMachines, 100, 'boost plancher');
  assert.equal(resolved.purity, 'impure');
});

test('aller-retour sauvegarde (JSON compte/navigateur)', () => {
  const s = S.sanitizeSettings({ minerMk: 2, beltMk: 4, pipeMk: 2,
    purity: 'normal', overclockExtractors: 150, overclockMachines: 100,
    followProgress: true });
  const roundTrip = S.sanitizeSettings(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(roundTrip, s);
});

console.log(`\n${passed} tests réglages OK`);
