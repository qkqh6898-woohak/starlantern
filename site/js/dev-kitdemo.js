/* dev-kitdemo.js — developer only. Screen 'kitdemo' (open #kitdemo or #screen=kitdemo&page=cards). Pages: base cards data popup.
 * Loaded by main.js only for that hash. Installs a tiny fixture when data.js / core.js are missing. */
(function () {
  'use strict';
  const { h, ui } = SL;
  if (!SL.data) SL.data = { heroes: {
    aria: { id: 'aria', name: '아리아', title: '새벽의 조타수', rarity: 'SSR', el: 'light', role: 'striker' }, noct: { id: 'noct', name: '녹티아', title: '밤안개의 마녀', rarity: 'SSR', el: 'dark', role: 'mage' },
    flare: { id: 'flare', name: '플레아', title: '불꽃 포수', rarity: 'SR', el: 'fire', role: 'ranger' }, tori: { id: 'tori', name: '토리', title: '돛대 파수꾼', rarity: 'R', el: 'wind', role: 'striker' } } };
  if (!SL.core) { SL.state = SL.state || { gold: 128400, gem: 3000, ticket: 10 }; SL.core = { fixture: true, hero: () => null, ap: () => ({ cur: 86, max: 120, nextInSec: 100 }) }; }
  const sec = (t, ...k) => h('div', { class: 'k-panel k-col', style: { gap: 0 } }, h('div', { class: 'k-panel__head' }, t), h('div', { class: 'k-panel__body k-col', style: { gap: '10px' } }, k));
  const row = (...k) => h('div', { class: 'k-row k-wrap', style: { gap: '10px' } }, k);
  const page = (...cols) => h('div', { class: 'k-page', style: { paddingTop: '98px' } }, cols);
  const col = (w, ...k) => h('div', { class: 'k-col k-scroll', style: { flex: w, gap: '10px', padding: '10px 4px 14px', margin: '-10px -4px -12px' } }, k.map(x => { x.style.flexShrink = 0; return x; }));
  const LIST = [{ k: 'gold', n: 12000 }, { k: 'gem', n: 150 }, { k: 'exp_s', n: 8 }, { k: 'exp_m', n: 4 }, { k: 'exp_l', n: 1 }, { k: 'ticket', n: 1 }, { k: 'ap', n: 60 }, { k: 'shard', id: 'noct', n: 40 }, { k: 'hero', id: 'aria', n: 1 }];
  const P = {
    base: () => page(
      col('1.35 1 0', sec('단추', row(ui.btn('출항', { kind: 'primary', icon: 'adventure' }), ui.btn('편성', { kind: 'sky', icon: 'party', badge: 3 }), ui.btn('취소'), ui.btn('초기화', { kind: 'danger' })),
        row(ui.btn('10회 모집', { kind: 'primary', size: 'lg', cost: { k: 'gem', n: 1500 }, badge: true }), ui.btn('모집 불가', { kind: 'primary', disabled: true, icon: 'lock' }), ui.btn('누름', { kind: 'sky', class: 'is-down' })),
        row(ui.btn('받기', { kind: 'primary', size: 'sm' }), ui.btn('소탕', { kind: 'sky', size: 'sm', icon: 'sweep' }), ui.btn('자세히', { size: 'sm' }), ui.icobtn('settings', { label: '설정' }), ui.icobtn('quest', { badge: 2, label: '임무' }), ui.icobtn('sound', { round: true, label: '소리' })))),
      col('1 1 0', sec('고르기', ui.tabs([{ id: 1, label: '성장' }, { id: 2, label: '기술', badge: true }, { id: 3, label: '이야기' }], 1),
        row(ui.tabs([{ id: 1, label: '오늘' }, { id: 2, label: '업적', badge: 1 }], 1, null, { kind: 'seg' }), ui.toggle(true), ui.toggle(false)),
        ui.tabs([{ id: 0, label: '전체' }, { id: 1, label: '불꽃', icon: 'fire' }, { id: 2, label: '물결', icon: 'water' }, { id: 3, label: '바람', icon: 'wind' }], 0, null, { kind: 'chips' }),
        ui.stepper(3, { min: 1, max: 10 }))),
      h('div', { style: { width: '104px' } }, ui.tabs([{ id: 1, label: '1장', icon: 'anchor' }, { id: 2, label: '2장', icon: 'anchor', badge: true }, { id: 3, label: '3장', icon: 'lock' }], 1, null, { kind: 'v' }))),
    cards: () => page(h('div', { class: 'k-scroll--x k-grow', style: { alignItems: 'flex-end', paddingBottom: '18px', gap: '14px' } },
      ui.heroCard('aria', { size: 'l', level: 50, stars: 5, title: true, onClick() { } }), ui.heroCard('noct', { size: 'm', level: 32, stars: 3, badge: '출전', onClick() { } }), ui.heroCard('flare', { size: 'm', level: 20, stars: 2, on: true, onClick() { } }), ui.heroCard('tori', { size: 'm', level: 1, stars: 1, badge: true }),
      h('div', { class: 'k-grid', style: { width: '186px', '--min': '88px' } }, ui.heroCard('aria', { size: 's', level: 50, stars: 5 }), ui.heroCard('noct', { size: 's', level: 7, stars: 1, badge: '신규' }), ui.heroCard('flare', { size: 's', level: 20, stars: 2 }), ui.heroCard('tori', { size: 's', level: null, stars: null, dim: true })))),
    data: () => page(
      col('1 1 0', sec('수치', ui.gauge('hp', .72, { label: '체력', text: '8,640 / 12,000', ticks: true, size: 'l', shield: .15 }), ui.gauge('exp', .4, { label: '경험치', text: '40%', ticks: true }), row(h('div', { class: 'k-grow' }, ui.gauge('energy', 1)), h('div', { class: 'k-grow' }, ui.gauge('hp', .2, { size: 's' })), h('div', { class: 'k-grow' }, ui.gauge('foe', .6))),
        h('div', { class: 'k-well' }, h('div', { class: 'k-stat' }, ui.icon('sword', 18), '공격력', h('em', null, '+120'), h('b', null, '1,842')), h('div', { class: 'k-stat' }, ui.icon('heart', 18), '체력', h('b', null, '12,000'))))),
      col('1.1 1 0', sec('이름표', row(ui.rarityTag('R'), ui.rarityTag('SR'), ui.rarityTag('SSR'), ui.rarityTag('SSR', { large: true }), ui.stars(3), ui.stars(4, 5, 'l')),
        row(...Object.keys(ui.EL).map(e => ui.elBadge(e)), ...Object.keys(ui.ROLE).map(e => ui.roleBadge(e)), ui.elBadge('fire', { label: true }), ui.roleBadge('guard', { label: true })),
        row(ui.plate('새벽 항구섬'), ui.plate('SSR 확정', 'gold'), ui.plate('등대지기', 'white')), row(h('span', { class: 'k-tag k-tag--sky' }, '권장'), h('span', { class: 'k-tag k-tag--gold' }, '첫 완료'), h('span', { class: 'k-tag k-tag--coral' }, '우두머리'), h('span', { class: 'k-tag k-tag--mint' }, '완료'), h('span', { class: 'k-tag k-tag--ghost' }, '대기'), h('span', { class: 'k-micro' }, 'Crew No.03')),
        row(ui.face('aria', { size: 56 }), ui.face('noct'), ui.face('flare', { ring: 'el' }), ui.face('tori', { size: 40, dim: true }), ui.face(null)))),
      col('1 1 0', h('div', { class: 'k-item k-item--hot' }, h('div', { class: 'k-grow' }, h('div', { class: 'k-h' }, '모험 3회 완료'), h('div', { class: 'k-sub k-num' }, '3 / 3')), ui.rewardChip({ k: 'gem', n: 50 }, { size: 's' }), ui.btn('받기', { kind: 'primary', size: 'sm' })), h('div', { class: 'k-item' }, h('div', { class: 'k-grow' }, h('div', { class: 'k-h' }, '모집 1회'), h('div', { class: 'k-sub k-num' }, '0 / 1')), ui.btn('이동', { size: 'sm' })), h('div', { class: 'k-item is-dim' }, h('div', { class: 'k-grow k-h' }, '접속하기'), h('span', { class: 'k-tag k-tag--ghost' }, '완료')), ui.divider(), h('div', { class: 'k-panel k-col k-pad' }, ui.empty('아직 만난 별잡이가 없어요')))),
    popup: () => page(col('1 1 0', sec('팝업', row(ui.btn('창 열기', { kind: 'primary', onClick: P.modal }), ui.btn('확인 창', { kind: 'sky', onClick: () => ui.confirm('별조각 1,500개로 10회 모집할까요?', '모집').then(v => ui.toast(v ? '모집을 골랐어요' : '취소했어요')) }), ui.btn('알림', { onClick: () => ui.toast('행동력이 모자라요') }), ui.btn('보상', { kind: 'primary', onClick: () => ui.rewards(LIST) })), row(LIST.map(r => ui.rewardChip(r)))))),
    modal: () => { ui.modal({ title: '1-4 안개 낀 부두', wide: true, body: [h('div', { class: 'k-text' }, '안개 늑대 무리가 부두를 막고 있어요. 바람 속성 별잡이가 유리해요.'), ui.divider(), h('div', { class: 'k-row', style: { gap: '12px' } }, LIST.slice(0, 5).map(r => ui.rewardChip(r)))], buttons: [{ label: '소탕', kind: 'sky' }, { label: '출항', kind: 'primary' }] }); }
  };
  SL.kitdemo = { modal: P.modal, rewards: () => { ui.rewards(LIST); } };
  SL.screen('kitdemo', { enter(root, p) {
    if (SL.core.dev && !SL.kitdemo.rich) { SL.kitdemo.rich = true; SL.core.dev.rich(); }
    const pg = p.page || 'base', host = h('div');
    const show = id => host.replaceChildren(P[id]());
    root.append(ui.bg('lobby', pg !== 'popup'), host, ui.topbar({ title: '부품 모음', micro: 'Kit No.01', back: true }),
      h('div', { style: { position: 'absolute', left: '14px', top: '53px' } }, ui.tabs([['base', '단추'], ['cards', '카드'], ['data', '수치'], ['popup', '팝업']].map(([id, label]) => ({ id, label })), pg, show, { kind: 'seg' }))); show(pg);
  } });
})();
