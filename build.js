'use strict';
/*
  Gera o index.html (site novo do BLACKE) a partir do content.json.
  - Uso direto:  node build.js      (lê content.json e escreve index.html)
  - Pelo painel: o painel carrega este arquivo e chama build(content).
  Sem dependências. Todo texto vindo do conteúdo é escapado.
  Arquivos fixos do site: site.css, main.js, vendor/, video/, assets/.
*/

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => { const s = String(u || '').trim(); return /^(https?:\/\/|mailto:|tel:)/i.test(s) ? s : ''; };
const safeAsset = p => { const s = String(p || '').trim(); return /^assets\/[A-Za-z0-9_\-./]+$/.test(s) && !s.includes('..') ? s : ''; };
const flat = s => String(s == null ? '' : s).replace(/\s*\r?\n\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
const pad2 = n => String(n).padStart(2, '0');
/* *texto* vira destaque vermelho */
const accent = s => esc(flat(s)).replace(/\*([^*]+)\*/g, '<span class="red">$1</span>');

/* ---------- ícones das marcas (Simple Icons, CC0) ---------- */
const BRAND = {"whatsapp":{"p":"M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z","b":"#25D366","f":"#fff"},"telegram":{"p":"M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z","b":"#26A5E4","f":"#fff"},"instagram":{"p":"M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077","b":"#FF0069","f":"#fff"},"email":{"p":"M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z","b":"#EA4335","f":"#fff"},"github":{"p":"M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12","b":"#f3f2f0","f":"#08080a"},"youtube":{"p":"M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z","b":"#FF0000","f":"#fff"},"tiktok":{"p":"M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z","b":"#f3f2f0","f":"#08080a"}};
const LINK_PATH = 'M10.6 13.4a1 1 0 0 1 0-1.4l3.5-3.5a1 1 0 1 1 1.4 1.4L12 13.4a1 1 0 0 1-1.4 0ZM8.5 19a4.5 4.5 0 0 1-3.2-7.7l2.1-2.1a1 1 0 0 1 1.4 1.4l-2.1 2.1a2.5 2.5 0 0 0 3.5 3.5l2.1-2.1a1 1 0 0 1 1.4 1.4l-2.1 2.1A4.5 4.5 0 0 1 8.5 19Zm7.3-4.8a1 1 0 0 1-.7-1.7l2.1-2.1a2.5 2.5 0 0 0-3.5-3.5l-2.1 2.1a1 1 0 0 1-1.4-1.4l2.1-2.1a4.5 4.5 0 0 1 6.4 6.4l-2.1 2.1a1 1 0 0 1-.8.2Z';
const svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
const ICONS = {};
for (const k of Object.keys(BRAND)) ICONS[k] = svg(BRAND[k].p);
ICONS.link = svg(LINK_PATH);
const DEFAULT_LABEL = { whatsapp: 'WhatsApp', telegram: 'Telegram', instagram: 'Instagram', email: 'E-mail', github: 'GitHub', youtube: 'YouTube', tiktok: 'TikTok', link: 'Link' };

function waNumber(c) {
  const l = ((c.contact || {}).links || []).find(x => x.type === 'whatsapp');
  let d = String((l && l.value) || '').replace(/\D/g, '');
  if (d && !d.startsWith('55') && d.length <= 11) d = '55' + d;
  return d;
}
const wa = (num, msg) => num ? `https://wa.me/${num}?text=${encodeURIComponent(msg || 'Olá! Vim pelo seu site.')}` : '#contato';

function contactHref(l) {
  const v = String(l.value || '').trim();
  if (!v) return '';
  switch (l.type) {
    case 'whatsapp': { let d = v.replace(/\D/g, ''); if (!d) return ''; if (!d.startsWith('55') && d.length <= 11) d = '55' + d; return wa(d); }
    case 'telegram': return `https://t.me/${encodeURIComponent(v.replace(/^@/, '').replace(/^https?:\/\/t\.me\//i, ''))}`;
    case 'instagram': return `https://instagram.com/${encodeURIComponent(v.replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/\/$/, ''))}`;
    case 'email': return /^[^\s@<>"]+@[^\s@<>"]+$/.test(v) ? `mailto:${v}` : '';
    case 'github': return /^https?:\/\//i.test(v) ? safeUrl(v) : `https://github.com/${encodeURIComponent(v.replace(/^@/, ''))}`;
    default: return safeUrl(v);
  }
}
const ext = href => /^mailto:|^#/.test(href) ? '' : ' target="_blank" rel="noopener noreferrer"';

function contactTiles(links) {
  return (links || []).map(l => {
    const href = contactHref(l);
    if (!href) return '';
    const type = ICONS[l.type] ? l.type : 'link';
    const b = BRAND[type] || { b: '#e3242b', f: '#fff' };
    const label = l.label || DEFAULT_LABEL[type] || 'Link';
    return `      <li><a class="ct" href="${esc(href)}"${ext(href)} style="--b:${b.b};--f:${b.f}" data-hover>${ICONS[type]}<span>${esc(label)}</span></a></li>`;
  }).filter(Boolean).join('\n');
}

function project(p) {
  const name = flat(p.name);
  const words = name.toUpperCase().split(' ').filter(Boolean);
  const big = flat(p.big || '') || (words[0] === 'BLACKE' && words.length > 1 ? words[words.length - 1] : words[0] || '');
  const st = p.status || {};
  const live = st.type === 'live';
  const dot = live ? 'dot--on' : 'dot--soon';
  const tag = flat(p.tag || '') || (live ? ('No ar' + (/teste/i.test((p.progress && p.progress.note) || '') ? ' · em teste' : '')) : (st.label || 'Em breve'));
  const url = safeUrl(p.link && p.link.url);
  const img = safeAsset(p.image);
  const shot = img ? `<img src="${esc(img)}" alt="${esc('Tela do ' + name)}">` : `<img src="assets/logo-red.png" alt="" style="width:40%;margin:12% auto">`;
  const label = (p.link && p.link.label) || (url ? 'Abrir o site' : 'Em breve');
  return `        <article class="proj" data-cursor="${url ? 'Abrir' : 'Em breve'}">
          <p class="proj__big" aria-hidden="true">${esc(big)}</p>
          ${url ? `<a class="proj__shot" href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc('Abrir o ' + name)}">${shot}</a>` : `<div class="proj__shot">${shot}</div>`}
          <div class="proj__info">
            <p class="tag"><span class="dot ${dot}"></span>${esc(tag)}</p>
            <h3>${esc(name)}</h3>
            ${p.description ? `<p>${esc(flat(p.description))}</p>` : ''}
            ${url ? `<a class="arrow-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer" data-hover>${esc(label)} <b>↗</b></a>` : `<span class="arrow-link arrow-link--off">${esc(label)}</span>`}
          </div>
        </article>`;
}

const DEFAULT_PRICES = [
  { kind: 'Site', prefix: 'R$', value: '100', extra: '', title: 'Site simples', text: 'Uma página bonita, rápida no celular e no ar com o seu link.', button: 'Quero um site', message: 'Olá! Quero um site simples.' },
  { kind: 'Aplicativo', prefix: 'R$', value: '100', extra: '–120', title: 'App sob encomenda', text: 'Aplicativo Android do seu jeito. Projeto maior, a gente combina antes.', button: 'Quero um app', message: 'Olá! Quero um aplicativo.' },
  { kind: 'Parceria', prefix: '', value: 'Anúncio', extra: '', title: 'Sua marca nos meus projetos', text: 'Banner na tela inicial dos meus sites e apps, sem pop-up. Valor a combinar.', button: 'Propor parceria', message: 'Olá! Quero falar sobre parceria por anúncio.' }
];

function priceCard(p, i, num, last) {
  const isNum = /^\d+$/.test(String(p.value || ''));
  const v = isNum
    ? `<p class="sc__v">${p.prefix ? `<small>${esc(p.prefix)}</small>` : ''}<span data-num="${esc(p.value)}">${esc(p.value)}</span>${p.extra ? `<em>${esc(p.extra)}</em>` : ''}</p>`
    : `<p class="sc__v sc__v--txt">${esc(p.value)}</p>`;
  return `      <article class="sc sc--${Math.min(i + 1, 3)}">
        <p class="sc__k">${esc(p.kind)}</p>
        ${v}
        <div class="sc__b"><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p>
        <a class="btn ${last ? 'btn--dark' : 'btn--red'}" href="${esc(wa(num, p.message))}"${ext(wa(num, p.message))} data-hover><span>${esc(p.button || 'Chamar no WhatsApp')}</span><b>→</b></a></div>
      </article>`;
}

function build(c) {
  c = c || {};
  const site = c.site || {}, hero = c.hero || {}, contact = c.contact || {};
  const num = waNumber(c);
  const W = wa(num);
  const projects = (c.projects || []).filter(p => p && flat(p.name));
  const services = (c.services || []).filter(s => s && s.t);
  const prices = Array.isArray(c.prices) && c.prices.length ? c.prices : DEFAULT_PRICES;
  const title = flat(site.title) || 'BLACKE · sites, players e apps feitos do zero';
  const desc = flat(site.description) || 'Portfólio do pbhubxx: sites, players e aplicativos feitos do zero.';
  const line1 = flat(hero.line1) || 'Sites, players e apps';
  const line2 = flat(hero.line2) || 'feitos do zero.';
  const kicker = flat(hero.kicker) || '@pbhubxx · portfólio 2026';
  const say = c.say || 'Eu sou o pbhubxx. Criei sozinho o Soft Downloader, o Assista Player e o Blacke IPTV. *Agora eu faço o seu.*';
  const endTitle = flat(contact.title) || 'Tem uma ideia? *Me chama.*';
  const endParts = endTitle.match(/^(.*?)\s*\*([^*]+)\*\s*$/);
  const endH = endParts ? `<span>${esc(endParts[1])}</span> <span class="red">${esc(endParts[2])}</span>` : `<span>${esc(endTitle)}</span>`;
  const meta = hero.meta || ['Site a partir de R$100', 'Brasil · 2026'];
  const links = contact.links || [];
  const tg = links.find(l => l.type === 'telegram'), ig = links.find(l => l.type === 'instagram'), em = links.find(l => l.type === 'email'), gh = links.find(l => l.type === 'github');
  const footLinks = [tg, ig, em, gh].filter(Boolean).map(l => { const h = contactHref(l); return h ? `    <a href="${esc(h)}"${ext(h)} data-hover>${esc(l.type === 'email' ? l.value : (l.label || DEFAULT_LABEL[l.type]))}</a>` : ''; }).filter(Boolean).join('\n');
  const menuLinks = links.filter(l => l.type !== 'email').map(l => { const h = contactHref(l); return h ? `    <a href="${esc(h)}"${ext(h)}>${esc(l.label || DEFAULT_LABEL[l.type] || 'Link')}</a>` : ''; }).filter(Boolean).join('\n');
  const n = projects.length;

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="video/hero-poster.jpg">
<meta name="theme-color" content="#08080a">
<link rel="icon" href="assets/logo-red.png" type="image/png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=Instrument+Sans:wght@400..600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="site.css">
<script>document.documentElement.classList.add('js')</script>
</head>
<body>
<!-- Gerado pelo build.js a partir do content.json. Não edite este arquivo à mão: use o painel. -->

<div class="loader" aria-hidden="true">
  <img class="loader__logo" src="assets/logo-red.png" alt="">
  <p class="loader__count"><span>000</span></p>
  <p class="loader__word">BLACKE</p>
  <div class="loader__bar"></div>
</div>
<div class="wipe" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
<div class="cur" aria-hidden="true"><div class="cur__dot"></div><div class="cur__ring"><span class="cur__txt"></span></div></div>

<header class="top">
  <a class="top__logo" href="#inicio" data-hover><img src="assets/logo-red.png" alt="" width="40" height="30"><span>BLACKE</span></a>
  <div class="top__right">
    <a class="top__wa" href="${esc(W)}"${ext(W)} data-hover>WhatsApp</a>
    <button class="top__menu" type="button" aria-expanded="false" aria-controls="menu" data-hover><span class="top__menu-t">Menu</span><span class="top__burger"><i></i><i></i></span></button>
  </div>
</header>

<nav class="menu" id="menu" aria-label="Menu" hidden>
  <ul class="menu__list">
    <li><a href="#projetos"><small>01</small><span>Projetos</span></a></li>
    <li><a href="#servicos"><small>02</small><span>Serviços</span></a></li>
    <li><a href="#precos"><small>03</small><span>Preços e parcerias</span></a></li>
    <li><a href="#contato"><small>04</small><span>Contato</span></a></li>
  </ul>
  <div class="menu__foot">
${menuLinks}
  </div>
</nav>

<main>
  <section class="hero" id="inicio" aria-labelledby="hero-h">
    <div class="hero__media">
      <video class="hero__video" autoplay muted loop playsinline preload="auto" poster="video/hero-poster.jpg">
        <source src="video/hero-mobile.mp4" type="video/mp4" media="(max-width: 760px)">
        <source src="video/hero.mp4" type="video/mp4">
      </video>
      <div class="hero__shade"></div>
    </div>
    <div class="hero__ui">
      <div class="hero__top">
        <p class="hero__kicker"><span class="dot"></span>${esc(kicker)}</p>
        <h1 id="hero-h" class="hero__title fit" data-max="84" data-min="40"><span class="ln"><span>${esc(line1)}</span></span> <span class="ln"><em>${esc(line2)}</em></span></h1>
        <div class="hero__cta">
          <a class="btn btn--red" href="${esc(W)}"${ext(W)} data-magnet data-hover><span>Chamar no WhatsApp</span><b aria-hidden="true">→</b></a>
          <a class="btn btn--line" href="#projetos" data-hover><span>Ver projetos</span><b aria-hidden="true">↓</b></a>
        </div>
      </div>
      <p class="hero__brand" aria-hidden="true">BLACKE</p>
      <div class="hero__meta">
        <span>${esc(meta[0] || '')}</span>
        <span class="hero__scroll">Role <i></i></span>
        <span>${esc(meta[1] || '')}</span>
      </div>
    </div>
  </section>

  <section class="say" aria-label="Quem faz">
    <div class="say__in">
      <aside class="say__side">
        <img src="assets/logo-red.png" alt="" width="120" height="91">
        <p class="say__k">Quem faz</p>
        <p class="say__h">@pbhubxx</p>
      </aside>
      <p class="say__text">${accent(say)}</p>
    </div>
  </section>

  <section class="work" id="projetos" aria-labelledby="work-h">
    <div class="work__pin">
      <div class="work__head">
        <h2 id="work-h">Projetos</h2>
        <p class="work__count"><span class="work__now">01</span> / ${pad2(n)}</p>
      </div>
      <div class="work__track">
${projects.map(project).join('\n')}
      </div>
      <div class="work__bar"><i></i></div>
    </div>
  </section>

  <section class="svc" id="servicos" aria-labelledby="svc-h">
    <h2 id="svc-h" class="svc__title fit" data-max="150" data-min="56"><span>O que eu</span> <span>faço pra você</span></h2>
    <ul class="svc__list">
${services.map((s, i) => `      <li data-hover><a href="${esc(wa(num, 'Olá! Quero saber sobre: ' + flat(s.t) + '.'))}"${ext(W)}><span class="svc__n">${pad2(i + 1)}</span><span class="svc__name">${esc(flat(s.t))}</span><span class="svc__desc">${esc(flat(s.x))}</span><b>→</b></a></li>`).join('\n')}
    </ul>
  </section>

  <section class="price" id="precos" aria-labelledby="price-h">
    <h2 id="price-h" class="price__title fit" data-max="150" data-min="56"><span>Preços e</span> <span>parcerias</span></h2>
    <div class="stack">
${prices.map((p, i) => priceCard(p, i, num, i === prices.length - 1)).join('\n')}
    </div>
  </section>

  <section class="end" id="contato" aria-labelledby="end-h">
    <img class="end__ninja" src="assets/logo.png" alt="" aria-hidden="true">
    <h2 id="end-h" class="end__title fit" data-max="230" data-min="64">${endH}</h2>
    <ul class="contacts" aria-label="Contatos">
${contactTiles(links)}
    </ul>
    <p class="end__note">${esc(flat(contact.lead) || 'Escolha por onde falar. Quem responde sou eu.')}</p>
  </section>
</main>

<footer class="foot">
  <div class="foot__row">
${footLinks}
    <a href="privacidade.html" data-hover>Privacidade do Blacke IPTV</a>
  </div>
  <p class="foot__copy">${esc(flat(c.footer) || '© 2026 BLACKE')}</p>
</footer>

<a class="fab" href="${esc(W)}"${ext(W)} aria-label="Chamar no WhatsApp">${ICONS.whatsapp}</a>

<script src="vendor/gsap.min.js"></script>
<script src="vendor/ScrollTrigger.min.js"></script>
<script src="vendor/SplitText.min.js"></script>
<script src="vendor/lenis.min.js"></script>
<script src="main.js"></script>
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
