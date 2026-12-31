/* core.js (A) — SL.state (the save, plain JSON) and SL.core (every rule that changes it). Full shapes: dev/API.md
 * Save      load() save() reset() setSetting(k,v) setName(s) setLobby(heroId)
 * Heroes    hero(id) owned() shards(id) stats(id,{lv,star}?) partyPower(ids?) expToNext(id) useExp(id,items) autoExpPlan(id,lv)
 *           starCost(id) canStarUp(id) starUp(id) setParty(arr) autoParty()
 * Gacha     gachaInfo() pull(n)
 * Stages    stage(id) nextStage() canEnter(id) enter(id) finish(id,{win,stars}) canSweep(id,times) sweep(id,times) starTotal(chapter?)
 * Wallet    ap() count(k,id?) add(reward|[..]) spend(k,n) captain()
 * Missions  missions() claim(id) claimAll() claimable() track(ev,n)
 * Test help dev.clearTo(stageId) dev.setHero(id,{lv,star}) dev.rich()
 * Every mutation saves and emits 'change'. Nothing throws on bad input: {ok:false, reason:'짧은 문장'}.
 */
(function (root) {
  root.window = root.window || root;
  var SL = window.SL = window.SL || {};
  var KEY = 'sl-save', VERSION = 1, D = SL.data;
  var WALLET = ['gold', 'gem', 'ticket', 'exp_s', 'exp_m', 'exp_l'], ITEMS = ['exp_s', 'exp_m', 'exp_l'];
  var mem = {};
  var C = SL.core = { rng: Math.random, now: function () { return Date.now(); } };

  // ---------- storage ----------
  function sget(k) { return SL.store ? SL.store.get(k) : (mem[k] === undefined ? null : JSON.parse(mem[k])); }
  function sset(k, v) { if (SL.store) SL.store.set(k, v); else mem[k] = JSON.stringify(v); }
  function int(v, lo, hi, dflt) { v = Math.floor(Number(v)); if (!isFinite(v)) return dflt === undefined ? lo : dflt; return Math.max(lo, hi === undefined ? v : Math.min(hi, v)); }
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function obj(v) { return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function no(reason) { return { ok: false, reason: reason }; }
  function today() { var d = new Date(C.now()); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function def(id) { return typeof id === 'string' && own(D.hero, id) ? D.hero[id] : null; }
  function sdef(id) { return typeof id === 'string' && own(D.stage, id) ? D.stage[id] : null; }

  function fresh() {
    var s = {
      v: VERSION, created: C.now(), captain: { name: '선장', lv: 1, exp: 0 }, wallet: {}, ap: { n: D.ap.max, t: C.now() },
      heroes: {}, shardBox: {}, party: D.start.party.slice(), lobby: D.start.lobby, stages: {}, run: null,
      gacha: { pity: 0, total: 0, freeTen: true }, daily: { date: '', counts: {}, claimed: {} }, feat: { counts: {}, claimed: {} },
      settings: { auto: true, speed: 1 }, flags: {}
    };
    WALLET.forEach(function (k) { s.wallet[k] = D.start[k] || 0; });
    D.start.heroes.forEach(function (id) { s.heroes[id] = { id: id, lv: 1, exp: 0, star: 1, shards: 0 }; });
    return s;
  }
  // migrations[n] turns a version n save into version n+1
  var migrations = {};
  function counts(o) { var r = {}; o = obj(o); for (var k in o) r[k] = int(o[k], 0); return r; }
  function flagsOf(o) { var r = {}; o = obj(o); for (var k in o) if (o[k]) r[k] = o[k]; return r; }
  function repair(raw) {                 // a damaged save keeps everything that still makes sense
    var s = fresh(), r = raw;
    s.created = int(r.created, 0, undefined, s.created);
    var cp = obj(r.captain);
    s.captain = { name: String(cp.name || '선장').slice(0, 8), lv: int(cp.lv, 1, D.captain.maxLv), exp: int(cp.exp, 0) };
    WALLET.forEach(function (k) { s.wallet[k] = int(obj(r.wallet)[k], 0); });
    s.ap = { n: int(obj(r.ap).n, 0, undefined, D.ap.max), t: int(obj(r.ap).t, 0, undefined, C.now()) };
    var hs = obj(r.heroes);
    for (var id in hs) if (def(id)) { var h = obj(hs[id]); s.heroes[id] = { id: id, lv: int(h.lv, 1, D.exp.maxLv), exp: int(h.exp, 0), star: int(h.star, 1, D.star.max), shards: int(h.shards, 0) }; }
    var sb = counts(r.shardBox); for (id in sb) if (def(id)) s.shardBox[id] = sb[id];
    s.party = cleanParty(r.party, s.heroes) || s.party;
    if (own(s.heroes, r.lobby)) s.lobby = r.lobby;
    var st = obj(r.stages); for (id in st) if (sdef(id)) s.stages[id] = { stars: int(obj(st[id]).stars, 1, 3), clears: int(obj(st[id]).clears, 1) };
    var run = obj(r.run); s.run = sdef(run.id) ? { id: run.id, ap: int(run.ap, 0, 99) } : null;
    var g = obj(r.gacha); s.gacha = { pity: int(g.pity, 0, D.gacha.pityMax - 1), total: int(g.total, 0), freeTen: g.freeTen !== false };
    var dy = obj(r.daily); s.daily = { date: String(dy.date || ''), counts: counts(dy.counts), claimed: flagsOf(dy.claimed) };
    var ft = obj(r.feat); s.feat = { counts: counts(ft.counts), claimed: flagsOf(ft.claimed) };
    for (var k in obj(r.settings)) s.settings[k] = r.settings[k];
    s.flags = flagsOf(r.flags);
    return s;
  }
  function S() { if (!SL.state) C.load(); return SL.state; }
  function commit() { C.save(); if (SL.emit) SL.emit('change'); }

  C.load = function () {
    var raw = null;
    try { raw = sget(KEY); } catch (e) { raw = null; }
    var isNew = !raw || typeof raw !== 'object' || Array.isArray(raw);
    if (isNew) SL.state = fresh();
    else {
      var v = int(raw.v, 1);
      while (v < VERSION) { if (migrations[v]) raw = migrations[v](raw) || raw; v++; }
      SL.state = repair(raw);
      if (SL.state.run) { SL.state.ap.n += Math.max(0, SL.state.run.ap - 1); SL.state.run = null; }   // closed mid-battle: same as a loss
    }
    rollDaily(); regen(); commit();
    return { isNew: isNew };
  };
  C.save = function () { if (!SL.state) return false; try { sset(KEY, SL.state); return true; } catch (e) { return false; } };
  C.reset = function () { SL.state = fresh(); rollDaily(); commit(); };
  C.setSetting = function (k, v) { S().settings[k] = v; commit(); };
  C.setName = function (n) { n = String(n === undefined || n === null ? '' : n).trim().slice(0, 8); if (!n) return no('이름을 적어 주세요'); S().captain.name = n; commit(); return { ok: true }; };
  C.setLobby = function (id) { if (!C.hero(id)) return no('아직 만나지 못한 별잡이예요'); S().lobby = id; commit(); return { ok: true }; };

  // ---------- wallet ----------
  function regen() {
    var a = SL.state.ap, now = C.now(), step = D.ap.regenSec * 1000;
    if (a.n >= D.ap.max || a.t > now) { a.t = now; return; }
    var n = Math.floor((now - a.t) / step);
    if (n > 0) { a.n += n; a.t += n * step; if (a.n >= D.ap.max) { a.n = D.ap.max; a.t = now; } }
  }
  C.ap = function () {
    var a = S().ap; regen();
    return { cur: a.n, max: D.ap.max, nextInSec: a.n >= D.ap.max ? 0 : Math.max(1, Math.ceil(D.ap.regenSec - (C.now() - a.t) / 1000)) };
  };
  C.count = function (k, id) { S(); if (k === 'ap') return C.ap().cur; if (k === 'shard') return C.shards(id); return own(SL.state.wallet, k) ? SL.state.wallet[k] : 0; };
  function give(r) {                     // no save; returns what a hero reward turned into
    if (!r || typeof r !== 'object') return null;
    var s = S(), n = int(r.n === undefined ? 1 : r.n, 0);
    if (r.k === 'ap') { regen(); s.ap.n += n; }
    else if (own(s.wallet, r.k)) s.wallet[r.k] += n;
    else if (r.k === 'shard' && def(r.id)) { if (own(s.heroes, r.id)) s.heroes[r.id].shards += n; else s.shardBox[r.id] = (s.shardBox[r.id] || 0) + n; }
    else if (r.k === 'hero' && def(r.id)) {
      if (own(s.heroes, r.id)) { var d = D.gacha.dup[def(r.id).rarity] * Math.max(1, n); s.heroes[r.id].shards += d; return { isNew: false, shards: d }; }
      s.heroes[r.id] = { id: r.id, lv: 1, exp: 0, star: 1, shards: s.shardBox[r.id] || 0 }; delete s.shardBox[r.id];
      return { isNew: true, shards: 0 };
    }
    return null;
  }
  C.add = function (r) { S(); (Array.isArray(r) ? r : [r]).forEach(give); commit(); };
  function take(k, n) {
    var s = S();
    if (k === 'ap') { regen(); if (s.ap.n < n) return false; s.ap.n -= n; return true; }
    if (!own(s.wallet, k) || s.wallet[k] < n) return false;
    s.wallet[k] -= n; return true;
  }
  C.spend = function (k, n) { n = Number(n); if (!(n >= 0) || n !== Math.floor(n)) return false; if (!take(k, n)) return false; if (k === 'ap') bump('ap', n); commit(); return true; };
  C.captain = function () { var c = S().captain; return { name: c.name, lv: c.lv, exp: c.exp, need: c.lv >= D.captain.maxLv ? 0 : D.captain.need(c.lv), max: c.lv >= D.captain.maxLv }; };
  function captainExp(n) {
    var c = S().captain, from = c.lv, rewards = [];
    if (c.lv >= D.captain.maxLv) return null;
    c.exp += n;
    while (c.lv < D.captain.maxLv && c.exp >= D.captain.need(c.lv)) { c.exp -= D.captain.need(c.lv); c.lv++; rewards = rewards.concat(D.captain.rewards); }
    if (c.lv >= D.captain.maxLv) c.exp = 0;
    if (c.lv === from) return null;
    rewards = merge(rewards); rewards.forEach(give);
    return { from: from, to: c.lv, rewards: rewards };
  }
  function merge(list) {
    var out = [], at = {};
    list.forEach(function (r) { var key = r.k + ':' + (r.id || '') + (r.first ? '!' : ''); if (own(at, key)) at[key].n += r.n; else out.push(at[key] = clone(r)); });
    return out;
  }

  // ---------- heroes ----------
  C.hero = function (id) { var s = S(); return def(id) && own(s.heroes, id) ? clone(s.heroes[id]) : null; };
  C.owned = function () { var s = S(); return D.heroes.filter(function (h) { return own(s.heroes, h.id); }).map(function (h) { return clone(s.heroes[h.id]); }); };
  C.shards = function (id) { var s = S(); if (!def(id)) return 0; return own(s.heroes, id) ? s.heroes[id].shards : s.shardBox[id] || 0; };
  C.stats = function (id, at) {
    var h = def(id);
    if (!h) return { hp: 0, atk: 0, def: 0, spd: 0, crit: 0, power: 0 };
    var i = C.hero(id) || { lv: 1, star: 1 }; at = at || {};
    var lv = int(at.lv === undefined ? i.lv : at.lv, 1, D.exp.maxLv), star = int(at.star === undefined ? i.star : at.star, 1, D.star.max);
    var m = (1 + h.growth * (lv - 1)) * (1 + D.star.bonus * (star - 1)), b = h.base;
    var r = { hp: Math.round(b.hp * m), atk: Math.round(b.atk * m), def: Math.round(b.def * m), spd: b.spd, crit: b.crit };
    r.power = Math.round((r.atk * 3 + r.hp * 0.5 + r.def * 2.5) * Math.sqrt(r.spd / 100) * (1 + r.crit * 0.5));
    return r;
  };
  C.partyPower = function (ids) {
    return (Array.isArray(ids) ? ids : S().party).reduce(function (p, id) { return p + (C.hero(id) ? C.stats(id).power : 0); }, 0);
  };
  C.expToNext = function (id) { var h = C.hero(id); return !h || h.lv >= D.exp.maxLv ? 0 : D.exp.need(h.lv) - h.exp; };
  function heroExp(h, n) {
    var from = h.lv;
    if (h.lv >= D.exp.maxLv) return 0;
    h.exp += n;
    while (h.lv < D.exp.maxLv && h.exp >= D.exp.need(h.lv)) { h.exp -= D.exp.need(h.lv); h.lv++; }
    if (h.lv >= D.exp.maxLv) h.exp = 0;
    if (h.lv > from) bump('levelup', h.lv - from);
    return h.lv - from;
  }
  function expLeft(h, to) { var n = -h.exp; for (var l = h.lv; l < to; l++) n += D.exp.need(l); return Math.max(0, n); }
  C.useExp = function (id, items) {
    var s = S(), h = def(id) && own(s.heroes, id) ? s.heroes[id] : null, exp = 0, bad = null, use = {};
    if (!h) return no('아직 만나지 못한 별잡이예요');
    if (h.lv >= D.exp.maxLv) return no('이미 최고 레벨이에요');
    items = obj(items);
    var room = expLeft(h, D.exp.maxLv);
    ITEMS.slice().reverse().forEach(function (k) {   // big journals first; none are burned past the level cap
      var n = int(items[k], 0);
      if (n > s.wallet[k]) bad = '항해 일지가 모자라요';
      n = Math.min(n, Math.max(0, Math.ceil((room - exp) / D.exp.items[k])));
      use[k] = n; exp += n * D.exp.items[k];
    });
    if (bad) return no(bad);
    if (!exp) return no('쓸 항해 일지를 골라 주세요');
    var gold = Math.ceil(exp * D.exp.goldPerExp);
    if (!take('gold', gold)) return no('금화가 모자라요');
    ITEMS.forEach(function (k) { s.wallet[k] -= use[k]; });
    var before = h.lv; heroExp(h, exp); commit();
    return { ok: true, lvBefore: before, lvAfter: h.lv, used: use, gold: gold, exp: exp };
  };
  C.autoExpPlan = function (id, target) {      // cheapest journals that reach the target, or as far as the stock allows
    var s = S(), h = C.hero(id), plan = { exp_s: 0, exp_m: 0, exp_l: 0 };
    if (!h) return { items: plan, gold: 0, reachLv: 0 };
    target = int(target, h.lv, D.exp.maxLv, h.lv);
    var budget = Math.floor(s.wallet.gold / D.exp.goldPerExp), need = expLeft(h, target), got = 0, I = D.exp.items;
    if (target <= h.lv) return { items: plan, gold: 0, reachLv: h.lv };
    ['exp_l', 'exp_m', 'exp_s'].forEach(function (k) {
      var n = Math.max(0, Math.min(s.wallet[k], Math.floor((need - got) / I[k]), Math.floor((budget - got) / I[k])));
      plan[k] = n; got += n * I[k];
    });
    if (got < need) ITEMS.some(function (k) { if (plan[k] < s.wallet[k] && got + I[k] <= budget) { plan[k]++; got += I[k]; } return got >= need; });
    ITEMS.slice().reverse().forEach(function (k) { while (plan[k] > 0 && got - I[k] >= need) { plan[k]--; got -= I[k]; } });
    var lv = h.lv, e = h.exp + got;
    while (lv < D.exp.maxLv && e >= D.exp.need(lv)) { e -= D.exp.need(lv); lv++; }
    return { items: plan, gold: Math.ceil(got * D.exp.goldPerExp), reachLv: lv };
  };
  C.starCost = function (id) { var h = C.hero(id); return !h || h.star >= D.star.max ? null : D.star.cost[h.star]; };
  C.canStarUp = function (id) {
    var h = C.hero(id);
    if (!h) return no('아직 만나지 못한 별잡이예요');
    if (h.star >= D.star.max) return no('이미 별을 모두 밝혔어요');
    if (h.shards < D.star.cost[h.star]) return no('인연 조각이 모자라요');
    return { ok: true };
  };
  C.starUp = function (id) {
    var c = C.canStarUp(id); if (!c.ok) return c;
    var h = S().heroes[id], from = h.star;
    h.shards -= D.star.cost[from]; h.star++; bump('starup', 1); commit();
    return { ok: true, from: from, to: h.star };
  };
  function cleanParty(arr, heroes) {
    if (!Array.isArray(arr)) return null;
    var seen = {}, out = [0, 1, 2, 3, 4].map(function (i) { var id = arr[i]; if (!def(id) || !own(heroes, id) || seen[id]) return null; seen[id] = 1; return id; });
    return out.some(Boolean) ? out : null;
  }
  C.setParty = function (arr) {
    var p = cleanParty(arr, S().heroes);
    if (!p) return no('별잡이를 한 명 이상 태워 주세요');
    SL.state.party = p; commit();
    return { ok: true, party: p.slice() };
  };
  C.autoParty = function () {                  // a suggestion only; call setParty to apply it
    var pool = C.owned().map(function (h) { return { id: h.id, role: def(h.id).role, p: C.stats(h.id).power }; }).sort(function (a, b) { return b.p - a.p; });
    var out = [null, null, null, null, null];
    function pick(slot, roles) {
      for (var i = 0; i < pool.length; i++) if (!roles || roles.indexOf(pool[i].role) >= 0) { out[slot] = pool.splice(i, 1)[0].id; return; }
    }
    pick(0, ['guard']); pick(1, ['striker']); pick(2, ['healer']);
    if (!out[0]) pick(0, ['striker']);
    if (!out[1]) pick(1, ['guard']);
    pick(3, ['ranger', 'mage']); pick(4, ['ranger', 'mage']);
    for (var i = 0; i < 5; i++) if (!out[i]) pick(i);
    return out;
  };

  // ---------- gacha ----------
  C.gachaInfo = function () {
    var s = S(), G = D.gacha, w = s.wallet;
    return {
      cost1: w.ticket >= 1 ? { k: 'ticket', n: 1 } : { k: 'gem', n: G.gem1 },
      cost10: s.gacha.freeTen ? { k: 'free', n: 0 } : w.ticket >= 10 ? { k: 'ticket', n: 10 } : { k: 'gem', n: G.gem10 },
      pity: s.gacha.pity, pityMax: G.pityMax, rates: clone(G.rates), freeTen: s.gacha.freeTen, total: s.gacha.total
    };
  };
  function draw(floor) {
    var g = SL.state.gacha, R = D.gacha.rates, x = C.rng(), rar;
    if (floor === 'SSR' || g.pity + 1 >= D.gacha.pityMax) rar = 'SSR';
    else if (floor === 'SR') rar = x < R.SSR / (R.SSR + R.SR) ? 'SSR' : 'SR';
    else rar = x < R.SSR ? 'SSR' : x < R.SSR + R.SR ? 'SR' : 'R';
    g.pity = rar === 'SSR' ? 0 : g.pity + 1; g.total++;
    var pool = D.heroes.filter(function (h) { return h.rarity === rar; });
    var id = pool[Math.min(pool.length - 1, Math.floor(C.rng() * pool.length))].id, got = give({ k: 'hero', id: id, n: 1 });
    return { id: id, rarity: rar, isNew: got.isNew, shards: got.shards };
  }
  C.pull = function (n) {
    n = Number(n);
    if (n !== 1 && n !== 10) return no('한 번이나 열 번만 부를 수 있어요');
    var info = C.gachaInfo(), cost = n === 1 ? info.cost1 : info.cost10, free = cost.k === 'free', out = [];
    if (!free && !take(cost.k, cost.n)) return no('별조각이 모자라요');
    function has(r) { return out.some(function (x) { return x.rarity === r; }); }
    for (var i = 0; i < n; i++) {
      var floor = i < 9 ? null : free && !has('SSR') ? 'SSR' : !has('SSR') && !has('SR') ? 'SR' : null;
      out.push(draw(floor));
    }
    if (free) SL.state.gacha.freeTen = false;
    bump('pull', n); commit();
    return { ok: true, results: out, cost: cost };
  };

  // ---------- stages ----------
  C.stage = function (id) {
    var d = sdef(id), s = S();
    if (!d) return null;
    var c = own(s.stages, id) ? s.stages[id] : null, prev = D.stages[d.idx - 1];
    return { def: d, unlocked: !prev || own(s.stages, prev.id), cleared: !!c, stars: c ? c.stars : 0 };
  };
  C.nextStage = function () { for (var i = 0; i < D.stages.length; i++) if (!own(S().stages, D.stages[i].id)) return D.stages[i].id; return D.stages[D.stages.length - 1].id; };
  C.starTotal = function (ch) { var s = S(), n = 0; for (var id in s.stages) if (!ch || D.stage[id].chapter === Number(ch)) n += s.stages[id].stars; return n; };
  C.canEnter = function (id) {
    var st = C.stage(id);
    if (!st) return no('없는 스테이지예요');
    if (!st.unlocked) return no('앞 스테이지를 먼저 완료해 주세요');
    if (!S().party.some(Boolean)) return no('별잡이를 한 명 이상 태워 주세요');
    if (C.ap().cur < st.def.ap) return no('행동력이 모자라요');
    return { ok: true };
  };
  C.enter = function (id) {
    var c = C.canEnter(id); if (!c.ok) return c;
    var ap = D.stage[id].ap;
    take('ap', ap); bump('ap', ap);
    SL.state.run = { id: id, ap: ap }; commit();
    return { ok: true };
  };
  function rollDrops(d, times) {
    var out = [];
    for (var i = 0; i < times; i++) d.drops.forEach(function (r) {
      if (r.chance !== undefined && C.rng() >= r.chance) return;
      out.push(r.id ? { k: r.k, id: r.id, n: r.n } : { k: r.k, n: r.n });
    });
    return merge(out);
  }
  function partyExp(n) {
    var ups = [];
    S().party.forEach(function (id) { if (!id) return; var h = SL.state.heroes[id], from = h.lv; if (heroExp(h, n)) ups.push({ id: id, from: from, to: h.lv }); });
    return ups;
  }
  C.finish = function (id, r) {
    var d = sdef(id), s = S(), empty = { ok: false, rewards: [], firstClear: false, expGained: 0, levelUps: [], captainLvUp: null, stars: 0, newStars: false, apRefund: 0 };
    r = obj(r);
    if (!d || !s.run || s.run.id !== id) { empty.reason = '진행 중인 항해가 없어요'; return empty; }
    var paid = s.run.ap; s.run = null; empty.ok = true;
    if (!r.win) {                              // a lost voyage gives back all but 1 AP
      empty.apRefund = Math.max(0, paid - 1); regen(); s.ap.n += empty.apRefund; commit();
      return empty;
    }
    var old = own(s.stages, id) ? s.stages[id] : null, stars = int(r.stars, 1, 3), first = !old, rewards = [];
    if (first) rewards = d.first.map(function (x) { x = clone(x); x.first = true; return x; });
    if (stars === 3 && (!old || old.stars < 3)) rewards = rewards.concat(D.stars3.map(function (x) { x = clone(x); x.first = true; return x; }));
    rewards = merge(rewards.concat(rollDrops(d, 1)));
    rewards.forEach(give);
    s.stages[id] = { stars: Math.max(stars, old ? old.stars : 0), clears: (old ? old.clears : 0) + 1 };
    var ups = partyExp(d.heroExp), cap = captainExp(paid * D.captain.expPerAp);
    bump('clear', 1); commit();
    return { ok: true, rewards: rewards, firstClear: first, expGained: d.heroExp, levelUps: ups, captainLvUp: cap, stars: stars, newStars: !old || stars > old.stars, apRefund: 0 };
  };
  C.canSweep = function (id, times) {
    var st = C.stage(id); times = Number(times === undefined ? 1 : times);
    if (!st) return no('없는 스테이지예요');
    if (!(times >= 1 && times <= 10 && times === Math.floor(times))) return no('소탕은 한 번에 1~10번 할 수 있어요');
    if (st.stars < 3) return no('별 3개로 완료하면 소탕할 수 있어요');
    if (C.ap().cur < st.def.ap * times) return no('행동력이 모자라요');
    return { ok: true };
  };
  C.sweep = function (id, times) {
    times = times === undefined ? 1 : times;
    var c = C.canSweep(id, times); if (!c.ok) { c.rewards = []; return c; }
    times = Number(times);
    var d = D.stage[id], ap = d.ap * times, rewards = rollDrops(d, times);
    take('ap', ap); bump('ap', ap); rewards.forEach(give);
    SL.state.stages[id].clears += times;
    var ups = partyExp(d.heroExp * times), cap = captainExp(ap * D.captain.expPerAp);
    bump('sweep', times); bump('clear', times); commit();
    return { ok: true, rewards: rewards, expGained: d.heroExp * times, levelUps: ups, captainLvUp: cap };
  };

  // ---------- missions ----------
  function rollDaily() {
    var s = SL.state, t = today();
    if (s.daily.date === t) return false;
    s.daily = { date: t, counts: { login: 1 }, claimed: {} };
    s.feat.counts.login = (s.feat.counts.login || 0) + 1;
    return true;
  }
  function bump(ev, n) {
    rollDaily();
    var s = SL.state;
    s.daily.counts[ev] = (s.daily.counts[ev] || 0) + n;
    s.feat.counts[ev] = (s.feat.counts[ev] || 0) + n;
  }
  C.track = function (ev, n) { n = n === undefined ? 1 : int(n, 0); if (!ev || typeof ev !== 'string' || !n) return; S(); if (ev === 'login') { if (rollDaily()) commit(); return; } bump(ev, n); commit(); };
  function progress(m) {
    var s = SL.state;
    if (m.stat === 'stage') return own(s.stages, m.arg) ? 1 : 0;
    if (m.stat === 'stars') return C.starTotal();
    if (m.stat === 'owned') return Object.keys(s.heroes).length;
    if (m.stat === 'captain') return s.captain.lv;
    if (m.stat === 'maxLv' || m.stat === 'maxStar') return Object.keys(s.heroes).reduce(function (p, id) { return Math.max(p, s.heroes[id][m.stat === 'maxLv' ? 'lv' : 'star']); }, 0);
    return s.feat.counts[m.stat] || 0;
  }
  C.missions = function () {
    var s = S(); if (rollDaily()) C.save();
    function row(type, m, cur, claimed) { cur = Math.min(cur, m.goal); return { id: m.id, type: type, text: m.text, cur: cur, goal: m.goal, done: cur >= m.goal, claimed: !!claimed, rewards: clone(m.rewards) }; }
    return D.missions.daily.map(function (m) { return row('daily', m, s.daily.counts[m.ev] || 0, s.daily.claimed[m.id]); })
      .concat(D.missions.feat.map(function (m) { return row('feat', m, progress(m), s.feat.claimed[m.id]); }));
  };
  function claimOne(m) { (m.type === 'daily' ? SL.state.daily : SL.state.feat).claimed[m.id] = 1; m.rewards.forEach(give); }
  C.claim = function (id) {
    var m = C.missions().filter(function (x) { return x.id === id; })[0];
    if (!m) return no('없는 임무예요');
    if (m.claimed) return no('이미 받은 보상이에요');
    if (!m.done) return no('아직 끝나지 않은 임무예요');
    claimOne(m); commit();
    return { ok: true, rewards: m.rewards };
  };
  C.claimable = function () { return C.missions().filter(function (m) { return m.done && !m.claimed; }).length; };
  C.claimAll = function () {
    var list = C.missions().filter(function (m) { return m.done && !m.claimed; }), all = [];
    if (!list.length) return { ok: false, reason: '받을 보상이 없어요', rewards: [] };
    list.forEach(function (m) { claimOne(m); all = all.concat(m.rewards); }); commit();
    return { ok: true, rewards: merge(all) };
  };

  // ---------- helpers for screenshots and tests (never call from game UI) ----------
  C.dev = {
    clearTo: function (id) { var d = sdef(id); if (!d) return false; S(); for (var i = 0; i <= d.idx; i++) SL.state.stages[D.stages[i].id] = { stars: 3, clears: 1 }; commit(); return true; },
    setHero: function (id, o) { if (!def(id)) return false; o = o || {}; var s = S(), h = s.heroes[id] || { id: id, lv: 1, exp: 0, star: 1, shards: 0 }; h.lv = int(o.lv, 1, D.exp.maxLv, h.lv); h.star = int(o.star, 1, D.star.max, h.star); h.shards = int(o.shards, 0, undefined, h.shards); s.heroes[id] = h; commit(); return true; },
    rich: function () { S(); WALLET.forEach(function (k) { SL.state.wallet[k] = k === 'gold' ? 9999999 : 99999; }); SL.state.ap.n = D.ap.max; commit(); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
