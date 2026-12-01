# La marca: los arcos y el torreón de su logo, REDIBUJADOS en vector limpio (no calcados) a partir de medidas.
#   python -I -X utf8 scripts/marca.py
# Receta de la memoria feedback_logo_jpg_redibujar_rectas: del PNG pequeño (ref/origen/logo1.png, 200 × 250, con un marco
# gris de maqueta a la izquierda y abajo) se MIDEN las líneas (centro y grueso de cada trazo por filas y columnas, con
# alfa subpíxel entre el azul y el arena) y se redibujan con rectas y arcos de circunferencia:
#   - eje de simetría x = 98,4 (los muros a 35,3 y 161,45; las almenas a 69,5 / 88,7 / 108,1 / 127,3: simétricas);
#   - trazo de 4 px en todo el contorno (muros, almenas, base y el arco exterior);
#   - las almenas: sus cabezas sobre la curva y = 40,8 + 0,006·dx² y sus fondos sobre y = 59,7 + 0,005·dx² (la boca de
#     un torreón redondo visto desde abajo); entre punto y punto, rectas, como en el logo;
#   - tres arcos de medio punto CONCÉNTRICOS (centro en el eje, línea de arranque y = 139): el exterior (eje del trazo a
#     r = 42,4), la banda (de r = 26,1 a 33,3) y la puerta llena (r = 17,2); todo apoya en y = 171,6;
#   - la sombra del logo: el mismo dibujo desplazado (+4, +5) en un azul más hondo (correlación medida).
# La validación es por IoU contra la máscara del original (arena > 50 %), escrita en marca/logo.json.
# Salidas: marca/logo.json, marca/arcos.svg (sobre el azul), marca/arcos-linea.svg (solo el arena), marca/favicon.svg,
# marca/favicon-32.png (DEL ORIGINAL: recorte del torreón), marca/apple-touch-icon.png y marca/icono-512.png (del vector:
# el original no da para 512 sin ampliarse), marca/logo-original.png y .webp (el original tal cual, sin el marco gris) y
# ref/raw/marca-muestrario.png (original y redibujo, uno al lado del otro y superpuestos).
import json, math
from pathlib import Path
import numpy as np
import cv2
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
O = RAIZ / 'ref/origen/logo1.png'
M = RAIZ / 'marca'; M.mkdir(exist_ok=True)
RAW = RAIZ / 'ref/raw'; RAW.mkdir(parents=True, exist_ok=True)

im = np.asarray(Image.open(O).convert('RGB')).astype(np.float64)
# --- colores medidos ---
reg_azul = im[20:40, 40:180].reshape(-1, 3)
AZUL = np.median(reg_azul, 0)
d = np.array([180, 164, 132.]) - AZUL
al = np.clip(((im - AZUL) @ d) / (d @ d), 0, 1)
ARENA = np.median(im[al > 0.85], 0)
d = ARENA - AZUL
al = np.clip(((im - AZUL) @ d) / (d @ d), 0, 1)
sombra = im[(np.abs(im - [0, 36, 70]).sum(2) < 6)]
SOMBRA = np.median(sombra, 0) if len(sombra) else np.array([0, 36, 70.])
hexa = lambda c: '#%02X%02X%02X' % tuple(int(round(v)) for v in c)
print('azul', hexa(AZUL), 'arena', hexa(ARENA), 'sombra', hexa(SOMBRA))

# --- geometría (unidades = píxeles del logo original; x relativa al eje) ---
EJE = 98.4
ARR = 139.0          # línea de arranque de los arcos
BASE = 171.6         # donde apoya todo
T = 4.0              # grueso del trazo
BASE_EJE = BASE - T / 2
MURO = 63.1
R_EXT, R_B1, R_B2, R_P = 42.4, 26.1, 33.3, 17.2
cab = lambda dx: 40.8 + 0.006 * dx * dx      # cabezas de las almenas
fon = lambda dx: 59.7 + 0.005 * dx * dx      # fondos de las almenas (el del centro, recto)
A1, A2, A3 = 9.7, 28.9, 46.9                  # verticales de las almenas (desde el eje)
almenas = [(-MURO, cab(MURO)), (-A3, cab(A3)), (-A3, fon(A3)), (-A2, fon(A2)), (-A2, cab(A2)), (-A1, cab(A1)), (-A1, fon(0)),
           (A1, fon(0)), (A1, cab(A1)), (A2, cab(A2)), (A2, fon(A2)), (A3, fon(A3)), (A3, cab(A3)), (MURO, cab(MURO))]
r2 = lambda v: round(v, 2)
f = lambda v: ('%.2f' % v).rstrip('0').rstrip('.')


def torre_d():
    p = [f'M{f(-R_EXT)} {f(BASE_EJE)}H{f(-MURO)}V{f(almenas[0][1])}']
    for x, y in almenas[1:]:
        p.append(f'L{f(x)} {f(y)}')
    p.append(f'V{f(BASE_EJE)}H{f(R_EXT)}V{f(ARR)}A{f(R_EXT)} {f(R_EXT)} 0 0 0 {f(-R_EXT)} {f(ARR)}Z')
    return ''.join(p)


def arco_d(r):          # un arco de medio punto con sus patas, ABIERTO (para dibujarlo como línea)
    return f'M{f(-r)} {f(BASE)}V{f(ARR)}A{f(r)} {f(r)} 0 0 1 {f(r)} {f(ARR)}V{f(BASE)}'


BANDA = f'M{f(-R_B2)} {f(BASE)}V{f(ARR)}A{f(R_B2)} {f(R_B2)} 0 0 1 {f(R_B2)} {f(ARR)}V{f(BASE)}H{f(R_B1)}V{f(ARR)}A{f(R_B1)} {f(R_B1)} 0 0 0 {f(-R_B1)} {f(ARR)}V{f(BASE)}Z'
PUERTA = f'M{f(-R_P)} {f(BASE)}V{f(ARR)}A{f(R_P)} {f(R_P)} 0 0 1 {f(R_P)} {f(ARR)}V{f(BASE)}Z'
TORRE = torre_d()
# caja del dibujo (con medio trazo de margen)
X0, Y0 = -MURO - T / 2, cab(A1) - T / 2 - 0.6
VB = [r2(X0), r2(Y0), r2(2 * (MURO + T / 2)), r2(BASE - Y0)]
print('viewBox', VB)

# --- rasterizar el redibujo (para validar y para los iconos) ---
def puntos_arco(r, a0, a1, n=90):
    return [(r * math.cos(a), ARR - r * math.sin(a)) for a in np.linspace(a0, a1, n)]


def rasterizar(esc, ox, oy, w, h, color_fondo=None, sombra=False):
    """Devuelve una imagen RGB (o máscara si color_fondo es None) a escala esc (px por unidad)."""
    S = 8
    tp = lambda pts: np.array([[(x + ox) * esc * S, (y + oy) * esc * S] for x, y in pts], np.int32)
    can = np.zeros((h * S, w * S), np.uint8)
    contorno = [(-R_EXT, BASE_EJE), (-MURO, BASE_EJE)] + [(-MURO, almenas[0][1])] + almenas[1:] + [(MURO, BASE_EJE), (R_EXT, BASE_EJE), (R_EXT, ARR)] + puntos_arco(R_EXT, 0, math.pi)
    cv2.polylines(can, [tp(contorno)], True, 255, max(1, int(round(T * esc * S))), lineType=cv2.LINE_8)
    banda = [(-R_B2, BASE)] + puntos_arco(R_B2, math.pi, 0) + [(R_B2, BASE), (R_B1, BASE)] + puntos_arco(R_B1, 0, math.pi) + [(-R_B1, BASE)]
    cv2.fillPoly(can, [tp(banda)], 255)
    puerta = [(-R_P, BASE)] + puntos_arco(R_P, math.pi, 0) + [(R_P, BASE)]
    cv2.fillPoly(can, [tp(puerta)], 255)
    m = cv2.resize(can, (w, h), interpolation=cv2.INTER_AREA).astype(np.float64) / 255
    return m


# IoU contra el original, en sus propios píxeles (solo el dibujo: por encima del rótulo)
H0, W0 = al.shape
red = rasterizar(1.0, EJE, 0, W0, H0)
zona = np.zeros_like(al, bool); zona[30:176, 25:175] = True
A = (al > 0.5) & zona; B = (red > 0.5) & zona
iou = (A & B).sum() / max((A | B).sum(), 1)
print('IoU con el original: %.3f' % iou)

# --- SVG ---
AZ, AR, SO = hexa(AZUL), hexa(ARENA), hexa(SOMBRA)
vb = ' '.join(f(v) for v in VB)
dib = lambda col, extra='': f'<path d="{TORRE}" fill="none" stroke="{col}" stroke-width="{f(T)}" stroke-linejoin="miter"{extra}/><path d="{BANDA}" fill="{col}"{extra}/><path d="{PUERTA}" fill="{col}"{extra}/>'
sombra_g = f'<g transform="translate(4 5)">{dib(SO)}</g>'
(M / 'arcos.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{f(VB[0]-14)} {f(VB[1]-14)} {f(VB[2]+28)} {f(VB[3]+28)}"><rect x="{f(VB[0]-14)}" y="{f(VB[1]-14)}" width="{f(VB[2]+28)}" height="{f(VB[3]+28)}" fill="{AZ}"/>{sombra_g}{dib(AR)}</svg>\n', encoding='utf-8')
(M / 'arcos-linea.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{dib(AR)}</svg>\n', encoding='utf-8')
# favicon: el torreón en un cuadrado azul (a 16-32 px la sombra sobra)
lado = VB[2] + 24
fy = VB[1] - (lado - VB[3]) / 2
(M / 'favicon.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{f(VB[0]-12)} {f(fy)} {f(lado)} {f(lado)}"><rect x="{f(VB[0]-12)}" y="{f(fy)}" width="{f(lado)}" height="{f(lado)}" rx="{f(lado*0.12)}" fill="{AZ}"/><path d="{TORRE}" fill="none" stroke="{AR}" stroke-width="7" stroke-linejoin="miter"/><path d="{BANDA}" fill="{AR}"/><path d="{PUERTA}" fill="{AR}"/></svg>\n', encoding='utf-8')


def icono(tam, margen=0.16, archivo=None):
    esc = tam * (1 - 2 * margen) / max(VB[2], VB[3])
    w = h = tam
    ox = (w / esc - VB[2]) / 2 - VB[0]
    oy = (h / esc - VB[3]) / 2 - VB[1]
    m = rasterizar(esc, ox, oy, w, h)
    sm = np.roll(np.roll(m, int(round(5 * esc)), 0), int(round(4 * esc)), 1)
    img = np.ones((h, w, 3)) * AZUL
    img = img * (1 - sm[..., None]) + SOMBRA * sm[..., None]
    img = img * (1 - m[..., None]) + ARENA * m[..., None]
    Image.fromarray(np.clip(img + 0.5, 0, 255).astype(np.uint8)).save(M / archivo)


icono(180, 0.14, 'apple-touch-icon.png')
icono(512, 0.16, 'icono-512.png')
icono(192, 0.16, 'icono-192.png')
# favicon-32 DEL ORIGINAL: el torreón recortado en cuadrado y reducido (nunca ampliado)
orig = Image.open(O).convert('RGB')
c = (int(EJE - 74), 33, int(EJE + 74), 33 + 148)
orig.crop(c).resize((32, 32), Image.LANCZOS).save(M / 'favicon-32.png')
# el original tal cual, sin el marco gris de maqueta (el rectángulo azul: x 12-182, y 0-235)
LO = orig.crop((12, 0, 183, 236))
LO.save(M / 'logo-original.png', optimize=True)
LO.save(M / 'logo-original.webp', quality=92, method=6)

# muestrario: original ×4 | redibujo ×4 | superpuestos (arena = original, contorno rojo = redibujo)
k = 4
o4 = np.asarray(orig.resize((W0 * k, H0 * k), Image.LANCZOS)).astype(np.float64)
r4 = rasterizar(k, EJE, 0, W0 * k, H0 * k)
red_img = np.ones_like(o4) * AZUL
sm4 = np.roll(np.roll(r4, 5 * k, 0), 4 * k, 1)
red_img = red_img * (1 - sm4[..., None]) + SOMBRA * sm4[..., None]
red_img = red_img * (1 - r4[..., None]) + ARENA * r4[..., None]
borde = cv2.morphologyEx((r4 > 0.5).astype(np.uint8), cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)) > 0
sup = o4.copy(); sup[borde] = [230, 40, 40]
mu = np.concatenate([o4, red_img, sup], 1)
Image.fromarray(np.clip(mu, 0, 255).astype(np.uint8)).save(RAW / 'marca-muestrario.png')

datos = {
    'medidas': {'fuente': 'ref/origen/logo1.png (200 × 250 px)', 'azul': AZ, 'arena': AR, 'sombra': SO, 'sombra_desplazamiento': [4, 5],
                'eje': EJE, 'muros': [35.3, 161.45], 'almenas_verticales': [69.5, 88.7, 108.1, 127.3], 'trazo': T,
                'arranque': ARR, 'base': BASE, 'radios': {'arco_exterior': R_EXT, 'banda': [R_B1, R_B2], 'puerta': R_P},
                'cabezas': 'y = 40,8 + 0,006·dx²', 'fondos': 'y = 59,7 + 0,005·dx²', 'iou_con_el_original': round(float(iou), 3)},
    'viewBox': VB, 'trazo': T, 'arranque': ARR, 'base': BASE,
    'radios': {'exterior': R_EXT, 'banda_int': R_B1, 'banda_ext': R_B2, 'puerta': R_P},
    'torre': TORRE, 'banda': BANDA, 'puerta': PUERTA,
    'arcos': {'exterior': arco_d(R_EXT), 'banda_ext': arco_d(R_B2), 'banda_int': arco_d(R_B1), 'puerta': arco_d(R_P)},
    'almenas': [[r2(x), r2(y)] for x, y in almenas],
    'logo_original': {'archivo': 'marca/logo-original.png', 'ancho': LO.width, 'alto': LO.height},
}
(M / 'logo.json').write_text(json.dumps(datos, ensure_ascii=False, indent=1), encoding='utf-8')
print('→ marca/ (logo.json, arcos.svg, arcos-linea.svg, favicon.svg, favicon-32.png, apple-touch-icon.png, icono-192/512.png, logo-original.png/.webp) y ref/raw/marca-muestrario.png')

# --- la imagen og (1200 × 630): el azul del logo, el torreón y sus arcos en línea arena con el portal real dentro (como la
#     portada), el nombre y el lema en Archivo. Necesita ref/raw/portada/portal.png (scripts/portada-preparar.py).
from PIL import ImageDraw, ImageFont
OG_W, OG_H = 1200, 630
og = Image.new('RGB', (OG_W, OG_H), tuple(int(v) for v in AZUL))
esc_og = 520 / VB[3]                      # el dibujo, 560 px de alto, apoyado abajo a la derecha
ox_og = (OG_W - 56) / esc_og - (VB[0] + VB[2])
oy_og = OG_H / esc_og - BASE - 0.5
# el portal dentro de la puerta (reducido, nunca ampliado: la puerta mide ~148 px aquí y la foto 288)
pt = RAIZ / 'ref/raw/portada/portal.png'
if pt.exists():
    pw = int(round((2 * R_P) * esc_og)); ph = int(round((BASE - (ARR - R_P)) * esc_og))
    foto = Image.open(pt).convert('RGB')
    k = max(pw / foto.width, ph / foto.height)
    foto = foto.resize((max(pw, round(foto.width * k)), max(ph, round(foto.height * k))), Image.LANCZOS)
    foto = foto.crop(((foto.width - pw) // 2, foto.height - ph, (foto.width - pw) // 2 + pw, foto.height))
    masc = Image.new('L', (pw, ph), 0)
    ImageDraw.Draw(masc).rectangle((0, pw // 2, pw, ph), fill=255)
    ImageDraw.Draw(masc).ellipse((0, 0, pw - 1, pw - 1), fill=255)
    og.paste(foto, (int(round((-R_P + ox_og) * esc_og)), int(round((ARR - R_P + oy_og) * esc_og))), masc)
S = 4
lin = np.zeros((OG_H * S, OG_W * S), np.uint8)
tq = lambda pts: np.array([[(x + ox_og) * esc_og * S, (y + oy_og) * esc_og * S] for x, y in pts], np.int32)
contorno = [(-R_EXT, BASE_EJE), (-MURO, BASE_EJE), (-MURO, almenas[0][1])] + almenas[1:] + [(MURO, BASE_EJE), (R_EXT, BASE_EJE), (R_EXT, ARR)] + puntos_arco(R_EXT, 0, math.pi) + [(-R_EXT, BASE_EJE)]
cv2.polylines(lin, [tq(contorno)], False, 255, int(round(0.9 * esc_og * S)), lineType=cv2.LINE_AA)
for r in (R_B1, R_B2, R_P):
    cv2.polylines(lin, [tq([(-r, BASE)] + puntos_arco(r, math.pi, 0) + [(r, BASE)])], False, 255, int(round(0.6 * esc_og * S)), lineType=cv2.LINE_AA)
lm = cv2.resize(lin, (OG_W, OG_H), interpolation=cv2.INTER_AREA).astype(np.float64)[..., None] / 255
a = np.asarray(og).astype(np.float64)
a = a * (1 - lm) + ARENA * lm
og = Image.fromarray(np.clip(a + .5, 0, 255).astype(np.uint8))
dr = ImageDraw.Draw(og)
ttf = RAIZ / 'ref/raw/fuentes/Archivo.ttf'
def letra(tam, peso, ancho):
    f = ImageFont.truetype(str(ttf), tam)
    try:
        f.set_variation_by_axes([peso, ancho])   # en Archivo: peso y anchura, en ese orden
    except Exception:
        pass
    return f
CREMA = (245, 242, 234)
dr.text((70, 92), 'CALLE MAYOR, 6 · LLANES', font=letra(22, 600, 118), fill=(216, 204, 174))
y = 140
for linea in ('Donde el mundo', 'se llama Llanes'):
    dr.text((66, y), linea, font=letra(62, 600, 112), fill=CREMA); y += 72
dr.text((70, y + 28), 'Nueve apartamentos en el casco antiguo,', font=letra(26, 400, 100), fill=(206, 198, 180))
dr.text((70, y + 64), 'a dos minutos andando del puerto.', font=letra(26, 400, 100), fill=(206, 198, 180))
dr.text((70, OG_H - 70), 'Apartamentos Turísticos Llanes', font=letra(24, 600, 110), fill=(216, 204, 174))
(RAIZ / 'img').mkdir(exist_ok=True)
og.save(RAIZ / 'img/og.jpg', quality=86, optimize=True, progressive=True)
print('→ img/og.jpg', og.size)
