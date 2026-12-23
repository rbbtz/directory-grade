// The scoring method CMS proposed in October 2026 (CMS-4214-P), and a call list built on it.
// No page or network code.
(function (root) {
  const PARTS = [
    { id: 'network', name: 'In the plan’s network', weight: 0.40 },
    { id: 'phone', name: 'Phone number', weight: 0.20 },
    { id: 'address', name: 'Office address', weight: 0.20 },
    { id: 'specialty', name: 'Specialty', weight: 0.10 },
    { id: 'disability', name: 'Disability access', weight: 0.035 },
    { id: 'telehealth', name: 'Telehealth', weight: 0.035 },
    { id: 'accepting', name: 'Taking new patients', weight: 0.03 },
  ];
  const letter = (n) => (n >= 90 ? 'A' : n >= 80 ? 'B' : n >= 70 ? 'C' : n >= 60 ? 'D' : n >= 50 ? 'E' : 'F');

  // share: part id to the share of records that are right, from 0 to 1.
  function score(share) {
    const raw = PARTS.reduce((t, p) => t + p.weight * share[p.id], 0) * 100;
    const rounded = Math.round(Number(raw.toFixed(9)));
    return { raw, rounded, letter: letter(rounded) };
  }

  // The share of listings a patient could actually use, if errors fall independently of each other.
  const usable = (share) => share.network * share.phone * share.address * share.accepting;

  // Findings from check_directory.py, worst first. "closed" and "missing" mean the listing itself is in doubt.
  const REASONS = {
    closed: { points: 1, text: 'This provider number was deactivated' },
    missing: { points: 1, text: 'This provider number is not in the national registry' },
    state: { points: 0.4, text: 'The registry shows only offices in another state' },
    address: { points: 0.2, text: 'The office address is not in the registry' },
    phone: { points: 0.2, text: 'The phone number is not in the registry' },
    specialty: { points: 0.1, text: 'The specialty does not match the registry' },
    stale: { points: 0, half: true, text: 'The registry entry is more than five years old, so the registry may be the one that is wrong' },
  };

  // An old registry entry is weak evidence against the directory, so it halves the doubt.
  const doubt = (reasons) => Math.min(1, reasons.reduce((t, r) => t + (REASONS[r] ? REASONS[r].points : 0), 0)) * (reasons.some((r) => REASONS[r] && REASONS[r].half) ? 0.5 : 1);

  function order(listings) {
    return listings.map((l) => ({ ...l, points: doubt(l.reasons) }))
      .sort((a, b) => b.points - a.points || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  }

  root.Grade = { PARTS, REASONS, score, letter, usable, order };
  if (typeof module !== 'undefined') module.exports = root.Grade;
})(typeof window !== 'undefined' ? window : globalThis);
