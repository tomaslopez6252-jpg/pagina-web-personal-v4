// AGENCIA FLOW — efectos (loader, line-reveal, liquid-reveal, nav overlay, modal)

document.addEventListener('DOMContentLoaded', () => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ================= LOADER ================= */
  const loader = document.getElementById('flowLoader');
  if (loader) {
    document.documentElement.style.overflow = 'hidden';
    const fill = document.getElementById('loaderFill');
    const count = document.getElementById('loaderCount');
    const FILL_MS = reduceMotion ? 1 : 1200;
    const start = performance.now();
    const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    function tick(now) {
      const t = Math.min((now - start) / FILL_MS, 1);
      const p = Math.round(easeInOutCubic(t) * 100);
      if (fill) fill.style.width = p + '%';
      if (count) count.textContent = String(p).padStart(3, '0');
      if (t < 1) requestAnimationFrame(tick);
      else finish();
    }
    requestAnimationFrame(tick);

    function finish() {
      loader.classList.add('exit');
      setTimeout(() => {
        document.documentElement.style.overflow = '';
        loader.remove();
        document.body.classList.add('loaded');
        runHeroReveal();
      }, reduceMotion ? 0 : 700);
    }
  } else {
    document.body.classList.add('loaded');
    runHeroReveal();
  }

  /* ================= LINE REVEAL ================= */
  // Wrap text of elements marked [data-line-reveal] into per-line spans.
  function splitLines(el) {
    const text = el.textContent.trim();
    // Preserve any <br> structure by splitting on manual markers if present,
    // otherwise treat the whole thing as a single line.
    const raw = el.getAttribute('data-lines');
    const lines = raw ? raw.split('|') : [text];
    el.textContent = '';
    lines.forEach((line, i) => {
      const wrap = document.createElement('span');
      wrap.className = 'lr-wrap';
      const inner = document.createElement('span');
      inner.className = 'lr-inner';
      inner.textContent = line;
      inner.style.transitionDelay = (i * 110) + 'ms';
      wrap.appendChild(inner);
      el.appendChild(wrap);
      if (i < lines.length - 1) el.appendChild(document.createElement('br'));
    });
  }
  document.querySelectorAll('[data-line-reveal]').forEach(splitLines);

  function runHeroReveal() {
    document.querySelectorAll('.hero-v2-title .lr-inner').forEach((el) => {
      el.classList.add('in');
    });
  }

  const lineIO = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.querySelectorAll('.lr-inner').forEach((el) => el.classList.add('in'));
      lineIO.unobserve(entry.target);
    });
  }, { threshold: 0.2 });
  // Any heading containing manual or auto-split lr-inner spans, outside the hero
  // (the hero title reveals immediately once the loader exits, handled in runHeroReveal).
  document.querySelectorAll('h1, h2, h3').forEach((el) => {
    if (el.classList.contains('hero-v2-title')) return;
    if (el.querySelector('.lr-inner')) lineIO.observe(el);
  });

  /* ================= WORD REVEAL ================= */
  document.querySelectorAll('[data-word-reveal]').forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    words.forEach((w, i) => {
      const span = document.createElement('span');
      span.className = 'wr-word';
      span.textContent = w + (i < words.length - 1 ? '\u00A0' : '');
      span.style.transitionDelay = (i * 30) + 'ms';
      el.appendChild(span);
    });
  });
  const wordIO = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.querySelectorAll('.wr-word').forEach((w) => w.classList.add('in'));
      wordIO.unobserve(entry.target);
    });
  }, { threshold: 0.2 });
  document.querySelectorAll('[data-word-reveal]').forEach((el) => wordIO.observe(el));

  /* ================= LIQUID REVEAL ================= */
  const liquidFrame = document.querySelector('.liquid-frame');
  if (liquidFrame && !reduceMotion) {
    const base = liquidFrame.querySelector('img.liquid-base');
    const canvas = liquidFrame.querySelector('canvas.liquid-canvas');
    const afterSrc = liquidFrame.getAttribute('data-reveal-src');
    if (canvas && afterSrc) {
      const ctx = canvas.getContext('2d');
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = afterSrc;

      const brushRadius = 110;
      const decay = 0.018;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const cover = document.createElement('canvas');
      const coverCtx = cover.getContext('2d');
      const brush = document.createElement('canvas');
      const brushCtx = brush.getContext('2d');
      let radius = brushRadius * dpr;

      function drawCover() {
        if (!img.complete || !img.naturalWidth) return;
        const cw = cover.width, ch = cover.height;
        const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
        const sw = img.naturalWidth * scale, sh = img.naturalHeight * scale;
        coverCtx.clearRect(0, 0, cw, ch);
        coverCtx.drawImage(img, (cw - sw) / 2, (ch - sh) / 2, sw, sh);
      }
      img.onload = drawCover;

      function sizeCanvas() {
        const rect = liquidFrame.getBoundingClientRect();
        canvas.width = Math.max(1, Math.round(rect.width * dpr));
        canvas.height = Math.max(1, Math.round(rect.height * dpr));
        cover.width = canvas.width;
        cover.height = canvas.height;
        drawCover();
        const diam = Math.ceil(radius * 2);
        brush.width = diam;
        brush.height = diam;
      }
      new ResizeObserver(sizeCanvas).observe(liquidFrame);
      sizeCanvas();

      let last = null, points = [], idle = 0;

      liquidFrame.addEventListener('pointermove', (e) => {
        const r = liquidFrame.getBoundingClientRect();
        const x = (e.clientX - r.left) * dpr, y = (e.clientY - r.top) * dpr;
        if (last) {
          const dx = x - last.x, dy = y - last.y;
          const dist = Math.hypot(dx, dy);
          const step = Math.max(radius * 0.3, 1);
          const n = Math.min(Math.ceil(dist / step), 60);
          for (let i = 1; i <= n; i++) points.push({ x: last.x + dx * (i / n), y: last.y + dy * (i / n) });
        } else {
          points.push({ x, y });
        }
        last = { x, y };
      });
      liquidFrame.addEventListener('pointerleave', () => { last = null; });

      function stamp(x, y) {
        const diam = brush.width, c = diam / 2;
        brushCtx.clearRect(0, 0, diam, diam);
        brushCtx.globalCompositeOperation = 'source-over';
        const grad = brushCtx.createRadialGradient(c, c, 0, c, c, c);
        grad.addColorStop(0, 'rgba(255,255,255,1)');
        grad.addColorStop(0.55, 'rgba(255,255,255,0.82)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        brushCtx.fillStyle = grad;
        brushCtx.fillRect(0, 0, diam, diam);
        brushCtx.globalCompositeOperation = 'source-in';
        brushCtx.drawImage(cover, x - c, y - c, diam, diam, 0, 0, diam, diam);
        ctx.globalCompositeOperation = 'source-over';
        ctx.drawImage(brush, x - c, y - c);
      }

      function raf() {
        if (points.length) idle = 0; else idle++;
        if (idle <= 120) {
          const drawing = points.length > 0;
          const fade = drawing ? decay : Math.min(decay + idle * 0.004, 0.5);
          ctx.globalCompositeOperation = 'destination-out';
          ctx.fillStyle = `rgba(0,0,0,${fade})`;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          if (drawing) { points.forEach((p) => stamp(p.x, p.y)); points = []; }
          if (idle === 120) ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        requestAnimationFrame(raf);
      }
      requestAnimationFrame(raf);
    }
  }

  /* ================= NAV OVERLAY ================= */
  const navOverlay = document.getElementById('navOverlay');
  const menuTrigger = document.getElementById('menuTrigger');
  const navClose = document.getElementById('navovClose');
  function openNav() {
    if (!navOverlay) return;
    navOverlay.classList.add('open');
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(() => requestAnimationFrame(() => navOverlay.classList.add('show')));
  }
  function closeNav() {
    if (!navOverlay) return;
    navOverlay.classList.remove('show');
    document.documentElement.style.overflow = '';
    setTimeout(() => navOverlay.classList.remove('open'), 450);
  }
  if (menuTrigger) menuTrigger.addEventListener('click', openNav);
  if (navClose) navClose.addEventListener('click', closeNav);
  document.querySelectorAll('.navov-item[data-open-modal]').forEach((btn) => {
    btn.addEventListener('click', (e) => { e.preventDefault(); closeNav(); setTimeout(openModal, 250); });
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navOverlay && navOverlay.classList.contains('open')) closeNav();
  });

  /* ================= CONTACT MODAL ================= */
  const modalBackdrop = document.getElementById('flowModalBackdrop');
  const modalFormWrap = document.getElementById('flowModalFormWrap');
  const modalSuccess = document.getElementById('flowModalSuccess');
  const requestForm = document.getElementById('flowRequestForm');
  const submitBtn = document.getElementById('flowSubmitBtn');

  function openModal() {
    if (!modalBackdrop) return;
    modalBackdrop.classList.add('open');
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(() => requestAnimationFrame(() => modalBackdrop.classList.add('show')));
  }
  function closeModal() {
    if (!modalBackdrop) return;
    modalBackdrop.classList.remove('show');
    document.documentElement.style.overflow = '';
    setTimeout(() => {
      modalBackdrop.classList.remove('open');
      if (modalFormWrap) modalFormWrap.classList.remove('hide');
      if (modalSuccess) modalSuccess.classList.remove('show');
      if (requestForm) requestForm.reset();
      if (submitBtn) submitBtn.textContent = 'Enviar mensaje →';
    }, 300);
  }
  document.querySelectorAll('[data-open-modal]').forEach((el) => {
    el.addEventListener('click', (e) => { e.preventDefault(); openModal(); });
  });
  document.querySelectorAll('[data-close-modal]').forEach((el) => el.addEventListener('click', closeModal));
  if (modalBackdrop) modalBackdrop.addEventListener('click', (e) => { if (e.target === modalBackdrop) closeModal(); });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalBackdrop && modalBackdrop.classList.contains('open')) closeModal();
  });
  if (requestForm) {
    requestForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (submitBtn) submitBtn.textContent = 'Enviando…';
      setTimeout(() => {
        if (modalFormWrap) modalFormWrap.classList.add('hide');
        if (modalSuccess) modalSuccess.classList.add('show');
      }, 650);
    });
  }
});
