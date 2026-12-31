/* ui-battle.js (C) — 'battle' screen. Draws SL.Battle; every rule and number lives in battle.js.
 * params: { stageId }. SL.core.enter(stageId) must have been called (SL.adv.depart does it).
 * One requestAnimationFrame loop owns all timing: later(ms, fn) runs on its clock, so leaving or pausing leaves nothing behind.
 * Ends with SL.core.finish -> SL.go('result', { stageId, r: b.result(), res: finish(), before }). Retreat = finish({win:false}) -> world.
 * SL.adv.fight = the running view ({ b, view, paused, ... }) or null; used by the screenshot steps only.
 */
(function () {
  'use strict';
  const h = SL.h, ui = SL.ui, adv = SL.adv;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FOE_H = { fogling: 88, fogbat: 88, foghound: 112, fogknight: 146, fogmage: 124, fogcrab: 100 };
  const FLY = { fogbat: 46, fogling: 8 };
  // x = share of the field width, near = front lane (bigger, lower)
  const ALLY = [[.395, 1], [.316, 0], [.236, 1], [.157, 0], [.078, 1]], FOE = [[.59, 1], [.672, 0], [.765, 1], [.85, 0], [.935, 1]], BOSS = [.67, 1], MINION = { 2: [.89, 1], 3: [.935, 0, 214], 4: [.86, 0] };
  const BUFF = { atk: 'sword', def: 'shield', spd: 'speed', crit: 'star', dr: 'guard', regen: 'heart', burn: 'fire', taunt: 'flag', stun: 'bolt' };
  const EC = { fire: '#ff6b4a', water: '#2f9bff', wind: '#22c08a', light: '#ffb81f', dark: '#8b5cf6' };
  const MELEE = { guard: 1, striker: 1 };
  let F = null;

  function create(root, stageId) {
    const st = SL.data.stage[stageId], party = SL.state.party.slice(), still = calm();
    const before = party.filter(Boolean).map(id => SL.core.hero(id));
    const b = SL.Battle.create({ stageId, party });
    const f = { b, paused: false, dead: false, done: false, stageId }, views = new Map();
    let raf = 0, last = 0, T = 0, hold = 0, cut = null, queue = [], jobs = [], speed = SL.clamp(SL.state.settings.speed || 1, 1, 3), ending = false, lastSec = -1, dmgN = 0;
    b.setAuto(SL.state.settings.auto !== false);
    const rate = () => [1, 1, 1.4, 1.8][speed];
    const later = (ms, fn) => jobs.push({ at: T + ms, fn });
    const sfx = n => SL.sfx.play(n);

    /* ---- scene ---- */
    const field = h('div', { class: 'bt-field' }), units = h('div', { class: 'bt-units' }), fxl = h('div', { class: 'bt-fx' }), bars = h('div', { class: 'bt-bars' }), nums = h('div', { class: 'bt-nums' });
    field.append(ui.bg(st.bg), h('div', { class: 'bt-ground bt-ground--' + st.chapter }), units, fxl, bars, nums);
    const bannerL = h('div', { class: 'bt-bannerl' }), cutL = h('div', { class: 'bt-cutl' });
    const W = () => SL.W, spot = (x, near) => ({ x: x * W(), y: near ? 304 : 260 });

    function place(v) {
      const u = v.u, foeBoss = u.side === 'enemy' && b.units.some(x => x.side === 'enemy' && x.boss);
      const [x, near, y0] = u.side === 'ally' ? ALLY[u.slot] : u.boss ? BOSS : foeBoss ? MINION[u.slot] || FOE[u.slot] : FOE[u.slot];
      Object.assign(v, spot(x, near), { near }, y0 && { y: y0 });
      v.el.style.left = v.x + 'px'; v.el.style.top = v.y + 'px'; v.el.style.zIndex = near ? 20 + (u.boss ? 0 : 1) : 10;
      v.hud.style.left = v.x + 'px'; v.hud.style.top = v.y - v.h - v.fly - 8 + 'px';
    }
    function makeView(u) {
      const ally = u.side === 'ally', near = ally ? ALLY[u.slot][1] : u.boss ? 1 : FOE[u.slot][1];
      const H = ally ? (near ? 172 : 156) : u.boss ? 226 : (FOE_H[u.id] || 110) * (near ? 1 : .92);
      const art = adv.stand(ally ? SL.asset.char(u.id, 'full') : SL.asset.enemy(u.id), H, ally ? 128 : u.boss ? 262 : Math.min(H * 1.3, 138));
      const fly = FLY[u.id] || 0, v = { u, h: H, fly, hitAt: 0, key: '', hp: -1, sh: -1, en: -1 };
      v.lift = h('div', { class: 'bt-lift', style: { top: -fly + 'px' } }, art);
      v.body = h('div', { class: 'bt-body' + (still ? '' : fly ? ' fx-float' : ' fx-breathe'), style: { '--d': -SL.rand(0, 3) + 's', '--dur': SL.rand(2.8, 3.8) + 's', '--amp': '7px' } }, v.lift);
      v.move = h('div', { class: 'bt-move' }, v.body);
      v.stunEl = h('div', { class: 'bt-stun', style: { top: -H - fly + 4 + 'px' } }, ui.icon('star', 16), ui.icon('star', 13), ui.icon('star', 16));
      v.mark = h('div', { class: 'bt-mark' }); v.bub = h('div', { class: 'bt-bubble', style: { width: Math.min(H, 150) + 'px', height: H + 18 + 'px' } });
      v.el = h('div', { class: `bt-unit k-el-${u.el} is-${u.side}${u.boss ? ' is-boss' : ''}`, 'data-uid': u.uid }, h('div', { class: 'bt-shadow', style: { width: (u.boss ? 200 : ally ? 78 : H * .8) + 'px' } }), v.mark, v.move, v.bub, v.stunEl);
      art.ready.then(s => { v.h = Math.min(H, s.h); if (!f.dead) place(v); });
      // small bars; a boss gets the big bar at the top instead
      v.fill = h('i'); v.lag = h('u'); v.shield = h('s'); v.energy = h('i'); v.buffs = h('div', { class: 'bt-buffs' });
      v.hud = h('div', { class: 'bt-hud is-' + u.side + (u.boss ? ' is-boss' : '') }, v.buffs, !u.boss && h('div', { class: 'bt-hud__row' }, ui.elBadge(u.el, { size: 15 }), h('div', { class: 'bt-hud__b' }, h('div', { class: 'bt-hp' }, v.lag, v.fill, v.shield), h('div', { class: 'bt-en' }, v.energy))));
      units.append(v.el); bars.append(v.hud); views.set(u.uid, v); place(v); return v;
    }
    const drop = v => { v.el.remove(); v.hud.remove(); views.delete(v.u.uid); };
    const anim = (el, kf, ms, o) => el.animate ? el.animate(kf, { duration: Math.max(60, ms / rate()), easing: 'ease-out', ...o }) : null;
    const slideIn = (v, dx, delay) => { if (!still) v.move.animate([{ transform: `translateX(${dx}px)`, opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }], { duration: 520, delay, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' }); };

    /* ---- effect pieces (stage px; no layout reads) ---- */
    const mid = v => ({ x: v.x, y: v.y - v.fly - v.h * (v.u.boss ? .5 : .48) });
    const piece = (cls, x, y, style, ms, kf, o) => { const e = h('div', { class: cls, style: { left: x + 'px', top: y + 'px', ...style } }); fxl.append(e); if (kf) anim(e, kf, ms, { fill: 'both', ...o }); later(ms / rate() + 20, () => e.remove()); return e; };
    const spark = (v, col, big) => {
      const p = mid(v), s = big ? 118 : 74, a = SL.rand(0, 90);
      piece('bt-hit', p.x + SL.rand(-9, 9), p.y + SL.rand(-12, 12), { '--c': col, width: s + 'px', height: s + 'px' }, big ? 340 : 240, [{ transform: `translate(-50%,-50%) rotate(${a}deg) scale(.25)`, opacity: 1 }, { transform: `translate(-50%,-50%) rotate(${a + 18}deg) scale(1)`, opacity: 1, offset: .45 }, { transform: `translate(-50%,-50%) rotate(${a + 30}deg) scale(1.15)`, opacity: 0 }]);
    };
    const motes = (v, col, n, up) => {
      if (still) return; const p = mid(v);
      for (let i = 0; i < n; i++) {
        const a = Math.PI * 2 * (i + Math.random() * .7) / n, d = SL.rand(30, 64), x = up ? SL.rand(-34, 34) : Math.cos(a) * d, y = up ? SL.rand(-70, -30) : Math.sin(a) * d, x0 = up ? x : 0, y0 = up ? SL.rand(20, 60) : 0;
        piece(up ? 'bt-mote is-plus' : 'bt-mote', p.x, p.y, { '--c': col }, SL.rand(420, 700), [{ transform: `translate(${x0}px,${y0}px) scale(.4) rotate(45deg)`, opacity: 1 }, { opacity: 1, offset: .6 }, { transform: `translate(${x}px,${y}px) scale(${up ? 1 : .2}) rotate(45deg)`, opacity: 0 }]);
      }
    };
    const ring = (v, col, s = 130) => piece('bt-ring', v.x, v.y, { '--c': col, width: s + 'px', height: s * .34 + 'px' }, 480, [{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.15)', opacity: 0 }]);
    const pillar = (v, col) => piece('bt-pillar', v.x, v.y + 6, { '--c': col, height: v.h + 70 + 'px' }, 460, [{ transform: 'translate(-50%,-100%) scaleX(.1)', opacity: 0 }, { transform: 'translate(-50%,-100%) scaleX(1)', opacity: 1, offset: .3 }, { transform: 'translate(-50%,-100%) scaleX(.3)', opacity: 0 }]);
    const orb = (a, z, col, ms) => { const p = mid(a), q = mid(z), an = Math.atan2(q.y - p.y, q.x - p.x); piece('bt-orb', 0, 0, { '--c': col }, ms, [{ transform: `translate(${p.x}px,${p.y}px) rotate(${an}rad)` }, { transform: `translate(${q.x}px,${q.y}px) rotate(${an}rad)` }], { easing: 'ease-in' }); };
    const slash = (v, col) => { const p = mid(v); piece('bt-slash', p.x, p.y, { '--c': col }, 320, [{ transform: 'translate(-50%,-50%) rotate(-32deg) scale(.1,1.3)', opacity: 1 }, { transform: 'translate(-50%,-50%) rotate(-32deg) scale(1.1,1)', opacity: 1, offset: .4 }, { transform: 'translate(-50%,-50%) rotate(-32deg) scale(1.3,.05)', opacity: 0 }]); };
    const quake = n => { if (!still) anim(field, [{ transform: 'none' }, { transform: `translate(${-n}px,${n / 2}px)` }, { transform: `translate(${n}px,${-n / 2}px)` }, { transform: `translate(${-n / 2}px,0)` }, { transform: 'none' }], 300); };
    const wash = (col, ms = 380) => piece('bt-wash', 0, 0, { background: col }, ms, [{ opacity: 0 }, { opacity: .75, offset: .25 }, { opacity: 0 }]);
    // fanned out around the unit so quick hits stay readable
    const num = (v, text, cls, tag) => {
      const i = v.numI = ((v.numI || 0) + 1) % 5, x = v.x + [0, -26, 24, -13, 30][i], y = v.y - v.fly - v.h * (v.u.boss ? .72 : .8) + [0, 16, 8, 32, 26][i];
      const e = h('span', { class: 'fx-dmg ' + cls, style: { left: SL.clamp(x, 34, W() - 34) + 'px', top: Math.max(84, y) + 'px', '--x': [0, -8, 8, -4, 10][i] + 'px', zIndex: ++dmgN } }, text, tag && h('em', null, tag));
      nums.append(e); later(920, () => e.remove());
      if (nums.childElementCount > 28) nums.firstChild.remove();
    };
    const say = (v, text, kind) => { v.sayEl && v.sayEl.remove(); const e = v.sayEl = h('span', { class: 'bt-say is-' + kind, style: { left: SL.clamp(v.x, 62, W() - 62) + 'px', top: Math.max(78, v.y - v.h - v.fly - 32) + 'px' } }, text); nums.append(e); later(1000, () => e.remove()); };
    const banner = (cls, ms, ...kids) => { const e = h('div', { class: 'bt-banner ' + cls }, kids); bannerL.replaceChildren(e); later(ms, () => { e.classList.add('is-out'); later(180, () => e.remove()); }); };

    /* ---- motion of one unit ---- */
    const dir = v => v.u.side === 'ally' ? 1 : -1;
    const lunge = (v, to) => { const reach = to ? Math.max(24, Math.min(Math.abs(to.x - v.x) - 62, 250)) : 26, dy = to ? (to.y - v.y) * .9 : 0; if (!still) anim(v.move, [{ transform: 'none' }, { transform: `translateX(${-dir(v) * 9}px)`, offset: .16 }, { transform: `translate(${dir(v) * reach}px,${dy}px)`, offset: .46 }, { transform: `translate(${dir(v) * reach}px,${dy}px)`, offset: .58 }, { transform: 'none' }], 460, { easing: 'ease-in-out' }); };
    const recoil = (v, n = 10) => { if (!still && !v.u.boss) anim(v.lift, [{ transform: 'none' }, { transform: `translateX(${-dir(v) * n}px) rotate(${-dir(v) * 4}deg)`, offset: .3 }, { transform: 'none' }], 240); anim(v.lift, [{ filter: 'none' }, { filter: 'brightness(2.2) saturate(.4)', offset: .25 }, { filter: 'none' }], 200); };
    const castUp = v => { if (!still) anim(v.move, [{ transform: 'none' }, { transform: 'translateY(-12px) scale(1.06)', offset: .35 }, { transform: 'none' }], 460); ring(v, EC[v.u.el]); };

    function impact(v, x, heavy, col) {
      if (x.dmg != null) {
        recoil(v, heavy ? 16 : 10); spark(v, x.crit ? '#ffd84a' : col, x.crit || heavy);
        const c = [v.u.side === 'ally' ? 'fx-dmg--ally' : x.adv > 0 ? 'fx-dmg--adv' : x.adv < 0 ? 'fx-dmg--weak' : '', x.crit && 'fx-dmg--crit'].filter(Boolean).join(' ');
        num(v, SL.num(x.dmg), x.absorbed && x.absorbed >= x.dmg ? 'fx-dmg--shield' : c, v.u.side === 'enemy' && x.adv ? x.adv > 0 ? '유리' : '불리' : x.crit ? '치명타' : null);
        if (x.crit) quake(4); sfx(x.crit ? 'crit' : 'hit');
      }
      if (x.heal != null) { if (x.heal > 0) num(v, '+' + SL.num(x.heal), 'fx-dmg--heal'); motes(v, '#2fd394', 5, true); sfx('heal'); }
      if (x.shield != null) { if (x.shield > 0) num(v, '+' + SL.num(x.shield), 'fx-dmg--shield'); ring(v, '#4fb0ff'); sfx('shield'); }
    }
    const hitAt = (v, ms, fn) => { const t = T + ms; v.hitAt = Math.max(v.hitAt, t); jobs.push({ at: t, fn }); };

    /* ---- events ---- */
    const on = {
      wave(e) {
        for (const v of [...views.values()]) if (v.u.side === 'enemy') drop(v);
        const foes = b.units.filter(u => u.side === 'enemy'), boss = foes.find(u => u.boss);
        foes.forEach((u, i) => slideIn(makeView(u), 170, i * 60));
        for (const v of views.values()) if (v.u.side === 'ally') place(v);
        if (e.n === 1) [...views.values()].filter(v => v.u.side === 'ally').forEach((v, i) => slideIn(v, -W() * .35, 60 + i * 50));
        drawTop(boss);
        if (boss) { banner('is-boss', 1500, h('span', { class: 'k-micro' }, 'WARNING'), h('b', null, ui.icon('skull', 34), SL.data.enemy[boss.id].name, ui.icon('skull', 34)), h('span', { class: 'bt-banner__sub' }, SL.data.enemy[boss.id].title)); sfx('skill'); hold = 1.5 / rate(); }
        else { banner('', 1000, h('span', { class: 'k-micro' }, `WAVE ${e.n}/${b.waves}`), h('b', null, e.n === 1 ? '전투 시작' : `${e.n}번째 물결`)); hold = (e.n === 1 ? .95 : .55) / rate(); }
      },
      attack(e) {
        const s = views.get(e.src), d = views.get(e.dst); if (!s || !d) return;
        const col = EC[s.u.el], fast = 1 / rate(), delay = (MELEE[s.u.role] || s.u.boss ? 200 : 230) * fast;
        if (s.u.boss) lunge(s); else if (MELEE[s.u.role]) lunge(s, d); else { if (!still) anim(s.move, [{ transform: 'none' }, { transform: `translateX(${-dir(s) * 8}px)`, offset: .3 }, { transform: 'none' }], 260); orb(s, d, col, 230); }
        hitAt(d, delay, () => { if (MELEE[s.u.role]) slash(d, col); impact(d, e, false, col); });
      },
      skill(e) {
        const s = views.get(e.src); if (!s) return;
        const col = EC[s.u.el], k = 1 / rate(), boss = s.u.boss; castUp(s); sfx('skill'); if (s.warn) { s.warn = null; endWarn(); }
       
        if (s.u.side === 'enemy') { say(s, e.name, 'foe'); if (boss) { wash('radial-gradient(circle at 70% 60%,rgba(255,120,90,.9),rgba(160,70,220,.5) 70%)', 460); quake(11); } }
        const seen = {}; let i = 0;
        const dsts = new Set(e.hits.map(x => x.dst)), friendly = e.hits.length && e.hits[0].dmg == null;
        if (e.kind === 'area' || dsts.size > 2 && !friendly) wash(`linear-gradient(100deg,transparent 20%,${col}66 50%,transparent 80%)`, 420);
        if (MELEE[s.u.role] && dsts.size === 1 && !friendly && !boss) lunge(s, views.get(e.hits[0].dst));
        e.hits.forEach(x => {
          const d = views.get(x.dst); if (!d) return;
          const nth = seen[x.dst] = (seen[x.dst] || 0) + 1, wait = e.kind === 'multi' ? 150 + i++ * 95 : friendly ? 140 : 210 + (nth - 1) * 110;
          if (x.dmg != null && (e.kind === 'multi' || s.u.role === 'ranger')) later((wait - 140) * k, () => orb(s, d, col, 140));
          hitAt(d, wait * k, () => { if (x.dmg != null && e.kind !== 'multi' && nth === 1) { if (MELEE[s.u.role]) { slash(d, col); motes(d, col, 7); } else { pillar(d, col); motes(d, col, 5); } } impact(d, x, x.dmg != null && nth === 1, col); });
        });
        if (e.kind === 'nuke' || e.kind === 'area') later(230 * k, () => quake(6));
      },
      heal(e) { const d = views.get(e.dst); if (d) hitAt(d, 160 / rate(), () => { num(d, '+' + SL.num(e.heal), 'fx-dmg--heal'); motes(d, '#2fd394', 3, true); }); },
      passive(e) { const s = views.get(e.src); if (!s) return; say(s, e.name, 'pas'); (e.hits || []).forEach(x => { const d = views.get(x.dst); if (d) hitAt(d, 120 / rate(), () => impact(d, x, false, EC[s.u.el])); }); },
      buff(e) { const d = views.get(e.dst); if (!d || e.dur > 900 && T < 100) return; const bad = e.v < 0 || e.k === 'burn'; later(120 / rate(), () => { ring(d, bad ? '#a05cf0' : '#ffc43d', 96); motes(d, bad ? '#a05cf0' : '#ffd04a', 3, !bad); }); },
      stun(e) { const d = views.get(e.dst); if (d) later(200 / rate(), () => { say(d, '기절!', 'stun'); }); },
      tick(e) { const d = views.get(e.dst); if (!d) return; if (e.k === 'burn') num(d, SL.num(e.dmg), 'fx-dmg--weak bt-burn'); else num(d, '+' + SL.num(e.heal), 'fx-dmg--heal bt-small'); },
      warn(e) {
        const s = views.get(e.src); if (!s) return;
        s.warn = e; for (const v of views.values()) if (v.u.side === 'ally' && v.u.alive) v.mark.classList.add('is-on');
        s.mark.classList.add('is-on'); chargeEl.classList.add('is-on'); SL.$('b', chargeEl).textContent = e.name; sfx('shield');
        root.classList.add('is-warn');
      },
      break(e) { const d = views.get(e.dst); endWarn(); if (d) { d.warn = null; say(d, '기술 차단!', 'break'); motes(d, '#ffe45c', 12); quake(6); sfx('crit'); } },
      enrage() { banner('is-rage', 1300, h('span', { class: 'k-micro' }, 'DANGER'), h('b', null, '안개가 짙어져요'), h('span', { class: 'bt-banner__sub' }, '적의 공격이 강해졌어요')); root.classList.add('is-rage'); },
      death(e) {
        const v = views.get(e.uid); if (!v) return;
        jobs.push({ at: Math.max(T, v.hitAt) + 70 / rate(), fn: () => { v.gone = true; v.hud.classList.add('is-gone'); v.el.classList.add('is-gone'); v.mark.classList.remove('is-on'); motes(v, v.u.side === 'enemy' ? '#b79cff' : '#8ed0ff', v.u.boss ? 20 : 8); if (v.u.boss) { quake(12); wash('#fff', 600); } sfx('death'); } });
        if (v.u.boss) endWarn();
      },
      end(e) { ending = true; endWarn(); later(e.win ? 1250 : 1100, finish); later(350, () => banner(e.win ? 'is-win' : 'is-lose', 2500, h('b', null, e.win ? '전투 승리' : '전투 패배'))); }
    };
    const endWarn = () => { root.classList.remove('is-warn'); chargeEl.classList.remove('is-on'); for (const v of views.values()) v.mark.classList.remove('is-on'); };

    /* ---- cut-in ---- */
    function cutIn(e, u) {
      const ms = [0, 900, 560, 380][speed], d = SL.data.hero[u.id];
      cut = { left: ms / 1000, e };
      cutL.replaceChildren(h('div', { class: `bt-cut k-el-${u.el} k-r-${d.rarity}`, style: { '--cd': ms + 'ms' } },
        h('div', { class: 'bt-cut__band' }, h('i'), h('i'), h('i')), h('img', { class: 'bt-cut__art', src: SL.asset.char(u.id, 'card'), alt: '' }),
        h('div', { class: 'bt-cut__txt' }, h('span', { class: 'bt-cut__who' }, ui.elBadge(u.el, { size: 24 }), d.name), h('span', { class: 'bt-cut__name' }, h('b', null, e.name)))));
      cutL.classList.add('is-on'); sfx('pull');
    }
    const endCut = () => { const e = cut.e; cut = null; cutL.classList.remove('is-on'); cutL.replaceChildren(); on.skill(e); };
    cutL.addEventListener('pointerdown', () => { if (cut) cut.left = 0; });

    /* ---- HUD ---- */
    const timer = h('b', { class: 'k-num' }, '0:00'), pips = h('span', { class: 'bt-pips' }), waveT = h('span', { class: 'k-num' });
    const chargeEl = h('div', { class: 'bt-charge' }, h('span', null, ui.icon('skull', 20), '위험!', h('b')), h('div', { class: 'bt-charge__bar' }, h('i')));
    const bossBar = h('div', { class: 'bt-boss' }); let bossV = null;
    const drawTop = boss => {
      pips.replaceChildren(...Array.from({ length: b.waves }, (_, i) => h('i', { class: i + 1 < b.wave ? 'is-done' : i + 1 === b.wave ? 'is-on' : '' }))); waveT.textContent = `물결 ${b.wave}/${b.waves}`;
      bossV = boss ? views.get(boss.uid) : null; bossBar.classList.toggle('is-on', !!boss);
      if (boss) { bossV.big = ui.gauge('foe', 1, { size: 'l' }); bossV.pct = h('em', null, '100%'); bossBar.replaceChildren(h('div', { class: 'bt-boss__t' }, ui.elBadge(boss.el, { size: 20 }), h('b', null, boss.name), bossV.pct), bossV.big); }
    };
    const autoB = h('button', { class: 'bt-tog', 'aria-label': '자동 전투', onClick: () => { b.setAuto(!b.auto); SL.core.setSetting('auto', b.auto); drawTog(); } }, ui.icon('auto', 22), h('span', null, '자동'));
    const speedB = h('button', { class: 'bt-tog', 'aria-label': '전투 속도', onClick: () => { speed = speed % 3 + 1; SL.core.setSetting('speed', speed); drawTog(); } });
    const drawTog = () => { autoB.classList.toggle('is-on', b.auto); autoB.setAttribute('aria-pressed', b.auto); speedB.classList.toggle('is-on', speed > 1); speedB.replaceChildren(ui.icon('speed', 22), h('span', { class: 'k-num' }, '×' + speed)); };
    drawTog();
    const skills = b.units.filter(u => u.side === 'ally').reverse().map( // same left-to-right order as on the field
      u => {
      const d = SL.data.hero[u.id], ringEl = h('span', { class: 'bt-sk__ring' }), txt = h('em'), hp = h('i');
      const el = h('button', { class: `bt-sk k-el-${u.el}`, 'data-sfx': 'none', 'data-uid': u.uid, 'aria-label': `${d.name} ${d.skill.name}`, onClick: () => { if (f.paused || b.over) return; if (b.cast(u.uid)) { el.classList.add('is-cast'); sfx('confirm'); } else if (u.alive) SL.fx.play(el, 'fx-shake'); } },
        h('span', { class: 'bt-sk__face' }, ringEl, ui.face(u.id, { size: 46, ring: '#fff' })), h('span', { class: 'bt-sk__txt' }, h('b', null, d.name), txt, h('span', { class: 'bt-sk__hp' }, hp)));
      return { u, el, ringEl, txt, hp, kind: SL.data.label.skillKind[d.skill.kind], en: -1, st: '', h: -1 };
    });
    root.append(field, h('div', { class: 'bt-warnv' }), bannerL,
      h('div', { class: 'bt-top' }, h('div', { class: 'bt-info' }, h('span', { class: 'k-micro' }, 'STAGE ' + stageId), h('div', { class: 'bt-info__r' }, waveT, pips, h('i', { class: 'bt-sep' }), timer)), h('div', { class: 'bt-tools' }, autoB, speedB, ui.icobtn('pause', { label: '잠시 멈춤', onClick: () => pause() }))),
      bossBar, chargeEl, h('div', { class: 'bt-skills' }, skills.map(s => s.el)), cutL);

    function sync() {
      for (const v of views.values()) {
        const u = v.u, hp = Math.round(u.hp / u.hpMax * 200), sh = Math.round(Math.min(1, u.shield / u.hpMax) * 100), en = Math.round(u.energy / 2);
        if (hp !== v.hp) { v.hp = hp; const p = hp / 200; v.fill.style.transform = v.lag.style.transform = `scaleX(${p})`; v.fill.classList.toggle('is-low', p <= .3); if (v.big) { v.big.set(p); v.pct.textContent = Math.max(u.hp > 0 ? 1 : 0, Math.round(p * 100)) + '%'; } }
        if (sh !== v.sh || v.shp !== hp) { v.sh = sh; v.shp = hp; const s = sh / 100, l = Math.min(hp / 200, 1 - Math.min(1, s)); v.shield.style.cssText = `left:${l * 100}%;width:${s * 100}%`; v.bub.classList.toggle('is-on', sh > 0 && !v.gone); if (v.big) SL.$('.k-gauge', v.big.parentNode).style.setProperty('--shield', s); }
        if (en !== v.en) { v.en = en; v.energy.style.transform = `scaleX(${en / 50})`; }
        const key = u.buffs.map(x => x.k + (x.v < 0 ? '-' : '+')).join();
        if (key !== v.key) {
          v.key = key; const l = u.buffs.filter(x => x.k !== 'stun');
          v.buffs.replaceChildren(...l.slice(0, 4).map(x => h('i', { class: x.v < 0 || x.k === 'burn' ? 'is-down' : 'is-up', title: SL.data.label.buff[x.k] }, ui.icon(BUFF[x.k], 13))));
          v.stunEl.classList.toggle('is-on', u.buffs.some(x => x.k === 'stun'));
        }
      }
      for (const s of skills) {
        const u = s.u, en = u.alive ? Math.floor(u.energy) : 0, ready = u.alive && b.canCast(u.uid), stun = u.buffs.some(x => x.k === 'stun'), state = !u.alive ? 'dead' : stun ? 'stun' : ready ? 'ready' : en >= 100 ? 'full' : 'wait', hp = Math.round(u.hp / u.hpMax * 50);
        if (en !== s.en) { s.en = en; s.ringEl.style.setProperty('--e', en / 100); if (en < 100) s.el.classList.remove('is-cast'); }
        if (hp !== s.h) { s.h = hp; s.hp.style.transform = `scaleX(${hp / 50})`; s.hp.classList.toggle('is-low', hp <= 15); }
        const t = state === 'dead' ? '쓰러짐' : state === 'stun' ? '기절' : state === 'wait' ? en + '%' : s.kind; if (t !== s.t) s.txt.textContent = s.t = t;
        if (state !== s.st) { s.st = state; s.el.dataset.st = state; }
      }
      const c = bossV && bossV.u.charge; if (c) SL.$('i', chargeEl.lastChild).style.transform = `scaleX(${1 - Math.max(0, c.t) / c.dur})`;
      const sec = Math.floor(b.time); if (sec !== lastSec) { lastSec = sec; timer.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; timer.classList.toggle('is-late', sec >= SL.data.battle.star3Sec); }
    }

    /* ---- loop ---- */
    function drain() {
      while (queue.length && !cut) {
        const e = queue.shift();
        if (e.t === 'skill') { const u = b.units.find(x => x.uid === e.src); if (u && u.side === 'ally') { cutIn(e, u); return; } }
        if (on[e.t]) on[e.t](e);
      }
    }
    function frame(now) {
      if (f.dead) return; raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, .1); last = now; if (f.paused || !(dt > 0)) return;
      T += dt * 1000;
      if (jobs.some(j => j.at <= T)) { const due = jobs.filter(j => j.at <= T).sort((a, z) => a.at - z.at); jobs = jobs.filter(j => j.at > T); for (const j of due) { if (f.dead) return; j.fn(); } }
      if (cut) { cut.left -= dt; if (cut.left > 0) return; endCut(); }
      if (queue.length) { drain(); if (cut) return; }
      if (hold > 0) hold -= dt; else if (!b.over) { queue.push(...b.tick(dt * speed)); drain(); }
      if (!cut) sync();
    }
    function finish() {
      if (f.done || f.dead) return; f.done = true;
      const r = b.result(), res = SL.core.finish(stageId, r);
      SL.go('result', { stageId, r, res, before, party }, { replace: true });
    }
    function pause() {
      if (f.paused || f.done || ending) return; f.paused = true; root.classList.add('is-paused');
      let away = false;
      const m = ui.modal({
        title: '잠시 멈춤', onClose: () => { if (!away && !f.dead) { f.paused = false; root.classList.remove('is-paused'); } },
        body: h('div', { class: 'bt-pause' }, h('b', null, `${stageId} ${st.name}`), h('span', { class: 'k-sub' }, `물결 ${b.wave}/${b.waves} · ${timer.textContent} 지남`),
          h('div', { class: 'k-row' }, skills.map(s => ui.face(s.u.id, { size: 42, dim: !s.u.alive }))),
          h('span', { class: 'k-sub' }, '별 3개: 쓰러진 동료 없이 90초 안에 승리')),
        buttons: [{ label: '물러나기', kind: 'ghost', onClick: () => {
          ui.confirm(`지금 물러날까요?\n보상은 없고, 행동력 ${st.ap - 1}은 돌려받아요.`, '물러나기', { title: '물러나기', danger: true }).then(ok => { if (!ok || f.dead) return; away = true; m.close(); retreat(); });
          return false;
        } }, { label: '계속 싸우기', kind: 'primary', icon: 'play', sfx: 'confirm' }]
      });
    }
    function retreat() {
      if (f.done || f.dead) return; f.done = true;
      const res = SL.core.finish(stageId, { win: false }); adv.toWorld(stageId); ui.toast(`물러났어요. 행동력 ${res.apRefund}을 돌려받았어요`);
    }
    const hide = () => { if (document.hidden) pause(); };
    document.addEventListener('visibilitychange', hide);
    const offR = SL.on('resize', () => views.forEach(place));

    b.units.forEach(u => { if (u.side === 'ally') makeView(u); });
    Object.assign(f, {
      views, pause, retreat,
      start() { last = performance.now(); raf = requestAnimationFrame(frame); },
      stop() {
        f.dead = true; cancelAnimationFrame(raf); jobs = []; queue = []; document.removeEventListener('visibilitychange', hide); offR();
        if (!f.done) { f.done = true; SL.core.finish(stageId, { win: false }); } // left some other way: same refund as a retreat
      }
    });
    Object.defineProperties(f, { speed: { get: () => speed, set: v => { speed = v; drawTog(); } }, cut: { get: () => cut }, jobs: { get: () => jobs.length } });
    return f;
  }

  SL.screen('battle', {
    async enter(root, p) {
      const st = SL.data.stage[p.stageId], run = SL.state.run;
      if (!st || !run || run.id !== p.stageId) { SL.go('world', st ? { stage: st.id } : {}, { replace: true }); return; }
      root.classList.add('bt'); SL.sfx.bgm('battle');
      const f = F = adv.fight = create(root, p.stageId), cover = h('div', { class: 'bt-load' }, ui.icon('lantern', 54), h('b', null, st.name), h('span', { class: 'k-micro' }, 'STAGE ' + st.id));
      root.append(cover);
      const ids = SL.state.party.filter(Boolean);
      await Promise.race([Promise.all([SL.preload([SL.asset.bg(st.bg), ...ids.map(i => SL.asset.char(i, 'card'))]), ...ids.map(i => adv.box(SL.asset.char(i, 'full'))), ...st.enemies.map(e => adv.box(SL.asset.enemy(e)))]), SL.wait(4000)]);
      if (f.dead) return;
      await SL.wait(260); if (f.dead) return;
      cover.classList.add('is-out'); setTimeout(() => cover.remove(), 260); f.start();
    },
    leave() { if (F) F.stop(); F = adv.fight = null; SL.sfx.bgm(null); },
    back() { if (F) F.pause(); return true; }
  });
})();
