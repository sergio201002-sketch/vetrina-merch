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
In attesa dei minimali veri:  python -I build_minimali.py --foto "SERIE,SERIE,..."  (facce ricavate dalla foto grande, vedi dalle_foto)
"""
import io, json, os, re, sys, zipfile
from PIL import Image, ImageCms

SRGB = ImageCms.createProfile('sRGB')


def to_srgb(im, icc_zip=None):
    """I minimali sono file di stampa CMYK (profilo Coated FOGRA39): convertili in sRGB col loro profilo, come Photoshop
    (colorimetrico relativo + compensazione del punto nero). Senza profilo (alcuni mosaici) quello degli altri file dello zip.
    im.convert('RGB') senza profilo altera i colori (es. Rosso Levanto)."""
    icc = im.info.get('icc_profile') or (icc_zip if im.mode == 'CMYK' else None)
    if not icc:
        return im.convert('RGB')
    src = ImageCms.ImageCmsProfile(io.BytesIO(icc))
    return ImageCms.profileToProfile(im, src, SRGB, renderingIntent=ImageCms.Intent.RELATIVE_COLORIMETRIC,
                                     outputMode='RGB', flags=ImageCms.Flags.BLACKPOINTCOMPENSATION)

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
    icc_zip = {}   # zip -> il primo profilo CMYK trovato, per i file che non ce l'hanno
    for fn in sorted(os.listdir(src)):
        if fn.lower().endswith('.zip'):
            z = zipfile.ZipFile(os.path.join(src, fn))
            for i in z.infolist():
                if re.search(r'\.jpe?g$', i.filename, re.I):
                    with Image.open(io.BytesIO(z.read(i.filename))) as im:
                        if im.mode == 'CMYK' and im.info.get('icc_profile'):
                            icc_zip[fn] = im.info['icc_profile']
                            break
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
            im = to_srgb(im, icc_zip.get(zfn))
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
        f.write('/* minimali dei prodotti (build_minimali.py): le grafiche vere, piu\' facce per formato e colore; "d": 1 = facce ricavate dalla foto grande */\n')
        f.write('window.MINIMALI = ' + json.dumps(old, ensure_ascii=False, separators=(',', ':')) + ';\n')
        f.write('window.MINIMALI_COD = ' + json.dumps(oldc, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('campioni con i minimali:', len(old), '(nuovi %d)' % len(nuovi))
    print('codici non nel catalogo (per le Novita\'):', len(oldc))



def fmt_cm(z):
    m = re.match(r'\s*(\d+(?:[.,]\d+)?)\s*[xX]\s*(\d+(?:[.,]\d+)?)', z or '')
    return (float(m.group(1).replace(',', '.')), float(m.group(2).replace(',', '.'))) if m else None


def dalle_foto(serie):
    """Facce ricavate dalla foto grande del colore (in attesa dei minimali veri): dalla foto di un formato grande
    (es. 60x120, 120x278) si tagliano piu' pezzi del formato piccolo (es. 30x60, 60x60), alla scala giusta e con la
    venatura nello stesso verso. Solo se la foto e' proprio la piastrella intera (proporzioni giuste) e ci stanno almeno
    2 pezzi; al massimo 8. Nel file: "d": 1 (ricavate). I minimali veri, quando arrivano, le sostituiscono."""
    s = open(os.path.join(HERE, 'data.js'), encoding='utf-8').read()
    g = lambda n: json.loads(re.search(r'^window\.%s\s*=\s*(.*?);?\s*$' % n, s, re.M).group(1))
    C, F, FZ = g('CAMPIONI'), g('FOTO'), g('FOTO_Z')
    cod = {}
    for c in C:
        for k in c.get('k') or []:
            cod.setdefault(k.upper(), c['z'])
    p = os.path.join(HERE, 'minimali.js')
    t = open(p, encoding='utf-8').read()
    old = json.loads(re.search(r'^window\.MINIMALI\s*=\s*(\{.*\});\s*$', t, re.M).group(1))
    oldc = json.loads(re.search(r'^window\.MINIMALI_COD\s*=\s*(\{.*\});\s*$', t, re.M).group(1))
    serie = {x.strip().upper() for x in serie}
    fatti = 0
    for c in C:
        if c['s'].upper() not in serie:
            continue
        key = '|'.join([c['b'], c['s'], c['c'], c['z']])
        if key in old and not old[key].get('d'):
            continue                                   # ha i minimali veri
        z = fmt_cm(c['z'])
        if not z:
            continue
        ik = '|'.join([c['b'], c['s'], c['c']])
        cand = [(F.get(ik), None)] + [(v, kz.split('|')[3]) for kz, v in FZ.items() if kz.rsplit('|', 1)[0] == ik]
        best = None
        for path, zz in cand:
            if not path or not os.path.exists(os.path.join(HERE, path)):
                continue
            name = os.path.basename(path)
            m = re.search(r'_(\d+(?:[.,]\d+)?[xX]\d+(?:[.,]\d+)?)(?:_|\.|$)', name)
            pf = fmt_cm(m.group(1)) if m else fmt_cm(zz) if zz else None
            if not pf:
                m = re.match(r'([A-Z0-9]{4})_', name.upper())
                pf = fmt_cm(cod.get(m.group(1), '')) if m else None
            if not pf:
                continue
            with Image.open(os.path.join(HERE, path)) as im:
                W, H = im.size
            L, S = max(pf), min(pf)
            if abs((max(W, H) / min(W, H)) - L / S) > 0.06 * L / S:
                continue                               # non e' la piastrella intera (ambiente, composizione...)
            if best is None or L * S > best[1] * best[2]:
                best = (path, L, S, W, H)
        if not best:
            continue
        path, L, S, W, H = best
        l, sh = max(z), min(z)
        nl, ns = int(L // l + 1e-6), int(S // sh + 1e-6)
        if nl * ns < 2:
            continue
        pxcm = max(W, H) / L
        land = W >= H                                  # il lato lungo della foto in orizzontale
        cw, ch = (l * pxcm, sh * pxcm) if land else (sh * pxcm, l * pxcm)
        nx, ny = (nl, ns) if land else (ns, nl)
        ox, oy = (W - nx * cw) / 2, (H - ny * ch) / 2
        cells = [(i, j) for j in range(ny) for i in range(nx)]
        if len(cells) > 8:
            cells = [cells[round(q * (len(cells) - 1) / 7)] for q in range(8)]
        code = re.sub(r'[^A-Z0-9]', '', ((c.get('k') or [''])[0]).upper()) or ('%08x' % (hash(key) & 0xffffffff))
        fs, wh = [], None
        with Image.open(os.path.join(HERE, path)) as im:
            im = im.convert('RGB')
            for n, (i, j) in enumerate(cells, 1):
                box = (round(ox + i * cw), round(oy + j * ch), round(ox + (i + 1) * cw), round(oy + (j + 1) * ch))
                cr = im.crop(box)
                r = min(1.0, LATO / max(cr.size))
                if r < 1:
                    cr = cr.resize((round(cr.size[0] * r), round(cr.size[1] * r)), Image.LANCZOS)
                name = 'F_%s_%d.webp' % (code, n)
                cr.save(os.path.join(OUT, name), 'WEBP', quality=QUAL, method=6)
                fs.append('minimali/' + name)
                wh = wh or list(cr.size)
        old[key] = {'f': fs, 'wh': wh, 'd': 1}
        fatti += 1
        print('%-28s %-9s %d facce da %s' % (c['s'] + ' ' + c['c'], c['z'], len(fs), os.path.basename(path)))
    with open(p, 'w', encoding='utf-8', newline='\n') as f:
        f.write('/* minimali dei prodotti (build_minimali.py): le grafiche vere, piu\' facce per formato e colore; "d": 1 = facce ricavate dalla foto grande */\n')
        f.write('window.MINIMALI = ' + json.dumps(old, ensure_ascii=False, separators=(',', ':')) + ';\n')
        f.write('window.MINIMALI_COD = ' + json.dumps(oldc, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('formati con le facce ricavate dalla foto:', fatti)


if __name__ == '__main__':
    if sys.argv[1] == '--foto':                        # python -I build_minimali.py --foto "MAPIERRE,PIGMENTO,..."
        os.makedirs(OUT, exist_ok=True)
        dalle_foto(sys.argv[2].split(','))
    else:
        main(sys.argv[1])
