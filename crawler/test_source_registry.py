"""Configuration integrity tests for StudentBuilder's monitored sources and search bank."""
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "crawler"))
from discover import normalize_url, CATEGORY_KEYS


class SourceRegistryTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.sources = json.loads((ROOT / "sources" / "monitor.json").read_text(encoding="utf-8"))
        cls.queries = json.loads((ROOT / "crawler" / "queries.json").read_text(encoding="utf-8"))
        cls.public_sources = json.loads((ROOT / "data" / "sources.json").read_text(encoding="utf-8"))

    def test_monitored_source_ids_are_unique(self):
        ids = [item["id"] for item in self.sources]
        self.assertEqual(len(ids), len(set(ids)))

    def test_monitored_sources_have_safe_https_urls_and_valid_categories(self):
        for item in self.sources:
            with self.subTest(source=item.get("id")):
                url = str(item.get("url", ""))
                self.assertTrue(url.startswith("https://"))
                self.assertTrue(normalize_url(url), "URL must be a normalizable public HTTP(S) URL")
                self.assertIn(item.get("category"), CATEGORY_KEYS)
                self.assertIn(item.get("authority"), {"official", "discovery_platform", "verified_listing"})
                self.assertGreaterEqual(int(item.get("check_interval_hours", 0)), 4)
                self.assertLessEqual(int(item.get("check_interval_hours", 999)), 168)

    def test_monitored_source_urls_are_unique(self):
        urls = [normalize_url(str(item["url"])) for item in self.sources]
        self.assertEqual(len(urls), len(set(urls)))

    def test_search_queries_are_well_formed(self):
        self.assertGreaterEqual(len(self.queries), 20)
        for item in self.queries:
            with self.subTest(query=item.get("query")):
                self.assertIn(item.get("category"), CATEGORY_KEYS)
                self.assertTrue(str(item.get("query", "")).strip())

    def test_state_and_national_sources_are_in_coverage(self):
        ids = {item["id"] for item in self.sources}
        self.assertTrue({"iitkgp-grishma", "iisc-cni-research-intern", "mospi-nios",
                         "meity-diis-eligibility", "mp-merayuva", "mpcost-main",
                         "mp-young-scientist-congress", "rgpv-career"}.issubset(ids))


if __name__ == "__main__":
    unittest.main()
