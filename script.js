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
  const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

  /* ---------- brilho roxo do fundo: uma camada, só gira ------------- */
  if (!reduce) {
    const g = document.createElement('div');
    g.className = 'glow';
    g.setAttribute('aria-hidden', 'true');
    body.prepend(g);
  }

  /* ---------- o nome, letra por letra -------------------------------- */
  const h1 = $('.glitch');
  if (h1) {
    const word = h1.dataset.text || h1.textContent.trim();
    h1.innerHTML = [...word]
      .map((c, i) => `<span class="ch" style="--i:${i}" aria-hidden="true">${c}</span>`)
      .join('');
  }

  /* ---------- corte de katana nos títulos ---------------------------
     Duplica o texto em duas metades recortadas na diagonal. O recorte é
     fixo; o que anima são as metades deslizando e o brilho da lâmina. */
  const cortar = h => {
    if (h.querySelector('.cut')) return;
    const dentro = h.innerHTML;
    h.innerHTML =
      '<span class="cut">' +
        '<span class="a">' + dentro + '</span>' +
        '<span class="b" aria-hidden="true">' + dentro + '</span>' +
        '<i class="lam" aria-hidden="true"></i>' +
      '</span>';
  };
  $$('.sec-head h2, .proj h3').forEach(cortar);

  /* ---------- fatia a imagem do projeto em três tiras ---------------
     Três cópias da mesma foto (mesmo src, um download só), cada uma
     recortada num terço. O recorte é fixo; quem anda é cada tira. */
  if (!reduce && matchMedia('(min-width:861px)').matches) {
    $$('.win-body:not(.contain):not(.gal)').forEach(b => {
      const base = b.querySelector(':scope > img:not(.mark)');
      if (!base) return;
      b.classList.add('fatiado');
      for (let f = 0; f < 3; f++) {
        const c = base.cloneNode(false);
        c.classList.add('fatia');
        c.dataset.f = f;
        c.alt = '';
        c.setAttribute('aria-hidden', 'true');
        b.insertBefore(c, base);
      }
    });
  }

  /* ---------- cortina entre seções (sobe por cima da que sai) -------- */
  if (!reduce) {
    ['.hero', '#projetos'].forEach(sel => {
      const s = $(sel);
      if (!s) return;
      const c = document.createElement('i');
      c.className = 'corte';
      c.setAttribute('aria-hidden', 'true');
      s.appendChild(c);
    });
  }

  /* ---------- palavras do contato acendem conforme a rolagem --------- */
  (function () {
    const lead = $('.lead');
    if (!lead || reduce) return;
    let pi = 0;
    const saida = [];
    [...lead.childNodes].forEach(no => {
      if (no.nodeType === 3) {
        no.textContent.split(/(\s+)/).forEach(t => {
          if (!t) return;
          if (!t.trim()) { saida.push(' '); return; }
          saida.push(`<span class="pw" style="--pi:${pi++}">${esc(t)}</span>`);
        });
      } else if (no.nodeType === 1) {
        saida.push(no.outerHTML);
      }
    });
    lead.innerHTML = saida.join('');
  })();

  /* ---------- borda acesa seguindo o ponteiro nas janelas ------------ */
  if (!reduce && matchMedia('(hover:hover) and (pointer:fine)').matches) {
    $$('.win').forEach(w => {
      const luz = document.createElement('i');
      luz.className = 'luz';
      luz.setAttribute('aria-hidden', 'true');
      w.appendChild(luz);
      w.addEventListener('pointermove', e => {
        const r = w.getBoundingClientRect();
        w.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        w.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* ---------- frase do hero: texto fixo, sem digitação --------------- */
  const typed = $('#typed');
  if (typed) {
    const SITE = window.__SITE || {};
    const phrases = (SITE.phrases && SITE.phrases.length) ? SITE.phrases : ['Meu site de criações.'];
    typed.textContent = phrases[0];
  }

  /* ---------- entradas por rolagem: observa, marca e esquece --------
     Nada roda a cada quadro: a transição é do CSS e acontece uma vez. */
  const alvos = [...new Set([...$$('.reveal'), ...$$('.proj'), ...$$('.sec-head'), ...$$('.socials')])];
  if (reduce || !('IntersectionObserver' in window)) {
    alvos.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    }), { threshold: .14, rootMargin: '0px 0px -8% 0px' });
    alvos.forEach(el => io.observe(el));
  }

  /* ---------- porcentagem sobe até o valor, uma vez ------------------ */
  $$('[data-count]').forEach(el => {
    const fim = +el.dataset.count;
    if (reduce || !('IntersectionObserver' in window)) { el.textContent = fim; return; }
    el.textContent = '0';
    const io = new IntersectionObserver(es => {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      const t0 = performance.now(), dur = 1400;
      (function passo(t) {
        const k = Math.min(1, (t - t0) / dur);
        el.textContent = Math.round((1 - Math.pow(1 - k, 3)) * fim);
        if (k < 1) requestAnimationFrame(passo);
      })(t0);
    }, { threshold: .6 });
    io.observe(el.closest('.prog') || el.closest('.band') || el);
  });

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

  /* ---------- menu do celular: abre, fecha, trava a rolagem ---------- */
  (function () {
    const btn = $('#menuBtn'), nav = $('#siteNav');
    if (!btn || !nav) return;
    const fechar = () => {
      root.classList.remove('nav-open');
      btn.setAttribute('aria-expanded', 'false');
    };
    const alternar = () => {
      const abrir = !root.classList.contains('nav-open');
      root.classList.toggle('nav-open', abrir);
      btn.setAttribute('aria-expanded', String(abrir));
    };
    btn.addEventListener('click', alternar);
    $$('a', nav).forEach(a => a.addEventListener('click', fechar));
    addEventListener('keydown', e => { if (e.key === 'Escape') fechar(); });
    matchMedia('(min-width:761px)').addEventListener('change', e => { if (e.matches) fechar(); });
  })();

  /* ---------- menu: acende a seção em que você está ------------------ */
  (function () {
    const links = $$('nav a[href^="#"]');
    if (!links.length || !('IntersectionObserver' in window)) return;
    const hero = $('.hero');
    const pares = links
      .map(l => l.getAttribute('href').slice(1))
      .map(n => [n, n === 'inicio' ? (document.getElementById('inicio') || hero) : document.getElementById(n)]);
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

  /* ---------- onda no clique: só dentro de botões e links ----------- */
  if (!reduce) {
    document.addEventListener('pointerdown', e => {
      const alvo = e.target.closest && e.target.closest('.btn,.link:not(.off),.nav-cta,.soc,.g-nav');
      if (!alvo) return;
      const r = alvo.getBoundingClientRect();
      const d = Math.max(r.width, r.height) * 2.2;
      const o = document.createElement('span');
      o.className = 'onda';
      o.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left}px;top:${e.clientY - r.top}px`;
      alvo.appendChild(o);
      setTimeout(() => o.remove(), 560);
    }, { passive: true });
  }

  /* ---------- 01 VITRINE: coverflow com arrasto ---------------------- */
  (function () {
    const stage = $('#xsStage'), ring = $('#xsRing');
    if (!stage || !ring) return;
    const cards = $$('.xs__card', ring);
    const textos = $$('#xsText > div');
    const num = $('#xsNum');
    const n = cards.length;
    if (!n) return;
    let cur = 0;

    /* distância em passos até o cartão do meio, pelo caminho mais curto */
    const volta = o => { while (o > n / 2) o -= n; while (o < -n / 2) o += n; return o; };

    function montar() {
      const w = stage.clientWidth;
      const cw = Math.round(Math.min(330, Math.max(200, w * 0.44)));
      const vao = cw * 0.76, fundo = cw * 0.55, giro = 34;
      cards.forEach((c, i) => {
        const o = volta(i - cur), a = Math.abs(o);
        c.style.setProperty('--cw', cw + 'px');
        c.style.setProperty('--d', a.toFixed(2));
        c.style.transform =
          `translate(-50%,-50%) translateX(${(o * vao).toFixed(1)}px) ` +
          `translateZ(${(-a * fundo).toFixed(1)}px) rotateY(${(-o * giro).toFixed(1)}deg)`;
        c.style.zIndex = String(100 - Math.round(a * 10));
        c.classList.toggle('is-center', o === 0);
      });
      textos.forEach((t, i) => t.classList.toggle('is-on', i === cur));
      if (num) num.textContent = String(cur + 1).padStart(2, '0');
    }
    const ir = d => { cur = (cur + d + n) % n; montar(); };

    const prev = $('#xsPrev'), next = $('#xsNext');
    if (prev) prev.addEventListener('click', () => ir(-1));
    if (next) next.addEventListener('click', () => ir(1));
    cards.forEach((c, i) => c.addEventListener('click', () => {
      if (arrastou) return;
      if (i !== cur) { cur = i; montar(); }
    }));

    /* arrasto */
    let x0 = null, acc = 0, arrastou = false;
    stage.addEventListener('pointerdown', e => { x0 = e.clientX; acc = 0; arrastou = false; });
    stage.addEventListener('pointermove', e => {
      if (x0 == null) return;
      const dx = e.clientX - x0;
      if (Math.abs(dx) > 8) arrastou = true;
      const passo = Math.max(60, stage.clientWidth * 0.12);
      if (Math.abs(dx - acc) > passo) { ir(dx > acc ? -1 : 1); acc = dx; }
    });
    const solta = () => { x0 = null; setTimeout(() => { arrastou = false; }, 60); };
    stage.addEventListener('pointerup', solta);
    stage.addEventListener('pointercancel', solta);
    stage.addEventListener('pointerleave', solta);

    stage.tabIndex = 0;
    stage.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') ir(1);
      else if (e.key === 'ArrowLeft') ir(-1);
    });
    addEventListener('resize', montar);
    montar();
  })();

  /* ---------- 02 bento: as maquetes só animam quando estão na tela --- */
  (function () {
    const grid = $('#tkGrid');
    if (!grid || !('IntersectionObserver' in window)) { if (grid) grid.classList.add('is-live'); return; }
    new IntersectionObserver(es => es.forEach(e => {
      grid.classList.toggle('is-live', e.isIntersecting);
    }), { threshold: .04 }).observe(grid);
  })();

  /* ---------- 01 serviços: mesma regra, as maquetes pausam fora da tela */
  (function () {
    const grid = $('#svcGrid');
    if (!grid || !('IntersectionObserver' in window)) { if (grid) grid.classList.add('is-live'); return; }
    new IntersectionObserver(es => es.forEach(e => {
      grid.classList.toggle('is-live', e.isIntersecting);
    }), { threshold: .04 }).observe(grid);
  })();

  /* ---------- 03 PROCESSO: linha do tempo que anda sozinha ----------- */
  (function () {
    const steps = $$('#procTrack .proc__step');
    if (!steps.length) return;
    const copies = $$('#procCopy > div');
    const big = $('#procBig'), fill = $('#procFill');
    const DUR = 6000;
    let cur = 0, timer = null, visivel = false;

    function set(i) {
      cur = (i + steps.length) % steps.length;
      steps.forEach((s, j) => {
        s.classList.toggle('is-on', j === cur);
        s.classList.toggle('is-done', j < cur);
        s.classList.remove('is-timing');
        s.setAttribute('aria-selected', j === cur ? 'true' : 'false');
      });
      copies.forEach((c, j) => c.classList.toggle('is-on', j === cur));
      if (big) big.textContent = String(cur + 1).padStart(2, '0');
      if (fill) fill.style.width = (cur / Math.max(1, steps.length - 1) * 100) + '%';
      recomeca();
    }
    function recomeca() {
      clearTimeout(timer);
      steps[cur].classList.remove('is-timing');
      if (reduce || !visivel) return;
      void steps[cur].offsetWidth;            /* reinicia o anel */
      steps[cur].style.setProperty('--dur', DUR + 'ms');
      steps[cur].classList.add('is-timing');
      timer = setTimeout(() => set(cur + 1), DUR);
    }
    steps.forEach((s, j) => s.addEventListener('click', () => set(j)));
    const p = $('#procPrev'), nx = $('#procNext');
    if (p) p.addEventListener('click', () => set(cur - 1));
    if (nx) nx.addEventListener('click', () => set(cur + 1));
    set(0);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => es.forEach(e => {
        visivel = e.isIntersecting; recomeca();
      }), { threshold: .05 }).observe($('#procTrack'));
    } else { visivel = true; recomeca(); }
  })();

  /* ---------- 01 SERVIÇOS: luz seguindo o cursor --------------------- */
  (function () {
    const cards = $$('.svc');
    if (!cards.length || reduce || matchMedia('(hover:none)').matches) return;
    cards.forEach(c => {
      c.addEventListener('pointermove', e => {
        const r = c.getBoundingClientRect();
        c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        c.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  })();

  /* ---------- 07 NOTAS: carrossel que troca sozinho ------------------- */
  (function () {
    const cards = $$('#ts .ts__card');
    if (!cards.length) return;
    const dots = $$('#tsDots button');
    const num = $('#tsNum');
    const DUR = 5200;
    let cur = 0, timer = null, visivel = false;

    function set(i) {
      cur = (i + cards.length) % cards.length;
      cards.forEach((c, j) => c.classList.toggle('is-on', j === cur));
      dots.forEach((d, j) => { d.classList.toggle('is-on', j === cur); d.setAttribute('aria-selected', j === cur ? 'true' : 'false'); });
      if (num) num.textContent = String(cur + 1).padStart(2, '0');
      recomeca();
    }
    function recomeca() {
      clearTimeout(timer);
      if (reduce || !visivel || cards.length < 2) return;
      timer = setTimeout(() => set(cur + 1), DUR);
    }
    dots.forEach((d, j) => d.addEventListener('click', () => set(j)));
    set(0);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => es.forEach(e => {
        visivel = e.isIntersecting; recomeca();
      }), { threshold: .2 }).observe($('#ts'));
    } else { visivel = true; recomeca(); }
  })();

  /* ---------- 06 FAQ: sanfona ---------------------------------------- */
  (function () {
    const itens = $$('#faqList .faq__item');
    itens.forEach(it => {
      const row = $('.faq__row', it);
      row.addEventListener('click', () => {
        const abrir = !it.classList.contains('is-open');
        itens.forEach(o => {
          o.classList.remove('is-open');
          $('.faq__row', o).setAttribute('aria-expanded', 'false');
        });
        if (abrir) { it.classList.add('is-open'); row.setAttribute('aria-expanded', 'true'); }
      });
    });
  })();

  /* ---------- 07 POSICIONAMENTO: palavra por palavra ----------------- */
  (function () {
    const p = $('#stanceText');
    if (!p || reduce) return;
    let pi = 0;
    (function quebra(no) {
      [...no.childNodes].forEach(f => {
        if (f.nodeType === 3) {
          const frag = document.createDocumentFragment();
          f.textContent.split(/(\s+)/).forEach(parte => {
            if (!parte) return;
            if (!parte.trim()) { frag.appendChild(document.createTextNode(parte)); return; }
            const s = document.createElement('span');
            s.className = 'sw';
            s.style.setProperty('--pi', pi++);
            s.textContent = parte;
            frag.appendChild(s);
          });
          no.replaceChild(frag, f);
        } else if (f.nodeType === 1) quebra(f);
      });
    })(p);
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
