const test = require('node:test'), assert = require('node:assert/strict');
const A = require('../src/audit.js'), G = require('../src/grade.js');
const share = (o = {}) => ({ ...Object.fromEntries(G.PARTS.map((p) => [p.id, 1])), ...o });
const npi = (n) => { for (let d = 0; d < 10; d++) if (A.validNpi(`${n}${d}`)) return `${n}${d}`; };

test('checks the NPI check digit', () => { assert.equal(A.validNpi('1234567893'), true); assert.equal(A.validNpi('1234567890'), false); assert.equal(A.validNpi('123456789'), false); });
test('finds what a phone call is not needed for', () => {
  const rows = ['NPI,Provider name,Specialty,Address,Zip,Phone,Last verified', `${npi('112233445')},A,Cardiology,1 Elm St,11238,212-555-0101,2026-12-01`, `${npi('112233445')},A,Cardiology,1 Elm St,11238,212-555-0101,2026-12-01`, `${npi('112233446')},B,Cardiology,PO Box 9,11238,555-0101,2026-01-01`];
  const w = A.clean(A.read(rows.join('\n')), Date.parse('2026-12-24')); assert.deepEqual(w.map((x) => x.row), [3, 4]); assert.match(w[0].why[0], /Repeats row 2/); assert.equal(w[1].why.length, 3); assert.match(w[1].why[2], /357 days/);
});
test('spots one phone number used by many offices', () => { const l = ['npi,address,phone', ...Array.from({ length: 5 }, (_, i) => `${npi(`11223344${i}`)},${i} Elm St,212-555-0100`)]; assert.match(A.clean(A.read(l.join('\n')))[0].why[0], /5 different offices/); });
test('draws 35 percent from mental health, the same way each time', () => {
  const l = Array.from({ length: 1000 }, (_, i) => ({ npi: String(i), address: '', zip: '', specialty: i % 5 ? 'Cardiology' : 'Clinical psychologist' })), a = A.sample(l, 200, 7);
  assert.deepEqual([a.mental, a.other, a.short], [70, 130, 0]); assert.equal(new Set(a.picked.map((x) => x.npi)).size, 200); assert.deepEqual(A.sample(l, 200, 7), a); assert.notDeepEqual(A.sample(l, 200, 8).picked, a.picked);
});
test('a small directory gives what it has', () => { const a = A.sample([{ npi: '1', specialty: 'Counselor' }], 10); assert.deepEqual([a.picked.length, a.short], [1, 9]); });
test('more checks narrow the range', () => { const s = share({ network: 0.75 }), a = A.range(s, 50), b = A.range(s, 1000); assert.ok(a.high - a.low > b.high - b.low); assert.ok(b.low < 90 && b.high >= 90); });
test('the range holds the true score at least 95 times in 100', () => {
  let s = 9; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647), t = share({ network: 0.8, phone: 0.9, address: 0.85 }), truth = G.score(t).raw; let hit = 0;
  for (let k = 0; k < 600; k++) { const got = share(); for (const p of G.PARTS) { let c = 0; for (let i = 0; i < 200; i++) c += rnd() < t[p.id]; got[p.id] = c / 200; } const r = A.range(got, 200); hit += r.low <= truth && truth <= r.high; }
  assert.ok(hit / 600 >= 0.95, String(hit / 600));
});
test('says how many checks settle the letter', () => { const n = A.enough(share({ network: 0.8, phone: 0.8, address: 0.8, specialty: 0.8 })), r = A.range(share({ network: 0.8, phone: 0.8, address: 0.8, specialty: 0.8 }), n); assert.equal(r.letters[0], r.letters[1]); });
