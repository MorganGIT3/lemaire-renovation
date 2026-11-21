/* =====================================================================
   1. Vue d'ensemble
   ===================================================================== */
(function () {
  'use strict';
  const U = window.U, $ = U.$, $$ = U.$$;

  function todoState() { const s = Settings.get('todoDone') || {}; return s.day === U.todayISO() ? s : { day: U.todayISO(), ids: [] }; }

  Pages.dashboard = {
    title: 'Vue d\'ensemble',
    render(el) {
      const e = Store.data.entreprise;
      const k = Biz.kpis();
      const today = U.todayISO();
      const dayISO = U.isWeekend(today) ? U.iso(U.workdayOrNext(today)) : today;
      const isToday = dayISO === today;
      // Chantiers du jour, groupés
      const groups = {};
      Biz.assignments(dayISO).forEach((p) => { (groups[p.chantierId] = groups[p.chantierId] || { ch: Biz.chantier(p.chantierId), ws: [], debut: p.debut }).ws.push(Biz.ouvrier(p.ouvrierId)); if (p.debut < groups[p.chantierId].debut) groups[p.chantierId].debut = p.debut; });
      const sites = Object.values(groups).filter((g) => g.ch).sort((a, b) => (a.debut < b.debut ? -1 : 1));
      const todos = Biz.todos();
      const done = todoState();
      const series = Biz.revenueSeries();
      const total6 = series.reduce((a, s) => a + s.value, 0);
      const goal = e.objectifMensuel || 0;
      const goalPct = goal ? Math.round((k.caMois / goal) * 100) : 0;
      const hour = new Date().getHours();
      const hello = hour >= 18 ? 'Bonsoir' : 'Bonjour';
      const nTodo = todos.filter((t) => !done.ids.includes(t.id)).length;

      el.innerHTML = App.hero({
        kicker: `${icon('sunrise', '', 15)}${U.cap(U.fmtLong(today))} · ${U.esc(e.ville)}`,
        title: `${hello} <span class="grad">${U.esc(e.prenomPatron || 'Thomas')}</span>`,
        sub: `${sites.length} chantier${sites.length > 1 ? 's' : ''} ${isToday ? 'aujourd\'hui' : U.fmtWeekday(dayISO)} · ${nTodo} chose${nTodo > 1 ? 's' : ''} à régler. Tout est sous contrôle.`,
        actions: `<a class="btn btn-white press" href="#/devis">${icon('mic')}Dicter un devis</a><a class="btn btn-glass press" href="#/estimation">${icon('calculator')}Estimer un chantier</a>`,
      }) + `<div class="page-body">
        <div class="kpis">
          <div class="card kpi hero-kpi rise lift">
            <div class="kpi-top"><span class="ico-tile sm grad">${icon('euro', '', 17)}</span><span class="trend up" title="Part de l'objectif mensuel">${icon('target')}${goalPct} %</span></div>
            <div class="kpi-val num" data-count="${Math.round(k.caMois)}" data-fmt="eur">0 €</div>
            <div class="kpi-label">CA signé en ${U.monthLabel(0, true)}</div>
            ${Charts.spark(series.map((s) => s.value))}
          </div>
          <a class="card kpi rise lift" href="#/crm">
            <div class="kpi-top"><span class="ico-tile sm">${icon('send', '', 17)}</span>${k.aRelancer ? `<span class="trend" style="background:var(--amber-50);color:var(--amber-700)">${icon('rotate-ccw')}${k.aRelancer} à relancer</span>` : ''}</div>
            <div class="kpi-val num" data-count="${k.attenteCount}" data-fmt="int">0</div>
            <div class="kpi-label">Devis en attente</div>
            <div class="kpi-foot"><b class="num" style="color:var(--ink)">${U.eur(k.attenteMontant)}</b> HT en jeu</div>
          </a>
          <div class="card kpi rise lift">
            <div class="kpi-top"><span class="ico-tile sm green">${icon('handshake', '', 17)}</span></div>
            <div class="kpi-val num" data-count="${k.taux}" data-fmt="pct">0 %</div>
            <div class="kpi-label">Taux de signature</div>
            <div class="kpi-foot">${k.signes} signés sur ${k.emis} · 6 mois</div>
            <div class="kpi-ring">${Charts.ring(k.taux, { size: 50, stroke: 6, label: false, color: 'var(--green)' })}</div>
          </div>
          <a class="card kpi rise lift" href="#/chantiers">
            <div class="kpi-top"><span class="ico-tile sm amber">${icon('hard-hat', '', 17)}</span>${k.retard ? `<span class="trend down">${icon('triangle-alert')}${k.retard} en retard</span>` : ''}</div>
            <div class="kpi-val num" data-count="${k.chantiers.length}" data-fmt="int">0</div>
            <div class="kpi-label">Chantiers en cours</div>
            <div class="kpi-foot"><span class="av-stack">${k.chantiers.slice(0, 4).map((c) => `<span class="av xs" style="--c:${c.couleur}">${U.esc(Biz.client(c.clientId).nom[0])}</span>`).join('')}</span></div>
          </a>
        </div>

        <div class="dash-grid">
          <div class="card rise">
            <div class="card-head"><div><div class="card-title">Chiffre d'affaires signé</div><div class="card-sub">6 derniers mois · montants HT</div></div><div style="text-align:right"><div class="num" style="font-weight:800;font-size:20px;letter-spacing:-.03em">${U.kEur(total6)}</div><div class="card-sub">sur 6 mois</div></div></div>
            <div class="card-body"><div id="caChart"></div></div>
          </div>
          <div class="card rise">
            <div class="card-head"><div><div class="card-title">À faire aujourd'hui</div><div class="card-sub" id="todoSub"></div></div><span class="ico-tile sm amber">${icon('list-checks', '', 17)}</span></div>
            <div class="card-body" id="todoList"></div>
          </div>
        </div>

        <div class="card rise">
          <div class="card-head"><div><div class="card-title">${isToday ? 'Chantiers du jour' : 'Chantiers de ' + U.fmtWeekday(dayISO)}</div><div class="card-sub">${U.cap(U.fmtLong(dayISO))} · ${Biz.assignments(dayISO).length} compagnons affectés</div></div><a class="link-btn" href="#/planning">Planning${icon('chevron-right', '', 16)}</a></div>
          <div class="card-body"><div class="today-sites">${sites.length ? sites.map((g, i) => `
            <a class="tsite lift" href="#/chantiers/${g.ch.id}">
              <span class="ph" ${U.bgAttr(g.ch.photo)}></span>
              <span class="info"><b class="ellip">${U.esc(Biz.clientShort(Biz.client(g.ch.clientId)))}</b><span class="s ellip" style="display:block">${U.esc(g.ch.titre)}</span>
                <span class="row" style="margin-top:6px;gap:8px"><span class="time-chip">${icon('clock', '', 13)}${g.debut.replace(':', 'h')}</span><span class="av-stack">${g.ws.map((w) => U.avatar(w, 'xs')).join('')}</span></span></span>
              <span class="icon-btn sm">${icon('chevron-right', '', 18)}</span>
            </a>`).join('') : `<div class="empty">${icon('calendar-days', '', 28)}<b>Aucun chantier planifié</b>Glisse tes compagnons sur les chantiers dans le planning.</div>`}</div></div>
        </div>
      </div>`;

      Charts.bars($('#caChart', el), series.map((s, i) => Object.assign({}, s, { full: U.cap(U.monthLabel(i - 5, true)) })), { goal, label: 'Chiffre d\'affaires signé par mois', suffix: ' HT' });

      const paintTodos = () => {
        const st = todoState();
        const list = $('#todoList', el);
        const left = todos.filter((t) => !st.ids.includes(t.id)).length;
        $('#todoSub', el).textContent = todos.length ? (left ? left + ' action' + (left > 1 ? 's' : '') + ' restante' + (left > 1 ? 's' : '') : 'Tout est fait, bravo !') : 'Rien d\'urgent';
        if (!todos.length) { list.innerHTML = `<div class="empty">${U.checkSVG()}<b>Rien d'urgent</b>Profite-en pour passer sur les chantiers.</div>`; return; }
        list.innerHTML = todos.map((t, i) => `<div class="todo ${t.tone} ${st.ids.includes(t.id) ? 'done' : ''} rise" style="--i:${i}" data-id="${t.id}">
            <button class="todo-check" data-act="check" aria-label="Marquer comme fait">${icon('check', '', 15)}</button>
            <div class="tx"><b class="tline">${icon(t.icon, '', 15)}${U.esc(t.title)}</b><span>${U.esc(t.sub)}</span>
              <div class="todo-act">${t.kind === 'relance' ? `<button class="btn btn-soft btn-xs" data-act="relance" data-ref="${t.ref}">${icon('sparkles')}Relancer avec l'IA</button>` : t.kind === 'facture' ? `<button class="btn btn-outline btn-xs" data-act="payer" data-ref="${t.ref}">${icon('check')}Marquer payée</button><a class="btn btn-ghost btn-xs" href="#/plus">Voir</a>` : `<a class="btn btn-outline btn-xs" href="#/chantiers/${t.ref}">${icon('eye')}Voir le chantier</a>`}</div></div>
          </div>`).join('');
      };
      paintTodos();
      $('#todoList', el).addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-act]'); if (!b) return;
        const row = b.closest('.todo'); const id = row.dataset.id;
        const st = todoState();
        const toggle = (on) => { st.ids = on ? Array.from(new Set(st.ids.concat(id))) : st.ids.filter((x) => x !== id); Settings.set('todoDone', st); };
        if (b.dataset.act === 'check') { const on = !st.ids.includes(id); toggle(on); paintTodos(); if (on) U.buzz(10); }
        if (b.dataset.act === 'relance') Pages.crm.openRelance(b.dataset.ref, () => { toggle(true); paintTodos(); });
        if (b.dataset.act === 'payer') { Store.update('factures', b.dataset.ref, { statut: 'payee' }); toggle(true); paintTodos(); U.toast('Facture marquée comme payée', { type: 'success' }); }
      });
    },
  };
})();
