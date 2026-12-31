/* ui-result.js (C) — 'result' screen, drawn only from its params (opened by ui-battle.js).
 * params: { stageId, r: battle.result(), res: core.finish(), before: [hero instances before the exp], party } */
(function () {
  'use strict';
  const h = SL.h, ui = SL.ui, adv = SL.adv;
  let timers = [];
  const at = (ms, fn) => timers.push(setTimeout(fn, ms));

  function tips(p) {
    const st = SL.data.stage[p.stageId], ids = (p.party || SL.state.party).filter(Boolean), H = ids.map(i => SL.data.hero[i]), out = [];
    const mine = SL.core.partyPower(ids), owned = SL.core.owned().map(o => SL.data.hero[o.id]);
    const party = () => SL.go('party', { from: 'world' });
    if (ids.length < 5) out.push(['party', '빈자리를 채워요', `지금 ${ids.length}명이 탔어요. 다섯 명까지 태울 수 있어요.`, '편성', party]);
    if (mine < st.power) out.push(['power', '별잡이를 키워요', `권장 전투력 ${SL.num(st.power)}, 우리는 ${SL.num(mine)}이에요.`, '성장', () => SL.go('crew')]);
    const need = role => !H.some(x => x.role === role);
    if (need('healer')) out.push(['healer', '치유 별잡이를 태워요', '오래 버틸수록 스킬을 더 많이 쓸 수 있어요.', '편성', party]);
    if (need('guard')) out.push(['guard', '수호 별잡이를 앞줄에 세워요', '적의 공격을 대신 받아 뒷줄을 지켜 줘요.', owned.some(x => x.role === 'guard') ? '편성' : '모집', owned.some(x => x.role === 'guard') ? party : () => SL.go('gacha')]);
    const n = {}; st.waves.forEach(w => w.forEach(e => { const x = SL.data.enemy[e.id]; n[x.el] = (n[x.el] || 0) + (x.boss ? 4 : 1); }));
    const foe = Object.keys(n).sort((a, b) => n[b] - n[a])[0], good = Object.keys(SL.data.elements).find(e => SL.Battle.advantage(e, foe) === 1);
    if (!H.some(x => x.el === good)) out.push([good, `${ui.EL[good]} 속성을 데려가요`, `이곳에는 ${ui.EL[foe]} 적이 많아요. ${ui.EL[good]} 공격이 더 아파요.`, '편성', party]);
    if (st.boss) out.push(['bolt', '큰 기술을 끊어요', '우두머리가 힘을 모을 때 기절시키면 멈춰요.', '편성', party]);
    out.push(['recruit', '새 별잡이를 만나요', '든든한 동료가 기다리고 있을지 몰라요.', '모집', () => SL.go('gacha')], ['guard', '줄을 바꿔 봐요', '튼튼한 별잡이는 앞줄에, 약한 별잡이는 뒷줄에 세워요.', '편성', party]);
    return out.slice(0, 3);
  }

  function win(root, p) {
    const st = SL.data.stage[p.stageId], { r, res } = p, mvp = SL.data.hero[r.mvp] || SL.data.hero[SL.state.lobby], next = SL.data.stages[st.idx + 1], ch = SL.data.chapters[st.chapter - 1];
    const conds = [['승리', true], [`쓰러진 동료 ${r.downed}명`, r.stars >= 2], [`${Math.floor(r.time / 60)}:${String(Math.floor(r.time % 60)).padStart(2, '0')} 만에 완료`, r.stars >= 3]];
    const stars = conds.map(([t, ok], i) => h('div', { class: 'rs-star' + (ok ? '' : ' is-off'), title: ['승리', '한 명 이하로 쓰러짐', '모두 무사히 90초 안에'][i] }, h('span', null, ui.icon(ok ? 'star' : 'star_empty', i === 1 ? 58 : 46)), h('em', null, ['승리', '쓰러짐 1명 이하', '무사히 90초 안'][i])));
    const crew = (p.before || []).map(o => {
      const now = SL.core.hero(o.id) || o, up = (res.levelUps || []).find(u => u.id === o.id), need = SL.data.exp.need, max = o.lv >= SL.data.exp.maxLv;
      const to = up ? up.to : o.lv, g = ui.gauge('exp', max ? 1 : o.exp / need(o.lv), { size: 's' }), lv = h('b', null, 'Lv.' + o.lv);
      const el = h('div', { class: 'rs-mem' }, h('span', { class: 'rs-mem__f' }, ui.face(o.id, { size: 44 }), o.id === r.mvp && h('i', null, ui.icon('crown', 20))), lv, g, h('span', { class: 'rs-mem__x' }, max ? '최고' : '+' + SL.num(res.expGained)));
      at(1500, () => {
        const end = max || to >= SL.data.exp.maxLv ? 1 : SL.clamp((o.exp + res.expGained - sum(o.lv, to)) / need(to), 0, 1);
        if (!up) return g.set(end);
        g.set(1); at(260, () => { g.set(0); lv.textContent = 'Lv.' + to; el.classList.add('is-up'); el.append(h('span', { class: 'rs-mem__up' }, '레벨 업')); SL.sfx.play('levelup'); at(120, () => g.set(end)); });
      });
      return el;
    });
    function sum(a, b) { let n = 0; for (let i = a; i < b; i++) n += SL.data.exp.need(i); return n; }
    const chips = res.rewards.slice().sort((a, b) => !!b.first - !!a.first).map((x, i) => { const c = ui.rewardChip(x, { size: 's' }); c.style.setProperty('--d', 900 + i * 60 + 'ms'); if (x.first) c.append(h('span', { class: 'rs-first' }, '첫 보상')); return c; });
    const art = adv.stand(SL.asset.char(mvp.id, 'full'), 520, 380); art.classList.add('rs-art');
    const story = st.boss && res.firstClear;
    root.append(
      h('div', { class: `rs-hero k-r-${mvp.rarity}` }, h('div', { class: 'fx-rays fx-rays--ssr rs-rays' }), h('div', { class: 'fx-slide-l' }, art),
        h('div', { class: 'rs-mvp' }, h('span', { class: 'k-micro' }, 'MVP'), ui.plate(mvp.name, 'rarity'))),
      h('div', { class: 'rs-main' },
        h('div', { class: 'rs-head' }, h('div', { class: 'rs-title fx-stamp' }, adv.letter(story ? '섬 해방' : '승리', 'gold')), h('div', { class: 'rs-stars' }, stars)),
        h('div', { class: 'k-panel rs-panel' },
          h('div', { class: 'rs-line' }, h('span', { class: 'k-micro' }, 'STAGE ' + st.id), h('b', { class: 'k-ell' }, story ? ch.clear : st.name), h('span', { class: 'rs-line__r' }, res.captainLvUp && h('span', { class: 'k-tag k-tag--gold' }, `선장 Lv.${res.captainLvUp.to}`), !story && h('span', { class: 'k-sub' }, conds[1][0] + ' · ' + conds[2][0]))),
          h('div', { class: 'rs-crew' }, crew), h('div', { class: 'k-divider' }, h('i')), h('div', { class: 'k-scroll--x rs-drops' }, chips)),
        h('div', { class: 'rs-foot' }, ui.btn('나가기', { kind: 'ghost', sfx: 'cancel', onClick: () => adv.toWorld() }), ui.btn('다시 하기', { kind: 'sky', cost: { k: 'ap', n: st.ap }, onClick: () => adv.depart(st.id, { replace: true }) }),
          next && ui.btn('다음 스테이지', { kind: 'primary', icon: 'anchor', sfx: 'confirm', onClick: () => adv.toWorld(next.id) }))));
    SL.sfx.play('win');
    stars.forEach((el, i) => at(420 + i * 300, () => { el.classList.add('is-in'); if (conds[i][1]) { SL.sfx.play('star'); SL.fx.burst(el.firstChild, { count: 10, spread: 46, size: 13, shape: 'star', colors: ['#ffb81f', '#ffe272', '#fff'] }); } }));
    if (res.captainLvUp) at(2300, () => ui.rewards(res.captainLvUp.rewards, { title: `선장 레벨 ${res.captainLvUp.to} 달성` }));
  }

  function lose(root, p) {
    const st = SL.data.stage[p.stageId], { r, res } = p, who = SL.data.hero[r.mvp] || SL.data.hero[SL.state.lobby];
    const art = adv.stand(SL.asset.char(who.id, 'full'), 520, 380); art.classList.add('rs-art');
    root.append(
      h('div', { class: `rs-hero k-r-${who.rarity}` }, h('div', { class: 'fx-slide-l' }, art), h('div', { class: 'rs-say' }, h('b', null, who.name), '괜찮아요. 등불은 아직 켜져 있어요.')),
      h('div', { class: 'rs-main' },
        h('div', { class: 'rs-head' }, h('div', { class: 'rs-title fx-stamp' }, adv.letter('패배', 'blue')), h('div', { class: 'rs-lost' }, h('span', { class: 'k-micro' }, 'STAGE ' + st.id), h('b', null, st.name), res.apRefund > 0 && h('span', { class: 'rs-refund' }, ui.icon('ap', 20), `행동력 ${res.apRefund} 돌려받음`))),
        h('div', { class: 'k-panel rs-panel rs-tips' }, h('div', { class: 'wd-lab' }, h('i', { class: 'k-diamond' }), '이렇게 해 보세요'),
          tips(p).map(([ic, t, d, b, fn], i) => h('div', { class: 'k-item k-up', style: { '--d': 200 + i * 80 + 'ms' } }, ui.icon(ic, 32), h('div', { class: 'k-grow' }, h('b', null, t), h('span', { class: 'k-sub' }, d)), ui.btn(b, { kind: i ? 'ghost' : 'sky', size: 'sm', onClick: fn })))),
        h('div', { class: 'rs-foot' }, ui.btn('나가기', { kind: 'ghost', sfx: 'cancel', onClick: () => adv.toWorld(st.id) }), ui.btn('다시 하기', { kind: 'primary', cost: { k: 'ap', n: st.ap }, sfx: 'confirm', onClick: () => adv.depart(st.id, { replace: true }) }))));
    SL.sfx.play('lose');
  }

  SL.screen('result', {
    enter(root, p) {
      if (!p.r || !p.res) { SL.go('world', {}, { replace: true }); return; }
      const st = SL.data.stage[p.stageId]; root.classList.add('rs'); if (!p.r.win) root.classList.add('is-lose');
      root.append(ui.bg(st.bg), h('div', { class: 'rs-veil' }));
      (p.r.win ? win : lose)(root, p);
    },
    leave() { timers.forEach(clearTimeout); timers = []; },
    back() { adv.toWorld(SL.params.stageId); return true; }
  });
})();
