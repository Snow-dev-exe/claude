/* Nouveautés de La Bible en famille : la mise à jour la plus récente en premier.
   À chaque nouvelle version publiée, ajoutez une entrée en haut de la liste (id + 1).
   Chez tout le monde, le bouton « Nouvelle mise à jour faite par … » apparaît alors ;
   en le touchant, la nouvelle version se charge et ces lignes s'affichent une à une.
   Une ligne est un simple texte, ou { texte, note, ios, android, lien } :
   « ios » et « android » sont des précisions montrées seulement sur ces téléphones,
   « lien » mène à l'endroit qui a changé (par exemple '#reglages'). */
window.BIBLE_NOUVEAUTES = [
  { id: 1, date: '2026-12-12', auteur: 'Mylan', changements: [
    { texte: 'Nouvelle icône : la croix blanche sur fond noir, avec « Bible » en dessous.',
      ios: 'Sur iPhone, l’ancienne icône reste tant qu’on ne réinstalle pas l’application.',
      android: 'Sur Android, la nouvelle icône arrive d’elle-même un peu plus tard (le téléphone peut demander de l’accepter).' },
    'La page noire avec la croix ne s’affiche plus à l’ouverture : on arrive directement dans la Bible.',
    'À chaque mise à jour, le bouton « Nouvelle mise à jour faite par Mylan » apparaît. En le touchant, on voit ce qui a changé.',
    { texte: 'Toutes les nouveautés restent dans Réglages, rubrique « Mises à jour ».', lien: '#reglages' }
  ] }
];
