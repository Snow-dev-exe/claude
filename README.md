# La Bible en famille

Une application pour lire toute la Bible (Ancien et Nouveau Testament) sur ordinateur et sur téléphone, illustrée par les vraies gravures de Gustave Doré, avec des sons d'ambiance et la lecture à voix haute.

## Ouvrir l'application

- **Par le lien (téléphone, tablette ou ordinateur)** : https://snow-dev-exe.github.io/claude/
  Ouvrez-le dans Chrome (Android, ordinateur) ou Safari (iPhone), puis touchez « Installer » : La Bible s'ajoute à l'écran d'accueil comme une application et se copie sur l'appareil pour marcher sans Internet. La page « Installer l'application » explique chaque étape.
- **Sur l'ordinateur** : téléchargez ce dossier, puis double-cliquez sur `index.html`. Tout fonctionne sans Internet.
  La version PC envoyée en .zip range l'application dans un dossier `app` et ajoute un fichier « Ouvrir la Bible » à double-cliquer.
- **Sur un téléphone Android** : installez le fichier `La-Bible-en-famille.apk` (voir plus bas). Tout fonctionne sans Internet.

## Application installable (site)

Publié avec GitHub Pages, le site est une application installable (« PWA ») :

- `manifest.webmanifest` : le nom, les couleurs et les icônes. L'écran de lancement est noir, comme l'icône.
- `outils/icones.py` : dessine l'icône (croix blanche sur fond noir, « Bible » en dessous, en EB Garamond, police rangée dans `outils/police-icone`) : `img/icone.svg`, `img/icone-croix-*.png`, la liste des icônes du manifeste et l'icône écrite dans `index.html` et `installer.html` pour l'iPhone. Si le dessin change, changez aussi le nom des fichiers (`NOM`) : Chrome sur Android ne remplace l'icône d'une application installée que si son adresse change. Sur iPhone, l'icône reste celle du jour de l'installation : la page « La nouvelle icône » de l'application (`#icone`, lien dans Réglages) explique comment l'ajouter à nouveau sans perdre ses favoris.
- `installer.html` : page d'installation sur l'écran d'accueil. Elle n'est pas dans la liste de `sw.js` : elle vient toujours d'Internet, avec la dernière icône, même sur un téléphone qui a une ancienne version en mémoire. Ouverte depuis l'icône de l'écran d'accueil, elle mène directement à la Bible.
- `sw.js` : garde une copie de chaque fichier sur l'appareil. L'application s'ouvre et se lit sans Internet, sons compris. Chaque fichier reçu est vérifié (son empreinte doit être celle de la liste) : juste après une publication, le réseau peut encore rendre l'ancien fichier, et une copie fausse n'est jamais gardée. Une nouvelle version ne s'installe que si tout le cœur de l'application est arrivé juste ; sinon l'ancienne reste en service et l'application réessaie à la vérification suivante.
- `outils/hors_ligne.py` : met à jour dans `sw.js` la liste des fichiers et leurs empreintes. **À relancer après chaque modification** (`python3 outils/hors_ligne.py`) : la nouvelle version s'installe alors toute seule chez chacun, en ne retéléchargeant que les fichiers modifiés.
- `.nojekyll` : GitHub Pages sert les fichiers tels quels.
- **iPhone et iPad** : l'icône de l'écran d'accueil est écrite dans `index.html` (iOS 27 ne la chargeait plus et affichait une simple lettre). La barre d'état est en style `default` avec une bande opaque fixée en haut (`.bord-haut`) : sans elle, iOS 26 et 27 floutent le haut de l'application installée et laissent un vide en bas. Le guide d'installation s'adapte au navigateur (Safari, Chrome, ou une application comme Snapchat, Instagram ou Discord, d'où il faut d'abord passer dans Safari).
- **Mises à jour** : l'application installée cherche une nouvelle version à chaque ouverture, à chaque retour dans l'application (au plus une fois par minute) et toutes les 5 minutes, si le téléphone a Internet. Dès qu'une nouvelle version arrive, le bouton « Nouvelle mise à jour faite par Mylan » apparaît en bas de l'écran ; en le touchant, la nouvelle version se charge et ses nouveautés s'affichent une à une. Rien ne se recharge sans qu'on ait touché le bouton. Le bouton n'apparaît qu'une fois la nouvelle version entièrement arrivée et vérifiée.
- **Journal des nouveautés** : `js/nouveautes.js`, la mise à jour la plus récente en premier. **À chaque version publiée, ajoutez une entrée en haut** (`id` + 1, date, auteur, changements) : ce sont ces lignes qui s'affichent après la mise à jour. Sans nouvelle entrée, la fenêtre indique « Petites améliorations et corrections ». Dans Réglages, « Mises à jour » affiche le numéro de la version installée (l'`id` de la première entrée), permet de vérifier tout de suite et de revoir toutes les nouveautés.

Le service worker et le manifeste ne sont activés que sur le site (adresse en https). La version en fichier, l'APK et l'aperçu sur claude.ai n'en dépendent pas.

## Version Android

Le dossier `android/` contient une petite application Android qui affiche cette même page, rangée dans l'APK :

- `MainActivity.java` : la fenêtre de l'application, la voix française du téléphone pour la lecture à voix haute, le presse-papiers, le bouton retour (il ferme d'abord le verset choisi, la fenêtre ou la gravure ouverte) et la couleur des barres du téléphone.
- `android.js` : ajouté seulement dans l'APK, avant `js/app.js` ; il branche la page sur la voix et le presse-papiers du téléphone.
- `construire.sh` : fabrique et signe l'APK (outils d'Ubuntu : `android-sdk-platform-23`, `aapt`, `zipalign`, `apksigner`, `dalvik-exchange`, et un JDK).

Une mise à jour ne s'installe par-dessus l'ancienne version que si elle est signée avec la même clé. Sinon, il faut désinstaller l'ancienne après avoir copié sa sauvegarde (Réglages › Sauvegarde).

## Ce qu'elle contient

- Les 66 livres, 1 189 chapitres et 31 170 versets de la Bible Louis Segond 1910.
- 102 gravures de Gustave Doré (1866), affichées à côté des chapitres qu'elles illustrent, et une galerie.
- 13 sons d'ambiance qui changent selon le chapitre (vent du désert, mer, foule, lyre, bataille…), un cor (shofar) pour certains passages et le bruit de la page qui tourne.
- La lecture à voix haute du chapitre, verset par verset, avec la voix de l'appareil.
- Favoris, surlignage en quatre couleurs, notes personnelles, copie des versets.
- Recherche dans toute la Bible, par mot, par phrase entre guillemets ou par référence (« Jean 3:16 », « Ps 23 »).
- 50 grandes histoires, 40 personnages, une frise du temps, 12 prières et textes célèbres.
- Un quiz biblique de 68 questions et quatre plans de lecture (la Bible en un an, le Nouveau Testament en 90 jours…).
- Réglages : taille du texte, police, mode jour ou nuit, volume, voix et vitesse, sauvegarde à copier d'un appareil à l'autre, mises à jour et nouveautés.

## Sources

- **Texte** : Louis Segond 1910, domaine public, fichier publié par eBible.org.
- **Gravures** : Gustave Doré, domaine public. Copies numériques du Projet Gutenberg (livre n° 8710) et de Wikimedia Commons.
- **Sons d'ambiance** : créés avec le générateur d'effets sonores d'ElevenLabs (sons produits par intelligence artificielle).
- **Polices** : Alegreya, Alegreya SC et Alegreya Sans (Huerta Tipográfica), licence SIL Open Font (voir le dossier `fonts`). Le mot « Bible » de l'icône est dessiné avec EB Garamond (`outils/police-icone`, même licence).

## Organisation des fichiers

- `index.html`, `css/app.css`, `js/app.js` : l'application.
- `js/livres.js`, `js/contenu.js`, `js/ambiances.js`, `js/images.js` : les livres, les histoires, le quiz, les sons et les gravures.
- `data/text/01.js` à `66.js` : le texte biblique, un fichier par livre.
- `img/`, `audio/`, `fonts/` : gravures, sons et polices.
- `manifest.webmanifest`, `sw.js`, `outils/` : l'application installable (voir plus haut).
- `android/` : la version Android (voir plus haut).
