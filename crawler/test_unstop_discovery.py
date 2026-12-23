"""Tests for reserved Unstop discovery queries."""
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "crawler"))
from discover import load_search_queries, select_search_queries


class UnstopDiscoveryTests(unittest.TestCase):
    def test_each_run_reserves_two_unstop_queries(self):
        queries = load_search_queries()
        selected = select_search_queries(queries, max_queries=6, run_slot=0, unstop_budget=2)
        self.assertEqual(len(selected), 6)
        self.assertEqual(sum(1 for row in selected if row.get("source") == "unstop"), 2)
        self.assertEqual(sum(1 for row in selected if row.get("source") != "unstop"), 4)

    def test_unstop_queries_rotate_between_runs(self):
        queries = load_search_queries()
        first = {row["query"] for row in select_search_queries(queries, 6, 0, 2) if row.get("source") == "unstop"}
        second = {row["query"] for row in select_search_queries(queries, 6, 1, 2) if row.get("source") == "unstop"}
        self.assertEqual(len(first), 2)
        self.assertEqual(len(second), 2)
        self.assertTrue(first.isdisjoint(second))

    def test_unstop_bank_covers_multiple_opportunity_types(self):
        queries = load_search_queries()
        unstop = [row for row in queries if row.get("source") == "unstop"]
        self.assertGreaterEqual(len(unstop), 8)
        self.assertTrue({"events", "research", "scholarships", "leadership"}.issubset(
            {row["category"] for row in unstop}
        ))

    def test_general_queries_continue_rotating(self):
        queries = load_search_queries()
        first = select_search_queries(queries, 6, 0, 2)
        second = select_search_queries(queries, 6, 1, 2)
        first_general = [row["query"] for row in first if row.get("source") != "unstop"]
        second_general = [row["query"] for row in second if row.get("source") != "unstop"]
        self.assertEqual(len(first_general), 4)
        self.assertEqual(len(second_general), 4)
        self.assertNotEqual(first_general, second_general)


if __name__ == "__main__":
    unittest.main()
