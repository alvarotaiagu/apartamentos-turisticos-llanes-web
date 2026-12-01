/* Comprobación del módulo lugar de Apartamentos Turísticos Llanes (agente Lugar 3D). NO pinta el 3D (reglas del PC: el
   WebGL no se prueba con Playwright).
   1. Node: las funciones puras de js/lugar.js (sol, interpolación, sombra del relieve, textos de las fases, rótulos, el
      corte en SVG) y el sol contra JPL Horizons (si la respuesta está en la caché de scripts/lugar-sol.mjs).
   2. Datos: data/lugar-casa.json y data/lugar-vistas.json (el contrato del ENCARGO), data/lugar-escena.json,
      data/lugar-perfil.json, img/lugar/ y pesos.
   3. Plan B en Chromium SIN WebGL (--disable-3d-apis + navigator.webdriver): monta, cifras, corte, grupos, lectura,
      cielo, créditos, sin scroll horizontal, destruir(); y las cotas leídas de los PNG de alturas.
   4. La escena 3D con Three.js de verdad y un WebGLRenderer FALSO que no pinta: monta, sin NaN, las cinco fases (cifra,
      título, rótulos), la cámara nunca a menos de 30 m del relieve y los tejados, la sombra del relieve (día, tarde de
      invierno, noche), shaders parcheados (texto), «Saltar el vuelo», pausa fuera de pantalla, «Ver el corte»,
      destruir(), el móvil con su botón y ?ligera.
   5. Three.js de verdad contra un contexto WebGL DE PEGA (sin GPU): recorre la escena y guarda el texto final de los
      shaders en ref/raw/lugar-cache/shaders/ (no se compilan).
   Uso: node scripts/lugar-prueba.mjs                 (puerto 9042; un solo Chromium, 1280×800 y 390×844, escala 1)
        node scripts/lugar-prueba.mjs --sin-navegador (solo 1 y 2)
   Antes de lanzarlo, mirar que no haya otra prueba en marcha (CLAUDE.md de WEBS NEGOCIOS); si la hay, el script se
   niega (salvo --aunque-haya-otra). */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cargaLugar, validar } from './lugar-sol.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUERTO = +(process.env.PUERTO || 9042);
let fallos = 0, bien = 0;
const ok = (c, txt) => { if (c) { bien++; console.log('  ok  ', txt); } else { fallos++; console.log('  MAL ', txt); } };
const lee = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const json = (f) => JSON.parse(lee(f));
const coma = (v, d = 1) => v.toFixed(d).replace('.', ',');

/* ---------- 1. funciones puras ---------- */
console.log('1. funciones puras de js/lugar.js');
const L = cargaLugar();
const CASA = json('data/lugar-casa.json'), VIS = json('data/lugar-vistas.json'), ESC = json('data/lugar-escena.json'), PERF = json('data/lugar-perfil.json');
ok(typeof L.montar === 'function' && typeof L.sol === 'function', 'Llanes.lugar expone montar() y sol()');
const pj = L.sol(new Date('2026-06-21T12:30:00Z'), CASA.lat, CASA.lon);
ok(pj.altura > 69.6 && pj.altura < 70.4 && pj.azimut > 170 && pj.azimut < 195, `sol el 21-jun a mediodía solar: ${pj.altura.toFixed(2)}° al ${pj.azimut.toFixed(0)}° (90 − 43,42 + 23,44 = 70,02)`);
const hz = await validar(true);
if (hz) ok(hz.errAz < 0.05 && hz.errEl < 0.05 && hz.errRefr < 0.08, `sol contra JPL Horizons (${hz.n} instantes de 2026, observador en el portal): acimut ±${hz.errAz.toFixed(4)}°, altura ±${hz.errEl.toFixed(4)}°, con refracción ±${hz.errRefr.toFixed(4)}°`);
else console.log('  --   sol contra JPL Horizons: sin respuesta en la caché (lanzar node scripts/lugar-sol.mjs)');
ok(/de noche en Llanes/.test(L.fraseCielo(new Date('2026-11-30T22:00:00Z'), CASA.lat, CASA.lon, true)) && /sur/.test(L.fraseCielo(new Date('2026-11-30T12:30:00Z'), CASA.lat, CASA.lon, true)),
  'frase del cielo: «' + L.fraseCielo(new Date('2026-11-30T12:30:00Z'), CASA.lat, CASA.lon, true) + '» / «' + L.fraseCielo(new Date('2026-11-30T22:00:00Z'), CASA.lat, CASA.lon, false) + '»');
const mono = L.monotona([0, 1, 2, 3], [0, 10, 10, 30]);
ok(mono(0.5) > 0 && mono(0.5) < 10 && Math.abs(mono(1.5) - 10) < 1e-9 && mono(2.5) > 10 && mono(2.5) < 30, 'la interpolación del raíl no se pasa de sus claves');
{
  const muro = (x) => (x > 400 && x < 500 ? 300 : 0), caja = { x0: -1000, z0: -1000, x1: 1000, z1: 1000 }, o = new Uint8Array(20 * 20 * 4);
  L.sombraRelieve(muro, caja, 20, 20, 90, 20, o, 0, 20, 330);
  const en = (x, z) => o[(Math.floor((z + 1000) / 100) * 20 + Math.floor((x + 1000) / 100)) * 4];
  const a = en(-200, 0), b = en(250, 0), c = en(700, 0);
  L.sombraRelieve(muro, caja, 20, 20, 90, 80, o, 0, 20, 330); const d = en(250, 0);
  L.sombraRelieve(muro, caja, 20, 20, 270, 20, o, 0, 20, 330); const e = en(250, 0), f = en(700, 0);
  L.sombraRelieve(muro, caja, 20, 20, 90, -5, o, 0, 20, 330); const g = en(-200, 0);
  ok(a === 0 && b === 0 && c === 255 && d === 255 && e === 255 && f === 0 && g === 0, `sombra del relieve (muro de 300 m): sol bajo al este → sombra al oeste (${a}, ${b}) y luz al este (${c}); sol alto → luz (${d}); al oeste → al revés (${e}, ${f}); bajo el horizonte → oscuro (${g})`);
}
ok(L.distP(0.3).join(' ') === '300 m' && L.distP(7.47).join(' ') === '7,5 km' && L.distP(11.0).join(' ') === '11 km' && L.distP(25.95).join(' ') === '26 km' && L.distP(0.19).join(' ') === '190 m',
  'distancias: 0,3 → 300 m · 7,47 → 7,5 km · 11,0 → 11 km · 25,95 → 26 km');
const FASES = L.fasesDe(VIS, CASA);
ok(FASES.length === 5 && FASES.map((f) => f.clave).join() === 'portal,puerto,costa,cuera,picos' && FASES.every((f) => f.titulo && f.sub && !/undefined|NaN/.test(f.sub + f.cifra.join(''))),
  'cinco fases: ' + FASES.map((f) => `${f.nombre} (${f.cifra.join(' ')})`).join(' · '));
console.log('       ' + FASES.map((f) => f.titulo + ': ' + f.sub).join('\n       '));
const ROT = Object.fromEntries(FASES.map((f) => [f.clave, L.rotulosDe(f.clave, ESC.hitos).map((h) => h.nombre)]));
ok(ROT.portal.length === 0 && ROT.puerto.includes('Playa del Sablón') && ROT.costa.includes('Playa de Gulpiyuri') && ROT.cuera[0] === 'Pico Turbina' && ROT.picos[0] === 'Picu Urriellu (Naranjo de Bulnes)' && ROT.picos[1] === 'Torre Cerredo',
  'rótulos por fase: ' + Object.entries(ROT).map(([k, v]) => `${k}: ${v.length} (${v.slice(0, 3).join(', ')})`).join(' · '));
const svg = L.svgCorte(PERF, CASA, true);
ok(/^<svg/.test(svg) && /Calle Mayor, 6/.test(svg) && /Pico Turbina/.test(svg) && /Torre Cerredo/.test(svg) && /altura ×3/.test(svg) && !/NaN|undefined/.test(svg), `el corte en SVG (${(svg.length / 1024).toFixed(1)} KB): el portal, el Cuera, los Picos, «altura ×3», sin NaN`);

/* ---------- 2. datos ---------- */
console.log('2. datos');
const hav = (a, b) => { const R = Math.PI / 180, p1 = a[1] * R, p2 = b[1] * R, x = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin((b[0] - a[0]) * R / 2) ** 2; return 2 * 6371008.8 * Math.asin(Math.sqrt(x)); };
ok(['lat', 'lon', 'cota', 'rumbo_fachada'].every((k) => typeof CASA[k] === 'number') && /^[0-9A-Z]{14}$/.test(CASA.catastro) && /Catastro/.test(CASA.fuente),
  `lugar-casa.json cumple el contrato: ${CASA.lat}, ${CASA.lon} · ${CASA.cota} m · Catastro ${CASA.catastro} · fachada ${CASA.rumbo_fachada}°`);
{
  // el portal, sobre el lindero de la Calle Mayor de la parcela; la coordenada de su web, dentro; la de Turismo Asturias, fuera
  const an = CASA.parcela.anillo, dentro = (x, z) => { let c = false; for (let i = 0, j = an.length - 1; i < an.length; j = i++) { const [xi, zi] = an[i], [xj, zj] = an[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
  const k = 111320 * Math.cos(CASA.lat * Math.PI / 180), xz = (la, lo) => [(lo - CASA.lon) * k, (CASA.lat - la) * 110950];
  let dmin = 1e9; for (let i = 0; i < an.length; i++) { const a = an[i], b = an[(i + 1) % an.length], ab = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, -(a[0] * ab[0] + a[1] * ab[1]) / (ab[0] ** 2 + ab[1] ** 2))); dmin = Math.min(dmin, Math.hypot(a[0] + t * ab[0], a[1] + t * ab[1])); }
  const w = xz(CASA.gps.web.lat, CASA.gps.web.lon), ta = xz(CASA.gps.turismoAsturias.lat, CASA.gps.turismoAsturias.lon);
  ok(dmin < 1.5 && dentro(...w) && !dentro(...ta) && CASA.gps.web.parcela === CASA.catastro && CASA.gps.turismoAsturias.parcela === null && CASA.rumbo_fachada > 300 && CASA.inmuebles.filter((i) => i.ano === 2013).length >= 3,
    `el portal a ${dmin.toFixed(1)} m del lindero de la calle; su web (a ${CASA.gps.web.aMetros} m) cae en la parcela y Turismo Asturias (a ${CASA.gps.turismoAsturias.aMetros} m) en la calle; fachada al ${CASA.rumbo_fachada}°; ${CASA.inmuebles.filter((i) => i.ano === 2013).length} inmuebles de 2013`);
}
const TIPOS = new Set(['cumbre', 'playa', 'pueblo', 'costa']);
ok(Array.isArray(VIS.hitos) && VIS.hitos.length >= 25 && VIS.hitos.every((h) => h.nombre && TIPOS.has(h.tipo) && [h.lat, h.lon, h.cota, h.km_linea_recta].every(Number.isFinite) && /OSM|OpenStreetMap/.test(h.fuente)) && VIS.fuentes.length >= 2 && VIS.licencias.some((l) => /ODbL/.test(l.licencia)) && VIS.licencias.some((l) => /CC BY 4\.0/.test(l.licencia)),
  `lugar-vistas.json cumple el contrato: ${VIS.hitos.length} hitos {nombre, tipo, lat, lon, cota, km_linea_recta, fuente}, fuentes y licencias (ODbL, CC BY 4.0)`);
{
  // con el redondeo de la cifra (2 decimales por debajo de 10 km, 1 por encima)
  let peor = 0; VIS.hitos.forEach((h) => { const d = hav([CASA.lon, CASA.lat], [h.lon, h.lat]) / 1000, r = d < 10 ? 0.005 : 0.05; peor = Math.max(peor, Math.max(0, Math.abs(d - h.km_linea_recta) - r) / d); });
  const nombres = new Set(VIS.hitos.map((h) => h.nombre));
  ok(peor < 0.01 && nombres.size === VIS.hitos.length, `km en línea recta rehechos desde el portal: error máximo, aparte del redondeo, ${(peor * 100).toFixed(2)} %; sin nombres repetidos`);
  const c = (n) => VIS.hitos.find((h) => h.nombre === n);
  ok(c('Torre Cerredo').cota >= 2640 && c('Torre Cerredo').cota <= 2650 && c('Picu Urriellu (Naranjo de Bulnes)').cota >= 2510 && c('Pico Turbina').cota > 1300 && c('Pico Turbina').km_linea_recta > 7 && c('Pico Turbina').km_linea_recta < 8,
    `cotas: Torre Cerredo ${c('Torre Cerredo').cota} m · Urriellu ${c('Picu Urriellu (Naranjo de Bulnes)').cota} m · Turbina ${c('Pico Turbina').cota} m a ${coma(c('Pico Turbina').km_linea_recta)} km`);
  const picos = VIS.hitos.filter((h) => h.sierra === 'Picos de Europa');
  ok(picos.every((h) => !h.visible.calle) && picos.filter((h) => h.visible.aire).length >= 5, `desde la calle no se ve ninguna cumbre de los Picos (el Cuera las tapa); desde el aire, ${picos.filter((h) => h.visible.aire).length} de ${picos.length}`);
}
const V_ = ESC.vuelo;
ok(V_[0].p === 0 && V_[V_.length - 1].p === 1 && V_.every((v, i) => !i || v.p > V_[i - 1].p) && V_.every((v) => v.pos.concat(v.mira).every(Number.isFinite)) && Math.hypot(V_[0].pos[0], V_[0].pos[2]) < 60 && Math.abs(V_[0].mira[0]) < 1 && Math.abs(V_[0].mira[2]) < 1,
  `raíl: ${V_.length} claves de p = 0 a 1; empieza delante del portal (a ${Math.hypot(V_[0].pos[0], V_[0].pos[2]).toFixed(0)} m en planta) mirándolo`);
{
  const f = V_[V_.length - 1], rb = (Math.atan2(f.mira[0] - f.pos[0], -(f.mira[2] - f.pos[2])) * 180 / Math.PI + 360) % 360;
  ok(rb > 180 && rb < 200 && f.pos[2] < -1500 && f.pos[1] > 600, `el final mira al sur (${rb.toFixed(0)}°), desde ${(-f.pos[2] / 1000).toFixed(1)} km al norte del portal y ${f.pos[1].toFixed(0)} m sobre el mar`);
}
const E = ESC.edificios;
ok(E.p.length > 1500 && E.xz.length === E.p.reduce((s, n) => s + n * 2, 0) && E.y0.length === E.p.length && E.y1.length === E.p.length && E.c.every((c) => /^[0-9a-f]{6}$/.test(c)) && E.y1.every((y, i) => y > E.y0[i]) && E.casa.filter(Boolean).length >= 1,
  `edificios del Catastro: ${E.p.length} partes, ${E.p.reduce((s, n) => s + n, 0)} vértices; plantas hasta ${Math.max(...E.pisos)}; el del portal, ${E.casa.filter(Boolean).length} partes`);
ok(PERF.h.length > 600 && PERF.hitos.some((h) => h.nombre === 'Pico Turbina') && Math.max(...PERF.h) > 2000, `perfil: ${PERF.h.length} puntos cada ${PERF.paso_m} m, hasta ${Math.max(...PERF.h)} m; ${PERF.hitos.length} hitos sobre la línea`);
const dir = path.join(RAIZ, 'img/lugar'), hay = new Set(fs.readdirSync(dir)), pide = new Set();
Object.values(ESC.rasters).forEach((r) => { pide.add(r.alta.archivo); pide.add(r.baja.archivo); });
Object.values(ESC.orto).forEach((o) => Object.values(o.archivos).forEach((a) => pide.add(a)));
ok([...pide].every((a) => hay.has(a)) && [...hay].every((a) => pide.has(a)), `img/lugar: ${hay.size} ficheros, todos usados y ninguno de más` + ([...hay].filter((a) => !pide.has(a)).length ? ' · SOBRAN ' + [...hay].filter((a) => !pide.has(a)).join(', ') : ''));
const dimPng = (f) => { const b = fs.readFileSync(path.join(dir, f)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
ok(Object.values(ESC.rasters).every((r) => ['alta', 'baja'].every((c) => { const d = dimPng(r[c].archivo); return d[0] === r[c].w && d[1] === r[c].h; })), 'tamaño de los PNG de alturas = el del JSON');
const mb = (fs_) => fs_.reduce((s, f) => s + fs.statSync(path.join(RAIZ, f)).size, 0) / 1048576;
const img = (a) => 'img/lugar/' + a, planB = ['data/lugar-casa.json', 'data/lugar-vistas.json', 'data/lugar-perfil.json'];
const todo = (cal) => planB.concat(['data/lugar-escena.json', 'vendor/three-0.160.0.module.min.js'], Object.values(ESC.rasters).map((r) => img(r[cal].archivo)), Object.values(ESC.orto).map((o) => img(o.archivos[cal])));
const pAlta = mb(todo('alta')), pBaja = mb(todo('baja')), pB = mb(planB);
ok(pAlta < 5 && pBaja < 2.5 && pB < 0.1, `pesos: 3D escritorio ${pAlta.toFixed(2)} MB, 3D móvil o ligera ${pBaja.toFixed(2)} MB, plan B ${(pB * 1024).toFixed(0)} KB · img/lugar ${mb([...hay].map(img)).toFixed(2)} MB`);

if (process.argv.includes('--sin-navegador')) { console.log(`\n${bien} bien, ${fallos} mal (sin navegador)`); process.exit(fallos ? 1 : 0); }

/* ---------- 3. plan B en el navegador, sin WebGL ---------- */
console.log('3. plan B en Chromium sin WebGL');
if (process.platform === 'win32' && !process.argv.includes('--aunque-haya-otra')) {
  const t = execSync('tasklist /FI "IMAGENAME eq chrome-headless-shell.exe" /NH', { encoding: 'utf8' });
  if (/chrome-headless-shell/i.test(t)) { console.log('  Hay otra prueba de Playwright en marcha (chrome-headless-shell.exe). Espera a que acabe y vuelve a lanzar.'); process.exit(2); }
}
const require = createRequire('C:/Users/alvar/Desktop/WEBS NEGOCIOS/alvarotaiagu.github.io/');
const { chromium } = require('playwright');
const TIPOSM = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const srv = http.createServer((req, res) => {
  const f = path.join(RAIZ, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TIPOSM[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
await new Promise((z, no) => { srv.once('error', no); srv.listen(PUERTO, z); });
const URLP = `http://localhost:${PUERTO}/scripts/lugar-prueba.html`;
const browser = await chromium.launch({ args: ['--disable-3d-apis', '--disable-webgl', '--disable-gpu'] });
const errDe = (page, lista) => {
  page.on('pageerror', (e) => lista.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && /Lugar/.test(m.text()))) lista.push(m.text()); });
  page.on('requestfailed', (q) => lista.push('falla ' + q.url()));
};
try {
  for (const [w, h] of [[1280, 800], [390, 844]]) {
    const ctxB = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const page = await ctxB.newPage();
    const errores = []; errDe(page, errores);
    let pidioThree = false, pidioEscena = false; page.on('request', (q) => { if (/three-0\.160/.test(q.url())) pidioThree = true; if (/lugar-escena\.json|img\/lugar\//.test(q.url())) pidioEscena = true; });
    await page.goto(URLP + '?hora=10:30&fecha=2026-11-30');
    await page.waitForFunction(() => document.querySelector('[data-modulo="lugar"]').dataset.montado === '1');
    await page.locator('#lugar').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelectorAll('.lugar__grupo li').length > 20 && document.querySelector('.lugar__corte svg'), null, { timeout: 8000 });
    const r = await page.evaluate(() => {
      const el = document.querySelector('[data-modulo="lugar"]'), svg = el.querySelector('.lugar__corte svg'), b = svg.getBoundingClientRect();
      return {
        modo: el.dataset.modo, pista: getComputedStyle(el.querySelector('.lugar__pista')).display !== 'none', lienzo: !!el.querySelector('canvas.lugar__lienzo'),
        cifras: [...el.querySelectorAll('.lugar__cifras p')].map((p) => p.textContent), grupos: [...el.querySelectorAll('.lugar__grupo h3')].map((x) => x.textContent + ' ' + x.nextElementSibling.children.length),
        picos: el.querySelectorAll('.lugar__corte .lugar__co-pico').length, textos: [...el.querySelectorAll('.lugar__corte text')].map((t) => t.textContent),
        lectura: el.querySelector('[data-l="lectura"]').textContent, nota: el.querySelector('[data-l="nota"]').textContent, cielo: el.querySelector('[data-l="cielo2d"]').textContent,
        svgAncho: b.width, svgAlto: b.height, boton: !el.querySelector('[data-l="a3d"]').hidden, anchoDoc: document.documentElement.scrollWidth, anchoVista: innerWidth,
        fuente: el.querySelector('.lugar__fuente').textContent, marco: el.querySelector('.lugar__corte-marco').scrollWidth > el.querySelector('.lugar__corte-marco').clientWidth,
      };
    });
    console.log(`   ${w}×${h}`);
    ok(r.modo === 'plano' && !r.pista && !r.lienzo && !pidioThree && !pidioEscena, 'plan B, sin pista, sin lienzo, sin pedir Three.js ni la escena (no se pinta WebGL)');
    ok(r.cifras.length === 4 && /^300m/.test(r.cifras[0]) && /Sablón/.test(r.cifras[0]) && /Turbina, 1\.318 m/.test(r.cifras[2]) && /Cerredo, 2\.649 m/.test(r.cifras[3]), 'cifras: ' + r.cifras.join(' | '));
    ok(r.grupos.length === 4 && r.picos >= 10 && r.textos.includes('Calle Mayor, 6') && r.textos.some((t) => /Turbina/.test(t)) && r.textos.some((t) => /Cerredo/.test(t)), `el corte: ${r.picos} cumbres; grupos ${r.grupos.join(' · ')}`);
    ok(/al mar hay 300 m; a lo más alto de los Picos, 26 km/.test(r.lectura) && /Desde la calle, la Sierra del Cuera tapa los Picos/.test(r.nota), `lectura: «${r.lectura}» · nota: «${r.nota.slice(0, 120)}…»`);
    ok(/^A las 10:30: el sol está al sureste/.test(r.cielo), 'el cielo de ?fecha=2026-11-30&hora=10:30: ' + r.cielo.slice(0, 70));
    ok(/Instituto Geográfico Nacional \(CC BY 4\.0\)/.test(r.fuente) && /OpenStreetMap \(ODbL\)/.test(r.fuente) && /Catastro/.test(r.fuente), 'créditos a la vista: IGN (CC BY 4.0), Catastro y OpenStreetMap (ODbL)');
    ok(!r.boton, 'sin botón 3D (navegador automatizado y movimiento reducido)');
    ok(r.anchoDoc <= r.anchoVista && r.svgAlto > 150, `sin scroll horizontal en la página (${r.anchoDoc} ≤ ${r.anchoVista}); el corte mide ${Math.round(r.svgAncho)} × ${Math.round(r.svgAlto)} px` + (r.marco ? ' (se desliza dentro de su marco)' : ''));
    const r2 = await page.evaluate(() => {
      const b = [...document.querySelectorAll('.lugar__grupo button')].find((x) => x.dataset.n === 'Picu Urriellu (Naranjo de Bulnes)'); b.click();
      const lect = document.querySelector('[data-l="lectura"]').textContent, act = document.querySelector('.lugar__co-pico.es-actual');
      const b2 = [...document.querySelectorAll('.lugar__grupo button')].find((x) => x.dataset.n === 'Playa del Sablón'); b2.click();
      return { lect, act: act && act.dataset.n, lect2: document.querySelector('[data-l="lectura"]').textContent };
    });
    ok(/^Picu Urriellu \(Naranjo de Bulnes\): 25 km al sur del portal, 2\.518 m\. Se ve desde el aire/.test(r2.lect) && r2.act === 'Picu Urriellu (Naranjo de Bulnes)' && /^Playa del Sablón: 300 m al noreste/.test(r2.lect2),
      `pulsar un hito: «${r2.lect}» (marcado en el corte) · «${r2.lect2}»`);
    if (w === 1280) {
      const co = await page.evaluate(async () => {
        const m = await (await fetch('../data/lugar-escena.json')).json();
        const dec = async (n) => {
          const r = m.rasters[n], a = r.alta, b = await (await fetch('../img/lugar/' + a.archivo)).blob();
          const bmp = await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
          const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
          const g = c.getContext('2d'); g.drawImage(bmp, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data;
          return window.Llanes.lugar.muestreador({ x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, w: c.width, h: c.height, data: Float32Array.from({ length: c.width * c.height }, (_, i) => (d[i * 4] * 256 + d[i * 4 + 1]) / 10 - 100) });
        };
        const cs = await dec('casa'), vi = await dec('villa'), va = await dec('valle'), pi = await dec('picos'), le = await dec('lejos');
        const H = (n) => m.hitos.find((h) => h.nombre === n);
        const tu = H('Pico Turbina'), cr = H('Torre Cerredo'), sa = H('Playa del Sablón');
        return { portal: cs(0, 0), portalVilla: vi(0, 0), turbina: va(tu.x, tu.z), cerredo: pi(cr.x, cr.z), sablon: vi(sa.x, sa.z), marLejos: le(0, -7000), marValle: va(0, -3500),
          borde: Math.abs(va(m.rasters.villa.x0 + 3, 0) - vi(m.rasters.villa.x0 + 3, 0)) };
      });
      ok(Math.abs(co.portal - CASA.cota) < 2 && Math.abs(co.portalVilla - CASA.cota) < 2 && co.turbina > 1150 && co.cerredo > 2450 && co.sablon > -1 && co.sablon < 6 && co.marLejos < -3 && co.marValle < -3 && co.borde < 15,
        `cotas leídas de los PNG: portal ${co.portal.toFixed(1)} m (2,5 m) y ${co.portalVilla.toFixed(1)} m (5 m), JSON ${CASA.cota} m · Turbina ${co.turbina.toFixed(0)} m (40 m) · Cerredo ${co.cerredo.toFixed(0)} m (60 m) · Sablón ${co.sablon.toFixed(1)} m · mar abierto bajo el plano del mar (${co.marValle.toFixed(1)}, ${co.marLejos.toFixed(1)}) · escalón villa/valle ${co.borde.toFixed(1)} m`);
      const rep = await page.evaluate(() => { window.__lugar.destruir(); const el = document.querySelector('[data-modulo="lugar"]'); return { resp: !!el.querySelector('.respaldo'), clase: el.classList.contains('lugar-mod'), modo: el.dataset.modo }; });
      ok(rep.resp && !rep.clase && rep.modo === undefined, 'destruir() repone el HTML de respaldo');
    }
    ok(errores.length === 0, 'sin errores en consola' + (errores.length ? ': ' + errores.join(' | ') : ''));
    await ctxB.close();
  }

  /* ---------- 4. la escena 3D se construye y se recorre, SIN WebGL ---------- */
  console.log('4. escena 3D con renderizador falso (no pinta)');
  const ENVOLTORIO = `import * as T from '/vendor/three-0.160.0.module.min.js?real';
export * from '/vendor/three-0.160.0.module.min.js?real';
export class WebGLRenderer {
  constructor(o) { this.domElement = o.canvas; this.shadowMap = { enabled: false, type: 0, autoUpdate: true, needsUpdate: false };
    this.capabilities = { getMaxAnisotropy: () => 8 }; this.info = { render: { triangles: 0, calls: 0 } }; this._pr = 1; window.__pintadas = 0; }
  setPixelRatio(v) { this._pr = v; } getPixelRatio() { return this._pr; } setSize() {} compile() {}
  render(esc, cam) {
    window.__pintadas++; let tri = 0, calls = 0;
    esc.updateMatrixWorld();
    esc.traverse((o) => { if ((o.isMesh || o.isPoints || o.isSprite) && o.visible && o.geometry) { calls++; const g = o.geometry; let n = g.index ? g.index.count : g.attributes.position.count;
      if (g.drawRange && Number.isFinite(g.drawRange.count)) n = Math.min(n, g.drawRange.count); tri += n / 3;
      for (const k of ['position', 'normal', 'uv', 'color']) { const pa = g.attributes[k] && g.attributes[k].array; if (pa && !window.__nan) { for (let i = 0; i < pa.length; i += 53) if (!Number.isFinite(pa[i])) { window.__nan = (o.name || o.type) + ' ' + k + ' ' + i; break; } } }
      if (g.index && !window.__nan) { const ia = g.index.array, np = g.attributes.position.count; for (let i = 0; i < ia.length; i += 31) if (!(ia[i] < np)) { window.__nan = (o.name || o.type) + ' índice fuera ' + i; break; } } } });
    this.info.render.triangles = tri; this.info.render.calls = calls;
    if (![cam.position.x, cam.position.y, cam.position.z, cam.quaternion.x, cam.quaternion.w].every(Number.isFinite)) throw new Error('cámara con NaN');
  }
  dispose() {} forceContextLoss() {}
}`;
  const fuerza3d = async (ctxB) => {
    await ctxB.route((u) => u.pathname.endsWith('/vendor/three-0.160.0.module.min.js') && !u.search.includes('real'),
      (q) => q.fulfill({ status: 200, contentType: 'text/javascript', body: ENVOLTORIO }));
  };
  const ctx3 = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  await fuerza3d(ctx3);
  const page = await ctx3.newPage();
  const errores = []; errDe(page, errores);
  await page.goto(URLP + '?lugar=3d&hora=13:30&fecha=2026-06-21');
  await page.locator('#lugar').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => window.__lugar && window.__lugar.estado().t3 && window.__pintadas > 0 && window.__lugar.estado().cargado, null, { timeout: 90000 });
  const irP = async (pp) => {
    await page.evaluate((pp) => { const pista = document.querySelector('.lugar__pista'), e = document.querySelector('.lugar__escenario'); const y0 = pista.getBoundingClientRect().top + scrollY; scrollTo(0, y0 + pp * (pista.offsetHeight - e.offsetHeight)); }, pp);
    await page.waitForFunction((pp) => { const t = window.__lugar.estado().t3; return t && Math.abs(t.pVis - pp) < 0.0015; }, pp, { timeout: 20000 });
    await page.waitForTimeout(120);
  };
  const lee3 = () => page.evaluate(() => ({ est: window.__lugar.estado(), nan: window.__nan || null, cifra: document.querySelector('[data-l="cifra"]').textContent + ' ' + document.querySelector('[data-l="unidad"]').textContent,
    titulo: document.querySelector('[data-l="titulo"]').textContent, rot: [...document.querySelectorAll('.lugar__rotulo.es-visible b')].map((b) => b.textContent),
    activa: ((document.querySelector('.lugar__fases .es-actual button') || {}).textContent || '').replace(/^Ir a /, '') }));
  await irP(0);
  const e0 = await page.evaluate(() => ({ modo: document.querySelector('[data-modulo="lugar"]').dataset.modo, listo: document.querySelector('.lugar__escenario').classList.contains('lugar--listo'),
    cielo: document.querySelector('[data-l="cielo3d"]').textContent, sticky: getComputedStyle(document.querySelector('.lugar__escenario')).position, pista: document.querySelector('.lugar__pista').offsetHeight / innerHeight, fases: document.querySelectorAll('.lugar__fases button').length }));
  const f0 = await lee3();
  ok(e0.modo === '3d' && e0.listo && e0.sticky === 'sticky' && e0.pista > 4 && e0.fases === 5, `modo 3D montado; el escenario se queda pegado en una pista de ${e0.pista.toFixed(1)} pantallas y se enseña al llegar las texturas y la sombra; 5 botones de fase`);
  ok(!f0.nan, 'ninguna geometría ni índice con NaN o fuera de rango' + (f0.nan ? ': ' + f0.nan : ''));
  const t0 = f0.est.t3;
  console.log('       triángulos en pantalla', Math.round(t0.triangulos), '· en la escena', Math.round(t0.triangulosEscena), '· llamadas', t0.llamadas, '· edificios', t0.edificios, '· mallas', t0.mallas.join(', '));
  ok(t0.triangulos > 200000 && t0.triangulos < 1300000 && t0.llamadas < 30 && t0.mallas.length === 5, `triángulos (${Math.round(t0.triangulos)}) y llamadas de dibujo (${t0.llamadas}) en un rango razonable; cinco mallas`);
  ok(f0.cifra === '0 m' && f0.titulo === 'Calle Mayor, 6' && f0.rot.includes('Calle Mayor, 6') && f0.activa === 'El portal' && t0.hCam > 30 && t0.hCam < 80, `p = 0: «${f0.cifra}», «${f0.titulo}», rótulos: ${f0.rot.join(' · ')}; cámara a ${t0.hCam.toFixed(0)} m sobre la calle`);
  ok(/^A las 13:30: el sol está al (sureste|sur), a 6\d°/.test(e0.cielo) && t0.sombras >= 1 && t0.sombraValle > 0.85 && t0.sombrasEdificios, `21-jun 13:30: ${e0.cielo} Relieve al sol: valle ${(t0.sombraValle * 100).toFixed(0)} %, Picos ${(t0.sombraPicos * 100).toFixed(0)} %; mapa de sombras de los edificios`);
  const sh = await page.evaluate(() => window.__lugar._t3().shaders().map((s) => {
    const cuenta = (t, a, b) => t.split(a).length - t.split(b).length;
    return { clave: s.clave, uniformes: s.uniformes, inc: /#include/.test(s.v + s.f), llaves: cuenta(s.v, '{', '}') + cuenta(s.f, '{', '}'), parentesis: cuenta(s.v, '(', ')') + cuenta(s.f, '(', ')'),
      vMundoV: /varying vec3 vMundo;/.test(s.v) && /vMundo = \( modelMatrix \* mw_ \)\.xyz;/.test(s.v), relieve: /factorRelieve = texture2D\( sRel0, uvR0 \)\.r;/.test(s.f) && /directLight\.color \*= factorRelieve;/.test(s.f),
      veces: s.f.split('directLight.color *= factorRelieve;').length - 1, suelo: /texelSuelo\.rgb = pow/.test(s.f), dup: (s.f.match(/uniform sampler2D sRel0;/g) || []).length };
  }));
  ok(sh.every((s) => !s.inc && s.llaves === 0 && s.parentesis === 0 && s.vMundoV && s.relieve && s.veces === 1 && s.dup === 1 && ['sRel0', 'sRel1', 'sRel2'].every((u) => s.uniformes.includes(u))) && sh[0].suelo && !sh[1].suelo,
    `shaders parcheados (${sh.map((s) => s.clave).join(', ')}): la sombra del relieve (tres regiones) entra una vez en la luz direccional; el suelo aclara la ortofoto; llaves y paréntesis cuadran (SIN compilar)`);
  // las fases: cifra, título y rótulos; y la cámara nunca a menos de 30 m del relieve y los tejados
  const esperado = [[0.20, 'El puerto', '190 m', 'El puerto y el mar', ['Playa del Sablón', 'El puerto', 'Paseo de San Pedro', 'Los Cubos de la Memoria', 'Faro de Llanes']],
    [0.42, 'La costa', '11 km', 'La costa hacia poniente', ['Playa de Gulpiyuri', 'Playa de Poo', 'Celorio', 'Poo', 'Playa de Palombina', 'Playa de Borizo', 'Niembro']],
    [0.66, 'El Cuera', '7,5 km', 'La Sierra del Cuera', ['Pico Turbina', 'Cabeza Ladesna', 'Cabeza Piedrallacia', 'Pico Haba', 'Pico Castiellu']],
    [1.00, 'Los Picos', '26 km', 'Los Picos de Europa', ['Torre Cerredo', 'Naranjo de Bulnes', 'Peña Vieja', 'Peña Santa de Castilla', 'Pico de los Cabrones']]];
  for (const [pp, fase, cifra, titulo, alguno] of esperado) {
    await irP(pp);
    const f = await lee3();
    ok(f.activa === fase && f.cifra === cifra && f.titulo === titulo && f.rot.some((x) => alguno.includes(x)) && f.rot.length <= 6,
      `p = ${pp.toFixed(2)}: «${f.cifra}», «${f.titulo}», rótulos: ${f.rot.join(' · ') || '(ninguno)'}; cámara a ${f.est.t3.hCam.toFixed(0)} m del suelo`);
  }
  const alturas = await page.evaluate(async () => {
    const t = window.__lugar._t3(), m = await (await fetch('../data/lugar-escena.json')).json(), out = [];
    const ps = m.vuelo.map((v) => v.p), f = [0, 1, 2].map((k) => window.Llanes.lugar.monotona(ps, m.vuelo.map((v) => v.pos[k])));
    for (let p = 0; p <= 1.0001; p += 0.01) { const x = f[0](p), y = f[1](p), z = f[2](p); out.push(y - Math.max(t.altura(x, z), 0)); }
    return out;
  });
  ok(Math.min(...alturas) > 30, `por todo el vuelo la cámara va a más de 30 m del relieve (mínimo ${Math.min(...alturas).toFixed(0)} m, máximo ${Math.max(...alturas).toFixed(0)} m)`);
  const luz = async (iso) => page.evaluate(async (iso) => {
    const t = window.__lugar._t3(), antes = window.__lugar.estado().t3.sombras; t.luces(new Date(iso));
    await new Promise((z) => { const f = () => (window.__lugar.estado().t3.sombras > antes ? z() : setTimeout(f, 50)); f(); });
    const e = window.__lugar.estado().t3; return { valle: e.sombraValle, picos: e.sombraPicos, sol: e.sol, noche: e.noche };
  }, iso);
  const tarde = await luz('2026-12-21T16:20:00Z'), nocheL = await luz('2026-12-21T23:00:00Z');
  ok(tarde.valle < 0.85 && tarde.valle > 0.05 && tarde.sol.altura > 0.5 && tarde.sol.altura < 8, `21-dic 17:20: sol a ${tarde.sol.altura.toFixed(1)}° al ${tarde.sol.azimut.toFixed(0)}°; el relieve deja al sol el ${(tarde.valle * 100).toFixed(0)} % del valle y el ${(tarde.picos * 100).toFixed(0)} % de los Picos (el 21-jun a las 13:30, ${(t0.sombraValle * 100).toFixed(0)} %)`);
  ok(nocheL.noche === 1 && nocheL.sol.altura < -40, `21-dic 00:00: noche (${nocheL.noche}); la sombra del relieve pasa a ser la de la luna (${(nocheL.valle * 100).toFixed(0)} % alumbrado)`);
  const tap = await page.evaluate(() => { const t = window.__lugar._t3(); return { a: t.tapado([0, 10, 0], [-5000, 2600, 24300]), b: t.tapado([0, 700, -2000], [-5000, 2600, 24300]) }; });
  ok(tap.a && !tap.b, 'el Naranjo de Bulnes: tapado desde la calle, a la vista desde el último punto del vuelo (el mismo cálculo que los rótulos)');
  await irP(0.3);
  const salto = await page.evaluate(() => { const b = document.querySelector('[data-l="saltar"]'); b.focus(); const enfocable = document.activeElement === b; b.click(); const r = document.querySelector('.lugar__pista').getBoundingClientRect(); return { enfocable, abajo: r.bottom, vh: innerHeight, foco: document.activeElement.className }; });
  ok(salto.enfocable && salto.abajo < salto.vh * 0.3 && /lugar__fuente/.test(salto.foco), `«Saltar el vuelo» (con teclado) deja el final de la pista a ${Math.round(salto.abajo)} px del borde de arriba y lleva el foco a lo que sigue`);
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(500);
  const fuera = await page.evaluate(() => { const a = window.__pintadas; return new Promise((z) => setTimeout(() => z(window.__pintadas - a), 700)); });
  ok(fuera === 0, `fuera de pantalla no pinta (${fuera} fotogramas en 0,7 s)`);
  await page.evaluate(() => document.querySelector('[data-l="aplano"]').click());
  const pl = await page.evaluate(() => ({ modo: document.querySelector('[data-modulo="lugar"]').dataset.modo, boton: !document.querySelector('[data-l="a3d"]').hidden, grupos: document.querySelectorAll('.lugar__grupo').length }));
  ok(pl.modo === 'plano' && pl.boton && pl.grupos === 4, '«Ver el corte» vuelve al plan B y ofrece volver al 3D');
  const rep = await page.evaluate(() => { window.__lugar.destruir(); return !!document.querySelector('[data-modulo="lugar"] .respaldo') && !document.querySelector('canvas.lugar__lienzo'); });
  ok(rep, 'destruir() con el 3D montado repone el respaldo y quita el lienzo');
  ok(errores.length === 0, 'sin errores en consola' + (errores.length ? ': ' + errores.join(' | ') : ''));
  await ctx3.close();

  // el móvil: plan B con botón y sin Three.js; al pulsar, monta el 3D con las mallas y ortofotos «baja»
  const ctxM = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, reducedMotion: 'no-preference' });
  await fuerza3d(ctxM);
  let pidioThreeM = false; const pedidas = [];
  const pm = await ctxM.newPage();
  pm.on('request', (q) => { if (/three-0\.160/.test(q.url())) pidioThreeM = true; if (/img\/lugar\/|lugar-escena/.test(q.url())) pedidas.push(q.url().split('/').pop().split('?')[0]); });
  const erroresM = []; errDe(pm, erroresM);
  await pm.goto(URLP + '?lugar=3d');
  await pm.locator('#lugar').scrollIntoViewIfNeeded();
  await pm.waitForFunction(() => window.__lugar && document.querySelector('[data-modulo="lugar"]').dataset.montado === '1' && document.querySelectorAll('.lugar__grupo li').length > 20);
  await pm.waitForTimeout(300);
  const m0 = await pm.evaluate(() => ({ modo: document.querySelector('[data-modulo="lugar"]').dataset.modo, boton: !document.querySelector('[data-l="a3d"]').hidden, t3: !!window.__lugar.estado().t3, ancho: document.documentElement.scrollWidth }));
  ok(m0.modo === 'plano' && m0.boton && !m0.t3 && !pidioThreeM && pedidas.length === 0 && m0.ancho <= 390, 'móvil: plan B con el botón «Ver el vuelo en 3D», sin pedir Three.js, la escena ni imágenes; sin scroll horizontal');
  await pm.evaluate(() => document.querySelector('[data-l="a3d"]').click());
  await pm.waitForFunction(() => window.__lugar.estado().t3 && window.__pintadas > 0 && window.__lugar.estado().cargado, null, { timeout: 90000 });
  const m1 = await pm.evaluate(() => ({ modo: document.querySelector('[data-modulo="lugar"]').dataset.modo, est: window.__lugar.estado(), ancho: document.documentElement.scrollWidth, nan: window.__nan || null }));
  ok(m1.modo === '3d' && m1.ancho <= 390 && !m1.nan && m1.est.t3.triangulosEscena < t0.triangulosEscena * 0.4 && m1.est.t3.cal === 'baja' && !m1.est.t3.sombrasEdificios,
    `al pulsar monta el 3D (móvil: ${Math.round(m1.est.t3.triangulosEscena)} triángulos en la escena frente a ${Math.round(t0.triangulosEscena)}; sin sombras de los edificios), sin scroll horizontal`);
  const bajas = new Set(Object.values(ESC.rasters).map((r) => r.baja.archivo).concat(Object.values(ESC.orto).map((o) => o.archivos.baja)));
  ok(pedidas.filter((a) => a !== 'lugar-escena.json').every((a) => bajas.has(a)) && pedidas.length >= 10, 'el móvil pide solo los relieves y ortofotos «baja»: ' + [...new Set(pedidas)].length + ' ficheros');
  ok(erroresM.length === 0, 'móvil sin errores' + (erroresM.length ? ': ' + erroresM.join(' | ') : ''));
  await ctxM.close();

  // ?ligera en escritorio: la mitad de detalle, sin sombras de los edificios, DPR 1
  const ctxL = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  await fuerza3d(ctxL);
  const pg = await ctxL.newPage(); const erroresL = []; errDe(pg, erroresL);
  await pg.goto(URLP + '?lugar=3d&ligera');
  await pg.locator('#lugar').scrollIntoViewIfNeeded();
  await pg.waitForFunction(() => window.__lugar && window.__lugar.estado().t3 && window.__pintadas > 0 && window.__lugar.estado().cargado, null, { timeout: 90000 });
  const lg = await pg.evaluate(() => window.__lugar.estado().t3);
  ok(lg.ligera && !lg.sombrasEdificios && lg.calidad >= 1 && lg.cal === 'baja' && lg.triangulosEscena < t0.triangulosEscena * 0.4 && erroresL.length === 0, `?ligera: ${Math.round(lg.triangulosEscena)} triángulos, sin sombras de los edificios, calidad ${lg.calidad} (DPR 1)` + (erroresL.length ? ' · ' + erroresL.join(' | ') : ''));
  await ctxL.close();

  /* ---------- 5. Three.js de verdad contra un contexto WebGL DE PEGA ---------- */
  console.log('5. Three.js real contra un contexto WebGL de pega (sin GPU, no pinta)');
  const ENVOLTORIO2 = `import * as T from '/vendor/three-0.160.0.module.min.js?real';
export * from '/vendor/three-0.160.0.module.min.js?real';
function pega(canvas) {
  if (typeof window.WebGL2RenderingContext === 'undefined') window.WebGL2RenderingContext = class WebGL2RenderingContext {};
  const C = window.WebGL2RenderingContext.prototype;
  window.__fuentes = []; window.__gl = { dibujos: 0, programas: 0, texturas: 0 };
  const num = { 34930: 16, 35660: 16, 35661: 32, 3379: 8192, 34076: 8192, 34921: 16, 36347: 4096, 36348: 30, 36349: 1024, 36183: 4, 34024: 8192, 32883: 2048, 35071: 2048, 34852: 8, 36063: 8 };
  const f = {
    getContextAttributes: () => ({ alpha: false, depth: true, stencil: false, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'default', failIfMajorPerformanceCaveat: false }),
    getParameter: (p) => p === 7938 ? 'WebGL 2.0 (de pega)' : p === 35724 ? 'WebGL GLSL ES 3.00 (de pega)' : (p === 3088 || p === 2978) ? new Int32Array([0, 0, 300, 150]) : p === 3386 ? new Int32Array([8192, 8192]) : (num[p] || 0),
    getExtension: () => null, getSupportedExtensions: () => [], getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }),
    createShader: (t) => ({ tipo: t }), shaderSource: (sh, src) => { sh.src = src; window.__fuentes.push({ tipo: sh.tipo === 35633 ? 'vert' : 'frag', src }); },
    createProgram: () => { window.__gl.programas++; return {}; }, createTexture: () => { window.__gl.texturas++; return {}; },
    getShaderParameter: () => true, getProgramParameter: (pr, p) => (p === 35714 || p === 35715 ? true : 0), getShaderInfoLog: () => '', getProgramInfoLog: () => '',
    getUniformLocation: () => null, getAttribLocation: () => -1, getActiveUniform: () => null, getActiveAttrib: () => null,
    checkFramebufferStatus: () => 36053, getError: () => 0, isContextLost: () => false,
    drawArrays: () => { window.__gl.dibujos++; }, drawElements: () => { window.__gl.dibujos++; }, drawArraysInstanced: () => { window.__gl.dibujos++; }, drawElementsInstanced: () => { window.__gl.dibujos++; },
  };
  const propios = { constructor: { name: 'WebGL2RenderingContext' }, canvas, drawingBufferWidth: 300, drawingBufferHeight: 150, drawingBufferColorSpace: 'srgb', unpackColorSpace: 'srgb' };
  return new Proxy(propios, {
    get(t, k) { if (Object.hasOwn(t, k)) return t[k]; if (Object.hasOwn(f, k)) return f[k]; if (typeof k === 'string' && typeof C[k] === 'number') return C[k];
      if (typeof k !== 'string') return undefined; return /^create/.test(k) ? () => ({}) : () => undefined; },
    set(t, k, v) { t[k] = v; return true; },
  });
}
export class WebGLRenderer extends T.WebGLRenderer {
  constructor(o) { super(Object.assign({}, o, { context: pega(o.canvas) })); window.__pintadas = 0; const r = this.render.bind(this); this.render = (e, c) => { window.__pintadas++; return r(e, c); }; }
  forceContextLoss() {}
}`;
  const ctx5 = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  await ctx5.route((u) => u.pathname.endsWith('/vendor/three-0.160.0.module.min.js') && !u.search.includes('real'), (q) => q.fulfill({ status: 200, contentType: 'text/javascript', body: ENVOLTORIO2 }));
  const p5 = await ctx5.newPage();
  const err5 = []; errDe(p5, err5);
  const avisos5 = []; p5.on('console', (m) => { if (/THREE\./.test(m.text())) avisos5.push(m.text().slice(0, 300)); });
  await p5.goto(URLP + '?lugar=3d&hora=11:00&fecha=2026-11-30');
  await p5.locator('#lugar').scrollIntoViewIfNeeded();
  await p5.waitForFunction(() => window.__lugar && window.__lugar.estado().t3 && window.__pintadas > 2 && window.__lugar.estado().cargado, null, { timeout: 90000 });
  await p5.evaluate(() => { const pista = document.querySelector('.lugar__pista'), e = document.querySelector('.lugar__escenario'); scrollTo(0, pista.getBoundingClientRect().top + scrollY + 0.8 * (pista.offsetHeight - e.offsetHeight)); });
  await p5.waitForFunction(() => Math.abs(window.__lugar.estado().t3.pVis - 0.8) < 0.002, null, { timeout: 20000 });
  const g5 = await p5.evaluate(() => ({ gl: window.__gl, fuentes: window.__fuentes }));
  const dirSh = path.join(RAIZ, 'ref/raw/lugar-cache/shaders'); fs.rmSync(dirSh, { recursive: true, force: true }); fs.mkdirSync(dirSh, { recursive: true });
  const unicos = [...new Map(g5.fuentes.map((x) => [x.tipo + x.src, x])).values()];
  unicos.forEach((x, i) => fs.writeFileSync(path.join(dirSh, String(i).padStart(2, '0') + '-' + ((/#define SHADER_NAME (\w+)/.exec(x.src) || [])[1] || 'x') + '.' + x.tipo), x.src));
  ok(g5.gl.programas >= 4 && g5.gl.dibujos > 10 && unicos.length >= 8, `el WebGLRenderer de verdad recorre la escena sin errores: ${g5.gl.programas} programas, ${unicos.length} shaders distintos, ${g5.gl.dibujos} llamadas de dibujo (a la nada)`);
  const mios = unicos.filter((x) => /sRel0/.test(x.src));
  const lint = (src) => {
    const sinCom = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const c = (a, b) => sinCom.split(a).length - sinCom.split(b).length, mal = [];
    if (c('{', '}')) mal.push('llaves'); if (c('(', ')')) mal.push('paréntesis'); if (c('[', ']')) mal.push('corchetes');
    if (/#include/.test(sinCom)) mal.push('#include sin resolver');
    if (!/^#version 300 es/.test(src)) mal.push('sin #version 300 es');
    const ifs = (sinCom.match(/^\s*#\s*if(def|ndef)?\b/gm) || []).length, endifs = (sinCom.match(/^\s*#\s*endif\b/gm) || []).length; if (ifs !== endifs) mal.push('#if/#endif');
    return mal;
  };
  const malos = unicos.map((x) => lint(x.src)).filter((m) => m.length);
  const fragSuelo = mios.find((x) => x.tipo === 'frag' && /texelSuelo/.test(x.src) && /#define USE_MAP/.test(x.src));
  const fragFachada = mios.find((x) => x.tipo === 'frag' && /#define USE_COLOR/.test(x.src) && /#define USE_MAP/.test(x.src) && !/texelSuelo/.test(x.src));
  const dosLuces = fragSuelo && fragSuelo.src.split('directLight.color *= factorRelieve;').length - 1;
  ok(malos.length === 0 && mios.length >= 3 && mios.every((x) => x.tipo === 'frag') && !!fragSuelo && !!fragFachada && dosLuces === 2,
    `texto final de los shaders: ${mios.length} de fragmentos llevan la sombra del relieve (en las ${dosLuces} luces direccionales: sol y luna); el del suelo aclara la ortofoto; el de las fachadas, ventanas y color por edificio; cabecera #version 300 es, sin #include, llaves y #if cuadran` + (malos.length ? ' · MAL: ' + JSON.stringify(malos) : ''));
  ok(avisos5.length === 0 && err5.length === 0, 'Three.js no avisa de nada (texturas, materiales, uniformes)' + (avisos5.length + err5.length ? ': ' + avisos5.concat(err5).slice(0, 4).join(' | ') : ''));
  await p5.evaluate(() => window.__lugar.destruir());
  await ctx5.close();
} finally {
  await browser.close();
  srv.close();
}
console.log(`\n${bien} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
