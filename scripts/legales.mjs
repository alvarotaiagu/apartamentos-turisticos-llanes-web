/* Genera los *.src.html de las páginas legales y el 404 con una plantilla común (receta de
   ../apartamentos-la-capitana-luarca-web). Uso: node scripts/legales.mjs  (después, node construir.mjs)
   Titular y CIF: los de su aviso legal actual (data/llanes.json), marcados «por confirmar con el titular».
   Solo castellano; noindex en todas. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const D = JSON.parse(fs.readFileSync(path.join(RAIZ, 'data/llanes.json'), 'utf8'));
const T = D.telefonos;
const TEL = `<a href="tel:${T.movil.tel}">${T.movil.texto}</a> o <a href="tel:${T.fijo.tel}">${T.fijo.texto}</a>`;
const CORREO = `<a href="mailto:${D.correo}">${D.correo}</a>`;
const LLAVE = 'llanes-cookies';
const TITULAR = `<dl>
  <dt>Titular</dt><dd>${D.titular.nombre}</dd>
  <dt>CIF</dt><dd>${D.titular.cif}</dd>
  <dt>Domicilio</dt><dd>${D.titular.domicilio}</dd>
  <dt>Nombre comercial</dt><dd>${D.nombre}</dd>
  <dt>Teléfono</dt><dd>${TEL}</dd>
  <dt>Correo</dt><dd>${CORREO} (también <a href="mailto:${D.correo_otro}">${D.correo_otro}</a>)</dd>
  <dt>Registro de turismo</dt><dd>${D.registro} (Apartamento Turístico, 2 llaves; Principado de Asturias)</dd>
</dl>
<p class="aviso">Por confirmar con el titular antes de publicar: estos datos son los de su aviso legal actual y su ficha de Turismo Asturias. Esta web es una propuesta que nadie ha encargado todavía.</p>`;

const paginas = {
  'aviso-legal': {
    titulo: 'Aviso legal',
    cuerpo: `
<p>En cumplimiento del artículo 10 de la Ley 34/2002, de Servicios de la Sociedad de la Información y de Comercio Electrónico (LSSI-CE), estos son los datos del titular de esta web:</p>
${TITULAR}
<h2>Uso de la web</h2>
<p>Esta web informa sobre ${D.nombre}: nueve apartamentos en la Calle Mayor, 6, en Llanes (Asturias). El precio, la disponibilidad y las condiciones de cada reserva los da su motor de reservas o el propio establecimiento.</p>
<p>El buscador de «Reservar directo» abre el <b>motor de reservas real</b> de los apartamentos (Amenitiz) dentro de esta página o en otra pestaña. Las reservas que se hagan en él son de verdad y se rigen por las condiciones que enseña ese motor.</p>
<h2>Propiedad intelectual</h2>
<p>Los textos son de esta web. Las fotos de los apartamentos, del portal y del parking son las de la web actual de los apartamentos. El logotipo es el suyo; los arcos y el torreón de la portada se han redibujado a partir de él.</p>
<p>El relieve y la ortofoto son del Instituto Geográfico Nacional («© Instituto Geográfico Nacional», CC BY 4.0). Las calles, playas, sitios y rutas son de OpenStreetMap (© colaboradores de OpenStreetMap, ODbL, <a href="https://www.openstreetmap.org/copyright">openstreetmap.org/copyright</a>), con el enrutador OSRM. El portal, de la Dirección General del Catastro.</p>
<p>La letra Archivo se usa con su licencia libre (SIL Open Font License) y va alojada en esta misma web. Los iconos son de Phosphor Icons (licencia MIT).</p>
<h2>Responsabilidad</h2>
<p>Los enlaces a otras webs (el motor de reservas, el mapa de Google y las rutas de Google Maps) llevan a servicios de terceros con sus propias condiciones. Los tiempos a pie y en coche son orientativos: no cuentan el tráfico, las paradas ni el estado de los caminos. Los precios comparados son los que enseñaba Google el día indicado.</p>
<h2>Ley aplicable</h2>
<p>Estas condiciones se rigen por la ley española.</p>`,
  },
  privacidad: {
    titulo: 'Política de privacidad',
    cuerpo: `
<h2>Responsable</h2>
${TITULAR}
<h2>Qué datos tratamos y para qué</h2>
<p>Los que nos das al escribirnos, al llamarnos o al reservar: nombre, teléfono, correo, las fechas, cuántos venís y lo que quieras contarnos. Los usamos para contestarte y gestionar tu reserva.</p>
<p>Al alojarte, la ley obliga a registrar los datos de los viajeros y comunicarlos a las autoridades (Real Decreto 933/2021).</p>
<h2>El buscador y el motor de reservas</h2>
<p>El buscador de esta web no guarda ni envía ningún dato tuyo: solo arma la dirección del motor con las fechas y las personas. El motor de reservas es un servicio de Amenitiz: lo que escribas dentro lo trata Amenitiz por cuenta del establecimiento, con su propia política de privacidad.</p>
<h2>Base legal y plazos</h2>
<p>La base es tu consentimiento al escribirnos, la gestión de la reserva que pides y, para el registro de viajeros, una obligación legal. Los datos se guardan mientras dura la relación y, después, el tiempo que exige la ley.</p>
<h2>Con quién se comparten</h2>
<p>Con nadie, salvo lo que obliga la ley (el registro de viajeros), el motor de reservas y el banco o la pasarela con que pagues.</p>
<h2>Tus derechos</h2>
<p>Puedes pedir el acceso, la rectificación, la supresión, la oposición, la limitación o la portabilidad de tus datos escribiendo a ${CORREO} o llamando al ${TEL}. Si crees que no se han respetado, puedes reclamar ante la Agencia Española de Protección de Datos (<a href="https://www.aepd.es">aepd.es</a>).</p>
<h2>Lo que guarda esta web en tu navegador</h2>
<p>Una sola cosa: <code>${LLAVE}</code> en el almacenamiento local, para recordar que ya has visto el aviso de cookies. Más detalles en <a href="cookies.html">cookies</a>.</p>`,
  },
  cookies: {
    titulo: 'Política de cookies',
    cuerpo: `
<p>Esta web no usa cookies propias de análisis ni de publicidad.</p>
<h2>Lo que se guarda en tu navegador</h2>
<ul>
  <li><b>${LLAVE}</b> (almacenamiento local): recuerda que has visto el aviso, para no enseñártelo en cada visita. Es técnica y no caduca sola; puedes borrarla desde tu navegador.</li>
</ul>
<h2>Servicios de terceros (solo si los pides)</h2>
<ul>
  <li><b>Motor de reservas (Amenitiz)</b>: se carga solo al pulsar «Buscar en su motor» o «Abrir su calendario sin fechas». Lleva sus propias cookies y Google Tag Manager.</li>
  <li><b>Google Maps</b>: el mapa de «Cómo llegar» solo se carga si pulsas «Ver el mapa de Google». A partir de ese momento, Google puede poner sus cookies. Los enlaces de las rutas abren Google Maps en otra pestaña.</li>
</ul>
<h2>Las letras, las fotos, las distancias y el 3D</h2>
<p>Se sirven desde esta misma web y se dibujan en tu navegador: no ponen cookies ni llaman a otros servidores.</p>
<p>Puedes volver a ver el aviso desde «Preferencias de cookies», en el pie de la página.</p>`,
  },
  accesibilidad: {
    titulo: 'Declaración de accesibilidad',
    cuerpo: `
<p>El titular se compromete a que esta web sea accesible conforme a la norma UNE-EN 301 549 (nivel AA de las WCAG 2.1).</p>
<h2>Situación de cumplimiento</h2>
<p class="aviso">Por completar tras la revisión de accesibilidad previa a la publicación.</p>
<p>La web se ha construido para poder usarse entera con el teclado y con lector de pantalla: contrastes de al menos 4,5:1 en el texto, foco visible (con la forma de un arco de medio punto, como los de su logo), textos alternativos en las fotos, el calendario con flechas, las distancias también en una lista y animaciones que se quitan si tu sistema pide reducir el movimiento. El 3D es un apoyo: la información está también en el texto.</p>
<h2>Contenido de terceros</h2>
<p>El motor de reservas (Amenitiz) y el mapa de Google no dependen de esta web: su accesibilidad es la de sus servicios.</p>
<h2>Contacto</h2>
<p>Si encuentras una barrera, llama al ${TEL} o escribe a ${CORREO}. Te daremos la información en un formato accesible.</p>`,
  },
};

const cabeza = (titulo) => `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex, nofollow">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titulo} · Apartamentos Turísticos Llanes</title>
<link rel="stylesheet" href="css/fuentes.css">
<link rel="stylesheet" href="css/base.css">
<link rel="stylesheet" href="css/legal.css">
<link rel="icon" href="marca/favicon.svg" type="image/svg+xml">
<link rel="icon" href="marca/favicon-32.png" sizes="32x32" type="image/png">
</head>`;
const MARCA = `<a class="legal-marca" href="./" aria-label="Apartamentos Turísticos Llanes, a la portada"><img src="marca/logo-original.webp" width="{{logo_w}}" height="{{logo_h}}" alt=""><span>Apartamentos Turísticos Llanes</span></a>`;

for (const [nombre, p] of Object.entries(paginas)) {
  fs.writeFileSync(path.join(RAIZ, `${nombre}.src.html`), `${cabeza(p.titulo)}
<body>
<header class="legal-cab azul">
  <div class="env">
    ${MARCA}
    <a class="volver" href="./">Volver a la portada</a>
  </div>
</header>
<main class="legal">
  <div class="env">
    <h1>${p.titulo}</h1>
${p.cuerpo}
  </div>
</main>
<footer class="legal-pie">
  <div class="env">
    <a href="aviso-legal.html">Aviso legal</a>
    <a href="privacidad.html">Privacidad</a>
    <a href="cookies.html">Cookies</a>
    <a href="accesibilidad.html">Accesibilidad</a>
  </div>
</footer>
</body>
</html>
`);
  console.log(`${nombre}.src.html`);
}
// el 404: el torreón con la puerta vacía (sin el portal dentro)
fs.writeFileSync(path.join(RAIZ, '404.src.html'), `${cabeza('Página no encontrada')}
<body class="no-hay azul">
  <main class="no">
    <!--arcos-404-->
    <h1>Esta página no existe</h1>
    <p>Por este arco no se pasa: la página que buscas no está, o ha cambiado de sitio. Los apartamentos siguen en la Calle Mayor, 6.</p>
    <p><a class="btn btn--marca" href="./">Volver a la portada</a></p>
  </main>
</body>
</html>
`);
console.log('404.src.html');
