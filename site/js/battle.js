/* battle.js (A) — SL.Battle: pure, seeded battle simulation. No DOM, no timers. Full event list: dev/API.md
 *   SL.Battle.create({stageId, party, seed?, stats?}) -> b     b.tick(dt) -> events   b.cast(uid)   b.setAuto(bool)   b.result()
 *   b.units b.wave b.waves b.time b.over b.auto b.phase('fight'|'gap'|'end') b.seed b.stage
 * The sim advances in fixed 0.05 s steps, so a seed gives the same fight at any frame rate.
 */
(function (root) {
  root.window = root.window || root;
  var SL = window.SL = window.SL || {};

  function mulberry(a) {
    a = a >>> 0;
    return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function advOf(a, d) {
    var E = SL.data.elements;
    if (E[a] && E[a].beats === d) return 1;
    if (E[d] && E[d].beats === a) return -1;
    return 0;
  }

  function Battle(o) {
    o = o || {};
    var D = SL.data, self = this;
    this.C = D.battle;
    this.stage = D.stage[o.stageId] || D.stages[0];
    this.seed = (o.seed === undefined || o.seed === null ? Date.now() : Number(o.seed) || 0) >>> 0;
    this.rng = mulberry(this.seed);
    this.wave = 1; this.waves = this.stage.waves.length;
    this.time = 0; this.over = null; this.auto = true; this.phase = 'fight';
    this.units = [];
    this._acc = 0; this._gap = 0; this._lock = 0; this._ev = []; this._queue = []; this._trig = []; this._started = false; this._rage = 0;
    var party = Array.isArray(o.party) ? o.party.slice(0, 5) : [];
    party.forEach(function (id, slot) {
      var h = D.hero[id];
      if (!h) return;
      var st = (o.stats && o.stats[id]) || SL.core.stats(id);
      self.units.push(self._unit('a' + slot, 'ally', h, slot, st, false));
    });
    this._allies = this.units.slice();
    this._spawn();
    this._allies.forEach(function (u) {
      var p = u.def.passive;
      if (p && p.type === 'aura') self._targets(u, p.target).forEach(function (t) { t.mods[p.k] = (t.mods[p.k] || 0) + p.v; });
      if (p && p.type === 'start') self._run(u, p.effects, [], []);
    });
  }
  var P = Battle.prototype;

  P._unit = function (uid, side, def, slot, st, boss) {
    return {
      uid: uid, side: side, id: def.id, name: def.name, el: def.el, role: def.role, slot: slot, row: slot < 2 ? 'front' : 'back', boss: !!boss,
      hp: st.hp, hpMax: st.hp, shield: 0, energy: 0, alive: true, buffs: [], gauge: this.rng() * 0.4, charge: null,
      dealt: 0, healed: 0, taken: 0, def: def, base: { atk: st.atk, def: st.def, spd: st.spd, crit: st.crit }, mods: {}, shieldT: 0, dotT: 1, low: false
    };
  };
  P._spawn = function () {
    var self = this, s = this.stage, k = s.scale, F = this.C.foe;
    var foes = s.waves[this.wave - 1].map(function (w, i) {
      var e = SL.data.enemy[w.id], b = e.base;
      return self._unit('e' + self.wave + '_' + i, 'enemy', e, w.slot, { hp: Math.round(b.hp * Math.pow(k, F.hpPow) * (e.boss ? F.bossHp : F.hp)), atk: b.atk * k * (e.boss ? F.bossAtk : F.atk), def: b.def * k, spd: b.spd, crit: b.crit }, e.boss);
    });
    this._foes = foes;
    this.units = this._allies.concat(foes);
  };
  P._stat = function (u, k) {
    var m = u.mods[k] || 0;
    for (var i = 0; i < u.buffs.length; i++) if (u.buffs[i].k === k) m += u.buffs[i].v;
    if (k === 'crit') return Math.max(0, Math.min(1, u.base.crit + m));
    if (k === 'dr') return Math.max(0, Math.min(0.7, m));
    return u.base[k] * Math.max(0.2, 1 + m);
  };
  P._has = function (u, k) { return u.buffs.some(function (b) { return b.k === k; }); };
  P._live = function (side) { return (side === 'ally' ? this._allies : this._foes).filter(function (u) { return u.alive; }); };
  P._targets = function (u, kind) {     // friendly targeting
    var L = this._live(u.side);
    if (kind === 'self') return [u];
    if (kind === 'front' || kind === 'back') return L.filter(function (x) { return x.row === kind; });
    if (kind === 'lowest') return L.sort(function (a, b) { return a.hp / a.hpMax - b.hp / b.hpMax; }).slice(0, 1);
    return L;
  };
  P._foeTargets = function (u, kind) {  // hostile targeting
    var L = this._live(u.side === 'ally' ? 'enemy' : 'ally'), self = this;
    if (!L.length) return [];
    if (kind === 'all') return L;
    var f = L.filter(function (x) { return x.row === 'front'; }), b = L.filter(function (x) { return x.row === 'back'; });
    if (kind === 'row') return f.length ? f : b;
    if (kind === 'backrow') return b.length ? b : f;
    if (kind === 'random') return [L[Math.floor(this.rng() * L.length)]];
    var taunt = L.filter(function (x) { return self._has(x, 'taunt'); });
    if (taunt.length) return [taunt[0]];
    var pool = kind === 'lowest' ? L : kind === 'back' ? (b.length ? b : f) : (f.length ? f : b);
    if (u.side === 'ally' || kind === 'lowest') return [pool.slice().sort(function (x, y) { return x.hp / x.hpMax - y.hp / y.hpMax || x.slot - y.slot; })[0]];
    var w = pool.map(function (x) { return x.role === 'guard' ? 3 : 1; }), sum = w.reduce(function (p, c) { return p + c; }, 0), r = this.rng() * sum;
    for (var i = 0; i < pool.length; i++) { r -= w[i]; if (r < 0) return [pool[i]]; }
    return [pool[pool.length - 1]];
  };

  P._damage = function (src, dst, mult, post, op) {
    var C = this.C, atk = this._stat(src, 'atk'), df = this._stat(dst, 'def'), adv = advOf(src.el, dst.el);
    var d = atk * mult * (2 * atk / (atk + 2 * df));
    if (adv === 1) d *= SL.data.advantage.good; else if (adv === -1) d *= SL.data.advantage.bad;
    if (op && op.execute && dst.hp / dst.hpMax < op.execute.hp) d *= 1 + op.execute.bonus;
    var crit = this.rng() < this._stat(src, 'crit');
    if (crit) d *= C.critMult;
    if (src.side === 'enemy') d *= 1 + 0.5 * this._rage;
    d *= (1 - this._stat(dst, 'dr')) * (0.95 + this.rng() * 0.1);
    d = Math.max(1, Math.round(d));
    var hit = { dst: dst.uid, dmg: d, crit: crit, adv: adv, kill: false };
    src.dealt += Math.min(d, dst.hp + dst.shield);
    var ab = this._hurt(dst, d, post, src);
    if (ab) hit.absorbed = ab;
    hit.kill = !dst.alive;
    return hit;
  };
  P._hurt = function (dst, d, post, src) {
    var ab = Math.min(dst.shield, d);
    dst.shield -= ab; d -= ab;
    dst.taken += ab + Math.min(d, dst.hp);
    dst.hp = Math.max(0, dst.hp - d);
    if (dst.hp <= 0) {
      dst.alive = false; dst.buffs = []; dst.shield = 0; dst.charge = null; dst.energy = 0;
      post.push({ t: 'death', uid: dst.uid });
      if (src) this._trig.push(['onKill', src]);
    } else if (!dst.low && dst.def.passive && dst.def.passive.type === 'lowHp' && dst.hp / dst.hpMax < dst.def.passive.hp) {
      dst.low = true; this._trig.push(['lowHp', dst]);
    }
    return ab;
  };
  P._energy = function (u, n) { if (u.alive) u.energy = Math.max(0, Math.min(100, u.energy + n)); };
  P._gotHit = function (list) {
    var C = this.C, seen = {}, self = this;
    list.forEach(function (u) {
      if (seen[u.uid]) return; seen[u.uid] = 1;
      self._energy(u, u.side === 'ally' ? C.energyHit : u.boss ? C.bossEnergyHit : C.enemyEnergyHit);
    });
  };
  P._heal = function (src, dst, n) {
    n = Math.round(Math.min(dst.hpMax - dst.hp, Math.max(0, n)));
    dst.hp += n; src.healed += n;
    return n;
  };
  P._buff = function (dst, k, v, dur, post) {    // same kind and sign refreshes instead of stacking
    if (!dst.alive) return;
    var old = dst.buffs.filter(function (b) { return b.k === k && (b.v < 0) === (v < 0); })[0];
    if (old) { if (Math.abs(v) > Math.abs(old.v)) old.v = v; old.t = Math.max(old.t, dur); }
    else dst.buffs.push({ k: k, v: v, t: dur });
    post.push({ t: 'buff', dst: dst.uid, k: k, v: v, dur: dur });
  };
  P._stun = function (dst, dur, post) {
    if (!dst.alive) return;
    if (dst.boss) dur *= 0.5;
    if (dst.charge) { post.push({ t: 'break', dst: dst.uid, name: dst.charge.name }); dst.charge = null; dst.energy = 0; }
    var old = dst.buffs.filter(function (b) { return b.k === 'stun'; })[0];
    if (old) old.t = Math.max(old.t, dur); else dst.buffs.push({ k: 'stun', v: 1, t: dur });
    post.push({ t: 'stun', dst: dst.uid, dur: dur });
  };
  P._run = function (u, effects, hits, post) {
    var self = this, struck = [];
    effects.forEach(function (e) {
      var i, n;
      if (e.op === 'dmg') {
        for (i = 0, n = e.hits || 1; i < n; i++) self._foeTargets(u, e.target).forEach(function (t) {
          if (!t.alive) return;
          hits.push(self._damage(u, t, e.mult, post, e)); struck.push(t);
        });
      } else if (e.op === 'heal') {
        self._targets(u, e.target).forEach(function (t) { hits.push({ dst: t.uid, heal: self._heal(u, t, self._stat(u, 'atk') * e.mult) }); });
      } else if (e.op === 'shield') {
        self._targets(u, e.target).forEach(function (t) {
          var a = Math.round(e.hp ? u.hpMax * e.hp : self._stat(u, 'atk') * e.mult), was = t.shield;
          t.shield = Math.min(Math.round(t.hpMax * 0.6), was + a); t.shieldT = e.dur;
          hits.push({ dst: t.uid, shield: t.shield - was });
        });
      } else if (e.op === 'energy') {
        self._targets(u, e.target).forEach(function (t) { self._energy(t, e.v); });
      } else {
        var seen = {}, list = e.target === 'hit' ? struck : e.op === 'debuff' ? self._foeTargets(u, e.target) : self._targets(u, e.target);
        list.forEach(function (t) {
          if (seen[t.uid]) return; seen[t.uid] = 1;
          if (e.op === 'stun') self._stun(t, e.dur, post);
          else if (e.k === 'burn' || e.k === 'regen') self._buff(t, e.k, Math.max(1, Math.round(self._stat(u, 'atk') * e.v)), e.dur, post);
          else self._buff(t, e.k, e.v, e.dur, post);
        });
      }
    });
    this._gotHit(struck);
  };
  P._flush = function () {              // passives set off by the last action
    var guard = 0, t;
    while ((t = this._trig.shift()) && guard++ < 20) {
      var u = t[1], p = u.def.passive;
      if (!u.alive || !p || p.type !== t[0]) continue;
      var hits = [], post = [];
      this._run(u, p.effects, hits, post);
      this._ev.push({ t: 'passive', src: u.uid, name: p.name, hits: hits });
      this._push(post);
    }
    this._trig = [];
  };
  P._push = function (list) { for (var i = 0; i < list.length; i++) this._ev.push(list[i]); };

  P._basic = function (u) {
    var b = u.def.basic, t = this._foeTargets(u, b.target)[0], post = [];
    if (!t) return;
    var h = this._damage(u, t, b.mult, post), ev = { t: 'attack', src: u.uid, dst: h.dst, dmg: h.dmg, crit: h.crit, adv: h.adv, kill: h.kill };
    if (h.absorbed) ev.absorbed = h.absorbed;
    this._ev.push(ev); this._push(post);
    this._energy(u, this.C.energyAct); this._gotHit([t]);
    var p = u.def.passive;
    if (p && p.type === 'basicHeal') {
      var a = this._targets(u, 'lowest')[0], n = a ? this._heal(u, a, this._stat(u, 'atk') * p.mult) : 0;
      if (n > 0) this._ev.push({ t: 'heal', src: u.uid, dst: a.uid, heal: n });
    }
    this._flush();
  };
  P._skill = function (u) {
    var s = u.def.skill, hits = [], post = [];
    u.energy = 0; u.charge = null;
    this._run(u, s.effects, hits, post);
    this._ev.push({ t: 'skill', src: u.uid, name: s.name, kind: s.kind, hits: hits });
    this._push(post);
    if (u.def.passive && u.def.passive.type === 'onCast') this._trig.push(['onCast', u]);
    this._flush();
  };
  P._wantsCast = function (u) {         // auto mode holds a heal until somebody needs it
    if (u.def.skill.kind !== 'heal') return true;
    return this._live(u.side).some(function (x) { return x.hp / x.hpMax < 0.75; });
  };
  P._ready = function (u) { return !!(u && u.alive && u.def.skill && u.energy >= 100 && !u.charge && !this._has(u, 'stun')); };

  P._checkEnd = function () {
    if (this.over || this.phase === 'gap') return !!this.over;
    if (!this._live('ally').length) return this._end('lose');
    if (!this._live('enemy').length) {
      if (this.wave >= this.waves) return this._end('win');
      this.phase = 'gap'; this._gap = this.C.waveGap; this._queue = [];
      return true;
    }
    return false;
  };
  P._end = function (r) { this.over = r; this.phase = 'end'; this._ev.push({ t: 'end', win: r === 'win' }); return true; };

  P._upkeep = function (dt) {
    var self = this;
    this.units.forEach(function (u) {
      if (!u.alive) return;
      if (u.shield > 0) { u.shieldT -= dt; if (u.shieldT <= 0) u.shield = 0; }
      var fighting = self.phase === 'fight';
      u.dotT -= dt;
      if (u.dotT <= 0) {
        u.dotT += 1;
        u.buffs.slice().forEach(function (b) {
          if (!u.alive) return;
          if (b.k === 'regen') { var n = self._heal(u, u, b.v); if (n > 0) self._ev.push({ t: 'tick', dst: u.uid, k: 'regen', heal: n }); }
          if (b.k === 'burn' && fighting) { var post = []; self._hurt(u, b.v, post, null); self._ev.push({ t: 'tick', dst: u.uid, k: 'burn', dmg: b.v, kill: !u.alive }); self._push(post); }
        });
      }
      for (var i = u.buffs.length - 1; i >= 0; i--) { u.buffs[i].t -= dt; if (u.buffs[i].t <= 0) u.buffs.splice(i, 1); }
    });
    this._flush();
  };
  P._step = function (dt) {
    var C = this.C, i, u, list;
    this.time += dt;
    this._upkeep(dt);
    if (this.phase === 'gap') {
      this._gap -= dt;
      if (this._gap <= 0) { this.wave++; this._spawn(); this.phase = 'fight'; this._ev.push({ t: 'wave', n: this.wave }); }
      return;
    }
    if (this._checkEnd()) return;
    if (this.time >= C.limit) { this._end('lose'); return; }
    var rage = this.time < C.enrageAt ? 0 : 1 + Math.floor((this.time - C.enrageAt) / 20);
    if (rage > this._rage) { this._rage = rage; this._ev.push({ t: 'enrage', n: rage }); }

    this._lock -= dt;
    if (this._lock <= 0) {              // one ally skill at a time so the view can show it
      while (this._queue.length) { u = this._find(this._queue.shift()); if (this._ready(u)) break; u = null; }
      if (!u && this.auto) { list = this._live('ally'); for (i = 0; i < list.length; i++) if (this._ready(list[i]) && this._wantsCast(list[i])) { u = list[i]; break; } }
      if (u) { this._skill(u); this._lock = C.castGap; if (this._checkEnd()) return; }
    }
    list = this.units;
    for (i = 0; i < list.length; i++) {
      u = list[i];
      if (!u.alive || this._has(u, 'stun')) continue;
      if (u.charge) {
        u.charge.t -= dt;
        if (u.charge.t <= 0) { this._skill(u); if (this._checkEnd()) return; }
        continue;
      }
      if (u.side === 'enemy' && this._ready(u)) {
        var s = u.def.skill;
        if (s.charge) { u.charge = { name: s.name, t: s.charge, dur: s.charge }; this._ev.push({ t: 'warn', src: u.uid, name: s.name, kind: s.kind, dur: s.charge }); continue; }
        this._skill(u); if (this._checkEnd()) return;
        continue;
      }
      u.gauge += dt * this._stat(u, 'spd') / 100 / C.actionSec;
      if (u.gauge >= 1) { u.gauge -= 1; this._basic(u); if (this._checkEnd()) return; }
    }
  };
  P._find = function (uid) { return this.units.filter(function (u) { return u.uid === uid; })[0] || null; };

  P.tick = function (dt) {
    this._ev = [];
    if (this.over) return this._ev;
    if (!this._started) { this._started = true; this._ev.push({ t: 'wave', n: 1 }); }
    dt = Number(dt);
    if (!(dt > 0)) return this._ev;
    this._acc += Math.min(dt, 0.5);
    while (this._acc >= this.C.step - 1e-9 && !this.over) { this._acc -= this.C.step; this._step(this.C.step); }
    return this._ev;
  };
  P.canCast = function (uid) { var u = this._find(uid); return !this.over && this.phase === 'fight' && !!u && u.side === 'ally' && this._ready(u); };
  P.cast = function (uid) {
    if (!this.canCast(uid) || this._queue.indexOf(uid) >= 0) return false;
    this._queue.push(uid);
    return true;
  };
  P.setAuto = function (v) { this.auto = !!v; };
  P.result = function () {
    var downed = this._allies.filter(function (u) { return !u.alive; }).length, win = this.over === 'win';
    var stars = !win ? 0 : downed === 0 && this.time <= this.C.star3Sec ? 3 : downed <= 1 ? 2 : 1;
    var report = this._allies.map(function (u) { return { uid: u.uid, id: u.id, dealt: Math.round(u.dealt), healed: Math.round(u.healed), taken: Math.round(u.taken), alive: u.alive }; });
    var mvp = report.slice().sort(function (a, b) { return (b.dealt + b.healed + b.taken * 0.4) - (a.dealt + a.healed + a.taken * 0.4); })[0];
    return { win: win, stars: stars, downed: downed, time: Math.round(this.time * 10) / 10, mvp: mvp ? mvp.id : null, report: report };
  };

  SL.Battle = { create: function (o) { return new Battle(o); }, advantage: advOf };
})(typeof window !== 'undefined' ? window : globalThis);
