(() => {
  'use strict';

  const C = window.ADVIENTO;
  // a new "reinicio" value wipes every saved progress key (doors, arcade, secrets)
  try {
    const R = C.reinicio && String(C.reinicio);
    if (R && localStorage.getItem('adv-reinicio') !== R) {
      Object.keys(localStorage).filter((k) => k.startsWith('adv-')).forEach((k) => localStorage.removeItem(k));
      sessionStorage.removeItem('adv-intro');
      localStorage.setItem('adv-reinicio', R);
    }
  } catch (_) {}
  const TOTAL = 24;
  const TZ = 'Europe/Madrid';
  const params = new URLSearchParams(location.search);
  // Preview mode needs the secret code: ?elfo=CODE (and optionally &dia=N)
  let PREVIEW = false;
  let SIM_DAY = null;
  let STORE_KEY = 'adv-' + C.year;
  async function checkPreview() {
    const code = params.get('elfo');
    if (!code || !C.clavePrueba || !crypto.subtle) return;
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
    const hex = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
    if (hex !== C.clavePrueba) return;
    PREVIEW = true;
    STORE_KEY = 'adv-preview';
    if (params.get('dia')) SIM_DAY = Math.max(0, Math.min(TOTAL, parseInt(params.get('dia'), 10) || 0));
  }
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  // Stops the browser from treating a drag as "go back" / scroll / refresh
  const lockTouch = (el) => {
    const stop = (e) => { if (e.cancelable) e.preventDefault(); };
    el.addEventListener('touchstart', stop, { passive: false });
    el.addEventListener('touchmove', stop, { passive: false });
  };
  window.ADV_LOCK_TOUCH = lockTouch;
  const vibrate = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (_) {} };

  /* ---------- Icons ---------- */

  const ICONS = {
    estrella: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6l-5.4 2.9 1.2-6-4.5-4.2 6.1-.7z"/>',
    arbol: '<path d="M12 3l5 6h-3l4 5h-3l4 5H5l4-5H6l4-5H7z"/><path d="M12 19v2.5"/>',
    copo: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5L12 6.5l2.5-2M9.5 19.5l2.5-2 2.5 2M4.6 10.4l3.1-.9-.9-3.1M19.4 13.6l-3.1.9.9 3.1M4.6 13.6l3.1.9-.9 3.1M19.4 10.4l-3.1-.9.9-3.1"/>',
    corazon: '<path d="M12 20s-7.5-4.6-7.5-10.1A4.3 4.3 0 0 1 12 7.1a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z"/>',
    regalo: '<path d="M4.5 11h15v9h-15zM3 7.5h18V11H3zM12 7.5V20M12 7.5C10.5 4.5 7 4 7 6s3 1.5 5 1.5zM12 7.5c1.5-3 5-3.5 5-1.5s-3 1.5-5 1.5z"/>',
    luna: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/><path d="M17 4v3M15.5 5.5h3"/>',
    campana: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0M12 5V3"/>',
    taza: '<path d="M5 9.5h11V15a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3.5c-.8 1 .8 2 0 3.2M12.5 3.5c-.8 1 .8 2 0 3.2"/>',
    vela: '<path d="M9 11h6v10H9zM12 11V8.5M12 3c1.6 1.7 1.6 3.6 0 4.6-1.6-1-1.6-2.9 0-4.6z"/>',
    carta: '<path d="M3 6h18v12H3zM3 6l9 7 9-7"/>',
    billete: '<path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM15 7v2M15 11v2M15 15v2"/>',
    plato: '<path d="M7 3v6.5a2 2 0 0 0 2 2V21M11 3v6.5a2 2 0 0 1-2 2M9 3v5M16.5 21V3C18.5 4 19.5 7 19.5 11h-3"/>',
    onigiri: '<path d="M12 4c-2 0-8 9-8 12.5C4 19 6 20 12 20s8-1 8-3.5C20 13 14 4 12 4z"/><path d="M9 14.5h6V20H9z"/>',
    sushi: '<ellipse cx="12" cy="8" rx="7" ry="3"/><path d="M5 8v8c0 1.7 3.1 3 7 3s7-1.3 7-3V8"/><ellipse cx="12" cy="8" rx="3" ry="1.2"/>',
    dango: '<path d="M7 21l10-18"/><circle cx="9.6" cy="16.2" r="2.7"/><circle cx="12" cy="12" r="2.7"/><circle cx="14.4" cy="7.8" r="2.7"/>',
    concha: '<path d="M12 20L4.5 12.5a7.5 7.5 0 0 1 15 0z"/><path d="M12 20l-4.2-9.5M12 20V8.5M12 20l4.2-9.5"/>',
    lazo: '<path d="M12 12L5 7.5v9zM12 12l7-4.5v9z"/><circle cx="12" cy="12" r="1.8"/>',
    trebol: '<circle cx="9.5" cy="9.5" r="2.7"/><circle cx="14.5" cy="9.5" r="2.7"/><circle cx="9.5" cy="14.5" r="2.7"/><circle cx="14.5" cy="14.5" r="2.7"/><path d="M14.5 16.5c1.8 1.6 2.5 3.4 2.5 5"/>',
    capibara: '<path d="M4 15.5c0-4 3-7 8-7h3c3 0 5 2 5 5v1.5c0 2.2-2 4-5 4H8c-2.2 0-4-1.6-4-3.5z"/><circle cx="16.5" cy="12" r=".7"/><path d="M8 19v2M15 19v2M14 8.5l.8-1.8"/><circle cx="12" cy="5.5" r="1.8"/>',
  };
  const ORN_ORDER = ['estrella', 'copo', 'onigiri', 'arbol', 'concha', 'campana', 'corazon', 'lazo', 'regalo', 'sushi', 'luna', 'dango'];
  const svg = (name, vb = '0 0 24 24') => `<svg viewBox="${vb}" aria-hidden="true">${ICONS[name] || ICONS.estrella}</svg>`;
  const LOCK_SVG = '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  const CLOCK_SVG = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>';
  const TREE_SVG = '<svg viewBox="0 0 60 70"><path d="M30 2l14 18h-8l12 16h-8l12 18H8l12-18h-8l12-16h-8z"/><rect x="26" y="54" width="8" height="10" rx="1" fill="#C8A26A" stroke="none"/></svg>';

  /* ---------- Layout ---------- */

  // Fixed shuffled order so the grid feels like a real advent calendar
  const ORDER = [7, 19, 2, 24, 11, 4, 15, 22, 9, 1, 17, 13, 5, 21, 8, 3, 18, 12, 23, 6, 14, 20, 10, 16];
  const SHAPES = { 24: 'big', 12: 'big', 3: 'wide', 15: 'wide', 20: 'wide', 6: 'tall', 18: 'tall', 9: 'tall' };
  const PALETTE = [
    ['#F2D4CC', '#E2B3A8'], // blush
    ['#D3E2D0', '#AFC8AA'], // sage
    ['#D6E2EF', '#B0C6DF'], // powder blue
    ['#F3E6C4', '#E2CD99'], // butter
    ['#E2DAEE', '#C4B6DD'], // lilac
    ['#F6DCE3', '#E6B9C6'], // pink
    ['#E4ECE6', '#C3D3C7'], // mint grey
  ];

  /* ---------- Storage ---------- */

  const store = {
    load() { try { return new Set(JSON.parse(localStorage.getItem(STORE_KEY)) || []); } catch (_) { return new Set(); } },
    save(set) { try { localStorage.setItem(STORE_KEY, JSON.stringify([...set])); } catch (_) {} },
  };
  let opened = new Set();

  /* ---------- Day content (encoded at build time) ---------- */

  const dayCache = {};
  function getDay(day) {
    if (dayCache[day]) return dayCache[day];
    const raw = C.dias[day];
    let d = { titulo: `Día ${day}` };
    if (raw && typeof raw === 'object') d = raw;
    else if (raw) {
      try {
        const key = new TextEncoder().encode(C.sal + ':' + day);
        const bytes = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0));
        for (let i = 0; i < bytes.length; i++) bytes[i] ^= key[i % key.length];
        d = JSON.parse(new TextDecoder().decode(bytes));
      } catch (_) {}
    }
    return (dayCache[day] = d);
  }

  /* ---------- Time (server-synced, Madrid) ---------- */

  let offset = 0;
  async function syncTime() {
    if (location.protocol === 'file:') return;
    try {
      const t0 = Date.now();
      const res = await fetch(location.pathname + '?t=' + t0, { method: 'HEAD', cache: 'no-store' });
      const t1 = Date.now();
      const ms = Date.parse(res.headers.get('date') || '');
      // a missing or odd header must never break the calendar: keep the phone's clock then
      if (Number.isFinite(ms) && t1 - t0 < 15000) offset = ms + 500 - (t0 + t1) / 2;
    } catch (_) {}
    if (!Number.isFinite(offset)) offset = 0;
  }
  const now = () => {
    const t = Date.now() + offset;
    return new Date(Number.isFinite(t) ? t : Date.now());
  };
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23',
  });
  function madrid() {
    const o = {};
    for (const p of fmt.formatToParts(now())) if (p.type !== 'literal') o[p.type] = +p.value;
    return o;
  }
  function unlockedDay() {
    if (PREVIEW) return SIM_DAY ?? TOTAL;
    const p = madrid();
    if (p.year > C.year) return TOTAL;
    let day = p.year === C.year && p.month === 12 ? Math.min(p.day, TOTAL) : 0;
    // "abiertosYa": doors handed out early, open from the moment it's published
    if (p.year === C.year && C.abiertosYa) day = Math.max(day, Math.min(TOTAL, +C.abiertosYa || 0));
    return day;
  }
  function daysToStart() {
    const p = madrid();
    return Math.round((Date.UTC(C.year, 11, 1) - Date.UTC(p.year, p.month - 1, p.day)) / 864e5);
  }
  function secsToMidnight() {
    if (PREVIEW) return 0;
    const p = madrid();
    return 86400 - (p.hour * 3600 + p.minute * 60 + p.second);
  }

  /* ---------- Snow ---------- */

  function initSnow() {
    const cv = $('#snow');
    const ctx = cv.getContext('2d');
    const bg = $('#bg');
    let w, h, dpr, flakes = [], px = 0, tx = 0, ty = 0, py = 0;
    let visible = true, gameOn = false, sheetOn = false, raf = 0, last = 0;
    let shoot = null, nextShoot = 4 + Math.random() * 6, bubblesUntil = 0, lastBx = 0, lastBy = 0;

    // one soft flake sprite, drawn scaled: much cheaper than arcs every frame
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 32;
    const sg = sprite.getContext('2d');
    const grad = sg.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(.45, 'rgba(255,255,255,.9)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    sg.fillStyle = grad;
    sg.fillRect(0, 0, 32, 32);

    function resize() {
      dpr = 1;
      w = innerWidth; h = innerHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(w < 640 ? 55 : 95, (w * h) / 9000));
      flakes = Array.from({ length: n }, () => makeFlake(true));
    }
    function makeFlake(anywhere) {
      const z = Math.random();
      return {
        x: Math.random() * w, y: anywhere ? Math.random() * h : -10,
        s: 3 + z * 7, z, vy: 18 + z * 55, phase: Math.random() * 6.28, sway: .3 + Math.random() * .8,
      };
    }
    function frame(now) {
      const dt = Math.min(.05, (now - (last || now)) / 1000);
      last = now;
      px += (tx - px) * Math.min(1, dt * 3);
      py += (ty - py) * Math.min(1, dt * 3);
      const bx = Math.round(px * -240) / 10, by = Math.round(py * -160) / 10;
      if (bx !== lastBx || by !== lastBy) { lastBx = bx; lastBy = by; bg.style.transform = `translate3d(${bx}px, ${by}px, 0)`; }
      ctx.clearRect(0, 0, w, h);
      const bub = now < bubblesUntil;
      if (bub) { ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.2; }
      for (const f of flakes) {
        // under the sea the snow turns into bubbles that rise
        f.y += (bub ? -f.vy * 1.4 : f.vy) * dt;
        f.x += Math.sin(now / 1600 + f.phase) * f.sway * 20 * dt;
        if (f.y > h + 10) Object.assign(f, makeFlake(false));
        if (f.y < -20) { Object.assign(f, makeFlake(false)); f.y = h + 10; }
        const x = ((f.x + px * f.z * 40) % (w + 20) + w + 20) % (w + 20) - 10;
        ctx.globalAlpha = .5 + f.z * .5;
        if (bub) {
          ctx.beginPath(); ctx.arc(x, f.y, f.s * .9, 0, 6.283); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(x - f.s * .3, f.y - f.s * .3, f.s * .18, 0, 6.283); ctx.fill();
        } else ctx.drawImage(sprite, x - f.s / 2, f.y - f.s / 2, f.s, f.s);
      }
      // the odd shooting star
      nextShoot -= dt;
      if (!shoot && nextShoot <= 0) {
        shoot = { x: w * (.2 + Math.random() * .7), y: h * Math.random() * .3, life: 0, trio: Math.random() < .35 };
        nextShoot = 9 + Math.random() * 10;
      }
      if (shoot) {
        shoot.life += dt / .9;
        const p = shoot.life, len = 90;
        const hx = shoot.x - p * 260, hy = shoot.y + p * 130;
        ctx.globalAlpha = Math.sin(Math.min(1, p) * Math.PI);
        ctx.lineCap = 'round';
        // sometimes three trails: pink, blue and green
        const trails = shoot.trio ? [['242,150,190', -5], ['130,180,235', 0], ['140,205,140', 5]] : [['255,255,255', 0]];
        for (const [rgb, off] of trails) {
          const ox = off * .45, oy = off;
          const g = ctx.createLinearGradient(hx + ox, hy + oy, hx + ox + len * 1.3, hy + oy - len * .65);
          g.addColorStop(0, `rgba(${rgb},.95)`);
          g.addColorStop(1, `rgba(${rgb},0)`);
          ctx.strokeStyle = g;
          ctx.lineWidth = shoot.trio ? 3 : 2;
          ctx.beginPath(); ctx.moveTo(hx + ox, hy + oy); ctx.lineTo(hx + ox + len * (shoot.trio ? 1.3 : 1), hy + oy - len * (shoot.trio ? .65 : .5)); ctx.stroke();
        }
        if (p >= 1) shoot = null;
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }
    function sync() {
      const should = visible && !gameOn && !sheetOn && !REDUCED;
      if (should && !raf) { last = 0; raf = requestAnimationFrame(frame); }
      if (!should && raf) { cancelAnimationFrame(raf); raf = 0; }
    }
    addEventListener('resize', resize);
    addEventListener('pointermove', (e) => { tx = e.clientX / w - .5; ty = e.clientY / h - .5; }, { passive: true });
    addEventListener('deviceorientation', (e) => {
      if (e.gamma != null) tx = Math.max(-1, Math.min(1, e.gamma / 40)) * .5;
      if (e.beta != null) ty = Math.max(-1, Math.min(1, (e.beta - 45) / 40)) * .5;
    }, { passive: true });
    document.addEventListener('visibilitychange', () => { visible = !document.hidden; sync(); });
    document.addEventListener('adv:game', (e) => { gameOn = e.detail; sync(); });
    document.addEventListener('adv:sheet', (e) => { sheetOn = e.detail; sync(); });
    window.ADV_BUBBLES = (secs) => { bubblesUntil = performance.now() + secs * 1000; };
    resize();
    sync();
  }

  /* ---------- Confetti & sparkles ---------- */

  const fx = (() => {
    const cv = $('#confetti');
    const ctx = cv.getContext('2d');
    const colors = ['#E2B3A8', '#AFC8AA', '#B0C6DF', '#E2CD99', '#C4B6DD', '#C8A26A', '#ffffff'];
    let parts = [], raf = 0, last = 0, dpr = 1;
    const MAX = 420;

    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function star(r) {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 ? r * .35 : r;
        const a = i * Math.PI / 4;
        ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
    }
    // time-based so it runs at the same speed on 60 Hz and 120 Hz screens
    function tick(now) {
      const k = Math.min(3, (now - (last || now)) / 16.67);
      last = now;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      parts = parts.filter((p) => p.life > 0);
      if (parts.length > MAX) parts.splice(0, parts.length - MAX);
      for (const p of parts) {
        if (p.spark) { p.vx *= Math.pow(.9, k); p.vy *= Math.pow(.9, k); }
        else { p.vy += .18 * k; p.vx *= Math.pow(.985, k); p.vy *= Math.pow(.985, k); }
        p.x += p.vx * k; p.y += p.vy * k; p.rot += p.vr * k; p.life -= k;
        ctx.globalAlpha = Math.min(1, p.life / (p.spark ? 14 : 40));
        const cos = Math.cos(p.rot), sin = Math.sin(p.rot);
        ctx.setTransform(dpr * cos, dpr * sin, -dpr * sin, dpr * cos, dpr * p.x, dpr * p.y);
        ctx.fillStyle = p.c;
        if (p.spark) star(p.s * Math.min(1, p.life / 20));
        else if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.s / 2, 0, 6.283); ctx.fill(); }
        else ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2 * Math.abs(Math.cos(p.rot * 2)) + 1);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = 1;
      if (parts.length) raf = requestAnimationFrame(tick);
      else { raf = 0; last = 0; }
    }
    const run = () => { if (!raf) raf = requestAnimationFrame(tick); };
    addEventListener('resize', size);
    size();

    return {
      confetti(x = innerWidth / 2, y = innerHeight / 2, n = 90, pal = colors, round = .3) {
        if (REDUCED) return;
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2;
          const v = 4 + Math.random() * 9;
          parts.push({
            x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 6,
            s: 6 + Math.random() * 7, rot: Math.random() * 6, vr: (Math.random() - .5) * .3,
            c: pal[(Math.random() * pal.length) | 0], round: Math.random() < round,
            life: 90 + Math.random() * 60,
          });
        }
        run();
      },
      sparkle(x, y, n = 7) {
        if (REDUCED) return;
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2;
          const v = 1.5 + Math.random() * 3.5;
          parts.push({
            x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, spark: true,
            s: 3 + Math.random() * 4, rot: Math.random() * 3, vr: (Math.random() - .5) * .2,
            c: Math.random() < .5 ? '#ffffff' : colors[(Math.random() * 6) | 0],
            life: 26 + Math.random() * 16,
          });
        }
        run();
      },
    };
  })();
  const confetti = fx.confetti;
  window.ADV_FX = fx;

  /* ---------- Toast ---------- */

  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  /* ---------- Grid ---------- */

  const grid = $('#grid');
  const doors = {};

  function buildGrid() {
    grid.innerHTML = ORDER.map((day, i) => {
      const [c, c2] = PALETTE[(day * 5 + i) % PALETTE.length];
      return `<button class="door intro locked ${SHAPES[day] || ''}" data-day="${day}" style="--c:${c};--c2:${c2};--i:${i}" aria-label="Día ${day}">
        <span class="door-inside"></span>
        <span class="door-front">
          <span class="num">${day}</span>
          <span class="orn">${svg(ORN_ORDER[day % ORN_ORDER.length])}</span>
          <span class="lock">${LOCK_SVG}</span>
        </span>
      </button>`;
    }).join('');
    grid.querySelectorAll('.door').forEach((el) => { doors[el.dataset.day] = el; });
    grid.addEventListener('click', onDoorClick);
    // the entrance animation runs once; dropping the class keeps later animations from replaying it
    grid.addEventListener('animationend', (e) => {
      if (e.animationName === 'doorIn') e.target.classList.remove('intro');
    });
    initTilt();
  }

  // 3D tilt that follows the cursor (mouse/trackpad only)
  function initTilt() {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches || REDUCED) return;
    let active = null, raf = 0, ev = null;
    const release = (el) => {
      el.style.removeProperty('--rx'); el.style.removeProperty('--ry');
      clearTimeout(el._untilt);
      el._untilt = setTimeout(() => el.classList.remove('tilt'), 500);
    };
    // pointermove can fire faster than the screen refreshes; apply once per frame
    function apply() {
      raf = 0;
      const e = ev, el = e.target.closest && e.target.closest('.door');
      if (active && active !== el) release(active);
      active = el;
      if (!el) return;
      clearTimeout(el._untilt);
      el.classList.add('tilt');
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5;
      const y = (e.clientY - r.top) / r.height - .5;
      el.style.setProperty('--rx', `${(-y * 10).toFixed(1)}deg`);
      el.style.setProperty('--ry', `${(x * 12).toFixed(1)}deg`);
      el.style.setProperty('--mx', `${Math.round((x + .5) * 100)}%`);
      el.style.setProperty('--my', `${Math.round((y + .5) * 100)}%`);
    }
    grid.addEventListener('pointermove', (e) => { ev = e; if (!raf) raf = requestAnimationFrame(apply); });
    grid.addEventListener('pointerleave', () => { if (active) { release(active); active = null; } });
  }

  let unlocked = 0;
  let booted = false;

  // Only unlocked days ever get their content into the page
  function fillInside(day) {
    const inside = $('.door-inside', doors[day]);
    if (inside.childElementCount || day > unlocked) return;
    const d = getDay(day);
    inside.innerHTML = `<span class="inside-icon">${svg(d.icono)}</span><span class="inside-title">${esc(d.titulo)}</span>`;
  }

  function refreshDoors() {
    unlocked = unlockedDay();
    for (let day = 1; day <= TOTAL; day++) {
      const el = doors[day];
      if (opened.has(day)) fillInside(day);
      if (opened.has(day) && !el.classList.contains('opened') && booted) {
        el.classList.add('just-opened');
        setTimeout(() => el.classList.remove('just-opened'), 900);
      }
      el.classList.toggle('locked', day > unlocked);
      el.classList.toggle('opened', opened.has(day));
      el.classList.toggle('today', day === unlocked && !opened.has(day) && !PREVIEW);
      el.setAttribute('aria-label', `Día ${day}${day > unlocked ? ', bloqueado' : opened.has(day) ? ', abierto' : ''}`);
    }
    renderProgress();
  }

  function renderProgress() {
    const el = $('#progress');
    if (!el.children.length) el.innerHTML = '<i></i>'.repeat(TOTAL);
    [...el.children].forEach((dot, i) => {
      const day = i + 1;
      dot.className = opened.has(day) ? 'done' : day <= unlocked ? 'ready' : '';
    });
    el.setAttribute('aria-label', `${opened.size} de ${TOTAL} puertas abiertas`);
  }

  const DENIED = [
    (n) => n === 1 ? 'Esta se abre mañana' : `Faltan ${n} días para esta`,
    () => 'Todavía no, paciencia',
    () => 'Esta puerta aún está dormida',
    () => 'Nada de trampas',
  ];
  let deniedCount = 0;

  function onDoorClick(e) {
    const el = e.target.closest('.door');
    if (!el) return;
    const day = +el.dataset.day;

    if (day > unlocked) {
      el.classList.remove('shake', 'denied');
      void el.offsetWidth;
      el.classList.add('shake', 'denied');
      setTimeout(() => el.classList.remove('shake', 'denied'), 900);
      vibrate([20, 40, 20]);
      const n = Math.max(1, daysToStart() + day - 1);
      toast(DENIED[deniedCount++ % DENIED.length](n));
      return;
    }
    openDay(day, el);
  }

  /* ---------- Sheet ---------- */

  const sheet = $('#sheet');
  const body = $('#sheet-body');
  let currentDay = null;
  let cleanup = null;

  // While a sheet is open the page behind it is dimmed: freeze the snow and the
  // page's looping animations so the challenge gets the whole frame budget
  function setSheetOpen(on) {
    document.body.classList.toggle('sheet-open', on);
    document.dispatchEvent(new CustomEvent('adv:sheet', { detail: on }));
  }

  function showSheet(html) {
    body.innerHTML = html;
    sheet.hidden = false;
    $('.sheet-card', sheet).scrollTop = 0;
    document.body.style.overflow = 'hidden';
    setSheetOpen(true);
    requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.add('show')));
  }
  window.ADV_SHOW = (html) => { currentDay = null; showSheet(`<div class="fade-in">${html}</div>`); };
  function swapSheet(html) {
    body.innerHTML = html;
    $('.sheet-card', sheet).scrollTop = 0;
  }
  async function closeSheet() {
    if (sheet.hidden) return;
    if (cleanup) { cleanup(); cleanup = null; }
    sheet.classList.remove('show');
    document.body.style.overflow = '';
    setSheetOpen(false);
    const day = currentDay;
    currentDay = null;
    await wait(450);
    sheet.hidden = true;
    body.innerHTML = '';
    card.style.transform = '';
    if (day && opened.has(day)) {
      const el = doors[day];
      if (!el.classList.contains('opened')) {
        el.classList.add('opening');
        await wait(800);
        el.classList.remove('opening');
      }
      refreshDoors();
    }
  }
  sheet.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeSheet(); });

  // Swipe the card down to close it (touch only, and not while scratching/holding/shaking)
  const card = $('.sheet-card', sheet);
  (() => {
    let startY = null, dy = 0, startT = 0;
    card.addEventListener('touchstart', (e) => {
      if (card.scrollTop > 0 || e.target.closest('canvas, .carta, .balloon-wrap, .capi-day, .hold-btn, .globe, .quiz-opts, .cookie, .bow-box, .lights, .candle-wrap, .flakes, .stars, .bento, .snowman, .sock-wrap, .clovers, .bubbles, .lock-wrap, .wheel-wrap')) return;
      startY = e.touches[0].clientY; dy = 0; startT = Date.now();
    }, { passive: true });
    card.addEventListener('touchmove', (e) => {
      if (startY == null) return;
      dy = Math.max(0, e.touches[0].clientY - startY);
      card.style.transition = 'none';
      card.style.transform = `translateY(${dy}px)`;
    }, { passive: true });
    card.addEventListener('touchend', () => {
      if (startY == null) return;
      startY = null;
      card.style.transition = '';
      const fast = dy > 40 && Date.now() - startT < 250;
      if (dy > 120 || fast) { card.style.transform = 'translateY(110%)'; closeSheet(); }
      else card.style.transform = '';
    });
  })();
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });

  function revealHTML(day, d) {
    return `<div class="reveal">
      <p class="reveal-date">${day} de diciembre</p>
      <h2 class="reveal-title">${esc(d.titulo)}</h2>
      ${d.foto ? `<figure class="reveal-photo"><img src="${esc(d.foto)}" alt=""></figure>` : ''}
      ${d.texto ? `<p class="reveal-text">${esc(d.texto)}</p>` : ''}
      ${d.plan ? `<div class="reveal-plan">${CLOCK_SVG}<span>${esc(d.plan)}</span></div>` : ''}
      ${d.nota ? `<p class="reveal-note">${esc(d.nota)}</p>` : ''}
      ${d.vale ? `<div class="vale-ticket"><span class="vale-label">Vale</span><strong>${esc(d.vale.titulo)}</strong>${d.vale.texto ? `<span>${esc(d.vale.texto)}</span>` : ''}<em>Guardado en tu cartera de vales</em></div>` : ''}
    </div>`;
  }

  function markOpened(day) {
    if (opened.has(day)) return;
    opened.add(day);
    store.save(opened);
    renderProgress();
    const dot = $('#progress').children[day - 1];
    dot.classList.add('pop');
    setTimeout(() => dot.classList.remove('pop'), 400);
    updateStatus();
    document.dispatchEvent(new CustomEvent('adv:opened', { detail: day }));
  }

  function celebrate() {
    vibrate([30, 50, 60]);
    const card = $('.sheet-card').getBoundingClientRect();
    confetti(card.left + card.width / 2, card.top + 80, 110);
  }

  async function revealNow(day, d, fresh) {
    swapSheet(`<div class="fade-in">${revealHTML(day, d)}</div>`);
    if (fresh) { markOpened(day); celebrate(); }
  }

  async function openDay(day, el) {
    const d = getDay(day);
    currentDay = day;
    fillInside(day);

    if (opened.has(day)) {
      showSheet(`<div class="fade-in">${revealHTML(day, d)}</div>`);
      return;
    }

    const head = (title, sub) => `<p class="ch-label">Día ${day}</p><h2 class="ch-title">${title}</h2>${sub ? `<p class="ch-sub">${sub}</p>` : ''}`;

    switch (d.tipo) {
      case 'rasca': {
        showSheet(`<div class="fade-in">${head('Rasca para descubrirlo', 'Con el dedo o el ratón')}
          <div class="scratch">${revealHTML(day, d)}<canvas></canvas></div></div>`);
        await wait(80);
        cleanup = initScratch($('.scratch canvas', body), () => { markOpened(day); celebrate(); });
        break;
      }
      case 'regalo': {
        showSheet(`<div class="fade-in">${head('Hay un regalo para ti', 'Mantén pulsado para desenvolverlo')}
          <div class="gift"><div class="gift-box"></div><div class="gift-lid"></div></div>
          <button class="hold-btn" type="button"><svg viewBox="0 0 106 106"><circle cx="53" cy="53" r="49" stroke-dasharray="308" stroke-dashoffset="308"/></svg><span>Mantén</span></button></div>`);
        cleanup = initHold(async () => {
          $('.gift', body).classList.add('popped');
          vibrate(40);
          await wait(650);
          revealNow(day, d, true);
        });
        break;
      }
      case 'bola': {
        const flakes = Array.from({ length: 26 }, () =>
          `<i style="--x:${12 + Math.random() * 76}%;--y:${80 + Math.random() * 9}%;--s:${3 + Math.random() * 3.5}px;--sx:${(Math.random() - .5) * 70}px;--d:${1.6 + Math.random() * 1.4}s;--dl:${Math.random() * .2}s"></i>`).join('');
        showSheet(`<div class="fade-in">${head('Agita la bola de nieve', 'Mueve el móvil o toca la bola')}
          <button class="globe" type="button" aria-label="Agitar"><span class="globe-glass"><span class="globe-tree">${TREE_SVG}</span>${flakes}</span><span class="globe-base"></span></button>
          <div class="shake-count">${'<i></i>'.repeat(5)}</div></div>`);
        cleanup = initGlobe(() => revealNow(day, d, true));
        break;
      }
      case 'pregunta': {
        const q = d.pregunta || { texto: '', opciones: ['Abrir'], correcta: 0 };
        showSheet(`<div class="fade-in">${head('Primero, una pregunta')}
          <p class="quiz-q">${esc(q.texto)}</p>
          <div class="quiz-opts">${q.opciones.map((o, i) => `<button type="button" data-i="${i}">${esc(o)}</button>`).join('')}</div></div>`);
        const opts = $('.quiz-opts', body);
        opts.addEventListener('click', async (e) => {
          const b = e.target.closest('button');
          if (!b) return;
          if (+b.dataset.i === q.correcta) {
            b.classList.add('right');
            vibrate(30);
            await wait(550);
            revealNow(day, d, true);
          } else {
            b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong');
            vibrate([20, 40, 20]);
            toast(q.fallo || 'Casi… prueba otra vez');
          }
        });
        break;
      }
      case 'galleta': {
        showSheet(`<div class="fade-in">${head('Una galleta de la suerte', 'Tócala hasta que se rompa')}
          <button class="cookie" type="button" aria-label="Romper la galleta">
            <span class="cookie-paper">algo bonito te espera</span>
            <span class="cookie-half l"></span><span class="cookie-half r"></span>
            <svg class="cookie-crack" viewBox="0 0 160 160"><path d="M80 0L80 14L72 40L86 62L74 86L88 110L78 146L80 160"/></svg>
          </button>
          <div class="shake-count">${'<i></i>'.repeat(3)}</div></div>`);
        cleanup = initCookie(() => revealNow(day, d, true));
        break;
      }
      case 'lazo': {
        showSheet(`<div class="fade-in">${head('Deshaz el lazo', 'Tira de la cinta hacia abajo')}
          <div class="bow-box">
            <div class="bb-box"></div><div class="bb-lid"></div>
            <div class="bb-tail"><button class="ribbon-knob" type="button" aria-label="Tirar del lazo"></button></div>
            <div class="bb-bow"><i></i><i></i><b></b></div>
          </div></div>`);
        cleanup = initRibbon(() => revealNow(day, d, true));
        break;
      }
      case 'luces': {
        showSheet(`<div class="fade-in">${head('Enciende las luces', 'Toca cada bombilla')}
          <div class="lights"></div></div>`);
        cleanup = initLights(() => revealNow(day, d, true));
        break;
      }
      case 'vela': {
        const mic = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
        showSheet(`<div class="fade-in">${head('Sopla la vela', 'Pasa el dedo por encima de la llama')}
          <div class="candle-wrap" role="button" aria-label="Soplar la vela">
            <div class="candle-glow"></div>
            <div class="flame-holder"><div class="flame"></div></div>
            <div class="wick"></div><div class="candle"></div>
            <div class="smoke"><i style="--dx:-14px"></i><i style="--dx:10px"></i><i style="--dx:-4px"></i></div>
          </div>
          <div class="shake-count">${'<i></i>'.repeat(3)}</div>
          ${mic ? '<button class="mic-btn" type="button">o sopla de verdad al micro</button>' : ''}</div>`);
        cleanup = initCandle(() => revealNow(day, d, true));
        break;
      }
      case 'copos': {
        showSheet(`<div class="fade-in">${head('Atrapa los copos', 'Toca seis copos antes de que caigan')}
          <div class="flakes"></div>
          <div class="shake-count">${'<i></i>'.repeat(6)}</div></div>`);
        cleanup = initFlakes(() => revealNow(day, d, true));
        break;
      }
      case 'estrellas': {
        showSheet(`<div class="fade-in">${head('Une las estrellas', 'Toca la que brilla, una detrás de otra')}
          <div class="stars"></div></div>`);
        cleanup = initStars(() => revealNow(day, d, true));
        break;
      }
      case 'bento': {
        showSheet(`<div class="fade-in">${head('Tu bento del día', 'Desliza la tapa hacia un lado')}
          <div class="bento">
            <div class="bento-box">
              <div class="bento-cell big"><span class="onigiri"></span><span class="onigiri two"></span></div>
              <div class="bento-cell"><span class="tamago"></span><span class="tamago"></span></div>
              <div class="bento-cell"><span class="maki"></span><span class="maki"></span><span class="maki"></span></div>
            </div>
            <div class="bento-lid"><span class="bento-band"></span></div>
          </div></div>`);
        cleanup = initBento(() => revealNow(day, d, true));
        break;
      }
      case 'muneco': {
        showSheet(`<div class="fade-in">${head('Haz un muñeco de nieve', 'Toca la nieve para ir montándolo')}
          <button class="snowman" type="button" aria-label="Montar el muñeco">
            <span class="sm-ground"></span>
            <span class="sm-ball b1"></span><span class="sm-ball b2"><i></i><i></i></span><span class="sm-ball b3"><i></i><i></i><b></b></span>
            <span class="sm-scarf"></span><span class="sm-hat"></span>
          </button>
          <div class="shake-count">${'<i></i>'.repeat(4)}</div></div>`);
        cleanup = initSnowman(() => revealNow(day, d, true));
        break;
      }
      case 'sobre': {
        showSheet(`<div class="fade-in">${head('Te ha llegado una carta', 'Rompe el sello con dos toques')}
          <button class="carta" type="button" aria-label="Abrir la carta">
            <span class="carta-back"></span><span class="carta-letter">para ti</span><span class="carta-front"></span>
            <span class="carta-flap"></span><span class="carta-seal">${svg('corazon')}</span>
          </button>
          <div class="shake-count">${'<i></i>'.repeat(2)}</div></div>`);
        const env = $('.carta', body);
        cleanup = tapSteps(env, 2, (k) => {
          env.classList.add('s' + k);
          vibrate(k < 2 ? 20 : [20, 40, 40]);
          const r = $('.carta-seal', env).getBoundingClientRect();
          fx.sparkle(r.left + r.width / 2, r.top + r.height / 2, 6);
        }, () => revealNow(day, d, true), 1600);
        break;
      }
      case 'calcetin': {
        showSheet(`<div class="fade-in">${head('El calcetín de Navidad', 'Balancéalo de lado a lado')}
          <div class="sock-wrap"><span class="sock-nail"></span>
            <div class="sock"><span class="sock-string"></span><span class="sock-gift">${svg('regalo')}</span>
              <svg class="sock-svg" viewBox="0 0 100 140"><path d="M30 22h44v60c0 24-12 42-36 48-15 4-29-2-31-14s9-19 23-23V22z" fill="#D99A90"/><path d="M33 112c-6 2-10 6-9 11" stroke="#F2D4CC" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M42 56h22M42 70h22" stroke="#F2D4CC" stroke-width="5" stroke-linecap="round"/><rect x="24" y="8" width="56" height="22" rx="9" fill="#fff" stroke="#EADFD3" stroke-width="2"/></svg>
            </div>
          </div>
          <div class="shake-count">${'<i></i>'.repeat(4)}</div></div>`);
        cleanup = initSock(() => revealNow(day, d, true));
        break;
      }
      case 'globo': {
        showSheet(`<div class="fade-in">${head('Infla el globo', 'Toca hasta que explote')}
          <button class="balloon-wrap" type="button" aria-label="Inflar el globo"><span class="balloon"></span><span class="balloon-string"></span></button>
          <div class="shake-count">${'<i></i>'.repeat(7)}</div></div>`);
        const wrap = $('.balloon-wrap', body);
        const bal = $('.balloon', wrap);
        cleanup = tapSteps(wrap, 7, (k) => {
          wrap.style.setProperty('--s', (1 + k * .12).toFixed(2));
          bal.classList.remove('puff'); void bal.offsetWidth; bal.classList.add('puff');
          vibrate(10 + k * 4);
          if (k === 7) {
            const r = bal.getBoundingClientRect();
            wrap.classList.add('popped');
            vibrate([40, 30, 60]);
            confetti(r.left + r.width / 2, r.top + r.height / 2, 90);
          }
        }, () => revealNow(day, d, true), 900, 220);
        break;
      }
      case 'trebol': {
        showSheet(`<div class="fade-in">${head('El trébol del duende', 'Solo uno tiene cuatro hojas')}
          <div class="clovers"></div></div>`);
        cleanup = initClovers(() => revealNow(day, d, true));
        break;
      }
      case 'burbujas': {
        showSheet(`<div class="fade-in">${head('Bajo el mar', 'Explota todas las burbujas')}
          <div class="bubbles"></div></div>`);
        cleanup = initBubbles(() => revealNow(day, d, true));
        break;
      }
      case 'llave': {
        showSheet(`<div class="fade-in">${head('Un candado cerrado', 'Arrastra la llave hasta la cerradura')}
          <div class="lock-wrap">
            <div class="padlock"><span class="shackle"></span><span class="lock-body"><i class="keyhole"></i></span></div>
            <div class="key"><svg viewBox="0 0 40 96"><circle cx="20" cy="76" r="15" fill="none" stroke="#C8A26A" stroke-width="7"/><path d="M20 61V6M20 14h9M20 26h7" stroke="#C8A26A" stroke-width="7" stroke-linecap="round"/></svg></div>
          </div></div>`);
        cleanup = initKey(() => revealNow(day, d, true));
        break;
      }
      case 'capi': {
        showSheet(`<div class="fade-in">${head('Capi se ha dormido', 'Despiértala con unos toquecitos')}
          <button class="capi-day sleeping" type="button" aria-label="Despertar a Capi">
            <span class="capi-say">¡Ay! Me dormí guardándote esto</span>
            <span class="zzz"><i>z</i><i>z</i><i>Z</i></span>
            ${window.ADV_CAPI_SVG || ''}
          </button>
          <div class="shake-count">${'<i></i>'.repeat(3)}</div></div>`);
        const capi = $('.capi-day', body);
        cleanup = tapSteps(capi, 3, (k) => {
          capi.classList.remove('nudge'); void capi.offsetWidth; capi.classList.add('nudge');
          vibrate(15);
          if (k === 3) {
            capi.classList.remove('sleeping');
            capi.classList.add('awake');
            vibrate([20, 40, 40]);
            const r = capi.getBoundingClientRect();
            fx.sparkle(r.left + r.width / 2, r.top + r.height / 2, 12);
          }
        }, () => revealNow(day, d, true), 2000, 380);
        break;
      }
      case 'ruleta': {
        const IC = ['regalo', 'estrella', 'corazon', 'copo', 'taza', 'campana', 'luna', 'arbol'];
        showSheet(`<div class="fade-in">${head('La ruleta de la suerte', 'Gírala, a ver qué te toca')}
          <div class="wheel-wrap"><span class="wheel-pin"></span>
            <div class="wheel">${IC.map((n, i) => `<span class="wheel-ic${i ? '' : ' win'}" style="--a:${i * 45}deg">${svg(n)}</span>`).join('')}</div>
            <button class="wheel-btn" type="button">Girar</button>
          </div></div>`);
        cleanup = initWheel(() => revealNow(day, d, true));
        break;
      }
      default: {
        el.classList.add('opening');
        vibrate(25);
        await wait(REDUCED ? 0 : 650);
        el.classList.remove('opening');
        markOpened(day);
        el.classList.add('opened');
        showSheet(`<div class="fade-in">${revealHTML(day, d)}</div>`);
        await wait(250);
        celebrate();
      }
    }
  }

  /* ---------- Interactions ---------- */

  function initScratch(cv, done) {
    const rect = cv.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = rect.width * dpr; cv.height = rect.height * dpr;
    const ctx = cv.getContext('2d');
    ctx.scale(dpr, dpr);

    // pastel foil with sparkles
    const g = ctx.createLinearGradient(0, 0, rect.width, rect.height);
    g.addColorStop(0, '#E2DAEE'); g.addColorStop(.5, '#F2D4CC'); g.addColorStop(1, '#D6E2EF');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, rect.width, rect.height);
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (let i = 0; i < 70; i++) {
      ctx.beginPath();
      ctx.arc(Math.random() * rect.width, Math.random() * rect.height, Math.random() * 1.8 + .4, 0, 6.283);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(61,56,72,.55)';
    ctx.font = '600 30px Caveat, cursive';
    ctx.textAlign = 'center';
    ctx.fillText('rasca aquí', rect.width / 2, rect.height / 2 + 10);

    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 46;

    let drawing = false, last = null, moves = 0, finished = false;
    let box = cv.getBoundingClientRect();
    const pos = (e) => ({ x: e.clientX - box.left, y: e.clientY - box.top });

    // which parts are scratched, tracked on a coarse grid (reading the canvas
    // back with getImageData stalls the GPU on phones)
    const COLS = 24, ROWS = Math.max(8, Math.round(COLS * rect.height / rect.width));
    const cw = rect.width / COLS, chh = rect.height / ROWS, R = 23;
    const hit = new Uint8Array(COLS * ROWS);
    let hits = 0;
    function mark(x, y) {
      const c0 = Math.max(0, Math.floor((x - R) / cw)), c1 = Math.min(COLS - 1, Math.floor((x + R) / cw));
      const r0 = Math.max(0, Math.floor((y - R) / chh)), r1 = Math.min(ROWS - 1, Math.floor((y + R) / chh));
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const i = r * COLS + c;
        if (hit[i]) continue;
        const dx = (c + .5) * cw - x, dy = (r + .5) * chh - y;
        if (dx * dx + dy * dy <= R * R) { hit[i] = 1; hits++; }
      }
    }
    function markLine(a, b) {
      const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 8));
      for (let i = 0; i <= n; i++) mark(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n);
    }
    const cleared = () => hits / hit.length;
    function down(e) { box = cv.getBoundingClientRect(); drawing = true; last = pos(e); cv.setPointerCapture(e.pointerId); move(e); }
    function move(e) {
      if (!drawing || finished) return;
      const p = pos(e);
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(p.x + .01, p.y);
      ctx.stroke();
      markLine(last, p);
      last = p;
      if (moves % 3 === 0) fx.sparkle(e.clientX, e.clientY, 2);
      if (++moves % 12 === 0) vibrate(4);
      if (cleared() > .5) {
        finished = true;
        cv.classList.add('gone');
        done();
      }
    }
    function up() { drawing = false; }
    lockTouch(cv);
    cv.addEventListener('pointerdown', down);
    cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    return () => {};
  }

  function initHold(done) {
    const btn = $('.hold-btn', body);
    const ring = $('circle', btn);
    const gift = $('.gift', body);
    const label = $('span', btn);
    const DURATION = 1600;
    let progress = 0, pressing = false, lastT = 0, raf = 0, finished = false;

    function loop(t) {
      const dt = lastT ? t - lastT : 16;
      lastT = t;
      progress += (pressing ? dt / DURATION : -dt / 600);
      progress = Math.max(0, Math.min(1, progress));
      ring.style.strokeDashoffset = 308 * (1 - progress);
      gift.classList.toggle('wobble', progress > 0);
      gift.classList.toggle('fast', progress > .6);
      if (pressing && Math.random() < .25 + progress * .5) {
        const r = gift.getBoundingClientRect();
        fx.sparkle(r.left + Math.random() * r.width, r.top + Math.random() * r.height, 1);
      }
      if (progress >= 1 && !finished) {
        finished = true;
        gift.classList.remove('wobble', 'fast');
        label.textContent = '¡Ya!';
        done();
        return;
      }
      if (pressing || progress > 0) raf = requestAnimationFrame(loop);
      else { raf = 0; lastT = 0; }
    }
    function start(e) {
      if (finished) return;
      e.preventDefault();
      pressing = true;
      btn.classList.add('pressing');
      vibrate(15);
      if (!raf) { lastT = 0; raf = requestAnimationFrame(loop); }
    }
    function stop() { pressing = false; btn.classList.remove('pressing'); }
    lockTouch(btn);
    btn.addEventListener('pointerdown', start);
    btn.addEventListener('pointerup', stop);
    btn.addEventListener('pointerleave', stop);
    btn.addEventListener('pointercancel', stop);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
    return () => cancelAnimationFrame(raf);
  }

  function initGlobe(done) {
    const globe = $('.globe', body);
    const dots = [...body.querySelectorAll('.shake-count i')];
    const NEEDED = dots.length;
    let count = 0, lastShake = 0, finished = false, listening = false;

    function shake() {
      const t = Date.now();
      if (finished || t - lastShake < 450) return;
      lastShake = t;
      count++;
      dots.slice(0, count).forEach((d) => d.classList.add('on'));
      globe.classList.remove('shook', 'swirl');
      void globe.offsetWidth;
      globe.classList.add('shook', 'swirl');
      vibrate(25);
      const r = globe.getBoundingClientRect();
      fx.sparkle(r.left + r.width / 2, r.top + r.width / 2, 6);
      if (count >= NEEDED) {
        finished = true;
        setTimeout(done, 1300);
      }
    }
    function onMotion(e) {
      const a = e.accelerationIncludingGravity || e.acceleration;
      if (!a) return;
      const mag = Math.sqrt((a.x || 0) ** 2 + (a.y || 0) ** 2 + (a.z || 0) ** 2);
      if (mag > 22) shake();
    }
    async function listen() {
      if (listening) return;
      listening = true;
      try {
        if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
          const r = await DeviceMotionEvent.requestPermission();
          if (r !== 'granted') return;
        }
        addEventListener('devicemotion', onMotion);
      } catch (_) {}
    }
    globe.addEventListener('click', () => { listen(); shake(); });
    // Android doesn't need permission, start straight away
    if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission !== 'function') listen();
    return () => removeEventListener('devicemotion', onMotion);
  }

  // Fortune cookie: three taps crack it open and the paper pops out
  function initCookie(done) {
    const cookie = $('.cookie', body);
    const crack = $('.cookie-crack path', cookie);
    const dots = [...body.querySelectorAll('.shake-count i')];
    const LEN = crack.getTotalLength();
    crack.style.strokeDasharray = LEN;
    crack.style.strokeDashoffset = LEN;
    let hits = 0, last = 0, finished = false;
    cookie.addEventListener('click', (e) => {
      const t = Date.now();
      if (finished || t - last < 280) return;
      last = t;
      hits++;
      dots.slice(0, hits).forEach((d) => d.classList.add('on'));
      cookie.classList.remove('hit'); void cookie.offsetWidth; cookie.classList.add('hit');
      vibrate(hits < dots.length ? 20 : [30, 30, 50]);
      fx.sparkle(e.clientX || cookie.getBoundingClientRect().left + 80, e.clientY || cookie.getBoundingClientRect().top + 80, 5);
      crack.style.strokeDashoffset = LEN * (1 - Math.min(1, hits / (dots.length - 1)));
      if (hits >= dots.length) {
        finished = true;
        cookie.classList.add('broken');
        setTimeout(done, 1500);
      }
    });
    return () => {};
  }

  // Ribbon: drag the tail down until the bow comes undone
  function initRibbon(done) {
    const box = $('.bow-box', body);
    const knob = $('.ribbon-knob', box);
    const MAX = 120, NEED = 95;
    let startY = null, pull = 0, finished = false;
    const set = (v) => { pull = v; box.style.setProperty('--pull', v + 'px'); box.style.setProperty('--p', (v / NEED).toFixed(3)); };
    knob.addEventListener('pointerdown', (e) => {
      if (finished) return;
      e.preventDefault();
      startY = e.clientY - pull;
      knob.setPointerCapture(e.pointerId);
      box.classList.add('dragging');
      vibrate(10);
    });
    knob.addEventListener('pointermove', (e) => {
      if (startY == null || finished) return;
      const v = Math.max(0, Math.min(MAX, e.clientY - startY));
      if (Math.floor(v / 25) !== Math.floor(pull / 25)) vibrate(5);
      set(v);
      if (v >= NEED) {
        finished = true;
        startY = null;
        box.classList.remove('dragging');
        box.classList.add('untied');
        vibrate([30, 40, 60]);
        const r = box.getBoundingClientRect();
        fx.sparkle(r.left + r.width / 2, r.top + 40, 14);
        setTimeout(done, 1200);
      }
    });
    const release = () => {
      if (startY == null) return;
      startY = null;
      box.classList.remove('dragging');
      set(0);
    };
    knob.addEventListener('pointerup', release);
    knob.addEventListener('pointercancel', release);
    lockTouch(knob);
    // a little tug on the knob every few seconds as a hint
    const hint = setInterval(() => { if (!finished && startY == null) { knob.classList.remove('tug'); void knob.offsetWidth; knob.classList.add('tug'); } }, 3200);
    return () => clearInterval(hint);
  }

  // String of lights: tap every bulb, then they all twinkle
  function initLights(done) {
    const wrap = $('.lights', body);
    const COLORS = ['#E7A39A', '#E9C77F', '#A9C9A4', '#A9C3E3', '#C9B2E0', '#F0B3C8', '#E9C77F'];
    const W = 300, H = 150, N = COLORS.length;
    const pts = COLORS.map((_, i) => {
      const x = 22 + i * ((W - 44) / (N - 1));
      return { x, y: 34 + Math.sin(i * 1.1 + .6) * 16 + (i % 2) * 8 };
    });
    let path = `M0 ${pts[0].y - 12} Q${pts[0].x / 2} ${pts[0].y + 6} ${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < N; i++) {
      const a = pts[i - 1], b = pts[i];
      path += ` Q${(a.x + b.x) / 2} ${Math.max(a.y, b.y) + 22} ${b.x} ${b.y}`;
    }
    path += ` Q${(pts[N - 1].x + W) / 2} ${pts[N - 1].y + 6} ${W} ${pts[N - 1].y - 12}`;
    wrap.innerHTML = `<svg class="lights-wire" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><path d="${path}"/></svg>` +
      pts.map((p, i) => `<button class="bulb" type="button" aria-label="Bombilla ${i + 1}" style="left:${(p.x / W) * 100}%;top:${(p.y / H) * 100}%;--c:${COLORS[i]};--r:${((i % 3) - 1) * 9}deg;--i:${i}"><span></span></button>`).join('');
    let lit = 0, finished = false;
    wrap.addEventListener('click', (e) => {
      const b = e.target.closest('.bulb');
      if (!b || finished || b.classList.contains('on')) return;
      b.classList.add('on');
      lit++;
      vibrate(12);
      const r = b.getBoundingClientRect();
      fx.sparkle(r.left + r.width / 2, r.top + r.height / 2 + 6, 4);
      if (lit >= N) {
        finished = true;
        setTimeout(() => wrap.classList.add('all'), 250);
        setTimeout(done, 1900);
      }
    });
    return () => {};
  }

  // Catch the snowflakes: tap six of them while they fall
  function initFlakes(done) {
    const area = $('.flakes', body);
    const dots = [...body.querySelectorAll('.shake-count i')];
    let caught = 0, finished = false;
    function spawn() {
      if (finished) return;
      const f = document.createElement('button');
      f.type = 'button';
      f.className = 'flake';
      f.setAttribute('aria-label', 'Copo');
      f.innerHTML = svg('copo');
      f.style.cssText = `left:${8 + Math.random() * 78}%;--t:${3.2 + Math.random() * 1.8}s;--sw:${(Math.random() - .5) * 60}px;--rot:${(Math.random() - .5) * 360}deg`;
      f.addEventListener('animationend', (e) => { if (e.animationName === 'flakeFall') f.remove(); });
      area.appendChild(f);
    }
    area.addEventListener('pointerdown', (e) => {
      const f = e.target.closest('.flake');
      if (!f || finished || f.classList.contains('caught')) return;
      const r = f.getBoundingClientRect();
      const box = area.getBoundingClientRect();
      // freeze it where it was caught, then pop
      f.style.top = (r.top - box.top) + 'px';
      f.style.left = (r.left - box.left) + 'px';
      f.classList.add('caught');
      setTimeout(() => f.remove(), 450);
      caught++;
      dots.slice(0, caught).forEach((d) => d.classList.add('on'));
      vibrate(14);
      fx.sparkle(r.left + r.width / 2, r.top + r.height / 2, 6);
      if (caught >= dots.length) {
        finished = true;
        area.classList.add('done');
        setTimeout(done, 900);
      }
    });
    lockTouch(area);
    spawn(); setTimeout(spawn, 350);
    const iv = setInterval(spawn, 650);
    return () => clearInterval(iv);
  }

  // Connect the stars in order; they draw a heart
  function initStars(done) {
    const wrap = $('.stars', body);
    const P = [[150, 92], [112, 52], [62, 66], [48, 118], [92, 172], [150, 214], [208, 172], [252, 118], [238, 66], [188, 52]];
    const W = 300, H = 250;
    const STAR = 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6l-5.4 2.9 1.2-6-4.5-4.2 6.1-.7z';
    wrap.innerHTML = `<svg class="stars-lines" viewBox="0 0 ${W} ${H}"><path class="stars-fill" d="M${P.map((p) => p.join(' ')).join('L')}Z"/></svg>` +
      P.map((p, i) => `<button class="star" type="button" aria-label="Estrella ${i + 1}" style="left:${(p[0] / W) * 100}%;top:${(p[1] / H) * 100}%"><svg viewBox="0 0 24 24"><path d="${STAR}"/></svg></button>`).join('');
    const lines = $('.stars-lines', wrap);
    const stars = [...wrap.querySelectorAll('.star')];
    let next = 0, finished = false;
    stars[0].classList.add('next');
    function line(a, b) {
      const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      l.setAttribute('x1', a[0]); l.setAttribute('y1', a[1]); l.setAttribute('x2', b[0]); l.setAttribute('y2', b[1]);
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      l.style.strokeDasharray = len; l.style.strokeDashoffset = len;
      lines.appendChild(l);
      requestAnimationFrame(() => requestAnimationFrame(() => { l.style.strokeDashoffset = 0; }));
    }
    wrap.addEventListener('pointerdown', (e) => {
      const s = e.target.closest('.star');
      if (!s || finished) return;
      const i = stars.indexOf(s);
      if (i !== next) {
        if (i > next) { stars[next].classList.remove('nudge'); void stars[next].offsetWidth; stars[next].classList.add('nudge'); vibrate([10, 30, 10]); }
        return;
      }
      s.classList.remove('next');
      s.classList.add('lit');
      vibrate(12);
      const r = s.getBoundingClientRect();
      fx.sparkle(r.left + r.width / 2, r.top + r.height / 2, 4);
      if (i > 0) line(P[i - 1], P[i]);
      next++;
      if (next < P.length) stars[next].classList.add('next');
      else {
        finished = true;
        setTimeout(() => line(P[P.length - 1], P[0]), 150);
        setTimeout(() => wrap.classList.add('done'), 600);
        setTimeout(done, 1800);
      }
    });
    lockTouch(wrap);
    return () => {};
  }

  // Bento: slide the lid off sideways
  function initBento(done) {
    const bento = $('.bento', body);
    const lid = $('.bento-lid', bento);
    const NEED = 110;
    let startX = null, dx = 0, finished = false;
    lid.addEventListener('pointerdown', (e) => {
      if (finished) return;
      e.preventDefault();
      startX = e.clientX - dx;
      lid.setPointerCapture(e.pointerId);
      bento.classList.add('dragging');
      vibrate(10);
    });
    lid.addEventListener('pointermove', (e) => {
      if (startX == null || finished) return;
      dx = Math.max(-150, Math.min(150, e.clientX - startX));
      lid.style.setProperty('--dx', dx + 'px');
      if (Math.abs(dx) >= NEED) {
        finished = true;
        startX = null;
        bento.classList.remove('dragging');
        bento.classList.add('open', dx < 0 ? 'left' : 'right');
        vibrate([20, 40, 40]);
        const r = bento.getBoundingClientRect();
        fx.sparkle(r.left + r.width / 2, r.top + r.height / 2, 12);
        setTimeout(done, 1500);
      }
    });
    const release = () => {
      if (startX == null) return;
      startX = null;
      dx = 0;
      bento.classList.remove('dragging');
      lid.style.setProperty('--dx', '0px');
    };
    lid.addEventListener('pointerup', release);
    lid.addEventListener('pointercancel', release);
    lockTouch(lid);
    const hint = setInterval(() => { if (!finished && startX == null) { lid.classList.remove('tug'); void lid.offsetWidth; lid.classList.add('tug'); } }, 3000);
    return () => clearInterval(hint);
  }

  // Snowman: each tap stacks a ball, the last one adds the hat and scarf
  function initSnowman(done) {
    const sm = $('.snowman', body);
    const dots = [...body.querySelectorAll('.shake-count i')];
    let step = 0, last = 0, finished = false;
    sm.addEventListener('click', () => {
      const t = Date.now();
      if (finished || t - last < 350) return;
      last = t;
      step++;
      sm.classList.add('s' + step);
      dots.slice(0, step).forEach((d) => d.classList.add('on'));
      vibrate(step < dots.length ? 18 : [20, 40, 40]);
      const r = sm.getBoundingClientRect();
      fx.sparkle(r.left + r.width / 2, r.top + r.height - 40 - step * 30, 5);
      if (step >= dots.length) {
        finished = true;
        setTimeout(done, 1500);
      }
    });
    return () => {};
  }

  // Generic "tap N times" challenge with progress dots
  function tapSteps(target, n, step, done, delay = 1300, gap = 280) {
    const dots = [...body.querySelectorAll('.shake-count i')];
    let k = 0, last = 0, finished = false;
    target.addEventListener('click', (e) => {
      const t = Date.now();
      if (finished || t - last < gap) return;
      last = t;
      k++;
      dots.slice(0, k).forEach((d) => d.classList.add('on'));
      step(k, e);
      if (k >= n) { finished = true; setTimeout(done, delay); }
    });
    return () => {};
  }

  // Stocking: swing it left and right (or tap it) until the gift jumps out
  function initSock(done) {
    const wrap = $('.sock-wrap', body);
    const sock = $('.sock', wrap);
    const dots = [...body.querySelectorAll('.shake-count i')];
    let start = null, side = 0, swings = 0, moved = false, finished = false;
    const setA = (a) => sock.style.setProperty('--a', a + 'deg');
    function count() {
      swings++;
      dots.slice(0, swings).forEach((d) => d.classList.add('on'));
      vibrate(16);
      if (swings >= dots.length) {
        finished = true;
        start = null;
        wrap.classList.remove('dragging');
        setA(0);
        wrap.classList.add('done');
        vibrate([20, 40, 40]);
        const r = $('.sock-gift', wrap).getBoundingClientRect();
        setTimeout(() => fx.sparkle(r.left + r.width / 2, r.top - 40, 12), 400);
        setTimeout(done, 1500);
      }
    }
    wrap.addEventListener('pointerdown', (e) => {
      if (finished) return;
      start = e.clientX; moved = false;
      wrap.setPointerCapture(e.pointerId);
      wrap.classList.add('dragging');
    });
    wrap.addEventListener('pointermove', (e) => {
      if (start == null || finished) return;
      const dx = e.clientX - start;
      if (Math.abs(dx) > 8) moved = true;
      setA(Math.max(-32, Math.min(32, -dx / 3)));
      const s = dx > 35 ? 1 : dx < -35 ? -1 : 0;
      if (s && s !== side) { if (side) count(); side = s; }
    });
    const end = () => {
      if (start == null) return;
      start = null;
      wrap.classList.remove('dragging');
      setA(0);
      if (!moved && !finished) { sock.classList.remove('swing'); void sock.offsetWidth; sock.classList.add('swing'); count(); }
    };
    wrap.addEventListener('pointerup', end);
    wrap.addEventListener('pointercancel', end);
    lockTouch(wrap);
    return () => {};
  }

  // Find the four-leaf clover among the three-leaf ones; gold coins burst out
  function initClovers(done) {
    const wrap = $('.clovers', body);
    const leaf = (n) => {
      const r = n === 4 ? 3.3 : 3.6;
      const angles = n === 4 ? [45, 135, 225, 315] : [-90, 30, 150];
      return `<svg viewBox="0 0 24 24"><path d="M12 12c.5 4 2 6.5 4 9" stroke="#7E9A78" stroke-width="1.6" fill="none" stroke-linecap="round"/>${angles.map((a) => {
        const x = 12 + Math.cos(a * Math.PI / 180) * 3.6, y = 11 + Math.sin(a * Math.PI / 180) * 3.6;
        return `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}"/>`;
      }).join('')}</svg>`;
    };
    const lucky = Math.floor(Math.random() * 9);
    wrap.innerHTML = Array.from({ length: 9 }, (_, i) =>
      `<button class="clover${i === lucky ? ' lucky' : ''}" type="button" aria-label="Trébol" style="--r:${Math.round((Math.random() - .5) * 70)}deg">${leaf(i === lucky ? 4 : 3)}</button>`).join('');
    let finished = false, misses = 0;
    wrap.addEventListener('click', (e) => {
      const c = e.target.closest('.clover');
      if (!c || finished) return;
      if (!c.classList.contains('lucky')) {
        c.classList.remove('nope'); void c.offsetWidth; c.classList.add('nope');
        vibrate([15, 30, 15]);
        toast(++misses > 2 ? 'Cuenta las hojas con calma' : 'Ese tiene tres hojas');
        return;
      }
      finished = true;
      c.classList.add('found');
      wrap.classList.add('done');
      vibrate([20, 40, 60]);
      const r = c.getBoundingClientRect();
      for (let i = 0; i < 10; i++) {
        const coin = document.createElement('span');
        coin.className = 'coin';
        const a = (i / 10) * Math.PI * 2;
        coin.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;--x:${Math.cos(a) * (70 + Math.random() * 40)}px;--y:${Math.sin(a) * (60 + Math.random() * 30) - 40}px;--d:${i * 30}ms`;
        document.body.appendChild(coin);
        setTimeout(() => coin.remove(), 1400);
      }
      fx.sparkle(r.left + r.width / 2, r.top + r.height / 2, 10);
      setTimeout(done, 1500);
    });
    return () => {};
  }

  // Under the sea: pop every bubble
  function initBubbles(done) {
    const wrap = $('.bubbles', body);
    const N = 8;
    const cells = Array.from({ length: 12 }, (_, i) => i).sort(() => Math.random() - .5).slice(0, N);
    wrap.innerHTML = cells.map((c) => {
      const col = c % 3, row = Math.floor(c / 3);
      const s = 44 + Math.random() * 22;
      return `<button class="bubble" type="button" aria-label="Burbuja" style="left:${6 + col * 30 + Math.random() * 10}%;top:${5 + row * 20 + Math.random() * 6}%;--s:${s}px;--t:${2.4 + Math.random() * 1.6}s;--dl:${-Math.random() * 2}s"></button>`;
    }).join('') + '<span class="shell"></span>';
    let popped = 0, finished = false;
    wrap.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('.bubble');
      if (!b || finished || b.classList.contains('pop')) return;
      b.classList.add('pop');
      popped++;
      vibrate(10);
      const r = b.getBoundingClientRect();
      fx.sparkle(r.left + r.width / 2, r.top + r.height / 2, 5);
      setTimeout(() => b.remove(), 350);
      if (popped >= N) {
        finished = true;
        wrap.classList.add('done');
        setTimeout(done, 1500);
      }
    });
    lockTouch(wrap);
    return () => {};
  }

  // Padlock: drag the key into the keyhole, it turns and the lock opens
  function initKey(done) {
    const wrap = $('.lock-wrap', body);
    const key = $('.key', wrap);
    const hole = $('.keyhole', wrap);
    let start = null, pos = { x: 0, y: 0 }, finished = false;
    key.addEventListener('pointerdown', (e) => {
      if (finished) return;
      e.preventDefault();
      start = { x: e.clientX - pos.x, y: e.clientY - pos.y };
      key.setPointerCapture(e.pointerId);
      wrap.classList.add('dragging');
      vibrate(10);
    });
    key.addEventListener('pointermove', (e) => {
      if (!start || finished) return;
      pos = { x: e.clientX - start.x, y: e.clientY - start.y };
      key.style.setProperty('--kx', pos.x + 'px');
      key.style.setProperty('--ky', pos.y + 'px');
      const k = key.getBoundingClientRect(), h = hole.getBoundingClientRect();
      const tipX = k.left + k.width / 2, tipY = k.top + 6;
      const hx = h.left + h.width / 2, hy = h.top + h.height / 2;
      if (Math.hypot(tipX - hx, tipY - hy) < 34) {
        finished = true;
        start = null;
        wrap.classList.remove('dragging');
        pos = { x: pos.x + hx - tipX, y: pos.y + hy - tipY - 8 };
        key.style.setProperty('--kx', pos.x + 'px');
        key.style.setProperty('--ky', pos.y + 'px');
        vibrate(25);
        setTimeout(() => { key.classList.add('turn'); vibrate(20); }, 250);
        setTimeout(() => {
          wrap.classList.add('open');
          vibrate([20, 40, 60]);
          const r = wrap.getBoundingClientRect();
          fx.sparkle(r.left + r.width / 2, r.top + 40, 12);
        }, 850);
        setTimeout(done, 1900);
      }
    });
    const release = () => {
      if (!start) return;
      start = null;
      wrap.classList.remove('dragging');
      pos = { x: 0, y: 0 };
      key.style.setProperty('--kx', '0px');
      key.style.setProperty('--ky', '0px');
    };
    key.addEventListener('pointerup', release);
    key.addEventListener('pointercancel', release);
    lockTouch(key);
    return () => {};
  }

  // Wheel of fortune: always lands on the gift
  function initWheel(done) {
    const wrap = $('.wheel-wrap', body);
    const wheel = $('.wheel', wrap);
    const btn = $('.wheel-btn', wrap);
    let spun = false;
    function spin() {
      if (spun) return;
      spun = true;
      btn.disabled = true;
      vibrate(20);
      const turns = 5 + Math.floor(Math.random() * 2);
      wheel.style.transform = `rotate(${turns * 360 + (Math.random() - .5) * 26}deg)`;
      // ticks while it slows down
      let n = 0;
      const tick = () => { if (n++ < 18) { vibrate(6); setTimeout(tick, 60 + n * n * 3.2); } };
      tick();
      setTimeout(() => {
        wrap.classList.add('won');
        vibrate([20, 40, 60]);
        const r = $('.wheel-ic.win', wheel).getBoundingClientRect();
        fx.sparkle(r.left + r.width / 2, r.top + r.height / 2, 14);
      }, 4100);
      setTimeout(done, 5200);
    }
    btn.addEventListener('click', spin);
    wheel.addEventListener('click', spin);
    return () => {};
  }

  // Candle: swipe across the flame (or really blow into the mic) three times
  function initCandle(done) {
    const wrap = $('.candle-wrap', body);
    const dots = [...body.querySelectorAll('.shake-count i')];
    const micBtn = $('.mic-btn', body);
    let puffs = 0, last = 0, finished = false, start = null, puffed = false;
    let stream = null, actx = null, raf = 0;

    function puff() {
      const t = Date.now();
      if (finished || t - last < 300) return;
      last = t;
      puffs++;
      dots.slice(0, puffs).forEach((d) => d.classList.add('on'));
      wrap.style.setProperty('--f', Math.max(.25, 1 - puffs * .28).toFixed(2));
      wrap.classList.remove('gust'); void wrap.offsetWidth; wrap.classList.add('gust');
      vibrate(18);
      if (puffs >= dots.length) {
        finished = true;
        wrap.classList.add('out');
        vibrate([20, 60, 20]);
        stopMic();
        setTimeout(done, 1700);
      }
    }
    wrap.addEventListener('pointerdown', (e) => { start = { x: e.clientX, y: e.clientY }; puffed = false; wrap.setPointerCapture(e.pointerId); });
    wrap.addEventListener('pointermove', (e) => {
      if (!start || puffed) return;
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 40) { puffed = true; puff(); }
    });
    const end = () => { if (start && !puffed) puff(); start = null; };
    wrap.addEventListener('pointerup', end);
    wrap.addEventListener('pointercancel', () => { start = null; });
    lockTouch(wrap);

    function stopMic() {
      cancelAnimationFrame(raf);
      if (stream) stream.getTracks().forEach((t) => t.stop());
      if (actx) actx.close().catch(() => {});
      stream = actx = null;
    }
    if (micBtn) micBtn.addEventListener('click', async () => {
      if (stream) return;
      try {
        actx = new (window.AudioContext || window.webkitAudioContext)();
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const an = actx.createAnalyser();
        an.fftSize = 512;
        actx.createMediaStreamSource(stream).connect(an);
        const data = new Uint8Array(an.fftSize);
        let loud = 0;
        micBtn.textContent = 'Te escucho… sopla';
        micBtn.classList.add('live');
        const loop = () => {
          an.getByteTimeDomainData(data);
          let sum = 0;
          for (const v of data) sum += ((v - 128) / 128) ** 2;
          const rms = Math.sqrt(sum / data.length);
          loud = rms > .16 ? loud + 1 : 0;
          if (loud >= 4) { loud = 0; puff(); }
          raf = requestAnimationFrame(loop);
        };
        loop();
      } catch (_) {
        stopMic();
        micBtn.remove();
        toast('Sin micro: sopla con el dedo');
      }
    });
    return stopMic;
  }

  /* ---------- Status & countdown ---------- */

  const pad = (n) => String(n).padStart(2, '0');

  let lastStatus = '';
  function updateStatus() {
    const el = { set innerHTML(v) { if (v !== lastStatus) { lastStatus = v; $('#status').innerHTML = v; } } };
    if (PREVIEW) {
      el.innerHTML = `Modo prueba · día <b>${unlocked}</b> desbloqueado`;
      return;
    }
    if (unlocked === 0) {
      const n = daysToStart();
      if (n > 1) { el.innerHTML = `Faltan <b>${n} días</b> para la primera puerta`; return; }
    }
    if (unlocked >= TOTAL) {
      el.innerHTML = opened.size >= TOTAL ? `Feliz Navidad, <b>${esc(C.nombre)}</b>` : 'Todas las puertas están abiertas';
      return;
    }
    const next = unlocked + 1;
    // if an early door shifted things, the next one may be more than a night away
    const s = secsToMidnight() + 86400 * Math.max(0, daysToStart() + next - 2);
    el.innerHTML = `La puerta <b>${next}</b> se abre en <b>${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}</b>`;
  }

  function startClock() {
    let last = unlocked;
    setInterval(() => {
      const u = unlockedDay();
      if (u !== last) {
        last = u;
        refreshDoors();
        if (u >= 1) {
          toast(`Ya puedes abrir la puerta ${u}`);
          const r = doors[u].getBoundingClientRect();
          confetti(r.left + r.width / 2, r.top + r.height / 2, 60);
        }
      }
      updateStatus();
    }, 1000);
    // Re-sync with the server when she comes back to the tab
    document.addEventListener('visibilitychange', async () => {
      if (!document.hidden) { await syncTime(); refreshDoors(); updateStatus(); }
    });
  }

  /* ---------- Music ---------- */

  async function initMusic() {
    const btn = $('#music');
    const audio = $('#audio');
    const src = 'assets/musica.mp3';
    if (!C.musica) return;
    try {
      const r = await fetch(src, { method: 'HEAD' });
      if (!r.ok) return;
    } catch (_) { return; }
    audio.src = src;
    audio.volume = .35;
    btn.hidden = false;
    btn.addEventListener('click', () => {
      if (audio.paused) { audio.play().catch(() => {}); btn.classList.add('playing'); }
      else { audio.pause(); btn.classList.remove('playing'); }
    });
    return () => { audio.play().then(() => btn.classList.add('playing')).catch(() => {}); };
  }

  /* ---------- Intro ---------- */

  function initIntro(startMusic) {
    const intro = $('#intro');
    const env = $('#envelope');
    $('#letter-msg').textContent = C.bienvenida;

    function open() {
      if (env.classList.contains('open')) return;
      env.classList.add('open');
      intro.classList.add('opened');
      vibrate(20);
    }
    env.addEventListener('click', open);
    env.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });

    $('#enter').addEventListener('click', async (e) => {
      e.stopPropagation();
      startMusic && startMusic();
      intro.classList.add('leaving');
      try { sessionStorage.setItem('adv-intro', '1'); } catch (_) {}
      await wait(500);
      intro.remove();
      showApp();
    });

    let seen = false;
    try { seen = sessionStorage.getItem('adv-intro') === '1'; } catch (_) {}
    if (seen) { intro.remove(); showApp(); }
  }

  function showApp() {
    $('#app').classList.remove('waiting');
    // sections below the grid fade up when they scroll into view
    const io = 'IntersectionObserver' in window && new IntersectionObserver((entries) => {
      for (const en of entries) if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }, { threshold: .15 });
    document.querySelectorAll('.on-scroll').forEach((el) => (io ? io.observe(el) : el.classList.add('in')));
    // a little sparkle wherever she taps
    $('#app').addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.target.closest('.door, .btn')) fx.sparkle(e.clientX, e.clientY, 6);
    });
    if (unlocked >= 1 && !opened.has(unlocked) && !PREVIEW) {
      setTimeout(() => doors[unlocked].scrollIntoView({ behavior: 'smooth', block: 'center' }), 1200);
    }
  }

  function initPreviewBar() {
    if (!PREVIEW) return;
    document.body.classList.add('preview');
    const bar = document.createElement('div');
    bar.className = 'preview-bar';
    bar.innerHTML = `Modo prueba <button type="button" data-a="reset">Reiniciar</button><button type="button" data-a="intro">Ver sobre</button>`;
    bar.addEventListener('click', (e) => {
      const a = e.target.dataset.a;
      if (a === 'reset') { opened = new Set(); store.save(opened); refreshDoors(); updateStatus(); document.dispatchEvent(new Event('adv:reset')); toast('Puertas cerradas otra vez'); }
      if (a === 'intro') { try { sessionStorage.removeItem('adv-intro'); } catch (_) {} location.reload(); }
    });
    document.body.appendChild(bar);
  }

  /* ---------- Boot ---------- */

  async function boot() {
    document.querySelectorAll('[data-nombre]').forEach((el) => { el.textContent = C.nombre; });
    $('#eyebrow').textContent = `Diciembre ${C.year}`;
    $('#firma').textContent = C.firma || '';
    // name in the title drops in letter by letter
    const em = $('h1 em');
    em.innerHTML = [...C.nombre].map((ch, i) => `<span class="ltr" style="--d:${i}">${esc(ch)}</span>`).join('');
    em.setAttribute('aria-label', C.nombre);
    initSnow();
    await checkPreview();
    opened = store.load();
    buildGrid();
    await syncTime();
    refreshDoors();
    updateStatus();
    booted = true;
    let startMusic = null;
    initIntro(() => startMusic && startMusic());
    initMusic().then((fn) => { startMusic = fn; });
    initPreviewBar();
    startClock();
    // shared with extras.js (vouchers wallet and photo puzzle)
    window.ADV_API = { getDay, isOpened: (d) => opened.has(d), preview: () => PREVIEW, toast, total: TOTAL };
    document.dispatchEvent(new Event('adv:ready'));
  }

  boot();
})();
