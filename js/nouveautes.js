/* Nouveautés de La Bible en famille : la mise à jour la plus récente en premier.
   À chaque nouvelle version publiée, ajoutez une entrée en haut de la liste (id + 1).
   Chez tout le monde, le bouton « Nouvelle mise à jour faite par … » apparaît alors ;
   en le touchant, la nouvelle version se charge et ces lignes s'affichent une à une.
   Une ligne est un simple texte, ou { texte, note, ios, android, lien } :
   « ios » et « android » sont des précisions montrées seulement sur ces téléphones,
   « lien » mène à l'endroit qui a changé (par exemple '#reglages'). */
window.BIBLE_NOUVEAUTES = [
  { id: 4, date: '2026-12-12', auteur: 'Mylan', changements: [
    { texte: 'La Bible passe en 3D : sur l’accueil, une vraie Bible en relief, reliée de cuir avec ses tranches dorées. Elle suit la souris, on peut la faire tourner du doigt, et elle s’ouvre quand on la touche, sur le récit de la gravure du jour.', lien: '#accueil' },
    { texte: 'Les 66 livres sont maintenant de vrais volumes, rangés sur des étagères en bois. Touchez-en un : il se tourne vers vous.', lien: '#livres' },
    { texte: 'En lisant, la page tourne comme une vraie feuille quand on passe au chapitre suivant ou précédent.', lien: '#lire' },
    'Les boutons et les médaillons d’or sont en relief : ils s’enfoncent quand on appuie.',
    { texte: 'Si le téléphone est lent, on peut couper ces animations dans Réglages (« Animations 3D »).', lien: '#reglages' }
  ] },
  { id: 3, date: '2026-12-12', auteur: 'Mylan', changements: [
    'Nouveau décor : La Bible prend l’allure d’une Bible d’église, reliée de cuir brun avec des filets dorés, des titres rouges et une nouvelle écriture, plus agréable à lire le jour comme la nuit.',
    { texte: 'Les catégories changent aussi : les 66 livres sont rangés comme des volumes de cuir de couleur, l’accueil a des médaillons, et le menu « Plus » est classé par thèmes.', lien: '#livres' },
    { texte: 'Lecture à voix haute plus naturelle : la plus belle voix de l’appareil est choisie toute seule, le texte est lu plus posément, avec une petite pause entre les versets, et les titres sont annoncés comme à l’église (« Psaume 23 », « Évangile selon Jean, chapitre 3 »).', lien: '#reglages',
      ios: 'Sur iPhone, Réglages explique comment télécharger la voix « Audrey (Premium) », encore plus douce.',
      android: 'Sur Android, Réglages explique comment installer la voix française de Google, encore plus naturelle.', },
    { texte: 'Vous voyez encore l’ancienne icône ? Voici comment avoir la nouvelle.', lien: '#icone',
      ios: 'Sur iPhone, l’icône ne change jamais toute seule : il faut ajouter La Bible une nouvelle fois. La page explique comment, sans perdre vos favoris.',
      android: 'Sur Android, elle arrive d’elle-même en quelques jours ; la page explique comment l’avoir tout de suite.' }
  ] },
  { id: 2, date: '2026-12-12', auteur: 'Mylan', changements: [
    'Correction : sur les téléphones, la mise à jour s’annonçait mais l’ancienne version restait. C’est réparé : chaque fichier est maintenant vérifié avant de remplacer l’ancien.',
    { texte: 'La nouvelle icône sur votre téléphone : comment l’avoir.', lien: '#icone',
      ios: 'Sur iPhone, il faut ajouter La Bible une nouvelle fois : la page explique comment, sans perdre vos favoris.',
      android: 'Sur Android, elle arrive d’elle-même ; la page explique comment l’avoir tout de suite.' },
    { texte: 'Réglages : le numéro de la version installée est affiché (n° 2 pour celle-ci), pour vérifier que chacun a la dernière.', lien: '#reglages' }
  ] },
  { id: 1, date: '2026-12-12', auteur: 'Mylan', changements: [
    { texte: 'Nouvelle icône : la croix blanche sur fond noir, avec « Bible » en dessous.', lien: '#icone',
      ios: 'Sur iPhone, l’ancienne icône reste tant qu’on n’ajoute pas La Bible une nouvelle fois.',
      android: 'Sur Android, la nouvelle icône arrive d’elle-même un peu plus tard (le téléphone peut demander de l’accepter).' },
    'La page noire avec la croix ne s’affiche plus à l’ouverture : on arrive directement dans la Bible.',
    'À chaque mise à jour, le bouton « Nouvelle mise à jour faite par Mylan » apparaît. En le touchant, on voit ce qui a changé.',
    { texte: 'Toutes les nouveautés restent dans Réglages, rubrique « Mises à jour ».', lien: '#reglages' }
  ] }
];
