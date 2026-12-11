# La Bible en famille

Une application pour lire toute la Bible (Ancien et Nouveau Testament) sur ordinateur et sur téléphone, illustrée par les vraies gravures de Gustave Doré, avec des sons d'ambiance et la lecture à voix haute.

## Ouvrir l'application

- **Sur l'ordinateur** : téléchargez ce dossier, puis double-cliquez sur `index.html`. Tout fonctionne sans Internet.
- **Sur le téléphone** : ouvrez le lien de l'application publiée sur claude.ai.

## Ce qu'elle contient

- Les 66 livres, 1 189 chapitres et 31 170 versets de la Bible Louis Segond 1910.
- 102 gravures de Gustave Doré (1866), affichées à côté des chapitres qu'elles illustrent, et une galerie.
- 13 sons d'ambiance qui changent selon le chapitre (vent du désert, mer, foule, lyre, bataille…), un cor (shofar) pour certains passages et le bruit de la page qui tourne.
- La lecture à voix haute du chapitre, verset par verset, avec la voix de l'appareil.
- Favoris, surlignage en quatre couleurs, notes personnelles, copie des versets.
- Recherche dans toute la Bible, par mot, par phrase entre guillemets ou par référence (« Jean 3:16 », « Ps 23 »).
- 50 grandes histoires, 40 personnages, une frise du temps, 12 prières et textes célèbres.
- Un quiz biblique de 68 questions et quatre plans de lecture (la Bible en un an, le Nouveau Testament en 90 jours…).
- Réglages : taille du texte, police, mode jour ou nuit, volume, voix et vitesse, sauvegarde à copier d'un appareil à l'autre.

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
