import datetime as dt
import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "scripts"))
from check_directory import compare

TODAY = dt.date(2026, 12, 23)
ROW = {"id": "1", "npi": "1", "phone": "(212) 555-0100", "address": "10 Main St", "zip": "10001-1234", "state": "NY", "specialty": "Psychiatry"}


def record(**change):
    base = {"basic": {"status": "A", "last_updated": "2026-01-01"}, "taxonomies": [{"desc": "Psychiatry & Neurology, Psychiatry"}],
            "addresses": [{"address_purpose": "MAILING", "address_1": "9 PO BOX", "postal_code": "07001", "state": "NJ"},
                          {"address_purpose": "LOCATION", "address_1": "10 MAIN STREET", "postal_code": "100011234", "state": "NY", "telephone_number": "212-555-0100"}]}
    return {**base, **change}


class Check(unittest.TestCase):
    def test_match(self): self.assertEqual(compare(ROW, record(), TODAY), [])
    def test_missing(self): self.assertEqual(compare(ROW, None, TODAY), ["missing"])
    def test_mailing_address_does_not_count(self): self.assertEqual(compare({**ROW, "address": "9 PO Box", "zip": "07001"}, record(), TODAY), ["address"])
    def test_second_office_counts(self):
        r = record(practiceLocations=[{"address_1": "5 Oak Ave", "postal_code": "11201", "state": "NY", "telephone_number": "718-555-0199"}])
        self.assertEqual(compare({**ROW, "address": "5 Oak Avenue", "zip": "11201", "phone": "7185550199"}, r, TODAY), [])
    def test_other_state_and_old_entry(self):
        r = record(basic={"status": "A", "last_updated": "2015-01-01"})
        self.assertEqual(compare({**ROW, "state": "CA", "address": "1 A St", "zip": "90001"}, r, TODAY), ["state", "address", "stale"])


if __name__ == "__main__":
    unittest.main()
