# 별등 항해단: data / core / battle API

Order: `app.js`, `data.js`, `core.js`, `battle.js`. Test: `node dev/test-core.mjs`.
Failures return `{ok:false, reason}`; `reason` is Korean and ready for `SL.ui.toast`. Every mutation saves and emits `'change'`.
**Reward**: `{k:'gold'|'gem'|'ap'|'exp_s'|'exp_m'|'exp_l'|'ticket'|'shard'|'hero', id?, n, first?:true}`. `id` for shard/hero. `first` = first-clear or first-3-star bonus.

## SL.data (read only)
- `label`: `.el[el]` `.role[r]` `.roleDesc[r]` `.rarity[r]` `.cur[k]` `.curDesc[k]` `.stat[hp|atk|def|spd|crit|power]` `.row[front|back]` `.buff[k]` `.skillKind[kind]`
- `heroes[]`, `hero[id]`: `{no, id, name, title, en, rarity, el, role, base:{hp,atk,def,spd,crit}, growth, basic:{name}, skill:{name,kind,desc,effects}, passive:{name,desc,type,...}, profile, line}`
- `enemies[]`, `enemy[id]`: `{id, name, el, role, row, boss, title? (bosses), desc, base, basic, skill|null, passive|null}`
- `chapters[]`: `{id:1..3, name, en, bg, desc, clear (line after the boss), boss:enemyId, stages[]}`
- `stages[]`, `stage['1-1']`: `{id, chapter, no, idx, name, desc, bg, boss:bool, bossId, ap, lv (enemy level to show), power (recommended), waves:[[{id,slot}]], enemies:[unique ids], first:[Reward], drops:[Reward + chance?], heroExp}`. A drop without `chance` is certain.
- `gacha {name, desc, rates, pityMax, gem1, gem10, ticket1, ticket10, dup}`; `exp {maxLv, items:{exp_s:100, exp_m:500, exp_l:2000}, goldPerExp, need(lv)}`; `star {max, cost:{1:20,2:40,3:80,4:120}, bonus}`; `ap {max, regenSec}`; `stars3` (bonus for the first 3 stars); `battle` (tuning; `star3Sec` 90, `limit` 180)
- Skill kinds: `nuke area multi heal shield buff debuff stun`

## SL.core
| call | returns |
|---|---|
| `load()` | `{isNew}`. Also refunds a battle that was cut off (all but 1 AP) |
| `save()` `reset()` `setSetting(k,v)` | |
| `setName(text)` `setLobby(heroId)` | `{ok, reason}` |
| `count(k, id?)` | amount of any currency or item; `ap` and `shard` (with id) work too |
| `ap()` | `{cur, max, nextInSec}`; cur can exceed max. Regen has no event, so poll it |
| `add(reward or [reward])` / `spend(k,n)` | none / `bool` |
| `captain()` | `{name, lv, exp, need, max}` |
| `hero(id)` / `owned()` | copy of `{id, lv, exp, star, shards}` or null / array in CREW NO. order |
| `shards(id)` | number, also for heroes not owned yet (kept until she joins) |
| `stats(id, {lv,star}?)` | `{hp, atk, def, spd, crit (0..1), power}`; the 2nd argument previews; heroes not owned show lv 1 |
| `partyPower(ids?)` | number |
| `expToNext(id)` | exp still needed, 0 at lv 50. Bar = `hero.exp / SL.data.exp.need(hero.lv)` |
| `useExp(id, {exp_s,exp_m,exp_l})` | `{ok, reason, lvBefore, lvAfter, used, gold, exp}`; journals past the cap are not consumed |
| `autoExpPlan(id, targetLv)` | `{items, gold, reachLv}`; limited by journals and gold owned |
| `starCost(id)` | next cost, null at 5 stars or not owned |
| `canStarUp(id)` / `starUp(id)` | `{ok, reason}` / `{ok, reason, from, to}` |
| `setParty(arr5)` | `{ok, reason, party}`; duplicates and heroes not owned become null |
| `autoParty()` | arr5, a **suggestion only**: apply with `setParty` |
| `gachaInfo()` | `{cost1:{k,n}, cost10:{k,n}, pity, pityMax, rates, freeTen, total}`; k is `'ticket'`, `'gem'` or `'free'` (cost10 only), and is what `pull` will spend |
| `pull(1 or 10)` | `{ok, reason, results:[{id, rarity, isNew, shards}], cost}` |
| `stage(id)` | `{def, unlocked, cleared, stars}` or null |
| `nextStage()` | id of the first stage not cleared (last stage when all are) |
| `starTotal(chapter?)` | number |
| `canEnter(id)` / `enter(id)` | `{ok, reason}`; enter spends AP |
| `finish(id, {win, stars})` | `{ok, reason, rewards, firstClear, expGained, levelUps:[{id,from,to}], captainLvUp: null or {from,to,rewards}, stars, newStars:bool, apRefund}` |
| `canSweep(id, n)` / `sweep(id, 1..10)` | `{ok, reason}` / `{ok, reason, rewards, expGained, levelUps, captainLvUp}` |
| `missions()` | `[{id, type:'daily' or 'feat', text, cur, goal, done, claimed, rewards}]` |
| `claim(id)` / `claimAll()` | `{ok, reason, rewards}` |
| `claimable()` | number, for a red dot |
| `track(ev, n=1)` | core already tracks `login clear pull levelup sweep ap starup`; the UI does not need to call it |

- Rewards are **already granted** when returned (also `captainLvUp.rewards`); only show them.
- `finish` works once per `enter`. Quitting a battle = `finish(id, {win:false})`: all but 1 AP comes back.
- Screenshot helpers, never in game UI: `core.dev.clearTo('2-4')`, `core.dev.setHero(id, {lv, star, shards})`, `core.dev.rich()`. `core.rng` and `core.now` can be replaced in tests.

## Save (`SL.state`, store key `sl-save`)
`{v:1, created, captain:{name,lv,exp}, wallet:{gold,gem,ticket,exp_s,exp_m,exp_l}, ap:{n,t}, heroes:{id:{id,lv,exp,star,shards}}, shardBox:{id:n}, party:[id|null x5], lobby:heroId, stages:{id:{stars,clears}}, run:null|{id,ap}, gacha:{pity,total,freeTen}, daily:{date,counts,claimed}, feat:{counts,claimed}, settings:{auto,speed,...}, flags:{}}`
Read it freely, change it only through `SL.core`. `load()` and `reset()` replace the object: do not keep a reference.
New version: raise `VERSION` and add `migrations[old]` in core.js.

## SL.Battle
`create({stageId, party:[id|null x5], seed?, stats?})`; `stats` = `{heroId: stats}` override. `SL.Battle.advantage(elA, elB)` -> 1, 0, -1.
- `b.units[]`: `{uid, side, id, name, el, role, slot, row, boss, hp, hpMax, shield, energy (0..100), alive, buffs:[{k,v,t}], gauge (0..1), charge: null|{name, t (seconds left), dur}, dealt, healed, taken}`
- uids: allies `a0..a4` (slot), enemies `e{wave}_{i}`. Slots 0,1 front; 2,3,4 back, both sides. A boss is in slot 0. **On a `wave` event the enemies in `b.units` are replaced**: rebuild that side. Dead units stay with `alive:false`.
- `b.wave b.waves b.time b.over b.auto b.seed b.stage`, `b.phase` `'fight'|'gap'|'end'` (gap = 1.2 s between waves)
- `b.tick(dt)` -> events. Fixed 0.05 s steps inside, up to 0.5 s per call: pass `min(frame, 0.1) * speed`.
- `b.canCast(uid)`, `b.cast(uid)` -> bool (queued; ally skills are at least 0.6 s apart), `b.setAuto(bool)`. Auto holds heals until someone is under 75% hp; a manual cast also works while auto is on.
- `b.result()` -> `{win, stars, downed, time, mvp:heroId, report:[{uid,id,dealt,healed,taken,alive}]}`. Pass it to `core.finish`.

### Events, in order
| event | fields |
|---|---|
| `wave` | `n`; the first tick gives n:1 |
| `attack` | `src, dst, dmg, crit, adv, kill, absorbed?` |
| `skill` | `src, name, kind, hits:[{dst, dmg?, crit?, adv?, kill?, absorbed?, heal?, shield?}]`; one dst can appear many times (multi) |
| `heal` | `src, dst, heal`; healer's extra heal after a basic attack |
| `passive` | `src, name, hits`; a triggered passive, hits often empty |
| `buff` | `dst, k, v, dur`; negative v = weaken. k: `atk def spd crit dr` ratios, `taunt` 1, `burn`/`regen` amount per second. dur 999 = whole battle |
| `stun` | `dst, dur` |
| `tick` | `dst, k:'burn', dmg, kill` or `dst, k:'regen', heal`; once a second |
| `warn` | `src, name, kind, dur`; boss starts its big skill, which lands as `skill` after dur (`unit.charge` runs down) |
| `break` | `dst, name`; a stun cancelled that big skill |
| `enrage` | `n`; from 100 s, then every 20 s, enemies hit 50% harder |
| `death` | `uid`; after the hit that caused it |
| `end` | `win`; at 180 s the battle is lost |

`dmg` includes `absorbed` (the part a shield took). `hp`, `shield` and `buffs` on the unit are already final when events arrive.
Stars: 3 = none down within 90 s, 2 = at most one down, 1 = win.
