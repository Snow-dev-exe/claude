#!/usr/bin/env python3
"""Met à jour la liste des fichiers que le site garde pour le hors-ligne (dans sw.js).

À relancer après chaque modification d'un fichier de l'application :

    python3 outils/hors_ligne.py

Chaque fichier reçoit une empreinte de son contenu : quand un fichier change, son empreinte
change aussi, sw.js est donc modifié et le navigateur installe la nouvelle version en
ne retéléchargeant que les fichiers qui ont changé.
"""
import hashlib
import json
import os
import re
import sys

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def empreinte(chemin):
    with open(os.path.join(RACINE, chemin), 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()[:10]


def dossier(nom, *extensions):
    d = os.path.join(RACINE, nom)
    return sorted(nom + '/' + n for n in os.listdir(d)
                  if n.endswith(extensions) and not n.startswith('.'))


def main():
    # gardés dès l'installation : de quoi ouvrir l'application
    coeur = (['index.html', 'manifest.webmanifest', 'css/app.css']
             + dossier('js', '.js') + ['data/chapitres.js']
             + dossier('fonts', '.woff2') + ['img/icone.svg'])
    # copiés ensuite, dans cet ordre : le texte, les gravures, les sons
    suite = (dossier('data/text', '.js') + dossier('img', '.jpg')
             + [p for p in dossier('img', '.png') if p not in coeur]
             + dossier('audio', '.mp3'))
    tous = coeur + [p for p in suite if p not in coeur]
    manquants = [p for p in tous if not os.path.isfile(os.path.join(RACINE, p))]
    if manquants:
        sys.exit('Fichiers introuvables : ' + ', '.join(manquants))

    fichiers = [[p, empreinte(p)] for p in tous]
    version = hashlib.sha256(json.dumps(fichiers).encode()).hexdigest()[:12]
    taille = sum(os.path.getsize(os.path.join(RACINE, p)) for p in tous)
    lignes = ['/* <liste> */',
              "var VERSION = '%s';" % version,
              'var TAILLE = %d;' % taille,
              'var COEUR = %s;' % json.dumps(coeur),
              'var FICHIERS = [',
              ',\n'.join('  ' + json.dumps(f) for f in fichiers),
              '];',
              '/* </liste> */']
    sw = os.path.join(RACINE, 'sw.js')
    with open(sw, encoding='utf-8') as f:
        texte = f.read()
    neuf, n = re.subn(r'/\* <liste> \*/.*?/\* </liste> \*/', lambda m: '\n'.join(lignes), texte, flags=re.S)
    if n != 1:
        sys.exit('Repère /* <liste> */ … /* </liste> */ introuvable dans sw.js')
    if neuf != texte:
        with open(sw, 'w', encoding='utf-8') as f:
            f.write(neuf)
    print('%d fichiers (%.1f Mo), version %s%s' % (len(tous), taille / 1e6, version,
                                                   '' if neuf != texte else ' (inchangée)'))


if __name__ == '__main__':
    main()
