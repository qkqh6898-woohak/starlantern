/* main.js — boot, title screen, first-run intro. (owner: B)
 * Screens   'title'  logo over the lobby picture; a tap goes to 'intro' (new save) or 'lobby'
 *           'intro'  three lines of dialogue, then SL.go('gacha', {first:true}) for the free 10-pull (lobby if there is no gacha screen)
 * The intro counts as seen once setting 'introDone' is set or the free 10-pull has been used.
 * URL hash (screenshots): #kitdemo | #crew | #screen=hero&id=aria  -> opens that screen with {id:'aria'} as params.
 * Emits 'boot' once, just before the first screen opens. Starts the lobby music on every home-side screen. */
(function () {
  'use strict';
  const { h, ui } = SL;
  const seenIntro = () => !!(SL.state.settings.introDone || !SL.core.gachaInfo().freeTen);

  /* ---- logo (drawn, no image) ---- */
  const FONT = `font-family="Pretendard,'Noto Sans KR','Malgun Gothic',system-ui,sans-serif" font-weight="900"`;
  const word = (t, x, y, size, grad) => {
    const at = `x="${x}" y="${y}" font-size="${size}" letter-spacing="-2"`;
    return `<g ${FONT} stroke-linejoin="round">
      <text ${at} fill="none" stroke="#fff" stroke-width="22" opacity=".9">${t}</text>
      <text ${at} fill="none" stroke="#123f86" stroke-width="13" transform="translate(0 5)">${t}</text>
      <text ${at} fill="none" stroke="#1f62ba" stroke-width="13">${t}</text>
      <text ${at} fill="none" stroke="#fff" stroke-width="3.4">${t}</text>
      <text ${at} fill="url(#${grad})">${t}</text></g>`;
  };
  const star = (cx, cy, R, r, n = 4) => Array.from({ length: n * 2 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r : R; return (i ? 'L' : 'M') + (cx + Math.cos(a) * q).toFixed(1) + ' ' + (cy + Math.sin(a) * q).toFixed(1); }).join('') + 'Z';
  const LOGO = `<svg viewBox="0 0 380 236" class="tt-logo__svg" role="img" aria-label="별등 항해단">
    <defs>
      <linearGradient id="ttg1" x1="0" y1="0" x2="0" y2="1"><stop offset=".1" stop-color="#fffbe0"/><stop offset=".5" stop-color="#ffd34d"/><stop offset=".52" stop-color="#ffbb27"/><stop offset="1" stop-color="#ff8a1c"/></linearGradient>
      <linearGradient id="ttg2" x1="0" y1="0" x2="0" y2="1"><stop offset=".15" stop-color="#fff"/><stop offset=".52" stop-color="#e2f3ff"/><stop offset=".54" stop-color="#b5defF"/><stop offset="1" stop-color="#7cc3ff"/></linearGradient>
      <radialGradient id="ttg3"><stop offset="0" stop-color="#fffdf0"/><stop offset=".55" stop-color="#ffe88f"/><stop offset="1" stop-color="#ffb62a"/></radialGradient>
      <radialGradient id="ttg4"><stop offset="0" stop-color="#fff3b8" stop-opacity=".95"/><stop offset="1" stop-color="#fff3b8" stop-opacity="0"/></radialGradient>
    </defs>
    <g class="tt-lantern"><circle cx="246" cy="64" r="70" fill="url(#ttg4)"/>
      <path d="${star(246, 66, 62, 13)}" fill="#fff" opacity=".85"/>
      <path d="M246 12v12" stroke="#1f62ba" stroke-width="7" stroke-linecap="round"/><circle cx="246" cy="10" r="7" fill="none" stroke="#1f62ba" stroke-width="5"/>
      <path d="M224 34q22-22 44 0z" fill="#ffc53d" stroke="#1f62ba" stroke-width="5" stroke-linejoin="round"/>
      <rect x="220" y="34" width="52" height="58" rx="16" fill="url(#ttg3)" stroke="#1f62ba" stroke-width="5"/>
      <path d="${star(246, 63, 21, 8.6, 5)}" fill="#ff9d1c" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>
      <path d="M222 92h48l-7 12h-34z" fill="#ffc53d" stroke="#1f62ba" stroke-width="5" stroke-linejoin="round"/></g>
    ${word('별등', 22, 104, 98, 'ttg1')}${word('항해단', 62, 196, 90, 'ttg2')}
    <path d="${star(352, 116, 15, 4)}" fill="#fff"/><path d="${star(34, 146, 11, 3)}" fill="#fff"/></svg>`;
  ui.logo = () => h('div', { class: 'tt-logo' }, h('div', { html: LOGO }), h('div', { class: 'tt-logo__sub' }, h('i'), h('span', null, 'STARLANTERN VOYAGERS'), h('i')));

  const drift = () => { const b = ui.bg('lobby'); b.classList.add('lb-bg', 'fx-drift'); return b; };

  /* ---- title ---- */
  SL.screen('title', {
    enter(root) {
      let gone = false;
      const start = () => { if (gone) return; gone = true; seenIntro() ? SL.go('lobby') : SL.go('intro', {}, { replace: true }); };
      const star = SL.core.owned().length > 3 && SL.meta ? SL.meta.rep() : 'aria';
      root.append(drift(), h('div', { class: 'tt-glow' }), ui.motes(14),
        h('div', { class: 'tt-art' }, h('img', { class: 'fx-breathe', src: SL.asset.char(star, 'full'), alt: '' })),
        h('div', { class: 'tt-veil' }),
        h('div', { class: 'tt-left' }, ui.logo(), h('div', { class: 'tt-start' }, h('i', { class: 'k-diamond' }), h('span', null, '화면을 눌러 시작'), h('i', { class: 'k-diamond' }))),
        h('span', { class: 'tt-ver' }, 'v' + SL.VERSION),
        h('button', { class: 'tt-hit', 'aria-label': '화면을 눌러 시작', 'data-sfx': 'confirm', onClick: start }));
    },
    back() { return true; }
  });

  /* ---- first run ---- */
  const LINES = [
    { who: null, text: '어느 밤, 짙은 밤안개가 하늘바다의 등대를 모두 삼켰어요.\n길을 잃은 배들이 하나둘 항구로 돌아오지 못했죠.' },
    { who: 'tori', text: '선장! 루미나호는 언제든 떠날 수 있어.\n꺼진 등대에 다시 불을 켜 줄 사람, 선장밖에 없잖아.' },
    { who: 'tori', text: '먼저 같이 갈 별잡이를 모으자.\n별등을 켜면, 그 빛을 보고 꼭 와 줄 거야!' }
  ];
  let introTimer = 0;
  SL.screen('intro', {
    enter(root) {
      let i = -1, typing = false, full = '', done = false;
      const text = h('p', { class: 'in-text' }), name = h('div', { class: 'in-name' }), art = h('div', { class: 'in-art' });
      const next = h('span', { class: 'in-next fx-bounce' }, h('i', { class: 'k-diamond' })), pips = h('div', { class: 'in-pips' }, LINES.map(() => h('i')));
      const finish = () => { if (done) return; done = true; clearInterval(introTimer); SL.core.setSetting('introDone', true); if (SL.has('gacha')) SL.go('gacha', { first: true }, { replace: true }); else SL.go('lobby'); };
      const stop = () => { clearInterval(introTimer); typing = false; text.textContent = full; next.hidden = false; };
      const step = () => {
        if (done) return; if (typing) return stop();
        if (++i >= LINES.length) return finish();
        const l = LINES[i], d = l.who && SL.data.hero[l.who];
        root.classList.toggle('is-fog', !l.who);
        name.replaceChildren(d ? ui.plate(d.name, 'sky') : ui.plate('항해 일지', 'white'), d ? h('span', { class: 'k-sub' }, d.title) : '');
        if (d && art.dataset.id !== l.who) { art.dataset.id = l.who; art.replaceChildren(h('div', { class: 'fx-slide-l' }, h('img', { class: 'fx-breathe', src: SL.asset.char(l.who, 'full'), alt: '' }))); }
        [...pips.children].forEach((p, n) => p.classList.toggle('is-on', n <= i));
        full = l.text; let n = 0; typing = true; next.hidden = true; text.textContent = '';
        clearInterval(introTimer); introTimer = setInterval(() => { n++; text.textContent = full.slice(0, n); if (n >= full.length) stop(); }, 26);
      };
      root.classList.add('in-root', 'is-fog');
      root.append(drift(), h('div', { class: 'in-fog' }), ui.motes(8), art,
        h('button', { class: 'tt-hit', 'aria-label': '다음', onClick: step }),
        h('div', { class: 'in-box k-panel' }, name, text, pips, next),
        h('div', { class: 'in-skip' }, ui.btn('건너뛰기', { size: 'sm', sfx: 'confirm', onClick: finish })));
      step();
    },
    leave() { clearInterval(introTimer); },
    back() { return true; }
  });

  /* ---- boot ---- */
  const HOME = ['title', 'intro', 'lobby', 'crew', 'hero', 'party', 'quest', 'world', 'gacha'];
  let song = null;
  SL.on('screen', ({ name }) => { if (HOME.includes(name) ? song === 'lobby' : (song = null, true)) return; song = 'lobby'; try { SL.sfx.bgm('lobby'); } catch (e) { } });

  async function boot() {
    SL.layout();
    try { SL.core.load(); } catch (e) { console.error(e); }
    const hash = decodeURIComponent(location.hash.slice(1)); let name = 'title', params = {};
    if (hash) { params = Object.fromEntries(new URLSearchParams(hash)); name = params.screen || hash.split('&')[0]; delete params.screen; delete params[name]; }
    if (name === 'kitdemo' && !SL.has(name)) await new Promise(r => { const s = h('script', { src: 'js/dev-kitdemo.js' }); s.onload = s.onerror = r; document.head.append(s); });
    await Promise.race([SL.preload([SL.asset.bg('lobby'), SL.asset.char('aria', 'full')]), SL.wait(3500)]);
    if (!SL.has(name)) { name = 'title'; params = {}; }
    SL.emit('boot'); SL.go(name, params);
    const b = SL.$('#boot'); if (b) { b.classList.add('is-out'); setTimeout(() => b.remove(), 260); }
    setTimeout(() => SL.preload(SL.core.owned().map(x => SL.asset.char(x.id, 'card')).concat(['world', 'gacha'].map(SL.asset.bg))), 700);
  }
  boot();
})();
