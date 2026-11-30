// What we sell, written from one file: systems.json.
//
//   node tools/systems.mjs        -> /systems/index.html, the quote form's choices (index.html),
//                                    the menu and the "What we do" footer on every public page
//   then: node tools/seo.mjs      (heads, sitemap, llms.txt; it reads systems.json too)
//
// French pages (fr/) and print rigs keep their own hand-written menus.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { nav, systems } = JSON.parse(fs.readFileSync(path.join(ROOT, 'systems.json'), 'utf8'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const SKIP = /^(fr\/|business-card|card|oga-card|ncyp|desk\/|docs\/|pkg\/|node_modules\/)/;

// ── the shared pieces ────────────────────────────────────────────────
const navLinks = (indent) => nav.map((n) => `${indent}<a href="${n.href}" class="nl">${esc(n.label)}</a>`).join('\n');
const footer = '<h4>What we do</h4>' + systems.map((s) => `<a href="${s.page}">${esc(s.name)}</a>`).join('')
  + '<a href="/systems/">All systems</a><a href="/work/">Our work</a><a href="/#start">Talk to us</a></div>';
const usd = (o) => (o.usd ? ` data-usd="${esc(o.usd)}"` : '');
const options = systems.flatMap((s) => s.offers).map((o) =>
  `              <option value="${esc(o.value)}" data-key="${o.key}" data-ask="${esc(o.ask)}"${usd(o)}>${esc(o.text)}</option>`).join('\n');

function patch(file, src) {
  let out = src
    .replace(/<h4>What we do<\/h4>[\s\S]*?<\/div>/g, footer)
    .replace(/( *)<a href="[^"]*" class="nl">[^<]*<\/a>(\n\1<a href="[^"]*" class="nl">[^<]*<\/a>)*/g, (_, ind) => navLinks(ind));
  if (file === 'index.html') {
    out = out.replace(/(<!-- systems:options -->\n)[\s\S]*?( *<!-- \/systems:options -->)/, (_, a, b) => `${a}${options}\n${b}`);
  }
  return out;
}

// ── /systems/ ────────────────────────────────────────────────────────
const card = (s) => {
  const im = s.image;
  const img = `<img class="${im.screen ? 'shot' : 'ill'}" src="${im.src}" srcset="${im.srcset}" sizes="(max-width:860px) 92vw, 520px" alt="${esc(im.alt)}" width="${im.w}" height="${im.h}" loading="lazy" decoding="async">`;
  const price = `<span class="chip"${s.price.usd ? ` data-usd="${esc(s.price.usd)}"` : ''}>${esc(s.price.text)}</span>`;
  const proof = s.proof ? `<p class="muted small">Proof, live today: <a href="${s.proof.url}" target="_blank" rel="noopener">${esc(s.proof.label)} &#8599;</a></p>` : '';
  const fr = s.alt?.fr ? ` <a class="muted small" href="${s.alt.fr}" hreflang="fr" lang="fr">En fran&ccedil;ais</a>` : '';
  return `      <article class="card sys" id="${s.id}">
        <a href="${s.page}" class="sys-art" tabindex="-1" aria-hidden="true">${img}</a>
        <div class="sys-body">
          <p class="kind">${esc(s.kind)} &middot; ${esc(s.for)}</p>
          <h2><a href="${s.page}">${esc(s.name)}</a></h2>
          <p>${esc(s.line)}</p>
          ${price}${proof}
          <div class="ctas"><a href="/?svc=${s.offers[0].key}#start" class="btn" data-svc="${esc(s.offers[0].value)}">${esc(s.cta)}</a><a href="${s.page}" class="bo">See ${esc(s.name)} &rarr;</a>${fr}</div>
        </div>
      </article>`;
};

function systemsPage(prev) {
  const seo = prev.match(/<!-- seo -->[\s\S]*?<!-- \/seo -->/)?.[0] ?? '<!-- seo -->\n  <!-- /seo -->';
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <!-- written by tools/systems.mjs from systems.json: edit those, not this file -->
  ${seo}
  <meta name="theme-color" content="#c97d1d">
  <link rel="icon" href="/logo-64.png" type="image/png">
  <link rel="apple-touch-icon" href="/icon-512.png">
  <script src="/theme.js"></script>
  <link rel="preload" href="/fonts/rajdhani-700.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/studio.css">
</head>
<body>
<header>
  <div class="wrap">
    <a href="/" class="logo"><img src="/logo-64.png" alt="" width="26" height="26">OBIVERSE</a>
    <nav>
${navLinks('      ')}
      <a href="/#start" class="btn">Talk to us</a>
      <button class="theme" onclick="obiThemeCycle()" aria-label="Change theme" title="Change theme"><span class="theme-icon" aria-hidden="true">&#x25D0;</span></button>
    </nav>
  </div>
</header>

<main>
<section class="hero night deep">
  <div class="wrap narrow">
    <nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="/"><img src="/logo-64.png" alt="" width="16" height="16"><span>OBIVERSE</span></a></li><li aria-current="page"><span>Systems</span></li></ol></nav>
    <p class="eyebrow">Systems you can own</p>
    <h1>See it working. Then make it yours.</h1>
    <p class="lead">Every system here is built and running today. We show it to you first, then set it up for your business: you pay 60% to start and 40% when it is live and in use.</p>
    <p class="facts">${systems.map((s) => `<a href="#${s.id}">${esc(s.name)}</a>`).join('<span aria-hidden="true">&middot;</span>')}</p>
  </div>
</section>

<section>
  <div class="wrap">
    <div class="sys-list">
${systems.map(card).join('\n')}
    </div>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <p class="eyebrow">How buying works</p>
    <h2 style="margin-bottom:36px">Four steps. No surprises.</h2>
    <div class="grid g4 steps">
      <div class="step"><h3>See it</h3><p>A demo, or a diagnostic of your own records, before you commit anything.</p></div>
      <div class="step"><h3>Two options</h3><p>A written price with two options, never five. If the budget is tight we reduce the scope, never the price.</p></div>
      <div class="step"><h3>60 / 40</h3><p>60% to start. The last 40% only when the system is live and your people are using it.</p></div>
      <div class="step"><h3>Care</h3><p>Every month, in advance: hosting, backups, support and updates. Your data stays yours.</p></div>
    </div>
  </div>
</section>

<section class="center">
  <div class="wrap narrow">
    <p class="eyebrow">Something else?</p>
    <h2>Need a system that isn&rsquo;t listed?</h2>
    <p class="lead" style="margin-bottom:26px">We also build platforms to order: <a href="/work/">see the work</a> live today, then tell us what yours must do. We reply within 24 hours, on WhatsApp.</p>
    <div class="ctas"><a href="/#start" class="btn">Talk to us</a><a href="/work/" class="bo">See our work</a></div>
  </div>
</section>
</main>

<footer>
  <div class="wrap">
    <div><a href="/" class="logo" style="margin-bottom:10px"><img src="/logo-64.png" alt="" width="26" height="26">OBIVERSE</a><p class="muted small">Obiverse LLC, home of Kwatasoft: websites, apps and business software.</p></div>
    <div>${footer}
    <div><h4>Our apps</h4><a href="/apps/">Obiverse Apps</a><a href="/app.html">Obiverse</a><a href="/beewallet.html">BeeWallet</a><a href="/ngumba.html">Ngumba</a><a href="/osalah.html">oSalah</a></div>
    <div><h4>Contact</h4><a href="https://wa.me/12409750431" target="_blank" rel="noopener">WhatsApp</a><a href="mailto:obiversellc@gmail.com">obiversellc@gmail.com</a><a href="/privacy.html">Privacy</a><a href="/terms.html">Terms</a></div>
  </div>
</footer>
<script src="/price.js"></script>
<script src="/studio.js" defer></script>
</body>
</html>
`;
}

// ── write ────────────────────────────────────────────────────────────
for (const s of systems) if (!fs.existsSync(path.join(ROOT, s.page.replace(/^\//, '')))) throw new Error(`${s.name}: ${s.page} does not exist. Build the page before listing it.`);

const sysFile = path.join(ROOT, 'systems/index.html');
fs.mkdirSync(path.dirname(sysFile), { recursive: true });
const before = fs.existsSync(sysFile) ? fs.readFileSync(sysFile, 'utf8') : '';
const page = systemsPage(before);
if (page !== before) { fs.writeFileSync(sysFile, page); console.log('wrote systems/index.html'); }

const files = [
  ...fs.readdirSync(ROOT).filter((f) => f.endsWith('.html')),
  ...['work', 'apps'].flatMap((d) => fs.readdirSync(path.join(ROOT, d)).filter((f) => f.endsWith('.html')).map((f) => `${d}/${f}`)),
  'tools/apps.mjs',
].filter((f) => !SKIP.test(f));
for (const f of files) {
  const p = path.join(ROOT, f), src = fs.readFileSync(p, 'utf8'), out = patch(f, src);
  if (out !== src) { fs.writeFileSync(p, out); console.log('wrote', f); }
}
