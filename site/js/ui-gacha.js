/* ui-gacha.js (C) — 'gacha' (recruit) screen and the pull sequence.
 * params: { first:true } = first run: points at the free ten-pull, afterwards the button leads to the lobby. */
(function () {
  'use strict';
  const h = SL.h, ui = SL.ui, adv = SL.adv;
  const RC = { R: '#4aa3e8', SR: '#9a63f5', SSR: '#ffb01f' }, RANK = { R: 0, SR: 1, SSR: 2 };
  let show = null; // running pull: { alive, skip, wake }

  const LANTERN = `<svg viewBox="0 0 200 260" width="200" height="260"><defs><linearGradient id="gcG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b4"/><stop offset=".45" stop-color="#ffc64a"/><stop offset="1" stop-color="#e8850f"/></linearGradient><radialGradient id="gcL" cx=".5" cy=".5" r=".55"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="var(--gl)" stop-opacity=".75"/><stop offset="1" stop-color="var(--gl)" stop-opacity=".32"/></radialGradient></defs>
<path d="M100 8a22 22 0 1 1-.1 0M100 17a13 13 0 1 0 .1 0" fill="url(#gcG)" stroke="#a3590a" stroke-width="3" fill-rule="evenodd"/><path d="M62 74 78 50h44l16 24Z" fill="url(#gcG)" stroke="#a3590a" stroke-width="3" stroke-linejoin="round"/>
<path d="M52 74h96l16 50-16 78H52l-16-78Z" fill="#f4fbff" opacity=".5"/><path d="M52 74h96l16 50-16 78H52l-16-78Z" fill="url(#gcL)" stroke="url(#gcG)" stroke-width="8" stroke-linejoin="round"/>
<path d="M82 76 74 124l8 76M118 76l8 48-8 76" fill="none" stroke="url(#gcG)" stroke-width="4"/><path d="m100 92 11.500 30.500L143 134l-31.500 11.500L100 176l-11.500-30.500L57 134l31.500-11.500Z" fill="#fff" stroke="var(--gl)" stroke-width="4" stroke-linejoin="round"/>
<path d="M44 68h112a6 6 0 0 1 6 6v4a6 6 0 0 1-6 6H44a6 6 0 0 1-6-6v-4a6 6 0 0 1 6-6ZM46 194h108a7 7 0 0 1 7 7v7a7 7 0 0 1-7 7H46a7 7 0 0 1-7-7v-7a7 7 0 0 1 7-7Z" fill="url(#gcG)" stroke="#a3590a" stroke-width="3"/><path d="M78 215h44l-10 20H88ZM100 235v16" fill="url(#gcG)" stroke="#a3590a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path d="M56 76l-9 47 9 60" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/></svg>`;

  /* ---- rates ---- */
  function rates() {
    const g = SL.core.gachaInfo(), pct = v => +(v * 100).toFixed(2) + '%';
    ui.modal({
      title: '모집 확률', wide: true, body: [
        h('p', { class: 'k-sub gc-rule' }, `${g.pityMax}회 안에 SSR이 꼭 나와요. 10회 모집에는 SR 이상이 적어도 한 명 들어 있어요. 이미 만난 별잡이는 인연 조각으로 바뀌어요.`),
        ...['SSR', 'SR', 'R'].map(r => { const l = SL.data.heroes.filter(x => x.rarity === r); return h('div', { class: 'gc-rate k-r-' + r }, h('div', { class: 'gc-rate__h' }, ui.rarityTag(r, { large: true }), h('b', null, pct(g.rates[r])), h('span', { class: 'k-sub' }, `한 명당 ${pct(g.rates[r] / l.length)} · 중복 시 조각 ${SL.data.gacha.dup[r]}개`)), h('div', { class: 'gc-rate__l' }, l.map(x => h('span', null, ui.face(x.id, { size: 44 }), h('em', null, x.name))))); })]
    });
  }

  /* ---- pull sequence ---- */
  const beat = (s, ms) => new Promise(r => { if (!s.alive || s.skip) return r(); const t = setTimeout(go, ms); function go() { clearTimeout(t); s.wake = null; r(); } s.wake = go; });
  const tap = s => new Promise(r => { if (!s.alive) return r(); s.wake = () => { s.wake = null; r(); }; });

  async function play(root, results, first, again) {
    const s = show = { alive: true, skip: false, wake: null }, best = results.reduce((a, x) => RANK[x.rarity] > RANK[a] ? x.rarity : a, 'R'), one = results.length === 1;
    const layer = h('div', { class: 'gc-show k-r-' + best }), skipB = ui.btn('건너뛰기', { kind: 'ghost', size: 'sm', icon: 'speed', class: 'gc-skip', onClick: e => { e.stopPropagation(); s.skip = true; if (s.wake) s.wake(); } });
    s.end = () => { s.alive = false; if (s.wake) s.wake(); layer.remove(); if (show === s) show = null; };
    const stage = h('div', { class: 'gc-stage' });
    layer.append(ui.bg('gacha'), h('div', { class: 'gc-show__veil' }), stage, skipB); layer.addEventListener('click', () => { if (s.wake && !s.locked) s.wake(); });
    root.append(layer); SL.sfx.play('pull');
    SL.preload(results.flatMap(x => [SL.asset.char(x.id, 'card'), x.rarity !== 'R' && SL.asset.char(x.id, 'full')]));

    // 1. the lantern gathers light: white-blue first, then the colour of the best result
    const lan = h('div', { class: 'gc-lan', html: LANTERN }), motes = h('div', { class: 'gc-motes' }, Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, d = SL.rand(190, 420); return h('i', { style: { '--x': Math.cos(a) * d + 'px', '--y': Math.sin(a) * d * .6 + 'px', '--d': SL.rand(0, 1.1) + 's' } }); }));
    stage.append(h('div', { class: 'gc-halo' }), h('div', { class: 'fx-rays gc-rays fx-rays--' + best.toLowerCase() }), motes, lan, h('div', { class: 'gc-hint k-onart' }, '별등에 빛이 모여요'));
    await beat(s, 950); if (!s.alive) return;
    stage.classList.add('is-hot'); if (best !== 'R') SL.sfx.play('skill');
    await beat(s, best === 'SSR' ? 1150 : 700); if (!s.alive) return;
    stage.classList.add('is-burst'); layer.append(h('div', { class: 'fx-flash-screen', onAnimationend: e => e.target.remove() })); SL.sfx.play('reveal_' + best.toLowerCase());
    if (!s.skip) SL.fx.burst(lan, { count: 30, spread: 260, size: 26, colors: [RC[best], '#fff', '#ffe272'], layer: stage });
    await beat(s, best === 'SSR' ? 420 : 260); if (!s.alive) return;

    // 2. cards turn over one by one
    const cells = results.map((x, i) => {
      const card = ui.heroCard(x.id, { size: one ? 'l' : 's', level: null, stars: null });
      const note = x.isNew ? h('span', { class: 'gc-new' }, 'NEW') : h('span', { class: 'gc-sh' }, ui.icon('shard', 16), `조각 +${x.shards}`);
      return h('div', { class: `gc-cell k-r-${x.rarity}`, style: { '--i': i } }, h('div', { class: 'gc-flip' }, h('div', { class: 'gc-back' }, h('i')), h('div', { class: 'gc-front' }, card)), note);
    });
    const grid = h('div', { class: 'gc-grid' + (one ? ' is-one' : '') }, cells);
    stage.classList.remove('is-hot'); stage.replaceChildren(h('div', { class: 'fx-rays gc-rays is-soft fx-rays--' + best.toLowerCase() }), grid);
    await beat(s, 420);
    for (let i = 0; i < cells.length; i++) {
      if (!s.alive) return; const x = results[i];
      if (x.rarity === 'SSR' && !s.skip) { cells[i].classList.add('is-omen'); await beat(s, 420); if (!s.alive) return; }
      cells[i].classList.add('is-open'); if (!s.skip) { SL.sfx.play('reveal_' + x.rarity.toLowerCase()); if (x.rarity !== 'R') SL.fx.burst(cells[i], { count: x.rarity === 'SSR' ? 22 : 12, spread: 80, colors: [RC[x.rarity], '#fff', '#ffe272'], layer }); }
      await beat(s, x.rarity === 'SSR' ? 560 : 170);
    }
    await beat(s, 450); if (!s.alive) return;

    // 3. a full-screen meeting for every SSR and each new SR
    const stars = results.filter((x, i) => x.rarity === 'SSR' || x.rarity === 'SR' && x.isNew);
    s.skip = false;
    for (let i = 0; i < stars.length; i++) {
      if (s.skip || !s.alive) break;
      const el = meet(stars[i], stars.length > 1 ? `${i + 1}/${stars.length}` : ''); layer.append(el);
      layer.append(h('div', { class: 'fx-flash-screen', onAnimationend: e => e.target.remove() })); SL.sfx.play('reveal_' + stars[i].rarity.toLowerCase());
      s.locked = true; const lk = setTimeout(() => { s.locked = false; }, 450); await tap(s); clearTimeout(lk); s.locked = false;
      if (!s.alive) return; el.classList.add('is-out'); setTimeout(() => el.remove(), 180);
    }
    if (!s.alive) return;

    // 4. summary
    skipB.remove(); layer.classList.add('is-sum');
    const info = SL.core.gachaInfo(), n = results.length, cost = n === 1 ? info.cost1 : info.cost10;
    layer.append(h('div', { class: 'gc-sumt' }, ui.plate('모집 결과', 'gold')),
      h('div', { class: 'gc-sumb' }, first
        ? ui.btn('루미나호로 가기', { kind: 'primary', size: 'lg', icon: 'anchor', sfx: 'confirm', onClick: () => SL.go('lobby') })
        : [ui.btn('확인', { kind: 'ghost', sfx: 'close', onClick: () => { s.end(); again(); } }), ui.btn(n === 1 ? '1회 더' : '10회 더', { kind: 'primary', cost: cost.k === 'free' ? null : cost, onClick: () => { again(n, s.end); } })]));
    again();
  }

  function meet(x, count) {
    const d = SL.data.hero[x.id], art = adv.stand(SL.asset.char(d.id, 'full'), 366, 360);
    return h('div', { class: `gc-meet k-r-${d.rarity} k-el-${d.el}` },
      h('div', { class: 'gc-meet__bg' }), h('div', { class: 'fx-rays gc-meet__rays fx-rays--' + d.rarity.toLowerCase() }), h('div', { class: 'gc-meet__slab' }),
      h('span', { class: 'gc-meet__en' }, d.en), h('div', { class: 'gc-meet__art' }, h('div', { class: 'fx-float', style: { '--amp': '5px' } }, art)),
      h('div', { class: 'gc-meet__txt' },
        h('div', { class: 'k-row' }, ui.rarityTag(d.rarity, { large: true }), h('span', { class: 'k-micro' }, `CREW NO.${String(d.no).padStart(2, '0')}`)),
        h('span', { class: 'gc-meet__title' }, d.title), h('div', { class: 'gc-meet__name' }, adv.letter(d.name, d.rarity === 'SSR' ? 'gold' : 'violet')),
        h('div', { class: 'k-row gc-meet__tags' }, ui.elBadge(d.el, { size: 28, label: true }), ui.roleBadge(d.role, { size: 28, label: true })),
        h('p', { class: 'gc-meet__line' }, d.line)),
      x.isNew ? h('span', { class: 'gc-stamp fx-stamp' }, 'NEW') : h('span', { class: 'gc-dup fx-stamp' }, ui.icon('shard', 28), `인연 조각 +${x.shards}`),
      h('span', { class: 'gc-meet__hint' }, count && h('b', null, count), '화면을 눌러 주세요'));
  }

  /* ---- screen ---- */
  SL.screen('gacha', {
    enter(root, p) {
      SL.sfx.bgm('lobby'); root.classList.add('gc');
      const D = SL.data.gacha, trio = SL.data.heroes.filter(x => x.rarity === 'SSR'), order = [trio[1], trio[0], trio[2]].filter(Boolean);
      const panel = h('div', { class: 'k-panel gc-panel' });
      const feat = h('div', { class: 'gc-feat' }, h('div', { class: 'fx-rays fx-rays--ssr gc-feat__rays' }), order.map((d, i) => {
        const mid = i === 1, art = adv.stand(SL.asset.char(d.id, 'full'), mid ? 440 : 392, mid ? 330 : 270);
        return h('div', { class: ['gc-girl', mid && 'is-mid', 'k-r-SSR k-el-' + d.el].filter(Boolean).join(' ') }, h('div', { class: 'gc-girl__a fx-float', style: { '--amp': '4px', '--d': -i + 's' } }, art), h('div', { class: 'gc-girl__n' }, h('span', { class: 'gc-girl__t' }, d.title), h('span', { class: 'k-plate k-plate--rarity' }, h('span', null, d.name)), ui.elBadge(d.el, { size: 24 })));
      }));
      const draw = () => {
        const g = SL.core.gachaInfo(), left = g.pityMax - g.pity, sub = c => c.k === 'free' ? { sub: '무료' } : { cost: c };
        const ten = ui.btn('10회 모집', { kind: 'primary', size: 'lg', block: true, sfx: 'confirm', ...sub(g.cost10), onClick: () => pull(10) });
        panel.replaceChildren(
          h('div', { class: 'gc-panel__h' }, h('span', { class: 'k-micro' }, 'STAR LANTERN'), h('b', null, D.name), h('p', null, D.desc)),
          h('div', { class: 'k-well gc-pity' }, h('div', null, h('span', null, 'SSR 확정까지'), h('b', null, `${left}회`)), ui.gauge('gold', g.pity / g.pityMax, { ticks: true })),
          h('div', { class: 'gc-btns' }, ui.btn('1회 모집', { kind: 'sky', size: 'lg', block: true, sfx: 'confirm', disabled: !!p.first && g.freeTen, ...sub(g.cost1), onClick: () => pull(1) }), h('div', { class: 'gc-ten' }, ten, h('span', { class: 'gc-ten__tag' }, g.freeTen ? 'SSR 1명 확정' : 'SR 이상 1명 확정'))),
          h('div', { class: 'gc-panel__f' }, h('button', { class: 'gc-info', onClick: rates }, ui.icon('info', 20), '확률 보기'), g.freeTen && h('div', { class: 'gc-guide' }, h('i'), '첫 10회는 무료예요!')));
      };
      const short = () => ui.modal({ title: '별조각이 모자라요', body: '모험을 완료하거나 임무 보상을 받으면\n별조각을 모을 수 있어요.', buttons: [{ label: '닫기', kind: 'ghost', sfx: 'close' }, { label: '모험 가기', kind: 'primary', icon: 'adventure', onClick: () => { SL.go('world'); } }] });
      let busy = false;
      const pull = async (n, before) => {
        if (busy) return; const g = SL.core.gachaInfo(), c = n === 1 ? g.cost1 : g.cost10;
        if (c.k !== 'free' && SL.core.count(c.k) < c.n) return short();
        busy = true;
        if (c.k === 'gem' && !await ui.confirm(`별조각 ${SL.num(c.n)}개로 ${n}회 모집할까요?`, '모집', { title: '모집' })) { busy = false; return; }
        busy = false; if (!root.isConnected) return;
        const r = SL.core.pull(n); if (!r.ok) return ui.toast(r.reason);
        if (before) before(); play(root, r.results, p.first, (m, end) => m ? pull(m, end) : draw());
      };
      draw(); SL.live(root, 'change', () => { if (!show) draw(); });
      root.append(ui.bg('gacha'), h('div', { class: 'gc-veil' }), feat, panel, ui.topbar({ title: '모집', micro: 'RECRUIT', back: p.first ? null : true, currencies: ['ticket', 'gem'] }));
    },
    leave() { if (show) show.end(); },
    back() { if (show) { if (show.wake && !show.locked) show.wake(); else if (SL.$('.gc-show.is-sum')) { if (SL.params.first) SL.go('lobby'); else show.end(); } return true; } if (SL.params.first && SL.core.gachaInfo().freeTen) { ui.toast('먼저 무료 10회 모집을 해 봐요'); return true; } return false; }
  });
})();
