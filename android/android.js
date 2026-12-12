/* La Bible en famille, version Android.
   Ce fichier n'est mis que dans l'application Android (android/construire.sh l'ajoute avant js/app.js).
   Il relie la page au téléphone (objet window.AndroidBible, voir MainActivity.java) :
   - la lecture à voix haute utilise la voix française du téléphone ;
   - « Copier » passe par le presse-papiers du téléphone ;
   - les barres du téléphone prennent les couleurs du thème (jour ou nuit). */
(function () {
  'use strict';
  var A = window.AndroidBible;
  if (!A) return;

  /* ---------- lecture à voix haute ---------- */
  var enCours = {}, n = 0, echecs = 0;
  var VOIX = [{ name: 'Voix du téléphone', lang: 'fr-FR', voiceURI: 'android', localService: true, 'default': true }];

  function Enonce(texte) {
    this.text = texte == null ? '' : String(texte);
    this.lang = 'fr-FR'; this.rate = 1; this.pitch = 1; this.volume = 1; this.voice = null;
    this.onstart = null; this.onend = null; this.onerror = null;
    this.onboundary = null; this.onpause = null; this.onresume = null; this.onmark = null;
  }
  function signaler(u, type, champs) {
    var f = u['on' + type];
    if (typeof f !== 'function') return;
    var e = { type: type, utterance: u, charIndex: 0, elapsedTime: 0 };
    if (champs) Object.keys(champs).forEach(function (k) { e[k] = champs[k]; });
    try { f.call(u, e); } catch (x) { setTimeout(function () { throw x; }); }
  }
  var synth = {
    speaking: false, pending: false, paused: false, onvoiceschanged: null,
    getVoices: function () { return VOIX.slice(); },
    speak: function (u) {
      var id = 'u' + (++n), v = Number(u.rate);
      enCours[id] = u; synth.speaking = true;
      A.parler(String(u.text), v > 0 ? v : 1, id);
    },
    /* comme dans un navigateur, rien n'est signalé tout de suite pour une phrase annulée */
    cancel: function () { enCours = {}; synth.speaking = false; A.arreter(); },
    pause: function () { synth.cancel(); },
    resume: function () {},
    addEventListener: function () {},
    removeEventListener: function () {},
    dispatchEvent: function () { return true; }
  };
  function indisponible(u) {
    signaler(u, 'error', { error: 'canceled' });
    document.dispatchEvent(new CustomEvent('voix-indisponible'));
  }
  /* appelé par le téléphone : 'start', 'end', 'error' ou 'indisponible' */
  window.__bibleVoix = function (id, type) {
    var u = enCours[id];
    if (!u) return;
    if (type === 'start') { signaler(u, 'start'); return; }
    delete enCours[id];
    synth.speaking = Object.keys(enCours).length > 0;
    if (type === 'end') { echecs = 0; signaler(u, 'end'); return; }
    if (type === 'indisponible') { echecs = 0; indisponible(u); return; }
    /* deux erreurs de suite : la voix ne marche pas, on s'arrête au lieu de sauter tous les versets */
    if (++echecs >= 2) { echecs = 0; indisponible(u); return; }
    signaler(u, 'error', { error: 'synthesis-failed' });
  };
  try {
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true, writable: true });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Enonce, configurable: true, writable: true });
  } catch (e) {}

  /* ---------- presse-papiers ---------- */
  if (A.copier) {
    var presse = {
      writeText: function (t) {
        try { A.copier(String(t)); return Promise.resolve(); } catch (e) { return Promise.reject(e); }
      }
    };
    try { Object.defineProperty(navigator, 'clipboard', { value: presse, configurable: true }); } catch (e) {}
  }

  /* ---------- couleurs des barres du téléphone ---------- */
  function hex(c) {
    c = String(c || '').trim();
    var m = /^#([0-9a-f]{6})$/i.exec(c);
    if (m) return '#' + m[1].toLowerCase();
    m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(c);
    if (m) return ('#' + m[1] + m[1] + m[2] + m[2] + m[3] + m[3]).toLowerCase();
    m = /^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i.exec(c);
    if (m) return '#' + [m[1], m[2], m[3]].map(function (x) { return ('0' + Math.min(255, +x).toString(16)).slice(-2); }).join('');
    return '';
  }
  var derniere = '';
  function couleurs() {
    if (!A.couleurs) return;
    var cs = getComputedStyle(document.documentElement);
    var haut = hex(cs.getPropertyValue('--barre')), bas = hex(cs.getPropertyValue('--barre-bas')) || hex(cs.getPropertyValue('--surface'));
    if (!haut || !bas || haut + bas === derniere) return;
    derniere = haut + bas;
    A.couleurs(haut, bas);
  }
  function suivre() {
    couleurs();
    try { new MutationObserver(couleurs).observe(document.documentElement, { attributes: true }); } catch (e) {}
    try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', couleurs); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', suivre);
  else suivre();
})();
