import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from discover import normalize_url, parse_llm_json, score_lead_completeness
from monitor_sources import parse_page, delta_text, queue_change
from refresh_status import parse_exact_date


class CrawlerReliabilityTests(unittest.TestCase):
    def test_url_normalization_removes_tracking(self):
        self.assertEqual(
            normalize_url("https://example.org/opening?utm_source=x&id=7#section"),
            "https://example.org/opening?id=7",
        )

    def test_url_normalization_rejects_unsafe_schemes(self):
        self.assertEqual(normalize_url("javascript:alert(1)"), "")
        self.assertEqual(normalize_url("http://user:pass@example.org/"), "")
        self.assertEqual(normalize_url("http://127.0.0.1/admin"), "")

    def test_html_parser_extracts_visible_text_and_title(self):
        title, text = parse_page(
            b"<html><head><title>Student Internship</title></head>"
            b"<body><nav>Navigation</nav><h1>Applications open</h1>"
            b"<script>do not index</script><p>Deadline 31 March</p></body></html>"
        )
        self.assertEqual(title, "Student Internship")
        self.assertIn("Applications open", text)
        self.assertIn("Deadline 31 March", text)
        self.assertNotIn("do not index", text)
        self.assertNotIn("Navigation", text)

    def test_change_detector_prefers_added_text(self):
        delta = delta_text("Old page about students", "Old page about students Applications open for research interns")
        self.assertIn("Applications open", delta)

    def test_monitor_queue_deduplicates_by_source(self):
        queue = []
        first = {"source_id": "iit-srip", "url": "https://example.org", "change_hash": "a"}
        second = {"source_id": "iit-srip", "url": "https://example.org", "change_hash": "b"}
        self.assertTrue(queue_change(queue, first))
        self.assertFalse(queue_change(queue, second))
        self.assertEqual(len(queue), 1)
        self.assertEqual(queue[0]["change_hash"], "b")
        self.assertEqual(queue[0]["attempts"], 0)

    def test_exact_date_parser_is_conservative(self):
        self.assertEqual(parse_exact_date("2027-03-31"), parse_exact_date("31/03/2027"))
        self.assertIsNone(parse_exact_date("March 31, 2027"))
        self.assertIsNone(parse_exact_date("TBD"))

    def test_application_window_uses_dates_but_never_claims_open(self):
        from datetime import date
        from discover import determine_application_window

        status, reason = determine_application_window(
            {"opening_date": "2027-01-01", "closing_date": "2027-01-31"},
            date(2026, 12, 26),
        )
        self.assertEqual(status, "upcoming")
        self.assertIn("organiser", reason)

        status, reason = determine_application_window(
            {"opening_date": "2026-12-01", "closing_date": "2027-01-31"},
            date(2026, 12, 26),
        )
        self.assertEqual(status, "unknown")
        self.assertIn("requires source confirmation", reason)

        status, reason = determine_application_window(
            {"opening_date": "2026-12-01", "closing_date": "2026-12-25"},
            date(2026, 12, 26),
        )
        self.assertEqual(status, "closed")
        self.assertIn("passed", reason)

    def test_major_radar_deadline_refresh_marks_expired_items(self):
        from refresh_status import refresh_major_radar
        from datetime import date
        from tempfile import TemporaryDirectory
        import refresh_status
        original = refresh_status.MAJOR
        try:
            with TemporaryDirectory() as tmp:
                refresh_status.MAJOR = Path(tmp) / "major.json"
                refresh_status.write(refresh_status.MAJOR, {
                    "items": [
                        {"id": "expired", "status": "open", "deadline_date": "2026-12-25"},
                        {"id": "future", "status": "open", "deadline_date": "2027-01-05"},
                        {"id": "unknown", "status": "open", "deadline_date": None}
                    ]
                })
                summary = refresh_major_radar(date(2026, 12, 26), "2026-12-26T00:00:00Z")
                data = refresh_status.read(refresh_status.MAJOR, {})
                self.assertEqual(summary, {"checked": 3, "deadline_passed": 1})
                self.assertEqual(data["items"][0]["status"], "closed")
                self.assertEqual(data["items"][1]["status"], "open")
                self.assertEqual(data["items"][2]["status"], "open")
        finally:
            refresh_status.MAJOR = original

    def test_llm_parser_accepts_markdown_fenced_json(self):
        response = {
            "choices": [{
                "message": {
                    "content": 'Preface: ```json\\n{"is_opportunity": false, "evidence": []}\\n```'
                }
            }]
        }
        result = parse_llm_json(response, "test-provider", "test-model")
        self.assertFalse(result["is_opportunity"])
        self.assertEqual(result["_llm_provider"], "test-provider")

    def test_llm_parser_rejects_non_json_completion(self):
        response = {"choices": [{"message": {"content": "I cannot provide JSON."}}]}
        with self.assertRaises(RuntimeError):
            parse_llm_json(response, "test-provider", "test-model")

    def test_completeness_score_is_high_only_when_key_fields_are_present(self):
        evidence = [{"field": "eligibility", "quote": "Undergraduate students"},
                    {"field": "deadline", "quote": "Apply by 31 March"},
                    {"field": "programme", "quote": "Summer internship"}]
        score, tier, factors = score_lead_completeness(
            "official", evidence, "Undergraduate students", "https://example.org/apply",
            "31 March 2027", None, None, "Example Institute", "Research internship"
        )
        self.assertEqual(score, 100)
        self.assertEqual(tier, "complete_lead")
        self.assertEqual(factors, [])

    def test_third_party_sparse_lead_is_flagged_for_human_confirmation(self):
        score, tier, factors = score_lead_completeness(
            "discovery_platform", [], None, None, None, None, None, None, None
        )
        self.assertEqual(score, 8)
        self.assertEqual(tier, "sparse_lead")
        self.assertTrue(any("original organiser" in item for item in factors))

    def test_missing_eligibility_cannot_receive_complete_lead_tier(self):
        evidence = [{"field": "title", "quote": "Example summer internship"},
                    {"field": "deadline", "quote": "Apply by 31 March"}]
        _score, tier, _factors = score_lead_completeness(
            "official", evidence, None, "https://example.org/apply",
            "2027-03-31", None, None, "Example Institute", "Research internship"
        )
        self.assertEqual(tier, "partially_complete")


if __name__ == "__main__":
    unittest.main()
