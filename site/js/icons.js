/* icons.js (owner: D)
   SL.icon(name, size = 24, cls?) -> inline <svg class="ic ic-<name>"> markup string. Unknown names give a neutral rounded square.
   SL.icons                       -> array of every icon name.
   SL.fx.*                        -> small DOM effect helpers, at the end of this file (styles in css/fx.css):
     SL.fx.burst(el, { count, colors, spread, life, size, gravity, shape:'star'|'dot'|'shard'|'mix', layer })  particles from el's centre
     SL.fx.float(el, text, cls)   floating number over el; cls = '' | 'crit' | 'heal' | 'shield' | 'adv' | 'weak' | 'gold' | 'ally'
     SL.fx.play(el, cls) -> Promise   (re)starts a one-shot fx-* class and removes it when it ends
   Drawing rules: 24x24 box, light from the top-left, 1.3 darker outline, base colour + bottom-right shade + white highlight.
   No ids, gradients or clip paths, so the same markup can be used any number of times.
   currentColor icons: back close check plus minus lock info play pause auto speed sound sound_off. */
(function (SL) {
  'use strict';
  // [base, shade, outline]
  const C = {
    gold: ['#ffd04a', '#f59f1c', '#a3590a'], sun: ['#ffe272', '#ffb81f', '#b06a08'], sky: ['#62c4ff', '#2b8cec', '#17559f'],
    navy: ['#5583cc', '#345a9e', '#1d3766'], white: ['#ffffff', '#c9dcf2', '#54759f'], steel: ['#e6eff9', '#a8bedb', '#47628a'],
    red: ['#ff8573', '#e94f47', '#992a30'], fire: ['#ff7a55', '#ef4a2c', '#9c2a16'], water: ['#4fb0ff', '#1f7fe6', '#134f9c'],
    wind: ['#45dba6', '#17a878', '#0b684b'], green: ['#5fdc9f', '#22ab74', '#0f6b49'], violet: ['#ab8bff', '#7a4df0', '#472a9c'],
    pink: ['#ff9ccb', '#ec5a9f', '#973067'], wood: ['#d2955c', '#a2683a', '#623819'], paper: ['#fff8e3', '#ecd6a6', '#8f642e'],
    skin: ['#ffe2ca', '#f6bd98', '#8a4b30'], brown: ['#a9704a', '#7d4a2c', '#4e2a16'],
  };
  const OW = 1.3, f = n => +n.toFixed(2);

  // ---- shape helpers -------------------------------------------------------
  // rounded polygon -> path data
  const poly = (pts, r) => {
    let d = '';
    pts.forEach((p, i) => {
      const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length];
      const to = q => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(r, l / 2) / l; return f(p[0] + (q[0] - p[0]) * k) + ' ' + f(p[1] + (q[1] - p[1]) * k); };
      d += (i ? 'L' : 'M') + to(a) + 'Q' + f(p[0]) + ' ' + f(p[1]) + ' ' + to(b);
    });
    return d + 'Z';
  };
  const boxOf = pts => { const x = pts.map(p => p[0]), y = pts.map(p => p[1]), a = Math.min(...x), b = Math.min(...y); return [a, b, Math.max(...x) - a, Math.max(...y) - b]; };
  const rect = (x, y, w, h, r) => `M${f(x + r)} ${f(y)}H${f(x + w - r)}a${r} ${r} 0 0 1 ${r} ${r}V${f(y + h - r)}a${r} ${r} 0 0 1 ${-r} ${r}H${f(x + r)}a${r} ${r} 0 0 1 ${-r} ${-r}V${f(y + r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
  const circ = (x, y, r) => `M${f(x - r)} ${f(y)}a${r} ${r} 0 1 0 ${f(2 * r)} 0a${r} ${r} 0 1 0 ${f(-2 * r)} 0Z`;
  const starPts = (n, R, r, cx = 12, cy = 12, rot = -90) => Array.from({ length: n * 2 }, (_, i) => { const a = (rot + i * 180 / n) * Math.PI / 180, q = i % 2 ? r : R; return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; });

  const fill = (d, c, o) => `<path d="${d}" fill="${c}"${o ? ` opacity="${o}"` : ''}/>`;
  const line = (d, c, w, o) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o ? ` opacity="${o}"` : ''}/>`;
  // the same shape again, smaller and nudged to the top-left: leaves an even shade rim at the bottom-right
  const inset = (d, [x, y, w, h], c, k = 1) => {
    const sx = Math.max(.3, 1 - 1.8 * k / w), sy = Math.max(.3, 1 - 2.6 * k / h);
    return `<path d="${d}" fill="${c}" transform="matrix(${sx.toFixed(3)} 0 0 ${sy.toFixed(3)} ${f(x + .7 * k - x * sx)} ${f(y + .7 * k - y * sy)})"/>`;
  };
  // outlined two-tone solid
  const S = (d, box, c, k) => `<path d="${d}" fill="${c[1]}" stroke="${c[2]}" stroke-width="${OW}" stroke-linejoin="round"/>` + inset(d, box, c[0], k);
  const SP = (pts, r, c, k) => S(poly(pts, r), boxOf(pts), c, k);
  const SR = (x, y, w, h, r, c, k) => S(rect(x, y, w, h, r), [x, y, w, h], c, k);
  const SC = (x, y, r, c, k) => S(circ(x, y, r), [x - r, y - r, 2 * r, 2 * r], c, k);
  // outlined two-tone thick stroke
  const L = (d, w, c) => line(d, c[2], w + OW) + line(d, c[1], w) + `<g transform="translate(-.25 -.45)">${line(d, c[0], w - 1)}</g>`;
  const hi = (x, y, rx, ry, a = -35, o = .75) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity="${o}" transform="rotate(${a} ${x} ${y})"/>`;
  const G = (t, s) => `<g transform="${t}">${s}</g>`;
  const spark = (x, y, r, c = '#fff') => fill(poly(starPts(4, r, r * .36, x, y), .25), c);
  // currentColor pieces: a soft lower copy and a solid upper one
  const uL = (d, w) => line(d, 'currentColor', w, .42) + `<g transform="translate(-.3 -.8)">${line(d, 'currentColor', w - 1)}</g>`;
  const uP = (d, box) => fill(d, 'currentColor', .42) + inset(d, [box[0] - .4, box[1] - .5, box[2] + .4, box[3] + .5], 'currentColor', .9);

  // ---- shared parts --------------------------------------------------------
  const STAR = starPts(5, 10.9, 5.7, 12, 12.9);
  const star5 = (x, y, r, c) => fill(poly(starPts(5, r, r * .5, x, y), r * .12), c);
  const SHIELD = 'M12 1.7C14.4 3.2 17.2 4.1 20.6 4.3V11.4C20.6 16.8 17 20.4 12 22.4C7 20.4 3.4 16.8 3.4 11.4V4.3C6.8 4.1 9.6 3.2 12 1.7Z', SHBOX = [3.4, 1.7, 17.2, 20.7];
  const HEART = 'M12 21.4C7 17.8 2 14 2 8.7C2 5.4 4.5 3 7.4 3C9.4 3 11 4 12 5.6C13 4 14.6 3 16.6 3C19.5 3 22 5.4 22 8.7C22 14 17 17.8 12 21.4Z', HBOX = [2, 3, 20, 18.4];
  const heart = (x, y, s, c) => `<path d="${HEART}" fill="${c}" transform="translate(${f(x - 12 * s)} ${f(y - 12 * s)}) scale(${s})"/>`;
  const FLAME = 'M12.8 1.6C13.4 5.6 19.9 8.4 19.9 14.4C19.9 19.2 16.4 22.3 12 22.3C7.6 22.3 4.1 19.2 4.1 14.6C4.1 11.4 5.8 9.4 6.9 7C8.3 7.8 9 9 9.2 10.3C11.4 8.4 12.8 5.4 12.8 1.6Z', FBOX = [4.1, 1.6, 15.8, 20.7];
  const CORE = 'M12.3 11.2C12.8 13.4 15.9 14.6 15.9 17.3C15.9 19.4 14.2 20.7 12 20.7C9.8 20.7 8.1 19.4 8.1 17.3C8.1 14.9 11.4 13.8 12.3 11.2Z';
  const sword = (hilt, blade = C.steel) => {
    const b = [[12, .4], [14.7, 3.8], [14.7, 14.6], [9.3, 14.6], [9.3, 3.8]];
    return SR(10.7, 15.5, 2.6, 5.4, .8, C.brown, .5) + SC(12, 21.6, 1.7, hilt, .5) +
      `<path d="${poly(b, .7)}" fill="${blade[0]}" stroke="${blade[2]}" stroke-width="${OW}" stroke-linejoin="round"/>` +
      fill('M12 1.5L14.05 4.1V14H12Z', blade[1]) + SR(6.8, 13.9, 10.4, 2.9, 1.3, hilt, .7);
  };
  const book = (c, x, w, y, h, deco) =>
    SR(x + 1, y + 1.2, w, h, 1.8, C.paper, .6) + line(`M${x + 3} ${y + h - .6}H${x + w}`, C.paper[2], .7, .6) +
    `<path d="${rect(x, y, w, h - 1.6, 1.8)}" fill="${c[0]}" stroke="${c[2]}" stroke-width="${OW}"/>` +
    fill(`M${x + .7} ${y + 1.8}a1.1 1.1 0 0 1 1.1-1.1H${x + 3.6}V${y + h - 2.3}H${x + 1.8}a1.1 1.1 0 0 1-1.1-1.1Z`, c[1]) +
    fill(`M${x + 3.6} ${y + h - 4}H${x + w - .65}V${y + h - 3.4}a1.1 1.1 0 0 1-1.1 1.1H${x + 3.6}Z`, c[1], .75) + deco;
  const pawn = (x, y, s, c) => G(`translate(${x} ${y}) scale(${s})`,
    S('M-5.2 9.6C-5.2 4.6-3 1.6 0 1.6S5.2 4.6 5.2 9.6C5.2 10.8 4.4 11.4 3.4 11.4H-3.4C-4.4 11.4-5.2 10.8-5.2 9.6Z', [-5.2, 1.6, 10.4, 9.8], c) + SC(0, -1.6, 3.9, c) + hi(-1.3, -3, 1.3, .85));
  const speaker = 'M2.2 9.6C2.2 8.7 2.8 8.1 3.7 8.1H6.6L11.2 4.2C12.1 3.5 13.2 4 13.2 5.2V18.8C13.2 20 12.1 20.5 11.2 19.8L6.6 15.9H3.7C2.8 15.9 2.2 15.3 2.2 14.4Z';

  // ---- the set -------------------------------------------------------------
  const D = {
    // menu
    adventure: () => line('M8 12.5L8.8 17.4M16 12.5L15.2 17.4M12 13V17', C.brown[2], 1.1) +
      SP([[1.2, 4.6], [5.4, 6.4], [5.4, 11], [1.2, 12.8]], 1, C.sky, .6) +
      S('M12.8 2.1C18.4 2.1 22.7 5 22.7 8.7S18.4 15.3 12.8 15.3S3.3 12 3.3 8.7S7.2 2.1 12.8 2.1Z', [3.3, 2.1, 19.4, 13.2], C.red) +
      fill('M9.7 2.9C11.6 2.7 14 2.7 16 3C17.7 6.6 17.7 10.8 16 14.4C14 14.7 11.6 14.7 9.7 14.4C8.2 10.8 8.2 6.6 9.7 2.9Z', '#fff3d6') + star5(12.9, 8.8, 3, C.gold[1]) +
      hi(6.9, 5.8, 2, 1, -35, .7) + SP([[6.6, 17], [18, 17], [16, 22.4], [8.6, 22.4]], 1.5, C.wood, .7),
    recruit: () => fill('M1.6 21.8C2.6 15.8 5.4 11.4 9.4 8.6L15.6 14.8C12.6 18.8 7.8 21.4 1.6 21.8Z', C.sky[2]) +
      fill('M2.5 20.9C3.6 16 6 12.2 9.6 9.6L14.4 14.6C11.6 18 7.6 20.3 2.5 20.9Z', C.sky[1]) + fill('M2.5 20.9C3.6 16 6 12.2 9.6 9.6L11.6 11.7C8.8 13.8 5.4 17 2.5 20.9Z', '#a9e2ff') +
      G('translate(4.6 -2.2) scale(.86)', SP(starPts(5, 10.9, 5.9, 12, 12.4, -76), 1.6, C.gold) + hi(9.2, 8.6, 1.9, 1.1)) + spark(5, 5.6, 3, C.sun[1]) + spark(5, 5.6, 1.9, '#fff') + spark(19.4, 20, 2.4, C.sun[1]),
    crew: () => G('rotate(-11 8 12)', SR(2.6, 4, 12, 16.4, 2.2, C.violet)) +
      G('rotate(6 14 12)', SR(7.4, 2.6, 13.6, 18.6, 2.4, C.white) + fill(rect(9, 4.2, 10.4, 13.2, 1.3), '#8fd6ff') +
        fill('M9 17.4V16C9 13.4 11.4 12.4 14.2 12.4S19.4 13.4 19.4 16V16.1a1.3 1.3 0 0 1-1.3 1.3Z', C.sky[2]) +
        fill('M10.6 13C9.9 8.6 11.2 5.4 14.2 5.4S18.5 8.6 17.8 13Z', C.brown[0]) + fill(circ(14.2, 10.3, 2.6), C.skin[0]) + fill('M11.4 10.2C11.6 7.6 12.8 6.8 14.4 6.8S17 7.8 17 10.2C15.6 9.8 14.8 9.2 14.2 8.4C13.6 9.4 12.6 10 11.4 10.2Z', C.brown[1]) +
        star5(14.2, 19.2, 1.2, C.gold[1])),
    party: () => pawn(6, 8.4, .82, C.sky) + pawn(18, 8.4, .82, C.wind) + pawn(12, 10.4, 1, C.gold),
    quest: () => SR(3.4, 3, 17.2, 19.4, 2.6, C.wood) + fill(rect(5.6, 5.4, 12.8, 14.6, 1.2), C.paper[0]) + fill('M5.6 18.4H18.4V18.8a1.2 1.2 0 0 1-1.2 1.2H6.8a1.2 1.2 0 0 1-1.2-1.2Z', C.paper[1]) +
      line('M7.6 10.2L8.8 11.4L10.8 8.8M7.6 15.6L8.8 16.8L10.8 14.2', C.green[1], 1.8) + line('M13 10.3H16.2M13 15.7H16.2', '#b99a66', 1.7) + SR(7.8, 1.3, 8.4, 4.4, 1.6, C.gold, .7),
    settings: () => { const p = []; for (let i = 0; i < 8; i++) for (const [a, r] of [[-15.5, 7.9], [-9.5, 11], [9.5, 11], [15.5, 7.9]]) { const t = (i * 45 + a) * Math.PI / 180; p.push([12 + Math.cos(t) * r, 12 + Math.sin(t) * r]); }
      return SP(p, .9, ['#a9c6ea', '#6d92c6', '#2f5088']) + hi(7.4, 7.4, 2, 1, -45, .7) + SC(12, 12, 4, C.gold, .7); },
    shop: () => SR(3.6, 9, 16.8, 13, 1.8, C.paper) + fill(rect(5.8, 13, 5, 8.3, .8), C.wood[1]) + fill(rect(12.8, 13, 5.4, 4.8, .8), C.sky[0]) + fill('M12.8 16.6L16.4 13H17.4a.8 .8 0 0 1 .8 .8L14.2 17.8H13.6a.8.8 0 0 1-.8-.8Z', '#c8ebff') +
      `<path d="M4 2H20L22.6 8.6C22.6 10.4 21.2 11.6 19.6 11.6S17 10.6 17 10.6S16 11.6 14.5 11.6S12 10.6 12 10.6S11 11.6 9.5 11.6S7 10.6 7 10.6S6 11.6 4.4 11.6S1.4 10.4 1.4 8.6Z" fill="${C.red[1]}" stroke="${C.red[2]}" stroke-width="${OW}" stroke-linejoin="round"/>` +
      fill('M4.5 2.7H7.8L6.6 9.8C6 10.6 5.2 10.9 4.4 10.9C3 10.9 2.1 9.9 2.1 8.7ZM11 2.7H13L14.5 10.9H14.4C13.4 10.9 12.6 10.4 12 9.7C11.4 10.4 10.6 10.9 9.6 10.9H9.5ZM16.2 2.7H19.5L21.9 8.7C21.9 9.9 21 10.9 19.6 10.9C18.8 10.9 18 10.6 17.4 9.8Z', C.red[0]) +
      fill('M7.8 2.7H11L9.5 10.9C8.4 10.9 7.4 10.4 6.6 9.8ZM13 2.7H16.2L17.4 9.8C16.6 10.4 15.6 10.9 14.5 10.9Z', '#fff'),
    mail: () => SR(1.8, 4.4, 20.4, 15.6, 2.8, C.white) + line('M3 18.6L9.6 12.6M21 18.6L14.4 12.6', '#a9c3e2', 1.3) +
      `<path d="M2.6 5.6C3.1 4.8 3.9 4.4 4.8 4.4H19.2C20.1 4.4 20.9 4.8 21.4 5.6L13.6 13C12.7 13.9 11.3 13.9 10.4 13Z" fill="#eaf4ff" stroke="${C.white[2]}" stroke-width="${OW}" stroke-linejoin="round"/>` + SC(12, 13, 3.6, C.red, .7) + star5(11.8, 12.8, 2, '#fff'),
    // currency
    gold: () => SC(12, 12, 10.3, C.gold) + `<circle cx="11.8" cy="11.6" r="7" fill="${C.gold[1]}"/><circle cx="12" cy="12" r="6.6" fill="#ffdc6e"/>` + fill(poly(starPts(5, 5.4, 2.8, 12, 12.4), .7), '#c9760c') + fill(poly(starPts(5, 4.9, 2.5, 11.7, 11.9), .6), '#fff3bf') + hi(6, 6, 2.1, .9, -45, .85),
    gem: () => { const p = starPts(4, 11.2, 6.1), q = starPts(4, 5, 5, 11.7, 11.6, -45); // four-point crystal with a flat table
      const v = i => p[(i + 8) % 8], t = (...a) => 'M' + a.map(k => f(k[0]) + ' ' + f(k[1])).join('L') + 'Z', c = [11.8, 11.7];
      const F = [['#8ee4ff', 0, 1], ['#4aa6ff', 1, 2], ['#3f7df2', 2, 3], ['#5b5fe6', 3, 4], ['#6d6cf0', 4, 5], ['#7fb4ff', 5, 6], ['#b6f1ff', 6, 7], ['#e6fcff', 7, 8]];
      return `<path d="${poly(p, 1)}" fill="#4a90f5" stroke="#27459c" stroke-width="${OW}" stroke-linejoin="round"/>` + G('translate(.96 .96) scale(.92)', F.map(([k, a, b]) => fill(t(v(a), v(b), c), k)).join('')) +
        fill(poly([[11.8, 7], [16.2, 11.7], [11.8, 16.4], [7.4, 11.7]], .5), '#c5f2ff') + fill('M11.8 7.4L7.8 11.7H11.8Z', '#fff') + fill('M11.8 11.7H15.8L11.8 16Z', '#7cc4ff'); },
    ap: () => S('M12.4 1.4C13 5 17.8 7 17.8 11.8C17.8 15.2 15.2 17.4 12 17.4S6.2 15.2 6.2 12C6.2 9.6 7.4 8.2 8.3 6.6C9.2 7.2 9.7 8 9.8 9C11.5 7.4 12.4 4.8 12.4 1.4Z', [6.2, 1.4, 11.6, 16], ['#ffe05a', '#ffb01f', '#ad5f06']) +
      fill('M12.2 8.8C12.6 10.6 14.8 11.4 14.8 13.6C14.8 15.2 13.5 16.2 12 16.2S9.2 15.2 9.2 13.6C9.2 11.8 11.6 10.8 12.2 8.8Z', '#fffbe0') +
      SP([[3.6, 15.6], [20.4, 15.6], [17.4, 20], [6.6, 20]], 1.4, C.sky, .7) + SR(7.2, 19.4, 9.6, 3, 1.3, C.navy, .6),
    ticket: () => G('rotate(-18 12 12)', `<path d="M3.2 5.6H20.8C21.9 5.6 22.7 6.4 22.7 7.5V9.6A2.4 2.4 0 0 0 22.7 14.4V16.5C22.7 17.6 21.9 18.4 20.8 18.4H3.2C2.1 18.4 1.3 17.6 1.3 16.5V14.4A2.4 2.4 0 0 0 1.3 9.6V7.5C1.3 6.4 2.1 5.6 3.2 5.6Z" fill="${C.violet[1]}" stroke="${C.violet[2]}" stroke-width="${OW}"/>` +
      fill('M3.2 6.3H20.8C21.5 6.3 22 6.8 22 7.5V9.1C20.7 9.6 19.8 10.7 19.8 12S20.7 14.4 22 14.9V15.2H2V14.9C3.3 14.4 4.2 13.3 4.2 12S3.3 9.6 2 9.1V7.5C2 6.8 2.5 6.3 3.2 6.3Z', C.violet[0]) + line('M16.4 7.6V16.6', '#fff', 1.3, .75).replace('/>', ' stroke-dasharray="1 2.3"/>') +
      fill(poly(starPts(5, 4.6, 2.35, 10.2, 12.4), .6), C.violet[2], .45) + fill(poly(starPts(5, 4.6, 2.35, 10, 12), .6), '#ffe27a')),
    exp_s: () => book(C.green, 4.2, 14, 4.2, 16.6, star5(13, 11.2, 3.1, '#fff')),
    exp_m: () => book(C.sky, 3.6, 15.2, 2.8, 18.8, star5(12.7, 8.3, 2.9, '#fff') + star5(12.7, 13.7, 2.9, '#fff')),
    exp_l: () => book(C.violet, 3, 16.8, 1.6, 21, fill('M15.6 2.3H18a1.1 1.1 0 0 1 1.1 1.1V6Z', C.gold[0]) + fill('M15.6 20.3H18a1.1 1.1 0 0 0 1.1-1.1V16.6Z', C.gold[0]) + SC(12.6, 11.2, 4.5, C.gold, .7) + star5(12.4, 11, 2.9, '#fff') + `<path d="M7.6 17.4H10.6V23L9.1 21.7L7.6 23Z" fill="${C.red[0]}" stroke="${C.red[2]}" stroke-width=".8" stroke-linejoin="round"/>`),
    shard: () => G('rotate(16 12 12)', SP([[17.6, 12.6], [21.4, 15.6], [20.4, 20], [16, 21.4], [14, 17]], .8, C.violet, .6) +
      `<path d="${poly([[11, 1], [17.4, 5.6], [17.4, 16.4], [11, 22.6], [4.6, 16.4], [4.6, 5.6]], 1)}" fill="${C.pink[0]}" stroke="${C.pink[2]}" stroke-width="${OW}" stroke-linejoin="round"/>` +
      fill('M11 2L16.7 6L14 8H8L5.3 6Z', '#ffe3f1') + fill('M16.7 6V16.1L14 14.6V8Z', '#f277b3') + fill('M5.3 16.1L11 21.6L16.7 16.1L14 14.6H8Z', C.pink[1]) + fill('M5.3 6L8 8V14.6L5.3 16.1Z', '#ffc4e0') + heart(11, 11.4, .3, '#fff')),
    // elements
    fire: () => S(FLAME, FBOX, C.fire) + fill(CORE, '#ffc93c') + fill('M12.2 14.8C12.6 16 14 16.6 14 18C14 19.2 13.1 19.9 12 19.9S10 19.2 10 18C10 16.8 11.8 16.2 12.2 14.8Z', '#fff4c4') + hi(7, 12, .8, 1.9, 14, .55),
    water: () => S('M12 1.5C14.8 5.6 19.8 9.8 19.8 14.6A7.8 7.8 0 0 1 4.2 14.6C4.2 9.8 9.2 5.6 12 1.5Z', [4.2, 1.5, 15.6, 20.9], C.water) + fill('M5.2 15C7 13.4 9 13.6 10.8 14.8S15.4 16.4 18.4 14.4C18.2 18 15.4 20.4 11.9 20.4C8.2 20.4 5.4 18.2 5.2 15Z', '#a5dcff') + hi(8.6, 9.6, 1, 2.3, 30, .85),
    wind: () => L('M3.2 9.4H13.4A2.9 2.9 0 1 0 10.7 5.5M3.2 14.4H17.9A2.7 2.7 0 1 1 15.4 18.1M4.8 19.2H9.6', 3.1, C.wind) + line('M3.4 8.7H9', '#d3fff0', 1, .9),
    light: () => SP(starPts(8, 11.6, 7.5), .9, C.gold) + SC(12, 12, 5.6, ['#fff3a6', '#ffd23e', '#e08c10'], .8) + hi(9.8, 9.6, 1.6, 1, -40, .95),
    dark: () => S('M14.6 1.9A10.2 10.2 0 1 0 22 15.6C15.4 18.4 9.2 11 14.6 1.9Z', [1.9, 1.9, 20.1, 20], C.violet) + hi(5.6, 8.4, .95, 2.4, 28, .6) + SP(starPts(4, 4.4, 1.8, 18.2, 7.4), .4, ['#fff0a0', '#ffc93c', C.violet[2]], .4),
    // roles
    guard: () => S(SHIELD, SHBOX, C.gold) + G('translate(2.64 2.5) scale(.78)', fill(SHIELD, C.sky[2]) + inset(SHIELD, SHBOX, C.sky[0], .9)) + fill(poly(starPts(5, 5.4, 2.9, 12, 12.1), .8), C.sky[2]) + fill(poly(starPts(5, 5.4, 2.9, 12, 11.5), .8), '#fff'),
    striker: () => G('rotate(45 12 12) translate(12 12.2) scale(1.12) translate(-12 -11.6)', sword(C.red)) + G('rotate(-45 12 12) translate(12 12.2) scale(1.12) translate(-12 -11.6)', sword(C.red)),
    ranger: () => G('translate(.7 .7) scale(.94) rotate(-45 12 12)', line('M11.4 1.6L5.8 12L11.4 22.4', '#54759f', 1.1) + L('M11.4 1.4C13.4 3.6 18.4 6.6 18.4 12S13.4 20.4 11.4 22.6', 3, C.green) + line('M1.6 12H20', C.wood[2], 3) + line('M1.8 11.8H20', C.wood[0], 1.6) +
      SP([[19.4, 8.2], [25.6, 12], [19.4, 15.8]], .9, C.steel, .6) + SP([[-1.8, 8.8], [2.6, 8.8], [4.8, 12], [2.6, 15.2], [-1.8, 15.2], [.2, 12]], .6, C.red, .5)),
    mage: () => G('translate(.6 1.2) scale(.95)', G('rotate(40 12 12)', SR(10.3, 11.6, 3.4, 13, 1.5, C.wood, .6) + L('M5.6 1.6C4.6 6.8 7.4 11.4 12 11.4S19.4 6.8 18.4 1.6', 2.6, C.gold) + SR(9.4, 10.6, 5.2, 3, 1.2, C.gold, .6) + SC(12, 4, 4.4, C.violet)) + hi(15.6, 4.6, 1.3, .8, -30, .9) + spark(4.6, 6.4, 4, C.violet[1]) + spark(4.6, 6.4, 2.2, '#fff')),
    healer: () => SP([[8, 1.8], [16, 1.8], [16, 8], [22.2, 8], [22.2, 16], [16, 16], [16, 22.2], [8, 22.2], [8, 16], [1.8, 16], [1.8, 8], [8, 8]], 2, C.green) + heart(12, 12.3, .5, '#fff') + hi(9.8, 4, 1.4, .7, -20, .7),
    // misc
    star: () => SP(STAR, 1.7, C.gold) + fill(poly(starPts(5, 6, 3.3, 11.6, 12), 1.2), '#ffe588') + hi(9.8, 8.4, 1.3, .8, -50, .9),
    star_empty: () => SP(STAR, 1.7, ['#dbe6f3', '#b4c6dc', '#8199b8']) + fill(poly(starPts(5, 6, 3.3, 11.9, 12.8), 1.2), '#b9cadf'),
    lock: () => line('M7.6 11V8A4.4 4.4 0 0 1 16.4 8V11', 'currentColor', 2.9, .6) + `<path fill-rule="evenodd" fill="currentColor" d="${rect(3.8, 9.8, 16.4, 12, 3)}M12 13.2A1.9 1.9 0 0 0 11 16.7V18.4a1 1 0 0 0 2 0V16.7A1.9 1.9 0 0 0 12 13.2Z"/>`,
    back: () => uL('M15.4 4.6L8 12L15.4 19.4', 5),
    close: () => uL('M5.8 5.8L18.2 18.2M18.2 5.8L5.8 18.2', 4.8),
    check: () => uL('M4.4 12.8L9.8 18.2L19.8 7', 5),
    plus: () => uL('M12 4.2V19.8M4.2 12H19.8', 5),
    minus: () => uL('M4.2 12H19.8', 5),
    auto: () => { const a = 'M4.4 11.4A7.8 7.8 0 0 1 17.4 6.2', h = poly([[20.9, 2.4], [20.9, 10.2], [13.2, 9.2]], 1);
      const one = line(a, 'currentColor', 3.3) + fill(h, 'currentColor'); return one + G('rotate(180 12 12)', `<g opacity=".62">${one}</g>`); },
    speed: () => { const t = (x, o) => `<path d="M${x} 5.4L${x + 7.6} 12L${x} 18.6Z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"${o ? ` opacity="${o}"` : ''}/>`; return t(3, .5) + t(13, 0); },
    pause: () => uP(rect(4.4, 3.4, 6, 17.4, 2), [4.4, 3.4, 6, 17.4]) + uP(rect(13.6, 3.4, 6, 17.4, 2), [13.6, 3.4, 6, 17.4]),
    play: () => { const t = `<path d="M7 5L19 12L7 19Z" fill="currentColor" stroke="currentColor" stroke-width="3.6" stroke-linejoin="round"/>`; return `<g opacity=".42">${t}</g>` + G('translate(.6 .1) scale(.93)', t); },
    sweep: () => G('translate(1.9 .5) scale(.89)', G('rotate(38 12 12)', SR(10.7, -2.6, 2.7, 15, 1.2, C.wood, .5) + S('M8 12.6H16C18.4 15.6 19.4 19 19.4 23.4C15 24.8 9 24.8 4.6 23.4C4.6 19 5.6 15.6 8 12.6Z', [4.6, 12.6, 14.8, 11.8], C.gold) + line('M9.4 17.6L8.8 22.6M14.6 17.6L15.2 22.6M12 17.6V22.8', C.gold[2], 1, .7) + SR(7.2, 11, 9.6, 3.6, 1.4, C.red, .6)) + spark(18.6, 17.8, 3.6, C.sky[1]) + spark(18.6, 17.8, 2, '#fff') + spark(5, 5, 3.2, C.sky[1]) + spark(5, 5, 1.6, '#fff')),
    sword: () => G('rotate(45 12 12) translate(12 12) scale(1.24) translate(-12 -11.8)', sword(C.gold)),
    shield: () => S(SHIELD, SHBOX, C.sky) + fill('M12 5C13.8 6 15.8 6.7 17.8 7V11.4C17.8 15 15.6 17.6 12 19.2Z', '#cfeaff') + fill('M12 5C10.2 6 8.2 6.7 6.2 7V11.4C6.2 15 8.4 17.6 12 19.2Z', '#fff'),
    heart: () => S(HEART, HBOX, C.red) + hi(6.6, 7.4, 2.2, 1.4, -40, .85),
    bolt: () => { const p = [[13.8, 1.2], [4.2, 13.4], [10.4, 13.4], [8.6, 22.8], [19.8, 9.4], [13.4, 9.4], [16.4, 1.2]]; return SP(p, 1, C.gold) + fill('M13.5 3L7.4 10.8H9.4L14.6 3Z', '#fff6c4'); },
    skull: () => S('M12 1.8C17.8 1.8 21.6 5.6 21.6 10.6C21.6 13.6 20.2 15.8 18 17.2V20C18 21.4 17.2 22.2 15.8 22.2H8.2C6.8 22.2 6 21.4 6 20V17.2C3.8 15.8 2.4 13.6 2.4 10.6C2.4 5.6 6.2 1.8 12 1.8Z', [2.4, 1.8, 19.2, 20.4], C.white) +
      `<ellipse cx="7.9" cy="11.6" rx="2.7" ry="3" fill="#33496f"/><ellipse cx="16.1" cy="11.6" rx="2.7" ry="3" fill="#33496f"/>` + fill(circ(7.2, 10.6, .8), '#fff') + fill(circ(15.4, 10.6, .8), '#fff') + fill(poly([[12, 14], [13.4, 16.4], [10.6, 16.4]], .5), '#33496f') + line('M10 19V21.3M14 19V21.3', C.white[2], 1.2),
    flag: () => SR(3.6, 1.6, 3, 21, 1.4, C.wood, .5) + S('M6.6 3.4C10 1.8 12.4 5 15.6 4.4C17.8 4 19.6 3 21.2 2.8C21.9 2.7 22.2 3.4 21.8 4L19.4 8.8L21.8 13.2C22.2 13.8 21.9 14.4 21.2 14.5C18.6 14.8 17.4 16.2 14.8 16C11.8 15.8 9.8 13.6 6.6 15Z', [6.6, 2.6, 15.4, 13.4], C.red) + star5(12.6, 9.8, 3.4, '#fff'),
    chest: () => SR(2, 10.4, 20, 11.2, 2, C.wood) + S('M2 11.8V9.6C2 5.6 4.8 2.8 8.6 2.8H15.4C19.2 2.8 22 5.6 22 9.6V11.8Z', [2, 2.8, 20, 9], ['#e0a468', '#b3753f', C.wood[2]]) +
      fill('M5 4.2C5.8 3.7 6.8 3.45 8 3.45V20.9H5ZM16 3.45C17.2 3.45 18.2 3.7 19 4.2V20.9H16Z', C.gold[0]) + fill('M5 18.6H8V20.9H5ZM16 18.6H19V20.9H16Z', C.gold[1]) + fill('M2.6 11.2H21.4V12.6H2.6Z', C.wood[2]) + SR(9.2, 8.8, 5.6, 6.6, 1.6, C.gold, .7) + fill(circ(12, 11.6, 1.1), C.gold[2]) + line('M12 12V13.4', C.gold[2], 1.1),
    info: () => `<path fill-rule="evenodd" fill="currentColor" d="${circ(12, 12, 10.4)}M12 5.2A1.7 1.7 0 0 0 12 8.6A1.7 1.7 0 0 0 12 5.2ZM12 10.2A1.6 1.6 0 0 0 10.4 11.8V17A1.6 1.6 0 0 0 13.6 17V11.8A1.6 1.6 0 0 0 12 10.2Z"/>`,
    sound: () => uP(speaker, [2.2, 4, 11, 16]) + line('M16.4 8.8A4.6 4.6 0 0 1 16.4 15.2', 'currentColor', 2.4) + line('M18.8 5.4A9.2 9.2 0 0 1 18.8 18.6', 'currentColor', 2.4, .55),
    sound_off: () => `<g opacity=".7">${uP(speaker, [2.2, 4, 11, 16])}</g>` + line('M16.6 9.2L21.8 14.8M21.8 9.2L16.6 14.8', 'currentColor', 2.6),
    crown: () => S('M3.2 18.6L1.9 8.2C1.8 7.3 2.8 6.8 3.5 7.4L7.2 10.6L11 3.9C11.4 3.1 12.6 3.1 13 3.9L16.8 10.6L20.5 7.4C21.2 6.8 22.2 7.3 22.1 8.2L20.8 18.6Z', [1.9, 3.3, 20.2, 15.3], C.gold) + SR(3, 16.6, 18, 4.6, 1.6, C.gold, .7) + fill(circ(12, 18.7, 1.4), C.red[1]) + fill(circ(7.2, 18.7, 1), C.sky[1]) + fill(circ(16.8, 18.7, 1), C.sky[1]) + fill(poly([[12, 9.4], [14, 12.4], [12, 15.2], [10, 12.4]], .6), '#fff6c4'),
    power: () => SP([[12, .9], [21.8, 6.3], [21.8, 17.7], [12, 23.1], [2.2, 17.7], [2.2, 6.3]], 2.6, C.red) + G('translate(.3 .7)', line('M7.2 12L12 7.4L16.8 12M7.2 17.4L12 12.8L16.8 17.4', C.red[2], 3, .45)) + line('M7.2 11.6L12 7L16.8 11.6M7.2 17L12 12.4L16.8 17', '#fff', 2.8),
    lantern: () => line('M8.2 6.4V5A3.8 3.8 0 0 1 15.8 5V6.4', C.gold[2], 2.7) + line('M8.2 6.4V5A3.8 3.8 0 0 1 15.8 5V6.4', C.gold[0], 1.3) +
      `<path d="M6.2 8.6H17.8L19.6 13.4L17.4 19.4H6.6L4.4 13.4Z" fill="#ffe99a" stroke="${C.gold[2]}" stroke-width="${OW}" stroke-linejoin="round"/>` + fill('M15.6 9.3H17.3L18.9 13.4L16.9 18.7H15Z', '#ffc94a') + fill('M6.7 9.3H8.4L8.9 18.7H7.1L5.1 13.4Z', '#fff8d8') + fill(poly(starPts(5, 4.7, 2.5, 12, 14), .7), '#fff') + fill(poly(starPts(5, 3.6, 1.9, 12, 14), .5), '#ff9d1f') +
      SP([[7.4, 5.8], [16.6, 5.8], [19.4, 9.6], [4.6, 9.6]], 1, C.navy, .7) + SR(5.4, 18.4, 13.2, 3.9, 1.6, C.navy, .7),
    anchor: () => { const d = 'M12 8V20.4M7.4 10.2H16.6M3 14C3.6 18 7.2 20.6 12 20.6S20.4 18 21 14'; return `<circle cx="12" cy="4.8" r="2.7" fill="none" stroke="${C.navy[2]}" stroke-width="3.7"/>` + L(d, 3, C.navy) + `<circle cx="12" cy="4.8" r="2.7" fill="none" stroke="${C.navy[1]}" stroke-width="2.4"/><circle cx="11.8" cy="4.5" r="2.7" fill="none" stroke="${C.navy[0]}" stroke-width="1.5"/>` +
      SP([[1, 15.6], [2.4, 10.6], [6.4, 14]], .7, C.navy, .5) + SP([[23, 15.6], [21.6, 10.6], [17.6, 14]], .7, C.navy, .5); },
  };

  const cache = {}, has = n => Object.prototype.hasOwnProperty.call(D, n);
  SL.icons = Object.keys(D);
  SL.icon = function (name, size, cls) {
    const ok = has(name), key = ok ? name : '?';
    const body = cache[key] || (cache[key] = ok ? D[name]() : SR(3, 3, 18, 18, 5, ['#dbe6f3', '#b4c6dc', '#8199b8']));
    const s = Number(size) > 0 ? Number(size) : 24;
    return `<svg class="ic ic-${ok ? name : 'unknown'}${cls ? ' ' + cls : ''}" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" style="display:inline-block;vertical-align:middle;flex:none;overflow:visible">${body}</svg>`;
  };

  // ---- SL.fx ---------------------------------------------------------------
  const fx = SL.fx = SL.fx || {};
  const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  // An absolute, click-through host in the layer, placed over el's centre. The layer may be scaled and rotated (the stage is):
  // three probe reads give its local axes on screen, which turns el's screen position into layer coordinates.
  function hostAt(el, layer) {
    if (!el || !el.isConnected) return null;
    const lay = layer || document.getElementById('stage') || document.body, r = el.getBoundingClientRect();
    const h = document.createElement('div'); h.className = 'fx-host'; lay.appendChild(h);
    const at = (x, y) => { h.style.left = x + 'px'; h.style.top = y + 'px'; const q = h.getBoundingClientRect(); return [q.left, q.top]; };
    const o = at(0, 0), a = at(100, 0), b = at(0, 100);
    const ax = (a[0] - o[0]) / 100, ay = (a[1] - o[1]) / 100, bx = (b[0] - o[0]) / 100, by = (b[1] - o[1]) / 100, det = ax * by - ay * bx;
    if (!det) { h.remove(); return null; }
    const dx = r.left + r.width / 2 - o[0], dy = r.top + r.height / 2 - o[1];
    at((dx * by - dy * bx) / det, (dy * ax - dx * ay) / det);
    return h;
  }
  const SHAPES = { star: poly(starPts(5, 11, 5.4), 1.4), dot: circ(12, 12, 9), shard: poly([[12, 1], [17, 12], [12, 23], [7, 12]], 1) };
  fx.burst = function (el, opts) {
    const o = Object.assign({ count: 14, colors: ['#ffb81f', '#ffe272', '#2f9bff', '#ffffff'], spread: 70, life: 750, size: 18, gravity: 26, shape: 'mix' }, opts || {});
    const h = hostAt(el, o.layer); if (!h) return;
    const still = calm(), n = Math.max(1, Math.min(60, still ? Math.min(6, o.count) : o.count)), kinds = Object.keys(SHAPES);
    let html = '';
    for (let i = 0; i < n; i++) {
      const s = o.size * (.55 + Math.random() * .75), k = SHAPES[o.shape] ? o.shape : kinds[i % 3];
      html += `<svg viewBox="0 0 24 24" width="${f(s)}" height="${f(s)}" style="left:${f(-s / 2)}px;top:${f(-s / 2)}px"><path d="${SHAPES[k]}" fill="${o.colors[i % o.colors.length]}" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
    }
    h.innerHTML = html;
    [...h.children].forEach((p, i) => {
      const a = (i + Math.random() * .8) / n * Math.PI * 2, d = o.spread * (.45 + Math.random() * .55), x = Math.cos(a) * d, y = Math.sin(a) * d, rot = Math.random() * 300 - 150;
      const T = (k, s, g) => `translate(${f(x * k)}px,${f(y * k + g)}px) rotate(${f(rot * k)}deg) scale(${s})`;
      if (!p.animate) return;
      p.animate(still ? [{ opacity: 0, transform: T(.5, 1, 0) }, { opacity: 1, transform: T(.5, 1, 0), offset: .3 }, { opacity: 0, transform: T(.5, 1, 0) }]
        : [{ opacity: 1, transform: T(0, .3, 0) }, { opacity: 1, transform: T(.8, 1, 0), offset: .6, easing: 'ease-in' }, { opacity: .2, transform: T(1, .1, o.gravity) }],
        { duration: o.life * (.75 + Math.random() * .25), easing: 'cubic-bezier(.15,.75,.35,1)', fill: 'both' });
    });
    setTimeout(() => h.remove(), o.life + 60);
  };
  fx.float = function (el, text, cls) {
    const h = hostAt(el); if (!h) return;
    const s = document.createElement('span'); s.className = 'fx-dmg' + String(cls || '').split(/\s+/).filter(Boolean).map(c => ' ' + (c.startsWith('fx-') ? c : 'fx-dmg--' + c)).join('');
    s.textContent = text; s.style.setProperty('--x', Math.round(Math.random() * 28 - 14) + 'px'); h.appendChild(s);
    setTimeout(() => h.remove(), 1000);
  };
  fx.play = function (el, cls) {
    return new Promise(done => {
      if (!el) return done();
      el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
      let t; const end = e => { if (e && e.target !== el) return; clearTimeout(t); el.removeEventListener('animationend', end); el.classList.remove(cls); done(); };
      el.addEventListener('animationend', end); t = setTimeout(end, 1500);
    });
  };
})(typeof SL !== 'undefined' ? SL : (window.SL = {}));
