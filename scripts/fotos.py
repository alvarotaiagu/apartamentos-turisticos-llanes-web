# Fotos de dentro, del portal y del parking → img/fotos/ en WebP y JPG, NUNCA ampliadas (regla dura del encargo).
#   python -I -X utf8 scripts/fotos.py
# - Interiores profesionales de 1920 × 1281 (gran angular). Nitidez medida con scripts/fotos-nitidez.py (cociente de detalle
#   1:1 / 1:2 → ref/raw/nitidez.json): entre 0,42 y 0,69 casi todas; de cada estancia y tipo se usa la MÁS CLARA de las
#   plantas (las de varias plantas del mismo tipo son casi iguales). Las de 0,42-0,50 (3C07, 3C05, 3C09, 1A05…) no se usan.
# - Se sirven a 720, 1280 y 1920 (su tamaño): en la página, cada <img> lleva su ancho servido en --nat y el CSS no la deja
#   pasar de ahí; el visor tampoco.
# - Gradación común y suave: el morado de sofás y cabeceros (Estudios) un 22 % menos saturado y el amarillo de las paredes
#   y la luz cálida un 18 % menos, un poco del tinte cálido general fuera, extremos recortados al 0,3 %. Es color: sin
#   recortes ni fondos nuevos. No se falsea nada (el sofá sigue siendo morado).
# - Asignación por tipo DEDUCIDA de las fotos (A = Estudio, B = Estudio Superior, C = 1 dormitorio, 1C = con terraza):
#   POR CONFIRMAR con Antonio (en PENDIENTES).
# - Prohibidas: La_Revoltona y Playa_Poo (marca de agua de Turismo Asturias), sellos, logo de Porto Novo, números 1.-1-1…
#   La entrada (ENTRADA02) va ENTERA: las fotos antiguas enmarcadas de la pared son de terceros y no se recortan.
import json
from pathlib import Path
import numpy as np
import cv2
from PIL import Image, ImageOps

RAIZ = Path(__file__).resolve().parent.parent
O = RAIZ / 'ref/origen'
DEST = RAIZ / 'img/fotos'
DEST.mkdir(parents=True, exist_ok=True)
NIT = json.loads((RAIZ / 'ref/raw/nitidez.json').read_text(encoding='utf-8')) if (RAIZ / 'ref/raw/nitidez.json').exists() else {}

# nombre, fichero, tipo, estancia, alt
F = [
    # Estudio (A): una pieza para dos
    ('estudio-pieza', 'Apartamento2A02_.jpg', 'estudio', 'pieza', 'Estudio: el sofá cama morado delante y, tras una media pared, la cama de matrimonio con cabecero morado; suelo de madera y ventanal con cortinas'),
    ('estudio-salon', 'Apartamento2A01_.jpg', 'estudio', 'pieza', 'Estudio: sofá cama morado con cojines blancos, el mueble de la televisión y la cocina blanca al fondo'),
    ('estudio-cama', 'Apartamento2A03_.jpg', 'estudio', 'pieza', 'Estudio: la cama de matrimonio con cabecero morado, dos mesillas con lámpara y la ventana con cortinas'),
    ('estudio-cocina', 'Apartamento2A05_.jpg', 'estudio', 'cocina', 'Estudio: cocina blanca con vitrocerámica, fregadero, microondas y lavavajillas'),
    ('estudio-bano', 'Apartamento2A06_.jpg', 'estudio', 'bano', 'Estudio: baño gris con lavabo, espejo, secador de pared, radiador toallero e inodoro'),
    ('estudio-buhardilla', 'Apartamento3A02_.jpg', 'estudio', 'pieza', 'Estudio del tercer piso: el sofá cama morado y la cama, con las ventanas bajas de la buhardilla'),
    # Estudio Superior (B): más amplio, con lavadora
    ('superior-pieza', 'Apartamento2B02_.jpg', 'superior', 'pieza', 'Estudio Superior: la cama de matrimonio tras una media pared de madera y el sofá cama verde claro al lado'),
    ('superior-salon', 'Apartamento2B04_.jpg', 'superior', 'pieza', 'Estudio Superior: sofá cama verde claro, mesa y la cocina con nevera alta y lavadora al fondo'),
    ('superior-cama', 'Apartamento2B01_.jpg', 'superior', 'pieza', 'Estudio Superior: la cama de matrimonio junto al ventanal, con la media pared de madera y la cocina detrás'),
    ('superior-cocina', 'Apartamento3B02_.jpg', 'superior', 'cocina', 'Estudio Superior: cocina blanca con lavadora, lavavajillas, vitrocerámica, microondas y nevera alta con congelador'),
    ('superior-bano', 'Apartamento1B05_.jpg', 'superior', 'bano', 'Estudio Superior: baño con ducha, lavabo, secador de pared e inodoro'),
    ('superior-buhardilla', 'Apartamento3B03_.jpg', 'superior', 'pieza', 'Estudio Superior del tercer piso: la cama y el sofá verde bajo las ventanas de la buhardilla'),
    # Apartamento de 1 dormitorio (C)
    ('dormitorio-salon', 'Apartamento2C02_.jpg', 'dormitorio', 'salon', 'Apartamento de un dormitorio: salón con mesa, mueble de la televisión y la cocina con nevera alta y lavadora'),
    ('dormitorio-sofa', 'Apartamento2C01_.jpg', 'dormitorio', 'salon', 'Apartamento de un dormitorio: sofá cama verde, ventanales con visillos y mesa junto a la ventana'),
    ('dormitorio-cama', 'Apartamento2C04_.jpg', 'dormitorio', 'dormitorio', 'Apartamento de un dormitorio: el dormitorio aparte, con cama de matrimonio, cabecero de madera oscura y ventanal con visillos'),
    ('dormitorio-bano', 'Apartamento2C03_.jpg', 'dormitorio', 'bano', 'Apartamento de un dormitorio: baño con bañera, lavabo, secador de pared e inodoro'),
    # Apartamento de 1 dormitorio con terraza (1C)
    ('terraza-patio', 'Apartamento1C12_.jpg', 'terraza', 'terraza', 'La terraza privada: suelo de tarima, sillones de ratán con mesa, una sombrilla y la puerta acristalada del apartamento'),
    ('terraza-patio-2', 'Apartamento1C11_.jpg', 'terraza', 'terraza', 'La terraza privada vista desde la esquina: sombrilla, sillones de ratán y las dos puertas acristaladas'),
    ('terraza-salon', 'Apartamento1C08_.jpg', 'terraza', 'salon', 'Salón del apartamento con terraza: sofá cama, televisión y la puerta acristalada abierta a la terraza'),
    ('terraza-cama', 'Apartamento1C07_.jpg', 'terraza', 'dormitorio', 'Dormitorio del apartamento con terraza: cama de matrimonio, cabecero de madera oscura y televisión en la pared'),
    ('terraza-cocina', 'Apartamento1C03_.jpg', 'terraza', 'salon', 'Apartamento con terraza: mueble de la televisión y cocina con nevera alta, lavavajillas y lavadora'),
    ('terraza-bano', 'Apartamento1C05_.jpg', 'terraza', 'bano', 'Baño del apartamento con terraza: bañera con mampara, lavabo y secador de pared'),
    # la casa
    ('entrada', 'ENTRADA02_.jpg', 'casa', 'portal', 'El portal por dentro: pasillo de mármol crema, fotos antiguas de Llanes enmarcadas en la pared, espejos en arco y una consola'),
    ('parking-1', 'parking01.jpg', 'casa', 'parking', 'La calle del parking, a 130 metros: la flecha señala la entrada'),
    ('parking-2', 'parking02.jpg', 'casa', 'parking', 'Llegando al parking: las flechas marcan el camino hasta la puerta del garaje'),
    ('fachada', 'fachada01.jpg', 'casa', 'fachada', 'La fachada de la Calle Mayor, 6: edificio salmón de tres plantas con balcón corrido de forja, mirador acristalado y el portal en arco de piedra abajo, en el centro'),
]
ANCHOS = [720, 1280, 1920]


def gradar(im):
    a = np.asarray(im).astype(np.float32) / 255.0
    # un poco del tinte cálido general fuera (20 % hacia el neutro)
    medias = a.reshape(-1, 3).mean(0)
    a = np.clip(a * (1 + 0.20 * (medias.mean() / np.maximum(medias, 1e-3) - 1)), 0, 1)
    lo, hi = np.percentile(a, 0.3), np.percentile(a, 99.7)
    a = np.clip((a - lo) / max(hi - lo, 1e-3), 0, 1)
    hsv = cv2.cvtColor(a.astype(np.float32), cv2.COLOR_RGB2HSV)
    h, s = hsv[..., 0], hsv[..., 1]
    dist = lambda c: np.abs(((h - c + 180) % 360) - 180)
    morado = np.clip(1 - dist(295) / 40, 0, 1) * np.clip((s - 0.12) / 0.2, 0, 1)
    amarillo = np.clip(1 - dist(45) / 25, 0, 1) * np.clip((s - 0.15) / 0.25, 0, 1)
    hsv[..., 1] = s * (1 - 0.22 * morado) * (1 - 0.18 * amarillo)
    a = cv2.cvtColor(hsv, cv2.COLOR_HSV2RGB)
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))


salida = []
for nombre, fichero, tipo, estancia, alt in F:
    im = ImageOps.exif_transpose(Image.open(O / fichero)).convert('RGB')
    im = gradar(im)
    w0, h0 = im.size
    anchos = sorted({a for a in ANCHOS if a < w0} | {w0})   # nunca por encima de su tamaño
    for a in anchos:
        r = im if a == w0 else im.resize((a, round(h0 * a / w0)), Image.LANCZOS)
        base = DEST / f'{nombre}-{a}'
        r.save(base.with_suffix('.jpg'), quality=80, optimize=True, progressive=True)
        r.save(base.with_suffix('.webp'), quality=78, method=6)
    nit = NIT.get(f'origen/{fichero}', {}).get('cociente')
    salida.append({'nombre': nombre, 'origen': fichero, 'tipo': tipo, 'estancia': estancia, 'alt': alt, 'ancho': w0, 'alto': h0, 'anchos': anchos, 'nitidez': nit})
    print(nombre.ljust(22), fichero.ljust(26), w0, h0, anchos, nit)
(DEST / 'fotos.json').write_text(json.dumps(salida, ensure_ascii=False, indent=1), encoding='utf-8')
print('→ img/fotos/ (%d fotos), img/fotos/fotos.json' % len(salida))
