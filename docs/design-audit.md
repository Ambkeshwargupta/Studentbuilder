# StudentBuilder redesign audit

The existing project is a lightweight static site with an established editorial palette, reusable navigation, source directory and public reviewed-opportunity endpoint. The homepage already has custom graphics and category entry points. The main product weakness was the mismatch between the public API and hardcoded homepage deadline examples; the explorer also offered only basic search and category filtering.

Design principles: retain the warm paper, ink, cobalt and lime identity; source homepage listings only from the public human-reviewed API; make empty states useful; provide filters only for real record fields; keep official evidence links visible; use CSS and IntersectionObserver for purposeful motion; respect reduced-motion preferences; preserve the static architecture and review boundary.
