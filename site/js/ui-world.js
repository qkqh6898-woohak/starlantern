/* ui-world.js (C) — SL.adv (helpers shared by the adventure screens) and the 'world' screen.
 * SL.adv.depart(stageId, goOpt?) -> bool   checks and spends AP, then opens the battle; shows a toast with the reason if it cannot
 * SL.adv.toWorld(stageId?)                 opens the map; with a stage id its sheet opens too
 * SL.adv.box(url) -> Promise<{x,y,w,h}>    visible part of a transparent picture, 0..1 (cached), so feet always touch the ground
 * SL.adv.stand(url, height, maxW?) -> el   transparent picture whose visible part is `height` px tall, origin = feet centre
 * SL.adv.letter(text, kind) -> el          big outlined lettering: 'gold' | 'blue' | 'violet' | 'coral'
 * SL.adv.levelUps(res)                     toast for level-ups returned by finish()/sweep()
 * world params: { stage:'1-3' } opens that stage's sheet, { chapter:1..3 } selects an island. Back always goes to the lobby.
 */
(function () {
  'use strict';
  const h = SL.h, ui = SL.ui, adv = SL.adv = {};

  /* ---- shared ---- */
  const boxes = new Map(), FULL = { x: 0, y: 0, w: 1, h: 1 };
  adv.box = url => {
    if (!boxes.has(url)) boxes.set(url, SL.preload(url).then(([img]) => {
      try {
        const nw = img.naturalWidth, nh = img.naturalHeight; if (!nw) return { ...FULL, ar: 1 };
        const k = 128 / Math.max(nw, nh), w = Math.max(1, Math.round(nw * k)), hh = Math.max(1, Math.round(nh * k));
        const c = document.createElement('canvas'); c.width = w; c.height = hh;
        const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, hh);
        let d; try { d = g.getImageData(0, 0, w, hh).data; } catch (e) { return { ...FULL, ar: nw / nh }; }
        let x0 = w, y0 = hh, x1 = -1, y1 = -1;
        for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (x1 < 0) return { ...FULL, ar: nw / nh };
        return { x: x0 / w, y: y0 / hh, w: (x1 - x0 + 1) / w, h: (y1 - y0 + 1) / hh, ar: nw / nh };
      } catch (e) { return { ...FULL, ar: 1 }; }
    }));
    return boxes.get(url);
  };
  adv.stand = (url, height, maxW) => {
    const img = h('img', { src: url, alt: '' }), el = h('span', { class: 'av-stand' }, img);
    el.fit = (H, mw = maxW) => adv.box(url).then(b => {
      let ih = H / b.h, iw = ih * b.ar; const vis = iw * b.w; if (mw && vis > mw) { ih *= mw / vis; iw *= mw / vis; }
      Object.assign(img.style, { width: iw + 'px', height: ih + 'px', left: -(b.x + b.w / 2) * iw + 'px', top: -(b.y + b.h) * ih + 'px' });
      el.vis = { w: iw * b.w, h: ih * b.h }; return el.vis;
    });
    el.ready = el.fit(height); return el;
  };
  adv.letter = (text, kind = 'gold') => h('span', { class: 'av-letter av-letter--' + kind, 'data-t': text }, text);
  adv.levelUps = res => {
    const t = (res.levelUps || []).map(u => `${SL.data.hero[u.id].name} Lv.${u.to}`);
    if (res.captainLvUp) t.unshift(`선장 Lv.${res.captainLvUp.to}`);
    if (t.length) { SL.sfx.play('levelup'); ui.toast('레벨 상승! ' + t.slice(0, 3).join(', ') + (t.length > 3 ? ` 외 ${t.length - 3}` : '')); }
  };
  adv.depart = (id, opt) => {
    const r = SL.core.enter(id);
    if (!r.ok) { ui.toast(r.reason); return false; }
    SL.go('battle', { stageId: id }, opt); return true;
  };
  let lastChapter = 0;
  adv.toWorld = stage => SL.go('world', stage ? { stage } : {}, { replace: true });
  const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  /* ---- stage sheet ---- */
  const level = (mine, need) => mine >= need ? ['mint', '여유 있어요', 'is-ok'] : mine >= need * .8 ? ['gold', '비슷해요', 'is-near'] : ['coral', '위험해요', 'is-low'];
  adv.sheet = (id, onClose) => {
    const d = SL.data.stage[id], ch = SL.data.chapters[d.chapter - 1];
    const body = h('div', { class: 'wd-sheet' }), foot = h('div', { class: 'k-modal__foot wd-foot' });
    const m = ui.modal({ title: d.name, body, wide: true, onClose });
    const box = SL.$('.k-modal', m.el); box.classList.add('wd-modal'); box.append(foot);
    const sweep = n => {
      const r = SL.core.sweep(id, n); if (!r.ok) return ui.toast(r.reason);
      ui.rewards(r.rewards, { title: `소탕 ${n}회 완료` }).then(() => adv.levelUps(r));
    };
    const chips = list => h('div', { class: 'wd-chips' }, list.map(r => { const c = ui.rewardChip(r, { size: 's' }); if (r.chance != null) c.append(h('i', { class: 'wd-maybe', title: '확률로 얻어요' })); return c; }));
    const render = () => {
      const st = SL.core.stage(id), mine = SL.core.partyPower(), can = SL.core.canEnter(id), ap = SL.core.ap(), [tag, txt, cls] = level(mine, d.power);
      const s1 = SL.core.canSweep(id, 1), s5 = SL.core.canSweep(id, 5), noAp = st.unlocked && ap.cur < d.ap;
      const s3 = SL.data.stars3 || [], got3 = st.stars >= 3;   // one-time bonus for the first 3-star clear
      const note = !can.ok ? [noAp ? 'ap' : 'lock', can.reason + (noAp ? ` (다음 충전 ${mmss(ap.nextInSec)})` : '')]
        : st.stars < 3 ? ['sweep', '별 3개로 완료하면 소탕할 수 있어요'] : s5.ok ? ['sweep', '소탕하면 전투 없이 보상을 받아요'] : ['ap', '소탕 ×5에는 행동력 ' + d.ap * 5 + '이 필요해요'];
      body.replaceChildren(
        h('div', { class: 'wd-sheet__l' },
          h('div', { class: 'wd-banner', style: { backgroundImage: `url("${SL.asset.bg(d.bg)}")` } },
            h('div', { class: 'wd-banner__in' }, h('div', { class: 'k-row' }, h('span', { class: 'k-micro' }, 'STAGE ' + id), d.boss && h('span', { class: 'k-tag k-tag--coral' }, '우두머리')), h('p', null, d.desc)),
            h('div', { class: 'wd-banner__st' }, ui.stars(st.stars, 3, 'l'))),
          h('div', { class: 'wd-lab' }, h('i', { class: 'k-diamond' }), '나타나는 적', h('span', { class: 'wd-lab__r' }, `Lv.${d.lv}`, h('b', null, `${d.waves.length}물결`))),
          h('div', { class: 'wd-foes' }, d.enemies.slice().sort((a, b) => SL.data.enemy[b].boss - SL.data.enemy[a].boss).map(e => {
            const E = SL.data.enemy[e];
            return h('button', { class: ['wd-foe', E.boss && 'is-boss', 'k-el-' + E.el], 'aria-label': E.name, onClick: () => ui.toast(`${E.name} · ${ui.EL[E.el]} ${ui.ROLE[E.role]}`) },
              h('span', null, h('img', { src: SL.asset.enemy(e), alt: '' })), ui.elBadge(E.el, { size: 16 }), E.boss && h('em', null, ui.icon('crown', 20)));
          })),
          h('div', { class: ['wd-note', !can.ok && 'is-bad'] }, ui.icon(note[0], 20), h('span', null, note[1]))),
        h('div', { class: 'wd-sheet__r' },
          h('div', { class: ['k-well wd-power', cls] }, h('div', null, h('span', null, '권장 전투력'), h('b', null, SL.num(d.power))), ui.icon('power', 26), h('div', null, h('span', null, '우리 편성'), h('b', { class: 'is-mine' }, SL.num(mine))), h('span', { class: 'k-tag k-tag--' + tag }, txt)),
          h('div', { class: 'wd-lab' }, h('i', { class: 'k-diamond' }), '첫 완료 보상', st.cleared && h('span', { class: 'k-tag k-tag--mint' }, '받음'),
            h('span', { class: ['wd-lab__r wd-s3', got3 && 'is-got'], role: 'img', 'aria-label': `별 3개 첫 달성 보상: ${s3.map(r => `${ui.ITEM[r.k] || r.k} ${SL.num(r.n)}`).join(', ')}${got3 ? ' (받음)' : ''}` },
              ui.stars(3, 3, 's'), !got3 && '첫 달성', s3.map(r => h('span', { class: 'wd-s3__r' }, ui.icon(r.k, 18), h('b', null, SL.num(r.n)))), got3 && h('span', { class: 'k-tag k-tag--mint' }, '받음'))),
          h('div', { class: st.cleared && 'is-got' }, chips(d.first)),
          h('div', { class: 'wd-lab' }, h('i', { class: 'k-diamond' }), '반복 보상', h('span', { class: 'wd-lab__r' }, h('i', { class: 'wd-maybe' }), '확률')),
          chips(d.drops)));
      const sb = (n, r) => ui.btn('소탕 ×' + n, { kind: 'ghost', class: r.ok ? '' : 'is-off', cost: { k: 'ap', n: d.ap * n }, onClick: () => r.ok ? sweep(n) : ui.toast(r.reason) });
      foot.replaceChildren(sb(1, s1), sb(5, s5),
        ui.btn('편성', { kind: 'sky', icon: 'party', onClick: () => { SL.params.stage = id; SL.go('party', { from: 'world' }); } }),
        ui.btn('출발', { kind: 'primary', class: ['wd-start', !can.ok && 'is-off'].filter(Boolean).join(' '), cost: { k: 'ap', n: d.ap }, sfx: can.ok ? 'confirm' : 'cancel', onClick: () => { if (!can.ok) return ui.toast(can.reason); SL.params.stage = null; adv.depart(id); } }));
    };
    render(); SL.live(m.el, 'change', render); return m;
  };

  /* ---- map ---- */
  // node centres inside the map area, 0..1
  const XY = [[.07, .66], [.185, .34], [.30, .68], [.415, .36], [.53, .67], [.645, .33], [.765, .64], [.905, .42]];
  SL.screen('world', {
    enter(root, p) {
      SL.sfx.bgm('lobby');
      const next = SL.core.nextStage(), def = p.stage && SL.data.stage[p.stage];
      let cur = def ? def.chapter : p.chapter || lastChapter || SL.data.stage[next].chapter;
      const bg = ui.bg('world'), cards = h('div', { class: 'wd-isles' }), map = h('div', { class: 'wd-map' });
      bg.classList.add('wd-bg');
      root.classList.add('wd'); root.append(bg, h('div', { class: 'wd-veil' }), map, cards, ui.topbar({ title: '모험', micro: 'SKY SEA MAP', back: () => SL.go('lobby') }));
      const openSheet = id => { SL.params.stage = id; adv.sheet(id, why => { if (why !== 'nav') SL.params.stage = null; }); };
      const drawCards = () => cards.replaceChildren(...SL.data.chapters.map(c => {
        const open = SL.core.stage(c.id + '-1').unlocked, stars = SL.core.starTotal(c.id), done = c.stages.filter(s => SL.core.stage(s.id).cleared).length;
        return h('button', { class: ['wd-isle', c.id === cur && 'is-on', !open && 'is-lock'].filter(Boolean).join(' '), 'aria-label': c.name, onClick: () => { if (cur === c.id) return; cur = c.id; draw(true); } },
          h('span', { class: 'wd-isle__pic', style: { backgroundImage: `url("${SL.asset.bg(c.bg)}")` } }),
          !open && h('span', { class: 'wd-isle__lock' }, ui.icon('lock', 22)),
          done === 8 && h('span', { class: 'wd-isle__lit' }, ui.icon('lantern', 26)),
          h('span', { class: 'wd-isle__info' }, h('span', { class: 'k-micro' }, 'ISLAND ' + c.id), h('b', null, c.name),
            open ? h('span', { class: 'wd-isle__row' }, ui.icon('star', 15), h('em', null, `${stars}/24`), ui.gauge('gold', done / 8, { size: 's' })) : h('span', { class: 'wd-isle__row' }, '앞 섬의 등대를 밝혀요')));
      }));
      const drawMap = anim => {
        const c = SL.data.chapters[cur - 1], w = map.clientWidth, hh = map.clientHeight, pt = XY.map(([x, y]) => [x * w, y * hh]);
        const seg = n => { let s = `M${pt[0]}`; for (let i = 1; i <= n; i++) { const a = pt[i - 1], b = pt[i], mx = (a[0] + b[0]) / 2; s += `C${mx} ${a[1]} ${mx} ${b[1]} ${b}`; } return s; };
        const reach = c.stages.filter(s => SL.core.stage(s.id).unlocked).length - 1, nx = SL.core.nextStage(), all = SL.core.stage(c.id + '-8').cleared;
        const go = !all && SL.data.stage[nx].chapter === cur ? nx : null;
        map.replaceChildren(...[
          h('div', { class: 'wd-title', style: { animationDelay: '60ms' } }, ui.plate(c.name, 'sky'), h('p', null, all ? c.clear : c.desc)),
          h('div', { class: 'wd-path', html: `<svg width="${w}" height="${hh}"><path class="a" d="${seg(7)}"/><path class="b" d="${seg(7)}"/>${reach > 0 ? `<path class="c" d="${seg(reach)}"/>` : ''}</svg>` }),
          ...c.stages.map((s, i) => {
            const st = SL.core.stage(s.id), now = s.id === go;
            return h('button', { class: ['wd-node', s.boss && 'is-boss', st.cleared && 'is-done', !st.unlocked && 'is-lock', now && 'is-next'].filter(Boolean).join(' '), style: { left: pt[i][0] + 'px', top: pt[i][1] + 'px', '--d': (anim ? 60 : 120) + i * 35 + 'ms' }, 'data-stage': s.id, 'data-sfx': 'open', 'aria-label': `${s.id} ${s.name}`, onClick: () => openSheet(s.id) },
              now && h('span', { class: 'wd-node__here fx-bounce' }, ui.icon('anchor', 26)),
              s.boss && h('span', { class: 'wd-node__crown' }, ui.icon('crown', 28)),
              h('span', { class: 'wd-node__disc' }, s.boss ? h('img', { src: SL.asset.enemy(s.bossId), alt: '' }) : st.unlocked ? h('b', null, s.no) : ui.icon('lock', 22)),
              s.boss && !st.unlocked && h('span', { class: 'wd-node__lk' }, ui.icon('lock', 20)),
              h('span', { class: 'wd-node__lab' }, st.unlocked ? ui.stars(st.stars, 3) : h('span', null, s.id)));
          }),
          go && h('div', { class: 'wd-go' }, ui.btn(`${go} 출항 준비`, { kind: 'primary', size: 'lg', icon: 'anchor', onClick: () => openSheet(go) }))].filter(Boolean));
      };
      const draw = anim => {
        lastChapter = cur; SL.params.chapter = cur; drawCards(); drawMap(anim);
        const s = 1.36, x = SL.clamp(.62 - [.167, .5, .833][cur - 1] * s, 1 - s, 0); bg.style.transform = `translate(${x * 100}%,-12%) scale(${s})`;
      };
      draw(); SL.live(root, 'resize', () => drawMap()); SL.live(root, 'change', () => { drawCards(); });
      if (def) openSheet(def.id);
    },
    back() { SL.go('lobby'); return true; }
  });
})();
