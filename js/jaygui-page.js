// The JayGUI page's demos: the bouquet tile from a chosen seed, the sharp and pre-blurred
// flowers side by side, and the settle-versus-bounce motion comparison.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const J = window.JayGUI;
  if (!J) return;
  const palette = () => (window.Theme && window.Theme.current() === 'graffiti' ? J.PALETTES.graffiti : J.FLORAL);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let seed = 1857;

  function drawTile() {
    const c = $('tile');
    J.paintBouquet(c, Math.round(360 * dpr), palette(), seed);
    $('tileCaption').textContent = seed === 1857 ? 'Seed 1857: the real bouquet.' : `Seed ${seed}: a different bouquet. Press "Back to 1857" for the real one.`;
  }
  // Paint the field into a sample box at the box's own size, cropped from one tile.
  function drawSample(id, painter) {
    const c = $(id);
    const box = c.getBoundingClientRect();
    const tile = document.createElement('canvas');
    painter(tile, Math.round(480 * dpr), palette());
    c.width = Math.max(1, Math.round(box.width * dpr));
    c.height = Math.max(1, Math.round(box.height * dpr));
    c.getContext('2d').drawImage(tile, 0, 0, c.width, c.height, 0, 0, c.width, c.height);
  }
  function drawAll() {
    drawTile();
    drawSample('sharp', J.paintBouquet);
    drawSample('frosted', J.paintFrost);
  }

  $('redraw').addEventListener('click', drawTile);
  $('reseed').addEventListener('click', () => { seed = 1 + Math.floor(Math.random() * 9999); drawTile(); });
  $('reset').addEventListener('click', () => { seed = 1857; drawTile(); });

  $('playMotion').addEventListener('click', () => {
    const tracks = [$('trackA'), $('trackB')];
    const going = !tracks[0].classList.contains('go');
    tracks.forEach((t) => t.classList.toggle('go', going));
    $('playMotion').textContent = going ? '◀ Back' : '▶ Play';
  });

  if (window.Theme) window.Theme.onChange(drawAll);
  let resizeTimer = 0;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { drawSample('sharp', J.paintBouquet); drawSample('frosted', J.paintFrost); }, 150); });
  drawAll();
})();
