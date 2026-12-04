(() => {
  // Pinta la web con los datos de data/content.json (los que se editan desde admin.html).
  // Si el archivo no carga, se queda el HTML de index.html tal cual.
  const q = (s, c = document) => c.querySelector(s);
  const qa = (s, c = document) => [...c.querySelectorAll(s)];
  const PREVIEW = /[?&]jf-preview\b/.test(location.search);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rich = (s) => esc(s).replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
  const tel = (p) => { const d = String(p || '').replace(/\D/g, ''); return d ? `tel:+${d.length === 9 ? '34' + d : d}` : ''; };
  const slug = (s, i) => (String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pestana') + '-' + i;
  const PLACA = '<span class="placa" role="img" aria-label="Sánchez y Mollá Abogados" data-reveal><span class="placa__wordmark">SÁNCHEZ Y MOLLÁ</span><span class="placa__s">Abogados</span></span>';

  const text = (path, v) => qa(`[data-c="${path}"]`).forEach((el) => { el.textContent = v; });

  function apply(D) {
    const S = D.site || {};
    const phones = (S.phones || []).filter(Boolean);

    if (D.hero) { text('hero.title', D.hero.title); text('hero.lead', D.hero.lead); }
    if (D.plazos) { text('plazos.title', D.plazos.title); text('plazos.note', D.plazos.note); }

    const notice = q('[data-notice]');
    if (notice) {
      const on = D.notice && D.notice.on && String(D.notice.text || '').trim();
      notice.hidden = !on;
      if (on) q('[data-notice-text]', notice).innerHTML = rich(D.notice.text);
    }

    const sv = D.services;
    if (sv && Array.isArray(sv.items)) {
      text('services.title', sv.title);
      text('services.lead', sv.lead);
      const idx = q('[data-stack-index]');
      if (idx) idx.innerHTML = sv.items.map((s, i) => `<li><a href="#${esc(s.id)}"${i === 0 ? ' aria-current="true"' : ''}><span class="num">${i + 1}</span>${esc(s.short || s.title)}</a></li>`).join('');
      const sheets = q('[data-sheets]');
      if (sheets) {
        sheets.innerHTML = sv.items.map((s) => `
      <article class="sheet${s.placa ? ' sheet--juridica' : ''}" id="${esc(s.id)}" data-sheet>
        <h3 class="sheet__title">${esc(s.title)}</h3>
        ${s.lead ? `<p class="sheet__lead">${esc(s.lead)}</p>` : ''}
        <dl class="sheet__rows" data-ledger data-reveal>
          ${(s.rows || []).filter((r) => r.k || r.v).map((r) => `<div><dt>${esc(r.k)}</dt><dd>${esc(r.v)}</dd></div>`).join('')}
          ${s.placa ? `<div><dt>Despacho</dt><dd>${PLACA}</dd></div>` : ''}
        </dl>
      </article>`).join('');
      }
    }

    const T = D.team;
    if (T && Array.isArray(T.members)) {
      text('team.title', T.title);
      text('team.lead', T.lead);
      const list = q('[data-team]');
      if (list) list.innerHTML = T.members.map((m) => `
      <li class="miembro">
        <p class="miembro__num"><span>${esc(m.label)}</span><b class="mono">${esc(m.num)}</b></p>
        <div class="miembro__body">
          <h3 class="miembro__name">${esc(m.name)}</h3>
          ${m.role ? `<p class="miembro__role">${esc(m.role)}</p>` : ''}
          ${m.org ? `<p class="miembro__org">${esc(m.org)}</p>` : ''}
        </div>
      </li>`).join('');
    }

    const Dc = D.docs;
    if (Dc && Array.isArray(Dc.tabs) && Dc.tabs.length) {
      text('docs.title', Dc.title);
      text('docs.lead', Dc.lead);
      const sw = q('[data-switch]');
      if (sw) {
        const ids = Dc.tabs.map((t, i) => slug(t.label, i));
        sw.innerHTML = `<div class="seg" role="tablist" aria-label="Tipo de cliente" data-seg>
        ${Dc.tabs.map((t, i) => `<button type="button" role="tab" id="t-${ids[i]}" aria-controls="p-${ids[i]}" aria-selected="${i === 0}"${i ? ' tabindex="-1"' : ''}>${esc(t.label)}</button>`).join('')}
        <span class="seg__ink" aria-hidden="true" data-seg-ink></span>
      </div>
      <div class="docs__panels">
        ${Dc.tabs.map((t, i) => `<ol class="docs__list" data-ledger data-reveal role="tabpanel" id="p-${ids[i]}" aria-labelledby="t-${ids[i]}"${i ? ' data-hide' : ''}>${(t.items || []).filter(Boolean).map((x) => `<li>${esc(x)}</li>`).join('')}</ol>`).join('')}
      </div>`;
      }
    }

    qa('[data-tel]').forEach((a) => {
      const p = phones[+a.dataset.tel];
      if (!p) { a.hidden = true; return; }
      a.hidden = false;
      a.href = tel(p);
      a.textContent = a.dataset.telLabel ? a.dataset.telLabel.replace('{n}', p) : p;
    });
    if (S.email) qa('[data-mail]').forEach((a) => { a.href = `mailto:${S.email}`; a.textContent = S.email; });
    if (S.street || S.city) qa('[data-addr]').forEach((el) => { el.innerHTML = `${esc(S.street)}<br>${esc(S.city)}`; });
    if (S.mapsUrl) qa('[data-maps]').forEach((a) => { a.href = S.mapsUrl; });
    qa('[data-hours]').forEach((el) => {
      const h = String(S.hours || '').trim();
      el.innerHTML = h ? esc(h).replace(/\n/g, '<br>') : '<span class="fill" data-fill="horario">Horario por confirmar</span>';
    });
  }

  const load = () => {
    if (PREVIEW) {
      try { const d = JSON.parse(localStorage.getItem('jf-draft')); if (d) return Promise.resolve(d); } catch (e) { }
    }
    return fetch('data/content.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : Promise.reject(r.status)));
  };

  const JF = (window.JF = { data: null, preview: PREVIEW });
  window.JF_READY = load()
    .then((D) => { JF.data = D; apply(D); })
    .catch(() => { });
})();
