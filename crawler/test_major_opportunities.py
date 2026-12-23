"""Integrity checks for the curated major-opportunity radar."""
import json
import re
import unittest
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / "data" / "major-opportunities.json"


class MajorOpportunityDataTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(DATA_PATH.read_text(encoding="utf-8"))
        cls.items = cls.data.get("items", [])

    def test_radar_has_a_useful_shortlist_and_unique_ids(self):
        self.assertGreaterEqual(len(self.items), 10)
        ids = [item.get("id") for item in self.items]
        self.assertEqual(len(ids), len(set(ids)))

    def test_each_pick_has_secure_source_links_and_required_context(self):
        for item in self.items:
            with self.subTest(item=item.get("id")):
                self.assertTrue(item.get("title"))
                self.assertTrue(item.get("organization"))
                self.assertIn(item.get("status"), {"open", "upcoming"})
                self.assertIn(item.get("source_quality"), {"official", "unstop_listing"})
                self.assertTrue(item.get("source_badge"))
                self.assertTrue(item.get("eligibility"))
                self.assertTrue(item.get("application_url"))
                for key in ("application_url", "source_url", "organiser_url", "secondary_url"):
                    value = item.get(key)
                    if value:
                        parsed = urlparse(value)
                        self.assertEqual(parsed.scheme, "https")
                        self.assertTrue(parsed.netloc)

    def test_platform_listings_are_never_mislabeled_as_official(self):
        for item in self.items:
            if item.get("source_quality") == "unstop_listing":
                with self.subTest(item=item.get("id")):
                    self.assertIn("UNSTOP", item.get("source_badge", "").upper())
                    self.assertTrue(item.get("notes"))

    def test_deadlines_are_iso_dates_or_explicitly_unannounced(self):
        for item in self.items:
            date = item.get("deadline_date")
            if date is not None:
                with self.subTest(item=item.get("id")):
                    self.assertRegex(date, r"^\\d{4}-\\d{2}-\\d{2}$")
                    self.assertTrue(item.get("deadline_label"))
            else:
                self.assertIn("not announced", item.get("deadline_label", "").lower())

    def test_curated_data_is_checked_and_timed_in_india(self):
        self.assertEqual(self.data.get("timezone"), "Asia/Kolkata")
        self.assertRegex(self.data.get("updated_at", ""), r"^\\d{4}-\\d{2}-\\d{2}$")
        self.assertGreaterEqual(sum(1 for item in self.items if item.get("status") == "open"), 5)


if __name__ == "__main__":
    unittest.main()
