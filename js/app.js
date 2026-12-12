/* La Bible en famille : application (lecture, recherche, sons, voix, quiz, plan, galerie). */
(function () {
  'use strict';

  /* ================= outils ================= */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var main = $('#main');
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ic(n) { return '<svg class="i" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }
  function nf(n) { try { return n.toLocaleString('fr-FR'); } catch (e) { return String(n); } }
  function pluriel(n, s, p) { return nf(n) + ' ' + (n > 1 ? (p || s + 's') : s); }
  var IMAGES = window.IMAGES || [];

  /* mémoire (localStorage peut être refusé : on garde une copie en mémoire) */
  var MEM = {};
  var store = {
    get: function (k, d) {
      if (k in MEM) return MEM[k];
      var v = d;
      try { var r = localStorage.getItem('bible.' + k); if (r != null) v = JSON.parse(r); } catch (e) {}
      MEM[k] = v; return v;
    },
    set: function (k, v) { MEM[k] = v; try { localStorage.setItem('bible.' + k, JSON.stringify(v)); } catch (e) {} }
  };
  var DEFAUT = { taille: 21, police: 'serif', affichage: 'lignes', numeros: true, lettrine: true, mode: 'auto',
    sons: false, volume: 0.45, effets: true, voix: '', vitesse: 0.9, suite: true, suivre: true, anim3d: true };
  var R = Object.assign({}, DEFAUT, store.get('reglages', {}));
  function sauverR() { store.set('reglages', R); }
  /* version 3 : lecture un peu plus posée (0,9 au lieu de 1) pour ceux qui n'avaient pas changé la vitesse */
  if (!R.voix3) { if (R.vitesse === 1) R.vitesse = 0.9; R.voix3 = true; sauverR(); }
  var LU = store.get('lu', {}), FAV = store.get('favoris', {}), HL = store.get('surlignages', {}), NOTES = store.get('notes', {});

  /* ================= livres et références ================= */
  var PAR_SLUG = {};
  BOOKS.forEach(function (b) { b.nb = NB_VERSETS[b.n - 1].length; PAR_SLUG[b.slug] = b; });
  var TOTAL_CH = BOOKS.reduce(function (s, b) { return s + b.nb; }, 0);

  function norm(s) {
    return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’‘`]/g, "'").replace(/œ/g, 'oe').replace(/æ/g, 'ae');
  }
  /* normalisation caractère par caractère : même longueur que l'original (pour surligner) */
  var CN = {};
  function nc(c) {
    var n = CN[c];
    if (n === undefined) {
      if (c === 'œ' || c === 'Œ') n = 'oe'; else if (c === 'æ' || c === 'Æ') n = 'ae'; else if (c === '’' || c === '‘') n = "'";
      else { n = c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); if (n.length !== 1) n = c.toLowerCase(); }
      CN[c] = n;
    }
    return n;
  }
  function norm1(s) { var o = ''; for (var i = 0; i < s.length; i++) o += nc(s[i]); return o; }
  function carte(s) { var m = [], p = 0; for (var i = 0; i < s.length; i++) { m.push(p); p += nc(s[i]).length; } m.push(p); return m; }

  /* « jean 3:16-18 » → {b, ch, v1, v2} */
  function lireRef(s) {
    var m = /^(\S+)\s+(\d+)(?::(\d+)(?:-(\d+))?)?$/.exec(s.trim());
    if (!m || !PAR_SLUG[m[1]]) return null;
    var r = { b: PAR_SLUG[m[1]], ch: +m[2], v1: m[3] ? +m[3] : 0, v2: m[4] ? +m[4] : (m[3] ? +m[3] : 0) };
    return r;
  }
  function refNom(r) {
    if (typeof r === 'string') r = lireRef(r);
    if (!r) return '';
    var t = r.b.nom + ' ' + r.ch;
    if (r.v1) t += ':' + r.v1 + (r.v2 && r.v2 !== r.v1 ? '-' + r.v2 : '');
    return t;
  }
  /* titres dits comme à l'église : « Psaume 23 », « Évangile selon Jean, chapitre 3 »,
     « Premier livre des Rois, chapitre 18 », « Épître de Jude » (livre d'un seul chapitre) */
  var EPITRES = { 'Romains': 'aux Romains', 'Corinthiens': 'aux Corinthiens', 'Galates': 'aux Galates', 'Éphésiens': 'aux Éphésiens',
    'Philippiens': 'aux Philippiens', 'Colossiens': 'aux Colossiens', 'Thessaloniciens': 'aux Thessaloniciens', 'Timothée': 'à Timothée',
    'Tite': 'à Tite', 'Philémon': 'à Philémon', 'Hébreux': 'aux Hébreux', 'Jacques': 'de Jacques', 'Pierre': 'de Pierre', 'Jean': 'de Jean', 'Jude': 'de Jude' };
  var LIVRES_DE = { 'Samuel': 'de Samuel', 'Rois': 'des Rois', 'Chroniques': 'des Chroniques' };
  function titreParle(b, ch) {
    var m = /^([123]) (.+)$/.exec(b.nom), t;
    if (b.slug === 'psaumes') return 'Psaume ' + ch;
    if (b.cat === 'evan') t = 'Évangile selon ' + b.nom;
    else if (m && LIVRES_DE[m[2]]) t = ['', 'Premier', 'Deuxième', 'Troisième'][+m[1]] + ' livre ' + LIVRES_DE[m[2]];
    else if (m && EPITRES[m[2]]) t = ['', 'Première', 'Deuxième', 'Troisième'][+m[1]] + ' épître ' + EPITRES[m[2]];
    else if ((b.cat === 'paul' || b.cat === 'gen') && EPITRES[b.nom]) t = 'Épître ' + EPITRES[b.nom];
    else if (b.cat === 'actes') t = 'Actes des apôtres';
    else t = b.nom;
    return b.nb > 1 ? t + ', chapitre ' + ch : t;
  }
  /* « Hébreux 11:1 » se dit « Épître aux Hébreux, chapitre 11, verset 1 » */
  function refParlee(r) {
    if (typeof r === 'string') r = lireRef(r);
    if (!r) return '';
    var t = titreParle(r.b, r.ch);
    if (r.v1) t += r.v2 && r.v2 !== r.v1 ? ', versets ' + r.v1 + ' à ' + r.v2 : ', verset ' + r.v1;
    return t + '.';
  }
  function refHash(r) {
    if (typeof r === 'string') r = lireRef(r);
    if (!r) return '#livres';
    return '#' + r.b.slug + '-' + r.ch + (r.v1 ? '-' + r.v1 : '');
  }
  function cle(b, ch) { return b.slug + '-' + ch; }

  /* index des gravures par chapitre */
  var IMG_CH = {};
  IMAGES.forEach(function (im, i) {
    im.i = i; var r = lireRef(im.ref); if (!r) return; im.r = r;
    (IMG_CH[cle(r.b, r.ch)] = IMG_CH[cle(r.b, r.ch)] || []).push(im);
  });
  /* récits parallèles (par exemple la même scène racontée par Matthieu, Marc et Luc) : après les gravures propres au chapitre */
  IMAGES.forEach(function (im) {
    (im.aussi || []).forEach(function (ref) {
      var r = lireRef(ref); if (!r) return;
      (IMG_CH[cle(r.b, r.ch)] = IMG_CH[cle(r.b, r.ch)] || []).push(im);
    });
  });
  function imgsLivre(b) { return IMAGES.filter(function (im) { return im.r && im.r.b === b; }); }
  function legende(im) { return esc(im.t) + ' — ' + esc(im.auteur || 'Gustave Doré') + (im.annee ? ', ' + im.annee : ''); }

  /* ================= chargement du texte ================= */
  var TEXTE = {}, ATTENTE = {};
  window.BIBLE_LOAD = function (n, arr) { TEXTE[n] = arr; if (ATTENTE[n]) { ATTENTE[n].ok(arr); } };
  function charger(b) {
    var n = b.n || b;
    if (TEXTE[n]) return Promise.resolve(TEXTE[n]);
    if (ATTENTE[n]) return ATTENTE[n].p;
    var a = {};
    a.p = new Promise(function (ok, ko) {
      a.ok = ok;
      var s = document.createElement('script');
      s.src = 'data/text/' + (n < 10 ? '0' : '') + n + '.js';
      s.onerror = function () { delete ATTENTE[n]; ko(new Error('texte')); };
      document.head.appendChild(s);
    });
    ATTENTE[n] = a;
    return a.p;
  }
  function versets(r) {
    return charger(r.b).then(function (t) {
      var ch = t[r.ch - 1] || [];
      var a = r.v1 || 1, z = r.v2 || (r.v1 ? r.v1 : ch.length);
      var out = [];
      for (var v = a; v <= z && v <= ch.length; v++) out.push([v, ch[v - 1]]);
      return out;
    });
  }

  /* ================= petits éléments d'interface ================= */
  var toastT;
  function toast(m, ms) {
    var t = $('#toast'); t.textContent = m; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, ms || 2600);
  }
  var modal = $('#modal'), modalBoite = $('.boite', modal), modalRetour = null;
  function ouvrirModal(html, init) {
    modalRetour = document.activeElement;
    modalBoite.innerHTML = html; modal.hidden = false;
    if (init) init(modalBoite);
    var f = $('textarea, input, button', modalBoite); if (f) f.focus();
  }
  function fermerModal() { modal.hidden = true; modalBoite.innerHTML = ''; if (modalRetour && modalRetour.focus) modalRetour.focus(); }
  modal.addEventListener('click', function (e) { if (e.target === modal || e.target.closest('[data-fermer]')) fermerModal(); });

  function copier(txt, msg) {
    function secours() {
      ouvrirModal('<h3>Copier le texte</h3><p class="sous">Sélectionnez le texte puis copiez-le (Ctrl+C ou appui long).</p><textarea readonly>' + esc(txt) + '</textarea><p><button class="btn" data-fermer>Fermer</button></p>',
        function (b) { var t = $('textarea', b); t.focus(); t.select(); });
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { toast(msg || 'Texte copié'); }, function () { if (!copierVieux(txt, msg)) secours(); });
        return;
      }
    } catch (e) {}
    if (!copierVieux(txt, msg)) secours();
  }
  /* sauvegarde de tout ce qui est propre à cet appareil (favoris, notes…), à coller sur un autre */
  function texteSauvegarde() {
    return JSON.stringify({ app: 'bible-en-famille', v: 1, lu: LU, favoris: FAV, surlignages: HL, notes: NOTES, reglages: R, plan: store.get('plan', null), quizRecord: store.get('quizRecord', 0) });
  }
  function copierVieux(txt, msg) {
    try {
      var t = document.createElement('textarea'); t.value = txt; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select(); var ok = document.execCommand('copy'); t.remove();
      if (ok) toast(msg || 'Texte copié'); return ok;
    } catch (e) { return false; }
  }

  function jourAnnee(d) { d = d || new Date(); var s = new Date(d.getFullYear(), 0, 0); return Math.floor((d - s) / 864e5); }

  /* ================= apparence ================= */
  function appliquerReglages() {
    var root = document.documentElement;
    if (R.mode === 'auto') root.removeAttribute('data-mode'); else root.setAttribute('data-mode', R.mode);
    if (R.anim3d === false) root.setAttribute('data-anim', 'non'); else root.removeAttribute('data-anim');
    root.style.setProperty('--taille', R.taille + 'px');
    couleurBarre();
  }
  /* animations 3D (Bible qui bouge et s'ouvre, page qui tourne) : réglage, et « réduire les animations » de l'appareil */
  function anime3d() {
    if (R.anim3d === false) return false;
    try { return !window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return true; }
  }
  function couleurBarre() {
    var m = $('meta[name="theme-color"]'); if (!m) return;
    var c = getComputedStyle(document.documentElement).getPropertyValue('--barre').trim();
    if (c) m.setAttribute('content', c);
  }
  try {
    var mqNuit = window.matchMedia('(prefers-color-scheme: dark)');
    if (mqNuit.addEventListener) mqNuit.addEventListener('change', couleurBarre); else if (mqNuit.addListener) mqNuit.addListener(couleurBarre);
  } catch (e) {}
  appliquerReglages();

  /* ================= nouveautés ================= */
  /* Le journal des mises à jour est dans js/nouveautes.js (la plus récente en premier).
     Après une mise à jour, ses changements s'affichent un par un dans une fenêtre. */
  var Nouveautes = (function () {
    var JOURNAL = Array.isArray(window.BIBLE_NOUVEAUTES) ? window.BIBLE_NOUVEAUTES : [];
    var auteur = (JOURNAL[0] && JOURNAL[0].auteur) || 'Mylan';
    var derniere = JOURNAL.length ? JOURNAL[0].id : 0;
    var ua = navigator.userAgent || '';
    var surIos = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    var surAndroid = /Android/.test(ua);
    /* touché « Nouvelle mise à jour » juste avant le rechargement : on montre les nouveautés au démarrage */
    var apresMaj = !!store.get('majOuvrir', false);
    if (apresMaj) store.set('majOuvrir', false);
    function dateFr(iso) {
      var p = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso || '');
      return p ? new Date(+p[1], +p[2] - 1, +p[3]).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    }
    function vu() { store.set('nouveautesVues', derniere); }
    function montrer(nouvelles) {
      var vues = store.get('nouveautesVues', 0);
      var liste = nouvelles ? JOURNAL.filter(function (e) { return e.id > vues; }) : JOURNAL.slice();
      if (!liste.length) liste = [{ auteur: auteur, changements: ['Petites améliorations et corrections.'] }];
      vu();
      var n = 0, corps = '';
      liste.forEach(function (e) {
        corps += '<p class="nv-qui">' + (e.date ? 'Le ' + esc(dateFr(e.date)) + ', par ' : 'Par ') + esc(e.auteur || auteur) + '</p><ul class="nv-liste">' +
          e.changements.map(function (c) {
            var t = typeof c === 'string' ? { texte: c } : c;
            var note = t.note || (surIos && t.ios) || (surAndroid && t.android) || '';
            var attente = nouvelles ? ' style="animation-delay:' + (0.4 + 0.65 * n) + 's"' : '';
            n++;
            return '<li' + attente + '>' + ic('coche').replace('class="i"', 'class="i nv-coche"') + '<span>' + esc(t.texte) +
              (t.lien ? ' <a href="' + esc(t.lien) + '">Voir</a>' : '') + (note ? '<small>' + esc(note) + '</small>' : '') + '</span></li>';
          }).join('') + '</ul>';
      });
      var titreNv = nouvelles ? (liste.length > 1 ? 'Nouvelles mises à jour' : 'Nouvelle mise à jour') : 'Toutes les nouveautés';
      var sousNv = nouvelles ? (liste.length > 1 ? 'faites par ' : 'faite par ') + esc(liste[0].auteur || auteur) + (liste[0].date ? ', le ' + esc(dateFr(liste[0].date)) : '') : 'Les mises à jour de l’application, la plus récente en premier.';
      ouvrirModal('<div class="nouveautes' + (nouvelles ? ' nv-anim' : '') + '"><div class="nv-tete"><img class="nv-icone" src="img/icone.svg" alt="">' +
        '<div><h3>' + titreNv + '</h3><p class="sous">' + sousNv + '</p></div>' +
        '<button class="ib nv-x" type="button" data-fermer aria-label="Fermer">' + ic('x') + '</button></div>' +
        (nouvelles ? '<div class="nv-barre" aria-hidden="true"><i style="animation-duration:' + (0.4 + 0.65 * n) + 's"></i></div>' : '') +
        corps + '<p class="act"><button class="btn p" type="button" data-fermer>Fermer</button></p></div>');
      /* on lit depuis le haut : la fenêtre elle-même prend le focus, pas la croix de fermeture */
      modalBoite.setAttribute('tabindex', '-1');
      try { modalBoite.focus({ preventScroll: true }); } catch (e) { modalBoite.focus(); }
      modalBoite.scrollTop = 0;
    }
    function demarrer() { if (apresMaj) setTimeout(function () { montrer(true); }, 350); }
    var dateVersion = JOURNAL.length ? dateFr(JOURNAL[0].date) : '';
    return { auteur: auteur, montrer: montrer, vu: vu, demarrer: demarrer, apresMaj: apresMaj, numero: derniere, dateVersion: dateVersion };
  })();

  /* ================= sons ================= */
  var Son = (function () {
    var a = new Audio(), b = new Audio(), fx = new Audio();
    [a, b].forEach(function (el) { el.loop = true; el.preload = 'auto'; });
    var actif = a, nom = null, voulu = null, duck = 1, fades = [], debloque = false, enFond = false, reprendre = false;
    function fondu(el, vers, ms, fin) {
      var de = el.volume, t0 = performance.now();
      var id = setInterval(function () {
        var k = Math.min(1, (performance.now() - t0) / ms);
        try { el.volume = Math.max(0, Math.min(1, de + (vers - de) * k)); } catch (e) {}
        if (k >= 1) { clearInterval(id); if (fin) fin(); }
      }, 50);
      fades.push(id);
    }
    function cible() { return R.volume * duck; }
    function jouer(n) {
      voulu = n;
      if (enFond) { reprendre = !!(R.sons && n); return; }
      if (!R.sons || !n) { couper(); return; }
      if (n === nom && !actif.paused) { fondu(actif, cible(), 600); return; }
      var ancien = actif, nouveau = actif === a ? b : a;
      nom = n;
      nouveau.src = 'audio/' + n + '.mp3'; nouveau.volume = 0; nouveau.muted = false;
      try { nouveau.currentTime = 0; } catch (e) {}
      var p = nouveau.play();
      if (p && p.catch) p.catch(function () { nom = null; maj(); });
      fondu(nouveau, cible(), 1600);
      if (!ancien.paused) fondu(ancien, 0, 1400, function () { ancien.pause(); });
      actif = nouveau; maj();
    }
    function couper(tout) {
      /* tout : l'utilisateur coupe le son, on arrête aussi l'effet en cours (shofar…) */
      (tout ? [a, b, fx] : [a, b]).forEach(function (el) { if (!el.paused) fondu(el, 0, 700, function () { el.pause(); }); });
      nom = null; maj();
    }
    function effet(n, vol) {
      if (!R.effets || enFond) return;
      try { fx.pause(); fx.src = 'audio/' + n + '.mp3'; fx.volume = vol || 0.6; var p = fx.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
    }
    /* iPhone et iPad : la page ne peut pas régler le volume d'un son (il reste au maximum) */
    var volumeLibre = (function () { try { var t = new Audio(); t.volume = 0.5; return Math.abs(t.volume - 0.5) < 0.01; } catch (e) { return true; } })();
    function setDuck(d) {
      duck = d;
      /* sans réglage du volume, l'ambiance se tait pendant la lecture à voix haute puis reprend */
      if (!volumeLibre) { arrierePlan(d < 1 || document.hidden); return; }
      if (nom && !actif.paused) fondu(actif, cible(), 500);
    }
    function volume() { if (nom && !actif.paused) actif.volume = cible(); }
    function maj() {
      var btn = $('#btn-son'), on = !!(R.sons && nom);
      btn.setAttribute('aria-pressed', R.sons ? 'true' : 'false');
      btn.innerHTML = ic(R.sons ? 'son' : 'muet') + '<span class="son-nom">' + (R.sons ? (nom ? esc(SONS[nom]) : 'Sons activés') : 'Sons coupés') + '</span>';
      $$('[data-son-etat]').forEach(function (e) {
        e.textContent = on ? 'Ambiance : ' + SONS[nom] + ' (toucher pour couper)' : (R.sons ? 'Sons d\'ambiance activés' : (voulu ? 'Écouter l\'ambiance : ' + SONS[voulu] : 'Activer les sons d\'ambiance'));
        var b = e.closest('[data-son-bascule]'); if (b) b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    function debloquer() {
      if (debloque) return; debloque = true;
      /* sur téléphone, le son doit démarrer pendant un geste : on « réveille » les trois lecteurs */
      [a, b, fx].forEach(function (el) {
        if (!el.paused) return;
        if (!el.getAttribute('src')) el.src = 'audio/page.mp3';
        el.muted = true;
        var fin = function () { if (!(el === actif && nom)) el.pause(); el.muted = false; };
        try { var p = el.play(); if (p && p.then) p.then(fin, function () { el.muted = false; }); else fin(); } catch (e) { el.muted = false; }
      });
      if (R.sons && voulu && !nom) jouer(voulu);
    }
    ['pointerdown', 'keydown', 'touchend'].forEach(function (ev) { document.addEventListener(ev, debloquer, { once: true, capture: true }); });
    /* appli en arrière-plan (téléphone verrouillé, autre onglet, autre appli) : l'ambiance se tait, puis reprend au retour */
    function arrierePlan(fond) {
      fond = !!fond;
      if (fond === enFond) return;
      enFond = fond;
      if (fond) {
        reprendre = !!(R.sons && nom);
        fades.forEach(clearInterval); fades = [];
        [a, b, fx].forEach(function (el) { if (!el.paused) el.pause(); });
        nom = null;
      } else if (reprendre) {
        reprendre = false;
        if (R.sons && voulu) jouer(voulu);
      }
    }
    document.addEventListener('visibilitychange', function () { arrierePlan(document.hidden || (!volumeLibre && duck < 1)); });
    return { jouer: jouer, couper: couper, effet: effet, setDuck: setDuck, volume: volume, volumeLibre: volumeLibre, maj: maj, arrierePlan: arrierePlan, voulu: function () { return voulu; } };
  })();
  /* appelé par la version Android quand l'appli passe en arrière-plan ou revient */
  window.__bibleArrierePlan = Son.arrierePlan;

  function sonPour(b, ch) {
    var k = cle(b, ch);
    if (AMBIANCE_CHAPITRE[k]) return AMBIANCE_CHAPITRE[k];
    var l = AMBIANCE_LIVRE[b.slug], s = null;
    if (l) l.forEach(function (p) { if (p[0] <= ch) s = p[1]; });
    return s || AMBIANCE_CAT[b.cat] || null;
  }
  function basculerSon() {
    R.sons = !R.sons; sauverR();
    if (R.sons) { Son.jouer(Son.voulu() || 'vent'); toast('Sons d\'ambiance activés'); } else { Son.couper(true); toast('Sons coupés'); }
    Son.maj();
  }
  $('#btn-son').addEventListener('click', basculerSon);
  document.addEventListener('click', function (e) { if (e.target.closest('[data-son-bascule]')) basculerSon(); });
  Son.maj();

  /* petite musique du quiz (synthétisée) */
  var AC = null;
  function carillon(bon) {
    if (!R.effets) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      var notes = bon ? [659.25, 830.61, 987.77] : [329.63, 277.18];
      notes.forEach(function (f, i) {
        var o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i * 0.12;
        o.type = bon ? 'triangle' : 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + (bon ? 0.9 : 0.5));
        o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + 1);
      });
    } catch (e) {}
  }

  /* ================= voix (lecture à voix haute) ================= */
  /* La voix est celle de l'appareil. Pour qu'elle sonne le plus humain possible :
     - on prend d'office la plus belle voix française présente (voix « Premium » ou « Améliorée »
       de l'iPhone et du Mac, voix « Natural » d'Edge, voix Google…), jamais les voix fantaisie
       (Grandma, Rocko…) ; si une voix en ligne tombe en panne, on passe à la suivante ;
     - le texte est lu phrase par phrase, un peu plus lentement, avec un silence après le titre
       et entre les versets, comme quelqu'un qui lit à voix haute ;
     - crochets, guillemets et tirets ne sont pas prononcés. */
  var Voix = (function () {
    var ok = 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
    var liste = [], file = [], idx = 0, etat = 'arret', infos = null, gen = 0, attente = null, courant = null, enPanne = {};
    var FANTAISIE = /eloquence|\b(eddy|flo|grandma|grandpa|grand-m[eè]re|grand-p[eè]re|jacques|reed|rocko|sandy|shelley)\b/i;
    var PAUSE_TITRE = 650, PAUSE_VERSET = 260, MAX = 200;
    function charger() { if (!ok) return; liste = speechSynthesis.getVoices().filter(function (v) { return /^fr/i.test(v.lang); }); }
    if (ok) { charger(); try { speechSynthesis.addEventListener('voiceschanged', charger); } catch (e) { speechSynthesis.onvoiceschanged = charger; } }
    /* note de qualité d'une voix (plus c'est haut, plus elle est naturelle) */
    function note(v) {
      var n = (v.name || '') + ' ' + (v.voiceURI || ''), s = 0;
      if (FANTAISIE.test(n)) return -100;
      s += /^fr[-_]fr/i.test(v.lang) ? 30 : /^fr[-_](be|ch)/i.test(v.lang) ? 18 : /^fr[-_]ca/i.test(v.lang) ? 12 : 8;
      if (/premium/i.test(n)) s += 60; else if (/enhanced|am[ée]lior/i.test(n)) s += 45;
      if (/natural|naturel|neural|wavenet|studio/i.test(n)) s += 55;
      if (/google/i.test(n)) s += 32;
      if (/-network/i.test(n)) s += 25; else if (/-local/i.test(n)) s += 10;
      if (/compact/i.test(n)) s -= 12;
      if (v['default']) s += 4;
      return s;
    }
    function qualite(v) {
      var n = (v.name || '') + ' ' + (v.voiceURI || '');
      if (FANTAISIE.test(n)) return 'voix fantaisie';
      if (/premium|natural|naturel|neural|wavenet|studio/i.test(n)) return 'très naturelle';
      if (/enhanced|am[ée]lior/i.test(n)) return 'améliorée';
      if (/google|-network/i.test(n)) return 'naturelle, en ligne';
      if (/compact/i.test(n)) return 'simple';
      return '';
    }
    function classees() { if (!liste.length) charger(); return liste.slice().sort(function (a, b) { return note(b) - note(a); }); }
    function meilleure() { return classees().filter(function (v) { return !enPanne[v.name]; })[0] || null; }
    function voixChoisie() {
      var l = classees().filter(function (v) { return !enPanne[v.name]; });
      return l.filter(function (v) { return v.name === R.voix; })[0] || l[0] || null;
    }
    /* ce qui est prononcé : sans crochets ni guillemets ; tirets et parenthèses deviennent des pauses */
    function pourDire(t) {
      return String(t).replace(/[\[\]“”«»"]/g, '').replace(/\s*[—–]\s*/g, ', ').replace(/\s*\(\s*/g, ', ').replace(/\s*\)\s*/g, ', ')
        .replace(/([.!?…;:,])(\s*,)+/g, '$1').replace(/\s*,\s*([.!?…;:])/g, '$1').replace(/^[\s,]+|[\s,]+$/g, '').replace(/\s{2,}/g, ' ');
    }
    function morceaux(t, re) {
      var out = [], d = 0, m; re.lastIndex = 0;
      while ((m = re.exec(t))) { out.push(t.slice(d, m.index + m[0].length).trim()); d = m.index + m[0].length; }
      out.push(t.slice(d).trim());
      return out.filter(function (x) { return x; });
    }
    function regrouper(l, max) {
      var out = [], cur = '';
      l.forEach(function (x) { if (cur && (cur + ' ' + x).length > max) { out.push(cur); cur = x; } else cur = cur ? cur + ' ' + x : x; });
      if (cur) out.push(cur);
      return out;
    }
    /* une phrase à la fois : l'intonation est plus juste, et Chrome ne coupe plus les longs versets.
       Une phrase très courte (« Ô Éternel ! ») reste collée à la suivante. */
    function phrases(t) {
      t = pourDire(t); if (!t) return [];
      var out = [], ph = [];
      morceaux(t, /[.!?…]+\s+(?=[A-ZÀ-ÖØ-ÞŒ])/g).forEach(function (x) { var d = ph.length - 1; if (d >= 0 && ph[d].length < 24) ph[d] += ' ' + x; else ph.push(x); });
      ph.forEach(function (p) {
        if (p.length <= MAX) { out.push(p); return; }
        regrouper(morceaux(p, /[;:]\s+/g), MAX).forEach(function (q) { out = out.concat(q.length <= MAX ? [q] : regrouper(morceaux(q, /,\s+/g), MAX)); });
      });
      return out;
    }
    /* items : [{v, texte}] (v = 0 pour un titre) ; opts : {titre, surVerset(v), fin()} */
    function lire(items, opts) {
      if (!ok) { toast('La lecture à voix haute n\'est pas disponible sur cet appareil'); return; }
      arreter(true);
      file = [];
      items.forEach(function (it) {
        var ph = phrases(it.texte);
        ph.forEach(function (t, i) { file.push({ v: it.v, texte: t, debut: i === 0, pause: i === ph.length - 1 ? (it.v ? PAUSE_VERSET : PAUSE_TITRE) : 0 }); });
      });
      idx = 0; infos = opts || {}; etat = 'lecture'; gen++;
      Son.setDuck(0.35); suivant(gen); afficher();
    }
    function suivant(g) {
      if (g !== gen) return;
      if (idx >= file.length) {
        etat = 'arret'; courant = null; Son.setDuck(1); afficher(); $$('.v.lit').forEach(function (e) { e.classList.remove('lit'); });
        if (infos.fin) infos.fin(); return;
      }
      var it = file[idx];
      var u = new SpeechSynthesisUtterance(it.texte);
      var vx = voixChoisie(); if (vx) u.voice = vx;
      u.lang = vx ? vx.lang : 'fr-FR'; u.rate = R.vitesse; u.pitch = 1;
      u.onstart = function () { if (g !== gen) return; if (it.debut && infos.surVerset) infos.surVerset(it.v); afficher(); };
      u.onend = function () {
        if (g !== gen || etat !== 'lecture') return;
        idx++;
        if (it.pause && idx < file.length) attente = setTimeout(function () { attente = null; suivant(g); }, it.pause);
        else suivant(g);
      };
      u.onerror = function (e) {
        if (g !== gen) return;
        var err = (e && e.error) || '';
        if (err === 'interrupted' || err === 'canceled') return;
        /* voix en ligne sans internet, voix supprimée… : on réessaie la même phrase avec la voix suivante */
        if (vx && !enPanne[vx.name] && /network|unavailable|synthesis-failed/.test(err)) {
          enPanne[vx.name] = true;
          var autre = voixChoisie();
          if (autre && autre !== vx) { suivant(g); return; }
        }
        idx++; suivant(g);
      };
      courant = u;   /* garder une référence : sinon Chrome peut oublier la phrase et ne jamais dire qu'elle est finie */
      speechSynthesis.speak(u);
    }
    function pause() {
      if (etat === 'lecture') { clearTimeout(attente); attente = null; speechSynthesis.cancel(); etat = 'pause'; gen++; }
      else if (etat === 'pause') { etat = 'lecture'; gen++; suivant(gen); }
      afficher();
    }
    function arreter(silence) {
      gen++; clearTimeout(attente); attente = null; courant = null;
      if (ok) speechSynthesis.cancel(); etat = 'arret'; Son.setDuck(1);
      $$('.v.lit').forEach(function (e) { e.classList.remove('lit'); });
      if (!silence) afficher();
    }
    function afficher() {
      var p = $('#player');
      if (etat === 'arret') { p.hidden = true; document.body.classList.remove('avec-player'); return; }
      var it = file[idx];
      p.hidden = false; document.body.classList.add('avec-player');
      p.innerHTML = '<div class="info"><b>' + esc(infos.titre || 'Lecture') + '</b>' + (it && it.v ? 'Verset ' + it.v : '') + '</div>' +
        '<button class="ib" data-voix="pause" aria-label="' + (etat === 'pause' ? 'Reprendre' : 'Pause') + '">' + ic(etat === 'pause' ? 'play' : 'pause') + '</button>' +
        '<button class="ib" data-voix="stop" aria-label="Arrêter">' + ic('stop') + '</button>';
    }
    $('#player').addEventListener('click', function (e) {
      var b = e.target.closest('[data-voix]'); if (!b) return;
      if (b.dataset.voix === 'pause') pause(); else arreter();
    });
    /* version Android : pas de voix française sur le téléphone → on arrête proprement et on explique */
    document.addEventListener('voix-indisponible', function () {
      arreter();
      toast('Aucune voix française sur ce téléphone : cherchez « Synthèse vocale » dans ses paramètres.', 7000);
    });
    return { ok: ok, lire: lire, arreter: arreter, pause: pause, etat: function () { return etat; },
      voix: function () { return classees().filter(function (v) { return note(v) > -50 || v.name === R.voix; }); },
      meilleure: meilleure, qualite: qualite, phrases: phrases };
  })();

  /* ================= application installable (site internet) ================= */
  /* Ouverte depuis le site, La Bible s'installe comme une application (icône, plein écran)
     et se copie sur l'appareil pour marcher sans internet (voir sw.js). La version fichier
     (PC), l'APK Android et l'aperçu Claude n'utilisent rien de tout cela. */
  var Appli = (function () {
    var SITE = 'https://snow-dev-exe.github.io/claude/';
    var web = /^https?:$/.test(location.protocol) && window.top === window;
    var apk = !!window.AndroidBible;
    var fichier = location.protocol === 'file:';
    function mm(q) { try { return !!(window.matchMedia && window.matchMedia(q).matches); } catch (e) { return false; } }
    var installee = navigator.standalone === true || mm('(display-mode: standalone)') || mm('(display-mode: fullscreen)') || mm('(display-mode: minimal-ui)');
    var ua = navigator.userAgent || '';
    var ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    var ios = ipad || /iPhone|iPod/.test(ua);
    var android = /Android/.test(ua);
    /* navigateurs intégrés aux applications (Snapchat, Instagram, Facebook, Discord, TikTok…) : on ne peut pas y installer */
    var HOTES = [[/Snapchat/, 'Snapchat'], [/Instagram/, 'Instagram'], [/MessengerForiOS|FB_IAB\/MESSENGER|FBAN\/Messenger/, 'Messenger'],
      [/FBAN|FBAV|FB_IAB|FBIOS/, 'Facebook'], [/Discord/, 'Discord'], [/TikTok|musical_ly|BytedanceWebview/, 'TikTok'],
      [/WhatsApp/, 'WhatsApp'], [/LinkedInApp/, 'LinkedIn'], [/Pinterest/, 'Pinterest'], [/MicroMessenger/, 'WeChat'],
      [/Line\//, 'LINE'], [/Telegram/, 'Telegram'], [/GSA\//, 'l’application Google']];
    var hote = '';
    HOTES.some(function (x) { if (x[0].test(ua)) { hote = x[1]; return true; } return false; });
    var integre = !!hote || /; wv\)/.test(ua);
    /* sur iPhone et iPad : Safari, ou un autre navigateur (qui passe lui aussi par « Partager ») */
    var navIos = !ios ? '' : /CriOS/.test(ua) ? 'Chrome' : /EdgiOS/.test(ua) ? 'Edge' : /FxiOS/.test(ua) ? 'Firefox' : /OPiOS|OPT\//.test(ua) ? 'Opera' : 'Safari';
    var firefoxPC = /Firefox\//.test(ua) && !android && !ios;
    var swOk = web && 'serviceWorker' in navigator;
    var adresse = web ? location.href.replace(/[?#].*$/, '').replace(/index\.html$/, '') : SITE;
    var invite = null, copie = null;
    var PARTAGE = '<svg class="i en-ligne" aria-hidden="true"><use href="#i-partager"/></svg>';
    var AJOUT = '<svg class="i en-ligne" aria-hidden="true"><use href="#i-ajouter"/></svg>';
    var TROIS = '<span class="touche" aria-label="trois points">⋯</span>';
    var INTER = '<span class="inter-ios" aria-hidden="true"></span>';

    function libelle() { return installee || apk ? 'Partager l’application' : 'Installer l’application'; }
    var nav = $('#nav-appli span'); if (nav) nav.textContent = libelle();

    function versSW(type) {
      if (!swOk) return;
      navigator.serviceWorker.ready.then(function (reg) { if (reg.active) reg.active.postMessage({ type: type }); });
    }
    function toutCopier() { store.set('horsLigne', true); versSW('tout'); }
    if (web) {
      var lien = document.createElement('link'); lien.rel = 'manifest'; lien.href = 'manifest.webmanifest';
      document.head.appendChild(lien);
      window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); invite = e; maj('invite'); });
      window.addEventListener('appinstalled', function () {
        invite = null; maj('invite');
        toast('La Bible est installée : elle se trouve maintenant avec vos applications.', 6000);
        toutCopier();
      });
    }
    /* ---- mises à jour ----
       Dès qu'une nouvelle version est publiée, le bouton « Nouvelle mise à jour faite par … » apparaît :
       à l'ouverture, au retour dans l'application, ou au plus tard 5 minutes après. En le touchant,
       la nouvelle version se charge et ses nouveautés s'affichent une à une (voir js/nouveautes.js). */
    var dejaLa = swOk && !!navigator.serviceWorker.controller;   /* l'application était déjà là à l'ouverture */
    var versionVue = false, versionIci = '', demande = false, recharge = false;
    function recharger() { if (recharge) return; recharge = true; store.set('majOuvrir', true); location.reload(); }
    /* etat : « pret » (la nouvelle version est arrivée et vérifiée : il reste à recharger la page),
       « montrer » (la page est déjà la nouvelle version : il reste à montrer ce qui a changé).
       Le bouton n'apparaît qu'une fois la nouvelle version complète sur l'appareil. */
    function boutonMaj(etat) {
      if (etat === 'pret' && demande) { recharger(); return; }   /* demandée dans les réglages : on y va */
      var b = $('#maj-appli');
      if (!b) {
        b = document.createElement('button');
        b.type = 'button'; b.id = 'maj-appli'; b.className = 'maj-appli';
        b.setAttribute('aria-label', 'Nouvelle mise à jour faite par ' + Nouveautes.auteur);
        b.innerHTML = '<img class="maj-icone" src="img/icone.svg" alt=""><span class="maj-txt"><b>Nouvelle mise à jour</b><small>faite par ' + esc(Nouveautes.auteur) + '</small></span>';
        b.onclick = appuyer;
        document.body.appendChild(b);
      }
      b.setAttribute('data-etat', etat);
    }
    function appuyer() {
      var b = $('#maj-appli'); if (!b) return;
      if (b.getAttribute('data-etat') === 'montrer') {
        b.parentNode.removeChild(b);
        if (versionIci) store.set('version', versionIci);
        Nouveautes.montrer(true);
      } else recharger();
    }
    /* la nouvelle version n'a pas pu arriver en entier : l'ancienne reste en service, on réessaiera */
    function abandon() {
      if (demande) toast('La mise à jour n’a pas pu se télécharger complètement. Réessayez dans quelques minutes.', 6000);
      demande = false;
    }
    /* bouton des réglages : chercher tout de suite une nouvelle version */
    function verifier(bouton) {
      if (!swOk) return;
      if ($('#maj-appli')) { appuyer(); return; }
      if (navigator.onLine === false) { toast('Pas d’Internet : connectez-vous pour vérifier les mises à jour.', 5000); return; }
      if (bouton) bouton.disabled = true;
      navigator.serviceWorker.getRegistration().then(function (reg) {
        if (!reg) throw new Error('aucune');
        return reg.update().then(function () { return reg; });
      }).then(function (reg) {
        if (bouton) bouton.disabled = false;
        if ($('#maj-appli')) { appuyer(); return; }
        var w = reg.installing || reg.waiting;
        if (w && w.state !== 'redundant') {
          demande = true;
          toast('Nouvelle version trouvée : téléchargement…', 8000);
        } else toast('Vous avez déjà la dernière version.', 4000);
      }, function () {
        if (bouton) bouton.disabled = false;
        toast('Impossible de vérifier pour le moment. Réessayez plus tard.', 5000);
      });
    }
    if (swOk) {
      navigator.serviceWorker.addEventListener('message', function (e) {
        var d = e.data || {};
        if (d.type !== 'hors-ligne') return;
        if (d.version && !versionVue) {
          versionVue = true; versionIci = d.version;
          if (store.get('versionRecue', '') !== d.version) { store.set('versionRecue', d.version); store.set('versionDate', Date.now()); }
          var av = store.get('version', '');
          if (!av && !dejaLa) { store.set('version', d.version); Nouveautes.vu(); }   /* toute première installation */
          else if (Nouveautes.apresMaj) store.set('version', d.version);           /* nouveautés déjà montrées */
          else if (av !== d.version && !$('#maj-appli')) boutonMaj('montrer');     /* nouvelle version pas encore vue */
        }
        copie = d; maj('copie');
        if (d.fini && d.fait === d.total && !store.get('horsLigneAnnonce', false)) {
          store.set('horsLigneAnnonce', true);
          toast('Toute la Bible est maintenant disponible sans internet.', 5000);
        }
      });
      var surveiller = function (reg) {
        var dernier = Date.now();
        var voir = function () {
          if (navigator.onLine === false) return;
          dernier = Date.now();
          try { var u = reg.update(); if (u && u.catch) u.catch(function () {}); } catch (e) {}
        };
        document.addEventListener('visibilitychange', function () { if (!document.hidden && Date.now() - dernier > 60000) voir(); });
        window.addEventListener('online', voir);
        setInterval(function () { if (!document.hidden) voir(); }, 5 * 60000);
        /* une nouvelle version se télécharge : si elle échoue (fichiers pas encore à jour sur le réseau),
           l'ancienne reste en service et l'appli réessaiera à la prochaine vérification */
        var suivre = function (w) {
          if (!w || !navigator.serviceWorker.controller) return;   /* toute première installation : rien à annoncer */
          w.addEventListener('statechange', function () { if (w.state === 'redundant') abandon(); });
        };
        reg.addEventListener('updatefound', function () { suivre(reg.installing); });
        if (reg.installing) suivre(reg.installing);
      };
      var avaitVersion = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (!avaitVersion) { avaitVersion = true; return; }   /* toute première installation : rien à recharger */
        boutonMaj('pret');
      });
      var inscrire = function () {
        navigator.serviceWorker.register('sw.js').then(function (reg) {
          surveiller(reg);
          if (installee || store.get('horsLigne', false)) {
            versSW('tout');
            try { var pp = navigator.storage && navigator.storage.persist && navigator.storage.persist(); if (pp && pp.catch) pp.catch(function () {}); } catch (e) {}
          } else versSW('etat');
        }, function () { copie = { indispo: true }; maj('copie'); });
      };
      if (document.readyState === 'complete') inscrire(); else window.addEventListener('load', inscrire);
    }

    function installer() {
      if (!invite) return;
      var e = invite; invite = null;
      try { e.prompt(); } catch (x) {}
      maj('invite');
    }
    function partager() {
      var d = { title: 'La Bible en famille', text: 'La Bible en famille : toute la Bible illustrée, à installer sur votre téléphone.', url: adresse };
      try {
        navigator.share(d).catch(function (err) { if (!err || err.name !== 'AbortError') copier(adresse, 'Lien copié'); });
      } catch (e) { copier(adresse, 'Lien copié'); }
    }

    /* textes selon l'appareil */
    function dans() { return hote ? 'dans ' + hote : 'à l’intérieur d’une autre application'; }
    function conseil() {
      if (integre) return ios
        ? 'Cette page est ouverte ' + dans() + '. Pour installer La Bible, ouvrez-la d’abord dans Safari.'
        : 'Cette page est ouverte ' + dans() + '. Pour installer La Bible, ouvrez-la d’abord dans Chrome : menu ⋮ en haut à droite, puis « Ouvrir dans Chrome » ou « Ouvrir dans le navigateur ».';
      if (ios) return 'Ajoutez-la à l’écran d’accueil : une vraie icône, avec vos autres applications, qui s’ouvre en plein écran.';
      if (android) return 'Touchez le menu ⋮ du navigateur, puis « Installer l’application » ou « Ajouter à l’écran d’accueil ».';
      if (firefoxPC) return 'Firefox ne sait pas installer d’application : ouvrez cette page dans Chrome ou Edge.';
      if (/Safari\//.test(ua) && !/Chrome|Chromium|Edg\//.test(ua)) return 'Dans Safari, ouvrez le menu Fichier puis choisissez « Ajouter au Dock ».';
      return 'Cliquez sur l’icône d’installation au bout de la barre d’adresse, ou dans le menu ⋮ sur « Installer La Bible en famille ».';
    }
    function etapesIos() {
      if (integre) return '<p>Cette page est ouverte ' + dans() + ' : d’ici, on ne peut pas installer d’application. Il faut d’abord l’ouvrir dans <b>Safari</b>.</p>' +
        '<ol class="etapes"><li>Touchez <b>Ouvrir dans Safari</b> ci-dessous.</li>' +
        '<li>Si rien ne se passe : touchez le menu ' + TROIS + ' (en haut ou en bas de l’écran), puis « Ouvrir dans Safari » ou « Ouvrir dans le navigateur ».</li>' +
        '<li>Sinon : touchez <b>Copier le lien</b>, ouvrez l’application <b>Safari</b>, collez le lien dans la barre d’adresse et validez.</li>' +
        '<li>Dans Safari, la page vous montrera la suite.</li></ol>' +
        '<p class="act">' + boutonsIntegre() + '</p>';
      if (navIos === 'Firefox') return '<p>Avec Firefox, l’icône s’affiche mal sur l’écran d’accueil. Ouvrez plutôt ce lien dans <b>Safari</b>, puis suivez les étapes qui s’afficheront.</p>' +
        '<p class="act">' + boutonsIntegre() + '</p>';
      var fin = '<li>L’icône <b>La Bible</b> apparaît sur l’écran d’accueil, avec vos autres applications. Ouvrez-la toujours depuis cette icône : elle s’ouvre en plein écran et marche aussi sans internet.</li></ol>';
      var ajout = '<li>Touchez ' + AJOUT + ' <b>Sur l’écran d’accueil</b>.<small>Il est plus bas dans la liste : faites-la glisser vers le haut si besoin.</small></li>' +
        '<li>Laissez l’interrupteur <b>Ouvrir comme app web</b> allumé ' + INTER + ', puis touchez <b>Ajouter</b>.</li>';
      if (navIos !== 'Safari') return '<ol class="etapes">' +
        '<li>Touchez ' + PARTAGE + ' <b>Partager</b>, dans la barre d’adresse (ou dans le menu ' + TROIS + ').</li>' + ajout + fin;
      return '<ol class="etapes">' +
        (ipad ? '<li>Touchez ' + PARTAGE + ' <b>Partager</b>, en haut à droite de l’écran (ou ' + TROIS + ' puis « Partager »).</li>'
          : '<li>Touchez ' + TROIS + ' en bas à droite de l’écran, puis ' + PARTAGE + ' <b>Partager</b>.<small>Sur les iPhone plus anciens, le bouton ' + PARTAGE + ' est directement en bas de l’écran.</small></li>') +
        ajout + fin +
        '<p class="sous">« Sur l’écran d’accueil » n’apparaît pas ? La page est sans doute ouverte dans une autre application (Snapchat, Discord…). Ouvrez-la dans Safari : bouton ci-dessous, ou copiez le lien et collez-le dans Safari.</p>' +
        '<p class="act">' + boutonsIntegre() + '</p>';
    }
    function guide() {
      ouvrirModal('<div class="guide-ios"><h3>Installer La Bible sur ' + (ipad ? 'l’iPad' : 'l’iPhone') + '</h3>' + etapesIos() +
        '<p class="act fermer-guide"><button class="btn" type="button" data-fermer>Fermer</button></p></div>');
    }
    function boutonsIntegre() {
      var h = '';
      if (android) h = '<a class="btn p" href="' + esc('intent://' + adresse.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;end') + '">' + ic('ouvrir') + 'Ouvrir dans Chrome</a>';
      else if (ios) h = '<a class="btn p" href="' + esc('x-safari-' + adresse) + '">' + ic('ouvrir') + 'Ouvrir dans Safari</a>';
      return h + '<button class="btn" type="button" data-appli="copier">' + ic('copier') + 'Copier le lien</button>';
    }

    /* carte de la page d'accueil */
    function carte() {
      if (!web || installee || firefoxPC || store.get('carteAppli', true) === false) return '';
      var texte, boutons;
      if (invite) {
        texte = 'Une icône sur l’écran d’accueil, l’ouverture en plein écran, et la lecture même sans internet.';
        boutons = '<button class="btn p" type="button" data-appli="installer">' + ic('telecharger') + 'Installer</button>';
      } else if (integre) {
        texte = ios ? 'Pour l’installer, ouvrez d’abord cette page dans Safari' + (hote ? ' (vous êtes ' + dans() + ')' : '') + '.'
          : 'Pour l’installer, ouvrez d’abord cette page dans Chrome (menu ⋮ › « Ouvrir dans Chrome »).';
        boutons = ios ? '<a class="btn p" href="' + esc('x-safari-' + adresse) + '">' + ic('ouvrir') + 'Ouvrir dans Safari</a><button class="btn" type="button" data-appli="guide">Comment faire ?</button>'
          : boutonsIntegre();
      } else if (ios) {
        texte = conseil();
        boutons = '<button class="btn p" type="button" data-appli="guide">' + ic('telecharger') + 'Installer</button>';
      } else { texte = conseil(); boutons = '<a class="btn" href="#installer">Comment faire ?</a>'; }
      return '<div class="carte appli" id="carte-appli"><img class="icone-appli" src="img/icone.svg" alt="">' +
        '<div class="t"><b>Installer l’application</b><span class="sous">' + texte + '</span></div>' +
        '<div class="act">' + boutons + '</div>' +
        '<button class="ib masquer" type="button" data-appli="masquer" aria-label="Masquer">' + ic('x') + '</button></div>';
    }

    /* page « Installer l'application » */
    function blocIci() {
      if (apk) return '<p class="ok-appli">' + ic('coche') + 'Vous utilisez déjà l’application Android : rien d’autre à installer.</p>';
      if (!web) return '<p>' + (fichier ? 'Cette copie de La Bible s’ouvre depuis un fichier. ' : '') + 'Pour installer La Bible sur un téléphone ou une tablette, ouvrez le lien ci-dessous dans Chrome (Android) ou dans Safari (iPhone), puis suivez les étapes.</p>';
      if (installee) return '<p class="ok-appli">' + ic('coche') + 'L’application est installée sur cet appareil.</p>';
      if (invite) return '<p>Une icône sur l’écran d’accueil, l’ouverture en plein écran, et la lecture même sans internet.</p><p class="act"><button class="btn p" type="button" data-appli="installer">' + ic('telecharger') + 'Installer La Bible</button></p>';
      if (ios) return etapesIos();
      if (integre) return '<p>' + conseil() + '</p><p class="act">' + boutonsIntegre() + '</p>';
      return '<p>' + conseil() + '</p>';
    }
    function blocCopie() {
      if (apk) return '<p class="sous">L’application Android contient déjà tout : elle fonctionne sans internet.</p>';
      if (!web) return '<p class="sous">' + (fichier ? 'Cette copie est enregistrée sur l’appareil : elle fonctionne déjà sans internet.' : 'Pour lire sans internet, installez l’application depuis le lien ci-dessus.') + '</p>';
      if (!swOk || (copie && copie.indispo)) return '<p class="sous">Ce navigateur ne permet pas la lecture sans internet : installez l’application avec Chrome (Android) ou Safari (iPhone).</p>';
      if (!copie) return '<p class="sous">Vérification…</p>';
      var pc = copie.total ? Math.floor(copie.fait / copie.total * 100) : 0;
      var mo = copie.taille ? ' (' + Math.round(copie.taille / 1e6) + ' Mo)' : '';
      var barre = '<div class="barre"><i style="width:' + pc + '%"></i></div>';
      var bouton = function (t) { return '<p class="act"><button class="btn" type="button" data-appli="tout">' + ic('telecharger') + t + '</button></p>'; };
      if (copie.fait >= copie.total) return barre + '<p class="sous">' + ic('coche') + ' Tout est copié sur cet appareil : le texte, les gravures et les sons fonctionnent sans internet.</p>';
      if (copie.enCours) return barre + '<p class="sous">Copie en cours : ' + pc + ' % (' + copie.fait + ' fichiers sur ' + copie.total + ')…</p>';
      if (installee || store.get('horsLigne', false)) {
        return barre + '<p class="sous">Copie arrêtée à ' + pc + ' %' + (copie.rates ? ' : vérifiez la connexion à internet.' : '.') + '</p>' + bouton('Reprendre la copie');
      }
      return '<p>Une fois installée, l’application copie d’elle-même le texte, les gravures et les sons sur l’appareil' + mo + '. Vous pouvez aussi le faire dès maintenant.</p>' + bouton('Tout copier maintenant');
    }
    function page() {
      return '<div class="wrap narrow page-appli"><h1>' + libelle() + '</h1>' +
        '<p class="resume">La Bible s’ajoute à l’écran d’accueil comme une vraie application : une icône, l’ouverture en plein écran, et la lecture même sans internet.</p>' +
        '<div class="reg" style="margin-top:20px">' +
        '<section class="carte"><h3>Sur cet appareil</h3><div id="appli-ici">' + blocIci() + '</div></section>' +
        '<section class="carte"><h3>Envoyer à la famille</h3><p>Envoyez ce lien à vos proches (SMS, WhatsApp, Snapchat, e-mail…). Chacun l’ouvre sur son téléphone puis installe l’application.</p>' +
        '<p class="lien-site">' + esc(adresse) + '</p><p class="act">' +
        (navigator.share ? '<button class="btn p" type="button" data-appli="partager">' + ic('partager') + 'Partager le lien</button>' : '') +
        '<button class="btn" type="button" data-appli="copier">' + ic('copier') + 'Copier le lien</button></p>' +
        '<p class="sous">Si le lien s’ouvre dans Snapchat, Discord, Messenger ou Instagram, choisissez d’abord « Ouvrir dans Chrome » (ou « Ouvrir dans Safari » sur iPhone) : l’installation se fait depuis le navigateur.</p></section>' +
        '<section class="carte"><h3>Sur un téléphone Android</h3><ol class="etapes"><li>Ouvrez le lien dans <b>Chrome</b>.</li>' +
        '<li>Touchez <b>Installer</b> sur la page d’accueil de La Bible, ou le menu <b>⋮</b> puis « Installer l’application » (parfois « Ajouter à l’écran d’accueil »).</li>' +
        '<li>Confirmez : l’icône <b>La Bible</b> apparaît avec vos applications.</li></ol></section>' +
        '<section class="carte"><h3>Sur iPhone ou iPad</h3><ol class="etapes"><li>Ouvrez le lien dans <b>Safari</b>.<small>S’il s’ouvre dans Snapchat, Instagram ou Discord : menu ' + TROIS + ' puis « Ouvrir dans Safari », ou copiez le lien et collez-le dans Safari.</small></li>' +
        '<li>Touchez ' + TROIS + ' en bas à droite, puis ' + PARTAGE + ' <b>Partager</b>.<small>Sur les iPhone plus anciens, ' + PARTAGE + ' est directement en bas de l’écran.</small></li>' +
        '<li>Touchez ' + AJOUT + ' <b>Sur l’écran d’accueil</b>, laissez <b>Ouvrir comme app web</b> allumé, puis <b>Ajouter</b>.</li>' +
        '<li>Ouvrez La Bible depuis sa nouvelle icône, comme vos autres applications.</li></ol>' +
        '<p class="sous">Une icône « L » (une simple lettre) est apparue à la place du dessin ? C’était un défaut d’iOS 27, corrigé ici : supprimez cette icône (appui long, puis « Supprimer ») et ajoutez La Bible à nouveau.</p></section>' +
        '<section class="carte"><h3>Sur ordinateur</h3><ol class="etapes"><li>Ouvrez le lien dans <b>Chrome</b> ou <b>Edge</b>.</li>' +
        '<li>Cliquez sur l’icône d’installation au bout de la barre d’adresse, ou dans le menu ⋮ sur « Installer La Bible en famille ».</li></ol></section>' +
        '<section class="carte"><h3>Sans internet</h3><div id="appli-copie">' + blocCopie() + '</div></section>' +
        '</div></div>';
    }

    /* page « La nouvelle icône » : un téléphone garde l'ancienne icône d'une application déjà installée.
       L'ajout se fait depuis installer.html, que l'appli ne garde jamais en copie : son icône est toujours la dernière. */
    function pageIcone() {
      var lienInst = SITE + 'installer.html';
      var court = lienInst.replace(/^https:\/\//, '');
      var sauver = '<button class="btn" type="button" data-appli="sauvegarde">' + ic('copier') + 'Copier ma sauvegarde</button>';
      var blocIos = '<section class="carte"><h3>Sur iPhone et iPad</h3>' +
        '<p>L’iPhone ne change jamais l’icône d’une application déjà installée : il faut ajouter La Bible une nouvelle fois, puis retirer l’ancienne. Faites les étapes dans l’ordre : vos favoris et vos notes vous suivent.</p>' +
        '<ol class="etapes">' +
        '<li>Ouvrez la page d’installation dans <b>Safari</b> :<p class="act">' + (installee
          ? '<a class="btn p" href="' + esc('x-safari-' + lienInst) + '">' + ic('ouvrir') + 'Ouvrir dans Safari</a>'
          : '<a class="btn p" href="installer.html">' + ic('ouvrir') + 'Ouvrir la page d’installation</a>') + '</p>' +
        '<small>Rien ne se passe ? Ouvrez l’application Safari et tapez l’adresse : <b>' + esc(court) + '</b></small></li>' +
        '<li>Dans Safari, touchez ' + TROIS + ' puis ' + PARTAGE + ' <b>Partager</b>, puis ' + AJOUT + ' <b>Sur l’écran d’accueil</b> et <b>Ajouter</b>.<small>Une deuxième icône La Bible apparaît : celle avec la croix.</small></li>' +
        '<li>Revenez ici, dans l’ancienne icône, et touchez :<p class="act">' + sauver + '</p><small>Elle contient vos favoris, notes, surlignages et chapitres lus.</small></li>' +
        '<li>Ouvrez la <b>nouvelle</b> icône, allez dans <b>Plus › Réglages</b>, touchez « Importer une sauvegarde », collez (appui long, puis Coller) et touchez <b>Importer</b>.</li>' +
        '<li>Supprimez l’ancienne icône : appui long dessus, « Supprimer l’app », puis « Supprimer ».</li></ol></section>';
      var blocAndroid = '<section class="carte"><h3>Sur Android</h3>' +
        '<p>Android remplace l’icône tout seul, en général dans les jours qui suivent : en ouvrant La Bible, Chrome voit la nouvelle icône et peut vous demander de l’accepter. Il n’y a rien d’autre à faire.</p>' +
        '<p>Pour l’avoir tout de suite, ou si l’ancienne est encore là après quelques jours :</p>' +
        '<ol class="etapes">' +
        '<li>Touchez :<p class="act">' + sauver + '</p><small>Elle contient vos favoris, notes, surlignages et chapitres lus.</small></li>' +
        '<li>Désinstallez La Bible : appui long sur son icône, puis « Désinstaller » (ou « Infos sur l’appli », puis « Désinstaller »).</li>' +
        '<li>Ouvrez <b>Chrome</b> à l’adresse <b>' + esc(SITE.replace(/^https:\/\//, '')) + '</b> et touchez <b>Installer</b> (ou le menu ⋮, puis « Installer l’application »).</li>' +
        '<li>Vos favoris ont disparu ? Dans La Bible : <b>Plus › Réglages</b>, « Importer une sauvegarde », collez puis <b>Importer</b>.</li></ol></section>';
      var blocs = ios ? blocIos : android ? blocAndroid : '<section class="carte"><h3>Sur ordinateur</h3><p>L’icône change d’elle-même. Sur les téléphones, voici quoi faire :</p></section>' + blocIos + blocAndroid;
      return '<div class="wrap narrow page-appli page-icone"><h1>La nouvelle icône</h1>' +
        '<div class="icone-montre"><img src="img/icone-croix-192.png" alt="" width="96" height="96"><p class="resume">La croix blanche sur fond noir, avec « Bible » en dessous.</p></div>' +
        '<div class="reg">' + blocs + '</div></div>';
    }

    /* mise à jour de ce qui est affiché quand l'installation ou la copie avance */
    function maj(quoi) {
      if (typeof vue === 'undefined' || !vue) return;
      if (quoi === 'invite' && vue.nom === 'accueil') {
        var c = $('#carte-appli');
        if (c) { var h = carte(); if (h) c.outerHTML = h; else c.remove(); }
      }
      if (vue.nom === 'installer') {
        var z = quoi === 'invite' ? $('#appli-ici') : $('#appli-copie');
        if (z) z.innerHTML = quoi === 'invite' ? blocIci() : blocCopie();
      }
    }
    document.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-appli]') : null;
      if (!b) return;
      var a = b.getAttribute('data-appli');
      if (a === 'installer') installer();
      else if (a === 'guide') guide();
      else if (a === 'copier') copier(adresse, 'Lien copié');
      else if (a === 'sauvegarde') copier(texteSauvegarde(), 'Sauvegarde copiée : ouvrez maintenant la nouvelle icône');
      else if (a === 'partager') partager();
      else if (a === 'tout') { toutCopier(); if (copie) { copie.enCours = true; copie.rates = 0; } maj('copie'); }
      else if (a === 'masquer') {
        store.set('carteAppli', false);
        var c = $('#carte-appli'); if (c) c.remove();
        toast('Vous retrouverez « Installer l’application » dans ' + (window.innerWidth >= 960 ? 'le menu de gauche.' : 'l’onglet « Plus ».'), 4500);
      }
    });
    return { carte: carte, page: page, pageIcone: pageIcone, libelle: libelle, etat: function () { versSW('etat'); }, verifier: verifier, swOk: swOk };
  })();

  /* ================= la Bible en 3D (accueil) ================= */
  /* Une reliure de cuir dessinée en CSS 3D. Elle suit la souris ; sur téléphone on la fait tourner du doigt.
     Touchée, elle se tourne vers vous, le plat s'ouvre, puis le récit de la gravure du jour s'affiche. */
  var Bible3D = (function () {
    var entreeFaite = false;
    var survol = false;
    try { survol = window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
    function html(im) {
      var dest = im && im.r ? '#' + im.r.b.slug + '-' + im.r.ch : '#lire';
      var nomRef = im && im.r ? refNom({ b: im.r.b, ch: im.r.ch }) : '';
      return '<figure class="b3"><div class="b3-scene"><i class="b3-ombre"></i>' +
        '<a class="b3-objet" href="' + dest + '" aria-label="Ouvrir la Bible' + (nomRef ? ' : ' + esc(nomRef) : '') + '">' +
        '<i class="b3-f b3-dos"></i><i class="b3-f b3-dos-d"></i><i class="b3-f b3-dos-h"></i><i class="b3-ruban"></i>' +
        '<span class="b3-f b3-page"><i class="b3-p-croix"></i><b>La Sainte Bible</b><small>Ancien et Nouveau Testament</small><em>Louis Segond, 1910</em></span>' +
        '<i class="b3-f b3-tranche"></i><i class="b3-f b3-dessus"></i><i class="b3-f b3-plat-d"></i><i class="b3-f b3-plat-h"></i>' +
        '<span class="b3-plat"><span class="b3-f b3-recto"><i class="b3-croix"></i>' +
        (im ? '<span class="b3-vignette"><img src="' + esc(im.f) + '" alt=""></span>' : '') +
        '<span class="b3-titre">Sainte Bible</span><i class="b3-reflet"></i></span><span class="b3-f b3-verso"></span></span>' +
        '</a></div>' +
        '<figcaption><span class="b3-aide">' + (survol ? 'Cliquez sur la Bible pour l’ouvrir' : 'Touchez la Bible pour l’ouvrir') + '</span>' +
        (im ? '<button type="button" class="b3-gravure" data-img="' + im.i + '" title="Agrandir la gravure">' + legende(im) + '</button>' +
          (im.r ? ' · <a href="' + refHash(im.r) + '">' + esc(nomRef) + '</a>' : '') : '') +
        '</figcaption></figure>';
    }
    function monter() {
      var fig = $('.b3', main); if (!fig) return;
      var obj = $('.b3-objet', fig), scene = $('.b3-scene', fig), zone = $('.hero', main) || fig;
      var cur = { x: 0, y: 0 }, cible = { x: 0, y: 0 }, raf = 0, pret = true, ouverte = false, appui = null, glisse = false;
      if (!entreeFaite && anime3d()) {
        pret = false; fig.classList.add('b3-entree');
        var finEntree = function () { pret = true; fig.classList.remove('b3-entree'); };
        obj.addEventListener('animationend', function (e) { if (e.target === obj) finEntree(); });
        setTimeout(finEntree, 1700);
      }
      entreeFaite = true;
      function borne(v, m) { return Math.max(-m, Math.min(m, v)); }
      function poser() {
        obj.style.transform = 'rotateX(' + (-12 - cur.y * 9).toFixed(2) + 'deg) rotateY(' + (-31 + cur.x * 14).toFixed(2) + 'deg)';
        obj.style.setProperty('--lum', cur.x.toFixed(3));
      }
      function boucle() {
        raf = 0; if (ouverte) return;
        cur.x += (cible.x - cur.x) * 0.12; cur.y += (cible.y - cur.y) * 0.12;
        if (Math.abs(cible.x - cur.x) < 0.003 && Math.abs(cible.y - cur.y) < 0.003) { cur.x = cible.x; cur.y = cible.y; }
        poser();
        if (cur.x !== cible.x || cur.y !== cible.y) raf = requestAnimationFrame(boucle);
      }
      function relancer() { if (!raf && !ouverte) raf = requestAnimationFrame(boucle); }
      function lacher() { if (!appui) return; appui = null; cible.x = 0; cible.y = 0; relancer(); }
      /* souris : la Bible se tourne vers elle */
      zone.addEventListener('pointermove', function (e) {
        if (!pret || ouverte || !anime3d()) return;
        if (e.pointerType === 'mouse') {
          var r = scene.getBoundingClientRect();
          cible.x = borne((e.clientX - r.left - r.width / 2) / 320, 1);
          cible.y = borne((e.clientY - r.top - r.height / 2) / 320, 1);
          relancer();
        } else if (appui) {
          /* doigt : glisser de côté fait tourner la Bible */
          var dx = e.clientX - appui.x;
          if (Math.abs(dx) > 10) glisse = true;
          if (glisse) { cible.x = borne(appui.c + dx / 110, 1.9); cible.y = 0; relancer(); }
        }
      });
      zone.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { cible.x = 0; cible.y = 0; relancer(); } });
      obj.addEventListener('pointerdown', function (e) {
        glisse = false;
        if (e.pointerType === 'mouse' || !pret || ouverte) return;
        appui = { x: e.clientX, c: cur.x };
        try { obj.setPointerCapture(e.pointerId); } catch (er) {}
      });
      obj.addEventListener('pointerup', lacher);
      obj.addEventListener('pointercancel', lacher);
      obj.addEventListener('lostpointercapture', lacher);
      obj.addEventListener('click', function (e) {
        if (glisse) { e.preventDefault(); glisse = false; return; }
        if (ouverte) { e.preventDefault(); return; }
        if (!anime3d()) return;
        e.preventDefault();
        ouvrir(obj.getAttribute('href'));
      });
      function ouvrir(dest) {
        ouverte = true;
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        fig.classList.remove('b3-entree');
        fig.classList.add('ouvre');
        obj.style.transform = 'translateX(calc(var(--w) * .42)) translateZ(-50px) rotateX(-6deg) rotateY(-12deg)';
        Son.effet('page', 0.3);
        setTimeout(function () { if (vue.nom === 'accueil' && document.body.contains(fig)) main.classList.add('part'); }, 600);
        setTimeout(function () {
          if (vue.nom === 'accueil' && document.body.contains(fig)) location.hash = dest;
          else main.classList.remove('part');
        }, 830);
      }
    }
    return { html: html, monter: monter };
  })();

  /* ================= la page qui tourne (lecture) ================= */
  /* Avant d'afficher le nouveau chapitre, on garde une copie de la page visible ; elle se soulève
     et tourne comme une feuille (vers la gauche pour la suite, vers la droite pour revenir). */
  var Feuille = {
    prendre: function (suivant) {
      if (!anime3d()) return null;
      var lec = $('.lecture', main), barre = $('.lect-barre', main);
      if (!lec || !$('#versets .v', lec)) return null;
      var m = main.getBoundingClientRect(), r = lec.getBoundingClientRect();
      var haut = barre ? barre.getBoundingClientRect().bottom : Math.max(m.top, 0), bas = window.innerHeight;
      if (r.bottom <= haut || r.top >= bas || m.width < 50) return null;
      var copie = lec.cloneNode(true);
      $$('[id]', copie).forEach(function (x) { x.removeAttribute('id'); });
      /* sur grand écran, la gravure reste collée en haut : on la garde où elle est */
      var pl = $('.planche', lec), plc = $('.planche', copie);
      if (pl && plc && getComputedStyle(pl).position === 'sticky') {
        var pr = pl.getBoundingClientRect();
        plc.style.cssText = 'position:absolute;margin:0;left:' + (pr.left - r.left) + 'px;top:' + (pr.top - r.top) + 'px;width:' + pr.width + 'px';
      }
      return function () {
        $$('.tourne').forEach(function (x) { x.remove(); });
        var t = document.createElement('div');
        t.className = 'tourne ' + (suivant ? 'suiv' : 'prec');
        t.setAttribute('aria-hidden', 'true');
        t.style.cssText = 'left:' + m.left + 'px;top:' + haut + 'px;width:' + m.width + 'px;height:' + Math.max(0, bas - haut) + 'px';
        var f = document.createElement('div');
        f.className = 'feuille';
        copie.style.cssText = 'position:absolute;margin:0;left:' + (r.left - m.left) + 'px;top:' + (r.top - haut) + 'px;width:' + r.width + 'px';
        f.appendChild(copie); t.appendChild(f); document.body.appendChild(t);
        void t.offsetWidth;
        t.classList.add('go');
        var fini = function () { if (t.parentNode) t.parentNode.removeChild(t); };
        f.addEventListener('animationend', function (e) { if (e.target === f) fini(); });
        setTimeout(fini, 1200);
      };
    }
  };

  /* ================= navigation ================= */
  var vue = { nom: '', apres: null };
  var ROUTES = {};
  function route() {
    var h = decodeURIComponent(location.hash.replace(/^#/, '')) || 'accueil';
    fermerSheet();
    $('#visionneuse').hidden = true;
    if (!modal.hidden) fermerModal();
    var nom = h, arg = null;
    if (h === 'lire') {
      var p = store.get('position', null);
      location.replace(p && PAR_SLUG[p.slug] ? '#' + p.slug + '-' + p.ch : '#genese-1'); return;
    }
    if (/^livre-/.test(h)) { nom = 'livre'; arg = PAR_SLUG[h.slice(6)]; if (!arg) nom = 'livres'; }
    else if (!ROUTES[h]) {
      var m = /^(.+?)-(\d+)(?:-(\d+))?$/.exec(h);
      if (m && PAR_SLUG[m[1]]) { nom = 'lecteur'; arg = { b: PAR_SLUG[m[1]], ch: Math.min(Math.max(1, +m[2]), PAR_SLUG[m[1]].nb), v: m[3] ? +m[3] : 0 }; }
      else nom = 'accueil';
    }
    var navNom = nom === 'livre' ? 'livres' : (nom === 'lecteur' ? 'lire' : nom);
    $$('[data-nav]').forEach(function (a) { a.classList.toggle('on', a.dataset.nav === navNom); if (a.dataset.nav === navNom) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    /* d'un chapitre à l'autre : on garde une image de la page pour la faire tourner */
    var tourner = null;
    if (nom === 'lecteur' && vue.nom === 'lecteur' && lecteur && (arg.b !== lecteur.b || arg.ch !== lecteur.ch)) {
      tourner = Feuille.prendre(arg.b.n * 1000 + arg.ch > lecteur.b.n * 1000 + lecteur.ch);
    }
    vue.nom = nom;
    ROUTES[nom](arg);
    if (!(nom === 'lecteur' && arg.v)) window.scrollTo(0, 0);
    if (tourner) tourner();
    if (main.classList.contains('part')) {
      main.classList.remove('part'); main.classList.add('fondu');
      setTimeout(function () { main.classList.remove('fondu'); }, 450);
    }
  }
  window.addEventListener('hashchange', route);

  function titre(t) { document.title = t ? t + ' — La Bible en famille' : 'La Bible en famille'; }

  /* ================= ACCUEIL ================= */
  ROUTES.accueil = function () {
    titre('');
    var j = jourAnnee();
    var vref = lireRef(VERSETS_DU_JOUR[j % VERSETS_DU_JOUR.length]);
    var im = IMAGES.length ? IMAGES[(j * 7) % IMAGES.length] : null;
    var pos = store.get('position', null), posB = pos && PAR_SLUG[pos.slug];
    var nLu = Object.keys(LU).length;
    var imAT = IMAGES.filter(function (x) { return x.r && x.r.b.n < 40; })[0], imNT = IMAGES.filter(function (x) { return x.r && x.r.b.n >= 40; })[0];
    main.innerHTML =
      '<div class="wrap">' + Appli.carte() +
      '<section class="hero">' +
      '<div><span class="chip">Verset du jour</span>' +
      '<p class="verset" id="vdj">…</p><a class="ref" href="' + refHash(vref) + '">' + esc(refNom(vref)) + '</a>' +
      '<div class="actions"><a class="btn p" href="#' + vref.b.slug + '-' + vref.ch + '">' + ic('lire') + 'Lire le chapitre</a>' +
      '<button class="btn" id="vdj-ecouter">' + ic('ecouter') + 'Écouter</button>' +
      '<a class="btn" href="#' + BOOKS[Math.floor(Math.random() * 66)].slug + '-1" id="hasard">' + ic('hasard') + 'Un passage au hasard</a></div></div>' +
      Bible3D.html(im) +
      '</section>' +
      (posB ? '<div class="reprendre carte signet"><div class="t"><b>Reprendre la lecture</b><br><span class="sous">' + esc(posB.nom + ' ' + pos.ch) + '</span></div><a class="btn p" href="#' + pos.slug + '-' + pos.ch + '">' + ic('lire') + 'Continuer</a></div>' : '') +
      '<div class="test">' +
      '<a class="carte" href="#livres" data-test="at">' + (imAT ? '<img src="' + esc(imAT.f) + '" alt="">' : '') + '<div><b>Ancien Testament</b><span>39 livres, de la Genèse à Malachie : la création, les patriarches, Moïse, les rois et les prophètes.</span></div></a>' +
      '<a class="carte" href="#livres" data-test="nt">' + (imNT ? '<img src="' + esc(imNT.f) + '" alt="">' : '') + '<div><b>Nouveau Testament</b><span>27 livres, de Matthieu à l\'Apocalypse : la vie de Jésus, les apôtres et les lettres.</span></div></a>' +
      '</div>' +
      '<hr class="filet">' +
      '<h2>Découvrir en famille</h2>' +
      '<div class="raccourcis">' +
      [['histoires', 'histoire', 'Grandes histoires'], ['personnages', 'gens', 'Personnages'], ['quiz', 'quiz', 'Quiz biblique'], ['frise', 'frise', 'Frise du temps'],
       ['galerie', 'image', 'Galerie de gravures'], ['prieres', 'priere', 'Prières et textes'], ['plan', 'plan', 'Plan de lecture'], ['favoris', 'etoile', 'Favoris et notes']]
        .map(function (x) { return '<a href="#' + x[0] + '"><span class="medaillon">' + ic(x[1]) + '</span><span>' + x[2] + '</span></a>'; }).join('') +
      '</div>' +
      '<div class="carte reprendre"><div class="t"><b>Votre progression</b><br><span class="sous">' + pluriel(nLu, 'chapitre lu', 'chapitres lus') + ' sur ' + nf(TOTAL_CH) + '</span>' +
      '<div class="barre" style="margin-top:8px"><i style="width:' + (nLu / TOTAL_CH * 100).toFixed(1) + '%"></i></div></div><a class="btn" href="#plan">' + ic('plan') + 'Plan de lecture</a></div>' +
      '</div>';
    $$('[data-test]').forEach(function (a) { a.addEventListener('click', function () { store.set('filtreLivres', a.dataset.test); }); });
    Bible3D.monter();
    versets(vref).then(function (vs) {
      var t = vs.map(function (x) { return x[1]; }).join(' ');
      var el = $('#vdj'); if (el) el.textContent = '« ' + t + ' »';
      var bt = $('#vdj-ecouter'); if (bt) bt.onclick = function () { Voix.lire([{ v: 0, texte: t }, { v: 0, texte: refParlee(vref) }], { titre: refNom(vref) }); };
    });
  };

  /* ================= LIVRES ================= */
  ROUTES.livres = function () {
    titre('Les 66 livres');
    var f = store.get('filtreLivres', 'tout');
    function rendre() {
      var html = '', cat = null, test = null;
      BOOKS.forEach(function (b) {
        if (f === 'at' && !b.at) return; if (f === 'nt' && b.at) return;
        if (b.at !== test) {
          test = b.at;
          html += (cat ? '</div>' : '') + '<h2 class="testament">' + (b.at ? 'Ancien Testament' : 'Nouveau Testament') + '</h2>';
          cat = null;
        }
        if (b.cat !== cat) {
          if (cat) html += '</div>';
          cat = b.cat;
          html += '<div class="cat cat-' + cat + '"><h3>' + esc(CATS[cat].nom) + '</h3><p>' + esc(CATS[cat].desc) + '</p></div><div class="livres cat-' + cat + '">';
        }
        var lus = 0; for (var c = 1; c <= b.nb; c++) if (LU[cle(b, c)]) lus++;
        /* titre du volume : « 1 Thessaloniciens » ne se coupe qu'en « 1 Thessalo-niciens » */
        html += '<a class="livre" href="#livre-' + b.slug + '"><span class="vol"><span class="plat"><b>' + esc(b.nom).replace(/^(\d) /, '$1\u00a0').replace('Thessaloniciens', 'Thessalo\u00adniciens') + '</b><span class="nb">' + pluriel(b.nb, 'chapitre') + (lus ? ' · ' + lus + ' lu' + (lus > 1 ? 's' : '') : '') + '</span>' +
          (lus ? '<span class="barre"><i style="width:' + (lus / b.nb * 100) + '%"></i></span>' : '') + '</span><i class="tr"></i></span></a>';
      });
      $('#liste-livres').innerHTML = html + '</div>';
    }
    main.innerHTML = '<div class="wrap"><div class="titre-page"><div><h1>Les 66 livres</h1><p class="sous">39 livres dans l\'Ancien Testament, 27 dans le Nouveau.</p></div>' +
      '<div class="seg" role="group" aria-label="Filtrer">' + [['tout', 'Toute la Bible'], ['at', 'Ancien'], ['nt', 'Nouveau']].map(function (x) {
        return '<button data-f="' + x[0] + '" aria-pressed="' + (f === x[0]) + '">' + x[1] + '</button>';
      }).join('') + '</div></div><div id="liste-livres"></div></div>';
    $$('[data-f]').forEach(function (bt) {
      bt.onclick = function () { f = bt.dataset.f; store.set('filtreLivres', f); $$('[data-f]').forEach(function (x) { x.setAttribute('aria-pressed', x === bt); }); rendre(); };
    });
    rendre();
  };

  /* ================= UN LIVRE ================= */
  ROUTES.livre = function (b) {
    titre(b.nom);
    var ims = imgsLivre(b), lus = 0;
    for (var c = 1; c <= b.nb; c++) if (LU[cle(b, c)]) lus++;
    var grille = '';
    for (c = 1; c <= b.nb; c++) grille += '<a href="#' + b.slug + '-' + c + '" class="' + (LU[cle(b, c)] ? 'lu ' : '') + (IMG_CH[cle(b, c)] ? 'img' : '') + '"' + (IMG_CH[cle(b, c)] ? ' title="Chapitre illustré"' : '') + '>' + c + '</a>';
    var prec = BOOKS[b.n - 2], suiv = BOOKS[b.n];
    main.innerHTML = '<div class="wrap">' +
      '<p><span class="chip ' + (b.at ? 'at' : 'nt') + '">' + (b.at ? 'Ancien Testament' : 'Nouveau Testament') + '</span> <span class="chip">' + esc(CATS[b.cat].nom) + '</span></p>' +
      '<div class="intro-livre"><div><h1>' + esc(b.nom) + '</h1>' +
      '<p class="resume">' + esc(b.resume) + '</p>' +
      '<p class="sous">Auteur : ' + esc(b.auteur) + ' · ' + pluriel(b.nb, 'chapitre') + (lus ? ' · ' + lus + ' lu' + (lus > 1 ? 's' : '') : '') + '</p>' +
      '<p><a class="btn p" href="#' + b.slug + '-1">' + ic('lire') + 'Commencer la lecture</a></p></div>' +
      (b.cles && b.cles.length ? '<div><h3>À ne pas manquer</h3><ul class="cles">' + b.cles.map(function (k) { return '<li><a href="#' + b.slug + '-' + k[0] + '"><b>Ch. ' + k[0] + '</b>' + esc(k[1]) + '</a></li>'; }).join('') + '</ul></div>' : '') +
      '</div>' +
      '<hr class="filet"><h2>Chapitres</h2><p class="sous">Les chapitres déjà lus sont en bleu ; un point rouge signale une gravure.</p><div class="chapitres" style="margin-top:14px">' + grille + '</div>' +
      (ims.length ? '<hr class="filet"><h2>Gravures de ce livre</h2><div class="galerie" style="margin-top:14px">' + ims.map(figGalerie).join('') + '</div>' : '') +
      '<div class="fin-ch">' + (prec ? '<a class="btn" href="#livre-' + prec.slug + '">' + ic('g') + esc(prec.nom) + '</a>' : '<span></span>') + (suiv ? '<a class="btn" href="#livre-' + suiv.slug + '">' + esc(suiv.nom) + ic('d') + '</a>' : '') + '</div>' +
      '</div>';
  };
  function figGalerie(im) {
    return '<figure><img loading="lazy" src="' + esc(im.f) + '" alt="' + esc(im.t) + '" data-img="' + im.i + '"><figcaption>' + esc(im.t) + (im.r ? '<a href="' + refHash({ b: im.r.b, ch: im.r.ch }) + '">' + esc(refNom({ b: im.r.b, ch: im.r.ch })) + '</a>' : '') + '</figcaption></figure>';
  }

  /* ================= LECTEUR ================= */
  var lecteur = null, lecteurContinu = false, selection = [];
  ROUTES.lecteur = function (a) {
    var b = a.b, ch = a.ch, k = cle(b, ch);
    titre(b.nom + ' ' + ch);
    var dejaLa = lecteur && lecteur.b === b && lecteur.ch === ch && $('#versets');
    if (dejaLa) { if (a.v) cibler(a.v); return; }
    var ancien = lecteur;
    lecteur = { b: b, ch: ch };
    store.set('position', { slug: b.slug, ch: ch });
    if (ancien && Voix.etat() !== 'arret' && !lecteurContinu) Voix.arreter();
    var ims = IMG_CH[k] || [];
    var cleTitre = (b.cles || []).filter(function (x) { return x[0] === ch; })[0];
    var opts = '';
    BOOKS.forEach(function (x) { opts += '<option value="' + x.slug + '"' + (x === b ? ' selected' : '') + '>' + esc(x.nom) + '</option>'; });
    var optc = '';
    for (var c = 1; c <= b.nb; c++) optc += '<option' + (c === ch ? ' selected' : '') + '>' + c + '</option>';
    var p = precSuiv(b, ch);
    main.innerHTML =
      '<div class="lect-barre">' +
      '<a class="ib pc-only" href="' + (p[0] ? '#' + p[0].b.slug + '-' + p[0].ch : '#livres') + '" aria-label="Chapitre précédent">' + ic('g') + '</a>' +
      '<div class="ou"><select id="sel-livre" aria-label="Livre">' + opts + '</select><select id="sel-ch" aria-label="Chapitre">' + optc + '</select></div>' +
      '<a class="ib pc-only" href="' + (p[1] ? '#' + p[1].b.slug + '-' + p[1].ch : '#livres') + '" aria-label="Chapitre suivant">' + ic('d') + '</a>' +
      '<button class="ib" id="lect-ecouter" title="Écouter le chapitre">' + ic('ecouter') + '<span class="txt">Écouter</span></button>' +
      '<button class="ib" id="lect-aa" title="Taille et affichage">' + ic('aa') + '</button>' +
      '</div>' +
      '<div class="lecture' + (ims.length ? ' avec-img' : '') + '">' +
      '<header class="entete-ch"><a class="livre-nom" href="#livre-' + b.slug + '">' + esc(b.nom) + ' · ' + (b.at ? 'Ancien' : 'Nouveau') + ' Testament</a>' +
      '<h1>' + esc(b.nom) + ' ' + ch + '</h1>' + (cleTitre ? '<p class="sous">' + esc(cleTitre[1]) + '</p>' : '') +
      '<button class="son-ligne" type="button" data-son-bascule>' + ic('son') + '<span data-son-etat></span></button></header>' +
      '<article class="texte">' +
      '<div class="versets" id="versets"><div class="chargement">Chargement…</div></div>' +
      '<div class="fin-ch" id="fin-ch"></div>' +
      '</article>' +
      (ims.length ? '<figure class="planche"><img src="' + esc(ims[0].f) + '" alt="' + esc(ims[0].t) + '" data-img="' + ims[0].i + '"><figcaption>' + legende(ims[0]) +
        (ims[0].r && (ims[0].r.b !== b || ims[0].r.ch !== ch) ? ' · récit parallèle : <a href="#' + ims[0].r.b.slug + '-' + ims[0].r.ch + '">' + esc(refNom({ b: ims[0].r.b, ch: ims[0].r.ch })) + '</a>' : '') + '</figcaption>' +
        (ims.length > 1 ? '<div class="autres-img">' + ims.slice(1).map(function (im) { return '<img loading="lazy" src="' + esc(im.f) + '" alt="' + esc(im.t) + '" data-img="' + im.i + '">'; }).join('') + '</div>' : '') + '</figure>' : '') +
      '</div>';
    Son.maj();
    $('#sel-livre').onchange = function () { location.hash = '#' + this.value + '-1'; };
    $('#sel-ch').onchange = function () { location.hash = '#' + b.slug + '-' + this.value; };
    $('#lect-aa').onclick = ouvrirAffichage;
    $('#lect-ecouter').onclick = function () { lireChapitre(1); };
    /* son d'ambiance et cor */
    Son.jouer(sonPour(b, ch));
    if (ancien) Son.effet('page', 0.35);
    if (SHOFAR[k]) setTimeout(function () { Son.effet('shofar', 0.5); }, 700);
    charger(b).then(function (t) {
      if (!lecteur || lecteur.b !== b || lecteur.ch !== ch) return;
      rendreVersets(t[ch - 1] || []);
      if (a.v) cibler(a.v);
      if (lecteurContinu) { lecteurContinu = false; lireChapitre(1); }
    }, function () { $('#versets').innerHTML = '<p class="vide">Impossible de charger ce livre.</p>'; });
  };
  function precSuiv(b, ch) {
    var p = ch > 1 ? { b: b, ch: ch - 1 } : (b.n > 1 ? { b: BOOKS[b.n - 2], ch: BOOKS[b.n - 2].nb } : null);
    var s = ch < b.nb ? { b: b, ch: ch + 1 } : (b.n < 66 ? { b: BOOKS[b.n], ch: 1 } : null);
    return [p, s];
  }
  function rendreVersets(vs) {
    var b = lecteur.b, ch = lecteur.ch, html = '';
    vs.forEach(function (t, i) {
      var v = i + 1, id = cle(b, ch) + '-' + v, cls = 'v' + (HL[id] ? ' hl-' + HL[id] : '');
      var txt = esc(t);
      if (v === 1 && R.lettrine && R.affichage === 'lignes') {
        var m = /^([«“"(\s]*)(\S)/.exec(t);
        if (m) { txt = esc(m[1]) + '<span class="lettrine" aria-hidden="true">' + esc(m[2]) + '</span><span class="vh">' + esc(m[2]) + '</span>' + esc(t.slice(m[0].length)); cls += ' a-lettrine'; }
      }
      html += '<p class="' + cls + '" data-v="' + v + '" id="v' + v + '"><sup>' + v + '</sup>' + txt +
        (FAV[id] ? '<svg class="i fav" aria-label="Favori"><use href="#i-etoile"/></svg>' : '') +
        (NOTES[id] ? '<span class="note-txt">' + esc(NOTES[id]) + '</span>' : '') + '</p>';
    });
    var el = $('#versets');
    el.className = 'versets' + (R.affichage === 'continu' ? ' continu' : '') + (R.numeros ? '' : ' sans-num') + (R.police === 'sans' ? ' sans' : '');
    el.innerHTML = html;
    var p = precSuiv(b, ch), lu = !!LU[cle(b, ch)];
    $('#fin-ch').innerHTML =
      (p[0] ? '<a class="btn" href="#' + p[0].b.slug + '-' + p[0].ch + '">' + ic('g') + esc(p[0].b.nom + ' ' + p[0].ch) + '</a>' : '<span></span>') +
      '<button class="btn" id="btn-lu" aria-pressed="' + lu + '">' + ic('coche') + (lu ? 'Chapitre lu' : 'Marquer comme lu') + '</button>' +
      (p[1] ? '<a class="btn p" href="#' + p[1].b.slug + '-' + p[1].ch + '" id="btn-suiv">' + esc(p[1].b.nom + ' ' + p[1].ch) + ic('d') + '</a>' : '<a class="btn" href="#accueil">Fin de la Bible</a>');
    $('#btn-lu').onclick = function () { marquerLu(b, ch, !LU[cle(b, ch)]); };
    var s = $('#btn-suiv'); if (s) s.addEventListener('click', function () { marquerLu(b, ch, true, true); });
    /* marqué comme lu quand on arrive au bas du chapitre */
    if ('IntersectionObserver' in window) {
      var t0 = Date.now();
      var io = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting && Date.now() - t0 > 4000 && lecteur && lecteur.b === b && lecteur.ch === ch) { marquerLu(b, ch, true, true); io.disconnect(); }
      });
      io.observe($('#fin-ch'));
    }
  }
  function marquerLu(b, ch, oui, discret) {
    var k = cle(b, ch);
    if (oui) { if (LU[k]) return; LU[k] = Date.now(); } else delete LU[k];
    store.set('lu', LU);
    var bt = $('#btn-lu');
    if (bt && lecteur && lecteur.b === b && lecteur.ch === ch) { bt.setAttribute('aria-pressed', !!oui); bt.innerHTML = ic('coche') + (oui ? 'Chapitre lu' : 'Marquer comme lu'); }
    if (!discret) toast(oui ? 'Chapitre marqué comme lu' : 'Chapitre marqué comme non lu');
  }
  function cibler(v) {
    var el = $('#v' + v); if (!el) return;
    el.scrollIntoView({ block: 'center' });
    el.classList.remove('cible'); void el.offsetWidth; el.classList.add('cible');
  }
  function lireChapitre(depuis) {
    if (!lecteur) return;
    var b = lecteur.b, ch = lecteur.ch;
    charger(b).then(function (t) {
      var vs = t[ch - 1] || [], items = [];
      if (depuis <= 1) items.push({ v: 0, texte: titreParle(b, ch) + '.' });
      for (var v = Math.max(1, depuis); v <= vs.length; v++) items.push({ v: v, texte: vs[v - 1] });
      Voix.lire(items, {
        titre: b.nom + ' ' + ch,
        surVerset: function (v) {
          $$('.v.lit').forEach(function (e) { e.classList.remove('lit'); });
          var el = v && $('#v' + v);
          if (el && lecteur && lecteur.b === b && lecteur.ch === ch) { el.classList.add('lit'); if (R.suivre) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
        },
        fin: function () {
          if (vue.nom !== 'lecteur' || !lecteur || lecteur.b !== b || lecteur.ch !== ch) return;
          marquerLu(b, ch, true, true);
          var s = precSuiv(b, ch)[1];
          if (R.suite && s) { lecteurContinu = true; location.hash = '#' + s.b.slug + '-' + s.ch; }
        }
      });
    });
  }

  /* sélection de versets */
  var sheet = $('#sheet');
  main.addEventListener('click', function (e) {
    var im = e.target.closest('[data-img]');
    if (im) { visionner(+im.dataset.img); return; }
    if (vue.nom !== 'lecteur') return;
    var v = e.target.closest('.versets .v'); if (!v) return;
    if (window.getSelection && String(window.getSelection()).length > 1) return;
    var n = +v.dataset.v, i = selection.indexOf(n);
    if (i >= 0) selection.splice(i, 1); else selection.push(n);
    selection.sort(function (x, y) { return x - y; });
    $$('.v.sel').forEach(function (x) { x.classList.remove('sel'); });
    selection.forEach(function (x) { var el = $('#v' + x); if (el) el.classList.add('sel'); });
    if (selection.length) ouvrirSheet(); else fermerSheet();
  });
  function idSel(v) { return cle(lecteur.b, lecteur.ch) + '-' + v; }
  function refSel() {
    var s = selection, b = lecteur.b, ch = lecteur.ch, parts = [], i = 0;
    while (i < s.length) { var a = s[i], z = a; while (s[i + 1] === z + 1) { z++; i++; } parts.push(a === z ? '' + a : a + '-' + z); i++; }
    return b.nom + ' ' + ch + ':' + parts.join(',');
  }
  function ouvrirSheet() {
    var tousFav = selection.every(function (v) { return FAV[idSel(v)]; });
    sheet.innerHTML = '<div class="ref">' + esc(refSel()) + '</div>' +
      ['jaune', 'vert', 'bleu', 'rose'].map(function (c) { return '<button class="sw" style="background:var(--hl-' + c + ')" data-hl="' + c + '" aria-label="Surligner en ' + c + '"></button>'; }).join('') +
      '<button class="sw sw-aucun" data-act="effacer" aria-label="Enlever le surlignage" title="Enlever le surlignage"></button>' +
      '<button class="ib" data-act="fav" aria-pressed="' + tousFav + '">' + ic('etoile') + (tousFav ? 'Retirer' : 'Favori') + '</button>' +
      '<button class="ib" data-act="note">' + ic('crayon') + 'Note</button>' +
      '<button class="ib" data-act="copier">' + ic('copier') + 'Copier</button>' +
      '<button class="ib" data-act="ecouter">' + ic('ecouter') + 'Écouter</button>' +
      '<button class="ib" data-act="fermer" aria-label="Fermer">' + ic('x') + '</button>';
    sheet.hidden = false;
  }
  function fermerSheet() {
    sheet.hidden = true; selection = [];
    $$('.v.sel').forEach(function (x) { x.classList.remove('sel'); });
  }
  sheet.addEventListener('click', function (e) {
    var hl = e.target.closest('[data-hl]'), act = e.target.closest('[data-act]');
    if (!lecteur) return;
    if (hl) {
      selection.forEach(function (v) { HL[idSel(v)] = hl.dataset.hl; var el = $('#v' + v); el.className = el.className.replace(/\shl-\w+/g, '') + ' hl-' + hl.dataset.hl; });
      store.set('surlignages', HL); fermerSheet(); return;
    }
    if (!act) return;
    var a = act.dataset.act;
    if (a === 'fermer') fermerSheet();
    else if (a === 'effacer') { selection.forEach(function (v) { delete HL[idSel(v)]; var el = $('#v' + v); el.className = el.className.replace(/\shl-\w+/g, ''); }); store.set('surlignages', HL); fermerSheet(); }
    else if (a === 'fav') {
      var tous = selection.every(function (v) { return FAV[idSel(v)]; });
      selection.forEach(function (v) { if (tous) delete FAV[idSel(v)]; else FAV[idSel(v)] = Date.now(); });
      store.set('favoris', FAV); toast(tous ? 'Retiré des favoris' : 'Ajouté aux favoris'); redessiner();
    }
    else if (a === 'copier') {
      var t = TEXTE[lecteur.b.n][lecteur.ch - 1];
      copier(selection.map(function (v) { return (selection.length > 1 ? v + ' ' : '') + t[v - 1]; }).join('\n') + '\n— ' + refSel() + ' (Louis Segond 1910)');
      fermerSheet();
    }
    else if (a === 'ecouter') { var d = selection[0]; fermerSheet(); lireChapitre(d); }
    else if (a === 'note') {
      var id = idSel(selection[0]), r = refSel();
      ouvrirModal('<h3>Note sur ' + esc(r) + '</h3><p class="sous">La note s\'affiche sous le verset.</p><textarea id="note-txt" maxlength="2000">' + esc(NOTES[id] || '') + '</textarea>' +
        '<p style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn p" id="note-ok">Enregistrer</button>' + (NOTES[id] ? '<button class="btn r" id="note-suppr">' + ic('corbeille') + 'Supprimer</button>' : '') + '<button class="btn" data-fermer>Annuler</button></p>',
        function (bx) {
          $('#note-ok', bx).onclick = function () { var t = $('#note-txt', bx).value.trim(); if (t) NOTES[id] = t; else delete NOTES[id]; store.set('notes', NOTES); fermerModal(); redessiner(); toast('Note enregistrée'); };
          var s = $('#note-suppr', bx); if (s) s.onclick = function () { delete NOTES[id]; store.set('notes', NOTES); fermerModal(); redessiner(); };
        });
    }
  });
  function redessiner() {
    if (!lecteur || !TEXTE[lecteur.b.n]) return;
    var y = window.scrollY; fermerSheet(); rendreVersets(TEXTE[lecteur.b.n][lecteur.ch - 1]); window.scrollTo(0, y);
  }

  function ouvrirAffichage() {
    function seg(nom, choix) {
      return '<div class="seg" role="group">' + choix.map(function (c) { return '<button data-r="' + nom + '" data-val="' + c[0] + '" aria-pressed="' + (String(R[nom]) === String(c[0])) + '">' + c[1] + '</button>'; }).join('') + '</div>';
    }
    ouvrirModal('<h3>Affichage du texte</h3>' +
      '<div class="ligne"><label for="m-taille">Taille du texte</label><input type="range" id="m-taille" min="16" max="34" step="1" value="' + R.taille + '"></div>' +
      '<div class="ligne"><span>Mise en page</span>' + seg('affichage', [['lignes', 'Un verset par ligne'], ['continu', 'Texte suivi']]) + '</div>' +
      '<div class="ligne"><span>Police</span>' + seg('police', [['serif', 'Classique'], ['sans', 'Moderne']]) + '</div>' +
      '<div class="ligne"><span>Mode</span>' + seg('mode', [['auto', 'Auto'], ['jour', 'Jour'], ['nuit', 'Nuit']]) + '</div>' +
      '<div class="ligne"><label for="m-num">Numéros de versets</label><input type="checkbox" class="interrupteur" id="m-num"' + (R.numeros ? ' checked' : '') + '></div>' +
      '<p><button class="btn p" data-fermer>Terminé</button></p>',
      function (bx) {
        $('#m-taille', bx).oninput = function () { R.taille = +this.value; sauverR(); appliquerReglages(); };
        $('#m-num', bx).onchange = function () { R.numeros = this.checked; sauverR(); redessiner(); };
        $$('[data-r]', bx).forEach(function (bt) {
          bt.onclick = function () {
            R[bt.dataset.r] = bt.dataset.val; sauverR(); appliquerReglages();
            $$('[data-r="' + bt.dataset.r + '"]', bx).forEach(function (x) { x.setAttribute('aria-pressed', x === bt); });
            redessiner();
          };
        });
      });
  }

  /* glisser à gauche / à droite sur téléphone, flèches au clavier */
  var tx = null, ty = null;
  main.addEventListener('touchstart', function (e) { if (vue.nom !== 'lecteur' || e.touches.length > 1) { tx = null; return; } tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  main.addEventListener('touchend', function (e) {
    if (tx === null || vue.nom !== 'lecteur' || !lecteur) return;
    var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; tx = null;
    if (Math.abs(dx) > 90 && Math.abs(dy) < 45 && !e.target.closest('.autres-img')) {
      var p = precSuiv(lecteur.b, lecteur.ch)[dx < 0 ? 1 : 0];
      if (p) location.hash = '#' + p.b.slug + '-' + p.ch;
    }
  }, { passive: true });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (!$('#visionneuse').hidden) fermerVisionneuse(); else if (!modal.hidden) fermerModal(); else fermerSheet(); return; }
    if (!$('#visionneuse').hidden) { if (e.key === 'ArrowRight') visionner(visIdx + 1); if (e.key === 'ArrowLeft') visionner(visIdx - 1); return; }
    if (vue.nom !== 'lecteur' || !lecteur || e.altKey || e.ctrlKey || e.metaKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || !modal.hidden) return;
    var p = precSuiv(lecteur.b, lecteur.ch);
    if (e.key === 'ArrowRight' && p[1]) location.hash = '#' + p[1].b.slug + '-' + p[1].ch;
    if (e.key === 'ArrowLeft' && p[0]) location.hash = '#' + p[0].b.slug + '-' + p[0].ch;
  });

  /* ================= visionneuse de gravures ================= */
  var vis = $('#visionneuse'), visIdx = 0, visRetour = null;
  function visionner(i) {
    if (!IMAGES.length) return;
    if (vis.hidden) visRetour = document.activeElement;
    visIdx = (i + IMAGES.length) % IMAGES.length;
    var im = IMAGES[visIdx];
    vis.innerHTML = '<img src="' + esc(im.f) + '" alt="' + esc(im.t) + '">' +
      '<div class="bas"><p>' + legende(im) + '</p>' +
      '<button class="ib" data-vis="-1" aria-label="Gravure précédente">' + ic('g') + '</button>' +
      '<button class="ib" data-vis="1" aria-label="Gravure suivante">' + ic('d') + '</button>' +
      (im.r ? '<a class="ib" href="' + refHash({ b: im.r.b, ch: im.r.ch }) + '">' + ic('lire') + 'Lire ' + esc(refNom({ b: im.r.b, ch: im.r.ch })) + '</a>' : '') +
      '<button class="ib" data-vis="x" aria-label="Fermer">' + ic('x') + '</button></div>';
    vis.hidden = false;
    $('[data-vis="x"]', vis).focus();
  }
  function fermerVisionneuse() { vis.hidden = true; vis.innerHTML = ''; if (visRetour && visRetour.focus) visRetour.focus(); }
  /* bouton « retour » du téléphone (version Android) : ferme d'abord ce qui est ouvert */
  window.__bibleRetour = function () {
    if (!vis.hidden) { fermerVisionneuse(); return true; }
    if (!modal.hidden) { fermerModal(); return true; }
    if (!sheet.hidden) { fermerSheet(); return true; }
    return false;
  };
  vis.addEventListener('click', function (e) {
    var b = e.target.closest('[data-vis]');
    if (b) { if (b.dataset.vis === 'x') fermerVisionneuse(); else visionner(visIdx + +b.dataset.vis); }
  });
  var vx0 = null;
  vis.addEventListener('touchstart', function (e) { vx0 = e.touches[0].clientX; }, { passive: true });
  vis.addEventListener('touchend', function (e) { if (vx0 === null) return; var d = e.changedTouches[0].clientX - vx0; vx0 = null; if (Math.abs(d) > 60) visionner(visIdx + (d < 0 ? 1 : -1)); }, { passive: true });

  /* ================= RECHERCHE ================= */
  var NORM = {}, rech = { q: '', f: 'tout', livre: '', n: 60 };
  var ALIAS = { ps: 'psaumes', psaume: 'psaumes', gn: 'genese', gen: 'genese', ex: 'exode', lv: 'levitique', nb: 'nombres', dt: 'deuteronome', jos: 'josue', jg: 'juges', rt: 'ruth',
    '1s': '1-samuel', '2s': '2-samuel', '1r': '1-rois', '2r': '2-rois', '1ch': '1-chroniques', '2ch': '2-chroniques', esd: 'esdras', ne: 'nehemie', est: 'esther', jb: 'job',
    pr: 'proverbes', prov: 'proverbes', ec: 'ecclesiaste', ecc: 'ecclesiaste', ct: 'cantique', es: 'esaie', is: 'esaie', isaie: 'esaie', jr: 'jeremie', lm: 'lamentations', ez: 'ezechiel',
    dn: 'daniel', os: 'osee', jl: 'joel', am: 'amos', ab: 'abdias', jon: 'jonas', mi: 'michee', na: 'nahum', ha: 'habakuk', so: 'sophonie', ag: 'aggee', za: 'zacharie', ml: 'malachie',
    mt: 'matthieu', mat: 'matthieu', mc: 'marc', lc: 'luc', jn: 'jean', ac: 'actes', rm: 'romains', rom: 'romains', '1co': '1-corinthiens', '2co': '2-corinthiens', ga: 'galates', gal: 'galates',
    ep: 'ephesiens', eph: 'ephesiens', ph: 'philippiens', phil: 'philippiens', col: 'colossiens', '1th': '1-thessaloniciens', '2th': '2-thessaloniciens', '1tm': '1-timothee', '2tm': '2-timothee',
    tt: 'tite', phm: 'philemon', he: 'hebreux', heb: 'hebreux', jc: 'jacques', '1p': '1-pierre', '2p': '2-pierre', '1jn': '1-jean', '2jn': '2-jean', '3jn': '3-jean', jud: 'jude', ap: 'apocalypse', apoc: 'apocalypse' };
  function trouverLivre(t) {
    t = norm(t).replace(/[\s.\-]/g, '');
    if (!t) return null;
    if (ALIAS[t]) return PAR_SLUG[ALIAS[t]];
    var exact = null, pref = [];
    BOOKS.forEach(function (b) {
      var k = b.slug.replace(/-/g, ''), n = norm(b.nom).replace(/[\s\-]/g, ''), a = norm(b.abr).replace(/\s/g, '');
      if (k === t || n === t || a === t) exact = exact || b;
      else if (k.indexOf(t) === 0 || n.indexOf(t) === 0) pref.push(b);
    });
    return exact || (t.length >= 2 && pref.length ? pref[0] : null);
  }
  function refDepuisTexte(q) {
    var m = /^\s*([1-3]?\s*[a-zA-ZÀ-ÿ.]+)\s*(\d+)?(?:\s*[:.,]\s*(\d+)(?:\s*-\s*(\d+))?)?\s*$/.exec(q);
    if (!m) return null;
    var b = trouverLivre(m[1]); if (!b) return null;
    var ch = m[2] ? +m[2] : 0;
    if (ch > b.nb) return null;
    return { b: b, ch: ch, v1: m[3] ? +m[3] : 0, v2: m[4] ? +m[4] : 0 };
  }
  ROUTES.recherche = function () {
    titre('Rechercher');
    main.innerHTML = '<div class="wrap narrow"><h1>Rechercher</h1><p class="sous">Un mot, une phrase entre guillemets, ou une référence comme « Jean 3:16 » ou « Ps 23 ».</p>' +
      '<form class="champ" id="f-rech" role="search" style="margin-top:18px">' + ic('loupe') + '<input id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="Rechercher dans toute la Bible" value="' + esc(rech.q) + '" aria-label="Rechercher"></form>' +
      '<div class="filtres"><div class="seg" role="group" aria-label="Testament">' + [['tout', 'Toute la Bible'], ['at', 'Ancien'], ['nt', 'Nouveau']].map(function (x) { return '<button type="button" data-rf="' + x[0] + '" aria-pressed="' + (rech.f === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<select class="s" id="r-livre" aria-label="Livre"><option value="">Tous les livres</option>' + BOOKS.map(function (b) { return '<option value="' + b.slug + '"' + (rech.livre === b.slug ? ' selected' : '') + '>' + esc(b.nom) + '</option>'; }).join('') + '</select></div>' +
      '<div id="r-saut"></div><div id="r-etat" class="compte"></div><ul class="res" id="r-res"></ul><div id="r-plus"></div></div>';
    var q = $('#q'), tm;
    $('#f-rech').onsubmit = function (e) { e.preventDefault(); q.blur(); lancer(); };
    q.oninput = function () { clearTimeout(tm); tm = setTimeout(lancer, 350); };
    $$('[data-rf]').forEach(function (bt) { bt.onclick = function () { rech.f = bt.dataset.rf; $$('[data-rf]').forEach(function (x) { x.setAttribute('aria-pressed', x === bt); }); lancer(); }; });
    $('#r-livre').onchange = function () { rech.livre = this.value; lancer(); };
    if (window.matchMedia('(min-width: 700px)').matches) q.focus();
    if (rech.q) lancer();
    function lancer() {
      rech.q = q.value; rech.n = 60;
      var txt = rech.q.trim();
      var r = txt ? refDepuisTexte(txt) : null;
      $('#r-saut').innerHTML = r ? '<a class="saut carte" href="' + (r.ch ? refHash({ b: r.b, ch: r.ch, v1: r.v1 }) : '#livre-' + r.b.slug) + '">' + ic('lire') + 'Aller à ' + esc(r.ch ? refNom({ b: r.b, ch: r.ch, v1: r.v1, v2: r.v2 }) : r.b.nom) + '</a>' : '';
      if (norm(txt).replace(/["\s]/g, '').length < 3 || (r && r.ch)) { $('#r-res').innerHTML = ''; $('#r-plus').innerHTML = ''; $('#r-etat').textContent = ''; return; }
      chercher(txt);
    }
  };
  var jeton = 0;
  function chercher(txt) {
    var mon = ++jeton;
    var phrase = /^".+"$/.test(txt.trim());
    var nq = norm(txt).replace(/"/g, '').trim();
    var mots = phrase ? [nq] : nq.split(/\s+/).filter(function (m) { return m.length > 1; });
    if (!mots.length) mots = [nq];
    var livres = BOOKS.filter(function (b) { return (rech.f === 'tout' || (rech.f === 'at') === b.at) && (!rech.livre || rech.livre === b.slug); });
    var faits = 0;
    $('#r-etat').textContent = 'Recherche…';
    var promesses = livres.map(function (b) { return charger(b).then(function () { faits++; if (mon === jeton && faits < livres.length) $('#r-etat').textContent = 'Lecture des livres… ' + faits + ' / ' + livres.length; }); });
    Promise.all(promesses).then(function () {
      if (mon !== jeton || vue.nom !== 'recherche') return;
      var res = [];
      livres.forEach(function (b) {
        var t = TEXTE[b.n];
        if (!NORM[b.n]) NORM[b.n] = t.map(function (ch) { return ch.map(norm1); });
        var n = NORM[b.n];
        for (var c = 0; c < n.length; c++) for (var v = 0; v < n[c].length; v++) {
          var s = n[c][v], ok = true;
          for (var k = 0; k < mots.length; k++) if (s.indexOf(mots[k]) < 0) { ok = false; break; }
          if (ok) res.push([b, c + 1, v + 1]);
        }
      });
      afficherRes(res, mots);
    }, function () { $('#r-etat').textContent = 'Impossible de charger le texte.'; });
  }
  function surligner(t, n, mots) {
    var marques = [], cm = carte(t);
    function orig(a, z) { var i = 0; while (i + 1 < cm.length && cm[i + 1] <= a) i++; var j = i; while (j < t.length && cm[j] < z) j++; return [i, j]; }
    mots.forEach(function (m) { var i = 0; while ((i = n.indexOf(m, i)) >= 0) { marques.push(orig(i, i + m.length)); i += m.length; } });
    marques.sort(function (a, b) { return a[0] - b[0]; });
    var o = '', p = 0;
    marques.forEach(function (mk) { if (mk[0] < p) return; o += esc(t.slice(p, mk[0])) + '<mark>' + esc(t.slice(mk[0], mk[1])) + '</mark>'; p = mk[1]; });
    return o + esc(t.slice(p));
  }
  function afficherRes(res, mots) {
    $('#r-etat').textContent = res.length ? pluriel(res.length, 'verset trouvé', 'versets trouvés') : 'Aucun verset trouvé.';
    function page() {
      $('#r-res').innerHTML = res.slice(0, rech.n).map(function (r) {
        var t = TEXTE[r[0].n][r[1] - 1][r[2] - 1], n = NORM[r[0].n][r[1] - 1][r[2] - 1];
        return '<li><a href="#' + r[0].slug + '-' + r[1] + '-' + r[2] + '"><span class="r">' + esc(r[0].nom + ' ' + r[1] + ':' + r[2]) + '</span><span class="t">' + surligner(t, n, mots) + '</span></a></li>';
      }).join('');
      $('#r-plus').innerHTML = res.length > rech.n ? '<p><button class="btn" id="r-voir">Afficher plus de versets</button></p>' : '';
      var bt = $('#r-voir'); if (bt) bt.onclick = function () { rech.n += 100; page(); };
    }
    page();
  }

  /* ================= FAVORIS ================= */
  ROUTES.favoris = function () {
    titre('Favoris et notes');
    var onglet = store.get('ongletFav', 'fav');
    main.innerHTML = '<div class="wrap narrow"><div class="titre-page"><div><h1>Favoris et notes</h1><p class="sous">Touchez un verset pendant la lecture pour l\'ajouter ici.</p></div></div>' +
      '<div class="filtres"><div class="seg" role="group">' + [['fav', 'Favoris'], ['hl', 'Surlignés'], ['notes', 'Notes']].map(function (x) { return '<button data-o="' + x[0] + '" aria-pressed="' + (onglet === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<button class="btn" id="fav-copier">' + ic('copier') + 'Copier tout</button></div><ul class="res" id="fav-liste"></ul></div>';
    $$('[data-o]').forEach(function (bt) { bt.onclick = function () { onglet = bt.dataset.o; store.set('ongletFav', onglet); $$('[data-o]').forEach(function (x) { x.setAttribute('aria-pressed', x === bt); }); rendre(); }; });
    var lignes = [];
    function rendre() {
      var src = onglet === 'fav' ? FAV : onglet === 'hl' ? HL : NOTES;
      var ids = Object.keys(src).map(function (id) { var m = /^(.+?)-(\d+)-(\d+)$/.exec(id); return m && PAR_SLUG[m[1]] ? { id: id, b: PAR_SLUG[m[1]], ch: +m[2], v: +m[3] } : null; })
        .filter(Boolean).sort(function (a, b) { return a.b.n - b.b.n || a.ch - b.ch || a.v - b.v; });
      var liste = $('#fav-liste');
      if (!ids.length) { liste.innerHTML = '<li class="vide">' + (onglet === 'fav' ? 'Aucun favori pour l\'instant.' : onglet === 'hl' ? 'Aucun verset surligné.' : 'Aucune note.') + '</li>'; lignes = []; return; }
      liste.innerHTML = '<li class="chargement">Chargement…</li>';
      Promise.all(ids.map(function (x) { return charger(x.b); })).then(function () {
        lignes = [];
        liste.innerHTML = ids.map(function (x) {
          var t = TEXTE[x.b.n][x.ch - 1][x.v - 1], ref = x.b.nom + ' ' + x.ch + ':' + x.v;
          lignes.push(ref + ' — ' + t + (NOTES[x.id] && onglet === 'notes' ? '\n   Note : ' + NOTES[x.id] : ''));
          return '<li style="display:flex;gap:8px;align-items:flex-start"><a style="flex:1" href="#' + x.b.slug + '-' + x.ch + '-' + x.v + '"><span class="r">' + esc(ref) + '</span><span class="t' + (HL[x.id] ? ' v hl-' + HL[x.id] : '') + '" style="display:block;border-radius:6px">' + esc(t) + '</span>' +
            (onglet === 'notes' ? '<span class="sous" style="display:block;margin-top:4px;font-style:italic">' + esc(NOTES[x.id]) + '</span>' : '') + '</a>' +
            '<button class="ib" style="margin-top:8px" data-suppr="' + x.id + '" aria-label="Retirer ' + esc(ref) + '">' + ic('corbeille') + '</button></li>';
        }).join('');
      });
    }
    $('#fav-liste').addEventListener('click', function (e) {
      var b = e.target.closest('[data-suppr]'); if (!b) return;
      var src = onglet === 'fav' ? FAV : onglet === 'hl' ? HL : NOTES;
      delete src[b.dataset.suppr]; store.set(onglet === 'fav' ? 'favoris' : onglet === 'hl' ? 'surlignages' : 'notes', src); rendre();
    });
    $('#fav-copier').onclick = function () { if (lignes.length) copier(lignes.join('\n\n') + '\n\n(Louis Segond 1910)'); else toast('Rien à copier'); };
    rendre();
  };

  /* ================= HISTOIRES ================= */
  function imgPour(ref) {
    var r = lireRef(ref); if (!r) return null;
    var l = IMG_CH[cle(r.b, r.ch)]; return l ? l[0] : null;
  }
  ROUTES.histoires = function () {
    titre('Grandes histoires');
    var f = store.get('filtreHist', 'tout');
    main.innerHTML = '<div class="wrap"><div class="titre-page"><div><h1>Les grandes histoires</h1><p class="sous">' + HISTOIRES.length + ' récits à lire et à raconter, de la création à la Jérusalem céleste.</p></div>' +
      '<div class="seg" role="group">' + [['tout', 'Toutes'], ['at', 'Ancien'], ['nt', 'Nouveau']].map(function (x) { return '<button data-hf="' + x[0] + '" aria-pressed="' + (f === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="grille" id="hist"></div></div>';
    function rendre() {
      $('#hist').innerHTML = HISTOIRES.filter(function (h) { return f === 'tout' || h[3] === f; }).map(function (h) {
        var im = imgPour(h[1]), r = lireRef(h[1]);
        return '<a class="histoire carte" href="' + refHash(r) + '">' +
          (im ? '<div class="img"><img loading="lazy" src="' + esc(im.f) + '" alt=""></div>' : '<div class="img sans" aria-hidden="true">' + esc(h[0].replace(/^(La |Le |Les |L')/, '').charAt(0)) + '</div>') +
          '<div class="c"><b>' + esc(h[0]) + '</b><span>' + esc(h[4]) + '</span><div class="r">' + esc(refNom(r)) + '</div></div></a>';
      }).join('');
    }
    $$('[data-hf]').forEach(function (bt) { bt.onclick = function () { f = bt.dataset.hf; store.set('filtreHist', f); $$('[data-hf]').forEach(function (x) { x.setAttribute('aria-pressed', x === bt); }); rendre(); }; });
    rendre();
  };

  /* ================= PERSONNAGES ================= */
  ROUTES.personnages = function () {
    titre('Personnages');
    main.innerHTML = '<div class="wrap"><div class="titre-page"><div><h1>Personnages de la Bible</h1><p class="sous">' + PERSONNAGES.length + ' hommes et femmes dont la Bible raconte l\'histoire.</p></div>' +
      '<div class="champ" style="min-height:48px;width:min(320px,100%)">' + ic('loupe') + '<input id="p-q" type="search" placeholder="Chercher un nom" aria-label="Chercher un personnage" style="min-height:44px"></div></div>' +
      '<div class="grille" id="persos"></div></div>';
    function rendre(q) {
      q = norm(q || '');
      $('#persos').innerHTML = PERSONNAGES.filter(function (p) { return !q || norm(p[0] + ' ' + p[1]).indexOf(q) >= 0; }).map(function (p) {
        return '<div class="perso carte"><span class="chip ' + p[3] + '">' + (p[3] === 'at' ? 'Ancien Testament' : 'Nouveau Testament') + '</span><p><b>' + esc(p[0]) + '</b></p><p>' + esc(p[1]) + '</p>' +
          '<div class="liens">' + p[2].map(function (r) { return '<a href="' + refHash(r) + '">' + esc(refNom(r)) + '</a>'; }).join('') + '</div></div>';
      }).join('') || '<p class="vide">Aucun personnage trouvé.</p>';
    }
    $('#p-q').oninput = function () { rendre(this.value); };
    rendre();
  };

  /* ================= FRISE ================= */
  ROUTES.frise = function () {
    titre('Frise du temps');
    var html = '', t = null;
    FRISE.forEach(function (x) {
      if (x[4] !== t) { t = x[4]; html += '<li class="sep">' + (t === 'at' ? 'Ancien Testament' : 'Nouveau Testament') + '</li>'; }
      html += '<li class="' + x[4] + '"><span class="d">' + esc(x[0]) + '</span><b>' + esc(x[1]) + '</b><p>' + esc(x[2]) + '</p>' + (x[3] ? '<a href="' + refHash(x[3]) + '">' + esc(refNom(x[3])) + '</a>' : '') + '</li>';
    });
    main.innerHTML = '<div class="wrap narrow"><h1>La frise du temps</h1><p class="sous">Les grandes étapes de l\'histoire biblique. Les dates anciennes sont approximatives.</p><hr class="filet"><ol class="frise">' + html + '</ol></div>';
  };

  /* ================= QUIZ ================= */
  function melanger(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  ROUTES.quiz = function () {
    titre('Quiz biblique');
    var record = store.get('quizRecord', 0);
    main.innerHTML = '<div class="wrap narrow"><h1>Quiz biblique</h1><p class="sous">10 questions tirées au hasard parmi ' + QUIZ.length + '. À jouer seul ou en famille !</p>' +
      '<div class="quiz carte" style="margin-top:20px" id="quiz"><p>Meilleur score : <b>' + record + ' / 10</b></p><button class="btn p" id="q-go">' + ic('play') + 'Commencer</button></div></div>';
    $('#q-go').onclick = partie;
  };
  function partie() {
    var qs = melanger(QUIZ).slice(0, 10), i = 0, score = 0, box = $('#quiz');
    function question() {
      var q = qs[i], choix = melanger(q.slice(1, 5));
      box.innerHTML = '<div class="compte">Question ' + (i + 1) + ' sur 10 · Score : ' + score + '</div><div class="barre" style="margin-top:8px"><i style="width:' + (i * 10) + '%"></i></div>' +
        '<p class="q">' + esc(q[0]) + '</p><div class="choix">' + choix.map(function (c) { return '<button data-c="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div><div id="q-suite"></div>';
      $$('.choix button', box).forEach(function (bt) {
        bt.onclick = function () {
          var bon = bt.dataset.c === q[1];
          if (bon) score++;
          carillon(bon);
          $$('.choix button', box).forEach(function (x) { x.disabled = true; if (x.dataset.c === q[1]) x.classList.add('ok'); else if (x === bt) x.classList.add('ko'); });
          var r = q[5] ? lireRef(q[5]) : null;
          $('#q-suite').innerHTML = '<div class="expl"><b>' + (bon ? 'Bravo !' : 'Pas tout à fait.') + '</b> La réponse est : ' + esc(q[1]) + '.' + (r ? ' <a href="' + refHash(r) + '" target="_self">Lire ' + esc(refNom(r)) + '</a>' : '') + '</div>' +
            '<p><button class="btn p" id="q-next">' + (i < 9 ? 'Question suivante' : 'Voir le résultat') + ic('d') + '</button></p>';
          $('#q-next').onclick = function () { i++; if (i < 10) question(); else fin(); };
          $('#q-next').focus();
        };
      });
    }
    function fin() {
      var rec = store.get('quizRecord', 0), nouveau = score > rec;
      if (nouveau) store.set('quizRecord', score);
      carillon(score >= 5);
      box.innerHTML = '<div class="score">' + score + ' / 10</div><p>' + (score === 10 ? 'Parfait ! Un vrai connaisseur de la Bible.' : score >= 7 ? 'Très bien joué !' : score >= 4 ? 'Pas mal ! Encore un peu de lecture et ce sera parfait.' : 'Courage : chaque partie apprend quelque chose.') +
        (nouveau ? ' <b>Nouveau record !</b>' : '') + '</p><button class="btn p" id="q-re">' + ic('hasard') + 'Rejouer</button>';
      $('#q-re').onclick = partie;
    }
    question();
  }

  /* ================= PLAN DE LECTURE ================= */
  var TOUS_CH = [];
  BOOKS.forEach(function (b) { for (var c = 1; c <= b.nb; c++) TOUS_CH.push([b, c]); });
  var PLANS = {
    annee: { nom: 'Toute la Bible en un an', jours: 365, ch: TOUS_CH },
    nt: { nom: 'Le Nouveau Testament en 90 jours', jours: 90, ch: TOUS_CH.filter(function (x) { return !x[0].at; }) },
    psaumes: { nom: 'Psaumes et Proverbes en 60 jours', jours: 60, ch: TOUS_CH.filter(function (x) { return x[0].slug === 'psaumes' || x[0].slug === 'proverbes'; }) },
    evangiles: { nom: 'Les quatre Évangiles en 30 jours', jours: 30, ch: TOUS_CH.filter(function (x) { return x[0].cat === 'evan'; }) }
  };
  function jourPlan(p, j) { var n = p.ch.length, a = Math.floor((j - 1) * n / p.jours), z = Math.floor(j * n / p.jours); return p.ch.slice(a, z); }
  ROUTES.plan = function () {
    titre('Plan de lecture');
    var etat = store.get('plan', null);
    var html = '<div class="wrap"><h1>Plan de lecture</h1><p class="sous">Choisissez un parcours : chaque jour, quelques chapitres. Les chapitres lus se cochent tout seuls.</p>';
    if (etat && PLANS[etat.id]) {
      var p = PLANS[etat.id];
      var jour = Math.min(p.jours, Math.max(1, Math.floor((Date.now() - etat.debut) / 864e5) + 1));
      var vu = etat.vu || jour;
      if (vu < 1 || vu > p.jours) vu = jour;
      var lus = p.ch.filter(function (x) { return LU[cle(x[0], x[1])]; }).length;
      html += '<div class="carte reprendre" style="display:block"><h2>' + esc(p.nom) + '</h2><p class="sous">Jour ' + jour + ' sur ' + p.jours + ' · ' + pluriel(lus, 'chapitre lu', 'chapitres lus') + ' sur ' + nf(p.ch.length) + '</p>' +
        '<div class="barre" style="margin:10px 0 16px"><i style="width:' + (lus / p.ch.length * 100).toFixed(1) + '%"></i></div>' +
        '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><button class="ib" style="border:1px solid var(--line)" id="pl-prec" aria-label="Jour précédent">' + ic('g') + '</button><h3 style="min-width:7em;text-align:center">Jour ' + vu + (vu === jour ? ' (aujourd\'hui)' : '') + '</h3><button class="ib" style="border:1px solid var(--line)" id="pl-suiv" aria-label="Jour suivant">' + ic('d') + '</button></div>' +
        '<div class="jour">' + jourPlan(p, vu).map(function (x) { return '<a href="#' + x[0].slug + '-' + x[1] + '" class="' + (LU[cle(x[0], x[1])] ? 'lu' : '') + '">' + (LU[cle(x[0], x[1])] ? ic('coche') + ' ' : '') + esc(x[0].nom + ' ' + x[1]) + '</a>'; }).join('') + '</div>' +
        '<p><button class="btn r" id="pl-stop">Arrêter ce plan</button></p></div>';
    } else {
      html += '<div class="grille" style="margin-top:18px">' + Object.keys(PLANS).map(function (id) {
        var p = PLANS[id];
        return '<div class="carte perso"><b>' + esc(p.nom) + '</b><p>' + nf(p.ch.length) + ' chapitres, environ ' + nf(Math.round(p.ch.length / p.jours * 10) / 10) + ' par jour.</p><button class="btn p" data-plan="' + id + '">Commencer</button></div>';
      }).join('') + '</div>';
    }
    html += '<hr class="filet"><h2>Progression par livre</h2><div class="prog-livres" style="margin-top:16px">' + BOOKS.map(function (b) {
      var l = 0; for (var c = 1; c <= b.nb; c++) if (LU[cle(b, c)]) l++;
      return '<div><a href="#livre-' + b.slug + '">' + esc(b.nom) + '</a><span class="compte">' + l + '/' + b.nb + '</span><div class="barre"><i style="width:' + (l / b.nb * 100) + '%"></i></div></div>';
    }).join('') + '</div></div>';
    main.innerHTML = html;
    $$('[data-plan]').forEach(function (bt) { bt.onclick = function () { var d = new Date(); d.setHours(0, 0, 0, 0); store.set('plan', { id: bt.dataset.plan, debut: d.getTime() }); ROUTES.plan(); toast('Plan commencé : bonne lecture !'); }; });
    var st = $('#pl-stop'); if (st) st.onclick = function () {
      ouvrirModal('<h3>Arrêter ce plan ?</h3><p>Les chapitres déjà lus restent cochés.</p><p style="display:flex;gap:10px"><button class="btn r" id="ok-stop">Arrêter le plan</button><button class="btn" data-fermer>Annuler</button></p>',
        function (bx) { $('#ok-stop', bx).onclick = function () { store.set('plan', null); fermerModal(); ROUTES.plan(); }; });
    };
    function changer(d) { var e = store.get('plan'); var p = PLANS[e.id]; var j = Math.min(p.jours, Math.max(1, Math.floor((Date.now() - e.debut) / 864e5) + 1)); e.vu = Math.min(p.jours, Math.max(1, (e.vu || j) + d)); store.set('plan', e); ROUTES.plan(); }
    var a = $('#pl-prec'); if (a) { a.onclick = function () { changer(-1); }; $('#pl-suiv').onclick = function () { changer(1); }; }
  };

  /* ================= GALERIE ================= */
  ROUTES.galerie = function () {
    titre('Galerie de gravures');
    main.innerHTML = '<div class="wrap"><h1>Galerie de gravures</h1><p class="sous">' + (IMAGES.length ? IMAGES.length + ' gravures de Gustave Doré (1866), dans l\'ordre de la Bible. Touchez une image pour l\'agrandir.' : 'Les gravures ne sont pas encore installées.') + '</p>' +
      '<div class="galerie" style="margin-top:20px">' + IMAGES.map(figGalerie).join('') + '</div></div>';
  };

  /* ================= PRIÈRES ================= */
  ROUTES.prieres = function () {
    titre('Prières et textes célèbres');
    main.innerHTML = '<div class="wrap narrow"><h1>Prières et textes célèbres</h1><p class="sous">Les passages que l\'on aime relire, apprendre par cœur ou lire ensemble.</p>' +
      '<div class="filtres">' + TEXTES_CELEBRES.map(function (x, i) { return '<a class="chip" href="#prieres" data-saut="' + i + '">' + esc(x[0]) + '</a>'; }).join('') + '</div><div id="textes"><p class="chargement">Chargement…</p></div></div>';
    var refs = TEXTES_CELEBRES.map(function (x) { return lireRef(x[1]); });
    Promise.all(refs.map(versets)).then(function (all) {
      if (vue.nom !== 'prieres') return;
      $('#textes').innerHTML = TEXTES_CELEBRES.map(function (x, i) {
        return '<section class="passage" id="t' + i + '"><hr class="filet"><h2>' + esc(x[0]) + '</h2><p class="sous"><a href="' + refHash(refs[i]) + '">' + esc(refNom(refs[i])) + '</a></p>' +
          '<div class="versets">' + all[i].map(function (v) { return '<p class="v"><sup>' + v[0] + '</sup>' + esc(v[1]) + '</p>'; }).join('') + '</div>' +
          '<p style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" data-lire="' + i + '">' + ic('ecouter') + 'Écouter</button><button class="btn" data-copie="' + i + '">' + ic('copier') + 'Copier</button></p></section>';
      }).join('');
      $('#textes').onclick = function (e) {
        var l = e.target.closest('[data-lire]'), c = e.target.closest('[data-copie]');
        if (l) { var i = +l.dataset.lire; Voix.lire([{ v: 0, texte: TEXTES_CELEBRES[i][0] + '.' }, { v: 0, texte: refParlee(refs[i]) }].concat(all[i].map(function (v) { return { v: v[0], texte: v[1] }; })), { titre: TEXTES_CELEBRES[i][0] }); }
        if (c) { var j = +c.dataset.copie; copier(TEXTES_CELEBRES[j][0] + '\n\n' + all[j].map(function (v) { return v[1]; }).join('\n') + '\n— ' + refNom(refs[j]) + ' (Louis Segond 1910)'); }
      };
    });
    $('.filtres').onclick = function (e) {
      var a = e.target.closest('[data-saut]'); if (!a) return;
      e.preventDefault(); var s = $('#t' + a.dataset.saut); if (s) s.scrollIntoView({ behavior: 'smooth' });
    };
  };

  /* ================= PLUS (téléphone) ================= */
  ROUTES.plus = function () {
    titre('Plus');
    main.innerHTML = '<div class="wrap"><h1>Plus</h1><div class="plus-menu">' +
      [['', [['favoris', 'etoile', 'Favoris et notes']]],
       ['Découvrir', [['histoires', 'histoire', 'Grandes histoires'], ['personnages', 'gens', 'Personnages'], ['frise', 'frise', 'Frise du temps'],
         ['galerie', 'image', 'Gravures'], ['prieres', 'priere', 'Prières et textes']]],
       ['En famille', [['quiz', 'quiz', 'Quiz biblique'], ['plan', 'plan', 'Plan de lecture']]],
       ['Application', [['installer', 'telecharger', Appli.libelle()], ['reglages', 'reglages', 'Réglages'], ['apropos', 'info', 'À propos']]]].map(function (g) {
        return (g[0] ? '<h2>' + g[0] + '</h2>' : '') + '<ul>' + g[1].map(function (x) { return '<li><a href="#' + x[0] + '"><span class="medaillon">' + ic(x[1]) + '</span>' + x[2] + '</a></li>'; }).join('') + '</ul>';
      }).join('') + '</div></div>';
  };

  /* ================= INSTALLER L'APPLICATION ================= */
  ROUTES.installer = function () {
    titre(Appli.libelle());
    main.innerHTML = Appli.page();
    Appli.etat();
  };

  /* ================= LA NOUVELLE ICÔNE ================= */
  ROUTES.icone = function () {
    titre('La nouvelle icône');
    main.innerHTML = Appli.pageIcone();
  };

  /* ================= RÉGLAGES ================= */
  ROUTES.reglages = function () {
    titre('Réglages');
    function seg(nom, choix) {
      return '<div class="seg" role="group">' + choix.map(function (c) { return '<button data-r="' + nom + '" data-val="' + c[0] + '" aria-pressed="' + (String(R[nom]) === String(c[0])) + '">' + c[1] + '</button>'; }).join('') + '</div>';
    }
    function bascule(nom, titre, aide) { return '<div class="ligne"><label for="r-' + nom + '">' + titre + (aide ? '<small>' + aide + '</small>' : '') + '</label><input type="checkbox" class="interrupteur" id="r-' + nom + '" data-b="' + nom + '"' + (R[nom] ? ' checked' : '') + '></div>'; }
    var voix = Voix.voix(), auto = Voix.meilleure();
    /* « Microsoft Denise Online (Natural) - French (France) » devient « Denise (très naturelle) » */
    var PAYS = { CA: 'Canada', BE: 'Belgique', CH: 'Suisse' };
    function nomCourt(v) { return v.name.replace(/^Microsoft /, '').replace(/\s+-\s+.*$/, '').replace(/\s*\((premium|enhanced|am[ée]lior[ée]+|natural)\)/ig, '').replace(/\s+online$/i, '').trim() || v.name; }
    function nomVoix(v) {
      var q = Voix.qualite(v), m = /^fr[-_]([a-z]{2})/i.exec(v.lang), p = m && PAYS[m[1].toUpperCase()];
      return esc(nomCourt(v) + (p ? ', ' + p : '')) + (q ? ' (' + q + ')' : '');
    }
    function vitesse() { return '× ' + String(R.vitesse).replace('.', ','); }
    /* conseils pour avoir une voix plus naturelle, selon l'appareil */
    var ua = navigator.userAgent || '', belle = auto && /très naturelle|améliorée/.test(Voix.qualite(auto)), conseil = '';
    if (window.AndroidBible || /Android/.test(ua)) conseil = 'Pour une voix plus naturelle : dans les paramètres du téléphone, cherchez « Synthèse vocale », choisissez le moteur de Google, puis installez la voix française (« Installer les données vocales »).';
    else if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) conseil = 'Pour une voix plus douce et plus naturelle : ouvrez Réglages › Accessibilité › Contenu énoncé › Voix › Français, puis téléchargez « Audrey (Premium) » ou « Thomas (Amélioré) ». La Bible la choisira d’elle-même.';
    else if (/Macintosh/.test(ua)) conseil = 'Pour une voix plus naturelle : Réglages Système › Accessibilité › Contenu énoncé › Voix du système › Gérer les voix… › Français, puis téléchargez « Audrey (Premium) » ou « Thomas (Premium) ».';
    else if (/Windows/.test(ua) && !/Edg\//.test(ua)) conseil = 'Pour une voix plus naturelle sur ordinateur : ouvrez La Bible avec Microsoft Edge, qui a des voix françaises très naturelles (Denise, Henri…).';
    main.innerHTML = '<div class="wrap narrow"><h1>Réglages</h1><div class="reg" style="margin-top:20px">' +
      '<section class="carte"><h3>Lecture</h3>' +
      '<div class="ligne"><label for="r-taille">Taille du texte<small id="r-taille-v">' + R.taille + ' points</small></label><input type="range" id="r-taille" min="16" max="34" value="' + R.taille + '"></div>' +
      '<p class="versets' + (R.police === 'sans' ? ' sans' : '') + '" id="r-apercu" style="margin:6px 0 10px">Car Dieu a tant aimé le monde qu’il a donné son Fils unique…</p>' +
      '<div class="ligne"><span>Mise en page</span>' + seg('affichage', [['lignes', 'Un verset par ligne'], ['continu', 'Texte suivi']]) + '</div>' +
      '<div class="ligne"><span>Police</span>' + seg('police', [['serif', 'Classique'], ['sans', 'Moderne']]) + '</div>' +
      bascule('numeros', 'Numéros de versets') + bascule('lettrine', 'Lettrine rouge en début de chapitre') + '</section>' +
      '<section class="carte"><h3>Apparence</h3><div class="ligne"><span>Mode<small>Auto suit le réglage de l\'appareil.</small></span>' + seg('mode', [['auto', 'Auto'], ['jour', 'Jour'], ['nuit', 'Nuit']]) + '</div>' +
      bascule('anim3d', 'Animations 3D', 'La Bible de l’accueil qui bouge et s’ouvre, les pages qui tournent. À couper si le téléphone est lent.') +
      '</section>' +
      '<section class="carte"><h3>Sons</h3>' + bascule('sons', 'Sons d\'ambiance', 'Vent, mer, foule, lyre… selon le chapitre lu.') +
      (Son.volumeLibre ? '<div class="ligne"><label for="r-vol">Volume de l\'ambiance</label><input type="range" id="r-vol" min="0" max="1" step="0.05" value="' + R.volume + '"></div>'
        : '<p class="sous">Sur iPhone et iPad, réglez le volume avec les boutons du téléphone. Pendant la lecture à voix haute, l’ambiance se met en pause.</p>') +
      bascule('effets', 'Effets sonores', 'Page qui tourne, cor (shofar), quiz.') + '</section>' +
      '<section class="carte"><h3>Lecture à voix haute</h3>' +
      (Voix.ok ? '<div class="ligne"><label for="r-voix">Voix<small>Automatique : la plus naturelle de l’appareil.</small></label><select class="s" id="r-voix"><option value="">Automatique' + (auto ? ' (' + esc(nomCourt(auto)) + ')' : '') + '</option>' +
        voix.map(function (v) { return '<option value="' + esc(v.name) + '"' + (v.name === R.voix ? ' selected' : '') + '>' + nomVoix(v) + '</option>'; }).join('') + '</select></div>' +
        (conseil && !belle ? '<p class="sous conseil-voix">' + conseil + '</p>' : '') +
        '<div class="ligne"><label for="r-vit">Vitesse<small id="r-vit-v">' + vitesse() + '</small></label><input type="range" id="r-vit" min="0.6" max="1.6" step="0.1" value="' + R.vitesse + '"></div>' +
        bascule('suite', 'Continuer au chapitre suivant') + bascule('suivre', 'Faire défiler le texte pendant la lecture') +
        '<p><button class="btn" id="r-essai">' + ic('ecouter') + 'Essayer la voix</button></p>' : '<p class="sous">La lecture à voix haute n\'est pas disponible sur cet appareil ou ce navigateur.</p>') + '</section>' +
      '<section class="carte"><h3>' + (Appli.swOk ? 'Mises à jour' : 'Nouveautés') + '</h3>' +
      (Nouveautes.numero ? '<p class="version-ici">Version installée : <b>n° ' + Nouveautes.numero + '</b>' + (Nouveautes.dateVersion ? ', du ' + esc(Nouveautes.dateVersion) : '') + '.</p>' : '') +
      (Appli.swOk ? '<p class="sous">Quand une nouvelle version est publiée, le bouton « Nouvelle mise à jour faite par ' + esc(Nouveautes.auteur) + ' » apparaît : touchez-le pour la recevoir. Le numéro ci-dessus permet de vérifier que chacun a la dernière.</p>' : '') +
      '<p style="display:flex;gap:10px;flex-wrap:wrap">' + (Appli.swOk ? '<button class="btn" type="button" id="r-maj">Vérifier les mises à jour</button>' : '') +
      '<button class="btn" type="button" id="r-nouv">Voir les nouveautés</button>' +
      (Appli.swOk ? '<a class="btn" href="#icone">La nouvelle icône</a>' : '') + '</p></section>' +
      '<section class="carte"><h3>Sauvegarde</h3><p class="sous">Vos favoris, notes, surlignages et chapitres lus restent sur cet appareil. Pour les transférer, copiez la sauvegarde puis collez-la sur l\'autre appareil.</p>' +
      '<p style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" id="r-exp">' + ic('copier') + 'Copier la sauvegarde</button><button class="btn" id="r-imp">Importer une sauvegarde</button><button class="btn r" id="r-raz">Effacer la progression</button></p></section>' +
      '</div></div>';
    $('#r-taille').oninput = function () { R.taille = +this.value; sauverR(); appliquerReglages(); $('#r-taille-v').textContent = R.taille + ' points'; };
    var rv = $('#r-vol'); if (rv) rv.oninput = function () { R.volume = +this.value; sauverR(); Son.volume(); };
    var rm = $('#r-maj'); if (rm) rm.onclick = function () { Appli.verifier(rm); };
    $('#r-nouv').onclick = function () { Nouveautes.montrer(false); };
    var vs = $('#r-voix'); if (vs) vs.onchange = function () { R.voix = this.value; sauverR(); };
    var vt = $('#r-vit'); if (vt) vt.oninput = function () { R.vitesse = +this.value; sauverR(); $('#r-vit-v').textContent = vitesse(); };
    var es = $('#r-essai'); if (es) es.onclick = function () { Voix.lire([{ v: 0, texte: 'Psaume 23.' }, { v: 1, texte: 'L’Éternel est mon berger : je ne manquerai de rien.' }, { v: 2, texte: 'Il me fait reposer dans de verts pâturages, il me dirige près des eaux paisibles.' }], { titre: 'Essai de la voix' }); };
    $$('[data-r]').forEach(function (bt) {
      bt.onclick = function () {
        R[bt.dataset.r] = bt.dataset.val; sauverR(); appliquerReglages();
        $$('[data-r="' + bt.dataset.r + '"]').forEach(function (x) { x.setAttribute('aria-pressed', x === bt); });
        $('#r-apercu').className = 'versets' + (R.police === 'sans' ? ' sans' : '');
      };
    });
    $$('[data-b]').forEach(function (cb) {
      cb.onchange = function () {
        R[cb.dataset.b] = cb.checked; sauverR();
        if (cb.dataset.b === 'sons') { if (R.sons) Son.jouer(Son.voulu() || 'vent'); else Son.couper(true); Son.maj(); }
        if (cb.dataset.b === 'anim3d') appliquerReglages();
      };
    });
    $('#r-exp').onclick = function () { copier(texteSauvegarde(), 'Sauvegarde copiée'); };
    $('#r-imp').onclick = function () {
      ouvrirModal('<h3>Importer une sauvegarde</h3><p class="sous">Collez ici le texte copié depuis l\'autre appareil. Les éléments s\'ajoutent à ceux déjà présents.</p><textarea id="imp-txt"></textarea><p style="display:flex;gap:10px"><button class="btn p" id="imp-ok">Importer</button><button class="btn" data-fermer>Annuler</button></p>',
        function (bx) {
          $('#imp-ok', bx).onclick = function () {
            try {
              var d = JSON.parse($('#imp-txt', bx).value);
              if (d.app !== 'bible-en-famille') throw 0;
              Object.assign(LU, d.lu || {}); Object.assign(FAV, d.favoris || {}); Object.assign(HL, d.surlignages || {}); Object.assign(NOTES, d.notes || {});
              store.set('lu', LU); store.set('favoris', FAV); store.set('surlignages', HL); store.set('notes', NOTES);
              if (d.plan && !store.get('plan', null)) store.set('plan', d.plan);
              if ((d.quizRecord || 0) > store.get('quizRecord', 0)) store.set('quizRecord', d.quizRecord);
              fermerModal(); toast('Sauvegarde importée');
            } catch (e) { toast('Ce texte n\'est pas une sauvegarde valide'); }
          };
        });
    };
    $('#r-raz').onclick = function () {
      ouvrirModal('<h3>Effacer la progression ?</h3><p>Les chapitres marqués comme lus et le plan de lecture seront remis à zéro. Les favoris et les notes sont conservés.</p><p style="display:flex;gap:10px"><button class="btn r" id="raz-ok">Effacer</button><button class="btn" data-fermer>Annuler</button></p>',
        function (bx) { $('#raz-ok', bx).onclick = function () { Object.keys(LU).forEach(function (k) { delete LU[k]; }); store.set('lu', LU); store.set('plan', null); fermerModal(); toast('Progression effacée'); }; });
    };
  };

  /* ================= À PROPOS ================= */
  ROUTES.apropos = function () {
    titre('À propos');
    main.innerHTML = '<div class="wrap narrow"><h1>À propos</h1>' +
      '<p class="resume">Une Bible complète pour la maison : les 66 livres, 1 189 chapitres et 31 170 versets, illustrés par ' + IMAGES.length + ' gravures de Gustave Doré.</p>' +
      '<h3 style="margin-top:26px">Comment s\'en servir</h3><ul>' +
      '<li>Touchez un verset pour le surligner, l\'ajouter aux favoris, écrire une note, le copier ou l\'écouter.</li>' +
      '<li>Sur téléphone, glissez le doigt vers la gauche ou la droite pour changer de chapitre. Sur ordinateur, utilisez les flèches du clavier.</li>' +
      '<li>Le bouton du haut active les sons d\'ambiance, qui changent selon le chapitre.</li>' +
      '<li>Le bouton « Écouter » lit le chapitre à voix haute avec la voix de l\'appareil.</li></ul>' +
      '<h3 style="margin-top:26px">Sources</h3><ul class="credits">' +
      '<li><b>Texte :</b> Louis Segond 1910, domaine public, fichier publié par eBible.org.</li>' +
      '<li><b>Gravures :</b> Gustave Doré, illustrations de la Bible (1866), domaine public. Copies numériques du Projet Gutenberg (livre n° 8710, « The Doré Gallery of Bible Illustrations ») et de Wikimedia Commons. Ce sont de vraies gravures sur bois du XIX<sup>e</sup> siècle, pas des images créées par ordinateur.</li>' +
      '<li><b>Sons d\'ambiance :</b> créés pour cette application avec le générateur d\'effets sonores d\'ElevenLabs (sons produits par intelligence artificielle).</li>' +
      '<li><b>Polices :</b> Alegreya, Alegreya SC et Alegreya Sans (Huerta Tipográfica), licence SIL Open Font.</li>' +
      '<li><b>Voix :</b> synthèse vocale intégrée au navigateur ou au téléphone.</li></ul>' +
      '<p class="sous">Application personnelle et familiale, sans publicité ni compte. Rien n\'est envoyé sur Internet : tout est enregistré sur cet appareil.</p></div>';
  };

  /* démarrage */
  route();
  Nouveautes.demarrer();
})();
