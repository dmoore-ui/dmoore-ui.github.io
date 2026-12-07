# dmoore-ui.github.io

Dj's portfolio: a slide deck in **JayGUI** (the seeded flower field under pre-blurred glass, shared with Librariusjm), written in plain words, with technical details folded under "For engineers".

- **Pages:** `index.html` (the deck), `jaygui.html` (the JayGUI design language), `about.html` (how the deck is made and measured).
- **Navigate the deck:** ← → / ↑ ↓, Space, Home/End, mouse wheel or swipe; **F** for full screen. Every slide has a link (`#bithesis`, …).
- **Themes:** Graffiti Bridge (default) and Floral; the choice is remembered across pages.
- **Scripts:** `js/jaygui.js` (the backdrop, ported from Librariusjm's `ui/floral.js` + `ui/park.js`, with whole-pixel drift and a seed parameter), `js/theme.js` (theme switch and backdrop, every page), `js/deck.js` (deck navigation and demos), `js/jaygui-page.js` (the JayGUI page's demos).
- **Why the deck doesn't scroll:** one glass stage stays still and slides crossfade inside it, so the frost never follows a scroll. Long pages use solid milky panels instead of frost.
- No framework, no build step. Open `index.html` directly, or serve the folder (`python3 -m http.server`).
