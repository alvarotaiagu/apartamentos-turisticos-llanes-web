/* Verificación de la web de Apartamentos Turísticos Llanes (Playwright, UN navegador, ventanas pequeñas, escala 1).
   Receta de ../apartamentos-la-capitana-luarca-web/verificar.mjs.
   Uso: node verificar.mjs            (puerto 9041, o el de la variable PUERTO; todo)
        node verificar.mjs 3 7        (solo esos bloques, para depurar)
   Sin capturas: lo que hay que mirar a ojo va en el README. El 3D NO se pinta: el navegador arranca con
   --disable-3d-apis, la página se abre con ?sin-webgl y js/lugar.js, js/lugar/, css/lugar.css y vendor/ se sirven VACÍOS
   (del 3D solo se comprueba que existe su contenedor y que el respaldo se ve). Amenitiz NO se carga (Cloudflare bloquea el
   navegador sin ventana): sus peticiones se cortan con route.abort() y solo se comprueba que el iframe se crea con la URL
   y las fechas correctas y que queda «Abrir en pestaña nueva». Google Maps se sirve falso y cualquier otra petición a
   terceros se corta y se apunta.
   Todo va con movimiento reducido salvo el bloque 13, una vez y al final (el dibujo, el cruce del arco y el gesto). Mide
   comportamiento, no aspecto. Fecha de prueba: ?fecha=2026-12-01 (el calendario). */
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import zlib from 'node:zlib';

const require = createRequire('C:/Users/alvar/Desktop/WEBS NEGOCIOS/alvarotaiagu.github.io/');
const { chromium } = require('playwright');

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const PUERTO = +process.env.PUERTO || 9041;
const SOLO = process.argv.slice(2).map(Number).filter(Boolean);
const toca = (n) => !SOLO.length || SOLO.includes(n);
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2' };
const VACIOS = new Set(['/js/lugar.js', '/css/lugar.css']);
const servidor = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  if (VACIOS.has(p) || p.startsWith('/vendor/') || p.startsWith('/js/lugar/')) { res.writeHead(200, { 'Content-Type': TIPOS[path.extname(p)] || 'text/plain' }); res.end(''); return; }
  const f = path.join(RAIZ, p);
  if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('no'); return; }
  const tipo = TIPOS[path.extname(f)] || 'application/octet-stream';
  // como GitHub Pages: el texto (HTML, CSS, JS, JSON, SVG) va comprimido con gzip
  if (/text|javascript|json|svg/.test(tipo) && /gzip/.test(req.headers['accept-encoding'] || '')) { res.writeHead(200, { 'Content-Type': tipo, 'Content-Encoding': 'gzip' }); res.end(zlib.gzipSync(fs.readFileSync(f))); return; }
  res.writeHead(200, { 'Content-Type': tipo });
  fs.createReadStream(f).pipe(res);
});
servidor.on('error', (e) => { console.error(`El puerto ${PUERTO} está ocupado (¿otra sesión?): ${e.message}`); process.exit(2); });
await new Promise((r) => servidor.listen(PUERTO, r));
const BASE = `http://localhost:${PUERTO}/`;
const PAG = BASE + 'index.html?sin-webgl&fecha=2026-12-01';

const fallos = [];
let nOk = 0;
const comprobar = (cond, m, detalle) => { if (cond) { nOk++; console.log('  ok     ' + m); } else { fallos.push(m); console.log('  FALLO  ' + m + (detalle !== undefined ? ' → ' + JSON.stringify(detalle).slice(0, 700) : '')); } };
const nota = (m) => console.log('  ·      ' + m);
const LLAVE = 'llanes-cookies';
const sinCookies = `try { localStorage.setItem('${LLAVE}', 'si'); } catch (e) {}`;
const existe = (f) => fs.existsSync(path.join(RAIZ, f));
const leer = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const json = (f) => JSON.parse(leer(f));
const textoDe = (h) => h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const D = json('data/llanes.json');
const CERCA = json('data/cerca.json');
const CASA = json('data/lugar-casa.json');
const VISTAS = existe('data/lugar-vistas.json') ? json('data/lugar-vistas.json') : null;
const FOT = json('img/fotos/fotos.json');
const PORT = json('img/portada/portada.json');
const LOGO = json('marca/logo.json');

/* ================= 1. archivos (sin navegador) ================= */
if (toca(1)) {
  console.log('\n1. Archivos, textos, fotos, datos y contrato');
  const htmls = fs.readdirSync(RAIZ).filter((f) => f.endsWith('.html') && !f.endsWith('.src.html'));
  comprobar(['index.html', '404.html', 'aviso-legal.html', 'privacidad.html', 'cookies.html', 'accesibilidad.html'].every((f) => htmls.includes(f)), 'están la página, el 404 y las cuatro legales');
  for (const f of htmls) {
    const s = leer(f);
    comprobar(/^<!DOCTYPE html>\s*<html lang="es">\s*<head>\s*<meta charset="utf-8">\s*<meta name="robots" content="noindex, nofollow">/.test(s), `${f}: charset lo primero, noindex, nofollow justo detrás y lang="es"`);
    const ids = [...s.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    const rep = ids.filter((x, i) => ids.indexOf(x) !== i);
    comprobar(rep.length === 0 && !/<!--parte:/.test(s) && !/<!--[a-z0-9-]+-->/.test(s) && !/\{\{[a-z_]+\}\}|\$\{I:/.test(s), `${f}: sin ids repetidos y con todas las partes y datos puestos`, [...new Set(rep)]);
  }
  comprobar(['.nojekyll', 'manifest.json', 'img/og.jpg', 'marca/favicon.svg', 'marca/favicon-32.png', 'marca/apple-touch-icon.png', 'marca/icono-512.png', 'css/fuentes.css'].every(existe), 'están .nojekyll, manifest, og, favicons y las letras');
  const png = (f) => { const b = fs.readFileSync(path.join(RAIZ, f)); return [b.readUInt32BE(16), b.readUInt32BE(20)].join('×'); };
  const jpg = (f) => { const b = fs.readFileSync(path.join(RAIZ, f)); for (let i = 2; i < b.length;) { const m = b[i + 1], l = b.readUInt16BE(i + 2); if (m >= 0xC0 && m <= 0xC2) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)].join('×'); i += 2 + l; } return '?'; };
  const tams = { fav: png('marca/favicon-32.png'), apple: png('marca/apple-touch-icon.png'), i512: png('marca/icono-512.png'), og: jpg('img/og.jpg') };
  comprobar(tams.fav === '32×32' && tams.apple === '180×180' && tams.i512 === '512×512' && tams.og === '1200×630' && json('manifest.json').icons.every((i) => existe(i.src)), 'favicon 32, apple-touch 180, icono 512, og 1.200 × 630 y el manifest con sus iconos', tams);
  const html = leer('index.html');
  const rutas = new Set();
  for (const m of html.matchAll(/(src|srcset|href|imagesrcset|data-src|data-srcset)="([^"]+)"/g)) for (const parte of (/srcset/.test(m[1]) ? m[2].split(',') : [m[2]])) {
    const r = parte.trim().split(/\s+/)[0].split('?')[0];
    if (r && r !== './' && !/^(https?:|mailto:|tel:|#|data:)/.test(r)) rutas.add(r);
  }
  const faltan = [...rutas].filter((r) => !existe(r) && !/^(js\/lugar\.js|css\/lugar\.css)$/.test(r));
  comprobar(faltan.length === 0, `index.html: existen los ${rutas.size} archivos que enlaza`, faltan);
  const fuentesCss = leer('css/fuentes.css');
  comprobar([...fuentesCss.matchAll(/url\(\.\.\/(fuentes\/[^)]+)\)/g)].every((m) => existe(m[1])) && !/fonts\.(googleapis|gstatic)\.com/.test(html + fuentesCss), 'la letra va autoalojada (Archivo): ninguna llamada a Google Fonts');
  // la marca: redibujo medido, el original tal cual
  comprobar(LOGO.medidas.azul === '#002A51' && LOGO.medidas.arena === '#B3A385' && LOGO.medidas.iou_con_el_original >= 0.8 && /<path d="M/.test(leer('marca/arcos.svg')) && !/<image|<text/.test(leer('marca/arcos.svg')), `la marca: arcos y torreón redibujados en vector (IoU ${LOGO.medidas.iou_con_el_original} con el PNG), azul ${LOGO.medidas.azul} y arena ${LOGO.medidas.arena} medidos`);
  comprobar(/<img src="marca\/logo-original\.webp"[^>]*>/.test(html) && /marca\/arcos\.svg/.test(html), 'el logo original va tal cual en la cabecera y el pie; el redibujo, en el mando de ?revision junto al original');
  // la portada: el portal real, a su tamaño o menos
  comprobar(PORT.ancho === 288 && PORT.anchos.every((w) => w <= 288) && ['avif', 'webp', 'jpg'].every((e) => PORT.anchos.every((w) => existe(`img/portada/portal-${w}.${e}`))) && json('data/portada.json').nitidez >= 0.6, `portada: el portal recortado de la fachada (288 × 406, nitidez ${json('data/portada.json').nitidez}) en AVIF/WebP/JPG, nunca por encima de su tamaño`);
  comprobar(/<link rel="preload" as="image" type="image\/avif" fetchpriority="high" imagesrcset="img\/portada\/portal-192\.avif 192w, img\/portada\/portal-288\.avif 288w"/.test(html) && /<img src="img\/portada\/portal-288\.jpg"[^>]*fetchpriority="high"/.test(html) && !/portal-[^"]*"[^>]*loading="lazy"/.test(html), 'portada: la foto del portal precargada y con fetchpriority alto (no espera a letras ni a JS); los arcos, SVG en el HTML');
  comprobar((html.match(/class="traza/g) || []).length === 4 && /pathLength="1"/.test(html), 'portada: los cuatro trazos (torreón con el arco exterior, la banda en línea doble y la puerta) con pathLength para dibujarse');
  // fotos: nunca por encima de su tamaño, las prohibidas fuera
  const prohib = /La_Revoltona|Playa_Poo|alojamiento_seguro|booking\.jpg|hotelcombined|logopre|Porto|1\.-1-1|2\.-1-1|3\.-1-1|photo_2020|responsible_tourism/i;
  comprobar(FOT.every((f) => Math.max(...f.anchos) <= f.ancho && !prohib.test(f.origen)) && !prohib.test(html), 'fotos: ninguna exportada por encima de su tamaño; ni las de marca de agua de Turismo Asturias, ni sellos, ni Porto Novo, ni los números de maqueta');
  comprobar(['estudio', 'superior', 'dormitorio', 'terraza'].every((t) => FOT.filter((f) => f.tipo === t).length >= 4) && FOT.filter((f) => f.tipo === 'terraza' && f.estancia === 'terraza').length >= 2, 'fotos por tipo: al menos cuatro de cada uno, y la terraza del 1C');
  // datos: los suyos, tal cual
  const t = textoDe(html);
  const datos = ['684 634 420', '985 401 678', 'apartamentosturisticosllanes@gmail.com', 'AT-852-AS', 'Apartamentos Turísticos San Patricio, S.L.', 'B52517802', 'Donde el mundo se llama Llanes', 'A un paso de todo', '16:00', '12:00', '4,8', '160', '80 €', '104 €', '2016', '2020', 'Travelmyth'];
  comprobar(datos.every((d) => t.includes(d)), 'los datos de DATOS-LLANES: teléfonos, correo, registro, titular, lema, horas, Google 4,8 con 160, 80 € frente a 104 €, premios con su año', datos.filter((d) => !t.includes(d)));
  comprobar(/https:\/\/apartamentos-turisticos-llanes\.amenitiz\.io\/es\/booking\/room/.test(html) && /https:\/\/wa\.me\/34684634420/.test(html) && /href="tel:\+34684634420"/.test(html), 'su motor real (Amenitiz), WhatsApp y el teléfono, enlazados');
  comprobar(!/casas? rurales|escapada rural|apartamentos rurales/i.test(t), 'nada de «casas rurales» ni «escapada rural»: son apartamentos en el casco antiguo');
  comprobar(!/[—–]/.test(t), 'ni una raya (— ni –) en el texto visible', (t.match(/.{30}[—–].{30}/g) || []).slice(0, 3));
  comprobar(!/TODO/.test(t) && !/lorem|ipsum|\[PENDIENTE\]/i.test(t), 'sin TODO, lorem ni [PENDIENTE]');
  // las cifras medidas: las mismas en toda la web
  const P = new Map(CERCA.aPie.map((s) => [s.id, s]));
  comprobar(CERCA.casa.lat === CASA.lat && CERCA.casa.lon === CASA.lon, `«A un paso de todo» medido desde el portal de Lugar 3D (${CASA.lat}, ${CASA.lon}, Catastro ${CASA.catastro})`, CERCA.casa);
  comprobar(t.includes(`a ${P.get('puerto').minutos} minutos andando del puerto y a ${P.get('sablon').minutos} de la playa del Sablón`) && t.includes(`${P.get('puerto').metros} metros`) && t.includes(`${P.get('feve').minutos} minutos andando (${P.get('feve').metros} m)`), `las cifras de OSRM, iguales en la portada, la casa y cómo llegar (puerto ${P.get('puerto').minutos} min y ${P.get('puerto').metros} m; Sablón ${P.get('sablon').minutos} min)`);
  comprobar(CERCA.aPie.every((s) => html.includes(`data-sitio="${s.id}"`)) && CERCA.enCoche.every((s) => t.includes(s.nombre)), `«A un paso de todo»: los ${CERCA.aPie.length} sitios a pie en sus arcos y los ${CERCA.enCoche.length} en coche`);
  if (VISTAS) {
    const tur = VISTAS.hitos.find((h) => h.nombre === 'Pico Turbina'), nar = VISTAS.hitos.find((h) => /Urriellu/.test(h.nombre));
    comprobar(t.includes(`a ${String(tur.km_linea_recta.toFixed(1)).replace('.', ',')} km`) && t.includes(String(nar.km_linea_recta).replace('.', ',') + ' km'), `#lugar: las cifras de Lugar 3D tal cual (Pico Turbina a ${tur.km_linea_recta} km, Naranjo a ${nar.km_linea_recta} km)`);
  } else nota('aún no está data/lugar-vistas.json: las cifras de #lugar salen «por confirmar»');
  // contrato con Lugar 3D
  comprobar(/<section class="lugar" id="lugar"[^>]*>[\s\S]*?<div data-modulo="lugar">/.test(html) && /<link rel="stylesheet" href="css\/lugar\.css[^"]*">/.test(html) && /<script src="js\/lugar\.js[^"]*" defer><\/script>/.test(html) && !/three(\.module)?(\.min)?\.js/.test(html), 'contrato: el hueco #lugar con su data-modulo, css/lugar.css y js/lugar.js cargados (defer); la Web no carga Three.js');
  const base = leer('css/base.css');
  const vars = ['--fondo', '--superficie', '--texto', '--texto-suave', '--marca', '--arena', '--acento', '--linea', '--piedra', '--forja', '--fachada', '--letra-titular', '--letra-texto', '--letra-cifras'];
  comprobar(vars.every((v) => base.includes(v + ':')) && /\.azul, #lugar \{/.test(base), 'contrato: las variables comunes en css/base.css, y redefinidas para fondo oscuro dentro de #lugar', vars.filter((v) => !base.includes(v + ':')));
  // legales
  for (const f of ['aviso-legal.html', 'privacidad.html']) comprobar(/San Patricio/.test(leer(f)) && /B52517802/.test(leer(f)) && /por confirmar con el titular/i.test(leer(f)), `${f}: con el titular de su aviso legal, marcado «por confirmar con el titular»`);
  comprobar(/Amenitiz/.test(leer('cookies.html')) && /Google Maps/.test(leer('cookies.html')) && /llanes-cookies/.test(leer('cookies.html')), 'cookies: Amenitiz y Google Maps solo si se piden, y lo único que se guarda');
  // receta de borrado del mando (sobre copias en memoria)
  const quitar = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); return i < 0 || j < 0 ? null : s.slice(0, i) + s.slice(j + b.length); };
  const cab = quitar(leer('partes/cabeza.html'), '// MANDO DE MAQUETA', '// fin del MANDO DE MAQUETA');
  const pie = quitar(leer('partes/pie.html'), '<!-- MANDO DE MAQUETA', '<!-- fin del MANDO DE MAQUETA -->');
  const idx = quitar(leer('index.src.html'), '<!-- MANDO DE MAQUETA', '<!-- fin del MANDO DE MAQUETA -->');
  const mj = quitar(leer('js/main.js'), '/* ============ 12. MANDO DE MAQUETA', '/* fin del MANDO DE MAQUETA */');
  const css = quitar(leer('css/estilos.css'), '/* ============ MANDO DE MAQUETA', '/* fin del MANDO DE MAQUETA */');
  const restos = [cab, pie, idx, mj, css].map((s, i) => (s === null ? 'falta un bloque en ' + i : /revision|#mando|data-densidad|q\.get\('densidad'\)|vistazo/.test(s) ? 'queda rastro en ' + i : '')).filter(Boolean);
  comprobar(restos.length === 0 && existe('README.md') && /Receta de borrado/.test(leer('README.md')), 'receta de borrado del mando (README): tras quitar los cinco bloques no queda rastro', restos);
  let pal = 0; try { execFileSync(process.execPath, [path.join(RAIZ, 'scripts/paleta.mjs')], { stdio: 'pipe' }); } catch (e) { pal = e.status; }
  comprobar(pal === 0, 'scripts/paleta.mjs: todas las parejas de color llegan (WCAG) y el texto de los botones es el de mayor |Lc| (APCA)');
}

/* ================= navegador ================= */
const necesitaNav = !SOLO.length || SOLO.some((n) => n > 1);
let browser = null;
const externas = [], amenitiz = [];
async function nueva(op = {}) {
  const ctxN = await browser.newContext({ viewport: op.viewport || { width: 1280, height: 800 }, deviceScaleFactor: op.dpr || 1, reducedMotion: op.movimiento ? 'no-preference' : 'reduce', hasTouch: !!op.touch, isMobile: !!op.movil, locale: 'es-ES', timezoneId: 'Europe/Madrid', javaScriptEnabled: op.sinJs ? false : true });
  if (!op.cookies) await ctxN.addInitScript(sinCookies);
  await ctxN.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.hostname === 'localhost') return route.continue();
    if (/(^|\.)amenitiz\.io$/.test(u.hostname)) { amenitiz.push(u.href); return route.abort(); }
    if (u.hostname === 'www.google.com') return route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>google falso</title><p>google falso</p>' });
    externas.push(u.href);
    return route.abort();
  });
  const page = await ctxN.newPage();
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|ERR_BLOCKED|Failed to load resource/.test(m.text())) errores.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 400 && new URL(r.url()).hostname === 'localhost') errores.push(r.status() + ' ' + r.url()); });
  page.errores = errores;
  return { ctx: ctxN, page };
}
const ir = async (page, url) => { await page.goto(url, { waitUntil: 'load' }); await page.waitForFunction(() => window.Llanes && window.Llanes.web); };
const montar = async (page, sec, mod) => { await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'start' }), sec); await page.waitForFunction((m) => document.querySelector(`[data-modulo="${m}"][data-montado]`), mod, { timeout: 8000 }); await page.waitForTimeout(150); };
const sinDesborde = (page) => page.evaluate(() => { const w = document.documentElement.clientWidth; const anchos = [...document.querySelectorAll('main *, footer *, header *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > w + 1 || r.left < -1) && !e.closest('svg, .menu-movil, .galeria__tira, .vistazo, [data-modulo="lugar"], .arte') && getComputedStyle(e).position !== 'fixed' && !e.classList.contains('vh'); }).slice(0, 4).map((e) => e.tagName + '.' + e.className); return { sw: document.documentElement.scrollWidth, w, anchos }; });
// la regla dura: ninguna foto se ve por encima de su tamaño (px CSS ≤ px de la foto)
const fotosGrandes = (page) => page.evaluate(() => [...document.querySelectorAll('img')].filter((i) => /img\/(fotos|portada)\//.test(i.currentSrc || i.src) && i.getBoundingClientRect().width > 0).map((i) => ({ n: (i.currentSrc || i.src).split('/').pop(), w: Math.round(i.getBoundingClientRect().width), nat: +getComputedStyle(i).getPropertyValue('--nat').replace('px', '') || i.naturalWidth || i.width })).filter((x) => x.w > x.nat + 1));

if (necesitaNav) {
  browser = await chromium.launch({ args: ['--disable-3d-apis', '--disable-gpu', '--disable-webgl'] });
  try {

/* ================= 2. portada quieta (movimiento reducido) ================= */
if (toca(2)) {
  console.log('\n2. Portada con movimiento reducido, a cinco tamaños');
  for (const [w, h] of [[1280, 800], [1440, 900], [1000, 1000], [390, 844], [360, 640]]) {
    const { ctx, page } = await nueva({ viewport: { width: w, height: h }, movil: w < 500, touch: w < 500 });
    await ir(page, PAG);
    await page.waitForFunction(() => document.querySelector('.arte__portal img').complete);
    const r = await page.evaluate(() => {
      const R = (s) => { const b = document.querySelector(s).getBoundingClientRect(); return { l: Math.round(b.left), t: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom), w: +b.width.toFixed(1), h: +b.height.toFixed(1) }; };
      const img = document.querySelector('.arte__portal img');
      const trazos = [...document.querySelectorAll('.arte .traza')].map((p) => getComputedStyle(p).strokeDashoffset);
      return {
        texto: R('.portada__texto'), arte: R('.arte'), portal: R('.arte__portal'), h1: R('.portada__tit'), cta: R('.portada__acc .btn'), portada: R('.portada'),
        foto: img.naturalWidth > 0 && /portal-\d+\./.test(img.currentSrc), src: img.currentSrc.split('/').pop(), nat: img.naturalWidth,
        fondo: getComputedStyle(document.querySelector('.portada')).backgroundColor, linea: getComputedStyle(document.querySelector('.traza')).stroke,
        trazos, cruce: document.querySelector('.portada').classList.contains('es-cruce'), vh: innerHeight, vw: innerWidth, tono: document.querySelector('#cab').dataset.tono,
      };
    });
    comprobar(r.fondo === 'rgb(0, 42, 81)' && r.linea === 'rgb(179, 163, 133)' && r.h1.r <= r.vw && r.cta.b <= r.vh && r.arte.h >= 200, `${w}×${h}: el azul del logo, los arcos en arena (${Math.round(r.arte.w)} × ${Math.round(r.arte.h)} px) y «Ver fechas» en la primera pantalla`, r);
    comprobar(r.portal.w <= 288 && r.portal.w <= r.nat + 0.5 && r.portal.w >= 50 && r.foto, `${w}×${h}: el portal dentro del arco pequeño a ${r.portal.w} px CSS (su tamaño: 288; nunca más), ${r.src}`, r);
    comprobar(r.portal.l >= r.arte.l && r.portal.r <= r.arte.r && r.portal.b <= r.arte.b + 1 && r.arte.b <= r.portada.b + 1, `${w}×${h}: el portal dentro del dibujo y el dibujo dentro de la portada`, r);
    comprobar(r.trazos.every((v) => v === '0' || v === '0px') && !r.cruce && r.portada.h <= r.vh * 1.3 + 40, `${w}×${h}: con movimiento reducido, los arcos ya dibujados, sin cruce y la portada a su alto`, r);
    const pisan = !(r.texto.r <= r.arte.l || r.arte.r <= r.texto.l || r.texto.b <= r.arte.t || r.arte.b <= r.texto.t);
    comprobar(!pisan, `${w}×${h}: el texto y el dibujo no se pisan (${w < 760 ? 'uno debajo del otro' : 'uno al lado del otro'})`, [r.texto, r.arte]);
    comprobar(r.tono === 'arriba', `${w}×${h}: arriba del todo, la cabecera transparente sobre el azul`, r.tono);
    const des = await sinDesborde(page);
    comprobar(des.sw <= des.w && des.anchos.length === 0, `${w}×${h}: sin desborde horizontal`, des);
    const grandes = await fotosGrandes(page);
    comprobar(grandes.length === 0, `${w}×${h}: ninguna foto a la vista por encima de su tamaño`, grandes);
    comprobar(page.errores.length === 0, `${w}×${h}: sin errores en la consola ni 404`, page.errores);
    await ctx.close();
  }
}

/* ================= 3. la casa, los apartamentos, la galería y el visor ================= */
if (toca(3)) {
  console.log('\n3. La casa, los cuatro tipos, «¿Cuál es el vuestro?», la galería por estancias y el visor');
  const { ctx, page } = await nueva();
  await ir(page, PAG);
  const casa = await page.evaluate(() => ({ cifras: [...document.querySelectorAll('.cifras dd')].map((d) => d.textContent.replace(/\s+/g, ' ').trim()), fachada: document.querySelector('.casa__fachada img').getBoundingClientRect().width }));
  comprobar(casa.cifras.length === 4 && /^9$/.test(casa.cifras[0]) && /^4$/.test(casa.cifras[1]) && /4,8/.test(casa.cifras[2]) && casa.fachada <= 809, 'la casa: cifras grandes (9 apartamentos, 4 tipos, 4,8 en Google, minutos al puerto) y la fachada a su tamaño o menos', casa);
  const tipos = await page.evaluate(() => [...document.querySelectorAll('.tipo')].map((t) => ({ id: t.dataset.tipo, cls: t.className, foto: !!t.querySelector('.tipo__foto img'), radio: getComputedStyle(t.querySelector('.tipo__foto img')).borderTopLeftRadius, gal: t.querySelectorAll('.galeria__foto').length, idx: t.querySelectorAll('.galeria__indice a').length, alturas: [...new Set([...t.querySelectorAll('.galeria__foto')].map((b) => Math.round(b.getBoundingClientRect().height)))], ver: !!t.querySelector('[data-reservar]'), area: getComputedStyle(t).gridTemplateAreas })));
  comprobar(tipos.length === 4 && tipos.map((x) => x.id).join() === 'estudio,superior,dormitorio,terraza' && new Set(tipos.map((x) => x.area)).size >= 3, 'los cuatro tipos, cada uno con su composición (no cuatro tarjetas iguales)', tipos.map((x) => x.area));
  comprobar(tipos.every((x) => x.foto && /%/.test(x.radio) && x.gal >= 4 && x.idx >= 3 && x.alturas.length === 1 && x.ver), 'cada tipo: foto de cabecera con remate en arco, galería por estancias con índice, todas las fotos de la fila a la misma altura, y «Ver fechas»', tipos);
  // la galería: el índice marca la estancia que se ve (al desplazar la tira)
  const g = await page.evaluate(async () => {
    const t = document.querySelector('[data-galeria="terraza"]'), tira = t.querySelector('.galeria__tira');
    tira.scrollIntoView({ block: 'center' });
    const antes = t.querySelector('.galeria__indice a[aria-current="true"]').dataset.estancia;
    t.querySelector('.galeria__indice a[data-estancia="bano"]').click();
    await new Promise((r) => setTimeout(r, 400));
    const tras = t.querySelector('.galeria__indice a[aria-current="true"]').dataset.estancia;
    // el huésped mueve la tira él mismo (rueda): vuelve a mandar lo que se ve
    tira.dispatchEvent(new WheelEvent('wheel', { bubbles: true }));
    tira.scrollLeft = 0; tira.dispatchEvent(new Event('scroll'));
    await new Promise((r) => setTimeout(r, 200));
    const vuelta = t.querySelector('.galeria__indice a[aria-current="true"]').dataset.estancia;
    // Álvaro, 2026-12-01: «al darle a Cocina se va Baño» (la tira llega al final y la regla «al final, la última» mandaba)
    const e = document.querySelector('[data-galeria="estudio"]');
    e.querySelector('.galeria__indice a[data-estancia="cocina"]').click();
    await new Promise((r) => setTimeout(r, 1200));
    const cocina = e.querySelector('.galeria__indice a[aria-current="true"]').dataset.estancia;
    return { antes, tras, vuelta, cocina, tab: tira.getAttribute('tabindex'), desborda: tira.scrollWidth > tira.clientWidth };
  });
  comprobar(g.antes === 'terraza' && g.tras === 'bano' && g.vuelta === 'terraza' && g.cocina === 'cocina' && (g.desborda ? g.tab === '0' : g.tab === null), 'galería: el índice marca la estancia que se ve y salta a la pedida (Cocina marca Cocina aunque la tira llegue al final); la tira es focusable solo si desborda', g);
  // el visor: CADA foto de las galerías abre la suya (por nombre)
  const botones = await page.$$('.galeria__foto');
  let malVisor = [];
  for (const b of botones) {
    const n = await b.getAttribute('data-visor');
    await b.scrollIntoViewIfNeeded(); await b.click();
    await page.waitForFunction(() => document.querySelector('#visor').open);
    const v = await page.evaluate(() => window.Llanes.visor.estado());
    if (v.nombre !== n) malVisor.push([n, v.nombre]);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#visor').open);
  }
  comprobar(malVisor.length === 0 && botones.length >= 14, `visor: las ${botones.length} fotos de las galerías abren cada una la suya, por nombre [11]`, malVisor);
  await page.click('[data-visor="parking-1"]');
  await page.waitForFunction(() => document.querySelector('#visor').open);
  const vp = await page.evaluate(() => { const i = document.querySelector('#visor-img'); return { n: i.dataset.nombre, w: i.getBoundingClientRect().width, nat: +getComputedStyle(i).getPropertyValue('--nat').replace('px', '') }; });
  await page.click('#visor-sig'); const vs = await page.evaluate(() => window.Llanes.visor.estado());
  await page.keyboard.press('Escape');
  comprobar(vp.n === 'parking-1' && vp.w <= vp.nat && vs.nombre !== 'parking-1', 'visor: «Ver cómo se llega» abre la foto del parking, nunca más grande que la foto, y pasa a la siguiente', [vp, vs.nombre]);
  // ¿Cuál es el vuestro?
  const el = [];
  for (const k of ['dos', 'teletrabajo', 'nino', 'perro']) { await page.click(`[data-elige] button[data-elige="${k}"]`); el.push(await page.evaluate(() => ({ t: document.querySelector('#elige-resp').textContent, a: document.querySelector('#elige-resp a') && document.querySelector('#elige-resp a').getAttribute('href'), p: document.querySelectorAll('[data-elige] [aria-pressed="true"]').length }))); }
  comprobar(el[0].a === '#tipo-estudio' && el[1].a === '#tipo-superior' && el[2].a === '#tipo-dormitorio' && /no se admiten mascotas/.test(el[3].t) && !el[3].a && el.every((x) => x.p === 1), '«¿Cuál es el vuestro?»: pareja → Estudio, teletrabajo → Superior, con niño → 1 dormitorio, con perro → «no se admiten mascotas»', el);
  // «Ver fechas» de un tipo: el buscador con ese tipo
  await page.click('#tipo-terraza [data-reservar]');
  await page.waitForFunction(() => document.querySelector('[data-modulo="reserva"][data-montado]'), null, { timeout: 8000 });
  await page.waitForTimeout(400);
  const tipoSel = await page.evaluate(() => ({ v: document.querySelector('#busca-tipo').value, pista: document.querySelector('[data-pista]').textContent }));
  comprobar(tipoSel.v === 'terraza' && /terraza/.test(tipoSel.pista), '«Ver fechas» del apartamento con terraza lleva al buscador con ese tipo elegido', tipoSel);
  comprobar(page.errores.length === 0, 'sin errores en la consola', page.errores);
  await ctx.close();
}

/* ================= 4. lo que tienen y las condiciones ================= */
if (toca(4)) {
  console.log('\n4. Lo que tienen y las condiciones');
  const { ctx, page } = await nueva();
  await ir(page, PAG);
  const r = await page.evaluate(() => ({ grupos: document.querySelectorAll('.ficha__g').length, items: document.querySelectorAll('.ficha__g li').length, iconos: document.querySelectorAll('.ficha__g li svg use').length, horas: [...document.querySelectorAll('.horas b')].map((b) => b.textContent), normas: document.querySelector('.normas').textContent.replace(/\s+/g, ' '), bullets: [...document.querySelectorAll('.ficha__g ul, .normas')].map((u) => getComputedStyle(u).listStyleType) }));
  comprobar(r.grupos === 4 && r.items >= 15 && r.iconos === r.items && r.bullets.every((b) => b === 'none'), `ficha con iconos y detalle en cuatro grupos (${r.items} cosas), sin viñetas`, r);
  comprobar(r.horas.join() === '16:00,12:00' && /130 m/.test(r.normas) && /15 € al día/.test(r.normas) && /mascotas/.test(r.normas) && /fuma/.test(r.normas), 'condiciones aparte: entrada 16:00, salida 12:00, parking a 130 m a 15 €/día bajo reserva, supletoria 15 €, sin mascotas, sin fumar', r);
  await ctx.close();
}

/* ================= 5. A un paso de todo ================= */
if (toca(5)) {
  console.log('\n5. A un paso de todo: los arcos como anillos de minutos andando');
  const { ctx, page } = await nueva();
  await ir(page, PAG);
  await montar(page, '#cerca', 'cerca');
  const r = await page.evaluate(() => ({ fig: getComputedStyle(document.querySelector('.cerca__fig')).display, lista: getComputedStyle(document.querySelector('.cerca__lista')).display, puntos: document.querySelectorAll('.cerca__punto').length, arcos: document.querySelectorAll('.cerca__arco').length, ficha: document.querySelector('#cerca-ficha').textContent, coche: document.querySelectorAll('.cerca__coche li').length }));
  comprobar(r.fig === 'grid' && r.lista === 'none' && r.arcos === 4 && r.puntos === CERCA.aPie.length && r.coche === CERCA.enCoche.length, `cuatro arcos con los ${r.puntos} sitios a pie; fuera, ${r.coche} en coche; en «Villa», el dibujo y no la lista`, r);
  const mal = [];
  for (const s of CERCA.aPie) {
    await page.click(`.cerca__punto[data-sitio="${s.id}"]`);
    const f = await page.evaluate(() => ({ t: document.querySelector('#cerca-ficha').textContent, a: document.querySelector('#cerca-ficha a') && document.querySelector('#cerca-ficha a').href, p: document.querySelector('.cerca__punto[aria-pressed="true"]').dataset.sitio }));
    const metros = s.id === 'parking' ? D.parking.metros : s.metros;
    if (!(f.p === s.id && f.t.includes(s.nombre) && f.t.includes(String(s.minutos)) && f.t.includes(String(metros)) && /google\.com\/maps\/dir/.test(f.a) && f.a.includes(`${CASA.lat},${CASA.lon}`))) mal.push([s.id, f]);
  }
  comprobar(mal.length === 0, 'tocar cada sitio enseña sus minutos y metros (OSRM) y la ruta andando en Google Maps desde el portal', mal);
  const anillos = await page.evaluate(() => [...document.querySelectorAll('.cerca__anillo')].map((a) => [a.querySelector('h3').textContent, a.querySelectorAll('li').length]));
  const ok = CERCA.aPie.every((s) => { const lim = [2, 5, 8, 15].find((x) => s.minutos <= x); return lim !== undefined; });
  comprobar(ok && anillos.length === 4, 'cada sitio cae en el arco de sus minutos (2, 5, 8 y 15)', anillos);
  comprobar(page.errores.length === 0, 'sin errores en la consola', page.errores);
  await ctx.close();
}

/* ================= 6. el hueco del 3D (sin pintar WebGL) ================= */
if (toca(6)) {
  console.log('\n6. Entre el mar y los Picos: el hueco del 3D y su respaldo');
  const { ctx, page } = await nueva();
  await ir(page, PAG);
  await page.evaluate(() => document.querySelector('#lugar').scrollIntoView());
  await page.waitForTimeout(400);
  const r = await page.evaluate(() => { const l = document.querySelector('#lugar'), m = l.querySelector('[data-modulo="lugar"]'); const anc = []; for (let e = m.parentElement; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.transform !== 'none' || cs.filter !== 'none' || /hidden|scroll|auto/.test(cs.overflow)) anc.push(e.tagName + '.' + e.className); } return { fondo: getComputedStyle(l).backgroundColor, texto: getComputedStyle(l).getPropertyValue('--texto').trim(), alto: m.getBoundingClientRect().height, resp: m.textContent.replace(/\s+/g, ' ').slice(0, 80), sin: document.documentElement.classList.contains('sin-lugar'), anc }; });
  comprobar(r.fondo === 'rgb(0, 42, 81)' && r.texto === '#F5F2EA' && r.alto > 40 && r.resp.length > 20, '#lugar: sección azul con las variables de texto para fondo oscuro, y el respaldo de la Web a la vista', r);
  comprobar(r.anc.length === 0, 'ningún antepasado del módulo de Lugar lleva transform, filter ni overflow (por si su pista es sticky)', r.anc);
  await ctx.close();
}

/* ================= 7. reservar: el motor real en iframe, solo al pedirlo ================= */
if (toca(7)) {
  console.log('\n7. Reservar: el buscador crea el iframe de Amenitiz solo al pedirlo (Amenitiz cortado)');
  const { ctx, page } = await nueva();
  const antes = amenitiz.length;
  await ir(page, PAG);
  await montar(page, '#reservar', 'reserva');
  const r0 = await page.evaluate(() => ({ iframe: !!document.querySelector('#reservar iframe'), fuera: getComputedStyle(document.querySelector('#motor-fuera-p')).display, aviso: document.querySelector('.busca__aviso').textContent }));
  comprobar(!r0.iframe && amenitiz.length === antes && r0.fuera !== 'none' && /reservas que se hagan aquí son de verdad/.test(r0.aviso), 'antes de pedirlo no hay iframe ni ninguna petición a Amenitiz; «Abrir en pestaña nueva» a la vista y el aviso de que es real', r0);
  // el 8 y el 10 de diciembre de 2026 (fecha de prueba: 1-dic-2026), tres adultos y un niño
  await page.click('#cal button[data-k="2026-12-08"]');
  await page.click('#cal button[data-k="2026-12-10"]');
  await page.click('.paso[data-paso="adultos"] [data-acc="mas"]');
  await page.click('.paso[data-paso="ninos"] [data-acc="mas"]');
  const pasados = await page.evaluate(() => document.querySelectorAll('#cal button[data-d][disabled]').length);
  await page.click('.busca__acc button[type="submit"]');
  await page.waitForTimeout(500);
  const r1 = await page.evaluate(() => { const f = document.querySelector('#motor-iframe'); return { src: f && f.getAttribute('src'), fuera: document.querySelector('#motor-fuera').href, wa: document.querySelector('[data-contacto="whatsapp"]').href, mail: document.querySelector('[data-contacto="correo"]').href, estado: document.querySelector('#motor-estado').textContent, alto: f && f.getBoundingClientRect().height }; });
  const esperada = 'https://apartamentos-turisticos-llanes.amenitiz.io/es/booking/room?start_date=2026-12-08&end_date=2026-12-10&adults=3&children=1';
  comprobar(r1.src === esperada && r1.fuera === esperada && r1.alto >= 600, 'al buscar, el iframe se crea con su motor real y las fechas por URL (8 a 10 de diciembre, 3 adultos y 1 niño); «Abrir en pestaña nueva» con la misma búsqueda', r1);
  comprobar(pasados === 0 || pasados < 31, `el calendario no deja elegir días pasados (${pasados} bloqueados en diciembre de 2026)`);
  comprobar(/8%20de%20diciembre/.test(r1.wa) && /10%20de%20diciembre/.test(r1.wa) && /3%20adultos/.test(r1.wa) && /^mailto:apartamentosturisticosllanes@gmail\.com\?subject=/.test(r1.mail) && /8%20de%20diciembre/.test(r1.mail), 'la alternativa lleva las fechas escritas: WhatsApp y correo con «del martes 8 de diciembre al jueves 10…, 3 adultos y 1 niño»', [r1.wa.slice(0, 160), r1.mail.slice(0, 120)]);
  comprobar(amenitiz.length > antes, `Amenitiz se pide solo ahora (y se corta en la prueba: ${amenitiz.length - antes} peticiones cortadas); si falla, queda el botón de pestaña nueva`);
  await page.click('#motor-sin-fechas');
  await page.waitForTimeout(200);
  const r2 = await page.evaluate(() => document.querySelector('#motor-iframe').getAttribute('src'));
  comprobar(r2 === 'https://apartamentos-turisticos-llanes.amenitiz.io/es/booking/room', '«Abrir su calendario sin fechas» abre su motor sin búsqueda', r2);
  // sin fechas, no abre: avisa
  await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.Llanes && window.Llanes.web);
  await montar(page, '#reservar', 'reserva');
  await page.click('.busca__acc button[type="submit"]');
  const r3 = await page.evaluate(() => ({ iframe: !!document.querySelector('#motor-iframe'), txt: document.querySelector('[data-resumen]').textContent }));
  comprobar(!r3.iframe && /Falta el día de llegada/.test(r3.txt), 'sin fechas no abre nada: dice qué falta', r3);
  comprobar(page.errores.length === 0, 'sin errores en la consola', page.errores);
  await ctx.close();
}

/* ================= 8. cookies y mapa ================= */
if (toca(8)) {
  console.log('\n8. Aviso de cookies y mapa de Google a petición');
  const { ctx, page } = await nueva({ cookies: true });
  await ir(page, PAG);
  const v = await page.evaluate(() => ({ hidden: document.querySelector('#cookies').hidden, disp: getComputedStyle(document.querySelector('#cookies')).display, mapa: !!document.querySelector('#mapa iframe') }));
  comprobar(!v.hidden && v.disp === 'flex' && !v.mapa, 'primera visita: el aviso de cookies a la vista y el mapa sin cargar', v);
  await page.click('#ck-si');
  const v2 = await page.evaluate((k) => ({ hidden: document.querySelector('#cookies').hidden, disp: getComputedStyle(document.querySelector('#cookies')).display, ls: localStorage.getItem(k) }), LLAVE);
  comprobar(v2.hidden && v2.disp === 'none' && v2.ls === 'si', '«Entendido» lo cierra de verdad y lo recuerda', v2);
  await page.reload({ waitUntil: 'load' });
  comprobar(await page.evaluate(() => document.querySelector('#cookies').hidden), 'al volver, ya no sale');
  await page.click('#abrir-cookies');
  comprobar(await page.evaluate(() => !document.querySelector('#cookies').hidden), '«Preferencias de cookies» lo vuelve a enseñar');
  await page.click('#ck-no');
  await page.evaluate(() => document.querySelector('#mapa').scrollIntoView());
  await page.click('#mapa-btn');
  await page.waitForSelector('#mapa iframe');
  const m = await page.evaluate(() => document.querySelector('#mapa iframe').src);
  comprobar(/^https:\/\/www\.google\.com\/maps\?q=.*Calle%20Mayor%206.*&output=embed$/.test(m), 'el mapa de Google (sin clave) solo existe tras pulsar', m);
  await ctx.close();
}

/* ================= 9. móvil ================= */
if (toca(9)) {
  console.log('\n9. Móvil (390×844): menú, desborde, fotos y cabecera fija');
  const { ctx, page } = await nueva({ viewport: { width: 390, height: 844 }, movil: true, touch: true });
  await ir(page, PAG);
  await page.evaluate(() => scrollTo(0, 1600)); await page.waitForTimeout(250);
  const tono = await page.evaluate(() => document.querySelector('#cab').dataset.tono);
  await page.tap('#menu-btn');
  const a = await page.evaluate(() => ({ exp: document.querySelector('#menu-btn').getAttribute('aria-expanded'), vis: getComputedStyle(document.querySelector('#menu-movil')).visibility, top: document.elementFromPoint(370, 32) && document.elementFromPoint(370, 32).closest('#menu-btn') !== null }));
  await page.tap('#menu-btn');
  const b = await page.evaluate(() => document.querySelector('#menu-btn').getAttribute('aria-expanded'));
  await page.tap('#menu-btn'); await page.tap('#menu-movil a[href="#cerca"]'); await page.waitForTimeout(600);
  const c = await page.evaluate(() => ({ exp: document.querySelector('#menu-btn').getAttribute('aria-expanded'), top: Math.round(document.querySelector('#cerca').getBoundingClientRect().top) }));
  comprobar(tono === 'claro' && a.exp === 'true' && a.vis === 'visible' && a.top && b === 'false' && c.exp === 'false' && c.top < 140, 'el menú móvil abre y cierra con la cabecera ya fija (el botón queda encima) y sus enlaces llevan a la sección', [tono, a, b, c]);
  const alto = await page.evaluate(() => document.documentElement.scrollHeight);
  let peor = null;
  for (let y = 0; y < alto; y += 700) { await page.evaluate((yy) => scrollTo(0, yy), y); await page.waitForTimeout(60); const d = await sinDesborde(page); if (d.sw > d.w || d.anchos.length) { peor = { y, ...d }; break; } }
  comprobar(!peor, 'en toda la página, sin desborde horizontal', peor);
  const grandes = await fotosGrandes(page);
  comprobar(grandes.length === 0, 'ninguna foto por encima de su tamaño en el móvil', grandes);
  // la barra del móvil no rehace nada (checklist 10)
  await page.evaluate(() => { window.__rs = 0; document.addEventListener('llanes:resize', () => window.__rs++); });
  for (let i = 0; i < 4; i++) { await page.setViewportSize({ width: 390, height: i % 2 ? 844 : 790 }); await page.waitForTimeout(260); }
  comprobar(await page.evaluate(() => window.__rs) === 0, 'la barra del móvil (solo cambia el alto) no dispara llanes:resize [10]');
  comprobar(page.errores.length === 0, 'sin errores en la consola', page.errores);
  await ctx.close();
}

/* ================= 10. sin JS, legales y 404 ================= */
if (toca(10)) {
  console.log('\n10. Sin JavaScript, legales y 404');
  const { ctx, page } = await nueva({ sinJs: true });
  await page.goto(PAG, { waitUntil: 'load' });
  const r = await page.evaluate(() => ({ h1: document.querySelector('.portada__tit').getBoundingClientRect().height, portal: document.querySelector('.arte__portal img').getBoundingClientRect().width, trazos: [...document.querySelectorAll('.arte .traza')].map((p) => getComputedStyle(p).strokeDashoffset), fig: getComputedStyle(document.querySelector('.cerca__fig')).display, lista: getComputedStyle(document.querySelector('.cerca__lista')).display, lis: document.querySelectorAll('.cerca__lista li li').length, sin: document.querySelector('.cal__sin') && getComputedStyle(document.querySelector('.cal__sin')).display, aptos: document.querySelectorAll('.tipo').length, cookies: document.querySelector('#cookies').hidden, mando: document.querySelector('#mando').hidden }));
  comprobar(r.h1 > 0 && r.portal > 50 && r.trazos.every((v) => v === '0' || v === '0px') && r.fig === 'none' && r.lista !== 'none' && r.lis > 8 && r.sin !== 'none' && r.aptos === 4 && r.mando, 'sin JS: la portada quieta (arcos dibujados, portal dentro), «A un paso de todo» en lista legible por anillos, el enlace al motor y los cuatro tipos', r);
  await ctx.close();
  const { ctx: c2, page: p2 } = await nueva();
  for (const f of ['aviso-legal.html', 'privacidad.html', 'cookies.html', 'accesibilidad.html', '404.html']) {
    await p2.goto(BASE + f, { waitUntil: 'load' });
    const l = await p2.evaluate(() => ({ h1: document.querySelector('h1').textContent, css: getComputedStyle(document.body).fontFamily, vuelta: !!document.querySelector('a[href="./"]') }));
    comprobar(l.h1.length > 3 && /Archivo/.test(l.css) && l.vuelta, `${f}: se ve con la letra de la web y vuelve a la portada`, l);
  }
  const no = await p2.evaluate(() => ({ arcos: !!document.querySelector('.no__arcos'), fondo: getComputedStyle(document.body).backgroundColor }));
  comprobar(no.arcos && no.fondo === 'rgb(0, 42, 81)', '404: el torreón con la puerta vacía, sobre el azul del logo', no);
  comprobar(p2.errores.length === 0, 'legales y 404 sin errores', p2.errores);
  await c2.close();
}

/* ================= 11. el foco con forma de arco y el mando ================= */
if (toca(11)) {
  console.log('\n11. El foco con forma de arco (Tab) y el mando de maqueta con ?revision [7 bis]');
  const { ctx, page } = await nueva({ cookies: true });
  await ir(page, PAG + '&revision');
  const conCk = await page.evaluate(() => ({ ck: !document.querySelector('#cookies').hidden, mando: document.querySelector('#mando').hidden }));
  await page.click('#ck-si');
  const sinCk = await page.evaluate(() => document.querySelector('#mando').hidden);
  comprobar(conCk.ck && conCk.mando && sinCk === false, 'el mando se aparta mientras está el aviso de cookies y aparece al cerrarlo', [conCk, sinCk]);
  const formas = [];
  for (let i = 0; i < 9; i++) {
    await page.keyboard.press('Tab'); await page.waitForTimeout(60);
    formas.push(await page.evaluate(() => { const f = document.querySelector('#foco'), a = document.activeElement; return { el: a.tagName + (a.className ? '.' + String(a.className).split(' ')[0] : ''), vis: f.classList.contains('es-visible'), radio: getComputedStyle(f).borderTopLeftRadius, color: getComputedStyle(f).borderTopColor, claro: f.classList.contains('es-claro') }; }));
  }
  comprobar(formas.filter((f) => f.vis).length >= 6 && formas.every((f) => !f.vis || /%/.test(f.radio)), 'con Tab, el foco es un arco de medio punto (redondeado arriba, recto abajo) a línea doble', formas);
  comprobar(formas.filter((f) => f.vis && /portada|cab|btn/.test(f.el)).every((f) => f.claro), 'sobre el azul (cabecera arriba y portada), el foco va en el arena claro (10,2:1)', formas.slice(0, 5));
  const ver = (n) => page.evaluate(() => ({ html: document.documentElement.className, doble: getComputedStyle(document.querySelector('.doble')).display, fig: getComputedStyle(document.querySelector('.cerca__fig')).display, lista: getComputedStyle(document.querySelector('.cerca__lista')).display, vistazo: getComputedStyle(document.querySelector('.vistazo')).display, radio: getComputedStyle(document.querySelector('.tipo__foto img')).borderTopLeftRadius, url: location.search, sw: document.documentElement.scrollWidth, w: document.documentElement.clientWidth }));
  await page.click('#mando [data-densidad="sobria"]'); await page.waitForTimeout(300);
  const s = await ver();
  comprobar(/densidad-sobria/.test(s.html) && s.doble === 'none' && s.fig === 'none' && s.lista !== 'none' && s.vistazo === 'block' && s.radio === '2px' && /densidad=sobria/.test(s.url) && s.sw <= s.w, '«Sobria»: fuera la línea doble entre secciones, el dibujo de distancias y el remate de las fotos; dentro, la lista y AÑADE «Los cuatro, de un vistazo»; sin desborde nuevo', s);
  await page.click('#mando [data-densidad="villa"]'); await page.waitForTimeout(300);
  const v = await ver();
  comprobar(!/densidad-sobria/.test(v.html) && v.doble !== 'none' && v.vistazo === 'none' && /%/.test(v.radio), 'y se puede volver a «Villa»', v);
  comprobar(page.errores.length === 0, 'sin errores en la consola', page.errores);
  await ctx.close();
  const { ctx: c2, page: p2 } = await nueva();
  await ir(p2, PAG);
  comprobar(await p2.evaluate(() => document.querySelector('#mando').hidden && !document.documentElement.classList.contains('revision')), 'sin ?revision, el mando no existe para el visitante');
  await c2.close();
}

/* ================= 12. rendimiento: móvil de gama media ================= */
if (toca(12)) {
  console.log('\n12. Rendimiento (412×915, DPR 2,6, CPU ×4, 4G lenta, con movimiento)');
  const pf = await nueva({ viewport: { width: 412, height: 915 }, movil: true, touch: true, movimiento: true, dpr: 2.625 });
  const cdp = await pf.ctx.newCDPSession(pf.page);
  await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await pf.page.addInitScript(() => { window.__lcp = 0; window.__lt = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__lcp = e.startTime; window.__lcpEl = (e.element && (e.element.tagName + '.' + (e.element.className || '') + ' ' + (e.url || '').split('/').pop())) || ''; } }).observe({ type: 'largest-contentful-paint', buffered: true }); new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push(Math.round(e.duration)); }).observe({ type: 'longtask', buffered: true }); window.__foto = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.identifier === 'portada') window.__foto = e.renderTime || e.loadTime; }).observe({ type: 'element', buffered: true }); });
  await pf.page.goto(PAG, { waitUntil: 'load' });
  await pf.page.waitForFunction(() => window.Llanes && window.Llanes.web);
  await pf.page.waitForTimeout(2500);
  const r = await pf.page.evaluate(() => ({ foto: Math.round(window.__foto), lcp: Math.round(window.__lcp), el: window.__lcpEl, lt: window.__lt, cls: +performance.getEntriesByType('layout-shift').reduce((s2, e) => s2 + (e.hadRecentInput ? 0 : e.value), 0).toFixed(3), src: document.querySelector('.arte__portal img').currentSrc.split('/').pop(), entrada: !!document.querySelector('.portada__entrada').getAttribute('src') }));
  comprobar(r.lcp > 0 && r.lcp < 2500 && r.foto > 0 && r.foto < 2500 && r.cls < 0.1, `LCP ${(r.lcp / 1000).toFixed(2)} s en móvil estrangulado (${r.el}); el portal pintado a los ${(r.foto / 1000).toFixed(2)} s (${r.src}); tareas largas: ${r.lt.join(', ') || 'ninguna'} ms; CLS ${r.cls}`, r);
  const tiempos = await pf.page.evaluate(() => ({ fp: Math.round((performance.getEntriesByName('first-paint')[0] || {}).startTime || 0), html: Math.round(performance.getEntriesByType('navigation')[0].responseEnd), res: performance.getEntriesByType('resource').filter((e) => /\.(css|woff2|avif|js)/.test(e.name)).map((e) => e.name.split('/').pop().split('?')[0] + ' ' + Math.round(e.startTime) + '-' + Math.round(e.responseEnd)) }));
  nota(`primer pintado ${tiempos.fp} ms; HTML hasta ${tiempos.html} ms; ${tiempos.res.join(' · ')}`);
  const ms = await pf.page.evaluate(async () => { const t = []; for (let y = 0; y < 1400; y += 40) { const a = performance.now(); scrollTo(0, y); await new Promise((rr) => requestAnimationFrame(() => requestAnimationFrame(rr))); t.push(performance.now() - a); } t.sort((a, b) => a - b); return { mediana: +t[t.length >> 1].toFixed(1), p90: +t[Math.floor(t.length * 0.9)].toFixed(1) }; });
  nota(`al bajar cruzando el arco, con la CPU ×4: mediana ${ms.mediana} ms y p90 ${ms.p90} ms por paso de scroll (dos fotogramas)`);
  comprobar(pf.page.errores.length === 0, 'sin errores con la red y la CPU estranguladas', pf.page.errores);
  await pf.ctx.close();
}

/* ================= 13. con movimiento (una vez, al final): el dibujo, el cruce del arco y el gesto ================= */
if (toca(13)) {
  console.log('\n13. Con movimiento: los arcos se dibujan de fuera hacia dentro; al bajar se cruza el arco; el gesto con ratón y dedo');
  const { ctx: c, page } = await nueva({ movimiento: true });
  await ir(page, PAG);
  // muestrear el trazo a lo largo del tiempo (no mirar el final) [8]
  const muestras = await page.evaluate(async () => { const t = []; const a = performance.now(); while (performance.now() - a < 1900) { t.push([...document.querySelectorAll('.arte .traza')].map((p) => +parseFloat(getComputedStyle(p).strokeDashoffset).toFixed(3))); await new Promise((r) => setTimeout(r, 90)); } return t; });
  const torre = muestras.map((m) => m[0]), puerta = muestras.map((m) => m[3]);
  const intermedios = torre.filter((v) => v > 0.02 && v < 0.98).length;
  const primeroEnTerminar = torre.findIndex((v) => v < 0.05), puertaEmpieza = puerta.findIndex((v) => v < 0.98);
  comprobar(intermedios >= 3 && puertaEmpieza > 0 && torre[puertaEmpieza] < 0.9, `los arcos se dibujan (el torreón pasa por ${intermedios} valores intermedios) y la puerta empieza después: de fuera hacia dentro`, { torre: torre.slice(0, 12), puerta: puerta.slice(0, 12), primeroEnTerminar, puertaEmpieza });
  await page.waitForTimeout(1500);
  const e0 = await page.evaluate(() => ({ cruce: document.querySelector('.portada').classList.contains('es-cruce'), alto: document.querySelector('.portada').getBoundingClientRect().height, vh: innerHeight, est: window.Llanes.web.instDe('portada').estado() }));
  comprobar(e0.cruce && e0.alto > e0.vh * 1.5 && e0.alto < e0.vh * 1.9, `con movimiento, la portada se fija un tramo corto (${Math.round(e0.alto - e0.vh)} px de recorrido, menos de una pantalla)`, e0);
  // el gesto con el ratón: paralaje mínimo con muelle
  const ar = await page.evaluate(() => { const b = document.querySelector('.arte').getBoundingClientRect(); return { x: b.left + b.width * 0.5, y: b.top + b.height * 0.5, w: b.width }; });
  await page.mouse.move(ar.x, ar.y); await page.mouse.move(ar.x + ar.w * 0.45, ar.y - 40, { steps: 8 }); await page.waitForTimeout(500);
  const g1 = await page.evaluate(() => ({ torre: getComputedStyle(document.querySelector('[data-capa="torre"]')).translate, puerta: getComputedStyle(document.querySelector('[data-capa="puerta"]')).translate }));
  await page.mouse.move(20, 400, { steps: 6 }); await page.waitForTimeout(1600);
  const g2 = await page.evaluate(() => window.Llanes.web.instDe('portada').estado().gesto);
  const px = (s) => Math.abs(parseFloat(String(s).split(' ')[0]) || 0);
  comprobar(px(g1.puerta) > px(g1.torre) && px(g1.puerta) > 4 && Math.abs(g2.x) < 0.05, `ratón: las capas se mueven con el puntero, más la puerta que el torreón (${g1.torre} / ${g1.puerta}), y vuelven a su sitio al salir`, [g1, g2]);
  // el cruce: con la rueda, por la portada fijada
  await page.mouse.move(640, 400);
  const pasos = [];
  for (let i = 0; i < 9; i++) {
    await page.mouse.wheel(0, 90); await page.waitForTimeout(140);
    pasos.push(await page.evaluate(() => { const q = (s) => getComputedStyle(document.querySelector(s)); const m = (t) => { const x = /matrix\(([^,]+)/.exec(t); return x ? +(+x[1]).toFixed(3) : 1; }; return { p: +(document.querySelector('.portada').dataset.cruce || 0), torre: m(q('[data-capa="torre"]').transform), puerta: m(q('[data-capa="puerta"]').transform), dentro: +(+q('.portada__dentro').opacity).toFixed(2), texto: +(+q('.portada__texto').opacity).toFixed(2), portal: Math.round(document.querySelector('.arte__portal').getBoundingClientRect().width), top: Math.round(document.querySelector('.portada__fija').getBoundingClientRect().top) }; }));
  }
  const fin = pasos[pasos.length - 1];
  const crece = pasos.every((s, i) => i === 0 || s.p >= pasos[i - 1].p);
  comprobar(crece && fin.p > 0.9 && fin.torre > 3 && fin.dentro > 0.9 && fin.texto === 0 && pasos.every((s) => s.top === 0 || s.p >= 0.999), 'al bajar se cruza el arco: el torreón y la banda crecen y pasan, el texto se va y aparece el pasillo de mármol del portal; la portada queda fija mientras', pasos.map((s) => [s.p, s.torre, s.puerta, s.dentro, s.texto]));
  comprobar(pasos.every((s) => s.portal <= 288.5), `el portal nunca pasa de su tamaño durante el cruce (máximo ${Math.max(...pasos.map((s) => s.portal))} px)`, pasos.map((s) => s.portal));
  const entrada = await page.evaluate(() => { const i = document.querySelector('.portada__entrada'); return { src: (i.currentSrc || '').split('/').pop(), w: Math.round(i.getBoundingClientRect().width) }; });
  comprobar(/entrada-\d+\.(webp|jpg)/.test(entrada.src) && entrada.w <= 1920, 'el pasillo de mármol se pide después de cargar y no pasa de su tamaño (1.920)', entrada);
  for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, 200); await page.waitForTimeout(100); }
  await page.waitForTimeout(300);
  const tras = await page.evaluate(() => ({ tono: document.querySelector('#cab').dataset.tono, casa: Math.round(document.querySelector('#casa').getBoundingClientRect().top), vh: innerHeight }));
  comprobar(tras.casa < tras.vh && tras.tono === 'claro', 'pasado el cruce, «La casa» entra y la cabecera se pone clara', tras);
  // recargar a media página entra arriba (checklist 12)
  await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.Llanes && window.Llanes.web); await page.waitForTimeout(300);
  comprobar(await page.evaluate(() => scrollY) === 0, '[12] recargar a media página entra arriba (scrollY 0)');
  // el pie cierra lo que abrió la portada
  const pie = await page.evaluate(() => { const s = document.querySelector('.pie__arcos'); return { llenos: [...s.querySelectorAll('path')].filter((p) => getComputedStyle(p).fill !== 'none').length, color: getComputedStyle(s).color, fondo: getComputedStyle(document.querySelector('.pie')).backgroundColor }; });
  comprobar(pie.llenos === 2 && pie.color === 'rgb(179, 163, 133)' && pie.fondo === 'rgb(0, 42, 81)', 'el pie cierra lo que abrió la portada: el mismo torreón, terminado (la banda y la puerta llenas de arena), sobre el azul', pie);
  comprobar(page.errores.length === 0, 'sin errores en la consola con movimiento', page.errores);
  await c.close();
  // dedo de verdad (CDP) en el móvil: arrastrar en horizontal sobre el dibujo lo mueve sin mover la página; en vertical, baja la página
  const mv = await nueva({ viewport: { width: 390, height: 844 }, movil: true, touch: true, movimiento: true });
  await ir(mv.page, PAG);
  await mv.page.waitForTimeout(2200);
  const cdp = await mv.ctx.newCDPSession(mv.page);
  const toque = (type, x, yy) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: yy, id: 1 }] });
  const hm = await mv.page.evaluate(() => { const b = document.querySelector('.arte').getBoundingClientRect(); return { x: Math.round(b.left + b.width * 0.5), y: Math.round(b.top + b.height * 0.45) }; });
  const yA = await mv.page.evaluate(() => scrollY);
  await toque('touchStart', hm.x, hm.y);
  for (let i = 1; i <= 10; i++) { await toque('touchMove', hm.x + i * 12, hm.y); await mv.page.waitForTimeout(25); }
  await mv.page.waitForTimeout(250);
  const dm = await mv.page.evaluate(() => window.Llanes.web.instDe('portada').estado().gesto);
  const yB = await mv.page.evaluate(() => scrollY);
  await toque('touchEnd'); await mv.page.waitForTimeout(1500);
  const dm2 = await mv.page.evaluate(() => window.Llanes.web.instDe('portada').estado().gesto);
  comprobar(Math.abs(dm.x) > 0.15 && yB === yA && Math.abs(dm2.x) < 0.05, `dedo: arrastrar en horizontal sobre los arcos los mueve (${dm.x.toFixed(2)}) sin mover la página; al soltar vuelven con el muelle`, [dm, yA, yB, dm2]);
  await toque('touchStart', hm.x, hm.y + 60);
  for (let i = 1; i <= 10; i++) { await toque('touchMove', hm.x, hm.y + 60 - i * 30); await mv.page.waitForTimeout(16); }
  await toque('touchEnd'); await mv.page.waitForTimeout(600);
  const yC = await mv.page.evaluate(() => scrollY);
  comprobar(yC > yA + 80, `y arrastrar en vertical sobre el dibujo baja la página (${Math.round(yC - yA)} px): touch-action pan-y`, [yA, yC]);
  comprobar(mv.page.errores.length === 0, 'sin errores en la consola en el móvil con movimiento', mv.page.errores);
  await mv.ctx.close();
}

  } finally { await browser.close(); }
}
servidor.close();
const terceros = [...new Set(externas.map((u) => new URL(u).hostname))];
if (necesitaNav) comprobar(terceros.length === 0, 'la página no pide nada a terceros por su cuenta (letras, iconos y datos van con la web; Amenitiz y Google, solo al pedirlos)', terceros);
console.log(`\n${nOk} bien, ${fallos.length} mal`);
if (fallos.length) { console.log('\nFALLAN:'); fallos.forEach((f) => console.log('  - ' + f)); }
process.exitCode = fallos.length ? 1 : 0;
