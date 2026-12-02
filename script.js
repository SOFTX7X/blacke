/* =====================================================================
   BLACKE · motor de animação (v2)
   Tudo em um único rAF de rolagem. Respeita prefers-reduced-motion.
   ===================================================================== */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const small = matchMedia('(max-width:860px)');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const body = document.body;
  let startTyping = () => {};

  /* ===================================================================
     0. CAMADAS DE FUNDO (injetadas por JS — o HTML gerado não muda)
     =================================================================== */
  /* ===================================================================
     1. TÍTULO: letras entram uma a uma (+ cópias de aberração)
     =================================================================== */
  const h1 = $('.glitch');
  if (h1) {
    const word = h1.dataset.text || h1.textContent.trim();
    h1.innerHTML = [...word].map((c, i) =>
      `<span class="ch" style="--i:${i}" data-c="${c}" aria-hidden="true">${c}</span>`).join('');
  }

  /* ===================================================================
     2. TÍTULOS DE SEÇÃO: split por palavra
     =================================================================== */
  $$('.sec-head h2').forEach(h => {
    const out = [];
    let wi = 0;
    [...h.childNodes].forEach(node => {
      if (node.nodeType === 3) {
        node.textContent.split(/(\s+)/).forEach(t => {
          if (!t.trim()) { out.push(t); return; }
          out.push(`<span class="w" style="--wi:${wi++}"><i>${t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</i></span>`);
        });
      } else if (node.nodeType === 1) {
        out.push(`<span class="w" style="--wi:${wi++}"><i>${node.outerHTML}</i></span>`);
      }
    });
    h.innerHTML = out.join('');
  });

  /* ===================================================================
     3. ATMOSFERA EM UM ÚNICO CANVAS
        aurora + piso neon + estrelas + partículas + scanlines + vinheta.
        Empilhar várias camadas fixas em tela cheia é o que mais pesa na
        rolagem, então tudo é desenhado aqui e composto de uma vez só.
     =================================================================== */
  const cv = $('#bg');
  if (cv) {
    const ctx = cv.getContext('2d', { alpha: true });
    const mouse = { x: -999, y: -999 };
    let W = 0, H = 0, dpr = 1, pts = [], stars = [];
    let glow = null, overlay = null, atmo = null, actx = null, AS = .34;
    let HZ = 0, DEPTH = 0, vgrad = null, sweepY = 0;

    /* mancha radial pré-renderizada */
    function sprite(size, stops) {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const g = c.getContext('2d');
      const rg = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      stops.forEach(([o, col]) => rg.addColorStop(o, col));
      g.fillStyle = rg; g.fillRect(0, 0, size, size);
      return c;
    }

    const BLOBS = [
      { col: '139,92,246', a: .62, r: .62, x: .12, y: .10, ax: .20, ay: .12, sp: .041, ph: 0 },
      { col: '196,181,253', a: .52, r: .52, x: .86, y: .36, ax: -.18, ay: .14, sp: .033, ph: 2.1 },
      { col: '103,232,249', a: .30, r: .46, x: .44, y: .92, ax: .12, ay: -.20, sp: .026, ph: 4.2 }
    ];
    BLOBS.forEach(b => {
      b.s = sprite(192, [[0, `rgba(${b.col},${b.a})`], [.34, `rgba(${b.col},${b.a * .42})`], [1, `rgba(${b.col},0)`]]);
    });

    /* camada parada: grão + scanlines + vinheta, em pixels do aparelho */
    function makeOverlay() {
      const c = document.createElement('canvas');
      c.width = cv.width; c.height = cv.height;
      const g = c.getContext('2d');
      const w = c.width, h = c.height;
      /* grão */
      const nz = document.createElement('canvas'); nz.width = nz.height = 96;
      const ng = nz.getContext('2d'), id = ng.createImageData(96, 96);
      for (let i = 0; i < id.data.length; i += 4) {
        const v = (Math.random() * 255) | 0;
        id.data[i] = id.data[i + 1] = id.data[i + 2] = v;
        id.data[i + 3] = 13;
      }
      ng.putImageData(id, 0, 0);
      g.fillStyle = g.createPattern(nz, 'repeat'); g.fillRect(0, 0, w, h);
      /* scanlines */
      g.fillStyle = 'rgba(255,255,255,.045)';
      const step = Math.max(2, Math.round(3 * dpr));
      for (let y = 0; y < h; y += step) g.fillRect(0, y, w, Math.max(1, dpr | 0));
      /* brilho de topo + vinheta */
      const tg = g.createLinearGradient(0, 0, 0, h * .5);
      tg.addColorStop(0, 'rgba(196,181,253,.055)'); tg.addColorStop(1, 'rgba(196,181,253,0)');
      g.fillStyle = tg; g.fillRect(0, 0, w, h * .5);
      const vg = g.createRadialGradient(w / 2, h * .4, Math.min(w, h) * .26, w / 2, h * .4, Math.max(w, h) * .78);
      vg.addColorStop(0, 'rgba(7,7,12,0)'); vg.addColorStop(.62, 'rgba(7,7,12,.45)'); vg.addColorStop(1, 'rgba(7,7,12,.9)');
      g.fillStyle = vg; g.fillRect(0, 0, w, h);
      return c;
    }

    function resize() {
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      W = innerWidth; H = innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      atmo = atmo || document.createElement('canvas');
      atmo.width = Math.max(2, Math.round(cv.width * AS));
      atmo.height = Math.max(2, Math.round(cv.height * AS));
      actx = atmo.getContext('2d');
      overlay = makeOverlay();
      if (!glow) glow = sprite(44, [[0, 'rgba(230,224,255,1)'], [.3, 'rgba(196,181,253,.42)'], [1, 'rgba(196,181,253,0)']]);

      HZ = Math.round(H * .74); DEPTH = H - HZ;
      vgrad = ctx.createLinearGradient(0, HZ, 0, H);
      vgrad.addColorStop(0, 'rgba(196,181,253,0)');
      vgrad.addColorStop(.35, 'rgba(196,181,253,.16)');
      vgrad.addColorStop(1, 'rgba(196,181,253,.5)');

      const cap = small.matches ? 28 : 58;
      const n = Math.min(cap, Math.floor((W * H) / 22000));
      pts = Array.from({ length: n }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - .5) * .32, vy: (Math.random() - .5) * .32,
        r: Math.random() * 1.4 + .7, b: .5 + Math.random() * .5, ph: Math.random() * 6.283
      }));
      const sn = small.matches ? 24 : 56;
      stars = Array.from({ length: sn }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        r: Math.random() * 1.1 + .4, sp: .5 + Math.random() * 1.4, ph: Math.random() * 6.283
      }));
    }

    const LINK = 126;
    const STEP = 1000 / 32;          /* o fundo roda a ~32 fps: sobra CPU para a rolagem */
    let t = 0, prev = 0;

    function draw() {
      const aw = atmo.width, ah = atmo.height;

      /* 1. aurora, em buffer reduzido e depois ampliada numa tacada */
      actx.clearRect(0, 0, aw, ah);
      for (const b of BLOBS) {
        const s = Math.max(aw, ah) * b.r;
        const x = (b.x + Math.sin(t * b.sp + b.ph) * b.ax) * aw - s / 2;
        const y = (b.y + Math.cos(t * b.sp * .8 + b.ph) * b.ay) * ah - s / 2;
        actx.drawImage(b.s, x, y, s, s);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.drawImage(atmo, 0, 0, cv.width, cv.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      /* 2. piso neon em perspectiva */
      const off = (t * (small.matches ? .8 : 1.1)) % 1;
      const K = DEPTH * 1.6;
      ctx.lineWidth = 1;
      for (let i = 0; i < 34; i++) {
        const z = i + off + .6;
        const y = HZ + K / z;
        if (y > H + 2) continue;
        if (y < HZ + .5) break;
        ctx.strokeStyle = `rgba(196,181,253,${(Math.min(1, (y - HZ) / DEPTH) * .46).toFixed(3)})`;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
      const cols = small.matches ? 10 : 16, gap = (W * 2.4) / (cols * 2);
      ctx.strokeStyle = vgrad;
      ctx.beginPath();
      for (let j = -cols; j <= cols; j++) { ctx.moveTo(W / 2, HZ); ctx.lineTo(W / 2 + j * gap, H); }
      ctx.stroke();

      /* 3. linha de horizonte acesa */
      const hb = 1 + Math.sin(t * .9) * .3;
      ctx.globalCompositeOperation = 'lighter';
      for (const [lw, a] of [[24, .03], [8, .06], [2.2, .2]]) {
        ctx.lineWidth = lw;
        ctx.strokeStyle = `rgba(196,181,253,${(a * hb).toFixed(3)})`;
        ctx.beginPath(); ctx.moveTo(0, HZ); ctx.lineTo(W, HZ); ctx.stroke();
      }
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(255,255,255,${(.26 * hb).toFixed(3)})`;
      ctx.beginPath(); ctx.moveTo(W * .06, HZ); ctx.lineTo(W * .94, HZ); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';

      /* 4. estrelas */
      ctx.fillStyle = '#ffffff';
      for (const s of stars) {
        const a = .18 + Math.sin(t * s.sp + s.ph) * .42;
        if (a <= 0) continue;
        ctx.globalAlpha = a;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;

      /* 5. rede de partículas */
      for (const p of pts) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < -20) p.x = W + 20; else if (p.x > W + 20) p.x = -20;
        if (p.y < -20) p.y = H + 20; else if (p.y > H + 20) p.y = -20;
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy);
        if (d < 150 && d > .01) { p.x += dx / d * 1.8; p.y += dy / d * 1.8; }
      }
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        for (let j = i + 1; j < pts.length; j++) {
          const b2 = pts[j], dx = a.x - b2.x, dy = a.y - b2.y;
          if (dx > LINK || dx < -LINK || dy > LINK || dy < -LINK) continue;
          const d = Math.hypot(dx, dy);
          if (d < LINK) {
            const k = 1 - d / LINK;
            ctx.strokeStyle = `rgba(196,181,253,${(k * k * .26).toFixed(3)})`;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b2.x, b2.y); ctx.stroke();
          }
        }
      }
      ctx.globalCompositeOperation = 'lighter';
      for (const p of pts) {
        const pulse = .72 + Math.sin(t * 1.6 + p.ph) * .28;
        const s = (p.r * 7 + 9) * pulse;
        ctx.globalAlpha = p.b * pulse * .6;
        ctx.drawImage(glow, p.x - s / 2, p.y - s / 2, s, s);
      }

      /* 6. varredura que desce pela tela */
      sweepY = ((t * 9) % (H + 420)) - 300;
      const sg = ctx.createLinearGradient(0, sweepY, 0, sweepY + 300);
      sg.addColorStop(0, 'rgba(196,181,253,0)');
      sg.addColorStop(.5, 'rgba(196,181,253,.055)');
      sg.addColorStop(1, 'rgba(196,181,253,0)');
      ctx.globalAlpha = 1; ctx.fillStyle = sg;
      ctx.fillRect(0, sweepY, W, 300);
      ctx.globalCompositeOperation = 'source-over';

      ctx.fillStyle = '#efeaff';
      for (const p of pts) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r * .85, 0, 6.283); ctx.fill(); }

      /* 7. grão + scanlines + vinheta, de uma vez */
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(overlay, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function loop(now) {
      requestAnimationFrame(loop);
      if (document.hidden || now - prev < STEP) return;
      t += (now - prev) / 1000;
      prev = now;
      draw();
    }

    resize(); t = 0; draw();
    if (!reduce) requestAnimationFrame(loop);
    let rt = 0;
    addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { resize(); draw(); }, 140); });

    /* brilho e aurora acompanham o ponteiro */
    const spot = $('.spot');
    addEventListener('pointermove', e => {
      mouse.x = e.clientX; mouse.y = e.clientY;
      if (spot) { spot.style.opacity = 1; spot.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; }
      if (fine && scrollY < innerHeight) {
        const nx = (e.clientX / innerWidth - .5), ny = (e.clientY / innerHeight - .5);
        const lg = document.querySelector('.hero-logo'), tt = document.querySelector('.glitch');
        if (lg) lg.style.translate = `${(nx * 22).toFixed(1)}px ${(ny * 14).toFixed(1)}px`;
        if (tt) tt.style.translate = `${(nx * 10).toFixed(1)}px ${(ny * 6).toFixed(1)}px`;
      }
    }, { passive: true });
    document.addEventListener('pointerleave', () => {
      mouse.x = mouse.y = -999;
      if (spot) spot.style.opacity = 0;
    });
  }

  /* ===================================================================
     4. CURSOR NEON + ONDA AO CLICAR
     =================================================================== */
  if (fine && !reduce) {
    const ring = document.createElement('div'); ring.className = 'cur';
    const dot = document.createElement('div'); dot.className = 'cur-d';
    ring.setAttribute('aria-hidden', 'true'); dot.setAttribute('aria-hidden', 'true');
    body.append(ring, dot);
    let rx = innerWidth / 2, ry = innerHeight / 2, tx = rx, ty = ry;
    addEventListener('pointermove', e => {
      tx = e.clientX; ty = e.clientY;
      dot.style.transform = `translate(${tx}px,${ty}px)`;
      body.classList.add('cur-on');
    }, { passive: true });
    (function follow() {
      rx += (tx - rx) * .17; ry += (ty - ry) * .17;
      ring.style.transform = `translate(${rx.toFixed(2)}px,${ry.toFixed(2)}px)`;
      requestAnimationFrame(follow);
    })();
    addEventListener('pointerdown', () => body.classList.add('cur-press'));
    addEventListener('pointerup', () => body.classList.remove('cur-press'));
    document.addEventListener('pointerleave', () => body.classList.remove('cur-on'));
    const HOT = 'a,button,.soc,.win,.btn,.link,.win-body,.g-nav';
    document.addEventListener('pointerover', e => {
      if (e.target.closest && e.target.closest(HOT)) body.classList.add('cur-hot');
    });
    document.addEventListener('pointerout', e => {
      if (e.target.closest && e.target.closest(HOT)) body.classList.remove('cur-hot');
    });
  }

  if (!reduce) {
    addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const r = document.createElement('div');
      r.className = 'ripple';
      r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px';
      body.append(r);
      setTimeout(() => r.remove(), 700);
      for (let i = 0; i < 7; i++) {
        const s = document.createElement('div');
        const a = Math.random() * 6.283, d = 26 + Math.random() * 46;
        s.className = 'spark';
        s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px';
        setVar(s, '--sx', (Math.cos(a) * d).toFixed(1) + 'px');
        setVar(s, '--sy', (Math.sin(a) * d).toFixed(1) + 'px');
        body.append(s);
        setTimeout(() => s.remove(), 650);
      }
    }, { passive: true });
  }

  /* ===================================================================
     5. ENFEITES INJETADOS NOS BLOCOS
     =================================================================== */
  $$('.win-body').forEach(b => {
    const s = document.createElement('i');
    s.className = 'scanbar'; s.setAttribute('aria-hidden', 'true');
    b.append(s);
  });
  $$('.prog-bar').forEach(b => {
    const t = document.createElement('i');
    t.className = 'tipglow'; t.setAttribute('aria-hidden', 'true');
    b.append(t);
  });
  $$('.soc').forEach(s => {
    const r = document.createElement('i');
    r.className = 'ring'; r.setAttribute('aria-hidden', 'true');
    s.prepend(r);
  });

  /* voltar ao topo, com anel de progresso */
  const toTop = document.createElement('button');
  toTop.type = 'button';
  toTop.className = 'totop';
  toTop.setAttribute('aria-label', 'Voltar ao topo');
  toTop.innerHTML = '<svg class="rr" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="27" style="--c:170"/></svg>' +
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>';
  body.append(toTop);
  const topRing = $('circle', toTop);

  /* navegação lateral por pontos */
  const dotnav = document.createElement('nav');
  dotnav.className = 'dotnav';
  dotnav.setAttribute('aria-label', 'Seções');
  dotnav.innerHTML = [['#inicio', 'Início'], ['#projetos', 'Projetos'], ['#contato', 'Contato']]
    .map(([h, t]) => `<a href="${h}" data-dot="${h.slice(1)}" aria-label="${t}"><span>${t}</span><i aria-hidden="true"></i></a>`).join('');
  body.append(dotnav);

  /* ===================================================================
     6. ENTRADA / SAÍDA POR ROLAGEM
     =================================================================== */
  const PLAN = [['.sec-head', 'up'], ['.lead', 'blur'], ['.socials', 'zoom'], ['.mq', 'up'], ['footer', 'up']];
  PLAN.forEach(([sel, kind]) => $$(sel).forEach(el => {
    el.classList.remove('reveal');
    el.dataset.anim = kind;
  }));

  const io = new IntersectionObserver(es => es.forEach(e => {
    const el = e.target;
    if (e.isIntersecting) { el.classList.add('in'); el.classList.remove('out'); }
    else if (el.classList.contains('in') && el.dataset.anim && e.boundingClientRect.top < 0) {
      el.classList.add('out');
    }
  }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal,[data-anim]').forEach(el => io.observe(el));

  /* ===================================================================
     7. ABERTURA / ESTADO PRONTO
     =================================================================== */
  const curtain = $('.curtain');
  let started = false;
  const start = () => {
    if (started) return; started = true;
    if (curtain) curtain.dataset.s = 'out';
    body.classList.remove('loading');
    body.classList.add('ready');
    startTyping();
  };

  /* ===================================================================
     8. TRANSIÇÃO ENTRE SEÇÕES (corte diagonal neon)
     =================================================================== */
  let jumping = false;
  const wipe = document.createElement('div');
  wipe.className = 'wipe'; wipe.setAttribute('aria-hidden', 'true'); body.append(wipe);
  const SK = 'skewX(-16deg)';
  const goTo = (id, target) => {
    jumping = true;
    const w = innerWidth + 600;
    wipe.style.display = 'block'; wipe.style.pointerEvents = 'all';
    const cover = wipe.animate(
      [{ transform: `translateX(${-w - 200}px) ${SK}` }, { transform: `translateX(-300px) ${SK}` }],
      { duration: 460, easing: 'cubic-bezier(.7,0,.25,1)', fill: 'forwards' });
    cover.onfinish = () => {
      const y = id === '#inicio' ? 0 : target.getBoundingClientRect().top + scrollY - 70;
      document.documentElement.style.scrollBehavior = 'auto';
      scrollTo({ top: Math.max(0, y), left: 0, behavior: 'instant' });
      document.documentElement.style.scrollBehavior = '';
      history.replaceState(null, '', id);
      lastY = scrollY; body.classList.remove('nav-hide'); frame();
      const open = wipe.animate(
        [{ transform: `translateX(-300px) ${SK}` }, { transform: `translateX(${innerWidth + 200}px) ${SK}` }],
        { duration: 540, delay: 110, easing: 'cubic-bezier(.55,0,.2,1)', fill: 'forwards' });
      open.onfinish = () => {
        open.cancel(); cover.cancel();
        wipe.style.display = 'none'; wipe.style.pointerEvents = 'none'; jumping = false;
      };
    };
  };
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const target = id === '#' ? null : $(id);
    if (!target || reduce || jumping || !started) return;
    e.preventDefault();
    goTo(id, target);
  }));
  toTop.addEventListener('click', () => {
    if (reduce || jumping || !started) { scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); return; }
    goTo('#inicio', $('.hero'));
  });

  /* ===================================================================
     9. LOOP ÚNICO DE ROLAGEM
     =================================================================== */
  const heroIn = $('.hero-in');
  const heroSec = $('.hero');
  const barEl = $('.progress');
  const wins = $$('.win');
  const projs = $$('.proj');
  const heads = $$('.sec-head');
  const socs = $$('.soc');
  const leadEl = $('.lead');
  const footEl = $('footer');
  const mqTrack = $('.mq-track');
  const mqBox = $('.mq');
  const root = document.documentElement;
  let lastY = scrollY, vel = 0, ticking = false, mqOff = 0;

  /* quanto o elemento está longe do centro da tela: -1 (abaixo) a 1 (acima) */
  const centerK = (r, vh, span) => cl(((r.top + r.height / 2) - vh / 2) / (vh * (span || .9)), -1, 1);

  /* escreve a variável só quando o valor muda: evita recalcular estilo à toa */
  const vcache = new WeakMap();
  function setVar(el, prop, val) {
    let m = vcache.get(el);
    if (!m) { m = Object.create(null); vcache.set(el, m); }
    if (m[prop] === val) return;
    m[prop] = val;
    el.style.setProperty(prop, val);
  }

  function frame() {
    ticking = false;
    const y = scrollY, vh = innerHeight;
    const max = root.scrollHeight - vh;
    const dy = y - lastY; lastY = y;
    vel += (dy - vel) * .22;

    /* barra + anel de progresso */
    const p = max > 0 ? cl(y / max) : 0;
    if (barEl) barEl.style.transform = `scaleX(${p.toFixed(4)})`;
    if (topRing) topRing.style.setProperty('--p', p.toFixed(4));
    body.classList.toggle('deep', y > vh * .9);
    body.classList.toggle('scrolled', y > 40);

    if (reduce) return;

    /* cabeçalho esconde ao descer */
    if (!jumping) {
      if (y > 240 && dy > 3) body.classList.add('nav-hide');
      else if (dy < -3 || y < 240) body.classList.remove('nav-hide');
    }

    /* ---- hero fixado: encolhe e some ao longo do próprio trecho ---- */
    if (heroIn && heroSec) {
      const run = Math.max(1, heroSec.offsetHeight - vh);
      /* segura o hero inteiro no comeco e so depois comeca a sumir */
      const p0 = cl(y / run);
      setVar(heroIn, '--hp', cl((p0 - .12) / .88).toFixed(3));
    }

    /* ---- inclinação por velocidade (só nos blocos, nunca na página) ---- */
    const sk = small.matches ? 0 : (cl(vel / 80, -1, 1) * 1.5);
    const skv = sk.toFixed(3) + 'deg';

    /* ---- faixa: anda com o tempo e com a rolagem ---- */
    if (mqTrack) {
      const half = mqTrack.scrollWidth / 2 || 1;
      mqOff = ((mqOff + 0.55 + dy * 0.55) % half + half) % half;
      mqTrack.style.transform = `translate3d(${-mqOff.toFixed(1)}px,0,0)`;
    }
    if (mqBox) setVar(mqBox, '--sk', skv);

    /* ---- janelas: parallax vertical ---- */
    for (const w of wins) {
      const r = w.getBoundingClientRect();
      if (r.bottom < -140 || r.top > vh + 140) continue;
      setVar(w, '--py', (centerK(r, vh, 1) * -34).toFixed(1) + 'px');
    }

    /* ---- projetos: giram em 3D, deslizam dos lados e somem ao sair ---- */
    const d = small.matches ? 46 : 230;
    projs.forEach((pr, i) => {
      const r = pr.getBoundingClientRect();
      if (r.bottom < -120 || r.top > vh + 120) return;
      const side = i % 2 ? 1 : -1;
      const k = Math.min(cl((vh - r.top) / (vh * .62)), cl(r.bottom / (vh * .42)));
      const c = centerK(r, vh, .95);
      const ac = Math.abs(c);
      setVar(pr, '--k', k.toFixed(3));
      setVar(pr, '--dx', (side * d) + 'px');
      setVar(pr, '--tw', (side * -2.4) + 'deg');
      setVar(pr, '--sw', (side * -26) + 'deg');
      setVar(pr, '--rot', (-c * 11).toFixed(2) + 'deg');
      setVar(pr, '--py2', (c * -58).toFixed(1) + 'px');
      setVar(pr, '--sc2', (1 - ac * .11).toFixed(3));
      setVar(pr, '--op2', (1 - ac * .55).toFixed(3));
      setVar(pr, '--sk', skv);
      const big = pr.querySelector('.bignum');
      if (big) setVar(big, '--bn', (c * 52).toFixed(1) + 'px');
      const win = pr.querySelector('.win');
      if (win) setVar(win, '--cp', k < .995 ? `inset(0 ${((1 - k) * 32).toFixed(1)}% 0 0)` : 'none');
      const im = pr.querySelector('.win-body > img:not(.mark)');
      if (im) setVar(im, '--ipy', (c * 34).toFixed(1) + 'px');
    });

    /* ---- títulos de seção: deslizam de lado ---- */
    heads.forEach((h, i) => {
      const r = h.getBoundingClientRect();
      if (r.bottom < -120 || r.top > vh + 120) return;
      const c = centerK(r, vh, 1.1);
      setVar(h, '--sk', skv);
      const t = h.querySelector('h2');
      if (t) setVar(t, '--hx', (c * (small.matches ? 26 : 70)).toFixed(1) + 'px');
    });

    /* ---- texto e ícones do contato ---- */
    if (leadEl) {
      const r = leadEl.getBoundingClientRect();
      if (r.bottom > -120 && r.top < vh + 120) {
        setVar(leadEl, '--ly', (centerK(r, vh, 1.1) * 34).toFixed(1) + 'px');
      }
    }
    socs.forEach((s, i) => {
      const r = s.getBoundingClientRect();
      if (r.bottom < -120 || r.top > vh + 120) return;
      const c = centerK(r, vh, 1.1);
      setVar(s, '--sy', (c * (38 + i * 14)).toFixed(1) + 'px');
      setVar(s, '--srot', (c * -16).toFixed(1) + 'deg');
    });
    if (footEl) {
      const r = footEl.getBoundingClientRect();
      if (r.top < vh + 120) setVar(footEl, '--fy', (centerK(r, vh, 1.2) * 44).toFixed(1) + 'px');
    }
  }
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', req);
  frame();
  /* a faixa continua andando com a página parada, e a inclinação volta a zero */
  if (!reduce) {
    (function idle() {
      requestAnimationFrame(idle);
      if (document.hidden) return;
      if (!ticking) {
        if (Math.abs(vel) > .05) vel *= .9; else vel = 0;
        const half = mqTrack ? (mqTrack.scrollWidth / 2 || 1) : 1;
        if (mqTrack) {
          mqOff = (mqOff + .55) % half;
          mqTrack.style.transform = `translate3d(${-mqOff.toFixed(1)}px,0,0)`;
        }
        const skv = small.matches ? '0deg' : (cl(vel / 80, -1, 1) * 1.5).toFixed(3) + 'deg';
        if (mqBox) setVar(mqBox, '--sk', skv);
        projs.forEach(p => setVar(p, '--sk', skv));
        heads.forEach(h => setVar(h, '--sk', skv));
      }
    })();
  }

  /* ===================================================================
     10. MENU: seção atual
     =================================================================== */
  (function () {
    const links = $$('nav a[href^="#"]');
    if (!links.length || !('IntersectionObserver' in window)) return;
    const map = new Map();
    links.forEach(a => map.set(a.getAttribute('href').slice(1), a));
    const hero = $('.hero');
    if (hero && !hero.id) hero.id = 'inicio-sec';
    const sections = [['inicio', $('#inicio') || hero], ['projetos', $('#projetos')], ['contato', $('#contato')]];
    const dots = $$('.dotnav a');
    const spy = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const name = e.target.dataset.sec;
      links.forEach(l => {
        const on = l.getAttribute('href').slice(1) === name;
        l.classList.toggle('on', on);
        l.classList.toggle('active', on);
      });
      dots.forEach(d => d.classList.toggle('on', d.dataset.dot === name));
    }), { rootMargin: '-40% 0px -42% 0px' });
    sections.forEach(([n, el]) => { if (el) { el.dataset.sec = n; spy.observe(el); } });
  })();

  /* ===================================================================
     11. DIGITAÇÃO
     =================================================================== */
  const typed = $('#typed');
  if (typed) {
    const SITE = window.__SITE || {};
    const phrases = SITE.phrases && SITE.phrases.length ? SITE.phrases
      : ['Meu site de criações.', 'Design + tecnologia.', 'Projetos que saem do papel.'];
    if (reduce) typed.textContent = phrases[0];
    else {
      let pi = 0, ci = 0, del = false;
      startTyping = () => setTimeout(function tick() {
        const t = phrases[pi];
        typed.textContent = t.slice(0, ci);
        if (!del && ci === t.length) { del = true; return setTimeout(tick, 1700); }
        if (del && ci === 0) { del = false; pi = (pi + 1) % phrases.length; }
        ci += del ? -1 : 1;
        setTimeout(tick, del ? 24 : 58);
      }, 620);
    }
  }

  /* ===================================================================
     12. PORCENTAGEM SOBE ATÉ O VALOR
     =================================================================== */
  const countIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    countIO.unobserve(e.target);
    const el = $('em', e.target);
    if (!el) return;
    const to = +el.dataset.count;
    if (reduce) { el.textContent = to; return; }
    setTimeout(() => {
      const t0 = performance.now(), D = 1700;
      (function step(t) {
        const k = cl((t - t0) / D);
        el.textContent = Math.round((1 - Math.pow(1 - k, 3)) * to);
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    }, 420);
  }), { threshold: .6 });
  $$('.prog').forEach(p => countIO.observe(p));

  /* ===================================================================
     13. GALERIA + AMPLIAR
     =================================================================== */
  (function () {
    const bodies = $$('.win-body.gal');
    if (!bodies.length) return;
    const lb = document.createElement('div');
    lb.className = 'lb'; lb.hidden = true;
    lb.innerHTML = '<button class="lb-x" aria-label="Fechar">×</button>' +
      '<button class="lb-n lb-p" aria-label="Foto anterior">‹</button><img alt="">' +
      '<button class="lb-n lb-nx" aria-label="Próxima foto">›</button><span class="lb-c"></span>';
    body.appendChild(lb);
    const lbImg = $('img', lb), lbC = $('.lb-c', lb);
    let cur = null;
    const setLb = i => {
      cur.i = (i + cur.l.length) % cur.l.length;
      lbImg.src = cur.l[cur.i];
      lbC.textContent = (cur.i + 1) + ' / ' + cur.l.length;
      (new Image()).src = cur.l[(cur.i + 1) % cur.l.length];
    };
    const open = (g, i) => {
      cur = g; lb.hidden = false;
      requestAnimationFrame(() => lb.classList.add('on'));
      root.classList.add('lb-open'); setLb(i);
    };
    const close = () => {
      lb.classList.remove('on'); root.classList.remove('lb-open');
      setTimeout(() => { lb.hidden = true; }, 220); cur = null;
    };
    $('.lb-x', lb).onclick = close;
    $('.lb-p', lb).onclick = () => setLb(cur.i - 1);
    $('.lb-nx', lb).onclick = () => setLb(cur.i + 1);
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    addEventListener('keydown', e => {
      if (!cur) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') setLb(cur.i - 1);
      else if (e.key === 'ArrowRight') setLb(cur.i + 1);
    });
    let sx = null;
    lb.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', e => {
      if (sx == null || !cur) return;
      const d = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(d) > 40) setLb(cur.i + (d < 0 ? 1 : -1));
    });

    bodies.forEach(b => {
      let list; try { list = JSON.parse(b.dataset.gal); } catch { return; }
      const g = { l: list, i: 0 };
      const imgs = $$('img', b).filter(im => !im.classList.contains('mark'));
      const dots = $$('.g-dots i', b), cnt = $('.g-count', b);
      let busy = false;
      const go = n => {
        n = (n + list.length) % list.length;
        if (n === g.i || busy) return;
        busy = true; g.i = n;
        imgs.forEach(im => { im.style.opacity = 0; });
        (new Image()).src = list[n];
        setTimeout(() => {
          imgs.forEach(im => { im.src = list[n]; });
          dots.forEach((d, k) => d.classList.toggle('on', k === n));
          if (cnt) cnt.textContent = (n + 1) + '/' + list.length;
          requestAnimationFrame(() => {
            imgs.forEach(im => { im.style.opacity = 1; });
            busy = false;
          });
          (new Image()).src = list[(n + 1) % list.length];
        }, 190);
      };
      const prev = $('.g-prev', b), next = $('.g-next', b);
      if (prev) prev.addEventListener('click', e => { e.stopPropagation(); go(g.i - 1); });
      if (next) next.addEventListener('click', e => { e.stopPropagation(); go(g.i + 1); });
      let x0 = null, y0 = 0, moved = false;
      b.addEventListener('pointerdown', e => {
        if (e.target.closest('.g-nav')) return;
        x0 = e.clientX; y0 = e.clientY; moved = false;
      });
      b.addEventListener('pointerup', e => {
        if (x0 == null) return;
        const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { moved = true; go(g.i + (dx < 0 ? 1 : -1)); }
      });
      b.addEventListener('click', e => {
        if (moved || e.target.closest('.g-nav')) { moved = false; return; }
        open(g, g.i);
      });
      b.tabIndex = 0;
      b.setAttribute('role', 'button');
      b.setAttribute('aria-label', 'Ampliar fotos do projeto');
      b.addEventListener('keydown', e => {
        if (e.key === 'Enter') open(g, g.i);
        else if (e.key === 'ArrowRight') go(g.i + 1);
        else if (e.key === 'ArrowLeft') go(g.i - 1);
      });
    });
  })();

  /* ===================================================================
     14. TELA FIXA: sem zoom por gesto, sem arrastar imagem
     =================================================================== */
  (function () {
    const stop = e => e.preventDefault();
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, stop));
    document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
    let lt = 0;
    document.addEventListener('touchend', e => {
      const n = Date.now();
      if (n - lt < 320) e.preventDefault();
      lt = n;
    }, { passive: false });
    addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
    addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && ['+', '=', '-', '_', '0'].includes(e.key)) e.preventDefault();
    });
    document.addEventListener('selectstart', e => {
      if (!e.target.closest || !e.target.closest('input,textarea')) e.preventDefault();
    });
    document.addEventListener('dragstart', e => { if (e.target.tagName === 'IMG') e.preventDefault(); });
  })();

  /* ===================================================================
     15. MOUSE: inclinação 3D + holograma + botões magnéticos
     =================================================================== */
  if (!reduce && fine) {
    $$('.win').forEach(w => {
      const bd = $('.win-body', w);
      w.addEventListener('pointermove', e => {
        const r = w.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5;
        const y = (e.clientY - r.top) / r.height - .5;
        setVar(w, '--ry', (x * 9).toFixed(2) + 'deg');
        setVar(w, '--rx', (-y * 7).toFixed(2) + 'deg');
        if (bd) {
          const br = bd.getBoundingClientRect();
          bd.style.setProperty('--mx', (((e.clientX - br.left) / br.width) * 100).toFixed(1) + '%');
          bd.style.setProperty('--my', (((e.clientY - br.top) / br.height) * 100).toFixed(1) + '%');
        }
      });
      w.addEventListener('pointerleave', () => {
        setVar(w, '--rx', '0deg');
        setVar(w, '--ry', '0deg');
      });
    });

    $$('.magnetic,.btn,.soc,.link:not(.off)').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        const f = b.classList.contains('soc') ? .14 : .2;
        b.style.transform = `translate(${((e.clientX - r.left - r.width / 2) * f).toFixed(1)}px,${((e.clientY - r.top - r.height / 2) * f * 1.3).toFixed(1)}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }

  /* ===================================================================
     16. ABERTURA: corte de katana + contador + onda de choque
     =================================================================== */
  const intro = $('.intro');
  const seen = root.classList.contains('seen');
  if (reduce || !intro || seen) {
    if (intro) intro.remove();
    start();
  } else {
    /* barra + porcentagem */
    const core = $('.intro-core', intro);
    if (core) {
      const bar = document.createElement('div');
      bar.className = 'intro-bar'; bar.innerHTML = '<i></i>';
      const pct = document.createElement('div');
      pct.className = 'intro-pct'; pct.textContent = '000';
      core.append(bar, pct);
      let n = 0;
      const tm = setInterval(() => {
        n = Math.min(100, n + Math.ceil(Math.random() * 7));
        pct.textContent = String(n).padStart(3, '0');
        if (n >= 100) clearInterval(tm);
      }, 26);
    }

    let played = false;
    const play = () => {
      if (played) return; played = true;
      try { sessionStorage.setItem('introSeen', '1'); } catch (e) {}
      intro.classList.add('go');
      setTimeout(() => {
        intro.classList.add('open');
        start();
        const sh = document.createElement('div'); sh.className = 'shock';
        const fl = document.createElement('div'); fl.className = 'flash';
        body.append(sh, fl);
        setTimeout(() => { sh.remove(); fl.remove(); }, 1000);
      }, 330);
      setTimeout(() => intro.remove(), 1700);
    };
    const minTime = new Promise(r => setTimeout(r, 1900));
    const loaded = new Promise(r => {
      if (document.readyState === 'complete') r();
      else addEventListener('load', r, { once: true });
      setTimeout(r, 4500);
    });
    const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
    Promise.all([minTime, loaded, fonts]).then(play);
    intro.addEventListener('click', play);
    setTimeout(play, 6500);
  }
})();
