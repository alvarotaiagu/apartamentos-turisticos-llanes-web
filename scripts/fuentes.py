# Letras AUTOALOJADAS (SIL Open Font License 1.1), bajadas una vez de Google Fonts a fuentes/ y css/fuentes.css.
#   python -I -X utf8 scripts/fuentes.py
# - Archivo (Omnibus-Type), variable en peso (100-900) y en anchura (62-125 %): una sola familia para toda la web.
#   ANCHA (wdth 112-118) y firme en los titulares y las cifras: la piedra y la proporción del torreón del logo, letras
#   construidas sin adornos; a su anchura normal en el texto. Nada de serif: el carácter lo pone el arco.
#   Respaldo mientras carga: «Archivo reserva» (Arial con métricas ajustadas, abajo).
# - Tiene €, ñ, tildes, ¡ ¿ « » y cifras tabulares (lo comprueba este script con fontTools). En las últimas diez webs de
#   la cartera no sale (2026-12-01; sí en algunas antiguas).
# También baja el TTF variable a ref/raw/fuentes/ (para la imagen og).
import re, time, urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
DEST = RAIZ / 'fuentes'; DEST.mkdir(exist_ok=True)
RAW = RAIZ / 'ref/raw/fuentes'; RAW.mkdir(parents=True, exist_ok=True)
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'
FAMILIAS = [('Archivo', 'archivo', 'family=Archivo:wdth,wght@62..125,100..900')]
TTF = {'Archivo.ttf': 'https://raw.githubusercontent.com/google/fonts/main/ofl/archivo/Archivo%5Bwdth,wght%5D.ttf'}


def pedir(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


css = ['/* Letras autoalojadas (scripts/fuentes.py). Archivo, SIL Open Font License 1.1. Subconjuntos latin y latin-ext. */']
for fam, corto, consulta in FAMILIAS:
    hoja = pedir('https://fonts.googleapis.com/css2?' + consulta + '&display=swap').decode('utf-8')
    for sub, bloque in re.findall(r'/\* ([a-z-]+) \*/\s*(@font-face \{.*?\})', hoja, re.S):
        if sub not in ('latin', 'latin-ext'):
            continue
        url = re.search(r'url\((https://[^)]+\.woff2)\)', bloque).group(1)
        peso = re.search(r'font-weight: ([\d ]+)', bloque).group(1).strip()
        ancho = re.search(r'font-stretch: ([\d% ]+)', bloque).group(1).strip()
        rango = re.search(r'unicode-range: ([^;]+);', bloque).group(1)
        f = f'{corto}-{sub}.woff2'
        if not (DEST / f).exists():
            (DEST / f).write_bytes(pedir(url)); time.sleep(0.4)
        css.append(f'@font-face {{ font-family: "{fam}"; font-style: normal; font-weight: {peso}; font-stretch: {ancho}; font-display: swap; src: url(../fuentes/{f}) format("woff2"); unicode-range: {rango}; }}')
        print(fam, sub, f)
# letra de reserva con proporciones parecidas (menos salto al cargar)
css.append('@font-face { font-family: "Archivo reserva"; src: local("Arial"); size-adjust: 104%; ascent-override: 84.4%; descent-override: 20.2%; line-gap-override: 0%; }')
(RAIZ / 'css/fuentes.css').write_text('\n'.join(css) + '\n', encoding='utf-8')
for f, url in TTF.items():
    if not (RAW / f).exists():
        try:
            (RAW / f).write_bytes(pedir(url)); time.sleep(0.4)
        except Exception as e:
            print('sin TTF', f, e)

from fontTools.ttLib import TTFont
NECESARIOS = '€ñÑáéíóúüÁÉÍÓÚ¡¿«»º·’°×'
for f in sorted(DEST.glob('*-latin.woff2')):
    t = TTFont(f)
    cmap = t.getBestCmap()
    faltan = [c for c in NECESARIOS if ord(c) not in cmap]
    feats = sorted({fr.FeatureTag for fr in t['GSUB'].table.FeatureList.FeatureRecord}) if 'GSUB' in t else []
    print(' ', f.name, f.stat().st_size // 1024, 'KB', 'faltan: ' + ' '.join(faltan) if faltan else 'glifos bien', 'tnum' if 'tnum' in feats else 'SIN tnum')
print('→ css/fuentes.css, fuentes/*.woff2, ref/raw/fuentes/*.ttf')
