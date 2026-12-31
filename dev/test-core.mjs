// node dev/test-core.mjs — loads data/core/battle into a fake global and checks rules, odds and balance. Exit 0 = good.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const js = join(dirname(fileURLToPath(import.meta.url)), '..', 'site', 'js');
globalThis.window = globalThis;
for (const f of ['data', 'core', 'battle']) (0, eval)(readFileSync(join(js, f + '.js'), 'utf8'));
const { data: D, core: C, Battle } = SL;

let passed = 0; const failed = [];
const ok = (c, msg) => { if (c) passed++; else failed.push(msg); };
const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const badNumber = (o, path = '') => {
  if (typeof o === 'number') return Number.isFinite(o) ? null : path;
  if (o && typeof o === 'object') for (const k in o) { if (k === 'def' && o.def && o.def.id) continue; const r = badNumber(o[k], path + '.' + k); if (r) return r; }
  return null;
};
let clock = new Date(2026, 0, 5, 9, 0, 0).getTime();
C.now = () => clock; C.rng = seeded(1);
const emitted = []; SL.emit = e => emitted.push(e);
const disk = {}; SL.store = { get: k => (k in disk ? JSON.parse(disk[k]) : null), set: (k, v) => { disk[k] = JSON.stringify(v); }, del: k => { delete disk[k]; } };

// --- data
ok(D.heroes.length === 15 && D.enemies.length === 9 && D.stages.length === 24, 'content counts');
ok(D.heroes.filter(h => h.rarity === 'SSR').length === 3 && D.heroes.filter(h => h.rarity === 'SR').length === 5, 'rarity counts');
for (const h of D.heroes) {
  ok(h.name && h.title && h.profile && h.line && h.skill.desc && h.passive.desc, 'text ' + h.id);
  ok(h.base.crit < 1, 'crit ' + h.id);
  for (const e of h.skill.effects) if ((e.op === 'dmg' || e.op === 'heal') && !h.skill.desc.includes(Math.round(e.mult * 100) + '%')) ok(false, `skill text of ${h.id} does not say ${e.mult * 100}%`);
  if (h.passive.type === 'basicHeal') ok(h.passive.desc.includes(Math.round(h.passive.mult * 100) + '%'), 'passive text ' + h.id);
}
for (const s of D.stages) {
  ok(s.waves.length >= 2 && s.waves.length <= 3 && s.boss === (s.no === 8), 'waves ' + s.id);
  for (const w of s.waves) ok(new Set(w.map(e => e.slot)).size === w.length && w.every(e => D.enemy[e.id]), 'slots ' + s.id);
  ok(!D.stages[s.idx - 1] || s.power > D.stages[s.idx - 1].power, 'power order ' + s.id);
}

// --- first run and save
ok(C.load().isNew === true, 'first load is new');
ok(C.owned().length === 3 && C.count('gem') === 3000 && C.count('ticket') === 10 && C.ap().cur === 120, 'first-run grants');
const before = JSON.stringify(SL.state); SL.state = null;
ok(C.load().isNew === false && JSON.stringify(SL.state) === before, 'save round-trip');
disk['sl-save'] = JSON.stringify({ v: 1, wallet: { gold: 'x', gem: -5 }, heroes: { tori: { lv: 999 }, ghost: {} }, party: 'no', stages: { '9-9': {} } });
C.load(); ok(!badNumber(SL.state) && C.hero('tori').lv === 50 && !C.hero('ghost') && SL.state.party.length === 5, 'damaged save is repaired');
for (const junk of ['[]', '5', 'null', '"a"']) { disk['sl-save'] = junk; ok(C.load().isNew, 'junk save ' + junk); }

// --- bad input never throws, reasons are Korean
C.reset();
for (const bad of [undefined, null, '', 'zzz', 7, {}, [], NaN, 'constructor', '__proto__']) {
  try {
    C.hero(bad); C.stats(bad); C.expToNext(bad); C.autoExpPlan(bad, bad); C.starCost(bad); C.stage(bad); C.add(bad); C.track(bad, bad); C.partyPower(bad); C.count(bad); C.shards(bad); C.setSetting('t', 1);
    C.finish(bad, bad); C.spend(bad, bad);
    for (const r of [C.useExp(bad, bad), C.starUp(bad), C.setParty(bad), C.pull(bad), C.canEnter(bad), C.enter(bad), C.sweep(bad, bad), C.claim(bad), C.setLobby(bad), C.useExp('tori', bad)]) ok(r.ok === false && /[가-힣]/.test(r.reason), 'bad input ' + String(JSON.stringify(bad)) + ' ' + JSON.stringify(r));
  } catch (e) { ok(false, 'threw on ' + String(bad) + ': ' + e.stack.split('\n').slice(0, 2)); }
}
ok(!badNumber(SL.state), 'no NaN after bad input'); ok(C.count('gem') === 3000, 'bad input is free');

// --- AP
C.reset(); C.spend('ap', 100); ok(C.ap().cur === 20 && C.ap().nextInSec === 300, 'ap spent');
clock += 301e3; ok(C.ap().cur === 21 && C.ap().nextInSec === 299, 'ap regen'); clock += 86400e3; ok(C.ap().cur === 120 && C.ap().nextInSec === 0, 'ap cap');
C.add({ k: 'ap', n: 30 }); clock += 3600e3; ok(C.ap().cur === 150, 'ap above cap stays');
clock -= 7200e3; ok(C.ap().cur === 150, 'clock moved back');

// --- heroes
C.reset(); C.add([{ k: 'exp_l', n: 200 }, { k: 'gold', n: 1e6 }]);
const plan = C.autoExpPlan('tori', 20), used = C.useExp('tori', plan.items);
ok(plan.reachLv >= 20 && plan.reachLv <= 21 && used.ok && used.lvAfter === plan.reachLv && used.gold === plan.gold, 'exp plan matches result');
const all = C.useExp('tori', { exp_l: C.count('exp_l') }); ok(all.ok && all.lvAfter === 50 && C.count('exp_l') > 0, 'no journals burned past the cap');
ok(!C.useExp('tori', { exp_s: 1 }).ok && C.expToNext('tori') === 0, 'cap refuses exp');
ok(C.starCost('tori') === 20 && !C.starUp('tori').ok, 'star needs shards'); C.add({ k: 'shard', id: 'tori', n: 260 });
for (let i = 0; i < 4; i++) ok(C.starUp('tori').ok, 'star up'); ok(C.hero('tori').star === 5 && C.hero('tori').shards === 0 && C.starCost('tori') === null, 'star max');
C.add({ k: 'shard', id: 'aria', n: 7 }); C.add({ k: 'hero', id: 'aria', n: 1 }); ok(C.hero('aria').shards === 7, 'early shards are kept');
ok(C.setParty(['tori', 'tori', 'noct', 'mimi']).ok && JSON.stringify(SL.state.party) === '["tori",null,null,"mimi",null]', 'party is cleaned');

// --- gacha
C.reset(); let ssrEvery = 0;
for (let i = 0; i < 300; i++) { C.reset(); const r = C.pull(10); if (r.ok && r.cost.k === 'free' && r.results.some(x => x.rarity === 'SSR') && C.count('gem') === 3000) ssrEvery++; }
ok(ssrEvery === 300, 'free ten always has an SSR'); ok(C.gachaInfo().cost10.k === 'ticket' && C.gachaInfo().freeTen === false, 'then tickets');
C.pull(10); ok(C.gachaInfo().cost10.k === 'gem', 'then gems'); C.pull(10); C.pull(10); ok(C.count('gem') === 0 && !C.pull(10).ok && !C.pull(1).ok, 'gems run out');
C.reset(); SL.state.gacha.freeTen = false; const save0 = C.save, emit0 = SL.emit; C.save = () => true; SL.emit = null; SL.state.wallet.ticket = 1e6;
const cnt = { R: 0, SR: 0, SSR: 0 }; let forced = 0, worst = 0, dry = 0; const N = 100000;
for (let i = 0; i < N; i++) { const atPity = SL.state.gacha.pity === 59, r = C.pull(1).results[0]; if (atPity) { forced++; ok(r.rarity === 'SSR', 'pity pull'); } else cnt[r.rarity]++; dry = r.rarity === 'SSR' ? 0 : dry + 1; worst = Math.max(worst, dry); }
const rate = k => cnt[k] / (N - forced);
ok(Math.abs(rate('SSR') - 0.03) < 0.003 && Math.abs(rate('SR') - 0.17) < 0.006 && worst === 59, `rates SSR ${rate('SSR')} SR ${rate('SR')} worst ${worst}`);
let noSr = 0; for (let i = 0; i < 5000; i++) if (!C.pull(10).results.some(x => x.rarity !== 'R')) noSr++; ok(noSr === 0, 'ten-pull floor');
C.save = save0; SL.emit = emit0;

// --- stages, sweep, missions
C.reset();
ok(C.canEnter('1-1').ok && !C.canEnter('1-2').ok, 'unlock order'); ok(!C.finish('1-1', { win: true, stars: 3 }).ok, 'finish needs enter');
C.enter('1-1'); let f = C.finish('1-1', { win: false }); ok(f.ok && !f.rewards.length && f.apRefund === 5 && C.ap().cur === 119 && !C.stage('1-1').cleared, 'loss refunds');
C.enter('1-1'); f = C.finish('1-1', { win: true, stars: 2 }); ok(f.firstClear && f.rewards.some(r => r.first) && C.stage('1-2').unlocked && !C.sweep('1-1', 1).ok, 'two stars cannot sweep');
ok(!C.finish('1-1', { win: true, stars: 3 }).ok, 'no double finish');
const apQ = C.ap().cur; C.enter('1-1'); C.load(); ok(C.ap().cur === apQ - 1 && SL.state.run === null, 'closed mid-battle');
C.enter('1-1'); f = C.finish('1-1', { win: true, stars: 3 }); ok(!f.firstClear && f.newStars && C.stage('1-1').stars === 3, 'third star');
C.enter('1-1'); C.finish('1-1', { win: true, stars: 1 }); ok(C.stage('1-1').stars === 3, 'stars never drop');
const apB = C.ap().cur, sw = C.sweep('1-1', 3); ok(sw.ok && C.ap().cur === apB - 18 && sw.rewards.length && !sw.rewards.some(r => r.first), 'sweep');
ok(!C.sweep('1-1', 11).ok && !C.sweep('1-1', 1.5).ok && !C.sweep('1-1', 0).ok, 'sweep limits');
C.sweep('1-1', 9); C.spend('ap', C.ap().cur); ok(!C.sweep('1-1', 1).ok && !C.enter('1-1').ok, 'no AP');
C.add([{ k: 'exp_l', n: 5 }, { k: 'gold', n: 9999 }]); C.useExp('tori', { exp_l: 5 });
let ms = C.missions(); ok(ms.filter(m => m.type === 'daily').length === 5 && ms.filter(m => m.type === 'daily').every(m => m.done), 'dailies done ' + ms.filter(m => m.type === 'daily' && !m.done).map(m => m.id));
const gem0 = C.count('gem'); ok(C.claim('d_clear').ok && C.count('gem') === gem0 + 40 && !C.claim('d_clear').ok, 'claim once'); C.claimAll(); ok(C.claimable() === 0 && !C.claimAll().ok, 'claim all');
clock += 86400e3; ms = C.missions(); ok(ms.filter(m => m.type === 'daily').every(m => !m.claimed) && ms[0].done && !ms[1].done, 'daily reset');
C.dev.clearTo('3-8'); D.heroes.forEach(h => C.dev.setHero(h.id, { lv: 50, star: 5 })); C.track('pull', 50); SL.state.captain.lv = 10;
ok(C.missions().filter(m => m.type === 'feat').every(m => m.done), 'every achievement can be done'); C.claimAll(); ok(C.missions().filter(m => m.type === 'feat').every(m => m.claimed), 'every achievement can be claimed');
ok(emitted.includes('change'), 'change is emitted');

// --- battle rules
C.reset(); D.heroes.forEach(h => C.dev.setHero(h.id, { lv: 20 }));
const P = ['brina', 'tori', 'marin', 'flare', 'noct'];
const play = (o, dt = 0.1) => { const b = Battle.create(o), ev = []; let guard = 0; while (!b.over && guard++ < 20000) ev.push(...b.tick(dt)); return { b, ev }; };
const a1 = play({ stageId: '2-8', party: P, seed: 5 }, 0.016), a2 = play({ stageId: '2-8', party: P, seed: 5 }, 0.1);
ok(JSON.stringify(a1.ev) === JSON.stringify(a2.ev) && a1.ev.length > 50, 'same seed, same fight at any frame rate');
ok(a1.ev[0].t === 'wave' && a1.ev[a1.ev.length - 1].t === 'end' && a1.ev.some(e => e.t === 'warn'), 'event order and boss warning');
const man = Battle.create({ stageId: '1-8', party: P, seed: 3 }); man.setAuto(false); let early = false, casts = 0;
for (let i = 0; i < 3000 && !man.over; i++) { for (const e of man.tick(0.05)) if (e.t === 'skill' && e.src[0] === 'a') { casts++; if (!early) ok(false, 'cast without order'); } const r = man.units.find(u => u.side === 'ally' && man.canCast(u.uid)); if (r && man.time > 12) { early = true; man.cast(r.uid); } }
ok(casts > 0 && !man.cast('nope') && !man.cast('e1_0'), 'manual casting');
let breaks = 0; for (let s = 0; s < 60; s++) breaks += play({ stageId: '1-8', party: P, seed: s }).ev.filter(e => e.t === 'break').length; ok(breaks > 0, 'stun breaks a boss charge');
for (const h of D.heroes) { const r = play({ stageId: '2-5', party: ['dona', 'tori', h.id === 'dona' || h.id === 'tori' ? null : h.id], seed: 1 }); ok(!badNumber(r.ev) && r.ev.some(e => e.t === 'skill' && e.name === h.skill.name), 'skill fires ' + h.id); }
ok(Battle.create({ stageId: 'x', party: null }).tick(0.1).length > 0, 'empty party ends');

// --- balance: 20 seeded accounts x 10 fights per stage; roster = free ten + pulls the player can afford by then
const NAT = [1, 1, 1, 2, 3, 3, 4, 4, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 12, 12, 13, 13];          // party exp only
const LV = [1, 1, 1, 2, 3, 3, 4, 5, 7, 8, 9, 10, 12, 13, 14, 16, 18, 20, 22, 23, 25, 28, 32, 38];   // spends journals
const accounts = []; C.save = () => true; SL.emit = null;
for (let a = 0; a < 20; a++) { C.rng = seeded(500 + a); C.reset(); C.pull(10); const base = JSON.stringify(SL.state); C.pull(10); C.pull(10); C.pull(10); accounts.push([base, JSON.stringify(SL.state)]); }
const table = []; let maxT = 0, nan = null;
const trial = (s, lv, late) => {
  let w = 0, st = 0, t = 0, pw = 0;
  for (let a = 0; a < 20; a++) {
    SL.state = JSON.parse(accounts[a][late ? 1 : 0]);
    for (const h of Object.values(SL.state.heroes)) { h.lv = lv; if (late) while (h.star < 5 && h.shards >= D.star.cost[h.star]) { h.shards -= D.star.cost[h.star]; h.star++; } }
    const party = C.autoParty(); pw += C.partyPower(party);
    for (let k = 0; k < 10; k++) {
      const { b, ev } = play({ stageId: s.id, party, seed: a * 100 + k }, 0.5), r = b.result();
      if (!b.over) failed.push('endless battle ' + s.id); nan = nan || badNumber(ev) || badNumber(b.units); maxT = Math.max(maxT, r.time);
      w += r.win; st += r.stars; t += r.time;
    }
  }
  return { win: w / 2, stars: st / 200, t: t / 200, pw: pw / 20 };
};
for (const s of D.stages) table.push([s, trial(s, NAT[s.idx], false), trial(s, LV[s.idx], s.idx >= 8)]);
ok(!nan, 'NaN in battle ' + nan); ok(maxT <= D.battle.limit + 0.1, 'time limit');
for (const [s, n, g] of table) {
  if (s.chapter === 1) ok(n.win >= 90, `${s.id} new player ${n.win}%`);
  ok(g.win >= 60, `${s.id} grown player ${g.win}%`); ok(g.t >= 18 && g.t <= 95, `${s.id} length ${g.t}`);
}
ok(table[12][1].win <= 60, '2-5 is a wall without levelling: ' + table[12][1].win); ok(table[23][1].win === 0, '3-8 needs growth');

console.log(`gacha 100k: SSR ${(rate('SSR') * 100).toFixed(2)}%  SR ${(rate('SR') * 100).toFixed(2)}%  (pity-forced ${forced}, longest dry run ${worst})`);
console.log('stage | no levelling: lv power win% | levelled: lv power win% stars sec | recommended');
for (const [s, n, g] of table) console.log(`${s.id} | ${String(NAT[s.idx]).padStart(2)} ${String(Math.round(n.pw)).padStart(5)} ${String(Math.round(n.win)).padStart(3)}% | ${String(LV[s.idx]).padStart(2)} ${String(Math.round(g.pw)).padStart(5)} ${String(Math.round(g.win)).padStart(3)}% ${g.stars.toFixed(1)} ${g.t.toFixed(0).padStart(3)}s | ${s.power}`);
console.log(`${passed} checks passed, ${failed.length} failed`);
[...new Set(failed)].slice(0, 30).forEach(m => console.log('  FAIL ' + m));
process.exit(failed.length ? 1 : 0);
