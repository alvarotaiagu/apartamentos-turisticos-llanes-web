/* ------------------------------------------------------------------
   Apartamentos Turísticos Llanes · lugar.js · «Entre el mar y los Picos» (agente Lugar 3D)
   window.Llanes.lugar.montar(el, { movimiento, densidad, webgl }) → { destruir(), estado(), ver3d(), verPlano(), irA(fase) }

   Llanes en 3D, a escala real y sin exagerar: relieve MDT05/MDT25 y ortofoto PNOA del IGN (CC BY 4.0) en cinco mallas
   anidadas (el portal, la villa, la costa y el Cuera, los Picos, el resto) y los edificios de la villa con su altura
   del Catastro. Con el scroll la cámara sale del portal (Calle Mayor, 6; comprobado con el Catastro y la ortofoto),
   sube sobre el casco y el puerto mirando al mar, recorre la costa hacia poniente y gira al sur: la pared de la Sierra
   del Cuera detrás de la villa y, por encima, los Picos de Europa. Hitos con su cota y su distancia real al portal
   (data/lugar-vistas.json). Sol y luna de ahora (Llanes.ahora(), que admite ?fecha= y ?hora=): el relieve echa su
   sombra (calculada en el navegador, solo cuando cambia el sol) y los edificios junto al portal, la suya.
   - Three.js 0.160.0, copia propia en vendor/, pedido con import() solo cuando hace falta (en el móvil, nunca antes de
     pulsar el botón).
   - Calidad automática (baja el DPR y quita sombras si los fotogramas pasan de 30 ms) y versión ligera (?ligera:
     mallas y ortofotos con la mitad de detalle, sin sombras de los edificios y, si el navegador pinta sin tarjeta
     gráfica, el plan B).
   - Plan B en el mismo hueco (sin WebGL, movimiento reducido, densidad sobria, ahorro de datos, móvil antes del botón,
     navegador automatizado y mientras carga el 3D): el corte de norte a sur por el portal, del mar a los Picos.
   El HTML que trae `el` es el respaldo: se guarda y se repone al destruir.
   Parámetros: ?fps · ?sin-webgl · ?ligera · ?lugar=3d (fuerza el 3D en un navegador automatizado; solo pruebas).
   ------------------------------------------------------------------ */
(function () {
  'use strict';
  var A = (window.Llanes = window.Llanes || {});
  if (A.lugar && A.lugar.montar) return;

  var SCRIPT = (typeof document !== 'undefined' && document.currentScript && document.currentScript.src) || '';
  var RAIZ = SCRIPT ? new URL('../', SCRIPT).href : (typeof location !== 'undefined' ? new URL('./', location.href).href : './');
  var VER = SCRIPT.indexOf('?') > 0 ? SCRIPT.slice(SCRIPT.indexOf('?')) : '';       // la misma huella que le ponga versionar.mjs
  var BASE = RAIZ + 'img/lugar/';
  var CASA_URL = RAIZ + 'data/lugar-casa.json' + VER;
  var VISTAS_URL = RAIZ + 'data/lugar-vistas.json' + VER;
  var PERFIL_URL = RAIZ + 'data/lugar-perfil.json' + VER;
  var ESCENA_URL = RAIZ + 'data/lugar-escena.json' + VER;
  var THREE_URL = RAIZ + 'vendor/three-0.160.0.module.min.js';
  var RAD = Math.PI / 180;

  /* ============ utilidades ============ */
  var lim = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var suave = function (a, b, x) { var t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var hexA = function (c) { return [1, 3, 5].map(function (i) { return parseInt(c.slice(i, i + 2), 16); }); };
  var mezcla = function (a, b, t) { var x = hexA(a), y = hexA(b); return '#' + x.map(function (v, i) { return pad(Math.round(lim(lerp(v, y[i], t), 0, 255)).toString(16)); }).join(''); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var miles = function (n) { n = Math.round(n); return n >= 1000 ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : String(n); };
  // distancia en línea recta: «300 m», «7,5 km», «26 km»  → [cifra, unidad]
  function distP(km) {
    if (km < 1) return [String(Math.round(km * 100) * 10), 'm'];
    if (km < 20) { var t = (Math.round(km * 10) / 10).toFixed(1).replace('.', ','); return [t.replace(/,0$/, ''), 'km']; }
    return [String(Math.round(km)), 'km'];
  }
  var dist = function (km) { var d = distP(km); return d[0] + ' ' + d[1]; };
  var RUMBOS = ['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'];
  var rumbo = function (az) { return RUMBOS[Math.round((((az % 360) + 360) % 360) / 45) % 8]; };
  function ahora() { try { if (A.ahora) { var f = A.ahora(); if (f instanceof Date && !isNaN(f)) return f; } } catch (e) { /* sin ahora.js */ } return new Date(); }
  var fmtHora = null;
  function horaDe(f) {
    try { fmtHora = fmtHora || new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', hour12: false }); return fmtHora.format(f); }
    catch (e) { return pad(f.getHours()) + ':' + pad(f.getMinutes()); }
  }

  /* ============ el sol (NOAA / Meeus; el mismo cálculo que La Capitana, validado contra JPL Horizons) ============ */
  function sol(f, lat, lon) {
    var jd = f.valueOf() / 864e5 + 2440587.5, T = (jd - 2451545) / 36525;
    var L0 = (((280.46646 + T * (36000.76983 + T * 0.0003032)) % 360) + 360) % 360;
    var M = 357.52911 + T * (35999.05029 - 0.0001537 * T), Mr = M * RAD;
    var e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
    var C = Math.sin(Mr) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(2 * Mr) * (0.019993 - 0.000101 * T) + Math.sin(3 * Mr) * 0.000289;
    var om = (125.04 - 1934.136 * T) * RAD;
    var lam = (L0 + C - 0.00569 - 0.00478 * Math.sin(om)) * RAD;
    var eps = (23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(om)) * RAD;
    var dec = Math.asin(Math.sin(eps) * Math.sin(lam));
    var y = Math.tan(eps / 2); y *= y;
    var L0r = L0 * RAD;
    var eqT = 4 / RAD * (y * Math.sin(2 * L0r) - 2 * e * Math.sin(Mr) + 4 * e * y * Math.sin(Mr) * Math.cos(2 * L0r) - 0.5 * y * y * Math.sin(4 * L0r) - 1.25 * e * e * Math.sin(2 * Mr));
    var minUTC = (((f.valueOf() % 864e5) + 864e5) % 864e5) / 6e4;
    var tst = (((minUTC + eqT + 4 * lon) % 1440) + 1440) % 1440;
    var ha = (tst / 4 - 180) * RAD, la = lat * RAD;
    var cosZ = lim(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha), -1, 1);
    var geo = 90 - Math.acos(cosZ) / RAD;
    var az = (Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(la) - Math.tan(dec) * Math.cos(la)) / RAD + 180 + 360) % 360;
    var refr = geo > -1 ? 1.02 / Math.tan((geo + 10.3 / (geo + 5.11)) * RAD) / 60 : 0;
    return { azimut: az, altura: geo + refr, alturaGeometrica: geo };
  }

  /* ============ la luna (fórmulas de SunCalc, V. Agafonkin) ============ */
  var J1970 = 2440588, J2000 = 2451545, OBL = RAD * 23.4397;
  var diasJ = function (f) { return f.valueOf() / 864e5 - 0.5 + J1970 - J2000; };
  var ascRec = function (l, b) { return Math.atan2(Math.sin(l) * Math.cos(OBL) - Math.tan(b) * Math.sin(OBL), Math.cos(l)); };
  var declin = function (l, b) { return Math.asin(Math.sin(b) * Math.cos(OBL) + Math.cos(b) * Math.sin(OBL) * Math.sin(l)); };
  function luna(f, lat, lon) {
    var d = diasJ(f), phi = RAD * lat;
    var L = RAD * (218.316 + 13.176396 * d), M = RAD * (134.963 + 13.064993 * d), F = RAD * (93.272 + 13.22935 * d);
    var l = L + RAD * 6.289 * Math.sin(M), b = RAD * 5.128 * Math.sin(F), dist_ = 385001 - 20905 * Math.cos(M);
    var ra = ascRec(l, b), dec = declin(l, b);
    var Ms = RAD * (357.5291 + 0.98560028 * d), Ls = Ms + RAD * (1.9148 * Math.sin(Ms) + 0.02 * Math.sin(2 * Ms) + 0.0003 * Math.sin(3 * Ms)) + RAD * 102.9372 + Math.PI;
    var sra = ascRec(Ls, 0), sdec = declin(Ls, 0);
    var H = RAD * (280.16 + 360.9856235 * d) + RAD * lon - ra;
    var alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H)) / RAD;
    var az = (Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)) / RAD + 180 + 360) % 360;
    var fi = Math.acos(Math.sin(sdec) * Math.sin(dec) + Math.cos(sdec) * Math.cos(dec) * Math.cos(sra - ra));
    var inc = Math.atan2(149598000 * Math.sin(fi), dist_ - 149598000 * Math.cos(fi));
    var ang = Math.atan2(Math.cos(sdec) * Math.sin(sra - ra), Math.sin(sdec) * Math.cos(dec) - Math.cos(sdec) * Math.sin(dec) * Math.cos(sra - ra));
    return { alt: alt, az: az, luz: (1 + Math.cos(inc)) / 2, fase: 0.5 + 0.5 * inc * (ang < 0 ? -1 : 1) / Math.PI };
  }

  /* ============ el cielo según la altura del sol ============ */
  var CIELO = [            // [altura del sol, cenit, horizonte]
    [-18, '#04060d', '#0a0f1e'],
    [-10, '#0a1230', '#22284a'],
    [-4, '#22305c', '#8a5c6c'],
    [0, '#3c5893', '#ee9e7a'],
    [5, '#5a80bd', '#f4c7a0'],
    [15, '#6c96ce', '#dce5ec'],
    [40, '#4c82c4', '#cfdeea'],
  ];
  function cieloPara(alt) {
    if (alt <= CIELO[0][0]) return { cz: CIELO[0][1], ch: CIELO[0][2] };
    for (var i = 1; i < CIELO.length; i++) {
      if (alt <= CIELO[i][0]) { var a = CIELO[i - 1], b = CIELO[i], t = (alt - a[0]) / (b[0] - a[0]); return { cz: mezcla(a[1], b[1], t), ch: mezcla(a[2], b[2], t) }; }
    }
    var u = CIELO[CIELO.length - 1]; return { cz: u[1], ch: u[2] };
  }
  function fraseCielo(f, lat, lon, fijada) {
    var s = sol(f, lat, lon), h = horaDe(f), ini = fijada ? 'A las ' + h : 'Ahora, ' + h;
    if (s.altura > 0.5) return ini + ': el sol está al ' + rumbo(s.azimut) + ', a ' + Math.round(s.altura) + '° sobre el horizonte.';
    if (s.altura > -6) return ini + ': el sol está justo bajo el horizonte, al ' + rumbo(s.azimut) + '.';
    var l = luna(f, lat, lon);
    return ini + ': es de noche en Llanes' + (l.alt > 0 && l.luz > 0.05 ? '; la luna está al ' + rumbo(l.az) + ', a ' + Math.round(l.alt) + '°.' : '.');
  }

  /* ============ interpolación monótona (Hermite, Fritsch-Butland), como en scripts/lugar-datos.py ============ */
  function monotona(ps, vs) {
    var n = ps.length, d = [], m = [], i;
    for (i = 0; i < n - 1; i++) d[i] = (vs[i + 1] - vs[i]) / (ps[i + 1] - ps[i]);
    m[0] = 0; m[n - 1] = 0;
    for (i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) { m[i] = 0; continue; }
      var h0 = ps[i] - ps[i - 1], h1 = ps[i + 1] - ps[i];
      m[i] = 3 * (h0 + h1) / ((2 * h1 + h0) / d[i - 1] + (h1 + 2 * h0) / d[i]);
    }
    var k = 0;
    return function (p) {
      if (p <= ps[0]) return vs[0];
      if (p >= ps[n - 1]) return vs[n - 1];
      if (p < ps[k]) k = 0;
      while (k < n - 2 && p > ps[k + 1]) k++;
      var h = ps[k + 1] - ps[k], t = (p - ps[k]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * vs[k] + (t3 - 2 * t2 + t) * h * m[k] + (-2 * t3 + 3 * t2) * vs[k + 1] + (t3 - t2) * h * m[k + 1];
    };
  }
  function camino(vuelo) {
    var ps = vuelo.map(function (r) { return r.p; });
    var f = [0, 1, 2].map(function (k) { return monotona(ps, vuelo.map(function (r) { return r.pos[k]; })); });
    var g = [0, 1, 2].map(function (k) { return monotona(ps, vuelo.map(function (r) { return r.mira[k]; })); });
    return function (p) { return { pos: [f[0](p), f[1](p), f[2](p)], mira: [g[0](p), g[1](p), g[2](p)] }; };
  }

  /* ============ los textos: fases del vuelo, cifras y rótulos (todo sale de data/lugar-vistas.json) ============ */
  function hitoDe(v, nombre) { for (var i = 0; i < v.hitos.length; i++) if (v.hitos[i].nombre === nombre) return v.hitos[i]; return null; }
  function cotaTxt(h) { return miles(h.cota) + ' m'; }
  // las cinco fases: la cifra grande es la distancia en línea recta del portal a lo que se mira
  function fasesDe(v, casa) {
    var H = function (n) { var h = hitoDe(v, n) || { nombre: n, km_linea_recta: 0, cota: 0 }; return { nombre: h.nombre, cota: h.cota, km: h.km != null ? h.km : h.km_linea_recta }; };
    var pu = H('El puerto'), sa = H('Playa del Sablón'), sp = H('Paseo de San Pedro'), to = H('Playa de Toró');
    var po = H('Poo'), ce = H('Celorio'), gu = H('Playa de Gulpiyuri'), bu = H('Bufones de Pría');
    var tu = H('Pico Turbina'), cr = H('Torre Cerredo'), ur = H('Picu Urriellu (Naranjo de Bulnes)');
    return [
      { clave: 'portal', nombre: 'El portal', cifra: ['0', 'm'], titulo: 'Calle Mayor, 6',
        sub: 'El portal de piedra, a ' + casa.cota + ' m sobre el mar, en el casco antiguo. Las distancias que siguen, en línea recta desde aquí.' },
      { clave: 'puerto', nombre: 'El puerto', cifra: distP(pu.km), titulo: 'El puerto y el mar',
        sub: 'El puerto a ' + dist(pu.km) + ' · la playa del Sablón a ' + dist(sa.km) + ' · el Paseo de San Pedro a ' + dist(sp.km) + ' · Toró a ' + dist(to.km) + '.' },
      { clave: 'costa', nombre: 'La costa', cifra: distP(gu.km), titulo: 'La costa hacia poniente',
        sub: 'Poo a ' + dist(po.km) + ' · Celorio a ' + dist(ce.km) + ' · la playa de Gulpiyuri a ' + dist(gu.km) + ' · los Bufones de Pría a ' + dist(bu.km) + '.' },
      { clave: 'cuera', nombre: 'El Cuera', cifra: distP(tu.km), titulo: 'La Sierra del Cuera',
        sub: 'La pared que cierra la villa por el sur: el Pico Turbina, ' + cotaTxt(tu) + ', a ' + dist(tu.km) + '.' },
      { clave: 'picos', nombre: 'Los Picos', cifra: distP(cr.km), titulo: 'Los Picos de Europa',
        sub: 'Torre Cerredo, ' + cotaTxt(cr) + ', a ' + dist(cr.km) + ' · el Naranjo de Bulnes, ' + cotaTxt(ur) + ', a ' + dist(ur.km) + '. Y el mar, a ' + dist(sa.km) + ' del mismo portal.' },
    ];
  }
  function faseEn(fases, p) { var i = 0; for (var k = 0; k < fases.length; k++) if (p >= fases[k].p - 1e-9) i = k; return i; }
  // qué hitos se rotulan en cada fase, y en qué orden (el primero, el más importante)
  function rotulosDe(clave, hitos) {
    var sel = hitos.filter(function (h) {
      if (clave === 'puerto') return (h.tipo === 'costa' || h.tipo === 'playa') && h.km < 1.5;
      if (clave === 'costa') return (h.tipo !== 'cumbre' && h.rumbo > 240 && h.rumbo < 300 && h.km >= 1.5) || h.nombre === 'Paseo de San Pedro';
      if (clave === 'cuera') return h.sierra === 'Sierra del Cuera' || h.sierra === 'delante del Cuera' || (h.tipo === 'pueblo' && h.km < 4.5 && h.rumbo > 150 && h.rumbo < 270);
      if (clave === 'picos') return h.tipo === 'cumbre';
      return false;
    });
    // primero, lo que nombra el texto de la fase (en los Picos, el Naranjo de Bulnes, el que se reconoce, y los techos
    // de cada macizo; el Cuera, detrás)
    var PRIMERO = {
      puerto: ['El puerto', 'Playa del Sablón', 'Paseo de San Pedro', 'Playa de Toró'],
      costa: ['Playa de Gulpiyuri', 'Bufones de Pría', 'Poo', 'Celorio'],
      cuera: ['Pico Turbina'],
      picos: ['Picu Urriellu (Naranjo de Bulnes)', 'Torre Cerredo', 'Peña Santa de Castilla', 'Morra de Lechugales', 'Peña Vieja'],
    }[clave] || [];
    var peso = function (h) { var i = PRIMERO.indexOf(h.nombre); return i >= 0 ? 10 - i : clave === 'picos' && h.sierra !== 'Picos de Europa' ? -10 : 0; };
    var porCota = clave === 'cuera' || clave === 'picos';
    return sel.sort(function (a, b) { return (peso(b) - peso(a)) || (porCota ? b.cota - a.cota : a.km - b.km); });
  }
  function subRotulo(h) { return h.tipo === 'cumbre' ? cotaTxt(h) + ' · ' + dist(h.km) : dist(h.km); }

  /* ============ alturas: PNG RGB → metros ============ */
  function cargarAlturas(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error('alturas ' + r.status); return r.blob(); })
      .then(function (b) {
        var op = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' };
        return (window.createImageBitmap ? createImageBitmap(b, op).catch(function () { return createImageBitmap(b); }) : Promise.reject(new Error('sin createImageBitmap')));
      })
      .then(function (bmp) {
        var c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
        var g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0);
        var d = g.getImageData(0, 0, c.width, c.height).data, n = c.width * c.height, out = new Float32Array(n);
        for (var i = 0; i < n; i++) out[i] = (d[i * 4] * 256 + d[i * 4 + 1]) / 10 - 100;
        if (bmp.close) bmp.close();
        return { w: c.width, h: c.height, data: out };
      });
  }
  function muestreador(r) {
    var sx = (r.w - 1) / (r.x1 - r.x0), sz = (r.h - 1) / (r.z1 - r.z0), w = r.w, h = r.h, a = r.data;
    return function (x, z) {
      var fx = lim((x - r.x0) * sx, 0, w - 1.0001), fz = lim((z - r.z0) * sz, 0, h - 1.0001);
      var i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * w + i;
      return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + w] * (1 - u) + a[k + w + 1] * u) * v;
    };
  }

  /* ============ la sombra del relieve (en el navegador, sin GPU) ============ */
  // Para cada celda de una rejilla W × H sobre `caja`, ¿le da el sol? Marcha hacia el sol por el relieve y compara la
  // pendiente máxima con la altura del sol, con la penumbra del disco. Escribe 0..255 en RGB de `out` (RGBA).
  // Llega hasta 30 km (el Cuera, a 7–9 km de la villa, puede echarle sombra con el sol bajo).
  function sombraRelieve(hFn, caja, W, H, az, alt, out, j0, j1, hMax) {
    var dx = Math.sin(az * RAD), dz = -Math.cos(az * RAD), tanS = Math.tan(alt * RAD);
    var pw = (caja.x1 - caja.x0) / W, ph = (caja.z1 - caja.z0) / H, wd = 0.0047 * (1 + tanS * tanS);
    for (var j = j0; j < j1; j++) {
      for (var i = 0; i < W; i++) {
        var luz = 0;
        if (alt > -1) {
          var x = caja.x0 + (i + 0.5) * pw, z = caja.z0 + (j + 0.5) * ph, y = Math.max(hFn(x, z), 0) + 2, t = 12, maxT = -10;
          while (t < 30000) {
            var a = (hFn(x + dx * t, z + dz * t) - y) / t;
            if (a > maxT) { maxT = a; if (maxT > tanS + wd) break; }
            if (y + (tanS + wd) * t > hMax) break;
            t += Math.min(t * 0.1 + 6, 400);
          }
          luz = suave(-wd, wd, tanS - maxT);
        }
        var k = (j * W + i) * 4, v = Math.round(luz * 255);
        out[k] = v; out[k + 1] = v; out[k + 2] = v; out[k + 3] = 255;
      }
    }
  }

  /* ============ texturas dibujadas (ligeras) ============ */
  function azar(semilla) { var s = semilla >>> 0 || 1; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function lienzo(lado, pintar, alto) { var c = document.createElement('canvas'); c.width = lado; c.height = alto || lado; pintar(c.getContext('2d'), lado, alto || lado); return c; }
  // las fachadas de la villa: un módulo de 3,3 m × 3 m con su ventana (el color lo pone cada edificio)
  function texFachada(semilla) {
    return lienzo(128, function (g, L) {
      var r = azar(semilla), im, d, i;
      g.fillStyle = '#f4f2ee'; g.fillRect(0, 0, L, L);
      im = g.getImageData(0, 0, L, L); d = im.data;
      for (i = 0; i < d.length; i += 4) { var n = (r() - 0.5) * 8; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
      g.putImageData(im, 0, 0);
      g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(36, 30, 56, 64);
      g.fillStyle = '#3d4650'; g.fillRect(40, 34, 48, 58);
      g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(40, 34, 48, 6);
      g.fillStyle = '#e9e5de'; g.fillRect(62, 34, 4, 58);
      g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(0, 124, L, 4);
    });
  }

  /* ============ el corte de norte a sur (plan B), en SVG ============ */
  // x: km desde el portal a lo largo de la línea (el mar a la izquierda); y: metros, con la altura ×3.
  var KM = 40, EXAG = 3;
  function svgCorte(pf, casa, conTextos) {
    var s0 = pf.s0, n = pf.h.length, s1 = s0 + (n - 1) * pf.paso_m / 1000, BASEY = 360;
    var X = function (s) { return ((s - s0) * KM).toFixed(1); }, Y = function (h) { return (BASEY - h / 1000 * KM * EXAG).toFixed(1); };
    var W = (s1 - s0) * KM, i, d = 'M' + X(s0) + ' ' + (BASEY + 40), mar = '';
    for (i = 0; i < n; i++) d += 'L' + X(s0 + i * pf.paso_m / 1000) + ' ' + Y(pf.h[i]);
    d += 'L' + X(s1) + ' ' + (BASEY + 40) + 'Z';
    var finMar = 0; while (finMar < n && pf.h[finMar] <= 0.5) finMar++;
    mar = '<rect class="lugar__co-mar" x="' + X(s0) + '" y="' + BASEY + '" width="' + (finMar * pf.paso_m / 1000 * KM).toFixed(1) + '" height="40"/>';
    var out = '<svg class="lugar__svg" viewBox="0 0 ' + W.toFixed(0) + ' 440" role="img" aria-label="Corte del terreno de norte a sur por el portal de la Calle Mayor: el mar a la izquierda, Llanes, la Sierra del Cuera a 7 kilómetros y los Picos de Europa a 25, con la altura multiplicada por tres">' +
      mar + '<path class="lugar__co-tierra" d="' + d + '"/>';
    // rejilla de kilómetros (marcas cada 5 km; no es una regla: solo para leer el corte)
    for (var k = 0; k <= s1; k += 5) out += '<g class="lugar__co-km"><path d="M' + X(k) + ' ' + (BASEY + 6) + 'v10"/>' + (conTextos ? '<text x="' + X(k) + '" y="' + (BASEY + 34) + '" text-anchor="middle">' + (k ? k + ' km' : '0') + '</text>' : '') + '</g>';
    // las cumbres: en su distancia sobre la línea y su cota; las que quedan a más de 1,5 km de la línea, huecas
    var cumbres = pf.hitos.filter(function (h) { return h.tipo === 'cumbre'; });
    var conNombre = { 'Pico Turbina': 1, 'Picu Urriellu (Naranjo de Bulnes)': 1, 'Torre Cerredo': 1, 'Peña Santa de Castilla': 1, 'Pico Castiellu': 1, 'Morra de Lechugales': 1 };
    cumbres.forEach(function (h) {
      var x = X(h.s), y = Y(h.cota), lejos = Math.abs(h.aLado) > 1.5;
      out += '<g class="lugar__co-pico' + (lejos ? ' es-lejos' : '') + '" data-n="' + esc(h.nombre) + '"><path d="M' + x + ' ' + (+y - 11).toFixed(1) + 'l7 11h-14z"/>';
      if (conTextos && conNombre[h.nombre]) {
        var izq = h.nombre === 'Torre Cerredo' || h.nombre === 'Peña Santa de Castilla', alto = h.nombre === 'Torre Cerredo' ? 58 : h.nombre === 'Peña Santa de Castilla' ? 26 : h.nombre === 'Morra de Lechugales' ? 30 : 22;
        var nom = h.nombre.replace(' (Naranjo de Bulnes)', '');
        out += '<path class="lugar__co-guia" d="M' + x + ' ' + (+y - 13).toFixed(1) + 'v' + (-alto + 18) + '"/>' +
          '<text x="' + x + '" y="' + (+y - alto).toFixed(1) + '" text-anchor="' + (izq ? 'end' : h.nombre === 'Pico Castiellu' ? 'middle' : 'start') + '">' + esc(nom) + ' <tspan>' + miles(h.cota) + ' m</tspan></text>';
      }
      out += '</g>';
    });
    // el portal
    var yP = Y(casa.cota);
    out += '<g class="lugar__co-portal"><path d="M' + X(0) + ' ' + yP + 'v-46"/><circle cx="' + X(0) + '" cy="' + (+yP - 50).toFixed(1) + '" r="7"/>' +
      (conTextos ? '<text x="' + (+X(0) + 14).toFixed(1) + '" y="' + (+yP - 44).toFixed(1) + '">Calle Mayor, 6</text>' : '') + '</g>';
    if (conTextos) {
      out += '<text class="lugar__co-rotulo" x="' + X(-1.5) + '" y="' + (BASEY - 16) + '" text-anchor="middle">el mar</text>' +
        '<text class="lugar__co-rotulo" x="' + X(8.2) + '" y="' + (BASEY - 168) + '" text-anchor="middle">Sierra del Cuera</text>' +
        '<text class="lugar__co-rotulo" x="' + X(26.5) + '" y="' + (BASEY - 342) + '" text-anchor="middle">Picos de Europa</text>' +
        '<text class="lugar__co-nota" x="' + (W - 8).toFixed(0) + '" y="' + (BASEY + 34) + '" text-anchor="end">altura ×' + EXAG + '</text>';
    }
    return out + '</svg>';
  }

  /* ============ módulo ============ */
  function montar(el, opciones) {
    opciones = opciones || {};
    var q = new URLSearchParams(location.search);
    var reduce = opciones.movimiento === false || matchMedia('(prefers-reduced-motion: reduce)').matches;
    var sobria = opciones.densidad === 'sobria';
    var movil = matchMedia('(max-width: 820px)').matches || matchMedia('(pointer: coarse)').matches;
    var ahorro = !!(navigator.connection && navigator.connection.saveData);
    var ligera = q.has('ligera');
    var forzar3d = q.get('lugar') === '3d';                                       // solo para pruebas
    var automatizado = !!navigator.webdriver && !forzar3d;                         // Playwright: nunca pinta el 3D
    var sinWebgl = opciones.webgl === false || q.has('sin-webgl') || automatizado, sinTarjeta = false;
    if (!sinWebgl && !sobria && !reduce && !forzar3d) {
      try {
        var cv0 = document.createElement('canvas'), gl0 = cv0.getContext('webgl2');
        sinWebgl = !gl0;
        if (gl0 && ligera) {                     // ?ligera: sin tarjeta gráfica (el navegador pinta con la CPU), plan B
          var ext = gl0.getExtension('WEBGL_debug_renderer_info');
          sinTarjeta = /swiftshader|llvmpipe|software|basic render/i.test(String(gl0.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl0.RENDERER)));
        }
        if (gl0 && gl0.getExtension('WEBGL_lose_context')) gl0.getExtension('WEBGL_lose_context').loseContext();
      } catch (e) { sinWebgl = true; }
    }
    var puede3d = !sinWebgl && !sobria && !reduce && !sinTarjeta;
    var auto3d = puede3d && !movil && !ahorro;
    var fijada = q.has('hora') || q.has('fecha');
    var respaldo = el.innerHTML;
    var estado = { modo: 'plano', destruido: false, error3d: null, cargado: false, p: 0, pVis: 0, fase: 0, calidad: ligera ? 1 : 0 };
    var escuchas = [];
    var escucha = function (o, ev, fn, op) { o.addEventListener(ev, fn, op); escuchas.push(function () { o.removeEventListener(ev, fn, op); }); };
    var t3 = null, meta = null, casaJ = null, vistas = null, perfil = null, fases = null, cargando = null, intervalo = 0, faseAct = -1;
    var LAT = 43.420481, LON = -4.754594;

    /* ---------- DOM ---------- */
    el.classList.add('lugar-mod');
    el.innerHTML =
      '<div class="lugar__pista">' +
        '<div class="lugar__escenario">' +
          '<p class="lugar__sr" data-l="resumen"></p>' +
          '<p class="lugar__botones"><button type="button" class="lugar__btn lugar__btn--suave" data-l="saltar">Saltar el vuelo</button>' +
          '<button type="button" class="lugar__btn lugar__btn--suave" data-l="aplano">Ver el corte</button></p>' +
          '<div class="lugar__espera" data-l="espera"><div class="lugar__espera-corte" data-l="esperaCorte"></div><p class="lugar__aviso" data-l="aviso" role="status"></p></div>' +
          '<div class="lugar__rotulos" aria-hidden="true"></div>' +
          '<div class="lugar__hud" aria-hidden="true">' +
            '<p class="lugar__cifra"><b class="lugar__cifra-n" data-l="cifra">0</b><span class="lugar__cifra-u" data-l="unidad">m</span><span class="lugar__cifra-de">del portal, en línea recta</span></p>' +
            '<p class="lugar__fase"><b data-l="titulo"></b><span data-l="sub"></span></p>' +
          '</div>' +
          '<p class="lugar__cielo" data-l="cielo3d"></p>' +
          '<ol class="lugar__fases" data-l="fases"></ol>' +
          '<p class="lugar__creditos">Relieve y ortofoto: IGN (CC BY 4.0) · Edificios: Catastro · Nombres: OpenStreetMap (ODbL)</p>' +
        '</div>' +
      '</div>' +
      '<div class="lugar__planob">' +
        '<div class="lugar__cifras" data-l="cifras"></div>' +
        '<figure class="lugar__corte"><div class="lugar__corte-marco" data-l="corte"></div>' +
          '<figcaption><span data-l="lectura" aria-live="polite"></span> <span data-l="cortePie"></span></figcaption></figure>' +
        '<div class="lugar__grupos" data-l="grupos"></div>' +
        '<p class="lugar__nota" data-l="nota"></p>' +
        '<p class="lugar__cielo" data-l="cielo2d"></p>' +
        '<p class="lugar__acciones"><button type="button" class="lugar__btn" data-l="a3d" hidden>Ver el vuelo en 3D · descarga 1,4 MB</button></p>' +
      '</div>' +
      '<p class="lugar__fuente">Relieve MDT05 y MDT25 y ortofoto PNOA © Instituto Geográfico Nacional (CC BY 4.0), a escala real y sin exagerar (salvo en el corte, con la altura ×3). Edificios y su número de plantas © Dirección General del Catastro. Nombres y posición de cumbres, playas y pueblos © colaboradores de OpenStreetMap (ODbL); cotas del MDT05 del IGN y de OpenStreetMap; distancias en línea recta desde el portal. El sol y la luna se calculan en tu navegador para Llanes.</p>';
    var $ = function (k, raiz) { return (raiz || el).querySelector('[data-l="' + k + '"]'); };
    var pista = el.querySelector('.lugar__pista'), escenario = el.querySelector('.lugar__escenario');
    var capaRot = el.querySelector('.lugar__rotulos');
    var aviso = $('aviso');
    var avisar = function (t) { aviso.textContent = t || ''; };

    function ponModo(m) {
      estado.modo = m;
      el.dataset.modo = m;
      $('a3d').hidden = !(puede3d && m === 'plano' && !estado.error3d);
      if (t3) t3.activo(m === '3d');
    }

    /* ---------- el cielo de ahora (texto) ---------- */
    function ponCielo() {
      var f = ahora(), t = fraseCielo(f, LAT, LON, fijada);
      $('cielo3d').textContent = t; $('cielo2d').textContent = t + ' En el 3D, la luz y las sombras del relieve son las de este momento.';
      if (t3) t3.luces(f);
    }

    /* ---------- el HUD: la fase en la que se está ---------- */
    function ponFase(i) {
      if (!fases || i === faseAct) return;
      faseAct = i; estado.fase = i;
      var f = fases[i];
      $('cifra').textContent = f.cifra[0]; $('unidad').textContent = f.cifra[1];
      $('titulo').textContent = f.titulo; $('sub').textContent = f.sub;
      [].forEach.call($('fases').children, function (li, k) { li.classList.toggle('es-actual', k === i); li.classList.toggle('es-pasado', k < i); });
    }
    function irA(i) {
      if (!fases) return;
      i = lim(i | 0, 0, fases.length - 1);
      if (estado.modo !== '3d' || !meta) { marcaGrupo(fases[i].clave); return; }
      var p = i === 0 ? 0 : i === fases.length - 1 ? 1 : fases[i].p + 0.04;
      var r = pista.getBoundingClientRect(), largo = pista.offsetHeight - escenario.offsetHeight;
      window.scrollTo({ top: r.top + window.scrollY + p * largo, behavior: reduce ? 'auto' : 'smooth' });
    }
    function montarFases() {
      $('fases').innerHTML = fases.map(function (f, i) {
        return '<li><button type="button" data-i="' + i + '"><span class="lugar__sr">Ir a </span>' + esc(f.nombre) + '</button></li>';
      }).join('');
      escucha($('fases'), 'click', function (e) { var b = e.target.closest('button[data-i]'); if (b) irA(+b.dataset.i); });
    }

    /* ---------- plan B: el corte, las cifras y los hitos por grupos ---------- */
    var GRUPOS = [
      { clave: 'mar', titulo: 'El mar y la costa', tipos: ['costa', 'playa'] },
      { clave: 'pueblos', titulo: 'Pueblos', tipos: ['pueblo'] },
      { clave: 'cuera', titulo: 'Sierra del Cuera', tipos: ['cumbre'], sierra: ['Sierra del Cuera', 'delante del Cuera'] },
      { clave: 'picos', titulo: 'Picos de Europa', tipos: ['cumbre'], sierra: ['Picos de Europa'] },
    ];
    var FASE_GRUPO = { portal: 'mar', puerto: 'mar', costa: 'mar', cuera: 'cuera', picos: 'picos' };
    function marcaGrupo(claveFase) {
      var g = FASE_GRUPO[claveFase] || 'mar', caja = el.querySelector('.lugar__grupo--' + g);
      if (caja) { caja.scrollIntoView({ block: 'nearest', behavior: 'auto' }); var b = caja.querySelector('button'); if (b) b.focus({ preventScroll: true }); }
    }
    function montarPlano() {
      var H = function (n) { return hitoDe(vistas, n) || { km: 0, cota: 0 }; };
      var sa = H('Playa del Sablón'), tu = H('Pico Turbina'), cr = H('Torre Cerredo'), gu = H('Playa de Gulpiyuri');
      var c = function (km) { return distP(km); };
      $('cifras').innerHTML =
        '<p class="es-grande"><b>' + c(sa.km)[0] + '<i>' + c(sa.km)[1] + '</i></b><span>al mar: la playa del Sablón</span></p>' +
        '<p><b>' + c(gu.km)[0] + '<i>' + c(gu.km)[1] + '</i></b><span>a Gulpiyuri, la playa de interior</span></p>' +
        '<p><b>' + c(tu.km)[0] + '<i>' + c(tu.km)[1] + '</i></b><span>a la Sierra del Cuera: Pico Turbina, ' + miles(tu.cota) + ' m</span></p>' +
        '<p><b>' + c(cr.km)[0] + '<i>' + c(cr.km)[1] + '</i></b><span>a Torre Cerredo, ' + miles(cr.cota) + ' m, lo más alto de los Picos</span></p>';
      $('corte').innerHTML = svgCorte(perfil, casaJ, true);
      $('cortePie').textContent = 'Corte del terreno de norte a sur por el portal, hacia el Naranjo de Bulnes (rumbo ' + perfil.rumbo + '°), con la altura multiplicada por tres. Los triángulos huecos son cumbres que quedan a un lado de la línea.';
      $('grupos').innerHTML = GRUPOS.map(function (g) {
        var hs = vistas.hitos.filter(function (h) { return g.tipos.indexOf(h.tipo) >= 0 && (!g.sierra || g.sierra.indexOf(h.sierra) >= 0); })
          .sort(function (a, b) { return a.km - b.km; });
        return '<section class="lugar__grupo lugar__grupo--' + g.clave + '"><h3>' + esc(g.titulo) + '</h3><ol>' + hs.map(function (h) {
          return '<li><button type="button" data-n="' + esc(h.nombre) + '"><b>' + esc(h.nombre) + '</b><span>' + dist(h.km) + (h.tipo === 'cumbre' ? ' · ' + miles(h.cota) + ' m' : '') + '</span></button></li>';
        }).join('') + '</ol></section>';
      }).join('');
      var lectura = $('lectura');
      function leer(nombre) {
        var h = hitoDe(vistas, nombre); if (!h) return;
        var t = h.nombre + ': ' + dist(h.km) + ' al ' + rumbo(h.rumbo) + ' del portal' + (h.tipo === 'cumbre' ? ', ' + miles(h.cota) + ' m' : '') + '.';
        if (h.visible) t += h.visible.aire ? (h.visible.calle ? ' El relieve no lo tapa ni desde la calle.' : ' Se ve desde el aire, sobre el mar; desde la calle, no.') : ' Ni desde el aire se ve: lo tapa el relieve.';
        lectura.textContent = t;
        [].forEach.call(el.querySelectorAll('.lugar__co-pico'), function (g) { g.classList.toggle('es-actual', g.getAttribute('data-n') === nombre); });
        [].forEach.call(el.querySelectorAll('.lugar__grupos button'), function (b) { b.classList.toggle('es-actual', b.getAttribute('data-n') === nombre); });
      }
      escucha($('grupos'), 'click', function (e) { var b = e.target.closest('button[data-n]'); if (b) leer(b.getAttribute('data-n')); });
      escucha($('corte'), 'click', function (e) { var g = e.target.closest('.lugar__co-pico'); if (g) leer(g.getAttribute('data-n')); });
      lectura.textContent = 'Del portal, a ' + casaJ.cota + ' m sobre el mar, al mar hay ' + dist(sa.km) + '; a lo más alto de los Picos, ' + dist(cr.km) + '.';
      var tapados = vistas.hitos.filter(function (h) { return h.sierra === 'Picos de Europa' && h.visible && h.visible.aire && !h.visible.calle; }).length;
      $('nota').textContent = 'Desde la calle, la Sierra del Cuera tapa los Picos. A ' + vistas.vista_aire.alto + ' m sobre el mar, ' + dist(vistas.vista_aire.norte / 1000) +
        ' al norte del portal, asoman por encima: ' + tapados + ' de las cumbres de esta lista. El vuelo en 3D acaba ahí.';
    }

    /* ---------- datos (el plan B solo necesita la casa, los hitos y el corte) ---------- */
    var leer = function (u, n) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(n + ' ' + r.status); return r.json(); }); };
    var pDatos = Promise.all([leer(CASA_URL, 'lugar-casa.json'), leer(VISTAS_URL, 'lugar-vistas.json'), leer(PERFIL_URL, 'lugar-perfil.json')]).then(function (r) {
      casaJ = r[0]; vistas = r[1]; perfil = r[2];
      vistas.hitos.forEach(function (h) { h.km = h.km_linea_recta; });
      LAT = casaJ.lat; LON = casaJ.lon;
      if (estado.destruido) return r;
      fases = fasesDe(vistas, casaJ);
      $('resumen').textContent = 'Vuelo en 3D sobre el relieve y la ortofoto reales de Llanes. Sale del portal de la Calle Mayor, 6, sube sobre el casco y el puerto mirando al mar, recorre la costa hacia poniente y gira al sur: la Sierra del Cuera, a ' +
        dist(hitoDe(vistas, 'Pico Turbina').km) + ', y por encima los Picos de Europa, a ' + dist(hitoDe(vistas, 'Torre Cerredo').km) + '. Avanza al bajar por la página; con «Saltar el vuelo» se pasa de largo.';
      montarPlano(); montarFases();
      $('esperaCorte').innerHTML = svgCorte(perfil, casaJ, false);
      ponFase(0); ponCielo();
      return r;
    });
    pDatos.catch(function (e) { console.warn('Lugar: sin datos', e); if (!estado.destruido) { el.classList.remove('lugar-mod'); el.innerHTML = respaldo; estado.destruido = true; } });

    /* ---------- el 3D ---------- */
    function cargar3d() {
      if (t3) return Promise.resolve(t3);
      if (cargando) return cargando;
      avisar('Cargando el relieve de Llanes, el Cuera y los Picos…');
      var hiDef = !movil && !ahorro && !ligera, cal = hiDef ? 'alta' : 'baja';
      cargando = pDatos.then(function () { return leer(ESCENA_URL, 'lugar-escena.json'); }).then(function (m) {
        meta = m;
        var nombres = Object.keys(m.rasters);
        return Promise.all([import(THREE_URL)].concat(nombres.map(function (n) { return cargarAlturas(BASE + m.rasters[n][cal].archivo + VER); }))).then(function (r) {
          if (estado.destruido) return null;
          var RR = {};
          nombres.forEach(function (n, i) { var src = m.rasters[n], b = r[i + 1]; RR[n] = { nombre: n, x0: src.x0, x1: src.x1, z0: src.z0, z1: src.z1, dentroDe: src.dentroDe, paso: src[cal].paso, w: b.w, h: b.h, data: b.data }; });
          return crear3d(r[0], m, RR, hiDef, cal);
        });
      }).then(function (t) { return t; }, function (e) {
        estado.error3d = String((e && e.message) || e);
        console.warn('Lugar: el 3D no está disponible:', e);
        avisar(''); cargando = null; ponModo('plano');
        return null;
      });
      return cargando;
    }

    function crear3d(THREE, m, R, hiDef, cal) {
      var cv = document.createElement('canvas');
      cv.className = 'lugar__lienzo'; cv.setAttribute('aria-hidden', 'true');
      escenario.insertBefore(cv, escenario.firstChild);
      var ren = new THREE.WebGLRenderer({ canvas: cv, antialias: hiDef, powerPreference: 'high-performance', alpha: false, stencil: false, logarithmicDepthBuffer: false });
      var topeDPR = function () { return estado.calidad >= 1 ? 1 : (movil ? 1.25 : 1.5); };
      ren.setPixelRatio(Math.min(devicePixelRatio || 1, topeDPR()));
      ren.outputColorSpace = THREE.SRGBColorSpace;
      var conSombras = !ligera && hiDef;
      ren.shadowMap.enabled = conSombras; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false;
      var anis = Math.min(8, ren.capabilities.getMaxAnisotropy());
      var esc3 = new THREE.Scene();
      var cam = new THREE.PerspectiveCamera(50, 1.6, 2, 200000);
      var disponer = [];
      var guarda = function (o) { disponer.push(o); return o; };
      var i, j;
      var estilo = getComputedStyle(el);
      var colorDe = function (v, def) { var c = (estilo.getPropertyValue(v) || '').trim(); return /^#[0-9a-f]{6}$/i.test(c) ? c : def; };
      var COL_MARCA = colorDe('--marca', '#1d2a4a'), COL_ARENA = colorDe('--arena', '#d9c49a'), COL_FACHADA = colorDe('--fachada', '#e8b9a2');

      /* --- alturas: la malla más fina que cubra cada punto --- */
      var ORDEN = ['casa', 'villa', 'valle', 'picos', 'lejos'].filter(function (n) { return R[n]; });
      ORDEN.forEach(function (n) { R[n].mu = muestreador(R[n]); });
      var dentro = function (r, x, z) { return x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1; };
      function altura(x, z) {
        for (var k = 0; k < ORDEN.length; k++) { var r = R[ORDEN[k]]; if (dentro(r, x, z)) return r.mu(x, z); }
        return -4;
      }
      var hMax = 0; ORDEN.forEach(function (n) { var d = R[n].data; for (var k = 0; k < d.length; k += 2) if (d[k] > hMax) hMax = d[k]; });
      hMax += 40;

      /* --- la sombra del relieve: tres texturas (el valle, los Picos y el resto) que se rehacen en el navegador,
             por tandas, solo cuando el sol cambia --- */
      var REG = [['valle', hiDef ? 125 : 63, hiDef ? 175 : 88], ['picos', hiDef ? 110 : 55, hiDef ? 75 : 38], ['lejos', hiDef ? 120 : 60, hiDef ? 102 : 51]].map(function (x) {
        var r = R[x[0]], W = x[1], H = x[2], datos = new Uint8Array(W * H * 4).fill(255);
        var tex = guarda(new THREE.DataTexture(datos, W, H, THREE.RGBAFormat, THREE.UnsignedByteType));
        tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.flipY = false; tex.needsUpdate = true;
        return { n: x[0], caja: { x0: r.x0, z0: r.z0, x1: r.x1, z1: r.z1 }, W: W, H: H, datos: datos, trabajo: new Uint8Array(W * H * 4), tex: tex };
      });
      var uSom = {};
      REG.forEach(function (g, k) { uSom['sRel' + k] = { value: g.tex }; uSom['scRel' + k] = { value: new THREE.Vector4(g.caja.x0, g.caja.z0, g.caja.x1, g.caja.z1) }; });
      var sombra = { tarea: 0, reg: 0, fila: 0, az: 0, alt: 0, lista: false, veces: 0, pend: null };
      function pasoSombra() {
        sombra.tarea = 0;
        if (estado.destruido) return;
        var t0 = performance.now();
        while (sombra.reg < REG.length && performance.now() - t0 < 9) {
          var g = REG[sombra.reg], j1 = Math.min(g.H, sombra.fila + 4);
          sombraRelieve(altura, g.caja, g.W, g.H, sombra.az, sombra.alt, g.trabajo, sombra.fila, j1, hMax);
          sombra.fila = j1;
          if (sombra.fila >= g.H) { g.datos.set(g.trabajo); g.tex.needsUpdate = true; sombra.reg++; sombra.fila = 0; pedir(true); }
        }
        if (sombra.reg < REG.length) { sombra.tarea = setTimeout(pasoSombra, 0); return; }
        sombra.lista = true; sombra.veces++;
        if (sombra.pend) { var n = sombra.pend; sombra.pend = null; pideSombra(n[0], n[1]); }
        pedir(true);
      }
      function pideSombra(az, alt) {
        if (sombra.tarea) { sombra.pend = [az, alt]; return; }
        sombra.az = az; sombra.alt = alt; sombra.reg = 0; sombra.fila = 0;
        sombra.tarea = setTimeout(pasoSombra, 0);
      }
      // Lambert + la sombra del relieve en la luz direccional (sol o luna). En el suelo, además, la ortofoto se aclara un
      // poco en los oscuros: trae las sombras del día del vuelo, y las de ahora las pone el relieve.
      function parchea(mat, suelo) {
        mat.onBeforeCompile = function (sh) {
          Object.assign(sh.uniforms, uSom);
          sh.vertexShader = 'varying vec3 vMundo;\n' + sh.vertexShader.replace('#include <begin_vertex>', [
            '#include <begin_vertex>',
            'vec4 mw_ = vec4( transformed, 1.0 );',
            '#ifdef USE_INSTANCING', 'mw_ = instanceMatrix * mw_;', '#endif',
            'vMundo = ( modelMatrix * mw_ ).xyz;'].join('\n'));
          var luces = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );',
            'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= factorRelieve;');
          var fr = [
            'float factorRelieve = 1.0;',
            'vec2 uvR0 = ( vMundo.xz - scRel0.xy ) / ( scRel0.zw - scRel0.xy );',
            'vec2 uvR1 = ( vMundo.xz - scRel1.xy ) / ( scRel1.zw - scRel1.xy );',
            'vec2 uvR2 = ( vMundo.xz - scRel2.xy ) / ( scRel2.zw - scRel2.xy );',
            'if ( all( greaterThan( uvR0, vec2( 0.0 ) ) ) && all( lessThan( uvR0, vec2( 1.0 ) ) ) ) factorRelieve = texture2D( sRel0, uvR0 ).r;',
            'else if ( all( greaterThan( uvR1, vec2( 0.0 ) ) ) && all( lessThan( uvR1, vec2( 1.0 ) ) ) ) factorRelieve = texture2D( sRel1, uvR1 ).r;',
            'else if ( all( greaterThan( uvR2, vec2( 0.0 ) ) ) && all( lessThan( uvR2, vec2( 1.0 ) ) ) ) factorRelieve = texture2D( sRel2, uvR2 ).r;',
          ].join('\n');
          var fs = sh.fragmentShader.replace('#include <lights_fragment_begin>', fr + '\n' + luces);
          if (suelo) fs = fs.replace('#include <map_fragment>', [
            '#ifdef USE_MAP',
            '  vec4 texelSuelo = texture2D( map, vMapUv );',
            '  texelSuelo.rgb = pow( texelSuelo.rgb, vec3( 0.88 ) );',
            '  diffuseColor *= texelSuelo;',
            '#endif'].join('\n'));
          sh.fragmentShader = 'varying vec3 vMundo;\nuniform sampler2D sRel0;\nuniform sampler2D sRel1;\nuniform sampler2D sRel2;\nuniform vec4 scRel0;\nuniform vec4 scRel1;\nuniform vec4 scRel2;\n' + fs;
          mat.userData.sh = sh;
        };
        mat.customProgramCacheKey = function () { return suelo ? 'llanes-suelo' : 'llanes-relieve'; };
        return mat;
      }

      /* --- texturas --- */
      var ldr = new THREE.TextureLoader(), pendientes = 0, tListo = performance.now() + 9000;
      var cargaTex = function (url, alListo) {
        pendientes++;
        return ldr.load(url, function (t) { if (estado.destruido) { t.dispose(); return; } t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anis; guarda(t); if (alListo) alListo(t); pendientes--; pedir(true); },
          undefined, function () { pendientes--; console.warn('Lugar: no carga', url); pedir(true); });
      };

      /* --- el relieve: cinco mallas anidadas; cada una deja un hueco donde hay otra más fina (con una celda de solape
             y un faldón alrededor) y lleva su ortofoto --- */
      var RANGO = { lejos: 4, picos: 3, valle: 2, villa: 1, casa: 0 };
      var suelo = new THREE.Group(); suelo.name = 'relieve'; esc3.add(suelo);
      var nTri = 0;
      function malla(nombre) {
        var r = R[nombre], w = r.w, h = r.h, sx = (r.x1 - r.x0) / (w - 1), sz = (r.z1 - r.z0) / (h - 1), d = r.data;
        var hijas = ORDEN.filter(function (n) { return R[n].dentroDe === nombre; }).map(function (n) { var c = R[n]; return [c.x0 + sx, c.z0 + sz, c.x1 - sx, c.z1 - sz]; });
        var faldon = nombre === 'lejos' ? 0 : Math.max(4, r.paso * 0.6);
        var nv = w * h, nb = faldon ? 2 * (w + h) - 4 : 0;
        var P = new Float32Array((nv + nb) * 3), N = new Float32Array((nv + nb) * 3), U = new Float32Array((nv + nb) * 2), idx = [], ii, jj;
        var hd = function (a, b) { return d[lim(b, 0, h - 1) * w + lim(a, 0, w - 1)]; };
        for (jj = 0; jj < h; jj++) for (ii = 0; ii < w; ii++) {
          var k = jj * w + ii, x = r.x0 + ii * sx, z = r.z0 + jj * sz;
          P[k * 3] = x; P[k * 3 + 1] = d[k]; P[k * 3 + 2] = z;
          var nx = (hd(ii - 1, jj) - hd(ii + 1, jj)) / (2 * sx), nz = (hd(ii, jj - 1) - hd(ii, jj + 1)) / (2 * sz), l = 1 / Math.sqrt(nx * nx + nz * nz + 1);
          N[k * 3] = nx * l; N[k * 3 + 1] = l; N[k * 3 + 2] = nz * l;
          U[k * 2] = ii / (w - 1); U[k * 2 + 1] = 1 - jj / (h - 1);
        }
        for (jj = 0; jj < h - 1; jj++) for (ii = 0; ii < w - 1; ii++) {
          var cx0 = r.x0 + ii * sx, cz0 = r.z0 + jj * sz, hueco = false;
          for (var q2 = 0; q2 < hijas.length && !hueco; q2++) { var c = hijas[q2]; hueco = cx0 >= c[0] && cx0 + sx <= c[2] && cz0 >= c[1] && cz0 + sz <= c[3]; }
          if (hueco) continue;
          var a = jj * w + ii, b = a + 1, cc = a + w, dd = cc + 1;
          idx.push(a, cc, b, b, cc, dd);
        }
        if (faldon) {                                     // el faldón: el borde, bajado, para tapar las rendijas
          var borde = [];
          for (ii = 0; ii < w; ii++) borde.push(ii);
          for (jj = 1; jj < h; jj++) borde.push(jj * w + w - 1);
          for (ii = w - 2; ii >= 0; ii--) borde.push((h - 1) * w + ii);
          for (jj = h - 2; jj > 0; jj--) borde.push(jj * w);
          borde.forEach(function (v, q3) {
            var o = nv + q3;
            P[o * 3] = P[v * 3]; P[o * 3 + 1] = P[v * 3 + 1] - faldon; P[o * 3 + 2] = P[v * 3 + 2];
            N[o * 3] = N[v * 3]; N[o * 3 + 1] = N[v * 3 + 1]; N[o * 3 + 2] = N[v * 3 + 2]; U[o * 2] = U[v * 2]; U[o * 2 + 1] = U[v * 2 + 1];
          });
          for (var q4 = 0; q4 < borde.length; q4++) {
            var v0 = borde[q4], v1 = borde[(q4 + 1) % borde.length], w0 = nv + q4, w1 = nv + (q4 + 1) % borde.length;
            idx.push(v0, w0, v1, v1, w0, w1, v0, v1, w0, v1, w1, w0);
          }
        }
        var g = guarda(new THREE.BufferGeometry());
        g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
        g.setIndex(nv + nb > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
        g.computeBoundingSphere();
        var rg = RANGO[nombre];
        var mat = parchea(guarda(new THREE.MeshLambertMaterial({ color: '#6b7461', polygonOffset: rg > 0, polygonOffsetFactor: rg, polygonOffsetUnits: rg * 2 })), true);
        var o = m.orto[nombre];
        if (o) cargaTex(BASE + o.archivos[cal] + VER, function (t) { mat.map = t; mat.color.set('#ffffff'); mat.needsUpdate = true; });
        var me = new THREE.Mesh(g, mat); me.name = 'relieve ' + nombre; me.receiveShadow = conSombras && (nombre === 'villa' || nombre === 'casa');
        suelo.add(me); nTri += idx.length / 3;
        return me;
      }
      var mallas = {}; ORDEN.forEach(function (n) { mallas[n] = malla(n); });

      // el mar: un plano a −0,6 m hasta el horizonte (junto a la orilla se ve la ortofoto, a cota 0)
      var matMar = guarda(new THREE.MeshLambertMaterial({ color: m.colorMar || '#1e4e6a' }));
      var mar = new THREE.Mesh(guarda(new THREE.PlaneGeometry(400000, 400000)), matMar);
      mar.rotation.x = -Math.PI / 2; mar.position.y = -0.6; mar.name = 'mar'; mar.renderOrder = -1; esc3.add(mar);

      /* --- cielo: cúpula con el degradado en los vértices, sol y luna dibujados, estrellas --- */
      var RC = 150000;
      var geoCielo = guarda(new THREE.SphereGeometry(RC, 48, 24)), nC = geoCielo.attributes.position.count;
      geoCielo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(nC * 3), 3));
      var cielo = new THREE.Mesh(geoCielo, guarda(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false })));
      cielo.renderOrder = -10; cielo.frustumCulled = false; esc3.add(cielo);
      var cZ = new THREE.Color(), cH = new THREE.Color(), cL = new THREE.Color('#ffb27a');
      function pintarCielo(c, dir, brillo) {
        cZ.set(c.cz); cH.set(c.ch);
        var Pp = geoCielo.attributes.position.array, Cc = geoCielo.attributes.color.array;
        for (var k = 0; k < nC; k++) {
          var x = Pp[k * 3] / RC, y = Pp[k * 3 + 1] / RC, z = Pp[k * 3 + 2] / RC;
          var t = y < -0.02 ? 0 : suave(-0.02, 0.5, y), sd = Math.max(0, x * dir.x + y * dir.y + z * dir.z), vel = 1 - suave(0, 0.5, Math.abs(y));
          var g = brillo * (Math.pow(sd, 5) * 0.45 + Math.pow(sd, 40) * 0.4) * vel;
          Cc[k * 3] = lerp(cH.r, cZ.r, t) + cL.r * g; Cc[k * 3 + 1] = lerp(cH.g, cZ.g, t) + cL.g * g; Cc[k * 3 + 2] = lerp(cH.b, cZ.b, t) + cL.b * g;
        }
        geoCielo.attributes.color.needsUpdate = true;
      }
      // la bruma: a 26 km (los Picos) se come ~1/5 del color; a 2 km, nada
      esc3.fog = new THREE.FogExp2('#d9e2e9', 1 / 56000);
      var rnd = azar(23), nE = hiDef ? 1000 : 500, ePos = new Float32Array(nE * 3);
      for (i = 0; i < nE; i++) {
        var a0 = rnd() * Math.PI * 2, hh0 = Math.asin(0.02 + rnd() * 0.97);
        ePos[i * 3] = Math.cos(hh0) * Math.sin(a0) * 140000; ePos[i * 3 + 1] = Math.sin(hh0) * 140000; ePos[i * 3 + 2] = -Math.cos(hh0) * Math.cos(a0) * 140000;
      }
      var eGeo = guarda(new THREE.BufferGeometry()); eGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
      var estrellas = new THREE.Points(eGeo, guarda(new THREE.PointsMaterial({ color: '#f3eee4', size: movil ? 1.4 : 1.7, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })));
      estrellas.frustumCulled = false; estrellas.visible = false; esc3.add(estrellas);
      var texDe = function (lado, f) { var c = lienzo(lado, f), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return guarda(t); };
      var solS = new THREE.Sprite(guarda(new THREE.SpriteMaterial({ map: texDe(128, function (g, l) { var r = g.createRadialGradient(l / 2, l / 2, 0, l / 2, l / 2, l / 2); r.addColorStop(0, 'rgba(255,248,226,1)'); r.addColorStop(0.13, 'rgba(255,236,190,1)'); r.addColorStop(0.3, 'rgba(255,205,150,.35)'); r.addColorStop(1, 'rgba(255,205,150,0)'); g.fillStyle = r; g.fillRect(0, 0, l, l); }), fog: false, depthWrite: false, transparent: true, toneMapped: false })));
      solS.scale.set(12000, 12000, 1); esc3.add(solS);
      var lunaCv = document.createElement('canvas'); lunaCv.width = lunaCv.height = 128;
      var lunaTex = guarda(new THREE.CanvasTexture(lunaCv)); lunaTex.colorSpace = THREE.SRGBColorSpace;
      var lunaS = new THREE.Sprite(guarda(new THREE.SpriteMaterial({ map: lunaTex, fog: false, depthWrite: false, transparent: true, toneMapped: false })));
      lunaS.scale.set(4500, 4500, 1); lunaS.visible = false; esc3.add(lunaS);
      var faseLuna = -1;
      function pintarLuna(fase) {
        var g = lunaCv.getContext('2d'), Ld = 128, r = Ld * 0.36, c = Ld / 2;
        g.clearRect(0, 0, Ld, Ld); g.save(); g.translate(c, c);
        g.fillStyle = 'rgba(40,50,70,.5)'; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
        var crec = fase < 0.5, p = crec ? fase : 1 - fase; if (!crec) g.scale(-1, 1);
        var kk = Math.cos(2 * Math.PI * p);
        g.shadowColor = 'rgba(242,236,227,.55)'; g.shadowBlur = Ld * 0.1; g.fillStyle = '#f1ebdc';
        g.beginPath(); g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, false);
        g.ellipse(0, 0, Math.max(0.01, Math.abs(kk)) * r, r, 0, Math.PI / 2, kk >= 0 ? -Math.PI / 2 : 3 * Math.PI / 2, kk >= 0);
        g.fill(); g.restore(); lunaTex.needsUpdate = true;
      }

      /* --- luces. La sombra de los edificios: un mapa de sombras fijo, ±240 m alrededor del portal (solo se rehace
             cuando cambia el sol) --- */
      var luzSol = new THREE.DirectionalLight('#ffffff', 2.6);
      var LS = 240;
      luzSol.castShadow = conSombras;
      luzSol.shadow.mapSize.set(2048, 2048);
      Object.assign(luzSol.shadow.camera, { left: -LS, right: LS, top: LS, bottom: -LS, near: 1, far: 2400 });
      luzSol.shadow.camera.updateProjectionMatrix();
      luzSol.shadow.bias = -0.0006; luzSol.shadow.normalBias = 0.5;
      var centroSom = new THREE.Vector3(0, m.cota, 0);
      luzSol.target.position.copy(centroSom);
      var luzLuna = new THREE.DirectionalLight('#a8bce0', 0);
      luzLuna.target.position.copy(centroSom);
      var hemi = new THREE.HemisphereLight('#dfe8f0', '#5d5444', 1.6);
      esc3.add(luzSol, luzSol.target, luzLuna, luzLuna.target, hemi);

      /* --- los edificios de la villa (Catastro: planta y número de plantas). Muros claros con ventanas; la cubierta,
             plana, del color de su tejado en la ortofoto. El edificio del portal, con el color de su fachada --- */
      var texRep = function (c) { var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = anis; return guarda(t); };
      var matFachada = parchea(guarda(new THREE.MeshLambertMaterial({ map: texRep(texFachada(9)), vertexColors: true })), false);
      var matTejado = parchea(guarda(new THREE.MeshLambertMaterial({ vertexColors: true })), false);
      var ED = m.edificios, nEdif = ED.p.length, nVert = 0;
      var villa = new THREE.Group(); villa.name = 'Llanes'; esc3.add(villa);
      (function () {
        var nm = 0, nt = 0, k, o = 0;
        for (k = 0; k < nEdif; k++) { nm += ED.p[k] * 6; nt += (ED.p[k] - 2) * 3; }
        var mP = new Float32Array(nm * 3), mN = new Float32Array(nm * 3), mU = new Float32Array(nm * 2), mC = new Float32Array(nm * 3);
        var tP = new Float32Array(nt * 3), tN = new Float32Array(nt * 3), tC = new Float32Array(nt * 3);
        var im = 0, it = 0, col = new THREE.Color(), cTej = new THREE.Color(), r = azar(77);
        var PALETA = ['#efe6da', '#e9dccb', '#f2ece2', '#e3d3bf', '#d9c8b4', '#efe9e0', '#e6d8c8', '#dcd3c6', '#f3efe8'];
        for (k = 0; k < nEdif; k++) {
          var n = ED.p[k], y0 = ED.y0[k] / 10, y1 = ED.y1[k] / 10, pts = [];
          for (var q = 0; q < n; q++) pts.push([ED.xz[o + q * 2] / 10, ED.xz[o + q * 2 + 1] / 10]);
          o += n * 2;
          var ar = 0; for (q = 0; q < n; q++) { var p0 = pts[q], p1 = pts[(q + 1) % n]; ar += p0[0] * p1[1] - p1[0] * p0[1]; }
          if (ar < 0) pts.reverse();                     // sentido fijo: las caras de los muros miran hacia fuera
          col.set(ED.casa[k] ? COL_FACHADA : PALETA[Math.floor(r() * PALETA.length)]);
          cTej.set('#' + ED.c[k]);
          var u = 0, vb = (y0 + 1) / 3;
          for (q = 0; q < n; q++) {
            var a = pts[q], b = pts[(q + 1) % n], lg = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-3;
            var nx = (b[1] - a[1]) / lg, nz = -(b[0] - a[0]) / lg;
            var qd = [[a[0], y0, a[1], u], [b[0], y0, b[1], u + lg], [b[0], y1, b[1], u + lg], [a[0], y1, a[1], u]];
            [0, 2, 1, 0, 3, 2].forEach(function (id) {
              var v = qd[id]; mP[im * 3] = v[0]; mP[im * 3 + 1] = v[1]; mP[im * 3 + 2] = v[2];
              mN[im * 3] = -nx; mN[im * 3 + 1] = 0; mN[im * 3 + 2] = -nz;
              mU[im * 2] = v[3] / 3.3; mU[im * 2 + 1] = v[1] / 3 - vb;
              mC[im * 3] = col.r; mC[im * 3 + 1] = col.g; mC[im * 3 + 2] = col.b; im++;
            });
            u += lg;
          }
          var tri = THREE.ShapeUtils.triangulateShape(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), []);
          tri.forEach(function (t) {
            for (var e = 0; e < 3 && it < nt; e++) {
              var v = pts[t[e]]; tP[it * 3] = v[0]; tP[it * 3 + 1] = y1; tP[it * 3 + 2] = v[1];
              tN[it * 3 + 1] = 1;
              tC[it * 3] = cTej.r; tC[it * 3 + 1] = cTej.g; tC[it * 3 + 2] = cTej.b; it++;
            }
          });
        }
        nVert = im + it;
        var gM = guarda(new THREE.BufferGeometry()), gT = guarda(new THREE.BufferGeometry());
        gM.setAttribute('position', new THREE.BufferAttribute(mP.subarray(0, im * 3), 3)); gM.setAttribute('normal', new THREE.BufferAttribute(mN.subarray(0, im * 3), 3));
        gM.setAttribute('uv', new THREE.BufferAttribute(mU.subarray(0, im * 2), 2)); gM.setAttribute('color', new THREE.BufferAttribute(mC.subarray(0, im * 3), 3));
        gT.setAttribute('position', new THREE.BufferAttribute(tP.subarray(0, it * 3), 3)); gT.setAttribute('normal', new THREE.BufferAttribute(tN.subarray(0, it * 3), 3));
        gT.setAttribute('color', new THREE.BufferAttribute(tC.subarray(0, it * 3), 3));
        gM.computeBoundingSphere(); gT.computeBoundingSphere();
        var mm = new THREE.Mesh(gM, matFachada), mt = new THREE.Mesh(gT, matTejado);
        mm.name = 'fachadas'; mt.name = 'cubiertas';
        mm.castShadow = mt.castShadow = conSombras; mm.receiveShadow = mt.receiveShadow = conSombras;
        villa.add(mm, mt); nTri += (im + it) / 3;
      })();

      /* --- el portal: una marca que se ve siempre (de cerca y desde 2 km), en los colores del logo --- */
      var marca = new THREE.Sprite(guarda(new THREE.SpriteMaterial({ map: texDe(96, function (g, l) {
        g.beginPath(); g.arc(l / 2, l / 2, l * 0.44, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.22)'; g.fill();
        g.beginPath(); g.arc(l / 2, l / 2, l * 0.3, 0, Math.PI * 2); g.fillStyle = COL_ARENA; g.fill();
        g.beginPath(); g.arc(l / 2, l / 2, l * 0.2, 0, Math.PI * 2); g.fillStyle = COL_MARCA; g.fill();
      }), depthTest: false, depthWrite: false, transparent: true, toneMapped: false, fog: false })));
      marca.renderOrder = 20; marca.name = 'el portal'; marca.position.set(0, m.cota + 3, 0); esc3.add(marca);

      /* --- rótulos (HTML encima del lienzo): el portal y los hitos de cada fase --- */
      var vRot = function (h) { return new THREE.Vector3(h.x, (h.tipo === 'cumbre' ? h.cota + 30 : Math.max(h.y, 0) + 14), h.z); };
      var nuevoRot = function (clase, nombre, sub) {
        var s = document.createElement('span'); s.className = 'lugar__rotulo lugar__rotulo--' + clase;
        s.innerHTML = '<span><b>' + esc(nombre) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>';
        capaRot.appendChild(s); return s;
      };
      var rotCasa = { el: nuevoRot('casa', 'Calle Mayor, 6', 'el portal'), v: new THREE.Vector3(0, m.tejadoCasa + 6, 0), visto: false, h: { nombre: 'Calle Mayor, 6', tipo: 'casa' } };
      // el Naranjo de Bulnes se rotula por el nombre que se conoce; «Picu Urriellu» va debajo
      var rotulos = m.hitos.map(function (h) {
        var nar = /Naranjo de Bulnes/.test(h.nombre), txt = nar ? 'Naranjo de Bulnes' : h.nombre;
        return { el: nuevoRot(h.tipo, txt, (nar ? 'Picu Urriellu · ' : '') + subRotulo(h)), h: h, txt: txt, v: vRot(h), visto: false };
      });
      rotCasa.txt = 'Calle Mayor, 6';
      var porFase = fases.map(function (f) { var sel = rotulosDe(f.clave, m.hitos); return rotulos.filter(function (r) { return sel.indexOf(r.h) >= 0; }).sort(function (a, b) { return sel.indexOf(a.h) - sel.indexOf(b.h); }); });
      function tapado(a, b) {                     // ¿el relieve tapa la línea de la cámara al rótulo?
        var dd = a.distanceTo(b), n = lim(Math.round(dd / 250), 16, 60);
        for (var k = 1; k < n; k++) {
          var t = k / n; if (t > 0.97) break;
          var x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, y = a.y + (b.y - a.y) * t;
          if (altura(x, z) > y + 3) return true;
        }
        return false;
      }
      var v3 = new THREE.Vector3(), vista = { w: 0, h: 0 };
      function colocarRotulos(fi) {
        var w = vista.w, h = vista.h, MAX = movil ? 3 : 5, cajas = [], lista = [rotCasa].concat(porFase[fi] || []);
        var enLista = new Set(lista);
        lista.forEach(function (r) {
          var ok = cajas.length < MAX + 1;
          if (ok) {
            v3.copy(r.v).project(cam);
            ok = v3.z < 1 && Math.abs(v3.x) < 0.92 && v3.y > -0.55 && v3.y < 0.62;
            if (ok && r !== rotCasa) ok = !tapado(cam.position, r.v);
          }
          var px = (v3.x + 1) / 2 * w, py = (1 - v3.y) / 2 * h, sube = 0;
          if (ok) {                                  // sin pisarse: una caja aproximada por rótulo; si choca, sube un piso
            var an = Math.max(r.txt.length * 7.4, 92) + 20, al = 44, cx0 = px - an / 2, libre = false;
            for (var pi = 0; pi < 3 && !libre; pi++) {
              sube = pi * 50;
              var cy0 = py - 22 - sube - al;
              libre = cy0 > 8 && cajas.every(function (c) { return cx0 > c[2] || cx0 + an < c[0] || cy0 > c[3] || cy0 + al < c[1]; });
            }
            ok = libre;
            if (ok) cajas.push([cx0, py - 22 - sube - al, cx0 + an, py - 22 - sube]);
          }
          if (ok) { r.el.style.transform = 'translate3d(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px,0)'; r.el.style.setProperty('--sube', sube + 'px'); }
          if (ok !== r.visto) { r.visto = ok; r.el.classList.toggle('es-visible', ok); }
        });
        rotulos.forEach(function (r) { if (!enLista.has(r) && r.visto) { r.visto = false; r.el.classList.remove('es-visible'); } });
      }

      /* --- la luz de un instante: sol, luna, cielo y la sombra del relieve --- */
      var dirSol = new THREE.Vector3(0, 1, 0), dirLuna = new THREE.Vector3(0, 1, 0), dirPase = new THREE.Vector3(), ultPase = new THREE.Vector3(9, 9, 9);
      var dirDe = function (az, alt, v) { return v.set(Math.sin(az * RAD) * Math.cos(alt * RAD), Math.sin(alt * RAD), -Math.cos(az * RAD) * Math.cos(alt * RAD)); };
      var noche = 0, solAhora = { azimut: 180, altura: 30 };
      function ponLucesEn() {
        luzSol.target.position.copy(centroSom); luzLuna.target.position.copy(centroSom);
        luzSol.position.copy(centroSom).addScaledVector(dirSol, 1000); luzLuna.position.copy(centroSom).addScaledVector(dirLuna, 1000);
      }
      function luces(f) {
        f = f || ahora();
        var s = sol(f, m.lat, m.lon), l = luna(f, m.lat, m.lon), c = cieloPara(s.altura);
        solAhora = s;
        noche = lim((-s.altura - 2) / 10, 0, 1);
        var diaL = lim((s.altura + 4) / 14, 0, 1);
        dirDe(s.azimut, s.altura, dirSol); dirDe(l.az, l.alt, dirLuna);
        pintarCielo(c, dirSol, lim(1 - Math.abs(s.altura - 2) / 16, 0, 1));
        esc3.fog.color.set(mezcla(c.ch, c.cz, 0.15));
        matMar.color.set(mezcla(m.colorMar || '#1e4e6a', '#05070c', noche * 0.7));
        ponLucesEn();
        luzSol.intensity = 2.6 * suave(-1, 8, s.altura);
        luzSol.color.set(mezcla('#fff4e6', '#ff9a5a', lim(1 - s.altura / 20, 0, 1)));
        solS.visible = s.altura > -3; solS.material.opacity = lim((s.altura + 3) / 4, 0, 1);
        luzLuna.intensity = l.alt > 0 ? (0.2 + 0.8 * l.luz) * noche : 0;
        lunaS.visible = l.alt > -1.5 && l.luz > 0.03;
        if (lunaS.visible) { var fk = Math.round(l.fase * 100); if (fk !== faseLuna) { faseLuna = fk; pintarLuna(l.fase); } lunaS.material.opacity = lim((l.alt + 1.5) / 3, 0, 1); }
        hemi.intensity = lerp(0.5, 1.6, diaL);
        hemi.color.set(mezcla('#3c4f86', '#d8e4f0', diaL)); hemi.groundColor.set(mezcla('#15131c', '#5a5040', diaL));
        estrellas.visible = noche > 0.02; estrellas.material.opacity = noche * noche;
        var deSol = s.altura > -4;
        dirPase.copy(deSol ? dirSol : dirLuna);
        if (dirPase.distanceToSquared(ultPase) > 2e-6) { ultPase.copy(dirPase); pideSombra(deSol ? s.azimut : l.az, deSol ? s.altura : l.alt); }
        ren.shadowMap.needsUpdate = true;
        pedir(true);
      }

      /* --- cámara: el vuelo con el scroll --- */
      var rail = camino(m.vuelo), hCam = 0, fasesP = m.fases;
      fases.forEach(function (f, k) { f.p = (fasesP[k] || fasesP[fasesP.length - 1]).p; });
      function ajustar() {
        var w = escenario.clientWidth, h = escenario.clientHeight;
        if (!w || !h) return;
        // la barra del navegador del móvil cambia solo el alto: no se rehace nada (si no, salta)
        if (vista.w === w && Math.abs(vista.h - h) < 160 && vista.h) { if (vista.h !== h) { vista.h = h; ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); pedir(true); } return; }
        vista.w = w; vista.h = h;
        ren.setPixelRatio(Math.min(devicePixelRatio || 1, topeDPR()));
        ren.setSize(w, h, false);
        cam.aspect = w / h;
        cam.fov = w / h < 1 ? 66 : w / h < 1.3 ? 56 : 48;
        cam.updateProjectionMatrix();
        pedir(true);
      }
      function situar(p) {
        var r = rail(p);
        cam.position.set(r.pos[0], r.pos[1], r.pos[2]);
        cam.lookAt(r.mira[0], r.mira[1], r.mira[2]);
        cam.updateMatrixWorld();
        hCam = Math.max(0.5, r.pos[1] - Math.max(altura(r.pos[0], r.pos[2]), 0));
        var cerca2 = lim(hCam * 0.06, 1, 25);
        if (Math.abs(cerca2 - cam.near) / cam.near > 0.1) { cam.near = cerca2; cam.updateProjectionMatrix(); }
        var dm = marca.position.distanceTo(cam.position); marca.scale.setScalar(dm * 0.03);
        ponFase(faseEn(fases, p));
        return r;
      }

      /* --- bucle: pinta solo si algo cambia; se para fuera de pantalla --- */
      var raf = 0, tPrev = 0, activo = false, visible = true, sucio = true, primero = true, pAnt = -1;
      var fpsEl = null, fN = 0, fT0 = 0, tAc = 0, nAc = 0;
      if (q.has('fps')) { fpsEl = document.createElement('p'); fpsEl.className = 'lugar__fps'; escenario.appendChild(fpsEl); }
      function leerScroll() {
        var r = pista.getBoundingClientRect(), largo = pista.offsetHeight - escenario.offsetHeight;
        estado.p = largo > 0 ? lim(-r.top / largo, 0, 1) : 0;
      }
      function paso(t) {
        raf = 0;
        if (estado.destruido || !activo || !visible) return;
        var dt = tPrev ? Math.min(0.1, (t - tPrev) / 1000) : 0.016; tPrev = t;
        leerScroll();
        var kk = reduce ? 1 : 1 - Math.exp(-dt * 5.5);
        var pV = estado.pVis + (estado.p - estado.pVis) * kk;
        if (Math.abs(estado.p - pV) < 0.00003) pV = estado.p;
        var mueve = Math.abs(pV - pAnt) > 0.000005;
        estado.pVis = pV;
        if (mueve || sucio || primero) {
          situar(pV);
          cielo.position.copy(cam.position); estrellas.position.copy(cam.position);
          solS.position.copy(cam.position).addScaledVector(dirSol, 140000);
          lunaS.position.copy(cam.position).addScaledVector(dirLuna, 140000);
          ren.render(esc3, cam);
          colocarRotulos(faseAct < 0 ? 0 : faseAct);
          pAnt = pV; sucio = false;
          if (primero && ((sombra.lista && pendientes <= 0) || t > tListo)) { primero = false; escenario.classList.add('lugar--listo'); estado.cargado = true; avisar(''); }
          if (fpsEl) { fN++; if (!fT0) fT0 = t; if (t - fT0 > 500) { fpsEl.textContent = (fN * 1000 / (t - fT0)).toFixed(0) + ' fps · calidad ' + estado.calidad + (ligera ? ' (ligera)' : '') + ' · DPR ' + ren.getPixelRatio().toFixed(2) + ' · cámara a ' + Math.round(hCam) + ' m del suelo · ' + Math.round(ren.info.render.triangles / 1000) + ' k triángulos · ' + ren.info.render.calls + ' llamadas · sol ' + solAhora.altura.toFixed(1) + '° al ' + Math.round(solAhora.azimut) + '° · sombras ' + sombra.veces; fN = 0; fT0 = t; } }
          if (mueve) { tAc += dt; nAc++; }
          if (nAc >= 50) { var media = tAc / nAc; tAc = 0; nAc = 0; if (media > 0.03 && estado.calidad < 2 && !document.hidden) bajarCalidad(); }
          raf = requestAnimationFrame(paso);
        }
      }
      function pedir(ensuciar) { if (ensuciar) sucio = true; if (!raf && activo && visible && !estado.destruido) { tPrev = 0; raf = requestAnimationFrame(paso); } }
      function bajarCalidad() {
        estado.calidad++;
        if (estado.calidad === 1) { ren.setPixelRatio(1); ren.setSize(vista.w, vista.h, false); }
        if (estado.calidad === 2) { ren.shadowMap.enabled = false; luzSol.castShadow = false; ren.setPixelRatio(0.8); ren.setSize(vista.w, vista.h, false); esc3.traverse(function (o) { if (o.material) o.material.needsUpdate = true; }); }
        pedir(true);
      }
      var alRedim = new ResizeObserver(function () { ajustar(); });
      alRedim.observe(escenario);
      var io = new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible) pedir(true); else { cancelAnimationFrame(raf); raf = 0; }
      }, { rootMargin: '160px' });
      io.observe(pista);
      escucha(window, 'scroll', function () { pedir(false); }, { passive: true });
      escucha(window, 'llanes:resize', function () { vista.w = 0; ajustar(); });
      cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); estado.error3d = 'contexto perdido'; ponModo('plano'); });

      ajustar();
      try { ren.compile(esc3, cam); } catch (e) { /* sin compilación previa */ }

      t3 = {
        luces: luces,
        activo: function (si) { activo = si; cv.hidden = !si; capaRot.hidden = !si; if (si) { vista.w = 0; ajustar(); pedir(true); } else { cancelAnimationFrame(raf); raf = 0; } },
        estado: function () {
          var media = function (g) { var sm = 0; for (var k = 0; k < g.datos.length; k += 4) sm += g.datos[k]; return sm / (g.datos.length / 4) / 255; };
          return { p: estado.p, pVis: estado.pVis, fase: faseAct, calidad: estado.calidad, ligera: ligera, cal: cal, near: cam.near, fov: cam.fov, hCam: hCam,
            triangulos: ren.info.render.triangles, llamadas: ren.info.render.calls, triangulosEscena: nTri, edificios: nEdif, verticesEdificios: nVert,
            sombras: sombra.veces, sombraValle: media(REG[0]), sombraPicos: media(REG[1]), sol: solAhora, noche: noche,
            cam: [cam.position.x, cam.position.y, cam.position.z], marca: [marca.position.x, marca.position.y, marca.position.z],
            sombrasEdificios: ren.shadowMap.enabled && luzSol.castShadow, mallas: ORDEN.slice(), bucle: { activo: activo, visible: visible, raf: !!raf, primero: primero, pendientes: pendientes, lista: sombra.lista } };
        },
        // para las pruebas (no pinta): los shaders de Lambert ya parcheados, con los #include resueltos
        shaders: function () {
          var res = function (s) { for (var n = 0; n < 6 && /#include <\w+>/.test(s); n++) s = s.replace(/^[ \t]*#include <(\w+)>/gm, function (_, c) { return THREE.ShaderChunk[c] || ''; }); return s; };
          return [mallas.valle.material, matFachada].map(function (mt) {
            var sh = { uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader };
            mt.onBeforeCompile(sh);
            return { clave: mt.customProgramCacheKey(), uniformes: Object.keys(sh.uniforms), v: res(sh.vertexShader), f: res(sh.fragmentShader) };
          });
        },
        altura: altura, tapado: function (a, b) { return tapado(new THREE.Vector3().fromArray(a), new THREE.Vector3().fromArray(b)); },
        destruir: function () {
          cancelAnimationFrame(raf); raf = 0; clearTimeout(sombra.tarea); alRedim.disconnect(); io.disconnect();
          disponer.forEach(function (o) { try { o.dispose(); } catch (e) { /* ya */ } });
          esc3.traverse(function (o) { if (o.geometry && o.geometry.dispose) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); });
          try { ren.dispose(); ren.forceContextLoss(); } catch (e) { /* ya */ }
          cv.remove(); capaRot.innerHTML = '';
        },
      };
      luces(ahora());
      return t3;
    }

    /* ---------- mandos ---------- */
    function activar3d(desdeBoton) {
      ponModo('3d');
      if (desdeBoton) el.scrollIntoView({ block: 'start', behavior: 'auto' });
      cargar3d().then(function (t) { if (t && !estado.destruido && estado.modo === '3d') t.activo(true); });
    }
    escucha($('a3d'), 'click', function () { activar3d(true); });
    escucha($('aplano'), 'click', function () { ponModo('plano'); el.scrollIntoView({ block: 'start', behavior: 'auto' }); });
    escucha($('saltar'), 'click', function () {
      var r = pista.getBoundingClientRect();
      window.scrollTo({ top: r.bottom + window.scrollY - Math.min(120, window.innerHeight * 0.2), behavior: 'auto' });
      var f = el.querySelector('.lugar__fuente'); if (f) { f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); }
    });
    escucha(window, 'llanes:densidad', function (e) {
      var d = e && e.detail && (e.detail.densidad || e.detail);
      if (d === 'sobria' && estado.modo === '3d') ponModo('plano');
    });

    intervalo = setInterval(function () { if (!document.hidden) ponCielo(); }, 60000);
    if (auto3d) activar3d(false); else ponModo('plano');
    el.dataset.montado = '1';

    return {
      destruir: function () {
        estado.destruido = true;
        clearInterval(intervalo);
        escuchas.forEach(function (f) { f(); });
        if (t3) t3.destruir();
        t3 = null;
        el.classList.remove('lugar-mod'); delete el.dataset.modo; delete el.dataset.montado;
        el.innerHTML = respaldo;
      },
      estado: function () { return { modo: estado.modo, puede3d: puede3d, auto3d: auto3d, ligera: ligera, error3d: estado.error3d, cargado: estado.cargado, fase: estado.fase, t3: t3 ? t3.estado() : null }; },
      ver3d: function () { activar3d(false); },
      verPlano: function () { ponModo('plano'); },
      irA: irA,
      _t3: function () { return t3; },
    };
  }

  A.lugar = { montar: montar, sol: sol, luna: luna, monotona: monotona, camino: camino, cieloPara: cieloPara, fraseCielo: fraseCielo, sombraRelieve: sombraRelieve,
    muestreador: muestreador, fasesDe: fasesDe, faseEn: faseEn, rotulosDe: rotulosDe, distP: distP, svgCorte: svgCorte };
})();
