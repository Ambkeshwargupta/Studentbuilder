"""Static integration checks for the StudentBuilder marketplace frontend."""
from html.parser import HTMLParser
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
PAGES = [
    "index.html", "explore.html", "opportunities.html", "opportunity.html",
    "sources.html", "method.html", "contribute.html", "crawler.html",
    "major-opportunities.html", "404.html",
]


class AssetParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.assets = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        for key in ("src", "href"):
            value = attrs.get(key, "")
            if value.startswith("assets/"):
                self.assets.append(value.split("?", 1)[0].split("#", 1)[0])


class SiteUITests(unittest.TestCase):
    def test_local_assets_referenced_by_pages_exist(self):
        for page in PAGES:
            parser = AssetParser()
            parser.feed((ROOT / page).read_text(encoding="utf-8"))
            for asset in parser.assets:
                with self.subTest(page=page, asset=asset):
                    self.assertTrue((ROOT / asset).is_file(), f"Missing local asset: {asset}")

    def test_public_pages_load_the_v4_design_system(self):
        for page in PAGES:
            content = (ROOT / page).read_text(encoding="utf-8")
            with self.subTest(page=page):
                self.assertIn("assets/css/marketplace-v4.css", content)

    def test_shared_navigation_has_required_marketplace_routes(self):
        for page in ("index.html", "explore.html", "opportunities.html", "opportunity.html",
                     "sources.html", "method.html", "contribute.html", "crawler.html",
                     "major-opportunities.html"):
            content = (ROOT / page).read_text(encoding="utf-8")
            with self.subTest(page=page):
                self.assertIn('class="sb-header"', content)
                for route in (
                    "opportunities.html?category=internships",
                    "opportunities.html?category=research",
                    "opportunities.html?category=leadership",
                    "opportunities.html?category=competitions",
                    "opportunities.html?category=scholarships",
                    "opportunities.html?saved=1",
                ):
                    self.assertIn(route, content)

    def test_homepage_is_search_first_and_uses_live_listing_mount(self):
        content = (ROOT / "index.html").read_text(encoding="utf-8")
        for marker in (
            "data-search-form", "data-home-featured", "data-home-live-count",
            "sb-home-search", "sb-category-grid", "major-opportunities.html",
        ):
            with self.subTest(marker=marker):
                self.assertIn(marker, content)
        script = (ROOT / "assets/js/marketplace-home.js").read_text(encoding="utf-8")
        self.assertIn("SB.loadRecords()", script)
        self.assertIn("SB.renderCard", script)

    def test_marketplace_exposes_functional_filters_and_saved_actions(self):
        content = (ROOT / "opportunities.html").read_text(encoding="utf-8")
        for marker in (
            "data-opportunity-search", "data-filter-category", "data-filter-status",
            "data-filter-geography", "data-filter-location", "data-filter-mode", "data-filter-type",
            "data-filter-organisation", "data-filter-deadline", "data-filter-source",
            "data-filter-sort", "data-opportunity-list", "data-pagination",
            "data-leadership-tools", "data-role-query", "data-saved-count",
        ):
            with self.subTest(marker=marker):
                self.assertIn(marker, content)
        script = (ROOT / "assets/js/marketplace-listings.js").read_text(encoding="utf-8")
        data_script = (ROOT / "assets/js/marketplace-data.js").read_text(encoding="utf-8")
        self.assertIn("studentbuilder:saved-opportunities:v1", data_script)
        self.assertIn("data-save-opportunity", data_script)
        self.assertIn("PAGE_SIZE", script)
        self.assertIn("data-role-query", script)

    def test_marketplace_uses_both_public_sources_without_exposing_review_queue(self):
        script = (ROOT / "assets/js/marketplace-data.js").read_text(encoding="utf-8")
        self.assertIn('fetchJson("/api/opportunities")', script)
        self.assertIn('fetchJson("data/major-opportunities.json")', script)
        self.assertIn('item.status === "verified"', script)
        self.assertNotIn("data/discovered/pending.json", script)
        self.assertIn('item.source_quality === "unstop_listing"', script)
        self.assertIn('const sourceKind =', script)
        self.assertIn('"platform" : "official"', script)
        self.assertIn('sourceKind:"verified"', script)

    def test_dynamic_opportunity_detail_page_has_real_data_sections(self):
        content = (ROOT / "opportunity.html").read_text(encoding="utf-8")
        for marker in (
            "data-detail-title", "data-detail-organisation-about", "data-detail-eligibility", "data-detail-benefits",
            "data-detail-timeline", "data-detail-application", "data-detail-source",
            "data-related-list", "data-detail-save",
        ):
            with self.subTest(marker=marker):
                self.assertIn(marker, content)
        script = (ROOT / "assets/js/opportunity-detail.js").read_text(encoding="utf-8")
        self.assertIn("SB.loadRecords()", script)
        self.assertIn("responsibilities", script)
        self.assertIn("milestoneList", script)

    def test_major_radar_remains_a_separately_labelled_editorial_surface(self):
        content = (ROOT / "major-opportunities.html").read_text(encoding="utf-8")
        for marker in ("data-major-list", "data-major-search", "data-major-category",
                       "data-major-status", "data-major-source"):
            self.assertIn(marker, content)

    def test_legacy_premium_styles_keep_motion_accessible(self):
        premium = (ROOT / "assets/css/premium.css").read_text(encoding="utf-8")
        v4 = (ROOT / "assets/css/marketplace-v4.css").read_text(encoding="utf-8")
        self.assertIn("prefers-reduced-motion", premium)
        self.assertIn("prefers-reduced-motion", v4)
        self.assertIn("@media(max-width:720px)", v4)


if __name__ == "__main__":
    unittest.main()
