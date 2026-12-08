(() => {
  const ASSETS = new URL('assets/', document.currentScript.src).href;
  const html = document.documentElement;
  // Keep the static content visible if the script never loads.
  html.classList.add('is-starting');
  const reveal = () => {
    if (!html.classList.replace('is-starting', 'is-ready')) return;
    document.dispatchEvent(new Event('site-ready'));
  };
  const fallback = setTimeout(reveal, 1600);
  const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
  fonts.then(() => { clearTimeout(fallback); reveal(); }, reveal);

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stacked = matchMedia('(max-width: 1180px)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const el = (tag, props, ...kids) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...kids);
    return node;
  };

  // [big, small] positions in assets/ui.png
  const ICONS = {
    web: [0, 0], doc: [1, 1], folder: [2, 2], x: [3, 3], mail: [4, 4], baby: [5, 5], pic: [6, 6],
    media: [7, 7], mine: [8, 10], github: [9, 11], saturn: [10, 8], power: [0, 9], saver: [0, 12],
  };
  const ico = (name, size) => {
    const i = el('i', { className: size ? 'ico ' + size : 'ico' });
    i.style.setProperty('--n', ICONS[name][size === 'sm' ? 1 : 0]);
    return i;
  };
  const gif = (name, w, h, alt = '') => {
    const still = el('source', { srcset: ASSETS + 'gifs/' + name + '.png', media: '(prefers-reduced-motion: reduce)' });
    return el('picture', null, still, el('img', { src: ASSETS + 'gifs/' + name + '.gif', width: w, height: h, alt, loading: 'lazy' }));
  };

  const keep = (area, key, value) => {
    try {
      if (value === undefined) return window[area].getItem(key);
      window[area].setItem(key, value);
      return true;
    } catch {
      return null;
    }
  };

  const bus = new EventTarget();
  const emit = (name, detail) => bus.dispatchEvent(new CustomEvent(name, { detail }));
  const on = (name, fn) => bus.addEventListener(name, e => fn(e.detail));

  function whenUp(fn) {
    const up = () => html.classList.contains('is-ready') && !html.classList.contains('is-booting');
    if (up()) return fn();
    const watch = new MutationObserver(() => {
      if (!up()) return;
      watch.disconnect();
      fn();
    });
    watch.observe(html, { attributes: true, attributeFilter: ['class'] });
  }

  const GLYPHS = 'abcdefghijklmnopqrstuvwxyz0123456789#$%&*+=?';
  const FRAME = 60;
  const FRAMES = 6;
  const scrambles = /[a-z0-9]/i;

  function scramble(a) {
    if (reduce || a.children.length) return;
    const text = [...a.textContent];
    let timer = 0;

    a.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(timer);
      let f = 0;
      const tick = () => {
        f++;
        const settled = Math.floor(text.length * f / FRAMES);
        a.textContent = text.map((ch, i) =>
          i < settled || !scrambles.test(ch)
            ? ch
            : GLYPHS[Math.random() * GLYPHS.length | 0]
        ).join('');
        if (f < FRAMES) timer = setTimeout(tick, FRAME);
      };
      tick();
    });
  }
  $$('.page a, .bsod a').forEach(scramble);

  const desk = $('.desk');
  if (desk) {
    boot();
    shell();
    buddy();
    $$('.page').forEach(sparkle);
  }
  $$('.flame').forEach(flame);
  if ($('#stuff')) stuff($('#stuff'));
  if ($('#visits')) visits($('#visits'));
  if ($('img.avatar')) paint($('img.avatar'));

  function boot() {
    if (reduce || keep('sessionStorage', 'booted')) return;
    keep('sessionStorage', 'booted', '1');
    const LINES = [
      'iqadBIOS v4.20  (C) 2026 iqad',
      '',
      'Departure Mono ......... OK',
      'pixels ................. 2x',
      'anime .................. detected',
      'saturn ................. in orbit',
      '',
      'Starting iqad98...',
    ];
    const post = el('pre');
    const screen = el('div', { className: 'boot' }, post);
    screen.setAttribute('aria-hidden', 'true');
    let line = 0, timer = 0;

    const done = () => {
      clearTimeout(timer);
      removeEventListener('keydown', done);
      screen.remove();
      html.classList.remove('is-booting');
    };
    const splash = () => {
      screen.classList.add('is-splash');
      screen.replaceChildren(
        el('div', { className: 'boot-logo' }, ico('saturn', 'xl'), el('span', null, 'iqad', el('b', { textContent: '98' }))),
        el('div', { className: 'boot-bar' }),
      );
      timer = setTimeout(done, 1100);
    };
    const type = () => {
      post.textContent += LINES[line++] + '\n';
      timer = line < LINES.length ? setTimeout(type, 90) : setTimeout(splash, 360);
    };

    html.classList.add('is-booting');
    screen.addEventListener('click', done);
    addEventListener('keydown', done);
    document.body.append(screen);
    type();
  }

  function shell() {
    const LINKS = [
      { icon: 'web', label: 'iqad.me', href: '/' },
      { icon: 'doc', label: 'now.txt', href: '/now' },
      { icon: 'github', label: 'GitHub', href: 'https://github.com/osfv' },
      { icon: 'x', label: 'X', href: 'https://x.com/oxcipity' },
      { icon: 'mail', label: 'email', href: 'mailto:hi@iqad.baby' },
      { icon: 'baby', label: 'iqad.baby', href: 'https://iqad.baby' },
    ];
    const APPS = [
      { id: 'anime', icon: 'folder', label: 'anime', build: folder },
      { id: 'mines', icon: 'mine', label: 'mines.exe', name: 'Minesweeper', build: mines },
    ];
    const here = location.pathname.replace(/(index)?\.html$/, '').replace(/(.)\/$/, '$1') || '/';
    const main = $('.win-main', desk);
    const wins = [];
    const tasks = new Map();
    const opened = new Map();
    let top = 2;

    const icons = el('nav', { className: 'icons' });
    icons.setAttribute('aria-label', 'desktop');
    const taskbar = el('nav', { className: 'taskbar' });
    taskbar.setAttribute('aria-label', 'taskbar');
    const taskList = el('div', { className: 'tasks' });
    const clock = el('time', { className: 'tray' });
    const start = el('button', { className: 'btn start', type: 'button' }, ico('saturn', 'sm'), 'Start');
    const menu = el('div', { className: 'start-menu', id: 'start-menu', hidden: true });
    start.setAttribute('aria-expanded', 'false');
    start.setAttribute('aria-controls', menu.id);

    function sync() {
      for (const [win, task] of tasks) {
        const lit = !win.hidden && win.classList.contains('is-active');
        task.hidden = 'closed' in win.dataset;
        task.classList.toggle('is-active', lit);
        task.setAttribute('aria-pressed', lit);
      }
      emit('wm');
    }
    function activate(win) {
      wins.forEach(w => w.classList.toggle('is-active', w === win));
      if (win && Number(getComputedStyle(win).zIndex) !== top) win.style.zIndex = ++top;
      sync();
    }
    function zoom(from, to) {
      if (reduce || stacked.matches) return;
      const ghost = el('div', { className: 'zoom' });
      const at = r => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px' });
      document.body.append(ghost);
      ghost.animate([at(from), at(to)], { duration: 220, easing: 'steps(5, end)' }).onfinish = () => ghost.remove();
    }
    function show(win) {
      const back = win.hidden && !('closed' in win.dataset);
      win.hidden = false;
      delete win.dataset.closed;
      activate(win);
      if (back) zoom(tasks.get(win).getBoundingClientRect(), $('.win-bar', win).getBoundingClientRect());
      if (stacked.matches) win.scrollIntoView({ block: 'nearest' });
    }
    function hide(win, closed) {
      const from = $('.win-bar', win).getBoundingClientRect();
      win.hidden = true;
      if (closed) win.dataset.closed = '';
      activate(wins
        .filter(w => !w.hidden)
        .sort((a, b) => getComputedStyle(b).zIndex - getComputedStyle(a).zIndex)[0]);
      if (!closed) zoom(from, tasks.get(win).getBoundingClientRect());
      emit(closed ? 'close' : 'min');
    }

    function adopt(win) {
      const bar = $('.win-bar', win);
      const heading = $('.win-title', win);
      const title = heading.textContent;
      const status = $('.status-text', win);
      const acts = [['min', 0, 'minimize'], ['max', 1, 'maximize'], ['close', 3, 'close']]
        .filter(([act]) => act !== 'max' || win === main);

      const ctl = el('span', { className: 'win-ctl' }, ...acts.map(([act, glyph, verb]) => {
        const b = el('button', { type: 'button' });
        b.dataset.act = act;
        b.style.setProperty('--n', glyph);
        b.setAttribute('aria-label', verb + ' ' + title);
        return b;
      }));
      bar.prepend(ico(win.dataset.ico, 'sm'));
      bar.append(ctl);

      const max = () => {
        if (win !== main || stacked.matches) return;
        const full = win.classList.toggle('is-max');
        $('[data-act="max"]', ctl).style.setProperty('--n', full ? 2 : 1);
      };
      ctl.addEventListener('click', e => {
        const act = e.target.dataset.act;
        if (act === 'max') max();
        else if (act) hide(win, act === 'close');
      });
      bar.addEventListener('dblclick', e => {
        if (!e.target.closest('button')) max();
      });
      win.addEventListener('pointerdown', () => activate(win), true);

      bar.addEventListener('pointerdown', e => {
        if (e.button || e.target.closest('button') || stacked.matches || win.classList.contains('is-max')) return;
        const r = win.getBoundingClientRect();
        const d = desk.getBoundingClientRect();
        const dx = e.clientX - r.left, dy = e.clientY - r.top;
        const place = (x, y) => {
          x = Math.min(innerWidth - 96, Math.max(96 - r.width, x));
          y = Math.min(d.bottom - 40, Math.max(d.top, y));
          Object.assign(win.style, {
            left: x - d.left + 'px', top: y - d.top + 'px', right: 'auto', bottom: 'auto',
          });
        };
        const move = ev => place(ev.clientX - dx, ev.clientY - dy);
        const drop = () => {
          bar.removeEventListener('pointermove', move);
          bar.removeEventListener('pointerup', drop);
          bar.removeEventListener('pointercancel', drop);
          emit('drag', win);
        };
        place(r.left, r.top);
        bar.setPointerCapture(e.pointerId);
        bar.addEventListener('pointermove', move);
        bar.addEventListener('pointerup', drop);
        bar.addEventListener('pointercancel', drop);
      });

      if (status) {
        let idle = status.textContent;
        const rest = () => { status.textContent = idle; };
        const peek = e => {
          const a = e.target.closest && e.target.closest('a[href]');
          status.textContent = a ? a.href : idle;
        };
        win.addEventListener('pointerover', peek);
        win.addEventListener('focusin', peek);
        win.addEventListener('pointerleave', rest);
        if (win === main && !reduce) {
          const done = idle;
          idle = 'Opening page ' + location.href + '...';
          rest();
          whenUp(() => setTimeout(() => {
            idle = done;
            rest();
          }, 1500));
        }
      }

      const label = el('span', { textContent: title });
      const task = el('button', { className: 'btn task', type: 'button' }, ico(win.dataset.ico, 'sm'), label);
      new MutationObserver(() => { label.textContent = heading.textContent; })
        .observe(heading, { childList: true, characterData: true, subtree: true });
      task.addEventListener('click', () => {
        if (win.hidden) show(win);
        else if (win.classList.contains('is-active')) hide(win);
        else activate(win);
      });
      tasks.set(win, task);
      taskList.append(task);
      wins.push(win);
    }

    function frame(title, icon, name, ...kids) {
      const id = 'win-' + name;
      const win = el('section', { className: 'win win-app win-' + name });
      win.dataset.ico = icon;
      win.setAttribute('aria-labelledby', id);
      win.append(el('header', { className: 'win-bar' }, el('span', { className: 'win-title', id, textContent: title })), ...kids);
      return win;
    }
    function launch(app) {
      let win = opened.get(app.id);
      if (!win) {
        win = app.build(frame);
        win.style.left = 48 + opened.size * 40 + 'px';
        win.style.top = 28 + opened.size * 40 + 'px';
        opened.set(app.id, win);
        desk.append(win);
        adopt(win);
      }
      show(win);
      emit('open:' + app.id);
    }

    $$('.win', desk).forEach(adopt);

    const shortcut = ({ icon, label, href }) => {
      const a = el('a', { className: 'icon', href }, ico(icon), el('span', { textContent: label }));
      if (href === here) {
        a.addEventListener('click', e => {
          e.preventDefault();
          show(main);
        });
      }
      return a;
    };
    const opener = (icon, label, open, small) => {
      const b = el('button', { className: small ? '' : 'icon', type: 'button' }, ico(icon, small && 'sm'), small ? label : el('span', { textContent: label }));
      b.addEventListener('click', open);
      return b;
    };
    icons.append(...LINKS.map(shortcut));
    for (const win of wins) {
      if (win !== main) icons.append(opener(win.dataset.ico, win.dataset.label, () => show(win)));
    }
    icons.append(...APPS.map(app => opener(app.icon, app.label, () => launch(app))));

    const fit = () => {
      const rows = Math.max(1, Math.floor((icons.clientHeight - 10) / 98));
      icons.style.setProperty('--cols', Math.ceil(icons.children.length / rows));
      for (const win of $$('.win-side', desk)) {
        if (win.hidden || win.style.left) continue;
        win.style.top = win.style.bottom = '';
        if (stacked.matches || win.getBoundingClientRect().top >= desk.getBoundingClientRect().top + 4) continue;
        win.style.top = '4px';
        win.style.bottom = 'auto';
      }
    };

    desk.addEventListener('pointerdown', lasso);
    icons.addEventListener('pointerdown', lasso);
    function lasso(e) {
      const picked = $$('.icon', icons);
      picked.forEach(i => i.classList.remove('is-picked'));
      if (e.target !== e.currentTarget || e.button || e.pointerType !== 'mouse' || stacked.matches) return;
      const x0 = e.clientX, y0 = e.clientY;
      const box = el('div', { className: 'lasso' });
      const move = ev => {
        const l = Math.min(x0, ev.clientX), t = Math.min(y0, ev.clientY);
        const w = Math.abs(ev.clientX - x0), h = Math.abs(ev.clientY - y0);
        Object.assign(box.style, { left: l + 'px', top: t + 'px', width: w + 'px', height: h + 'px' });
        for (const i of picked) {
          const r = i.getBoundingClientRect();
          i.classList.toggle('is-picked', r.left < l + w && r.right > l && r.top < t + h && r.bottom > t);
        }
      };
      const up = () => {
        box.remove();
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', up);
      };
      e.preventDefault();
      desk.prepend(box);
      addEventListener('pointermove', move);
      addEventListener('pointerup', up);
    }

    const toggle = open => {
      menu.hidden = !open;
      start.setAttribute('aria-expanded', open);
    };
    const item = (icon, label, run) => opener(icon, label, () => {
      toggle(false);
      run();
    }, true);
    const sleep = saver();
    const off = () => {
      const screen = el('button', { className: 'off', type: 'button', textContent: "It's now safe to turn off your computer." });
      screen.addEventListener('click', () => {
        screen.remove();
        start.focus();
        emit('wake');
      });
      document.body.append(screen);
      screen.focus();
    };
    const side = el('div', { className: 'start-side', textContent: 'iqad98' });
    side.setAttribute('aria-hidden', 'true');
    menu.append(side, el('ul', null,
      ...LINKS.map(({ icon, label, href }) => el('li', null, el('a', { href }, ico(icon, 'sm'), label))),
      el('li', { className: 'sep' }),
      ...APPS.map(app => el('li', null, item(app.icon, app.name || app.label, () => launch(app)))),
      el('li', null, item('saver', 'Screen Saver', sleep)),
      el('li', { className: 'sep' }),
      el('li', null, item('power', 'Shut Down...', off)),
    ));
    start.addEventListener('click', () => toggle(menu.hidden));
    document.addEventListener('pointerdown', e => {
      if (!menu.hidden && !menu.contains(e.target) && !start.contains(e.target)) toggle(false);
    });
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || menu.hidden) return;
      toggle(false);
      start.focus();
    });

    const tick = () => {
      clock.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    };
    tick();
    setInterval(tick, 15000);

    const addr = $('.addr');
    if (addr) {
      addr.addEventListener('submit', e => {
        e.preventDefault();
        const typed = addr.elements.url.value.trim();
        if (!typed) return;
        const local = typed.replace(/^(https?:\/\/)?(www\.)?iqad\.me(?=\/|$)/i, '');
        if (local !== typed || !/[.:]/.test(typed.split('/')[0])) location.href = '/' + local.replace(/^\/+/, '');
        else location.href = /^https?:\/\//i.test(typed) ? typed : 'https://' + typed;
      });
    }

    taskbar.append(start, taskList, clock);
    document.body.prepend(icons);
    document.body.append(taskbar, menu);
    fit();
    addEventListener('resize', fit);
    on('layout', fit);
    main.classList.add('is-active');
    sync();
  }

  function mines(frame) {
    const SIZE = 9, COUNT = 10, CELLS = SIZE * SIZE;
    const SMILE = 8, GASP = 9, DEAD = 10, COOL = 11;
    const mood = el('i', { className: 'ico gl' });
    const face = el('button', { className: 'mine-face', type: 'button' }, mood);
    const left = el('output', { className: 'lcd' });
    const clock = el('output', { className: 'lcd' });
    const board = el('div', { className: 'mine-grid' });
    face.setAttribute('aria-label', 'new game');
    left.setAttribute('aria-label', 'mines left');
    clock.setAttribute('aria-label', 'seconds');
    board.setAttribute('role', 'group');
    board.setAttribute('aria-label', 'minefield');
    const cells = Array.from({ length: CELLS }, (_, i) => el('button', { type: 'button', tabIndex: i ? -1 : 0 }));
    board.append(...cells);

    let mined, open, flags, state, timer, secs, held;
    const lcd = (node, n) => { node.textContent = String(Math.min(999, Math.max(0, n))).padStart(3, '0'); };
    const feel = n => mood.style.setProperty('--n', n);
    const around = i => {
      const x = i % SIZE, y = i / SIZE | 0, out = [];
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy;
          if ((dx || dy) && nx >= 0 && nx < SIZE && ny >= 0 && ny < SIZE) out.push(ny * SIZE + nx);
        }
      }
      return out;
    };

    function reset() {
      clearInterval(timer);
      mined = null;
      open = new Set();
      flags = new Set();
      state = 'play';
      secs = 0;
      feel(SMILE);
      lcd(left, COUNT);
      lcd(clock, 0);
      for (const cell of cells) {
        cell.className = 'mine-cell';
        cell.textContent = '';
        delete cell.dataset.n;
        cell.setAttribute('aria-label', 'covered');
      }
    }
    function plant(safe) {
      const clear = new Set([safe, ...around(safe)]);
      mined = new Set();
      while (mined.size < COUNT) {
        const i = Math.random() * CELLS | 0;
        if (!clear.has(i)) mined.add(i);
      }
      timer = setInterval(() => lcd(clock, ++secs), 1000);
    }
    function end(won) {
      state = won ? 'won' : 'lost';
      clearInterval(timer);
      feel(won ? COOL : DEAD);
      for (const i of mined) {
        if (won) flags.add(i);
        cells[i].classList.add(won ? 'is-flag' : flags.has(i) ? 'is-flag' : 'is-mine');
        cells[i].setAttribute('aria-label', 'mine');
      }
      for (const i of flags) {
        if (!mined.has(i)) cells[i].classList.add('is-wrong');
      }
      if (won) lcd(left, 0);
      emit(won ? 'mines:win' : 'mines:lose');
    }
    function reveal(i) {
      if (state !== 'play' || open.has(i) || flags.has(i)) return;
      const cell = cells[i];
      open.add(i);
      cell.classList.add('is-open');
      if (mined.has(i)) {
        cell.classList.add('is-boom');
        return end(false);
      }
      const near = around(i);
      const n = near.filter(j => mined.has(j)).length;
      cell.setAttribute('aria-label', n ? n + ' nearby' : 'empty');
      if (n) {
        cell.textContent = n;
        cell.dataset.n = n;
      } else near.forEach(reveal);
    }
    function dig(i) {
      if (state !== 'play' || flags.has(i)) return;
      if (!mined) plant(i);
      if (open.has(i)) {
        const near = around(i);
        if (near.filter(j => flags.has(j)).length === Number(cells[i].dataset.n)) near.forEach(reveal);
      } else reveal(i);
      if (state === 'play' && open.size === CELLS - COUNT) end(true);
    }
    function flag(i) {
      if (state !== 'play' || open.has(i)) return;
      const on = !flags.has(i);
      if (on) flags.add(i); else flags.delete(i);
      cells[i].classList.toggle('is-flag', on);
      cells[i].setAttribute('aria-label', on ? 'flagged' : 'covered');
      lcd(left, COUNT - flags.size);
    }

    let press = 0;
    board.addEventListener('click', e => {
      const i = cells.indexOf(e.target);
      if (i < 0 || held) return;
      dig(i);
    });
    board.addEventListener('contextmenu', e => {
      e.preventDefault();
      const i = cells.indexOf(e.target);
      if (i >= 0 && !held) flag(i);
    });
    board.addEventListener('pointerdown', e => {
      const i = cells.indexOf(e.target);
      held = false;
      if (i < 0 || state !== 'play') return;
      if (!e.button) feel(GASP);
      if (e.pointerType !== 'touch') return;
      press = setTimeout(() => {
        held = true;
        flag(i);
      }, 450);
    });
    const release = () => {
      clearTimeout(press);
      if (state === 'play') feel(SMILE);
    };
    board.addEventListener('pointerup', release);
    board.addEventListener('pointerleave', release);
    board.addEventListener('pointercancel', release);
    board.addEventListener('keydown', e => {
      const i = cells.indexOf(e.target);
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -SIZE, ArrowDown: SIZE }[e.key];
      if (i < 0) return;
      if (e.key === 'f' || e.key === 'F') return flag(i);
      if (!step) return;
      e.preventDefault();
      const to = i + step;
      if (to < 0 || to >= CELLS || Math.abs(step) === 1 && (to / SIZE | 0) !== (i / SIZE | 0)) return;
      cells[i].tabIndex = -1;
      cells[to].tabIndex = 0;
      cells[to].focus();
    });
    face.addEventListener('click', reset);
    reset();

    return frame('Minesweeper', 'mine', 'mines', el('div', { className: 'mine-top' }, left, face, clock), board);
  }

  function folder(frame) {
    const FILES = [
      ['dance', 72, 60], ['catgirl', 100, 93], ['wave', 45, 57], ['filia', 125, 154], ['chibi', 40, 44],
      ['xellos', 110, 130], ['neko', 50, 50], ['sakura', 56, 80], ['heart', 50, 50], ['cry', 210, 91],
    ];
    const bar = el('div', { className: 'menubar' }, ...['File', 'Edit', 'View', 'Help'].map(textContent => el('span', { textContent })));
    bar.setAttribute('aria-hidden', 'true');
    const list = el('ul', { className: 'files scroll' }, ...FILES.map(([name, w, h]) => {
      const k = w > 100 ? 1 : 2;
      return el('li', null, gif(name, w * k, h * k), el('span', { textContent: name + '.gif' }));
    }));
    const status = el('footer', { className: 'statusbar' }, el('span', { className: 'status-text', textContent: FILES.length + ' object(s)' }));
    return frame('C:\\anime', 'folder', 'folder', bar, el('div', { className: 'view' }, list), status);
  }

  function saver() {
    const WAIT = 75000;
    const auto = fine.matches && !reduce;
    let idle = 0, live = false;

    function start() {
      if (live || document.hidden || $('.boot, .off')) return;
      live = true;
      const canvas = el('canvas', { className: 'saver' });
      canvas.setAttribute('aria-hidden', 'true');
      const ctx = canvas.getContext('2d');
      const W = canvas.width = Math.ceil(innerWidth / 2);
      const H = canvas.height = Math.ceil(innerHeight / 2);
      const sheet = el('img', { src: ASSETS + 'ui.png' });
      const stars = Array.from({ length: 240 }, () => star(Math.random()));
      const fleet = Array.from({ length: 6 }, (_, i) => ({
        x: Math.random() * W, y: Math.random() * H - 32, k: i < 2 ? 2 : 1,
      }));
      const born = performance.now();
      let last = 0, raf = 0;

      function star(z) {
        return { x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2, z: 0.05 + z * 0.95 };
      }
      function draw(t) {
        raf = requestAnimationFrame(draw);
        if (t - last < 40) return;
        last = t;
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, W, H);
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          s.z -= 0.012;
          const x = W / 2 + s.x / s.z * W / 2, y = H / 2 + s.y / s.z * W / 2;
          if (s.z <= 0.02 || x < 0 || x >= W || y < 0 || y >= H) {
            stars[i] = star(1);
            continue;
          }
          const big = s.z < 0.12 ? 3 : s.z < 0.35 ? 2 : 1;
          ctx.fillStyle = s.z < 0.35 ? '#fff' : s.z < 0.65 ? '#c0c0c0' : '#808080';
          ctx.fillRect(x | 0, y | 0, big, big);
        }
        ctx.imageSmoothingEnabled = false;
        for (const f of fleet) {
          f.x -= 1.3 * f.k;
          f.y += 0.7 * f.k;
          if (f.x < -64 || f.y > H) {
            f.x = W * 0.3 + Math.random() * (W * 0.7 + H);
            f.y = -64;
          }
          ctx.drawImage(sheet, ICONS.saturn[0] * 32, 0, 32, 32, f.x | 0, f.y | 0, 32 * f.k, 32 * f.k);
        }
      }
      function stop(e) {
        if (performance.now() - born < 500) return;
        if (e.type === 'pointermove' && Math.hypot(e.movementX, e.movementY) < 3) return;
        cancelAnimationFrame(raf);
        EVENTS.forEach(type => removeEventListener(type, stop, true));
        canvas.remove();
        live = false;
        poke();
        emit('saver:end');
      }
      const EVENTS = ['pointermove', 'pointerdown', 'keydown', 'wheel'];
      EVENTS.forEach(type => addEventListener(type, stop, true));
      document.body.append(canvas);
      raf = requestAnimationFrame(draw);
    }

    function poke() {
      clearTimeout(idle);
      if (auto && !live) idle = setTimeout(start, WAIT);
    }
    ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll'].forEach(type => addEventListener(type, poke, { capture: true, passive: true }));
    poke();
    return start;
  }

  function buddy() {
    const here = $('img.avatar')
      ? 'pick a color in paint and draw on him'
      : 'the player is on mute. hit listen for the real thing';
    const TIPS = [
      'drag the windows around. they\'re real',
      here,
      'type now in the address bar and hit Go',
      'minesweeper is on the desktop. first click is always safe',
      'C:\\anime is where my friends live',
      'leave the mouse alone for a minute. the stars come out',
      'Start > Shut Down is safe. probably',
    ];
    const SAYS = {
      min: 'hey i was reading that',
      close: 'u closed it?? ok',
      'open:mines': 'good luck. first click is always safe',
      'mines:lose': 'boom. skill issue',
      'mines:win': 'ok ur actually cracked',
      'open:anime': 'these r my friends. be nice',
      wake: 'ur back!!',
      'saver:end': 'oh hi. i was stargazing',
    };
    const bubble = el('p', { className: 'bubble', hidden: true });
    bubble.setAttribute('role', 'status');
    const girl = el('button', { className: 'buddy-girl', type: 'button' }, gif('wave', 90, 114));
    girl.setAttribute('aria-label', 'desktop buddy, click for a tip');
    const wrap = el('div', { className: 'buddy', hidden: true }, bubble, girl);
    let tip = 0, timer = 0;

    function say(text, ms = 5200) {
      if (wrap.hidden) return;
      wrap.classList.toggle('is-low', wrap.getBoundingClientRect().top < 150);
      bubble.textContent = text;
      bubble.hidden = false;
      clearTimeout(timer);
      timer = setTimeout(() => { bubble.hidden = true; }, ms);
    }
    function perch() {
      const open = $$('.win-side, .win-app', desk).filter(w => !w.hidden);
      const seat = open.find(w => w.getBoundingClientRect().top >= 112) || document.body;
      wrap.classList.toggle('is-left', seat === document.body && open.some(w => w.matches('.win-side')));
      if (wrap.parentNode !== seat) seat.append(wrap);
    }

    girl.addEventListener('click', () => say(TIPS[tip++ % TIPS.length]));
    for (const [name, line] of Object.entries(SAYS)) on(name, () => say(line));
    on('wm', perch);
    on('layout', perch);
    addEventListener('resize', perch);
    on('drag', win => {
      perch();
      if (win.contains(wrap) && !keep('sessionStorage', 'rode')) say('wheee');
      keep('sessionStorage', 'rode', '1');
    });
    on('draw', () => {
      if (!keep('sessionStorage', 'drew')) say('omg art');
      keep('sessionStorage', 'drew', '1');
    });

    whenUp(() => setTimeout(() => {
      wrap.hidden = false;
      perch();
      if (keep('sessionStorage', 'greeted')) return;
      keep('sessionStorage', 'greeted', '1');
      say('hi!! welcome 2 iqad98. click me for tips', 7000);
    }, reduce ? 0 : 1700));
  }

  function sparkle(page) {
    if (reduce || !fine.matches) return;
    const COLORS = ['#ff0', '#fff', '#0ff', '#f0f'];
    let last = 0, n = 0;
    page.addEventListener('pointermove', e => {
      if (e.timeStamp - last < 80) return;
      last = e.timeStamp;
      const spark = el('i', { className: 'spark' });
      spark.style.left = e.clientX + 8 + (Math.random() * 14 | 0) + 'px';
      spark.style.top = e.clientY + 12 + (Math.random() * 10 | 0) + 'px';
      spark.style.color = COLORS[n++ % COLORS.length];
      spark.addEventListener('animationend', () => spark.remove());
      document.body.append(spark);
    });
  }

  function flame(h1) {
    const text = h1.textContent.trim().replace(/\s+/g, ' ');
    const words = text.split(' ');
    const FONT = '22px "Departure Mono", monospace';
    const LINE = 26, HEAD = 20, PAD = 4, GLYPH = 18, CAP = 4, BODY = 16, HOT = 36;
    const SHADES = [[128, 0, 0], [255, 0, 0], [255, 128, 0], [255, 255, 0]];
    const canvas = el('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    const scratch = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    let W = 0, H = 0, cell = 0, heat, mask, tops, image, timer = 0, seen = true;

    function layout() {
      const room = h1.clientWidth;
      if (!room) return;
      scratch.font = FONT;
      const wide = s => Math.ceil(scratch.measureText(s).width);
      const size = (wide(text) + PAD * 2) * 3 <= room ? 3 : 2;
      const max = Math.floor(room / size) - PAD * 2;
      const lines = [];
      let line = '';
      for (const word of words) {
        const next = line ? line + ' ' + word : word;
        if (line && wide(next) > max) {
          lines.push(line);
          line = word;
        } else line = next;
      }
      lines.push(line);
      const w = Math.max(...lines.map(wide)) + PAD * 2;
      const h = HEAD + lines.length * LINE;
      if (w === W && h === H && size === cell) return;
      W = w; H = h; cell = size;

      scratch.canvas.width = W;
      scratch.canvas.height = H;
      scratch.font = FONT;
      scratch.fillStyle = '#fff';
      lines.forEach((s, i) => scratch.fillText(s, Math.round((W - wide(s)) / 2), HEAD + i * LINE + GLYPH));
      const alpha = scratch.getImageData(0, 0, W, H).data;
      mask = new Uint8Array(W * H);
      tops = [];
      for (let i = 0; i < W * H; i++) {
        if (alpha[i * 4 + 3] < 120) continue;
        const row = ((i / W | 0) - HEAD) % LINE;
        mask[i] = 1 + Math.min(BODY, Math.max(0, row - CAP));
      }
      for (let top = HEAD; top < H; top += LINE) {
        for (let x = 0; x < W; x++) {
          for (let y = top; y < top + LINE; y++) {
            if (!mask[y * W + x]) continue;
            tops.push(y * W + x);
            break;
          }
        }
      }
      heat = new Uint8Array(W * H);
      canvas.width = W;
      canvas.height = H;
      canvas.style.width = W * cell + 'px';
      canvas.style.height = H * cell + 'px';
      image = ctx.createImageData(W, H);
      for (let i = 0; i < 40; i++) burn();
      draw();
    }

    function burn() {
      for (const i of tops) heat[i] = HOT - (Math.random() * 6 | 0);
      for (let y = 1; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          const drift = (Math.random() * 3 | 0) - 1;
          const to = x + drift;
          if (to < 0 || to >= W) continue;
          const v = heat[i] - (Math.random() * 5 | 0);
          heat[i - W + to - x] = v > 0 ? v : 0;
        }
      }
    }

    function draw() {
      const d = image.data;
      for (let i = 0; i < W * H; i++) {
        let c = null;
        if (mask[i]) {
          const t = (mask[i] - 1) / BODY + Math.random() * 0.14;
          c = SHADES[t < 0.6 ? 3 : t < 0.9 ? 2 : 1];
        } else if (heat[i] > 3) {
          c = SHADES[Math.min(2, heat[i] / 11 | 0)];
        }
        d[i * 4] = c ? c[0] : 0;
        d[i * 4 + 1] = c ? c[1] : 0;
        d[i * 4 + 2] = c ? c[2] : 0;
        d[i * 4 + 3] = c ? 255 : 0;
      }
      ctx.putImageData(image, 0, 0);
    }

    function run() {
      clearInterval(timer);
      timer = 0;
      if (reduce || !seen || document.hidden) return;
      timer = setInterval(() => {
        burn();
        draw();
      }, 70);
    }

    const ready = document.fonts && document.fonts.load ? document.fonts.load(FONT) : Promise.resolve();
    ready.catch(() => {}).then(() => {
      h1.replaceChildren(el('span', { className: 'sr-only', textContent: text }), canvas);
      layout();
      new ResizeObserver(layout).observe(h1);
      new IntersectionObserver(([entry]) => {
        seen = entry.isIntersecting;
        run();
      }).observe(canvas);
      document.addEventListener('visibilitychange', run);
    });
  }

  function stuff(table) {
    const USER = 'osfv';
    const HIDE = new Set([USER, 'whatthefuckismypcdoing', 'soundestop', 'applemusicscrobbler']);
    const KEY = 'stuff:2';
    const body = table.tBodies[0];
    const note = (...kids) => body.replaceChildren(el('tr', null, el('td', { colSpan: 4 }, ...kids)));

    function render(repos) {
      const now = Date.now();
      body.replaceChildren(...repos.map(r => {
        const a = el('a', { href: r.url, target: '_blank', rel: 'noopener', textContent: r.name });
        scramble(a);
        const fresh = now - Date.parse(r.pushed) < 45 * 864e5;
        return el('tr', null,
          el('td', null, a),
          el('td', { className: 'lang', textContent: r.lang || '?' }),
          el('td', { className: 'num', textContent: r.stars }),
          el('td', { className: 'state' },
            el('b', { textContent: fresh ? 'active' : 'asleep' }),
            el('i', { className: fresh ? 'dot on' : 'dot', title: fresh ? 'active' : 'asleep' })),
        );
      }));
    }

    try {
      const saved = JSON.parse(keep('sessionStorage', KEY));
      if (saved && saved.length) return render(saved);
    } catch {}

    const fallback = body.firstElementChild;
    note('dialing github', el('span', { className: 'loading', textContent: '...' }));
    fetch('https://api.github.com/users/' + USER + '/repos?per_page=100&sort=pushed')
      .then(res => res.ok ? res.json() : Promise.reject(res.status))
      .then(all => {
        const repos = all
          .filter(r => !r.fork && !r.archived && r.stargazers_count &&
            !HIDE.has(r.name.toLowerCase()) && !r.name.endsWith('.github.io'))
          .sort((a, b) => b.stargazers_count - a.stargazers_count)
          .slice(0, 6)
          .map(r => ({ name: r.name, url: r.html_url, lang: r.language, stars: r.stargazers_count, pushed: r.pushed_at }));
        if (!repos.length) throw new Error('no repos');
        keep('sessionStorage', KEY, JSON.stringify(repos));
        render(repos);
      })
      .catch(() => body.replaceChildren(fallback));
  }

  function visits(p) {
    let n = Number(keep('localStorage', 'visits')) || 0;
    if (!keep('sessionStorage', 'counted')) {
      if (!keep('localStorage', 'visits', ++n)) return;
      keep('sessionStorage', 'counted', '1');
    }
    if (!n) return;
    const count = el('span', { className: 'count' }, ...[...String(n).padStart(4, '0')].map(textContent => el('b', { textContent })));
    count.setAttribute('role', 'img');
    count.setAttribute('aria-label', n);
    p.replaceChildren('your visit no. ', count);
    p.hidden = false;
  }

  function paint(img) {
    const LEVELS = [29, 58, 87, 174];
    const CELLS = LEVELS[LEVELS.length - 1];
    const SIZE = CELLS * 2;
    const COLORS = [
      ['black', '#000'], ['gray', '#808080'], ['maroon', '#800000'], ['olive', '#808000'],
      ['green', '#008000'], ['teal', '#008080'], ['navy', '#000080'], ['purple', '#800080'],
      ['white', '#fff'], ['silver', '#c0c0c0'], ['red', '#f00'], ['yellow', '#ff0'],
      ['lime', '#0f0'], ['aqua', '#0ff'], ['blue', '#00f'], ['fuchsia', '#f0f'],
    ];
    const canvas = el('canvas', { className: 'avatar', width: SIZE, height: SIZE });
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', img.alt);
    const ctx = canvas.getContext('2d');
    const scratch = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const dabs = [];
    let level = 0, timer = 0, ink = [0, 0, 0], pen = '#000';

    const dab = (x, y, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(x * 2, y * 2, 4, 4);
    };
    function draw() {
      const n = LEVELS[level];
      scratch.canvas.width = scratch.canvas.height = n;
      scratch.imageSmoothingQuality = 'high';
      scratch.drawImage(img, 0, 0, n, n);
      const image = scratch.getImageData(0, 0, n, n);
      const d = image.data;
      const paper = ink[0] * 0.3 + ink[1] * 0.59 + ink[2] * 0.11 > 150 ? 0 : 255;
      for (let i = 0; i < d.length; i += 4) {
        const on = d[i] < 168;
        d[i] = on ? ink[0] : paper;
        d[i + 1] = on ? ink[1] : paper;
        d[i + 2] = on ? ink[2] : paper;
      }
      scratch.putImageData(image, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(scratch.canvas, 0, 0, SIZE, SIZE);
      for (const [x, y, color] of dabs) dab(x, y, color);
    }
    function develop() {
      const last = LEVELS.length - 1;
      if (reduce) level = last;
      draw();
      if (level < last) timer = setTimeout(() => { level++; develop(); }, 260);
    }

    const wipe = el('button', { className: 'btn', type: 'button', textContent: 'Clear', disabled: true });
    wipe.addEventListener('click', () => {
      dabs.length = 0;
      wipe.disabled = true;
      draw();
    });
    canvas.addEventListener('pointerdown', e => {
      if (e.button || e.pointerType === 'touch') return;
      let from = null;
      const stroke = ev => {
        const r = canvas.getBoundingClientRect();
        const to = [(ev.clientX - r.left) / r.width * CELLS | 0, (ev.clientY - r.top) / r.height * CELLS | 0];
        const [x0, y0] = from || to;
        const steps = Math.max(Math.abs(to[0] - x0), Math.abs(to[1] - y0), 1);
        for (let i = 0; i <= steps; i++) {
          const x = Math.round(x0 + (to[0] - x0) * i / steps), y = Math.round(y0 + (to[1] - y0) * i / steps);
          dabs.push([x, y, pen]);
          dab(x, y, pen);
        }
        from = to;
      };
      const lift = () => {
        canvas.removeEventListener('pointermove', stroke);
        canvas.removeEventListener('pointerup', lift);
        canvas.removeEventListener('pointercancel', lift);
        wipe.disabled = false;
        emit('draw');
      };
      canvas.setPointerCapture(e.pointerId);
      canvas.addEventListener('pointermove', stroke);
      canvas.addEventListener('pointerup', lift);
      canvas.addEventListener('pointercancel', lift);
      stroke(e);
    });

    const well = el('span', { className: 'ink' });
    const swatches = el('div', { className: 'swatches' }, well, ...COLORS.map(([name, hex]) => {
      const b = el('button', { type: 'button', title: name });
      b.style.setProperty('--c', hex);
      b.setAttribute('aria-label', name + ' ink');
      b.addEventListener('click', () => {
        const v = hex.length === 4 ? hex.replace(/[^#]/g, '$&$&') : hex;
        ink = [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16));
        pen = hex;
        well.style.setProperty('--ink', hex);
        draw();
      });
      return b;
    }));
    swatches.setAttribute('role', 'group');
    swatches.setAttribute('aria-label', 'ink color');
    const foot = el('footer', { className: 'statusbar' }, el('span', { className: 'status-text', textContent: 'draw on him' }), wipe);

    const win = img.closest('.win');
    const start = () => {
      img.replaceWith(canvas);
      win.append(swatches, foot);
      emit('layout');
      const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
      fonts.then(() => whenUp(() => setTimeout(develop, reduce ? 0 : 700)));
      draw();
    };
    img.decode().then(start).catch(() => {});
  }
})();
