/* Apartamentos Turísticos Llanes · «Cruzar el arco» · genera las páginas a partir de sus fuentes *.src.html (utillaje de
   ../apartamentos-la-capitana-luarca-web).
   1. <!--parte:partes/archivo--> → el contenido de ese archivo (si falta, un comentario y la web sigue).
   2. {{clave}} → los datos del negocio (data/llanes.json, de ref/DATOS-LLANES.md) y las cifras medidas. Lo que no se sabe
      sale «por confirmar».
   3. Las distancias: data/cerca.json (OSRM desde el portal que entrega Lugar 3D en data/lugar-casa.json) y las cifras de
      Lugar (data/lugar-vistas.json): LAS MISMAS en toda la web (portada, la casa, «A un paso de todo», #lugar, llegar).
   4. La marca: marca/logo.json (scripts/marca.py): los arcos y el torreón redibujados, para la portada, «A un paso de
      todo», el pie y el 404. El logo original (marca/logo-original.png) va tal cual en la cabecera y el pie.
   5. <img data-foto="nombre" data-sizes="…" …> → <picture> WebP + JPG en los anchos de img/fotos/fotos.json. Cada <img>
      lleva su ancho natural en --nat y el CSS no la deja pasar de ahí: NINGUNA foto se ve por encima de su tamaño.
   6. Los <link>/<script> propios que no existen se quitan con un aviso, SALVO los de Lugar 3D (css/lugar.css,
      js/lugar.js): se dejan siempre.
   7. Ejecuta versionar.mjs (?v=<huella> en CSS y JS).
   Se edita SIEMPRE el *.src.html (o la parte); el .html generado se sobrescribe. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const existe = (f) => fs.existsSync(path.join(RAIZ, f));
const leer = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const leerJson = (f) => JSON.parse(leer(f));
const leerSi = (f) => (existe(f) ? leerJson(f) : null);
const D = leerJson('data/llanes.json');
const LOGO = leerJson('marca/logo.json');
const PORT = leerJson('img/portada/portada.json');
const FOTOS = leerJson('img/fotos/fotos.json');
const FOTO = new Map(FOTOS.map((f) => [f.nombre, f]));
const CERCA = leerSi('data/cerca.json');
const VISTAS = leerSi('data/lugar-vistas.json');
if (!CERCA) console.warn('  (falta data/cerca.json: node scripts/cerca-rutas.mjs)');
if (!VISTAS) console.warn('  (aún no está data/lugar-vistas.json de Lugar 3D: sus cifras salen «por confirmar»)');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const num = (n) => String(n).replace('.', ',');
const miles = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const ico = (n, t = 24) => `<svg class="ico" width="${t}" height="${t}" aria-hidden="true"><use href="#i-${n}" width="${t}" height="${t}"/></svg>`;
const PC = '<span class="pc">por confirmar</span>';
const tiempoTxt = (m) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}` : `${m} min`);

/* ---------- las cifras medidas: las mismas en toda la web ---------- */
const PIE = new Map((CERCA ? CERCA.aPie : []).map((s) => [s.id, s]));
const COCHE = new Map((CERCA ? CERCA.enCoche : []).map((s) => [s.id, s]));
const minA = (id) => (PIE.get(id) ? PIE.get(id).minutos : null);
const mA = (id) => (PIE.get(id) ? PIE.get(id).metros : null);
const HITO = new Map((VISTAS ? VISTAS.hitos : []).map((h) => [h.nombre, h]));
const kmH = (n) => { const h = HITO.get(n); return h ? num(h.km_linea_recta < 10 ? h.km_linea_recta.toFixed(1).replace(/\.0$/, '') : Math.round(h.km_linea_recta)) : null; };
const cotaH = (n) => { const h = HITO.get(n); return h ? miles(h.cota) : null; };

/* ---------- las fotos: <picture> WebP + JPG, nunca por encima de su tamaño ---------- */
function picture(nombre, { sizes = '100vw', cls = '', alt, lazy = true, prioridad = false, attrs = '' } = {}) {
  const f = FOTO.get(nombre);
  if (!f) throw new Error('foto que no existe: ' + nombre);
  const set = (ext) => f.anchos.map((w) => `img/fotos/${f.nombre}-${w}.${ext} ${w}w`).join(', ');
  const media = f.anchos.includes(1280) ? 1280 : f.anchos[f.anchos.length - 1];
  return `<picture><source type="image/webp" srcset="${set('webp')}" sizes="${sizes}"><img${cls ? ` class="${cls}"` : ''} src="img/fotos/${f.nombre}-${media}.jpg" srcset="${set('jpg')}" sizes="${sizes}" width="${f.ancho}" height="${f.alto}" style="--nat:${f.ancho}px" alt="${esc(alt === undefined ? f.alt : alt)}"${lazy ? ' loading="lazy"' : ''} decoding="async"${prioridad ? ' fetchpriority="high"' : ''} data-nombre="${f.nombre}"${attrs}></picture>`;
}
const datosFotos = () => `<script type="application/json" id="datos-fotos">${JSON.stringify(FOTOS.map((f) => ({ n: f.nombre, t: f.tipo, e: f.estancia, alt: f.alt, ancho: f.ancho, alto: f.alto, anchos: f.anchos })))}</script>`;

/* ---------- la marca: geometría de marca/logo.json ---------- */
const r2 = (v) => String(Math.round(v * 100) / 100);
const VB = LOGO.viewBox, VBs = VB.map(r2).join(' ');
const R = LOGO.radios, ARR = LOGO.arranque, BASE = LOGO.base;
const pct = (v) => (Math.round(v * 10000) / 100) + '%';

/* ---------- 1. la portada «Cruzar el arco» ---------- */
// El dibujo: el torreón y sus tres arcos concéntricos en línea arena (cada capa, un <svg> con el mismo viewBox, para que el
// cruce las haga crecer por separado). Dentro del arco pequeño, su portal de piedra real (img/portada/portal-*, 288 px como
// mucho: el CSS no deja la puerta pasar de ahí). Trazos con pathLength=1: se dibujan al cargar, de fuera hacia dentro.
const TR = 0.9;   // grueso de la línea en la portada (en unidades del logo: a 700 px de alto, ~4,7 px)
const pX = (x) => (x - VB[0]) / VB[2], pY = (y) => (y - VB[1]) / VB[3];
const PUERTA_CAJA = { left: pX(-R.puerta + TR / 2), top: pY(ARR - R.puerta + TR / 2), width: (2 * R.puerta - TR) / VB[2], height: (BASE - (ARR - R.puerta) - TR / 2) / VB[3] };
const ORIGEN = `${pct(0.5)} ${pct(pY(ARR))}`;
const capa = (cls, cuerpo, extra = '') => `<svg class="arte__capa ${cls}" viewBox="${VBs}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false"${extra}>${cuerpo}</svg>`;
const traza = (d, cls = '') => `<path class="traza${cls ? ' ' + cls : ''}" pathLength="1" d="${d}"/>`;
const SIZES_PORTAL = '(max-width: 759px) 26vw, 200px';
const setPortal = (ext) => PORT.anchos.map((w) => `img/portada/portal-${w}.${ext} ${w}w`).join(', ');
function portadaArte() {
  // --puerta-alto y --origen-abajo (fracciones del alto del dibujo): en el móvil la caja se recorta por arriba (slice) y el
  // portal y el origen del cruce se anclan desde abajo con ellas (css: «portada en el móvil»)
  return `<figure class="arte" style="--ar:${(VB[2] / VB[3]).toFixed(4)};--origen:${ORIGEN};--puerta-ancho:${pct(PUERTA_CAJA.width)};--puerta-alto:${PUERTA_CAJA.height.toFixed(4)};--origen-abajo:${(1 - pY(ARR)).toFixed(4)}" data-arte>
        ${capa('arte__torre', traza(LOGO.torre, 'traza--torre'), ' data-capa="torre"')}
        ${capa('arte__banda', traza(LOGO.arcos.banda_ext) + traza(LOGO.arcos.banda_int), ' data-capa="banda"')}
        <div class="arte__capa arte__puerta" data-capa="puerta">
          <div class="arte__portal" style="left:${pct(PUERTA_CAJA.left)};top:${pct(PUERTA_CAJA.top)};width:${pct(PUERTA_CAJA.width)};height:${pct(PUERTA_CAJA.height)};--rv:${pct(((2 * R.puerta - TR) / 2) / (BASE - (ARR - R.puerta) - TR / 2))}"><picture><source type="image/avif" srcset="${setPortal('avif')}" sizes="${SIZES_PORTAL}"><source type="image/webp" srcset="${setPortal('webp')}" sizes="${SIZES_PORTAL}"><img src="img/portada/portal-${PORT.ancho}.jpg" srcset="${setPortal('jpg')}" sizes="${SIZES_PORTAL}" width="${PORT.ancho}" height="${PORT.alto}" fetchpriority="high" elementtiming="portada" alt="El portal de los apartamentos en la Calle Mayor, 6: arco de piedra, puerta de madera y, al lado, la placa AT y la placa con el logo"></picture></div>
          ${capa('arte__marco', traza(LOGO.arcos.puerta, 'traza--puerta'))}
        </div>
        <figcaption class="vh">Los arcos de su logo, dibujados, y dentro el portal de piedra de la Calle Mayor, 6</figcaption>
      </figure>`;
}
const precarga = () => `<link rel="preload" as="image" type="image/avif" fetchpriority="high" imagesrcset="${setPortal('avif')}" imagesizes="${SIZES_PORTAL}">`;
// el pie: el mismo dibujo, TERMINADO (PLIEGO §5 bis): la banda y la puerta llenas, como en su logo
const pieArcos = () => `<svg class="pie__arcos" viewBox="${VBs}" role="img" aria-label="El torreón y los arcos de su logo"><path d="${LOGO.torre}" fill="none" stroke="currentColor" stroke-width="${LOGO.trazo}" stroke-linejoin="miter"/><path d="${LOGO.banda}" fill="currentColor"/><path d="${LOGO.puerta}" fill="currentColor"/></svg>`;
const arcos404 = () => `<svg class="no__arcos" viewBox="${VBs}" role="img" aria-label="El torreón y sus arcos, con la puerta vacía"><path d="${LOGO.torre}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter"/><path d="${LOGO.arcos.banda_ext}" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="${LOGO.arcos.banda_int}" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="${LOGO.arcos.puerta}" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2 2.4"/></svg>`;

/* ---------- 3. los apartamentos: cada tipo con su carácter ---------- */
const ESTANCIAS = { pieza: 'La pieza', salon: 'Salón y cocina', cocina: 'Cocina', dormitorio: 'Dormitorio', bano: 'Baño', terraza: 'Terraza' };
const ORDEN_EST = { estudio: ['pieza', 'cocina', 'bano'], superior: ['pieza', 'cocina', 'bano'], dormitorio: ['salon', 'dormitorio', 'bano'], terraza: ['terraza', 'salon', 'dormitorio', 'bano'] };
const CAB = { estudio: 'estudio-pieza', superior: 'superior-salon', dormitorio: 'dormitorio-cama', terraza: 'terraza-patio' };
const PLANTAS = { estudio: 'Tres iguales, uno por planta (1.º, 2.º y 3.º); el del 3.º, abuhardillado', superior: 'Tres iguales, uno por planta (1.º, 2.º y 3.º); el del 3.º, abuhardillado', dormitorio: 'Dos: en el 2.º y en el 3.º', terraza: 'Solo uno: en el 1.º, con el patio' };
const CIFRAS = {
  estudio: [['Dormitorios', 'una pieza', ''], ['Camas', 'matrimonio', '+ sofá cama'], ['Cocina', 'sin lavadora', 'frigorífico sin congelador']],
  superior: [['Dormitorios', 'una pieza', 'más amplia'], ['Camas', 'matrimonio', '+ sofá cama'], ['Cocina', 'con lavadora', 'y nevera alta']],
  dormitorio: [['Dormitorios', '1', 'con su puerta'], ['Camas', 'matrimonio', '+ sofá cama en el salón'], ['Cocina', 'con lavadora', 'en el salón']],
  terraza: [['Dormitorios', '1', 'con su puerta'], ['Terraza', 'privada', 'sillones de ratán y sombrilla'], ['Cocina', 'con lavadora', 'en el salón']],
};
function galeria(t) {
  const fotos = FOTOS.filter((f) => f.tipo === t.id);   // todas, también la de cabecera: la galería tiene todas las estancias
  const grupos = ORDEN_EST[t.id].map((e) => [e, fotos.filter((f) => f.estancia === e)]).filter(([, l]) => l.length);
  const indice = grupos.map(([e], i) => `<a href="#g-${t.id}-${e}" data-estancia="${e}"${i === 0 ? ' aria-current="true"' : ' aria-current="false"'}>${ESTANCIAS[e]}</a>`).join('');
  const tira = grupos.map(([e, l]) => `<li class="galeria__grupo" id="g-${t.id}-${e}" data-estancia="${e}"><h4 class="vh">${ESTANCIAS[e]}</h4><ul>${l.map((f) => `<li><button type="button" class="galeria__foto" data-visor="${f.nombre}" aria-label="Ampliar: ${esc(f.alt)}">${picture(f.nombre, { sizes: '(max-width: 759px) 78vw, 460px', alt: '' })}</button></li>`).join('')}</ul></li>`).join('');
  return `<div class="galeria" data-galeria="${t.id}">
          <nav class="galeria__indice" aria-label="Estancias del ${esc(t.nombre)}">${indice}</nav>
          <ol class="galeria__tira" role="group" aria-label="Fotos del ${esc(t.nombre)}, por estancias">${tira}</ol>
        </div>`;
}
function tipos() {
  return D.tipos.map((t, i) => {
    const cifras = CIFRAS[t.id].map(([dt, v, s]) => `<div><dt>${dt}</dt><dd><span class="tipo__v">${v}</span>${s ? `<small>${s}</small>` : ''}</dd></div>`).join('');
    return `      <article class="tipo tipo--${t.id}" id="tipo-${t.id}" aria-labelledby="t-tipo-${t.id}" data-tipo="${t.id}">
        <figure class="tipo__foto">${picture(CAB[t.id], { sizes: t.id === 'dormitorio' ? '(max-width: 759px) 100vw, 1240px' : '(max-width: 759px) 100vw, 720px' })}</figure>
        <div class="tipo__txt">
          <p class="tipo__n cifra" aria-hidden="true">${t.unidades.length}</p>
          <h3 class="tipo__tit" id="t-tipo-${t.id}">${esc(t.nombre)}</h3>
          <p class="tipo__propio">${esc(t.propio)}</p>
          <dl class="tipo__cifras">
            <div><dt>Personas</dt><dd><span class="tipo__v cifra">2</span><small>+ 2 en el sofá cama (${PC})</small></dd></div>
            ${cifras}
          </dl>
          <p class="tipo__plantas">${ico('ascensor', 20)}<span>${PLANTAS[t.id]} (${PC}).</span></p>
          <p class="tipo__acc"><a class="btn btn--marca" href="#reservar" data-reservar="${t.id}">Ver fechas</a></p>
        </div>
        ${galeria(t)}
      </article>`;
  }).join('\n');
}

// «Los cuatro, de un vistazo»: la tabla que AÑADE «Sobria» (MANDO DE MAQUETA: se borra con él)
function vistazo() {
  const fila = (t) => `<tr><th scope="row">${esc(t.nombre)}</th><td>${t.unidades.length}</td><td>${t.dormitorios ? '1, con su puerta' : 'una pieza'}</td><td>${esc(t.camas)}</td><td>${t.lavadora ? 'sí' : 'no'}</td><td>${t.id === 'terraza' ? 'patio privado' : '-'}</td></tr>`;
  return `<div class="vistazo env" role="region" aria-label="Los cuatro tipos, de un vistazo" tabindex="0"><table><caption class="vh">Los cuatro tipos de apartamento</caption><thead><tr><th scope="col">Tipo</th><th scope="col">Cuántos</th><th scope="col">Dormitorio</th><th scope="col">Camas</th><th scope="col">Lavadora</th><th scope="col">Fuera</th></tr></thead><tbody>${D.tipos.map(fila).join('')}</tbody></table></div>`;
}

/* ---------- 5. A un paso de todo: los arcos del logo como anillos de distancia desde el portal ---------- */
// Cuatro anillos: los tres arcos del logo (puerta, banda, arco exterior) y uno más con el mismo paso (12,7). Cada uno,
// unos minutos andando (medidos con OSRM); en cada arco, los sitios que caen ahí, repartidos a lo largo del arco (el
// orden es el de los minutos, no el rumbo: no es un mapa).
const ANILLOS = [{ hasta: 2, r: 17.2 }, { hasta: 5, r: 29.7 }, { hasta: 8, r: 42.4 }, { hasta: 15, r: 55.1 }];
const ICO_TIPO = { parking: 'parking', puerto: 'ola', monumento: 'iglesia', playa: 'terraza', paseo: 'pie', tren: 'tren', bus: 'bus', costa: 'ola', villa: 'casa', monte: 'monte' };
const CORTO = { parking: 'Parking', puerto: 'Puerto', torreon: 'Torreón', basilica: 'Basílica', sablon: 'El Sablón', sanpedro: 'Paseo de San Pedro', cubos: 'Cubos de la Memoria', puertochico: 'Puerto Chico', toro: 'Toró', feve: 'Tren (FEVE)', bus: 'Autobuses' };
function anillo(m) { return ANILLOS.findIndex((a) => m <= a.hasta); }
function cerca() {
  if (!CERCA) return `<p>Las distancias: ${PC}.</p>`;
  const porAnillo = ANILLOS.map(() => []);
  for (const s of [...CERCA.aPie].sort((a, b) => a.minutos - b.minutos || a.metros - b.metros)) { const k = anillo(s.minutos); if (k >= 0) porAnillo[k].push(s); }
  // el dibujo: arcos de medio punto centrados en el portal (abajo en el centro)
  const W = 150, H = 76, cx = 75, cy = 70;
  const arcoD = (r) => `M${r2(cx - r)} ${cy + 4}V${cy}A${r} ${r} 0 0 1 ${r2(cx + r)} ${cy}V${cy + 4}`;
  const minTexto = (s) => (s.id === 'parking' ? `${s.minutos} min · a ${D.parking.metros} m` : `${s.minutos} min · ${s.metros} m`);
  let svg = `<svg class="cerca__svg" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">`;
  ANILLOS.forEach((a, k) => { svg += `<path class="cerca__arco cerca__arco--${k + 1}" d="${arcoD(a.r)}"/><text class="cerca__min" x="${r2(cx + a.r + 1.2)}" y="${cy + 3.6}">${a.hasta} min</text>`; });
  svg += `<path class="cerca__portal" d="M${cx - 3.4} ${cy + 4}V${cy}A3.4 3.4 0 0 1 ${cx + 3.4} ${cy}V${cy + 4}Z"/></svg>`;
  let puntos = '';
  porAnillo.forEach((lista, k) => {
    const r = ANILLOS[k].r, n = lista.length;
    lista.forEach((s, i) => {
      // a lo largo del arco, de izquierda a derecha, entre 160° y 20°
      const ang = n === 1 ? 90 : 152 - (124 * i) / (n - 1);
      const x = cx + r * Math.cos((ang * Math.PI) / 180), y = cy - r * Math.sin((ang * Math.PI) / 180);
      const lado = x < cx - 2 ? 'izq' : x > cx + 2 ? 'der' : 'arr';
      puntos += `<button type="button" class="cerca__punto cerca__punto--${lado}" style="left:${pct(x / W)};top:${pct(y / H)}" data-sitio="${s.id}" aria-describedby="cerca-ficha"><span class="cerca__dot" aria-hidden="true"></span><span class="cerca__eti">${esc(CORTO[s.id] || s.nombre)}</span></button>`;
    });
  });
  const lista = porAnillo.map((l, k) => `<li class="cerca__anillo"><h3 class="cerca__h">Hasta ${ANILLOS[k].hasta} minutos andando</h3><ul>${l.map((s) => `<li id="sitio-${s.id}" data-sitio="${s.id}">${ico(ICO_TIPO[s.tipo] || 'pin', 20)}<span class="cerca__nom">${esc(s.nombre)}</span><span class="cerca__dato cifra">${minTexto(s)}</span><a href="${esc(s.maps)}" target="_blank" rel="noopener" aria-label="Cómo ir andando a ${esc(s.nombre)} (Google Maps, en otra pestaña)">${ico('fuera', 18)}</a></li>`).join('')}</ul></li>`).join('');
  const coche = [...CERCA.enCoche].sort((a, b) => a.minutos - b.minutos).map((s) => `<li>${ico(ICO_TIPO[s.tipo] || 'coche', 22)}<span class="cerca__nom">${esc(s.nombre)}</span><span class="cerca__dato"><span class="cifra">${tiempoTxt(s.minutos)}</span><small>${num(s.km)} km</small></span><a href="${esc(s.maps)}" target="_blank" rel="noopener" aria-label="La ruta en coche a ${esc(s.nombre)} (Google Maps, en otra pestaña)">${ico('fuera', 18)}</a>${s.id === 'lagos' ? '<small class="cerca__ojo">En temporada, la subida en coche se restringe: consultar antes.</small>' : ''}</li>`).join('');
  const datosJs = { aPie: CERCA.aPie.map((s) => ({ id: s.id, nombre: s.nombre, minutos: s.minutos, metros: s.id === 'parking' ? D.parking.metros : s.metros, maps: s.maps, nota: s.nota })) };
  return `      <div class="cerca__fig" data-modulo="cerca">
        <div class="cerca__dibujo">${svg}${puntos}</div>
        <div class="cerca__ficha" id="cerca-ficha" aria-live="polite"><p class="cerca__ficha-vacia">Toca un sitio del arco para ver cuánto se tarda.</p></div>
      </div>
      <ol class="cerca__lista">${lista}</ol>
      <div class="cerca__coche">
        <h3 class="cerca__h2">Fuera del último arco, en coche</h3>
        <ul>${coche}</ul>
      </div>
      <p class="cerca__fuente">Medido el ${CERCA.fecha.split('-').reverse().join('-')} desde el portal (Catastro): rutas de OSRM sobre OpenStreetMap, a pie y en coche, sin tráfico; hasta el punto del sitio más cercano a la casa. El parking: ${D.parking.metros} m según la casa.</p>
      <script type="application/json" id="datos-cerca">${JSON.stringify(datosJs)}</script>`;
}

/* ---------- 6. #lugar: el texto con las cifras de Lugar 3D ---------- */
function lugarTexto() {
  const sab = kmH('Playa del Sablón'), tur = kmH('Pico Turbina'), tc = cotaH('Pico Turbina'), nar = kmH('Picu Urriellu (Naranjo de Bulnes)'), nc = cotaH('Picu Urriellu (Naranjo de Bulnes)'), cer = kmH('Torre Cerredo'), cc = cotaH('Torre Cerredo');
  const v = (x) => x || PC;
  return `    <div class="env lugar__texto">
      <h2 class="sec-tit" id="t-lugar">Entre el mar y los Picos</h2>
      <p class="lugar__lede">Delante, el mar: el puerto, el Paseo de San Pedro y la playa del Sablón (a ${v(sab)} km), y la costa que sigue hacia los Bufones de Pría y Gulpiyuri. Detrás, la pared de la Sierra del Cuera justo encima de la villa: el Pico Turbina, de ${v(tc)} m, a ${v(tur)} km en línea recta. Y por encima, los Picos de Europa: el Naranjo de Bulnes (${v(nc)} m) a ${v(nar)} km y Torre Cerredo (${v(cc)} m), la cumbre más alta, a ${v(cer)} km.</p>
      <p class="lugar__lede2">Mar y alta montaña desde el mismo portal.</p>
    </div>`;
}
function lugarRespaldo() {
  if (!VISTAS) return `      <p class="lugar__resp">El relieve en 3D se carga aquí.</p>`;
  const grupos = [['Costa y playas', (h) => h.tipo === 'costa' || h.tipo === 'playa'], ['Pueblos', (h) => h.tipo === 'pueblo'], ['Cumbres', (h) => h.tipo === 'cumbre']];
  return `      <div class="lugar__resp">
${grupos.map(([t, f]) => `        <div><h3>${t}</h3><ul>${VISTAS.hitos.filter(f).sort((a, b) => a.km_linea_recta - b.km_linea_recta).map((h) => `<li><span>${esc(h.nombre)}${h.tipo === 'cumbre' ? ` <small class="cifra">${miles(h.cota)} m</small>` : ''}</span><span class="cifra">${num(h.km_linea_recta)} km</span></li>`).join('')}</ul></div>`).join('\n')}
        <p class="lugar__nota">Distancias en línea recta desde el portal. OpenStreetMap (ODbL) e IGN (CC BY 4.0).</p>
      </div>`;
}

/* ---------- 8. cómo llegar ---------- */
function llegarTiempos() {
  if (!CERCA) return `<p>${PC}</p>`;
  return `<ul class="llegar__tiempos">${CERCA.llegar.map((s) => `<li><span>Desde ${esc(s.nombre)}</span><span class="cifra">${tiempoTxt(s.minutos)}</span><small>${s.km} km</small></li>`).join('')}</ul>`;
}

/* ---------- los datos sueltos ---------- */
const T = D.telefonos;
const TOK = {
  nombre: esc(D.nombre), lema: esc(D.lema), registro: D.registro,
  tel_movil: T.movil.tel, tel_movil_texto: T.movil.texto, whatsapp: T.movil.whatsapp, tel_fijo: T.fijo.tel, tel_fijo_texto: T.fijo.texto,
  correo: D.correo, correo_otro: D.correo_otro, motor: D.motor, entrada: D.entrada, salida: D.salida,
  titular: esc(D.titular.nombre), cif: D.titular.cif,
  min_puerto: minA('puerto') ?? '?', m_puerto: mA('puerto') ?? '?', min_sablon: minA('sablon') ?? '?', m_sablon: mA('sablon') ?? '?',
  min_feve: minA('feve') ?? '?', m_feve: mA('feve') ?? '?', min_bus: minA('bus') ?? '?', m_bus: mA('bus') ?? '?',
  parking_m: D.parking.metros, parking_eur: D.parking.euros_dia, supletoria_eur: D.supletoria_euros_dia,
  descarga_maps: CERCA ? CERCA.descarga.maps : 'https://www.google.com/maps?q=43.4201513,-4.7559178', descarga_m: CERCA ? CERCA.descarga.metros : '?',
  g_nota: D.resenas.google.nota, g_n: D.resenas.google.n, ta_nota: D.resenas.tripadvisor.nota, ta_n: D.resenas.tripadvisor.n,
  p_directo: D.precios.directo, p_booking: D.precios.booking, p_noches: D.precios.noches, p_fecha: '1 de diciembre de 2026',
  logo_w: LOGO.logo_original.ancho, logo_h: LOGO.logo_original.alto,
  anno: new Date().getFullYear(),
};
const BLOQUES = {
  'portada-arte': portadaArte, precarga, tipos, cerca, 'lugar-texto': lugarTexto, 'lugar-respaldo': lugarRespaldo,
  'llegar-tiempos': llegarTiempos, vistazo, 'pie-arcos': pieArcos, 'arcos-404': arcos404, 'datos-fotos': datosFotos,
};

function montar(html, origen) {
  html = html.replace(/<!--parte:([\w/.-]+)-->/g, (t, f) => (existe(f) ? leer(f).trimEnd() : (console.warn('  falta la parte', f), `<!-- falta ${f} -->`)));
  html = html.replace(/<!--([a-z0-9-]+)-->/g, (t, k) => (BLOQUES[k] ? BLOQUES[k]() : t));
  html = html.replace(/\$\{I:([a-z-]+)\}/g, (t, n) => ico(n, 22));
  html = html.replace(/\{\{([a-z_0-9]+)\}\}/g, (t, k) => { if (!(k in TOK)) { console.warn('  dato que no existe:', k, 'en', origen); return t; } return String(TOK[k]); });
  // <img data-foto="nombre" data-sizes="…" class="…" alt="…" (lazy por defecto)>
  html = html.replace(/<img data-foto="([\w-]+)"([^>]*)>/g, (t, n, resto) => {
    const at = (k) => { const m = resto.match(new RegExp(`${k}="([^"]*)"`)); return m ? m[1] : undefined; };
    return picture(n, { sizes: at('data-sizes') || '100vw', cls: at('class') || '', alt: at('alt'), lazy: !/data-ya/.test(resto) });
  });
  // los <link>/<script> propios que no existen se quitan (salvo los de Lugar 3D)
  html = html.replace(/<link[^>]+href="((?:css|js)\/[^"?]+)"[^>]*>\n?|<script[^>]+src="(js\/[^"?]+)"[^>]*><\/script>\n?/g, (t, a, b) => {
    const f = a || b;
    if (/^(css\/lugar\.css|js\/lugar\.js)$/.test(f) || existe(f)) return t;
    console.warn('  se quita (no existe):', f);
    return '';
  });
  return html;
}

const SALIDA = process.env.SALIDA || RAIZ;
for (const f of fs.readdirSync(RAIZ).filter((x) => x.endsWith('.src.html'))) {
  const out = f.replace('.src.html', '.html');
  fs.writeFileSync(path.join(SALIDA, out), montar(leer(f), f));
  console.log('  ' + out);
}
if (!existe('.nojekyll')) fs.writeFileSync(path.join(RAIZ, '.nojekyll'), '');
if (SALIDA === RAIZ) execFileSync(process.execPath, [path.join(RAIZ, 'versionar.mjs')], { stdio: 'inherit' });
