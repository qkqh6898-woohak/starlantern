/* ui-quest.js — missions. (owner: B)
 * SL.screen 'quest'  params {tab?: 'daily'|'feat'}. Claimable rows come first, finished ones last. */
(function () {
  'use strict';
  const { h, ui } = SL, C = SL.core, D = SL.data;
  const GO = { d_level: 'crew', f_lv20: 'crew', f_lv50: 'crew', f_star3: 'crew', f_crew8: 'gacha', f_crew15: 'gacha', f_pull50: 'gacha' }; // everything else: world

  SL.screen('quest', {
    enter(root, p) {
      let tab = p.tab || (C.missions().some(m => m.type === 'daily' && m.done && !m.claimed) || !C.claimable() ? 'daily' : 'feat');
      const id = SL.meta.rep(), head = h('div', { class: 'qs-head' }), list = h('div', { class: 'k-scroll qs-list' }), say = h('div', { class: 'qs-say' });
      const got = (r, el) => { if (!r.ok) return ui.toast(r.reason); if (el) SL.fx.burst(el, { count: 12, spread: 60 }); draw(true); return ui.rewards(r.rewards, { title: '임무 보상' }); };
      const row = (m, i) => {
        const hot = m.done && !m.claimed;
        const btn = m.claimed ? h('span', { class: 'qs-done' }, ui.icon('check', 18), '완료') : hot ? ui.btn('받기', { kind: 'primary', class: 'qs-btn', sfx: 'none', onClick: e => got(C.claim(m.id), e.currentTarget) }) : ui.btn('이동', { class: 'qs-btn', onClick: () => SL.go(GO[m.id] || 'world') });
        const el = h('div', { class: ['k-item qs-row k-up', hot && 'k-item--hot', m.claimed && 'is-dim'], 'data-id': m.id, style: { '--d': Math.min(i, 7) * 30 + 'ms' } },
          h('div', { class: 'k-grow k-col', style: { gap: '7px' } }, h('div', { class: 'qs-row__t' }, h('span', { class: 'k-h k-ell' }, m.text), h('span', { class: 'k-num k-sub' }, `${SL.num(m.cur)} / ${SL.num(m.goal)}`)), ui.gauge(hot ? 'gold' : 'exp', m.cur / m.goal, { size: 's' })),
          h('div', { class: 'k-row', style: { gap: '6px' } }, m.rewards.map(r => ui.rewardChip(r, { size: 's' }))), btn);
        return el;
      };
      const draw = keep => {
        const all = C.missions(), hot = t => all.filter(m => m.type === t && m.done && !m.claimed).length, n = C.claimable(), y = list.scrollTop;
        const mine = all.filter(m => m.type === tab), rank = m => m.claimed ? 2 : m.done ? 0 : 1, left = mine.filter(m => !m.claimed).length;
        head.replaceChildren(ui.tabs([{ id: 'daily', label: '일일', badge: hot('daily') }, { id: 'feat', label: '업적', badge: hot('feat') }], tab, v => { tab = p.tab = v; draw(); }, { kind: 'seg' }),
          h('span', { class: 'k-sub k-ell k-grow' }, tab === 'daily' ? '밤 12시에 새로 바뀌어요' : `완료 ${mine.length - left} / ${mine.length}`),
          ui.btn('모두 받기', { kind: 'primary', class: 'qs-all', disabled: !n, sfx: 'none', onClick: e => got(C.claimAll(), e.currentTarget) }));
        const rows = mine.map((m, i) => [rank(m), i, m]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x, i) => row(x[2], i));
        if (keep) rows.forEach(r => r.classList.remove('k-up'));
        list.replaceChildren(...rows); list.scrollTop = keep ? y : 0;
        say.textContent = n ? '선장님, 받을 보상이 있어요!' : left ? '남은 임무를 살펴볼까요?' : '임무를 모두 마쳤어요!';
      };
      root.append(ui.bg('lobby', true), h('div', { class: 'qs-art k-r-' + D.hero[id].rarity }, h('i', { class: 'lb-halo' }), h('img', { class: 'fx-breathe', src: SL.asset.char(id, 'full'), alt: '' })), say,
        h('section', { class: 'qs-panel k-panel' }, head, list),
        ui.topbar({ title: '임무', micro: 'Mission', back: true, currencies: ['ap', 'gold', 'gem'] }));
      draw();
    }
  });
})();
