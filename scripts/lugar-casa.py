# El portal de Apartamentos Turísticos Llanes (Calle Mayor, 6), comprobado contra el Catastro y la ortofoto PNOA.
# Salida: data/lugar-casa.json  { lat, lon, cota, catastro, fuente, rumbo_fachada, … } (contrato del ENCARGO)
#         ref/raw/lugar-casa-orto.jpg  (ortofoto PNOA z20 con la parcela, el edificio y los portales encima: prueba a ojo)
#
# Cómo se ha encontrado (2026-12-01; detalle en LUGAR.md, «La casa»):
#   1. Catastro por dirección (Consulta_DNPLOC, «CL MAYOR 6, LLANES»): parcela 8091803UP5089S, 8 inmuebles
#      (planta baja: tres locales y una vivienda; plantas 1.ª, 2.ª y 3.ª: un inmueble «vivienda» de 2013 cada una).
#   2. Catastro por coordenadas (Consulta_RCCOOR): la de su web (43,420479 −4,754548) cae en ESA parcela; la de Turismo
#      Asturias (43,420470 −4,754626) no cae en ninguna (está en la calle, junto a la esquina noroeste).
#   3. Direcciones INSPIRE del Catastro (wfsAD): el punto «Entrance» de CL MAYOR 6 está en 43,420481 −4,754594, sobre el
#      lindero norte de la parcela. Los impares (1, 3, 5, 7) quedan al otro lado de la calle, al norte: la Calle Mayor
#      pasa por delante, por el norte, y la fachada mira al noroeste-norte. Ese punto es el portal.
#   4. Ortofoto PNOA z20: el tejado del edificio y la calle estrecha delante (lo pinta ref/raw/lugar-casa-orto.jpg).
#   5. OSM no tiene este tramo de la Calle Mayor como vía (tiene la parte de levante, desde la Plaza Cristo Rey):
#      la calle se toma del Catastro (sus portales a los dos lados).
#
# Uso: python -I -X utf8 scripts/lugar-casa.py
import json, math, re, runpy, pathlib
import numpy as np
from PIL import ImageDraw

C = runpy.run_path(str(pathlib.Path(__file__).with_name('lugar-comun.py')))
R, CACHE, DATA, haversine, bajar = C['R'], C['CACHE'], C['DATA'], C['haversine'], C['bajar']

WEB = (43.420479, -4.754548)      # la de su web (apartamentosdellanes.com)
TA = (43.420470, -4.754626)       # la de Turismo Asturias
RC = '8091803UP5089S'

base = 'https://ovc.catastro.meh.es/ovcservweb/OVCSWLocalizacionRC/'
x_loc = bajar(base + 'OVCCallejero.asmx/Consulta_DNPLOC?Provincia=ASTURIAS&Municipio=LLANES&Sigla=CL&Calle=MAYOR'
              '&Numero=6&Bloque=&Escalera=&Planta=&Puerta=', CACHE / 'dnploc-mayor6.xml', minimo=300).decode('utf-8')
rcs = sorted(set(a + b for a, b in re.findall(r'<pc1>(\w+)</pc1>\s*<pc2>(\w+)</pc2>', x_loc)))
assert rcs == [RC], rcs
inmuebles = []
for car, c1, c2 in re.findall(r'<car>(\d+)</car>\s*<cc1>(\w)</cc1>\s*<cc2>(\w)</cc2>', x_loc):
    rc20 = RC + car + c1 + c2
    x = C['dnprc'](rc20)
    g = lambda t: (re.search('<' + t + r'>([^<]*)', x) or [None, ''])[1].strip()
    inmuebles.append({'rc': rc20, 'planta': re.search(r'Pl:(\w+)', g('ldt')).group(1) if 'Pl:' in g('ldt') else g('pt'),
                      'puerta': (re.search(r'Pt:(\w+)', g('ldt')) or [None, ''])[1], 'uso': g('luso'),
                      'm2': int(g('sfc') or 0), 'ano': int(g('ant') or 0)})
print('inmuebles:', [(i['planta'], i['puerta'], i['uso'], i['m2'], i['ano']) for i in inmuebles])

coor = {}
for nombre, (la, lo) in (('web', WEB), ('turismoAsturias', TA)):
    x = bajar(base + f'OVCCoordenadas.asmx/Consulta_RCCOOR?SRS=EPSG:4326&Coordenada_X={lo}&Coordenada_Y={la}',
              CACHE / f'rccoor-{nombre}.xml', minimo=200).decode('utf-8')
    m = re.search(r'<pc1>(\w+)</pc1>\s*<pc2>(\w+)</pc2>', x)
    coor[nombre] = m.group(1) + m.group(2) if m else None
print('coordenadas → parcela:', coor)

# la parcela
xcp = C['wfs_cp_parcela'](RC)
pl = list(map(float, re.search(r'<gml:posList[^>]*>([^<]+)', xcp).group(1).split()))
PARC = [(pl[i], pl[i + 1]) for i in range(0, len(pl), 2)]
area_parc = int(re.search(r'areaValue[^>]*>(\d+)', xcp).group(1))

# el portal: dirección INSPIRE del Catastro
S0, N0, O0, E0 = 43.4196, 43.4212, -4.7558, -4.7532
xad = bajar(f'https://ovc.catastro.meh.es/INSPIRE/wfsAD.aspx?service=wfs&version=2.0.0&request=GetFeature&typenames=AD:Address'
            f'&srsname=EPSG::4258&bbox={S0},{O0},{N0},{E0}', CACHE / 'lugar-ad-casa.xml', minimo=600).decode('latin-1')
mayor = {}
for f in re.findall(r'<ad:Address (.*?)</ad:Address>', xad, re.S):
    lid = re.search(r'localId>([^<]+)', f).group(1)          # 33.036.<vía>.<número>.<parcela>
    p = lid.split('.')
    if p[2] == '170':                                        # vía 170 = CL MAYOR (Consulta_DNPLOC: <cv>170</cv>)
        la, lo = map(float, re.search(r'<gml:pos>([^<]+)', f).group(1).split())
        mayor[p[3]] = {'parcela': p[4], 'lat': la, 'lon': lo, 'tipo': re.search(r'specification>([^<]+)', f).group(1)}
P6 = mayor['6']
assert P6['parcela'] == RC and P6['tipo'] == 'Entrance', P6
LAT, LON = P6['lat'], P6['lon']
print('portal (Catastro, Entrance):', LAT, LON)

k = 111320 * math.cos(math.radians(LAT))
loc = lambda la, lo: np.array([(lo - LON) * k, (LAT - la) * 110950])      # x al este, z al sur (m desde el portal)
geo = lambda x, z: (LAT - z / 110950, LON + x / k)
acimut = lambda v: (math.degrees(math.atan2(v[0], -v[1])) + 360) % 360

# la fachada: el lado de la parcela que pasa más cerca del portal; mira hacia fuera de la parcela
Q = np.array([loc(*q) for q in PARC])
mejor = None
for i in range(len(Q) - 1):
    a, b = Q[i], Q[i + 1]; ab = b - a; L = np.linalg.norm(ab)
    if L < 0.5:
        continue
    t = np.clip(-a @ ab / L ** 2, 0, 1); d = np.linalg.norm(a + t * ab)
    if mejor is None or d < mejor[0]:
        mejor = (d, a, b, L)
d_lindero, A, B, _ = mejor
# el lindero de la calle es una quebrada casi recta: se toman los vértices alineados a menos de 1,2 m de esa recta
u = (B - A) / np.linalg.norm(B - A); n = np.array([-u[1], u[0]])
cen = Q[:-1].mean(0)
if (cen - A) @ n > 0:
    n = -n                                                  # normal hacia fuera (hacia la calle)
en_calle = [q for q in Q[:-1] if abs((q - A) @ n) < 1.2]
proy = sorted((q - A) @ u for q in en_calle)
ancho_fachada = proy[-1] - proy[0]
RUMBO = acimut(n)
print(f'portal a {d_lindero:.1f} m del lindero; fachada ~{ancho_fachada:.1f} m, mira al {RUMBO:.0f}°; parcela {area_parc} m²')

# el edificio (BuildingPart) de la parcela
xbp = C['wfs_bu']('BU:BuildingPart', 43.4200, -4.7551, 43.4209, -4.7540, 'lugar-bp-casa.xml')
todas = C['poligonos'](xbp)
partes = [p for p in todas if p['id'].startswith(RC)]

# la calle: del portal, en la dirección de la fachada, hasta la primera pared de enfrente (Catastro)
def corte(o, dirv, a, b):
    m = np.array([dirv, a - b]).T
    if abs(np.linalg.det(m)) < 1e-9:
        return None
    t, s_ = np.linalg.solve(m, a - o)
    return t if t > 0.3 and 0 <= s_ <= 1 else None
ts = [t for p in todas if not p['id'].startswith(RC) for an in p['anillos']
      for q0, q1 in zip(an[:-1], an[1:]) for t in [corte(np.zeros(2), n, loc(*q0), loc(*q1))] if t]
ancho_calle = min(ts)
print('partes del edificio:', [(p['id'], p['pisos'], p['bajo'], round(C['centro_geo'](p['anillos'][0])[2])) for p in partes])

alt = lambda la, lo: float(C['altura_geo']([la], [lo])[0])
COTA = alt(LAT, LON)
calle = geo(*(n * 2.0))
COTA_CALLE = alt(*calle)
d = lambda p: round(float(haversine(p[0], p[1], LAT, LON)), 1)

RUMBOS = ['norte', 'nornordeste', 'nordeste', 'estenordeste', 'este', 'estesureste', 'sureste', 'sursureste', 'sur',
          'sursuroeste', 'suroeste', 'oestesuroeste', 'oeste', 'oestenoroeste', 'noroeste', 'nornoroeste']
hacia = lambda r: RUMBOS[round(r / 22.5) % 16]
casa = {
    'lat': round(LAT, 6), 'lon': round(LON, 6), 'cota': round(COTA),
    'catastro': RC,
    'fuente': 'Dirección General del Catastro: dirección INSPIRE (wfsAD, punto «Entrance» de CL MAYOR 6), parcela '
              '(wfsCP), edificio (wfsBU) y Consulta_DNPLOC / Consulta_RCCOOR, 2026-12-01; ortofoto PNOA (© IGN, CC BY 4.0); '
              'cota del MDT05 del IGN (CC BY 4.0). Comprobación en LUGAR.md, «La casa».',
    'rumbo_fachada': round(RUMBO),
    'nombre': 'Apartamentos Turísticos Llanes',
    'direccion': 'Calle Mayor, 6 · 33500 Llanes (Asturias)',
    'que_es': 'el portal (la puerta en arco de piedra de la foto de fachada), no el centro de la parcela',
    'parcela': {'rc': RC, 'm2': area_parc, 'anillo': [[round(float(v), 2) for v in loc(*q)] for q in PARC[:-1]],
                'centro': [round(v, 6) for v in C['centro_geo'](PARC)[:2]]},
    'inmuebles': inmuebles,
    'catastroNota': 'Ocho inmuebles: en planta baja tres locales y una vivienda pequeña; las plantas 1.ª, 2.ª y 3.ª son un '
                    'inmueble cada una («vivienda», 2013), que cuadra con «nueve apartamentos de 2013 en tres plantas».',
    'fachada': {'rumbo': round(RUMBO), 'hacia': hacia(RUMBO), 'ancho': round(float(ancho_fachada), 1),
                'nota': 'Da a la Calle Mayor, que pasa por delante, por el norte (los números impares, al otro lado). '
                        'El portal está algo al oeste del centro de la fachada, como en la foto.'},
    'calle': {'nombre': 'Calle Mayor', 'ancho_aprox': round(ancho_calle, 1), 'cota': round(COTA_CALLE, 1),
              'nota': 'ancho delante del portal: hasta la pared de enfrente (edificios del Catastro). OSM no tiene este tramo como vía.'},
    'gps': {
        'web': {'lat': WEB[0], 'lon': WEB[1], 'aMetros': d(WEB), 'parcela': coor['web'],
                'nota': 'cae dentro de la parcela, a unos metros del portal hacia el interior'},
        'turismoAsturias': {'lat': TA[0], 'lon': TA[1], 'aMetros': d(TA), 'parcela': coor['turismoAsturias'],
                            'nota': 'no cae en ninguna parcela: en la calle, junto a la esquina noroeste'},
    },
    'foto': {'archivo': 'fachada01.jpg', 'desde': 'la Calle Mayor, mirando al sur-sureste',
             'rumbo': round((RUMBO + 180) % 360)},
    'edificio': [{'id': p['id'], 'pisos': p['pisos'], 'bajo': p['bajo'],
                  'anillo': [[round(float(v), 2) for v in loc(*q)] for q in p['anillos'][0][:-1]]} for p in partes],
    'coordenadas': 'anillos en metros desde el portal (lat, lon): x al este, z al sur',
}
(DATA / 'lugar-casa.json').write_text(json.dumps(casa, ensure_ascii=False, indent=1), encoding='utf-8')
print('escrito data/lugar-casa.json')

# ------------------------------------------------------------------ la prueba a ojo
M = 32
S, N, O, E = LAT - M / 110950, LAT + M / 110950, LON - M / k, LON + M / k
W = 1000
im = C['orto_geo'](S, N, O, E, 20, W, W).convert('RGB')
dr = ImageDraw.Draw(im)
px = lambda la, lo: ((lo - O) / (E - O) * W, (N - la) / (N - S) * W)
for p in todas:
    dr.line([px(*q) for q in p['anillos'][0]], fill=(255, 230, 0) if not p['id'].startswith(RC) else (255, 120, 0), width=2)
dr.line([px(*q) for q in PARC], fill=(255, 30, 30), width=4)
for num, v in mayor.items():
    x, y = px(v['lat'], v['lon'])
    if 0 < x < W and 0 < y < W:
        dr.ellipse([x - 5, y - 5, x + 5, y + 5], outline=(0, 255, 255), width=2); dr.text((x + 7, y - 6), num, fill=(0, 255, 255))
ex, ey = px(*geo(*(n * 9)))
cx, cy = px(LAT, LON)
dr.line([cx, cy, ex, ey], fill=(255, 255, 255), width=3)
for (la, lo), col in ((WEB, (80, 255, 80)), (TA, (255, 80, 255))):
    x, y = px(la, lo); dr.rectangle([x - 5, y - 5, x + 5, y + 5], outline=col, width=2)
dr.text((8, 8), 'Rojo: parcela 8091803UP5089S · naranja: su edificio · cian: portales CL MAYOR (Catastro) · blanco: fachada',
        fill=(255, 255, 255))
dr.text((8, 24), 'Verde: coordenada de su web · magenta: Turismo Asturias · PNOA © IGN (CC BY 4.0)', fill=(255, 255, 255))
im.save(R / 'ref' / 'raw' / 'lugar-casa-orto.jpg', quality=88)
print('escrito ref/raw/lugar-casa-orto.jpg')
