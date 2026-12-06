// The site, described once: every head tag, robots.txt, sitemap.xml and llms.txt come from here
// (tools/seo, from kwataverse packages/seo via the Claude `seo` skill).
//
//   node tools/seo.mjs                  after any page or config change: heads, lastmod, crawl files (commit all)
//   node tools/seo/cli.mjs audit https://obiverse.github.io [--psi]   what is served
//   node tools/seo/cli.mjs report seo.config.mjs                      Search Console + Bing (GSC_KEY_FILE, BING_KEY)
//   CI (.github/workflows/seo.yml): freshness on push; IndexNow + live audit after each Pages build.
// lastmod is computed from content (seo.lock.json); `lastmod` below only seeded the lock.
//
// The business cards and their print rigs (card*, business-card, *-card*) are not described here:
// they are shared by hand, carry their own heads, and stay out of the sitemap.

const IMG = { image: '/icon-512.png', imageWidth: 512, imageHeight: 512, imageAlt: 'The OBIVERSE mark' };
const home = { name: 'OBIVERSE', path: '/' };
const CARD = { image: '/og-obiverse.png', imageWidth: 1200, imageHeight: 630, imageAlt: 'Every penny has an address. OBIVERSE: FlowLedger, websites, apps' };
// FAQPage nodes: answer engines read them (Google shows no snippet). Keep each answer the page's visible text.
const faq = (...qa) => ({ '@type': 'FAQPage', mainEntity: qa.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })) });
// What we sell (tools/systems.mjs writes /systems/ from it): the catalogue's ItemList comes from the same file.
import { existsSync, readFileSync } from 'node:fs';
// The Letterverse (github.com/obiverse/wasmverse, served at /wasmverse/) writes its own llms.txt from its
// manifest, one line per book page. Read from the sibling checkout, so the root llms.txt links every book
// and a new book appears here on the next `node tools/seo.mjs`. Without the checkout: the library and its llms.txt.
const LV_LLMS = new URL('../wasmverse/docs/llms.txt', import.meta.url);
const LETTERVERSE_BOOKS = existsSync(LV_LLMS)
  ? [...readFileSync(LV_LLMS, 'utf8').matchAll(/^- \[(.+?)\]\((https:\/\/obiverse\.github\.io\/wasmverse\/books\/[^)]+)\)(?::\s*(.*))?$/gm)]
      .map(([, title, url, note]) => ({ title: title.replace(/\\([[\]])/g, '$1'), url, ...(note ? { note } : {}) }))
  : [];
const { systems: SYSTEMS } = JSON.parse(readFileSync(new URL('./systems.json', import.meta.url), 'utf8'));
const catalogue = {
  '@type': 'ItemList', name: 'Systems you can own',
  itemListElement: SYSTEMS.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, url: x.page, description: x.line })),
};
const BEE = { image: '/beewallet-icon.png', imageWidth: 512, imageHeight: 512, imageAlt: 'The BeeWallet icon' };

const site = {
  origin: 'https://obiverse.github.io',
  name: 'OBIVERSE',
  titleTemplate: '%s — OBIVERSE',
  lang: 'en',
  locale: 'en_US',
  image: '/icon-512.png',
  indexNowKey: 'obiverse-4f9c2a7e1b6d8350',

  graph: [
    {
      '@type': 'Organization', '@id': '#org', name: 'OBIVERSE', legalName: 'Obiverse LLC', url: '/',
      logo: '/icon-512.png', email: 'obiversellc@gmail.com', telephone: '+12409750431',
      sameAs: ['https://github.com/obiverse', 'https://play.google.com/store/apps/developer?id=Obiverse'],
    },
    { '@type': 'WebSite', '@id': '#website', name: 'OBIVERSE', url: '/', publisher: { '@id': '#org' } },
  ],

  entities: {
    studio: {
      '@type': 'ProfessionalService', '@id': '/#studio', name: 'OBIVERSE', url: '/',
      parentOrganization: { '@id': '#org' }, image: '/icon-512.png',
      description: 'Websites, apps and business software for businesses in Africa: websites live in 7 days, apps for Android and iPhone, FlowLedger for stock, sales and bank in Nigeria, and oDiwan for estates.',
      slogan: 'Every penny has an address.', brand: { '@type': 'Brand', name: 'Kwatasoft' },
      priceRange: '₦100,000 - ₦800,000; $1,000 - $2,000', currenciesAccepted: 'NGN, USD', knowsAbout: ['Inventory and stock control', 'Distributor accounts', 'Bank reconciliation', 'Website design', 'Search engine optimization'], email: 'obiversellc@gmail.com', telephone: '+12409750431',
      address: { '@type': 'PostalAddress', addressCountry: 'US' },
      hasOfferCatalog: {
        '@type': 'OfferCatalog', name: 'What we do',
        itemListElement: [
          { '@type': 'Offer', name: 'Leak diagnostic', itemOffered: { '@id': '/flowledger.html#service' }, price: '100000', priceCurrency: 'NGN' },
          { '@type': 'Offer', name: 'Website', itemOffered: { '@id': '/website-design.html#service' }, price: '400000', priceCurrency: 'NGN', eligibleRegion: { '@type': 'Country', name: 'Nigeria' } },
          { '@type': 'Offer', name: 'Website', itemOffered: { '@id': '/website-design.html#service' }, price: '1000', priceCurrency: 'USD' },
          { '@type': 'Offer', name: 'Website with payments', itemOffered: { '@id': '/website-design.html#service' }, price: '800000', priceCurrency: 'NGN', eligibleRegion: { '@type': 'Country', name: 'Nigeria' } },
          { '@type': 'Offer', name: 'Website with payments', itemOffered: { '@id': '/website-design.html#service' }, price: '2000', priceCurrency: 'USD' },
          { '@type': 'Offer', name: 'Website care', itemOffered: { '@id': '/website-design.html#service' }, price: '25000', priceCurrency: 'NGN', description: 'Monthly', eligibleRegion: { '@type': 'Country', name: 'Nigeria' } },
          { '@type': 'Offer', name: 'Website care', itemOffered: { '@id': '/website-design.html#service' }, price: '50', priceCurrency: 'USD', description: 'Monthly' },
        ],
      },
    },
    marketplace: {
      '@type': 'Service', '@id': '/marketplace.html#service', name: 'Marketplace', serviceType: 'Online marketplace development',
      url: '/marketplace.html', provider: { '@id': '/#studio' },
      description: 'Your own market online, built on the engine behind kwataverse.com: sellers open a stall from a photo and a price, buyers pay in seconds, every sale leaves a receipt. Quoted in writing after a call.',
    },
    websites: {
      '@type': 'Service', '@id': '/website-design.html#service', name: 'Website design', serviceType: 'Website design',
      url: '/website-design.html', provider: { '@id': '/#studio' },
      description: 'Business websites designed, built and launched in 7 days, with SEO, Google Maps, a WhatsApp button and 30 days of support.',
      offers: [
        { '@type': 'Offer', name: 'Website', price: '400000', priceCurrency: 'NGN', eligibleRegion: { '@type': 'Country', name: 'Nigeria' }, description: 'Multi-page site, branding and logo, SEO, Google Maps, WhatsApp button, hosting setup' },
        { '@type': 'Offer', name: 'Website', price: '1000', priceCurrency: 'USD', description: 'Multi-page site, branding and logo, SEO, Google Maps, WhatsApp button, hosting setup' },
        { '@type': 'Offer', name: 'Website with payments', price: '800000', priceCurrency: 'NGN', eligibleRegion: { '@type': 'Country', name: 'Nigeria' }, description: 'Custom design, payment integration, admin panel, analytics, priority support' },
        { '@type': 'Offer', name: 'Website with payments', price: '2000', priceCurrency: 'USD', description: 'Custom design, payment integration, admin panel, analytics, priority support' },
      ],
    },
    flowledger: {
      '@type': 'Service', '@id': '/flowledger.html#service', name: 'FlowLedger', serviceType: 'Stock, sales, debts and bank ledger',
      brand: { '@type': 'Brand', name: 'Kwatasoft' }, url: '/flowledger.html', provider: { '@id': '/#studio' },
      areaServed: { '@type': 'Country', name: 'Nigeria' }, audience: { '@type': 'BusinessAudience', name: 'Manufacturers and distributors' },
      description: 'A ledger on the phone and on WhatsApp that follows every kilogram and every naira, ranks each leak in naira and sends the owner a summary every night at 9pm.',
      offers: { '@type': 'Offer', name: 'Leak diagnostic', price: '100000', priceCurrency: 'NGN', description: 'Credited in full toward setup within 30 days' },
    },
    odiwan: {
      '@type': 'SoftwareApplication', '@id': '/odiwan.html#app', name: 'oDiwan', url: '/odiwan.html',
      applicationCategory: 'BusinessApplication', operatingSystem: 'Windows, macOS, Android, iOS (installable web app)',
      inLanguage: ['en', 'fr'], brand: { '@type': 'Brand', name: 'Kwatasoft' }, publisher: { '@id': '#org' }, provider: { '@id': '/#studio' },
      areaServed: [{ '@type': 'Country', name: 'Cameroon' }, { '@type': 'Country', name: 'Nigeria' }],
      description: 'Estate stewardship system for owners of hotels, malls, commercial buildings, apartments, schools, land, vehicles and homes: one register and ledger, role-based access, receipts and an unchangeable history, in English and French, with FCFA and naira. Installs as an app on computers and phones, opens offline and is backed up nightly, encrypted.',
      screenshot: '/art/odiwan-dash-en-1600.webp',
    },
    obiverse: {
      '@type': 'MobileApplication', '@id': '/app.html#app', name: 'Obiverse', url: '/app.html',
      operatingSystem: 'iOS, Android', applicationCategory: 'FinanceApplication',
      description: 'Your identity, with a wallet inside: a Lightning wallet with Nostr identity, and sign-in by scanning a code.',
      downloadUrl: 'https://apps.apple.com/us/app/obiverse/id6759511100',
      sameAs: ['https://apps.apple.com/us/app/obiverse/id6759511100', 'https://play.google.com/store/apps/details?id=com.obiverse.obiverse'],
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@id': '#org' },
    },
    ngumba: {
      '@type': 'MobileApplication', '@id': '/ngumba.html#app', name: 'Ngumba', url: '/ngumba.html',
      operatingSystem: 'iOS, Android', applicationCategory: 'BusinessApplication',
      description: 'Scan documents, write invoices, sign contracts and keep everything on your phone. Works offline. No account.',
      sameAs: ['https://apps.apple.com/us/app/ngumba/id6800842876', 'https://play.google.com/store/apps/details?id=net.obiverse.ngumba'],
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@id': '#org' },
    },
    beewallet: {
      '@type': 'MobileApplication', '@id': '/beewallet.html#app', name: 'BeeWallet', url: '/beewallet.html',
      operatingSystem: 'iOS, Android', applicationCategory: 'FinanceApplication',
      description: 'Self-custody Bitcoin and Lightning wallet: a 12-word recovery phrase only you hold, a Mobinumber people can pay, amounts in your own currency.',
      downloadUrl: ['https://apps.apple.com/us/app/beewallet-civil-hive/id6758224958', 'https://obiverse.github.io/apps/'],
      sameAs: ['https://apps.apple.com/us/app/beewallet-civil-hive/id6758224958'],
      image: '/beewallet-icon.png', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@id': '#org' },
    },
    store: {
      '@type': 'MobileApplication', '@id': '/apps/#app', name: 'Obiverse Apps', url: '/apps/',
      operatingSystem: 'Android', applicationCategory: 'UtilitiesApplication',
      description: 'Our apps in one place: install once, then every app installs and updates with a tap, each file checked against its maker\'s signature first.',
      downloadUrl: 'https://obiverse.github.io/apps/', image: '/apps/icons/apps.png',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@id': '#org' },
    },
    osalah: {
      '@type': 'MobileApplication', '@id': '/osalah.html#app', name: 'oSalah', url: '/osalah.html',
      operatingSystem: 'iOS, Android', applicationCategory: 'LifestyleApplication',
      sameAs: ['https://apps.apple.com/us/app/osalah/id6761698261', 'https://play.google.com/store/apps/details?id=net.obiverse.osalah'],
      description: 'Prayer times, Qibla compass, Quran reader, dhikr counter, zakat calculator and the 99 Names. Offline, no ads, no tracking.',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@id': '#org' },
    },
  },

  pages: [
    {
      path: '/beewallet.html', query: 'beewallet bitcoin wallet', title: 'BeeWallet: Self-Custody Bitcoin & Lightning Wallet',
      fullTitle: 'BeeWallet: Self-Custody Bitcoin & Lightning Wallet — OBIVERSE',
      description: 'BeeWallet is a self-custody Bitcoin and Lightning wallet for iPhone and Android: your 12 words, a Mobinumber people can pay, amounts in your own currency.',
      entities: ['beewallet'], crumbs: [home, { name: 'BeeWallet' }], ...BEE,
    },
    {
      path: '/apps/', query: 'obiverse apps android download', title: 'Obiverse Apps: Our Android Apps, One Tap, Checked',
      ogTitle: 'Obiverse Apps — our apps, one place',
      description: 'Get BeeWallet, Obiverse, Ngumba and oSalah for Android from one place. Install once; every app then installs and updates with a tap, checked against its signature.',
      entities: ['store', 'beewallet', 'obiverse', 'ngumba', 'osalah'], crumbs: [home, { name: 'Apps' }], priority: '0.8',
      image: '/art/og/apps.jpg', imageWidth: 1200, imageHeight: 630, imageAlt: 'Obiverse Apps: our apps for Android and iPhone, free',
    },
    {
      path: '/', query: 'websites apps and business software', title: 'Websites, Apps & Business Software for Africa',
      ogTitle: 'We build websites, apps and software for your business',
      description: 'We build websites, apps and business software for businesses in Nigeria, Cameroon and across Africa. See 15 systems we built, then tell us what you need.',
      entities: ['studio', 'flowledger', 'websites'], lastmod: '2026-08-19', priority: '1.0',
      alternates: { en: '/', fr: '/fr/', 'x-default': '/' },
      graph: [faq(
        ['What does Obiverse do?', 'We build websites, apps and business software, and look after them: websites that bring customers, apps for Android and iPhone, and systems for stock, money and property. We are a software studio, not a trading or investment platform.'],
        ['What is a leak diagnostic?', 'In 2–3 hours we go through the records you already keep (bank statements, sales, dispatches, stock and payments) and show you where money is leaking, ranked in naira, with the rows behind each finding. It costs ₦100,000 and is credited in full toward setup if you go ahead within 30 days.'],
        ['Do my staff have to learn new software?', 'Not in week one. We import what your systems already produce: Excel, CSV or PDF. Later, staff can record on their phones or by WhatsApp message, one role at a time, and every entry is read back before it is saved.'],
        ['Do you work outside Nigeria?', 'Yes. We build websites, apps and systems for businesses anywhere: Jawa runs in Cameroon, and oDiwan is built for estates there, in English and French. FlowLedger is for businesses in Nigeria, and the owner can be anywhere.'],
        ['How much does a website cost?', '₦400,000 in Nigeria, $1,000 elsewhere, for a multi-page site with branding, SEO, Google Maps and a WhatsApp button, live in 7 days. ₦800,000 or $2,000 adds a custom design, payments, an admin panel and analytics. Care is ₦25,000 or $50 a month. You pay 60% to start and 40% at go-live.'],
        ['Do you give discounts?', 'No. If the budget is tight we reduce the scope, never the price, so what you get is always done properly.'],
      )],
      image: '/art/og/home.jpg', imageWidth: 1200, imageHeight: 630, imageAlt: 'We build websites, apps and software for your business: client websites on laptops and our apps on phones',
    },
    {
      path: '/fr/', query: 'création de site web cameroun', title: 'Création de sites web, applis et logiciels au Cameroun',
      ogTitle: 'Nous créons des sites web, des applications et des logiciels pour votre entreprise',
      description: 'Nous créons des sites web, des applications et des logiciels de gestion pour les entreprises du Cameroun et d’Afrique, en français et en anglais. Voyez nos réalisations.',
      entities: ['studio', 'websites'], priority: '0.9',
      lang: 'fr', alternates: { en: '/', fr: '/fr/', 'x-default': '/' },
      graph: [faq(
        ['Que fait Obiverse ?', 'Nous créons des sites web, des applications et des logiciels de gestion, et nous nous en occupons ensuite : des sites qui amènent des clients, des applications pour Android et iPhone, et des systèmes pour le stock, l’argent et le patrimoine. Nous sommes un studio de logiciels, pas une plateforme de trading ou d’investissement.'],
        ['Travaillez-vous au Cameroun ?', 'Oui. Jawa, une carte carburant au Cameroun, tourne sur une plateforme que nous avons créée, en français et en anglais. oDiwan est conçu pour les patrimoines au Cameroun, en FCFA. Tout se passe sur WhatsApp ou en appel, où que vous soyez.'],
        ['Combien coûte un site web ?', '1 000 $ pour un site de plusieurs pages avec votre identité visuelle, le référencement sur Google, Google Maps et un bouton WhatsApp, en ligne en 7 jours. 2 000 $ ajoute un design sur mesure, les paiements, un espace d’administration et les statistiques. Le suivi coûte 50 $ par mois. Vous payez 60 % au départ et 40 % à la mise en ligne.'],
        ['Et oDiwan, combien ?', 'Le prix est fixé par patrimoine après une démo de 30 minutes, en FCFA ou en naira.'],
        ['Mes informations sont-elles en sécurité ?', 'Vos informations ne servent qu’à votre projet et restent confidentielles. Elles vous appartiennent : vous pouvez les récupérer à tout moment.'],
        ['Faites-vous des remises ?', 'Non. Si le budget est serré, nous réduisons le périmètre, jamais le prix : ce que vous recevez est toujours bien fait.'],
      )],
      image: '/art/og/home-fr.jpg', imageWidth: 1200, imageHeight: 630, imageAlt: 'Nous créons des sites web, des applications et des logiciels pour votre entreprise : des sites de clients sur des ordinateurs et nos applis sur des téléphones',
    },
    {
      path: '/flowledger.html', query: 'kwatasoft flowledger stock sales and debts ledger', title: 'FlowLedger by Kwatasoft: Stock, Sales & Debts Ledger',
      ogTitle: 'FlowLedger: know where every kilogram and every naira went',
      description: 'The stock, sales, debts and bank ledger for manufacturers and distributors in Nigeria, on your phone and on WhatsApp. Every leak ranked in naira, every night at 9pm.',
      entities: ['flowledger', 'studio'], crumbs: [home, { name: 'FlowLedger' }], priority: '0.9',
      graph: [faq(
        ['Who is FlowLedger for?', 'Businesses that turn inputs into outputs and sell them through others: manufacturers, and the distributors and shops they supply. If materials go in, goods go out and money comes back, FlowLedger can follow it.'],
        ['Why not just tell me the price?', 'Because the price only makes sense next to the leak. The diagnostic tells you what the leak costs you each month. Then we give you two options, out loud, and you choose.'],
      )],
      image: '/art/og/flowledger.jpg', imageWidth: 1200, imageHeight: 630, imageAlt: 'FlowLedger: know where every kilogram and every naira went. Leak diagnostic ₦100,000',
    },
    {
      path: '/odiwan.html', query: 'property management software for hotels malls and apartments', title: 'oDiwan: Property Management Software for Owners',
      ogTitle: 'oDiwan: everything you own, in one register',
      description: 'oDiwan keeps your hotel, mall, offices, apartments, school, land and vehicles in one register: who owes, what is broken, what is due. English and French, FCFA and naira.',
      entities: ['odiwan', 'studio'], crumbs: [home, { name: 'oDiwan' }], priority: '0.9',
      lang: 'en', alternates: { en: '/odiwan.html', fr: '/fr/odiwan.html', 'x-default': '/odiwan.html' },
      graph: [faq(
        ['Does it work without internet?', 'It opens and shows the last saved copy of your dashboard, receipts and histories, marked as such. New entries need a connection: a payment is real only once the server has it. Entries made offline and sent when the connection returns are coming next.'],
        ['Where is my data kept?', 'On your own private server, not shared with other clients. Every night a copy of every record and document goes to a second provider, encrypted with a passphrase you hold. And the owner can download the whole estate at any time.'],
        ['Is it in French?', 'Yes. The dashboard, the back-office and the receipts are in French and English, and each person chooses their own.'],
        ['Can it take Mobile Money?', 'Payments by Mobile Money, cash or bank transfer are recorded with their transaction reference and who collected them, and each one gets a receipt. Automatic matching against Mobile Money and bank statements is coming next.'],
      )],
      image: '/art/og/odiwan.jpg', imageWidth: 1200, imageHeight: 630, imageAlt: 'oDiwan: everything you own, in one register. The dashboard of a demo estate in FCFA',
    },
    {
      path: '/fr/odiwan.html', query: 'logiciel de gestion immobilière cameroun', title: 'oDiwan : logiciel de gestion immobilière et patrimoine',
      ogTitle: 'oDiwan : tout ce que vous possédez, dans un seul registre',
      description: 'oDiwan réunit hôtel, centre commercial, bureaux, appartements, école, terrains et véhicules dans un seul registre : impayés, pannes, échéances. En français, en FCFA.',
      entities: ['odiwan', 'studio'], crumbs: [home, { name: 'oDiwan' }], priority: '0.8',
      lang: 'fr', alternates: { en: '/odiwan.html', fr: '/fr/odiwan.html', 'x-default': '/odiwan.html' },
      graph: [faq(
        ['Est-ce que ça marche sans Internet ?', 'oDiwan s’ouvre et affiche la dernière copie enregistrée de votre tableau de bord, de vos reçus et de vos historiques, indiquée comme telle. Les nouvelles saisies demandent une connexion : un paiement n’existe qu’une fois reçu par le serveur. La saisie hors ligne, envoyée au retour de la connexion, arrive bientôt.'],
        ['Où sont gardées mes données ?', 'Sur votre propre serveur privé, jamais partagé avec d’autres clients. Chaque nuit, une copie de chaque enregistrement et de chaque document part chez un second fournisseur, chiffrée avec une phrase secrète que vous détenez. Et le propriétaire peut télécharger tout son patrimoine à tout moment.'],
        ['C’est en français ?', 'Oui. Le tableau de bord, l’espace de gestion et les reçus sont en français et en anglais, et chacun choisit sa langue.'],
        ['Et le Mobile Money ?', 'Les paiements par Mobile Money, en espèces ou par virement sont enregistrés avec la référence de transaction et le nom de qui a encaissé, et chacun reçoit son reçu. Le rapprochement automatique avec les relevés Mobile Money et bancaires arrive bientôt.'],
      )],
      image: '/art/og/odiwan-fr.jpg', imageWidth: 1200, imageHeight: 630, imageAlt: 'oDiwan : tout ce que vous possédez, dans un seul registre. Le tableau de bord d’un domaine de démonstration en FCFA',
    },
    {
      path: '/systems/', query: 'business software systems in africa', title: 'Systems You Can Own: Business Software for Africa',
      ogTitle: 'Systems you can own — see it working, then make it yours',
      description: 'FlowLedger, oDiwan, websites and marketplaces: systems built and running today. See it first, get two options in writing, pay 60% to start and 40% when it is live.',
      entities: ['studio', 'flowledger', 'odiwan', 'websites', 'marketplace'], crumbs: [home, { name: 'Systems' }], priority: '0.9',
      graph: [catalogue],
      image: '/art/og/systems.jpg', imageWidth: 1200, imageHeight: 630, imageAlt: 'Systems you can own: FlowLedger, oDiwan, websites and marketplaces',
    },
    {
      path: '/marketplace.html', query: 'build an online marketplace for sellers', title: 'Marketplace: Your Own Market Online, Built for You',
      ogTitle: 'Marketplace: your own market, online',
      description: 'Sellers open a stall from a photo and a price, buyers pay in seconds, every sale leaves a receipt. Built on the engine behind kwataverse.com, quoted after a call.',
      entities: ['marketplace', 'studio'], crumbs: [home, { name: 'Systems', path: '/systems/' }, { name: 'Marketplace' }], priority: '0.8',
      graph: [faq(
        ['How do buyers pay?', 'kwataverse.com is paid in bitcoin, in seconds, from anywhere. For your market we agree the payment methods your buyers use on the call, and they go into the written quote.'],
        ['Do sellers need an app?', 'No. A stall is a web page: sellers make it on their phone and share it as a link.'],
        ['Who owns it?', 'You do: your name, your address, your sellers. We host it and look after it every month, and your data stays yours.'],
      )],
      image: '/art/og/marketplace.jpg', imageWidth: 1200, imageHeight: 630, imageAlt: 'Marketplace: your own market, online. Stalls, payments and receipts',
    },
    {
      path: '/website-design.html', query: 'website design for businesses in nigeria', title: 'Website Design for Businesses in Nigeria, Live in 7 Days',
      description: 'Business websites found on Google and one tap from WhatsApp, built and launched in 7 days: ₦400,000 in Nigeria, $1,000 elsewhere. 60% to start.',
      entities: ['websites', 'studio'], crumbs: [home, { name: 'Website design' }], priority: '0.9',
      graph: [faq(
        ['How much does a website cost?', '₦400,000 in Nigeria, $1,000 elsewhere, for a multi-page business site with branding, SEO, Google Maps, a WhatsApp button and hosting setup. ₦800,000 or $2,000 adds a custom design, payments, an admin panel and analytics. Care after launch is ₦25,000 or $50 a month.'],
        ['How long does it take?', 'Most websites are designed, built and launched in 7 days. Complex projects with custom features take 14 days.'],
        ['How do I pay?', '60% to start and 40% at go-live, when the site is live and in use. Care is billed monthly in advance.'],
      )],
      image: '/art/og/websites.jpg', imageWidth: 1200, imageHeight: 630, imageAlt: 'A website that brings you customers, from ₦400,000, live in 7 days',
    },
    {
      path: '/website-cost.html', query: 'how much does a website cost in nigeria', title: 'How Much Does a Website Cost in Nigeria? 2026 Prices',
      ogTitle: 'How much does a website cost in Nigeria?',
      description: 'A business website costs ₦400,000 with us, ₦800,000 with online payments, and ₦25,000 a month to run. What that buys, and what to ask before you pay.',
      entities: ['websites', 'studio'], crumbs: [home, { name: 'Website design', path: '/website-design.html' }, { name: 'Website prices' }], priority: '0.9',
      graph: [faq(
        ['How much does a website cost in Nigeria?', 'With us, ₦400,000 for a multi-page business website, ₦800,000 with online payments, and ₦25,000 a month for hosting, domain, monthly updates and support.'],
        ['How long does it take to build?', 'Most websites are designed, built and launched in 7 days. Complex projects with custom features take 14 days.'],
        ['Can a website cost less than ₦400,000?', 'We never discount, but we can reduce the scope. Tell us what you need and we quote the smaller job.'],
        ['Are there yearly costs?', 'Hosting and the domain renew every year. Our care plan covers hosting, domain, monthly updates and support for ₦25,000 a month.'],
      )],
      image: '/art/og/website-cost.jpg', imageWidth: 1200, imageHeight: 630, imageAlt: 'How much does a website cost in Nigeria? ₦400,000, ₦800,000, ₦25,000 a month',
    },
    {
      path: '/work/ogaplastic.html', query: 'website for a manufacturer in nigeria', title: 'Website for a Water Tank Manufacturer in Nigeria',
      description: 'The website we built for OGA PLASTIC, a water tank and waste bin maker in Cross River State: products, factory, 23 distributors, quotes on WhatsApp.',
      entities: ['websites', 'studio'], crumbs: [home, { name: 'Website design', path: '/website-design.html' }, { name: 'OGA PLASTIC' }], priority: '0.8',
      image: '/art/og/ogaplastic.jpg', imageWidth: 1200, imageHeight: 630, imageAlt: 'The ogaplastic.com website, built by Obiverse, on a laptop and a phone',
    },
    {
      path: '/work/jawacard.html', query: 'fuel card platform cameroon', title: 'The Platform Behind a Fuel Card in Cameroon',
      description: 'Jawa, a fuel card for drivers in Cameroon, runs on the platform we built: French and English, how the card works, a statement for every fill-up, a member area.',
      entities: ['websites', 'studio'], crumbs: [home, { name: 'Website design', path: '/website-design.html' }, { name: 'Jawa' }], priority: '0.8',
      image: '/art/og/jawacard.jpg', imageWidth: 1200, imageHeight: 630, imageAlt: 'The jawacard.com website, on the platform built by Obiverse',
    },
    {
      path: '/work/arteduxcel.html', query: 'website for a technology distributor in africa', title: 'Website for a Technology Distributor in Africa',
      description: 'The website we built for Arteduxcel: U.S. technology sourced for businesses across Africa, four steps from enquiry to delivery, quotes on WhatsApp.',
      entities: ['websites', 'studio'], crumbs: [home, { name: 'Website design', path: '/website-design.html' }, { name: 'Arteduxcel' }], priority: '0.8',
      image: '/art/og/arteduxcel.jpg', imageWidth: 1200, imageHeight: 630, imageAlt: 'The arteduxcel.com website, built by Obiverse, on a laptop and a phone',
    },
    {
      path: '/work/', query: 'websites and platforms built by obiverse', title: 'Our Work: Websites and Platforms, Live Today',
      ogTitle: 'Systems we built, live today',
      description: 'Fifteen systems we built: sites for OGA PLASTIC and Arteduxcel, platforms for Jawa and Style De Vie, FlowLedger, oDiwan, and our own shop, library and apps.',
      entities: ['websites', 'studio'], crumbs: [home, { name: 'Our work' }], priority: '0.9',
      image: '/art/og/work.jpg', imageWidth: 1200, imageHeight: 630, imageAlt: 'Systems we built, live today: websites, platforms and products by Obiverse',
    },
    {
      path: '/work/styledevie.html', query: 'membership platform for an african network', title: 'Membership Platform for a Pan-African Network',
      ogTitle: 'The platform behind Style De Vie',
      description: 'The platform we built for Style De Vie, where diplomacy meets investment: membership applications, a member sign-in, a journal and sponsorship enquiries.',
      entities: ['studio'], crumbs: [home, { name: 'Our work', path: '/work/' }, { name: 'Style De Vie' }], priority: '0.8',
      image: '/art/og/styledevie.jpg', imageWidth: 1200, imageHeight: 630, imageAlt: 'The styledevie.net platform, built by Obiverse, on a laptop and a phone',
    },
    {
      path: '/work/kwataverse.html', query: 'sell from whatsapp status', title: 'kwataverse: Sell From Your WhatsApp Status',
      ogTitle: 'kwataverse: the WhatsApp status that pays you',
      description: 'kwataverse, our own marketplace: make a stall from a photo, a price and your number, get paid in seconds, with a receipt nobody can fake.',
      entities: ['studio'], crumbs: [home, { name: 'Our work', path: '/work/' }, { name: 'kwataverse' }], priority: '0.7',
      image: '/art/og/kwataverse.jpg', imageWidth: 1200, imageHeight: 630, imageAlt: 'The kwataverse.com marketplace, built by Obiverse, on a laptop and a phone',
    },
    {
      path: '/work/shop.html', query: 'online shop that orders on whatsapp', title: 'Obiverse Shop: An Online Shop That Orders on WhatsApp',
      ogTitle: 'Obiverse Shop: a cart that closes on WhatsApp',
      description: 'Our own online shop: slippers, perfumes and chairs to rent. Customers send the cart on WhatsApp in one tap, and every order carries a verify link.',
      entities: ['studio'], crumbs: [home, { name: 'Our work', path: '/work/' }, { name: 'Obiverse Shop' }], priority: '0.7',
      image: '/art/og/shop.jpg', imageWidth: 1200, imageHeight: 630, imageAlt: 'The Obiverse Shop, built by Obiverse, on a laptop and a phone',
    },
    {
      path: '/work/ngumba.html', query: 'business centre in your pocket', title: 'Ngumba: The Business Centre in Your Pocket',
      ogTitle: 'Ngumba: the business centre in your pocket',
      description: 'Our own product: scan, invoice and keep every paper on your phone, make a PDF on the web with nothing uploaded, and run the books as a team on the Desk.',
      entities: ['studio', 'ngumba'], crumbs: [home, { name: 'Our work', path: '/work/' }, { name: 'Ngumba' }], priority: '0.7',
      image: '/art/og/ngumba.jpg', imageWidth: 1200, imageHeight: 630, imageAlt: 'The ngumba.com site, built by Obiverse, on a laptop and a phone',
    },
    {
      path: '/work/letterverse.html', query: 'free library for builders', title: 'The Letterverse: A Free Library for Builders',
      ogTitle: 'The Letterverse: a free library for builders',
      description: 'Our own free library: over 50 treatises and 1,900 letters teaching technology, science, money and enterprise from first principles. Reads offline.',
      entities: ['studio'], crumbs: [home, { name: 'Our work', path: '/work/' }, { name: 'The Letterverse' }], priority: '0.7',
      image: '/art/og/letterverse.jpg', imageWidth: 1200, imageHeight: 630, imageAlt: 'The Letterverse library, built by Obiverse, on a laptop and a phone',
    },
    {
      path: '/work/9scroll.html', query: 'encrypted memory for ai', title: '9scroll: Encrypted Memory for AI',
      ogTitle: '9scroll: memory for AI, in a vault only you can open',
      description: '9scroll, our own product: a lasting memory for AI, sealed with a key only you hold. Works with Claude, ChatGPT and whatever comes next.',
      entities: ['studio'], crumbs: [home, { name: 'Our work', path: '/work/' }, { name: '9scroll' }], priority: '0.7',
      image: '/art/og/9scroll.jpg', imageWidth: 1200, imageHeight: 630, imageAlt: 'The 9scroll.com site, built by Obiverse, on a laptop and a phone',
    },
    {
      path: '/website-designer-calabar.html', query: 'website designer in calabar', title: 'Website Designer in Calabar: Live in 7 Days',
      ogTitle: 'A website for your Calabar business, live in 7 days',
      description: 'Websites for businesses in Calabar and Cross River, found on Google and Google Maps and one tap from WhatsApp. From ₦400,000, live in 7 days.',
      entities: ['websites', 'studio'], crumbs: [home, { name: 'Website design', path: '/website-design.html' }, { name: 'Calabar' }], priority: '0.8',
      graph: [faq(
        ['Do you work with businesses in Calabar?', 'Yes. We build for businesses in Calabar and across Cross River State; OGA PLASTIC in Ugep is one. We work with you on WhatsApp and by phone.'],
        ['How long does it take?', 'Most websites are designed, built and launched in 7 days. Complex projects with custom features take 14 days.'],
        ['Will people find my business on Google?', 'Every website includes SEO and Google Maps, so people searching for what you sell can find you.'],
        ['How do I pay?', '60% to start and 40% at go-live, when the site is live and in use. Care is ₦25,000 a month, billed in advance.'],
      )],
      image: '/art/og/calabar.jpg', imageWidth: 1200, imageHeight: 630, imageAlt: 'A website for your Calabar business, live in 7 days, from ₦400,000',
    },
    {
      path: '/month-end-leaks.html', query: 'stock and sales not matching', title: 'Stock, Sales and Bank Not Matching? Find the Leak',
      ogTitle: 'Stock, sales and bank don\'t match? Here is where it went',
      description: 'Why stock, sales and the bank don\'t match at month-end: the six places the difference goes, and how to check each one yourself this week.',
      entities: ['flowledger', 'studio'], crumbs: [home, { name: 'FlowLedger', path: '/flowledger.html' }, { name: 'Month-end leaks' }], priority: '0.8',
      graph: [faq(
        ["Why don't my stock and sales match at month-end?", 'Because something broke one of two laws: every kilogram goes somewhere, and every naira goes somewhere. Usually it is one of six things: material given away, material unexplained, stock that moved, money owed too long, money that never arrived, or sales with no paper.'],
        ['Is it theft?', 'Not always. Products heavier than standard, sales with no paper and payments recorded but never banked all look like missing money too. The checks above tell you which it is.'],
        ['How long does a leak diagnostic take?', '2–3 hours with the records you already keep: bank statements, sales, dispatches, stock and payments. It costs ₦100,000 and is credited in full toward setup if you go ahead within 30 days.'],
      )],
      image: '/art/og/month-end-leaks.jpg', imageWidth: 1200, imageHeight: 630, imageAlt: 'Stock, sales and bank don\'t match? Six checks you can do this week',
    },
    {
      path: '/app.html', query: 'obiverse app bitcoin lightning wallet', title: 'Obiverse App: Bitcoin Lightning Wallet & Nostr Identity',
      ogTitle: 'Obiverse App — Sovereign Identity & Wallet',
      description: 'Your keys, your identity, your money. Obiverse is a sovereign Bitcoin Lightning wallet with Nostr identity, built for Africa.',
      entities: ['obiverse'], crumbs: [home, { name: 'Obiverse App' }], lastmod: '2026-08-19', ...IMG,
    },
    {
      path: '/support.html', query: 'obiverse app support', title: 'Obiverse App Support', schemaType: 'ContactPage',
      description: 'Get help with the Obiverse app: answers to common questions, troubleshooting steps for wallet and identity, and how to reach the team.',
      entities: ['obiverse'], crumbs: [home, { name: 'Obiverse App', path: '/app.html' }, { name: 'Support' }], lastmod: '2026-04-10', ...IMG,
    },
    {
      path: '/privacy.html', query: 'obiverse privacy policy', title: 'Privacy Policy',
      description: 'How OBIVERSE protects your data: your keys, your data, your rules. What the Obiverse app stores, where it lives, and what never leaves your device.',
      crumbs: [home, { name: 'Privacy Policy' }], lastmod: '2026-04-10', ...IMG,
    },
    {
      path: '/terms.html', query: 'obiverse terms of service', title: 'Terms of Service',
      description: 'The terms of service for the OBIVERSE platform and the Obiverse app. Sovereign computing: you hold your keys, and with them the responsibility.',
      crumbs: [home, { name: 'Terms of Service' }], lastmod: '2026-04-10', ...IMG,
    },
    {
      path: '/ngumba.html', query: 'ngumba document scanner and invoice app', title: 'Ngumba: Document Scanner & Invoice App',
      fullTitle: 'Ngumba: Document Scanner & Invoice App — OBIVERSE', ogTitle: 'Ngumba — Scan, invoice, sign, keep',
      description: 'The business centre in your pocket. Scan a page and it comes out straight, clean and small enough to send. Write an invoice in a minute. Everything stays on your phone.',
      entities: ['ngumba'], crumbs: [home, { name: 'Ngumba' }], lastmod: '2026-08-19', ...IMG,
    },
    {
      path: '/beewallet-privacy.html', query: 'beewallet privacy policy', title: 'BeeWallet Privacy Policy',
      description: 'BeeWallet keeps your keys, recovery phrase and PIN on your phone. We run no account system and hold none of your money. Here is exactly what leaves the phone, and why.',
      entities: ['beewallet'], crumbs: [home, { name: 'BeeWallet', path: '/beewallet.html' }, { name: 'Privacy' }], lastmod: '2026-12-06', ...BEE,
    },
    {
      path: '/ngumba-privacy.html', query: 'ngumba privacy policy', title: 'Ngumba Privacy Policy',
      description: 'Ngumba collects nothing. Your documents stay on your phone. There is no account and no server, so there is nothing of yours for anyone to hold.',
      entities: ['ngumba'], crumbs: [home, { name: 'Ngumba', path: '/ngumba.html' }, { name: 'Privacy' }], lastmod: '2026-08-21', ...IMG,
    },
    {
      path: '/ngumba-terms.html', query: 'ngumba terms of use', title: 'Ngumba Terms of Use',
      description: 'The terms for using Ngumba, the offline scanner and invoice app. It is free, there is no account, and the documents you make are yours.',
      entities: ['ngumba'], crumbs: [home, { name: 'Ngumba', path: '/ngumba.html' }, { name: 'Terms' }], lastmod: '2026-08-21', ...IMG,
    },
    {
      path: '/osalah.html', query: 'offline prayer times qibla quran app', title: 'oSalah: Prayer Times, Qibla & Quran',
      fullTitle: 'oSalah — Prayer Times, Qibla & Quran, Offline', ogTitle: 'oSalah — Prayer Times, Qibla & Quran',
      description: 'Your complete Muslim daily companion. Prayer times, Qibla compass, Quran reader, dhikr counter, zakat calculator, and 99 Names of Allah. Offline. No ads.',
      entities: ['osalah'], crumbs: [home, { name: 'oSalah' }], lastmod: '2026-04-10', ...IMG,
    },
    {
      path: '/osalah-privacy.html', query: 'osalah privacy policy', title: 'oSalah Privacy Policy', fullTitle: 'Privacy Policy — oSalah',
      description: 'oSalah privacy policy. Your data stays on your device: no account, no tracking, no ads. Location is used only to work out prayer times and the Qibla.',
      entities: ['osalah'], crumbs: [home, { name: 'oSalah', path: '/osalah.html' }, { name: 'Privacy' }], lastmod: '2026-04-10', ...IMG,
    },
    {
      path: '/osalah-support.html', query: 'osalah support', title: 'oSalah Support', fullTitle: 'Support — oSalah', schemaType: 'ContactPage',
      description: 'Get help with oSalah: prayer times, Qibla compass, Quran reader, dhikr counter and more. Answers to common questions and how to contact us.',
      entities: ['osalah'], crumbs: [home, { name: 'oSalah', path: '/osalah.html' }, { name: 'Support' }], lastmod: '2026-04-10', ...IMG,
    },
  ],

  verify: {},   // { google: '<Search Console HTML-tag token>', bing: '<msvalidate.01 token>' } → home page
  presence: [   // Prop. 7, the work no tag does: add `url` as each is done; `node tools/seo.mjs` lists the rest
    { name: 'Google Search Console', url: 'https://search.google.com/search-console?resource_id=https%3A%2F%2Fobiverse.github.io%2F', note: 'verified 2026-11-14 by google90d55d1a2c34c119.html (never delete it)' },
    { name: 'Bing Webmaster Tools', url: 'https://www.bing.com/webmasters/home?siteUrl=https://obiverse.github.io/', note: 'imported from Search Console 2026-11-27; feeds ChatGPT search, Copilot, DuckDuckGo' },
    { name: 'GitHub', url: 'https://github.com/obiverse' },
    { name: 'Obiverse on the App Store', url: 'https://apps.apple.com/us/app/obiverse/id6759511100' },
    { name: 'Obiverse on Google Play', url: 'https://play.google.com/store/apps/details?id=com.obiverse.obiverse' },
    { name: 'Ngumba on the App Store', url: 'https://apps.apple.com/us/app/ngumba/id6800842876' },
    { name: 'Ngumba on Google Play', url: 'https://play.google.com/store/apps/details?id=net.obiverse.ngumba' },
    { name: 'oSalah on the App Store', url: 'https://apps.apple.com/us/app/osalah/id6761698261' },
    { name: 'oSalah on Google Play', url: 'https://play.google.com/store/apps/details?id=net.obiverse.osalah' },
    { name: 'Google Business Profile', note: 'service-area business: free, shows in Maps and the knowledge panel' },
    { name: 'LinkedIn company page', note: 'then add it to the Organization sameAs' },
    { name: 'Wikidata', note: 'once an independent mention (press, directory) exists to cite' },
  ],

  llms: {
    summary: 'OBIVERSE (Obiverse LLC, home of Kwatasoft) builds websites, apps and business software for businesses in Africa: FlowLedger, a stock, sales, debts and bank ledger on the phone and WhatsApp for manufacturers and distributors in Nigeria, which ranks every leak in naira and starts with a ₦100,000 leak diagnostic; oDiwan, an estate stewardship system for owners of hotels, malls, offices, apartments, schools, land and vehicles in Cameroon and Nigeria (one register and ledger, receipts, roles, English and French, FCFA and naira; installs as an app and is backed up nightly), offered by demo; and business websites for businesses anywhere, live in 7 days, from ₦400,000 in Nigeria or $1,000 elsewhere. It also makes its own apps: BeeWallet (a self-custody Bitcoin wallet), Obiverse (identity with a Lightning wallet inside), Ngumba (an offline scanner and invoice app) and oSalah (prayer times, Qibla and Quran), on the App Store and Google Play, and for Android from Obiverse Apps, its own store: install once, then every app installs and updates with a tap, each file checked against its signature.',
    about: 'Obiverse LLC. Contact: obiversellc@gmail.com, WhatsApp +1 240 975 0431.\n\nWebsites we built that are live: ogaplastic.com (a water tank manufacturer in Nigeria) and arteduxcel.com (technology procurement for businesses across Africa). We also built the platform behind jawacard.com (a fuel card for drivers in Cameroon), whose site was designed by JUJUMAKE. We built the platform behind styledevie.net (a Pan-African membership network for diplomacy and investment). Our own products include kwataverse.com (a marketplace: sell from your WhatsApp status, get paid in seconds) and 9scroll.com (encrypted memory for AI).',
    sections: [
      { title: 'What we do', links: ['/', '/systems/', ...SYSTEMS.map((x) => x.page), '/fr/', '/fr/odiwan.html', '/month-end-leaks.html', '/website-cost.html', '/website-designer-calabar.html'] },
      { title: 'Our work', links: ['/work/', '/work/ogaplastic.html', '/work/jawacard.html', '/work/styledevie.html', '/work/arteduxcel.html', '/work/shop.html', '/work/ngumba.html', '/work/kwataverse.html', '/work/letterverse.html', '/work/9scroll.html'] },
      { title: 'Apps', links: ['/apps/', '/beewallet.html', '/app.html', '/ngumba.html', '/osalah.html'] },
      { title: `The Letterverse: our free library${LETTERVERSE_BOOKS.length ? ` (${LETTERVERSE_BOOKS.length} books)` : ''}`, links: [
        { url: 'https://obiverse.github.io/wasmverse/', title: 'The Letterverse', note: 'a free library teaching technology, science, money and enterprise from first principles; reads offline' },
        { url: 'https://obiverse.github.io/wasmverse/llms.txt', title: 'The Letterverse llms.txt', note: 'every book, by wing' },
        ...LETTERVERSE_BOOKS,
      ] },
      { title: 'Support and policies', links: ['/support.html', '/osalah-support.html', '/privacy.html', '/terms.html', '/beewallet-privacy.html', '/ngumba-privacy.html', '/ngumba-terms.html', '/osalah-privacy.html'] },
    ],
  },
};

// ── French ───────────────────────────────────────────────────────────
// Every English page has a French twin under /fr/. seo.fr.json holds only what is French (query, title,
// description, FAQ, card alt); the rest comes from the English entry. The pair links both ways (hreflang).
// /fr/ and /fr/odiwan.html are written out above by hand.
const FR = JSON.parse(readFileSync(new URL('./seo.fr.json', import.meta.url), 'utf8'));
const CRUMB_FR = { Systems: 'Systèmes', Apps: 'Applis', 'Website design': 'Création de sites web', 'Website prices': 'Prix des sites web',
  'Our work': 'Nos réalisations', 'Month-end leaks': 'Fuites de fin de mois', 'Obiverse App': 'Appli Obiverse', Support: 'Assistance',
  'Privacy Policy': 'Politique de confidentialité', 'Terms of Service': 'Conditions d’utilisation', Privacy: 'Confidentialité', Terms: 'Conditions' };
function withFrench(s) {
  const byPath = new Map(s.pages.map((p) => [p.path, p]));
  const twin = (path) => (path === '/' ? '/fr/' : '/fr' + path);
  const fr = FR.map((f) => {
    const en = byPath.get(f.en) ?? (() => { throw new Error(`seo.fr.json: no English page ${f.en}`); })();
    const { query, title, fullTitle, ogTitle, description, graph, imageAlt, lastmod, alternates, crumbs, ...rest } = en;
    en.alternates = { en: en.path, fr: f.path, 'x-default': en.path };
    return {
      ...rest, path: f.path, lang: 'fr', query: f.query, title: f.title, description: f.description,
      ...(f.ogTitle ? { ogTitle: f.ogTitle } : {}),
      ...(f.image ? { image: f.image, imageWidth: 1200, imageHeight: 630 } : {}),
      ...(f.imageAlt ? { imageAlt: f.imageAlt } : {}),
      crumbs: crumbs && crumbs.map((c, i) => i === 0 ? { name: c.name, path: '/fr/' } : { name: CRUMB_FR[c.name] ?? c.name, ...(c.path ? { path: twin(c.path) } : {}) }),
      graph: [...(graph ?? []).filter((n) => n['@type'] !== 'FAQPage'), ...(f.faq?.length ? [faq(...f.faq)] : [])],
      alternates: { en: en.path, fr: f.path, 'x-default': en.path },
    };
  });
  return { ...s, pages: [...s.pages, ...fr] };
}

export default withFrench(site);
