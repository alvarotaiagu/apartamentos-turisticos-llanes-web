/* =====================================================================
   Apartamentos Turísticos Llanes · «A un paso de todo» (módulo Llanes.cerca, de la Web)
   Los arcos concéntricos del logo, puestos alrededor del portal, son anillos de minutos andando (OSRM, data/cerca.json,
   que construir.mjs mete en #datos-cerca). Tocar o enfocar un sitio: su ficha con los minutos, los metros y la ruta en
   Google Maps. El dibujo lo pinta construir.mjs; aquí solo se le da vida. Respaldo (sin JS o en «Sobria»): la lista por
   anillos, que ya está en la página.
   Llanes.cerca.montar(el, { densidad }) → { destruir(), elegir(id) }
   ===================================================================== */
(function () {
  'use strict';
  const L = (window.Llanes = window.Llanes || {});
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

  L.cerca = {
    montar(el, op) {
      const sec = el.closest('.cerca');
      const ficha = el.querySelector('#cerca-ficha');
      let datos;
      try { datos = JSON.parse(document.getElementById('datos-cerca').textContent); } catch (e) { throw new Error('sin datos de «A un paso de todo»'); }
      const porId = new Map(datos.aPie.map((s) => [s.id, s]));
      const puntos = Array.from(el.querySelectorAll('.cerca__punto'));
      if (op.densidad === 'sobria') return { destruir() {}, elegir() {} };
      sec.classList.add('cerca-viva');
      function elegir(id) {
        const s = porId.get(id);
        if (!s) return;
        puntos.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sitio === id)));
        ficha.innerHTML = `<h3>${esc(s.nombre)}</h3><p class="cerca__grande cifra">${s.minutos}<small>min andando</small></p><p>${s.id === 'parking' ? `A ${s.metros} m, según la casa.` : `${s.metros} m desde el portal.`}${s.nota && s.id !== 'parking' ? ' ' + esc(s.nota.charAt(0).toUpperCase() + s.nota.slice(1)) + '.' : ''}</p><p><a href="${esc(s.maps)}" target="_blank" rel="noopener">Cómo ir andando (Google Maps, en otra pestaña)</a></p>`;
        el.dataset.elegido = id;
      }
      const alClic = (e) => { const b = e.target.closest('.cerca__punto'); if (b) elegir(b.dataset.sitio); };
      const alFoco = (e) => { const b = e.target.closest('.cerca__punto'); if (b && b.matches(':focus-visible')) elegir(b.dataset.sitio); };
      el.addEventListener('click', alClic);
      el.addEventListener('focusin', alFoco);
      puntos.forEach((b) => b.setAttribute('aria-pressed', 'false'));
      elegir(porId.has('puerto') ? 'puerto' : datos.aPie[0].id);
      return {
        elegir,
        destruir() {
          el.removeEventListener('click', alClic); el.removeEventListener('focusin', alFoco);
          sec.classList.remove('cerca-viva');
          puntos.forEach((b) => b.removeAttribute('aria-pressed'));
          delete el.dataset.elegido;
        },
      };
    },
  };
})();
