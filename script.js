/* =====================================================================
   BLACKE — script enxuto.
   Só o necessário: abertura, cabeçalho, galeria e as fotos ampliadas.
   Nenhum efeito preso à rolagem, nenhum desenho em canvas.
   ===================================================================== */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const body = document.body, root = document.documentElement;

  /* ---------- o nome, letra por letra (única entrada animada) -------- */
  const h1 = $('.glitch');
  if (h1) {
    const word = h1.dataset.text || h1.textContent.trim();
    h1.innerHTML = [...word]
      .map((c, i) => `<span class="ch" style="--i:${i}" aria-hidden="true">${c}</span>`)
      .join('');
  }

  /* ---------- frase do hero: texto fixo, sem digitação --------------- */
  const typed = $('#typed');
  if (typed) {
    const SITE = window.__SITE || {};
    const phrases = (SITE.phrases && SITE.phrases.length) ? SITE.phrases : ['Meu site de criações.'];
    typed.textContent = phrases[0];
  }

  /* ---------- porcentagem: já entra no valor final ------------------- */
  $$('.prog em[data-count]').forEach(el => { el.textContent = el.dataset.count; });

  /* ---------- cabeçalho: compacta ao rolar, esconde ao descer -------- */
  let lastY = scrollY, ticking = false;
  function onScroll() {
    ticking = false;
    const y = scrollY, dy = y - lastY;
    lastY = y;
    body.classList.toggle('scrolled', y > 40);
    if (y > 240 && dy > 3) body.classList.add('nav-hide');
    else if (dy < -3 || y < 240) body.classList.remove('nav-hide');
  }
  addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ---------- menu: acende a seção em que você está ------------------ */
  (function () {
    const links = $$('nav a[href^="#"]');
    if (!links.length || !('IntersectionObserver' in window)) return;
    const hero = $('.hero');
    const pares = [['inicio', $('#inicio') || hero], ['projetos', $('#projetos')], ['contato', $('#contato')]];
    const spy = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const nome = e.target.dataset.sec;
      links.forEach(l => {
        const on = l.getAttribute('href').slice(1) === nome;
        l.classList.toggle('on', on);
        l.classList.toggle('active', on);
      });
    }), { rootMargin: '-40% 0px -42% 0px' });
    pares.forEach(([n, el]) => { if (el) { el.dataset.sec = n; spy.observe(el); } });
  })();

  /* ---------- galeria de fotos + ampliar ----------------------------- */
  (function () {
    const bodies = $$('.win-body.gal');
    if (!bodies.length) return;

    const lb = document.createElement('div');
    lb.className = 'lb';
    lb.hidden = true;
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
    const abrir = (g, i) => { cur = g; lb.hidden = false; root.classList.add('lb-open'); setLb(i); };
    const fechar = () => { lb.hidden = true; root.classList.remove('lb-open'); cur = null; };

    $('.lb-x', lb).onclick = fechar;
    $('.lb-p', lb).onclick = () => setLb(cur.i - 1);
    $('.lb-nx', lb).onclick = () => setLb(cur.i + 1);
    lb.addEventListener('click', e => { if (e.target === lb) fechar(); });
    addEventListener('keydown', e => {
      if (!cur) return;
      if (e.key === 'Escape') fechar();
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
      let lista;
      try { lista = JSON.parse(b.dataset.gal); } catch { return; }
      const g = { l: lista, i: 0 };
      const imgs = $$('img', b).filter(im => !im.classList.contains('mark'));
      const dots = $$('.g-dots i', b), cnt = $('.g-count', b);
      const ir = n => {
        n = (n + lista.length) % lista.length;
        if (n === g.i) return;
        g.i = n;
        imgs.forEach(im => { im.src = lista[n]; });
        dots.forEach((d, k) => d.classList.toggle('on', k === n));
        if (cnt) cnt.textContent = (n + 1) + '/' + lista.length;
        (new Image()).src = lista[(n + 1) % lista.length];
      };
      const prev = $('.g-prev', b), next = $('.g-next', b);
      if (prev) prev.addEventListener('click', e => { e.stopPropagation(); ir(g.i - 1); });
      if (next) next.addEventListener('click', e => { e.stopPropagation(); ir(g.i + 1); });

      let x0 = null, y0 = 0, arrastou = false;
      b.addEventListener('pointerdown', e => {
        if (e.target.closest('.g-nav')) return;
        x0 = e.clientX; y0 = e.clientY; arrastou = false;
      });
      b.addEventListener('pointerup', e => {
        if (x0 == null) return;
        const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { arrastou = true; ir(g.i + (dx < 0 ? 1 : -1)); }
      });
      b.addEventListener('click', e => {
        if (arrastou || e.target.closest('.g-nav')) { arrastou = false; return; }
        abrir(g, g.i);
      });
      b.tabIndex = 0;
      b.setAttribute('role', 'button');
      b.setAttribute('aria-label', 'Ampliar fotos do projeto');
      b.addEventListener('keydown', e => {
        if (e.key === 'Enter') abrir(g, g.i);
        else if (e.key === 'ArrowRight') ir(g.i + 1);
        else if (e.key === 'ArrowLeft') ir(g.i - 1);
      });
    });
  })();

  /* ---------- tela fixa: sem zoom por gesto, sem arrastar imagem ----- */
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

  /* ---------- abertura: corte e nome --------------------------------- */
  const pronto = () => { body.classList.remove('loading'); body.classList.add('ready'); };
  const intro = $('.intro');
  const visto = root.classList.contains('seen');

  if (reduce || !intro || visto) {
    if (intro) intro.remove();
    pronto();
  } else {
    let tocou = false;
    const tocar = () => {
      if (tocou) return;
      tocou = true;
      try { sessionStorage.setItem('introSeen', '1'); } catch (e) {}
      intro.classList.add('go');
      setTimeout(() => { intro.classList.add('open'); pronto(); }, 320);
      setTimeout(() => intro.remove(), 1500);
    };
    const minimo = new Promise(r => setTimeout(r, 1500));
    const carregado = new Promise(r => {
      if (document.readyState === 'complete') r();
      else addEventListener('load', r, { once: true });
      setTimeout(r, 4000);
    });
    const fontes = document.fonts ? document.fonts.ready : Promise.resolve();
    Promise.all([minimo, carregado, fontes]).then(tocar);
    intro.addEventListener('click', tocar);
    setTimeout(tocar, 6000);
  }
})();
