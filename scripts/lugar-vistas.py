# Los hitos de «Entre el mar y los Picos»: cumbres, playas, costa y pueblos, con cota y distancia real al portal.
# Salida: data/lugar-vistas.json  { hitos: [{ nombre, tipo, lat, lon, cota, km_linea_recta, fuente, … }], fuentes, licencias }
#
# - Nombres y posiciones: OpenStreetMap (Overpass; ids fijos abajo, para que el script dé siempre lo mismo).
#   Los pueblos se rotulan en castellano (Poo, Celorio, Barro, Niembro); el nombre de OSM (en asturiano) va en nombre_osm.
# - Cotas: MDT05 del IGN. En las cumbres, lo más alto a menos de 60 m del nodo de OSM (los nodos no siempre están en lo alto),
#   y la mayor de esa y la de OSM (ele) si están a menos de 30 m (el MDT05 rebaja las agujas); si no, el MDT05 con aviso.
# - km_linea_recta: gran círculo desde el portal (data/lugar-casa.json).
# - visible: si se ve sobre el relieve (MDT05/MDT25, curvatura con refracción k = 0,13) desde dos puntos:
#     «calle»: el portal, a 1,6 m del suelo;   «aire»: el último punto de la cámara del 3D (VISTA_AIRE, abajo).
#   Es suelo desnudo: casas y árboles tapan más (desde la calle, casi todo lo tapan las casas).
#
# Uso: python -I -X utf8 scripts/lugar-vistas.py
import json, math, runpy, pathlib
import numpy as np

C = runpy.run_path(str(pathlib.Path(__file__).with_name('lugar-comun.py')))
R, CACHE, DATA, haversine = C['R'], C['CACHE'], C['DATA'], C['haversine']
casa = json.loads((DATA / 'lugar-casa.json').read_text(encoding='utf-8'))
LAT, LON = casa['lat'], casa['lon']

# El último punto de la cámara del 3D: sobre el mar, 2 km al norte del portal, a 700 m, mirando al sur.
# Desde ahí asoman los Picos por encima del Cuera (desde la villa, el Cuera los tapa). js/lugar.js usa el mismo punto.
VISTA_AIRE = dict(norte=2000, este=0, alto=700)

# (tipo, id de OSM, nombre en la web, nota)
HITOS = [
    ('costa', 'pier*', 'El puerto', 'la dársena, entre los muelles de OSM'),
    ('costa', 'w44502008', 'Paseo de San Pedro', 'el paseo sobre el acantilado, al oeste de la villa'),
    ('costa', 'w379451521', 'Los Cubos de la Memoria', 'el rompeolas pintado por Agustín Ibarrola'),
    ('costa', 'n410699630', 'Faro de Llanes', 'en la punta de San Antón'),
    ('costa', 'n13041281010', 'Bufones de Pría', ''),
    ('playa', 'w42203106', 'Playa del Sablón', ''),
    ('playa', 'w515851981', 'Playa de Puerto Chico', 'OSM: «Puertu Chicu»'),
    ('playa', 'w42202282', 'Playa de Toró', ''),
    ('playa', 'w303092437', 'Playa de Poo', ''),
    ('playa', 'w1536930660', 'Playa de Palombina', 'en Celorio'),
    ('playa', 'r2188032', 'Playa de Borizo', 'OSM: «Playa de Borizu»'),
    ('playa', 'w50157286', 'Playa de Torimbia', 'OSM: «Torimbia»'),
    ('playa', 'w81243650', 'Playa de San Antolín', 'OSM: «Playa de San Antolín de Bedón»'),
    ('playa', 'w520663412', 'Playa de Gulpiyuri', 'la playa de interior'),
    ('playa', 'w351506578', 'Playa de La Ballota', ''),
    ('playa', 'w177004778', 'Playa de Andrín', 'OSM: «Playa de Andrin»'),
    ('pueblo', 'n55634925', 'Poo', 'OSM: «Po»'),
    ('pueblo', 'n2428300020', 'Celorio', 'OSM: «Celoriu»'),
    ('pueblo', 'n35971734', 'Barro', 'OSM: «Barru»'),
    ('pueblo', 'n35970854', 'Niembro', 'OSM: «Niembru»'),
    ('pueblo', 'n35971024', 'Posada de Llanes', ''),
    ('pueblo', 'n54944441', 'Nueva', ''),
    ('pueblo', 'n410434589', 'Porrúa', ''),
    ('pueblo', 'n514417614', 'La Pereda', ''),
    ('pueblo', 'n479865689', 'Cue', ''),
    ('pueblo', 'n505062798', 'Andrín', ''),
    ('cumbre', 'n6858803586', 'Pico Castiellu', 'el monte pequeño justo detrás de la villa'),
    ('cumbre', 'n3035413443', 'Pico Turbina', 'lo más alto de la Sierra del Cuera; OSM: «Torbina»'),
    ('cumbre', 'n1260546052', 'Cabeza Ladesna', 'Sierra del Cuera'),
    ('cumbre', 'n1260550470', 'Pico Haba', 'Sierra del Cuera'),
    ('cumbre', 'n6386119426', 'Cabeza Piedrallacia', 'Sierra del Cuera'),
    ('cumbre', 'n3035466377', 'Cabeza Liño', 'Sierra del Cuera'),
    ('cumbre', 'n948414574', 'Torre Cerredo', 'lo más alto de los Picos de Europa (y de la cordillera Cantábrica)'),
    ('cumbre', 'n129959999', 'Picu Urriellu (Naranjo de Bulnes)', 'Macizo Central'),
    ('cumbre', 'n129961981', 'Peña Vieja', 'Macizo Central'),
    ('cumbre', 'n1250024849', 'Torre de Llambrión', 'Macizo Central'),
    ('cumbre', 'n31866258', 'Pico Tesorero', 'Macizo Central'),
    ('cumbre', 'n1260545622', 'Pico de los Cabrones', 'Macizo Central'),
    ('cumbre', 'n1250040422', 'Peña Santa de Castilla', 'Macizo Occidental; OSM: «Peña Santa»'),
    ('cumbre', 'n26864015', 'Morra de Lechugales', 'Macizo Oriental (Ándara)'),
]

# ------------------------------------------------------------------ OSM
ids = {'node': [], 'way': [], 'relation': []}
for _, i, _, _ in HITOS:
    if i[0] in 'nwr' and i[1:].isdigit():
        ids[{'n': 'node', 'w': 'way', 'r': 'relation'}[i[0]]].append(i[1:])
q = '[out:json][timeout:90];(' + ''.join(f'{t}(id:{",".join(v)});' for t, v in ids.items() if v) + \
    'way["man_made"="pier"](around:400,43.4205,-4.7525););out center tags;'
osm = C['overpass'](q, 'lugar-osm-hitos.json')
porid = {e['type'][0] + str(e['id']): e for e in osm['elements']}
pos = lambda e: (e.get('lat') or e['center']['lat'], e.get('lon') or e['center']['lon'])
muelles = [pos(e) for e in osm['elements'] if e['tags'].get('man_made') == 'pier']
assert len(muelles) >= 4, muelles

# ------------------------------------------------------------------ cotas (MDT05 en una cajita alrededor de cada hito)
def cota(lat, lon, radio):
    dla, dlo = 0.0016, 0.0022
    r = C['wcs']('Elevacion4258_5', round(lat - dla, 5), round(lat + dla, 5), round(lon - dlo, 5), round(lon + dlo, 5),
                 f'mdt5-hito-{lat:.5f}_{lon:.5f}.tif')
    if radio <= 0:
        return float(r.muestrea(np.array([lat]), np.array([lon]))[0])
    fil = (r.N - lat) / r.sy; col = (lon - r.O) / r.sx
    yy, xx = np.mgrid[0:r.a.shape[0], 0:r.a.shape[1]]
    dy = (yy + 0.5 - fil) * r.sy * 110950; dx = (xx + 0.5 - col) * r.sx * 111320 * math.cos(math.radians(lat))
    m = (dx ** 2 + dy ** 2 <= radio ** 2) & ~np.isnan(r.a)
    i = np.argmax(np.where(m, r.a, -1e9))
    return float(r.a.flat[i]), (float(r.N - (yy.flat[i] + 0.5) * r.sy), float(r.O + (xx.flat[i] + 0.5) * r.sx))


def visible(vla, vlo, vh, tla, tlo, th, paso=20):
    """¿Se ve (tla, tlo, th) desde (vla, vlo, vh) sobre el relieve? Devuelve (bool, km donde tapa)."""
    d = float(haversine(vla, vlo, tla, tlo)); n = max(int(d / paso), 2)
    t = np.linspace(0, 1, n + 1)[1:-1]
    # se deja fuera el último 1 % (o 40 m): el propio hito no se tapa a sí mismo
    t = t[t * d < d - max(40, d * 0.01)]
    if not len(t):
        return True, None
    la = vla + (tla - vla) * t; lo = vlo + (tlo - vlo) * t
    h = C['altura_geo'](la, lo) - C['caida'](t * d)
    ang = (h - vh) / (t * d); ang_t = (th - float(C['caida'](d)) - vh) / d
    k = int(np.nanargmax(ang))
    return bool(ang[k] < ang_t), (None if ang[k] < ang_t else round(float(t[k] * d) / 1000, 2))


k_lon = 111320 * math.cos(math.radians(LAT))
AIRE = (LAT + VISTA_AIRE['norte'] / 110950, LON + VISTA_AIRE['este'] / k_lon, VISTA_AIRE['alto'])
CALLE = (LAT, LON, casa['calle']['cota'] + 1.6)

RUMBOS = ['norte', 'nornordeste', 'nordeste', 'estenordeste', 'este', 'estesureste', 'sureste', 'sursureste', 'sur',
          'sursuroeste', 'suroeste', 'oestesuroeste', 'oeste', 'oestenoroeste', 'noroeste', 'nornoroeste']
hitos = []
for tipo, i, nombre, nota in HITOS:
    if i == 'pier*':
        la, lo = float(np.mean([m[0] for m in muelles])), float(np.mean([m[1] for m in muelles]))
        fuente = f'OSM: centro de los {len(muelles)} muelles (man_made=pier) de la dársena; cota MDT05 IGN'
        e = {'tags': {}}
    else:
        e = porid[i]; la, lo = pos(e)
        fuente = f'OSM {dict(n="node", w="way", r="relation")[i[0]]}/{i[1:]}; cota MDT05 IGN'
    t = e['tags']
    item = {'nombre': nombre, 'tipo': tipo}
    if tipo == 'cumbre':
        c, (pla, plo) = cota(la, lo, 60)
        ele = t.get('ele')
        try:
            ele = round(float(str(ele).replace(',', '.').split()[0]))
        except Exception:
            ele = None
        item.update(lat=round(pla, 6), lon=round(plo, 6), cota=round(c))
        item['cota_mdt05'] = round(c)
        if ele is not None:
            item['cota_osm'] = ele
            # el MDT05 (suelo, rejilla de 5 m) rebaja las agujas: Urriellu 2.512 frente a 2.519 del mapa. Si OSM y el
            # MDT05 están a menos de 30 m, se da la mayor de las dos; si no, el MDT05 y un aviso (OSM puede estar mal).
            if abs(ele - c) <= 30:
                item['cota'] = max(ele, round(c))
            else:
                item['aviso_cota'] = f'OSM dice {ele} m y el MDT05 {round(c)} m: se usa el MDT05'
        item['sierra'] = 'Sierra del Cuera' if 'Cuera' in nota or nombre == 'Pico Castiellu' else 'Picos de Europa'
        if nombre == 'Pico Castiellu':
            item['sierra'] = 'delante del Cuera'
        tla, tlo, th = pla, plo, c
    else:
        c = cota(la, lo, 0)
        if tipo == 'playa':
            c = max(c, 0)
        item.update(lat=round(la, 6), lon=round(lo, 6), cota=round(c))
        tla, tlo, th = la, lo, c + (8 if tipo == 'pueblo' else 2)      # pueblos: tejados; costa y playas: la arena
    km = float(haversine(LAT, LON, item['lat'], item['lon'])) / 1000
    rb = float(C['rumbo'](LAT, LON, item['lat'], item['lon']))
    item['km_linea_recta'] = round(km, 2) if km < 10 else round(km, 1)
    item['rumbo'] = round(rb)
    item['hacia'] = RUMBOS[round(rb / 22.5) % 16]
    va, ta = visible(*AIRE, tla, tlo, th)
    vc, tc = visible(*CALLE, tla, tlo, th)
    item['visible'] = {'aire': va, 'calle': vc}
    if not va:
        item['tapado_desde_aire_a_km'] = ta
    if t.get('name') and t['name'] != nombre:
        item['nombre_osm'] = t['name']
    if nota:
        item['nota'] = nota
    item['fuente'] = fuente
    hitos.append(item)
    print(f"{tipo:7} {nombre:36} {item['km_linea_recta']:>6} km {item['cota']:>5} m {item['rumbo']:>4}°  aire={va!s:5} calle={vc!s:5}"
          + f"  (MDT05 {item.get('cota_mdt05', '-')}, OSM {item.get('cota_osm', '-')})" * (tipo == 'cumbre'))

out = {
    'portal': {'lat': LAT, 'lon': LON, 'cota': casa['cota'], 'de': 'data/lugar-casa.json'},
    'vista_aire': {**VISTA_AIRE, 'lat': round(AIRE[0], 6), 'lon': round(AIRE[1], 6),
                   'nota': 'último punto de la cámara del 3D: sobre el mar, al norte del portal, mirando al sur'},
    'visible_nota': 'Sobre el relieve desnudo (MDT05 y MDT25 del IGN, curvatura con refracción k = 0,13). «aire»: desde '
                    'vista_aire. «calle»: desde el portal a 1,6 m; en la calle las casas tapan casi todo, así que «calle: '
                    'true» solo quiere decir que el relieve no lo tapa.',
    'hitos': hitos,
    'fuentes': [
        {'nombre': 'OpenStreetMap', 'uso': 'nombres y posiciones de cumbres, playas, costa y pueblos', 'via': 'Overpass API',
         'fecha': '2026-12-01'},
        {'nombre': 'IGN, MDT05 y MDT25', 'uso': 'cotas y visibilidad', 'via': 'WCS servicios.idee.es/wcs-inspire/mdt',
         'fecha': '2026-12-01'},
        {'nombre': 'Dirección General del Catastro', 'uso': 'el portal (data/lugar-casa.json)', 'fecha': '2026-12-01'},
    ],
    'licencias': [
        {'datos': 'OpenStreetMap', 'licencia': 'ODbL 1.0', 'atribucion': '© colaboradores de OpenStreetMap'},
        {'datos': 'MDT05, MDT25 y ortofoto PNOA', 'licencia': 'CC BY 4.0', 'atribucion': '© Instituto Geográfico Nacional (IGN)'},
        {'datos': 'Catastro', 'licencia': 'uso libre citando la fuente', 'atribucion': '© Dirección General del Catastro'},
    ],
}
(DATA / 'lugar-vistas.json').write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8')
print('escrito data/lugar-vistas.json:', len(hitos), 'hitos')
