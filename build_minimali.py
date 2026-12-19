# -*- coding: utf-8 -*-
"""Minimali dei prodotti (le grafiche vere: piu' facce per formato e colore) -> minimali/ + minimali.js

Uso:  python -I build_minimali.py <cartella con gli zip dei minimali>

Gli zip sono quelli di Emilceramica (filr), nomi dei file tipo
  ED47_Tele di Marmo_Statuario Michelangelo_60x120_001.jpg  (codice d'ordine all'inizio)
Ogni codice si abbina al campione che ha quel codice (data.js, CAMPIONI[].k): il campione prende le facce del codice
(stesse grafiche per tutte le sue finiture). Le foto si rimpiccioliscono (lato lungo LATO px) in WebP: minimali/<CODICE>_<n>.webp.
minimali.js: window.MINIMALI = { "<marca|serie|colore|formato>": { "f": [foto...], "wh": [l, h] } }
  e window.MINIMALI_COD = { "<codice>": {...} } per i codici che non sono nel catalogo (es. le Novita')
Gli zip non si scompattano: le foto si leggono da dentro. I .7z si saltano (scompattali prima in uno zip).
"""
import io, json, os, re, sys, zipfile
from PIL import Image

LATO = 1280
QUAL = 80
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'minimali')


def campioni():
    s = open(os.path.join(HERE, 'data.js'), encoding='utf-8').read()
    m = re.search(r'window\.CAMPIONI\s*=\s*(\[.*?\]);?\s*$', s, re.M)
    cod = {}
    for c in json.loads(m.group(1)):
        key = '|'.join([c['b'], c['s'], c['c'], c['z']])
        for k in c.get('k') or []:
            cod.setdefault(k.upper(), key)
    return cod


def main(src):
    cod = campioni()
    os.makedirs(OUT, exist_ok=True)
    old, oldc = {}, {}
    p = os.path.join(HERE, 'minimali.js')
    if os.path.exists(p):
        t = open(p, encoding='utf-8').read()
        m = re.search(r'^window\.MINIMALI\s*=\s*(\{.*\});\s*$', t, re.M)
        if m:
            old = json.loads(m.group(1))
        m = re.search(r'^window\.MINIMALI_COD\s*=\s*(\{.*\});\s*$', t, re.M)
        if m:
            oldc = json.loads(m.group(1))
    facce = {}   # codice -> [(nome, zip, voce)]
    for fn in sorted(os.listdir(src)):
        if not fn.lower().endswith('.zip'):
            if fn.lower().endswith('.7z'):
                print('salto (7z):', fn)
            continue
        z = zipfile.ZipFile(os.path.join(src, fn))
        for i in z.infolist():
            base = i.filename.replace('\\', '/').split('/')[-1]
            if i.is_dir() or not re.search(r'\.jpe?g$', base, re.I) or base.startswith('._'):
                continue
            m = re.match(r'([A-Z0-9]{4})', base.upper())
            if not m:
                print('senza codice:', base)
                continue
            facce.setdefault(m.group(1), []).append((base, fn, i.filename))
    for k, L in facce.items():   # lo stesso codice in due zip (es. i mosaici Onyx in Tele di Marmo e in New Expressions): quelle dello zip che ne ha di piu'
        per = {}
        for x in L:
            per.setdefault(x[1], []).append(x)
        facce[k] = max(per.values(), key=len)
    nuovi, senza = {}, {}
    for k in sorted(facce):
        key = cod.get(k)
        if key in nuovi:   # stesso campione da un altro codice (altra finitura): bastano le facce del primo
            continue
        fs, wh = [], None
        seen = set()
        for n, (base, zfn, entry) in enumerate(sorted(facce[k]), 1):
            if base in seen:
                continue
            seen.add(base)
            im = Image.open(io.BytesIO(zipfile.ZipFile(os.path.join(src, zfn)).read(entry)))
            im = im.convert('RGB')
            r = min(1.0, LATO / max(im.size))
            if r < 1:
                im = im.resize((round(im.size[0] * r), round(im.size[1] * r)), Image.LANCZOS)
            name = '%s_%d.webp' % (k, len(fs) + 1)
            im.save(os.path.join(OUT, name), 'WEBP', quality=QUAL, method=6)
            fs.append('minimali/' + name)
            wh = wh or list(im.size)
        if key:
            nuovi[key] = {'f': fs, 'wh': wh, 'k': k}
        else:
            senza[k] = {'f': fs, 'wh': wh, 'n': re.sub(r'[^\w ,.()-]', '', facce[k][0][0][4:].rsplit('.', 1)[0]).strip(' _')}
        print('%-5s %d facce  %s' % (k, len(fs), key or '(non nel catalogo) ' + facce[k][0][0]))
    old.update(nuovi)
    oldc.update(senza)
    with open(p, 'w', encoding='utf-8', newline='\n') as f:
        f.write('/* minimali dei prodotti (build_minimali.py): le grafiche vere, piu\' facce per formato e colore */\n')
        f.write('window.MINIMALI = ' + json.dumps(old, ensure_ascii=False, separators=(',', ':')) + ';\n')
        f.write('window.MINIMALI_COD = ' + json.dumps(oldc, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('campioni con i minimali:', len(old), '(nuovi %d)' % len(nuovi))
    print('codici non nel catalogo (per le Novita\'):', len(oldc))


if __name__ == '__main__':
    main(sys.argv[1])
