"""Share cards: the picture people see when a page is sent on WhatsApp, LinkedIn or X (1200x630 JPEG).

    python3 tools/art/cards.py            -> art/og/<name>.jpg for every card below

Each card is the page's own Blender render, its headline and one line that sells it, on warm sand.
Uses the full-size renders in tools/art/out (rebuild them first if that folder is empty).
"""
import os, subprocess, html

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(SITE, 'art', 'og')
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
N = '₦'

CARDS = {
    # name: (render, eyebrow, headline, chip)
    'home': ('hero-work', 'Websites · Apps · Software', 'We build websites, apps and software for your business.', 'Nigeria · Cameroon · across Africa'),
    'flowledger': ('hero', 'FlowLedger', 'Know where every kilogram and every naira went.', f'Leak diagnostic {N}100,000'),
    'websites': ('web', 'Website design', 'A website that brings you customers.', f'From {N}400,000 · live in 7 days'),
    'website-cost': ('price', 'Website prices, 2026', 'How much does a website cost in Nigeria?', f'{N}400,000 · {N}800,000 · {N}25,000 a month'),
    'calabar': ('case-ogaplastic', 'Calabar & Cross River', 'A website for your Calabar business.', f'Live in 7 days · from {N}400,000'),
    'month-end-leaks': ('leak', 'For manufacturers & distributors', 'Stock, sales and bank don’t match?', 'Six checks you can do this week'),
    'ogaplastic': ('case-ogaplastic', 'Our work · Nigeria', 'The website that sells OGA PLASTIC’s water tanks.', 'ogaplastic.com · built by Obiverse'),
    'arteduxcel': ('case-arteduxcel', 'Our work · Africa', 'Quote requests from across Africa.', 'arteduxcel.com · built by Obiverse'),
    'jawacard': ('case-jawacard', 'Our work · Cameroon', 'The platform behind a bilingual fuel card.', 'jawacard.com · platform by Obiverse'),
    'work': ('case-styledevie', 'Our work', 'Systems we built, live today.', 'Websites · Platforms · Our products'),
    'styledevie': ('case-styledevie', 'Our work · Pan-African', 'The platform behind Style De Vie.', 'styledevie.net · platform by Obiverse'),
    'kwataverse': ('case-kwataverse', 'Our product', 'The WhatsApp status that pays you.', 'kwataverse.com · built by Obiverse'),
    'shop': ('case-shop', 'Our product · Online shop', 'A cart that closes on WhatsApp.', 'Slippers · perfumes · chairs to rent'),
    'letterverse': ('case-letterverse', 'Our product · Learning library', 'A free library for builders.', 'Over 50 treatises · reads offline'),
    'ngumba': ('case-ngumba', 'Our product · Business papers', 'The business centre in your pocket.', 'ngumba.com · nothing uploaded'),
    '9scroll': ('case-9scroll', 'Our product', 'Memory for AI, in a vault only you can open.', '9scroll.com · built by Obiverse'),
    'odiwan': ('odiwan-en', 'oDiwan · Estate stewardship', 'Everything you own, in one register.', 'Hotel · Mall · Land · Vehicles · EN/FR'),
    'home-fr': ('hero-work', 'Sites web · Applis · Logiciels', 'Nous créons des sites web, des applis et des logiciels pour votre entreprise.', 'Cameroun · Nigeria · toute l’Afrique'),
    'odiwan-fr': ('odiwan-fr', 'oDiwan · Gestion de patrimoine', 'Tout ce que vous possédez, dans un seul registre.', 'Hôtel · Commerces · Terrains · FCFA'),
    'marketplace': ('case-kwataverse', 'Marketplace · Built for you', 'Your own market, online.', 'Stalls · payments · receipts'),
    'systems': ('hero', 'Systems you can own', 'See it working. Then make it yours.', 'FlowLedger · oDiwan · Websites · Marketplace'),
    'apps': ('apps', 'Obiverse Apps', 'Our apps. One place.', 'Android & iPhone · free'),
    'apps-fr': ('apps', 'Obiverse Apps', 'Nos applis. Un seul endroit.', 'Android & iPhone · gratuites'),
    'flowledger-fr': ('hero', 'FlowLedger', 'Sachez où est passé chaque kilo et chaque naira.', 'Diagnostic des fuites 100 000 ₦'),
    'marketplace-fr': ('case-kwataverse', 'Marketplace · Conçue pour vous', 'Votre propre marché, en ligne.', 'Stands · paiements · reçus'),
    'month-end-leaks-fr': ('leak', 'Pour fabricants & distributeurs', 'Stock, ventes et banque ne concordent pas ?', 'Six vérifications à faire cette semaine'),
    'systems-fr': ('hero', 'Des systèmes à vous', 'Voyez-le fonctionner. Ensuite, il est à vous.', 'FlowLedger · oDiwan · Sites web · Marketplace'),
    'website-cost-fr': ('price', 'Prix d’un site web, 2026', 'Combien coûte un site web au Nigeria ?', '400 000 ₦ · 800 000 ₦ · 25 000 ₦ par mois'),
    'websites-fr': ('web', 'Création de sites web', 'Un site web qui vous amène des clients.', 'À partir de 400 000 ₦ · en ligne en 7 jours'),
    'calabar-fr': ('case-ogaplastic', 'Calabar & Cross River', 'Un site web pour votre entreprise de Calabar.', 'En ligne en 7 jours · à partir de 400 000 ₦'),
    'work-fr': ('case-styledevie', 'Nos réalisations', 'Des systèmes que nous avons créés, en ligne aujourd’hui.', 'Sites web · Plateformes · Nos produits'),
    '9scroll-fr': ('case-9scroll', 'Notre produit', 'Une mémoire pour l’IA, dans un coffre que vous seul pouvez ouvrir.', '9scroll.com · créé par Obiverse'),
    'arteduxcel-fr': ('case-arteduxcel', 'Nos réalisations · Afrique', 'Des demandes de devis venues de toute l’Afrique.', 'arteduxcel.com · créé par Obiverse'),
    'jawacard-fr': ('case-jawacard', 'Nos réalisations · Cameroun', 'La plateforme d’une carte carburant bilingue.', 'jawacard.com · plateforme par Obiverse'),
    'kwataverse-fr': ('case-kwataverse', 'Notre produit', 'Le statut WhatsApp qui vous paie.', 'kwataverse.com · créé par Obiverse'),
    'letterverse-fr': ('case-letterverse', 'Notre produit · Bibliothèque d’apprentissage', 'Une bibliothèque gratuite pour les bâtisseurs.', 'Plus de 50 traités · se lit hors ligne'),
    'ngumba-fr': ('case-ngumba', 'Notre produit · Papiers d’entreprise', 'Le centre d’affaires dans votre poche.', 'ngumba.com · rien n’est mis en ligne'),
    'ogaplastic-fr': ('case-ogaplastic', 'Nos réalisations · Nigeria', 'Le site qui vend les citernes d’OGA PLASTIC.', 'ogaplastic.com · créé par Obiverse'),
    'shop-fr': ('case-shop', 'Notre produit · Boutique en ligne', 'Un panier qui se conclut sur WhatsApp.', 'Claquettes · parfums · chaises à louer'),
    'styledevie-fr': ('case-styledevie', 'Nos réalisations · Panafricaine', 'La plateforme de Style De Vie.', 'styledevie.net · plateforme par Obiverse'),
}

PAGE = '''<!doctype html><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Rajdhani:wght@600;700&family=IBM+Plex+Sans:wght@600&display=swap" rel="stylesheet">
<style>
html,body{{margin:0;width:1200px;height:630px;overflow:hidden}}
body{{background:radial-gradient(70% 90% at 85% 10%,rgba(240,160,70,.30),transparent 60%),radial-gradient(60% 70% at 0% 100%,rgba(220,120,80,.14),transparent 70%),#f4e8d6;color:#26190e;font-family:Rajdhani,sans-serif}}
.l{{position:absolute;left:72px;top:70px;width:560px}}
.mark{{display:flex;align-items:center;gap:14px;color:#a8601c;font:700 24px Rajdhani;letter-spacing:.3em}}
.mark img{{width:34px;height:34px}}
.eb{{margin-top:54px;color:#a8601c;font:700 20px Rajdhani;letter-spacing:.22em;text-transform:uppercase}}
h1{{margin:14px 0 0;font:700 {size}px/1.04 Rajdhani;letter-spacing:-.01em}}
.chip{{position:absolute;left:72px;bottom:66px;font:600 22px 'IBM Plex Sans';padding:14px 22px;border-radius:99px;background:#a8601c;color:#fff}}
.art{{position:absolute;right:-20px;top:50%;transform:translateY(-50%);width:600px;height:560px;display:grid;place-items:center}}
.art img{{max-width:600px;max-height:540px;filter:drop-shadow(0 30px 34px rgba(80,50,10,.28))}}
</style>
<div class="l"><div class="mark"><img src="file://{site}/logo-192.png">OBIVERSE</div><div class="eb">{eb}</div><h1>{h1}</h1></div>
<div class="chip">{chip}</div>
<div class="art"><img src="file://{render}"></div>'''

os.makedirs(OUT, exist_ok=True)
import sys
ONLY = sys.argv[1:]
for name, (render, eb, h1, chip) in CARDS.items():
    if ONLY and name not in ONLY: continue
    src = os.path.join(HERE, 'out', render + '.png')
    size = 72 if len(h1) < 34 else 62 if len(h1) < 48 else 54
    page = os.path.join(HERE, 'out', f'card-{name}.html')
    open(page, 'w').write(PAGE.format(site=SITE, render=src, eb=html.escape(eb), h1=html.escape(h1), chip=html.escape(chip), size=size))
    png = os.path.join(HERE, 'out', f'card-{name}.png')
    subprocess.run([CHROME, '--headless', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
                    '--virtual-time-budget=5000', '--window-size=1200,630', f'--screenshot={png}', 'file://' + page],
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
    jpg = os.path.join(OUT, name + '.jpg')
    subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '82', png, '--out', jpg], stdout=subprocess.DEVNULL, check=True)
    print(f'{name:16} {os.path.getsize(jpg) // 1024}K')
