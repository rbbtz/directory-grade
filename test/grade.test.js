const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../src/grade.js');
global.window = {}; require('../data/agreement.js');
const all = (x) => Object.fromEntries(G.PARTS.map((p) => [p.id, x]));

test('the weights add up to 100 points', () => assert.ok(Math.abs(G.PARTS.reduce((t, p) => t + p.weight, 0) - 1) < 1e-12));
test("matches the proposal's own worked example (Table II.B.5: 73 percent, a C)", () => {
  const s = G.score({ network: 5 / 6, specialty: 5 / 6, phone: 3 / 6, address: 4 / 6, accepting: 4 / 6, disability: 5 / 6, telehealth: 5 / 6 });
  assert.equal(s.rounded, 73); assert.equal(s.letter, 'C');
});
test('uses the proposed letter bands', () => assert.deepEqual([100, 90, 89, 80, 79, 70, 69, 60, 59, 50, 49, 0].map(G.letter), ['A', 'A', 'B', 'B', 'C', 'C', 'D', 'D', 'E', 'E', 'F', 'F']));
test('one in four doctors out of network still gets an A', () => assert.equal(G.score({ ...all(1), network: 0.75 }).letter, 'A'));
test('worst listings come first and an old registry entry counts for less', () => {
  const ids = G.order([{ id: 'a', reasons: ['phone'] }, { id: 'b', reasons: ['closed'] }, { id: 'c', reasons: ['phone', 'stale'] }, { id: 'd', reasons: [] }]).map((l) => l.id);
  assert.deepEqual(ids, ['b', 'a', 'c', 'd']);
});
test('group totals never exceed the whole', () => {
  const { total, spec, state } = window.AGREEMENT;
  for (const g of [spec, state]) { assert.ok(g.reduce((t, r) => t + r[1], 0) <= total[0]); for (const r of g) assert.ok(r[4] <= r[2] && r[2] <= r[1]); }
});
