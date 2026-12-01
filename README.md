# Apartamentos Turísticos Llanes · «Cruzar el arco»

Propuesta de web para **Apartamentos Turísticos Llanes** (Calle Mayor, 6 · 33500 Llanes, Asturias; AT-852-AS): nueve
apartamentos de cuatro tipos en un edificio de tres plantas con ascensor, en el casco antiguo. No la han encargado. Una
sola página (`index.html`) más legales y 404. Solo castellano. `noindex, nofollow` en todas las páginas, justo detrás
del `<meta charset>`. En local: sin publicar.

Encargo: `ENCARGO.md`. Datos: `ref/DATOS-LLANES.md` → `data/llanes.json` (lo que no se sabe va «por confirmar» y a
[`PENDIENTES.md`](PENDIENTES.md)). El 3D «Entre el mar y los Picos», el portal comprobado en el Catastro y las vistas son
del agente Lugar 3D: sus notas, en [`LUGAR.md`](LUGAR.md).

## El concepto: «Cruzar el arco»

Su logo es un torreón almenado con un **arco de medio punto y arcos concéntricos**, a línea arena sobre azul marino: la
Calle Mayor, «la puerta de entrada al Llanes medieval», y también **su portal real de piedra en arco**. La portada dibuja
esos arcos enormes y pone dentro del pequeño el portal de verdad; al bajar, se cruza el arco y se entra en la casa. El arco
es el sistema de toda la web, con mesura: el remate de las fotos de cabecera de cada tipo, los anillos de «A un paso de
todo», el foco del teclado, la línea doble entre secciones y el pie, donde el dibujo queda terminado como en su logo.

Lectura de diseño (`design-taste-frontend`): propuesta de marca para un alojamiento real, para parejas y familias que
deciden y reservan en Llanes, con el lenguaje de línea de su propio logo. Diales **7 / 5 / 4**. HTML, CSS y JS nativos
(sin framework, sin GSAP ni Lenis). Tema claro (piedra) con tres tramos en el azul del logo: la portada, «Entre el mar y
los Picos» y el pie. Una sola escala de esquinas (2 px, el canto de la piedra): el arco va en las fotos, no en los botones.

### La marca (`marca/`, `python -I -X utf8 scripts/marca.py`)

- **El original va tal cual** (`marca/logo-original.png/.webp`: el PNG de 200 × 250 sin el marco gris de maqueta),
  pequeño en la cabecera y en el pie. El favicon de 32 px sale del original (el torreón recortado y reducido).
- **El redibujo en vector** (receta `feedback_logo_jpg_redibujar_rectas`): se miden las líneas del PNG con alfa subpíxel
  entre el azul y el arena (centro y grueso de cada trazo por filas y columnas) y se redibujan con rectas y arcos:
  - eje de simetría x = 98,4 (muros a 35,3 y 161,45; almenas a 69,5 / 88,7 / 108,1 / 127,3, simétricas);
  - trazo de 4 px en el contorno; las cabezas de las almenas sobre y = 40,8 + 0,006·dx² y sus fondos sobre
    y = 59,7 + 0,005·dx² (la boca de un torreón redondo visto desde abajo), con rectas entre punto y punto;
  - **tres arcos de medio punto concéntricos** con arranque en y = 139: el exterior (r = 42,4), la banda (26,1 a 33,3) y la
    puerta (17,2); todo apoya en y = 171,6; la sombra del logo, desplazada (+4, +5) en `#002446`.
  - **IoU 0,83** con la máscara del original (el PNG tiene grano); superpuestos en `ref/raw/marca-muestrario.png`.
- Colores medidos: **azul `#002A51`**, **arena `#B3A385`**, sombra `#002446`.
- `marca/arcos.svg` (sobre el azul), `arcos-linea.svg`, `favicon.svg`, `apple-touch-icon.png` (180), `icono-192/512.png`
  (del vector: el original no da para 512 sin ampliarse) y `img/og.jpg` (1.200 × 630, el mismo dibujo con el portal).
- En `?revision`, el mando enseña los dos logos, el original y el redibujo. A PENDIENTES: pedir el logo en vector.

### La portada

Sobre el azul del logo, a la izquierda: «Calle Mayor, 6 · Llanes», el titular **«Donde el mundo se llama Llanes»** (su
lema), «Nueve apartamentos en el casco antiguo, a 2 minutos andando del puerto y a 5 de la playa del Sablón» (OSRM) y los
botones **Ver fechas**, **Llamar** y WhatsApp. A la derecha, el **torreón y sus arcos en línea arena**, apoyados en el
borde de abajo; la banda, como **línea doble**. Dentro del arco pequeño, **su portal de piedra real**.

- **El portal** (`scripts/portada-preparar.py` y `portada-exportar.mjs`): recorte de `fachada01.jpg` (809 × 1080, nitidez
  0,82) de 288 × 406 px (x 258-546, y 660-1066), con la proporción de la puerta del logo; el arco de piedra entero cabe
  bajo el medio punto y entran las dos placas (AT y la del logo); la peluquería vecina queda fuera. Nitidez del recorte
  **0,75** (resolución real). Se sirve a 192 y 288 (AVIF/WebP/JPG) y **la puerta nunca pasa de 288 px CSS** (en el cruce
  tampoco: lo mide `verificar.mjs`). A 1280 × 800 mide unos 170 px; en el móvil, unos 80.
- **Se dibujan al cargar, de fuera hacia dentro**: `pathLength="1"` y `stroke-dashoffset` en CSS (el torreón, luego la
  banda y por último la puerta). Es una animación CSS de una vez: sin JS también acaba dibujada.
- **Al bajar se cruza el arco** (`js/portada.js`): la portada se fija un tramo corto (72svh, menos de una pantalla) y el
  torreón, la banda y la puerta crecen uno tras otro alrededor de la puerta, mientras el dibujo se centra en la pantalla,
  pasan por los lados y se apagan; detrás aparece el **pasillo de mármol del portal** (`ENTRADA02`, a pantalla completa
  hasta 1.920 px, que se pide después de cargar). Es el scroll normal, leído en un rAF solo mientras la portada está en
  pantalla: no se secuestra nada.
- **Gesto** (ratón y dedo): paralaje mínimo de las capas con muelle (la puerta se mueve más que el torreón); el dibujo
  lleva `touch-action: pan-y` (el gesto vertical sigue siendo de la página). Sin giroscopio.
- **Sin JS, con movimiento reducido o en «Sobria»**: la composición quieta, los arcos ya dibujados, el portal dentro y la
  portada a su alto normal.

### La letra (autoalojada en `fuentes/`, SIL OFL; `scripts/fuentes.py`)

**Archivo**, variable en peso (100-900) y en anchura (62-125 %): **ensanchada (112-118 %)** en titulares y cifras, la
proporción del torreón; a su anchura normal en el texto. Una sola familia, sin serif. Tiene €, ñ, tildes, « » y cifras
tabulares. Respaldo mientras carga: «Archivo reserva» (Arial con métricas ajustadas).

### Los colores (`css/base.css`; `node scripts/paleta.mjs`: todas las parejas llegan, WCAG y APCA)

| Uso | Color |
|---|---|
| El azul del logo: portada, #lugar, pie, menú, cookies, el foco y los botones en lo claro | `#002A51` |
| El arena del logo: las líneas sobre el azul (5,9:1) / aclarado, botón sobre el azul (texto azul, 9,1:1) / para texto sobre lo claro | `#B3A385` · `#D8CCAE` · `#6B5D41` |
| Fondo de la página (piedra clara) / tramo alterno / cajas | `#EEEDE8` · `#E3E0D7` · `#F8F7F3` |
| Texto (el azul llevado casi a negro) / secundario | `#0F1B2B` · `#485262` |
| De la casa, con mesura: el salmón de la fachada (el bloque del apartamento con terraza), el mármol (una caja de la ficha) | `#D1B7A0` · `#E8E3D8` |
| La piedra del portal y la forja (variables para Lugar) | `#B4AC9C` · `#22252A` |

Ningún texto se apaga con opacidad. Sin modo oscuro del sistema (como el resto de la cartera): la marca es su azul.

### Las fotos (`scripts/fotos.py`, `scripts/fotos-nitidez.py`)

Interiores profesionales de 1.920 × 1.281 (nitidez 0,54-0,69; el patio 0,76-1,10). De cada estancia y tipo, la más clara
de las tres plantas (las de 0,42-0,50 no se usan). Se sirven a 720, 1.280 y 1.920: cada `<img>` lleva su ancho natural en
`--nat` y ni la página ni el visor la pasan de ahí. Gradación suave y común: el morado de sofás y cabeceros un 22 % menos
saturado y el amarillo un 18 % menos, algo del tinte cálido fuera; nada se falsea. La asignación por tipo está
**deducida** (A = Estudio, B = Superior, C = 1 dormitorio, 1C = con terraza): por confirmar. Fuera: `La_Revoltona` y
`Playa_Poo` (marca de agua de Turismo Asturias), sellos, Porto Novo, los números de maqueta; la entrada va entera.

## Las secciones (cada una sirve para decidir o reservar)

1. **Portada** «Cruzar el arco» (arriba).
2. **La casa** («Calle Mayor, 6»): el edificio, la fachada (a su tamaño, 809 px como mucho) y el portal por dentro; cifras
   grandes (9 apartamentos, 4 tipos, 4,8 en Google con 160 opiniones, 2 min al puerto); recepción e idiomas; los premios
   con su año, discretos (Booking 9,6 en 2016 y 2020; Travelmyth, top 10 de Llanes en 2020; Tripadvisor 4,9 con 14).
3. **Cuatro maneras de quedarse**: «¿Cuál es el vuestro?» (pareja → Estudio; teletrabajo → Superior; con un niño →
   1 dormitorio; con perro → «no se admiten mascotas»). Cada tipo con su composición: el Estudio con la foto a la
   izquierda, el Superior a la derecha, el de un dormitorio con la foto a lo ancho y el texto en dos columnas, y el de
   terraza sobre el salmón de la fachada. Cifras (personas 2 + 2 en el sofá cama, por confirmar; dormitorios; camas;
   cocina), cuántos hay y en qué planta (por confirmar), la **galería por estancias** (índice que marca la que se ve, fotos
   sin marco a la misma altura; el visor abre por nombre) y «Ver fechas», que lleva al buscador con ese tipo.
4. **Lo que tienen todos**: ficha en cuatro grupos con iconos y detalle (la cocina, para dormir y estar, el baño y la
   casa, el edificio). Aparte, **Condiciones**: entrada desde las 16:00 y salida hasta las 12:00 en grande; parking a
   130 m bajo reserva, 15 €/día (con «Ver cómo se llega»: sus fotos con flechas); supletoria 15 €/día; sin mascotas; no
   se fuma. Estancia mínima, cancelación y temporadas: por confirmar.
5. **A un paso de todo** (`#cerca`, `js/cerca.js`): sus palabras, medidas. Los arcos del logo (la puerta, la banda, el
   arco exterior y uno más con el mismo paso) son **anillos de minutos andando desde el portal**: 2, 5, 8 y 15 minutos.
   En cada arco, los sitios que caen ahí (repartidos a lo largo del arco por orden de minutos: no es un mapa). Tocar uno:
   su ficha con los minutos, los metros y la ruta andando en Google Maps. Fuera del último arco, **en coche** (de 13 min
   a Gulpiyuri a 1 h 12 a los Lagos). Sin JS, en «Sobria» y en el móvil (debajo del dibujo): la lista por anillos.
6. **Entre el mar y los Picos** (`#lugar`, módulo de Lugar 3D): el texto de la Web con las cifras de
   `data/lugar-vistas.json` (el Sablón a 0,3 km; el Pico Turbina, 1.318 m, a 7,5 km; el Naranjo, 2.518 m, a 24,9 km; Torre
   Cerredo, 2.649 m, a 26 km). Respaldo de la Web: los hitos por grupos con su distancia en línea recta.
7. **Reservar directo** (`js/reserva.js`): «Directo suele salir más barato» con la comprobación (1-dic-2026, 8-10 dic, dos
   personas: 80 € en su web, 104 € en Booking), sin prometer descuento. Buscador propio (calendario, adultos, niños, tipo)
   que **crea el iframe de su Amenitiz real solo al pedirlo** con las fechas por URL; «Abrir en pestaña nueva» siempre a
   la vista; el aviso «Es el motor de reservas real…». Alternativa: teléfono, WhatsApp y correo, con las fechas y las
   personas ya escritas en el mensaje.
8. **Cómo llegar**: en coche desde Oviedo (1 h 18), Santander (1 h 04) y el aeropuerto de Asturias (1 h 30) (OSRM); dónde
   parar a descargar (su enlace de Maps, a 135 m del portal); el parking; FEVE (7 min) y autobuses (7 min); dirección,
   teléfonos y correo; el mapa de Google solo al pulsar.

Pie (azul): **el torreón terminado** (banda y puerta llenas, como en su logo), el lema, dónde, reservas, registro
AT-852-AS con el logo original, legales y créditos. Legales (`scripts/legales.mjs`) con el titular de su aviso legal
(Apartamentos Turísticos San Patricio, S.L., B52517802) «por confirmar con el titular». Aviso de cookies. 404: el torreón
con la puerta vacía.

## Datos (cómo se rehacen)

```
python -I -X utf8 scripts/fotos-nitidez.py      # nitidez de ref/origen → ref/raw/nitidez.json
python -I -X utf8 scripts/fotos.py              # fotos → img/fotos/ (720/1280/1920, gradación común) + fotos.json
python -I -X utf8 scripts/portada-preparar.py   # el portal recortado y gradado → ref/raw/portada/, data/portada.json
node scripts/portada-exportar.mjs                # el portal en AVIF/WebP/JPG (192 y 288) → img/portada/ (sharp)
python -I -X utf8 scripts/marca.py              # el redibujo, favicons, iconos, logo original, img/og.jpg, muestrario
python -I -X utf8 scripts/fuentes.py            # Archivo → fuentes/ y css/fuentes.css
node scripts/iconos.mjs                          # Phosphor «light» (MIT) → partes/iconos.html
node scripts/cerca-buscar.mjs                    # candidatos de OSM → ref/raw/cerca-osm.json (solo para elegir ids)
node scripts/cerca-rutas.mjs                     # OSRM desde data/lugar-casa.json → data/cerca.json
node scripts/legales.mjs                         # *.src.html de las legales y el 404
node scripts/paleta.mjs                          # contraste WCAG + APCA (sale con 1 si algo no llega)
node construir.mjs                               # partes + datos + marca → *.html; versionar.mjs pone ?v=<huella>
node verificar.mjs                               # Playwright, puerto 9041 (PUERTO=… si está ocupado)
```

- **Cambiar los arcos o el torreón**: las medidas, arriba de `scripts/marca.py` (eje, radios, trazo, curvas de las
  almenas). `marca.py && node construir.mjs`: la portada, «A un paso de todo», el pie y el 404 leen `marca/logo.json`.
  El grueso de la línea en la portada es `TR` en `construir.mjs` y `.traza` en `css/estilos.css`.
- **Cambiar el recorte del portal**: `RECORTE` en `scripts/portada-preparar.py` (mantener la proporción 0,706 de la
  puerta), luego `portada-exportar.mjs`, `marca.py` (la og) y `construir.mjs`. Si el recorte crece, el tope de 288 px
  (`.arte__portal` y `kPuerta` en `js/portada.js`) pasa a ser su nuevo ancho.
- **Si Lugar cambia el portal**: `node scripts/cerca-rutas.mjs && node construir.mjs` (las cifras de la portada, la casa,
  «A un paso de todo» y cómo llegar salen de ahí).
- **Las cifras de #lugar**: `data/lugar-vistas.json` de Lugar; `construir.mjs` las copia tal cual.

## Módulos y contrato con Lugar 3D

| Módulo | Agente | Hueco | Ficheros |
|---|---|---|---|
| `portada` | Web | `section.portada[data-modulo="portada"]` (respaldo: el mismo HTML, quieto) | `js/portada.js` |
| `cerca` | Web | `.cerca__fig[data-modulo="cerca"]` (respaldo: la lista por anillos) | `js/cerca.js` |
| `reserva` | Web | `.reserva[data-modulo="reserva"]` (respaldo: el enlace a su motor) | `js/reserva.js` |
| `lugar` | Lugar 3D | `#lugar [data-modulo="lugar"]` (respaldo de la Web: los hitos con su distancia) | `js/lugar.js`, `js/lugar/`, `css/lugar.css`, `img/lugar/`, `data/lugar*.json` |

`Llanes.<mod>.montar(el, { movimiento, densidad, webgl })` → `{ destruir() }`. `main.js` monta la portada al cargar y el
resto al acercarse (900 px); si un módulo falla, vuelve su respaldo. `js/ahora.js` va el primero: `Llanes.ahora()` con
`?fecha=` y `?hora=`. Eventos: `llanes:resize` (resizes de verdad, no la barra del móvil) y `llanes:densidad` (`'villa'`
o `'sobria'`). Variables comunes en `css/base.css`; `#lugar` es azul y redefine dentro las de texto (`.azul, #lugar`).
Ningún antepasado del módulo de Lugar lleva `overflow`, `transform` ni `filter` (lo comprueba `verificar.mjs`). La Web no
carga Three.js. Puerto de la Web: **9041**.

## Mando de densidades (solo con `?revision`)

`index.html?revision` enseña «Versión: **Villa** / **Sobria**» y «Logo» (el original y el redibujo) abajo a la izquierda
(se aparta mientras está el aviso de cookies). Sin `?revision` no existe. No guarda nada en el navegador (va en la
dirección: `&densidad=sobria`).

- **Villa** (cargada): los arcos se dibujan al cargar, el cruce del arco al bajar, el remate en arco de las fotos de
  cabecera, la línea doble entre secciones y el dibujo de «A un paso de todo».
- **Sobria**: el arco solo donde significa algo (la portada quieta, el foco, el pie); fotos sin remate, sin línea doble
  y, en «A un paso de todo», la lista en vez del dibujo. **Añade** la tabla «Los cuatro, de un vistazo» (tipo, cuántos,
  dormitorio, camas, lavadora, terraza). Lugar 3D recibe `densidad: 'sobria'`.

### Receta de borrado (antes de enseñársela al cliente como web suya)

1. `partes/cabeza.html`: borrar desde `// MANDO DE MAQUETA` hasta `// fin del MANDO DE MAQUETA`.
2. `partes/pie.html`: borrar desde `<!-- MANDO DE MAQUETA` hasta `<!-- fin del MANDO DE MAQUETA -->`.
3. `index.src.html`: borrar desde `<!-- MANDO DE MAQUETA` hasta `<!-- fin del MANDO DE MAQUETA -->` (la tabla de «Sobria»).
4. `js/main.js`: borrar el bloque `/* ============ 12. MANDO DE MAQUETA` … `/* fin del MANDO DE MAQUETA */`.
5. `css/estilos.css`: borrar desde `/* ============ MANDO DE MAQUETA` hasta `/* fin del MANDO DE MAQUETA */`.
6. `node construir.mjs && node verificar.mjs` (el bloque 1 comprueba esta receta sobre copias en memoria). Quedan reglas
   con `:not(.densidad-sobria)` en el CSS de la portada: sin el mando, esa clase no se pone nunca y no estorban.

## Nivel (§5 bis) y «no repetir» (§3 bis)

- **Fórmula rota**: sin cortina, sin pila sticky, sin marquesina, sin cursor propio, sin letra a letra, sin botones
  magnéticos, sin GSAP ni Lenis. **Pieza propia**: los arcos de su logo, que en la portada enmarcan el portal real y se
  cruzan al bajar, y que en «A un paso de todo» son anillos de minutos andando desde ese mismo portal.
- **Gesto táctil del hero**: arrastrar sobre los arcos los desplaza en profundidad (paralaje con muelle); el scroll
  vertical sigue siendo de la página (probado con toques reales por CDP).
- **El objeto se completa en el pie**: el torreón de la portada, en línea y con el portal dentro, cierra en el pie
  terminado, con la banda y la puerta llenas como en su logo.
- **Foco con la forma del motivo**: un arco de medio punto a línea doble (azul sobre lo claro, arena sobre el azul).
- **Menú §5 bis**: **dato real** (las distancias medidas desde su portal y la fecha de prueba común con Lugar) y el
  **titular sin esperar a la letra** (el LCP es texto con la letra de respaldo y el portal precargado).
- **No repetir** (otras webs asturianas): no hay ventanas que se abren (María Felisa), ni casa en una ventana con
  persiana (La Capitana), ni ruta a pie con edificios del Catastro (La Capitana), ni ruta en coche por el aire (Veredas),
  ni día→noche (Veredas), ni marea, barco o «llegar a puerto», ni greca, regla de km, bandas de color, horizonte-brújula,
  fachada por plantas (los nueve apartamentos van **por tipo**, no por planta), reflejos, placas talladas, 360° desde un
  balcón, portilla que gira ni llavero. El arco no se abre como ventana ni baja como persiana: se cruza.

`node scripts/repeticion.mjs ../apartamentos-turisticos-llanes-web` (desde `plantillas-negocios-web`, 2026-12-01): en las
últimas diez webs no domina ninguna pieza (la serif editorial, en 2 de 10). **Esta web no usa ninguna del kit: repite 0
de las dominantes (tope 2).** «Crema + acento chillón»: no (piedra clara `#EEEDE8` y acento tranquilo).

## Rendimiento

Medido el 2026-12-01 en `verificar.mjs` (bloque 12: 412 × 915, DPR 2,6, CPU ×4, 4G lenta 1,6 Mb/s y 150 ms, texto con
gzip como en GitHub Pages, **3D vacío**, con movimiento):

- **LCP 1,96 s** en la pasada final (1,88 s en otra; el titular, y el portal se pinta a la vez). **CLS 0.** Tareas largas: 104 y 221 ms. Todo lo que pide la portada (HTML, CSS, letra,
  portal y JS) llega antes de 1,2 s; el resto es CPU. Las secciones de abajo llevan `content-visibility: auto`: antes de
  ponerlo el LCP era **2,7 s** (una tarea larga de ~570 ms al cargar). **INP sin medir.**
- El portal no espera a letras ni a JS: `<picture>` AVIF/WebP/JPG, `fetchpriority="high"` y precarga. Los arcos son SVG
  en el HTML. El pasillo de mármol del cruce se pide después de `load`.
- El cruce: solo `transform` y `opacity`, un rAF por fotograma y solo mientras la portada está en pantalla; el muelle del
  gesto se para solo cuando llega a reposo. Al bajar cruzando el arco con la CPU ×4: mediana 33 ms y p90 34 ms por paso
  (dos fotogramas). Sin canvas en la Web.
- **Ojo**: `js/lugar.js` se sirve vacío en la prueba; el 3D real de Lugar añade su peso al cargar (sus cifras, en
  `LUGAR.md`). Volver a medir con todo.

## Verificación

`node verificar.mjs` (puerto 9041, una pasada completa: **151 bien, 0 mal** el 2026-12-01; registro en `ref/raw/verificar-final.log`). Trece bloques: archivos,
textos, datos, cifras y contrato (marca, portal, fotos prohibidas, las cifras de OSRM y de Lugar iguales en toda la web,
receta de borrado, paleta); la portada quieta a cinco tamaños (azul y arena, el portal ≤ 288 px dentro del arco, «Ver
fechas» en la primera pantalla, texto y dibujo sin pisarse, sin desborde, ninguna foto ampliada); la casa, los cuatro
tipos, «¿Cuál es el vuestro?», la galería y **cada** foto en el visor; la ficha y las condiciones; «A un paso de todo»
(cada sitio con sus minutos y su ruta); el hueco del 3D sin pintar WebGL; el buscador y el iframe de Amenitiz con las
fechas por URL (**Amenitiz cortado con `route.abort()`**); cookies y mapa; móvil; sin JS, legales y 404; el foco y el
mando; rendimiento; y, con movimiento, los arcos que se dibujan de fuera hacia dentro, el cruce, el gesto con ratón y con
dedo, y el pie.

## Qué mirar en Chrome

**Nadie ha visto la web pintada**: las pruebas miden comportamiento, no aspecto (sin capturas, por las reglas del PC). Lo
único mirado a ojo: el redibujo del logo (`ref/raw/marca-muestrario.png`), la gradación de dos fotos
(`ref/raw/gradacion-muestra.jpg`), el recorte del portal y la og (`img/og.jpg`), rasterizados con Python.

1. **La portada** a 1280 × 800, 1920 × 1080 y en el móvil: el equilibrio entre el titular y los arcos; el grueso de la
   línea arena (¿fina o gruesa?); si el portal se lee dentro del arco pequeño (a 1280 mide ~170 px).
2. **El dibujo al cargar** (de fuera hacia dentro, ~2,5 s en total): ¿se hace largo?
3. **El cruce del arco** bajando con la rueda y con el dedo: que no maree, que el pasillo de mármol aparezca limpio y que
   «La casa» entre bien después. Si sobra, `?revision` → «Sobria».
4. **El gesto** sobre los arcos (ratón y dedo): ¿se nota lo justo?
5. **Los cuatro tipos**: que no parezcan cuatro tarjetas iguales; el remate en arco de las fotos de cabecera; el bloque
   salmón del de terraza.
6. **A un paso de todo**: que las etiquetas no se pisen entre sí ni con los arcos (en escritorio; en el móvil van sin
   etiqueta y con la lista debajo).
7. El **foco** con Tab (arco a línea doble) y el pie con el torreón terminado.

## Decisiones tomadas (y por qué)

- **La portada sobre el azul, no sobre una foto**: la marca es su logo y su azul; la única foto es el portal, a su tamaño.
- **La banda del logo como línea doble** en la portada (dos arcos finos) y llena en el pie: así se dibuja al cargar y el
  pie la cierra terminada, como el logo.
- **El portal en la puerta, recortado con la proporción de la puerta del logo** (288 × 406) para que el arco de piedra
  quepa entero bajo el medio punto, con las placas: el recorte se ve nítido (0,75) a su tamaño.
- **El cruce acaba en el pasillo de mármol** (`ENTRADA02` entera, sin recortar las fotos antiguas de la pared).
- **Cifras de OSRM, no las suyas**: al puerto 94 m (2 min; ellos dicen 150 m) y al Sablón 306 m (5 min; ellos dicen
  250 m). El «puerto» es el muelle (calle El Muelle), donde empieza la dársena. El parking: **130 m, su dato** (el punto de
  su enlace de Maps queda a 60 m andando: a PENDIENTES).
- **Los anillos de «A un paso de todo»**: 2, 5, 8 y 15 minutos (los cortes caen donde se agrupan los sitios); el cuarto
  arco sigue el paso de los del logo. Los sitios, repartidos a lo largo de su arco por minutos, no por rumbo: no es un
  mapa. Las etiquetas, cortas («Puerto Chico», «Toró»); el nombre entero, en la ficha.
- **Hasta el punto de OSM más cercano al portal** (la orilla de la playa, el arranque del paseo, el muro de la iglesia).
  San Antolín y los Bufones de Pría, hasta su aparcamiento (a la playa, OSRM entraba por pistas).
- **Personas: «2 + 2 en el sofá cama (por confirmar)»**: Turismo Asturias da 36 plazas con 18 supletorias para los nueve.
- **Iconos de Phosphor** (MIT), no dibujados a mano: el encargo dice «iconos propios» y la skill pide una librería.
- **Sin mando de paleta**: es una propuesta para un negocio real con su color (el azul de su logo), como La Capitana.
- **Lugar en coche a los Lagos**: con la nota de que en temporada la subida se restringe (consultar), sin fechas
  inventadas.
- **Sin fotos de paisaje**: las de su web llevan marca de agua de Turismo Asturias; el 3D de Lugar hace ese papel.
