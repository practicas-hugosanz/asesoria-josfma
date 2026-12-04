(() => {
  'use strict';
  // Panel de la web de Asesoría JOSFMA (admin.html).
  // Edita data/content.json con vista previa en vivo y lo publica de una de estas formas:
  //  · Vercel (api/panel) o hosting con PHP (api.php): contraseña guardada en el servidor.
  //  · GitHub Pages: clave de GitHub cifrada con la contraseña del dueño en data/acceso.json.
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rich = (s) => esc(s).replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { } },
  };
  const sess = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del(k) { try { sessionStorage.removeItem(k); } catch (e) { } },
  };

  const REPO = 'practicas-hugosanz/asesoria-josfma';
  const BRANCH = 'main';
  const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  const SECTIONS = [
    { id: 'inicio', label: 'Portada', icon: 'i-home', desc: 'Lo primero que se ve al entrar en la web.', hash: '' },
    { id: 'aviso', label: 'Aviso especial', icon: 'i-bell', desc: 'Un mensaje destacado arriba de la web: vacaciones, cierres, novedades.', hash: '' },
    { id: 'plazos', label: 'Plazos con Hacienda', icon: 'i-cal', desc: 'El calendario de la portada. Cada día muestra solos los cinco plazos más cercanos.', hash: '' },
    { id: 'servicios', label: 'Servicios', icon: 'i-case', desc: 'Las fichas de fiscal, contable, laboral, seguros, escrituras y jurídica.', hash: '#servicios' },
    { id: 'documentacion', label: 'Documentación', icon: 'i-doc', desc: 'Lo que tiene que traer cada cliente a la primera reunión o para darse de alta.', hash: '#documentacion' },
    { id: 'equipo', label: 'Equipo', icon: 'i-team', desc: 'Profesionales colegiados que firman los asuntos.', hash: '#equipo' },
    { id: 'contacto', label: 'Contacto y horario', icon: 'i-phone', desc: 'Teléfonos, correo, dirección y horario de atención.', hash: '#contacto' },
  ];

  let D = null;
  let PUB = '';
  let current = store.get('jf-admin-sec') || 'inicio';
  if (!SECTIONS.some((s) => s.id === current)) current = 'inicio';
  const openSet = new Set();

  const norm = (o) => JSON.stringify(o);
  const isDirty = () => norm(D) !== PUB;
  const get = (p) => p.split('.').reduce((o, k) => (o == null ? o : o[k]), D);
  const setv = (p, v) => { const ks = p.split('.'); const last = ks.pop(); ks.reduce((o, k) => o[k], D)[last] = v; };
  const slugOf = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30);

  const TPL = {
    plazo: () => ({ m: 1, d: 20, what: 'Nuevo plazo', code: 'Modelo', who: 'Empresas y autónomos' }),
    service: () => ({ id: 's-' + Date.now().toString(36), short: 'Nuevo', title: 'Nuevo servicio', lead: '', rows: [{ k: 'Apartado', v: 'Descripción' }] }),
    row: () => ({ k: '', v: '' }),
    tab: () => ({ label: 'Nueva pestaña', items: ['DNI o NIE'] }),
    member: () => ({ label: 'Colegiado', num: '', name: 'Nombre y apellidos', role: '', org: '' }),
  };

  // Controles del formulario
  const T = (path, label, o = {}) => {
    const v = get(path);
    const ctl = o.area
      ? `<textarea data-path="${path}" rows="${o.rows || 3}">${esc(v)}</textarea>`
      : `<input type="${o.type || 'text'}" data-path="${path}" value="${esc(v)}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}${o.mode ? ` inputmode="${o.mode}"` : ''}>`;
    const em = o.em ? `<button type="button" class="em-btn" data-act="em" aria-label="Poner en cursiva el texto seleccionado" title="Seleccione unas palabras y pulse para ponerlas en cursiva">Cursiva</button>` : '';
    return `<label class="fld${o.wide ? ' wide' : ''}${o.em ? ' fld--em' : ''}"><span>${label}</span><div class="fld__row">${ctl}${em}</div>${o.hint ? `<small>${o.hint}</small>` : ''}</label>`;
  };
  const N = (path, label, o = {}) => `<label class="fld${o.wide ? ' wide' : ''}"><span>${label}</span><input type="number" step="1" min="${o.min || 0}" max="${o.max || ''}" data-path="${path}" data-kind="num" value="${esc(get(path))}"></label>`;
  const LN = (path, label, o = {}) => `<label class="fld${o.wide ? ' wide' : ''}"><span>${label}</span><textarea data-path="${path}" data-kind="lines" rows="${o.rows || 3}">${esc((get(path) || []).join('\n'))}</textarea>${o.hint ? `<small>${o.hint}</small>` : ''}</label>`;
  const SEL = (path, label, opts, o = {}) => `<label class="fld${o.wide ? ' wide' : ''}"><span>${label}</span><select data-path="${path}"${o.num ? ' data-kind="num"' : ''}>${opts.map(([v, l]) => `<option value="${esc(v)}"${String(get(path)) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  const CK = (path, label, sub, o = {}) => `<label class="sw${o.wide ? ' wide' : ''}"><input type="checkbox" data-path="${path}"${get(path) ? ' checked' : ''}><i></i><span>${label}${sub ? `<small>${sub}</small>` : ''}</span></label>`;
  const ibtn = (act, path, i, icon, title, extra = '') => `<button type="button" class="ib${act === 'del' ? ' ib--del' : ''}" data-act="${act}" data-path="${path}" data-i="${i}" title="${title}" aria-label="${title}"${extra}><svg aria-hidden="true"><use href="#${icon}"/></svg></button>`;
  const tools = (path, i, n, o = {}) => `<span class="it__tools">${o.noMove ? '' : ibtn('up', path, i, 'i-up', 'Subir', i === 0 ? ' disabled' : '') + ibtn('down', path, i, 'i-down', 'Bajar', i === n - 1 ? ' disabled' : '')}${ibtn('del', path, i, 'i-trash', 'Quitar', o.keepOne && n < 2 ? ' disabled' : '')}</span>`;
  const addBtn = (path, tpl, label) => `<button type="button" class="btn btn--line btn--sm" data-act="add" data-path="${path}" data-tpl="${tpl}"><svg aria-hidden="true"><use href="#i-plus"/></svg>${label}</button>`;
  const IT = (path, i, n, o) => {
    const key = `${path}.${i}`;
    return `<details class="it" data-key="${key}"${openSet.has(key) ? ' open' : ''}><summary><span class="it__title" data-live="${o.live || ''}">${esc(o.title)}</span>${o.small ? `<small class="it__small" data-live-small="${key}">${esc(o.small)}</small>` : ''}${tools(path, i, n, o)}</summary><div class="it__body">${o.body}</div></details>`;
  };
  const card = (title, help, body) => `<section class="card">${title ? `<h2>${title}</h2>` : ''}${help ? `<p class="help">${help}</p>` : ''}${body}</section>`;
  const fecha = (p) => `${p.d} ${CORTOS[(p.m || 1) - 1] || ''}`;

  const VIEWS = {
    inicio() {
      return `${firstTip()}
      ${card('Titular', 'El título grande y la frase que lo acompaña.', `
        <div class="grid">
          ${T('hero.title', 'Título', { wide: true })}
          ${T('hero.lead', 'Frase de presentación', { area: true, rows: 3, wide: true })}
        </div>`)}`;
    },
    aviso() {
      return card('Aviso para todos los clientes', 'Sale como una franja marrón arriba de la web. El visitante puede cerrarla. Úselo para vacaciones, cambios de horario o novedades.', `
        ${CK('notice.on', 'Mostrar el aviso en la web', '')}
        <div class="grid" style="margin-top:14px">${T('notice.text', 'Mensaje', { area: true, rows: 3, wide: true, em: true, hint: 'Cuanto más corto, mejor. Para resaltar palabras, selecciónelas y pulse «Cursiva».' })}</div>
        <div class="pills" aria-label="Ejemplos"><button type="button" class="pill" data-act="notice-tpl" data-t="El despacho permanecerá cerrado del *24 de diciembre al 6 de enero*. Felices fiestas.">Vacaciones</button><button type="button" class="pill" data-act="notice-tpl" data-t="Ya puede traernos la documentación de la *campaña de la Renta*. Pida cita por teléfono.">Campaña de la Renta</button><button type="button" class="pill" data-act="notice-tpl" data-t="En agosto atendemos *solo por las mañanas*, de 9:00 a 14:00.">Horario de verano</button></div>
        <div class="demo-notice"><span id="noticeDemo">${rich(D.notice.text) || 'Así se verá su aviso'}</span></div>`);
    },
    plazos() {
      const P = D.plazos;
      const list = P.items.map((p, i) => IT('plazos.items', i, P.items.length, {
        title: p.what, small: fecha(p), live: `plazos.items.${i}.what`, noMove: true,
        body: `<div class="grid">
          ${SEL(`plazos.items.${i}.m`, 'Mes', MESES.map((n, k) => [k + 1, n]), { num: true })}
          ${N(`plazos.items.${i}.d`, 'Día', { min: 1, max: 31 })}
          ${T(`plazos.items.${i}.what`, 'Qué hay que presentar', { wide: true })}
          ${T(`plazos.items.${i}.code`, 'Modelos', { hint: 'Ej. Modelos 303 y 130' })}
          ${T(`plazos.items.${i}.who`, 'Para quién', { hint: 'Ej. Autónomos y empresas' })}
        </div>`,
      })).join('');
      return card('Textos', '', `<div class="grid">${T('plazos.title', 'Título', { wide: true })}${T('plazos.note', 'Nota bajo la lista', { area: true, rows: 2, wide: true })}</div>`)
        + card('Calendario del año', 'Ponga el día en que vence cada plazo. Si cae en sábado, domingo o festivo nacional, la web lo pasa sola al siguiente día hábil, y cada año se repite sin tocar nada. El orden de la lista da igual.', `<div class="list">${list}</div>${addBtn('plazos.items', 'plazo', 'Añadir plazo')}`);
    },
    servicios() {
      const S = D.services;
      return card('Encabezado', '', `<div class="grid">${T('services.title', 'Título', { wide: true })}${T('services.lead', 'Frase bajo el título', { wide: true })}</div>`)
        + card('Fichas de servicios', 'Despliegue una ficha para cambiar sus textos. Las flechas cambian el orden en el índice.', `<div class="list">${S.items.map((s, i) => IT('services.items', i, S.items.length, {
          title: s.title, small: `${(s.rows || []).length} apartados`, live: `services.items.${i}.title`,
          body: `<div class="grid">
            ${T(`services.items.${i}.title`, 'Título de la ficha')}${T(`services.items.${i}.short`, 'Nombre corto en el índice', { hint: 'Ej. Fiscal' })}
            ${T(`services.items.${i}.lead`, 'Frase de presentación', { area: true, rows: 2, wide: true })}
            ${CK(`services.items.${i}.placa`, 'Mostrar la placa de Sánchez y Mollá Abogados', 'Para la ficha de asesoría jurídica.', { wide: true })}
          </div>
          <div class="sub"><span class="fld__l">Apartados · a la izquierda el nombre, a la derecha el detalle</span>${(s.rows || []).map((r, k) => `<div class="mini2"><input class="in" type="text" data-path="services.items.${i}.rows.${k}.k" value="${esc(r.k)}" aria-label="Apartado" placeholder="Apartado"><input class="in" type="text" data-path="services.items.${i}.rows.${k}.v" value="${esc(r.v)}" aria-label="Detalle" placeholder="Detalle">${tools(`services.items.${i}.rows`, k, s.rows.length)}</div>`).join('')}${addBtn(`services.items.${i}.rows`, 'row', 'Añadir apartado')}</div>`,
        })).join('')}</div>${addBtn('services.items', 'service', 'Añadir servicio')}`);
    },
    documentacion() {
      const Dc = D.docs;
      return card('Encabezado', '', `<div class="grid">${T('docs.title', 'Título', { wide: true })}${T('docs.lead', 'Frase bajo el título', { area: true, rows: 2, wide: true })}</div>`)
        + card('Pestañas', 'Cada pestaña es un tipo de cliente o de trámite (autónomos, nueva sociedad, asuntos jurídicos…). Escriba un documento por línea.', `<div class="list">${Dc.tabs.map((t, i) => IT('docs.tabs', i, Dc.tabs.length, {
          title: t.label, small: `${(t.items || []).length} documentos`, live: `docs.tabs.${i}.label`, keepOne: true,
          body: `<div class="grid">
            ${T(`docs.tabs.${i}.label`, 'Nombre de la pestaña', { wide: true })}
            ${LN(`docs.tabs.${i}.items`, 'Documentos', { rows: 8, wide: true, hint: 'Uno por línea. Se numeran solos.' })}
          </div>`,
        })).join('')}</div>${addBtn('docs.tabs', 'tab', 'Añadir pestaña')}`);
    },
    equipo() {
      const E = D.team;
      return card('Encabezado', '', `<div class="grid">${T('team.title', 'Título', { wide: true })}${T('team.lead', 'Frase bajo el título', { area: true, rows: 2, wide: true })}</div>`)
        + card('Profesionales', '', `<div class="list">${E.members.map((m, i) => IT('team.members', i, E.members.length, {
          title: m.name, small: m.num ? `nº ${m.num}` : '', live: `team.members.${i}.name`,
          body: `<div class="grid">
            ${T(`team.members.${i}.name`, 'Nombre y apellidos', { wide: true })}
            ${SEL(`team.members.${i}.label`, 'Etiqueta', [['Colegiada', 'Colegiada'], ['Colegiado', 'Colegiado']])}${T(`team.members.${i}.num`, 'Número de colegiado', { mode: 'numeric' })}
            ${T(`team.members.${i}.role`, 'Profesión', { wide: true })}
            ${T(`team.members.${i}.org`, 'Colegio profesional', { wide: true })}
          </div>`,
        })).join('')}</div>${addBtn('team.members', 'member', 'Añadir profesional')}`);
    },
    contacto() {
      return card('Teléfonos y correo', 'El primer teléfono es el principal: es el de los botones «Llamar» y «Solicitar una reunión».', `<div class="grid">
          ${LN('site.phones', 'Teléfonos', { rows: 3, hint: 'Uno por línea, como quiera que se vean. Ej. 965 204 077' })}
          ${T('site.email', 'Correo electrónico')}
        </div>`)
        + card('Dirección', '', `<div class="grid">
          ${T('site.street', 'Calle y número')}${T('site.city', 'Código postal y ciudad')}
          ${T('site.mapsUrl', 'Enlace de Google Maps («Cómo llegar»)', { wide: true })}
        </div>`)
        + card('Horario', 'Si lo deja vacío, la web muestra «Horario por confirmar».', `<div class="grid">
          ${T('site.hours', 'Horario de atención', { area: true, rows: 3, wide: true, hint: 'Ej. Lunes a jueves, de 9:00 a 14:00 y de 16:30 a 19:30. Puede usar varias líneas.' })}
        </div>`);
    },
  };

  function firstTip() {
    if (store.get('jf-tip') === '1') return '';
    return `<div class="tip" id="tip"><svg aria-hidden="true"><use href="#i-wall"/></svg><p><b>Cómo funciona:</b> cambie lo que quiera aquí y mire cómo queda en la vista previa. Cuando esté conforme, pulse <b>Publicar cambios</b> arriba a la derecha. Hasta entonces nadie más ve nada.</p><button type="button" data-act="tip-x" aria-label="Cerrar">×</button></div>`;
  }

  const editor = $('#editor');
  const nav = $('#nav');
  function renderNav() {
    nav.innerHTML = SECTIONS.map((s) => `<button type="button" data-sec="${s.id}"${s.id === current ? ' aria-current="page"' : ''}><svg aria-hidden="true"><use href="#${s.icon}"/></svg>${s.label}${s.id === 'aviso' && D.notice.on ? '<span class="nav__dot" title="Aviso activo"></span>' : ''}</button>`).join('');
  }
  function renderEditor(keepScroll) {
    const top = keepScroll ? editor.scrollTop : 0;
    const s = SECTIONS.find((x) => x.id === current);
    $('#secTitle').textContent = s.label;
    $('#secDesc').textContent = s.desc;
    editor.innerHTML = VIEWS[current]();
    editor.scrollTop = top;
  }
  function refreshStatus() {
    const d = isDirty();
    const chip = $('#status');
    chip.textContent = d ? 'Cambios sin publicar' : 'Todo publicado';
    chip.classList.toggle('is-dirty', d);
    $('#btnDiscard').disabled = !d;
    $('#btnPublish').disabled = !d;
    const c = loggedIn();
    const gate = ACCESS || SERVER;
    const b = $('#btnConn');
    b.textContent = c ? (gate ? 'Cerrar sesión' : 'GitHub conectado') : (gate ? 'Entrar' : 'Conectar con GitHub');
    b.classList.toggle('is-on', c);
    $('#btnPass').hidden = !(c && gate);
    $('#btnTech').hidden = SERVER;
  }

  let saveT = 0;
  let prevT = 0;
  function changed(quick) {
    clearTimeout(saveT);
    saveT = setTimeout(() => store.set('jf-draft', JSON.stringify(D)), 200);
    refreshStatus();
    clearTimeout(prevT);
    prevT = setTimeout(reloadPreview, quick ? 150 : 1100);
  }

  // Vista previa
  const pv = $('#pv');
  const frame = $('#frame');
  const stage = $('#stage');
  let device = 'desktop';
  const section = () => SECTIONS.find((x) => x.id === current);
  // El parámetro «v» fuerza una carga completa aunque solo cambie el #ancla (si no, el iframe no avisa de que ha cargado).
  const pvUrl = () => `index.html?jf-preview&v=${Date.now().toString(36)}${section().hash}`;
  function loadPreview() {
    store.set('jf-draft', JSON.stringify(D));
    $('#pvLoad').classList.remove('is-off');
    pv.src = pvUrl();
  }
  function reloadPreview() {
    store.set('jf-draft', JSON.stringify(D));
    $('#pvLoad').classList.remove('is-off');
    try { pv.contentWindow.location.reload(); } catch (e) { pv.src = pvUrl(); }
  }
  pv.addEventListener('load', () => setTimeout(() => $('#pvLoad').classList.add('is-off'), 500));
  function fit() {
    const W = stage.clientWidth - 32;
    const H = stage.clientHeight - 20;
    if (W < 50 || H < 50) return;
    let s; let fw; let fh; let iw; let ih;
    const dev = innerWidth <= 860 ? 'mobile' : device;
    if (dev === 'mobile') {
      s = Math.min(1, (H - 16) / 844, (W - 16) / 390);
      iw = 390; ih = 844; fw = iw * s + 16; fh = ih * s + 16;
    } else {
      s = Math.min(1, W / 1280);
      fw = W; fh = H; iw = W / s; ih = H / s;
    }
    frame.classList.toggle('is-mobile', dev === 'mobile');
    frame.style.width = fw + 'px'; frame.style.height = fh + 'px';
    pv.style.width = iw + 'px'; pv.style.height = ih + 'px'; pv.style.transform = `scale(${s})`;
  }
  new ResizeObserver(fit).observe(stage);
  $$('[data-dev]').forEach((b) => b.addEventListener('click', () => {
    device = b.dataset.dev;
    $$('[data-dev]').forEach((o) => o.setAttribute('aria-pressed', o === b));
    fit();
    reloadPreview();
  }));
  $('#btnReload').addEventListener('click', reloadPreview);
  $('#btnPreview').addEventListener('click', () => { $('#preview').classList.add('is-open'); fit(); reloadPreview(); });
  $('#btnClosePreview').addEventListener('click', () => $('#preview').classList.remove('is-open'));

  // Menú lateral en móvil
  const side = $('#side');
  const scrim = $('#scrim');
  const menuBtn = $('#btnMenu');
  const setMenu = (on) => {
    side.classList.toggle('is-open', on);
    scrim.hidden = !on;
    menuBtn.setAttribute('aria-expanded', on);
    if (on) { const c = $('[aria-current]', nav); c && c.focus(); }
  };
  menuBtn.addEventListener('click', () => setMenu(!side.classList.contains('is-open')));
  scrim.addEventListener('click', () => setMenu(false));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && side.classList.contains('is-open')) setMenu(false); });
  nav.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sec]');
    if (!b) return;
    current = b.dataset.sec;
    store.set('jf-admin-sec', current);
    openSet.clear();
    renderNav(); renderEditor();
    loadPreview();
    setMenu(false);
  });

  // Edición
  function readValue(el) {
    const kind = el.dataset.kind;
    if (el.type === 'checkbox') return el.checked;
    if (kind === 'num') { const n = parseInt(String(el.value), 10); return Number.isFinite(n) ? n : 0; }
    if (kind === 'lines') return el.value.split('\n').map((x) => x.trim()).filter(Boolean);
    return el.value;
  }
  editor.addEventListener('input', (e) => {
    const el = e.target.closest('[data-path]');
    if (!el || el.type === 'checkbox' || el.tagName === 'SELECT') return;
    const v = readValue(el);
    setv(el.dataset.path, v);
    $$(`[data-live="${el.dataset.path}"]`, editor).forEach((t) => (t.textContent = v));
    const lm = el.dataset.kind === 'lines' && el.dataset.path.match(/^(docs\.tabs\.\d+)\.items$/);
    if (lm) $$(`[data-live-small="${lm[1]}"]`, editor).forEach((t) => (t.textContent = `${v.length} documentos`));
    const pm = el.dataset.path.match(/^plazos\.items\.(\d+)\.d$/);
    if (pm) $$(`[data-live-small="plazos.items.${pm[1]}"]`, editor).forEach((t) => (t.textContent = fecha(D.plazos.items[+pm[1]])));
    if (el.dataset.path === 'notice.text') $('#noticeDemo').innerHTML = rich(v) || 'Así se verá su aviso';
    changed();
  });
  editor.addEventListener('change', (e) => {
    const el = e.target;
    if (!el.matches('[data-path]')) return;
    if (el.type === 'checkbox' || el.tagName === 'SELECT') {
      setv(el.dataset.path, readValue(el));
      if (el.dataset.path === 'notice.on' || /^plazos\.items\.\d+\.m$/.test(el.dataset.path)) { renderNav(); renderEditor(true); }
    }
    if (/^services\.items\.\d+\.short$/.test(el.dataset.path)) {
      const i = +el.dataset.path.split('.')[2];
      const it = D.services.items[i];
      if (/^s-/.test(it.id) && slugOf(it.short)) it.id = uniqueId(slugOf(it.short), i);
    }
    changed(true);
  });
  const uniqueId = (base, self) => {
    let id = base; let n = 2;
    const RESERVED = ['top', 'main', 'menu', 'servicios', 'juridico', 'equipo', 'documentacion', 'contacto'];
    while (D.services.items.some((s, j) => j !== self && s.id === id) || RESERVED.includes(id)) id = `${base}-${n++}`;
    return id;
  };
  editor.addEventListener('toggle', (e) => {
    const k = e.target.dataset && e.target.dataset.key;
    if (!k) return;
    if (e.target.open) openSet.add(k); else openSet.delete(k);
  }, true);

  const swap = (a, i, j) => { [a[i], a[j]] = [a[j], a[i]]; };
  editor.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    const path = b.dataset.path;
    const i = +b.dataset.i;
    if (b.closest('summary')) e.preventDefault();
    const redo = () => { renderNav(); renderEditor(true); changed(true); };

    if (act === 'tip-x') { store.set('jf-tip', '1'); $('#tip').remove(); return; }
    if (act === 'em') {
      const inp = b.closest('label').querySelector('[data-path]');
      const { selectionStart: a, selectionEnd: z, value: v } = inp;
      if (a === z) { toast('Seleccione primero las palabras que quiere poner en cursiva.'); inp.focus(); return; }
      const sel = v.slice(a, z);
      inp.value = v.slice(0, a) + (/^\*[^*]+\*$/.test(sel) ? sel.slice(1, -1) : `*${sel}*`) + v.slice(z);
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    if (act === 'notice-tpl') { setv('notice.text', b.dataset.t); setv('notice.on', true); redo(); return; }
    const arr = path && get(path);
    if (act === 'add') { arr.push(TPL[b.dataset.tpl]()); openSet.add(`${path}.${arr.length - 1}`); redo(); return; }
    if (act === 'up' || act === 'down') {
      const j = act === 'up' ? i - 1 : i + 1;
      swap(arr, i, j);
      const k1 = `${path}.${i}`; const k2 = `${path}.${j}`;
      const a = openSet.has(k1); const c = openSet.has(k2);
      openSet.delete(k1); openSet.delete(k2);
      if (a) openSet.add(k2);
      if (c) openSet.add(k1);
      redo(); return;
    }
    if (act === 'del') {
      const it = arr[i];
      const label = typeof it === 'string' ? it : (it && (it.what || it.title || it.label || it.name || it.k)) || 'este elemento';
      if (!(await ask('¿Quitar?', `Se quitará «${label}».`, 'Quitar'))) return;
      arr.splice(i, 1); openSet.clear(); redo();
    }
  });

  // Ventanas y avisos
  const modal = $('#modal');
  let modalClose = null;
  function openModal(html, o = {}) {
    modal.innerHTML = `<div class="modal__box${o.wide ? ' modal__box--wide' : ''}" role="dialog" aria-modal="true">${html}</div>`;
    modal.hidden = false;
    modal.onclick = null;
    modalClose = o.onClose || null;
    setTimeout(() => { const f = $('input, button', modal); f && f.focus(); }, 30);
  }
  function closeModal(silent) {
    modal.hidden = true; modal.innerHTML = '';
    const cb = modalClose; modalClose = null;
    if (!silent && cb) cb();
  }
  modal.addEventListener('mousedown', (e) => { if (e.target === modal) closeModal(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });
  function ask(title, msg, yes = 'Aceptar') {
    return new Promise((resolve) => {
      openModal(`<h2>${esc(title)}</h2><p>${esc(msg)}</p><div class="modal__foot"><button type="button" class="btn btn--line" data-r="0">Cancelar</button><button type="button" class="btn btn--royal" data-r="1">${esc(yes)}</button></div>`, { onClose: () => resolve(false) });
      modal.onclick = (e) => { const r = e.target.closest('[data-r]'); if (r) { closeModal(true); resolve(r.dataset.r === '1'); } };
    });
  }
  let toastT = 0;
  function toast(msg, kind) {
    const t = $('#toast');
    t.textContent = msg;
    t.className = `toast is-on${kind ? ' is-' + kind : ''}`;
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('is-on'), kind === 'err' ? 7000 : 4000);
  }

  // Guardado: servidor (Vercel o PHP) o GitHub
  const getCfg = () => {
    for (const raw of [store.get('jf-gh'), sess.get('jf-gh')]) {
      try { const c = JSON.parse(raw); if (c && c.token) return c; } catch (e) { }
    }
    return null;
  };
  let ACCESS = null;
  let SERVER = false;
  let API = 'api.php';
  const srvToken = () => store.get('jf-srv') || sess.get('jf-srv');
  async function srv(action, fields = {}, file) {
    const fd = new FormData();
    fd.append('action', action);
    Object.entries(fields).forEach(([k, v]) => fd.append(k, v));
    if (file) fd.append('file', file.blob, file.name);
    const res = await fetch(API + '?action=' + action, { method: 'POST', body: fd, headers: { 'X-Panel': '1', 'X-Panel-Token': srvToken() || '' } });
    let j = {};
    try { j = await res.json(); } catch (e) { }
    if (!res.ok || !j.ok) {
      if (res.status === 401 && action !== 'login' && action !== 'password') { store.del('jf-srv'); sess.del('jf-srv'); refreshStatus(); showLogin(); }
      throw new Error(j.error || `El servidor respondió ${res.status}.`);
    }
    return j;
  }
  const keepToken = (t, remember) => { if (remember) store.set('jf-srv', t); else if (!sess.set('jf-srv', t)) store.set('jf-srv', t); };
  async function saveContent(json, message) {
    if (!SERVER) return putFile(getCfg(), 'data/content.json', b64(json), message);
    return srv('save', { path: 'data/content.json' }, { blob: new Blob([json], { type: 'application/json' }), name: 'content.json' });
  }
  const loggedIn = () => (SERVER ? !!srvToken() : !!getCfg());

  const te = new TextEncoder();
  const b64e = (u8) => { let x = ''; u8.forEach((c) => (x += String.fromCharCode(c))); return btoa(x); };
  const b64d = (str) => Uint8Array.from(atob(str), (c) => c.charCodeAt(0));
  async function deriveKey(pass, salt, iter) {
    const base = await crypto.subtle.importKey('raw', te.encode(pass), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function sealCfg(cfg, pass) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const iter = 600000;
    const key = await deriveKey(pass, salt, iter);
    const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(cfg))));
    return { v: 1, iter, salt: b64e(salt), iv: b64e(iv), data: b64e(data) };
  }
  async function openCfg(acc, pass) {
    const key = await deriveKey(pass, b64d(acc.salt), acc.iter);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(acc.iv) }, key, b64d(acc.data));
    return JSON.parse(new TextDecoder().decode(plain));
  }

  function showLogin() {
    const gate = $('#gate');
    gate.hidden = false;
    const form = $('#gateForm');
    const err = $('#gateErr');
    err.hidden = true;
    $('#gatePass').value = '';
    setTimeout(() => $('#gatePass').focus(), 50);
    form.onsubmit = async (e) => {
      e.preventDefault();
      const btn = $('button[type=submit]', form);
      btn.disabled = true; btn.textContent = 'Entrando…'; err.hidden = true;
      try {
        if (SERVER) {
          const j = await srv('login', { password: $('#gatePass').value, remember: $('#gateRemember').checked ? '1' : '' });
          keepToken(j.token, $('#gateRemember').checked);
          if (j.default) setTimeout(() => toast('Por seguridad, cambie la contraseña inicial en «Cambiar contraseña».'), 900);
        } else {
          const cfg = await openCfg(ACCESS, $('#gatePass').value);
          if ($('#gateRemember').checked) store.set('jf-gh', JSON.stringify(cfg));
          else if (!sess.set('jf-gh', JSON.stringify(cfg))) store.set('jf-gh', JSON.stringify(cfg));
        }
        gate.classList.add('is-out');
        setTimeout(() => { gate.hidden = true; gate.classList.remove('is-out'); }, 500);
        refreshStatus();
      } catch (x) {
        err.hidden = false;
        err.textContent = SERVER && x.message && !/incorrecta/.test(x.message) ? x.message : 'Contraseña incorrecta. Inténtelo de nuevo.';
        $('#gatePass').select();
      } finally { btn.disabled = false; btn.textContent = 'Entrar'; }
    };
  }
  function passwordModal() {
    openModal(`<h2>Cambiar contraseña</h2>
      <p>La nueva contraseña servirá para entrar al panel desde cualquier dispositivo.</p>
      <label class="fld"><span>Contraseña actual</span><input type="password" id="pwOld" autocomplete="current-password"></label>
      <label class="fld"><span>Contraseña nueva</span><input type="password" id="pwNew" autocomplete="new-password"><small>Mínimo 8 caracteres.</small></label>
      <label class="fld"><span>Repita la contraseña nueva</span><input type="password" id="pwNew2" autocomplete="new-password"></label>
      <div class="modal__foot"><button type="button" class="btn btn--line" data-r="x">Cancelar</button><button type="button" class="btn btn--royal" data-r="ok">Guardar contraseña</button></div>`);
    modal.onclick = async (e) => {
      const r = e.target.closest('[data-r]');
      if (!r) return;
      if (r.dataset.r === 'x') { closeModal(); return; }
      const cfg = getCfg();
      const pNew = $('#pwNew').value;
      if (pNew.length < 8) { toast('La contraseña nueva debe tener al menos 8 caracteres.', 'err'); return; }
      if (pNew !== $('#pwNew2').value) { toast('Las contraseñas nuevas no coinciden.', 'err'); return; }
      r.classList.add('is-busy'); r.textContent = 'Guardando…';
      try {
        if (SERVER) {
          const j = await srv('password', { old: $('#pwOld').value, new: pNew });
          keepToken(j.token, !!store.get('jf-srv'));
        } else {
          try { await openCfg(ACCESS, $('#pwOld').value); } catch (x) { throw new Error('La contraseña actual no es correcta.'); }
          const acc = await sealCfg(cfg, pNew);
          await putFile(cfg, 'data/acceso.json', b64(JSON.stringify(acc, null, 2) + '\n'), 'Cambio de contraseña del panel');
          ACCESS = acc;
        }
        closeModal(true);
        toast('Contraseña cambiada.', 'ok');
      } catch (err) { toast(netMsg(err), 'err'); r.classList.remove('is-busy'); r.textContent = 'Guardar contraseña'; }
    };
  }
  function logout() {
    ['jf-gh', 'jf-srv'].forEach((k) => { store.del(k); sess.del(k); });
    refreshStatus();
    if (ACCESS || SERVER) showLogin();
  }

  const api = (cfg, path, init = {}) => fetch(`https://api.github.com/repos/${cfg.repo.replace(/^\/+|\/+$/g, '')}${path ? '/' + path : ''}`, {
    ...init,
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${cfg.token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(init.headers || {}) },
  });
  const encPath = (p) => p.split('/').map(encodeURIComponent).join('/');
  async function ghError(res) {
    if (res.status === 401) return 'La conexión del panel ha caducado. Avise a quien le hizo la web para renovarla.';
    if (res.status === 403 || res.status === 404) return 'Esa clave no tiene permiso para modificar el repositorio. Debe tener permiso «Contents: Read and write».';
    let m = ''; try { m = (await res.json()).message; } catch (e) { }
    return `GitHub respondió ${res.status}${m ? ': ' + m : ''}`;
  }
  async function putFile(cfg, path, data, message) {
    let sha;
    const r = await api(cfg, `contents/${encPath(path)}?ref=${cfg.branch}`, { cache: 'no-store' });
    if (r.ok) sha = (await r.json()).sha;
    else if (r.status !== 404) throw new Error(await ghError(r));
    const res = await api(cfg, `contents/${encPath(path)}`, { method: 'PUT', body: JSON.stringify({ message, content: data, branch: cfg.branch, ...(sha ? { sha } : {}) }) });
    if (!res.ok) throw new Error(await ghError(res));
  }
  const netMsg = (e) => (e instanceof TypeError ? 'No se pudo contactar con GitHub (api.github.com). Revise la conexión y desactive bloqueadores de anuncios, VPN o filtros de red; pruebe en una ventana de incógnito.' : (e && e.message) || 'No se pudo publicar. Inténtelo de nuevo.');
  const b64 = (str) => btoa(unescape(encodeURIComponent(str)));

  // Ajustes técnicos (solo para quien mantiene la web)
  function connectModal() {
    const c = getCfg() || { token: '', repo: REPO, branch: BRANCH };
    openModal(`<h2>Conectar con GitHub</h2>
      <p>Para publicar, el panel necesita una clave personal de GitHub (se guarda solo en este navegador). Se crea una vez:</p>
      <ol>
        <li>Entre en <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">github.com/settings/personal-access-tokens/new</a>.</li>
        <li>En «Repository access» elija solo <b>${esc(c.repo)}</b>.</li>
        <li>En «Permissions → Repository» ponga <b>Contents: Read and write</b>.</li>
        <li>Pulse «Generate token» y pegue la clave aquí.</li>
      </ol>
      <label class="fld"><span>Clave (token)</span><input type="password" id="ghTok" autocomplete="off" value="${esc(c.token)}" placeholder="github_pat_…"></label>
      <div class="grid" style="grid-template-columns:1fr 1fr"><label class="fld"><span>Repositorio</span><input type="text" id="ghRepo" value="${esc(c.repo)}"></label><label class="fld"><span>Rama</span><input type="text" id="ghBr" value="${esc(c.branch)}"></label></div>
      <div class="sub"><span class="fld__l">Contraseña del dueño</span>
        <p>Guarda la clave cifrada en la web para que el dueño entre solo con una contraseña, sin saber nada de GitHub. Use al menos 8 caracteres.</p>
        <div class="grid" style="grid-template-columns:1fr 1fr"><label class="fld"><span>Contraseña</span><input type="password" id="ownPass" autocomplete="new-password"></label><label class="fld"><span>Repítala</span><input type="password" id="ownPass2" autocomplete="new-password"></label></div>
        <div class="actions" style="margin-top:10px"><button type="button" class="btn btn--line btn--sm" data-r="seal">${ACCESS ? 'Cambiar la contraseña del dueño' : 'Crear la contraseña del dueño'}</button></div>
      </div>
      <div class="modal__foot">
        <button type="button" class="btn btn--ghost" data-r="dl">Descargar copia (content.json)</button>
        ${getCfg() ? '<button type="button" class="btn btn--ghost" data-r="off">Desconectar</button>' : ''}
        <button type="button" class="btn btn--line" data-r="x">Cerrar</button>
        <button type="button" class="btn btn--royal" data-r="ok">Probar y guardar</button>
      </div>`);
    const readCfg = () => ({ token: $('#ghTok').value.replace(/[^A-Za-z0-9_]/g, ''), repo: $('#ghRepo').value.trim(), branch: $('#ghBr').value.trim() || 'main' });
    modal.onclick = async (e) => {
      const r = e.target.closest('[data-r]');
      if (!r) return;
      if (r.dataset.r === 'x') { closeModal(); return; }
      if (r.dataset.r === 'off') { store.del('jf-gh'); sess.del('jf-gh'); closeModal(); refreshStatus(); toast('Desconectado.'); return; }
      if (r.dataset.r === 'dl') { download(); return; }
      if (r.dataset.r === 'seal') {
        const cfg = readCfg();
        const p1 = $('#ownPass').value; const p2 = $('#ownPass2').value;
        if (!cfg.token) { toast('Pegue primero la clave de GitHub.', 'err'); return; }
        if (p1.length < 8) { toast('La contraseña debe tener al menos 8 caracteres.', 'err'); return; }
        if (p1 !== p2) { toast('Las dos contraseñas no coinciden.', 'err'); return; }
        r.classList.add('is-busy'); r.textContent = 'Guardando…';
        try {
          const res = await api(cfg, '');
          if (!res.ok) throw new Error(await ghError(res));
          const acc = await sealCfg(cfg, p1);
          await putFile(cfg, 'data/acceso.json', b64(JSON.stringify(acc, null, 2) + '\n'), 'Acceso del panel con contraseña');
          ACCESS = acc;
          store.set('jf-gh', JSON.stringify(cfg));
          closeModal(true); refreshStatus();
          toast('Listo. El dueño ya puede entrar con su contraseña (en unos minutos).', 'ok');
        } catch (err) { toast(netMsg(err), 'err'); r.classList.remove('is-busy'); r.textContent = 'Crear la contraseña del dueño'; }
        return;
      }
      const cfg = readCfg();
      if (!cfg.token) { toast('Pegue la clave primero.', 'err'); return; }
      r.classList.add('is-busy'); r.textContent = 'Comprobando…';
      try {
        const res = await api(cfg, '');
        if (!res.ok) throw new Error(await ghError(res));
        const j = await res.json();
        if (!j.permissions || !j.permissions.push) throw new Error('La clave llega al repositorio pero no puede escribir en él (falta «Contents: Read and write»).');
        store.set('jf-gh', JSON.stringify(cfg));
        closeModal(true); refreshStatus();
        toast('Conectado. Ya puede publicar.', 'ok');
      } catch (err) { toast(netMsg(err), 'err'); r.classList.remove('is-busy'); r.textContent = 'Probar y guardar'; }
    };
  }
  function download() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(D, null, 2) + '\n'], { type: 'application/json' }));
    a.download = 'content.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  $('#btnConn').addEventListener('click', () => {
    if (loggedIn() && (ACCESS || SERVER)) logout();
    else if (ACCESS || SERVER) showLogin();
    else connectModal();
  });
  $('#btnTech').addEventListener('click', connectModal);
  $('#btnPass').addEventListener('click', passwordModal);

  // Publicar y deshacer
  async function publish() {
    if (!loggedIn()) { if (ACCESS || SERVER) showLogin(); else { connectModal(); toast('Primero conecte el panel con GitHub.'); } return; }
    if (!(await ask('¿Publicar los cambios?', SERVER ? 'Los clientes los verán en la web al momento.' : 'Los clientes los verán en la web en unos minutos (hasta 10 si ya la tenían abierta).', 'Publicar'))) return;
    const btn = $('#btnPublish');
    btn.classList.add('is-busy'); btn.lastChild.textContent = 'Publicando…';
    try {
      await saveContent(JSON.stringify(D, null, 2) + '\n', 'Actualización de contenido desde el panel');
      PUB = norm(D);
      store.set('jf-draft', JSON.stringify(D));
      refreshStatus();
      toast(SERVER ? '¡Publicado! Ya está en la web.' : '¡Publicado! La web se actualizará en unos minutos.', 'ok');
    } catch (err) {
      toast(netMsg(err), 'err');
    } finally {
      btn.classList.remove('is-busy'); btn.lastChild.textContent = 'Publicar cambios';
      refreshStatus();
    }
  }
  $('#btnPublish').addEventListener('click', publish);
  $('#btnDiscard').addEventListener('click', async () => {
    if (!(await ask('¿Deshacer todos los cambios?', 'Volverá a lo que hay publicado ahora mismo en la web.', 'Deshacer'))) return;
    D = JSON.parse(PUB);
    store.del('jf-draft');
    openSet.clear();
    renderNav(); renderEditor(); refreshStatus(); reloadPreview();
    toast('Cambios descartados.');
  });
  addEventListener('beforeunload', (e) => { if (isDirty()) { e.preventDefault(); e.returnValue = ''; } });

  // Arranque: carga el contenido publicado, recupera borradores y detecta cómo se guarda
  fetch('data/content.json', { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
    .then((pub) => {
      PUB = norm(pub);
      let draft = null;
      try { draft = JSON.parse(store.get('jf-draft')); } catch (e) { }
      D = draft && norm(draft) !== PUB ? draft : pub;
      if (D === draft) setTimeout(() => toast('Hemos recuperado sus cambios sin publicar.'), 600);
      renderNav(); renderEditor(); refreshStatus();
      fit(); loadPreview();
      const probe = (url) => fetch(url + '?action=status', { headers: { 'X-Panel-Token': srvToken() || '' }, cache: 'no-store' })
        .then((r) => (r.ok && /json/.test(r.headers.get('content-type') || '') ? r.json() : null)).catch(() => null).then((j) => (j && j.ok ? { url, j } : null));
      return probe('api/panel').then((v) => v || probe('api.php')).then((found) => (found ? (API = found.url, found.j) : null))
        .then((st) => {
          if (st && st.ok) {
            SERVER = true;
            if (!st.logged) { store.del('jf-srv'); sess.del('jf-srv'); }
            refreshStatus();
            if (!st.logged) showLogin();
            return null;
          }
          return fetch('data/acceso.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null).then((acc) => {
            ACCESS = acc && acc.data ? acc : null;
            refreshStatus();
            if (ACCESS && !getCfg()) showLogin();
          });
        });
    })
    .catch(() => {
      openModal('<h2>No se pudo cargar la web</h2><p>El panel necesita leer <b>data/content.json</b>. Ábralo desde la dirección de la web (no como archivo suelto) y recargue la página.</p>');
    });
})();
