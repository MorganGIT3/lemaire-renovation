/* =====================================================================
   5. CRM Pipeline — colonnes en glisser-déposer, relance IA des devis sans réponse
   ===================================================================== */
(function () {
  'use strict';
  const U = window.U, $ = U.$, $$ = U.$$;

  function info(d) {
    switch (d.stage) {
      case 'nouveau': return [icon('clock', '', 13), 'Reçu ' + U.relDay(d.dateCreation)];
      case 'visite': return [icon('calendar', '', 13), d.dateVisite ? 'Visite ' + U.dayWord(d.dateVisite) + (d.heureVisite ? ' · ' + d.heureVisite.replace(':', 'h') : '') : 'Visite à caler'];
      case 'envoye': return [icon('send', '', 13), 'Envoyé ' + U.relDay(d.dateEnvoi || d.dateCreation)];
      case 'relance': return [icon('rotate-ccw', '', 13), 'Relancé ' + U.relDay(d.dateRelance || d.dateEnvoi)];
      case 'signe': return [icon('badge-check', '', 13), 'Signé ' + U.relDay(d.dateSignature || U.todayISO())];
      default: return [icon('circle-x', '', 13), d.motifPerte || 'Perdu'];
    }
  }
  function cardHTML(d) {
    const c = Biz.client(d.clientId);
    const stale = Biz.isStale(d);
    const [ic, txt] = info(d);
    return `<div class="kcard ${stale ? 'stale' : ''}" data-drag data-d="${d.id}">
      <div class="top">${c ? Pages.clients.avatar(c, 'sm') : ''}<div class="grow"><div class="nm ellip">${U.esc(Biz.clientShort(c))}</div><div class="pj">${U.esc(d.titre)}</div></div></div>
      <div class="amt"><span class="num">${U.eur(Biz.devisHT(d))}${Biz.hasLines(d) ? '' : ''}</span>${Biz.hasLines(d) ? (d.brouillon ? '<span class="tag">Brouillon</span>' : `<span class="xs muted" style="font-weight:600">HT</span>`) : '<span class="tag">Budget estimé</span>'}</div>
      <div class="meta"><span class="row" style="gap:5px">${ic}${U.esc(txt)}</span><span class="xs">${U.esc(d.numero.replace(/^D-\d{4}-/, 'n° '))}</span></div>
      ${stale ? `<div class="stale-tag mt-8"><span class="dot"></span>Sans réponse depuis ${Biz.daysWaiting(d)} jours</div><button class="btn btn-soft btn-sm relance-btn" data-relance="${d.id}">${icon('sparkles')}Relancer</button>` : ''}
    </div>`;
  }

  Pages.crm = {
    title: 'CRM Pipeline',
    render(el) {
      const stats = () => {
        const p = Biz.pipeline();
        const open = p.filter((d) => !['signe', 'perdu'].includes(d.stage));
        return { total: open.reduce((a, d) => a + Biz.devisHT(d), 0), count: p.length, stale: p.filter(Biz.isStale).length, signed: Biz.kpis().caMois };
      };
      const s0 = stats();
      el.innerHTML = App.hero({
        kicker: `${icon('kanban', '', 15)}Suivi commercial`,
        title: 'CRM Pipeline',
        sub: `${s0.count} opportunités · glisse une carte pour la faire avancer${s0.stale ? ` · <b style="color:#FDE68A">${s0.stale} devis à relancer</b>` : ''}`,
        actions: `<a class="btn btn-white press" href="#/devis">${icon('mic')}Nouveau devis</a>`,
        stats: `<div class="hstat"><b class="num" id="sOpen" data-count="${Math.round(s0.total)}" data-fmt="eur">0</b><span>en cours de négociation (HT)</span></div><div class="hstat"><b class="num" id="sSigned" data-count="${Math.round(s0.signed)}" data-fmt="eur">0</b><span>signés ce mois</span></div><div class="hstat"><b class="num" id="sStale">${s0.stale}</b><span>à relancer</span></div>`,
      }) + `<div class="page-body"><div class="kanban noscroll" id="kanban">${Biz.STAGES.map((st) => `<section class="kcol rise" data-drop data-stage="${st.id}" style="--c:${st.color}"><div class="kcol-head"><span class="cdot"></span><span class="ttl">${st.label}</span><span class="cnt" data-cnt></span><span class="sum num" data-sum></span></div><div class="kcards" data-cards></div></section>`).join('')}</div></div>`;

      const kb = $('#kanban', el);
      const paintCol = (stage) => {
        const col = $(`.kcol[data-stage="${stage}"]`, kb);
        const list = Biz.pipeline().filter((d) => d.stage === stage).sort((a, b) => (Biz.lastActionDate(a) < Biz.lastActionDate(b) ? 1 : -1));
        $('[data-cards]', col).innerHTML = list.map(cardHTML).join('') || '<div class="empty" style="padding:18px 8px;font-size:13px">Glisse une carte ici</div>';
        updateHead(stage);
      };
      const updateHead = (stage) => {
        const col = $(`.kcol[data-stage="${stage}"]`, kb);
        const list = Biz.pipeline().filter((d) => d.stage === stage);
        $('[data-cnt]', col).textContent = list.length;
        $('[data-sum]', col).textContent = U.kEur(list.reduce((a, d) => a + Biz.devisHT(d), 0));
      };
      const updateStats = () => {
        const s = stats();
        const o = $('#sOpen', el); U.countUp(o, Math.round(s.total), 'eur', 500);
        const g = $('#sSigned', el); U.countUp(g, Math.round(s.signed), 'eur', 500);
        $('#sStale', el).textContent = s.stale;
      };
      Biz.STAGES.forEach((s) => paintCol(s.id));
      U.stagger(kb, '.kcol');

      const dnd = DnD.make(kb, {
        item: '.kcard[data-drag]', zone: '.kcol', longPress: 180,
        scrollers: () => [kb],
        onDrop: (item, zone) => {
          const d = Biz.devis(item.dataset.d); const to = zone.dataset.stage; const from = d.stage;
          if (!d || to === from) return null;
          const today = U.todayISO();
          d.stage = to;
          if (to === 'envoye') { d.dateEnvoi = today; d.brouillon = false; }
          if (to === 'relance') { d.dateRelance = today; if (!d.dateEnvoi) d.dateEnvoi = today; }
          if (to === 'signe') { d.dateSignature = today; d.brouillon = false; }
          if (to === 'perdu' && !d.motifPerte) d.motifPerte = 'Sans suite';
          if (to === 'visite' && !d.dateVisite) { d.dateVisite = U.iso(U.nextWorkday(U.TODAY(), 2)); d.heureVisite = '10:00'; }
          Store.touch('devis', d.id);
          const c = Biz.client(d.clientId);
          if (c) { c.echanges.push({ id: U.uid('e'), date: today, type: to === 'signe' ? 'signature' : to === 'relance' ? 'relance' : to === 'envoye' ? 'devis' : 'note', texte: `${d.titre} : ${Biz.stage(to).label.toLowerCase()} (${U.eur(Biz.devisHT(d))} HT).` }); Store.touch('clients', c.id); }
          // Déplacement avec animation FLIP des autres cartes
          const cards = () => $$('.kcard', kb);
          let moved;
          U.flip(cards, () => {
            const fromCol = item.closest('.kcol');
            item.remove();
            const host = $('[data-cards]', zone);
            const emptyEl = $('.empty', host); if (emptyEl) emptyEl.remove();
            host.insertAdjacentHTML('afterbegin', cardHTML(d));
            moved = host.firstElementChild;
            if (!$('.kcard', $('[data-cards]', fromCol))) $('[data-cards]', fromCol).innerHTML = '<div class="empty" style="padding:18px 8px;font-size:13px">Glisse une carte ici</div>';
          });
          updateHead(from); updateHead(to); updateStats();
          if (to === 'signe') { const r = zone.getBoundingClientRect(); setTimeout(() => U.confetti(r.left + r.width / 2, r.top + 80), 260); U.toast(`Devis signé ! +${U.eur(Biz.devisHT(d))} HT pour ${U.esc(Biz.clientShort(c))}`, { type: 'success', icon: 'party-popper', duration: 4200 }); }
          else U.toast(`${U.esc(Biz.clientShort(c))} → ${Biz.stage(to).label}`, { icon: Biz.stage(to).icon });
          return moved;
        },
      });

      kb.addEventListener('click', (e) => {
        const r = e.target.closest('[data-relance]');
        if (r) { e.stopPropagation(); openRelance(r.dataset.relance, () => { Biz.STAGES.forEach((s) => paintCol(s.id)); updateStats(); }); return; }
        const card = e.target.closest('.kcard'); if (card) dealSheet(Biz.devis(card.dataset.d), () => { Biz.STAGES.forEach((s) => paintCol(s.id)); updateStats(); });
      });
      return () => dnd.destroy();
    },
  };

  function dealSheet(d, done) {
    const c = Biz.client(d.clientId);
    const t = Biz.hasLines(d) ? Biz.totals(d.lignes) : null;
    const body = U.h(`<div class="col" style="gap:14px">
      <div class="route-card">${c ? Pages.clients.avatar(c) : ''}<div class="grow"><b>${U.esc(Biz.clientName(c))}</b><div class="small muted">${U.esc(c ? Biz.clientAddress(c) : '')}</div></div><a class="icon-btn" href="${c ? U.telLink(c.tel) : '#'}" aria-label="Appeler">${icon('phone', '', 18)}</a></div>
      <div class="kv"><span>Montant</span><b class="num">${t ? U.eur2(t.ht) + ' HT · ' + U.eur2(t.ttc) + ' TTC' : U.eur(d.estimation || 0) + ' (budget estimé)'}</b></div>
      <div class="kv"><span>Numéro</span><b>${U.esc(d.numero)}</b></div>
      <div class="kv"><span>Créé</span><b>${U.fmtDateY(d.dateCreation)}</b></div>
      ${d.dateEnvoi ? `<div class="kv"><span>Envoyé</span><b>${U.fmtDateY(d.dateEnvoi)}</b></div>` : ''}
      <div><div class="label" style="margin-bottom:8px">Étape</div><div class="chips wrap" id="dsStages">${Biz.STAGES.map((s) => `<button class="chip ${s.id === d.stage ? 'on' : ''}" data-s="${s.id}">${s.short}</button>`).join('')}</div></div>
    </div>`);
    const foot = U.h(`<div style="display:contents">${['envoye', 'relance'].includes(d.stage) ? `<button class="btn btn-soft" id="dsRel">${icon('sparkles')}Relancer</button>` : ''}<a class="btn btn-primary" href="#/devis/${d.id}">${icon('file-text')}${Biz.hasLines(d) ? 'Ouvrir le devis' : 'Rédiger le devis'}</a></div>`);
    const s = U.openSheet({ title: U.esc(d.titre), subtitle: Biz.stage(d.stage).label, icon: Biz.stage(d.stage).icon, body, foot });
    $('#dsStages', body).addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; d.stage = b.dataset.s; if (d.stage === 'signe') d.dateSignature = U.todayISO(); if (d.stage === 'envoye' && !d.dateEnvoi) d.dateEnvoi = U.todayISO(); if (d.stage === 'relance') d.dateRelance = U.todayISO(); Store.touch('devis', d.id); s.close(); done(); U.toast('Étape mise à jour : ' + Biz.stage(d.stage).label); });
    const rel = $('#dsRel', foot); rel && rel.addEventListener('click', () => { s.close(); setTimeout(() => openRelance(d.id, done), 250); });
    $('a.btn-primary', foot).addEventListener('click', () => s.close());
  }

  /* ---------------- Relance IA ---------------- */
  function openRelance(devisId, done) {
    const d = Biz.devis(devisId); if (!d) return;
    const c = Biz.client(d.clientId);
    const e = Store.data.entreprise;
    let canal = Settings.get('relanceCanal', 'sms'), ctrl = null, text = '';
    const t = Biz.hasLines(d) ? Biz.totals(d.lignes) : { ttc: d.estimation || 0, ht: d.estimation || 0 };
    const smsServer = AI.can('sms');
    const body = U.h(`<div class="col" style="gap:14px">
      <div class="row wrap" style="gap:8px"><span class="badge amber"><span class="dot"></span>Sans réponse depuis ${Biz.daysWaiting(d)} jours</span><span class="badge">${U.esc(d.numero)} · ${U.eur(t.ht)} HT</span></div>
      <div class="seg block" id="rCanal"><button data-v="sms" class="${canal === 'sms' ? 'on' : ''}">${icon('message-circle')}SMS</button><button data-v="email" class="${canal === 'email' ? 'on' : ''}">${icon('mail')}E-mail</button></div>
      <div class="ai-status-line" id="rStatus"></div>
      <div class="msg-bubble out" id="rBubble"></div>
      <div class="phone-line">${icon(canal === 'email' ? 'mail' : 'smartphone', '', 18)}<span class="grow" id="rTo"></span></div>
    </div>`);
    const foot = U.h('<div style="display:contents" id="rFoot"></div>');
    const sh = U.openSheet({ title: 'Relance — ' + U.esc(Biz.clientShort(c)), subtitle: U.esc(d.titre), icon: 'rotate-ccw', iconClass: 'amber', body, foot, onClose: () => ctrl && ctrl.abort() });
    const bubble = $('#rBubble', body), status = $('#rStatus', body);
    const paintFoot = () => {
      $('#rTo', body).innerHTML = canal === 'email' ? `<b>${U.esc(c.email)}</b>` : `<b>${U.esc(c.tel)}</b> · ${U.esc(Biz.clientShort(c))}`;
      foot.innerHTML = `<button class="btn btn-outline" id="rCopy" style="flex:0 0 auto" aria-label="Copier">${icon('copy')}</button>` + (canal === 'email'
        ? `<button class="btn btn-primary" id="rMail">${icon('mail')}Ouvrir l'e-mail</button>`
        : (smsServer ? `<button class="btn btn-whatsapp" id="rWa" style="flex:0 0 auto" aria-label="WhatsApp">${icon('message-circle')}</button><button class="btn btn-primary" id="rSms">${icon('send')}Envoyer le SMS</button>` : `<button class="btn btn-whatsapp" id="rWa">${icon('message-circle')}WhatsApp</button><a class="btn btn-primary" id="rSmsApp" href="#">${icon('send')}SMS</a>`));
    };
    const ctx = () => {
      const hist = (c.echanges || []).slice().sort((a, b) => (a.date < b.date ? -1 : 1)).slice(-6).map((x) => `- ${U.fmtDateY(x.date)} (${x.type}) : ${x.texte}`).join('\n');
      return `Client : ${c.civ} ${c.prenom} ${c.nom}, ${c.ville}.
Devis : ${d.numero} — « ${d.titre} » — ${U.eur(t.ttc)} TTC.
Envoyé le ${U.fmtDateY(d.dateEnvoi || d.dateCreation)}${d.dateRelance ? ', déjà relancé le ' + U.fmtDateY(d.dateRelance) : ''}. Sans réponse depuis ${Biz.daysWaiting(d)} jours.
${c.notes ? 'Notes sur le client : ' + c.notes + '\n' : ''}Historique des échanges :
${hist || '- aucun'}`;
    };
    async function write() {
      ctrl && ctrl.abort();
      paintFoot();
      if (!AI.can('text')) { status.innerHTML = `<span class="ico-tile sm amber">${icon('key-round', '', 16)}</span><span>${AI.missing('text').title} — écris la relance toi-même :</span>`; bubble.innerHTML = '<textarea id="rText" rows="5" placeholder="Votre message…"></textarea>'; return; }
      ctrl = new AbortController(); text = '';
      $$('button', foot).forEach((b) => (b.disabled = true));
      status.innerHTML = `<span class="ai-orb sm"></span><span class="ai-shimmer">L'IA rédige une relance pour ${U.esc(Biz.clientShort(c))}…</span>`;
      bubble.innerHTML = '<span class="caret"></span>';
      const caret = bubble.firstElementChild;
      try {
        await AI.stream(AI.PROMPTS.relance(ctx(), canal, { c, d, t }), { signal: ctrl.signal, onText: (dl, full) => { text = full; caret.textContent = full; }, onReset: () => { caret.textContent = ''; } });
        text = text.trim();
        status.innerHTML = `${U.checkSVG('sm')}<span>Relance prête — tu peux la modifier</span>`;
        bubble.innerHTML = `<textarea id="rText" rows="6">${U.esc(text)}</textarea>`;
        const ta = $('#rText', bubble); ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px';
      } catch (err) {
        if (err.code === 'abort') return;
        status.innerHTML = `<span class="ico-tile sm red">${icon('triangle-alert', '', 16)}</span><span>${U.esc(err.message)}</span>`;
        bubble.innerHTML = '<textarea id="rText" rows="5" placeholder="Votre message…"></textarea>';
      } finally { $$('button', foot).forEach((b) => (b.disabled = false)); }
    }
    const current = () => { const ta = $('#rText', bubble); return (ta ? ta.value : text).trim(); };
    const markDone = (how) => {
      d.stage = 'relance'; d.dateRelance = U.todayISO(); Store.touch('devis', d.id);
      c.echanges.push({ id: U.uid('e'), date: U.todayISO(), type: 'relance', texte: `Relance (${how}) : ${current().slice(0, 140)}${current().length > 140 ? '…' : ''}` }); Store.touch('clients', c.id);
      status.innerHTML = `${U.checkSVG()}<b>Relance envoyée — le devis passe dans « Relancé »</b>`;
      done && done();
      setTimeout(() => sh.close(), 1100);
    };
    foot.addEventListener('click', async (ev) => {
      const b = ev.target.closest('button, a'); if (!b) return;
      const msg = current();
      if (b.id === 'rCopy') { await U.copyText(msg); U.toast('Relance copiée', { type: 'success', icon: 'copy' }); return; }
      if (!msg) { ev.preventDefault(); U.toast('Le message est vide', { type: 'warn' }); return; }
      if (b.id === 'rWa') { window.open(U.waLink(c.tel, msg), '_blank'); markDone('WhatsApp'); }
      if (b.id === 'rSmsApp') { ev.preventDefault(); window.location.href = U.smsLink(c.tel, msg); markDone('SMS'); }
      if (b.id === 'rMail') { const lines = msg.split('\n'); let subject = 'Votre devis ' + d.numero + ' — ' + e.nom; if (/^objet\s*:/i.test(lines[0])) { subject = lines.shift().replace(/^objet\s*:\s*/i, ''); } window.location.href = 'mailto:' + encodeURIComponent(c.email) + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n').trim()); markDone('e-mail'); }
      if (b.id === 'rSms') { U.setLoading(b, true); try { await AI.sms(c.tel, msg); U.toast('SMS de relance envoyé à ' + U.esc(Biz.clientShort(c)), { type: 'success', icon: 'send' }); markDone('SMS'); } catch (err) { U.toast('SMS non envoyé : ' + U.esc(err.message), { type: 'error' }); U.setLoading(b, false); } }
    });
    U.initSeg($('#rCanal', body), (v) => { canal = v; Settings.set('relanceCanal', v); write(); });
    write();
  }

  Pages.crm.openRelance = openRelance;
})();
