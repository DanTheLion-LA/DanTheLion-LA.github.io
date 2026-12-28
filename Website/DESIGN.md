---
name: "The Lions Alliance: a portfolio of drawings"
colors:
  paper: "#f1e7d0"
  paper-light: "#f9f2e1"
  wash: "#dfdcc1"
  mount: "#bfc5ab"
  canal: "#3c4e49"
  oak: "#2f2118"
  ink: "#3a281c"
  ink-body: "#4a3728"
  ink-soft: "#634d3a"
  red: "#9c2f22"
  red-deep: "#7f2419"
typography:
  display: { fontFamily: "IM Fell English", fontWeight: 400 }
  body: { fontFamily: "Spectral", fontWeight: "400 / 600" }
  note: { fontFamily: "La Belle Aurore", fontWeight: 400 }
---

# Design

## The idea

The homepage is a drawn workshop beside an Amsterdam canal, in the manner of 18th-century topographical drawings
(H.P. Schouten and contemporaries). Every other page is a sheet from the same portfolio. Chosen by Daniel on
2026-12-28; it replaces the "exhibition hall" (plaster grey, ink blue, signal yellow).

The one big movement: the small paper sheet in the workshop grows until it is the whole page, and shrinks back.

## Rules

- **Drawing first, photograph second.** A page opens with a drawing of its object, rendered from the scene. Directly
  below it comes a real photograph as proof. Never present the drawing as a photo of the real thing.
- **Red is the surveyor's ink.** Only for notes, links and buttons. Nothing decorative is red.
- **Handwriting is for short remarks** about something you can see (a label, a product name, a status). Never for
  sentences people must read; photo captions use IM Fell English italic.
- **The logo in the top bar is gold** with a black edge glow, as on the earlier site.
- **Paper grain in the workshop lies on the objects**, not on the screen, so it never crawls when the camera moves.
- **Lines are ruled with a pen** (`--pen`, `--pen-box`): slightly uneven, completely still. No wobble, no jitter.
- **Photographs sit in a mount**: pen line, band of green wash, pen line (`.mount`, `.cat-plate`).
- **Colour in whole areas**: `wash` for quiet sections, `canal` for one strong band per page, `oak` for the footer.
- Square corners. Soft shadows only on loose paper (labels, the sheet, the letter).
- **No keyword tables beside photographs**, on the homepage or the project pages: a short piece of plain text says it (Daniel: the tables looked AI-made).
- No labels above headings, no centred section headings, no rows of identical cards, no burnt or torn paper edges.
- Fonts are served from our own site (`src/styles/fonts.css`), never from Google.

## Components

| Component | Where |
|---|---|
| The workshop | `src/scene/drawn.js`, `flag.js`; words and camera angles in `spots.js` |
| The growing sheet, addresses, language switch | `src/scene/paper.js` |
| Drawing with red notes | `src/components/drawn/Plate.astro`, content in `plates.ts` |
| Project page | `src/components/drawn/CataloguePage.astro` |
| Homepage words (both languages) | `src/components/drawn/HomePage.astro` |
| Closing letter by the canal | `.shore` + `.letter` |
| Styles | `src/styles/drawn.css` |

## The contact page

Two forms, never both at once (`src/components/drawn/ContactForm.astro`, both languages). **Typewriter** (the default): only the
machine, no opening drawing and no "Schrijf ons" text. The visitor writes; the page leaves at the top, the
typewriter goes out to the right, an open envelope comes in from the left, the typed page slides into it from above, the flap
closes and is sealed. Name and email go bottom left on the back, as the return address. Sending: the envelope flies out to the
right and the typewriter returns from the left with a clean page. It is one timeline (`src/scene/envelope.js`), played backwards
for "Back to the letter". **Ordinary form**: the page with
drawing, text and fields; one click away, and all there is without JavaScript. Words, name and email move along when switching.

The machine (`src/scene/typewriter.js`): backspace never erases, it moves back and the visitor types over it. What is sent is the
last letter struck in each place, without words crossed out with x's. Sound is off until asked for. Under 700 px only the paper is
shown. The send button is always in view. "New page" stays at the top, far from the red button, and can be undone.

## Motion

One authored moment: the sheet (950 ms open, 800 ms close). Around it only feedback on links and buttons, and the life
in the scene itself. With reduced motion the scene stands still and pages crossfade.
