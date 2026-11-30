(() => {
  'use strict';

  // Vouchers wallet (days with "vale") and the photo puzzle (one piece per opened door)
  const C = window.ADVIENTO;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const vibrate = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (_) {} };
  const fx = () => window.ADV_FX;
  let A = null;

  const load = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch (_) { return def; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const key = (name) => `adv-${name}${A && A.preview() ? '-preview' : ''}`;

  /* ---------- Vouchers ---------- */

  const DIAS = Array.from({ length: 24 }, (_, i) => i + 1);
  const vales = () => DIAS.filter((d) => A.isOpened(d) && A.getDay(d).vale).map((d) => ({ day: d, ...A.getDay(d).vale }));
  const redeemed = () => load(key('vales'), {});
  const fecha = (iso) => new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });

  function renderWalletBtn() {
    const btn = $('#wallet-btn');
    const list = vales();
    btn.hidden = !list.length;
    if (!list.length) return;
    const used = redeemed();
    const left = list.filter((v) => !used[v.day]).length;
    $('#wallet-count').textContent = left ? `${left} por canjear` : 'Todos canjeados';
    btn.classList.toggle('has-new', left > 0);
  }

  function walletHTML() {
    const used = redeemed();
    const list = vales();
    return `<div class="fade-in wallet">
      <p class="ch-label">Cartera</p>
      <h2 class="ch-title">Tus vales</h2>
      <p class="ch-sub">Canjéalos cuando quieras: me llega un aviso al momento.</p>
      <div class="wallet-list">${list.map((v) => {
        const u = used[v.day];
        return `<div class="vale-card${u ? ' used' : ''}" data-day="${v.day}">
          <div class="vale-main"><span class="vale-label">Día ${v.day}</span><strong>${esc(v.titulo)}</strong>${v.texto ? `<span class="vale-desc">${esc(v.texto)}</span>` : ''}</div>
          ${u ? `<span class="vale-stamp">Canjeado<br><small>${fecha(u)}</small></span>` : '<button class="vale-btn" type="button">Canjear</button>'}
        </div>`;
      }).join('')}</div>
    </div>`;
  }

  async function notify(v) {
    const n = C.avisos || {};
    if (!n.topic) return false;
    const prueba = A.preview() ? '[Prueba] ' : '';
    try {
      const r = await fetch(n.servidor || 'https://ntfy.sh/', {
        method: 'POST',
        body: JSON.stringify({
          topic: n.topic,
          title: `${prueba}${C.nombre} ha canjeado un vale`,
          message: `${v.titulo}${v.texto ? ' · ' + v.texto : ''} (día ${v.day})`,
          tags: ['gift'],
          priority: 4,
        }),
      });
      return r.ok;
    } catch (_) { return false; }
  }

  let armed = null, armTimer = 0;
  async function onWalletClick(e) {
    const b = e.target.closest('.vale-btn');
    if (!b) return;
    const card = b.closest('.vale-card');
    const day = +card.dataset.day;
    // two taps so it can't be redeemed by accident
    if (armed !== day) {
      document.querySelectorAll('.vale-btn.armed').forEach((x) => { x.classList.remove('armed'); x.textContent = 'Canjear'; });
      armed = day;
      b.classList.add('armed');
      b.textContent = '¿Seguro? Toca otra vez';
      vibrate(10);
      clearTimeout(armTimer);
      armTimer = setTimeout(() => { armed = null; b.classList.remove('armed'); b.textContent = 'Canjear'; }, 3500);
      return;
    }
    armed = null;
    clearTimeout(armTimer);
    b.disabled = true;
    b.textContent = 'Enviando…';
    const v = vales().find((x) => x.day === day);
    const used = redeemed();
    used[day] = new Date().toISOString();
    save(key('vales'), used);
    const sent = await notify(v);
    card.classList.add('used', 'just-used');
    b.outerHTML = `<span class="vale-stamp">Canjeado<br><small>${fecha(used[day])}</small></span>`;
    vibrate([20, 40, 60]);
    const r = card.getBoundingClientRect();
    fx() && fx().confetti(r.left + r.width / 2, r.top + r.height / 2, 70);
    A.toast(sent ? 'Canjeado. Ya me ha llegado el aviso' : 'Canjeado. Enséñamelo cuando nos veamos');
    renderWalletBtn();
  }

  /* ---------- Photo puzzle ---------- */

  const COLS = 4, ROWS = 6;
  // which piece each day uncovers: a fixed shuffle so it doesn't fill in reading order
  const pieceOf = (day) => ((day - 1) * 7) % 24;
  let pending = new Set();

  function photo() {
    const p = C.puzle || {};
    return p.foto || 'assets/puzle-ejemplo.svg';
  }

  function renderPuzzle() {
    const card = $('#puzle-card');
    const box = $('#puzle');
    card.hidden = false;
    const seen = new Set(load(key('puzle'), []));
    const src = photo();
    const pieces = Array(COLS * ROWS);
    DIAS.forEach((d) => { pieces[pieceOf(d)] = d; });
    box.innerHTML = pieces.map((day, i) => {
      const c = i % COLS, r = Math.floor(i / COLS);
      const open = A.isOpened(day);
      const show = open && seen.has(day);
      if (open && !seen.has(day)) pending.add(day);
      return `<div class="pz${show ? ' on' : ''}" data-day="${day}" style="--d:${i}">
        <span class="pz-face pz-back"><i>${day}</i></span>
        <span class="pz-face pz-img" style="background-image:url('${esc(src)}');background-position:${(c / (COLS - 1)) * 100}% ${(r / (ROWS - 1)) * 100}%"></span>
      </div>`;
    }).join('');
    updatePuzzleText();
    // match the board to the photo's shape so no piece gets stretched
    const img = new Image();
    img.onload = () => { if (img.naturalWidth) box.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight}`; };
    img.src = src;
  }

  function updatePuzzleText() {
    const n = DIAS.filter((d) => A.isOpened(d)).length;
    const done = n >= DIAS.length;
    $('#hub-puzle').textContent = done ? 'Completo' : `${n} de ${DIAS.length} piezas`;
    $('.hub-btn[data-panel="puzle"]').classList.toggle('has-new', pending.size > 0);
    $('#puzle-sub').textContent = done ? 'Completo' : `${n} de ${DIAS.length} piezas`;
    $('#puzle').classList.toggle('complete', done && !pending.size);
    $('#puzle-text').textContent = done && !pending.size ? ((C.puzle && C.puzle.texto) || '') : '';
  }

  // flip the newly won pieces once the puzzle is actually on screen
  let flipping = false;
  function flipPending() {
    if (!pending.size || flipping || document.body.classList.contains('sheet-open')) return;
    const card = $('#puzle-card');
    const r = card.getBoundingClientRect();
    if (r.top > innerHeight * .8 || r.bottom < innerHeight * .2) return;
    flipping = true;
    const seen = new Set(load(key('puzle'), []));
    const list = [...pending];
    pending.clear();
    list.forEach((day, i) => {
      setTimeout(() => {
        const el = $(`.pz[data-day="${day}"]`);
        if (!el) return;
        el.classList.add('on', 'flip');
        vibrate(12);
        const b = el.getBoundingClientRect();
        fx() && fx().sparkle(b.left + b.width / 2, b.top + b.height / 2, 8);
        seen.add(day);
        save(key('puzle'), [...seen]);
        if (i === list.length - 1) {
          flipping = false;
          $('.hub-btn[data-panel="puzle"]').classList.remove('has-new');
          const wasDone = $('#puzle').classList.contains('complete');
          updatePuzzleText();
          if (!wasDone && $('#puzle').classList.contains('complete')) {
            setTimeout(() => { const p = $('#puzle').getBoundingClientRect(); fx() && fx().confetti(p.left + p.width / 2, p.top + p.height / 3, 200); vibrate([30, 50, 30, 50, 80]); }, 700);
          }
        }
      }, 350 + i * 280);
    });
  }

  /* ---------- Full-screen panels (puzzle, arcade) ---------- */

  let openPanel = null;
  function juegosText() {
    const st = load('adv-arcade', {});
    const n = (st.superados || []).length;
    const total = (window.ADV_ARCADE && window.ADV_ARCADE.list.length) || 20;
    $('#hub-juegos').textContent = n ? `${n} de ${total} superados` : `${total} minijuegos`;
  }
  function showPanel(id) {
    const el = $('#panel-' + id);
    if (!el || openPanel) return;
    openPanel = el;
    el.hidden = false;
    $('.panel-scroll', el).scrollTop = 0;
    document.body.style.overflow = 'hidden';
    // the page behind is covered: the snow can rest
    document.dispatchEvent(new CustomEvent('adv:sheet', { detail: true }));
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show')));
    if (id === 'puzle') setTimeout(flipPending, 650);
  }
  function hidePanel() {
    const el = openPanel;
    if (!el) return;
    openPanel = null;
    el.classList.remove('show');
    document.body.style.overflow = '';
    document.dispatchEvent(new CustomEvent('adv:sheet', { detail: false }));
    setTimeout(() => { if (openPanel !== el) el.hidden = true; }, 420);
    juegosText();
  }

  /* ---------- Wiring ---------- */

  function refreshAll() { renderWalletBtn(); renderPuzzle(); juegosText(); }

  document.addEventListener('adv:ready', () => {
    A = window.ADV_API;
    refreshAll();
    $('#wallet-btn').addEventListener('click', () => {
      window.ADV_SHOW(walletHTML().replace(/^<div class="fade-in wallet">/, '<div class="wallet">'));
    });
    $('#sheet-body').addEventListener('click', onWalletClick);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((en) => { if (en[0].isIntersecting) setTimeout(flipPending, 250); }, { threshold: .35 }).observe($('#puzle-card'));
    }
    $('#panel-puzle .panel-scroll').addEventListener('scroll', () => { if (pending.size) flipPending(); }, { passive: true });
    document.querySelectorAll('.hub-btn').forEach((b) => b.addEventListener('click', () => showPanel(b.dataset.panel)));
    document.querySelectorAll('[data-close-panel]').forEach((b) => b.addEventListener('click', hidePanel));
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && openPanel && $('#sheet').hidden && $('#game').hidden) hidePanel();
    });
    document.addEventListener('adv:game', (e) => { if (!e.detail) juegosText(); });
  });
  document.addEventListener('adv:opened', (e) => {
    if (!A) return;
    pending.add(e.detail);
    renderWalletBtn();
    updatePuzzleText();
  });
  document.addEventListener('adv:sheet', (e) => { if (!e.detail && A) setTimeout(flipPending, 900); });
  document.addEventListener('adv:reset', () => {
    if (!A) return;
    save(key('vales'), {});
    save(key('puzle'), []);
    pending = new Set();
    refreshAll();
  });
})();
