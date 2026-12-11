/* Page de couverture : fond noir, croix blanche, « Bible ».
   Ce petit script est lu avant l'affichage de la page, pour que la couverture
   apparaisse tout de suite (ou pas du tout) sans clignoter. app.js l'ouvre ensuite. */
(function () {
  var montrer = true;
  try {
    var r = JSON.parse(localStorage.getItem('bible.reglages') || '{}');
    if (r && r.couverture === false) montrer = false;
  } catch (e) {}
  /* un lien vers un chapitre ou une page précise s'ouvre directement */
  var h = location.hash.replace(/^#/, '');
  if (h && h !== 'accueil') montrer = false;
  var html = document.documentElement;
  if (!montrer) { html.classList.add('sans-couverture'); return; }
  var m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute('content', '#000000');
  /* charger tout de suite la police du titre */
  try { if (document.fonts && document.fonts.load) document.fonts.load('400 1em "EB Garamond"', 'Bible'); } catch (e) {}
  /* filet de sécurité : si l'application ne prend pas la main, on retire la couverture */
  setTimeout(function () {
    var el = document.getElementById('couverture');
    if (el && !el.hasAttribute('data-geree')) el.classList.add('ferme');
  }, 12000);
})();
