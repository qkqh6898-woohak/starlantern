/* ui-common.js — SL.ui: shared widgets built from kit.css. Everything returns a DOM Element unless noted.
 *
 * SL.ui.topbar({ title, micro?, back, currencies })      back: true (SL.goBack) | function; currencies default ['ap','gold','gem'], [] = none.
 *                                                        Also takes 'ticket' etc. Updates itself on 'change'.
 * SL.ui.heroCard(id, { size:'s'|'m'|'l'|'fill', level, stars, dim, badge, on, title, onClick })
 *                                                        level/stars default to the owned hero; level:null / stars:null hide them.
 *                                                        badge: text ribbon ('출전') or true (red dot). on: selected ring.
 * SL.ui.face(id, { size=48, ring:'rarity'|'el'|css colour|false, dim, onClick })     id null -> empty slot
 * SL.ui.modal({ title, body, buttons:[{label, kind, icon, disabled, onClick}], closable=true, wide, onClose }) -> { el, body, close() }
 *                                                        body: text (\n = new line) | Element | array. A button closes the popup
 *                                                        unless its onClick returns false. Tapping outside closes when closable.
 * SL.ui.toast(text)                                      SL.ui.confirm(text, okLabel?, {title, danger}?) -> Promise<boolean>
 * SL.ui.rewards(list, { title='획득' }) -> Promise        resolves when the player closes it; same-kind items are merged
 * SL.ui.rewardChip(reward, { size:'s'|'m', label })      label:true adds the item name below
 * SL.ui.elBadge(el, {size, label})  SL.ui.roleBadge(role, {size, label})  SL.ui.rarityTag(rarity, {large})  SL.ui.stars(n, max=5, 's'|'l'?)
 * Additions:
 * SL.ui.icon(name, size=24)                              icon element (.k-ic); empty box if the icon does not exist
 * SL.ui.btn(label, { kind='ghost', size:'sm'|'lg', icon, sub, cost:{k,n}, badge, disabled, block, sfx, onClick })
 * SL.ui.icobtn(icon, { label (aria), badge, round, large, onClick })
 * SL.ui.tabs([{id, label, icon, badge}], value, onChange(id), { kind:'tabs'|'v'|'seg'|'chips' })   el.set(id) selects without onChange
 * SL.ui.gauge(kind, v, { label, text, ticks, size:'s'|'l', shield })      kind hp|exp|energy|foe|gold; el.set(v, text?)
 * SL.ui.stepper(value, {min, max, step, onChange})       el.set(v)
 * SL.ui.toggle(on, onChange(bool), label)                SL.ui.badge(true|number)   SL.ui.divider()
 * SL.ui.empty(text, icon?)                               SL.ui.bg(name, soft?)  full-screen background (soft = whitened for list screens)
 * SL.ui.plate(text, 'gold'|'sky'|'white'|'rarity')       SL.ui.amount(k) -> number owned
 * SL.ui.EL / ROLE / ITEM                                 Korean names: EL.fire, ROLE.guard, ITEM.gold
 */
(function () {
  'use strict';
  const h = SL.h, ui = SL.ui = SL.ui || {};
  ui.EL = { fire: '불꽃', water: '물결', wind: '바람', light: '빛', dark: '어둠' };
  ui.ROLE = { guard: '수호', striker: '돌격', ranger: '사격', mage: '마도', healer: '치유' };
  ui.ITEM = { gold: '금화', gem: '별조각', ap: '행동력', exp_s: '항해 일지(소)', exp_m: '항해 일지(중)', exp_l: '항해 일지(대)', ticket: '모집권', shard: '인연 조각', hero: '별잡이' };
  const TINT = { gold: '#ffc23d', gem: '#5cb8ff', ap: '#38cfa0', exp_s: '#7cc6ff', exp_m: '#a578fb', exp_l: '#ffb01f', ticket: '#ff9a7a', shard: '#a578fb', hero: '#ffb01f' };
  const heroDef = id => (SL.data && (SL.data.hero && SL.data.hero[id] || SL.data.heroes && SL.data.heroes[id])) || { id, name: id, title: '', rarity: 'R', el: 'light', role: 'striker' };
  const inst = id => (SL.core && SL.core.hero && SL.core.hero(id)) || null;
  const cls = (...a) => a.filter(Boolean).join(' ');

  ui.icon = (name, size = 24) => {
    let s = ''; if (SL.icon && name) try { s = SL.icon(name, size) || ''; } catch (e) { }
    return h('span', { class: 'k-ic', style: { '--ic': size + 'px' }, 'aria-hidden': 'true', html: s });
  };
  // icon whose size comes from the surrounding css
  const cssIcon = name => { const i = ui.icon(name); i.style.removeProperty('--ic'); return i; };
  ui.badge = v => !v ? null : h('span', { class: cls('k-badge', v === true && 'k-badge--dot') }, v === true ? null : v > 99 ? '99+' : v);
  ui.divider = () => h('div', { class: 'k-divider' }, h('i'));
  ui.plate = (text, kind = 'sky') => h('span', { class: 'k-plate k-plate--' + kind }, h('span', null, text));
  ui.empty = (text, icon = 'lantern') => h('div', { class: 'k-empty' }, cssIcon(icon), h('span', null, text));
  ui.bg = (name, soft) => h('div', { class: cls('k-bg', soft && 'k-bg--soft'), style: { backgroundImage: `url("${SL.asset.bg(name)}")` } });
  ui.amount = k => {
    if (SL.core && SL.core.count) return SL.core.count(k) || 0;
    if (k === 'ap') return SL.core && SL.core.ap ? SL.core.ap().cur : 0;
    const v = (SL.state || {})[k]; return typeof v === 'number' ? v : 0;
  };

  /* ---- buttons, choices ---- */
  ui.btn = (label, o = {}) => h('button', {
    class: cls('k-btn', 'k-btn--' + (o.kind || 'ghost'), o.size && 'k-btn--' + o.size, o.block && 'k-btn--block', o.class),
    disabled: o.disabled, 'data-sfx': o.sfx, onClick: o.onClick
  }, o.icon && ui.icon(o.icon, o.size === 'lg' ? 26 : o.size === 'sm' ? 18 : 22),
    h('span', { class: 'k-btn__txt' }, label, o.cost ? h('span', { class: 'k-btn__sub' }, ui.icon(o.cost.k, 16), SL.num(o.cost.n)) : o.sub != null && h('span', { class: 'k-btn__sub' }, o.sub)),
    ui.badge(o.badge));
  ui.icobtn = (icon, o = {}) => h('button', { class: cls('k-icobtn', o.round && 'k-icobtn--round', o.large && 'k-icobtn--lg', o.class), 'aria-label': o.label, disabled: o.disabled, 'data-sfx': o.sfx, onClick: o.onClick }, ui.icon(icon, o.large ? 30 : 24), ui.badge(o.badge));
  ui.tabs = (items, value, onChange, { kind = 'tabs' } = {}) => {
    const c = { tabs: ['k-tabs', 'k-tab'], v: ['k-tabs k-tabs--v', 'k-tab'], seg: ['k-seg', 'k-seg__i'], chips: ['k-row k-wrap', 'k-chip'] }[kind];
    const el = h('div', { class: c[0], role: 'tablist' }, items.map(t => h('button', { class: c[1], role: 'tab', 'data-id': t.id, onClick: () => { if (el.value === t.id) return; el.set(t.id); onChange && onChange(t.id); } }, t.icon && ui.icon(t.icon, kind === 'chips' ? 18 : 20), t.label, ui.badge(t.badge))));
    el.set = id => { el.value = id; [...el.children].forEach((b, i) => { const on = items[i].id === id; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on); }); };
    el.set(value); return el;
  };
  ui.toggle = (on, onChange, label) => {
    const el = h('button', { class: cls('k-toggle', on && 'is-on'), role: 'switch', 'aria-label': label, 'aria-checked': String(!!on), onClick: () => { const v = el.classList.toggle('is-on'); el.setAttribute('aria-checked', v); onChange && onChange(v); } });
    return el;
  };
  ui.stepper = (value, { min = 0, max = 99, step = 1, onChange } = {}) => {
    const b = h('b'), dn = ui.icobtn('minus', { label: '줄이기', onClick: () => up(-step) }), pl = ui.icobtn('plus', { label: '늘리기', onClick: () => up(step) });
    const el = h('div', { class: 'k-step' }, dn, b, pl);
    el.set = v => { el.value = SL.clamp(v, min, max); b.textContent = SL.num(el.value); dn.disabled = el.value <= min; pl.disabled = el.value >= max; };
    const up = d => { el.set(el.value + d); onChange && onChange(el.value); };
    el.set(value); return el;
  };

  /* ---- labels ---- */
  const lab = (badge, text) => h('span', { class: 'k-lab' }, badge, text);
  ui.elBadge = (el, o = {}) => {
    const b = h('span', { class: cls('k-elb', 'k-el-' + el, !SL.icon && 'k-elb--blank'), title: ui.EL[el], style: { '--bz': o.size && o.size + 'px' } }, cssIcon(el));
    return o.label ? lab(b, ui.EL[el]) : b;
  };
  ui.roleBadge = (role, o = {}) => {
    const b = h('span', { class: 'k-roleb', title: ui.ROLE[role], style: { '--bz': o.size && o.size + 'px' } }, cssIcon(role));
    return o.label ? lab(b, ui.ROLE[role]) : b;
  };
  ui.rarityTag = (r, o = {}) => h('span', { class: cls('k-rarity', 'k-r-' + r, o.large && 'k-rarity--l') }, r);
  ui.stars = (n, max = 5, size) => h('span', { class: cls('k-stars', size && 'k-stars--' + size), role: 'img', 'aria-label': `별 ${n}개` }, Array.from({ length: max }, (_, i) => h('i', { class: i < n && 'is-on' })));
  ui.gauge = (kind, v = 1, o = {}) => {
    const g = h('div', { class: cls('k-gauge', 'k-gauge--' + kind, o.size && 'k-gauge--' + o.size), style: { '--shield': o.shield } }, h('i')), txt = h('b', null, o.text);
    const el = o.label != null || o.text != null || o.ticks ? h('div', { class: 'k-gaugebox' }, (o.label != null || o.text != null) && h('div', { class: 'k-gaugebox__row' }, h('span', null, o.label), txt), h('div', null, g, o.ticks && h('div', { class: 'k-gauge__ticks' }))) : g;
    el.set = (x, t) => { x = SL.clamp(+x || 0, 0, 1); g.style.setProperty('--v', x); g.classList.toggle('is-low', kind === 'hp' && x <= .3); g.classList.toggle('is-full', kind === 'energy' && x >= 1); if (t != null) txt.textContent = t; };
    el.set(v); return el;
  };

  /* ---- heroes ---- */
  ui.heroCard = (id, o = {}) => {
    const d = heroDef(id), me = inst(id), size = o.size || 'm';
    const lv = o.level === undefined ? me && me.lv : o.level, st = o.stars === undefined ? me && me.star : o.stars;
    return h(o.onClick ? 'button' : 'div', { class: cls('k-card', 'k-card--' + size, 'k-r-' + d.rarity, 'k-el-' + d.el, o.dim && 'is-dim', o.on && 'is-on'), 'data-hero': id, 'aria-label': o.onClick && d.name, onClick: o.onClick },
      h('div', { class: 'k-card__in' },
        h('img', { class: 'k-card__art', src: SL.asset.char(id, 'card'), alt: '' }),
        h('div', { class: 'k-card__info' },
          o.title && h('div', { class: 'k-card__title' }, d.title),
          h('div', { class: 'k-card__line' }, h('span', { class: 'k-card__name' }, d.name), lv != null && h('span', { class: 'k-card__lv' }, 'Lv.' + lv)),
          st != null && ui.stars(st)),
        d.rarity === 'SSR' && !o.dim && h('span', { class: 'k-sheen' })),
      h('div', { class: 'k-card__top' }, ui.rarityTag(d.rarity), ui.elBadge(d.el)),
      o.badge === true ? ui.badge(true) : o.badge && h('span', { class: 'k-card__badge' }, o.badge));
  };
  ui.face = (id, o = {}) => {
    const d = id && heroDef(id), size = o.size || 48, ring = o.ring === undefined ? 'rarity' : o.ring;
    return h(o.onClick ? 'button' : 'span', {
      class: cls('k-face', d ? `k-r-${d.rarity} k-el-${d.el}` : 'k-face--empty', o.dim && 'is-dim'), 'aria-label': o.onClick && (d ? d.name : '빈 자리'), onClick: o.onClick,
      style: { '--size': size + 'px', '--ring': !d || ring === 'rarity' ? null : ring === 'el' ? 'linear-gradient(160deg,var(--ecl),var(--ec) 55%,var(--ecd))' : ring || '#fff' }
    }, h('span', { class: 'k-face__in' }, d && h('img', { src: SL.asset.char(id, 'face'), alt: '' })));
  };

  /* ---- top bar ---- */
  ui.topbar = ({ title, micro, back, currencies = ['ap', 'gold', 'gem'] } = {}) => {
    const cells = currencies.map(k => { const t = h('span'); return { k, t, last: null, el: h('div', { class: 'k-cur', 'data-cur': k, 'aria-label': ui.ITEM[k] }, ui.icon(k, 30), t) }; });
    const el = h('div', { class: 'k-topbar' },
      (title || back) && h('div', { class: 'k-topbar__lead', style: { paddingLeft: back ? null : '10px' } },
        back && h('button', { class: 'k-topbar__back', 'aria-label': '뒤로', 'data-sfx': 'cancel', onClick: () => typeof back === 'function' ? back() : SL.goBack() }, ui.icon('back', 26)),
        h('div', { class: 'k-col', style: { gap: '3px' } }, h('span', { class: 'k-topbar__title' }, title), micro && h('span', { class: 'k-micro' }, micro))),
      h('span', { class: 'k-topbar__sp' }), h('div', { class: 'k-topbar__cur' }, cells.map(c => c.el)));
    const upd = () => cells.forEach(c => {
      const v = ui.amount(c.k); if (v === c.last) return;
      const max = c.k === 'ap' && SL.core && SL.core.ap ? SL.core.ap().max : null;
      c.t.replaceChildren(SL.num(v)); if (max) c.t.append(h('small', null, '/' + max));
      if (c.last !== null) { c.el.classList.remove('is-bump'); void c.el.offsetWidth; c.el.classList.add('is-bump'); }
      c.last = v;
    });
    upd(); SL.live(el, 'change', upd);
    if (currencies.includes('ap')) { let n = 0; const t = setInterval(() => { if (!el.isConnected && n++) clearInterval(t); else upd(); }, 5000); }
    return el;
  };

  /* ---- popups ---- */
  const open = (shade, o) => { // shared by modal and rewards: stack, close once, fade out
    let done = false;
    const m = { el: shade, closable: o.closable !== false, close(why) {
      if (done) return; done = true;
      const i = SL.modals.indexOf(m); if (i >= 0) SL.modals.splice(i, 1);
      shade.classList.add('is-out'); setTimeout(() => shade.remove(), 140);
      if (o.onClose) o.onClose(why);
    } };
    SL.modals.push(m); SL.$('#overlay').append(shade); SL.$('#toast').classList.add('is-top'); return m;
  };
  const lines = s => String(s).split('\n').flatMap((t, i) => i ? [h('br'), t] : [t]);
  ui.modal = ({ title, body, buttons = [], closable = true, wide, onClose } = {}) => {
    const text = typeof body === 'string' || typeof body === 'number';
    const bodyEl = h('div', { class: cls('k-modal__body', text && 'k-modal__body--text') }, text ? lines(body) : body);
    const shade = h('div', { class: 'k-shade' }, h('div', { class: cls('k-modal', wide && 'k-modal--wide'), role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      title && h('div', { class: 'k-modal__head' }, h('span', { class: 'k-ell' }, title)),
      closable && h('button', { class: 'k-modal__x', 'aria-label': '닫기', 'data-sfx': 'close', onClick: () => m.close('x') }, ui.icon('close', 24)),
      bodyEl,
      buttons.length > 0 && h('div', { class: 'k-modal__foot' }, buttons.map(b => ui.btn(b.label, { ...b, onClick: e => { if (!b.onClick || b.onClick(e) !== false) m.close('button'); } })))));
    if (closable) shade.addEventListener('click', e => { if (e.target === shade) m.close('shade'); });
    const m = open(shade, { closable, onClose }); m.body = bodyEl; return m;
  };
  ui.confirm = (text, okLabel = '확인', o = {}) => new Promise(res => {
    let ok = false;
    ui.modal({ title: o.title || '확인', body: text, onClose: () => res(ok), buttons: [{ label: '취소', kind: 'ghost', sfx: 'cancel' }, { label: okLabel, kind: o.danger ? 'danger' : 'primary', sfx: 'confirm', onClick: () => { ok = true; } }] });
  });
  ui.toast = text => {
    const host = SL.$('#toast'); host.classList.toggle('is-top', SL.modals.length > 0);
    const t = h('div', { class: 'k-toast' }, h('i', { class: 'k-diamond' }), text);
    const top = host.classList.contains('is-top');   // a popup is open: one small toast in the strip above its title
    [...host.children].forEach(c => { if (top || c.dataset.t === text || host.children.length > 1) c.remove(); }); t.dataset.t = text;
    host.append(t);
    if (!top && SL.root && SL.rect) try {              // slide into the free part of the top bar, between the screen title and the wallet
      const W = SL.W, w = SL.rect(t).w, lead = SL.$('.k-topbar__lead', SL.root) || SL.$('.lb-cap', SL.root), a = lead && SL.rect(lead);
      const L = a && a.w ? a.x + a.w : 0, R = SL.$$('.k-topbar>.k-topbar__sp~*', SL.root).reduce((m, e) => { const b = SL.rect(e); return b.w ? Math.min(m, b.x) : m; }, W);
      if (R - L - 20 >= w) t.style.left = Math.round(Math.min(Math.max(W / 2, L + 10 + w / 2), R - 10 - w / 2) - W / 2) + 'px';
    } catch (e) { }
    setTimeout(() => { t.classList.add('is-out'); setTimeout(() => t.remove(), 170); }, 1500 + Math.min(1500, String(text).length * 40));
  };

  ui.rewardChip = (r, o = {}) => {
    const who = r.k === 'shard' || r.k === 'hero' ? heroDef(r.id) : null, name = who ? (r.k === 'hero' ? who.name : who.name + ' 조각') : ui.ITEM[r.k] || r.k;
    const tint = who ? { R: '#6bb2e8', SR: '#a578fb', SSR: '#ffb01f' }[who.rarity] : TINT[r.k] || '#7cc6ff';
    const n = r.n == null ? 1 : r.n, amt = r.k === 'hero' ? '합류' : n >= 100000 ? SL.num(Math.floor(n / 1000)) + 'K' : SL.num(n);
    return h('span', { class: cls('k-chipbox', o.size === 's' && 'k-chipbox--s'), style: { '--t': tint }, title: name, role: 'img', 'aria-label': `${name} ${amt}` },
      h('span', { class: 'k-chipbox__tile' }, who && r.id ? h('img', { src: SL.asset.char(r.id, 'face'), alt: '' }) : cssIcon(r.k), who && r.id && r.k === 'shard' && h('span', { class: 'k-chipbox__mini' }, cssIcon('shard')), h('span', { class: 'k-chipbox__n' }, amt)),
      o.label && h('span', { class: 'k-chipbox__lab' }, name));
  };
  ui.rewards = (list, { title = '획득' } = {}) => new Promise(res => {
    const by = new Map(); for (const r of list || []) { const k = r.k + ':' + (r.id || ''), x = by.get(k); if (x) x.n += r.n || 1; else by.set(k, { ...r, n: r.n == null ? 1 : r.n }); }
    if (!by.size) return res();
    if (SL.sfx && SL.sfx.play) SL.sfx.play('coin');
    const t0 = Date.now(), shade = h('div', { class: 'k-shade k-rewards', 'data-sfx': 'close', onClick: () => { if (Date.now() - t0 > 250) m.close('tap'); } },
      h('div', { class: 'k-rewards__title' }, ui.plate(title, 'gold')),
      h('div', { class: 'k-rewards__band' }, h('div', { class: 'k-rewards__list' }, [...by.values()].map((r, i) => { const c = ui.rewardChip(r, { label: true }); c.style.setProperty('--d', 80 + Math.min(i, 12) * 45 + 'ms'); return c; }))),
      h('div', { class: 'k-rewards__hint k-onart' }, '화면을 누르면 닫혀요'));
    const m = open(shade, { onClose: () => res() });
  });
})();
