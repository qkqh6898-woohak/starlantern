/* ui-hero.js — character detail. (owner: B)
 * SL.screen 'hero'  params {id, list?: [ids for the arrows], tab?: 'info'|'grow'|'skill'}
 * The arrows change params.id in place, so coming back to this screen shows the same heroine. */
(function () {
  'use strict';
  const { h, ui } = SL, C = SL.core, D = SL.data;
  const ITEMS = ['exp_s', 'exp_m', 'exp_l'], KIND_IC = { nuke: 'sword', area: 'bolt', multi: 'speed', heal: 'heart', shield: 'shield', buff: 'power', debuff: 'skull', stun: 'bolt' };
  const STAT = [['hp', 'heart'], ['atk', 'sword'], ['def', 'shield'], ['spd', 'speed'], ['crit', 'bolt']];
  const fmt = (k, v) => k === 'crit' ? Math.round(v * 100) + '%' : SL.num(v);
  // a button that repeats while held
  const hold = (icon, label, fn) => {
    let t = 0, n = 0; const b = h('button', { class: 'hd-pm', 'aria-label': label, onClick: () => { if (!n) fn(); n = 0; } }, ui.icon(icon, 20));
    const stop = () => clearTimeout(t), run = () => { if (b.disabled || !b.isConnected) return; n++; fn(); t = setTimeout(run, n > 12 ? 35 : 90); };
    b.addEventListener('pointerdown', () => { n = 0; stop(); t = setTimeout(run, 380); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(e => b.addEventListener(e, stop)); return b;
  };
  // level reached with extra exp
  const reach = (me, exp) => { let lv = me.lv, e = me.exp + exp; while (lv < D.exp.maxLv && e >= D.exp.need(lv)) { e -= D.exp.need(lv); lv++; } return { lv, v: lv >= D.exp.maxLv ? 1 : e / D.exp.need(lv), e }; };

  SL.screen('hero', {
    enter(root, p) {
      if (!D.hero[p.id]) p.id = SL.meta.rep();
      const list = p.list && p.list.includes(p.id) ? p.list : C.owned().map(x => x.id).concat(D.heroes.map(x => x.id).filter(x => !C.hero(x)));
      let tab = p.tab || 'info', plan = { exp_s: 0, exp_m: 0, exp_l: 0 }, busy = false;
      const back = h('div', { class: 'hd-back' }), art = h('div', { class: 'hd-art' }), idb = h('div', { class: 'hd-id' }), body = h('div', { class: 'hd-body k-scroll' }), tabsBox = h('div');
      const rep = h('div', { class: 'hd-rep' }), stage = h('div', { class: 'hd-stage' });
      const top = ui.topbar({ title: '대원 정보', micro: ' ', back: true, currencies: ['gold', 'gem'] }), micro = top.querySelector('.k-micro');

      const move = n => { if (busy || list.length < 2) return; p.id = list[(list.indexOf(p.id) + n + list.length) % list.length]; plan = { exp_s: 0, exp_m: 0, exp_l: 0 }; draw(n); };
      const drawId = () => {
        const d = D.hero[p.id], me = C.hero(p.id);
        idb.className = 'hd-id k-r-' + d.rarity;
        idb.replaceChildren(h('div', { class: 'k-row', style: { gap: '8px' } }, ui.rarityTag(d.rarity, { large: true }), h('span', { class: 'hd-title' }, d.title)),
          h('div', { class: 'hd-name' }, ui.plate(d.name, 'rarity')),
          h('div', { class: 'k-row', style: { gap: '10px' } }, ui.elBadge(d.el, { size: 26, label: true }), ui.roleBadge(d.role, { size: 25, label: true })),
          me ? ui.stars(me.star, D.star.max, 'l') : h('span', { class: 'k-tag' }, ui.icon('lock', 14), '미획득'));
        const on = SL.meta.rep() === p.id;
        rep.replaceChildren(!me ? '' : on ? h('span', { class: 'hd-repon' }, ui.icon('crown', 20), '대표 별잡이')
          : ui.btn('대표로 지정', { size: 'sm', icon: 'crown', sfx: 'confirm', onClick: () => { const r = SL.meta.setRep(p.id); ui.toast(r.ok ? `이제 ${d.name} 별잡이가 갑판에서 맞이해요` : r.reason); drawId(); } }));
      };
      const drawTabs = () => {
        const t = ui.tabs([{ id: 'info', label: '정보' }, { id: 'grow', label: '성장', badge: C.canStarUp(p.id).ok }, { id: 'skill', label: '스킬' }], tab, v => { tab = p.tab = v; drawBody(); });
        t.classList.add('hd-tabs'); tabsBox.replaceChildren(t);
      };
      const draw = dir => {
        const d = D.hero[p.id];
        micro.textContent = 'Crew No.' + String(d.no).padStart(2, '0');
        back.className = `hd-back k-r-${d.rarity} k-el-${d.el}`; back.replaceChildren(h('i', { class: 'hd-rays fx-rays fx-rays--' + d.rarity.toLowerCase() }), h('span', { class: 'hd-en' }, d.en));
        art.classList.toggle('is-dim', !C.hero(p.id));
        art.replaceChildren(h('div', { class: dir > 0 ? 'fx-slide-r' : dir < 0 ? 'fx-slide-l' : 'fx-fade-up' }, h('i', { class: 'lb-shadow' }), h('img', { class: 'fx-breathe', src: SL.asset.char(d.id, 'full'), alt: d.name })));
        drawId(); drawTabs(); drawBody();
      };

      /* ---- tabs ---- */
      const info = () => {
        const d = D.hero[p.id], s = C.stats(p.id), me = C.hero(p.id);
        return [h('div', { class: 'hd-pow' }, ui.icon('power', 30), h('span', null, '전투력'), h('b', { class: 'k-num' }, SL.num(s.power)), h('span', { class: 'hd-lv k-num' }, me ? 'Lv.' + me.lv : 'Lv.1 기준')),
          h('div', { class: 'hd-stats' }, STAT.map(([k, ic]) => h('div', { class: 'k-stat' }, ui.icon(ic, 20), D.label.stat[k], h('b', null, fmt(k, s[k]))))),
          h('p', { class: 'hd-prof' }, d.profile), me && h('p', { class: 'hd-line' }, d.line)];
      };
      const skillTab = () => {
        const d = D.hero[p.id];
        const row = (ic, tag, kind, name, desc, extra) => h('div', { class: 'hd-sk hd-sk--' + kind }, h('span', { class: 'hd-sk__ic' }, ui.icon(ic, 30)), h('div', { class: 'k-grow' },
          h('div', { class: 'k-row', style: { gap: '6px' } }, h('b', { class: 'k-h' }, name), h('span', { class: 'k-tag k-tag--' + { basic: 'ghost', act: 'gold', pas: 'violet' }[kind] }, tag), extra), h('p', null, desc)));
        return [row(KIND_IC[d.skill.kind], '스킬', 'act', d.skill.name, d.skill.desc, h('span', { class: 'k-tag k-tag--ghost' }, D.label.skillKind[d.skill.kind])),
          row('star', '패시브', 'pas', d.passive.name, d.passive.desc),
          row('sword', '기본', 'basic', d.basic.name, '적 하나에게 공격력의 100% 피해를 줘요.')];
      };
      const locked = () => {
        const d = D.hero[p.id], n = C.shards(p.id);
        return [h('div', { class: 'hd-locked' }, ui.empty('아직 만나지 못한 별잡이예요', 'lock'), n > 0 && h('div', { class: 'k-sub' }, `모아 둔 인연 조각 ${SL.num(n)}개`), ui.btn('모집하러 가기', { kind: 'primary', icon: 'recruit', onClick: () => SL.go('gacha', { hero: d.id }) }))];
      };
      const grow = () => {
        const id = p.id, me = C.hero(id); if (!me) return locked();
        const max = me.lv >= D.exp.maxLv, exp = () => ITEMS.reduce((a, k) => a + plan[k] * D.exp.items[k], 0);
        const lvNow = h('div', { class: 'hd-lvrow' }), bar = h('div', { class: 'hd-bar k-gauge k-gauge--exp k-gauge--l' }, h('i', { class: 'hd-bar__pre' }), h('i'));
        const go = ui.btn('레벨 올리기', { kind: 'primary', class: 'k-grow hd-go', sfx: 'none', cost: { k: 'gold', n: 0 }, onClick: () => levelUp() }), cost = go.querySelector('.k-btn__sub');
        const cells = ITEMS.map(k => {
          const num = h('b', { class: 'k-num' }), have = h('span', { class: 'k-num' });
          const dn = hold('minus', '줄이기', () => { if (plan[k] > 0) { plan[k]--; upd(); } });
          const pl = hold('plus', '늘리기', () => { if (canAdd(k)) { plan[k]++; upd(); } });
          return { k, num, have, dn, pl, el: h('div', { class: 'hd-it hd-it--' + k }, h('div', { class: 'hd-it__h' }, ui.icon(k, 30), h('span', { class: 'hd-it__l' }, h('em', { class: 'k-num' }, '+' + SL.num(D.exp.items[k])), have)), h('div', { class: 'hd-it__s' }, dn, num, pl)) };
        });
        const canAdd = k => plan[k] < C.count(k) && reach(me, exp()).lv < D.exp.maxLv;
        const upd = () => {
          const e = exp(), r = reach(me, e), gold = Math.ceil(e * D.exp.goldPerExp), poor = gold > C.count('gold');
          lvNow.replaceChildren(h('b', { class: 'k-num' }, 'Lv.' + me.lv), r.lv > me.lv ? h('span', { class: 'hd-to k-num' }, h('i', { class: 'hd-arr' }), 'Lv.' + r.lv) : '', h('span', { class: 'hd-need k-num' }, max ? '최고 레벨' : r.lv >= D.exp.maxLv ? '최고 레벨까지' : `${SL.num(r.e)} / ${SL.num(D.exp.need(r.lv))}`));
          bar.style.setProperty('--v', r.lv > me.lv ? 0 : max ? 1 : me.exp / D.exp.need(me.lv)); bar.style.setProperty('--p', r.v);
          cells.forEach(c => { c.num.textContent = plan[c.k]; c.have.textContent = '보유 ' + (C.count(c.k) > 9999 ? '9,999+' : SL.num(C.count(c.k))); c.dn.disabled = !plan[c.k]; c.pl.disabled = max || !canAdd(c.k); c.el.classList.toggle('is-none', !C.count(c.k)); });
          cost.replaceChildren(ui.icon('gold', 16), SL.num(gold)); go.classList.toggle('is-poor', poor); go.disabled = !e || max;
        };
        const fill = to => { const a = C.autoExpPlan(id, to); if (a.reachLv <= me.lv && !ITEMS.some(k => a.items[k])) return ui.toast(ITEMS.some(k => C.count(k)) ? '금화가 모자라요' : '항해 일지가 없어요'); plan = { ...a.items }; upd(); };
        const levelUp = () => {
          if (busy) return; const before = C.stats(id), r = C.useExp(id, plan); if (!r.ok) { SL.sfx.play('cancel'); return ui.toast(r.reason); }
          plan = { exp_s: 0, exp_m: 0, exp_l: 0 };
          if (r.lvAfter > r.lvBefore) cheer('레벨 업', `Lv.${r.lvBefore}`, `Lv.${r.lvAfter}`, before); else { SL.sfx.play('coin'); ui.toast(`경험치 ${SL.num(r.exp)} 획득`); }
          drawBody(true); drawTabs();
        };
        const need = C.starCost(id), have = C.shards(id), can = need != null && have >= need;
        const starUp = () => {
          if (busy) return; const before = C.stats(id), r = C.starUp(id); if (!r.ok) { SL.sfx.play('cancel'); return ui.toast(r.reason); }
          cheer('별 상승', r.from, r.to, before, true); drawId(); drawBody(true); drawTabs();
        };
        upd();
        return [h('div', { class: 'hd-lvbox' }, lvNow, bar),
          max ? h('div', { class: 'hd-max' }, ui.icon('crown', 34), '더 오를 곳이 없어요') : h('div', { class: 'hd-its' }, cells.map(c => c.el)),
          !max && h('div', { class: 'k-row', style: { gap: '8px' } }, ui.btn('+1 레벨', { class: 'hd-fill', onClick: () => fill(Math.min(D.exp.maxLv, Math.max(me.lv, reach(me, exp()).lv) + 1)) }), ui.btn('최대', { class: 'hd-fill', onClick: () => fill(D.exp.maxLv) }), go),
          ui.divider(),
          h('div', { class: 'hd-star' }, ui.icon('shard', 34), h('div', { class: 'k-grow k-col', style: { gap: '6px' } }, h('div', { class: 'k-gaugebox__row' }, h('span', null, need == null ? '별을 모두 밝혔어요' : '인연 조각'), h('b', null, need == null ? SL.num(have) : `${SL.num(have)} / ${need}`)), ui.gauge('gold', need == null ? 1 : have / need)),
            ui.btn('별 올리기', { kind: 'sky', sfx: 'none', disabled: !can, onClick: starUp }))];
      };
      const drawBody = keep => {
        const kids = (tab === 'info' ? info() : tab === 'skill' ? skillTab() : grow()).filter(Boolean);
        const y = body.scrollTop; body.dataset.tab = tab; body.replaceChildren(...kids); body.scrollTop = keep ? y : 0; if (!keep) SL.fx.play(body, 'fx-fade');
      };

      /* ---- celebration ---- */
      const cheer = (title, from, to, before, star) => {
        busy = true; const now = C.stats(p.id), gain = ['hp', 'atk', 'def', 'power'].filter(k => now[k] > before[k]);
        SL.sfx.play(star ? 'star' : 'levelup'); if (star) setTimeout(() => SL.sfx.play('levelup'), 260);
        const pic = art.querySelector('img'); pic.parentNode.className = ''; stage.classList.add('is-cheer'); // drop the enter class, or it would replay after fx-cast
        const behind = h('div', { class: 'hd-cheer hd-cheer--back' }, star && h('i', { class: 'hd-cheer__rays fx-rays fx-rays--ssr' }), h('i', { class: 'hd-cheer__beam' }));
        const box = h('div', { class: 'hd-cheer' }, h('i', { class: 'hd-cheer__ring fx-ring' }),
          h('div', { class: 'hd-cheer__in' }, h('div', { class: 'fx-stamp' }, ui.plate(title, 'gold')),
            star ? h('div', { class: 'hd-cheer__stars' }, Array.from({ length: D.star.max }, (_, i) => h('i', { class: i < to ? i === to - 1 ? 'is-on fx-stamp' : 'is-on' : '', style: { '--d': '.25s' } })))
              : h('div', { class: 'hd-cheer__lv k-num fx-fade-up', style: { '--d': '.1s' } }, from, h('i', { class: 'hd-arr' }), h('b', null, to)),
            h('div', { class: 'hd-cheer__g fx-stagger' }, gain.map(k => h('span', { class: 'fx-fade-up' }, D.label.stat[k], h('b', { class: 'k-num' }, '+' + SL.num(now[k] - before[k])))))));
        if (star) stage.append(h('i', { class: 'fx-flash-screen hd-flash' }));
        stage.prepend(behind); stage.append(box); SL.fx.play(pic.parentNode, 'fx-cast');
        SL.fx.burst(pic, { count: star ? 34 : 22, spread: star ? 190 : 140, size: 22, shape: 'star', life: 950 });
        setTimeout(() => { busy = false; }, 500);
        setTimeout(() => { box.classList.add('fx-out'); behind.classList.add('fx-out'); stage.classList.remove('is-cheer'); setTimeout(() => { box.remove(); behind.remove(); SL.$$('.hd-flash', stage).forEach(x => x.remove()); }, 170); }, star ? 2100 : 1500);
      };

      stage.append(art, idb, rep, h('button', { class: 'hd-nav hd-nav--l', 'aria-label': '이전 별잡이', onClick: () => move(-1) }, ui.icon('back', 30)), h('button', { class: 'hd-nav hd-nav--r', 'aria-label': '다음 별잡이', onClick: () => move(1) }, ui.icon('back', 30)));
      root.append(ui.bg('lobby', true), back, stage, h('section', { class: 'hd-panel k-panel' }, tabsBox, body), top);
      draw(0);
      // swipe on the picture
      let sx = null; art.addEventListener('pointerdown', e => { sx = SL.toStage(e.clientX, e.clientY).x; });
      art.addEventListener('pointerup', e => { if (sx == null) return; const dx = SL.toStage(e.clientX, e.clientY).x - sx; sx = null; if (Math.abs(dx) > 46) move(dx < 0 ? 1 : -1); });
    }
  });
})();
