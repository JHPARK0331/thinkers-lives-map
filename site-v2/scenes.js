/* 사상가의 생애 지도 — 장면 틀
   장면 자료(data/lives-*.js, data/disputes.js)의 tpl, cast, props, bg, fx를 받아 SVG 조각으로 조립한다.
   좌표: 장면의 땅 가운데가 원점, 가로 약 ±90, 세로 -80(하늘)~8(땅). */
(function () {
  'use strict';
  const { person, prop, mover, at, an, esc, label } = window.FIG;
  const WOOD = '#a07c55', DWOOD = '#6e5238', STONE2 = '#b8b2a3', INK = '#2b302d';

  /* ── 시대별 기본 차림 ── */
  const ERA = {
    east: { style: 'robe', skin: '#f0cfa6', hair: '#26221f', hs: 'bun', top: '#6f8791', sash: '#3d4a50' },
    india: { style: 'monk', skin: '#c8946a', hair: '#221d1b', hs: 'bun', top: '#d98a3d' },
    greek: { style: 'toga', skin: '#e9c49d', hair: '#3a2c22', hs: 'curly', top: '#f4f0e6', drape: '#c8a96a' },
    early: { style: 'gown', skin: '#f0cfb0', hair: '#4a3628', hs: 'long', top: '#34343f', collar: 'ruff' },
    enl: { style: 'coat', skin: '#f0cfb0', hair: '#dedbd3', hs: 'wig', top: '#6a4b3a', bot: '#d8cfbd' },
    c19: { style: 'coat', skin: '#f0cfb0', hair: '#3a2e27', hs: 'short', top: '#33363d', bot: '#4a4d55' },
    c20: { style: 'suit', skin: '#f0cfb0', hair: '#3a2e27', hs: 'short', top: '#46505c', bot: '#2f353b' }
  };
  const WOMAN = {
    east: { hs: 'updo', top: '#b5677a', sash: '#7a3f4a' },
    india: { style: 'dress', hs: 'updo', top: '#c2553f', skirt: '#d98a3d', hat: 'veil', hatc: '#e2b04a' },
    greek: { hs: 'updo', drape: '#b5677a' },
    early: { style: 'dress', hs: 'updo', top: '#5a3f4a', skirt: '#7a5560', collar: null },
    enl: { style: 'dress', hs: 'updo', hair: '#a8845a', top: '#7a8fa8', skirt: '#9fb0c4' },
    c19: { style: 'dress', hs: 'updo', top: '#5a4f6a', skirt: '#6f6480' },
    c20: { style: 'dress', hs: 'updo', top: '#a8553f', skirt: '#3d4652' }
  };
  const GREY = { hair: '#e4e0d8', bc: '#e4e0d8' };
  /* 조연의 차림: look은 모든 시대 공통, by는 시대별 */
  const ROLE = {
    mother: { f: 1, label: '어머니' },
    father: { label: '아버지', look: { beard: 1, top: '#5a5248' } },
    wife: { f: 1, label: '아내' },
    woman: { f: 1 },
    girl: { f: 1, child: 1 },
    boy: { child: 1, look: { top: '#7c8a5c' } },
    man: { look: { top: '#7a6a58' } },
    friend: { label: '친구', look: { top: '#7c8a5c' } },
    student: { look: { top: '#8a9a7c' } },
    student2: { look: { top: '#9a8a6c' } },
    student3: { look: { top: '#7c8a9a' } },
    teacher: { label: '스승', look: Object.assign({ beard: 2, top: '#5a5a6a' }, GREY) },
    old: { label: '노인', hold: 'cane', look: Object.assign({ beard: 2, hs: 'bald', top: '#8a8478' }, GREY) },
    king: { label: '임금', look: { hat: 'crown', top: '#8d2f3a', beard: 1 } },
    queen: { f: 1, label: '여왕', look: { hat: 'crown', top: '#7a3f6a', skirt: '#8d4f7c' } },
    noble: { look: { top: '#7a3f6a' } },
    merchant: { label: '장사꾼', look: { top: '#a8763a' } },
    monk: { label: '수행자', look: { style: 'monk', hs: 'bald', top: '#b9853f' } },
    sage: { label: '선인', look: Object.assign({ beard: 2, hs: 'long', top: '#e6e0cf' }, GREY) },
    worker: { look: { style: 'work', hat: 'cap', hatc: '#5a5248', top: '#7a8794', bot: '#4a4540' } },
    farmer: { look: { style: 'work', hat: 'brim', hatc: '#c9b27a', top: '#9a8a66', bot: '#5a4f40' } },
    follower: { era: 'india', look: { style: 'dhoti', hs: 'short', hat: 'cap', hatc: '#f6f3ea', top: '#f6f3ea' } },
    followerf: { era: 'india', f: 1 },
    engels: { era: 'c19', label: '엥겔스', look: { beard: 2, hair: '#8a5a3a', bc: '#8a5a3a', top: '#4a4f3d' } },
    reader: { era: 'c20', look: { top: '#5d7a86' } },
    readerf: { era: 'c20', f: 1 },
    official: { label: '관리', by: { east: { hat: 'tall', top: '#4a5a8a' }, india: { style: 'robe', hat: 'turban', hatc: '#e6e0cf', top: '#7a5a8a' }, greek: { drape: '#8d2f3a' }, early: { hat: 'top', top: '#3a2f2a' },
      enl: { hat: 'tri', top: '#3d4a6a' }, c19: { hat: 'top', top: '#2c2e33' }, c20: { hat: 'cap', hatc: '#2c3a55', top: '#2c3a55' } } },
    soldier: { by: { east: { hat: 'helmet', top: '#6a5a4a', sash: '#3a3327' }, india: { style: 'robe', hat: 'helmet', top: '#7a5a3a' }, greek: { hat: 'helmet', drape: '#8d2f3a' },
      early: { style: 'uniform', hat: 'steel', hatc: '#9a9d9c', top: '#6a4a3a', bot: '#4a3a2e', collar: null }, enl: { hat: 'tri', top: '#a33a3a' }, c19: { style: 'uniform', hat: 'cap', hatc: '#3d4a6a', top: '#3d4a6a' },
      c20: { style: 'uniform', hat: 'steel', hatc: '#5f6b52', top: '#6b7355', bot: '#5a6148' } },
      holdBy: { east: 'spear', india: 'spear', greek: 'spear', early: 'spear', enl: 'rifle', c19: 'rifle', c20: 'rifle' } },
    grey: { by: { c20: { style: 'uniform', hat: 'steel', hatc: '#5a5f66', top: '#6a6f76', bot: '#4a4f56' } }, hold: 'rifle' },
    judge: { label: '재판관', by: { east: { hat: 'tall', top: '#3a3a4a', beard: 1 }, greek: { drape: '#5a4a7a', beard: 2 }, early: { top: '#8d2f3a', beard: 1 },
      enl: { style: 'gown', top: '#22262a', collar: 'band' }, c19: { style: 'gown', top: '#22262a', collar: 'band', hs: 'wig', hair: '#e4e0d8' }, c20: { style: 'gown', top: '#22262a', collar: 'band' } } }
  };

  function lookOf(T, as) {
    return Object.assign({}, ERA[T.era], T.look, as && T.alt ? T.alt[as] : null);
  }
  /* 조연 표기: '역할', '역할:이름표', '역할:이름표:시대', '@사상가id', '@사상가id:모습' */
  function castOf(T, spec, LIVES) {
    const a = String(spec).split(':');
    if (a[0][0] === '@') {
      const o = LIVES[a[0].slice(1)];
      return o ? { look: lookOf(o, a[1]), label: o.n } : { look: ERA[T.era], label: '' };
    }
    const R = ROLE[a[0]] || {};
    const era = a[2] || R.era || T.era;
    const look = Object.assign({ beard: 0, hat: null, must: 0, glasses: 0 }, ERA[era], era === 'india' ? { style: 'robe', top: '#c9a26a' } : null, R.f ? WOMAN[era] : null, R.look, R.by ? R.by[era] : null);
    return { look, label: a[1] != null ? a[1] : (R.label || ''), child: R.child, hold: R.hold || (R.holdBy && R.holdBy[era]) };
  }
  /* 사물 표기: '이름', '이름:글자' (book, sign은 글자, news:x는 금지 표시, crowd:12는 사람 수) */
  function propOf(spec) {
    const a = String(spec).split(':');
    const n = a[0], v = a.slice(1).join(':');
    if (n === 'book') return prop('book', { c: BOOKC[(v.length || 0) % BOOKC.length] });
    if (n === 'sign') return prop('sign', { t: v });
    if (n === 'news') return prop('news', { x: v === 'x' });
    if (n === 'crowd') return prop('crowd', { n: +v || 8, cols: 4 });
    if (n === 'flag') return prop('flag', { c: v || null });
    return prop(n);
  }
  const BOOKC = ['#bd4b3f', '#4f6f8a', '#5f7f5a', '#7a5f8a', '#a8763a'];
  const propLabel = (spec, x, y, delay) => {
    const a = String(spec).split(':');
    const v = a.slice(1).join(':');
    if (!v || (a[0] !== 'book' && a[0] !== 'slips')) return '';
    return { x, y, t: a[0] === 'book' ? '『' + v + '』' : v, d: delay + 0.3 };
  };

  const dashes = () => `<g class="scroll">${[-112, -96, -80, -64, -48, -32, -16, 0, 16, 32, 48, 64, 80, 96, 112].map(x => `<path d="M${x},5 h8" stroke="#a79c86" stroke-width="1.6" stroke-linecap="round"/>`).join('')}</g>`;
  const plain = inner => `<g stroke="${INK}" stroke-width=".7" stroke-linejoin="round">${inner}</g>`;

  /* ── 장면 틀 ──
     h: 주인공 자리, c: 조연 자리, p: 사물 자리(b: 사람 뒤), bg: 배경 자리
     dc·dp·dbg·dfx: 자료에 없을 때의 기본값, draw: 틀 고유의 그림 */
  const TPL = {
    solo: { h: { x: 0 }, c: [{ x: 46, flip: 1 }, { x: -46 }], p: [{ x: -46 }, { x: 48 }, { x: 0, b: 1, s: 1.3 }] },
    duo: { h: { x: -24, pose: 'talk' }, c: [{ x: 26, pose: 'talk', flip: 1 }, { x: 56, flip: 1 }, { x: -56 }], p: [{ x: 1, s: .85 }, { x: 78 }, { x: -78 }] },
    /* 논박 장면: 두 사람이 사이를 두고 마주 선다. 세 번째 사람은 오른쪽에 나란히 선다. */
    debate: { h: { x: -44, pose: 'talk' }, c: [{ x: 40, pose: 'talk', flip: 1 }, { x: 70, pose: 'talk', flip: 1 }], p: [{ x: -2, s: .85 }, { x: 84 }], bg: { x: -2 } },
    birth: { nohero: 1, c: [{ x: -30 }, { x: 32, pose: 'point', flip: 1 }, { x: 60, flip: 1 }], dc: ['mother'], p: [{ x: 74 }, { x: -70 }], bg: { x: -6 }, dfx: ['star'],
      draw: () => ({ front: at(0, 0, an('rock', 0, 0, prop('cradle')), 1.05, 'e-pop', .3) }) },
    child: { h: { x: -12, child: 1 }, c: [{ x: 24, pose: 'talk', flip: 1 }, { x: 54, flip: 1 }], p: [{ x: -46 }, { x: 76 }, { x: -76 }] },
    study: { h: { x: -16, pose: 'read' }, c: [{ x: 30, pose: 'talk', flip: 1 }, { x: 60, flip: 1 }], p: [{ x: -54 }, { x: 78 }] },
    desk: { h: { x: -10, pose: 'desk' }, c: [{ x: 50, flip: 1 }, { x: -52 }], p: [{ x: 56, s: 1.05 }, { x: -52 }, { x: 84, s: .9 }],
      draw: () => ({ front: at(8, 0, prop('desk'), 1.05, 'e-pop', .2) }) },
    teach: { h: { x: -46, pose: 'talk' }, c: [{ x: 4, pose: 'sit', flip: 1 }, { x: 30, pose: 'sit', flip: 1 }, { x: 56, pose: 'sit', flip: 1 }, { x: -76 }], dc: ['student', 'student2', 'student3'], p: [{ x: -78 }, { x: 82 }], bg: { x: 18 } },
    walk: { h: { x: 14, pose: 'walk' }, c: [{ x: -16, pose: 'walk' }, { x: -42, pose: 'walk' }, { x: -66, pose: 'walk' }], p: [{ x: 58 }, { x: -84 }], draw: () => ({ back: dashes() }) },
    ride: { nohero: 1, c: [{ x: -52, pose: 'walk' }, { x: -74, pose: 'walk' }], p: [{ x: 66 }, { x: -84 }],
      draw: o => ({ back: /ship|steamer|plane/.test(o.sc.ride) ? '' : dashes(), front: at(0, 0, mover(o.sc.ride || 'cart', o.hl), 1.12, 'e-l', .3) }) },
    court: { h: { x: -46, pose: 'talk' }, c: [{ x: 36, pose: 'sit', flip: 1, seat: 0 }, { x: 66, flip: 1 }, { x: -76 }], dc: ['king'], p: [{ x: 36, b: 1 }, { x: -4, s: .85 }, { x: -78 }], dp: ['throne'], bg: { x: 18 } },
    trial: { h: { x: -46 }, c: [{ x: 30, y: -7, pose: 'point', flip: 1 }, { x: -76, pose: 'point' }], dc: ['judge'], p: [{ x: -8, s: .85, b: 1 }, { x: -80 }], dp: ['scales'],
      draw: o => ({ back: o.sc.crowd === 0 ? '' : at(66, -2, prop('crowd', { n: o.sc.crowd || 8, cols: 3 }), .82, 'e-fade', .3), front: at(30, 0, prop('podium'), 1, 'e-pop', .2) }) },
    prison: { h: { x: -6, pose: 'sit' }, c: [{ x: 52, pose: 'talk', flip: 1 }, { x: 76, flip: 1 }], p: [{ x: -62 }, { x: 80 }], dbg: ['wallb'], bg: { x: -6, s: 1.35 },
      draw: () => ({ front: at(-6, 0, prop('bars'), 1.18, 'e-drop', .5) }) },
    exile: { h: { x: 18, pose: 'walk', hold: 'bag' }, c: [{ x: -44, pose: 'point' }, { x: -70 }], p: [{ x: 62 }, { x: -86 }], bg: { x: -50 }, draw: () => ({ back: dashes() }) },
    ban: { h: { x: -40 }, c: [{ x: 68, pose: 'point', flip: 1 }], dc: ['official'], p: [{ x: -76 }],
      draw: () => ({ front: at(26, 0, prop('news', { x: 1 }), 1.1, 'e-pop', .2) }) },
    marriage: { h: { x: -12 }, c: [{ x: 13, flip: 1 }, { x: 50, pose: 'cheer', flip: 1 }, { x: -50, pose: 'cheer' }], dc: ['wife'], p: [{ x: 78 }, { x: -78 }], dfx: ['heart'] },
    loss: { h: { x: -24, pose: 'bow' }, c: [{ x: -54, pose: 'bow' }, { x: 62, pose: 'bow', flip: 1 }], p: [{ x: 22 }, { x: 62 }], dp: ['tomb'], dfx: ['rain'] },
    sick: { h: { x: 2, y: -10.5, pose: 'lie' }, c: [{ x: 48, pose: 'bow', flip: 1 }, { x: -54 }], p: [{ x: -76 }, { x: 78 }],
      draw: () => ({ back: at(0, 0, prop('bed'), 1.15, 'e-fade', .1), front: at(0, 0, prop('blanket'), 1.15, 'e-fade', .5) }) },
    death: { h: { x: 2, y: -10.5, pose: 'lie' }, c: [{ x: 48, pose: 'bow', flip: 1 }, { x: 72, pose: 'bow', flip: 1 }, { x: -56, pose: 'bow' }], p: [{ x: -44 }, { x: -80 }], dp: ['candle'], dfx: ['leaf'],
      draw: () => ({ back: at(0, 0, prop('bed'), 1.15, 'e-fade', .1), front: at(0, 0, prop('blanket'), 1.15, 'e-fade', .5) }) },
    rest: { h: { x: -4, y: -1, pose: 'lie' }, c: [{ x: 46, pose: 'bow', flip: 1 }, { x: 70, pose: 'bow', flip: 1 }, { x: -58, pose: 'bow' }], p: [{ x: -34, b: 1, s: 1.5 }, { x: 22, b: 1, s: 1.4 }], dfx: ['leaf'] },
    war: { h: { x: -52 }, c: [{ x: 4, pose: 'walk' }, { x: 30, pose: 'walk' }, { x: 56, pose: 'walk' }], dc: ['soldier', 'soldier'], p: [{ x: -80 }, { x: 80 }], dfx: ['smoke'] },
    idea: { h: { x: 0 }, c: [{ x: 50, flip: 1 }, { x: -52 }], p: [{ x: -48 }, { x: 50 }, { x: 0, b: 1, s: 1.4 }], dfx: ['spark'] },
    legacy: { nohero: 1, c: [{ x: -50, pose: 'read' }, { x: 52, pose: 'read', flip: 1 }, { x: 76, flip: 1 }], dc: ['reader', 'readerf'], p: [{ x: 0, y: -8, s: 1.3 }, { x: 80 }, { x: -80 }], dfx: ['rays'],
      draw: () => ({ back: plain(`<rect x="-18" y="-8" width="36" height="8" fill="${STONE2}"/>`) }) },
    found: { h: { x: -60, pose: 'point' }, c: [{ x: 44, pose: 'walk', flip: 1 }, { x: 68, pose: 'walk', flip: 1 }], dc: ['student', 'student2'], p: [{ x: -84 }, { x: 84 }], bg: { x: 0, s: 1.65 } },
    speech: { h: { x: -36, y: -5, pose: 'talk' }, c: [{ x: -70 }], p: [{ x: -80 }, { x: 84 }],
      draw: o => ({ back: at(42, 0, prop('crowd', { n: o.sc.crowd || 9, cols: 4 }), 1, 'e-r', .3), front: at(-34, 0, prop('podium'), .95, 'e-pop', .2) }) },
    observe: { h: { x: -34, pose: 'bow' }, c: [{ x: -64 }, { x: 74, flip: 1 }], p: [{ x: 20 }, { x: 56 }, { x: -84 }] },
    meet: { h: { x: -46, pose: 'talk' }, c: [{ x: 10, pose: 'sit', flip: 1 }, { x: 38, pose: 'sit', flip: 1 }, { x: 66, flip: 1 }], p: [{ x: 20, y: -17, s: .55 }, { x: -78 }],
      draw: () => ({ front: plain(`<rect x="-10" y="-16.5" width="66" height="3.4" fill="${WOOD}"/><rect x="-6" y="-13" width="3" height="13" fill="${DWOOD}"/><rect x="49" y="-13" width="3" height="13" fill="${DWOOD}"/>`) }) }
  };

  /* 말풍선 꼬리가 닿을 높이. 서 있는 어른의 머리 위가 62이고, 아이와 앉은 사람, 누운 사람은 그보다 낮다. */
  const topOf = (pose, kid, y) => (pose === 'lie' ? 26 : kid ? 42 : pose === 'med' ? 47 : pose === 'sit' || pose === 'desk' ? 53 : 62) - (y || 0);

  /* 이름표가 서로 겹치거나 장면 밖으로 나가지 않게 자리를 잡는다. 겹치면 아래 줄로 내린다. */
  function layoutLabels(items) {
    const wOf = t => [...t].reduce((a, ch) => a + (/[\s0-9]/.test(ch) ? 3.6 : /[『』·,]/.test(ch) ? 3.4 : 6.4), 0);
    const placed = [];
    return items.map(it => {
      const w = wOf(it.t);
      let x = Math.max(-96 + w / 2, Math.min(96 - w / 2, it.x)), y = it.y;
      for (let row = 0; row < 3; row++) {
        const hit = placed.some(p => Math.abs(p.y - y) < 7 && Math.abs(p.x - x) < (p.w + w) / 2 + 1);
        if (!hit) break;
        y += 7.6;
      }
      placed.push({ x, y, w });
      return label(x, y, it.t, it.d);
    }).join('');
  }

  /* 장면 하나를 조립한다. 돌려주는 값: { svg, hx(주인공 가로 자리), cx(첫 조연 가로 자리),
     xs(주인공과 조연들의 가로 자리), hs(주인공과 조연들의 말풍선 높이) } */
  function build(sc, T, LIVES) {
    const t = TPL[sc.tpl] || TPL.solo;
    const hl = lookOf(T, sc.as);
    let d = 0.1;
    const next = () => (d = Math.round((d + 0.13) * 100) / 100);
    let back = '', mid = '', front = '', sky = ''; const labels = [];

    const bgs = [].concat(sc.bg || t.dbg || []);
    bgs.forEach((name, i) => {
      const b = t.bg || { x: 0 };
      const x = (b.x || 0) + (bgs.length > 1 ? (i - (bgs.length - 1) / 2) * 66 : 0);
      back += at(x, -3, propOf(name), b.s || 1.5, 'e-fade bgp', 0);
    });
    const own = t.draw ? t.draw({ sc, T, hl }) : {};
    back += own.back || '';

    (sc.props || t.dp || []).forEach((spec, i) => {
      if (!spec) return;
      const slot = (t.p || [])[i] || { x: (i % 2 ? 1 : -1) * (66 + i * 5) };
      const dl = next();
      const g = at(slot.x, slot.y || 0, propOf(spec), slot.s || 1, 'e-pop', dl);
      const pl = propLabel(spec, slot.x, slot.y || 0, dl); if (pl) labels.push(pl);
      if (slot.b) back += g; else front += g;
    });

    const noHero = t.nohero || sc.nohero;
    const h = t.h || { x: 0 };
    if (!noHero) {
      const hd = next();
      mid += person({ x: h.x, y: h.y || 0, look: hl, pose: sc.pose || h.pose, flip: sc.flip ? !h.flip : h.flip, child: sc.kid || h.child,
        hold: sc.hold || h.hold, label: T.n, noLabel: 1, cls: 'e-l person p0', delay: hd, seat: sc.seat != null ? sc.seat : h.seat });
      labels.push({ x: h.x, y: h.y || 0, t: T.n, d: hd + 0.3 });
    }
    const cposes = [].concat(sc.cpose || []), cholds = [].concat(sc.chold || []);
    // 누운 사람은 머리가 왼쪽에 있으므로 말풍선도 머리 쪽으로 옮긴다.
    const xs = [noHero ? 0 : h.x - ((sc.pose || h.pose) === 'lie' ? 12 : 0)];
    const hs = [noHero ? (sc.tpl === 'ride' ? 78 : 40) : topOf(sc.pose || h.pose, sc.kid || h.child || hl.child, h.y)];
    (sc.cast || t.dc || []).forEach((spec, i) => {
      const c = (t.c || [])[i] || { x: 62 + i * 18, flip: 1 };
      xs.push(c.x);
      const r = castOf(T, spec, LIVES);
      hs.push(topOf(cposes[i] || c.pose, r.child || r.look.child, c.y));
      const cd = next();
      mid += person({ x: c.x, y: c.y || 0, look: r.look, pose: cposes[i] || c.pose, flip: c.flip, child: r.child, hold: cholds[i] || r.hold || c.hold,
        label: r.label, noLabel: 1, cls: (c.flip ? 'e-r' : 'e-l') + ' person p' + (i + 1), delay: cd, seat: c.seat });
      if (r.label) labels.push({ x: c.x, y: c.y || 0, t: r.label, d: cd + 0.3 });
    });

    const hx = noHero ? 0 : h.x, cx = t.c && t.c[0] ? t.c[0].x : 30;
    const FXP = { star: [0, -66, 1.1], stars: [14, -70, 1], moon: [-52, -70, 1.1], sun: [52, -72, 1], cloud: [36, -70, 1.1], rain: [22, -70, 1.25], snow: [0, -70, 1.7],
      leaf: [0, 0, 1], dove: [42, -62, 1.1], spark: [hx + 3, -68, 1], heart: [(hx + cx) / 2, -64, 1.1], clash: [(hx + cx) / 2, -52, 1.2], smoke: [46, -40, 1.3], rays: [0, -32, 1.7], fire: [48, 0, 1.2] };
    (sc.fx || t.dfx || []).forEach(n => {
      const p = FXP[n] || [0, -66, 1];
      const g = at(p[0], p[1], prop(n), p[2], 'e-fade', next());
      if (n === 'rays') back = g + back; else sky += g;
    });

    const ground = `<ellipse class="spot${sc.night ? ' night' : ''}" cx="0" cy="-34" rx="130" ry="78"/><ellipse class="ground" cx="0" cy="3" rx="106" ry="8.5"/>`;
    return { svg: ground + back + mid + (own.front || '') + front + sky + '<g class="labels">' + layoutLabels(labels) + '</g>', hx, cx, xs, hs };
  }

  /* 자료에 cast가 없을 때 그 장면 틀이 세우는 사람들 */
  const defCast = tpl => (TPL[tpl] || {}).dc || [];

  window.SCN = { build, lookOf, castOf, defCast, ERA, ROLE, tpls: Object.keys(TPL) };
})();
