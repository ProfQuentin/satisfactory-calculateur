/* Tests carte : comptes exacts et coordonnées dans les bornes. */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert';
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../public/js/data-map.js', import.meta.url), 'utf8') + ';this.__map=SAT_MAP;', ctx);
const M = ctx.__map;
const count = k => M.layers[k].length;
const nodes = ['iron','copper','limestone','coal','caterium','quartz','sulfur','bauxite','uranium','sam','oil']
  .reduce((a, k) => a + count(k), 0);
assert.strictEqual(nodes, 459, 'nœuds de ressources');
assert.strictEqual(count('well-water') + count('well-nitrogen') + count('well-oil'), 118, 'puits satellites');
assert.strictEqual(count('cores'), 17, 'cœurs de puits');
assert.strictEqual(count('geyser'), 31, 'geysers');
assert.strictEqual(count('somersloop'), 106, 'Somersloops');
assert.strictEqual(count('mercer'), 298, 'sphères Mercer');
assert.strictEqual(count('harddrive'), 118, 'disques durs');
assert.strictEqual(count('slug-blue'), 596, 'limaces bleues');
assert.strictEqual(count('slug-yellow'), 389, 'limaces jaunes');
assert.strictEqual(count('slug-purple'), 257, 'limaces violettes');
const { minX, minY, size } = M.bounds;
const ids = new Set();
for (const [layer, markers] of Object.entries(M.layers)) {
  for (const m of markers) {
    assert.ok(m[0] >= minX && m[0] <= minX + size && m[1] >= minY && m[1] <= minY + size,
      layer + ' hors bornes: ' + m);
    if (['somersloop','mercer','harddrive','slug-blue','slug-yellow','slug-purple'].includes(layer)) {
      assert.ok(!ids.has(m[3]), 'id dupliqué ' + m[3]);
      ids.add(m[3]);
    }
  }
}
console.log('map tests OK — 459 nœuds, 118 puits, 31 geysers, 106/298/118 collectibles, 1242 limaces');
