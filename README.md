# dmoore-ui.github.io

My portfolio, built as a demo deck in **JayGUI** (the seeded flower field under pre-blurred glass, shared with Librariusjm).

- **Navigate:** ← → / ↑ ↓, Space, Home/End, mouse wheel or swipe; **F** presents full screen. Every slide has a link (`#bithesis`, …).
- **Why it doesn't scroll:** one glass stage stays put and slides crossfade inside it, so the pre-blurred frost never has to follow a scroll. The field moves only in whole pixels, so on slow or GPU-less machines it isn't resampling large layers 24 times a second.
- **Themes:** Graffiti Bridge (default) and Floral; the choice is remembered.
- **Files:** `index.html` (the slides), `styles.css` (JayGUI tokens and layout), `js/jaygui.js` (the backdrop, ported from Librariusjm's `ui/floral.js` + `ui/park.js`, with whole-pixel drift added), `js/deck.js` (navigation and the live demos).
- No framework, no build step. Open `index.html` directly, or serve the folder (`python3 -m http.server`).
