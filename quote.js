/* The quote form: WhatsApp first, email as the fallback. No server, no tracker.
   Any link with data-svc="…" chooses that service in the form and scrolls to it. */
(function () {
  var WA = '12409750431', MAIL = 'obiversellc@gmail.com';
  var $ = function (id) { return document.getElementById(id); };
  /* French pages (<html lang="fr">) speak French, in the form and in the message we receive */
  var FR = document.documentElement.lang === 'fr';
  var T = FR
    ? { name: 'Veuillez indiquer votre nom.', phone: 'Veuillez indiquer votre WhatsApp ou votre téléphone.', svc: 'Veuillez choisir votre besoin.', wa: 'WhatsApp s’ouvre. Appuyez sur envoyer, et nous répondons sous 24 heures.', mail: 'Votre messagerie s’ouvre. Nous répondons sous 24 heures.',
        head: 'Nouvelle demande', l: ['Nom', 'Entreprise', 'Téléphone', 'Besoin', 'Détails'], subj: 'Demande' }
    : { name: 'Please enter your name.', phone: 'Please enter your WhatsApp or phone number.', svc: 'Please choose what you need.', wa: 'Opening WhatsApp. Press send there, and we reply within 24 hours.', mail: 'Opening your email app. We reply within 24 hours.',
        head: 'New enquiry', l: ['Name', 'Business', 'Phone', 'Needs', 'What happened'], subj: 'Enquiry' };

  /* /?svc=<key>#start from the system pages; each choice carries its key and its last question
     (written from systems.json by tools/systems.mjs) */
  var qs = $('qs'), key = new URLSearchParams(location.search).get('svc');
  var pre = qs && key && qs.querySelector('option[data-key="' + key.replace(/[^a-z0-9-]/gi, '') + '"]');
  if (pre) qs.value = pre.value;

  /* the last question fits what they chose */
  function ask() {
    var o = qs && qs.options[qs.selectedIndex], q = o && (o.getAttribute('data-ask') || (o.value === 'Not sure yet' && 'What is slowing your business down?'));
    if (q && $('qm')) $('qm').placeholder = q;
  }
  if (qs) { qs.addEventListener('change', ask); ask(); }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-svc]');
    if (a && $('qs')) { $('qs').value = a.getAttribute('data-svc'); ask(); }
  });

  function form() {
    var v = function (id) { return $(id) ? $(id).value.trim() : ''; };
    var qs = $('qs'), svc = qs && qs.value ? qs.options[qs.selectedIndex].text : '';   /* with the price, in the money shown */
    return { name: v('qn'), phone: v('qp'), business: v('qb'), service: svc, details: v('qm') };
  }
  function check(d) {
    return !d.name ? T.name : !d.phone ? T.phone : !d.service ? T.svc : '';
  }
  function say(msg, ok) {
    var el = $('form-status');
    el.textContent = msg; el.style.color = ok ? 'var(--gold)' : '#e5534b'; el.style.display = 'block';
  }
  function text(d, star) {
    var b = function (s) { return star ? '*' + s + '*' : s.toUpperCase(); };
    return [
      b(T.head) + ' (obiverse.github.io' + (FR ? '/fr' : '') + ')', '',
      T.l[0] + ': ' + d.name, d.business && T.l[1] + ': ' + d.business, T.l[2] + ': ' + d.phone,
      T.l[3] + ': ' + d.service, d.details && ('\n' + T.l[4] + ':\n' + d.details.slice(0, 1200))
    ].filter(Boolean).join('\n');
  }
  function open(url) {
    var a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
  }

  window.go = function (e) {
    e.preventDefault();
    var d = form(), err = check(d);
    if (err) return say(err);
    open('https://wa.me/' + WA + '?text=' + encodeURIComponent(text(d, true)));
    say(T.wa, true);
  };
  window.sendEmail = function () {
    var d = form(), err = check(d);
    if (err) return say(err);
    location.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent(T.subj + ': ' + (d.business || d.name) + ' / ' + d.service) + '&body=' + encodeURIComponent(text(d, false));
    say(T.mail, true);
  };
})();
