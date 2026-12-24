// Helps a plan run the yearly check: clean the list, draw a fair sample and know how sure the grade is. No page code.
(function (root) {
  const Grade = root.Grade || require('./grade.js');
  function csv(text) {
    const rows = [[]]; let cell = '', q = false; const s = text.replace(/^\uFEFF/, ''), sep = s.split('\n')[0].includes('\t') ? '\t' : ',';
    for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += c; i++; } else q = false; } else cell += c; } else if (c === '"') q = true; else if (c === sep) { rows[rows.length - 1].push(cell.trim()); cell = ''; } else if (c === '\n') { rows[rows.length - 1].push(cell.trim()); cell = ''; rows.push([]); } else if (c !== '\r') cell += c; }
    rows[rows.length - 1].push(cell.trim()); return rows.filter((r) => r.some(Boolean));
  }
  const WANT = { npi: /npi/i, name: /name|provider/i, specialty: /special|taxonomy/i, address: /address|street/i, zip: /zip|postal/i, phone: /phone|tel/i, checked: /verif|checked|updated|attest/i, accepting: /accept|new patient/i };
  function read(text) {
    const [head, ...body] = csv(text), at = {}; if (!head) throw new Error('That file is empty.');
    for (const [k, re] of Object.entries(WANT)) at[k] = head.findIndex((h, i) => re.test(h) && !Object.values(at).includes(i));
    if (at.npi < 0) throw new Error('The file needs an NPI column.');
    return body.map((r, i) => ({ row: i + 2, ...Object.fromEntries(Object.entries(at).map(([k, c]) => [k, c < 0 ? null : r[c] || ''])) }));
  }

  // The last digit of an NPI is a check digit, worked out with 80840 in front.
  function validNpi(s) {
    if (!/^[12]\d{9}$/.test(s)) return false; let sum = 24;
    for (let i = 0; i < 9; i++) { let d = +s[i]; if (i % 2 === 0) { d *= 2; if (d > 9) d -= 9; } sum += d; }
    return (10 - (sum % 10)) % 10 === +s[9];
  }

  const digits = (s) => String(s || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  const DAY = 86400000;
  // Problems anyone can find without a phone call.
  function clean(list, now = Date.now()) {
    const lines = new Map(), seen = new Map(), out = [];
    for (const l of list) { const p = digits(l.phone); if (p.length === 10) { if (!lines.has(p)) lines.set(p, new Set()); lines.get(p).add((l.address || '').toLowerCase()); } }
    for (const l of list) {
      const w = [], key = [l.npi, (l.address || '').toLowerCase(), l.zip].join('|');
      if (!validNpi(l.npi)) w.push('The NPI is not a real number');
      if (seen.has(key)) w.push(`Repeats row ${seen.get(key)}`); else seen.set(key, l.row);
      if (l.phone !== null && digits(l.phone).length !== 10) w.push(l.phone ? 'The phone number is incomplete' : 'No phone number');
      else if (l.phone !== null && lines.get(digits(l.phone)).size >= 5) w.push(`${lines.get(digits(l.phone)).size} different offices share this phone number, so it may be a call center`);
      if (l.address !== null && !l.address) w.push('No office address'); else if (/\bp\.?\s*o\.?\s*box\b/i.test(l.address || '')) w.push('A PO box is not an office');
      if (l.checked !== null) { const t = Date.parse(l.checked); if (Number.isNaN(t)) w.push('No date it was last checked'); else if (now - t > 90 * DAY) w.push(`Last checked ${Math.round((now - t) / DAY)} days ago. The limit is 90`); }
      if (w.length) out.push({ ...l, why: w });
    }
    return out;
  }

  // The proposal gives 35 percent of the sample to mental health and substance use care, which had the most errors.
  const MENTAL = /psych|mental|behavior|counsel|social work|addict|substance|marriage|family therap/i;
  function sample(list, size, seed = 1) {
    let s = seed >>> 0 || 1; const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
    const pool = [...new Map(list.map((l) => [[l.npi, l.address, l.zip].join('|'), l])).values()], mind = pool.filter((l) => MENTAL.test(l.specialty || '')), rest = pool.filter((l) => !MENTAL.test(l.specialty || ''));
    const draw = (l, n) => { const c = [...l]; for (let i = 0; i < Math.min(n, c.length); i++) { const j = i + Math.floor(rnd() * (c.length - i)); [c[i], c[j]] = [c[j], c[i]]; } return c.slice(0, n); };
    let a = Math.min(mind.length, Math.round(size * 0.35)), b = Math.min(rest.length, size - a); a = Math.min(mind.length, size - b);
    return { picked: [...draw(mind, a), ...draw(rest, b)], mental: a, other: b, short: size - a - b };
  }

  // How far the true score could sit from the one a sample gives. It assumes one bad listing tends to be wrong
  // in every way at once, which is the cautious case. 1.96 standard errors is the usual 95 percent.
  function range(share, n) {
    const mid = Grade.score(share).raw; let sd = 0, center = 0;
    for (const p of Grade.PARTS) { const q = (share[p.id] * n + 1.92) / (n + 3.84); center += p.weight * q * 100; sd += p.weight * Math.sqrt(q * (1 - q)); }
    const e = (196 * sd) / Math.sqrt(n + 3.84), low = Math.max(0, center - e), high = Math.min(100, Math.max(center + e, mid));
    return { low, high, letters: [Grade.letter(Math.round(low)), Grade.letter(Math.round(high))] };
  }
  // The fewest checks that leave only one possible letter.
  function enough(share, most = 20000) {
    const one = (n) => { const r = range(share, n); return r.letters[0] === r.letters[1]; };
    if (!one(most)) return null; let lo = 1, hi = most; while (lo < hi) { const m = (lo + hi) >> 1; one(m) ? (hi = m) : (lo = m + 1); } return lo;
  }

  root.Audit = { read, validNpi, clean, sample, range, enough, csv };
  if (typeof module !== 'undefined') module.exports = root.Audit;
})(typeof window !== 'undefined' ? window : globalThis);
