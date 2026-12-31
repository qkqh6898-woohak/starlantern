/* ui-crew.js — collection list. (owner: B)
 * SL.screen 'crew'. Tapping a card opens 'hero' with {id, list} (list = ids in the order shown, for the arrows).
 * Filter, sort and scroll position are remembered while the game runs. */
(function () {
  'use strict';
  const { h, ui } = SL, C = SL.core, D = SL.data;
  const RANK = { SSR: 3, SR: 2, R: 1 }, mem = { el: 'all', role: 'all', sort: 'rarity', top: 0 };
  let listEl = null;

  const rows = () => D.heroes.map(d => ({ d, me: C.hero(d.id), p: C.stats(d.id).power }))
    .filter(x => (mem.el === 'all' || x.d.el === mem.el) && (mem.role === 'all' || x.d.role === mem.role))
    .sort((a, b) => !!b.me - !!a.me
      || (mem.sort === 'lv' ? (b.me ? b.me.lv : 0) - (a.me ? a.me.lv : 0) : mem.sort === 'power' ? b.p - a.p : 0)
      || RANK[b.d.rarity] - RANK[a.d.rarity] || b.p - a.p);

  const picker = (label, key, names, onChange) => {
    const box = h('div', { class: 'cw-pick' });
    const btns = ['all', ...Object.keys(names)].map(k => h('button', { class: 'cw-f', 'aria-label': k === 'all' ? '전체' : names[k], onClick: () => { mem[key] = mem[key] === k ? 'all' : k; set(); onChange(); } }, k === 'all' ? h('b', null, '전체') : ui.icon(k, 26)));
    const now = h('span', { class: 'k-sub' });
    const set = () => { ['all', ...Object.keys(names)].forEach((k, i) => { btns[i].classList.toggle('is-on', mem[key] === k); btns[i].setAttribute('aria-pressed', mem[key] === k); }); now.textContent = mem[key] === 'all' ? '' : names[mem[key]]; };
    set(); box.append(h('div', { class: 'cw-pick__h' }, h('span', { class: 'k-h' }, label), now), h('div', { class: 'cw-pick__g' }, btns)); return box;
  };

  SL.screen('crew', {
    enter(root) {
      const own = C.owned().length, all = D.heroes.length;
      const grid = h('div', { class: 'cw-grid' }), list = listEl = h('div', { class: 'k-scroll cw-list' }, grid);
      const draw = keep => {
        const rs = rows(), ids = rs.map(x => x.d.id), party = SL.state.party;
        grid.replaceChildren(...rs.map(({ d, me }, i) => {
          const c = ui.heroCard(d.id, { size: 'fill', dim: !me, badge: me && party.includes(d.id) ? '출전' : null, onClick: () => { mem.top = list.scrollTop; SL.go('hero', { id: d.id, list: ids }); } });
          if (!me) c.append(h('span', { class: 'cw-lock' }, ui.icon('lock', 26), h('b', null, '미획득')));
          else if (C.canStarUp(d.id).ok) c.append(h('span', { class: 'cw-up' }, ui.icon('star', 16), '별 상승'));
          c.classList.add('k-up'); c.style.setProperty('--d', Math.min(i, 10) * 22 + 'ms'); return c;
        }));
        if (!rs.length) grid.replaceChildren(h('div', { class: 'cw-none' }, ui.empty('조건에 맞는 별잡이가 없어요', 'crew'), ui.btn('전체 보기', { kind: 'sky', size: 'sm', onClick: () => { mem.el = mem.role = 'all'; SL.go('crew', {}, { replace: true }); } })));
        list.scrollTop = keep ? mem.top : 0;
      };
      const change = () => draw(false);
      const top = ui.topbar({ title: '대원', micro: 'Crew list', back: true, currencies: ['gold'] });
      top.querySelector('.k-topbar__sp').after(ui.tabs([{ id: 'rarity', label: '등급' }, { id: 'lv', label: '레벨' }, { id: 'power', label: '전투력' }], mem.sort, v => { mem.sort = v; change(); }, { kind: 'seg' }));
      root.append(ui.bg('lobby', true), h('div', { class: 'k-page' },
        h('aside', { class: 'cw-side k-panel' },
          h('div', { class: 'cw-cnt' }, h('div', { class: 'cw-cnt__n' }, h('span', { class: 'k-h' }, '모은 별잡이'), h('span', { class: 'k-num' }, h('b', null, own), ' / ' + all)), ui.gauge('gold', own / all, { size: 's' })),
          picker('속성', 'el', ui.EL, change), picker('역할', 'role', ui.ROLE, change)),
        list), top);
      draw(true);
    },
    leave() { if (listEl) mem.top = listEl.scrollTop; }
  });
})();
