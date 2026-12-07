// The deck: slide navigation (keys, wheel, swipe, dots) and the demo on each project slide.
// The theme and the flower backdrop come from js/theme.js. Plain script, no build step.
//
// Nothing scrolls. One glass stage stays put and the slides crossfade inside it, so its frost is
// placed once and only moves with the field's own drift: no work runs on scroll or slide change.
(function () {
  'use strict';
  const root = document.documentElement;
  const $ = (id) => document.getElementById(id);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  // The theme and the flowers are js/theme.js's job; the deck only refreshes what shows the theme.
  if (window.Theme) window.Theme.onChange(() => { renderSwatches(); scope.recolor(); });

  // The JayGUI slide's swatches show the live tokens, so they follow the theme.
  const TOKENS = [['--accent', 'Accent'], ['--text', 'Ink'], ['--muted', 'Muted'], ['--bg', 'Ground']];
  function renderSwatches() {
    const css = getComputedStyle(root);
    $('swatches').innerHTML = TOKENS.map(([v, name]) => {
      const value = css.getPropertyValue(v).trim();
      return `<div class="swatch"><i style="background:${value}"></i><span>${name}<b>${value}</b></span></div>`;
    }).join('');
  }

  /* ===================== Slides ===================== */

  const deck = $('deck');
  const slides = [...document.querySelectorAll('.slide')];
  const pad = (n) => String(n).padStart(2, '0');
  let current = -1;

  const dots = $('dots');
  slides.forEach((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<span>${pad(i + 1)} · ${s.dataset.title}</span>`;
    b.setAttribute('aria-label', `Slide ${i + 1}: ${s.dataset.title}`);
    b.addEventListener('click', () => go(i));
    dots.appendChild(b);
  });

  function go(i) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    if (i === current) return;
    const prev = slides[current];
    deck.dataset.dir = i < current ? 'back' : 'forward';
    if (prev) prev.classList.remove('on');
    current = i;
    const s = slides[i];
    s.classList.add('on');
    const inner = s.querySelector('.card-in');
    if (inner) inner.scrollTop = 0;
    $('count').textContent = `${pad(i + 1)} / ${pad(slides.length)}`;
    $('countTitle').textContent = s.dataset.title;
    $('progress').style.width = `${((i + 1) / slides.length) * 100}%`;
    [...dots.children].forEach((d, j) => d.setAttribute('aria-current', String(j === i)));
    if (history.replaceState) history.replaceState(null, '', i === 0 ? location.pathname + location.search : `#${s.id}`);
    onSlide(s.id);
  }
  const next = () => go(current + 1);
  const back = () => go(current - 1);

  document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => {
    const g = b.dataset.go;
    if (g === 'next') next(); else if (g === 'prev') back(); else go(Number(g));
  }));
  window.addEventListener('hashchange', () => {
    const i = slides.findIndex((s) => `#${s.id}` === location.hash);
    if (i >= 0) go(i);
  });

  // A slide's inner box can scroll on small screens; the deck moves on only once it's at that edge.
  const atEdge = (target, dir) => {
    const box = target.closest && target.closest('.card-in');
    if (!box || box.scrollHeight <= box.clientHeight + 2) return true;
    return dir > 0 ? box.scrollTop + box.clientHeight >= box.scrollHeight - 2 : box.scrollTop <= 2;
  };

  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target;
    if (t.matches && t.matches('input, textarea, select')) return;
    const pressable = t.matches && t.matches('button, a');
    const k = e.key;
    if (k === 'ArrowRight' || k === 'PageDown' || (k === 'ArrowDown' && atEdge(t, 1)) || (k === ' ' && !pressable && !e.shiftKey)) { e.preventDefault(); next(); }
    else if (k === 'ArrowLeft' || k === 'PageUp' || (k === 'ArrowUp' && atEdge(t, -1)) || (k === ' ' && !pressable && e.shiftKey)) { e.preventDefault(); back(); }
    else if (k === 'Home') { e.preventDefault(); go(0); }
    else if (k === 'End') { e.preventDefault(); go(slides.length - 1); }
    else if (k === 'f' || k === 'F') togglePresent();
  });

  // Wheel and trackpad: one gesture, one slide. After a move the deck waits until the wheel has
  // been quiet for a moment, so a trackpad's momentum can't skip several slides.
  let wheelSum = 0, wheelLock = false, wheelQuiet = 0, lockedAt = 0;
  window.addEventListener('wheel', (e) => {
    const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    const dir = Math.sign(d);
    clearTimeout(wheelQuiet);
    wheelQuiet = setTimeout(() => { wheelSum = 0; if (performance.now() - lockedAt > 450) wheelLock = false; }, 180);
    if (wheelLock || !dir || !atEdge(e.target, dir)) return;
    wheelSum += d * (e.deltaMode === 1 ? 33 : 1);
    if (Math.abs(wheelSum) > 50) {
      wheelLock = true; lockedAt = performance.now(); wheelSum = 0;
      dir > 0 ? next() : back();
    }
  }, { passive: true });

  // Swipes: up or left goes forward.
  let touch = null;
  window.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    touch = e.target.closest('input') ? null : { x: t.clientX, y: t.clientY, top: atEdge(e.target, -1), bottom: atEdge(e.target, 1) };
  }, { passive: true });
  window.addEventListener('touchend', (e) => {
    if (!touch) return;
    const t = e.changedTouches[0], dx = t.clientX - touch.x, dy = t.clientY - touch.y;
    const start = touch; touch = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.3) { dx < 0 ? next() : back(); return; }
    if (Math.abs(dy) > 70 && Math.abs(dy) > Math.abs(dx)) {
      if (dy < 0 && start.bottom && atEdge(e.target, 1)) next();
      else if (dy > 0 && start.top && atEdge(e.target, -1)) back();
    }
  }, { passive: true });

  function togglePresent() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (root.requestFullscreen) root.requestFullscreen().catch(() => {});
  }
  $('present').addEventListener('click', togglePresent);
  document.addEventListener('fullscreenchange', () => { $('present').textContent = document.fullscreenElement ? 'Exit' : 'Present'; });

  // The frost is placed when the backdrop starts and when a panel changes size; a window resize can
  // also move a panel without resizing it, so ask the backdrop to re-measure (it listens for scroll).
  let resizeRaf = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => window.dispatchEvent(new Event('scroll')));
  });

  // Each demo runs only while its slide is on screen.
  function onSlide(id) {
    fps.run(id === 'jaygui');
    scope.run(id === 'bithesis');
    if (id === 'rhacophorus') rhaco.play(); else rhaco.stop();
  }

  /* ===================== With Claude / With a team ===================== */

  // Slides 2 and 3 can show how each rule and check is done with Claude, or by a team of people.
  // One switch state for both slides, so flipping it on one flips the other.
  function setMode(m) {
    deck.dataset.mode = m;
    document.querySelectorAll('[data-mode-pick]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modePick === m)));
  }
  document.querySelectorAll('[data-mode-pick]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.modePick)));
  setMode('ai');

  /* ===================== JayGUI: a live frame meter ===================== */

  const fps = (() => {
    let raf = 0, frames = 0, since = 0;
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      frames++;
      if (!since) since = now;
      if (now - since >= 500) { $('fps').textContent = Math.round((frames * 1000) / (now - since)); frames = 0; since = now; }
    };
    return { run(on) { if (on && !raf) { since = 0; frames = 0; raf = requestAnimationFrame(tick); } else if (!on && raf) { cancelAnimationFrame(raf); raf = 0; } } };
  })();

  /* ===================== Librariusjm: a file read as objects ===================== */

  const libLines = [...document.querySelectorAll('#libCode .ln')];
  const libButtons = [...document.querySelectorAll('#libObjects button')];
  function showObject(btn) {
    const [a, b = a] = btn.dataset.lines.split('-').map(Number);
    libButtons.forEach((x) => x.setAttribute('aria-pressed', String(x === btn)));
    const whole = a === 1 && b === libLines.length;
    $('libCode').classList.toggle('focused', !whole);
    libLines.forEach((l, i) => l.classList.toggle('on', !whole && i + 1 >= a && i + 1 <= b));
  }
  libButtons.forEach((b) => b.addEventListener('click', () => showObject(b)));
  $('copyInstall').addEventListener('click', async () => {
    const btn = $('copyInstall');
    try { await navigator.clipboard.writeText($('installCmd').textContent); btn.textContent = 'Copied ✓'; }
    catch (e) { btn.textContent = 'Select & copy'; }
    setTimeout(() => { btn.textContent = 'Copy'; }, 1600);
  });

  /* ===================== JayGUI app: a tiny board ===================== */

  // Three columns, five cards. Click a card to move it one column along (Done wraps back to To do),
  // or drag it to any column. Landing in Done throws a few petals, as the real app does.
  const kanban = (() => {
    const board = $('kanban');
    const cards = [
      { key: 'JAY-1', text: 'Sketch the board', col: 2 },
      { key: 'JAY-2', text: 'Drag cards between columns', col: 1 },
      { key: 'JAY-3', text: 'Merge two copies of a project', col: 0 },
      { key: 'JAY-4', text: 'Write the requirements doc', col: 0 },
      { key: 'JAY-5', text: 'Pack it for Mac and Windows', col: 0 },
    ];
    const NAMES = ['To do', 'In progress', 'Done'];
    const cols = [...board.querySelectorAll('.kcol')];
    function render(focusKey) {
      cols.forEach((c, i) => {
        const list = cards.filter((k) => k.col === i);
        c.querySelector('.kcount').textContent = list.length;
        c.querySelector('ul').innerHTML = list.map((k) =>
          `<li><button type="button" class="kcard" draggable="true" data-key="${k.key}" aria-label="${k.key}: ${k.text}. In ${NAMES[i]}. Press to move to ${NAMES[(i + 1) % 3]}."><span class="kkey">${k.key}</span>${k.text}</button></li>`).join('');
      });
      if (focusKey) { const b = board.querySelector(`[data-key="${focusKey}"]`); if (b) b.focus(); }
    }
    function petals(colEl) {
      if (reduced.matches) return;
      const box = board.getBoundingClientRect(), r = colEl.getBoundingClientRect();
      const COLOURS = ['#E58CA8', '#F2C94C', '#E8863A', '#FFFFFF', '#B9A2DC'];
      for (let i = 0; i < 12; i++) {
        const p = document.createElement('span');
        p.className = 'petal';
        p.style.left = `${r.left - box.left + r.width / 2}px`;
        p.style.top = `${r.top - box.top + 30}px`;
        p.style.background = COLOURS[i % COLOURS.length];
        p.style.setProperty('--dx', `${(Math.random() - 0.5) * 160}px`);
        p.style.setProperty('--dy', `${-40 - Math.random() * 70}px`);
        p.style.setProperty('--r', `${Math.random() * 360}deg`);
        board.appendChild(p);
        setTimeout(() => p.remove(), 900);
      }
    }
    function move(key, to) {
      const k = cards.find((c) => c.key === key);
      if (!k || k.col === to) return;
      k.col = to;
      render(key);
      if (to === 2) petals(cols[2]);
    }
    board.addEventListener('click', (e) => {
      const b = e.target.closest('.kcard');
      if (b) { const k = cards.find((c) => c.key === b.dataset.key); move(k.key, (k.col + 1) % 3); }
    });
    let dragging = null;
    board.addEventListener('dragstart', (e) => {
      const b = e.target.closest('.kcard');
      if (!b) return;
      dragging = b.dataset.key;
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', dragging);
      b.classList.add('lifted');
    });
    board.addEventListener('dragend', () => { dragging = null; cols.forEach((c) => c.classList.remove('over')); });
    cols.forEach((c, i) => {
      c.addEventListener('dragover', (e) => { if (dragging) { e.preventDefault(); c.classList.add('over'); } });
      c.addEventListener('dragleave', (e) => { if (!c.contains(e.relatedTarget)) c.classList.remove('over'); });
      c.addEventListener('drop', (e) => { e.preventDefault(); c.classList.remove('over'); if (dragging) move(dragging, i); });
    });
    render();
    return { render };
  })();

  /* ===================== Bithesis: a true-wave scope ===================== */

  const scope = (() => {
    const canvas = $('scope');
    const ctx = canvas.getContext('2d');
    const NAMES = ['A', 'A♯', 'B', 'C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯'];
    const WINDOW = 0.025; // seconds across the screen, at any pitch: the time axis is honest
    let wave = 'sine', semis = Number($('pitch').value), raf = 0, ink = '#F3B7C3';
    let audio = null; // { ctx, osc, gain, analyser, buf }

    const freq = () => 55 * Math.pow(2, semis / 12); // A1 upward
    const noteName = () => { const n = semis % 12; const octave = 1 + Math.floor((semis + 9) / 12); return `${NAMES[n]}${octave}`; };
    const readout = () => { $('scopeReadout').textContent = `${Math.round(freq())} Hz · ${noteName()} · ${wave === 'sawtooth' ? 'saw' : wave}${audio ? ' · live' : ''}`; };

    const shape = (phase) => { // the ideal wave, phase in cycles
      const p = phase - Math.floor(phase);
      if (wave === 'sine') return Math.sin(2 * Math.PI * p);
      if (wave === 'square') return p < 0.5 ? 1 : -1;
      if (wave === 'sawtooth') return 2 * p - 1 < 0 ? 2 * p : 2 * p - 2; // rises from 0 like Web Audio's
      return p < 0.25 ? 4 * p : p < 0.75 ? 2 - 4 * p : 4 * p - 4;     // triangle
    };

    function size() {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      draw();
    }
    new ResizeObserver(size).observe(canvas);

    function draw() {
      const w = canvas.width, h = canvas.height, mid = h / 2, amp = h * 0.36;
      ctx.clearRect(0, 0, w, h);
      // Graticule: ten divisions across, 2.5 ms each.
      ctx.strokeStyle = 'rgba(255,255,255,0.07)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 10; i++) { const x = Math.round((i / 10) * w) + 0.5; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let i = 1; i < 4; i++) { const y = Math.round((i / 4) * h) + 0.5; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

      ctx.beginPath();
      if (audio) {
        const { analyser, buf } = audio;
        analyser.getFloatTimeDomainData(buf);
        const rate = audio.ctx.sampleRate;
        const span = Math.min(buf.length - 1, Math.round(rate * WINDOW));
        let start = 0; // trigger on the first rising zero crossing so the wave stands still
        for (let i = 1; i < buf.length - span; i++) if (buf[i - 1] < 0 && buf[i] >= 0) { start = i; break; }
        const scale = 1 / (audio.gain.gain.value * 1.0 || 1);
        for (let x = 0; x < w; x++) {
          const v = buf[start + Math.round((x / w) * span)] * scale;
          const y = mid - Math.max(-1.3, Math.min(1.3, v)) * amp;
          x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
      } else {
        const cycles = freq() * WINDOW;
        for (let x = 0; x < w; x++) {
          const y = mid - shape((x / w) * cycles) * amp;
          x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
      }
      // The glow is a wide faint stroke under the thin one: canvas shadowBlur costs far more per frame.
      ctx.lineJoin = 'round';
      ctx.strokeStyle = ink;
      const thin = Math.max(1.5, canvas.width / 400);
      ctx.globalAlpha = 0.18; ctx.lineWidth = thin * 5; ctx.stroke();
      ctx.globalAlpha = 1; ctx.lineWidth = thin; ctx.stroke();
    }
    // Silent, the wave never changes, so it's drawn once per change. Only live sound needs a frame loop.
    let active = false;
    function loop() { raf = requestAnimationFrame(loop); draw(); }
    function syncLoop() {
      const want = active && !!audio;
      if (want && !raf) raf = requestAnimationFrame(loop);
      else if (!want && raf) { cancelAnimationFrame(raf); raf = 0; }
    }

    function listen(on) {
      const btn = $('listen');
      if (on && !audio) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        const ac = new AC();
        const osc = ac.createOscillator(), gain = ac.createGain(), analyser = ac.createAnalyser();
        osc.type = wave; osc.frequency.value = freq();
        gain.gain.setValueAtTime(0, ac.currentTime);
        gain.gain.linearRampToValueAtTime(0.06, ac.currentTime + 0.05); // no click on the way in
        analyser.fftSize = 4096;
        osc.connect(gain).connect(analyser).connect(ac.destination);
        osc.start();
        audio = { ctx: ac, osc, gain, analyser, buf: new Float32Array(analyser.fftSize) };
      } else if (!on && audio) {
        const a = audio; audio = null;
        a.gain.gain.cancelScheduledValues(a.ctx.currentTime);
        a.gain.gain.setValueAtTime(a.gain.gain.value, a.ctx.currentTime);
        a.gain.gain.linearRampToValueAtTime(0, a.ctx.currentTime + 0.05); // nor on the way out
        setTimeout(() => { a.osc.stop(); a.ctx.close(); }, 80);
      }
      btn.setAttribute('aria-pressed', String(!!audio));
      btn.textContent = audio ? '■ Stop' : '▶ Listen';
      readout();
      syncLoop();
      draw();
    }

    document.querySelectorAll('#waveShape button').forEach((b) => b.addEventListener('click', () => {
      wave = b.dataset.wave;
      document.querySelectorAll('#waveShape button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      if (audio) audio.osc.type = wave;
      readout(); draw();
    }));
    $('pitch').addEventListener('input', (e) => {
      semis = Number(e.target.value);
      if (audio) audio.osc.frequency.setTargetAtTime(freq(), audio.ctx.currentTime, 0.015);
      readout(); draw();
    });
    $('listen').addEventListener('click', () => listen(!audio));
    readout();

    return {
      run(on) {
        active = on;
        if (!on) listen(false);
        syncLoop();
        if (on) draw();
      },
      recolor() { ink = getComputedStyle(root).getPropertyValue('--screen-ink').trim() || ink; draw(); },
    };
  })();

  /* ===================== Rhacophorus: said vs. saw ===================== */

  // A made-up example, in plain words. The engineering version is in the slide's "For engineers" fold.
  const LOG = [
    { text: 'The AI helper starts', who: 'it gets a name tag', mark: 'tagged', cls: 'tag' },
    { text: 'It opens a command window', who: 'started by the AI', mark: 'gets the tag', cls: 'tag' },
    { text: 'That starts a build tool', who: 'started by the command window', mark: 'gets the tag', cls: 'tag' },
    { text: 'Build files are saved', who: 'by the build tool', mark: 'expected ✓', cls: 'ok' },
    { text: 'src/lib.rs is changed', who: 'by the AI', mark: 'it said so ✓', cls: 'ok' },
    { text: '~/.bashrc is changed', who: 'by the command window', mark: 'never said ✗', cls: 'bad' },
  ];
  const rhaco = (() => {
    let timers = [];
    const api = {
      stop() { timers.forEach(clearTimeout); timers = []; },
      play() {
        api.stop();
        const log = $('termLog');
        log.innerHTML = '';
        $('verdict').hidden = true;
        const gap = reduced.matches ? 0 : 520;
        LOG.forEach((row, i) => timers.push(setTimeout(() => {
          const li = document.createElement('li');
          if (row.cls === 'bad') li.className = 'bad-row';
          li.innerHTML = `<span>${row.text}<span class="who">${row.who}</span></span><span class="mark ${row.cls}">${row.mark}</span>`;
          log.appendChild(li);
        }, 300 + i * gap)));
        timers.push(setTimeout(() => { $('verdict').hidden = false; }, 300 + LOG.length * gap + 200));
      },
    };
    $('replay').addEventListener('click', api.play);
    return api;
  })();

  /* ===================== Start ===================== */

  renderSwatches();
  scope.recolor();
  const first = slides.findIndex((s) => `#${s.id}` === location.hash);
  go(first > 0 ? first : 0);
})();
