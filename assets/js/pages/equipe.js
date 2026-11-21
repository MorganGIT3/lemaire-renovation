/* =====================================================================
   8. Équipe — compagnons, métiers, disponibilités, heures, chantier du jour
   ===================================================================== */
(function () {
  'use strict';
  const U = window.U, $ = U.$, $$ = U.$$;
  const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven'];

  function dayState(o, date) {
    const abs = Biz.absence(o.id, date);
    if (abs) return { kind: 'off', label: abs.motif };
    const a = Biz.workerDay(o.id, date)[0];
    if (a) return { kind: 'busy', a, ch: Biz.chantier(a.chantierId) };
    return { kind: 'free' };
  }

  Pages.equipe = {
    title: 'Équipe',
    render(el) {
      const ws = Store.list('ouvriers');
      const today = U.todayISO();
      const ref = U.isWeekend(today) ? U.iso(U.workdayOrNext(today)) : today;
      const mon = U.startOfWeek(ref);
      const todayIdx = U.daysBetween(U.iso(mon), today);
      const onSite = ws.filter((o) => dayState(o, ref).kind === 'busy').length;
      const totalH = ws.reduce((a, o) => a + Biz.weekHours(o.id, mon).reduce((x, y) => x + y, 0), 0);
      el.innerHTML = App.hero({
        kicker: `${icon('users', '', 15)}Les compagnons`,
        title: 'Équipe',
        sub: `${ws.length} compagnons · ${onSite} sur chantier ${ref === today ? 'aujourd\'hui' : U.fmtWeekday(ref)} · ${U.nf0.format(totalH)} h planifiées cette semaine`,
        actions: `<a class="btn btn-white press" href="#/planning">${icon('calendar-days')}Ouvrir le planning</a>`,
        stats: `<div class="hstat"><b class="num">${onSite}/${ws.length}</b><span>sur chantier</span></div><div class="hstat"><b class="num">${U.nf0.format(totalH)} h</b><span>cette semaine</span></div><div class="hstat"><b class="num">${ws.length - onSite}</b><span>disponible${ws.length - onSite > 1 ? 's' : ''} / absent${ws.length - onSite > 1 ? 's' : ''}</span></div>`,
      }) + `<div class="page-body"><div class="team-grid" id="team"></div></div>`;
      const paint = () => {
        $('#team', el).innerHTML = Store.list('ouvriers').map((o, i) => {
          const st = dayState(o, ref);
          const hours = Biz.weekHours(o.id, mon);
          const tot = hours.reduce((a, b) => a + b, 0);
          const two = Array.from({ length: 10 }, (_, k) => dayState(o, U.iso(U.addDays(mon, k < 5 ? k : k + 2))).kind);
          const todayChip = st.kind === 'busy'
            ? `<a class="route-card" href="#/chantiers/${st.ch.id}" style="text-decoration:none;color:inherit;padding:10px 12px"><span class="ico-tile sm" style="background:color-mix(in srgb, ${st.ch.couleur} 14%, var(--surface, #fff));color:${st.ch.couleur}">${icon(Biz.TYPE_ICONS[st.ch.type] || 'hammer', '', 16)}</span><span class="grow"><b class="ellip" style="display:block;font-size:13.5px">${U.esc(Biz.clientShort(Biz.client(st.ch.clientId)))} · ${st.a.debut.replace(':', 'h')}</b><span class="small muted ellip" style="display:block">${U.esc(st.ch.adresse + ', ' + st.ch.ville)}</span></span>${icon('chevron-right', '', 16)}</a>`
            : st.kind === 'off' ? `<div class="notice gray" style="padding:10px 12px">${icon('sun', '', 18)}<span><b>${U.esc(st.label)}</b> ${ref === today ? 'aujourd\'hui' : U.fmtWeekday(ref)}</span></div>`
              : `<div class="notice green" style="padding:10px 12px">${icon('circle-check', '', 18)}<span><b>Disponible</b> — à affecter dans le planning</span></div>`;
          return `<div class="card worker lift rise" style="--i:${i};--c:${o.couleur}" data-o="${o.id}">
            <div class="head">${U.avatar(o, 'lg ring', st.kind === 'busy' ? 'busy' : st.kind === 'off' ? 'off' : '')}<div class="grow"><div class="name">${U.esc(o.prenom + ' ' + o.nom)}</div><div class="job">${U.esc(o.metier)}</div></div>
              <a class="icon-btn" href="${U.telLink(o.tel)}" aria-label="Appeler ${U.esc(o.prenom)}">${icon('phone', '', 18)}</a><button class="icon-btn" data-edit="${o.id}" aria-label="Modifier">${icon('pencil', '', 17)}</button></div>
            <div><div class="label" style="margin-bottom:6px">${ref === today ? 'Aujourd\'hui' : U.cap(U.fmtWeekday(ref))}</div>${todayChip}</div>
            <div><div class="metric-row"><span>Heures de la semaine</span><b class="num">${U.nf1.format(tot)} h <span class="muted" style="font-weight:500">/ 39 h</span></b></div>
              <div class="hours-bars">${hours.map((h, k) => { const off = dayState(o, U.iso(U.addDays(mon, k))).kind === 'off'; return `<div class="hb ${k === todayIdx ? 'today' : ''} ${off ? 'off' : ''}" title="${DAYS[k]} : ${off ? 'absent' : U.nf1.format(h) + ' h'}"><i style="--h:${off ? 100 : Math.max(6, (h / 9) * 100)}%;--i:${k}"></i><span>${DAYS[k]}</span></div>`; }).join('')}</div></div>
            <div><div class="metric-row"><span>Disponibilités sur 2 semaines</span><span class="xs muted">${two.filter((x) => x === 'free').length} j libres</span></div><div class="dispo">${two.map((k) => `<i class="${k === 'busy' ? 'busy' : k === 'off' ? 'off' : ''}" style="--c:${o.couleur}"></i>`).join('')}</div></div>
            <div class="row wrap" style="gap:6px">${(o.competences || []).map((c) => `<span class="tag">${U.esc(c)}</span>`).join('')}</div>
          </div>`;
        }).join('');
      };
      paint();
      $('#team', el).addEventListener('click', (e) => { const b = e.target.closest('[data-edit]'); if (b) workerSheet(Biz.ouvrier(b.dataset.edit), paint); });
    },
  };

  function workerSheet(o, done) {
    const colors = ['#7C3AED', '#0EA5E9', '#F59E0B', '#EC4899', '#10B981', '#6366F1', '#14B8A6', '#EF4444'].map(U.tint);
    const body = U.h(`<form class="form-grid two" id="wForm">
      <label class="field"><span class="label">Prénom</span><input class="input" name="prenom" value="${U.esc(o.prenom)}"></label>
      <label class="field"><span class="label">Nom</span><input class="input" name="nom" value="${U.esc(o.nom)}"></label>
      <label class="field span-2"><span class="label">Métier</span><input class="input" name="metier" value="${U.esc(o.metier)}"></label>
      <label class="field span-2"><span class="label">Téléphone portable (reçoit les SMS du planning)</span><input class="input" name="tel" type="tel" value="${U.esc(o.tel)}"><span class="hint">Pour la démo, mets ici ton propre numéro : c'est lui qui recevra le SMS quand tu glisses ce compagnon sur un chantier.</span></label>
      <div class="field span-2"><span class="label">Couleur</span><div class="chips wrap" id="wColor">${colors.map((c) => `<button type="button" class="chip ${c === o.couleur ? 'on' : ''}" data-c="${c}" style="--c:${c}"><span class="av xs" style="--c:${c}"></span></button>`).join('')}</div></div>
    </form>`);
    const foot = U.h(`<div style="display:contents"><button class="btn btn-outline" data-close>Annuler</button><button class="btn btn-primary" id="wSave">${icon('check')}Enregistrer</button></div>`);
    const s = U.openSheet({ title: U.esc(o.prenom + ' ' + o.nom), subtitle: U.esc(o.metier), icon: 'hard-hat', body, foot });
    let color = o.couleur;
    $('#wColor', body).addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; color = b.dataset.c; $$('.chip', body).forEach((x) => x.classList.toggle('on', x === b)); });
    $('#wSave', foot).addEventListener('click', () => {
      const fd = Object.fromEntries(new FormData($('#wForm', body)).entries());
      Object.assign(o, fd, { couleur: color }); Store.touch('ouvriers', o.id); s.close(); U.toast('Fiche de ' + U.esc(o.prenom) + ' mise à jour', { type: 'success' }); done && done();
    });
  }
  Pages.equipe.workerSheet = workerSheet;
})();
