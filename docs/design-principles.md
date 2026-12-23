# StudentBuilder design principles

## Direction: premium opportunity intelligence

StudentBuilder should feel like a polished student discovery product: clear like a modern SaaS workspace, visually expressive like a high-quality product launch, and trustworthy like a research index. The interface pairs a midnight-blue discovery canvas with crisp white and soft-blue surfaces, confident cobalt navigation, restrained mint accents and highly legible typography.

## Visual language

- Manrope for display headings, DM Sans for interface and reading text, and DM Mono for compact metadata.
- Midnight navy, cobalt blue, cool white and soft mint; reserve gradients for focal surfaces rather than every card.
- Custom vector, CSS and SVG graphics that explain discovery categories and the source network.
- Clear grids, strong spacing, readable body copy, calm contrast and a consistent card system.
- Category-specific visual motifs so the interface communicates through graphics as well as labels.

## Motion and interaction

- Use restrained orbital motion, connected-node animations, floating category cards, hover responses and scroll reveals to make the product feel alive.
- Motion must support meaning. Do not animate every element or sacrifice reading comfort.
- Respect `prefers-reduced-motion`; preserve keyboard navigation, visible focus states and touch-friendly targets.
- Keep animations lightweight and avoid unnecessary runtime libraries or heavy media.

## Avoid

- Generic AI-generated-looking filler art or stock-photo decoration.
- Repeated cards without information hierarchy.
- Low-contrast grey text, tiny body copy or text placed over noisy visuals.
- Fake metrics, fake social proof, fabricated testimonials or unlabelled sample listings.
- Motion that blocks reading, causes layout shifts or harms mobile performance.

## Product truth

The source directory and opportunity listings have different jobs. Source cards link to publishers; public opportunities must pass human review against an original organiser page. A discovery lead, source monitor status or AI extraction is not proof that an application is open. Never invent stipend, deadline, eligibility, location or application links. Keep unavailable values unknown, distinguish monitored sources from verified opportunities, and make the original source easy to inspect.

## Responsive quality

The home page, directory, opportunity listings, method, contribution and pipeline pages must remain readable and usable at desktop, tablet and mobile widths. Maintain logical heading order, semantic controls, focus visibility, reduced-motion support and clear link labels.
