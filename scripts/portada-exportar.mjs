// Portada «Cruzar el arco» · paso 2: el portal y la entrada de mármol en AVIF/WebP/JPG (sharp, de
// ../alvarotaiagu.github.io/node_modules). Nunca por encima de su tamaño.
//   node scripts/portada-exportar.mjs
// - El portal (ref/raw/portada/portal.png, 288 × 406): a 288 (su tamaño) y 192.
// - La entrada de mármol (img/fotos/entrada-*, ya gradada por fotos.py) no se toca aquí: la usa el cruce del arco.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire('C:/Users/alvar/Desktop/WEBS NEGOCIOS/alvarotaiagu.github.io/');
const sharp = require('sharp');
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const D = path.join(RAIZ, 'img/portada');
fs.mkdirSync(D, { recursive: true });
const kb = (f) => (fs.statSync(f).size / 1024).toFixed(1);
const src = path.join(RAIZ, 'ref/raw/portada/portal.png');
const { width, height } = await sharp(src).metadata();
const ANCHOS = [192, width];
for (const w of ANCHOS) {
  const dst = path.join(D, `portal-${w}`);
  const a = sharp(src).resize({ width: w, kernel: 'lanczos3' });
  await a.clone().avif({ quality: 62, effort: 6, chromaSubsampling: '4:4:4' }).toFile(dst + '.avif');
  await a.clone().webp({ quality: 84, effort: 6 }).toFile(dst + '.webp');
  await a.clone().jpeg({ quality: 86, progressive: true, mozjpeg: true }).toFile(dst + '.jpg');
  console.log(`portal-${w}: avif ${kb(dst + '.avif')} KB · webp ${kb(dst + '.webp')} KB · jpg ${kb(dst + '.jpg')} KB`);
}
const salida = { ancho: width, alto: height, anchos: ANCHOS };
fs.writeFileSync(path.join(D, 'portada.json'), JSON.stringify(salida, null, 1));
console.log('→ img/portada/portal-*.{avif,webp,jpg} y portada.json', salida);
