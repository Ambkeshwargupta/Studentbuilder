# StudentBuilder design principles

## Direction: a student opportunity marketplace

StudentBuilder should behave like a useful destination, not a SaaS pitch page. The visual direction borrows interaction lessons from established marketplaces: prominent search, clear top-level category navigation, browsable opportunity shelves, practical filters, and listing cards that expose the decision-making information before a user clicks through.

The interface should feel like an editorial campus publication crossed with a well-run marketplace: direct, energetic, information-dense, and human. The homepage is a gateway into the index; the Opportunities page is a functional search desk; the Major Opportunity Radar is a clearly labelled editorial shortlist; and the source directory shows where the information comes from.

## Reference lessons

- Unstop: put opportunity types first; let students enter through internships, jobs, competitions, hackathons, scholarships, courses and mentorships. Use featured calls to help browsing, but keep source and organiser attribution visible.
- Flipkart: persistent search and category navigation reduce hunting. Use a broad category strip and distinct discovery shelves instead of hiding the catalogue behind one large hero.
- Wellfound: make the search intent explicit; surface location, role, recency, compensation or benefit information on the listing itself; give users useful filters and clear save/apply actions.
- Linear's interface discipline: use strong typography, alignment, hierarchy and quiet surfaces. Do not decorate empty space with a glowing abstract network or an unnecessary dashboard mockup.

These are product and interaction references, not templates to copy. StudentBuilder should have its own voice and a source-first information model.

## Visual language

- Warm paper, ink, cobalt and a restrained vermilion/orange accent; use color to distinguish categories and actions, not as a continuous gradient.
- DM Sans for the interface and display type; DM Mono only for compact metadata, source labels and issue markers.
- Editorial type scale, asymmetric layouts, strong section numbering, hairline rules, compact category shelves, and square or lightly rounded surfaces.
- Use real programme data, publisher identity and deadline/eligibility detail as the visual content. Do not invent photos, logos, company marks, metrics or social proof.
- The visual system should prioritise useful content density without turning every item into an identical floating card.

## Motion and interaction

- Keep movement restrained and purposeful: hover emphasis, a small tilt on the printed hero panel, and no floating UI that competes with content.
- Respect `prefers-reduced-motion`; preserve keyboard navigation, visible focus states and touch-friendly targets.
- Keep search, category navigation, filters, saved listings and external application links functional on keyboard and touch.
- Saved opportunity bookmarks are stored locally in the user's browser and must never be presented as an account-based or synchronised feature.

## Avoid

- Generic AI landing-page patterns: purple/blue gradients, glassmorphism, glowing orbits, floating analytics panels, abstract node networks, decorative blobs, and slogans with no useful product content.
- Repeated large rounded cards, giant whitespace with no hierarchy, fake browser mockups, and generic dashboard decoration.
- Stock-looking people or generic images added only to fill a hero.
- Fake metrics, fake social proof, fabricated testimonials, invented opportunity listings, or labels like "new today" without evidence.
- Tiny low-contrast body text or overly dense metadata that cannot be scanned on a phone.

## Product truth

The source directory, verified opportunity board and Major Opportunity Radar have different jobs.

- The verified opportunity board may show only human-reviewed current listings from `data/discovered/verified.json`.
- The Major Opportunity Radar is a separate curated editorial shortlist. Official organiser pages and third-party platform listings must be labelled distinctly.
- A discovery lead, source monitor event, search result or AI extraction is not proof that an application is open.
- Never invent stipend, deadline, eligibility, location or application links. Keep unavailable fields unknown and make the original source easy to inspect.
- When the verified feed is empty, explain that accurately and route users to the Major Radar or publisher directory. Do not silently promote editorial picks into the verified feed.

## Responsive quality

The homepage, source directory, opportunity listings, Major Radar, method, contribution and pipeline pages must remain readable and usable at desktop, tablet and mobile widths. Maintain logical heading order, semantic controls, focus visibility, reduced-motion support, clear link labels and useful mobile category navigation.
