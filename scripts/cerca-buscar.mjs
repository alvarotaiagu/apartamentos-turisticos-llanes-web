// «A un paso de todo» · paso 1: busca en OpenStreetMap (Overpass) los sitios del encargo por su nombre, cerca de Llanes y
// en el oriente de Asturias, y guarda TODOS los candidatos en ref/raw/cerca-osm.json para elegirlos uno a uno (por id) en
// scripts/cerca-rutas.mjs. Nada se elige aquí: solo se busca.
//   node scripts/cerca-buscar.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { overpass } from './cerca-util.mjs';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// cerca: la villa (unos 2 km alrededor del portal); lejos: el oriente (de Ribadesella a Bulnes)
const CERCA = '43.405,-4.78,43.432,-4.73';
const LEJOS = '43.15,-5.15,43.48,-4.5';
const q = `[out:json][timeout:120];
(
  nwr["name"~"Sablón|Toró|Puerto Chico|San Pedro|Conceyu|Santa María|Torreón|Cubos de la Memoria|Puerto de Llanes|Faro|Estación|Llanes",i](${CERCA});
  nwr["leisure"="marina"](${CERCA});
  nwr["harbour"](${CERCA});
  nwr["natural"="beach"](${CERCA});
  nwr["railway"="station"](${CERCA});
  nwr["amenity"="bus_station"](${CERCA});
  nwr["highway"="bus_stop"]["name"~"Llanes|estación",i](${CERCA});
  nwr["name"~"Bufones de Pría|Bufones|Gulpiyuri|Cuevas del Mar|San Antolín|Covadonga|Lago Enol|Lago de la Ercina|Lagos de Covadonga|Poncebos|Bulnes|Funicular",i](${LEJOS});
  node["place"~"town|village"]["name"~"^(Ribadesella|Cangas de Onís|Covadonga|Bulnes|Poncebos|Llanes|Ribadesella / Ribeseya|Cangues d'Onís / Cangas de Onís)$",i](${LEJOS});
);
out tags center;`;
const j = await overpass(q);
const sitios = j.elements.filter((e) => e.tags && (e.tags.name || e.tags.harbour || e.tags.leisure)).map((e) => {
  const c = e.center || e;
  return { type: e.type, id: e.id, lat: c.lat, lon: c.lon, tags: e.tags };
});
fs.mkdirSync(path.join(RAIZ, 'ref/raw'), { recursive: true });
fs.writeFileSync(path.join(RAIZ, 'ref/raw/cerca-osm.json'), JSON.stringify({ fecha: new Date().toISOString().slice(0, 10), fuente: 'OpenStreetMap (Overpass), ODbL', sitios }, null, 1));
for (const s of sitios) console.log(`${s.type}/${s.id}`.padEnd(22), (s.tags.name || '').padEnd(48), Object.entries(s.tags).filter(([k]) => /^(natural|tourism|historic|amenity|railway|place|leisure|harbour|building|man_made|highway|public_transport|aerialway)$/.test(k)).map(([k, v]) => k + '=' + v).join(' '));
console.log(sitios.length + ' candidatos → ref/raw/cerca-osm.json');
