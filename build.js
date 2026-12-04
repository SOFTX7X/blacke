'use strict';
/*
  Gera o index.html a partir do content.json.
  - Uso direto:  node build.js      (lê content.json e escreve index.html)
  - Pelo painel: o painel carrega este arquivo e chama build(content).
  Sem dependências. Todo texto vindo do conteúdo é escapado.
*/

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const pad2 = n => String(n).padStart(2, '0');
const safeUrl = u => { const s = String(u || '').trim(); return /^(https?:\/\/|mailto:|tel:)/i.test(s) ? s : ''; };
const safeAsset = p => { const s = String(p || '').trim(); return /^assets\/[A-Za-z0-9_\-./]+$/.test(s) && !s.includes('..') ? s : ''; };
const lines = s => String(s == null ? '' : s).split(/\r?\n/).map(esc).join('<br>');
const flat = s => String(s == null ? '' : s).replace(/\s*\r?\n\s*/g, ' ').trim();

/* ---------- ícones das redes ---------- */
const SVG = (inner, attrs = 'fill="none" stroke="currentColor" stroke-width="1.9"') => `<svg viewBox="0 0 24 24" aria-hidden="true" ${attrs}>${inner}</svg>`;
const ICONS = {
  whatsapp: SVG('<path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>', 'fill="currentColor"'),
  telegram: SVG('<path d="M21.6 3.4 2.9 10.6c-1 .4-.9 1.1-.2 1.3l4.8 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.5l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3-14.3c.3-1.3-.5-1.9-1.3-1.7z" fill="currentColor"/><path class="fold" d="m8.2 13.1 9.4-5.9c.4-.3.8-.1.5.2l-7.6 7-.3 3.3z"/>', ''),
  instagram: SVG('<rect x="3" y="3" width="18" height="18" rx="5.2"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none"/>'),
  email: SVG('<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="m3.5 7 8.5 6.5L20.5 7"/>', 'fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"'),
  youtube: SVG('<rect x="2.5" y="5.5" width="19" height="13" rx="3.5"/><path d="m10 9.2 5 2.8-5 2.8z" fill="currentColor" stroke="none"/>', 'fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"'),
  link: SVG('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', 'fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"')
};
const DEFAULT_LABEL = { whatsapp: 'WhatsApp', telegram: 'Telegram', instagram: 'Instagram', email: 'E-mail', youtube: 'YouTube', link: 'Link' };

function contactHref(l) {
  const v = String(l.value || '').trim();
  if (!v) return '';
  switch (l.type) {
    case 'whatsapp': {
      let d = v.replace(/\D/g, '');
      if (!d) return '';
      if (!d.startsWith('55') && d.length <= 11) d = '55' + d;
      return `https://wa.me/${d}?text=${encodeURIComponent('Olá! Vim pelo seu site.')}`;
    }
    case 'telegram': return `https://t.me/${encodeURIComponent(v.replace(/^@/, '').replace(/^https?:\/\/t\.me\//i, ''))}`;
    case 'instagram': return `https://instagram.com/${encodeURIComponent(v.replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/\/$/, ''))}`;
    case 'email': return /^[^\s@<>"]+@[^\s@<>"]+$/.test(v) ? `mailto:${v}` : '';
    default: return safeUrl(v);
  }
}

function socials(links) {
  return (links || []).map(l => {
    const href = contactHref(l);
    if (!href) return '';
    const type = ICONS[l.type] ? l.type : 'link';
    const label = l.label || DEFAULT_LABEL[type] || 'Link';
    const ext = type === 'email' ? '' : ' target="_blank" rel="noopener noreferrer"';
    return `        <a class="soc" href="${esc(href)}"${ext} aria-label="${esc(label)}" title="${esc(label)}">${ICONS[type]}</a>`;
  }).filter(Boolean).join('\n');
}

function project(p, i) {
  const st = p.status || {};
  const AL = { live: ['online', 'no ar', 'ao vivo'], wip: ['em andamento', 'em desenvolvimento', 'desenvolvendo'], soon: ['em breve', 'breve', 'lançamento', 'lancamento'], off: ['pausado', 'em pausa', 'offline', 'fora do ar'] };
  const lbl = (st.label || '').trim().toLowerCase();
  const sType = Object.keys(AL).find(k => AL[k].includes(lbl)) || st.type;
  const chipCls = ['live', 'wip', 'soon', 'off'].includes(sType) ? 'chip ' + sType : 'chip';
  const meta = (p.category || st.label)
    ? `<div class="proj-meta">${p.category ? `<span class="cat">${esc(p.category)}</span>` : ''}${st.label ? `<span class="${chipCls}"><i></i>${esc(st.label)}</span>` : ''}</div>`
    : '';

  let prog = '';
  const pv = p.progress && p.progress.value;
  if (pv !== undefined && pv !== null && pv !== '' && !isNaN(+pv)) {
    const v = Math.max(0, Math.min(100, Math.round(+pv)));
    const note = p.progress.note ? `<small>${esc(p.progress.note)}</small>` : '';
    prog = `<div class="prog${v === 100 ? ' done' : ''}" style="--v:${v}"><div class="prog-top"><span>PROGRESSO</span><b><em data-count="${v}">0</em>%</b></div><div class="prog-bar"><i></i></div>${note}</div>`;
  }

  const lk = p.link || {};
  const url = safeUrl(lk.url);
  const link = url
    ? `<a class="link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(lk.label || 'Acessar projeto')} <span>↗</span></a>`
    : (lk.label ? `<span class="link off">${esc(lk.label)}</span>` : '');

  const img = safeAsset(p.image);
  let body = img
    ? (p.fit === 'fill'
      ? `<div class="win-body fill"><img src="${esc(img)}" alt="${esc('Tela inicial do ' + flat(p.name))}" loading="lazy"></div>`
      : p.fit === 'contain'
      ? `<div class="win-body contain"><img class="bk" src="${esc(img)}" alt="" aria-hidden="true" loading="lazy"><img src="${esc(img)}" alt="${esc('Tela inicial do ' + flat(p.name))}" loading="lazy"></div>`
      : `<div class="win-body"><img src="${esc(img)}" alt="${esc('Tela inicial do ' + flat(p.name))}" loading="lazy"></div>`)
    : `<div class="win-body soon"><img class="mark" src="assets/logo.png" alt=""><span class="ph">${esc(p.soonLabel || 'EM BREVE')}</span><span class="bar"></span></div>`;

  const gal = img ? [img, ...(Array.isArray(p.gallery) ? p.gallery : []).map(safeAsset).filter(Boolean)] : [];
  if (gal.length > 1) {
    body = body.replace(/^<div class="win-body([^"]*)">/, (m, c) => `<div class="win-body gal${c}" data-gal="${esc(JSON.stringify(gal))}" data-alt="${esc('Foto do ' + flat(p.name))}">`)
      .replace(/<\/div>$/, `<button type="button" class="g-nav g-prev" aria-label="Foto anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button><button type="button" class="g-nav g-next" aria-label="Próxima foto"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button><div class="g-dots" aria-hidden="true">${gal.map((_, k) => `<i${k ? '' : ' class="on"'}></i>`).join('')}</div><span class="g-count" aria-hidden="true">1/${gal.length}</span></div>`);
  }

  return `      <article class="proj reveal">
        <div class="proj-info">
          <span class="bignum" aria-hidden="true">${pad2(i + 1)}</span>
          ${[meta, `<h3>${esc(flat(p.name))}</h3>`, p.description ? `<p>${esc(p.description)}</p>` : '', prog, link].filter(Boolean).join('\n          ')}
        </div>
        <div class="win">
          <div class="win-bar"><i></i><span class="url">${esc(hostOf(p.link && p.link.url) || 'em breve')}</span><span class="wb-tick" aria-hidden="true"></span></div>
          ${body}
        </div>
      </article>`;
}

/* Mini-interfaces do bento "Como eu penso". São maquetes em CSS puro:
   nada de imagem, nada de JS — cada uma se monta sozinha em laço. */
const MINI = [
  /* 01 estrutura */
  `<div class="mk mk--page">
     <div class="mk__s mk__nav"><i class="dot"></i><span class="b" style="width:34px"></span><span class="pill"></span></div>
     <div class="mk__s mk__hero"><span class="b b--lg" style="width:62%"></span><span class="b" style="width:44%"></span><span class="pill pill--blue"></span></div>
     <div class="mk__s mk__cols"><span></span><span></span><span></span></div>
   </div>`,
  /* 02 o clique */
  `<div class="mk mk--cta">
     <span class="b" style="width:70%"></span><span class="b" style="width:52%"></span>
     <span class="pill pill--blue"></span>
   </div>
   <svg class="tk__cursor" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3l14 8-6 1.6L10.4 19z" fill="#fff" stroke="#0a0a12" stroke-width="1.4" stroke-linejoin="round"/></svg>`,
  /* 03 hierarquia */
  `<div class="mk mk--type">
     <span class="b t1"></span><span class="b t2"></span>
     <span class="b t3"></span><span class="b t4"></span><span class="b t5"></span>
   </div>`,
  /* 04 o momento */
  `<div class="mk mk--scroll">
     <div class="mk__feed">
       <span class="b" style="width:80%"></span><span class="b" style="width:64%"></span>
       <div class="mk__arg"><i></i><span class="b"></span></div>
       <span class="b" style="width:72%"></span><span class="b" style="width:56%"></span>
       <span class="b" style="width:68%"></span>
     </div>
     <span class="mk__track"></span>
   </div>`,
  /* 05 interação */
  `<div class="mk mk--toggle">
     <div class="mk__row"><span class="mk__sw"></span><span class="bars"><span class="b" style="width:70%"></span><span class="b" style="width:46%"></span></span></div>
     <div class="mk__row mk__row--b"><span class="mk__sw"></span><span class="bars"><span class="b" style="width:60%"></span><span class="b" style="width:38%"></span></span></div>
   </div>`,
  /* 06 a oferta */
  `<div class="mk mk--plans">
     <div class="plan"><span class="b price"></span><div class="chk"><i></i><span class="b"></span></div><div class="chk"><i></i><span class="b"></span></div><span class="pill"></span></div>
     <div class="plan plan--hot"><span class="tagpill"></span><span class="b price"></span><div class="chk"><i></i><span class="b"></span></div><div class="chk"><i></i><span class="b"></span></div><div class="chk"><i></i><span class="b"></span></div><span class="pill pill--blue"></span></div>
     <div class="plan"><span class="b price"></span><div class="chk"><i></i><span class="b"></span></div><div class="chk"><i></i><span class="b"></span></div><span class="pill"></span></div>
   </div>`,
];

/* Desenhos dos cartões de serviço. Mesma regra do bento: CSS puro,
   nenhuma imagem, nenhum JS. Cada um se monta em laço. */
const SVCVIZ = [
  /* site do zero  */ `<div class="sv sv--build"><i class="sv__b1"></i><i class="sv__b2"></i><i class="sv__b3"></i><i class="sv__b4"></i></div>`,
  /* landing       */ `<div class="sv sv--land"><i class="sv__h"></i><i class="sv__p"></i><i class="sv__btn"></i><i class="sv__ray"></i></div>`,
  /* player        */ `<div class="sv sv--play"><i class="sv__screen"></i><i class="sv__tri"></i><i class="sv__bar"></i></div>`,
  /* painel        */ `<div class="sv sv--panel"><i class="sv__side"></i><i class="sv__r1"></i><i class="sv__r2"></i><i class="sv__r3"></i></div>`,
  /* velocidade    */ `<div class="sv sv--speed"><svg viewBox="0 0 48 30" aria-hidden="true"><path class="sv__arcbg" d="M5 27a19 19 0 0 1 38 0" pathLength="100"/><path class="sv__arc" d="M5 27a19 19 0 0 1 38 0" pathLength="100"/></svg><i class="sv__nee"></i></div>`,
  /* manutenção    */ `<div class="sv sv--keep"><i class="sv__n1"></i><i class="sv__n2"></i><i class="sv__n3"></i><i class="sv__wire"></i></div>`,
];

function accentTitle(t) {
  const m = String(t || '').match(/^([\s\S]*?)([?!]?)$/);
  return esc(m[1]) + (m[2] ? `<span class="q">${esc(m[2])}</span>` : '');
}

function build(c) {
  c = c || {};
  const site = c.site || {}, hero = c.hero || {}, contact = c.contact || {};
  const brand = (site.brand || 'BLACKE').toString().toUpperCase();
  const projects = Array.isArray(c.projects) ? c.projects : [];
  const phrases = (hero.phrases || []).map(s => String(s)).filter(s => s.trim());
  const mqWords = (c.marquee || []).map(s => String(s).trim()).filter(Boolean);
  if (!mqWords.length) mqWords.push(brand);
  const bandAria = mqWords.join(' · ');
  const marquee = (c.marquee || []).map(s => String(s)).filter(s => s.trim());
  const data = JSON.stringify({ phrases: phrases.length ? phrases : [''], marquee: marquee.length ? marquee : [brand] }).replace(/</g, '\\u003c');
  const count = projects.length === 1 ? '01 criação' : `${pad2(projects.length)} criações`;
  const letters = [...brand].map((ch, i) => `<span style="--i:${i}">${esc(ch)}</span>`).join('');
  const curtain = [0, 1, 2, 3, 4, 5, 6].map(k => `<i style="--k:${k}"></i>`).join('');

  /* ---------------- seções novas (estrutura longa) ---------------- */
  const ICO = {
    seta: SVG('<path d="M7 17 17 7M8 7h9v9"/>'),
    esq: SVG('<path d="M15 18l-6-6 6-6"/>'),
    dir: SVG('<path d="M9 18l6-6-6-6"/>'),
  };

  /* 01 · vitrine: os projetos num cilindro 3D */
  const vitrine = projects.length ? `
  <section id="vitrine" class="xs">
    <header class="sec-head reveal"><h2>Vitrine</h2><span class="count">arraste para girar</span></header>
    <div class="xs__stage" id="xsStage">
      <div class="xs__glow" aria-hidden="true"></div>
      <div class="xs__ring" id="xsRing">
${projects.map((p, i) => { const img = safeAsset(p.image); return `        <article class="xs__card" data-i="${i}">${img ? `<img class="xs__bk" src="${img}" alt="" aria-hidden="true" loading="lazy" draggable="false"><img class="xs__img" src="${img}" alt="" loading="lazy" draggable="false">` : ''}<span class="xs__label">${esc(flat(p.name))}</span></article>`; }).join('\n')}
      </div>
    </div>
    <div class="xs__info">
      <span class="xs__count"><b id="xsNum">01</b> / ${pad2(projects.length)}</span>
      <div class="xs__text" id="xsText">
${projects.map((p, i) => `        <div${i === 0 ? ' class="is-on"' : ''}><div class="xs__name">${esc(flat(p.name))}</div><div class="xs__role">${esc(p.category || '')}</div><div class="xs__desc">${esc(flat(p.description))}</div></div>`).join('\n')}
      </div>
      <div class="xs__nav">
        <button class="icon-btn" id="xsPrev" type="button" aria-label="Projeto anterior">${ICO.esq}</button>
        <button class="icon-btn" id="xsNext" type="button" aria-label="Próximo projeto">${ICO.dir}</button>
      </div>
    </div>
  </section>` : '';

  /* 02 · como eu penso: bento de mini-interfaces que se montam sozinhas */
  const pensar = Array.isArray(c.thinking) && c.thinking.length ? `
  <section id="pensar" class="think">
    <header class="sec-head reveal"><h2>Como eu penso</h2><span class="count">${pad2(c.thinking.length)} princípios</span></header>
    <div class="tk__grid reveal" id="tkGrid">
${c.thinking.slice(0, 6).map((t, i) => `      <article class="tk${i === 0 || i === 5 ? ' tk--wide' : ''}">
        <div class="tk__viz" aria-hidden="true">${MINI[i] || ''}</div>
        <div class="tk__body"><span class="tk__no">${pad2(i + 1)}</span><h3 class="tk__t">${esc(flat(t))}</h3></div>
      </article>`).join('\n')}
    </div>
  </section>` : '';

  /* 03 · processo: linha do tempo com anel que preenche sozinho */
  const etapas = Array.isArray(c.process) ? c.process.slice(0, 6) : [];
  const processo = etapas.length ? `
  <section id="processo" class="proc">
    <header class="sec-head reveal"><h2>Processo</h2><span class="count">${pad2(etapas.length)} etapas</span></header>
    <div class="proc__track reveal" id="procTrack" role="tablist" aria-label="Etapas do processo">
      <div class="proc__line" aria-hidden="true"><i id="procFill"></i></div>
${etapas.map((e, i) => `      <button class="proc__step${i === 0 ? ' is-on' : ''}" type="button" role="tab" aria-selected="${i === 0}"><span class="proc__node"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="17" pathLength="100"/></svg>${pad2(i + 1)}</span><span class="proc__label">${esc(e.title || '')}</span></button>`).join('\n')}
    </div>
    <div class="proc__panel reveal">
      <div class="proc__big" id="procBig" aria-hidden="true">01</div>
      <div class="proc__copy" id="procCopy">
${etapas.map((e, i) => `        <div${i === 0 ? ' class="is-on"' : ''}><h3>${esc(e.title || '')}</h3><p>${esc(flat(e.text))}</p></div>`).join('\n')}
      </div>
      <div class="xs__nav">
        <button class="icon-btn" id="procPrev" type="button" aria-label="Etapa anterior">${ICO.esq}</button>
        <button class="icon-btn" id="procNext" type="button" aria-label="Próxima etapa">${ICO.dir}</button>
      </div>
    </div>
    <div class="section-curtain section-curtain--to-light" id="curtainLight" aria-hidden="true"></div>
  </section>` : '';

  /* números da faixa: saem dos próprios projetos, nada inventado */
  const noAr = projects.filter(p => (p.status || {}).type === 'live').length;
  const emDev = projects.filter(p => ['wip', 'soon'].includes((p.status || {}).type)).length;
  /* trunca em vez de arredondar: 99,67 virando 100 daria a entender que
     está tudo pronto, com um projeto ainda em breve */
  const media = projects.length
    ? Math.floor(projects.reduce((s, p) => s + (Number((p.progress || {}).value) || 0), 0) / projects.length)
    : 0;
  const numeros = projects.length ? `
      <div class="band reveal">
        <div class="band__row">
          <div class="band__n"><span class="n" data-count="${projects.length}">0</span><span class="l">criações</span></div>
          <div class="band__n"><span class="n" data-count="${noAr}">0</span><span class="l">no ar</span></div>
          <div class="band__n"><span class="n" data-count="${emDev}">0</span><span class="l">em produção</span></div>
          <div class="band__n"><span class="n" data-count="${media}">0</span><span class="l">% médio</span></div>
        </div>
      </div>` : '';

  /* 06 · perguntas */
  const faq = Array.isArray(c.faq) && c.faq.length ? `
  <section id="faq" class="faq-sec">
    <header class="sec-head reveal"><h2>Perguntas</h2><span class="count">${pad2(c.faq.length)}</span></header>
    <div class="faq__list reveal" id="faqList">
${c.faq.map((f, i) => `      <div class="faq__item">
        <button class="faq__row" type="button" aria-expanded="false"><span class="faq__num">${pad2(i + 1)}</span><span class="faq__q">${esc(flat(f.q))}</span><span class="faq__icon" aria-hidden="true"></span></button>
        <div class="faq__panel"><div><p class="faq__a">${esc(flat(f.a))}</p></div></div>
      </div>`).join('\n')}
    </div>
  </section>` : '';

  /* 07 · posicionamento: frase grande que acende palavra por palavra */
  const stance = (c.stance || '').trim() ? `
  <section class="stance" id="posicionamento">
    <p id="stanceText">${lines(c.stance)}</p>
  </section>` : '';



  /* 01 · serviços: grelha de seis, com a luz seguindo o cursor */
  const servicos = Array.isArray(c.services) && c.services.length ? `
  <section id="servicos" class="svc-sec">
    <header class="sec-head reveal"><h2>O que eu faço</h2><span class="count">${pad2(Math.min(c.services.length, 6))} frentes</span></header>
    <div class="svc__grid reveal" id="svcGrid">
${c.services.slice(0, 6).map((s, i) => `      <article class="svc svc--${i + 1}${i === 5 ? ' svc--wide' : ''}" style="--k:${i}">
        <span class="svc__spot" aria-hidden="true"></span>
        <span class="svc__no">${pad2(i + 1)}</span>
        <div class="svc__media" aria-hidden="true">${SVCVIZ[i] || ''}</div>
        <div class="svc__body">
          <h3>${esc(flat(s.t))}</h3>
          <p>${esc(flat(s.x))}</p>
        </div>
        <span class="svc__arrow" aria-hidden="true">${ICO.seta}</span>
      </article>`).join('\n')}
    </div>
    <div class="svc__cta reveal"><a class="btn magnetic" href="#contato">Quero um desses ${ICO.seta}</a></div>
  </section>` : '';

  /* 04 · modelos: três formas de começar, uma delas em destaque */
  const modelos = Array.isArray(c.models) && c.models.length ? `
  <section id="modelos" class="mf-sec">
    <header class="sec-head sec-head--center reveal"><h2>Como a gente começa</h2><span class="count">${pad2(c.models.length)} caminhos</span></header>
    <div class="mf__grid reveal">
${c.models.slice(0, 4).map((m, i) => `      <div class="mf__cell${m.hot ? ' is-hot' : ''}" style="--k:${i}">
        <span class="mf__no">${pad2(i + 1)}</span>
        <div class="mf__icon" aria-hidden="true"><i></i><i></i><i></i></div>
        <h3>${esc(flat(m.t))}</h3>
        <p>${esc(flat(m.x))}</p>${m.hot ? '\n        <span class="mf__flag">mais pedido</span>' : ''}
      </div>`).join('\n')}
    </div>
  </section>` : '';

  /* · notas: o mesmo carrossel que a referência usa para depoimento.
     Aqui, enquanto não houver recado de cliente de verdade, roda frase
     minha: quem tiver "by" aparece assinado, quem não tiver fica sem
     assinatura em vez de virar elogio de um cliente que não existe. */
  const notas = Array.isArray(c.quotes) && c.quotes.length ? `
  <section id="notas" class="ts-sec">
    <header class="sec-head reveal"><h2>${c.quotes.some(q => (q.by || '').trim()) ? 'O que dizem' : 'Notas'}</h2><span class="count"><b id="tsNum">01</b> / ${pad2(c.quotes.length)}</span></header>
    <div class="ts reveal" id="ts">
      <span class="ts__mark" aria-hidden="true">&rdquo;</span>
      <div class="ts__list">
${c.quotes.map((q, i) => `        <figure class="ts__card${i === 0 ? ' is-on' : ''}">
          <blockquote class="ts__quote">${esc(flat(q.text))}</blockquote>${(q.by || '').trim() ? `
          <figcaption class="ts__by"><span class="n">${esc(flat(q.by))}</span>${(q.role || '').trim() ? `<span class="r">${esc(flat(q.role))}</span>` : ''}</figcaption>` : ''}
        </figure>`).join('\n')}
      </div>
      <div class="ts__dots" id="tsDots" role="tablist" aria-label="Notas">
${c.quotes.map((q, i) => `        <button type="button" role="tab" aria-selected="${i === 0}" aria-label="Nota ${i + 1}"${i === 0 ? ' class="is-on"' : ''}></button>`).join('\n')}
      </div>
    </div>
  </section>` : '';

  /* · sobre: entra no bloco claro, junto dos projetos */
  const ab = c.about || {};
  const abBody = (Array.isArray(ab.body) ? ab.body : []).map(p =>
    /* *palavra* vira destaque roxo, pra não precisar escrever HTML no painel */
    `        <p>${esc(flat(p)).replace(/\*([^*]+)\*/g, '<span class="fw">$1</span>')}</p>`).join('\n');
  const abFoto = safeAsset(ab.photo);
  const sobre = abBody ? `
      <section id="sobre" class="about reveal">
        <div class="about__photo">
${abFoto ? `          <img src="${abFoto}" alt="" loading="lazy">` : `          <div class="about__mono" aria-hidden="true"><img src="assets/logo.png" alt="" onerror="this.remove()"></div>`}
          <span class="about__badge" aria-hidden="true"><i></i></span>
        </div>
        <div class="about__text">
          <header class="sec-head"><h2>${esc(ab.title || 'Quem faz')}</h2><span class="count">${esc(brand)}</span></header>
${abBody}
        </div>
      </section>` : '';

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,minimum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="theme-color" content="#0b0b10">
<meta name="description" content="${esc(site.description)}">
<title>${esc(site.title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@700;900&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="icon" type="image/png" href="assets/logo.png">
<link rel="stylesheet" href="style.css">
<script>window.__SITE=${data};</script>
<script src="script.js" defer></script>
<noscript><style>.curtain,.intro{display:none}.loading *,.loading{animation-play-state:running!important}</style></noscript>
<script>try{if(sessionStorage.getItem("introSeen"))document.documentElement.classList.add("seen")}catch(e){}</script>
</head>
<body class="loading">
<div class="intro" aria-hidden="true">
  <div class="half a"></div><div class="half b"></div>
  <svg class="slash" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 60 L100 40" pathLength="1"/></svg>
  <div class="intro-core">
    <img src="assets/logo.png" alt="">
    <div class="intro-word">${letters}</div>
    <i class="intro-line"></i>
    <small>${esc((c.intro || {}).line)}</small>
  </div>
</div>
<div class="curtain" data-s="out" aria-hidden="true">${curtain}</div>
<canvas id="bg" aria-hidden="true"></canvas>
<div class="grain" aria-hidden="true"></div>
<div class="spot" aria-hidden="true"></div>
<div class="progress" aria-hidden="true"></div>

<header>
  <a class="logo" href="#inicio"><img src="assets/logo.png" alt="" onerror="this.remove()"><b>${esc(brand)}</b><span>_</span></a>
  <button class="menu-btn" id="menuBtn" type="button" aria-expanded="false" aria-controls="siteNav" aria-label="Abrir menu"><i></i><i></i><i></i></button>
  <nav aria-label="Navegação" id="siteNav">
    <a href="#inicio" data-spy="inicio">Início</a>
    <a href="#servicos" data-spy="servicos">Serviços</a>
    <a href="#vitrine" data-spy="vitrine">Vitrine</a>
    <a href="#processo" data-spy="processo">Processo</a>
    <a href="#projetos" data-spy="projetos">Projetos</a>
    <a href="#sobre" data-spy="sobre">Sobre</a>
    <a href="#contato" class="nav-cta magnetic" data-spy="contato">Contato</a>
  </nav>
</header>

<main id="inicio">
  <!-- HERO -->
  <section class="hero">
    <div class="hero-in">
    <img class="hero-logo" src="assets/logo.png" alt="Logo ${esc(brand)}" width="564" height="427">
    <p class="tag"><i></i> ${esc(hero.tag)}</p>
    <h1 class="glitch" data-text="${esc(brand)}" aria-label="${esc(brand)}"></h1>
    <p class="typing"><span id="typed"></span><b class="caret"></b></p>
    <div class="hero-actions">
      <a class="btn magnetic" href="#projetos">${esc(hero.primary || 'Ver projetos')}</a>
      <a class="btn ghost magnetic" href="#contato">${esc(hero.secondary || 'Falar comigo')}</a>
    </div>
    <a class="scroll-hint" href="#projetos" aria-label="Rolar para projetos"><span></span></a>
    </div>
  </section>

  <div class="mq" role="img" aria-label="${esc(bandAria)}">
    <div class="mq-track" aria-hidden="true">${[0, 1].map(() => `<div class="mq-set">${mqWords.map(w => `<span class="mq-w">${esc(w)}</span><i class="mq-s"></i>`).join('')}</div>`).join('')}</div>
  </div>

  <!-- 01 O QUE EU FAÇO -->${servicos}

  <!-- 02 VITRINE -->${vitrine}

  <!-- 02 COMO EU PENSO -->${pensar}

  <!-- 04 COMO A GENTE COMEÇA -->${modelos}

  <!-- 05 PROCESSO (entrega para o bloco claro) -->${processo}

  <!-- BLOCO CLARO: projetos + números -->
  <div class="sheet">
    <section id="projetos" class="projects">
      <header class="sec-head reveal">
        <h2>Projetos</h2>
        <span class="count">${count}</span>
      </header>

      <div class="list">
${projects.map(project).join('\n\n')}
      </div>
${sobre}
${numeros}
      <div class="section-curtain section-curtain--to-dark" id="curtainDark" aria-hidden="true"></div>
    </section>
  </div>

  <!-- 07 NOTAS -->${notas}

  <!-- 08 PERGUNTAS -->${faq}

  <!-- 07 POSICIONAMENTO -->${stance}

  <!-- CONTATO -->
  <section id="contato" class="contact">
    <div class="cta__card reveal">
      <header class="sec-head sec-head--center">
        <h2>${accentTitle(contact.title)}</h2>
      </header>
      <p class="lead">${esc(contact.lead)}</p>

      <div class="socials">
${socials(contact.links)}
      </div>
    </div>
  </section>
</main>

<footer>
  <span>${esc(c.footer)}</span>
  <div class="foot__mark" aria-hidden="true"><img src="assets/logo.png" alt=""></div>
</footer>
</body>
</html>
`;
}

module.exports = { build, ICONS };

if (typeof require === 'function' && typeof module !== 'undefined' && require.main === module) {
  const fs = require('fs'), path = require('path');
  const content = JSON.parse(fs.readFileSync(path.join(__dirname, 'content.json'), 'utf8'));
  fs.writeFileSync(path.join(__dirname, 'index.html'), build(content));
  console.log('index.html gerado.');
}
