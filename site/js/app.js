/* app.js — SL namespace, events, store, helpers, stage scaling, router, assets. Loaded first.
 *
 * Events    SL.on(evt, fn) -> off()          SL.emit(evt, data)
 *           SL.live(el, evt, fn) -> off()    runs fn(data) while el is in the page; unsubscribes itself once el is removed
 *           built-in events: 'change' (state mutated, core.js), 'resize' ({W}), 'screen' ({name, params})
 * Store     SL.store.get(key, fallback?) / set(key, value) / del(key)      JSON, never throws, memory fallback
 * Helpers   SL.h(tag, attrs, ...children)    attrs: class, style (object; '--x' ok), html (raw markup), onClick..., data-*, booleans
 *                                            children: Element | string | number | array | null/false (skipped)
 *           SL.$(sel, root?)  SL.$$(sel, root?) -> Array  SL.num(n)  SL.clamp(v,lo,hi)
 *           SL.rand(a,b) float in [a,b)      SL.wait(ms)
 * Stage     SL.W (logical width 700..950), SL.H = 390, SL.scale, SL.rotated.
 *           CSS vars on #stage: --W --H (px lengths), --safe-l --safe-r --safe-b (notch insets in logical px)
 *           SL.toStage(clientX, clientY) -> {x, y}   pointer position in logical px (right also when rotated)
 *           SL.rect(el) -> {x, y, w, h, cx, cy}      element box in logical px. Use instead of getBoundingClientRect.
 * Router    SL.screen(name, { enter(root, params), leave(), back() })
 *             root = empty full-size .k-screen div. leave/back optional; back() returning true means "handled"
 *             (battle: open the pause popup instead of leaving).
 *           SL.go(name, params?, { replace }?)   closes popups, 180ms cross-fade. 'lobby' always clears the history.
 *                                                replace:true = do not keep the current screen in the history (battle -> result)
 *           SL.back()                            previous screen (lobby if none)
 *           SL.goBack()                          what Android back / Escape do: top popup, then screen.back(), then SL.back()
 *           SL.current (name string)  SL.params  SL.root (current root element)  SL.has(name) registered?
 * Assets    SL.asset.char(id,'full'|'card'|'face')  .enemy(id)  .bg(name)      SL.preload(urls) -> Promise (never rejects)
 * Sound     every <button> click plays 'tap'; put data-sfx="confirm" (any sfx name) or data-sfx="none" on it to change that.
 */
(function () {
  'use strict';
  const SL = window.SL = window.SL || {};
  const report = e => { if (window.reportError) reportError(e); else console.error(e); };

  /* ---- events ---- */
  const subs = new Map();
  SL.on = (evt, fn) => { if (!subs.has(evt)) subs.set(evt, new Set()); subs.get(evt).add(fn); return () => subs.get(evt).delete(fn); };
  SL.emit = (evt, data) => { for (const fn of [...(subs.get(evt) || [])]) try { fn(data); } catch (e) { report(e); } };
  SL.live = (el, evt, fn) => {
    let seen = false;
    const off = SL.on(evt, d => { if (el.isConnected) seen = true; else if (seen) return off(); fn(d); });
    setTimeout(() => { if (el.isConnected) seen = true; }, 0);
    return off;
  };

  /* ---- store ---- */
  const mem = {};
  SL.store = {
    get(k, fb = null) { let v; try { v = localStorage.getItem(k); } catch (e) { } if (v == null) v = k in mem ? mem[k] : null; if (v == null) return fb; try { return JSON.parse(v); } catch (e) { return fb; } },
    set(k, v) { const s = JSON.stringify(v); mem[k] = s; try { localStorage.setItem(k, s); return true; } catch (e) { return false; } },
    del(k) { delete mem[k]; try { localStorage.removeItem(k); } catch (e) { } }
  };

  /* ---- helpers ---- */
  const put = (el, c) => { if (c == null || c === false || c === true) return; if (Array.isArray(c)) c.forEach(x => put(el, x)); else el.append(c instanceof Node ? c : String(c)); };
  SL.h = (tag, attrs, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = Array.isArray(v) ? v.filter(Boolean).join(' ') : v;
      else if (k === 'style' && typeof v === 'object') { for (const [p, x] of Object.entries(v)) if (x != null) p.startsWith('--') ? el.style.setProperty(p, x) : el.style[p] = x; }
      else if (k === 'html') el.innerHTML = v;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    if (tag === 'button' && !el.hasAttribute('type')) el.type = 'button';
    if (tag === 'img') el.draggable = false;
    put(el, kids); return el;
  };
  SL.$ = (s, r) => (r || document).querySelector(s);
  SL.$$ = (s, r) => [...(r || document).querySelectorAll(s)];
  SL.num = n => Math.round(+n || 0).toLocaleString('en-US');
  SL.clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  SL.rand = (a, b) => a + Math.random() * (b - a);
  SL.wait = ms => new Promise(r => setTimeout(r, ms));

  /* ---- assets ---- */
  SL.asset = {
    char: (id, kind = 'card') => `assets/char/${id}_${kind}.webp`,
    enemy: id => `assets/enemy/${id}.webp`,
    bg: name => `assets/bg/${name}.webp`
  };
  const imgs = new Map();
  SL.preload = urls => Promise.all([].concat(urls || []).filter(Boolean).map(u => {
    if (!imgs.has(u)) imgs.set(u, new Promise(r => { const i = new Image(); i.onload = i.onerror = () => r(i); i.src = u; }));
    return imgs.get(u);
  }));

  /* ---- stage ---- */
  SL.H = 390; SL.W = 844; SL.scale = 1; SL.rotated = false;
  let ox = 0, oy = 0, probe;
  SL.layout = () => {
    const st = SL.$('#stage'); if (!st) return;
    const vw = window.innerWidth || 844, vh = window.innerHeight || 390, rot = vh > vw, L = Math.max(vw, vh), S = Math.min(vw, vh);
    const W = SL.clamp(Math.round(SL.H * L / S), 700, 950), k = Math.min(L / W, S / SL.H), was = SL.W;
    SL.W = W; SL.scale = k; SL.rotated = rot; ox = vw / 2; oy = vh / 2;
    st.style.setProperty('--W', W + 'px'); st.style.setProperty('--H', SL.H + 'px');
    st.style.transform = `translate(-50%,-50%) ${rot ? 'rotate(90deg) ' : ''}scale(${k})`;
    if (!probe) { probe = SL.h('div', { style: { position: 'fixed', visibility: 'hidden', pointerEvents: 'none', padding: 'env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)' } }); document.body.append(probe); }
    const cs = getComputedStyle(probe), n = p => parseFloat(cs['padding' + p]) || 0;
    // the letterbox already covers part of a notch
    const padX = (L - W * k) / 2, padY = (S - SL.H * k) / 2, ins = (v, p) => SL.clamp((v - p) / k, 0, 48).toFixed(1) + 'px';
    st.style.setProperty('--safe-l', ins(rot ? n('Top') : n('Left'), padX));
    st.style.setProperty('--safe-r', ins(rot ? n('Bottom') : n('Right'), padX));
    st.style.setProperty('--safe-b', ins(rot ? n('Left') : n('Bottom'), padY));
    window.scrollTo(0, 0);
    if (was !== W) SL.emit('resize', { W });
  };
  SL.toStage = (cx, cy) => {
    let dx = (cx - ox) / SL.scale, dy = (cy - oy) / SL.scale; if (SL.rotated) [dx, dy] = [dy, -dx];
    return { x: dx + SL.W / 2, y: dy + SL.H / 2 };
  };
  SL.rect = el => {
    const r = el.getBoundingClientRect(), a = SL.toStage(r.left, r.top), b = SL.toStage(r.right, r.bottom);
    const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y), w = Math.abs(a.x - b.x), h = Math.abs(a.y - b.y);
    return { x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
  };
  let lt; const relayout = () => { SL.layout(); clearTimeout(lt); lt = setTimeout(SL.layout, 250); }; // phones report the old size first
  window.addEventListener('resize', relayout); window.addEventListener('orientationchange', relayout);

  /* ---- router ---- */
  const screens = {}; let hist = [];
  SL.current = null; SL.params = {}; SL.root = null; SL.modals = []; // SL.modals: open popups, top last (ui-common.js)
  SL.screen = (name, def) => { screens[name] = def; };
  SL.has = name => !!screens[name];
  const show = (name, params) => {
    SL.modals.slice().reverse().forEach(m => m.close('nav'));
    const old = SL.root, od = screens[SL.current], host = SL.$('#screen');
    if (od && od.leave) try { od.leave(); } catch (e) { report(e); }
    const root = SL.h('div', { class: 'k-screen is-in', 'data-screen': name });
    SL.current = name; SL.params = params; SL.root = root; host.append(root);
    if (old) { old.classList.remove('is-in'); old.classList.add('is-out'); setTimeout(() => old.remove(), 190); }
    setTimeout(() => root.classList.remove('is-in'), 200);
    try { screens[name].enter(root, params); } catch (e) { report(e); }
    SL.emit('screen', { name, params });
  };
  SL.go = (name, params = {}, opt = {}) => {
    if (!screens[name]) { console.warn('screen not registered: ' + name); if (SL.ui) SL.ui.toast('아직 준비 중이에요'); return false; }
    if (name === 'lobby') hist = [];
    else if (SL.current && !opt.replace) { hist.push([SL.current, SL.params]); if (hist.length > 30) hist.shift(); }
    show(name, params || {}); return true;
  };
  SL.back = () => {
    const p = hist.pop();
    if (p) show(p[0], p[1]); else if (SL.current !== 'lobby') SL.go('lobby');
  };
  /** @returns false when there was nothing left to close (lobby, no popup) */
  SL.goBack = () => {
    const top = SL.modals[SL.modals.length - 1];
    if (top) { if (top.closable) top.close('back'); return true; }
    const d = screens[SL.current];
    if (d && d.back && d.back()) return true;
    if (SL.current === 'lobby' || !SL.current) return false;
    SL.back(); return true;
  };

  /* ---- input ---- */
  window.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); SL.goBack(); } });
  // Android back: one spare history entry, added on a user gesture (browsers skip entries made without one)
  let armed = false;
  const arm = () => { if (armed) return; try { history.pushState({ sl: 1 }, ''); armed = true; } catch (e) { } };
  window.addEventListener('pointerup', arm);
  window.addEventListener('popstate', () => {
    if (!armed) return; armed = false;
    if (SL.goBack()) arm(); else if (SL.ui) SL.ui.toast('한 번 더 누르면 나가요');
  });
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('button,[data-sfx]'); if (!b || b.disabled) return;
    const s = b.dataset.sfx || 'tap'; if (s !== 'none' && SL.sfx && SL.sfx.play) try { SL.sfx.play(s); } catch (err) { report(err); }
  }, true);
  document.addEventListener('wheel', e => { // mouse wheel moves horizontal lists
    const x = e.target.closest && e.target.closest('.k-scroll--x'); if (x && !e.deltaX) x.scrollLeft += e.deltaY;
  }, { passive: true });
})();
