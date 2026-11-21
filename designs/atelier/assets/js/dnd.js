/* =====================================================================
   Glisser-déposer — souris + doigt (appui long), effet ressort, lueur sur la zone
   ===================================================================== */
(function () {
  'use strict';
  const U = window.U;

  function make(root, opts) {
    const o = Object.assign({ item: '[data-drag]', zone: '[data-drop]', longPress: 170, threshold: 5, scrollers: () => [], canDrop: () => true, onDrop: () => null, onStart: null, onEnd: null }, opts);
    let st = null; // état du geste en cours
    let suppressClick = false;

    const point = (e) => (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]) || e;

    function arm(e, item, isTouch) {
      const p = point(e);
      st = { item, isTouch, sx: p.clientX, sy: p.clientY, x: p.clientX, y: p.clientY, dragging: false, zone: null, raf: 0, timer: 0 };
      if (isTouch) {
        st.timer = setTimeout(() => { if (st && !st.dragging) { start(); } }, o.longPress);
        item.classList.add('lp-armed');
      }
    }

    function start() {
      const item = st.item;
      item.classList.remove('lp-armed');
      const r = item.getBoundingClientRect();
      st.dragging = true; st.rect = r; st.ox = st.x - r.left; st.oy = st.y - r.top;
      const wrap = document.createElement('div');
      wrap.style.cssText = `position:fixed;left:0;top:0;z-index:500;pointer-events:none;width:${r.width}px;height:${r.height}px;will-change:transform;transform:translate3d(${r.left}px,${r.top}px,0)`;
      const g = item.cloneNode(true);
      g.classList.add('dnd-ghost'); g.classList.remove('lp-armed', 'rise', 'pop', 'new');
      g.style.cssText += `;position:relative !important;width:100%;height:100%;margin:0;animation:none;transition:transform ${U.SPRING.duration}ms ${U.SPRING.easing}, box-shadow .25s ease;transform:none;opacity:1`;
      wrap.appendChild(g); document.body.appendChild(wrap);
      st.wrap = wrap; st.ghost = g;
      requestAnimationFrame(() => { g.style.transform = 'rotate(-2deg) scale(1.05)'; });
      item.classList.add('dnd-origin');
      document.body.classList.add('drag-active');
      root.classList.add('drag-active');
      U.buzz(12);
      o.onStart && o.onStart(item);
      loop();
    }

    function loop() {
      if (!st || !st.dragging) return;
      st.wrap.style.transform = `translate3d(${st.x - st.ox}px, ${st.y - st.oy}px, 0)`;
      // Zone sous le doigt
      const el = document.elementFromPoint(st.x, st.y);
      let zone = el && el.closest(o.zone);
      if (zone && !root.contains(zone) && !o.global) zone = null;
      if (zone && !o.canDrop(st.item, zone)) zone = null;
      if (zone !== st.zone) {
        st.zone && st.zone.classList.remove('drop-hover');
        zone && zone.classList.add('drop-hover');
        if (zone) U.buzz(5);
        st.zone = zone;
      }
      autoscroll();
      st.raf = requestAnimationFrame(loop);
    }

    function autoscroll() {
      const edge = 56, max = 16;
      const sp = (d) => Math.round(((edge - d) / edge) * max);
      (o.scrollers() || []).forEach((sc) => {
        if (!sc) return;
        const r = sc.getBoundingClientRect();
        if (st.y < r.top || st.y > r.bottom) return;
        if (st.x - r.left < edge && sc.scrollLeft > 0) sc.scrollLeft -= sp(st.x - r.left);
        else if (r.right - st.x < edge && sc.scrollLeft < sc.scrollWidth - sc.clientWidth) sc.scrollLeft += sp(r.right - st.x);
      });
      const vh = window.innerHeight;
      if (st.y < edge + 40) window.scrollBy(0, -sp(Math.max(0, st.y - 40)));
      else if (vh - st.y < edge) window.scrollBy(0, sp(vh - st.y));
    }

    async function finish(cancelled) {
      if (!st) return;
      const s = st; st = null;
      clearTimeout(s.timer); s.item.classList.remove('lp-armed');
      if (!s.dragging) return;
      cancelAnimationFrame(s.raf);
      suppressClick = true; setTimeout(() => { suppressClick = false; }, 60);
      s.zone && s.zone.classList.remove('drop-hover');
      document.body.classList.remove('drag-active'); root.classList.remove('drag-active');
      let target = null;
      if (!cancelled && s.zone) { try { target = await o.onDrop(s.item, s.zone, { x: s.x, y: s.y }); } catch (e) { console.error(e); target = null; } }
      const cur = s.wrap.getBoundingClientRect();
      const done = () => { s.wrap.remove(); if (s.item.isConnected) s.item.classList.remove('dnd-origin'); o.onEnd && o.onEnd(s.item, !!target); };
      if (target && target.getBoundingClientRect) {
        U.buzz(14);
        const tr = target.getBoundingClientRect();
        const sc = Math.max(0.2, Math.min(1.2, tr.width / cur.width));
        const tx = tr.left + tr.width / 2 - cur.width / 2, ty = tr.top + tr.height / 2 - cur.height / 2;
        target.style.visibility = 'hidden';
        const a = U.animate(s.wrap, [{ transform: `translate3d(${cur.left}px, ${cur.top}px, 0)`, opacity: 1 }, { transform: `translate3d(${tx}px, ${ty}px, 0) scale(${sc})`, opacity: 0.85 }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
        s.ghost.style.transform = 'none';
        await a.finished;
        target.style.visibility = '';
        U.animate(target, [{ transform: 'scale(.6)', opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: U.SPRING.duration, easing: U.SPRING.easing });
        done();
      } else {
        const r = s.item.isConnected ? s.item.getBoundingClientRect() : s.rect;
        s.ghost.style.transform = 'none';
        const a = U.animate(s.wrap, [{ transform: `translate3d(${cur.left}px, ${cur.top}px, 0)` }, { transform: `translate3d(${r.left}px, ${r.top}px, 0)` }], { duration: U.SPRING.duration, easing: U.SPRING.easing, fill: 'forwards' });
        await a.finished; done();
      }
    }

    /* ----- Souris ----- */
    function onMouseDown(e) {
      if (e.button !== 0 || st) return;
      const item = e.target.closest(o.item);
      if (!item || !root.contains(item) || e.target.closest('button, a, input, textarea, select, [data-nodrag]')) return;
      arm(e, item, false);
      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    }
    function onMouseMove(e) {
      if (!st) return;
      st.x = e.clientX; st.y = e.clientY;
      if (!st.dragging && Math.hypot(st.x - st.sx, st.y - st.sy) > o.threshold) { e.preventDefault(); start(); }
    }
    function onMouseUp() { document.removeEventListener('mousemove', onMouseMove); document.removeEventListener('mouseup', onMouseUp); finish(false); }

    /* ----- Doigt ----- */
    function onTouchStart(e) {
      if (st || e.touches.length > 1) return;
      const item = e.target.closest(o.item);
      if (!item || !root.contains(item) || e.target.closest('button, a, input, textarea, select, [data-nodrag]')) return;
      arm(e, item, true);
      document.addEventListener('touchmove', onTouchMove, { passive: false });
      document.addEventListener('touchend', onTouchEnd);
      document.addEventListener('touchcancel', onTouchCancel);
    }
    function onTouchMove(e) {
      if (!st) return;
      const p = point(e); st.x = p.clientX; st.y = p.clientY;
      if (st.dragging) { e.preventDefault(); return; }
      if (Math.hypot(st.x - st.sx, st.y - st.sy) > 9) { clearTimeout(st.timer); st.item.classList.remove('lp-armed'); cleanupTouch(); st = null; }
    }
    function cleanupTouch() { document.removeEventListener('touchmove', onTouchMove); document.removeEventListener('touchend', onTouchEnd); document.removeEventListener('touchcancel', onTouchCancel); }
    function onTouchEnd(e) { if (st && st.dragging) e.preventDefault(); cleanupTouch(); finish(false); }
    function onTouchCancel() { cleanupTouch(); finish(true); }

    const onClick = (e) => { if (suppressClick) { e.stopPropagation(); e.preventDefault(); suppressClick = false; } };
    const onCtx = (e) => { if (e.target.closest(o.item)) e.preventDefault(); };
    root.addEventListener('mousedown', onMouseDown);
    root.addEventListener('touchstart', onTouchStart, { passive: true });
    root.addEventListener('click', onClick, true);
    root.addEventListener('contextmenu', onCtx);
    return {
      destroy() {
        root.removeEventListener('mousedown', onMouseDown); root.removeEventListener('touchstart', onTouchStart); root.removeEventListener('click', onClick, true); root.removeEventListener('contextmenu', onCtx);
        cleanupTouch(); document.removeEventListener('mousemove', onMouseMove); document.removeEventListener('mouseup', onMouseUp);
        if (st) finish(true);
      },
    };
  }

  window.DnD = { make };
})();
