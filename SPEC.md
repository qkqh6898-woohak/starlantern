# 별빛 정원 (Starlight Garden; first named 별등 항해단 / Starlantern Voyagers) — shared brief for every agent

## What this is
A brand-new, original Korean mobile web game: a **collection RPG** (recruit heroines by gacha, raise them, form a party of 5, clear stages in auto battles). The owner wants it to look like a finished, published collection RPG — the level of the game-UI and character works in a Korean game-art portfolio gallery. Plain HTML + CSS + JavaScript, no build step, no libraries, no network calls. Phone held sideways.

It is NOT a copy of any existing game: no existing game's names, characters, logos, UI shapes or art. Genre conventions only.

## Where
- Project root: `C:\LLM\starlantern`. Game files: `site/`. Tools and tests: `dev/`. Art sources: `art/`.
- Never touch anything outside this folder (other games live in `C:\LLM\theia-wt`, `C:\LLM\geargarden`, `Documents\Codex\...` — hands off). Do not install or download anything. No git commands.
- Preview: `node dev/serve.mjs 8810` serves `site/` at http://127.0.0.1:8810/ . The lead keeps it running; if it is down you may start it in the background, never on another port in the 8798-8804 range.

## World and tone
The sky sea: bright blue sky, floating islands, white clouds, airships. A night fog (밤안개) swallowed the lighthouses. The player is the captain (선장) of the airship 루미나호. The crew are girls called 별잡이 (star catchers) who carry star lanterns. Each chapter is an island whose lighthouse the crew relights.
Tone: bright, hopeful, a little whimsical. UI text is Korean, short and plain (해요체 for sentences, noun phrases for labels). No English in visible UI except tiny decorative micro labels (e.g. `CREW NO.03`, `STAGE 1-4`).

## The look (binding)
Bright "sky harbor" style. The owner dislikes dark navy screens, thin line icons and cramped small cards.
- Backgrounds are bright illustrations. Panels are frosted glass: white/ice-blue translucent (`rgba(255,255,255,.78)` to `.92`), 1px white inner border, soft blue shadow, corner radius 14 (small parts 10). Dark navy (`#17335c`) text on light panels; white text only on coloured buttons/plates.
- One focal thing per screen (character art, the battlefield, the gacha lantern), one primary action, quiet secondary controls.
- Primary button: sunny gold-orange gradient, white bold label, 3px darker bottom edge (raised, pressable; goes down 2px on press). Secondary: sky-blue gradient. Ghost: white glass. Danger: coral.
- Rarity: R = sky blue / silver, SR = violet, SSR = gold with a slow shimmer. Card frames, name plates and gacha effects use these.
- Elements: 불꽃 fire `#ff6b4a`, 물결 water `#2f9bff`, 바람 wind `#22c08a`, 빛 light `#ffb81f`, 어둠 dark `#8b5cf6`.
- Icons: filled, two-tone, rounded (never thin outline icons). All from `SL.icon(name)`.
- Craft details: small micro labels in a spaced caps font, tick rulers under gauges, diamond markers, hairline dividers, slanted (skewed -8deg) name plates, star pips. Numbers use tabular figures.
- Big art: hero cards show the art down to the card's bottom edge; info sits on a translucent strip over it. Never crop a character's head.
- Motion: 120-220ms ease-out for UI; buttons, cards and popups have enter animations; idle "breathing" bob on standing characters. Respect `prefers-reduced-motion`.
- Readable on a phone: no text under 11px, touch targets 40px+, nothing clipped or overlapping at 844x390 and 740x360.

## Screen model
- Logical stage: height **390**, width `W` between 700 and 950 (CSS var `--W`, also `SL.W`), computed from the viewport aspect; the stage is scaled with a CSS transform to fill the viewport. If the viewport is portrait, the stage is rotated 90deg so the game is always landscape. Layouts must work for W = 700..950: anchor to edges with flex/absolute, never assume 844.
- DOM: `#app > #stage > (#screen, #overlay, #toast)`. Screens render into `#screen`; popups go to `#overlay`.
- Fonts: system only — `"Pretendard","Noto Sans KR","Malgun Gothic",system-ui,sans-serif`. No web fonts, no external URLs of any kind.
- Storage: `localStorage` may be blocked (sandboxed frame). All storage access goes through `SL.store` (try/catch + memory fallback).

## Files and owners (edit only your own files)
```
site/index.html            F   loads css then js in the order below
site/css/kit.css           F   tokens + shared components (binding for everyone)
site/css/fx.css            D   reusable effect keyframes/classes
site/css/meta.css          B   lobby, crew, hero, party, quest, settings
site/css/adv.css           C   world, stage popup, battle, result, gacha
site/js/app.js             F   SL namespace, events, store, stage scaling, router, asset paths, helpers
site/js/icons.js           D   SL.icon(name, size?) -> SVG markup string
site/js/sfx.js             D   SL.sfx.play(name), SL.sfx.setOn(bool), SL.sfx.bgm(name|null)
site/js/data.js            A   SL.data: heroes, skills, enemies, chapters, gacha, missions, constants
site/js/core.js            A   SL.core + SL.state: save, economy, heroes, party, gacha, stages, missions
site/js/battle.js          A   SL.Battle: pure battle simulation (no DOM)
site/js/ui-common.js       F   SL.ui: topbar, heroCard, face, modal, toast, confirm, rewards
site/js/ui-lobby.js ui-crew.js ui-hero.js ui-party.js ui-quest.js   B
site/js/ui-world.js ui-battle.js ui-result.js ui-gacha.js           C
site/js/main.js            F   boot: load save, first-run flow, go('lobby')
```
Script load order: app, icons, sfx, data, core, battle, ui-common, ui-* , main. Plain `<script>` tags (no modules), everything hangs off the global `SL`. Each file starts with a short comment block documenting what it exports.

## Shared runtime (F implements in app.js / ui-common.js)
```
SL.on(evt, fn) -> off()      SL.emit(evt, data)          // 'change' fires after any state mutation
SL.store.get(key) / set(key, value) / del(key)           // JSON, safe
SL.h(tag, attrs, ...children) -> Element                 // class, style obj, on* handlers, html: raw markup
SL.$(sel, root?)   SL.num(n) -> '12,345'   SL.clamp   SL.rand(a,b)   SL.wait(ms)
SL.screen(name, { enter(root, params), leave() })        // register
SL.go(name, params?)   SL.back()   SL.current            // 180ms cross-fade; history stack
SL.asset.char(id, 'full'|'card'|'face')  SL.asset.enemy(id)  SL.asset.bg(name)   // -> URL string
SL.ui.topbar({ title, back, currencies:['ap','gold','gem'] }) -> Element   // live-updating
SL.ui.heroCard(heroId, { size:'s'|'m'|'l', level, stars, dim, badge, onClick }) -> Element
SL.ui.face(heroId, { size, ring }) -> Element            // round portrait
SL.ui.modal({ title, body, buttons:[{label, kind, onClick}], closable, wide }) -> { el, close() }
SL.ui.toast(text)    SL.ui.confirm(text, okLabel?) -> Promise<boolean>
SL.ui.rewards(list, { title }) -> Promise               // reward popup; list items = Reward (below)
SL.ui.rewardChip(reward) -> Element                      // small icon + amount
SL.ui.elBadge(el)  SL.ui.roleBadge(role)  SL.ui.rarityTag(rarity)  SL.ui.stars(n, max=5) -> Element
```
kit.css classes are named `k-*` (`k-panel`, `k-btn k-btn--primary|sky|ghost|danger`, `k-tabs`, `k-chip`, `k-gauge`, `k-plate`, `k-micro`, `k-card`, `k-badge`, `k-scroll`, `k-grid`, `k-divider`, `k-tag`, ...). F documents every class at the top of kit.css; B and C build only from these plus their own screen CSS.

## Game content (A writes data.js; names below are fixed because art is made for them)
Elements `fire water wind light dark`. Advantage (+25% damage dealt, -15% the other way): fire > wind > water > fire; light and dark each deal +25% to the other.
Roles: `guard` 수호 (tank, front), `striker` 돌격 (melee, front), `ranger` 사격 (ranged, back), `mage` 마도 (area, back), `healer` 치유 (back).

| id | 이름 | 칭호 | 등급 | 속성 | 역할 |
|---|---|---|---|---|---|
| aria | 아리아 | 새벽의 조타수 | SSR | light | striker |
| noct | 녹티아 | 밤안개의 마녀 | SSR | dark | mage |
| marin | 마린 | 산호 물결의 무녀 | SSR | water | healer |
| flare | 플레아 | 불꽃 포수 | SR | fire | ranger |
| sylph | 실피 | 바람길 정찰병 | SR | wind | ranger |
| brina | 브리나 | 빙하 방패 | SR | water | guard |
| luce | 루체 | 등대지기 | SR | light | healer |
| ember | 엠버 | 잿불 검사 | SR | fire | striker |
| mimi | 미미 | 갑판 요리사 | R | fire | healer |
| tori | 토리 | 돛대 파수꾼 | R | wind | striker |
| nemo | 네모 | 잠수 정비사 | R | water | mage |
| pico | 피코 | 별지도 서기 | R | light | mage |
| kuro | 쿠로 | 그림자 선원 | R | dark | striker |
| dona | 도나 | 화물 수호자 | R | wind | guard |
| yoru | 요루 | 밤배 등불지기 | R | dark | ranger |

Each hero: basic attack, one active skill (needs 100 energy; name, short description, effect), one passive, a 2-3 sentence profile, one lobby voice line. Skills should differ in kind (single nuke, area, multi-hit, heal, shield, buff, debuff, stun).
Enemies (fog creatures): `fogling` 안개 방울, `fogbat` 안개 박쥐, `foghound` 안개 늑대, `fogknight` 녹슨 갑옷, `fogmage` 등불 도둑, `fogcrab` 암초 게. Bosses: `boss_kraken` 안개 크라켄 (ch.1), `boss_wraith` 밤안개 선장 (ch.2), `boss_dragon` 폭풍 비룡 (ch.3).
Chapters: 1 `새벽 항구섬` (bg `battle1`), 2 `산호 폐허섬` (bg `battle2`), 3 `폭풍 성채섬` (bg `battle3`). 8 stages each (`1-1` .. `3-8`), 2-3 waves, the 8th is the boss. Other backgrounds: `lobby`, `gacha`, `world`.

Economy: `gold` 금화, `gem` 별조각, `ap` 행동력 (max 120, +1 per 5 min), exp items `exp_s|exp_m|exp_l` 항해 일지 (소/중/대), `ticket` 모집권, per-hero `shard` 인연 조각.
Reward object: `{ k:'gold'|'gem'|'ap'|'exp_s'|'exp_m'|'exp_l'|'ticket'|'shard'|'hero', id?, n }`.
Gacha: 1 pull = 150 gem or 1 ticket; 10 pulls = 1500 gem with at least one SR+; SSR 3%, SR 17%, R 80%; guaranteed SSR at 60 pulls without one (counter shown). A duplicate becomes shards (SSR 40, SR 15, R 5). Star-up 1->5 costs 20/40/80/120 shards; each star +12% stats. Hero level max 50, raised with exp items + gold; heroes in the party also gain exp from battles.
First run: the captain gets `tori`, `mimi`, `yoru`, 3,000 gem, 10 tickets, some exp items, and a free first 10-pull that guarantees one SSR. A new player must be able to clear chapter 1 with the starters plus that pull, hit a wall around 2-5 without levelling, and finish 3-8 after reasonable levelling/star-ups.
Stage stars: 1 = win, 2 = win with at most one ally down, 3 = win with none down within 90 s. 3-star stages can be swept (소탕) without playing. Missions: 5 daily (reset by local date) + about 10 achievements.

## Core API (A implements; keep these names, add more if useful, document all at the top of core.js)
```
SL.state                               // the save object (plain JSON). SL.core.load() / save() / reset()
SL.core.hero(id) -> {id, lv, exp, star, shards} | null       SL.core.owned() -> [inst]
SL.core.stats(id) -> {hp, atk, def, spd, crit, power}        SL.core.partyPower(ids?) -> number
SL.core.expToNext(id), SL.core.useExp(id, {exp_s, exp_m, exp_l}) -> {ok, reason, lvBefore, lvAfter}
SL.core.autoExpPlan(id, targetLv) -> {items, gold, reachLv}
SL.core.starCost(id) -> number|null      SL.core.starUp(id) -> {ok, reason}
SL.state.party = [id|null x5]            // slots 0,1 front row; 2,3,4 back row
SL.core.setParty(arr)   SL.core.autoParty() -> arr
SL.core.gachaInfo() -> {cost1, cost10, pity, pityMax, rates, freeTen}
SL.core.pull(n) -> {ok, reason, results:[{id, rarity, isNew, shards}]}
SL.core.stage(id) -> {def, unlocked, cleared, stars}         SL.core.canEnter(id) -> {ok, reason}
SL.core.enter(id) -> {ok, reason}        // spends AP
SL.core.finish(id, {win, stars}) -> {rewards, firstClear, expGained, levelUps:[{id, from, to}], captainLvUp}
SL.core.sweep(id, times) -> {ok, reason, rewards}
SL.core.ap() -> {cur, max, nextInSec}    SL.core.add(reward | [reward])    SL.core.spend(k, n) -> bool
SL.core.missions() -> [{id, type:'daily'|'feat', text, cur, goal, done, claimed, rewards}]   SL.core.claim(id)
SL.core.track(event, n)                  // mission counters: 'clear','pull','levelup','sweep','login',...
```
`reason` values are short Korean sentences ready to show in a toast.

## Battle API (A implements in battle.js; C renders it)
Pure simulation, deterministic for a given seed, no DOM, no timers — the view drives it.
```
const b = SL.Battle.create({ stageId, party:[id|null x5], seed? })
b.units -> [{ uid, side:'ally'|'enemy', id, name, el, role, slot, row:'front'|'back', boss,
              hp, hpMax, shield, energy (0..100), alive, buffs:[{k, v, t}] }]
b.wave, b.waves, b.time, b.over (null|'win'|'lose'), b.auto
b.tick(dtSec) -> events[]          // the view calls this every frame with dt * speed (dt capped at 0.1)
b.cast(uid) -> boolean             // player fires a ready skill (queued, resolves on the next tick)
b.setAuto(bool)                    // auto = allies cast as soon as ready; enemies always auto
b.result() -> { win, stars, downed, time }
```
Events (plain objects, in order): `{t:'wave', n}`, `{t:'attack', src, dst, dmg, crit, adv:1|0|-1, kill}`, `{t:'skill', src, name, kind, hits:[{dst, dmg?, heal?, shield?, crit?, adv?, kill?}]}`, `{t:'buff', dst, k, v, dur}`, `{t:'stun', dst, dur}`, `{t:'death', uid}`, `{t:'end', win}`.
Rules: each unit fills an action gauge by `spd`; when full it basic-attacks (front row is targeted first; rangers/mages may hit the back row per skill). Acting gives +25 energy, being hit +10. A full battle should last 30-75 s at 1x.
`dev/test-core.mjs` (node, no deps) loads the js files into a fake global and checks: gacha rates over 100k pulls, pity, save round-trip, every stage simulated 200 times with a plausible party (no infinite battles, win rates sensible), no NaN anywhere.

## Icons and sounds (D)
`SL.icon(name, size=24)` returns an inline `<svg>` string (filled two-tone, `currentColor` only where a single colour makes sense; otherwise fixed colours). Required names:
menu `adventure recruit crew party quest settings shop mail`; currency `gold gem ap ticket exp_s exp_m exp_l shard`; elements `fire water wind light dark`; roles `guard striker ranger mage healer`; misc `star star_empty lock back close check plus minus auto speed pause play sweep sword shield heart bolt skull flag chest info sound sound_off crown power lantern anchor`.
`SL.sfx.play(name)`: WebAudio-synthesised, short and soft, no audio files. Names: `tap confirm cancel open close pull reveal_r reveal_sr reveal_ssr hit crit skill heal shield death win lose levelup star coin`. `SL.sfx.bgm('lobby'|'battle'|null)` a gentle generated loop (optional, off by default if it cannot sound pleasant). Audio starts only after the first user gesture; a setting toggles it (`SL.store` key `sl-sound`).
`site/css/fx.css`: reusable classes — `fx-pop`, `fx-fade-up`, `fx-shake`, `fx-flash`, `fx-float` (idle bob), `fx-shimmer` (SSR sweep), `fx-glow`, `fx-spin`, damage-number float `fx-dmg`, plus a tiny `SL.fx.burst(el, opts)` particle helper appended to icons.js or sfx.js is fine.

## Art files (the lead makes them; placeholders with the final names already exist)
`assets/char/{id}_full.webp` transparent, 800x1200, feet at the bottom, whole body. `{id}_card.webp` transparent 480x640 (head to waist). `{id}_face.webp` transparent 200x200.
`assets/enemy/{id}.webp` transparent 512x512 (bosses 768x768), facing left.
`assets/bg/{lobby,gacha,world,battle1,battle2,battle3}.webp` 1900x780, use `background-size: cover`.
Heroes face right-ish / front; in battle allies stand on the left, enemies on the right.
Do not generate, download or hand-draw replacement artwork. Decorative shapes in CSS/SVG are fine.

## Checking your work (required for UI agents)
`node dev/shotcdp.mjs <steps.json> <outDir> --url http://127.0.0.1:8810/ --w 844 --h 390` takes real screenshots through headless Edge (step format at the top of the file; every run starts from an empty save, so drive state through `SL.core` in `eval` steps). Put your step files in `dev/shots-<you>.json`, pictures in `dev/shots/<you>/`. Then LOOK at the PNGs with the Read tool and iterate. Check 844x390 and 740x360, and one very wide 950x390-ish (`--w 932 --h 430`). The tool must print `page errors: 0`.
Look for: overlap, clipped or wrapped text, text under 11px, targets under 40px, empty/disabled/selected/long-name states, things that only work at 844.

## Report back (under 300 words)
Files written; what you verified and how (capture file names); what is not verified or left undone; anything the next agent must know.
