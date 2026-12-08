(() => {
  const html = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const covers = Promise.all(
    [...document.querySelectorAll('.tracks img')].map(img => img.decode().catch(() => {}))
  );
  const tracks = () => {
    html.classList.add('is-tracks');
    document.dispatchEvent(new Event('tracks'));
  };
  const loadPlayer = () => {
    if (reduce) {
      html.classList.add('is-loading');
      tracks();
      return;
    }
    wait(860).then(() => {
      html.classList.add('is-loading');
      return Promise.race([Promise.all([covers, wait(840)]), wait(4000)]);
    }).then(tracks);
  };
  if (html.classList.contains('is-starting')) {
    document.addEventListener('site-ready', loadPlayer, { once: true });
  } else {
    loadPlayer();
  }
})();
(() => {
  const el = document.getElementById('stamp');
  if (!el) return;
  const LAST_UPDATED = '2026-09-04';
  const then = new Date(LAST_UPDATED + 'T00:00:00');
  const today = new Date();
  const days = Math.floor(
    (Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) -
     Date.UTC(then.getFullYear(), then.getMonth(), then.getDate())) / 86400000
  );
  if (days <= 1) {
    el.textContent = days === 1 ? 'updated yesterday' : 'updated today';
    return;
  }
  const count = document.createElement('span');
  count.className = 'count';
  count.setAttribute('role', 'img');
  count.setAttribute('aria-label', days);
  for (const digit of String(days).padStart(4, '0')) {
    count.appendChild(document.createElement('b')).textContent = digit;
  }
  el.replaceChildren('updated ', count, ' days ago');
})();

(() => {
  const canvas = document.querySelector('canvas.cube');
  if (!canvas) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const html = document.documentElement;
  const ctx = canvas.getContext('2d');

  const W = 44, H = 44;
  const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const S = 9, TILT = 0.6, STEP = Math.PI / 12, FRAME = 70;
  const cx = 22, cy = 21, FLOOR = 40, HOP = 4;
  const QUARTER = Math.PI / 2;

  const V = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) V.push([x, y, z]);
  const FACES = [
    { v: [4, 5, 7, 6], n: [1, 0, 0] },
    { v: [0, 1, 3, 2], n: [-1, 0, 0] },
    { v: [2, 3, 7, 6], n: [0, 1, 0] },
    { v: [0, 1, 5, 4], n: [0, -1, 0] },
    { v: [1, 3, 7, 5], n: [0, 0, 1] },
    { v: [0, 2, 6, 4], n: [0, 0, -1] },
  ];
  const LIGHT = (() => {
    const l = [-0.4, 0.7, 0.6];
    const m = Math.hypot(...l);
    return l.map(c => c / m);
  })();

  function rotate([x, y, z], a) {
    const rx = x * Math.cos(a) + z * Math.sin(a);
    const rz = -x * Math.sin(a) + z * Math.cos(a);
    return [rx, y * Math.cos(TILT) - rz * Math.sin(TILT), y * Math.sin(TILT) + rz * Math.cos(TILT)];
  }
  function pix(x, y, a) {
    ctx.fillStyle = 'rgba(255,255,255,' + a + ')';
    ctx.fillRect(x, y, 1, 1);
  }
  function line([x0, y0], [x1, y1]) {
    x0 = Math.round(x0); y0 = Math.round(y0);
    x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      pix(x0, y0, 1);
      if (x0 === x1 && y0 === y1) return;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  function inside(px, py, q) {
    let sign = 0;
    for (let i = 0; i < 4; i++) {
      const [ax, ay] = q[i], [bx, by] = q[(i + 1) % 4];
      const c = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
      if (c === 0) continue;
      if (sign && Math.sign(c) !== sign) return false;
      sign = Math.sign(c);
    }
    return true;
  }

  function draw(phase) {
    ctx.clearRect(0, 0, W, H);
    const t = (phase % QUARTER) / QUARTER;
    const hop = Math.round(Math.sin(t * Math.PI) * HOP);

    const shadow = 9 - hop;
    for (let x = cx - shadow; x < cx + shadow; x++) pix(x, FLOOR, 0.38);

    const pts = V.map(v => {
      const [x, y] = rotate(v.map(c => c * S), phase);
      return [cx + x, cy - hop - y];
    });
    const visible = FACES
      .map(f => ({ q: f.v.map(i => pts[i]), n: rotate(f.n, phase) }))
      .filter(f => f.n[2] > 0.001);

    for (const f of visible) {
      const d = f.n[0] * LIGHT[0] + f.n[1] * LIGHT[1] + f.n[2] * LIGHT[2];
      const a = d > 0.75 ? 0.7 : d > 0.2 ? 0.38 : 0.16;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          if (inside(x + 0.5, y + 0.5, f.q)) pix(x, y, a);
        }
      }
    }
    for (const f of visible) {
      for (let i = 0; i < 4; i++) line(f.q[i], f.q[(i + 1) % 4]);
    }
  }

  let phase = 0, last = 0;
  function tick(t) {
    if (html.classList.contains('is-tracks')) return;
    requestAnimationFrame(tick);
    if (!html.classList.contains('is-loading')) return;
    if (last && t - last < FRAME) return;
    last = t;
    draw(phase);
    phase += STEP;
  }
  requestAnimationFrame(tick);
})();

(() => {
  const canvas = document.querySelector('canvas.saturn');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const W = 48, H = 48;
  const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;

  const cx = 24, cy = 23;
  const PR = 8;
  const RXO = 22, RYO = 6;
  const RXI = 13, RYI = 3.4;
  const CXO = 17.4, CYO = 4.7;
  const CXI = 15.8, CYI = 4.2;
  const mrx = 20, mry = 10;

  function inEll(dx, dy, rx, ry) {
    return (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1;
  }
  function inPlanet(dx, dy) {
    return dx * dx + dy * dy <= PR * PR;
  }
  function shade(a) {
    if (a < 0.12) return 0;
    if (a >= 0.82) return 1;
    if (a >= 0.52) return 0.7;
    return 0.38;
  }
  function pix(x, y, a) {
    const q = shade(a);
    if (!q) return;
    ctx.fillStyle = 'rgba(255,255,255,' + q + ')';
    ctx.fillRect(x, y, 1, 1);
  }

  let ringSpeed = 0.28, ringTarget = 0.28, ringPhase = 0.6;
  let moonAmt = 0, moonTarget = 0, moonPhase = 0.9;
  let last = 0;
  const FRAME = 70;

  function ringAt(x, y) {
    const dx = x - cx, dy = y - cy;
    if (!inEll(dx, dy, RXO, RYO) || inEll(dx, dy, RXI, RYI)) return 0;
    if (inEll(dx, dy, CXO, CYO) && !inEll(dx, dy, CXI, CYI)) return 0;
    const ang = Math.atan2(dy / RYO, dx / RXO);
    const spark = Math.sin(ang * 8 + ringPhase * 5);
    const front = dy > 0;
    const base = front ? 0.95 : 0.42;
    return spark > 0.2 ? Math.min(1, base + 0.22) : base * 0.68;
  }

  function frame(t) {
    if (!reduce) requestAnimationFrame(frame);
    const dt = last ? t - last : FRAME;
    if (t - last < FRAME && last) return;
    last = t || 1;

    ringSpeed += (ringTarget - ringSpeed) * 0.35;
    moonAmt += (moonTarget - moonAmt) * 0.35;
    moonAmt = Math.round(moonAmt * 4) / 4;
    ringPhase += (dt / 2400) * ringSpeed;
    moonPhase += (dt / 1700) * (0.4 + 2.4 * moonAmt);

    ctx.clearRect(0, 0, W, H);

    const moonX = Math.round(cx + mrx * Math.cos(moonPhase));
    const moonY = Math.round(cy + mry * Math.sin(moonPhase));
    const moonFront = Math.sin(moonPhase) > 0.1;

    if (moonAmt > 0.15 && !moonFront) {
      pix(moonX, moonY, 0.5 * moonAmt);
      pix(moonX + 1, moonY, 0.5 * moonAmt);
      pix(moonX, moonY + 1, 0.35 * moonAmt);
      pix(moonX + 1, moonY + 1, 0.35 * moonAmt);
    }

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (y - cy > 0) continue;
        const a = ringAt(x, y);
        if (!a) continue;
        if (inPlanet(x - cx, y - cy)) continue;
        pix(x, y, a);
      }
    }

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const dx = x - cx, dy = y - cy;
        if (!inPlanet(dx, dy)) continue;
        let light = 0.7 - (dx / PR) * 0.38 - (dy / PR) * 0.42;
        if (Math.abs(dy) <= 1) light *= 0.42;
        if (dx <= -3 && dy <= -3) light += 0.25;
        pix(x, y, light);
      }
    }

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (y - cy <= 0) continue;
        const a = ringAt(x, y);
        if (a) pix(x, y, a);
      }
    }

    if (moonAmt > 0.15 && moonFront) {
      pix(moonX, moonY, moonAmt);
      pix(moonX + 1, moonY, moonAmt);
      pix(moonX, moonY + 1, 0.72 * moonAmt);
      pix(moonX + 1, moonY + 1, 0.72 * moonAmt);
    }
  }

  if (reduce) frame(0);
  else requestAnimationFrame(frame);

  const link = document.getElementById('saturn-link');
  const on  = () => { ringTarget = 2.8; moonTarget = 1; };
  const off = () => { ringTarget = 0.28; moonTarget = 0; };
  [canvas, link].forEach(el => {
    if (!el) return;
    el.addEventListener('pointerenter', on);
    el.addEventListener('pointerleave', off);
  });
})();

(() => {
  const html = document.documentElement;
  const player = document.querySelector('.player');
  const list = document.querySelector('.tracks');
  if (!player || !list) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const tracks = [...list.querySelectorAll('li')].map(li => {
    const [min, sec] = (li.dataset.time || '').split(':').map(Number);
    return {
      img: li.querySelector('img'),
      title: li.querySelector('.song').textContent.trim(),
      href: li.querySelector('.song').href,
      artist: li.querySelector('.artist').textContent.trim(),
      secs: min * 60 + sec || 120,
    };
  });
  if (!tracks.length) return;

  const win = player.closest('.win');
  const $ = s => win.querySelector(s);
  const screen = $('.screen'), art = $('.art'), viz = $('.viz'), seek = $('.seek');
  const heading = $('.win-title'), status = $('.play-state'), time = $('.readout-time');
  const title = $('.readout-title'), artist = $('.readout-artist'), pos = $('.readout-pos'), listen = $('.listen');
  const keys = { play: $('[data-act="play"]'), pause: $('[data-act="pause"]'), stop: $('[data-act="stop"]') };

  player.hidden = false;
  status.parentNode.hidden = false;
  list.classList.add('sr-only');
  list.querySelectorAll('a').forEach(a => { a.tabIndex = -1; });

  const FRAME = 70;
  const GLYPHS = 'abcdefghijklmnopqrstuvwxyz0123456789#$%&*+=?';
  const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
  const pad = n => String(n).padStart(2, '0');
  const stamp = s => (s / 60 | 0) + ':' + pad(s % 60 | 0);

  let index = 0, artIndex = 0, booted = false, playing = false, at = 0, clock = 0;

  // cover art in art pixels: 0 = chunkiest, 1 = paused, 2 = playing (2x like the rest of the site)
  const CELLS = [6, 22, 66], LOW = 0, REST = 1, SHARP = 2;
  const actx = art.getContext('2d');
  const scratch = document.createElement('canvas');
  const sctx = scratch.getContext('2d');
  let size = 0, level = LOW, target = LOW, artTimer = 0, switching = false;

  function fit() {
    size = art.clientWidth;
    art.width = size * dpr;
    art.height = size * dpr;
    actx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function paint() {
    const img = tracks[artIndex].img;
    actx.clearRect(0, 0, size, size);
    if (!booted || !img.naturalWidth) return;
    const cells = CELLS[level];
    scratch.width = scratch.height = cells;
    sctx.imageSmoothingQuality = 'high';
    sctx.drawImage(img, 0, 0, cells, cells);
    actx.imageSmoothingEnabled = false;
    actx.drawImage(scratch, 0, 0, size, size);
  }
  function stepArt(done) {
    clearTimeout(artTimer);
    if (reduce) level = target;
    const tick = () => {
      if (level !== target) level += level < target ? 1 : -1;
      paint();
      if (level !== target) artTimer = setTimeout(tick, FRAME);
      else if (done) done();
    };
    tick();
  }
  const settle = () => (playing ? SHARP : REST);
  function switchArt() {
    switching = true;
    target = LOW;
    stepArt(() => {
      artIndex = index;
      paint();
      artTimer = setTimeout(() => {
        switching = false;
        target = settle();
        stepArt();
      }, reduce ? 0 : FRAME);
    });
  }

  // readout text
  const typing = new Map();
  let marquee = 0;
  function typeIn(el, text) {
    clearTimeout(typing.get(el));
    const chars = [...text];
    let f = 0;
    const tick = () => {
      f++;
      const settled = reduce ? chars.length : Math.floor(chars.length * f / 6);
      el.textContent = chars.map((ch, i) =>
        i < settled || ch === ' ' ? ch : GLYPHS[Math.random() * GLYPHS.length | 0]
      ).join('');
      if (settled < chars.length) typing.set(el, setTimeout(tick, 50));
      else {
        typing.delete(el);
        if (el === title && playing) startMarquee();
      }
    };
    tick();
  }
  function stopMarquee() {
    clearTimeout(marquee);
    title.classList.remove('is-scrolling');
    if (booted && !typing.has(title)) title.textContent = tracks[index].title;
  }
  function startMarquee() {
    stopMarquee();
    if (reduce || typing.has(title)) return;
    if (title.scrollWidth <= title.clientWidth) return;
    const loop = [...(tracks[index].title + '    ')];
    let k = 0;
    title.classList.add('is-scrolling');
    const tick = () => {
      k = (k + 1) % loop.length;
      title.textContent = loop.slice(k).concat(loop.slice(0, k)).join('');
      marquee = setTimeout(tick, k === 0 ? 1400 : 180);
    };
    marquee = setTimeout(tick, 900);
  }

  // spectrum: LED columns, 3px cells, peak caps that hang then fall
  const CELL = 3, BAR = 4, ROWS = 10;
  const vctx = viz.getContext('2d');
  let bars = [], peaks = [], goals = [], hang = [], vizTimer = 0, beat = 0;

  function fitViz() {
    const css = getComputedStyle(screen);
    const room = screen.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
    const n = Math.max(4, Math.floor((room + CELL) / (CELL * BAR)));
    if (n === bars.length) return;
    viz.width = n * CELL * BAR - CELL;
    viz.height = ROWS * CELL;
    viz.style.width = viz.width + 'px';
    bars = new Array(n).fill(0);
    peaks = bars.slice();
    goals = bars.slice();
    hang = bars.slice();
    if (reduce && playing) pose();
    drawViz();
  }
  function pose() {
    bars = bars.map((_, i) => 2 + Math.round((ROWS - 4) * (1 - i / bars.length) * (0.5 + 0.5 * Math.abs(Math.sin(i * 1.7)))));
    peaks = bars.map(h => h + 1);
  }
  function drawViz() {
    vctx.clearRect(0, 0, viz.width, viz.height);
    for (let i = 0; i < bars.length; i++) {
      const x = i * CELL * BAR;
      for (let r = 0; r < ROWS; r++) {
        const lit = r < bars[i];
        vctx.fillStyle = !lit ? '#0b260b' : r < ROWS * 0.6 ? '#0f0' : r < ROWS * 0.85 ? '#ff0' : '#f00';
        vctx.fillRect(x, (ROWS - 1 - r) * CELL, CELL * (BAR - 1), CELL - 1);
      }
      if (peaks[i] > 0) {
        vctx.fillStyle = '#c0c0c0';
        vctx.fillRect(x, (ROWS - peaks[i]) * CELL, CELL * (BAR - 1), CELL - 1);
      }
    }
  }
  function vizTick() {
    vizTimer = 0;
    let moving = false;
    beat = (beat + 1) % 6;
    for (let i = 0; i < bars.length; i++) {
      const low = 1 - i / bars.length;
      if (!playing) goals[i] = 0;
      else if (Math.random() < 0.45) {
        const kick = beat === 0 && low > 0.7 ? 1.4 : 1;
        goals[i] = Math.min(ROWS, Math.round(ROWS * (0.5 + 0.5 * low) * (0.3 + 0.7 * Math.random()) * kick));
      }
      const d = goals[i] - bars[i];
      bars[i] += d > 0 ? Math.min(3, d) : Math.max(-1, d);
      if (bars[i] >= peaks[i]) {
        peaks[i] = bars[i];
        hang[i] = 5;
      } else if (hang[i]-- <= 0) peaks[i] = Math.max(bars[i], peaks[i] - 1);
      if (bars[i] || peaks[i]) moving = true;
    }
    drawViz();
    if (playing || moving) vizTimer = setTimeout(vizTick, FRAME);
  }

  // transport
  function showTime() {
    const t = tracks[index];
    seek.value = at;
    seek.setAttribute('aria-valuetext', stamp(at) + ' of ' + stamp(t.secs));
    time.textContent = stamp(at) + ' / ' + stamp(t.secs);
  }
  function showState() {
    const state = playing ? 'play' : at ? 'pause' : 'stop';
    status.textContent = { play: 'Playing', pause: 'Paused', stop: 'Stopped' }[state];
    for (const [name, key] of Object.entries(keys)) key.setAttribute('aria-pressed', name === state);
  }
  function show(i) {
    index = (i + tracks.length) % tracks.length;
    const t = tracks[index];
    at = 0;
    seek.max = t.secs;
    listen.href = t.href;
    heading.textContent = t.title + '.mp3 - Windows Media Player';
    pos.textContent = pad(index + 1) + ' of ' + pad(tracks.length);
    showTime();
    stopMarquee();
    typeIn(title, t.title);
    typeIn(artist, t.artist);
    switchArt();
  }
  function play(on) {
    playing = on;
    player.classList.toggle('is-playing', on);
    showState();
    clearInterval(clock);
    if (on) {
      clock = setInterval(() => {
        at += 0.25;
        if (at >= tracks[index].secs) show(index + 1);
        else showTime();
      }, 250);
    }
    if (!booted) return;
    if (!switching) { target = settle(); stepArt(); }
    if (on) startMarquee(); else stopMarquee();
    if (reduce) {
      if (on) pose();
      else {
        bars = bars.map(() => 0);
        peaks = bars.slice();
      }
      drawViz();
    } else if (!vizTimer) vizTick();
  }

  keys.play.addEventListener('click', () => play(true));
  keys.pause.addEventListener('click', () => { if (playing) play(false); });
  keys.stop.addEventListener('click', () => {
    at = 0;
    showTime();
    play(false);
  });
  player.querySelectorAll('[data-step]').forEach(key => {
    key.addEventListener('click', () => show(index + Number(key.dataset.step)));
  });
  seek.addEventListener('input', () => {
    at = Number(seek.value);
    showTime();
    if (!playing) showState();
  });
  win.addEventListener('keydown', e => {
    if (e.target === seek || e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    show(index + (e.key === 'ArrowLeft' ? -1 : 1));
  });

  new ResizeObserver(() => { fit(); paint(); fitViz(); }).observe(screen);

  function boot() {
    if (booted) return;
    booted = true;
    fit();
    fitViz();
    show(0);
    play(!reduce);
  }
  status.textContent = 'Opening...';
  document.addEventListener('tracks', boot);
  if (html.classList.contains('is-tracks')) boot();
})();
