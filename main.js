/* BLACKE v2: loader, smooth scroll, hero video, horizontal projects, stacked prices, cursor, menu. */
/* titles: one line when it fits, otherwise one line per part, never broken mid-way */
const fitTitles = () => {
  document.querySelectorAll('.fit').forEach(el => {
    const max = +el.dataset.max || 120, min = +el.dataset.min || 40;
    const par = el.parentElement, cs = getComputedStyle(par);
    const avail = par.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const natural = () => { el.style.width = 'max-content'; const w = el.getBoundingClientRect().width; el.style.width = ''; return w; };
    el.classList.remove('is-stacked');
    el.style.fontSize = max + 'px';
    let size = Math.min(max, max * avail / natural());
    if (size < min) {
      el.classList.add('is-stacked');
      el.style.fontSize = max + 'px';
      size = Math.min(max, max * avail / natural());
    }
    el.style.fontSize = Math.floor(size * 0.98) + 'px';
  });
};
fitTitles();
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { fitTitles(); window.ScrollTrigger && ScrollTrigger.refresh(); });
/* phones: the address bar showing/hiding changes only the height; ignore that, act on real width changes */
let fitT, lastW = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === lastW) return;
  lastW = innerWidth;
  clearTimeout(fitT); fitT = setTimeout(() => { fitTitles(); window.ScrollTrigger && ScrollTrigger.refresh(); }, 150);
});

(() => {
  const root = document.documentElement;
  const loader = document.querySelector('.loader');
  const wipe = document.querySelector('.wipe');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // no libraries or reduced motion: show the page as is
  if (!window.gsap || !window.ScrollTrigger || reduce) {
    root.classList.remove('js');
    return;
  }
  gsap.registerPlugin(ScrollTrigger, SplitText);
  ScrollTrigger.config({ ignoreMobileResize: true, autoRefreshEvents: 'visibilitychange,DOMContentLoaded,load' });
  const fine = matchMedia('(pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ---------- smooth scroll
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  const go = target => lenis ? lenis.scrollTo(target, { duration: 1.6, easing: t => 1 - Math.pow(1 - t, 4) }) : document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' });

  // ---------- splits
  const brand = new SplitText('.hero__brand', { type: 'chars' });
  const titleParts = $$('.hero__title .ln > *');
  const say = new SplitText('.say__text', { type: 'words', wordsClass: 'word' });
  const bigTitles = $$('.svc__title > span, .price__title > span, .end__title > span, .work__head h2').map(el => new SplitText(el, { type: 'words,chars' }));

  // ---------- intro (loader -> wipe -> hero)
  gsap.set(brand.chars, { yPercent: 105 });
  gsap.set(titleParts, { yPercent: 110 });
  gsap.set(['.hero__kicker', '.hero__cta', '.hero__meta', '.top'], { autoAlpha: 0, y: 24 });
  gsap.set('.hero__media', { scale: 1.25 });

  const count = { v: 0 };
  const countEl = $('.loader__count span');
  const intro = gsap.timeline({ defaults: { ease: 'expo.inOut' } });
  intro
    .from('.loader__logo', { autoAlpha: 0, scale: .6, rotate: -20, duration: .9, ease: 'back.out(2)' })
    .to(count, { v: 100, duration: 1.7, ease: 'power2.inOut', onUpdate: () => { countEl.textContent = String(Math.round(count.v)).padStart(3, '0'); } }, .1)
    .to('.loader__bar', { scaleX: 1, duration: 1.7, ease: 'power2.inOut' }, .1)
    .to('.loader__logo', { rotate: 360, scale: 1.3, duration: 1.2 }, .6)
    .to('.wipe i', { scaleY: 1, duration: .7, stagger: .06 })
    .set(loader, { display: 'none' })
    .set('.wipe i', { transformOrigin: '50% 0%' })
    .to('.wipe i', { scaleY: 0, duration: .8, stagger: .06 })
    .set(wipe, { display: 'none' })
    .to('.hero__media', { scale: 1, duration: 2, ease: 'expo.out' }, '<-.3')
    .to(brand.chars, { yPercent: 0, duration: 1.4, stagger: { each: .07, from: 'center' }, ease: 'expo.out' }, '<.1')
    .to(titleParts, { yPercent: 0, duration: 1.2, stagger: .12, ease: 'expo.out' }, '<.2')
    .to(['.top', '.hero__kicker', '.hero__cta', '.hero__meta'], { autoAlpha: 1, y: 0, duration: 1, stagger: .1, ease: 'expo.out' }, '<.2')
    .add(() => { lenis && lenis.start(); ScrollTrigger.refresh(); });

  // ---------- hero on scroll: video zooms, word spreads, everything fades
  gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
    .to('.hero__media', { scale: 1.18, filter: 'brightness(.35)', ease: 'none' }, 0)
    .to('.hero__top', { yPercent: -60, autoAlpha: 0, ease: 'none' }, 0)
    .to(brand.chars, { x: i => (i - 2.5) * 70, yPercent: -40, ease: 'none' }, 0);

  // ---------- "say" text lights up word by word
  gsap.to(say.words, {
    opacity: 1, stagger: .1, ease: 'none',
    scrollTrigger: { trigger: '.say', start: 'top 75%', end: 'bottom 60%', scrub: true }
  });
  gsap.from('.say__text .red', { color: '#f3f2f0', scrollTrigger: { trigger: '.say', start: 'center 55%', end: 'bottom 55%', scrub: true } });

  // ---------- big titles: chars rise in
  bigTitles.forEach(s => gsap.from(s.chars, {
    yPercent: 80, rotateX: -90, autoAlpha: 0, transformOrigin: '50% 100%', duration: 1.1, stagger: .03, ease: 'expo.out',
    scrollTrigger: { trigger: s.elements[0], start: 'top 88%' }
  }));

  // ---------- projects
  const mm = gsap.matchMedia();
  mm.add('(min-width: 901px)', () => {
    const track = $('.work__track');
    const projs = $$('.proj');
    const dist = () => track.scrollWidth - innerWidth;
    const now = $('.work__now');
    const tween = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: {
        trigger: '.work', pin: '.work__pin', scrub: 1, start: 'top top', end: () => '+=' + dist() * 1.1, invalidateOnRefresh: true,
        onUpdate: st => {
          gsap.set('.work__bar i', { scaleX: st.progress });
          now.textContent = '0' + Math.min(3, Math.floor(st.progress * 2.999) + 1);
        }
      }
    });
    projs.forEach((p, i) => {
      const shot = $('.proj__shot', p), big = $('.proj__big', p), info = $$('.proj__info > *', p);
      if (i === 0) {
        gsap.from(shot, { rotateY: -25, scale: .8, autoAlpha: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.work', start: 'top 60%' } });
        gsap.from(info, { y: 50, autoAlpha: 0, stagger: .08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.work', start: 'top 50%' } });
      } else {
        gsap.fromTo(shot, { rotateY: -35, scale: .75, x: 200 }, { rotateY: 0, scale: 1, x: 0, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: tween, start: 'left right', end: 'left 20%', scrub: true } });
        gsap.from(info, { y: 60, autoAlpha: 0, stagger: .08, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: tween, start: 'left 70%', end: 'left 10%', scrub: true } });
      }
      gsap.fromTo(big, { xPercent: -30 }, { xPercent: -70, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
      // 3D tilt with the mouse
      if (fine) {
        const rx = gsap.quickTo(shot, 'rotateX', { duration: .6, ease: 'power3' }), ry = gsap.quickTo(shot, 'rotateY', { duration: .6, ease: 'power3' });
        shot.addEventListener('pointermove', e => { const r = shot.getBoundingClientRect(); ry(((e.clientX - r.left) / r.width - .5) * 14); rx(-((e.clientY - r.top) / r.height - .5) * 10); });
        shot.addEventListener('pointerleave', () => { rx(0); ry(0); });
      }
    });
  });
  mm.add('(max-width: 900px)', () => {
    $$('.proj').forEach(p => {
      gsap.from($('.proj__shot', p), { clipPath: 'inset(30% 30% 30% 30%)', scale: 1.1, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: p, start: 'top 80%' } });
      gsap.from($$('.proj__info > *', p), { y: 40, autoAlpha: 0, stagger: .08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: p, start: 'top 55%' } });
      gsap.fromTo($('.proj__big', p), { xPercent: -30 }, { xPercent: -70, ease: 'none', scrollTrigger: { trigger: p, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  });

  // ---------- services rows slide in
  $$('.svc__list li').forEach((li, i) => gsap.from(li, {
    xPercent: i % 2 ? 12 : -12, autoAlpha: 0, duration: 1.2, ease: 'expo.out',
    scrollTrigger: { trigger: li, start: 'top 92%' }
  }));

  // ---------- prices: earlier cards sink as the next one covers them
  const cards = $$('.sc');
  cards.forEach((c, i) => {
    gsap.from(c, { y: 120, rotate: i % 2 ? 2 : -2, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: c, start: 'top 95%' } });
    const next = cards[i + 1];
    if (next) gsap.to(c, { scale: .9, filter: 'brightness(.45)', ease: 'none', scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 150px', scrub: true } });
    const num = $('[data-num]', c);
    if (num) {
      const o = { v: 0 };
      gsap.to(o, { v: +num.dataset.num, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: c, start: 'top 70%' }, onUpdate: () => { num.textContent = Math.round(o.v); } });
    }
  });

  // ---------- end
  gsap.fromTo('.end__ninja', { scale: .6, rotate: -25 }, { scale: 1.15, rotate: 8, ease: 'none', scrollTrigger: { trigger: '.end', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.contacts li', { y: 60, scale: .6, rotate: i => (i - 2) * 8, autoAlpha: 0, duration: 1.1, stagger: .08, ease: 'back.out(1.6)', scrollTrigger: { trigger: '.contacts', start: 'top 92%' } });
  gsap.from('.end__note', { y: 30, autoAlpha: 0, duration: 1, scrollTrigger: { trigger: '.end__note', start: 'top 95%' } });

  // ---------- top bar: hides going down, comes back going up
  const top = $('.top');
  /* hides after a real run down, comes back after a real run up: no flicker from small finger moves */
  let anchorY = 0, hidden = false;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: st => {
      if (root.classList.contains('menu-open')) return;
      const y = st.scroll();
      top.classList.toggle('is-solid', y > innerHeight * .8);
      if (y < 200) { if (hidden) { hidden = false; top.classList.remove('is-hidden'); } anchorY = y; return; }
      const d = y - anchorY;
      if (!hidden && d > 80) { hidden = true; top.classList.add('is-hidden'); anchorY = y; }
      else if (hidden && d < -80) { hidden = false; top.classList.remove('is-hidden'); anchorY = y; }
      else if ((hidden && d > 0) || (!hidden && d < 0)) anchorY = y;
    }
  });

  // ---------- menu
  const menu = $('#menu'), btn = $('.top__menu'), label = $('.top__menu-t');
  const links = $$('.menu__list a');
  let open = false;
  const toggle = state => {
    open = state ?? !open;
    btn.setAttribute('aria-expanded', open);
    root.classList.toggle('menu-open', open);
    label.textContent = open ? 'Fechar' : 'Menu';
    if (open) {
      menu.hidden = false; lenis && lenis.stop();
      gsap.timeline()
        .fromTo(menu, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: .9, ease: 'expo.inOut' })
        .fromTo(links, { yPercent: 110 }, { yPercent: 0, stagger: .07, duration: .9, ease: 'expo.out' }, '-=.4')
        .fromTo('.menu__foot', { autoAlpha: 0 }, { autoAlpha: 1, duration: .5 }, '-=.5');
    } else {
      lenis && lenis.start();
      gsap.to(menu, { clipPath: 'inset(100% 0 0% 0)', duration: .8, ease: 'expo.inOut', onComplete: () => { menu.hidden = true; } });
    }
  };
  btn.addEventListener('click', () => toggle());
  addEventListener('keydown', e => { if (e.key === 'Escape' && open) toggle(false); });

  // internal links scroll smoothly
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); if (id.length < 2 || !document.querySelector(id)) return;
    e.preventDefault();
    if (open) { toggle(false); setTimeout(() => go(id), 500); } else go(id);
  }));

  // ---------- cursor
  if (fine) {
    const cur = $('.cur'), dot = $('.cur__dot'), ring = $('.cur__ring'), txt = $('.cur__txt');
    const dx = gsap.quickTo(dot, 'x', { duration: .1 }), dy = gsap.quickTo(dot, 'y', { duration: .1 });
    const rx = gsap.quickTo(ring, 'x', { duration: .5, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: .5, ease: 'power3' });
    addEventListener('pointermove', e => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); });
    document.addEventListener('pointerover', e => {
      const lab = e.target.closest('[data-cursor]');
      const hov = e.target.closest('[data-hover], a, button');
      if (lab && !e.target.closest('.proj__info')) { cur.classList.add('is-label'); cur.classList.remove('is-hover'); txt.textContent = lab.dataset.cursor; }
      else { cur.classList.remove('is-label'); cur.classList.toggle('is-hover', !!hov); }
    });
    /* on red surfaces the cursor turns white so it never disappears */
    const RED = '.menu, .btn--red, .sc--3, .fab, .svc__list a, .top__wa, .ct, .top__menu';
    const tone = t => cur.classList.toggle('on-red', root.classList.contains('menu-open') || !!(t && t.closest && t.closest(RED)));
    addEventListener('pointermove', e => tone(e.target), { passive: true });
    new MutationObserver(() => tone(document.querySelector(':hover:not(:has(:hover))'))).observe(root, { attributes: true, attributeFilter: ['class'] });
    addEventListener('pointerdown', () => gsap.to(ring, { scale: .7, duration: .15 }));
    addEventListener('pointerup', () => gsap.to(ring, { scale: 1, duration: .4, ease: 'back.out(3)' }));

    // magnetic buttons
    $$('[data-magnet]').forEach(m => {
      const mx = gsap.quickTo(m, 'x', { duration: .6, ease: 'elastic.out(1,.4)' }), my = gsap.quickTo(m, 'y', { duration: .6, ease: 'elastic.out(1,.4)' });
      m.addEventListener('pointermove', e => { const r = m.getBoundingClientRect(); mx((e.clientX - r.left - r.width / 2) * .35); my((e.clientY - r.top - r.height / 2) * .35); });
      m.addEventListener('pointerleave', () => { mx(0); my(0); });
    });

    // hero letters react to the mouse
    const hero = $('.hero');
    hero.addEventListener('pointermove', e => {
      const k = e.clientX / innerWidth - .5;
      gsap.to('.hero__video', { x: k * -30, y: (e.clientY / innerHeight - .5) * -20, duration: 1.2, ease: 'power3' });
    });
  }

  // click burst on any button
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest('.btn, .ct, .top__wa, .top__menu');
    if (!b) return;
    for (let i = 0; i < 8; i++) {
      const s = document.createElement('i');
      s.style.cssText = `position:fixed;left:${e.clientX}px;top:${e.clientY}px;width:6px;height:6px;background:#e3242b;z-index:400;pointer-events:none`;
      document.body.appendChild(s);
      const a = i / 8 * Math.PI * 2;
      gsap.to(s, { x: Math.cos(a) * 46, y: Math.sin(a) * 46, rotate: 90, autoAlpha: 0, duration: .6, ease: 'expo.out', onComplete: () => s.remove() });
    }
  });

  addEventListener('load', () => ScrollTrigger.refresh());
})();
