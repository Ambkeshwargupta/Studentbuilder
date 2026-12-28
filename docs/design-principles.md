# StudentBuilder design principles

## Product direction

StudentBuilder is an opportunity discovery marketplace, not a marketing landing page. The first screen should help a student search, browse categories or compare current opportunities. A compact header, an information-dense result card and useful filters matter more than a large campaign hero.

The product should feel dependable and deliberate: closer to a well-run marketplace than a promotional microsite. Search is the primary entry point. Category routes are always visible. Opportunity details must be readable without leaving the site, while every application action points back to the original source.

## Interaction references

- Amazon: quick search, dense but scannable results, discovery taxonomy and filtering that stays close to the results.
- Unstop: student-facing opportunity categories and useful discovery paths.
- Airbnb: filters that are understandable, removable and responsive across devices.
- Linear: precise spacing, disciplined typography, restrained surfaces and consistent interaction states.
- Stripe: careful hierarchy, crisp visual details and clear action emphasis.
- Internshala: practical listing information such as role, organisation, mode, eligibility and deadline.

These references inform interaction patterns, not copied visual branding.

## Visual system

- Primary blue: #315EED; background: #F7F8FC; surface: #FFFFFF; text: #111827; secondary text: #64748B; border: #E5E7EB; accent: #F5B942.
- Inter is the primary typeface. Use a compact scale and avoid oversized display typography on functional pages.
- Prefer thin borders, restrained shadows, modest corner radii and consistent grid alignment.
- Use colour to encode source provenance, application state and interactive actions. Do not use decoration as a substitute for information.
- Organisation monograms are acceptable when no logo asset exists. Never invent or approximate a third-party logo.
- Listing cards should expose deadline, location/mode, benefit and eligibility before the detail click where those fields exist. Unknown fields must be identified as unstated, not guessed.

## Information architecture

The primary navigation is Discover, Internships, Research, Leadership, Competitions and Scholarships. Saved opportunities and the user's local My space entry remain easy to reach. A profile/account entry must not imply authentication or cloud synchronisation where no account system exists.

The marketplace filter model includes category, application status, geography, working mode, opportunity type, organisation, deadline and source. On smaller screens, the filter panel becomes a compact stacked control group. Result pagination must retain the active filters.

## Source and trust model

The visual interface keeps these source classes distinct:

- Human-checked: a current record published through the human-reviewed /api/opportunities endpoint.
- Official source: an editorial record linked to an official organiser, institution or programme page.
- Platform listing: a third-party listing, such as Unstop. The platform is not necessarily the organiser.

The frontend may present both the verified API and the editorial radar in one discovery experience, but it must preserve these provenance labels. The API must continue to expose only records explicitly marked status: verified and with an open/upcoming application state. Pending crawler leads are never a public data source.

Do not invent roles, organisation details, eligibility, stipend, benefits, locations, deadlines, verification claims or application URLs. Detail sections such as responsibilities should render only when the source record provides those fields. A source check date is not a claim that the organiser updated the opportunity on that date.

Saved opportunities remain in browser local storage. They are not an account feature and do not sync across devices.

## Responsive and accessible behaviour

- Maintain readable content at desktop, tablet and mobile widths.
- Use semantic headings, form labels, visible focus states, descriptive link text and keyboard-accessible controls.
- Provide loading, empty, partial-source and unavailable states.
- Respect prefers-reduced-motion; animations must be subtle and never required to understand the interface.
- Avoid layout shifts by reserving space for loading and listing content.

## Avoid

Generic AI landing-page patterns, oversized decorative hero artwork, glowing gradients, glassmorphism, fake dashboards, floating icon clusters, random illustration, fabricated testimonials, misleading source badges, unnecessary rounded pills, and placeholder opportunity records.
