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

- `manifest.webmanifest` : le nom, les couleurs et les icônes (`img/app-*.png`). L'écran de lancement est noir, comme la couverture.
- `sw.js` : garde une copie de chaque fichier sur l'appareil. L'application s'ouvre et se lit sans Internet, sons compris.
- `outils/hors_ligne.py` : met à jour dans `sw.js` la liste des fichiers et leurs empreintes. **À relancer après chaque modification** (`python3 outils/hors_ligne.py`) : la nouvelle version s'installe alors toute seule chez chacun, en ne retéléchargeant que les fichiers modifiés.
- `.nojekyll` : GitHub Pages sert les fichiers tels quels.
- **iPhone et iPad** : l'icône de l'écran d'accueil est écrite dans `index.html` (iOS 27 ne la chargeait plus et affichait une simple lettre). La barre d'état est en style `default` avec une bande opaque fixée en haut (`.bord-haut`) : sans elle, iOS 26 et 27 floutent le haut de l'application installée et laissent un vide en bas. Le guide d'installation s'adapte au navigateur (Safari, Chrome, ou une application comme Snapchat, Instagram ou Discord, d'où il faut d'abord passer dans Safari).
- **Mises à jour automatiques** : l'application installée vérifie s'il existe une nouvelle version chaque fois qu'on la rouvre (au plus une fois par minute) et toutes les quinze minutes, si le téléphone a Internet. Si la couverture est affichée ou si l'application est en arrière-plan, la nouvelle version se charge tout de suite ; si on est en train de lire, un bandeau « Mettre à jour » s'affiche en bas, sans couper la lecture. Après chaque mise à jour, le message « La Bible vient d’être mise à jour » s’affiche ; dans Réglages, « Vérifier les mises à jour » cherche tout de suite une nouvelle version et indique la date de la version reçue.
- **Page de couverture** : fond noir, croix blanche et « Bible », à l'ouverture de l'application (`js/couverture.js` et le module `Couverture` de `js/app.js`). Elle s'ouvre seule au bout de deux secondes et demie, ou d'un toucher ; un réglage permet de la retirer.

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
- Réglages : taille du texte, police, mode jour ou nuit, page de couverture, volume, voix et vitesse, sauvegarde à copier d'un appareil à l'autre.

## Sources

- **Texte** : Louis Segond 1910, domaine public, fichier publié par eBible.org.
- **Gravures** : Gustave Doré, domaine public. Copies numériques du Projet Gutenberg (livre n° 8710) et de Wikimedia Commons.
- **Sons d'ambiance** : créés avec le générateur d'effets sonores d'ElevenLabs (sons produits par intelligence artificielle).
- **Polices** : EB Garamond et Source Sans 3, licence SIL Open Font (voir le dossier `fonts`).

## Organisation des fichiers

- `index.html`, `css/app.css`, `js/app.js` : l'application.
- `js/livres.js`, `js/contenu.js`, `js/ambiances.js`, `js/images.js` : les livres, les histoires, le quiz, les sons et les gravures.
- `data/text/01.js` à `66.js` : le texte biblique, un fichier par livre.
- `img/`, `audio/`, `fonts/` : gravures, sons et polices.
- `manifest.webmanifest`, `sw.js`, `outils/` : l'application installable (voir plus haut).
- `android/` : la version Android (voir plus haut).
