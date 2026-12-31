/* sfx.js (owner: D) - all sound is synthesised with WebAudio; no audio files.
   SL.sfx.play(name)        tap confirm cancel open close pull reveal_r reveal_sr reveal_ssr hit crit skill heal shield death win lose levelup star coin
   SL.sfx.names             that list
   SL.sfx.setOn(bool) / isOn()        master switch, default on, saved as SL.store 'sl-sound'
   SL.sfx.bgm('lobby'|'battle'|null)  choose the generated loop; it is only heard when music is on
   SL.sfx.setMusic(bool) / musicOn()  music switch, default OFF, saved as SL.store 'sl-music'
   SL.sfx.render(name) -> Promise<AudioBuffer>   dev only: offline render, to measure a sound
   The AudioContext is made on the first user gesture. Calls before that, unknown names and blocked audio are ignored silently. */
(function (SL) {
  'use strict';
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null, bus = null, unlockAt = 0, on = null, music = null, song = null, songTimer = 0, songPos = 0, songNext = 0, songBus = null, songBusName = null, voices = 0;
  const last = {};
  const read = (k, d) => { try { const v = SL.store && SL.store.get(k); return typeof v === 'boolean' ? v : d; } catch (e) { return d; } };
  const write = (k, v) => { try { SL.store && SL.store.set(k, v); } catch (e) { } };
  const isOn = () => on === null ? read('sl-sound', true) : on, musicOn = () => music === null ? read('sl-music', false) : music;

  // master: gain -> compressor -> out, with a quiet echo send for the sparkly sounds
  function makeBus(c) {
    const out = c.createGain(), comp = c.createDynamicsCompressor(), send = c.createGain(), dl = c.createDelay(.5), fb = c.createGain(), lp = c.createBiquadFilter();
    out.gain.value = .8; comp.threshold.value = -16; comp.ratio.value = 5; out.connect(comp); comp.connect(c.destination);
    dl.delayTime.value = .13; fb.gain.value = .32; lp.type = 'lowpass'; lp.frequency.value = 3200;
    send.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(out);
    const len = c.sampleRate, noise = c.createBuffer(1, len, c.sampleRate), d = noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return { c, out, send, noise };
  }
  // envelope: quick attack, exponential fall, then stop and disconnect
  function env(b, src, tail, t, a, d, v, echo, dest) {
    const g = b.c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(v * .04, t + a + d); g.gain.linearRampToValueAtTime(0, t + a + d + .02);
    tail.connect(g); g.connect(dest || b.out); let s = null;
    if (echo) { s = b.c.createGain(); s.gain.value = echo; g.connect(s); s.connect(b.send); }
    src.start(t); src.stop(t + a + d + .03); voices++;
    src.onended = () => { voices--; g.disconnect(); if (s) s.disconnect(); };
  }
  // tone: f -> f2 (Hz) over the length
  function tone(b, o) {
    const osc = b.c.createOscillator(), t = b.t0 + (o.t || 0), a = o.a || .005; osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t); if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + a + o.d * (o.glide || 1));
    let tail = osc; if (o.lp) { tail = b.c.createBiquadFilter(); tail.type = 'lowpass'; tail.frequency.value = o.lp; osc.connect(tail); }
    env(b, osc, tail, t, a, o.d, o.v, o.echo, o.dest);
  }
  function hiss(b, o) {
    const s = b.c.createBufferSource(), flt = b.c.createBiquadFilter(), t = b.t0 + (o.t || 0), a = o.a || .004; s.buffer = b.noise; s.loop = true;
    flt.type = o.type || 'bandpass'; flt.Q.value = o.q || .8; flt.frequency.setValueAtTime(o.f, t); if (o.f2) flt.frequency.exponentialRampToValueAtTime(o.f2, t + a + o.d);
    s.connect(flt); env(b, s, flt, t, a, o.d, o.v, o.echo, o.dest);
  }
  const N = m => 440 * Math.pow(2, (m - 69) / 12); // MIDI note -> Hz
  // bell: sine + soft octave-and-a-fifth partial
  const bell = (b, m, t, d, v, echo) => { tone(b, { f: N(m), t, d, v, echo }); tone(b, { f: N(m) * 3, t, d: d * .4, v: v * .16 }); };
  const warm = (b, m, t, d, v) => tone(b, { f: N(m), t, d, v, a: .012, type: 'triangle', lp: 2400 });

  const S = {
    tap: b => tone(b, { f: 880, f2: 640, d: .06, v: .22 }),
    confirm: b => { bell(b, 76, 0, .11, .22); bell(b, 83, .07, .2, .24, .2); },
    cancel: b => { warm(b, 72, 0, .08, .24); warm(b, 67, .06, .13, .22); },
    open: b => { hiss(b, { f: 500, f2: 2400, d: .15, a: .04, v: .12 }); tone(b, { f: 420, f2: 760, d: .15, a: .02, v: .15 }); },
    close: b => { hiss(b, { f: 2200, f2: 420, d: .13, a: .02, v: .1 }); tone(b, { f: 700, f2: 390, d: .12, a: .01, v: .14 }); },
    pull: b => { hiss(b, { f: 300, f2: 3600, d: .24, a: .3, v: .16, echo: .2 }); tone(b, { f: 196, f2: 784, d: .2, a: .32, v: .2, type: 'triangle', lp: 1800, glide: .6 }); bell(b, 88, .42, .16, .13, .4); },
    reveal_r: b => { bell(b, 79, 0, .14, .2); bell(b, 84, .08, .24, .2, .25); },
    reveal_sr: b => { [74, 78, 81, 86].forEach((m, i) => bell(b, m, i * .07, .24, .2, .3)); hiss(b, { f: 5200, d: .3, a: .05, v: .025, type: 'highpass' }); },
    reveal_ssr: b => { [72, 76, 79, 84, 88, 91].forEach((m, i) => bell(b, m, i * .055, .26, .19, .45)); [96, 100, 103].forEach((m, i) => bell(b, m, .33 + i * .05, .16, .09, .5)); warm(b, 48, 0, .5, .26); hiss(b, { f: 6500, d: .4, a: .12, v: .03, type: 'highpass' }); },
    hit: b => { tone(b, { f: 210, f2: 70, d: .1, v: .5 }); hiss(b, { f: 900, f2: 300, d: .06, v: .28, type: 'lowpass' }); },
    crit: b => { tone(b, { f: 300, f2: 65, d: .16, v: .55 }); hiss(b, { f: 3400, f2: 900, d: .11, v: .34 }); tone(b, { f: 1560, f2: 980, d: .12, v: .12, type: 'triangle' }); },
    skill: b => { hiss(b, { f: 600, f2: 3200, d: .16, a: .12, v: .2 }); tone(b, { f: 330, f2: 990, d: .14, a: .12, v: .2, type: 'triangle', lp: 2600, glide: .5 }); bell(b, 81, .2, .22, .16, .35); },
    heal: b => [76, 79, 83].forEach((m, i) => tone(b, { f: N(m), t: i * .075, d: .24, a: .03, v: .17, echo: .3 })),
    shield: b => { tone(b, { f: 392, f2: 415, d: .26, a: .015, v: .22, type: 'triangle', lp: 1500 }); tone(b, { f: 1175, d: .3, v: .09, echo: .25 }); tone(b, { f: 1662, d: .2, v: .05 }); },
    death: b => { tone(b, { f: 330, f2: 82, d: .38, a: .01, v: .3, type: 'triangle', lp: 1200 }); hiss(b, { f: 900, f2: 180, d: .34, a: .03, v: .14, type: 'lowpass' }); },
    win: b => { [[72, 0], [76, .1], [79, .2], [84, .32]].forEach(([m, t], i) => { warm(b, m, t, i === 3 ? .3 : .12, .24); bell(b, m + 12, t, i === 3 ? .3 : .1, .08, .3); }); [67, 72, 76].forEach(m => warm(b, m, .32, .3, .12)); },
    lose: b => [[69, 0, .16], [65, .14, .18], [60, .3, .3]].forEach(([m, t, d]) => warm(b, m, t, d, .24)),
    levelup: b => { [67, 71, 74, 79].forEach((m, i) => bell(b, m + 5, i * .06, i === 3 ? .32 : .12, .21, i === 3 ? .35 : 0)); tone(b, { f: 262, f2: 523, d: .28, a: .03, v: .13, type: 'triangle', lp: 1600 }); },
    star: b => { bell(b, 91, 0, .22, .18, .4); tone(b, { f: 392, f2: 330, d: .07, v: .22, type: 'triangle' }); },
    coin: b => { bell(b, 88, 0, .06, .15); bell(b, 93, .055, .2, .17, .15); },
  };

  function unlock() {
    if (!AC) return;
    try {
      if (!ctx) { ctx = new AC(); bus = makeBus(ctx); unlockAt = performance.now(); }
      if (ctx.state !== 'running' && !document.hidden) { unlockAt = performance.now(); const p = ctx.resume(); if (p && p.then) p.then(syncSong, () => { }); }
      syncSong();
    } catch (e) { ctx = null; bus = null; }
  }
  ['pointerdown', 'touchend', 'keydown'].forEach(e => window.addEventListener(e, unlock, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (!ctx) return; try { const p = document.hidden ? ctx.suspend() : ctx.resume(); if (p && p.then) p.then(syncSong, () => { }); } catch (e) { } });

  function play(name) {
    if (!ctx || !Object.prototype.hasOwnProperty.call(S, name) || !isOn() || document.hidden) return;
    const now = performance.now();
    if (ctx.state !== 'running' && now - unlockAt > 400) return; // a stopped clock would pile sounds up and release them together
    if (now - (last[name] || -1e9) < 40 || voices > 48) return;
    last[name] = now;
    try { S[name](Object.assign({ t0: ctx.currentTime + .005 }, bus)); } catch (e) { }
  }

  // ---- music: slow pads and a sparse music box, 8 bars, notes of the chord only ----
  const SONGS = {
    lobby: { beat: .72, vol: .5, bars: [[48, 64, 67, 71], [45, 64, 67, 72], [41, 60, 64, 69], [43, 62, 65, 69], [48, 64, 67, 71], [40, 62, 67, 71], [41, 60, 64, 69], [43, 60, 62, 67]], tune: [2, -1, 3, -1, 1, -1, -1, 2] },
    battle: { beat: .46, vol: .5, bars: [[45, 60, 64, 67], [41, 60, 64, 69], [48, 60, 64, 67], [43, 59, 62, 67], [45, 60, 64, 67], [41, 60, 64, 69], [43, 59, 62, 67], [43, 60, 62, 67]], tune: [1, 2, -1, 3, 1, 2, 3, -1], pulse: true },
  };
  function songStep(b, s, i, dest) { // one eighth note
    const bar = s.bars[(i >> 3) % s.bars.length], k = i % 8, e = s.beat / 2, long = s.beat * 4;
    if (k === 0) { bar.slice(1).forEach(m => tone(b, { f: N(m), a: long * .35, d: long * .75, v: .035, type: 'triangle', lp: 900, dest })); tone(b, { f: N(bar[0]), a: .06, d: long * .8, v: .11, dest }); }
    if (s.pulse && k % 2 === 0) tone(b, { f: N(bar[0] + (k === 4 ? 7 : 0)), a: .01, d: e * 1.3, v: .07, type: 'triangle', lp: 700, dest });
    const n = s.tune[(k + ((i >> 3) % 2) * 3) % 8]; if (n > 0) tone(b, { f: N(bar[n] + 12), a: .008, d: .9, v: .04, dest });
  }
  function syncSong() {
    const want = song && ctx && ctx.state === 'running' && isOn() && musicOn() ? song : null;
    if (want === songBusName) return;
    if (songBus) { const g = songBus; g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0, ctx.currentTime, .25); setTimeout(() => g.disconnect(), 1500); songBus = null; }
    clearInterval(songTimer); songBusName = want; if (!want) return;
    const s = SONGS[want]; songBus = ctx.createGain(); songBus.gain.value = s.vol; songBus.connect(bus.out); songPos = 0; songNext = ctx.currentTime + .1;
    songTimer = setInterval(() => { // look-ahead scheduler
      if (songNext < ctx.currentTime - 1) songNext = ctx.currentTime + .05;
      while (songNext < ctx.currentTime + .35) { songStep(Object.assign({ t0: songNext }, bus), s, songPos++, songBus); songNext += s.beat / 2; }
    }, 120);
  }

  SL.sfx = {
    names: Object.keys(S), play, isOn, musicOn,
    setOn(v) { on = !!v; write('sl-sound', on); syncSong(); if (bus) bus.out.gain.setTargetAtTime(on ? .8 : 0, ctx.currentTime, .03); },
    setMusic(v) { music = !!v; write('sl-music', music); syncSong(); },
    bgm(name) { song = name && Object.prototype.hasOwnProperty.call(SONGS, name) ? name : null; syncSong(); },
    render(name) { // sounds: 2.1 s, starting at 0.5 s; 'bgm:lobby' / 'bgm:battle': one full loop
      const s = String(name).startsWith('bgm:') && SONGS[name.slice(4)], len = s ? s.beat * 32 : 2.1, c = new OfflineAudioContext(1, Math.ceil(44100 * len), 44100), b = makeBus(c), v0 = voices;
      if (s) { const g = c.createGain(); g.gain.value = s.vol; g.connect(b.out); for (let i = 0; i < 64; i++) songStep(Object.assign({ t0: i * s.beat / 2 }, b), s, i, g); }
      else S[name](Object.assign({ t0: .5 }, b)); // the compressor needs a moment of silence to settle, as in the live context
      return c.startRendering().then(r => { voices = v0; return r; });
    },
  };
})(typeof SL !== 'undefined' ? SL : (window.SL = {}));
