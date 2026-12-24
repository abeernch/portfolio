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

/* =====================================================================
   Reading progress line, BibTeX panels, and live paper animations.
   Each block is guarded so the file stays safe on every page.
   ===================================================================== */
(function () {
  'use strict';
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var css = function (n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); };

  /* ---------- Reading progress: grows with the scroll position ---------- */
  (function progress() {
    var bar = document.createElement('div');
    bar.className = 'scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    var tick = false;
    var update = function () {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, window.scrollY / h) : 0) + ')';
      tick = false;
    };
    window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update);
    update();
  })();

  /* ---------- Publications: BibTeX toggle and copy ---------- */
  document.querySelectorAll('[data-bib-toggle]').forEach(function (btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    if (!panel) return;
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      panel.hidden = !open;
    });
  });
  document.querySelectorAll('.bib-copy').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var pre = btn.parentElement.querySelector('pre');
      var text = pre ? pre.textContent : '';
      var done = function () {
        var label = btn.querySelector('span');
        btn.classList.add('is-done');
        btn.querySelector('use').setAttribute('href', '#i-check');
        if (label) label.textContent = 'Copied';
        setTimeout(function () {
          btn.classList.remove('is-done');
          btn.querySelector('use').setAttribute('href', '#i-copy');
          if (label) label.textContent = 'Copy';
        }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () {});
      else {
        var r = document.createRange(); r.selectNodeContents(pre);
        var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
        try { document.execCommand('copy'); done(); } catch (e) {}
        sel.removeAllRanges();
      }
    });
  });

  /* ---------- Shared TDoA geometry for the paper animations ----------
     Receivers S1..S3 in km, S1 is the reference. For an emitter E the range
     differences are d_i = |E - S_i| - |E - S1|. The closed form reduces to the
     quadratic lambda2 r^2 + lambda1 r + lambda0 = 0 in r = |P - S1| with
     P = S1 + alpha + r beta, lambda2 = beta.beta - 1 (the kappa of the paper). */
  var S = [[-7, -5], [8, -6], [0, 7]];
  var dist = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  var meas = function (E) { return [dist(E, S[1]) - dist(E, S[0]), dist(E, S[2]) - dist(E, S[0])]; };
  var s2 = [S[1][0] - S[0][0], S[1][1] - S[0][1]], s3 = [S[2][0] - S[0][0], S[2][1] - S[0][1]];
  var det = 4 * (s2[0] * s3[1] - s2[1] * s3[0]);
  var Mi = [[2 * s3[1] / det, -2 * s2[1] / det], [-2 * s3[0] / det, 2 * s2[0] / det]];
  function linear(d) {
    var u = [s2[0] * s2[0] + s2[1] * s2[1] - d[0] * d[0], s3[0] * s3[0] + s3[1] * s3[1] - d[1] * d[1]];
    var v = [-2 * d[0], -2 * d[1]];
    return {
      al: [Mi[0][0] * u[0] + Mi[0][1] * u[1], Mi[1][0] * u[0] + Mi[1][1] * u[1]],
      be: [Mi[0][0] * v[0] + Mi[0][1] * v[1], Mi[1][0] * v[0] + Mi[1][1] * v[1]]
    };
  }
  function kappaOf(d) { var L = linear(d); return L.be[0] * L.be[0] + L.be[1] * L.be[1] - 1; }
  /* Both formula-ordered roots, m = 1 (+sqrt) and m = 2 (-sqrt), with feasibility. */
  function roots(d) {
    var L = linear(d), al = L.al, be = L.be;
    var A = be[0] * be[0] + be[1] * be[1] - 1, B = 2 * (al[0] * be[0] + al[1] * be[1]), C = al[0] * al[0] + al[1] * al[1];
    var disc = B * B - 4 * A * C;
    if (disc < 0 || Math.abs(A) < 1e-12) return null;
    var q = Math.sqrt(disc);
    return [(-B + q) / (2 * A), (-B - q) / (2 * A)].map(function (r) {
      var P = [S[0][0] + al[0] + r * be[0], S[0][1] + al[1] + r * be[1]];
      var ok = r > 0 && Math.abs(dist(P, S[1]) - dist(P, S[0]) - d[0]) < 1e-6 && Math.abs(dist(P, S[2]) - dist(P, S[0]) - d[1]) < 1e-6;
      return { r: r, P: P, ok: ok };
    });
  }
  function gdop(E) {
    var u = S.map(function (s) { var n = dist(E, s); return [(E[0] - s[0]) / n, (E[1] - s[1]) / n]; });
    var h1 = [u[1][0] - u[0][0], u[1][1] - u[0][1]], h2 = [u[2][0] - u[0][0], u[2][1] - u[0][1]];
    var a = h1[0] * h1[0] + h2[0] * h2[0], b = h1[0] * h1[1] + h2[0] * h2[1], c = h1[1] * h1[1] + h2[1] * h2[1];
    var dt = a * c - b * b;
    return dt <= 1e-12 ? Infinity : Math.sqrt((a + c) / dt);
  }
  var gauss = function () { var u = 1 - Math.random(), v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  /* Hyperbola branch |P - Si| - |P - S1| = d, traced in the frame of its foci. */
  function branch(i, d) {
    var a0 = S[0], ai = S[i], cx = (a0[0] + ai[0]) / 2, cy = (a0[1] + ai[1]) / 2, f = dist(a0, ai) / 2;
    var ang = Math.atan2(ai[1] - a0[1], ai[0] - a0[0]), a = d / 2;
    if (Math.abs(a) >= f) return [];
    var b = Math.sqrt(f * f - a * a), pts = [];
    for (var t = -3.4; t <= 3.4; t += 0.04) {
      var lx = -a * Math.cosh(t), ly = b * Math.sinh(t);
      pts.push([cx + lx * Math.cos(ang) - ly * Math.sin(ang), cy + lx * Math.sin(ang) + ly * Math.cos(ang)]);
    }
    return pts;
  }

  /* ---------- Animation host: sizing, view, visibility, play/pause ---------- */
  function host(fig, view, api) {
    var canvas = fig.querySelector('canvas'), ctx = canvas.getContext('2d');
    var btn = fig.querySelector('[data-anim-toggle]');
    var W = 0, H = 0, sc = 1, running = !reduceMotion, visible = false, raf = 0, last = 0, acc = 0;
    var self = {
      ctx: ctx,
      px: function (p) { return [(p[0] - view.x0) * sc, H - (p[1] - view.y0) * sc]; },
      km: function (x, y) { return [view.x0 + x / sc, view.y0 + (H - y) / sc]; },
      size: function () { return { W: W, H: H, sc: sc }; },
      inView: function (p) { return p[0] >= view.x0 && p[0] <= view.x1 && p[1] >= view.y0 && p[1] <= view.y1; }
    };
    function resize() {
      var r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height; if (!W || !H) return;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sc = Math.min(W / (view.x1 - view.x0), H / (view.y1 - view.y0));
      if (api.resize) api.resize(self);
      api.draw(self);
    }
    function frame(ts) {
      raf = 0;
      if (!running || !visible) return;
      if (!last) last = ts;
      acc += Math.min(ts - last, 200); last = ts;
      while (acc >= 50) { api.step(self); acc -= 50; }   // 20 measurement epochs per second
      api.draw(self);
      raf = requestAnimationFrame(frame);
    }
    function kick() { if (running && visible && !raf) { last = 0; raf = requestAnimationFrame(frame); } }
    function setBtn() {
      if (!btn) return;
      btn.setAttribute('aria-label', running ? 'Pause animation' : 'Play animation');
      btn.querySelector('use').setAttribute('href', running ? '#i-pause' : '#i-play');
    }
    if (btn) btn.addEventListener('click', function () { running = !running; setBtn(); kick(); });
    setBtn();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; kick(); }, { threshold: 0.15 }).observe(canvas);
    } else { visible = true; }
    window.addEventListener('resize', resize);
    document.addEventListener('themechange', function () { if (api.resize) api.resize(self); api.draw(self); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { api.draw(self); });
    for (var k = 0; k < 40; k++) api.step(self);   // start with trails and statistics warmed up
    resize(); kick();
    return self;
  }

  function drawGrid(h, step) {
    var c = h.ctx, z = h.size();
    c.clearRect(0, 0, z.W, z.H);
    c.strokeStyle = css('--plot-grid'); c.lineWidth = 1;
    var tl = h.km(0, 0), br = h.km(z.W, z.H);
    for (var x = Math.ceil(tl[0] / step) * step; x <= br[0]; x += step) { var p = h.px([x, 0]); c.beginPath(); c.moveTo(p[0], 0); c.lineTo(p[0], z.H); c.stroke(); }
    for (var y = Math.ceil(br[1] / step) * step; y <= tl[1]; y += step) { var q = h.px([0, y]); c.beginPath(); c.moveTo(0, q[1]); c.lineTo(z.W, q[1]); c.stroke(); }
  }
  function drawReceivers(h) {
    var c = h.ctx;
    c.font = '500 11px ' + css('--font'); c.textBaseline = 'middle';
    S.forEach(function (s, i) {
      var q = h.px(s);
      c.fillStyle = css('--plot-ink');
      c.beginPath(); c.moveTo(q[0], q[1] - 7); c.lineTo(q[0] + 6.5, q[1] + 5); c.lineTo(q[0] - 6.5, q[1] + 5); c.closePath(); c.fill();
      c.fillStyle = css('--ink-3'); c.fillText('S' + (i + 1), q[0] + 9, q[1]);
    });
  }
  function polyline(h, pts, color, width, dash) {
    if (pts.length < 2) return;
    var c = h.ctx; c.beginPath();
    pts.forEach(function (p, i) { var q = h.px(p); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); });
    c.strokeStyle = color; c.lineWidth = width; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]);
  }
  function dot(h, p, r, fill, stroke, sw) {
    var c = h.ctx, q = h.px(p); c.beginPath(); c.arc(q[0], q[1], r, 0, Math.PI * 2);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = sw || 2; c.stroke(); }
  }
  var set = function (el, text) { if (el) el.textContent = text; };

  /* ---------- TVSD: temporal-variability solution disambiguation ----------
     The emitter sweeps a path in the two-root region west of the array. At each
     epoch noisy range differences give both formula-ordered roots. TVSD measures
     d_m = |r_m[n] - r_m[n-1]|, smooths it as s_m = eta s_m + (1 - eta) d_m and
     selects argmax s_m: the more variable root, which the paper proves is the
     physical one. A "smoothest track" rule (argmin s_m) is scored alongside. */
  function tvsd(fig) {
    var SIG = 0.05, ETA = 0.9, N = 300;   // 50 m range-difference noise per epoch (about 167 ns)
    var path = [];
    for (var i = 0; i <= N; i++) { var t = i / N; path.push([-27 + 5 * t, -4.6 - 1.6 * Math.sin(Math.PI * t)]); }
    var k = 0, dir = 1, prev = null, s = [0, 0], trails = [[], []], cur = null, E = path[0];
    var n = 0, okT = 0, okS = 0, pick = 0;
    var out = {
      s1: fig.querySelector('[data-out="s1"]'), s2: fig.querySelector('[data-out="s2"]'),
      tv: fig.querySelector('[data-out="tvsd"]'), sm: fig.querySelector('[data-out="smooth"]')
    };
    host(fig, { x0: -31, x1: 12, y0: -15, y1: 11 }, {
      step: function () {
        k += dir; if (k >= N || k <= 0) dir = -dir;
        E = path[k];
        var d = meas(E), dn = [d[0] + SIG * gauss(), d[1] + SIG * gauss()];
        var rs = roots(dn);
        if (!rs || !rs[0].ok || !rs[1].ok) { prev = null; return; }
        cur = rs;
        if (prev) {
          for (var m = 0; m < 2; m++) s[m] = ETA * s[m] + (1 - ETA) * Math.abs(rs[m].r - prev[m]);
          pick = s[0] >= s[1] ? 0 : 1;
          var phys = dist(rs[0].P, E) < dist(rs[1].P, E) ? 0 : 1;
          n++; if (pick === phys) okT++; if ((1 - pick) === phys) okS++;
        }
        prev = [rs[0].r, rs[1].r];
        for (var j = 0; j < 2; j++) { trails[j].push(rs[j].P); if (trails[j].length > 28) trails[j].shift(); }
      },
      draw: function (h) {
        var c = h.ctx, accent = css('--accent'), ink = css('--plot-ink'), ink3 = css('--ink-3'), paper = css('--paper');
        drawGrid(h, 5);
        var d = meas(E);
        polyline(h, branch(1, d[0]), ink3, 1.25);
        polyline(h, branch(2, d[1]), ink3, 1.25, [5, 4]);
        polyline(h, path, css('--field-2'), 3);
        drawReceivers(h);
        for (var j = 0; j < 2; j++) {
          var col = j === pick ? accent : ink3;
          trails[j].forEach(function (p, i) { c.globalAlpha = 0.12 + 0.5 * i / trails[j].length; dot(h, p, 2.2, col); });
          c.globalAlpha = 1;
        }
        var e = h.px(E);
        c.strokeStyle = ink; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(e[0] - 7, e[1]); c.lineTo(e[0] + 7, e[1]); c.moveTo(e[0], e[1] - 7); c.lineTo(e[0], e[1] + 7); c.stroke();
        if (cur) {
          dot(h, cur[1 - pick].P, 6, paper, ink, 2);
          dot(h, cur[pick].P, 6.5, accent, paper, 2);
        }
        c.fillStyle = ink3; c.font = '500 11px ' + css('--font'); c.textBaseline = 'alphabetic';
        c.fillText('5 km grid', 8, h.size().H - 8);
        set(out.s1, (s[0] * 1000).toFixed(0) + ' m');
        set(out.s2, (s[1] * 1000).toFixed(0) + ' m');
        if (n) { set(out.tv, Math.round(100 * okT / n) + '%'); set(out.sm, Math.round(100 * okS / n) + '%'); }
      }
    });
  }

  /* ---------- kappa: branch divergence versus GDoP ----------
     Background: GDoP over the plane (darker = larger), drawn once. The kappa = 0
     locus is traced with marching squares on kappa = |beta|^2 - 1. A target circles
     the array. At each epoch its kappa, the delta-method sigma_kappa and the
     three-sigma gate are evaluated, and both candidate roots from noisy range
     differences are drawn. Near kappa = 0 one root runs away; near the dark
     GDoP rays the geometry is poor while kappa stays clear of zero. */
  function kappa(fig) {
    var SIG = 0.05, N = 480, view = { x0: -30, x1: 30, y0: -18.75, y1: 18.75 };
    var k = 0, E = [16, 0], cur = null, info = { kap: 0, sk: 0, g: 0 };
    var bg = document.createElement('canvas');
    var out = {
      kap: fig.querySelector('[data-out="kappa"]'), gate: fig.querySelector('[data-out="gate"]'),
      gd: fig.querySelector('[data-out="gdop"]'), sec: fig.querySelector('[data-out="second"]')
    };
    var pathAt = function (i) { var a = 2 * Math.PI * i / N; return [1 + 16.5 * Math.cos(a), -1 + 12.5 * Math.sin(a)]; };
    function paintBackground(h) {
      var z = h.size(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      bg.width = Math.round(z.W * dpr); bg.height = Math.round(z.H * dpr);
      var b = bg.getContext('2d'); b.setTransform(dpr, 0, 0, dpr, 0, 0);
      // GDoP shading: one pixel per 4 px cell on a small canvas, then scaled up
      // with smoothing, so neighbouring cells never overlap and leave seams.
      var cell = 4, cols = Math.ceil(z.W / cell), rows = Math.ceil(z.H / cell);
      var sm = document.createElement('canvas'); sm.width = cols; sm.height = rows;
      var s2 = sm.getContext('2d'); s2.fillStyle = css('--plot-ink');
      for (var r = 0; r < rows; r++) for (var cc = 0; cc < cols; cc++) {
        var p = h.km(cc * cell + cell / 2, r * cell + cell / 2);
        if (Math.min(dist(p, S[0]), dist(p, S[1]), dist(p, S[2])) < 0.3) continue;
        var g = gdop(p), lv = Math.log10(Math.max(1, Math.min(g, 1000))) / 2.5;
        s2.globalAlpha = 0.34 * Math.max(0, Math.min(1, lv));
        s2.fillRect(cc, r, 1, 1);
      }
      b.imageSmoothingEnabled = true;
      b.drawImage(sm, 0, 0, cols * cell, rows * cell);
      var gs = 3, gc = Math.ceil(z.W / gs) + 1, gr = Math.ceil(z.H / gs) + 1, K = [];
      for (var y = 0; y < gr; y++) { K.push([]); for (var x = 0; x < gc; x++) K[y].push(kappaOf(meas(h.km(x * gs, y * gs)))); }
      b.strokeStyle = css('--accent'); b.lineWidth = 2; b.beginPath();
      var lerp = function (a, c) { return a / (a - c); };
      for (var yy = 0; yy < gr - 1; yy++) for (var xx = 0; xx < gc - 1; xx++) {
        var a = K[yy][xx], bb = K[yy][xx + 1], c = K[yy + 1][xx + 1], d = K[yy + 1][xx], pts = [];
        if ((a > 0) !== (bb > 0)) pts.push([(xx + lerp(a, bb)) * gs, yy * gs]);
        if ((bb > 0) !== (c > 0)) pts.push([(xx + 1) * gs, (yy + lerp(bb, c)) * gs]);
        if ((d > 0) !== (c > 0)) pts.push([(xx + lerp(d, c)) * gs, (yy + 1) * gs]);
        if ((a > 0) !== (d > 0)) pts.push([xx * gs, (yy + lerp(a, d)) * gs]);
        if (pts.length >= 2) { b.moveTo(pts[0][0], pts[0][1]); b.lineTo(pts[1][0], pts[1][1]); }
        if (pts.length === 4) { b.moveTo(pts[2][0], pts[2][1]); b.lineTo(pts[3][0], pts[3][1]); }
      }
      b.stroke();
    }
    host(fig, view, {
      resize: paintBackground,
      step: function () {
        k = (k + 1) % N; E = pathAt(k);
        var d = meas(E), h = 1e-4;
        var kap = kappaOf(d);
        var g1 = (kappaOf([d[0] + h, d[1]]) - kappaOf([d[0] - h, d[1]])) / (2 * h);
        var g2 = (kappaOf([d[0], d[1] + h]) - kappaOf([d[0], d[1] - h])) / (2 * h);
        info = { kap: kap, sk: SIG * Math.hypot(g1, g2), g: gdop(E) };
        var rs = roots([d[0] + SIG * gauss(), d[1] + SIG * gauss()]);
        cur = rs ? rs.filter(function (x) { return x.ok; }) : [];
      },
      draw: function (h) {
        var c = h.ctx, z = h.size(), accent = css('--accent'), ink = css('--plot-ink'), paper = css('--paper'), ink3 = css('--ink-3');
        drawGrid(h, 10);
        c.drawImage(bg, 0, 0, z.W, z.H);
        var ring = []; for (var i = 0; i <= N; i += 4) ring.push(pathAt(i));
        polyline(h, ring, css('--field-2'), 3);
        drawReceivers(h);
        var flagged = Math.abs(info.kap) < 3 * info.sk;
        var e = h.px(E);
        c.strokeStyle = ink; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(e[0] - 7, e[1]); c.lineTo(e[0] + 7, e[1]); c.moveTo(e[0], e[1] - 7); c.lineTo(e[0], e[1] + 7); c.stroke();
        var offMap = 0;
        (cur || []).forEach(function (rt) {
          if (!h.inView(rt.P)) { offMap++; return; }
          var near = dist(rt.P, E) < 3;
          if (near) dot(h, rt.P, 6.5, flagged ? paper : accent, flagged ? accent : paper, 2);
          else dot(h, rt.P, 6, paper, ink, 2);
        });
        c.fillStyle = ink3; c.font = '500 11px ' + css('--font'); c.textBaseline = 'alphabetic';
        c.fillText('10 km grid', 8, z.H - 8);
        set(out.kap, info.kap.toFixed(3) + ' ± ' + info.sk.toFixed(3));
        set(out.gate, flagged ? 'flagged' : 'clear');
        set(out.gd, isFinite(info.g) ? info.g.toFixed(1) : '∞');
        set(out.sec, (cur && cur.length === 2) ? (offMap ? 'off the map' : 'on the map') : 'none');
      }
    });
  }

  var mounts = { tvsd: tvsd, kappa: kappa };
  document.querySelectorAll('[data-anim]').forEach(function (fig) {
    var f = mounts[fig.getAttribute('data-anim')];
    if (f && fig.querySelector('canvas')) f(fig);
  });
})();
