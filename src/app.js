{
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const { PARTS, REASONS, score, usable, order } = Grade;
  const num = (n) => n.toLocaleString('en-US');
  const share = Object.fromEntries(PARTS.map((p) => [p.id, 1])); share.network = 0.75;
  const A = AGREEMENT;
  let group = 'spec', results = order(SAMPLE);

  const SPEC = { 'QUALIFIED SPEECH LANGUAGE PATHOLOGIST': 'Speech therapy', 'EMERGENCY MEDICINE': 'Emergency medicine', 'OCCUPATIONAL THERAPIST IN PRIVATE PRACTICE': 'Occupational therapy', 'MARRIAGE AND FAMILY THERAPIST': 'Marriage and family therapy', 'CERTIFIED REGISTERED NURSE ANESTHETIST (CRNA)': 'Nurse anesthesia', 'MENTAL HEALTH COUNSELOR': 'Mental health counseling', 'CLINICAL SOCIAL WORKER': 'Clinical social work', 'PHYSICAL THERAPIST IN PRIVATE PRACTICE': 'Physical therapy', 'PSYCHIATRY': 'Psychiatry', 'NURSE PRACTITIONER': 'Nurse practitioners', 'INTERNAL MEDICINE': 'Internal medicine', 'FAMILY PRACTICE': 'Family practice', 'CARDIOVASCULAR DISEASE (CARDIOLOGY)': 'Cardiology', 'DERMATOLOGY': 'Dermatology', 'OPHTHALMOLOGY': 'Eye doctors', 'CHIROPRACTIC': 'Chiropractic' };
  const HOT = new Set(['MARRIAGE AND FAMILY THERAPIST', 'MENTAL HEALTH COUNSELOR', 'CLINICAL SOCIAL WORKER', 'PSYCHIATRY']);

  const oneIn = (x) => { const n = Math.round(1 / x); return Math.abs(1 / n - x) < 0.006 ? `One in ${['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] || n}` : `${Math.round(x * 100)} percent of`; };
  function grade() {
    const s = score(share), out = 1 - share.network, others = PARTS.every((p) => p.id === 'network' || share[p.id] === 1);
    $('letter').textContent = s.letter; $('points').textContent = `${s.rounded} out of 100`;
    $('headline').textContent = others && out > 0 ? `${oneIn(out)} listed doctors could be out of network and the directory would ${s.letter === 'A' ? 'still get an A' : `get ${s.letter === 'F' || s.letter === 'E' ? 'an' : 'a'} ${s.letter}`}.` : `This directory would get ${'AEF'.includes(s.letter) ? 'an' : 'a'} ${s.letter}.`;
    $('sub').textContent = 'Medicare wants health plans to publish a letter grade for their doctor directories. Being in the network counts for 40 of 100 points, so other correct details can cover for it.';
    const u = Math.round(usable(share) * 100);
    $('use').textContent = `A patient needs a doctor who is in the network, reachable by phone, at the listed address and taking new patients. If errors are spread evenly, about ${u} percent of these listings would pass all four.`;
  }
  $('sets').innerHTML = PARTS.map((p) => `<div><label for="g-${p.id}"><span>${p.name} <small>${+(p.weight * 100).toFixed(1)} points</small></span><span id="n-${p.id}">${Math.round(share[p.id] * 100)}%</span></label><input type="range" id="g-${p.id}" data-p="${p.id}" min="0" max="100" value="${share[p.id] * 100}"></div>`).join('');
  $('sets').oninput = (e) => { const p = e.target.dataset.p; share[p] = e.target.value / 100; $(`n-${p}`).textContent = `${e.target.value}%`; grade(); };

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
      + (group === 'spec' ? '<p class="small">Orange marks mental health care.</p>' : group === 'state' ? '<p class="small">The eight highest and eight lowest. Orange marks New York.</p>' : '');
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
  grade(); bars(); calls();
}
