/* =====================================================================
   Apartamentos Turísticos Llanes · portada «Cruzar el arco» (módulo Llanes.portada, de la Web)
   - Al bajar se CRUZA el arco: la portada se fija un tramo corto (72svh: menos de una pantalla, clase .es-cruce) y el
     torreón, la banda y la puerta crecen uno tras otro alrededor de la puerta, pasan por los lados y se apagan, mientras el
     dibujo se centra en la pantalla y aparece, detrás, el pasillo de mármol del portal (img/fotos/entrada-*, que se pide
     después de cargar: no compite con el LCP). Sin secuestrar el scroll: es el scroll normal, leído en un rAF.
   - La puerta (la foto del portal) crece solo hasta su tamaño (288 px de ancho): nunca se amplía por encima.
   - Gesto con ratón y dedo (PLIEGO §5 bis): paralaje mínimo de las capas con muelle; el arte lleva touch-action: pan-y
     (el gesto vertical sigue siendo de la página). Nunca giroscopio.
   - Sin JS, con movimiento reducido o en «Sobria»: la composición quieta (el dibujo ya trazado, el portal dentro, todo a la
     vista) y la portada a su alto normal.
   Llanes.portada.montar(el, { movimiento, densidad }) → { destruir(), estado() }
   ===================================================================== */
(function () {
  'use strict';
  const L = (window.Llanes = window.Llanes || {});
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const suave = (t) => t * t * (3 - 2 * t);

  L.portada = {
    montar(el, op) {
      const arte = el.querySelector('[data-arte]');
      const capas = { torre: el.querySelector('[data-capa="torre"]'), banda: el.querySelector('[data-capa="banda"]'), puerta: el.querySelector('[data-capa="puerta"]') };
      const texto = el.querySelector('.portada__texto');
      const dentro = el.querySelector('.portada__dentro');
      const entrada = el.querySelector('.portada__entrada');
      const portal = el.querySelector('.arte__portal');
      const quietos = [];
      const on = (o, ev, fn, opc) => { o.addEventListener(ev, fn, opc); quietos.push(() => o.removeEventListener(ev, fn, opc)); };
      if (!arte || !op.movimiento || op.densidad === 'sobria') return { destruir() {}, estado: () => ({ cruce: false }) };

      /* ---------- el cruce ---------- */
      el.classList.add('es-cruce');
      const CAPAS = [['torre', 0, 7.5], ['banda', 0.12, 6], ['puerta', 0.24, 0]];
      let geo = null;
      function medir() {
        // sin transformaciones, para medir la puerta y el centro de la pantalla
        arte.style.transform = '';
        Object.values(capas).forEach((c) => { c.style.transform = ''; });
        const rp = portal.getBoundingClientRect();
        const cx = rp.left + rp.width / 2, cy = rp.top + rp.height * 0.36;
        geo = { dx: innerWidth / 2 - cx, dy: innerHeight * 0.5 - cy, kPuerta: Math.max(0, Math.min(1.2, 288 / Math.max(rp.width, 1) - 1)) };
      }
      let p = -1, pend = 0, activo = false;
      function pintar() {
        pend = 0;
        const r = el.getBoundingClientRect();
        const recorrido = Math.max(1, r.height - innerHeight);
        const np = clamp(-r.top / recorrido);
        if (Math.abs(np - p) < 0.0005) return;
        p = np;
        const E = suave(clamp(p / 0.7));
        arte.style.transform = p > 0 ? `translate3d(${(geo.dx * E).toFixed(1)}px, ${(geo.dy * E).toFixed(1)}px, 0)` : '';
        for (const [n, d, k] of CAPAS) {
          const e = clamp((p - d) / (1 - d));
          const s = 1 + e * e * (n === 'puerta' ? geo.kPuerta : k);
          capas[n].style.transform = e > 0 ? `scale(${s.toFixed(4)})` : '';
          capas[n].style.opacity = String(1 - clamp((e - 0.5) / 0.35));
        }
        texto.style.transform = p > 0 ? `translate3d(0, ${(-70 * p).toFixed(1)}px, 0)` : '';
        texto.style.opacity = String(1 - clamp(p * 2.4));
        texto.style.visibility = p > 0.45 ? 'hidden' : '';
        const o = clamp((p - 0.3) / 0.45);
        dentro.style.opacity = String(o);
        entrada.style.transform = `scale(${(1.08 - 0.08 * o).toFixed(4)})`;
        el.dataset.cruce = p.toFixed(3);
      }
      const alScroll = () => { if (activo && !pend) pend = requestAnimationFrame(pintar); };
      // solo se escucha el scroll mientras la portada está en pantalla
      const io = new IntersectionObserver(([e]) => { activo = e.isIntersecting; if (activo) alScroll(); });
      io.observe(el);
      on(window, 'scroll', alScroll, { passive: true });
      const alResize = () => { p = -1; medir(); pintar(); };
      on(document, 'llanes:resize', alResize);
      medir();
      pintar();
      // el mármol del portal, después de cargar (no compite con el LCP)
      const pedirEntrada = () => { if (entrada.dataset.src && !entrada.getAttribute('src')) { entrada.srcset = entrada.dataset.srcset; entrada.src = entrada.dataset.src; } };
      if (document.readyState === 'complete') setTimeout(pedirEntrada, 300); else on(window, 'load', () => setTimeout(pedirEntrada, 300));

      /* ---------- el gesto: paralaje mínimo con muelle ---------- */
      const PROF = { torre: 6, banda: 11, puerta: 16 };
      let tx = 0, ty = 0, x = 0, y = 0, vx = 0, vy = 0, raf = 0;
      function muelle() {
        const k = 0.09, amort = 0.78;
        vx = (vx + (tx - x) * k) * amort; vy = (vy + (ty - y) * k) * amort;
        x += vx; y += vy;
        for (const n in PROF) capas[n].style.translate = `${(x * PROF[n]).toFixed(2)}px ${(y * PROF[n]).toFixed(2)}px`;
        if (Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(vx) + Math.abs(vy) > 0.002) raf = requestAnimationFrame(muelle);
        else raf = 0;
      }
      const empujar = () => { if (!raf) raf = requestAnimationFrame(muelle); };
      on(arte, 'pointermove', (e) => {
        const r = arte.getBoundingClientRect();
        tx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
        ty = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
        empujar();
      });
      const soltar = () => { tx = 0; ty = 0; empujar(); };
      on(arte, 'pointerleave', soltar);
      on(arte, 'pointercancel', soltar);
      on(arte, 'pointerup', (e) => { if (e.pointerType !== 'mouse') soltar(); });

      return {
        destruir() {
          quietos.forEach((f) => f()); io.disconnect(); cancelAnimationFrame(raf); cancelAnimationFrame(pend);
          el.classList.remove('es-cruce'); delete el.dataset.cruce;
          [arte, texto, entrada, ...Object.values(capas)].forEach((c) => { c.style.transform = ''; c.style.opacity = ''; c.style.translate = ''; c.style.visibility = ''; });
          dentro.style.opacity = '';
        },
        estado: () => ({ cruce: true, p, gesto: { x, y } }),
      };
    },
  };
})();
