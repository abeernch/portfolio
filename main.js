/* ============================================
   ABEER NASIR CHAUDHRY — Portfolio
   Shared interactive behavior
   ============================================ */
(function () {
  'use strict';

  /* ---------- Mobile menu ---------- */
  const navToggle = document.querySelector('.nav-toggle');
  const navLinks = document.getElementById('navLinks');
  if (navToggle && navLinks) {
    const setMenu = (open) => {
      navLinks.classList.toggle('open', open);
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      document.body.classList.toggle('menu-open', open);
    };
    navToggle.addEventListener('click', () => setMenu(!navLinks.classList.contains('open')));
    navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navLinks.classList.contains('open')) { setMenu(false); navToggle.focus(); }
    });
    window.addEventListener('resize', () => { if (window.innerWidth >= 900) setMenu(false); });
  }

  /* ---------- Header shadow on scroll ---------- */
  const header = document.querySelector('.site-header');
  const onScroll = () => {
    if (!header) return;
    if (window.scrollY > 8) header.classList.add('scrolled');
    else header.classList.remove('scrolled');
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Section stage transitions ---------- */
  const stages = document.querySelectorAll('main > section');
  if (stages.length && 'IntersectionObserver' in window) {
    const stageIO = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('stage-in');
          stageIO.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
    stages.forEach(s => {
      // First section (hero) is already visible — flag immediately.
      if (s === stages[0]) { s.classList.add('stage-in'); return; }
      stageIO.observe(s);
    });
  } else {
    stages.forEach(s => s.classList.add('stage-in'));
  }

  /* ---------- Reveal-on-scroll ---------- */
  const revealEls = document.querySelectorAll('.reveal, .reveal-stagger');
  if ('IntersectionObserver' in window && revealEls.length) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('in'));
  }

  /* ---------- Active nav link based on section in view ---------- */
  const sectionLinks = document.querySelectorAll('.nav-links a[href^="#"]');
  if (sectionLinks.length && 'IntersectionObserver' in window) {
    const map = {};
    sectionLinks.forEach(l => map[l.getAttribute('href').slice(1)] = l);
    const ids = Object.keys(map);
    const sections = ids.map(id => document.getElementById(id)).filter(Boolean);

    const navIO = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          sectionLinks.forEach(a => a.classList.remove('active'));
          const link = map[e.target.id];
          if (link) link.classList.add('active');
        }
      });
    }, { rootMargin: '-40% 0px -50% 0px', threshold: 0 });

    sections.forEach(s => navIO.observe(s));
  }

  /* ---------- Experience: expand and collapse roles ---------- */
  document.querySelectorAll('.role-head').forEach(btn => {
    btn.addEventListener('click', () => {
      const role = btn.closest('.role');
      const open = !role.classList.contains('is-open');
      role.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });

  /* ---------- Projects: filter and show more ---------- */
  const workFilter = document.getElementById('workFilter');
  const projectList = document.getElementById('projectList');
  if (workFilter && projectList) {
    const items = Array.from(projectList.querySelectorAll('.project'));
    const countEl = document.getElementById('workCount');
    const moreBtn = document.getElementById('moreProjects');
    const LIMIT = 8;
    let cat = 'all';
    let expanded = false;
    const render = (animate) => {
      const matches = items.filter(it => cat === 'all' || it.dataset.cat === cat);
      const limited = cat === 'all' && !expanded;
      items.forEach(it => {
        const idx = matches.indexOf(it);
        const show = idx !== -1 && (!limited || idx < LIMIT);
        const wasHidden = it.hidden;
        it.hidden = !show;
        it.classList.toggle('is-new', !!(animate && show && wasHidden));
      });
      if (countEl) countEl.textContent = matches.length;
      if (moreBtn) {
        const row = moreBtn.parentElement;
        row.hidden = !(cat === 'all' && matches.length > LIMIT);
        moreBtn.textContent = expanded ? 'Show fewer projects' : 'Show all ' + matches.length + ' projects';
        moreBtn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      }
    };
    workFilter.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        workFilter.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
        cat = btn.dataset.cat;
        render(true);
      });
    });
    if (moreBtn) moreBtn.addEventListener('click', () => {
      expanded = !expanded;
      render(expanded);
      if (!expanded) document.getElementById('work').scrollIntoView({ block: 'start' });
    });
    render(false);
  }

  /* ---------- Live TDoA figure on the home page ----------
     Receivers S1..S3 are fixed. For an emitter E the time differences are
     d_i1 = (|E - S_i| - |E - S1|) / c. Each d_i1 defines one hyperbola branch.
     The candidate positions solve the closed-form quadratic in r1 = |P - S1|:
       2 S_i.P = |S_i|^2 - d_i^2 - 2 r1 d_i  (S1 at the origin, i = 2, 3)
       P = alpha + r1 beta,  (beta.beta - 1) r1^2 + 2 alpha.beta r1 + alpha.alpha = 0
     Both positive roots that reproduce the measured differences are drawn. */
  (function tdoaFigure() {
    const canvas = document.getElementById('tdoaCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const KM = 44;                 // plot spans 44 km across
    const C = 299792.458;          // km per second
    const S = [[-7, -5], [8, -6], [0, 7]];       // receivers in km, S1 first
    let E = [14, 4];               // emitter in km
    let W = 0, H = 0, scale = 1, dpr = 1;
    const out = {
      d21: document.getElementById('tdoaD21'),
      d31: document.getElementById('tdoaD31'),
      roots: document.getElementById('tdoaRoots')
    };
    const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const toPx = (p) => [W / 2 + p[0] * scale, H / 2 - p[1] * scale];
    const toKm = (x, y) => [(x - W / 2) / scale, -(y - H / 2) / scale];

    function size() {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      scale = W / KM;
    }

    // One branch of |P - Si| - |P - S1| = d, traced in the frame of the two foci.
    function branch(Si, d) {
      const S1 = S[0];
      const cx = (S1[0] + Si[0]) / 2, cy = (S1[1] + Si[1]) / 2;
      const f = dist(S1, Si) / 2;
      const ang = Math.atan2(Si[1] - S1[1], Si[0] - S1[0]);
      const a = d / 2;
      if (Math.abs(a) >= f) return [];
      const b = Math.sqrt(f * f - a * a);
      const pts = [];
      for (let t = -3.2; t <= 3.2; t += 0.04) {
        const lx = -a * Math.cosh(t), ly = b * Math.sinh(t);
        pts.push([cx + lx * Math.cos(ang) - ly * Math.sin(ang), cy + lx * Math.sin(ang) + ly * Math.cos(ang)]);
      }
      return pts;
    }

    function solve(d2, d3) {
      const S1 = S[0];
      const s2 = [S[1][0] - S1[0], S[1][1] - S1[1]], s3 = [S[2][0] - S1[0], S[2][1] - S1[1]];
      const m = [[2 * s2[0], 2 * s2[1]], [2 * s3[0], 2 * s3[1]]];
      const det = m[0][0] * m[1][1] - m[0][1] * m[1][0];
      if (Math.abs(det) < 1e-9) return [];
      const inv = [[m[1][1] / det, -m[0][1] / det], [-m[1][0] / det, m[0][0] / det]];
      const u = [s2[0] ** 2 + s2[1] ** 2 - d2 * d2, s3[0] ** 2 + s3[1] ** 2 - d3 * d3];
      const v = [-2 * d2, -2 * d3];
      const al = [inv[0][0] * u[0] + inv[0][1] * u[1], inv[1][0] * u[0] + inv[1][1] * u[1]];
      const be = [inv[0][0] * v[0] + inv[0][1] * v[1], inv[1][0] * v[0] + inv[1][1] * v[1]];
      const A = be[0] ** 2 + be[1] ** 2 - 1, B = 2 * (al[0] * be[0] + al[1] * be[1]), Cc = al[0] ** 2 + al[1] ** 2;
      const roots = [];
      if (Math.abs(A) < 1e-9) { roots.push(-Cc / B); }
      else {
        const disc = B * B - 4 * A * Cc;
        if (disc < 0) return [];
        const q = Math.sqrt(disc);
        roots.push((-B + q) / (2 * A), (-B - q) / (2 * A));
      }
      const sols = [];
      roots.forEach(r1 => {
        if (!(r1 > 0)) return;
        const P = [S1[0] + al[0] + r1 * be[0], S1[1] + al[1] + r1 * be[1]];
        const ok = Math.abs(dist(P, S[1]) - dist(P, S1) - d2) < 1e-3 && Math.abs(dist(P, S[2]) - dist(P, S1) - d3) < 1e-3;
        if (ok) sols.push(P);
      });
      return sols;
    }

    function line(pts, color, width, dash) {
      if (pts.length < 2) return;
      ctx.beginPath();
      pts.forEach((p, i) => { const q = toPx(p); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); });
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]);
    }

    function draw() {
      const grid = css('--plot-grid'), ink = css('--plot-ink'), accent = css('--accent'), ink3 = css('--ink-3'), paper = css('--paper');
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = grid; ctx.lineWidth = 1;
      for (let k = -20; k <= 20; k += 5) {
        const x = W / 2 + k * scale, y = H / 2 - k * scale;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
      const d2 = dist(E, S[1]) - dist(E, S[0]);
      const d3 = dist(E, S[2]) - dist(E, S[0]);
      line(branch(S[1], d2), accent, 2);
      line(branch(S[2], d3), ink, 2, [6, 5]);
      const sols = solve(d2, d3);
      const second = sols.filter(P => dist(P, E) > 0.05);
      second.forEach(P => {
        const q = toPx(P);
        ctx.beginPath(); ctx.arc(q[0], q[1], 7, 0, Math.PI * 2);
        ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
      });
      ctx.font = '600 12px ' + css('--font');
      ctx.textBaseline = 'middle';
      S.forEach((s, i) => {
        const q = toPx(s);
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.moveTo(q[0], q[1] - 7); ctx.lineTo(q[0] + 6.5, q[1] + 5); ctx.lineTo(q[0] - 6.5, q[1] + 5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = ink3; ctx.fillText('S' + (i + 1), q[0] + 10, q[1]);
      });
      const e = toPx(E);
      ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(e[0], e[1], 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = paper; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = ink3; ctx.font = '500 11px ' + css('--font');
      ctx.fillText('5 km grid', 10, H - 12);
      const us = (km) => (km / C * 1e6);
      const fmt = (x) => (x >= 0 ? '+' : '\u2212') + Math.abs(x).toFixed(1) + ' \u00b5s';
      if (out.d21) out.d21.textContent = fmt(us(d2));
      if (out.d31) out.d31.textContent = fmt(us(d3));
      if (out.roots) out.roots.textContent = second.length ? '2, ambiguous' : '1, unique';
    }

    function setFromEvent(ev) {
      const r = canvas.getBoundingClientRect();
      const p = toKm(ev.clientX - r.left, ev.clientY - r.top);
      E = [Math.max(-21.5, Math.min(21.5, p[0])), Math.max(-16, Math.min(16, p[1]))];
      draw();
    }
    let dragging = false;
    canvas.addEventListener('pointerdown', (ev) => { dragging = true; canvas.setPointerCapture(ev.pointerId); setFromEvent(ev); });
    canvas.addEventListener('pointermove', (ev) => { if (dragging) setFromEvent(ev); });
    const stop = () => { dragging = false; };
    canvas.addEventListener('pointerup', stop);
    canvas.addEventListener('pointercancel', stop);
    canvas.addEventListener('keydown', (ev) => {
      const step = ev.shiftKey ? 2 : 0.5;
      const k = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[ev.key];
      if (!k) return;
      ev.preventDefault();
      E = [Math.max(-21.5, Math.min(21.5, E[0] + k[0])), Math.max(-16, Math.min(16, E[1] + k[1]))];
      draw();
    });
    const redraw = () => { size(); draw(); };
    window.addEventListener('resize', redraw);
    document.addEventListener('themechange', draw);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
    redraw();
  })();

  /* ---------- Footer year ---------- */
  const yr = document.getElementById('footerYear');
  if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- Theme toggle ---------- */
  const themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
      document.dispatchEvent(new Event('themechange'));
    });
  }

  /* ---------- Animated stat counters ---------- */
  const counters = document.querySelectorAll('[data-counter]');
  if (counters.length && 'IntersectionObserver' in window) {
    const cIO = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const el = entry.target;
          const target = parseFloat(el.dataset.counter);
          const dec = parseInt(el.dataset.decimals || '0', 10);
          const dur = parseInt(el.dataset.duration || '1400', 10);
          const start = performance.now();
          function step(now) {
            const t = Math.min(1, (now - start) / dur);
            const eased = 1 - Math.pow(1 - t, 3);
            const value = target * eased;
            el.textContent = value.toLocaleString('en-US', {
              minimumFractionDigits: dec, maximumFractionDigits: dec
            });
            if (t < 1) requestAnimationFrame(step);
          }
          requestAnimationFrame(step);
          cIO.unobserve(el);
        }
      });
    }, { threshold: 0.4 });
    counters.forEach(c => cIO.observe(c));
  }

  /* ---------- Photography lightbox ---------- */
  const lightbox = document.querySelector('.lightbox');
  if (lightbox) {
    const lbImg = lightbox.querySelector('img');
    const lbPlace = lightbox.querySelector('.lb-place');
    const lbDate = lightbox.querySelector('.lb-date');
    const lbExif = lightbox.querySelector('.lb-exif');

    document.querySelectorAll('.photo').forEach(p => {
      p.addEventListener('click', () => {
        const img = p.querySelector('img');
        if (!img) return;
        lbImg.src = img.src;
        lbImg.alt = img.alt || '';
        if (lbPlace) lbPlace.textContent = p.dataset.place || '';
        if (lbDate)  lbDate.textContent  = p.dataset.date || '';
        if (lbExif)  lbExif.textContent  = p.dataset.exif || '';
        lightbox.classList.add('open');
        document.body.style.overflow = 'hidden';
      });
    });

    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox || e.target.classList.contains('lightbox-close')) {
        lightbox.classList.remove('open');
        document.body.style.overflow = '';
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && lightbox.classList.contains('open')) {
        lightbox.classList.remove('open');
        document.body.style.overflow = '';
      }
    });
  }

  /* ---------- Photography filter ---------- */
  const galleryFilters = document.querySelectorAll('.gallery-filters .filter-btn');
  const photos = document.querySelectorAll('.photo[data-region]');
  const galleryCount = document.querySelector('.gallery-count');

  function updateCount() {
    if (!galleryCount) return;
    const visible = Array.from(photos).filter(p => !p.classList.contains('dim')).length;
    galleryCount.textContent = visible;
  }

  galleryFilters.forEach(btn => {
    btn.addEventListener('click', () => {
      galleryFilters.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const filter = btn.dataset.filter;
      photos.forEach(p => {
        const match = filter === 'all' || p.dataset.region === filter;
        p.classList.toggle('dim', !match);
      });
      updateCount();
    });
  });

  // ---------- Language proficiency bar animation ----------
  // Bars start at width 0; when their card scrolls into view, expand to target %.
  const langBars = document.querySelectorAll('.lang-skill .bar-fill');
  if (langBars.length && 'IntersectionObserver' in window) {
    // store target then zero out
    langBars.forEach(b => {
      const target = b.style.getPropertyValue('--pct');
      b.dataset.targetPct = target;
      b.style.setProperty('--pct', '0%');
    });
    const langIO = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const card = entry.target;
          card.querySelectorAll('.bar-fill').forEach(b => {
            // small stagger
            const idx = Array.from(b.closest('.lang-breakdown').querySelectorAll('.bar-fill')).indexOf(b);
            setTimeout(() => {
              b.style.setProperty('--pct', b.dataset.targetPct);
            }, 150 + idx * 120);
          });
          langIO.unobserve(card);
        }
      });
    }, { threshold: 0.4 });
    document.querySelectorAll('.lang-card').forEach(c => langIO.observe(c));
  }

})();
