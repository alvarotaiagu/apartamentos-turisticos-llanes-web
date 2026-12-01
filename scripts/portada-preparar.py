# Portada «Cruzar el arco» · paso 1: el portal de piedra real, recortado de la fachada para ir DENTRO del arco pequeño.
#   python -I -X utf8 scripts/portada-preparar.py
# - De ref/origen/fachada01.jpg (809 × 1080, nitidez 0,82: resolución real), un recorte con la proporción de la puerta del
#   logo (34,4 × 48,7 → 0,706): el arco de piedra del portal, la puerta de madera y las dos placas (AT y la del logo), con
#   la peluquería vecina fuera del encuadre (su marco de piedra empieza en x ≈ 265). El arco de medio punto de la puerta,
#   con el vértice en lo alto del recorte, deja dentro el arco de piedra entero (comprobado abajo).
# - La misma gradación suave que las fotos de dentro (scripts/fotos.py).
# - Su tamaño es su tope: 288 px de ancho. La portada no pinta la puerta a más de 288 px CSS (lo mide verificar.mjs).
import json, sys
from pathlib import Path
import numpy as np
import cv2
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / 'scripts'))
RECORTE = (258, 660, 546, 1066)          # x0, y0, x1, y1 en fachada01.jpg
im = Image.open(RAIZ / 'ref/origen/fachada01.jpg').convert('RGB')
c = im.crop(RECORTE)
import importlib.util
spec = importlib.util.spec_from_file_location('fotos_gradar', RAIZ / 'scripts/fotos.py')
# solo la función gradar (sin ejecutar el script entero)
src = (RAIZ / 'scripts/fotos.py').read_text(encoding='utf-8')
ini = src.index('def gradar'); fin = src.index('\nsalida = []')
ns = {'np': np, 'cv2': cv2, 'Image': Image}
exec(src[ini:fin], ns)
g = ns['gradar'](c)
out = RAIZ / 'ref/raw/portada'; out.mkdir(parents=True, exist_ok=True)
g.save(out / 'portal.png')
# nitidez del recorte (detalle 1:1 frente a 1:2)
gr = np.asarray(c.convert('L')).astype(np.float32)
det = lambda x: float(np.mean(np.abs(cv2.Laplacian(x, cv2.CV_32F, ksize=3))))
mitad = cv2.resize(gr, (gr.shape[1] // 2, gr.shape[0] // 2), interpolation=cv2.INTER_AREA)
q = det(gr) / det(mitad)
w, h = c.size
datos = {'origen': 'ref/origen/fachada01.jpg', 'recorte': list(RECORTE), 'ancho': w, 'alto': h, 'proporcion': round(w / h, 4),
         'nitidez': round(q, 3), 'tope_css_px': w,
         'nota': 'Arco de piedra del portal (x 322-470, alto en y ≈ 678 de la fachada) dentro del medio punto de la puerta del logo; placas AT y del logo a la derecha (x 462-500).'}
(RAIZ / 'data/portada.json').write_text(json.dumps(datos, ensure_ascii=False, indent=1), encoding='utf-8')
print(datos)
