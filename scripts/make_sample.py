"""Writes invented checker results for a directory of 60 listings. It always writes the same file."""
import json
import pathlib
import random

R = random.Random(6)
SPEC = ["Family practice", "Psychiatry", "Clinical social work", "Internal medicine", "Cardiology", "Pediatrics", "Dermatology"]
rows = []
for i in range(60):
    x = R.random()
    why = ["closed"] if x < .03 else ["missing"] if x < .05 else [r for r, p in [("state", .06), ("address", .42), ("phone", .5), ("specialty", .06)] if R.random() < p]
    if "state" in why and "address" not in why:
        why.append("address")
    if why and why[0] not in ("closed", "missing") and R.random() < .3:
        why.append("stale")
    rows.append({"id": f"Listing {i + 101}", "specialty": R.choice(SPEC), "reasons": why})
(pathlib.Path(__file__).resolve().parent.parent / "data/sample.js").write_text("window.SAMPLE = " + json.dumps(rows, separators=(",", ":")) + ";\n")
print(sum(bool(r["reasons"]) for r in rows), "of 60")
