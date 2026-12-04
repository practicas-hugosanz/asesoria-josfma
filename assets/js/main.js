(window.JF_READY || Promise.resolve()).then(() => {
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  const PLAZOS = [
    { m: 1, d: 20, what: 'Retenciones del cuarto trimestre', code: 'Modelos 111 y 115', who: 'Empresas y autónomos' },
    { m: 1, d: 30, what: 'IVA e IRPF del cuarto trimestre y resumen anual de IVA', code: 'Modelos 303, 130 y 390', who: 'Autónomos y empresas' },
    { m: 1, d: 31, what: 'Resúmenes anuales de retenciones', code: 'Modelos 190 y 180', who: 'Empresas y autónomos' },
    { m: 2, d: 28, what: 'Operaciones con terceros de más de 3.005,06 €', code: 'Modelo 347', who: 'Empresas y autónomos' },
    { m: 4, d: 20, what: 'IVA, IRPF y retenciones del primer trimestre', code: 'Modelos 303, 130, 111 y 115', who: 'Autónomos y empresas' },
    { m: 4, d: 20, what: 'Primer pago fraccionado de Sociedades', code: 'Modelo 202', who: 'Sociedades' },
    { m: 6, d: 30, what: 'Fin de la campaña de la Renta y Patrimonio', code: 'Modelos 100 y 714', who: 'Particulares' },
    { m: 7, d: 20, what: 'IVA, IRPF y retenciones del segundo trimestre', code: 'Modelos 303, 130, 111 y 115', who: 'Autónomos y empresas' },
    { m: 7, d: 25, what: 'Impuesto sobre Sociedades del ejercicio', code: 'Modelo 200', who: 'Sociedades' },
    { m: 10, d: 20, what: 'IVA, IRPF y retenciones del tercer trimestre', code: 'Modelos 303, 130, 111 y 115', who: 'Autónomos y empresas' },
    { m: 10, d: 20, what: 'Segundo pago fraccionado de Sociedades', code: 'Modelo 202', who: 'Sociedades' },
    { m: 12, d: 20, what: 'Tercer pago fraccionado de Sociedades', code: 'Modelo 202', who: 'Sociedades' }
  ];

  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  // Domingo de Pascua (algoritmo de Meeus/Jones/Butcher), para calcular el Viernes Santo.
  const pascua = (y) => {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(y, mes - 1, dia);
  };
  const festivosCache = {};
  // Festivos nacionales: si un plazo vence en sábado, domingo o festivo nacional, pasa al siguiente día hábil.
  const festivos = (y) => {
    if (!festivosCache[y]) {
      const viernesSanto = pascua(y);
      viernesSanto.setDate(viernesSanto.getDate() - 2);
      festivosCache[y] = new Set(['01-01', '01-06', '05-01', '08-15', '10-12', '11-01', '12-06', '12-08', '12-25']
        .map((md) => `${y}-${md}`).concat(iso(viernesSanto)));
    }
    return festivosCache[y];
  };
  const habil = (date) => {
    const d = new Date(date);
    while (d.getDay() === 0 || d.getDay() === 6 || festivos(d.getFullYear()).has(iso(d))) d.setDate(d.getDate() + 1);
    return d;
  };

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  document.querySelectorAll('[data-today]').forEach((t) => {
    t.dateTime = iso(hoy);
    t.textContent = `${hoy.getDate()} de ${MESES[hoy.getMonth()]}`;
  });
  document.querySelectorAll('[data-year]').forEach((t) => { t.textContent = hoy.getFullYear(); });

  const lista = document.querySelector('[data-plazos]');
  if (lista) {
    const proximos = [];
    const fuente = window.JF && JF.data && JF.data.plazos && Array.isArray(JF.data.plazos.items) ? JF.data.plazos.items : PLAZOS;
    [hoy.getFullYear(), hoy.getFullYear() + 1].forEach((y) => {
      fuente.forEach((p) => {
        const m = Number(p.m) - 1, d = Number(p.d);
        if (!(m >= 0 && m < 12 && d >= 1 && d <= 31)) return;
        const fecha = habil(new Date(y, m, Math.min(d, new Date(y, m + 1, 0).getDate())));
        if (fecha >= hoy) proximos.push({ ...p, fecha });
      });
    });
    proximos.sort((a, b) => a.fecha - b.fecha);
    const frag = document.createDocumentFragment();
    proximos.slice(0, 5).forEach((p, i) => {
      const li = document.createElement('li');
      li.className = 'plazo';
      li.style.setProperty('--i', i);
      li.innerHTML = `<time class="plazo__date" datetime="${iso(p.fecha)}"><b>${p.fecha.getDate()}</b><span>${CORTOS[p.fecha.getMonth()]}</span></time><div class="plazo__body"><p class="plazo__what"></p><p class="plazo__code"></p></div><p class="plazo__who"></p>`;
      li.querySelector('.plazo__what').textContent = p.what;
      li.querySelector('.plazo__code').textContent = p.code;
      li.querySelector('.plazo__who').textContent = p.who;
      frag.appendChild(li);
    });
    lista.replaceChildren(frag);
    const primero = proximos[0];
    if (primero) {
      document.querySelectorAll('[data-next-date]').forEach((el) => { el.textContent = `${primero.fecha.getDate()} ${CORTOS[primero.fecha.getMonth()]}`; });
      document.querySelectorAll('[data-next-code]').forEach((el) => { el.textContent = primero.code; });
    }
  }

  const aviso = document.querySelector('[data-notice]');
  if (aviso && !aviso.hidden) {
    const clave = 'jf-aviso:' + aviso.textContent.trim();
    let cerrado = false;
    try { cerrado = sessionStorage.getItem(clave) === '1'; } catch (e) { }
    if (cerrado && !(window.JF && JF.preview)) aviso.hidden = true;
    const x = aviso.querySelector('[data-notice-close]');
    if (x) x.addEventListener('click', () => { aviso.hidden = true; try { sessionStorage.setItem(clave, '1'); } catch (e) { } });
  }

  const nav = document.querySelector('[data-nav]');
  const toggle = document.querySelector('[data-menu-toggle]');
  const menu = document.querySelector('[data-menu]');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  let menuAbierto = false;

  if (toggle && menu) {
    const label = toggle.querySelector('[data-menu-label]');
    let cierre;
    const set = (open) => {
      menuAbierto = open;
      toggle.setAttribute('aria-expanded', String(open));
      if (label) label.textContent = open ? 'Cerrar' : 'Menú';
      clearTimeout(cierre);
      if (open) {
        menu.hidden = false;
        requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('is-open')));
      } else {
        menu.classList.remove('is-open');
        cierre = setTimeout(() => { menu.hidden = true; }, quieto.matches ? 0 : 320);
      }
    };
    toggle.addEventListener('click', () => set(!menuAbierto));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuAbierto) { set(false); toggle.focus(); } });
    document.addEventListener('click', (e) => { if (menuAbierto && !nav.contains(e.target)) set(false); });
    matchMedia('(min-width: 60.01rem)').addEventListener('change', (e) => { if (e.matches) set(false); });
  }

  if (nav) {
    const hero = document.querySelector('.hero');
    if (hero && 'IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => nav.classList.toggle('is-docked', !e.isIntersecting), { rootMargin: '-35% 0px 0px 0px' }).observe(hero);
    }

    const zona = nav.querySelector('[data-links]');
    const tinta = nav.querySelector('[data-ink]');
    if (zona && tinta) {
      const links = [...zona.querySelectorAll('a')];
      let actual = null;
      const mover = (a) => {
        if (!a) { tinta.classList.remove('is-on'); return; }
        tinta.style.setProperty('--x', `${a.offsetLeft}px`);
        tinta.style.setProperty('--w', a.offsetWidth / 100);
        tinta.classList.add('is-on');
      };
      links.forEach((a) => {
        a.addEventListener('pointerenter', () => mover(a));
        a.addEventListener('focus', () => mover(a));
      });
      zona.addEventListener('pointerleave', () => mover(actual));
      zona.addEventListener('focusout', () => mover(actual));
      addEventListener('resize', () => mover(actual), { passive: true });

      if ('IntersectionObserver' in window) {
        const secciones = links.map((a) => document.querySelector(a.hash)).filter(Boolean);
        const visibles = new Set();
        const io = new IntersectionObserver((entries) => {
          entries.forEach((e) => (e.isIntersecting ? visibles.add(e.target.id) : visibles.delete(e.target.id)));
          const sec = secciones.find((x) => visibles.has(x.id));
          actual = sec ? links.find((a) => a.hash === `#${sec.id}`) : null;
          links.forEach((a) => (a === actual ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
          if (!zona.matches(':hover')) mover(actual);
        }, { rootMargin: '-40% 0px -55% 0px' });
        secciones.forEach((x) => io.observe(x));
      }
    }
  }

  const indice = document.querySelector('[data-stack-index]');
  const hojas = document.querySelectorAll('[data-sheet]');
  if (indice && hojas.length && 'IntersectionObserver' in window) {
    const enlaces = indice.querySelectorAll('a');
    const marcar = (id) => enlaces.forEach((a) => {
      if (a.hash === `#${id}`) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) marcar(e.target.id); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    hojas.forEach((h) => io.observe(h));
  }

  const sw = document.querySelector('[data-switch]');
  if (sw) {
    const tabs = [...sw.querySelectorAll('[role="tab"]')];
    const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
    panels.forEach((p) => { if (p.hasAttribute('data-hide')) p.hidden = true; });
    const select = (i, focus) => {
      tabs.forEach((t, j) => {
        const on = i === j;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        panels[j].hidden = !on;
        panels[j].classList.toggle('is-shown', on);
      });
      panels[i].querySelectorAll('li').forEach((li, n) => li.style.setProperty('--n', n));
      if (focus) tabs[i].focus({ preventScroll: true });
      tinta(tabs[i]);
      visible(tabs[i]);
    };
    const seg = sw.querySelector('[data-seg]');
    const visible = (t) => {
      if (!seg || !t) return;
      const izq = t.offsetLeft, der = izq + t.offsetWidth;
      if (izq < seg.scrollLeft || der > seg.scrollLeft + seg.clientWidth) {
        seg.scrollTo({ left: izq - 24, behavior: quieto.matches ? 'auto' : 'smooth' });
      }
    };
    const desborde = () => {
      if (!seg) return;
      seg.classList.toggle('is-start', seg.scrollLeft > 4);
      seg.classList.toggle('is-end', seg.scrollLeft + seg.clientWidth < seg.scrollWidth - 4);
    };
    if (seg) {
      seg.addEventListener('scroll', desborde, { passive: true });
      addEventListener('resize', desborde, { passive: true });
      desborde();
    }
    const ink = sw.querySelector('[data-seg-ink]');
    const tinta = (t) => {
      if (!ink || !t) return;
      ink.style.setProperty('--x', `${t.offsetLeft}px`);
      ink.style.setProperty('--w', t.offsetWidth / 100);
    };
    const marcada = () => tabs.find((t) => t.getAttribute('aria-selected') === 'true');
    tinta(marcada());
    addEventListener('resize', () => tinta(marcada()), { passive: true });
    if (document.fonts) document.fonts.ready.then(() => tinta(marcada()));
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(i, false));
      t.addEventListener('keydown', (e) => {
        const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (k) { e.preventDefault(); select((i + k + tabs.length) % tabs.length, true); }
        if (e.key === 'Home') { e.preventDefault(); select(0, true); }
        if (e.key === 'End') { e.preventDefault(); select(tabs.length - 1, true); }
      });
    });
  }

  document.querySelectorAll('[data-ledger], [data-rise]').forEach((g) => [...g.children].forEach((c, n) => c.style.setProperty('--n', n)));

  const reveals = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const ro = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); ro.unobserve(e.target); }
    }), { rootMargin: '0px 0px -15% 0px' });
    reveals.forEach((el) => ro.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }
});
