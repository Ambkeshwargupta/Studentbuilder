"""Basic UI integration checks for the static StudentBuilder site."""
from html.parser import HTMLParser
from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]
PAGES = [
    "index.html", "explore.html", "opportunities.html", "sources.html",
    "method.html", "contribute.html", "crawler.html", "major-opportunities.html", "404.html",
]


class AssetParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.assets = []
        self.tags = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        self.tags.append((tag, attrs))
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

    def test_all_main_pages_load_the_premium_design_system(self):
        for page in PAGES:
            content = (ROOT / page).read_text(encoding="utf-8")
            with self.subTest(page=page):
                self.assertIn('assets/css/premium.css', content)

    def test_homepage_preserves_search_and_category_navigation(self):
        content = (ROOT / "index.html").read_text(encoding="utf-8")
        for marker in (
            'data-search-form', 'data-source-count', 'data-tilt', 'data-major-preview', 'major-opportunities.html',
            'opportunities.html?category=research',
            'opportunities.html?category=leadership',
            'opportunities.html?category=opensource',
            'opportunities.html?category=events',
            'opportunities.html?category=scholarships',
            'opportunities.html?category=learning',
        ):
            with self.subTest(marker=marker):
                self.assertIn(marker, content)

    def test_major_opportunities_page_has_filters_and_listing_mount(self):
        content = (ROOT / "major-opportunities.html").read_text(encoding="utf-8")
        for marker in ("data-major-list", "data-major-search", "data-major-category", "data-major-status", "data-major-source"):
            with self.subTest(marker=marker):
                self.assertIn(marker, content)

    def test_premium_styles_include_mobile_and_reduced_motion_rules(self):
        premium = (ROOT / "assets/css/premium.css").read_text(encoding="utf-8")
        home = (ROOT / "assets/css/home-premium.css").read_text(encoding="utf-8")
        self.assertIn("prefers-reduced-motion", premium)
        self.assertIn("prefers-reduced-motion", home)
        self.assertRegex(home, r"@media\s*\(max-width:\s*620px\)")


if __name__ == "__main__":
    unittest.main()
