/* =====================================================================
   Apartamentos Turísticos Llanes · el buscador propio y su MOTOR REAL (Amenitiz) en un iframe (módulo Llanes.reserva).
   Receta de ../amaicha-ribadesella-web/js/reserva.js:
   - Calendario propio (dos meses en escritorio, uno en móvil), adultos (1-8), niños (0-6) y el tipo de apartamento.
   - Amenitiz acepta la búsqueda por URL (comprobado en Amaicha, 2026-11-25): …/es/booking/room?start_date=AAAA-MM-DD
     &end_date=AAAA-MM-DD&adults=N&children=N abre el motor con esas fechas y personas. El tipo NO se puede pasar por URL:
     solo cambia la pista que se enseña.
   - El iframe NO existe hasta que alguien pulsa «Buscar en su motor» o «Abrir su calendario sin fechas»: dentro van
     Google Tag Manager y las cookies de Amenitiz (lo dicen el aviso de cookies y la política). Lo que se reserve dentro
     es REAL. «Abrir en pestaña nueva» está siempre a la vista, también si el iframe falla.
   - La alternativa (WhatsApp y correo) lleva escritas las fechas y las personas elegidas.
   Llanes.reserva.montar(el) → { destruir(), estado, urlMotor(), abrir(conFechas), tipo(id), fechas(a, b) }
   ===================================================================== */
(function () {
  'use strict';
  const L = (window.Llanes = window.Llanes || {});
  const MOTOR = 'https://apartamentos-turisticos-llanes.amenitiz.io/es/booking/room';
  const WA = 'https://wa.me/34684634420';
  const CORREO = 'apartamentosturisticosllanes@gmail.com';
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const SEM = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const DIAS_L = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const DIAS_C = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  const LIM = { adultos: [1, 8], ninos: [0, 6] };
  const NOMBRE = { estudio: 'Estudio', superior: 'Estudio Superior', dormitorio: 'Apartamento de 1 dormitorio', terraza: 'Apartamento de 1 dormitorio con terraza' };
  const PISTA = {
    '': 'Su motor enseña los apartamentos libres para esas fechas.',
    estudio: 'Hay tres Estudios: busca el Estudio entre los libres.',
    superior: 'Hay tres Estudios Superiores: búscalo entre los libres.',
    dormitorio: 'Hay dos de un dormitorio: búscalo entre los libres.',
    terraza: 'Solo hay uno con terraza: si no sale, está ocupado esas fechas.',
  };

  L.reserva = {
    montar(el) {
      const $ = (s) => el.querySelector(s);
      const $$ = (s) => Array.from(el.querySelectorAll(s));
      const form = $('#busca'), calEl = $('#cal'), motor = $('#motor');
      if (!form || !calEl || !motor) throw new Error('falta el buscador');
      const quitar = [];
      const on = (o, ev, fn, opc) => { o.addEventListener(ev, fn, opc); quitar.push(() => o.removeEventListener(ev, fn, opc)); };

      const hoy = () => { const d = L.ahora ? L.ahora() : new Date(); d.setHours(0, 0, 0, 0); return d; };
      const mas = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
      const igual = (a, b) => !!a && !!b && a.getTime() === b.getTime();
      const noches = (a, b) => Math.round((b - a) / 864e5);
      const dd = (n) => String(n).padStart(2, '0');
      const iso = (d) => `${d.getFullYear()}-${dd(d.getMonth() + 1)}-${dd(d.getDate())}`;
      const corto = (d) => `${DIAS_C[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`;
      const largo = (d) => `${DIAS_L[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`;

      const estado = { entrada: null, salida: null, espera: 'entrada', sobre: null, adultos: 2, ninos: 0, tipo: '' };
      const h0 = hoy();
      let ver = new Date(h0.getFullYear(), h0.getMonth(), 1);
      let foco = null;
      const nMeses = () => (matchMedia('(min-width: 700px)').matches ? 2 : 1);

      /* ---------------- calendario ---------------- */
      function pintar(enfocar) {
        const h = hoy(), n = nMeses();
        const min = new Date(h.getFullYear(), h.getMonth(), 1);
        const max = new Date(h.getFullYear() + 1, h.getMonth(), 1);   // un año por delante
        let html = `<div class="cal__nav"><button type="button" class="cal__flecha" data-nav="-1" aria-label="Mes anterior"${ver <= min ? ' disabled' : ''}><svg class="ico" aria-hidden="true"><use href="#i-flecha-izq"/></svg></button>`
          + `<button type="button" class="cal__flecha" data-nav="1" aria-label="Mes siguiente"${new Date(ver.getFullYear(), ver.getMonth() + n, 1) > max ? ' disabled' : ''}><svg class="ico" aria-hidden="true"><use href="#i-flecha-der"/></svg></button></div>`;
        html += `<div class="cal__meses" style="--meses:${n}">`;
        const f0 = foco || estado.entrada || h;
        for (let m = 0; m < n; m++) {
          const ini = new Date(ver.getFullYear(), ver.getMonth() + m, 1);
          const dias = new Date(ini.getFullYear(), ini.getMonth() + 1, 0).getDate();
          const hueco = (ini.getDay() + 6) % 7;
          html += `<div class="cal__mes"><p class="cal__tit">${MESES[ini.getMonth()]} ${ini.getFullYear()}</p><div class="cal__sem" aria-hidden="true">${SEM.map((x) => `<span>${x}</span>`).join('')}</div><div class="cal__dias">`;
          for (let i = 0; i < hueco; i++) html += '<span></span>';
          for (let i = 1; i <= dias; i++) {
            const d = new Date(ini.getFullYear(), ini.getMonth(), i);
            const pasado = d < h;
            html += `<button type="button" data-d="${d.getTime()}" data-k="${iso(d)}" tabindex="${igual(d, f0) ? 0 : -1}"${pasado ? ' disabled' : ''}${igual(d, h) ? ' class="es-hoy"' : ''} aria-label="${largo(d)}${igual(d, h) ? ', hoy' : ''}">${i}</button>`;
          }
          html += '</div></div>';
        }
        html += '</div>';
        calEl.innerHTML = html;
        if (!calEl.querySelector('button[data-d][tabindex="0"]')) { const p = calEl.querySelector('button[data-d]:not([disabled])'); if (p) p.tabIndex = 0; }
        marcar();
        if (enfocar && foco) { const b = calEl.querySelector(`button[data-d="${foco.getTime()}"]`); if (b) { calEl.querySelectorAll('button[data-d]').forEach((x) => (x.tabIndex = -1)); b.tabIndex = 0; b.focus(); } }
      }
      function marcar() {
        const { entrada, salida, sobre } = estado;
        const fin = salida || (sobre && entrada && sobre > entrada ? sobre : null);
        calEl.querySelectorAll('button[data-d]').forEach((b) => {
          const d = new Date(+b.dataset.d);
          const ini = igual(d, entrada), ult = igual(d, salida);
          b.classList.toggle('es-ini', ini);
          b.classList.toggle('es-fin', ult || (!salida && igual(d, fin)));
          b.classList.toggle('es-entre', !!(entrada && fin && d > entrada && d < fin));
          b.setAttribute('aria-pressed', String(ini || ult));
        });
      }
      function mover(n, enfocar) {
        const h = hoy();
        const v = new Date(ver.getFullYear(), ver.getMonth() + n, 1);
        if (v < new Date(h.getFullYear(), h.getMonth(), 1) || v > new Date(h.getFullYear() + 1, h.getMonth(), 1)) return;
        ver = v; pintar(enfocar);
      }
      on(calEl, 'click', (e) => {
        const nav = e.target.closest('[data-nav]');
        if (nav && !nav.disabled) { mover(+nav.dataset.nav); return; }
        const b = e.target.closest('button[data-d]');
        if (b && !b.disabled) elegir(new Date(+b.dataset.d));
      });
      on(calEl, 'pointerover', (e) => {
        const b = e.target.closest('button[data-d]');
        if (!b || estado.espera !== 'salida' || !estado.entrada) return;
        estado.sobre = new Date(+b.dataset.d); marcar();
      });
      on(calEl, 'pointerleave', () => { estado.sobre = null; marcar(); });
      on(calEl, 'keydown', (e) => {
        const b = e.target.closest('button[data-d]');
        if (!b) return;
        const salto = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
        if (!salto) return;
        e.preventDefault();
        let d = mas(new Date(+b.dataset.d), salto);
        if (d < hoy()) d = hoy();
        foco = d;
        const ultimoVisible = new Date(ver.getFullYear(), ver.getMonth() + nMeses(), 0);
        if (d > ultimoVisible) mover(1, true); else if (d < ver) mover(-1, true); else pintar(true);
      });
      function elegir(d) {
        if (estado.espera === 'entrada' || !estado.entrada || d <= estado.entrada) { estado.entrada = d; estado.salida = null; estado.espera = 'salida'; }
        else { estado.salida = d; estado.espera = 'entrada'; }
        estado.sobre = null; foco = d;
        actualizar();
      }

      /* ---------------- personas y tipo ---------------- */
      $$('.paso').forEach((p) => {
        const k = p.dataset.paso;
        on(p, 'click', (e) => {
          const b = e.target.closest('[data-acc]');
          if (!b) return;
          estado[k] = Math.min(LIM[k][1], Math.max(LIM[k][0], estado[k] + (b.dataset.acc === 'mas' ? 1 : -1)));
          actualizar();
        });
      });
      const sel = $('#busca-tipo');
      on(sel, 'change', () => { estado.tipo = sel.value; actualizar(); });

      /* ---------------- textos y la alternativa con las fechas escritas ---------------- */
      function mensaje() {
        const { entrada, salida, adultos, ninos, tipo } = estado;
        let m = 'Hola, ¿tenéis libre';
        m += tipo ? ` un ${NOMBRE[tipo]}` : ' un apartamento';
        if (entrada && salida) m += ` del ${largo(entrada)} al ${largo(salida)} (${noches(entrada, salida)} noches)`;
        else if (entrada) m += ` desde el ${largo(entrada)}`;
        m += ` para ${adultos} ${adultos === 1 ? 'adulto' : 'adultos'}${ninos ? ` y ${ninos} ${ninos === 1 ? 'niño' : 'niños'}` : ''}? Gracias.`;
        return m;
      }
      function actualizar() {
        const { entrada, salida } = estado;
        $$('[data-fecha="entrada"]').forEach((e) => (e.textContent = entrada ? corto(entrada) : 'Elige día'));
        $$('[data-fecha="salida"]').forEach((e) => (e.textContent = salida ? corto(salida) : 'Elige día'));
        const n = entrada && salida ? noches(entrada, salida) : 0;
        $('[data-noches]').textContent = n ? `${n} ${n === 1 ? 'noche' : 'noches'}` : '';
        let r;
        if (!entrada) r = 'Elige el día de llegada.';
        else if (!salida) r = `Llegada el ${largo(entrada)}. Ahora, el día de salida.`;
        else r = `Del ${largo(entrada)} al ${largo(salida)}.`;
        $('[data-resumen]').textContent = r;
        $$('.paso').forEach((p) => {
          const k = p.dataset.paso;
          p.querySelector('[data-valor]').textContent = estado[k];
          p.querySelector('[data-acc="menos"]').disabled = estado[k] <= LIM[k][0];
          p.querySelector('[data-acc="mas"]').disabled = estado[k] >= LIM[k][1];
        });
        const total = estado.adultos + estado.ninos;
        let pista = PISTA[estado.tipo] || PISTA[''];
        if (total > 4) pista = `Sois ${total}: cada apartamento es para dos y, con el sofá cama, quizá para cuatro (por confirmar). Su motor dirá si os hacen falta dos.`;
        $('[data-pista]').textContent = pista;
        sel.value = estado.tipo;
        marcar();
        // la alternativa: WhatsApp y correo con las fechas escritas
        const m = mensaje();
        document.querySelectorAll('[data-contacto="whatsapp"]').forEach((a) => { a.href = `${WA}?text=${encodeURIComponent(m)}`; });
        document.querySelectorAll('[data-contacto="correo"]').forEach((a) => { a.href = `mailto:${CORREO}?subject=${encodeURIComponent('Reserva en Apartamentos Turísticos Llanes')}&body=${encodeURIComponent(m)}`; });
        const fuera = $('#motor-fuera'); if (fuera && !iframe) fuera.href = urlMotor(true);
      }

      /* ---------------- el motor ---------------- */
      let iframe = null;
      function urlMotor(conFechas) {
        if (conFechas === false || !(estado.entrada && estado.salida)) return MOTOR;
        const p = new URLSearchParams({ start_date: iso(estado.entrada), end_date: iso(estado.salida), adults: String(estado.adultos), children: String(estado.ninos) });
        return MOTOR + '?' + p.toString();
      }
      function abrir(conFechas) {
        const url = urlMotor(conFechas);
        const vacio = $('#motor-vacio');
        if (vacio) vacio.remove();
        motor.classList.add('esta-cargando');
        $('#motor-estado').textContent = 'Abriendo su motor de reservas… Si no aparece, ábrelo en una pestaña nueva.';
        $('#motor-fuera').href = url;
        if (!iframe) {
          iframe = document.createElement('iframe');
          iframe.className = 'motor__iframe';
          iframe.id = 'motor-iframe';
          iframe.title = 'Motor de reservas de Apartamentos Turísticos Llanes (Amenitiz, reservas reales)';
          iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
          iframe.setAttribute('allow', 'payment');
          iframe.addEventListener('load', () => {
            motor.classList.remove('esta-cargando');
            const { entrada, salida, adultos, ninos } = estado;
            const quien = `${adultos} ${adultos === 1 ? 'adulto' : 'adultos'}${ninos ? ` y ${ninos} ${ninos === 1 ? 'niño' : 'niños'}` : ''}`;
            $('#motor-estado').textContent = iframe.dataset.fechas === '1' ? `Su motor, con tu búsqueda: del ${corto(entrada)} al ${corto(salida)}, ${quien}.` : 'Su motor, en su calendario: elige allí las fechas.';
          });
          iframe.addEventListener('error', () => { motor.classList.remove('esta-cargando'); $('#motor-estado').textContent = 'Su motor no ha cargado aquí: ábrelo en una pestaña nueva.'; });
          motor.insertBefore(iframe, $('#motor-fuera-p'));
        }
        iframe.dataset.fechas = url === MOTOR ? '0' : '1';
        iframe.src = url;
        motor.dataset.url = url;
        return url;
      }
      on(form, 'submit', (e) => {
        e.preventDefault();
        if (!(estado.entrada && estado.salida)) {
          $('[data-resumen]').textContent = estado.entrada ? 'Falta el día de salida.' : 'Falta el día de llegada.';
          const b = calEl.querySelector('button[data-d][tabindex="0"]'); if (b) b.focus();
          return;
        }
        abrir(true);
        motor.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      });
      on($('#motor-sin-fechas'), 'click', () => abrir(false));

      let anchoVista = innerWidth;
      on(window, 'resize', () => { if (innerWidth === anchoVista) return; anchoVista = innerWidth; pintar(); });   // la barra del móvil no rehace nada
      pintar();
      if (L.tipoPedido) { estado.tipo = L.tipoPedido; L.tipoPedido = null; }
      actualizar();

      return {
        estado, urlMotor, abrir,
        tipo(id) { if (id in NOMBRE) { estado.tipo = id; actualizar(); } },
        fechas(a, b) { estado.entrada = a ? new Date(a + 'T00:00') : null; estado.salida = b ? new Date(b + 'T00:00') : null; estado.espera = 'entrada'; if (estado.entrada) ver = new Date(estado.entrada.getFullYear(), estado.entrada.getMonth(), 1); pintar(); actualizar(); },
        destruir() { quitar.forEach((f) => f()); if (iframe) iframe.remove(); },
      };
    },
  };
})();
