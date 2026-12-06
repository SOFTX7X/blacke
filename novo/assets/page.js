/* BLACKE: page motion. Entrance, scroll reveals, parallax, marquee, counters, steps line, ripple, magnetic buttons. */
{
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;

  // split headings into words
  for (const el of document.querySelectorAll('.bk-split, .bk-words')) {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words.map((w, i) => `<span class="bk-w" aria-hidden="true"><span style="--i:${i}">${w}</span></span>`).join(' ');
  }

  // stagger siblings that reveal together
  for (const group of document.querySelectorAll('.bk-svc, .bk-plans, .bk-faq, .bk-stats, .bk-steps ol, .bk-about__text')) {
    [...group.querySelectorAll(':scope > [data-rv]')].forEach((el, i) => el.style.setProperty('--rv', i));
  }

  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('bk-ready')));

  // counters
  const count = el => {
    const end = +el.dataset.count, pre = el.dataset.prefix || '';
    if (still) { el.textContent = pre + end; return; }
    const t0 = performance.now(), dur = 1400;
    const step = t => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = pre + Math.round(end * e);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  // reveal on scroll
  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('is-in');
      e.target.querySelectorAll('[data-count]').forEach(count);
      if (e.target.matches('[data-count]')) count(e.target);
      io.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
  document.querySelectorAll('[data-rv], .bk-words, .bk-bigword').forEach(el => io.observe(el));

  // steps light up
  const steps = document.querySelector('[data-steps]');
  const stepItems = steps ? [...steps.querySelectorAll('li')] : [];

  // scroll-driven bits
  const bar = document.querySelector('.bk-progress');
  const hero = document.querySelector('.bk-hero');
  const pars = [...document.querySelectorAll('[data-par]')];
  const track = document.querySelector('.bk-marquee__track');
  let mx = 0, lastY = scrollY, vel = 0, ticking = false;

  const onScroll = () => {
    const y = scrollY, vh = innerHeight;
    const max = document.documentElement.scrollHeight - vh;
    bar && bar.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);
    if (!still) {
      if (y < vh * 1.2) hero.style.setProperty('--sy', y);
      for (const img of pars) {
        const r = img.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) continue;
        const k = (r.top + r.height / 2 - vh / 2) / vh; // -1..1
        img.style.setProperty('--py', (k * -14).toFixed(1) + 'px');
      }
    }
    if (steps) {
      const r = steps.getBoundingClientRect();
      const k = Math.min(1, Math.max(0, (vh * 0.8 - r.top) / (r.height + vh * 0.3)));
      steps.style.setProperty('--sp', k.toFixed(3));
      stepItems.forEach((li, i) => li.classList.toggle('is-on', k >= (i + 0.5) / stepItems.length || li.getBoundingClientRect().top < vh * 0.7));
    }
    vel = y - lastY; lastY = y; ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  // marquee: runs on its own, speeds up and turns with the scroll
  if (track && !still) {
    let x = 0, boost = 0, dir = -1;
    const loop = () => {
      boost += (Math.min(40, Math.abs(vel)) - boost) * 0.08;
      if (vel > 1) dir = -1; else if (vel < -1) dir = 1;
      vel *= 0.9;
      x += dir * (0.6 + boost * 0.25);
      const half = track.scrollWidth / 2;
      if (x <= -half) x += half; if (x > 0) x -= half;
      track.style.transform = `translate3d(${x}px,0,0)`;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  // hero follows the mouse
  if (hero && fine && !still) {
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      hero.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    });
    hero.addEventListener('pointerleave', () => { hero.style.setProperty('--mx', 0); hero.style.setProperty('--my', 0); });
  }

  // light that follows the mouse on project screenshots
  for (const shot of document.querySelectorAll('.bk-proj__shot')) {
    shot.addEventListener('pointermove', e => {
      const r = shot.getBoundingClientRect();
      shot.style.setProperty('--hx', (e.clientX - r.left) + 'px');
      shot.style.setProperty('--hy', (e.clientY - r.top) + 'px');
    });
  }

  // magnetic primary buttons
  if (fine && !still) {
    for (const b of document.querySelectorAll('.bk-mag')) {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.setProperty('--bx', ((e.clientX - r.left - r.width / 2) * 0.25).toFixed(1) + 'px');
        b.style.setProperty('--by', ((e.clientY - r.top - r.height / 2) * 0.35).toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', () => { b.style.setProperty('--bx', '0px'); b.style.setProperty('--by', '0px'); });
    }
  }

  // ripple on click
  document.addEventListener('pointerdown', e => {
    const t = e.target.closest('.btn, .icon-row a, .bk-svc__card');
    if (!t || still) return;
    const r = t.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.2;
    const dot = document.createElement('span');
    dot.className = 'bk-ripple';
    dot.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
    t.appendChild(dot);
    setTimeout(() => dot.remove(), 650);
  });

  // only one FAQ open at a time
  const faqs = [...document.querySelectorAll('.bk-faq details')];
  faqs.forEach(d => d.addEventListener('toggle', () => { if (d.open) faqs.forEach(o => o !== d && (o.open = false)); }));
}
