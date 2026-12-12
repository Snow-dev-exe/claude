/* La Bible en famille : fonctionnement sans internet (« service worker » du site).
   Le navigateur garde une copie de chaque fichier de l'application : une fois installée,
   elle s'ouvre et se lit même hors ligne. La liste des fichiers ci-dessous est produite par
   « python3 outils/hors_ligne.py » : relancez-le après chaque modification d'un fichier,
   la nouvelle version s'installe alors toute seule chez chacun. */
'use strict';

/* <liste> */
var VERSION = 'cec4e34794a3';
var TAILLE = 22724894;
var COEUR = ["index.html", "manifest.webmanifest", "css/app.css", "js/ambiances.js", "js/app.js", "js/contenu.js", "js/images.js", "js/livres.js", "js/nouveautes.js", "data/chapitres.js", "fonts/alegreya-latin-400-italic.woff2", "fonts/alegreya-latin-400-normal.woff2", "fonts/alegreya-latin-500-normal.woff2", "fonts/alegreya-latin-700-normal.woff2", "fonts/alegreya-sans-latin-400-normal.woff2", "fonts/alegreya-sans-latin-500-normal.woff2", "fonts/alegreya-sans-latin-700-normal.woff2", "fonts/alegreya-sc-latin-500-normal.woff2", "img/icone.svg"];
var FICHIERS = [
  ["index.html", "bed4a9a8c9"],
  ["manifest.webmanifest", "dc331a03a9"],
  ["css/app.css", "c920d27682"],
  ["js/ambiances.js", "b2a4687964"],
  ["js/app.js", "70a7553f7b"],
  ["js/contenu.js", "cbe3431875"],
  ["js/images.js", "714e250615"],
  ["js/livres.js", "2f84e84bfa"],
  ["js/nouveautes.js", "2a156b3719"],
  ["data/chapitres.js", "9fed119596"],
  ["fonts/alegreya-latin-400-italic.woff2", "9be8976a11"],
  ["fonts/alegreya-latin-400-normal.woff2", "7cbcf38a5e"],
  ["fonts/alegreya-latin-500-normal.woff2", "53addbca37"],
  ["fonts/alegreya-latin-700-normal.woff2", "1c582501ce"],
  ["fonts/alegreya-sans-latin-400-normal.woff2", "b2a5a35a25"],
  ["fonts/alegreya-sans-latin-500-normal.woff2", "55b61d22cc"],
  ["fonts/alegreya-sans-latin-700-normal.woff2", "5acd19a588"],
  ["fonts/alegreya-sc-latin-500-normal.woff2", "98b4a138b6"],
  ["img/icone.svg", "81afd0c395"],
  ["data/text/01.js", "c86fba3bd9"],
  ["data/text/02.js", "46c22335d4"],
  ["data/text/03.js", "2db17451be"],
  ["data/text/04.js", "ff1fa08a40"],
  ["data/text/05.js", "18f4f05752"],
  ["data/text/06.js", "4b709290ec"],
  ["data/text/07.js", "794fcf9668"],
  ["data/text/08.js", "73fa1482e7"],
  ["data/text/09.js", "0bfb65b2a6"],
  ["data/text/10.js", "459483d0df"],
  ["data/text/11.js", "f3dda084f3"],
  ["data/text/12.js", "c4d28d3abb"],
  ["data/text/13.js", "63a4b48165"],
  ["data/text/14.js", "fbb4c93cf5"],
  ["data/text/15.js", "68d85f9eff"],
  ["data/text/16.js", "d34721883f"],
  ["data/text/17.js", "2eb5a6a40e"],
  ["data/text/18.js", "e2df595325"],
  ["data/text/19.js", "8b31301c42"],
  ["data/text/20.js", "57d6e8f3cb"],
  ["data/text/21.js", "90c5323542"],
  ["data/text/22.js", "6178867d0a"],
  ["data/text/23.js", "18f7726c95"],
  ["data/text/24.js", "ac20cb5bc2"],
  ["data/text/25.js", "d48d9b04ad"],
  ["data/text/26.js", "2f56f80daa"],
  ["data/text/27.js", "daced3899f"],
  ["data/text/28.js", "5e288c0e47"],
  ["data/text/29.js", "befe0e63f4"],
  ["data/text/30.js", "eb62dc6092"],
  ["data/text/31.js", "ef54bfd4b9"],
  ["data/text/32.js", "1a7813018c"],
  ["data/text/33.js", "ae5fe6ef95"],
  ["data/text/34.js", "ea36df8974"],
  ["data/text/35.js", "ce48fa2b3b"],
  ["data/text/36.js", "9e39caca05"],
  ["data/text/37.js", "4c4817bfdc"],
  ["data/text/38.js", "c53a7fd4d4"],
  ["data/text/39.js", "21d1830512"],
  ["data/text/40.js", "cf3f2c7623"],
  ["data/text/41.js", "ae99e89996"],
  ["data/text/42.js", "a2baba3119"],
  ["data/text/43.js", "52c8560d4e"],
  ["data/text/44.js", "f2b1fef15b"],
  ["data/text/45.js", "25451e4957"],
  ["data/text/46.js", "aa52bd1aa3"],
  ["data/text/47.js", "8a301c57a8"],
  ["data/text/48.js", "1e797dc3a0"],
  ["data/text/49.js", "f8587ca608"],
  ["data/text/50.js", "4c1b2839a9"],
  ["data/text/51.js", "ff2fc69093"],
  ["data/text/52.js", "5e338e5b30"],
  ["data/text/53.js", "8af3fb30e1"],
  ["data/text/54.js", "f45af9f52c"],
  ["data/text/55.js", "f07a4d095b"],
  ["data/text/56.js", "5c390344fb"],
  ["data/text/57.js", "47c875fe10"],
  ["data/text/58.js", "c135b3253c"],
  ["data/text/59.js", "6fad6fa7f4"],
  ["data/text/60.js", "ab697929bc"],
  ["data/text/61.js", "0a1ff8d3b1"],
  ["data/text/62.js", "daa59af9a8"],
  ["data/text/63.js", "de40c8ee52"],
  ["data/text/64.js", "a87c0f32e4"],
  ["data/text/65.js", "aef0ea2616"],
  ["data/text/66.js", "c17eea2812"],
  ["img/dore-001.jpg", "3e79e93296"],
  ["img/dore-002.jpg", "e0543f95ec"],
  ["img/dore-003.jpg", "67970c6b7f"],
  ["img/dore-004.jpg", "6ed4336877"],
  ["img/dore-005.jpg", "c6727f370f"],
  ["img/dore-006.jpg", "e64e60e9c1"],
  ["img/dore-007.jpg", "c3379aaea5"],
  ["img/dore-008.jpg", "08f262241a"],
  ["img/dore-009.jpg", "f00a6e295e"],
  ["img/dore-010.jpg", "b435832642"],
  ["img/dore-011.jpg", "ef5bd91f34"],
  ["img/dore-012.jpg", "883283d270"],
  ["img/dore-013.jpg", "0c37f9a116"],
  ["img/dore-014.jpg", "e00c311928"],
  ["img/dore-015.jpg", "1dd6fd30a6"],
  ["img/dore-016.jpg", "231e1f9a76"],
  ["img/dore-017.jpg", "c0421b8a02"],
  ["img/dore-018.jpg", "fd39d20ddd"],
  ["img/dore-019.jpg", "72a7df9260"],
  ["img/dore-020.jpg", "cdedff8e48"],
  ["img/dore-021.jpg", "f548ad61de"],
  ["img/dore-022.jpg", "e46790e071"],
  ["img/dore-023.jpg", "29ad83b2e4"],
  ["img/dore-024.jpg", "6bd049c1a2"],
  ["img/dore-025.jpg", "ebd9545950"],
  ["img/dore-026.jpg", "398b8736eb"],
  ["img/dore-027.jpg", "247becd6e1"],
  ["img/dore-028.jpg", "6f61295179"],
  ["img/dore-029.jpg", "d558d42f00"],
  ["img/dore-030.jpg", "3fe74719d8"],
  ["img/dore-031.jpg", "eda62f967b"],
  ["img/dore-032.jpg", "3b73595771"],
  ["img/dore-033.jpg", "4f9353d901"],
  ["img/dore-034.jpg", "8df0fe01a5"],
  ["img/dore-035.jpg", "cb57401af7"],
  ["img/dore-036.jpg", "d4a7aa5cae"],
  ["img/dore-037.jpg", "acce5533b4"],
  ["img/dore-038.jpg", "f328239274"],
  ["img/dore-039.jpg", "ca6b80857d"],
  ["img/dore-040.jpg", "0d52f98a1c"],
  ["img/dore-041.jpg", "d82a5bd0b6"],
  ["img/dore-042.jpg", "d619009f12"],
  ["img/dore-043.jpg", "3b4431320c"],
  ["img/dore-044.jpg", "6b91025d28"],
  ["img/dore-045.jpg", "4b0c1ad6f3"],
  ["img/dore-046.jpg", "b639f722ea"],
  ["img/dore-047.jpg", "8fcbfbcbcc"],
  ["img/dore-048.jpg", "9414a531a8"],
  ["img/dore-049.jpg", "da7c13af2f"],
  ["img/dore-050.jpg", "1014b619da"],
  ["img/dore-051.jpg", "e444753399"],
  ["img/dore-052.jpg", "e4d9f2b6a9"],
  ["img/dore-053.jpg", "4a5545505f"],
  ["img/dore-054.jpg", "3a3078bc2f"],
  ["img/dore-057.jpg", "3348ec2649"],
  ["img/dore-058.jpg", "758ea03b88"],
  ["img/dore-059.jpg", "a15fd2769d"],
  ["img/dore-060.jpg", "11c258bf4c"],
  ["img/dore-061.jpg", "712a96d229"],
  ["img/dore-062.jpg", "3265eebd5c"],
  ["img/dore-063.jpg", "851ea9588a"],
  ["img/dore-064.jpg", "4f9ad8371d"],
  ["img/dore-065.jpg", "c8eca5e7b9"],
  ["img/dore-066.jpg", "d92ffae99a"],
  ["img/dore-067.jpg", "ad65a667cf"],
  ["img/dore-068.jpg", "620858e15c"],
  ["img/dore-069.jpg", "bb8ac01eeb"],
  ["img/dore-070.jpg", "4e56c4ffb1"],
  ["img/dore-071.jpg", "309101834c"],
  ["img/dore-072.jpg", "d1a25bfed1"],
  ["img/dore-073.jpg", "8e297cdec2"],
  ["img/dore-074.jpg", "889e3daf33"],
  ["img/dore-075.jpg", "6aa3dda312"],
  ["img/dore-076.jpg", "4e2df86756"],
  ["img/dore-077.jpg", "26322729dc"],
  ["img/dore-078.jpg", "b7c9356073"],
  ["img/dore-079.jpg", "f81ee35a07"],
  ["img/dore-080.jpg", "ed89475c26"],
  ["img/dore-081.jpg", "8be12d1c04"],
  ["img/dore-082.jpg", "6b8c286168"],
  ["img/dore-083.jpg", "cd8643b2eb"],
  ["img/dore-084.jpg", "e75f6e0630"],
  ["img/dore-085.jpg", "4d610bf31d"],
  ["img/dore-086.jpg", "f5a8f9b601"],
  ["img/dore-087.jpg", "f44c76fd8e"],
  ["img/dore-088.jpg", "c0d4e6578e"],
  ["img/dore-089.jpg", "c94715185a"],
  ["img/dore-090.jpg", "84eff3c15f"],
  ["img/dore-091.jpg", "dc63a0eed6"],
  ["img/dore-092.jpg", "0d2a7a891f"],
  ["img/dore-093.jpg", "5a21dbae96"],
  ["img/dore-094.jpg", "6e689fddf5"],
  ["img/dore-095.jpg", "16c38b39b9"],
  ["img/dore-096.jpg", "a20916bbdf"],
  ["img/dore-097.jpg", "71b8b926f2"],
  ["img/dore-098.jpg", "1e1c5acfbe"],
  ["img/dore-099.jpg", "0a833678cc"],
  ["img/dore-100.jpg", "aba5cede06"],
  ["img/w-0baa65beae.jpg", "dbb082a56c"],
  ["img/w-2828c5e815.jpg", "c405aa863b"],
  ["img/w-7e80270d7b.jpg", "0a22ff143f"],
  ["img/w-effd87d352.jpg", "66e329ad17"],
  ["img/icone-croix-192.png", "9dcfda3a7f"],
  ["img/icone-croix-512.png", "e105cf0aac"],
  ["img/icone-croix-iphone-180.png", "c88065c8b0"],
  ["img/icone-croix-masque-192.png", "c154905e94"],
  ["img/icone-croix-masque-512.png", "8826724dc4"],
  ["audio/bataille.mp3", "b0cb074766"],
  ["audio/feu.mp3", "85358cc071"],
  ["audio/foule.mp3", "15c41b365b"],
  ["audio/jardin.mp3", "087a1853ae"],
  ["audio/lyre.mp3", "19d1d22406"],
  ["audio/mer.mp3", "08ffc314e1"],
  ["audio/moutons.mp3", "7b6d5a561e"],
  ["audio/nuit.mp3", "1ba746f7f3"],
  ["audio/orage.mp3", "96b053d955"],
  ["audio/page.mp3", "0a48db4fb2"],
  ["audio/riviere.mp3", "28ab98a016"],
  ["audio/shofar.mp3", "221357b5fe"],
  ["audio/tempete.mp3", "c431a418f4"],
  ["audio/temple.mp3", "417c23d070"],
  ["audio/vent.mp3", "4746cea9ac"]
];
/* </liste> */

var BASE = new URL('./', self.location.href).href;          /* dossier du site, ex. https://…/claude/ */
var CACHE = 'bible-en-famille ' + new URL(BASE).pathname;  /* un seul cache, propre à ce dossier */
var REV = {};
FICHIERS.forEach(function (f) { REV[f[0]] = f[1]; });

/* adresse de la copie d'un fichier dans sa version actuelle (le ?v= évite aussi les vieilles copies du réseau) */
function cle(p) { return BASE + p + '?v=' + REV[p]; }

/* adresse demandée → chemin d'un fichier de l'application, ou null */
function chemin(url) {
  if (url.indexOf(BASE) !== 0) return null;
  var p = url.slice(BASE.length).replace(/[?#].*$/, '');
  if (p === '' || p.charAt(p.length - 1) === '/') p += 'index.html';
  return Object.prototype.hasOwnProperty.call(REV, p) ? p : null;
}

/* Chaque fichier reçu est vérifié : son empreinte doit être celle de la liste ci-dessus.
   Juste après une publication, le réseau (cache du serveur, de l'opérateur…) peut encore
   rendre l'ancien fichier sous la nouvelle adresse : le téléphone affichait alors « mis à jour »
   en gardant l'ancienne version. Une copie qui n'est pas la bonne n'est jamais gardée. */
function empreinte(buf) {
  return crypto.subtle.digest('SHA-256', buf).then(function (h) {
    var o = new Uint8Array(h), s = '';
    for (var i = 0; i < 5; i++) s += (o[i] < 16 ? '0' : '') + o[i].toString(16);
    return s;
  });
}
function conforme(r, p) {
  if (!self.crypto || !crypto.subtle) return Promise.resolve(true);
  return r.clone().arrayBuffer().then(empreinte).then(function (h) { return h === REV[p]; });
}
function recevoir(url) {
  return fetch(url, { cache: 'no-store' }).then(function (r) {
    if (r.status !== 200) throw new Error(url + ' : ' + r.status);
    return r;
  });
}
/* télécharge la version actuelle d'un fichier ; si le réseau rend une ancienne copie,
   on redemande à une adresse jamais vue (qui oblige les caches à aller la chercher) */
function telecharger(c, p) {
  return recevoir(cle(p)).then(function (r) {
    return conforme(r, p).then(function (ok) {
      if (ok) return r;
      return recevoir(cle(p) + '&t=' + Date.now()).then(function (r2) {
        return conforme(r2, p).then(function (ok2) {
          if (!ok2) throw new Error(p + ' : le réseau rend encore une ancienne copie');
          return r2;
        });
      });
    });
  }).then(function (r) {
    return c.put(cle(p), r.clone()).then(function () { return r; });
  });
}

/* copies réparées pendant l'installation : mises en place seulement à l'activation,
   pour que la version en service ne mélange jamais anciens et nouveaux fichiers */
var REPAREES = CACHE + ' (réparées)';

/* installation d'une nouvelle version : tout le cœur de l'application doit être là et juste,
   sinon l'installation échoue, l'ancienne version reste en service et on réessaiera plus tard */
self.addEventListener('install', function (e) {
  e.waitUntil(caches.delete(REPAREES).then(function () {
    return Promise.all([caches.open(CACHE), caches.open(REPAREES)]);
  }).then(function (cs) {
    var c = cs[0], rep = cs[1];
    return Promise.all(COEUR.map(function (p) {
      return c.match(cle(p)).then(function (r) {
        if (!r) return telecharger(c, p);   /* adresse nouvelle : la version en service ne la lit pas */
        return conforme(r, p).then(function (ok) { if (!ok) return telecharger(rep, p); });
      });
    }));
  }).then(function () { return self.skipWaiting(); }));
});

/* nouvelle version : on met en place les copies réparées,
   puis on oublie les copies des fichiers qui ont changé ou disparu */
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return caches.has(REPAREES).then(function (a) {
      if (!a) return;
      return caches.open(REPAREES).then(function (rep) {
        return rep.keys().then(function (reqs) {
          return Promise.all(reqs.map(function (q) {
            return rep.match(q).then(function (r) { if (r) return c.put(q, r); });
          }));
        });
      }).then(function () { return caches.delete(REPAREES); });
    }).then(function () { return c.keys(); }).then(function (reqs) {
      var garder = {};
      FICHIERS.forEach(function (f) { garder[cle(f[0])] = true; });
      return Promise.all(reqs.map(function (r) { if (!garder[r.url]) return c.delete(r); }));
    });
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var p = chemin(req.url);
  if (!p) return;
  var plage = req.headers.get('range');
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(cle(p)).then(function (r) {
      if (r) return plage ? morceau(r, plage) : r;
      if (plage) return fetch(req);
      return telecharger(c, p).catch(function () { return fetch(req); });
    });
  }));
});

/* les sons sont demandés par morceaux (Safari l'exige) : on découpe la copie complète */
function morceau(r, plage) {
  var m = /^bytes=(\d*)-(\d*)$/.exec(plage.replace(/\s+/g, ''));
  if (!m || (m[1] === '' && m[2] === '')) return r;
  return r.blob().then(function (b) {
    var n = b.size, debut, fin;
    if (m[1] === '') { debut = Math.max(0, n - Number(m[2])); fin = n - 1; }
    else { debut = Number(m[1]); fin = m[2] === '' ? n - 1 : Math.min(Number(m[2]), n - 1); }
    if (debut >= n || debut > fin) {
      return new Response('', { status: 416, statusText: 'Range Not Satisfiable', headers: { 'Content-Range': 'bytes */' + n } });
    }
    return new Response(b.slice(debut, fin + 1), {
      status: 206, statusText: 'Partial Content',
      headers: {
        'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream',
        'Content-Range': 'bytes ' + debut + '-' + fin + '/' + n,
        'Content-Length': String(fin - debut + 1),
        'Accept-Ranges': 'bytes'
      }
    });
  });
}

/* messages de la page : « etat » (où en est la copie) et « tout » (tout copier pour le hors-ligne) */
var tache = null;
self.addEventListener('message', function (e) {
  var d = e.data || {};
  if (d.type === 'tout') e.waitUntil(toutCopier());
  else if (d.type === 'etat') e.waitUntil(etat().then(diffuser));
});

function diffuser(m) {
  return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    cs.forEach(function (c) { c.postMessage(m); });
  });
}

function dejaLa(c) {
  return c.keys().then(function (reqs) {
    var la = {};
    reqs.forEach(function (r) { la[r.url] = true; });
    return la;
  });
}

function etat() {
  return caches.open(CACHE).then(dejaLa).then(function (la) {
    var fait = FICHIERS.filter(function (f) { return la[cle(f[0])]; }).length;
    return { type: 'hors-ligne', fait: fait, total: FICHIERS.length, taille: TAILLE, enCours: !!tache, version: VERSION };
  });
}

function toutCopier() {
  if (tache) return tache;
  tache = caches.open(CACHE).then(function (c) {
    return dejaLa(c).then(function (la) {
      var reste = FICHIERS.map(function (f) { return f[0]; }).filter(function (p) { return !la[cle(p)]; });
      var total = FICHIERS.length, fait = total - reste.length, rates = 0, dernier = 0;
      function signaler() {
        var t = Date.now();
        if (t - dernier < 400) return;
        dernier = t;
        diffuser({ type: 'hors-ligne', fait: fait, total: total, taille: TAILLE, rates: rates, enCours: true, version: VERSION });
      }
      function suivant() {
        var p = reste.shift();
        if (!p) return Promise.resolve();
        return telecharger(c, p).then(function () { fait++; }, function () { rates++; }).then(function () { signaler(); return suivant(); });
      }
      diffuser({ type: 'hors-ligne', fait: fait, total: total, taille: TAILLE, rates: 0, enCours: reste.length > 0, version: VERSION });
      return Promise.all([suivant(), suivant(), suivant(), suivant()]).then(function () {
        return { type: 'hors-ligne', fait: fait, total: total, taille: TAILLE, rates: rates, enCours: false, fini: true, version: VERSION };
      });
    });
  }).then(function (bilan) {
    tache = null;
    return diffuser(bilan);
  }, function () { tache = null; });
  return tache;
}
