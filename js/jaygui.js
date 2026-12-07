// JayGUI's backdrop for the portfolio: the seeded bouquet drifting under pre-blurred glass.
// Ported unchanged from Librariusjm (ui/floral.js, ui/park.js), as a plain script so the page
// opens from disk too (modules don't load over file://). Exposes window.JayGUI.
(function () {
// The floral theme's flower field, ported from JayGUI (app/Floral.cpp, app/Backdrop.cpp),
// which itself came from the portfolio site (dmoore-ui.github.io).
//
// Same seeded generator, same order of draws, so it is the same bouquet. JayGUI steps its
// drift four times a second; here the field glides at 24 frames a second, moved by the GPU.

const TILE = 960;        // CSS pixels: the field repeats every this many
const UNITS = 240;       // the bouquet is laid out on a square this many units wide
const VELOCITY = [2.2, 1.0]; // pixels per second, slow and a little diagonal (as JayGUI)
const FPS = 24;

const GROUND = '#F6F3F1';
const ROSE = [0xC9, 0x56, 0x6A], PINK = [0xEA, 0xA5, 0xB6], PEACH = [0xF2, 0xC3, 0xA2];
const BUTTER = [0xEF, 0xD9, 0x8F], LILAC = [0xB9, 0xA2, 0xDC], WHITE = [255, 255, 255];
const LEAF = [0xA3, 0xB8, 0x94], LEAF_DEEP = [0x6F, 0x8A, 0x68];
const CELERY = [0xB9, 0xCC, 0x9C], RIB = [0xEE, 0xF4, 0xE2];

const rgba = ([r, g, b], a) => `rgba(${r},${g},${b},${a})`;

/**
 * What the bouquet is painted in. Floral is the default; another theme (park.js's Graffiti Bridge)
 * passes its own colours and gets exactly the same drawing: the same winding stems, the same soft
 * blobs, at the same resolution.
 */
const FLORAL = {
  ground: GROUND,
  blooms: [WHITE, WHITE, PINK, PINK, ROSE, PEACH, BUTTER, LILAC],
  leaves: [LEAF, LEAF, LEAF_DEEP],
  stem: CELERY, rib: RIB, heart: BUTTER,
  veil: 'rgba(255,252,250,0.30)',
};

// mulberry32, as the site's seeded() and JayGUI's Mulberry.
function mulberry32(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Paint the seamless bouquet onto a square canvas of `pixels` device pixels. */
function paintBouquet(canvas, pixels, palette = FLORAL, seed = 1857) { // seed: portfolio addition, for the JayGUI page
  canvas.width = canvas.height = pixels;
  const p = canvas.getContext('2d');
  p.fillStyle = palette.ground;
  p.fillRect(0, 0, pixels, pixels);
  p.scale(pixels / UNITS, pixels / UNITS);

  const rand = mulberry32(seed);
  const uniform = (a, b) => a + rand() * (b - a);
  const normal = (sigma) => {
    let u = rand();
    if (u === 0) u = 1e-9;
    const radius = Math.sqrt(-2 * Math.log(u));
    return sigma * radius * Math.cos(2 * Math.PI * rand());
  };
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const bloomPick = palette.blooms;
  const leaves = palette.leaves;
  const s = UNITS;
  const offsets = [-s, 0, s];

  // A soft blob, round or stretched into a leaf or petal, plus copies one tile away.
  const blob = (x, y, r, color, alpha, stretch = 1, angle = 0) => {
    const reach = r * stretch;
    for (const dx of offsets) for (const dy of offsets) {
      const cx = x + dx, cy = y + dy;
      if (cx + reach < 0 || cy + reach < 0 || cx - reach > s || cy - reach > s) continue;
      p.save();
      p.translate(cx, cy);
      p.rotate(angle);
      p.scale(stretch, 1);
      const g = p.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, rgba(color, alpha));
      g.addColorStop(0.55, rgba(color, alpha * 0.75));
      g.addColorStop(1, rgba(color, 0));
      p.fillStyle = g;
      p.beginPath();
      p.arc(0, 0, r, 0, 2 * Math.PI);
      p.fill();
      p.restore();
    }
  };

  // Winding stems: soft celery stalks with a pale rib.
  p.lineCap = 'round';
  p.lineJoin = 'round';
  for (let i = 0; i < 9; i++) {
    const sx = uniform(0, s), sy = uniform(0, s);
    const curves = [];
    let x = sx, y = sy, prevX = sx, prevY = sy;
    for (let j = 0; j < 3; j++) {
      const c1x = x + normal(30), c1y = y + normal(30);
      const c2x = x + normal(35), c2y = y + normal(35);
      const ex = x + normal(40), ey = y + normal(40);
      const BEND = 0.15;
      const toward = (bent, from, to, t) => { const straight = from + (to - from) * t; return straight + (bent - straight) * BEND; };
      let a1x = toward(c1x, x, ex, 1 / 3), a1y = toward(c1y, y, ey, 1 / 3);
      if (j > 0) {
        const reach = Math.hypot(a1x - x, a1y - y);
        const inX = x - prevX, inY = y - prevY;
        const inLen = Math.max(1e-6, Math.hypot(inX, inY));
        a1x = x + (inX / inLen) * reach;
        a1y = y + (inY / inLen) * reach;
      }
      const a2x = toward(c2x, x, ex, 2 / 3), a2y = toward(c2y, y, ey, 2 / 3);
      curves.push([a1x, a1y, a2x, a2y, ex, ey]);
      prevX = a2x; prevY = a2y; x = ex; y = ey;
    }
    const width = uniform(0.6, 1.2) * 2.2;
    for (const [w, a, color] of [[width * 1.8, 0.10, palette.stem], [width, 0.26, palette.stem], [width * 0.3, 0.22, palette.rib]]) {
      p.strokeStyle = rgba(color, a);
      p.lineWidth = w;
      for (const dx of offsets) for (const dy of offsets) {
        p.beginPath();
        p.moveTo(sx + dx, sy + dy);
        for (const [a1x, a1y, a2x, a2y, ex, ey] of curves) p.bezierCurveTo(a1x + dx, a1y + dy, a2x + dx, a2y + dy, ex + dx, ey + dy);
        p.stroke();
      }
    }
  }

  // Foliage: clumps of stretched green blobs.
  for (let i = 0; i < 70; i++) {
    const cx = uniform(0, s), cy = uniform(0, s);
    const count = Math.floor(uniform(3, 8));
    const spread = uniform(4, 9);
    for (let j = 0; j < count; j++) {
      const x = cx + normal(spread);
      const y = cy + normal(spread);
      const r = uniform(2.5, 5);
      const leaf = pick(leaves);
      const stretch = uniform(1.6, 2.4);
      const angle = uniform(0, Math.PI);
      blob(x, y, r, leaf, 0.55, stretch, angle);
    }
  }

  // Blooms: a loose ring of soft petals, a paler heart and a warm centre.
  for (let i = 0; i < 95; i++) {
    const cx = uniform(0, s), cy = uniform(0, s);
    const size = uniform(4, 9);
    const color = pick(bloomPick);
    const petals = Math.floor(uniform(5, 8));
    const spin = uniform(0, 2 * Math.PI);
    for (let k = 0; k < petals; k++) {
      const a = spin + (k / petals) * 2 * Math.PI + normal(0.25);
      const d = size * uniform(0.45, 0.75);
      const r = size * uniform(0.55, 0.8);
      const stretch = uniform(1.1, 1.5);
      blob(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r, color, 0.85, stretch, a);
    }
    blob(cx, cy, size * 0.55, WHITE, 0.55);
    const hx = cx + normal(0.4);
    const hy = cy + normal(0.4);
    blob(hx, hy, size * 0.22, palette.heart, 0.9);
  }

  // Little buds in the gaps.
  for (let i = 0; i < 90; i++) {
    const x = uniform(0, s), y = uniform(0, s);
    const r = uniform(1.2, 2.4);
    blob(x, y, r, pick(bloomPick), 0.8);
  }

  // The veil, so the flowers read as soft colour rather than a picture.
  p.setTransform(1, 0, 0, 1, 0, 0);
  p.fillStyle = palette.veil;
  p.fillRect(0, 0, pixels, pixels);
}

/**
 * The frosted copy of the bouquet seen through the glass, blurred once here
 * instead of by the browser on every frame (as JayGUI's frost tile).
 */
function paintFrost(canvas, pixels, palette = FLORAL) {
  const sketch = document.createElement('canvas');
  paintBouquet(sketch, UNITS, palette);               // one pixel per unit is plenty once blurred
  const wrapped = document.createElement('canvas');
  wrapped.width = wrapped.height = UNITS * 3;  // its own edges around it, so the blur stays seamless
  const w = wrapped.getContext('2d');
  for (const dx of [0, UNITS, UNITS * 2]) for (const dy of [0, UNITS, UNITS * 2]) w.drawImage(sketch, dx, dy);

  canvas.width = canvas.height = pixels;
  const out = canvas.getContext('2d');
  out.imageSmoothingEnabled = true;
  out.imageSmoothingQuality = 'high';
  const blurred = document.createElement('canvas');
  blurred.width = blurred.height = UNITS * 3;
  const b = blurred.getContext('2d');
  b.filter = 'blur(2.5px)';                  // 10 screen pixels at the tile's scale
  if (b.filter === 'blur(2.5px)') {
    b.drawImage(wrapped, 0, 0);
    out.drawImage(blurred, UNITS, UNITS, UNITS, UNITS, 0, 0, pixels, pixels);
  } else {
    // No canvas filters (older Safari): shrink tenfold and enlarge, as JayGUI does.
    const small = document.createElement('canvas');
    small.width = small.height = (UNITS * 3) / 10;
    small.getContext('2d').drawImage(wrapped, 0, 0, small.width, small.height);
    out.drawImage(small, UNITS / 10, UNITS / 10, UNITS / 10, UNITS / 10, 0, 0, pixels, pixels);
  }
}

const toUrl = (canvas) => new Promise((resolve) => canvas.toBlob((blob) => resolve(blob ? URL.createObjectURL(blob) : null)));

/**
 * Start the flower field in `layer` (a fixed element), with a frosted copy under
 * every `.glass` panel. Returns a stop function.
 *
 * Every moving piece is a layer one tile larger than its window or panel, slid by
 * `transform`. The browser only has to move finished pictures, never re-blur or
 * repaint, which leaves the rest of the app its full frame rate.
 */
function startFlowers(layer, painters = null) {
  // `painters` swaps the bouquet for another tile with the same drift (park.js's parkPainters()).
  const paintTile = painters ? painters.tile : paintBouquet;
  const paintFrostTile = painters ? painters.frost : paintFrost;
  if (painters && painters.ground) layer.style.backgroundColor = painters.ground;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pixels = Math.round(TILE * dpr);
  const urls = [];
  let stopped = false;

  // One frost layer per glass panel, and where each panel sits.
  const panels = [...document.querySelectorAll('.glass')].map((el) => {
    const frost = document.createElement('div');
    frost.className = 'frost';
    frost.setAttribute('aria-hidden', 'true');
    el.prepend(frost);
    return { el, frost, left: 0, top: 0 };
  });
  const measure = () => {
    for (const p of panels) { const r = p.el.getBoundingClientRect(); p.left = r.left; p.top = r.top; }
    place();
  };
  const resize = new ResizeObserver(measure);
  panels.forEach((p) => resize.observe(p.el));
  window.addEventListener('scroll', measure, { passive: true, capture: true });

  const field = document.createElement('canvas');
  paintTile(field, pixels);
  const frostCanvas = document.createElement('canvas');
  paintFrostTile(frostCanvas, pixels);
  Promise.all([toUrl(field), toUrl(frostCanvas)]).then(([fieldUrl, frostUrl]) => {
    urls.push(fieldUrl, frostUrl);
    if (stopped || !fieldUrl || !frostUrl) return;
    layer.style.backgroundImage = `url(${fieldUrl})`;
    layer.style.backgroundSize = `${TILE}px ${TILE}px`;
    for (const p of panels) {
      p.frost.style.backgroundImage = `url(${frostUrl})`;
      p.frost.style.backgroundSize = `${TILE}px ${TILE}px`;
    }
    layer.classList.add('ready');
    document.documentElement.classList.add('frost-ready');
    measure();
  });

  // Portfolio change: the field moves only when it crosses a whole device pixel. At 2.2 px a second
  // that's 2 or 3 moves a second instead of 24 sub-pixel ones, each of which made the browser
  // resample every large layer (heavy without a GPU), and the drift looks the same.
  let x = 0, y = 0, shownX = NaN, shownY = NaN;
  const mod = (v) => ((v % TILE) + TILE) % TILE;
  const snap = (v) => Math.round(v * dpr) / dpr;
  function place(force = true) {
    const sx = snap(x), sy = snap(y);
    if (!force && sx === shownX && sy === shownY) return;
    shownX = sx; shownY = sy;
    layer.style.transform = `translate3d(${-sx}px, ${-sy}px, 0)`;
    for (const p of panels) {
      p.frost.style.transform = `translate3d(${-snap(mod(p.left + sx))}px, ${-snap(mod(p.top + sy))}px, 0)`;
    }
  }

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let prev = null, last = 0, raf = 0;
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    if (now - last < 1000 / FPS - 1) return; // the flowers move 24 times a second
    last = now;
    if (reduced.matches) { prev = null; return; }
    const dt = prev === null ? 0 : Math.min(0.5, (now - prev) / 1000);
    prev = now;
    x = (x + VELOCITY[0] * dt) % TILE;
    y = (y + VELOCITY[1] * dt) % TILE;
    place(false);
  };
  const onVisibility = () => { prev = null; }; // resume without a jump
  document.addEventListener('visibilitychange', onVisibility);
  raf = requestAnimationFrame(frame);

  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
    resize.disconnect();
    window.removeEventListener('scroll', measure, { capture: true });
    document.removeEventListener('visibilitychange', onVisibility);
    for (const p of panels) p.frost.remove();
    document.documentElement.classList.remove('frost-ready');
    layer.classList.remove('ready');
    layer.style.backgroundImage = '';
    layer.style.backgroundColor = '';
    layer.style.transform = '';
    urls.forEach((u) => u && URL.revokeObjectURL(u));
  };
}

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

const PALETTES = {
  graffiti: (() => {
    const SKY = '#B9D6EE';
    const BRICK = hex('#B8552E'), ORANGE = hex('#E8863A'), YELLOW = hex('#F2C94C'), COBALT = hex('#4F8FCB');
    const WHITE = [255, 255, 255], PINK = hex('#E58CA8');
    const LEAF = hex('#7FB24A'), LEAF_DEEP = hex('#2F5E2A'), LEAF_PALE = hex('#A9CF86');
    return {
      ground: SKY,
      blooms: [WHITE, WHITE, BRICK, BRICK, ORANGE, YELLOW, COBALT, PINK],
      leaves: [LEAF, LEAF, LEAF_DEEP, LEAF_PALE],
      stem: hex('#8FBE6A'), rib: hex('#EAF4DC'), heart: YELLOW,
      veil: 'rgba(214,232,247,0.30)',
    };
  })(),
};

/** The themes that use this painter (app.js asks whether a theme is in here). */
const TINTS = Object.fromEntries(Object.keys(PALETTES).map((id) => [id, true]));

/** Painters for startFlowers(): the tile and its frosted copy, in `id`'s colours. */
function parkPainters(id) {
  const palette = PALETTES[id];
  return {
    ground: palette.ground,
    tile: (canvas, pixels) => paintBouquet(canvas, pixels, palette),
    frost: (canvas, pixels) => paintFrost(canvas, pixels, palette),
  };
}
window.JayGUI = { startFlowers, parkPainters, paintBouquet, paintFrost, FLORAL, PALETTES };
})();
