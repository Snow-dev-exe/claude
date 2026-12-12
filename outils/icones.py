#!/usr/bin/env python3
"""Icônes de l'application : croix blanche sur fond noir, avec « Bible » en dessous.

Produit :
  - img/icone.svg : onglet du navigateur et carte « Installer » de l'accueil ;
  - img/icone-croix-*.png : icônes du manifeste (Android, ordinateur) et de l'iPhone ;
puis met à jour la liste des icônes de manifest.webmanifest et l'icône de l'iPhone
écrite dans index.html et installer.html (iOS 27 ne charge plus celle qui se trouve sur le réseau).

Si vous changez le dessin, changez aussi NOM : Chrome sur Android ne remplace l'icône
d'une application installée que si l'adresse du fichier change. Sur iPhone, l'icône
reste celle du jour de l'installation.

Nécessite : pip install fonttools brotli cairosvg
Puis relancer « python3 outils/hors_ligne.py ».
"""
import base64
import io
import os
import re

import cairosvg
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from PIL import Image

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NOM = 'icone-croix'
POLICE = os.path.join(RACINE, 'outils', 'police-icone', 'eb-garamond-latin-400-normal.woff2')   # sert seulement à l'icône
MOT, ESPACE = 'Bible', 0.06          # comme la couverture : EB Garamond, lettres espacées de 0,06 em
CROIX = 'M38.5 0h13v38H90v13H51.5v99h-13V51H0V38h38.5z'   # la croix de la couverture (90 × 150)
NOIR, BLANC = '#000000', '#ffffff'


def mot_en_chemin(taille):
    """« Bible » dessiné en chemins (sans police à charger) : (chemin, gauche, haut, largeur, hauteur)."""
    f = TTFont(POLICE)
    glyphes, cmap, hmtx = f.getGlyphSet(), f.getBestCmap(), f['hmtx']
    echelle = taille / f['head'].unitsPerEm
    morceaux, bornes, x = [], BoundsPen(glyphes), 0.0
    for i, lettre in enumerate(MOT):
        nom = cmap[ord(lettre)]
        # unités de la police (y vers le haut) → pixels (y vers le bas), ligne de base en y = 0
        t = (echelle, 0, 0, -echelle, x, 0)
        stylo = SVGPathPen(glyphes)
        glyphes[nom].draw(TransformPen(stylo, t))
        morceaux.append(stylo.getCommands())
        glyphes[nom].draw(TransformPen(bornes, t))
        x += hmtx[nom][0] * echelle + (ESPACE * taille if i < len(MOT) - 1 else 0)
    x0, y0, x1, y1 = bornes.bounds
    return ' '.join(morceaux), x0, y0, x1 - x0, y1 - y0


def dessin(cote, part, coins=0.0, fond=True):
    """SVG carré de « cote » pixels ; le dessin (croix + mot) occupe « part » de la hauteur."""
    h_croix = 150.0
    taille_mot = 0.36 * h_croix          # « Bible » : 54 px pour une croix de 150 px
    ecart = 0.11 * h_croix
    chemin, mx, my, mw, mh = mot_en_chemin(taille_mot)
    largeur = max(90.0, mw)
    hauteur = h_croix + ecart + mh
    k = part * cote / hauteur              # mise à l'échelle du groupe
    ox = (cote - largeur * k) / 2
    oy = (cote - hauteur * k) / 2
    croix_x = (largeur - 90.0) / 2
    mot_x = (largeur - mw) / 2 - mx
    mot_y = h_croix + ecart - my
    r = coins * cote
    fond_svg = ('<rect width="%g" height="%g"%s fill="%s"/>' % (cote, cote, ' rx="%g"' % r if r else '', NOIR)) if fond else ''
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="%g" height="%g" viewBox="0 0 %g %g">' % (cote, cote, cote, cote)
            + fond_svg
            + '<g transform="translate(%.3f %.3f) scale(%.5f)" fill="%s">' % (ox, oy, k, BLANC)
            + '<path transform="translate(%.3f 0)" d="%s"/>' % (croix_x, CROIX)
            + '<path transform="translate(%.3f %.3f)" d="%s"/>' % (mot_x, mot_y, chemin)
            + '</g></svg>')


def png(svg, cote, opaque):
    brut = cairosvg.svg2png(bytestring=svg.encode(), output_width=cote, output_height=cote)
    im = Image.open(io.BytesIO(brut))
    im = im.convert('RGB') if opaque else im.convert('RGBA')
    sortie = io.BytesIO()
    im.save(sortie, 'PNG', optimize=True)
    return sortie.getvalue()


def ecrire(rel, donnees):
    with open(os.path.join(RACINE, rel), 'wb') as f:
        f.write(donnees)
    print('  %-28s %6d octets' % (rel, len(donnees)))


def main():
    # « any » : carré aux coins arrondis (ordinateur, Android ancien) ; le dessin occupe 68 % de la hauteur
    # « maskable » : fond plein ; Android découpe un cercle, le dessin reste dans les 80 % du centre
    # iPhone : fond plein, opaque ; iOS arrondit lui-même les coins
    variantes = {
        'any': lambda c: dessin(c, 0.68, coins=0.22),
        'masque': lambda c: dessin(c, 0.56),
        'iphone': lambda c: dessin(c, 0.66),
    }
    for vieux in os.listdir(os.path.join(RACINE, 'img')):
        if re.match(r'(app-(maskable-)?\d+|apple-touch-icon|%s-.*)\.png$' % NOM, vieux):
            os.remove(os.path.join(RACINE, 'img', vieux))
    ecrire('img/icone.svg', dessin(64, 0.68, coins=0.22).encode())
    icones = []
    for cote in (192, 512):
        ecrire('img/%s-%d.png' % (NOM, cote), png(variantes['any'](cote), cote, False))
        icones.append({'src': 'img/%s-%d.png' % (NOM, cote), 'sizes': '%dx%d' % (cote, cote), 'type': 'image/png', 'purpose': 'any'})
    for cote in (192, 512):
        ecrire('img/%s-masque-%d.png' % (NOM, cote), png(variantes['masque'](cote), cote, True))
        icones.append({'src': 'img/%s-masque-%d.png' % (NOM, cote), 'sizes': '%dx%d' % (cote, cote), 'type': 'image/png', 'purpose': 'maskable'})
    iphone = png(variantes['iphone'](180), 180, True)
    ecrire('img/%s-iphone-180.png' % NOM, iphone)

    # manifeste : la liste des icônes
    chemin = os.path.join(RACINE, 'manifest.webmanifest')
    with open(chemin, encoding='utf-8') as f:
        texte = f.read()
    liste = ',\n'.join('    { "src": "%s", "sizes": "%s", "type": "%s", "purpose": "%s" }' % (i['src'], i['sizes'], i['type'], i['purpose']) for i in icones)
    texte, n = re.subn(r'"icons": \[.*?\n  \]', lambda m: '"icons": [\n' + liste + '\n  ]', texte, flags=re.S)
    if n != 1:
        raise SystemExit('manifest.webmanifest : liste des icônes introuvable')
    with open(chemin, 'w', encoding='utf-8') as f:
        f.write(texte)

    # index.html et installer.html : l'icône de l'iPhone, écrite dans la page
    uri = 'data:image/png;base64,' + base64.b64encode(iphone).decode()
    for page in ('index.html', 'installer.html'):
        chemin = os.path.join(RACINE, page)
        with open(chemin, encoding='utf-8') as f:
            texte = f.read()
        texte, n = re.subn(r'(<link rel="apple-touch-icon" sizes="180x180" href=")data:image/png;base64,[A-Za-z0-9+/=]+(")',
                           lambda m: m.group(1) + uri + m.group(2), texte)
        if n != 1:
            raise SystemExit(page + ' : icône de l’iPhone introuvable')
        with open(chemin, 'w', encoding='utf-8') as f:
            f.write(texte)
    print('manifest.webmanifest, index.html et installer.html mis à jour. Relancez « python3 outils/hors_ligne.py ».')


if __name__ == '__main__':
    main()
