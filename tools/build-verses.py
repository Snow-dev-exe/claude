#!/usr/bin/env python3
"""Génère src/data/verses.json à partir du texte Louis Segond 1910 (domaine public, ebible.org).
Chaque verset est copié mot pour mot depuis la source : aucune citation n'est tapée à la main.
Usage : python3 tools/build-verses.py <chemin/fraLSG_vpl.txt> <sortie.json>
"""
import json, re, sys

BOOKS = {
 'GEN':'Genèse','EXO':'Exode','LEV':'Lévitique','NUM':'Nombres','DEU':'Deutéronome','JOS':'Josué','JDG':'Juges','RUT':'Ruth',
 '1SA':'1 Samuel','2SA':'2 Samuel','1KI':'1 Rois','2KI':'2 Rois','1CH':'1 Chroniques','2CH':'2 Chroniques','EZR':'Esdras',
 'NEH':'Néhémie','EST':'Esther','JOB':'Job','PSA':'Psaume','PRO':'Proverbes','ECC':'Ecclésiaste','SOL':'Cantique des cantiques',
 'ISA':'Ésaïe','JER':'Jérémie','LAM':'Lamentations','EZE':'Ézéchiel','DAN':'Daniel','HOS':'Osée','JOE':'Joël','AMO':'Amos',
 'OBA':'Abdias','JON':'Jonas','MIC':'Michée','NAH':'Nahum','HAB':'Habacuc','ZEP':'Sophonie','HAG':'Aggée','ZEC':'Zacharie',
 'MAL':'Malachie','MAT':'Matthieu','MAR':'Marc','LUK':'Luc','JOH':'Jean','ACT':'Actes','ROM':'Romains','1CO':'1 Corinthiens',
 '2CO':'2 Corinthiens','GAL':'Galates','EPH':'Éphésiens','PHI':'Philippiens','COL':'Colossiens','1TH':'1 Thessaloniciens',
 '2TH':'2 Thessaloniciens','1TI':'1 Timothée','2TI':'2 Timothée','TIT':'Tite','PHM':'Philémon','HEB':'Hébreux','JAM':'Jacques',
 '1PE':'1 Pierre','2PE':'2 Pierre','1JO':'1 Jean','2JO':'2 Jean','3JO':'3 Jean','JUD':'Jude','REV':'Apocalypse'}

THEMES = {
 'paix': ('Paix', ['JOH 14:27','PHI 4:6-7','ISA 26:3','MAT 11:28-29','NUM 6:24-26','PSA 4:9','COL 3:15','2TH 3:16','JOH 16:33','PSA 29:11','ROM 15:13']),
 'force': ('Force & courage', ['JOS 1:9','ISA 40:29','ISA 40:31','PHI 4:13','ISA 41:10','2TI 1:7','DEU 31:6','PSA 27:1','PSA 28:7','2CO 12:9','EPH 6:10','PSA 46:2']),
 'esperance': ('Espérance', ['JER 29:11','LAM 3:22-23','PSA 42:12','ROM 8:28','HEB 11:1','ISA 43:19','PRO 23:18','ROM 8:18','REV 21:4','PSA 30:6','ROM 12:12']),
 'amour': ('Amour', ['JOH 3:16','1CO 13:4-7','ROM 8:38-39','1JO 4:8','1JO 4:18','1JO 4:19','JER 31:3','ZEP 3:17','JOH 15:12','1PE 4:8','JOH 15:13','ROM 5:8']),
 'confiance': ('Confiance', ['PRO 3:5-6','PSA 37:5','PSA 56:4','ISA 26:4','PSA 62:9','MAT 6:34','1PE 5:7','PSA 55:23','PSA 125:1','JER 17:7','MAT 6:33']),
 'protection': ('Protection', ['PSA 91:1-2','PSA 91:11-12','PSA 121:1-2','PSA 121:7-8','PSA 23:1','PSA 23:4','2TH 3:3','PRO 18:10','PSA 34:8','DEU 31:8','ISA 43:2']),
 'reconfort': ('Réconfort', ['MAT 5:4','PSA 34:19','PSA 147:3','2CO 1:3-4','ISA 41:13','ISA 49:15','PSA 73:26','PSA 30:6','JOH 14:1','ISA 66:13']),
 'sagesse': ('Sagesse', ['JAM 1:5','PRO 4:23','PSA 119:105','PRO 16:3','PRO 16:9','ECC 3:1','PSA 90:12','PRO 2:6','JAM 1:19','COL 3:23-24','MIC 6:8']),
 'gratitude': ('Gratitude & louange', ['1TH 5:16-18','PSA 118:24','PSA 103:1-2','PSA 100:4','PSA 136:1','PSA 150:6','COL 3:17','PSA 34:2','PSA 16:11','PSA 92:2']),
 'grace': ('Pardon & grâce', ['1JO 1:9','EPH 4:32','EPH 2:8','PSA 103:12','ISA 1:18','COL 3:13','2CO 5:17','MIC 7:18','MAT 6:14','ROM 8:1','PSA 51:12']),
 'priere': ('Prière', ['JER 33:3','MAR 11:24','JAM 5:16','1JO 5:14','PSA 145:18','ROM 8:26','MAT 18:20','PSA 5:4','MAT 6:6','MAT 21:22']),
 'foi': ('Foi', ['HEB 11:6','MAR 9:23','MAT 17:20','ROM 10:17','2CO 5:7','GAL 2:20','EPH 3:20-21','MAR 11:22','JOH 11:25','JOH 14:6','JOH 8:12','MAT 28:20']),
}

# Heures miroirs : « verset miroir » = chapitre et verset identiques à l'heure (sauf 00h00, sans chapitre 0).
MIRROR = {0:'REV 21:5',1:'GEN 1:1',2:'PHI 2:2',3:'JOH 3:3',4:'PHI 4:4',5:'ROM 5:5',6:'MAT 6:6',7:'MAT 7:7',8:'MAT 8:8',
 9:'MAT 9:9',10:'JOH 10:10',11:'HEB 11:11',12:'ROM 12:12',13:'1CO 13:13',14:'EXO 14:14',15:'JOH 15:15',16:'MAT 16:16',
 17:'PRO 17:17',18:'PSA 18:18',19:'MAT 19:19',20:'JOH 20:20',21:'PRO 21:21',22:'JOB 22:22',23:'JER 23:23'}

# Suscriptions de Psaumes (titres, pas le texte du verset) retirées pour l'affichage.
TITLES = ['Cantique de David. ', 'De David. ', 'Cantique des degrés. ']

def tidy(text):
    for t in TITLES:
        if text.startswith(t):
            text = text[len(t):]
    text = re.sub(r'\s*— Pause\.?$', '', text)          # « Sélah » en fin de verset
    text = re.sub(r'\s*— Pause\.\s*', ' ', text)
    text = re.sub(r'[,;:]$', '…', text.strip())         # verset qui continue au suivant
    if text[0].islower():
        text = '… ' + text                               # verset qui commence en milieu de phrase
    return text

def load(path):
    d = {}
    for line in open(path, encoding='utf-8'):
        m = re.match(r'^(\S{3}) (\d+):(\d+) (.*)$', line.rstrip('\n'))
        if m: d[(m[1], int(m[2]), int(m[3]))] = m[4].strip()
    return d

def resolve(bible, ref):
    m = re.match(r'^(\S{3}) (\d+):(\d+)(?:-(\d+))?$', ref)
    if not m: raise SystemExit(f'Référence invalide : {ref}')
    b, c, v1 = m[1], int(m[2]), int(m[3]); v2 = int(m[4] or v1)
    parts = []
    for v in range(v1, v2 + 1):
        if (b, c, v) not in bible: raise SystemExit(f'Verset introuvable : {b} {c}:{v}')
        parts.append(bible[(b, c, v)])
    text = ' '.join(parts)
    text = tidy(re.sub(r'\s+', ' ', text).strip())
    label = f"{BOOKS[b]} {c}:{v1}" + (f"-{v2}" if v2 != v1 else '')
    return {'id': ref.replace(' ', '').replace(':', '.'), 'ref': label, 'text': text}

def main():
    bible = load(sys.argv[1])
    out = {'source': 'Louis Segond 1910 — domaine public (ebible.org)', 'themes': [], 'verses': [], 'mirror': {}}
    seen = set()
    for key, (name, refs) in THEMES.items():
        out['themes'].append({'id': key, 'name': name})
        for r in refs:
            v = resolve(bible, r)
            if v['id'] in seen:
                continue
            seen.add(v['id']); v['theme'] = key; out['verses'].append(v)
    for h, r in MIRROR.items():
        out['mirror'][f'{h:02d}'] = resolve(bible, r)
    json.dump(out, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f"{len(out['verses'])} versets, {len(out['mirror'])} versets miroirs")

main()
