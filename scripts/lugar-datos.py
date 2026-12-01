# «Entre el mar y los Picos» · datos del 3D y del plan B de Apartamentos Turísticos Llanes.
# Antes: python -I -X utf8 scripts/lugar-casa.py  y  scripts/lugar-vistas.py
# Salida: img/lugar/ (alturas en PNG y ortofotos en WebP), data/lugar-escena.json (la escena 3D) y
#         data/lugar-perfil.json (el plan B: el corte de norte a sur por el portal, del mar a los Picos).
#
# Coordenadas locales en metros desde el PORTAL (data/lugar-casa.json): x al este, z al sur, y = cota del MDT sobre el
# nivel del mar, A ESCALA REAL (sin exagerar; sin curvatura: a 26 km bajaría ~45 m). Alturas en PNG RGB:
# (R*256 + G) / 10 − 100 = metros.
#
# Mallas anidadas (cada una con su ortofoto):
#   casa   ±160 m a 2,5 m          · ortofoto PNOA z19 (0,2 m/px)    · el arranque, sobre el portal
#   villa  2,2 × 1,4 km a 5 m      · z17 (~1 m/px)                   · el casco, el puerto, el Sablón, Toró, San Pedro
#   valle  10 × 14 km a 40 m       · z14 (~10 m/px)                  · la costa de Poo a Andrín y la cara del Cuera
#   picos  22 × 15 km a 60 m       · z13 (~14 m/px)                  · los tres macizos de los Picos de Europa
#   lejos  48 × 41 km a 200 m      · z11 (~55 m/px)                  · el resto, de los Bufones de Pría a Cantabria
# En el móvil (y con ?ligera) las mismas cajas con el doble de paso.
#
# Fuentes: MDT05/MDT25 y PNOA del IGN (CC BY 4.0); edificios del Catastro INSPIRE (BuildingPart, con
# numberOfFloorsAboveGround); hitos de OpenStreetMap (ODbL) vía data/lugar-vistas.json.
#
# Uso: python -I -X utf8 scripts/lugar-datos.py [imagen-de-comprobación.jpg]
import json, math, runpy, sys, time, pathlib
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

C = runpy.run_path(str(pathlib.Path(__file__).with_name('lugar-comun.py')))
R, CACHE, DATA, altura_geo = C['R'], C['CACHE'], C['DATA'], C['altura_geo']
OUT = R / 'img' / 'lugar'; OUT.mkdir(parents=True, exist_ok=True)
CASA_J = json.loads((DATA / 'lugar-casa.json').read_text(encoding='utf-8'))
VIS_J = json.loads((DATA / 'lugar-vistas.json').read_text(encoding='utf-8'))
CASA = (CASA_J['lat'], CASA_J['lon'])
KX = 111320 * math.cos(math.radians(CASA[0])); KZ = 110950
def loc(lat, lon): return ((np.asarray(lon, np.float64) - CASA[1]) * KX, (CASA[0] - np.asarray(lat, np.float64)) * KZ)
def geo(x, z): return (CASA[0] - np.asarray(z, np.float64) / KZ, CASA[1] + np.asarray(x, np.float64) / KX)

CAJAS = {                     # x0, x1, z0, z1, paso (escritorio), paso (móvil)
    'casa': (-160.0, 160.0, -160.0, 160.0, 2.5, 5.0),
    'villa': (-1000.0, 1200.0, -800.0, 600.0, 5.0, 10.0),
    'valle': (-5000.0, 5000.0, -4000.0, 10000.0, 40.0, 80.0),
    'picos': (-19000.0, 3000.0, 17000.0, 32000.0, 60.0, 120.0),
    'lejos': (-26000.0, 22000.0, -8400.0, 33000.0, 200.0, 400.0),
}
ANIDADA = {'casa': 'villa', 'villa': 'valle', 'valle': 'lejos', 'picos': 'lejos'}
EDIF = CAJAS['villa'][:4]                               # la caja de los edificios en 3D: la de la villa


def alt_xz(x, z):
    x = np.asarray(x, np.float64); z = np.asarray(z, np.float64)
    la, lo = geo(x, z)
    return altura_geo(la, lo).reshape(x.shape)


def H(x, z): return float(alt_xz(np.array([x]), np.array([z]))[0])


def png_alturas(h, nombre, paso=0.5):
    h = np.round(h / paso) * paso
    v = np.clip(np.round((h + 100.0) * 10), 0, 65535).astype(np.uint16)
    rgb = np.stack([(v >> 8).astype(np.uint8), (v & 255).astype(np.uint8), np.zeros_like(v, np.uint8)], -1)
    Image.fromarray(rgb, 'RGB').save(OUT / nombre, optimize=True)


def rejilla(x0, x1, z0, z1, paso):
    xs = np.linspace(x0, x1, int(round((x1 - x0) / paso)) + 1); zs = np.linspace(z0, z1, int(round((z1 - z0) / paso)) + 1)
    return np.meshgrid(xs, zs)


# ------------------------------------------------------------------ el mar
# El MDT da 0 en el mar. Junto a la orilla (a menos de 160 m de tierra) el mar se queda a 0 y se ve la ortofoto (las
# olas, la espuma, la dársena); más lejos baja suave a −4 m y lo tapa el plano del mar (a −0,6 m, color medio del mar).
def baja_mar(Xg, Zg, h, paso):
    mar = h <= 0.05
    if not mar.any():
        return h
    d = ndimage.distance_transform_edt(mar) * paso
    hondo = np.clip((d - 160.0) / 140.0, 0, 1)
    return np.where(mar, -4.0 * hondo, h)


rasters = {}
alturas = {}
for nombre, (x0, x1, z0, z1, pa, pm) in CAJAS.items():
    for cal, paso in (('alta', pa), ('baja', pm)):
        Xg, Zg = rejilla(x0, x1, z0, z1, paso)
        h = alt_xz(Xg, Zg)
        assert not np.isnan(h).any(), 'huecos en el MDT de ' + nombre
        if paso >= 40:
            h = ndimage.gaussian_filter(h, 0.35)
        if nombre in ('casa', 'villa'):
            h = baja_mar(Xg, Zg, h, paso)
        else:
            h = np.where(h <= 0.05, -4.0, h)
        archivo = f'alturas-{nombre}-{int(paso * 10)}.png'
        png_alturas(h, archivo, 0.1 if paso < 10 else 0.5)
        rasters.setdefault(nombre, {'x0': x0, 'x1': x1, 'z0': z0, 'z1': z1, 'dentroDe': ANIDADA.get(nombre)})[cal] = {
            'paso': paso, 'w': Xg.shape[1], 'h': Xg.shape[0], 'archivo': archivo}
        if cal == 'alta':
            alturas[nombre] = (Xg, Zg, h)
        print(f'alturas {nombre} {cal}: {Xg.shape[1]}×{Xg.shape[0]} a {paso} m · {h.min():.1f}–{h.max():.1f} m')


# ------------------------------------------------------------------ ortofotos (WMTS del PNOA, teselas en caché)
def wmts_caja(x0, x1, z0, z1, zoom, W, Hh, nombre):
    f = CACHE / (nombre + '.png')
    if f.exists():
        return Image.open(f).convert('RGB')
    (N, O), (S, E) = geo(x0, z0), geo(x1, z1)
    im = C['orto_geo'](float(S), float(N), float(O), float(E), zoom, W, Hh)
    im.save(f); print('ortofoto', nombre, im.size, 'z' + str(zoom)); return im


def webp(im, nombre, q):
    im.save(OUT / nombre, quality=q, method=6)


ORTO = {'casa': (19, 1600, 1600), 'villa': (17, 2048, 1304), 'valle': (14, 1024, 1434), 'picos': (13, 1600, 1090),
        'lejos': (11, 880, 844)}
orto = {}
imgs = {}
for nombre, (zoom, W, Hh) in ORTO.items():
    x0, x1, z0, z1 = CAJAS[nombre][:4]
    im = wmts_caja(x0, x1, z0, z1, zoom, W, Hh, f'lugar-pnoa-{nombre}-z{zoom}')
    imgs[nombre] = im
    alta, baja = f'orto-{nombre}-{W}.webp', f'orto-{nombre}-{W // 2}.webp'
    webp(im, alta, 66)
    if nombre == 'lejos':
        baja = alta
    else:
        webp(im.resize((W // 2, Hh // 2), Image.LANCZOS), baja, 68)
    orto[nombre] = {'x0': x0, 'x1': x1, 'z0': z0, 'z1': z1, 'archivos': {'alta': alta, 'baja': baja}}

# el color del mar (el plano del mar): la mediana de la ortofoto de la villa donde el MDT da 0 lejos de la orilla
Xv, Zv, hv = alturas['villa']
Bv = np.asarray(imgs['villa'], np.float32)
xx = ((Xv - CAJAS['villa'][0]) / (CAJAS['villa'][1] - CAJAS['villa'][0]) * Bv.shape[1]).astype(int).clip(0, Bv.shape[1] - 1)
zz = ((Zv - CAJAS['villa'][2]) / (CAJAS['villa'][3] - CAJAS['villa'][2]) * Bv.shape[0]).astype(int).clip(0, Bv.shape[0] - 1)
hondo = hv < -3.5
COLOR_MAR = '#%02x%02x%02x' % tuple(int(v) for v in np.median(Bv[zz[hondo], xx[hondo]], 0))
print('color del mar (mediana de la ortofoto, mar abierto):', COLOR_MAR, '·', int(hondo.sum()), 'muestras')


# ------------------------------------------------------------------ Catastro: los edificios de la villa
def bp_tesela(i, j, nx, ny):
    (N_, O_), (S_, E_) = geo(EDIF[0] + (EDIF[1] - EDIF[0]) * i / nx, EDIF[2] + (EDIF[3] - EDIF[2]) * j / ny), \
                         geo(EDIF[0] + (EDIF[1] - EDIF[0]) * (i + 1) / nx, EDIF[2] + (EDIF[3] - EDIF[2]) * (j + 1) / ny)
    return C['poligonos'](C['wfs_bu']('BU:BuildingPart', round(float(S_), 6), round(float(O_), 6), round(float(N_), 6),
                                       round(float(E_), 6), f'lugar-bp-v{i}-{j}.xml'))


NX_, NY_ = 6, 4
with ThreadPoolExecutor(3) as ex:
    trozos = list(ex.map(lambda ij: bp_tesela(ij[0], ij[1], NX_, NY_), [(i, j) for i in range(NX_) for j in range(NY_)]))
partes = {}
for tr in trozos:
    for p in tr:
        if p['anillos']:
            partes[p['id']] = p
print('Catastro: partes de edificio en la caja:', len(partes))
OE = np.asarray(imgs['villa'], np.float32); EH_, EW_ = OE.shape[:2]
def a_px_e(x, z): return ((np.asarray(x) - EDIF[0]) / (EDIF[1] - EDIF[0]) * EW_, (np.asarray(z) - EDIF[2]) / (EDIF[3] - EDIF[2]) * EH_)


def area(pts):
    return 0.5 * abs(sum(pts[i - 1][0] * pts[i][1] - pts[i][0] * pts[i - 1][1] for i in range(len(pts))))


def dp(P, eps):
    P = np.asarray(P, np.float64)
    if len(P) < 4: return P
    keep = np.zeros(len(P), bool); keep[0] = keep[-1] = True; pila = [(0, len(P) - 1)]
    while pila:
        a_, b_ = pila.pop()
        if b_ <= a_ + 1: continue
        ab = P[b_] - P[a_]; L = np.hypot(*ab)
        dd = np.abs(ab[0] * (P[a_ + 1:b_, 1] - P[a_, 1]) - ab[1] * (P[a_ + 1:b_, 0] - P[a_, 0])) / L if L > 0 else np.hypot(*(P[a_ + 1:b_] - P[a_]).T)
        i = int(dd.argmax())
        if dd[i] > eps: keep[a_ + 1 + i] = True; pila += [(a_, a_ + 1 + i), (a_ + 1 + i, b_)]
    return P[keep]


def dp_anillo(pts, eps):
    """Douglas-Peucker de un anillo: se parte por el vértice más lejano al primero (si no, degenera)."""
    P = np.asarray(pts, np.float64); k = int(np.hypot(*(P - P[0]).T).argmax())
    a_ = dp(np.vstack([P[:k + 1]]), eps); b_ = dp(np.vstack([P[k:], P[:1]]), eps)
    return np.vstack([a_[:-1], b_[:-1]])


RC = CASA_J['catastro']
ALTO_PISO = 3.0
lista = []
for pid, p in partes.items():
    pis = p['pisos']
    if pis == 0: continue                                         # partes solo bajo rasante
    pis = pis or 1
    an = p['anillos'][0]
    pts = np.array([loc(la, lo) for la, lo in an], np.float64)
    if np.allclose(pts[0], pts[-1]): pts = pts[:-1]
    if len(pts) < 3 or area(pts) < 6: continue
    cx, cz = pts.mean(0)
    if not (EDIF[0] < cx < EDIF[1] and EDIF[2] < cz < EDIF[3]): continue
    pts = dp_anillo(pts, 0.25)
    if len(pts) < 3: continue
    lista.append((pid, pis, pts))
# el color de cada tejado: la mediana de la ortofoto dentro de la huella, encogida un píxel
im_ids = Image.new('I', (EW_, EH_), -1); dids = ImageDraw.Draw(im_ids)
for k, (pid, pis, pts) in enumerate(lista):
    px_, pz_ = a_px_e(pts[:, 0], pts[:, 1])
    dids.polygon(list(zip(px_.tolist(), pz_.tolist())), fill=k)
ids = np.asarray(im_ids, np.int64)
ids_er = np.where(ndimage.minimum_filter(ids, 3) == ndimage.maximum_filter(ids, 3), ids, -1)
sel = ids_er >= 0
orden = np.argsort(ids_er[sel], kind='stable'); vals = OE[sel][orden]; claves = ids_er[sel][orden]
cortes = np.flatnonzero(np.diff(claves)) + 1
medianas = {}
for gc, gv in zip(np.split(claves, cortes), np.split(vals, cortes, axis=0)):
    if len(gc): medianas[int(gc[0])] = np.median(gv, 0)
edif = {'p': [], 'xz': [], 'y0': [], 'y1': [], 'c': [], 'pisos': [], 'casa': []}
for k, (pid, pis, pts) in enumerate(lista):
    suelo = alt_xz(pts[:, 0], pts[:, 1])
    y0 = float(suelo.min()) - 1.0
    y1 = float(np.median(np.maximum(suelo, 0))) + pis * ALTO_PISO + 0.3
    col = medianas.get(k)
    if col is None: col = np.array([150, 112, 98], np.float32)
    edif['p'].append(len(pts)); edif['xz'] += [int(round(v * 10)) for v in pts.ravel()]
    edif['y0'].append(int(round(y0 * 10))); edif['y1'].append(int(round(y1 * 10))); edif['pisos'].append(pis)
    edif['c'].append('%02x%02x%02x' % tuple(int(v) for v in np.clip(col, 0, 255)))
    edif['casa'].append(1 if pid.startswith(RC) else 0)
print('edificios en 3D:', len(edif['p']), '· vértices', sum(edif['p']), '· pisos: máx', max(edif['pisos']),
      '· media', round(float(np.mean(edif['pisos'])), 2), '· partes de la casa', sum(edif['casa']))
assert sum(edif['casa']) >= 1, 'la casa no está entre los edificios'
y_tejado_casa = max(edif['y1'][k] for k in range(len(edif['p'])) if edif['casa'][k]) / 10

# lo más alto en cada punto: relieve y tejados (rejilla de 10 m) para que la cámara no los atraviese
TX0, TZ0, TP = EDIF[0], EDIF[2], 10.0
TW, TH = int((EDIF[1] - EDIF[0]) / TP) + 1, int((EDIF[3] - EDIF[2]) / TP) + 1
techo = np.zeros((TH, TW), np.float32)
o = 0
for k, npun in enumerate(edif['p']):
    pts = np.array(edif['xz'][o:o + npun * 2], np.float64).reshape(-1, 2) / 10; o += npun * 2
    i0, i1 = int((pts[:, 0].min() - TX0) / TP), int((pts[:, 0].max() - TX0) / TP) + 1
    j0, j1 = int((pts[:, 1].min() - TZ0) / TP), int((pts[:, 1].max() - TZ0) / TP) + 1
    sl = (slice(max(j0, 0), min(j1 + 1, TH)), slice(max(i0, 0), min(i1 + 1, TW)))
    techo[sl] = np.maximum(techo[sl], edif['y1'][k] / 10)
def techo_xz(x, z):
    x = np.asarray(x); z = np.asarray(z)
    i = np.clip(((x - TX0) / TP).astype(int), 0, TW - 1); j = np.clip(((z - TZ0) / TP).astype(int), 0, TH - 1)
    dentro = (x >= EDIF[0]) & (x <= EDIF[1]) & (z >= EDIF[2]) & (z <= EDIF[3])
    return np.where(dentro, techo[j, i], 0)
def tope_xz(x, z): return np.maximum(alt_xz(x, z), techo_xz(x, z))


# ------------------------------------------------------------------ los hitos en la escena
HITOS = []
for h in VIS_J['hitos']:
    x, z = loc(h['lat'], h['lon'])
    y = max(H(float(x), float(z)), 0.0)
    if h['tipo'] == 'cumbre':
        y = h['cota']
    HITOS.append({'nombre': h['nombre'], 'tipo': h['tipo'], 'x': round(float(x), 1), 'z': round(float(z), 1), 'y': round(float(y), 1),
                  'cota': h['cota'], 'km': h['km_linea_recta'], 'rumbo': h['rumbo'], 'sierra': h.get('sierra', '')})
dentro = lambda r, x, z: r['x0'] < x < r['x1'] and r['z0'] < z < r['z1']
fuera = [h['nombre'] for h in HITOS if not dentro(rasters['lejos'], h['x'], h['z'])]
print('hitos fuera de la escena:', fuera or 'ninguno')


# ------------------------------------------------------------------ el raíl de la cámara
# Cada clave: p (scroll 0–1), posición (x, y sobre el mar, z), rumbo y bajada de la mirada (grados bajo la horizontal).
# Las posiciones y la mirada se interpolan con Hermite monótono (como en js/lugar.js); la mirada, como un punto a 1,5 km.
VA = VIS_J['vista_aire']
VAx, VAz = float(loc(VA['lat'], VA['lon'])[0]), float(loc(VA['lat'], VA['lon'])[1])
nf = math.radians(CASA_J['rumbo_fachada']); fx, fz = math.sin(nf), -math.cos(nf)      # hacia la calle, delante del portal
def h_de(nombre): return next(h for h in HITOS if h['nombre'] == nombre)
def rumbo_a(x0, z0, x1, z1): return (math.degrees(math.atan2(x1 - x0, -(z1 - z0))) + 360) % 360
URR = h_de('Picu Urriellu (Naranjo de Bulnes)')
TUR = h_de('Pico Turbina')
FASES = [  # p, nombre de la fase (para el HUD)
    (0.00, 'portal'), (0.12, 'puerto'), (0.30, 'costa'), (0.56, 'cuera'), (0.76, 'picos')]
claves = [
    # el portal: delante de la fachada, sobre la calle, mirando abajo al portal
    (0.000, [fx * 26, 58.0, fz * 26], (CASA_J['rumbo_fachada'] + 180) % 360, 62.0),
    (0.045, [fx * 40, 95.0, fz * 40 + 30], (CASA_J['rumbo_fachada'] + 180) % 360, 70.0),
    # sube sobre el casco y gira al norte: el puerto a la derecha, el Sablón delante, San Pedro a la izquierda, el mar
    (0.120, [-40.0, 190.0, 330.0], 18.0, 24.0),
    (0.220, [120.0, 280.0, 120.0], 28.0, 17.0),
    # sobre el mar, al norte de San Pedro: la costa hacia poniente (Poo, Celorio, Niembro, Gulpiyuri, Pría)
    (0.330, [-200.0, 360.0, -900.0], 292.0, 9.0),
    (0.460, [-700.0, 440.0, -1600.0], 280.0, 5.5),
    # gira a la izquierda hacia el sur, subiendo: el Cuera detrás de la villa
    (0.580, [-300.0, 600.0, -2000.0], 218.0, 8.0),
    (0.700, [VAx, float(VA['alto']) + 25, VAz - 380], rumbo_a(VAx, VAz - 380, TUR['x'], TUR['z']), 8.5),
    # los Picos asoman por encima del Cuera; un empujón lento hacia el sur que acaba en VISTA_AIRE (el punto desde el
    # que data/lugar-vistas.json calcula qué se ve «desde el aire»)
    (0.840, [VAx, float(VA['alto']) + 10, VAz - 150], rumbo_a(VAx, VAz - 150, URR['x'], URR['z']), 6.5),
    (1.000, [VAx, float(VA['alto']), VAz], rumbo_a(VAx, VAz, URR['x'], URR['z']), 6.0),
]
def mira_de(pos, rb, baja, d=1500.0):
    r_, b_ = math.radians(rb), math.radians(baja)
    return [pos[0] + math.sin(r_) * math.cos(b_) * d, pos[1] - math.sin(b_) * d, pos[2] - math.cos(r_) * math.cos(b_) * d]
vuelo = []
for p, pos, rb, baja in claves:
    pos = [round(float(v), 1) for v in pos]
    # la primera clave mira AL portal (a 1,5 m del suelo), no a un punto a 1,5 km
    mira = [0.0, CASA_J['cota'] + 1.5, 0.0] if p == 0 else mira_de(pos, rb, baja)
    vuelo.append({'p': p, 'pos': pos, 'mira': [round(float(v), 1) for v in mira], 'rumbo': round(rb, 1)})


def monotona(ps, vs):
    k = len(ps); dd = [(vs[i + 1] - vs[i]) / (ps[i + 1] - ps[i]) for i in range(k - 1)]; mm = [0.0] * k
    for i in range(1, k - 1):
        if dd[i - 1] * dd[i] <= 0: continue
        h0, h1 = ps[i] - ps[i - 1], ps[i + 1] - ps[i]
        mm[i] = 3 * (h0 + h1) / ((2 * h1 + h0) / dd[i - 1] + (h1 + 2 * h0) / dd[i])
    ps = np.array(ps); vs = np.array(vs); mm = np.array(mm)
    def f(p):
        j = np.clip(np.searchsorted(ps, p, side='right') - 1, 0, k - 2)
        h = ps[j + 1] - ps[j]; t = np.clip((p - ps[j]) / h, 0, 1)
        return (2 * t**3 - 3 * t**2 + 1) * vs[j] + (t**3 - 2 * t**2 + t) * h * mm[j] + (-2 * t**3 + 3 * t**2) * vs[j + 1] + (t**3 - t**2) * h * mm[j + 1]
    return f


def holgura(vu, n_=6000):
    ps = [v['p'] for v in vu]
    fx_, fy_, fz_ = (monotona(ps, [v['pos'][i] for v in vu]) for i in range(3))
    Pp = np.linspace(0, 1, n_); x_, z_ = fx_(Pp), fz_(Pp)
    return fy_(Pp) - tope_xz(x_, z_), Pp


for vuelta in range(60):
    hol, Pp = holgura(vuelo)
    falta = hol - 30.0
    if falta.min() >= 0: break
    k = int(falta.argmin()); j = min(range(len(vuelo)), key=lambda i: abs(vuelo[i]['p'] - Pp[k]))
    vuelo[j]['pos'][1] = round(vuelo[j]['pos'][1] + max(4.0, -float(falta[k]) + 3), 1)
    vuelo[j]['mira'] = [round(float(v), 1) for v in (mira_de(vuelo[j]['pos'], claves[j][2], claves[j][3]) if j else vuelo[j]['mira'])]
hol, Pp = holgura(vuelo)
print(f'raíl: {len(vuelo)} claves · holgura mínima sobre relieve y tejados: {hol.min():.0f} m (en p = {Pp[hol.argmin()]:.3f})')


# en cada clave, qué hitos caen en el encuadre (a ±30° del centro) y a qué distancia
def en_vista(v):
    c = np.array(v['pos']); t = np.array(v['mira']); rb = rumbo_a(c[0], c[2], t[0], t[2]); out = []
    for h in HITOS:
        d = rumbo_a(c[0], c[2], h['x'], h['z']); dh = (d - rb + 540) % 360 - 180
        if abs(dh) < 30: out.append(h['nombre'])
    return out
for v in vuelo:
    print(f"  p {v['p']:.3f} · cámara a {v['pos'][1]:.0f} m · rumbo {v['rumbo']:.0f}° · en el encuadre: {', '.join(en_vista(v)[:9])}")


# ------------------------------------------------------------------ el plan B: el corte de norte a sur por el portal
# La línea va del mar (3 km al norte del portal) por el portal hasta pasado el Picu Urriellu, con su rumbo (192°).
RB = URR['rumbo']
ux, uz = math.sin(math.radians(RB)), -math.cos(math.radians(RB))
S_ = np.arange(-3000.0, 30001.0, 50.0)
px_, pz_ = S_ * ux, S_ * uz
perfil_h = np.maximum(alt_xz(px_, pz_), 0.0)
cortan = []
for h in HITOS:
    s_ = h['x'] * ux + h['z'] * uz; lado = -h['x'] * uz + h['z'] * ux
    if h['tipo'] == 'cumbre' or abs(lado) < 600:
        cortan.append({'nombre': h['nombre'], 'tipo': h['tipo'], 'km': h['km'], 'cota': h['cota'], 's': round(s_ / 1000, 2),
                       'aLado': round(lado / 1000, 2), 'sierra': h['sierra']})
perfil = {
    'rumbo': RB, 'hacia': 'Picu Urriellu (Naranjo de Bulnes)',
    'unidad': 's: km desde el portal a lo largo de la línea (negativo: al norte, en el mar); h: m sobre el mar (MDT05/MDT25)',
    'paso_m': 50, 's0': -3.0, 'h': [int(round(v)) for v in perfil_h],
    'hitos': sorted(cortan, key=lambda c: c['s']),
    'portal': {'s': 0, 'cota': CASA_J['cota']},
    'fuente': 'Relieve: MDT05 y MDT25 del IGN (CC BY 4.0). Hitos: OpenStreetMap (ODbL), cotas MDT05/OSM (data/lugar-vistas.json).',
}
(DATA / 'lugar-perfil.json').write_text(json.dumps(perfil, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print('escrito data/lugar-perfil.json', (DATA / 'lugar-perfil.json').stat().st_size // 1024, 'KB · máx', int(perfil_h.max()), 'm')

# ------------------------------------------------------------------ la escena
escena = {
    'lat': CASA[0], 'lon': CASA[1], 'kx': round(KX, 2), 'kz': KZ, 'cota': CASA_J['cota'], 'rumboFachada': CASA_J['rumbo_fachada'],
    'tejadoCasa': round(y_tejado_casa, 1), 'colorMar': COLOR_MAR,
    'rasters': rasters, 'orto': orto, 'edificios': edif, 'cajaEdificios': list(EDIF),
    'hitos': HITOS, 'vuelo': vuelo, 'fases': [{'p': p, 'nombre': n} for p, n in FASES],
    'vistaAire': {'x': round(VAx, 1), 'z': round(VAz, 1), 'y': VA['alto']},
    'fuente': 'scripts/lugar-datos.py (agente Lugar 3D)', 'fecha': time.strftime('%Y-%m-%d'),
}
(DATA / 'lugar-escena.json').write_text(json.dumps(escena, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print('escrito data/lugar-escena.json', (DATA / 'lugar-escena.json').stat().st_size // 1024, 'KB')
tot = sum(f.stat().st_size for f in OUT.iterdir())
print('img/lugar/:', len(list(OUT.iterdir())), 'ficheros ·', tot // 1024, 'KB')

# imagen de comprobación (no va a la web): el raíl y los hitos sobre la ortofoto del valle
if len(sys.argv) > 1:
    x0, x1, z0, z1 = CAJAS['valle'][:4]
    base = imgs['valle']; W_ = 900; sc = W_ / (x1 - x0)
    im = base.resize((W_, int((z1 - z0) * sc)), Image.LANCZOS); dr = ImageDraw.Draw(im)
    px = lambda x, z: ((x - x0) * sc, (z - z0) * sc)
    ps = [v['p'] for v in vuelo]
    f3 = [monotona(ps, [v['pos'][i] for v in vuelo]) for i in range(3)]
    PP = np.linspace(0, 1, 400)
    dr.line([px(float(f3[0](p)), float(f3[2](p))) for p in PP], fill=(0, 220, 255), width=2)
    for v in vuelo:
        a = px(v['pos'][0], v['pos'][2]); b = px(v['pos'][0] + (v['mira'][0] - v['pos'][0]) * 0.4, v['pos'][2] + (v['mira'][2] - v['pos'][2]) * 0.4)
        dr.line([a, b], fill=(255, 200, 0), width=1); dr.text((a[0] + 4, a[1] - 4), f"{v['p']:.2f}", fill=(255, 255, 255))
    for h in HITOS:
        if dentro({'x0': x0, 'x1': x1, 'z0': z0, 'z1': z1}, h['x'], h['z']):
            x, y = px(h['x'], h['z']); dr.ellipse((x - 3, y - 3, x + 3, y + 3), outline=(255, 255, 255)); dr.text((x + 5, y - 5), h['nombre'], fill=(255, 255, 255))
    x, y = px(0, 0); dr.ellipse((x - 5, y - 5, x + 5, y + 5), fill=(255, 60, 60))
    im.save(sys.argv[1], quality=88); print('comprobación en', sys.argv[1])
