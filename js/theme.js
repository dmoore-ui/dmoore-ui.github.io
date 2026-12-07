// The theme and the flower backdrop, shared by every page (the deck, the JayGUI page, the about page).
// Graffiti Bridge is the default; Floral is remembered if the visitor picks it. Any button with
// data-theme-pick switches theme. Other scripts can listen with Theme.onChange(fn).
(function () {
  'use strict';
  const root = document.documentElement;
  const listeners = [];
  let stop = null;

  const current = () => root.dataset.theme || 'floral'; // no attribute means Floral (see each page's head)

  function startBackdrop() {
    if (stop) stop();
    const layer = document.getElementById('flowers');
    if (!window.JayGUI || !layer) return;
    stop = window.JayGUI.startFlowers(layer, current() === 'graffiti' ? window.JayGUI.parkPainters('graffiti') : null);
  }

  function sync() {
    document.querySelectorAll('[data-theme-pick]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.themePick === current())));
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = current() === 'graffiti' ? '#B9D6EE' : '#F6F3F1';
  }

  function set(t) {
    if (t === current()) return;
    if (t === 'floral') delete root.dataset.theme; else root.dataset.theme = t;
    try { localStorage.setItem('dmooreui.theme', t); } catch (e) { /* private browsing */ }
    sync();
    startBackdrop();
    listeners.forEach((fn) => fn(t));
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-theme-pick]');
    if (b) set(b.dataset.themePick);
  });

  window.Theme = { current, set, onChange: (fn) => listeners.push(fn) };
  root.classList.add('js');
  sync();
  startBackdrop();
})();
