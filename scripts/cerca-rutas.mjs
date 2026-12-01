// «A un paso de todo» y «Cómo llegar»: rutas de OSRM desde el PORTAL (data/lugar-casa.json, del agente Lugar 3D).
//   node scripts/cerca-rutas.mjs        → data/cerca.json
// - Cada sitio es un objeto de OpenStreetMap elegido a mano por su id (candidatos en ref/raw/cerca-osm.json, de
//   scripts/cerca-buscar.mjs, y búsquedas en Nominatim apuntadas abajo). Sus nodos se piden a la API de OSM
//   (api.openstreetmap.org, ODbL) y la ruta va hasta el NODO MÁS CERCANO al portal (la orilla de la playa, el muro de la
//   iglesia, el arranque del paseo): es la distancia que se anda de verdad. Los puntos que no son de OSM (el parking y el
//   sitio para descargar) salen de los enlaces de Google Maps de su propia web.
// - A pie: routing.openstreetmap.de/routed-foot (OSRM, perfil a pie, ~5 km/h). En coche: router.project-osrm.org (sin
//   tráfico; orientativo). Minutos redondeados hacia arriba (nunca se promete menos de lo que es).
// - Si Lugar cambia el portal: volver a pasar este script y `node construir.mjs` (las cifras salen de aquí a toda la web).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ruta, dormir, hav, UA } from './cerca-util.mjs';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const LC = path.join(RAIZ, 'data/lugar-casa.json');
const lugar = fs.existsSync(LC) ? JSON.parse(fs.readFileSync(LC, 'utf8')) : null;
const CASA = lugar && lugar.lat ? { lat: lugar.lat, lon: lugar.lon, fuente: 'data/lugar-casa.json (Lugar 3D: el portal, Catastro ' + (lugar.catastro || '') + ')' }
  : { lat: 43.420479, lon: -4.754548, fuente: 'su web, SIN COMPROBAR (aún no está data/lugar-casa.json): rehacer al final' };
console.log('portal:', CASA.lat, CASA.lon, '·', CASA.fuente);

// a pie (los anillos) · id, nombre, tipo (para el icono), osm o punto fijo
const A_PIE = [
  { id: 'parking', nombre: 'El parking de los apartamentos', tipo: 'parking', punto: { lat: 43.420916, lon: -4.754348 }, fuente: 'el enlace de Google Maps de su web (página Reservas)' },
  { id: 'puerto', nombre: 'El puerto', tipo: 'puerto', osm: 'way/28818849', nota: 'el muelle (calle El Muelle), donde empieza la dársena' },
  { id: 'torreon', nombre: 'El Torreón', tipo: 'monumento', osm: 'way/113818781', nota: 'Torreón de Llanes (siglo XIII), BIC' },
  { id: 'basilica', nombre: 'Basílica de Santa María del Conceyu', tipo: 'monumento', osm: 'way/35980342' },
  { id: 'sablon', nombre: 'Playa del Sablón', tipo: 'playa', osm: 'way/42203106' },
  { id: 'sanpedro', nombre: 'Paseo de San Pedro', tipo: 'paseo', osm: 'way/44502008', nota: 'el arranque del paseo, sobre el Sablón' },
  { id: 'cubos', nombre: 'Los Cubos de la Memoria', tipo: 'monumento', osm: 'way/379451521', nota: 'de Agustín Ibarrola, en el espigón del puerto' },
  { id: 'puertochico', nombre: 'Playa de Puerto Chico', tipo: 'playa', osm: 'way/515851981' },
  { id: 'toro', nombre: 'Playa de Toró', tipo: 'playa', osm: 'way/42202282' },
  { id: 'feve', nombre: 'Estación de tren (FEVE)', tipo: 'tren', osm: 'node/12926284068' },
  { id: 'bus', nombre: 'Estación de autobuses', tipo: 'bus', osm: 'way/40800645' },
];
// en coche (fuera del último arco)
const EN_COCHE = [
  { id: 'pria', nombre: 'Bufones de Pría', tipo: 'costa', osm: 'way/560577650', nota: 'hasta su aparcamiento' },
  { id: 'sanantolin', nombre: 'Playa de San Antolín', tipo: 'playa', osm: 'way/846913012', nota: 'hasta su aparcamiento (al de la playa, way/81243650, OSRM llegaba por pistas)' },
  { id: 'gulpiyuri', nombre: 'Playa de Gulpiyuri', tipo: 'playa', osm: 'way/520663412' },
  { id: 'cuevas', nombre: 'Playa de Cuevas del Mar', tipo: 'playa', osm: 'way/25924040' },
  { id: 'ribadesella', nombre: 'Ribadesella', tipo: 'villa', osm: 'node/29847633' },
  { id: 'cangas', nombre: 'Cangas de Onís', tipo: 'villa', osm: 'way/5075581', nota: 'el Puente Romano' },
  { id: 'covadonga', nombre: 'Covadonga', tipo: 'monte', osm: 'way/94842350', nota: 'la basílica' },
  { id: 'lagos', nombre: 'Lagos de Covadonga', tipo: 'monte', osm: 'way/833564650', nota: 'la parada de los Lagos; en temporada, el acceso en coche se restringe (consultar)' },
  { id: 'poncebos', nombre: 'Poncebos (funicular de Bulnes)', tipo: 'monte', osm: 'node/58157942', nota: 'la estación del funicular a Bulnes' },
];
const LLEGAR = [
  { id: 'oviedo', nombre: 'Oviedo', osm: 'node/493395619' },
  { id: 'santander', nombre: 'Santander', punto: { lat: 43.4618932, lon: -3.8100255 }, fuente: 'Nominatim (relation/340797, el centro)' },
  { id: 'aeropuerto', nombre: 'el aeropuerto de Asturias', osm: 'way/35951935' },
];
const DESCARGA = { lat: 43.4201513, lon: -4.7559178, fuente: 'su web: «para descargar las maletas»' };

async function nodos(osm) {
  const [t, n] = osm.split('/');
  const url = `https://api.openstreetmap.org/api/0.6/${t}/${n}${t === 'node' ? '' : '/full'}.json`;
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
      if (r.ok) {
        const j = await r.json();
        const ns = j.elements.filter((e) => e.type === 'node' && e.lat !== undefined);
        const el = j.elements.find((e) => e.type === t && String(e.id) === n);
        return { nodos: ns.map((e) => ({ lat: e.lat, lon: e.lon })), tags: (el && el.tags) || {} };
      }
    } catch (e) { /* reintenta */ }
    await dormir(1500 * (i + 1));
  }
  throw new Error('OSM no responde: ' + osm);
}
const r6 = (v) => +v.toFixed(6);
async function destino(s) {
  if (s.punto) return { lat: s.punto.lat, lon: s.punto.lon, fuente: s.fuente };
  const { nodos: ns, tags } = await nodos(s.osm);
  await dormir(400);
  let mejor = ns[0], d0 = Infinity;
  for (const p of ns) { const d = hav(CASA, p); if (d < d0) { d0 = d; mejor = p; } }
  const c = ns.reduce((a, p) => ({ lat: a.lat + p.lat / ns.length, lon: a.lon + p.lon / ns.length }), { lat: 0, lon: 0 });
  return { lat: r6(mejor.lat), lon: r6(mejor.lon), centro: { lat: r6(c.lat), lon: r6(c.lon) }, osm_nombre: tags.name || null };
}
const mapsDir = (d, modo) => `https://www.google.com/maps/dir/?api=1&origin=${CASA.lat},${CASA.lon}&destination=${d.lat},${d.lon}&travelmode=${modo}`;

const aPie = [];
for (const s of A_PIE) {
  const d = await destino(s);
  const r = await ruta(CASA, d, 'pie'); await dormir(600);
  const m = Math.round(r.routes[0].distance), min = Math.max(1, Math.ceil(r.routes[0].duration / 60));
  aPie.push({ id: s.id, nombre: s.nombre, tipo: s.tipo, osm: s.osm || null, nota: s.nota || null, ...d, metros: m, minutos: min, linea_recta_m: Math.round(hav(CASA, d)), maps: mapsDir(d, 'walking') });
  console.log('a pie  ', s.nombre.padEnd(40), m + ' m', min + ' min', '(recta ' + Math.round(hav(CASA, d)) + ' m)', d.osm_nombre || '');
}
const enCoche = [];
for (const s of EN_COCHE) {
  const d = await destino(s);
  const r = await ruta(CASA, d, 'coche'); await dormir(600);
  const km = +(r.routes[0].distance / 1000).toFixed(1), min = Math.max(1, Math.ceil(r.routes[0].duration / 60));
  enCoche.push({ id: s.id, nombre: s.nombre, tipo: s.tipo, osm: s.osm, nota: s.nota || null, ...d, km, minutos: min, maps: mapsDir(d, 'driving') });
  console.log('coche  ', s.nombre.padEnd(40), km + ' km', min + ' min', d.osm_nombre || '');
}
const llegar = [];
for (const s of LLEGAR) {
  const d = await destino(s);
  const r = await ruta(d, CASA, 'coche'); await dormir(600);
  const km = Math.round(r.routes[0].distance / 1000), min = Math.max(1, Math.ceil(r.routes[0].duration / 60));
  llegar.push({ id: s.id, nombre: s.nombre, osm: s.osm || null, lat: d.lat, lon: d.lon, km, minutos: min });
  console.log('llegar ', s.nombre.padEnd(40), km + ' km', min + ' min');
}
// de dónde se para a descargar al portal, andando
const rd = await ruta(DESCARGA, CASA, 'pie');
const descarga = { ...DESCARGA, metros: Math.round(rd.routes[0].distance), maps: `https://www.google.com/maps?q=${DESCARGA.lat},${DESCARGA.lon}` };
console.log('descarga', descarga.metros + ' m hasta el portal');

const salida = {
  fecha: new Date().toISOString().slice(0, 10),
  casa: CASA,
  fuentes: 'OpenStreetMap (© colaboradores de OpenStreetMap, ODbL): sitios y calles; OSRM: a pie (routing.openstreetmap.de/routed-foot) y en coche (router.project-osrm.org).',
  regla: 'Hasta el nodo de OSM más cercano al portal; minutos redondeados hacia arriba.',
  aPie, enCoche, llegar, descarga,
};
fs.writeFileSync(path.join(RAIZ, 'data/cerca.json'), JSON.stringify(salida, null, 1));
console.log('→ data/cerca.json');
