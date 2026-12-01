# Lugar 3D · «Entre el mar y los Picos»

Notas del agente Lugar 3D: fuentes, licencias, cifras para Web y trampas.

## Avance (agente Lugar 3D)

Actualizado: 2026-12-01, terminado (falta que Álvaro lo vea pintado: **nadie ha visto el 3D pintado**).

**Hecho**
- El portal → `data/lugar-casa.json` (`scripts/lugar-casa.py`; prueba a ojo `ref/raw/lugar-casa-orto.jpg`).
- Los hitos → `data/lugar-vistas.json` (`scripts/lugar-vistas.py`): 40 hitos con cota, km y si se ven.
- Datos del 3D y del plan B → `img/lugar/` (19 ficheros, 1,7 MB), `data/lugar-escena.json`, `data/lugar-perfil.json`
  (`scripts/lugar-datos.py`; comprobación `ref/raw/lugar-datos-comprobacion.jpg`).
- `js/lugar.js`, `css/lugar.css`, `vendor/three-0.160.0.module.min.js`, `scripts/lugar-prueba.html`,
  `scripts/lugar-prueba.mjs` (**72 bien, 0 mal**) y `scripts/lugar-sol.mjs` (±0,011° contra JPL Horizons).

**A medias**: nada.

**Siguiente paso**: que Álvaro lo mire en su Chrome («Qué mirar», abajo).

**Procesos en marcha**: ninguno (la prueba cierra su Chromium y su servidor al acabar).

## Para Web: las cifras (ya están; úsalas tal cual)

| Qué | Cifra | Campo |
|---|---|---|
| El portal | **43,420481, −4,754594** · cota **8 m** (MDT05) | `lugar-casa.json` `lat`, `lon`, `cota` |
| Catastro | parcela **8091803UP5089S** (204 m²; 8 inmuebles; las plantas 1.ª, 2.ª y 3.ª, «vivienda» de **2013**) | `catastro`, `parcela`, `inmuebles` |
| Fachada | mira al **342° (nornoroeste)**, a la Calle Mayor; fachada de ~11 m; la calle, ~3 m de ancho delante del portal | `rumbo_fachada`, `fachada`, `calle` |
| Las dos coordenadas de `DATOS` | la de **su web** (43,420479 −4,754548) cae **dentro** de la parcela, a 3,7 m del portal; la de **Turismo Asturias** (43,420470 −4,754626) **no cae en ninguna parcela** (en la calle, a 2,9 m) | `gps` |

**Distancias en línea recta desde el portal** (`lugar-vistas.json`, `km_linea_recta`). Para «A un paso de todo» valen
las de OSRM a pie que mide Web; estas son **en línea recta** y así lo dice el 3D («del portal, en línea recta»).

| Hito | Tipo | Distancia | Cota | Rumbo | Se ve (relieve) |
|---|---|---|---|---|---|
| El puerto (la dársena) | costa | 190 m | 6 m | 94° | aire y calle |
| Playa del Sablón | playa | 300 m | — | 32° | aire |
| Paseo de San Pedro | costa | 440 m | 27 m | 347° | aire |
| Faro de Llanes | costa | 530 m | 12 m | 94° | aire y calle |
| Los Cubos de la Memoria | costa | 560 m | — | 80° | aire |
| Playa de Puerto Chico | playa | 600 m | — | 107° | aire |
| Playa de Toró | playa | 980 m | — | 114° | aire |
| Cue · Poo · Playa de Poo | pueblo/playa | 1,87 · 2,35 · 2,6 km | | | aire |
| La Pereda · Andrín · Porrúa | pueblo | 2,77 · 3,34 · 3,86 km | | | |
| Playa de La Ballota · Playa de Andrín | playa | 3,43 · 3,92 km | | 105° | |
| Celorio · Playa de Palombina · Playa de Borizo | pueblo/playa | 4,54 · 4,64 · 5,03 km | | ~287° | aire |
| Barro · Niembro · Torimbia · Posada de Llanes · San Antolín | | 6,21 · 7,41 · 8,24 · 8,77 · 9,61 km | | | |
| **Playa de Gulpiyuri** | playa | **11 km** | | 286° | aire |
| Nueva | pueblo | 15,1 km | | | aire |
| **Bufones de Pría** | costa | **18,7 km** | 16 m | 283° | no (lo tapa la costa) |
| Pico Castiellu | cumbre | 3,43 km | 385 m | 180° | aire y calle |
| **Pico Turbina** (Sierra del Cuera; OSM «Torbina») | cumbre | **7,47 km** | **1.318 m** | 190° | aire |
| Pico Haba · Cabeza Ladesna · Cabeza Liño · Cabeza Piedrallacia | cumbre (Cuera) | 7,07 · 7,71 · 8,2 · 8,36 km | 1.162 · 1.234 · 1.178 · 1.237 m | | aire |
| **Picu Urriellu (Naranjo de Bulnes)** | cumbre | **24,9 km** | **2.518 m** | 192° | aire |
| Pico de los Cabrones · Morra de Lechugales | cumbre | 25,5 · 25,6 km | 2.560 · 2.444 m | | aire |
| **Torre Cerredo** (lo más alto de los Picos) | cumbre | **26,0 km** | **2.649 m** | 198° | aire |
| Pico Tesorero · Peña Vieja · Torre de Llambrión | cumbre | 27,6 · 27,8 · 28,7 km | 2.569 · 2.614 · 2.647 m | | Peña Vieja, aire; los otros, no |
| Peña Santa de Castilla | cumbre | 29,5 km | 2.596 m | 215° | aire |

«Se ve»: sobre el relieve desnudo (MDT05/MDT25, curvatura con refracción k = 0,13) desde **«aire»** (el último punto
del vuelo: 2 km al norte del portal, sobre el mar, a 700 m) y desde **«calle»** (el portal a 1,6 m; en la calle las casas
tapan casi todo, así que «calle» solo dice que el relieve no lo tapa). **Desde la calle no se ve ninguna cumbre de los
Picos: el Cuera las tapa.** Desde el aire asoman 6 de las 8 de la lista.

Frase segura para el texto de la sección: «Del portal al mar, 300 metros; a la cumbre más alta de los Picos de Europa,
26 kilómetros» (en línea recta).

## La casa (`data/lugar-casa.json`)

1. **Catastro por dirección** (`Consulta_DNPLOC`, «CL MAYOR 6, LLANES»): una sola parcela, **8091803UP5089S**, con 8
   inmuebles: en planta baja, tres locales (uno de 1890, «ocio y hostelería») y una vivienda pequeña; **las plantas 1.ª,
   2.ª y 3.ª, un inmueble cada una («vivienda», 2013, 177 m² la 1.ª)**. Cuadra con «nueve apartamentos de nueva
   construcción, agosto de 2013, en tres plantas».
2. **Catastro por coordenadas** (`Consulta_RCCOOR`): la de su web cae en esa parcela; la de Turismo Asturias, en ninguna.
3. **Direcciones INSPIRE del Catastro** (`wfsAD`): el punto **«Entrance» de CL MAYOR 6** está en 43,420481 −4,754594,
   sobre el lindero norte de la parcela (a 0,7 m). Los impares (1, 3, 5, 7) están al otro lado de la calle: la Calle
   Mayor pasa por delante, por el norte. **Ese punto es el portal**: algo al oeste del centro de la fachada, como en la
   foto (peluquería a la izquierda, portal, comercio con toldo a la derecha).
4. **Ortofoto PNOA z20** (`ref/raw/lugar-casa-orto.jpg`): el tejado del edificio y la calle estrecha delante, en sombra.
5. **Edificio** (`BuildingPart`): un cuerpo de 4 alturas (baja + 3) de 164 m², un núcleo de 13 m² (escalera/ascensor) y
   un cuerpo trasero de 2 alturas.

## Qué hace el 3D

Un vuelo que avanza con el scroll (escenario `position: sticky` en una pista de 600 vh, 500 en el móvil; sin GSAP ni
secuestro del scroll; botón **«Saltar el vuelo»**, lo primero que encuentra el teclado, y **«Ver el corte»**). Cinco
fases, con botones abajo para ir a cada una. La cifra grande es **la distancia en línea recta del portal a lo que se
mira**; debajo, el título y una línea con las cifras.

| Scroll | Fase | Cámara | Cifra |
|---|---|---|---|
| 0 – 12 % | **El portal** · «Calle Mayor, 6» | delante de la fachada, sobre la calle, a 50 m, mirando abajo al portal (marca en los colores del logo). Sube | 0 m |
| 12 – 30 % | **El puerto y el mar** | sube sobre el casco (190–280 m) y gira al norte: el puerto, el Sablón, San Pedro, los Cubos, el mar | 190 m |
| 30 – 56 % | **La costa hacia poniente** | sobre el mar al norte de San Pedro (360–440 m), mirando al oeste: Poo, Celorio, Niembro, Gulpiyuri, Pría | 11 km |
| 56 – 76 % | **La Sierra del Cuera** | gira a la izquierda hacia el sur subiendo a 600–725 m: la pared del Cuera detrás de la villa | 7,5 km |
| 76 – 100 % | **Los Picos de Europa** | empuje lento hacia el sur hasta 2 km al norte del portal, a 700 m: la villa abajo, el Cuera y, por encima, los Picos | 26 km |

- **Rótulos** (HTML, proyectados): los de cada fase (`rotulosDe`), con prioridad a lo que nombra el texto; solo si caen en
  el encuadre y el relieve no los tapa (se comprueba en el navegador con el mismo relieve que se pinta); 5 como mucho (3
  en el móvil) y sin pisarse (si chocan, el rótulo sube un piso). «Calle Mayor, 6» sale siempre que se ve. El Naranjo de
  Bulnes se rotula como «Naranjo de Bulnes» con «Picu Urriellu · 2.518 m · 25 km» debajo.
- **Relieve a escala real** en cinco mallas anidadas (cada una deja hueco a la más fina, con una celda de solape, faldón y
  `polygonOffset`): **casa** ±160 m a 2,5 m · **villa** 2,2 × 1,4 km a 5 m · **valle** 10 × 14 km a 40 m (la costa de Poo a
  Andrín y la cara del Cuera) · **picos** 22 × 15 km a 60 m (los tres macizos) · **lejos** 48 × 41 km a 200 m. En el móvil y
  `?ligera`, el doble de paso. Sin curvatura en el 3D (a 26 km bajaría ~45 m); el cálculo de lo que se ve sí la lleva.
- **Ortofoto PNOA** en cada malla: 0,2 m/px en la casa, ~1 m/px en la villa, ~10 m/px en el valle, ~14 m/px en los Picos,
  ~55 m/px lejos. Se aclara un poco en los oscuros (trae las sombras del día del vuelo; las de ahora las pone el relieve).
- **El mar**: plano a −0,6 m, color medio del mar abierto en la ortofoto (`#1e4e6a`). Junto a la orilla (160 m) el relieve
  se queda a 0 y se ve la ortofoto (espuma, dársena); más lejos baja a −4 m bajo el plano.
- **Edificios**: 2.395 partes del Catastro (`BuildingPart`) en la caja de la villa, a 3 m por planta (hasta 7), muros
  claros con ventanas, cubierta plana del color de su tejado en la ortofoto. **El edificio del portal**, con el color de
  `--fachada`. Son volúmenes: no hay tejados inclinados ni fachadas reales.
- **Sol y luna de ahora** (`Llanes.ahora()`, con `?fecha=` y `?hora=`): NOAA (validado contra JPL Horizons en el portal:
  ±0,011°), cielo por la altura del sol, sol y luna dibujados (con su fase), estrellas. **Sombra del relieve** calculada en
  el navegador en tres rejillas (valle a 80 m, Picos a 200 m, lejos a 400 m; la mitad en el móvil), por tandas de 9 ms y
  solo cuando cambia el sol: el Cuera echa sombra sobre el llano con el sol bajo (21-dic 17:20: 12 % del valle al sol).
  **Sombra de los edificios**: mapa de sombras fijo de ±240 m alrededor del portal (solo escritorio, sin `?ligera`).
- Sin ruta seguida por el aire, sin 360° desde un balcón, sin agua animada.

### Plan B (en el mismo hueco)

**El corte del mar a los Picos**: el terreno de norte a sur por el portal, hacia el Naranjo de Bulnes (rumbo 192°), del
mar (3 km al norte) a 30 km, con **la altura ×3** (dicho en el propio dibujo). Las cumbres en su distancia y su cota
(triángulos huecos las que quedan a más de 1,5 km de la línea), el portal marcado. Encima, cuatro cifras (300 m al
Sablón · 11 km a Gulpiyuri · 7,5 km al Cuera · 26 km a Torre Cerredo); debajo, los 40 hitos en cuatro grupos (el mar y la
costa, pueblos, Sierra del Cuera, Picos de Europa): cada uno es un botón que dice su distancia, rumbo, cota y si se ve
(«Se ve desde el aire, sobre el mar; desde la calle, no») y lo marca en el corte. Una nota: «Desde la calle, la Sierra del
Cuera tapa los Picos…». En el móvil el corte se desliza dentro de su marco (720 px de ancho mínimo; la página no).

| Caso | Qué se ve |
|---|---|
| Escritorio con WebGL2 | la pista del 3D desde el principio; mientras carga, **el corte dentro del escenario**; el 3D se enseña al llegar las texturas y la primera sombra (o a los 9 s) |
| Móvil (≤ 820 px o puntero grueso) o ahorro de datos | plan B + botón **«Ver el vuelo en 3D · descarga 1,4 MB»** (Three.js, la escena y las imágenes no se piden hasta pulsar) |
| `prefers-reduced-motion`, `movimiento: false`, `densidad: 'sobria'`, sin WebGL2, `?sin-webgl` | plan B, sin botón |
| `?ligera` | mallas y ortofotos «baja», sin sombras de los edificios, DPR 1; si el navegador pinta sin tarjeta gráfica, plan B |
| `navigator.webdriver` (Playwright) | plan B siempre; `?lugar=3d` lo fuerza (no usarlo con WebGL de verdad en pruebas) |
| Si falla la carga o se pierde el contexto | vuelve solo al plan B |
| Si fallan los datos del plan B | se repone el respaldo de Web |

**Calidad automática**: si la media de 50 fotogramas pasa de 30 ms, baja a DPR 1; si sigue, quita las sombras de los
edificios y pasa a DPR 0,8. Se pinta solo cuando algo cambia; fuera de pantalla no pinta. `?fps` enseña fps, calidad,
DPR, altura de la cámara, triángulos, llamadas y sol. Sin `transmission`, sin `RectAreaLight`, sin bloom (el sol es un
halo dibujado), sin `ShaderMaterial` propio (Lambert parcheado), colores en sRGB (`'#hex'`). ~770.000 triángulos en
escritorio (11 llamadas), ~232.000 en el móvil y `?ligera`.

## Para Web: cómo se monta

1. **Cargar** `css/lugar.css` en el `<head>` y `js/lugar.js` con `defer`, después de `js/ahora.js`. **Three.js no lo
   cargas tú**: `lugar.js` lo pide con `import()` a `vendor/three-0.160.0.module.min.js` (copia propia, r160, MIT,
   655 KB) solo cuando hace falta. Sin import map ni CDN.
2. **Montar**: `Llanes.lugar.montar(el, { movimiento, densidad, webgl })` → `{ destruir(), estado(), ver3d(), verPlano(),
   irA(fase) }` (`irA(0…4)`: a cada fase; en el plan B, a su grupo de hitos). `densidad: 'sobria'` = plan B. Escucha
   `llanes:densidad` (`detail.densidad` o `detail` = `'sobria'`: vuelve al corte) y `llanes:resize`.
3. **La clase raíz es `.lugar-mod`** y todo lo mío lleva prefijo `lugar__`. Si tu respaldo usa clases `lugar__…`, que no
   choquen con: `pista, escenario, hud, cifra, fase, fases, cielo, rotulo(s), planob, cifras, corte, co-*, grupos, grupo,
   nota, acciones, fuente, btn, sr, espera, lienzo, botones, creditos, fps`. El contenido del div se guarda y se repone
   al destruir.
4. **A sangre**: el módulo ocupa todo el ancho; el plan B y las fuentes se alinean con `max-width: var(--ancho)` y
   `padding-inline: var(--gutter)` (con valores de respaldo si no existen).
5. **Sticky**: `top: var(--lugar-arriba)` (por defecto `var(--cabecera)`). Ningún antepasado de
   `[data-modulo="lugar"]` puede llevar `overflow` (salvo `overflow-x: clip` en `html`/`body`) ni `transform`/`filter`.
6. **Variables que leo** (las de `#lugar`): `--fondo`, `--superficie`, `--texto`, `--texto-suave`, `--linea`, `--marca`
   (azul marino: botones, rótulo del portal, marca del portal en 3D), `--arena` (líneas, triángulos del corte, bordes),
   `--fachada` (el edificio del portal en 3D), `--foco`, `--gutter`, `--ancho`, `--cabecera`, `--letra-titular`,
   `--letra-texto`, `--letra-cifras`. **El texto de los botones va en blanco sobre `--marca`** (azul marino: contraste de
   sobra). Si `#lugar` es oscura, redefine dentro las de texto (las leo de ahí). Dentro del escenario del 3D los colores
   son fijos (texto claro con velos). **El foco de teclado es el tuyo**: el mío es un respaldo sin especificidad.
7. **Las cifras**: las de la tabla de arriba (`lugar-vistas.json`). Las mismas en toda la web; si el texto de la sección
   da distancias, que diga «en línea recta» o que use las de OSRM a pie de `#cerca`.
8. **Privacidad**: el módulo no pide nada fuera de la web. Créditos a la vista en el pie del módulo: IGN (CC BY 4.0),
   Catastro y OpenStreetMap (ODbL). Conviene repetirlos en el aviso legal o en créditos.
9. **Caché**: los `fetch` de `lugar.js` llevan la misma `?v=` que le ponga `versionar.mjs` al `<script>`.
10. **Peso** (con `defer` y carga diferida, nada entra en el LCP): `lugar.js` ~75 KB y `lugar.css` ~15 KB sin minificar ·
    plan B **27 KB** de datos · 3D escritorio **2,1 MB** (Three.js incluido) · 3D móvil o `?ligera` **1,4 MB**.
11. **`.gitignore`**: `ref/raw/lugar-cache/` pesa **57 MB** (MDT, teselas, Catastro, Overpass): fuera del repo, como dice
    el ENCARGO. Se rehace con los scripts.

## Datos (cómo se rehacen)

```
python -I -X utf8 scripts/lugar-casa.py     # el portal (Catastro + PNOA) → data/lugar-casa.json, ref/raw/lugar-casa-orto.jpg
python -I -X utf8 scripts/lugar-vistas.py   # los hitos (OSM + MDT05, visibilidad) → data/lugar-vistas.json
python -I -X utf8 scripts/lugar-datos.py ref/raw/lugar-datos-comprobacion.jpg   # alturas, ortofotos, edificios, raíl, corte
node scripts/lugar-sol.mjs                  # el sol contra JPL Horizons
node scripts/lugar-prueba.mjs               # la prueba (ver abajo); --sin-navegador: solo Node y datos
```

`scripts/lugar-comun.py` es el utillaje (el de La Capitana, con las cajas de Llanes; MDT05 pedido en 2 × 2 trozos y las
cajas del Catastro sin edificios —el mar— aceptadas como vacías). User-Agent genérico `datos-mapa-script/1.0 (uso
puntual)`. Caché en `ref/raw/lugar-cache/`. Coordenadas locales en metros **desde el portal**: x al este, z al sur, y =
cota. Alturas en PNG RGB: `(R·256 + G) / 10 − 100` m. Edificios en `lugar-escena.json` como arrays planos en decímetros
(`p` vértices por parte, `xz`, `y0`, `y1`, `c` color de cubierta, `casa` 1 = el edificio del portal). El raíl de la cámara
está en `lugar-datos.py` (`claves`): `p`, posición, rumbo y bajada de la mirada; se sube solo si pasa a menos de 30 m del
relieve o de los tejados. **El último punto del raíl es `VISTA_AIRE` de `lugar-vistas.py`** (si se cambia uno, cambiar
el otro y pasar los dos scripts).

## Fuentes y licencias

| Fuente | Servicio | Uso | Licencia |
|---|---|---|---|
| Catastro | `Consulta_DNPLOC`, `Consulta_RCCOOR`, `Consulta_DNPRC`; INSPIRE `wfsAD` (portales), `wfsCP` (parcela), `wfsBU` (BuildingPart) | el portal y la parcela; los 2.395 edificios y sus plantas | © Dirección General del Catastro (uso libre citando la fuente) |
| PNOA | WMTS `www.ign.es/wmts/pnoa-ma` (z11, z13, z14, z17, z19, z20) | suelo de las cinco mallas, color de las cubiertas, comprobar el portal | CC BY 4.0, © IGN |
| MDT05 / MDT25 | WCS `servicios.idee.es/wcs-inspire/mdt` | relieve, cotas, lo que se ve | CC BY 4.0, © IGN |
| OSM | Overpass (`maps.mail.ru`, `overpass-api.de`) | nombres y posición de cumbres, playas, costa, pueblos; muelles del puerto | ODbL, © colaboradores de OSM |
| JPL Horizons | API pública | solo validar el sol | — |
| Three.js r160 | copia en `vendor/` | el 3D | MIT |

## Trampas (de esta vez)

- **OSM no tiene este tramo de la Calle Mayor como vía** (la Calle Mayor de OSM empieza más al este, en la Plaza Cristo
  Rey; el tramo del portal no está o sale con otro nombre). La calle se ha sacado de los portales del Catastro (`wfsAD`):
  los pares al sur, los impares al norte.
- **El portal no es el centro de la parcela**: el punto «Entrance» del Catastro está en el lindero de la calle. La
  coordenada de su web cae dentro (3,7 m) y la de Turismo Asturias fuera, en la calle (2,9 m). Las dos sirven para un
  mapa; para medir, el portal.
- **El Catastro responde «No records founded» (sic) en las cajas sin edificios** (el mar): no es un error; `lugar-comun.py`
  lo guarda como vacío.
- **El MDT05 rebaja las agujas**: Urriellu 2.512 m frente a 2.518 de OSM (2.519 en los mapas), Peña Santa 2.573 frente a
  2.596. Regla: si OSM y el MDT05 (lo más alto a 60 m del nodo) están a menos de 30 m, la mayor; si no, el MDT05 con
  aviso. En el 3D la malla de 60 m las rebaja más (Cerredo, 2.583 m en la malla): el rótulo va a la cota buena + 30 m.
- **Nombres**: OSM da los pueblos en asturiano (Po, Celoriu, Barru, Niembru) y «Torbina»: en la web van en castellano
  (Poo, Celorio, Barro, Niembro, Pico Turbina) y el de OSM queda en `nombre_osm`.
- **Desde la calle no se ven los Picos**: el Cuera (1.318 m a 7,5 km) los tapa. Para verlos hay que subir: desde 1,5 km al
  norte del portal asoman ya a 600 m. Por eso el vuelo acaba sobre el mar, a 700 m, 2 km al norte.
- **El PNOA no cubre el mar abierto**: a ~2 km de la costa las teselas salen negras. No se ven: ahí el relieve está a −4 m,
  bajo el plano del mar.
- **Rótulos que se pisan**: el Naranjo y Torre Cerredo están a 6° (~110 px). Con el nombre largo («Picu Urriellu ·
  Naranjo de Bulnes») uno de los dos desaparecía: ahora el Naranjo va corto y el que choca sube un piso.
- Una de las primeras pasadas de la prueba se quedó sin fotogramas (rAF parado en Chromium sin ventana, 2 pintados en
  20 s); no se repitió en las pasadas siguientes. Si vuelve a pasar, relanzar con el PC menos cargado.

## Pruebas

`node scripts/lugar-prueba.mjs` (servidor propio en el **9042**, un solo Chromium **con WebGL desactivado**, 1280×800 y
390×844, escala 1; se cierra en `finally`; se niega a arrancar si hay otro `chrome-headless-shell` en marcha). Página:
`scripts/lugar-prueba.html` (lleva su propio `Llanes.ahora()` de prueba y variables de relleno). Última pasada
(2026-12-01): **72 bien, 0 mal**. Comprueba:

1. **Node**: el sol (21-jun: 69,9°; **contra JPL Horizons, 45 instantes de 2026: ±0,011°**), la frase del cielo, la
   interpolación del raíl, la sombra del relieve, las distancias («300 m», «7,5 km», «26 km»), las cinco fases (cifra,
   título y línea), los rótulos de cada fase y el corte en SVG.
2. **Datos**: el contrato de `lugar-casa.json` (portal a 0,7 m del lindero; su web dentro de la parcela; Turismo Asturias
   fuera; 2013) y de `lugar-vistas.json` (40 hitos; km rehechos desde el portal; cotas; ninguna cumbre de los Picos visible
   desde la calle, 6 desde el aire), el raíl (empieza mirando el portal, acaba mirando al sur 2 km al norte a 700 m), los
   edificios, el perfil, `img/lugar` sin ficheros de más, los PNG y los pesos.
3. **Plan B** (escritorio y móvil): sin lienzo y sin pedir Three.js ni la escena; cifras; el corte (14 cumbres); los
   grupos; pulsar un hito («Picu Urriellu (Naranjo de Bulnes): 25 km al sur del portal, 2.518 m. Se ve desde el aire,
   sobre el mar; desde la calle, no.»); la nota; el cielo de `?fecha&hora`; créditos; sin scroll horizontal; sin errores;
   `destruir()`; y **las cotas leídas de los PNG que usa el 3D** (portal 8,3 m, Turbina 1.307 m, Cerredo 2.583 m, el mar
   abierto a −4 m, sin escalón entre villa y valle).
4. **Escena con un `WebGLRenderer` falso** (Three.js real, no pinta): monta sin NaN ni índices fuera de rango (~770.000
   triángulos, 11 llamadas, cinco mallas); cada fase con su cifra, título y rótulos (p = 0: «0 m», «Calle Mayor, 6»;
   p = 1: Torre Cerredo, Naranjo de Bulnes, Peña Vieja, Peña Santa, Morra de Lechugales y Calle Mayor, 6); la cámara a más
   de 30 m del relieve en todo el vuelo (mínimo 48); la sombra del relieve (21-jun 13:30: todo al sol; 21-dic 17:20: 12 %;
   de noche, la luna); el Naranjo tapado desde la calle y a la vista desde el final; «Saltar el vuelo» con teclado; fuera
   de pantalla no pinta; «Ver el corte»; `destruir()`; el móvil (plan B con botón; nada pedido hasta pulsar; luego solo
   lo «baja», ~232.000 triángulos) y `?ligera`.
5. **Three.js de verdad contra un contexto WebGL de pega** (sin GPU, no pinta): recorre la escena (9 programas, 18
   shaders) sin errores ni avisos; el texto final de cada shader queda en `ref/raw/lugar-cache/shaders/`.

**No comprobado: nada se ha pintado con WebGL.** Los shaders están revisados como texto, **no compilados**. Nadie ha visto
el relieve, las costuras entre mallas, los edificios, el color del mar, la luz, las sombras, los rótulos sobre la imagen
ni los fps. Un error de GLSL solo se vería en Chrome (consola: `THREE.WebGLProgram: Shader Error`). El corte del plan B
tampoco lo ha visto nadie en el navegador (solo se ha medido: tamaño, textos, cumbres).

## Qué mirar (Álvaro, en su Chrome)

Servidor en la carpeta de la web (`python -m http.server 9042`) y abrir
**`http://localhost:9042/scripts/lugar-prueba.html?fps`** (solo el módulo) o la página de Web. Lo primero:

1. **Que se pinte** y la consola sin `Shader Error`. Con `?fps`: fps, calidad, DPR, altura de la cámara, triángulos.
2. **El portal** (el principio): la marca azul y arena sobre la Calle Mayor, el edificio en color salmón, los tejados del
   casco con su color. Que se reconozca el sitio desde arriba.
3. **El puerto y el mar**: que el mar junto a la orilla (ortofoto) case con el plano del mar más allá; la dársena.
4. **La costa**: que no haya costuras entre la malla de la villa (5 m), la del valle (40 m) y la lejana (200 m).
5. **El Cuera y los Picos** (el final): la villa abajo, la pared del Cuera y los Picos asomando por encima; los rótulos
   sobre su cumbre (Naranjo de Bulnes al 192°, Torre Cerredo al 198°).
6. **La luz**: `?fecha=2026-12-21&hora=17:15` (el Cuera echa sombra sobre el llano), `?hora=13:00`, `?hora=23:00` (noche,
   luna, estrellas).
7. **Móvil real**: el corte (se desliza en horizontal), el botón «Ver el vuelo en 3D» y que el scroll no se trabe.
8. `?ligera`: que vaya más suelto. Si va a menos de 5 fps: Chrome sin aceleración por hardware.

## Pendiente

- Que Álvaro vea el 3D pintado (nadie lo ha visto).
- Los edificios son volúmenes (cubierta plana): si desentonan de cerca, tejados a dos aguas en los pequeños.
- La anchura de la Calle Mayor delante del portal (3,2 m) sale del Catastro; en la ortofoto parece algo más ancha.
- Cotas de cumbre: Peña Santa de Castilla (2.596, de OSM; el MDT05 da 2.573) y Morra de Lechugales (2.444; MDT05 2.422):
  mirar en el mapa del IGN si se van a escribir en grande.
