// Obiverse Apps: one catalogue (apps/index.json) feeds the Android store app and the /apps/ page.
//
//   node tools/apps.mjs add <id> <apk>... [--publish]   check and add one version of one app
//   node tools/apps.mjs build                            render apps/index.html + fr/apps/index.html and sign the catalogue
//   node tools/apps.mjs pages                            render both pages only (French words: LINE_FR and L.fr below)
//
// The invariant: one package, one signing certificate, forever. The first release of an app pins its
// certificate; a later file signed by anyone else is refused here, refused by the store app, and refused
// by Android. Apps already on Google Play are signed by Google, so their file comes from Play Console
// (App bundle explorer → the version → Downloads → Signed, universal APK), never from our own build.
//
// --publish uploads the files as GitHub release <id>-v<version> of this repo. Then: node tools/seo.mjs,
// commit, sh tools/deploy.sh. The catalogue key never enters git: OBI_APPS_KEY, by default
// ~/dev/obiverse.apps/keys/catalog.pem (its public half is in the store app, Store.java).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const CAT = join(ROOT, 'apps/index.json');
const REPO = 'obiverse/obiverse.github.io';
const KEY = process.env.OBI_APPS_KEY ?? join(homedir(), 'dev/obiverse.apps/keys/catalog.pem');
const TOOLS = (() => {
  const d = join(homedir(), 'Library/Android/sdk/build-tools');
  const v = execFileSync('ls', [d], { encoding: 'utf8' }).trim().split('\n').sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).at(-1);
  return join(d, v);
})();
const run = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const die = (m) => { console.error(`apps: ${m}`); process.exit(1); };
const sha256 = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');
const load = () => JSON.parse(readFileSync(CAT, 'utf8'));
const save = (c) => writeFileSync(CAT, JSON.stringify(c, null, 2) + '\n');

/** What Android itself will read from the file: package, version, ABIs, signer. */
function inspect(apk) {
  const b = run(join(TOOLS, 'aapt2'), ['dump', 'badging', apk]);
  const pkg = b.match(/^package: name='([^']+)' versionCode='(\d+)' versionName='([^']*)'/m) ?? die(`${apk}: not an APK`);
  const abis = (b.match(/^native-code: (.*)$/m)?.[1] ?? '').match(/'([^']+)'/g)?.map((s) => s.slice(1, -1)) ?? [];
  const cert = run(join(TOOLS, 'apksigner'), ['verify', '--print-certs', apk]).match(/^Signer #1 certificate SHA-256 digest: ([0-9a-f]+)$/m)?.[1];
  if (!cert) die(`${apk}: not signed`);
  return { pkg: pkg[1], code: Number(pkg[2]), version: pkg[3], abi: abis.length === 1 ? abis[0] : 'universal', cert };
}

function add(id, files, publish) {
  const cat = load();
  const app = cat.apps.find((a) => a.id === id) ?? die(`no app "${id}" in apps/index.json (add its name and line by hand first)`);
  const got = files.map((f) => ({ f, ...inspect(f) }));
  const { version, cert } = got[0];
  const code = Math.min(...got.map((g) => g.code));   // split APKs carry the ABI in their versionCode
  for (const g of got) {
    if (g.pkg !== app.package) die(`${g.f} is ${g.pkg}, not ${app.package}`);
    if (g.version !== version) die('the files are different versions');
    if (g.cert !== cert) die('the files have different signers');
  }
  if (app.cert && app.cert !== cert) die(`${id} is pinned to ${app.cert}; these files are signed by ${cert}. One package, one certificate, forever.`);
  for (const g of got) if ((app.apk?.[g.abi]?.code ?? 0) > g.code) die(`${g.f} (${g.code}) is older than the catalogue's ${app.version}`);
  if (app.version !== version) app.apk = {};   // a new version replaces every file of the old one

  const tag = `${id}-v${version}`, dist = join(tmpdir(), 'obiverse-apps', tag);
  mkdirSync(dist, { recursive: true });
  const out = [];
  for (const g of got) {
    const name = `${id}-${version}-${g.abi}.apk`;
    copyFileSync(g.f, join(dist, name));
    out.push(join(dist, name));
    app.apk[g.abi] = { code: g.code, url: `https://github.com/${REPO}/releases/download/${tag}/${name}`, sha256: sha256(g.f), size: statSync(g.f).size };
  }
  delete app.code;
  Object.assign(app, { cert, version });
  if (publish) {
    let exists = true;
    try { run('gh', ['release', 'view', tag, '--repo', REPO]); } catch { exists = false; }
    if (!exists) run('gh', ['release', 'create', tag, '--repo', REPO, '--title', `${app.name} ${version}`,
      '--notes', `Signed APKs for Android. Checksums and the signing certificate: https://obiverse.github.io/apps/#check`]);
    run('gh', ['release', 'upload', tag, '--repo', REPO, ...out]);   // never --clobber: a published file never changes
    console.log(`apps: published ${tag}`);
  } else console.log(`apps: files in ${dist}; run again with --publish to upload them`);
  save(cat);
  build();
}

// ---- the page --------------------------------------------------------------------------------

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const mb = (n) => (n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${Math.round(n / 1048576)} MB`);
const ABI = {
  en: { 'arm64-v8a': 'most phones, 64-bit', 'armeabi-v7a': 'older 32-bit phones', 'x86_64': 'x86 tablets and emulators', universal: 'every phone' },
  fr: { 'arm64-v8a': 'la plupart des téléphones, 64 bits', 'armeabi-v7a': 'anciens téléphones 32 bits', 'x86_64': 'tablettes x86 et émulateurs', universal: 'tous les téléphones' },
};
// The French words live here, not in the signed catalogue (the store app reads that; it stays as it is).
const LINE_FR = {
  beewallet: 'Pour l’argent. Un portefeuille Bitcoin avec un numéro où l’on peut vous payer.',
  obiverse: 'Votre identité, avec un portefeuille à l’intérieur. Connectez-vous en scannant un code.',
  ngumba: 'Scanner, facturer, signer : le centre d’affaires dans votre poche.',
  osalah: 'Heures de prière, Qibla et Coran. Sans publicité, sans pistage.',
};
const L = {
  en: {
    home: '/', p: '', theme: 'Change theme', talk: 'Talk to us',
    nav: `      <a href="/systems/" class="nl">Systems</a>
      <a href="/website-design.html" class="nl">Websites</a>
      <a href="/apps/" class="nl">Apps</a>
      <a href="/work/" class="nl">Work</a>`,
    about: (n) => `About ${n}`, h1: 'Our apps. <br>One place.',
    lead: 'Install once. Every app after that is one tap, and checked against its maker&rsquo;s signature before it touches your phone.',
    get: 'Get it for Android', see: 'See the apps',
    facts: '<span><b>Install once</b>, one permission</span><span><b>One tap</b> after that</span><span><b>Checked</b> every time</span>',
    alt: 'A phone with the Obiverse Apps store and a gold check badge',
    theApps: 'The apps', made: 'Made by us. Signed by us.', iphone: 'On iPhone, each app is on the App Store.',
    how: 'How to start', three: 'Three steps, once.',
    steps: '      <div class="step"><h3>Download</h3><p>Tap <b>Get Obiverse Apps</b> on your Android phone and open the file.</p></div>\n      <div class="step"><h3>Allow, once</h3><p>Android asks whether your browser may install apps. Say yes for this one file. Obiverse Apps asks the same once for itself.</p></div>\n      <div class="step"><h3>Tap Get</h3><p>Pick an app. It downloads, is checked, and installs. When there is an update, it says <b>Update</b>.</p></div>',
    q: 'Questions', ask: 'What people ask first.',
    faq: '    <details><summary>Is it safe to allow installing apps?</summary><p>You allow one app, Obiverse Apps, and nothing else. Before it installs anything it checks the file three ways: the list of apps is signed by us, the file must match the checksum on that list, and the app inside must be signed by its maker&rsquo;s certificate. If any check fails, nothing is installed. Android then refuses any later update signed by someone else.</p></details>\n    <details><summary>Why not just Google Play?</summary><p>Our apps are on Google Play too, where Play allows them. Obiverse Apps works on phones without Google, for people without a Google account, and the day we ship, not the day a review finishes.</p></details>\n    <details><summary>I already have one of these from Google Play.</summary><p>Keep it. An app is signed by one key, and a copy from Google Play keeps updating there. Obiverse Apps sees it, says so, and leaves it alone.</p></details>\n    <details><summary>Will my data survive an update?</summary><p>Yes. An update installs over the app you have, so its data stays. For a wallet, keep your recovery words written down whatever happens.</p></details>',
    check: 'Check what you install', every: 'Every file, and who signed it.',
    checkP: 'Obiverse Apps does these checks for you. To check a file by hand, its SHA-256 must match below, and the app&rsquo;s signing certificate must match on every release; the free AppVerifier app shows the certificate of an installed app. The list itself is <a href="/apps/index.json">index.json</a>, signed in <a href="/apps/index.json.sig">index.json.sig</a> by this key:',
    cert: 'Signing certificate (SHA-256)',
    tagline: 'Obiverse LLC, home of Kwatasoft: websites, apps and business software.',
    what: '<div><h4>What we do</h4><a href="/flowledger.html">FlowLedger</a><a href="/odiwan.html">oDiwan</a><a href="/website-design.html">Websites</a><a href="/marketplace.html">Marketplace</a><a href="/systems/">All systems</a><a href="/work/">Our work</a><a href="/#start">Talk to us</a></div>',
    ours: 'Our apps',
    contact: '<h4>Contact</h4><a href="https://wa.me/12409750431" target="_blank" rel="noopener">WhatsApp</a><a href="mailto:obiversellc@gmail.com">obiversellc@gmail.com</a><a href="/privacy.html">Privacy</a><a href="/terms.html">Terms</a>',
  },
  fr: {
    home: '/fr/', p: '/fr', theme: 'Changer de th&egrave;me', talk: 'Nous &eacute;crire',
    nav: ['/fr/systems/|Syst&egrave;mes', '/fr/website-design.html|Sites web', '/fr/apps/|Applis', '/fr/work/|R&eacute;alisations'].map((x) => x.split('|')).map(([h, t]) => `      <a href="${h}" class` + `="nl">${t}</a>`).join('\n'),
    about: (n) => `D&eacute;couvrir ${n}`, h1: 'Nos applis. <br>Un seul endroit.',
    lead: 'Installez une fois. Ensuite, chaque appli s&rsquo;installe d&rsquo;un geste, v&eacute;rifi&eacute;e contre la signature de son auteur avant de toucher votre t&eacute;l&eacute;phone.',
    get: 'T&eacute;l&eacute;charger pour Android', see: 'Voir les applis',
    facts: '<span><b>Une installation</b>, une autorisation</span><span><b>Un geste</b> ensuite</span><span><b>V&eacute;rifi&eacute;</b> &agrave; chaque fois</span>',
    alt: 'Un t&eacute;l&eacute;phone avec la boutique Obiverse Apps et un badge de v&eacute;rification dor&eacute;',
    theApps: 'Les applis', made: 'Faites par nous. Sign&eacute;es par nous.', iphone: 'Sur iPhone, chaque appli est sur l&rsquo;App Store.',
    how: 'Pour commencer', three: 'Trois &eacute;tapes, une seule fois.',
    steps: '      <div class="step"><h3>T&eacute;l&eacute;charger</h3><p>Touchez <b>T&eacute;l&eacute;charger pour Android</b> sur votre t&eacute;l&eacute;phone Android et ouvrez le fichier.</p></div>\n      <div class="step"><h3>Autoriser, une fois</h3><p>Android demande si votre navigateur peut installer des applis. R&eacute;pondez oui pour ce seul fichier. Obiverse Apps demande la m&ecirc;me chose une fois pour lui-m&ecirc;me.</p></div>\n      <div class="step"><h3>Toucher Obtenir</h3><p>Choisissez une appli. Elle se t&eacute;l&eacute;charge, est v&eacute;rifi&eacute;e, puis s&rsquo;installe. Quand une mise &agrave; jour existe, le bouton indique <b>Mettre &agrave; jour</b>.</p></div>',
    q: 'Questions', ask: 'Ce qu&rsquo;on nous demande d&rsquo;abord.',
    faq: '    <details><summary>Est-ce s&ucirc;r d&rsquo;autoriser l&rsquo;installation d&rsquo;applis&nbsp;?</summary><p>Vous autorisez une seule appli, Obiverse Apps, et rien d&rsquo;autre. Avant d&rsquo;installer quoi que ce soit, elle v&eacute;rifie le fichier de trois fa&ccedil;ons&nbsp;: la liste des applis est sign&eacute;e par nous, le fichier doit correspondre &agrave; l&rsquo;empreinte inscrite sur cette liste, et l&rsquo;appli qu&rsquo;il contient doit &ecirc;tre sign&eacute;e par le certificat de son auteur. Si une v&eacute;rification &eacute;choue, rien n&rsquo;est install&eacute;. Android refuse ensuite toute mise &agrave; jour sign&eacute;e par quelqu&rsquo;un d&rsquo;autre.</p></details>\n    <details><summary>Pourquoi pas simplement Google Play&nbsp;?</summary><p>Nos applis sont aussi sur Google Play, l&agrave; o&ugrave; Play les accepte. Obiverse Apps fonctionne sur les t&eacute;l&eacute;phones sans Google, pour les personnes sans compte Google, et d&egrave;s le jour o&ugrave; nous publions, pas le jour o&ugrave; une v&eacute;rification se termine.</p></details>\n    <details><summary>J&rsquo;en ai d&eacute;j&agrave; une, install&eacute;e depuis Google Play.</summary><p>Gardez-la. Une appli est sign&eacute;e par une seule cl&eacute;, et une copie venue de Google Play continue de se mettre &agrave; jour l&agrave;-bas. Obiverse Apps la voit, le signale, et n&rsquo;y touche pas.</p></details>\n    <details><summary>Mes donn&eacute;es survivent-elles &agrave; une mise &agrave; jour&nbsp;?</summary><p>Oui. Une mise &agrave; jour s&rsquo;installe par-dessus l&rsquo;appli que vous avez, donc ses donn&eacute;es restent. Pour un portefeuille, gardez vos mots de r&eacute;cup&eacute;ration &eacute;crits quoi qu&rsquo;il arrive.</p></details>',
    check: 'V&eacute;rifiez ce que vous installez', every: 'Chaque fichier, et qui l&rsquo;a sign&eacute;.',
    checkP: 'Obiverse Apps fait ces v&eacute;rifications pour vous. Pour v&eacute;rifier un fichier vous-m&ecirc;me, son SHA-256 doit correspondre &agrave; celui ci-dessous, et le certificat de signature de l&rsquo;appli doit &ecirc;tre le m&ecirc;me &agrave; chaque version&nbsp;; l&rsquo;appli gratuite AppVerifier montre le certificat d&rsquo;une appli install&eacute;e. La liste elle-m&ecirc;me est <a href="/apps/index.json">index.json</a>, sign&eacute;e dans <a href="/apps/index.json.sig">index.json.sig</a> par cette cl&eacute;&nbsp;:',
    cert: 'Certificat de signature (SHA-256)',
    tagline: 'Obiverse LLC, maison de Kwatasoft&nbsp;: sites web, applications et logiciels de gestion.',
    what: '<div><h4>Ce que nous faisons</h4></div>',   // tools/systems.mjs fills this column in fr/apps/index.html
    ours: 'Nos applis',
    contact: '<h4>Contact</h4><a href="https://wa.me/12409750431" target="_blank" rel="noopener">WhatsApp</a><a href="mailto:obiversellc@gmail.com">obiversellc@gmail.com</a><a href="/fr/privacy.html">Confidentialit&eacute;</a><a href="/fr/terms.html">Conditions</a>',
  },
};

function page(cat, lang = 'en') {
  const t = L[lang];
  const store = cat.apps.find((a) => a.id === 'apps');
  const storeApk = store?.apk?.universal;
  const apps = cat.apps.filter((a) => a.id !== 'apps');
  const href = (a) => t.p + a.page.replace('https://obiverse.github.io', '');
  const line = (a) => (lang === 'fr' && LINE_FR[a.id]) || a.line;
  const android = (a) => {
    const k = a.apk?.['arm64-v8a'] ?? a.apk?.universal;
    if (k) return `<a href="${esc(k.url)}" class="bo">Android &middot; ${mb(k.size)}</a>`;
    if (a.play) return `<a href="${esc(a.play)}" class="bo" target="_blank" rel="noopener">Google Play</a>`;
    return '';
  };
  const card = (a) => `
      <div class="card app" id="${esc(a.id)}">
        <img src="/apps/icons/${esc(a.id)}.png" alt="" width="64" height="64" loading="lazy">
        <h3>${esc(a.name)}</h3>
        <p>${esc(line(a))}</p>
        <p class="ctas">${a.ios ? `<a href="${esc(a.ios)}" class="bo" target="_blank" rel="noopener">App Store</a>` : ''}${android(a)}</p>
        ${a.page ? `<a href="${esc(href(a))}" class="go">${t.about(esc(a.name))} &rarr;</a>` : ''}
      </div>`;
  const check = cat.apps.filter((a) => a.cert).map((a) => `
      <h3 style="margin-top:24px">${esc(a.name)} ${esc(a.version)}</h3>
      <p class="small muted">${t.cert}<br><code>${esc(a.cert)}</code></p>
      ${Object.entries(a.apk ?? {}).map(([abi, k]) => `<p class="small"><a href="${esc(k.url)}">${esc(basename(k.url))}</a> (${ABI[lang][abi] ?? esc(abi)}, ${mb(k.size)})<br><code>${esc(k.sha256)}</code></p>`).join('')}`).join('');
  const pub = existsSync(KEY) ? run('openssl', ['ec', '-in', KEY, '-pubout']).trim() : '';

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <!-- seo -->
  <!-- /seo -->
  <meta name="theme-color" content="#c97d1d">
  <link rel="icon" href="/logo-64.png" type="image/png">
  <link rel="apple-touch-icon" href="/icon-512.png">
  <script>try{var m=localStorage.getItem("obi-theme")||"light"}catch(e){m="light"}document.documentElement.setAttribute("data-theme",m=="system"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):m);document.documentElement.setAttribute("data-theme-setting",m)</script><script src="/theme.js" defer></script>
  <link rel="preload" href="/fonts/rajdhani-700.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/studio.css">
  <style>
    .app img{border-radius:22%;margin-bottom:14px}
    .app .ctas{justify-content:flex-start;margin:14px 0 6px}
    .app .ctas a{padding:8px 16px;font-size:14px}
    code{font-size:12px;word-break:break-all}
  </style>
</head>
<body>
<!-- Written by tools/apps.mjs from apps/index.json. Edit those, not this. -->
<header>
  <div class="wrap">
    <a href="${t.home}" class="logo"><img src="/logo-64.png" alt="" width="26" height="26">OBIVERSE</a>
    <nav>
${t.nav}
      <a href="${t.home}#start" class="btn">${t.talk}</a>
      <button class="theme" onclick="obiThemeCycle()" aria-label="${t.theme}" title="${t.theme}"><span class="theme-icon" aria-hidden="true">&#x25D0;</span></button>
    </nav>
  </div>
</header>

<main>
<section class="hero night deep">
  <div class="wrap split">
    <div>
      <p class="eyebrow">Obiverse Apps</p>
      <h1>${t.h1}</h1>
      <p class="lead">${t.lead}</p>
      <div class="ctas">
        ${storeApk ? `<a href="${esc(storeApk.url)}" class="btn">${t.get} &middot; ${mb(storeApk.size)}</a>` : ''}
        <a href="#apps" class="bo">${t.see}</a>
      </div>
      <p class="facts" style="justify-content:flex-start">${t.facts}</p>
    </div>
    <div class="art" data-live3d="phone=/art/work-phone-apps.webp"><img class="ill" src="/art/apps-960.webp" srcset="/art/apps-480.webp 480w, /art/apps-960.webp 960w" sizes="(max-width:860px) 92vw, 460px" alt="${t.alt}" width="960" height="960" fetchpriority="high" decoding="async"></div>
  </div>
</section>

<section id="apps" class="band">
  <div class="wrap">
    <p class="eyebrow">${t.theApps}</p>
    <h2 style="margin-bottom:32px">${t.made}</h2>
    <div class="grid g2">${apps.map(card).join('')}
    </div>
    <p class="muted small" style="margin-top:20px">${t.iphone}</p>
  </div>
</section>

<section>
  <div class="wrap narrow">
    <p class="eyebrow">${t.how}</p>
    <h2 style="margin-bottom:24px">${t.three}</h2>
    <div class="grid g3 steps">
${t.steps}
    </div>
  </div>
</section>

<section class="band">
  <div class="wrap narrow">
    <p class="eyebrow">${t.q}</p>
    <h2 style="margin-bottom:24px">${t.ask}</h2>
${t.faq}
  </div>
</section>

<section id="check">
  <div class="wrap narrow">
    <p class="eyebrow">${t.check}</p>
    <h2 style="margin-bottom:16px">${t.every}</h2>
    <p class="muted">${t.checkP}</p>
    ${pub ? `<p class="small"><code>${esc(pub).replace(/\n/g, '<br>')}</code></p>` : ''}${check}
  </div>
</section>
</main>

<footer>
  <div class="wrap">
    <div><a href="${t.home}" class="logo" style="margin-bottom:10px"><img src="/logo-64.png" alt="" width="26" height="26">OBIVERSE</a><p class="muted small">${t.tagline}</p></div>
    ${t.what}
    <div><h4>${t.ours}</h4><a href="${t.p}/apps/">Obiverse Apps</a>${apps.map((a) => a.page ? `<a href="${esc(href(a))}">${esc(a.name)}</a>` : '').join('')}</div>
    <div>${t.contact}</div>
  </div>
</footer>
<script src="/studio.js" defer></script>
</body>
</html>
`;
}

/** Both pages, each keeping the head tools/seo.mjs wrote. */
function pages(cat) {
  for (const [lang, rel] of [['en', 'apps/index.html'], ['fr', 'fr/apps/index.html']]) {
    const file = join(ROOT, rel);
    mkdirSync(join(file, '..'), { recursive: true });
    const old = existsSync(file) ? readFileSync(file, 'utf8') : '';
    let html = page(cat, lang);
    const seo = old.match(/<!-- seo -->[\s\S]*?<!-- \/seo -->/)?.[0];
    if (seo) html = html.replace(/<!-- seo -->[\s\S]*?<!-- \/seo -->/, seo);
    const what = lang === 'fr' && old.match(/<div><h4>Ce que nous faisons<\/h4>[\s\S]*?<\/div>/)?.[0];   // as systems.mjs filled it
    if (what) html = html.replace('<div><h4>Ce que nous faisons</h4></div>', what);
    writeFileSync(file, html);
  }
}

function build() {
  const cat = load();
  pages(cat);
  if (!existsSync(KEY)) die(`no catalogue key at ${KEY}; the page is written, the catalogue is NOT signed`);
  run('openssl', ['dgst', '-sha256', '-sign', KEY, '-out', join(ROOT, 'apps/index.json.sig'), CAT]);
  const pub = join(tmpdir(), 'obiverse-apps.pub.pem');
  writeFileSync(pub, run('openssl', ['ec', '-in', KEY, '-pubout']));
  run('openssl', ['dgst', '-sha256', '-verify', pub, '-signature', join(ROOT, 'apps/index.json.sig'), CAT]);
  console.log('apps: wrote apps/index.html, signed apps/index.json');
}

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === 'add') add(rest[0], rest.slice(1).filter((a) => !a.startsWith('--')), rest.includes('--publish'));
else if (cmd === 'build') build();
else if (cmd === 'pages') { pages(load()); console.log('apps: wrote apps/index.html and fr/apps/index.html (catalogue not re-signed)'); }
else die('usage: node tools/apps.mjs add <id> <apk>... [--publish] | build');
