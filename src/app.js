{
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const { PARTS, REASONS, score, order } = Grade;
  const num = (n) => n.toLocaleString('en-US');
  const share = Object.fromEntries(PARTS.map((p) => [p.id, 1])); share.network = 0.75;
  const A = AGREEMENT;
  let group = 'spec', results = order(SAMPLE);

  const SPEC = { 'QUALIFIED SPEECH LANGUAGE PATHOLOGIST': 'Speech therapy', 'EMERGENCY MEDICINE': 'Emergency medicine', 'OCCUPATIONAL THERAPIST IN PRIVATE PRACTICE': 'Occupational therapy', 'MARRIAGE AND FAMILY THERAPIST': 'Marriage and family therapy', 'CERTIFIED REGISTERED NURSE ANESTHETIST (CRNA)': 'Nurse anesthesia', 'MENTAL HEALTH COUNSELOR': 'Mental health counseling', 'CLINICAL SOCIAL WORKER': 'Clinical social work', 'PHYSICAL THERAPIST IN PRIVATE PRACTICE': 'Physical therapy', 'PSYCHIATRY': 'Psychiatry', 'NURSE PRACTITIONER': 'Nurse practitioners', 'INTERNAL MEDICINE': 'Internal medicine', 'FAMILY PRACTICE': 'Family practice', 'CARDIOVASCULAR DISEASE (CARDIOLOGY)': 'Cardiology', 'DERMATOLOGY': 'Dermatology', 'OPHTHALMOLOGY': 'Eye doctors', 'CHIROPRACTIC': 'Chiropractic' };
  const HOT = new Set(['MARRIAGE AND FAMILY THERAPIST', 'MENTAL HEALTH COUNSELOR', 'CLINICAL SOCIAL WORKER', 'PSYCHIATRY']);

  const oneIn = (x) => { const n = Math.round(1 / x); return Math.abs(1 / n - x) < 0.006 ? `One in ${['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] || n}` : `${Math.round(x * 100)} percent of`; };

  // One hundred invented listings. The same shuffle every time, so a slider only ever adds or removes marks.
  const NAMES = 'Abbott Acosta Adler Ahmed Alvarez Amato Baird Banks Barros Bellamy Bishop Blum Bower Brandt Cabrera Calloway Carver Chan Cho Clement Conrad Corey Dalton Darby Desai Dietz Dolan Duarte Eaton Ellis Emery Estes Farley Fenn Flores Foss Frye Gage Garner Gibbs Goff Grady Gupta Hale Hardin Hewitt Hobbs Holt Hurley Ibarra Irwin Jain Jarvis Joyner Kane Kemp Kessler Khan Kirby Koch Lacey Landry Lin Lowell Lund Mabry Malik Marsh Mercer Moran Nash Neal Nolan Novak Oakes Ogden Orr Osman Page Park Patel Pike Platt Quinn Ramos Reyes Rhodes Roth Sadler Santos Shaw Singh Stark Tate Tran Vance Vega Walsh Whit York'.split(' ');
  const KINDS = ['Family', 'Internal', 'Cardiology', 'Psychiatry', 'Dermatology', 'Pediatrics', 'Eye care'], STREETS = ['Elm', 'Mill', 'Court', 'Grove', 'High', 'Canal', 'Pearl', 'Union'];
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const shuffle = () => { const l = NAMES.map((_, i) => i); for (let i = 99; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const turn = Object.fromEntries(PARTS.map((p) => [p.id, shuffle()]));
  const book = NAMES.map((n, i) => ({ name: `${n} ${'ABCDEGHJKLMNPRST'[i * 7 % 16]}`, kind: KINDS[(i * 5) % 7], street: `${12 + ((i * 37) % 180)} ${STREETS[(i * 3) % 8]} St`, phone: `555-01${String(i).padStart(2, '0')}` }));

  // Errors in one detail fall evenly on listings that are otherwise right and otherwise wrong,
  // which is what "independent" means, so the count of good listings is exact and not luck.
  function marks() {
    const bad = NAMES.map(() => new Set()); let good = new Set(NAMES.keys()), want = 100;
    for (const id of ['network', 'phone', 'address', 'accepting', 'specialty']) {
      const errors = Math.round((1 - share[id]) * 100); want *= share[id];
      const fromGood = id === 'specialty' ? Math.round((errors * good.size) / 100) : good.size - Math.round(want);
      const inGood = turn[id].filter((i) => good.has(i)).slice(0, fromGood), inBad = turn[id].filter((i) => !good.has(i)).slice(0, Math.max(0, errors - fromGood));
      for (const i of [...inGood, ...inBad]) bad[i].add(id);
      if (id !== 'specialty') good = new Set([...good].filter((i) => !bad[i].has(id)));
    }
    return { bad, good };
  }

  function grade() {
    const s = score(share), out = 1 - share.network, others = PARTS.every((p) => p.id === 'network' || share[p.id] === 1);
    $('letter').textContent = s.letter; $('points').textContent = `${s.rounded} out of 100`;
    $('headline').textContent = others && out > 0 ? `${oneIn(out)} listed doctors could be out of network and the directory would ${s.letter === 'A' ? 'still get an A' : `get ${s.letter === 'F' || s.letter === 'E' ? 'an' : 'a'} ${s.letter}`}.` : `This directory would get ${'AEF'.includes(s.letter) ? 'an' : 'a'} ${s.letter}.`;
    const { bad, good } = marks();
    $('works').textContent = good.size;
    const cut = (on, text, cls = '') => `<span class="${cls}${on ? ' cut' : ''}">${text}</span>`;
    $('book').innerHTML = book.map((l, i) => `<div class="${good.has(i) ? 'ok' : ''}${bad[i].has('network') ? ' out' : ''}"><b>${l.name}</b>${cut(bad[i].has('specialty'), l.kind, 'kind')}${cut(bad[i].has('address'), l.street, 'street')}${cut(bad[i].has('phone'), l.phone, 'phone')}${bad[i].has('accepting') ? '<em>full</em>' : ''}</div>`).join('');
  }
  $('sets').innerHTML = PARTS.map((p) => `<div><label for="g-${p.id}"><span>${p.name} <small>${+(p.weight * 100).toFixed(1)} points</small></span><span id="n-${p.id}">${Math.round(share[p.id] * 100)}%</span></label><input type="range" id="g-${p.id}" data-p="${p.id}" min="0" max="100" value="${share[p.id] * 100}"></div>`).join('');
  $('sets').oninput = (e) => { const p = e.target.dataset.p; share[p] = e.target.value / 100; $(`n-${p}`).textContent = `${e.target.value}%`; grade(); sure(); };

  const [all, zip, , none, states] = A.total;
  $('gaphead').textContent = `Two federal lists disagree on where ${num(Math.round(zip / 1000) * 1000)} clinicians work`;
  $('gaptext').textContent = `Under the proposal, plans could use the national registry for their 90-day checks. I compared it with Medicare's own listing for ${num(all)} clinicians. For ${Math.round((zip / all) * 100)} percent, no ZIP code matches. For ${num(states)}, not even the state does. A check against the registry alone would mislead a plan.`;
  function bars() {
    $('tabs').innerHTML = [['spec', 'By specialty'], ['state', 'By state'], ['updated', 'By age of registry entry']].map(([k, t]) => `<button type="button" data-g="${k}" aria-pressed="${group === k}">${t}</button>`).join('');
    let rows;
    if (group === 'spec') rows = A.spec.filter((r) => SPEC[r[0]]).map((r) => [SPEC[r[0]], r[2] / r[1], HOT.has(r[0])]);
    else if (group === 'state') rows = [...A.state.slice(0, 8), ...A.state.slice(-8)].map((r) => [r[0], r[2] / r[1], r[0] === 'NY']);
    else rows = [...A.updated].reverse().map((r) => [`Updated ${r[0]}`, r[2] / r[1], false]);
    $('bars').innerHTML = rows.map(([t, v, hot]) => `<div class="bar${hot ? ' hot' : ''}"><span>${esc(t)}</span><span><i style="width:${v * 100}%"></i></span><b>${Math.round(v * 100)}%</b></div>`).join('')
      + (group === 'spec' ? '<p class="small">Green marks mental health care.</p>' : group === 'state' ? '<p class="small">The eight highest and eight lowest. Green marks New York.</p>' : '');
  }
  $('tabs').onclick = (e) => { if (e.target.dataset.g) { group = e.target.dataset.g; bars(); } };

  function calls() {
    const doubt = results.filter((r) => r.points > 0), n = Math.min(+$('calls').value, doubt.length);
    $('calls').max = Math.max(1, doubt.length); $('callsn').textContent = n;
    const sum = (l) => l.reduce((t, r) => t + r.points, 0);
    $('covered').textContent = doubt.length ? `${doubt.length} of ${results.length} listings have something to check. The first ${n} calls cover ${Math.round((sum(doubt.slice(0, n)) / sum(doubt)) * 100)} percent of the points in doubt. Calling in random order would cover about ${Math.round((n / doubt.length) * 100)} percent.` : 'Nothing to check.';
    $('list').innerHTML = doubt.slice(0, 24).map((r, i) => `<li class="${i < n ? 'on' : ''}"><strong>${esc(r.id)}${r.specialty ? `, ${esc(r.specialty)}` : ''}</strong>${r.reasons.map((x) => `<span>${REASONS[x] ? REASONS[x].text : esc(x)}</span>`).join('')}</li>`).join('');
  }
  $('calls').oninput = calls;
  $('file').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { const data = JSON.parse(await f.text()); if (!Array.isArray(data) || !data.every((r) => r.id && Array.isArray(r.reasons))) throw new Error(); results = order(data); calls(); $('said').textContent = `Showing ${results.length} listings from ${f.name}.`; }
    catch { $('said').textContent = 'That file did not come from the checker script.'; }
  };
  const an = (l) => `${'AEF'.includes(l) ? 'an' : 'a'} ${l}`;
  function sure() {
    const n = +$('checks').value, r = Audit.range(share, n), s = score(share), need = Audit.enough(share), all = [...'ABCDEF'].filter((l) => l >= r.letters[1] && l <= r.letters[0]);
    $('checksn').textContent = num(n);
    $('sure').textContent = all.length === 1 ? `${num(n)} checks are enough. The grade is ${an(all[0])} either way.` : `With ${num(n)} checks the true score is likely between ${Math.round(r.low)} and ${Math.round(r.high)}. That could be ${all.length === 2 ? `${an(all[0])} or ${an(all[1])}` : `anything from ${an(all[0])} to ${an(all[all.length - 1])}`}. ${need ? `It takes about ${num(need)} checks to be sure of the letter.` : 'The score sits so close to a cutoff that no reasonable number of checks would settle it.'}`;
    $('scale').innerHTML = [['F', 0, 50], ['E', 50, 60], ['D', 60, 70], ['C', 70, 80], ['B', 80, 90], ['A', 90, 100]].map(([l, a, b]) => `<span style="left:${a}%;width:${b - a}%">${l}</span>`).join('') + `<i style="left:${r.low}%;width:${Math.max(0.6, r.high - r.low)}%"></i><b style="left:${s.raw}%"></b>`;
    $('scale').setAttribute('aria-label', `Score ${s.rounded}, likely between ${Math.round(r.low)} and ${Math.round(r.high)}.`);
  }
  $('checks').oninput = () => { sure(); if (mine) check(); };

  let mine = null, drawn = null, problems = [];
  function check() {
    problems = Audit.clean(mine); drawn = Audit.sample(mine, +$('checks').value, 2028);
    const by = new Map(); for (const p of problems) for (const w of p.why) { const k = w.replace(/row \d+/, 'an earlier row').replace(/^\d+ different/, 'Many different').replace(/Last checked \d+ days ago\. The limit is 90/, 'Last checked more than 90 days ago'); if (!by.has(k)) by.set(k, []); by.get(k).push(p.row); }
    $('found').innerHTML = `<p class="answer">${problems.length ? `${num(problems.length)} of ${num(mine.length)} listings need a fix before anyone picks up a phone.` : `All ${num(mine.length)} listings pass the desk check.`}</p><ul>${[...by].sort((a, b) => b[1].length - a[1].length).map(([w, l]) => `<li><b>${num(l.length)}</b><span>${esc(w)}.<small>Rows ${l.slice(0, 8).join(', ')}${l.length > 8 ? ` and ${num(l.length - 8)} more` : ''}</small></span></li>`).join('')}</ul><p>The sample holds ${num(drawn.picked.length)} listings: ${num(drawn.mental)} in mental health and substance use care and ${num(drawn.other)} in everything else.${drawn.short ? ` The directory is ${num(drawn.short)} short of the size you chose.` : ''}</p>`;
    $('draws').hidden = false; $('saveclean').hidden = !problems.length;
  }
  const open2 = (text, name) => { mine = Audit.read(text); if (!mine.length) throw new Error('No listings found.'); check(); $('minesaid').textContent = `${num(mine.length)} listings read from ${name}.`; };
  $('mine').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { open2(await f.text(), f.name); } catch (err) { $('minesaid').textContent = err.message; } e.target.value = ''; };
  $('try').onclick = () => open2(DIRECTORY, 'the example');
  const saveCsv = (rows, name) => { const q = (v) => { const s = String(v ?? ''), t = /^[=+@-]/.test(s) ? `'${s}` : s; return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; }, a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.map((r) => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  $('savesample').onclick = () => saveCsv([['Row', 'NPI', 'Provider', 'Specialty', 'Address', 'Phone', ...PARTS.map((p) => `${p.name} right? (yes or no)`)], ...drawn.picked.map((l) => [l.row, l.npi, l.name, l.specialty, l.address, l.phone, ...PARTS.map(() => '')])], 'directory-sample.csv');
  $('saveclean').onclick = () => saveCsv([['Row', 'NPI', 'Provider', 'What to fix'], ...problems.map((l) => [l.row, l.npi, l.name, l.why.join('; ')])], 'directory-fixes.csv');
  grade(); bars(); calls(); sure();
}
