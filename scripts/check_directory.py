"""Checks a provider directory against the national provider registry and says who to call first.

Usage:
    python3 scripts/check_directory.py directory.csv results.json

The CSV needs these columns: id, npi, phone, address, zip. State and specialty are optional.
It uses the free NPPES API, which needs no key. It has no dependencies outside Python.

A mismatch does not prove the directory is wrong. The registry is often the one that is out of date.
"""
import csv
import datetime as dt
import json
import re
import sys
import time
import urllib.parse
import urllib.request

API = "https://npiregistry.cms.hhs.gov/api/?"
digits = lambda s: re.sub(r"\D", "", s or "")
number = lambda s: (re.match(r"\s*(\d+)", s or "") or [None, ""])[1]


def look_up(npi):
    query = urllib.parse.urlencode({"version": "2.1", "number": npi})
    with urllib.request.urlopen(API + query, timeout=30) as reply:
        found = json.load(reply).get("results") or []
    return found[0] if found else None


def offices(record):
    main = [a for a in record.get("addresses", []) if a.get("address_purpose") == "LOCATION"]
    return main + (record.get("practiceLocations") or [])


def compare(row, record, today=None):
    """Returns the reasons to doubt one listing."""
    today = today or dt.date.today()
    if record is None:
        return ["missing"]
    basic = record.get("basic", {})
    if basic.get("status") not in (None, "A"):
        return ["closed"]
    places, why = offices(record), []
    if row.get("state") and places and row["state"].upper() not in {p.get("state") for p in places}:
        why.append("state")
    if not any(number(p.get("address_1")) == number(row["address"]) and number(row["address"]) and digits(p.get("postal_code"))[:5] == digits(row["zip"])[:5] for p in places):
        why.append("address")
    if digits(row["phone"])[-10:] not in {digits(p.get("telephone_number"))[-10:] for p in places}:
        why.append("phone")
    if row.get("specialty"):
        known = " ".join(t.get("desc", "") for t in record.get("taxonomies", [])).lower()
        if row["specialty"].lower() not in known:
            why.append("specialty")
    updated = basic.get("last_updated")
    if why and updated and (today - dt.date.fromisoformat(updated)).days > 5 * 365:
        why.append("stale")
    return why


def main(source, target):
    with open(source, newline="", encoding="utf-8-sig") as f:
        rows = list(csv.DictReader(f))
    missing = {"id", "npi", "phone", "address", "zip"} - set(rows[0] if rows else [])
    if missing:
        sys.exit(f"The file is missing these columns: {', '.join(sorted(missing))}")
    out = []
    for i, row in enumerate(rows):
        out.append({"id": row["id"], "specialty": row.get("specialty", ""), "reasons": compare(row, look_up(digits(row["npi"])))})
        print(f"\r{i + 1} of {len(rows)}", end="", file=sys.stderr)
        time.sleep(0.2)
    with open(target, "w") as f:
        json.dump(out, f, indent=1)
    print(f"\n{sum(bool(o['reasons']) for o in out)} of {len(out)} listings have something to check. Saved to {target}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(*sys.argv[1:])
