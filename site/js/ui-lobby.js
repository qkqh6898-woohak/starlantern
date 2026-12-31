/* ui-lobby.js — home screen + settings popup. (owner: B)
 * SL.screen 'lobby'
 * SL.VERSION               version label
 * SL.meta.rep()            id of the heroine shown at home: the one the player chose, else the highest rarity (then power) owned
 * SL.meta.setRep(id)       choose her ({ok, reason})
 * SL.meta.settings()       opens the settings popup
 * SL.ui.motes(n)           floating light motes layer (decoration) */
(function () {
  'use strict';
  const { h, ui } = SL, C = SL.core, D = SL.data;
  SL.VERSION = '0.1.2';
  /* newest build on GitHub: the asset name must stay starlantern.zip so this address keeps pointing at the latest release */
  SL.RELEASE_URL = 'https://github.com/qkqh6898-woohak/starlantern/releases/latest/download/starlantern.zip';
  SL.APK_URL = 'https://github.com/qkqh6898-woohak/starlantern/releases/latest/download/starlantern.apk';
  const RANK = { SSR: 3, SR: 2, R: 1 };

  ui.motes = n => h('div', { class: 'mt-motes', 'aria-hidden': 'true' }, Array.from({ length: n }, (_, i) => {
    const s = 5 + (i * 7) % 9;
    return h('i', { style: { left: (i * 37 + 9) % 100 + '%', top: (i * 53 + 14) % 92 + '%', width: s + 'px', height: s + 'px', '--d': -(i * 0.7) + 's', '--dur': 3 + (i % 4) + 's' } });
  }));

  const meta = SL.meta = SL.meta || {};
  meta.rep = () => {
    const own = C.owned(), cur = SL.state.lobby;
    if (SL.state.settings.lobbyPicked && C.hero(cur)) return cur;
    const best = own.map(x => ({ id: x.id, r: RANK[D.hero[x.id].rarity], p: C.stats(x.id).power })).sort((a, b) => b.r - a.r || (b.id === cur) - (a.id === cur) || b.p - a.p)[0];
    return best ? best.id : cur;
  };
  meta.setRep = id => { const r = C.setLobby(id); if (r.ok) C.setSetting('lobbyPicked', true); return r; };

  /* ---- settings ---- */
  meta.settings = () => {
    const row = (icon, title, sub, ctl) => h('div', { class: 'st-row' }, ui.icon(icon, 28), h('div', { class: 'k-grow' }, h('div', { class: 'k-h' }, title), sub && h('div', { class: 'k-sub' }, sub)), ctl);
    const input = h('input', { class: 'st-input', type: 'text', maxlength: 8, value: C.captain().name, 'aria-label': '선장 이름', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'done' });
    const saveName = () => {
      if (input.value.trim() === C.captain().name) return ui.toast('지금 쓰는 이름이에요');
      const r = C.setName(input.value); input.blur(); input.value = C.captain().name; ui.toast(r.ok ? '이름을 바꿨어요' : r.reason);
    };
    input.addEventListener('keydown', e => { if (e.isComposing) return; e.stopPropagation(); if (e.key === 'Enter') saveName(); if (e.key === 'Escape') input.blur(); });
    const dl = (label, url, kind, name) => h('a', { class: 'k-btn k-btn--' + kind + ' k-btn--sm st-dl', href: url, target: '_blank', rel: 'noopener', 'data-sfx': 'confirm', 'aria-label': name + ' 받기 (새 창)' }, h('span', { class: 'k-btn__txt' }, label));
    ui.modal({
      title: '설정', body: [
        row('crown', '선장 이름', '8자까지', h('div', { class: 'k-row' }, input, ui.btn('변경', { kind: 'sky', size: 'sm', onClick: saveName }))),
        row('sound', '효과음', null, ui.toggle(SL.sfx.isOn(), v => { SL.sfx.setOn(v); if (v) SL.sfx.play('confirm'); }, '효과음')),
        row('play', '배경 음악', null, ui.toggle(SL.sfx.musicOn(), v => { SL.sfx.setMusic(v); if (v) SL.sfx.bgm('lobby'); }, '배경 음악')),
        row('chest', '최신 버전 받기', 'GitHub 릴리즈', h('div', { class: 'k-row' }, dl('APK', SL.APK_URL, 'sky', '안드로이드 앱(apk)'), dl('ZIP', SL.RELEASE_URL, 'ghost', '게임 묶음(zip)'))),
        h('div', { class: 'st-foot' }, h('span', { class: 'k-sub k-num' }, '별등 항해단 v' + SL.VERSION), ui.btn('기록 지우기', { kind: 'danger', size: 'sm', onClick: reset }))
      ]
    });
  };
  const reset = async () => {
    if (!await ui.confirm('모든 별잡이와 항해 기록이 사라져요.\n지우면 되돌릴 수 없어요.', '모두 지우기', { title: '기록 지우기', danger: true })) return;
    C.reset(); SL.go('title');
  };

  /* ---- lobby ---- */
  const small = (icon, label, to) => { const el = h('button', { class: 'lb-sm', 'data-go': to, onClick: () => SL.go(to) }, h('span', { class: 'lb-sm__ic' }, ui.icon(icon, 44)), h('b', null, label)); return el; };
  let talkT = 0, enterT = 0;

  SL.screen('lobby', {
    enter(root) {
      const id = meta.rep(), d = D.hero[id];
      const bg = ui.bg('lobby'); bg.classList.add('lb-bg', 'fx-drift');
      const top = ui.topbar({ currencies: ['ap', 'gold', 'gem'] });
      top.append(ui.icobtn('settings', { label: '설정', class: 'lb-set', sfx: 'open', onClick: meta.settings }));

      // captain
      const cap = h('button', { class: 'lb-cap', 'aria-label': '선장 정보', 'data-sfx': 'open', onClick: meta.settings });
      // character
      const bubble = h('div', { class: 'lb-bubble', hidden: true }, h('span', null, d.line));
      const pic = h('img', { class: 'fx-breathe', src: SL.asset.char(id, 'full'), alt: d.name });
      const talk = quiet => {
        clearTimeout(talkT); bubble.hidden = false; if (!quiet) { SL.fx.play(bubble, 'fx-pop'); SL.fx.play(wrap, 'lb-hop'); SL.fx.burst(face, { count: 7, spread: 46, size: 13, shape: 'star' }); }
        else SL.fx.play(bubble, 'fx-pop');
        talkT = setTimeout(() => { bubble.hidden = true; }, 6000);
      };
      const face = h('i', { class: 'lb-face' });
      const wrap = h('div', { class: 'lb-fig' }, h('i', { class: 'lb-shadow' }), pic, face);
      const hero = h('div', { class: 'lb-hero k-r-' + d.rarity }, h('i', { class: 'lb-halo' }), wrap, h('button', { class: 'lb-tap', 'aria-label': d.name + '에게 말 걸기', onClick: () => talk() }));
      const plate = h('button', { class: 'lb-name k-r-' + d.rarity, 'aria-label': d.name + ' 정보', onClick: () => SL.go('hero', { id }) },
        h('div', { class: 'k-row', style: { gap: '6px' } }, ui.rarityTag(d.rarity), h('span', { class: 'lb-name__t k-onart' }, d.title)),
        h('div', { class: 'k-row', style: { gap: '8px' } }, ui.plate(d.name, 'rarity'), ui.elBadge(d.el, { size: 26 }), ui.roleBadge(d.role, { size: 25 })));

      // menu
      const adv = h('button', { class: 'lb-adv', 'data-sfx': 'confirm', onClick: () => SL.go('world') });
      const rec = h('button', { class: 'lb-rec', onClick: () => SL.go('gacha') });
      const crew = small('crew', '대원', 'crew'), party = small('party', '편성', 'party'), quest = small('quest', '임무', 'quest');
      const strip = h('div', { class: 'lb-strip k-panel' });

      const upd = () => {
        const c = C.captain(), g = C.gachaInfo(), nx = C.stage(C.nextStage()), ch = D.chapters[nx.def.chapter - 1], all = nx.cleared;
        cap.replaceChildren(h('span', { class: 'lb-cap__lv' }, h('small', null, 'LV'), h('b', null, c.lv)),
          h('span', { class: 'lb-cap__in' }, h('span', { class: 'lb-cap__n k-ell' }, c.name), ui.gauge('exp', c.max ? 1 : c.exp / c.need, { size: 's' }), h('span', { class: 'lb-cap__x k-num' }, c.max ? '최고 레벨' : `${SL.num(c.exp)} / ${SL.num(c.need)}`)));
        adv.replaceChildren(h('span', { class: 'lb-adv__pic', style: { backgroundImage: `url("${SL.asset.bg('world')}")` } }), h('span', { class: 'lb-adv__tint' }),
          h('span', { class: 'lb-adv__ic fx-float' }, ui.icon('adventure', 92)),
          h('span', { class: 'lb-adv__tx' }, h('span', { class: 'lb-mic' }, 'ADVENTURE'), h('b', null, '모험')),
          h('span', { class: 'lb-adv__bar' }, h('span', { class: 'k-ell' }, `${ch.id}장 ${ch.name}`), h('span', { class: 'lb-adv__st' }, ui.icon('star', 16), `${C.starTotal(ch.id)}/${ch.stages.length * 3}`)));
        rec.replaceChildren(h('span', { class: 'lb-adv__pic', style: { backgroundImage: `url("${SL.asset.bg('gacha')}")` } }), h('span', { class: 'lb-rec__tint' }),
          h('span', { class: 'lb-rec__ic' }, ui.icon('recruit', 58)), h('span', { class: 'lb-rec__tx' }, h('b', null, '모집'),
            h('span', null, g.freeTen ? '무료 10회 모집' : g.cost1.k === 'ticket' ? `모집권 ${SL.num(C.count('ticket'))}장` : '별등을 밝혀요')),
          g.freeTen ? h('span', { class: 'lb-free' }, '무료') : ui.badge(g.cost10.k === 'ticket') || '');
        const dot = (el, v) => { const o = el.querySelector('.k-badge'); if (o) o.remove(); const b = ui.badge(v); if (b) el.append(b); };
        dot(quest, C.claimable()); dot(crew, C.owned().some(x => C.canStarUp(x.id).ok)); dot(party, SL.state.party.filter(Boolean).length < Math.min(5, C.owned().length));
        const left = g.pityMax - g.pity;
        strip.replaceChildren(
          h('button', { class: 'lb-ev', onClick: () => SL.go('gacha') }, ui.icon('lantern', 28), h('span', { class: 'k-col k-grow', style: { gap: '5px' } }, h('span', { class: 'lb-ev__l' }, h('span', null, 'SSR 확정까지'), h('b', { class: 'k-num' }, left + '회')), ui.gauge('gold', g.pity / g.pityMax, { size: 's' }))),
          h('button', { class: 'lb-ev', onClick: () => SL.go('world', { stage: nx.def.id }) }, ui.icon('anchor', 28), h('span', { class: 'k-col k-grow', style: { gap: '2px' } }, h('span', { class: 'lb-ev__l' }, h('span', null, all ? '다시 하기' : '이어서 하기'), h('b', { class: 'k-num' }, nx.def.id)), h('span', { class: 'lb-ev__s k-ell' }, nx.def.name))));
      };
      upd();
      root.classList.add('lb');
      root.append(bg, ui.motes(12), hero, cap, bubble, plate, strip,
        h('nav', { class: 'lb-menu fx-stagger', style: { '--step': '50ms' } }, adv, rec, h('div', { class: 'lb-row' }, crew, party, quest)), top);
      [adv, rec, root.querySelector('.lb-row')].forEach(e => e.classList.add('fx-slide-r'));
      SL.live(cap, 'change', upd);
      clearTimeout(enterT); enterT = setTimeout(() => { if (SL.root === root) talk(true); }, 700);
    },
    leave() { clearTimeout(talkT); clearTimeout(enterT); }
  });
})();
