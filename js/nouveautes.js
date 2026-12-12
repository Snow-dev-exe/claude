/* Nouveautés de La Bible en famille : la mise à jour la plus récente en premier.
   À chaque nouvelle version publiée, ajoutez une entrée en haut de la liste (id + 1).
   Chez tout le monde, le bouton « Nouvelle mise à jour faite par … » apparaît alors ;
   en le touchant, la nouvelle version se charge et ces lignes s'affichent une à une.
   Une ligne est un simple texte, ou { texte, note, ios, android, lien } :
   « ios » et « android » sont des précisions montrées seulement sur ces téléphones,
   « lien » mène à l'endroit qui a changé (par exemple '#reglages'). */
window.BIBLE_NOUVEAUTES = [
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
