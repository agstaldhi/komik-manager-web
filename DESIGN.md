# Design System: Comic Gio

## Visual Direction & Dials
- **Identity:** Archival Paper & Viridian Ink (a tactile editorial comic catalog rather than a generic SaaS dashboard).
- **Antislop Dials:** `ENERGY 2 / RHYTHM 2 / MOTION 2`
  - **ENERGY 2:** Expressive *Bricolage Grotesque* display headings paired with `1px` archival rules, cover-led spotlight, and subtle masked halftone texture.
  - **RHYTHM 2:** Varied compositions across screens (asymmetric spotlight + ledger on Home, smart adaptive table on Comics, flat two-column tools on Settings) without nested cards.
  - **MOTION 2:** Smooth page transitions, spring-gliding navigation indicators, staggered section reveals (`transform` and `opacity`), and slow GPU-accelerated ambient Viridian background drift respecting `prefers-reduced-motion`.

## Token Palette
- **Light Mode (Archival Paper):** Canvas `#F4F5F2`, Surface `#FCFCFA`, Subtle `#E9ECE6`, Ink `#14171A`, Secondary `#434952`, Muted `#575F6A`, Accent `#0B7A5C`.
- **Dark Mode (Midnight Reading Room):** Canvas `#0E1114`, Surface `#15191E`, Subtle `#1D2229`, Ink `#EFF2F5`, Secondary `#C0C7D1`, Muted `#98A2B0`, Accent `#2EC496`.
- **Semantic:** Danger (`#BF2636` light / `#F26874` dark), Warning (`#9A4F06` light / `#F0AB48` dark).

## Typography & Labels
- **Display:** `'Bricolage Grotesque'` (600, 700, 800) for headings and wordmark.
- **Body & Data:** `'Plus Jakarta Sans'` (400, 500, 600, 700) with `font-variant-numeric: tabular-nums` for episodes and stats.
- **Label Rules:** Sentence case without tracked uppercase, without eyebrow pills, without middle-dot joins, and without decorative emojis.
