/* =====================================================================
   4. Planning — semaine, compagnons en lignes, chantiers en blocs.
   Glisser un compagnon sur un chantier → l'IA écrit son message → SMS / WhatsApp
   ===================================================================== */
(function () {
  'use strict';
  const U = window.U, $ = U.$, $$ = U.$$;
  const HOURS = ['07:00', '07:30', '08:00', '08:30', '09:00', '13:30'];

  function nextDays(n) { const out = []; let d = U.workdayOrNext(U.TODAY()); while (out.length < n) { out.push(U.iso(d)); d = U.nextWorkday(d, 1); } return out; }
  function dayPill(date) { const n = U.daysBetween(U.todayISO(), date); return n === 0 ? 'Aujourd\'hui' : n === 1 ? 'Demain' : U.cap(U.fmtDay(date)); }
  function defaultHours(oid) { const p = Store.list('planning').filter((x) => x.ouvrierId === oid); if (!p.length) return ['07:30', '16:30']; const last = p[p.length - 1]; return [last.debut, last.fin]; }

  Pages.planning = {
    title: 'Planning',
    render(el) {
      const days = nextDays(6);
      let day = Settings.get('planDay');
      if (!days.includes(day)) day = days[U.daysBetween(U.todayISO(), days[0]) === 0 ? 1 : 0];
      let week = U.startOfWeek(U.workdayOrNext(U.TODAY()));
      const dnds = [];

      el.innerHTML = App.hero({
        kicker: `${icon('calendar-days', '', 15)}Organisation des équipes`,
        title: 'Planning',
        sub: 'Glisse un compagnon sur un chantier : l\'IA lui écrit son message, il part par SMS.',
        actions: `<a class="btn btn-white press" href="#/equipe">${icon('users')}Équipe</a><button class="btn btn-glass press" id="toGrid">${icon('table')}Voir la semaine</button>`,
      }) + `<div class="page-body">
        <div class="card rise" id="assignCard">
          <div class="card-head"><div><div class="card-title">${icon('move-horizontal', '', 18)}Affecter un compagnon</div><div class="card-sub">Appuie longuement sur un compagnon, puis glisse-le sur un chantier.</div></div><span class="ai-pill">${icon('sparkles', '', 13)}Message IA</span></div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:14px">
            <div class="chips" id="dayPills">${days.map((d) => `<button class="chip ${d === day ? 'on' : ''}" data-d="${d}">${dayPill(d)}</button>`).join('')}</div>
            <div class="worker-tray" id="tray"></div>
            <div class="drop-grid" id="drops"></div>
          </div>
        </div>
        <div class="card rise" id="gridCard">
          <div class="card-head" style="padding-bottom:14px"><div class="week-head"><button class="icon-btn" id="wPrev" aria-label="Semaine précédente">${icon('chevron-left')}</button><div><div class="card-title" id="wTitle"></div><div class="card-sub">Glisse un bloc pour le déplacer · touche-le pour les détails</div></div><button class="icon-btn" id="wNext" aria-label="Semaine suivante">${icon('chevron-right')}</button></div><button class="btn btn-outline btn-sm" id="wToday">Cette semaine</button></div>
          <div class="plan-wrap" id="planWrap"></div>
        </div>
      </div>`;

      /* ---------- Affectation rapide ---------- */
      const paintTray = () => {
        $('#tray', el).innerHTML = Store.list('ouvriers').map((o) => {
          const abs = Biz.absence(o.id, day);
          const a = Biz.workerDay(o.id, day)[0];
          const ch = a && Biz.chantier(a.chantierId);
          const sub = abs ? abs.motif : ch ? 'Chez ' + Biz.client(ch.clientId).nom : 'Disponible';
          return `<div class="wchip ${a || abs ? 'busy' : ''}" ${abs ? '' : 'data-drag'} data-o="${o.id}" title="${U.esc(o.prenom)} · ${U.esc(sub)}">${U.avatar(o, '', abs ? 'off' : a ? 'busy' : '')}<div><div class="nm">${U.esc(o.prenom)}</div><div class="jb">${U.esc(sub)}</div></div>${abs ? '' : `<span class="grip">${icon('grip-vertical', '', 16)}</span>`}</div>`;
        }).join('');
      };
      const sitesFor = () => Biz.activeSites().filter((c) => Biz.statut(c) !== 'a_venir' || U.daysBetween(day, c.debut) <= 10).sort((a, b) => { const o = { en_retard: 0, en_cours: 1, a_venir: 2 }; return o[Biz.statut(a)] - o[Biz.statut(b)]; });
      const dropHTML = (ch) => {
        const asg = Biz.assignments(day).filter((p) => p.chantierId === ch.id);
        const c = Biz.client(ch.clientId);
        return `<div class="dropsite" data-drop data-ch="${ch.id}"><span class="ph" ${U.bgAttr(ch.photo)}></span><div class="info"><b class="ellip">${U.esc(Biz.clientShort(c))}</b><span class="s ellip" style="display:block">${U.esc(ch.adresse + ', ' + ch.ville)}</span>
          <div class="assigned">${asg.length ? asg.map((p) => `<span data-asg="${p.id}" title="${U.esc(Biz.ouvrier(p.ouvrierId).prenom)} · ${p.debut}">${U.avatar(Biz.ouvrier(p.ouvrierId), 'sm', p.messageEnvoye ? '' : 'away')}</span>`).join('') : '<span class="hint">Glisse quelqu\'un ici</span>'}</div></div>
          ${Pages.chantiers.statusBadge(ch, 'sm')}</div>`;
      };
      const paintDrops = () => { $('#drops', el).innerHTML = sitesFor().map(dropHTML).join(''); U.hydrateMedia($('#drops', el)); };
      const paintAssign = () => { paintTray(); paintDrops(); };
      paintAssign();

      $('#dayPills', el).addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; day = b.dataset.d; Settings.set('planDay', day); $$('.chip', $('#dayPills', el)).forEach((x) => x.classList.toggle('on', x === b)); paintAssign(); });
      $('#drops', el).addEventListener('click', (e) => { const a = e.target.closest('[data-asg]'); if (!a) return; const p = Store.get('planning', a.dataset.asg); if (p) blockSheet(p, refreshAll); });

      dnds.push(DnD.make($('#assignCard', el), {
        item: '.wchip[data-drag]', zone: '.dropsite',
        scrollers: () => [$('#tray', el)],
        onDrop: async (item, zone) => {
          const o = Biz.ouvrier(item.dataset.o), ch = Biz.chantier(zone.dataset.ch);
          if (!o || !ch) return null;
          const existing = Biz.workerDay(o.id, day)[0];
          let p;
          if (existing && existing.chantierId === ch.id) { U.toast(`${U.esc(o.prenom)} est déjà sur ce chantier`, { icon: 'info' }); return null; }
          if (existing) { existing.chantierId = ch.id; existing.messageEnvoye = false; p = existing; Store.touch('planning', p.id); }
          else { const [h1, h2] = defaultHours(o.id); p = { id: U.uid('p'), ouvrierId: o.id, chantierId: ch.id, date: day, debut: h1, fin: h2, note: '', messageEnvoye: false }; Store.add('planning', p); }
          if (!ch.equipe.includes(o.id)) { ch.equipe.push(o.id); Store.touch('chantiers', ch.id); }
          // Re-rendu du chantier cible + du compagnon
          zone.outerHTML = dropHTML(ch);
          const nz = $(`.dropsite[data-ch="${ch.id}"]`, el); U.hydrateMedia(nz);
          paintTray(); if (existing) paintDrops();
          paintGrid();
          setTimeout(() => messageSheet(p, refreshAll), 420);
          const target = $(`.dropsite[data-ch="${ch.id}"] [data-asg="${p.id}"]`, el);
          return target ? target.firstElementChild : null;
        },
      }));

      /* ---------- Grille de la semaine ---------- */
      const paintGrid = () => {
        const ws = Store.list('ouvriers');
        const ds = [0, 1, 2, 3, 4].map((i) => U.iso(U.addDays(week, i)));
        const today = U.todayISO();
        $('#wTitle', el).textContent = 'Semaine du ' + U.parseISO(ds[0]).getDate() + ' au ' + U.fmtDate(ds[4]);
        let h = `<div class="plan" style="--days:5"><div class="dh-corner">Compagnon</div>${ds.map((d) => `<div class="dh ${d === today ? 'today' : ''}">${U.fmtWeekday(d).slice(0, 3)}<b>${U.parseISO(d).getDate()}</b></div>`).join('')}`;
        ws.forEach((o) => {
          h += `<div class="ph-cell">${U.avatar(o, 'sm')}<div style="min-width:0"><div class="nm ellip">${U.esc(o.prenom)}</div><div class="jb ellip">${U.esc(o.metier.split('·')[0])}</div></div></div>`;
          ds.forEach((d) => {
            const abs = Biz.absence(o.id, d);
            const items = Biz.workerDay(o.id, d);
            h += `<div class="cell ${d === today ? 'today' : ''}" data-cell data-o="${o.id}" data-d="${d}">${abs ? `<div class="blk absent"><b>${U.esc(abs.motif)}</b><span>Absent</span></div>` : ''}${items.map((p) => { const ch = Biz.chantier(p.chantierId); if (!ch) return ''; return `<div class="blk ${p.messageEnvoye ? 'sent' : ''}" data-blk="${p.id}" style="--c:${ch.couleur}"><b>${U.esc(Biz.client(ch.clientId).nom)}</b><span class="num">${p.debut.replace(':', 'h')} – ${p.fin.replace(':', 'h')}</span></div>`; }).join('')}</div>`;
          });
        });
        $('#planWrap', el).innerHTML = h + '</div>';
      };
      paintGrid();
      const refreshAll = () => { paintAssign(); paintGrid(); };
      $('#wPrev', el).addEventListener('click', () => { week = U.addDays(week, -7); paintGrid(); });
      $('#wNext', el).addEventListener('click', () => { week = U.addDays(week, 7); paintGrid(); });
      $('#wToday', el).addEventListener('click', () => { week = U.startOfWeek(U.workdayOrNext(U.TODAY())); paintGrid(); });
      $('#toGrid', el).addEventListener('click', () => $('#gridCard', el).scrollIntoView({ behavior: 'smooth', block: 'start' }));
      $('#planWrap', el).addEventListener('click', (e) => { const b = e.target.closest('[data-blk]'); if (!b) return; const p = Store.get('planning', b.dataset.blk); if (p) blockSheet(p, refreshAll); });
      dnds.push(DnD.make($('#planWrap', el), {
        item: '.blk[data-blk]', zone: '.cell[data-cell]',
        scrollers: () => [$('#planWrap', el)],
        canDrop: (item, zone) => !Biz.absence(zone.dataset.o, zone.dataset.d),
        onDrop: (item, zone) => {
          const p = Store.get('planning', item.dataset.blk); if (!p) return null;
          if (p.ouvrierId === zone.dataset.o && p.date === zone.dataset.d) return null;
          const moved = p.ouvrierId !== zone.dataset.o || p.date !== zone.dataset.d;
          p.ouvrierId = zone.dataset.o; p.date = zone.dataset.d; if (moved) p.messageEnvoye = false;
          Store.touch('planning', p.id);
          paintGrid(); paintAssign();
          const o = Biz.ouvrier(p.ouvrierId);
          U.toast(`${U.esc(o.prenom)} · ${U.esc(Biz.client(Biz.chantier(p.chantierId).clientId).nom)} · ${U.dayWord(p.date)}`, { icon: 'calendar-days' });
          return $(`[data-blk="${p.id}"]`, el);
        },
      }));
      return () => dnds.forEach((d) => d.destroy());
    },
  };

  /* ---------- Détail d'une affectation ---------- */
  function blockSheet(p, done) {
    const o = Biz.ouvrier(p.ouvrierId), ch = Biz.chantier(p.chantierId), c = Biz.client(ch.clientId);
    const body = U.h(`<div class="col" style="gap:14px">
      <div class="route-card"><span class="ph" style="width:54px;height:54px;border-radius:14px;flex:none;background:center/cover" ${U.bgAttr(ch.photo)}></span><div class="grow"><b>${U.esc(Biz.clientShort(c))}</b><div class="small muted">${U.esc(Biz.siteAddress(ch))}</div></div></div>
      <div class="form-grid two"><label class="field"><span class="label">Début</span><input class="input" type="time" id="bStart" value="${p.debut}"></label><label class="field"><span class="label">Fin</span><input class="input" type="time" id="bEnd" value="${p.fin}"></label></div>
      ${p.messageEnvoye ? `<div class="notice green">${icon('circle-check', '', 18)}<span>Message envoyé à ${U.esc(o.prenom)}.</span></div>` : `<div class="notice amber">${icon('message-circle', '', 18)}<span>${U.esc(o.prenom)} n'a pas encore reçu son message.</span></div>`}
    </div>`);
    U.hydrateMedia(body);
    const foot = U.h(`<div style="display:contents"><button class="btn btn-danger btn-icon" id="bDel" aria-label="Retirer">${icon('trash-2')}</button><button class="btn btn-outline" id="bSave">Enregistrer</button><button class="btn btn-primary" id="bMsg">${icon('sparkles')}Message</button></div>`);
    const s = U.openSheet({ title: U.esc(o.prenom) + ' · ' + U.cap(U.dayWord(p.date)), subtitle: U.esc(o.metier), icon: 'calendar-days', body, foot });
    const saveTimes = () => { p.debut = $('#bStart', body).value || p.debut; p.fin = $('#bEnd', body).value || p.fin; Store.touch('planning', p.id); };
    $('#bSave', foot).addEventListener('click', () => { saveTimes(); s.close(); done(); U.toast('Horaires mis à jour', { type: 'success' }); });
    $('#bMsg', foot).addEventListener('click', () => { saveTimes(); s.close(); setTimeout(() => messageSheet(p, done), 250); });
    $('#bDel', foot).addEventListener('click', () => { Store.remove('planning', p.id); s.close(); done(); U.toast(U.esc(o.prenom) + ' retiré du chantier ' + U.esc(c.nom)); });
  }

  /* ---------- Message IA au compagnon ---------- */
  function messageSheet(p, done) {
    const o = Biz.ouvrier(p.ouvrierId), ch = Biz.chantier(p.chantierId), c = Biz.client(ch.clientId);
    const smsMode = AI.can('sms');
    let ctrl = null, text = '';
    const body = U.h(`<div class="col" style="gap:14px">
      <div class="row wrap" style="gap:8px"><span class="badge violet">${icon('calendar', '', 14)}${U.cap(U.dayWord(p.date))}</span><span class="badge">${icon('map-pin', '', 14)}${U.esc(c.nom)} · ${U.esc(ch.ville)}</span></div>
      <div><div class="label" style="margin-bottom:8px">Heure d'arrivée</div><div class="chips" id="mHours">${HOURS.map((h) => `<button class="chip ${h === p.debut ? 'on' : ''}" data-h="${h}">${h.replace(':', 'h')}</button>`).join('')}</div></div>
      <div class="ai-status-line" id="mStatus"></div>
      <div class="msg-bubble out" id="mBubble"></div>
      <div class="phone-line">${icon('smartphone', '', 18)}<span class="grow"><b>${U.esc(o.tel)}</b> · ${U.esc(o.prenom)}</span><button class="link-btn" id="mEditTel">Modifier</button></div>
      ${smsMode ? '' : `<div class="notice gray">${icon('info', '', 18)}<span>${AI.missing('sms').title}. ${AI.missing('sms').text}</span></div>`}
    </div>`);
    const foot = U.h(`<div style="display:contents">${smsMode ? `<button class="btn btn-whatsapp" id="mWa" style="flex:0 0 auto">${icon('message-circle')}</button><button class="btn btn-primary" id="mSms">${icon('send')}Envoyer le SMS</button>` : `<button class="btn btn-outline" id="mCopy" style="flex:0 0 auto">${icon('copy')}</button><button class="btn btn-whatsapp" id="mWa">${icon('message-circle')}Envoyer sur WhatsApp</button>`}</div>`);
    const s = U.openSheet({ title: 'Message pour ' + U.esc(o.prenom), subtitle: U.esc(Biz.clientShort(c)) + ' · ' + U.esc(ch.adresse), icon: 'message-circle', body, foot, onClose: () => ctrl && ctrl.abort() });
    const bubble = $('#mBubble', body), status = $('#mStatus', body);
    const setBusy = (on) => $$('button', foot).forEach((b) => (b.disabled = on));

    const context = () => {
      const team = Biz.assignments(p.date).filter((x) => x.chantierId === ch.id && x.ouvrierId !== o.id).map((x) => { const w = Biz.ouvrier(x.ouvrierId); return w.prenom + ' (' + w.metier.split('·')[0].trim().toLowerCase() + ')'; });
      const todo = (ch.etapes || []).filter((e) => !e.done).slice(0, 3);
      return `Compagnon : ${o.prenom} — ${o.metier}.
Date : ${U.dayWord(p.date)} (${U.fmtLong(p.date)}), arrivée à ${p.debut.replace(':', 'h')}.
Chantier : ${c.nom} — ${ch.titre}.
Adresse : ${ch.adresse}, ${ch.ville}.
Prochaines étapes du chantier : ${todo.length ? todo.map((e) => e.label + (e.materiel ? ' (matériel : ' + e.materiel + ')' : '')).join(' ; ') : 'finitions et nettoyage'}.
${ch.acces ? 'Accès : ' + ch.acces + '\n' : ''}${team.length ? 'Avec lui ce jour-là : ' + team.join(', ') + '.' : 'Il sera seul sur le chantier ce jour-là.'}`;
    };
    async function write() {
      ctrl && ctrl.abort();
      if (!AI.can('text')) {
        status.innerHTML = `<span class="ico-tile sm amber">${icon('key-round', '', 16)}</span><span>${AI.missing('text').title} — écris le message toi-même :</span>`;
        bubble.innerHTML = `<textarea id="mText" rows="4" placeholder="Ton message pour ${U.esc(o.prenom)}…"></textarea>`;
        return;
      }
      ctrl = new AbortController(); text = '';
      setBusy(true);
      status.innerHTML = `<span class="ai-orb sm"></span><span class="ai-shimmer">L'IA écrit le message de ${U.esc(o.prenom)}…</span>`;
      bubble.innerHTML = '<span class="caret"></span>';
      const caret = bubble.firstElementChild;
      try {
        const demoData = { o, ch, c, p, team: Biz.assignments(p.date).filter((x) => x.chantierId === ch.id && x.ouvrierId !== o.id).map((x) => Biz.ouvrier(x.ouvrierId)), todo: (ch.etapes || []).filter((e) => !e.done) };
        await AI.stream(AI.PROMPTS.messageOuvrier(context(), demoData), { signal: ctrl.signal, onText: (dl, full) => { text = full; caret.textContent = full; }, onReset: () => { caret.textContent = ''; } });
        text = text.trim();
        status.innerHTML = `${U.checkSVG('sm')}<span>Message prêt — tu peux le modifier</span>`;
        bubble.innerHTML = `<textarea id="mText" rows="4">${U.esc(text)}</textarea>`;
        const ta = $('#mText', bubble); ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px';
      } catch (err) {
        if (err.code === 'abort') return;
        status.innerHTML = `<span class="ico-tile sm red">${icon('triangle-alert', '', 16)}</span><span>${U.esc(err.message)}</span>`;
        bubble.innerHTML = `<textarea id="mText" rows="4" placeholder="Écris ton message…"></textarea>`;
      } finally { setBusy(false); }
    }
    const current = () => { const ta = $('#mText', bubble); return (ta ? ta.value : text).trim(); };
    const markSent = (how) => {
      p.messageEnvoye = true; Store.touch('planning', p.id);
      status.innerHTML = `${U.checkSVG()}<b>${how === 'sms' ? 'SMS envoyé à ' + U.esc(o.prenom) : 'Message prêt dans WhatsApp'}</b>`;
      done && done();
    };
    write();
    $('#mHours', body).addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b || b.disabled) return; $$('.chip', $('#mHours', body)).forEach((x) => x.classList.toggle('on', x === b)); p.debut = b.dataset.h; Store.touch('planning', p.id); done && done(); write(); });
    $('#mEditTel', body).addEventListener('click', () => Pages.equipe.workerSheet(o, () => { s.close(); setTimeout(() => messageSheet(p, done), 300); }));
    const wa = $('#mWa', foot);
    wa && wa.addEventListener('click', () => { const t = current(); if (!t) { U.toast('Le message est vide', { type: 'warn' }); return; } window.open(U.waLink(o.tel, t), '_blank'); markSent('wa'); setTimeout(() => s.close(), 900); });
    const cp = $('#mCopy', foot);
    cp && cp.addEventListener('click', async () => { await U.copyText(current()); U.toast('Message copié', { type: 'success', icon: 'copy' }); });
    const sms = $('#mSms', foot);
    sms && sms.addEventListener('click', async () => {
      const t = current(); if (!t) { U.toast('Le message est vide', { type: 'warn' }); return; }
      U.setLoading(sms, true);
      try { await AI.sms(o.tel, t); markSent('sms'); U.toast('SMS envoyé à ' + U.esc(o.prenom) + ' (' + U.esc(o.tel) + ')', { type: 'success', icon: 'send' }); setTimeout(() => s.close(), 1300); }
      catch (err) { U.toast('SMS non envoyé : ' + U.esc(err.message), { type: 'error' }); U.setLoading(sms, false); }
    });
  }
  Pages.planning.messageSheet = messageSheet;
})();
