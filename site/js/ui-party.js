/* ui-party.js — formation. (owner: B)
 * SL.screen 'party'  params {from?: 'world'}. Opened from the stage popup, the main button goes back there.
 * Slots 0,1 front row, 2,3,4 back row (SL.state.party). Every change is saved at once.
 * Tap a slot, then a heroine: put her in / change / trade places. Tap two slots: trade places. The minus on a chosen slot removes her. */
(function () {
  'use strict';
  const { h, ui } = SL, C = SL.core, D = SL.data;
  const RANK = { SSR: 3, SR: 2, R: 1 }, FRONT = ['guard', 'striker'];

  SL.screen('party', {
    enter(root, p) {
      let sel = -1; const line = h('div', { class: 'pt-line' }), side = h('div', { class: 'pt-side k-panel' }), bench = h('div', { class: 'k-scroll--x pt-bench' });
      const party = () => SL.state.party.slice();
      const apply = (arr, sfx = 'confirm') => { const r = C.setParty(arr); if (!r.ok) { ui.toast(r.reason); return false; } SL.sfx.play(sfx); sel = -1; draw(); return true; };
      const swap = (a, b) => { const x = party(); [x[a], x[b]] = [x[b], x[a]]; return apply(x); };
      const tapSlot = i => { if (sel === i) sel = -1; else if (sel >= 0 && (party()[sel] || party()[i])) return swap(sel, i); else sel = i; draw(); };
      const tapHero = id => {
        const x = party(), at = x.indexOf(id);
        if (sel >= 0) { if (at === sel) { sel = -1; return draw(); } if (at >= 0) return swap(at, sel); x[sel] = id; return apply(x); }
        if (at >= 0) { sel = at; return draw(); }
        const front = FRONT.includes(D.hero[id].role), slot = (front ? [0, 1, 2, 3, 4] : [2, 3, 4, 0, 1]).find(i => !x[i]);
        if (slot == null) return ui.toast('바꿀 자리를 먼저 눌러 주세요');
        x[slot] = id; apply(x);
      };
      const remove = i => { const x = party(); x[i] = null; apply(x, 'cancel'); };

      const lvChip = id => h('span', { class: 'pt-lv k-num' }, 'Lv.' + C.hero(id).lv);
      const slot = i => {
        const id = party()[i], d = id && D.hero[id], on = sel === i;
        const el = h('div', { class: ['pt-slot', on && 'is-on', sel >= 0 && !on && 'is-target'] , 'data-slot': i });
        if (d) { const c = ui.heroCard(id, { size: 'fill', level: null, on, onClick: () => tapSlot(i) }); c.dataset.sfx = 'none'; c.append(lvChip(id), h('span', { class: 'pt-role' }, ui.roleBadge(d.role, { size: 20 }))); el.append(c); if (on) el.append(h('button', { class: 'pt-del', 'aria-label': d.name + ' 빼기', 'data-sfx': 'none', onClick: () => remove(i) }, h('span', null, ui.icon('minus', 18)))); }
        else el.append(h('button', { class: 'pt-empty', 'aria-label': (i < 2 ? '앞줄' : '뒷줄') + ' 빈 자리', onClick: () => tapSlot(i) }, ui.icon('plus', 28), h('span', null, on ? '대원을 골라요' : '빈 자리')));
        return el;
      };
      const draw = () => {
        const x = party(), ids = x.filter(Boolean), roles = ids.map(id => D.hero[id].role), empty = 5 - ids.length, y = bench.scrollLeft;
        const group = (cls, name, micro, slots) => h('div', { class: 'pt-row ' + cls }, h('div', { class: 'pt-row__h' }, h('i', { class: 'k-diamond' }), h('b', null, name), h('span', { class: 'k-micro' }, micro)), h('div', { class: 'pt-row__s' }, slots.map(slot)));
        line.replaceChildren(group('pt-row--back', '뒷줄', 'Back', [4, 3, 2]), group('pt-row--front', '앞줄', 'Front', [1, 0]), h('i', { class: 'pt-arrow' }));
        const warn = [!roles.includes('healer') && ['healer', '치유 대원이 없어요'], !roles.includes('guard') && ['guard', '수호 대원이 없어요'], empty > 0 && C.owned().length > ids.length && ['plus', `빈 자리가 ${empty}개 있어요`]].filter(Boolean).slice(0, 2);
        side.replaceChildren(h('div', { class: 'pt-pow' }, h('span', { class: 'k-sub' }, '총 전투력'), h('b', { class: 'k-num' }, ui.icon('power', 24), SL.num(C.partyPower()))),
          h('div', { class: 'pt-warn' }, warn.length ? warn.map(w => h('div', null, ui.icon(w[0], 18), w[1])) : h('div', { class: 'is-ok' }, ui.icon('check', 18), '균형이 좋아요')),
          ui.btn('자동 편성', { kind: 'sky', block: true, icon: 'auto', sfx: 'none', onClick: () => { const a = C.autoParty(); if (String(a) === String(party())) { sel = -1; draw(); return ui.toast('이미 가장 강한 편성이에요'); } if (apply(a, 'levelup')) SL.$$('.pt-slot', line).forEach((e, i) => { e.style.setProperty('--d', i * 45 + 'ms'); e.classList.add('fx-pop'); }); } }),
          p.from === 'world' ? ui.btn('편성 완료', { kind: 'primary', block: true, sfx: 'confirm', onClick: () => SL.back() }) : ui.btn('모험 가기', { kind: 'primary', block: true, icon: 'adventure', sfx: 'confirm', onClick: () => SL.go('world') }));
        const own = C.owned().map(o => ({ o, r: RANK[D.hero[o.id].rarity], p: C.stats(o.id).power })).sort((a, b) => b.p - a.p || b.r - a.r);
        bench.replaceChildren(...own.map(({ o }) => { const c = ui.heroCard(o.id, { size: 's', level: null, badge: x.includes(o.id) ? '출전' : null, on: sel >= 0 && x[sel] === o.id, onClick: () => tapHero(o.id) }); c.append(lvChip(o.id), h('span', { class: 'pt-role' }, ui.roleBadge(D.hero[o.id].role, { size: 20 }))); c.classList.toggle('pt-in', x.includes(o.id)); return c; }));
        bench.scrollLeft = y;
        hint.textContent = sel < 0 ? '자리를 누른 뒤 별잡이를 고르세요' : x[sel] ? `${D.hero[x[sel]].name} 자리에 넣을 별잡이를 고르세요` : '이 자리에 넣을 별잡이를 고르세요';
      };
      const hint = h('span', { class: 'k-sub' });
      root.append(ui.bg('battle1'), h('div', { class: 'pt-floor' }), line, side,
        h('div', { class: 'pt-tray' }, h('div', { class: 'pt-tray__h' }, h('b', { class: 'k-h' }, '보유 별잡이'), h('span', { class: 'k-num k-sub' }, C.owned().length + '명'), h('span', { class: 'k-grow' }), hint), bench),
        ui.topbar({ title: '편성', micro: 'Formation', back: true, currencies: p.from === 'world' ? ['ap'] : [] }));
      draw();
    }
  });
})();
