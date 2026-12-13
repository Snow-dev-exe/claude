"""Recompresse sans perte les PNG générés (icônes, écrans de démarrage).

Chromium enregistre ses captures avec une compression rapide : la même image, recompressée,
pèse souvent 2 à 3 fois moins. Aucun pixel n'est modifié.
Usage : python3 tools/optimize-png.py <fichier ou dossier>...
"""
import io
import os
import sys

from PIL import Image


def optimize(path: str) -> int:
    before = os.path.getsize(path)
    with Image.open(path) as im:
        im.load()
        mode = im.mode
        # Une image entièrement opaque n'a pas besoin de couche alpha.
        if mode == 'RGBA' and im.getchannel('A').getextrema() == (255, 255):
            im = im.convert('RGB')
        buf = io.BytesIO()
        im.save(buf, format='PNG', optimize=True)
    data = buf.getvalue()
    if len(data) < before:
        with open(path, 'wb') as f:
            f.write(data)
        return before - len(data)
    return 0


def main(args: list[str]) -> None:
    files: list[str] = []
    for a in args:
        if os.path.isdir(a):
            for root, _, names in os.walk(a):
                files += [os.path.join(root, n) for n in names if n.lower().endswith('.png')]
        elif a.lower().endswith('.png') and os.path.exists(a):
            files.append(a)
    saved = sum(optimize(f) for f in files)
    print(f'PNG optimisés : {len(files)} fichiers, {saved / 1_048_576:.1f} Mo gagnés')


if __name__ == '__main__':
    main(sys.argv[1:])
