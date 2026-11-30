// What we sell, written from one file: systems.json, in English and French.
//
//   node tools/systems.mjs        -> /systems/ and /fr/systems/, the quote form's choices (index.html, fr/index.html),
//                                    the menu and the "What we do" footer on every public page, in its language
//   then: node tools/seo.mjs      (heads, sitemap, llms.txt; it reads systems.json too)
//
// A page is French when it lives under fr/. Each system's `fr` holds its French words; nav_fr is the French menu.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { nav, nav_fr, systems } = JSON.parse(fs.readFileSync(path.join(ROOT, 'systems.json'), 'utf8'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const SKIP = /^(business-card|card|oga-card|ncyp|desk\/|docs\/|pkg\/|node_modules\/)/;
const fr = (p) => '/fr' + p;

// One system in one language: the English entry, or its French words over it.
const inLang = (s, lang) => lang === 'en' ? s : {
  ...s, ...s.fr, page: fr(s.page),
  image: { ...s.image, ...(s.fr.image || {}), alt: s.fr.alt },
  price: { text: s.fr.price },
  offers: s.offers.map((o, i) => ({ key: o.key, ...s.fr.offers[i] })),
};

const T = {
  en: {
    home: '/', nav, whatWeDo: 'What we do', all: 'All systems', work: 'Our work', talk: 'Talk to us',
    proof: 'Proof, live today:', see: (n) => `See ${n}`, other: (s) => s.alt?.fr ? ` <a class="muted small" href="${s.alt.fr}" hreflang="fr" lang="fr">En fran&ccedil;ais</a>` : '',
  },
  fr: {
    home: '/fr/', nav: nav_fr, whatWeDo: 'Ce que nous faisons', all: 'Tous les syst&egrave;mes', work: 'Nos r&eacute;alisations', talk: 'Nous &eacute;crire',
    proof: 'La preuve, en ligne aujourd&rsquo;hui&nbsp;:', see: (n) => `Voir ${n}`, other: () => '',
  },
};

// ── the shared pieces ────────────────────────────────────────────────
const navLinks = (lang, indent) => T[lang].nav.map((n) => `${indent}<a href="${n.href}" class="nl">${esc(n.label)}</a>`).join('\n');
const footer = (lang) => {
  const t = T[lang], base = lang === 'en' ? '' : '/fr';
  return `<h4>${t.whatWeDo}</h4>` + systems.map((s) => inLang(s, lang)).map((s) => `<a href="${s.page}">${esc(s.name)}</a>`).join('')
    + `<a href="${base}/systems/">${t.all}</a><a href="${base}/work/">${t.work}</a><a href="${t.home}#start">${t.talk}</a></div>`;
};
const usd = (o) => (o.usd ? ` data-usd="${esc(o.usd)}"` : '');
const options = (lang) => systems.flatMap((s) => inLang(s, lang).offers).map((o) =>
  `              <option value="${esc(o.value)}" data-key="${o.key}" data-ask="${esc(o.ask)}"${usd(o)}>${esc(o.text)}</option>`).join('\n');

function patch(file, src) {
  const lang = file.startsWith('fr/') ? 'fr' : 'en';
  let out = src
    .replace(lang === 'fr' ? /<h4>Ce que nous faisons<\/h4>[\s\S]*?<\/div>/g : /<h4>What we do<\/h4>[\s\S]*?<\/div>/g, footer(lang))
    .replace(/( *)<a href="[^"]*" class="nl">[^<]*<\/a>(\n\1<a href="[^"]*" class="nl">[^<]*<\/a>)*/g, (_, ind) => navLinks(lang, ind));
  if (file === 'index.html' || file === 'fr/index.html') {
    out = out.replace(/(<!-- systems:options -->\n)[\s\S]*?( *<!-- \/systems:options -->)/, (_, a, b) => `${a}${options(lang)}\n${b}`);
  }
  return out;
}

// ── /systems/ and /fr/systems/ ───────────────────────────────────────
const card = (lang) => (s0) => {
  const s = inLang(s0, lang), t = T[lang], im = s.image;
  const img = `<img class="${im.screen ? 'shot' : 'ill'}" src="${im.src}" srcset="${im.srcset}" sizes="(max-width:860px) 92vw, 520px" alt="${esc(im.alt)}" width="${im.w}" height="${im.h}" loading="lazy" decoding="async">`;
  const price = `<span class="chip"${s.price.usd ? ` data-usd="${esc(s.price.usd)}"` : ''}>${esc(s.price.text)}</span>`;
  const proof = s.proof ? `<p class="muted small">${t.proof} <a href="${s.proof.url}" target="_blank" rel="noopener">${esc(s.proof.label)} &#8599;</a></p>` : '';
  return `      <article class="card sys" id="${s.id}">
        <a href="${s.page}" class="sys-art" tabindex="-1" aria-hidden="true">${img}</a>
        <div class="sys-body">
          <p class="kind">${esc(s.kind)} &middot; ${esc(s.for)}</p>
          <h2><a href="${s.page}">${esc(s.name)}</a></h2>
          <p>${esc(s.line)}</p>
          ${price}${proof}
          <div class="ctas"><a href="${t.home}?svc=${s.offers[0].key}#start" class="btn" data-svc="${esc(s.offers[0].value)}">${esc(s.cta)}</a><a href="${s.page}" class="bo">${t.see(esc(s.name))} &rarr;</a>${t.other(s0)}</div>
        </div>
      </article>`;
};

const W = {
  en: {
    crumbs: 'Breadcrumb', here: 'Systems', theme: 'Change theme', eyebrow: 'Systems you can own',
    h1: 'See it working. Then make it yours.',
    lead: 'Every system here is built and running today. We show it to you first, then set it up for your business: you pay 60% to start and 40% when it is live and in use.',
    how: 'How buying works', steps4: 'Four steps. No surprises.',
    steps: [['See it', 'A demo, or a diagnostic of your own records, before you commit anything.'], ['Two options', 'A written price with two options, never five. If the budget is tight we reduce the scope, never the price.'], ['60 / 40', '60% to start. The last 40% only when the system is live and your people are using it.'], ['Care', 'Every month, in advance: hosting, backups, support and updates. Your data stays yours.']],
    else: 'Something else?', elseH: 'Need a system that isn&rsquo;t listed?',
    elseP: 'We also build platforms to order: <a href="/work/">see the work</a> live today, then tell us what yours must do. We reply within 24 hours, on WhatsApp.',
    seeWork: 'See our work',
    tagline: 'Obiverse LLC, home of Kwatasoft: websites, apps and business software.',
    apps: '<h4>Our apps</h4><a href="/apps/">Obiverse Apps</a><a href="/app.html">Obiverse</a><a href="/beewallet.html">BeeWallet</a><a href="/ngumba.html">Ngumba</a><a href="/osalah.html">oSalah</a>',
    contact: '<h4>Contact</h4><a href="https://wa.me/12409750431" target="_blank" rel="noopener">WhatsApp</a><a href="mailto:obiversellc@gmail.com">obiversellc@gmail.com</a><a href="/privacy.html">Privacy</a><a href="/terms.html">Terms</a>',
  },
  fr: {
    crumbs: 'Fil d&rsquo;Ariane', here: 'Syst&egrave;mes', theme: 'Changer de th&egrave;me', eyebrow: 'Des syst&egrave;mes &agrave; vous',
    h1: 'Voyez-le fonctionner. Ensuite, il est &agrave; vous.',
    lead: 'Chaque syst&egrave;me pr&eacute;sent&eacute; ici est construit et fonctionne d&egrave;s aujourd&rsquo;hui. Nous vous le montrons d&rsquo;abord, puis nous l&rsquo;installons pour votre entreprise&nbsp;: vous payez 60&nbsp;% pour commencer et 40&nbsp;% quand il est en ligne et utilis&eacute;.',
    how: 'Comment se passe l&rsquo;achat', steps4: 'Quatre &eacute;tapes. Aucune surprise.',
    steps: [['Voir', 'Une d&eacute;mo, ou un diagnostic de vos propres registres, avant tout engagement.'], ['Deux options', 'Un prix &eacute;crit avec deux options, jamais cinq. Si le budget est serr&eacute;, nous r&eacute;duisons le p&eacute;rim&egrave;tre, jamais le prix.'], ['60 / 40', '60&nbsp;% pour commencer. Les 40&nbsp;% restants seulement quand le syst&egrave;me est en ligne et que votre &eacute;quipe l&rsquo;utilise.'], ['Suivi', 'Chaque mois, d&rsquo;avance&nbsp;: h&eacute;bergement, sauvegardes, assistance et mises &agrave; jour. Vos donn&eacute;es restent les v&ocirc;tres.']],
    else: 'Autre chose&nbsp;?', elseH: 'Besoin d&rsquo;un syst&egrave;me qui n&rsquo;est pas dans la liste&nbsp;?',
    elseP: 'Nous construisons aussi des plateformes sur mesure&nbsp;: <a href="/fr/work/">voyez nos r&eacute;alisations</a> en ligne aujourd&rsquo;hui, puis dites-nous ce que la v&ocirc;tre doit faire. Nous r&eacute;pondons sous 24&nbsp;heures, sur WhatsApp.',
    seeWork: 'Voir nos r&eacute;alisations',
    tagline: 'Obiverse LLC, maison de Kwatasoft&nbsp;: sites web, applications et logiciels de gestion.',
    apps: '<h4>Nos applis</h4><a href="/fr/apps/">Obiverse Apps</a><a href="/fr/app.html">Obiverse</a><a href="/fr/beewallet.html">BeeWallet</a><a href="/fr/ngumba.html">Ngumba</a><a href="/fr/osalah.html">oSalah</a><a href="/wasmverse/" lang="en">Letterverse</a>',
    contact: '<h4>Contact</h4><a href="https://wa.me/12409750431" target="_blank" rel="noopener">WhatsApp</a><a href="mailto:obiversellc@gmail.com">obiversellc@gmail.com</a><a href="/fr/privacy.html">Confidentialit&eacute;</a><a href="/fr/terms.html">Conditions</a>',
  },
};

function systemsPage(prev, lang) {
  const t = T[lang], w = W[lang];
  const seo = prev.match(/<!-- seo -->[\s\S]*?<!-- \/seo -->/)?.[0] ?? '<!-- seo -->\n  <!-- /seo -->';
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <!-- written by tools/systems.mjs from systems.json: edit those, not this file -->
  ${seo}
  <meta name="theme-color" content="#c97d1d">
  <link rel="icon" href="/logo-64.png" type="image/png">
  <link rel="apple-touch-icon" href="/icon-512.png">
  <script>try{var m=localStorage.getItem("obi-theme")||"light"}catch(e){m="light"}document.documentElement.setAttribute("data-theme",m=="system"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):m);document.documentElement.setAttribute("data-theme-setting",m)</script><script src="/theme.js" defer></script>
  <link rel="preload" href="/fonts/rajdhani-700.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/studio.css">
</head>
<body>
<header>
  <div class="wrap">
    <a href="${t.home}" class="logo"><img src="/logo-64.png" alt="" width="26" height="26">OBIVERSE</a>
    <nav>
${navLinks(lang, '      ')}
      <a href="${t.home}#start" class="btn">${t.talk}</a>
      <button class="theme" onclick="obiThemeCycle()" aria-label="${w.theme}" title="${w.theme}"><span class="theme-icon" aria-hidden="true">&#x25D0;</span></button>
    </nav>
  </div>
</header>

<main>
<section class="hero night deep">
  <div class="wrap narrow">
    <nav class="crumbs" aria-label="${w.crumbs}"><ol><li><a href="${t.home}"><img src="/logo-64.png" alt="" width="16" height="16"><span>OBIVERSE</span></a></li><li aria-current="page"><span>${w.here}</span></li></ol></nav>
    <p class="eyebrow">${w.eyebrow}</p>
    <h1>${w.h1}</h1>
    <p class="lead">${w.lead}</p>
    <p class="facts">${systems.map((s) => `<a href="#${s.id}">${esc(inLang(s, lang).name)}</a>`).join('<span aria-hidden="true">&middot;</span>')}</p>
  </div>
</section>

<section>
  <div class="wrap">
    <div class="sys-list">
${systems.map(card(lang)).join('\n')}
    </div>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <p class="eyebrow">${w.how}</p>
    <h2 style="margin-bottom:36px">${w.steps4}</h2>
    <div class="grid g4 steps">
${w.steps.map(([h, p]) => `      <div class="step"><h3>${h}</h3><p>${p}</p></div>`).join('\n')}
    </div>
  </div>
</section>

<section class="center">
  <div class="wrap narrow">
    <p class="eyebrow">${w.else}</p>
    <h2>${w.elseH}</h2>
    <p class="lead" style="margin-bottom:26px">${w.elseP}</p>
    <div class="ctas"><a href="${t.home}#start" class="btn">${t.talk}</a><a href="${lang === 'en' ? '' : '/fr'}/work/" class="bo">${w.seeWork}</a></div>
  </div>
</section>
</main>

<footer>
  <div class="wrap">
    <div><a href="${t.home}" class="logo" style="margin-bottom:10px"><img src="/logo-64.png" alt="" width="26" height="26">OBIVERSE</a><p class="muted small">${w.tagline}</p></div>
    <div>${footer(lang)}
    <div>${w.apps}</div>
    <div>${w.contact}</div>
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

for (const [lang, rel] of [['en', 'systems/index.html'], ['fr', 'fr/systems/index.html']]) {
  const sysFile = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(sysFile), { recursive: true });
  const before = fs.existsSync(sysFile) ? fs.readFileSync(sysFile, 'utf8') : '';
  const page = systemsPage(before, lang);
  if (page !== before) { fs.writeFileSync(sysFile, page); console.log('wrote', rel); }
}

const htmlIn = (d) => fs.existsSync(path.join(ROOT, d)) ? fs.readdirSync(path.join(ROOT, d)).filter((f) => f.endsWith('.html')).map((f) => d ? `${d}/${f}` : f) : [];
const files = [
  ...['', 'work', 'apps', 'fr', 'fr/work', 'fr/apps'].flatMap(htmlIn),
  'tools/apps.mjs',
].filter((f) => !SKIP.test(f));
for (const f of files) {
  const p = path.join(ROOT, f), src = fs.readFileSync(p, 'utf8'), out = patch(f, src);
  if (out !== src) { fs.writeFileSync(p, out); console.log('wrote', f); }
}
