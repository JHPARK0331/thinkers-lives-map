/* 사상가의 생애 지도 — 사람과 사물 그림
   모든 그림은 발밑(땅)을 원점으로 하는 SVG 조각 문자열을 돌려준다. 위쪽이 음수이다.
   움직이는 부분은 <g transform="translate(축)"><g class="움직임">…</g></g> 구조로 만든다.
   CSS 움직임은 transform 속성을 덮어쓰므로, 움직임 클래스가 붙는 <g>에는 transform 속성을 두지 않는다. */
(function () {
  'use strict';

  const INK = '#2b302d', WOOD = '#a07c55', DWOOD = '#6e5238', STONE = '#d6d1c4', STONE2 = '#b8b2a3', ROOF = '#a1503f', TILE = '#51605d',
    LEAF = '#5f925c', LEAF2 = '#86ad72', WATER = '#7db1c6', GOLD = '#e3b93c', PAPER = '#f8f2df', RED = '#bd4b3f', IRON = '#4b5157',
    WALL = '#f0e7d3', SKY = '#bcd6dc', DARK = '#23272b';
  const r1 = n => Math.round(n * 10) / 10;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* 자리 잡기: (x, y)로 옮기고 s배로 키운다. cls가 있으면 등장 움직임을 붙인다. */
  function at(x, y, inner, s, cls, delay) {
    const body = cls ? `<g class="${cls}"${delay ? ` style="animation-delay:${delay}s"` : ''}>${inner}</g>` : inner;
    return `<g transform="translate(${r1(x)},${r1(y)})${s && s !== 1 ? ` scale(${s})` : ''}">${body}</g>`;
  }
  /* 회전축을 (x, y)에 두고 움직이는 조각 */
  const an = (cls, x, y, inner) => `<g transform="translate(${x},${y})"><g class="${cls}">${inner}</g></g>`;

  /* ── 손에 드는 물건 (손이 원점) ── */
  const ITEM = {
    book: `<rect x="-5" y="-6" width="10" height="7.6" rx=".8" fill="${RED}"/><rect x="-3.8" y="-5" width="7.6" height="5.4" fill="${PAPER}" stroke="none"/>`,
    scroll: `<rect x="-5.5" y="-4.5" width="11" height="6" fill="${PAPER}"/><circle cx="-5.5" cy="-1.5" r="1.6" fill="${WOOD}"/><circle cx="5.5" cy="-1.5" r="1.6" fill="${WOOD}"/>`,
    slips: `<rect x="-6" y="-5" width="12" height="7" fill="#d8c48f"/><path d="M-3,-5v7M0,-5v7M3,-5v7" stroke="${DWOOD}" stroke-width=".5"/>`,
    cane: `<path d="M0,-6 q3,-4 5,0 M0,-6 V18" fill="none" stroke="${DWOOD}" stroke-width="1.6"/>`,
    staff: `<path d="M0,-22 V18" stroke="${DWOOD}" stroke-width="1.6"/>`,
    cup: `<path d="M-3.2,-5.5 h6.4 l-1.2,5 h-4Z" fill="${STONE}"/>`,
    bowl: `<path d="M-5,-4 h10 q-1,5 -5,5 q-4,0 -5,-5Z" fill="#c98d5a"/>`,
    spear: `<path d="M0,-34 V18" stroke="${DWOOD}" stroke-width="1.4"/><path d="M0,-40 l2.4,6 h-4.8Z" fill="${STONE2}"/>`,
    rifle: `<path d="M-2,4 L16,-14" stroke="${DWOOD}" stroke-width="2.6"/><path d="M8,-6 L22,-20" stroke="${IRON}" stroke-width="1.4"/>`,
    pen: `<path d="M0,0 l5,-9 q2,-3 3,-1 q-1,4 -5,7Z" fill="#f4f0e6"/>`,
    letter: `<rect x="-5" y="-5" width="10" height="7" fill="${PAPER}"/><path d="M-5,-5 l5,4 l5,-4" fill="none"/>`,
    paper: `<rect x="-4.5" y="-7" width="9" height="11" fill="${PAPER}"/><path d="M-2.5,-4h5M-2.5,-1.5h5M-2.5,1h3" stroke="${STONE2}" stroke-width=".6"/>`,
    bag: `<rect x="-5.5" y="0" width="11" height="8" rx="1.2" fill="${DWOOD}"/><path d="M-2.5,0 q2.5,-4 5,0" fill="none"/>`,
    salt: `<path d="M-4,-1 q4,-6 8,0Z" fill="#fbfbf7"/>`,
    knife: `<path d="M0,0 L9,-9 l1.5,2 L3,2Z" fill="${STONE}"/>`,
    lamp: `<path d="M-3,-2 h6 l-1,5 h-4Z" fill="${WOOD}"/><path d="M0,-9 q3,4 0,7 q-3,-3 0,-7Z" fill="#f2a13a"/>`,
    flag: `<path d="M0,-30 V18" stroke="${DWOOD}" stroke-width="1.4"/><path d="M0,-30 h14 l-3,4.5 l3,4.5 h-14Z" fill="${RED}"/>`,
    baby: `<ellipse cx="0" cy="-2" rx="6" ry="3.6" fill="${PAPER}"/><circle cx="4.6" cy="-3.6" r="2.6" fill="#efcba6"/>`,
    branch: `<path d="M-7,2 L7,-4 M0,-1 l3,-5 M-3,0 l-1,-5" fill="none" stroke="${DWOOD}" stroke-width="1.5"/>`,
    coin: `<circle cx="0" cy="-3" r="3.4" fill="${GOLD}"/>`,
    ticket: `<rect x="-4" y="-4.5" width="8" height="5" fill="#f1d9a0"/>`,
    medal: `<path d="M-2,-9 l2,5 l2,-5" fill="none" stroke="${RED}" stroke-width="1.6"/><circle cx="0" cy="-1.5" r="3.6" fill="${GOLD}"/>`,
    tool: `<path d="M0,2 V-14" stroke="${DWOOD}" stroke-width="1.6"/><path d="M-4,-15 h8 v3.4 h-8Z" fill="${IRON}"/>`,
    spade: `<path d="M0,-18 V10" stroke="${DWOOD}" stroke-width="1.6"/><path d="M-3.4,10 h6.8 v6 q-3.4,4 -6.8,0Z" fill="${IRON}"/>`
  };

  /* ── 사람 ──
     o: { x, y, s, flip, look, pose, hold, child, label, cls, delay, seat }
     look: { skin, hair, top, bot, style, hs, hat, hatc, beard, bc, must, glasses, sash, trim, drape, collar, tie, halo, skirt }
     style: suit | coat | work | uniform | dhoti (다리가 보이는 옷) / robe | toga | gown | monk | dress (긴 옷)
     pose: stand | talk | point | give | hold | read | desk | sit | med | walk | bow | lie | cheer | grief */
  function person(o) {
    o = o || {};
    const L = o.look || {};
    const sk = L.skin || '#efcba6', hr = L.hair || '#2c2723', top = L.top || '#4a5560', bot = L.bot || '#30363c';
    const st = L.style || 'suit';
    const long = /^(robe|toga|gown|monk|dress)$/.test(st);
    const bare = st === 'monk' || st === 'dhoti';
    const slv = bare ? sk : top;
    const pose = o.pose || 'stand';
    const kid = o.child || L.child;
    const sc = (o.s || 1) * (kid ? 0.64 : 1);
    const walk = pose === 'walk', seated = pose === 'sit' || pose === 'desk', med = pose === 'med', lie = pose === 'lie';
    const drop = med ? 15 : seated ? 9 : 0;
    const ANG = { stand: [7, -7], talk: [74, -7], point: [96, -7], give: [78, -7], hold: [60, -7], read: [56, 44], desk: [62, 34], sit: [24, -4],
      med: [30, -30], walk: [0, 0], bow: [30, 14], lie: [5, -5], cheer: [152, -152], grief: [146, 132] };
    const ang = ANG[pose] || ANG.stand;
    const fCls = { talk: 'a-talk', desk: 'a-write', cheer: 'a-wave', give: 'a-give', walk: 'a-sw' }[pose] || '';
    const bCls = { cheer: 'a-wave2', walk: 'a-sw2' }[pose] || '';
    const aw = st === 'robe' ? 5.4 : 4.2;
    const arm = (x, a, cls, it) => `<g transform="translate(${x},${-33 + drop}) rotate(${-a})"><g${cls ? ` class="${cls}"` : ''}><rect x="${-aw / 2}" y="-1.5" width="${aw}" height="16" rx="2.1" fill="${slv}"/><circle cy="15.2" r="2.3" fill="${sk}"/>${it ? `<g transform="translate(0,15.6) rotate(${a})">${it}</g>` : ''}</g></g>`;
    const item = ITEM[o.hold] || (pose === 'read' ? ITEM.book : '');

    /* 아랫몸 */
    const shoe = L.shoe || '#2a2623';
    const botc = st === 'dhoti' ? sk : bot;
    const gc = st === 'dress' ? (L.skirt || top) : top;
    const leg = (x, cls) => `<g transform="translate(${x},-20)"><g${walk ? ` class="${cls}"` : ''}><rect x="-2.3" width="4.6" height="19" rx="1.5" fill="${botc}"/><ellipse cx=".9" cy="19.2" rx="3.3" ry="1.5" fill="${shoe}"/></g></g>`;
    const foot = (x, cls) => `<g${walk ? ` class="${cls}"` : ''}><ellipse cx="${x}" cy="-.4" rx="3" ry="1.4" fill="${shoe}"/></g>`;
    let lower;
    if (med) lower = `<ellipse cx="0" cy="-4.6" rx="13.5" ry="5.2" fill="${long ? gc : botc}"/>`;
    else if (seated) lower = (o.seat === 0 ? '' : `<rect x="-8" y="-11" width="13" height="11" rx="1.5" fill="#b3a184"/>`) + (long
      ? `<path d="M-7.6,-11.5 H7 L14.5,-12 L16,0 H-8.6Z" fill="${gc}"/>`
      : `<path d="M-5.6,-13.6 H11.2 a2.4,2.4 0 0 1 2.4,2.4 V-1 H8.9 V-9 H-5.6Z" fill="${botc}"/><ellipse cx="12.2" cy="-.8" rx="3.5" ry="1.5" fill="${shoe}"/>`);
    else lower = long
      ? foot(-3.6, 'f-a') + foot(3.6, 'f-b') + `<path d="M-8,-20.5 h16 l2.8,19.5 h-21.6Z" fill="${gc}"/>`
      : leg(-3, 'l-a') + leg(3, 'l-b');

    /* 윗몸 */
    const base = (w, c) => `<path d="M${-w},-35.5 h${2 * w} l1.4,16.5 h${-2 * w - 2.8}Z" fill="${c}"/>`;
    const neck = `<rect x="-1.9" y="-38" width="3.8" height="3.4" fill="${sk}" stroke="none"/>`;
    let up;
    switch (st) {
      case 'robe': up = base(6.6, top) + `<path d="M-3.4,-35.5 L0,-28.4 L3.4,-35.5" fill="none" stroke="${L.trim || '#f6f1e4'}" stroke-width="1.7"/><rect x="-8" y="-22.4" width="16" height="2.7" fill="${L.sash || '#3c4548'}"/>`; break;
      case 'toga': up = base(6.6, top) + `<path d="M-6.8,-35.5 h4.6 L8.2,-21.5 V-19 H3.5Z" fill="${L.drape || '#c8a96a'}"/>`; break;
      case 'gown': up = base(6.8, top) + `<path d="M0,-33 V-19" stroke="${INK}" stroke-width=".5"/>` + (L.collar === 'band'
        ? `<path d="M-4.6,-36 h9.2 l-1.6,4.4 h-6Z" fill="#f6f3ea"/>` : `<ellipse cx="0" cy="-35.4" rx="6.6" ry="2.3" fill="#f6f3ea"/>`); break;
      case 'monk': up = base(6.6, sk) + `<path d="M-6.8,-35.5 h3.8 L8.2,-25 V-19 H-8.2Z" fill="${top}"/>`; break;
      case 'dress': up = `<path d="M-5.8,-35.5 h11.6 l-.8,15 h-10Z" fill="${top}"/><path d="M-3,-35.5 L0,-31 L3,-35.5" fill="#f6f3ea"/>`; break;
      case 'coat': up = base(6.6, top) + `<path d="M-8,-20 h16 l.8,10.5 h-6.4 l-2.4,-7 l-2.4,7 h-6.4Z" fill="${top}"/><path d="M-2.4,-35.5 h4.8 l-2.4,6Z" fill="#f6f3ea"/><circle cx="0" cy="-26" r=".7" fill="${GOLD}" stroke="none"/><circle cx="0" cy="-22.6" r=".7" fill="${GOLD}" stroke="none"/>`; break;
      case 'uniform': up = base(6.6, top) + `<rect x="-8" y="-22.4" width="16" height="2.3" fill="#3a3327"/><path d="M-5.5,-35 L5.5,-22.6" stroke="#3a3327" stroke-width="1.3"/>`; break;
      case 'dhoti': up = base(6.2, sk) + `<path d="M-6.4,-35.5 h3.8 L7.8,-24 V-20 H-1.5Z" fill="${top}"/><path d="M-7.8,-21 h15.6 l.6,12 h-16.8Z" fill="${top}"/>`; break;
      case 'work': up = base(6.6, top) + `<path d="M-2.2,-35.5 h4.4 l-2.2,3.6Z" fill="${sk}" stroke="none"/>`; break;
      default: up = base(6.6, top) + `<path d="M-2.8,-35.5 h5.6 L0,-27.6Z" fill="#f6f3ea"/><path d="M0,-33.4 v6.2" stroke="${L.tie || '#7a2f2f'}" stroke-width="1.6"/>`;
    }

    /* 머리 */
    const hs = L.hs || 'short', bc = L.bc || hr, hc = L.hatc || '#8a6f4a';
    let h = '';
    if (L.halo) h += `<circle cx=".4" cy="0" r="12" fill="#f8de7c" opacity=".6" stroke="none"/>`;
    if (hs === 'long') h += `<path d="M-7.4,-2 q-2,10 1.4,14.5 h8 v-13Z" fill="${hr}"/>`;
    if (hs === 'mane') h += `<circle cx="-.6" cy="-.4" r="9.2" fill="${hr}"/>`;
    if (hs !== 'bald') h += `<circle cx="-.9" cy="-1.1" r="7.1" fill="${hr}"/>`;
    if (hs === 'bun') h += `<circle cx="-.5" cy="-8.7" r="3" fill="${hr}"/>`;
    if (hs === 'updo') h += `<circle cx="-6.4" cy="-4.4" r="3.5" fill="${hr}"/>`;
    if (hs === 'curly') h += [[-6.6, -2.6], [-4.2, -6.8], [0, -8.2], [4.2, -6.6]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="2.7" fill="${hr}"/>`).join('');
    if (hs === 'wig') h += `<circle cx="-6.8" cy="3" r="2.7" fill="${hr}"/><circle cx="-6.4" cy="7.2" r="2.5" fill="${hr}"/><circle cx="6.8" cy="4.6" r="2.3" fill="${hr}"/>`;
    h += `<circle cx=".6" cy=".7" r="6.3" fill="${sk}"/>`;
    if (hs === 'bald') h += `<path d="M-5.4,2 q-1.6,-3.6 .6,-6" fill="none" stroke="${hr}" stroke-width="1.9"/>`;
    if (L.beard === 1) h += `<path d="M-2.8,4 q3.6,5.4 7.6,-.6 q.6,6 -3.6,7.2 q-4,-.6 -4,-6.6Z" fill="${bc}"/>`;
    if (L.beard === 2) h += `<path d="M-3.6,3.4 q4.2,4.8 9,-.4 q1.8,9.4 -3.8,14.2 q-5.8,-4.2 -5.2,-13.8Z" fill="${bc}"/>`;
    if (L.must) h += `<path d="M-.6,3.6 q2,-1.6 4.4,0" fill="none" stroke="${bc}" stroke-width="1.7" stroke-linecap="round"/>`;
    h += (med || lie)
      ? `<path d="M-1.9,-.2 q1,.9 2,0 M2.1,-.2 q1,.9 2,0" fill="none" stroke="${INK}" stroke-width=".7"/>`
      : `<circle cx="-.9" cy="-.3" r=".95" fill="${INK}" stroke="none"/><circle cx="3.1" cy="-.3" r=".95" fill="${INK}" stroke="none"/>`;
    if (L.glasses) h += `<g fill="none" stroke="${INK}" stroke-width=".6"><circle cx="-.9" cy="-.3" r="2.1"/><circle cx="3.2" cy="-.3" r="2.1"/></g>`;
    switch (L.hat) {
      case 'crown': h += `<path d="M-5.6,-5 l.8,-6 l2.8,3.6 l2.4,-5 l2.4,5 l2.8,-3.6 l.8,6Z" fill="${GOLD}"/>`; break;
      case 'tall': h += `<path d="M-5.8,-4.8 h12 v-3.4 q-6,-4.6 -12,0Z" fill="${DARK}"/><rect x="-1.6" y="-12" width="3.8" height="4.4" fill="${DARK}"/>`; break;
      case 'top': h += `<rect x="-5" y="-15.5" width="10.8" height="10" rx="1" fill="${DARK}"/><rect x="-8.2" y="-6.4" width="17.2" height="1.9" rx=".9" fill="${DARK}"/>`; break;
      case 'brim': h += `<ellipse cx=".4" cy="-5" rx="10.4" ry="2.1" fill="${hc}"/><path d="M-5.6,-5.2 q6,-9.8 12,0Z" fill="${hc}"/>`; break;
      case 'tri': h += `<path d="M-9.4,-4.6 q9.8,-3.6 19.4,0 l-3.6,-4.2 q-6.2,-4.2 -12.2,0Z" fill="${DARK}"/>`; break;
      case 'helmet': h += `<path d="M-6.8,-2.6 a7.2,7.2 0 0 1 14.4,0Z" fill="#b89258"/><path d="M-6,-8.4 q6.4,-9.4 13,0" fill="none" stroke="${RED}" stroke-width="2.6"/>`; break;
      case 'steel': h += `<path d="M-8.6,-3 q0,-9 9,-9 q9,0 9,9Z" fill="${hc}"/>`; break;
      case 'cap': h += `<path d="M-6.8,-4.4 q6.6,-6.8 13.4,-1 l3.4,1.8 h-16.8Z" fill="${hc}"/>`; break;
      case 'turban': h += `<ellipse cx=".3" cy="-6" rx="8" ry="4.8" fill="${hc}"/>`; break;
      case 'veil': h += `<path d="M-7.8,8 q-2.4,-16.6 8.2,-16.6 q9.6,0 7.8,9.4 l-2.2,-2.8 q-5.2,-5.2 -11,0Z" fill="${hc}"/>`; break;
      case 'mortar': h += `<rect x="-4.8" y="-8.4" width="10.6" height="3.6" fill="${DARK}"/><path d="M-8.4,-9 l8.8,-3.4 l8.8,3.4 l-8.8,3.2Z" fill="${DARK}"/>`; break;
    }

    const upG = `<g transform="translate(0,${drop})">${neck}${up}<g transform="translate(0,-43)">${h}</g></g>`;
    let fig;
    if (pose === 'bow') fig = lower + `<g transform="translate(0,-20) rotate(24) translate(0,20)">${arm(-5.6, ang[1], '')}${upG}${arm(5.6, ang[0], '', item)}</g>`;
    else fig = arm(-5.6, ang[1], bCls) + lower + upG + arm(5.6, ang[0], fCls, item);
    if (lie) fig = `<g transform="translate(21,-5) rotate(-90)">${fig}</g>`;
    const inner = `<g transform="scale(${o.flip ? -1 : 1},1)"><g class="fig${walk ? ' w-bob' : ''}" stroke="${INK}" stroke-width=".7" stroke-linejoin="round">${fig}</g></g>`;
    const lab = o.label && !o.noLabel ? label(o.x || 0, o.y || 0, o.label, (o.delay || 0) + 0.3) : '';
    return at(o.x || 0, o.y || 0, inner, sc, o.cls, o.delay) + lab;
  }

  /* 발밑 이름표. 장면에서는 그림에 가려지지 않도록 맨 위 층에 따로 그린다. */
  const label = (x, y, text, delay) =>
    at(x, y + 8.6, `<text class="fl" text-anchor="middle">${esc(text)}</text>`, 1, 'e-fade', delay || 0);

  /* 여러 사람의 머리와 어깨 (배심원, 의원, 조문객, 따르는 사람들) */
  function crowd(n, cols, pal) {
    pal = pal || ['#5d6f7c', '#8a6b52', '#6f8362', '#7a5f7c', '#a08456', '#4f5d66'];
    cols = cols || 5;
    let s = '';
    for (let i = n - 1; i >= 0; i--) {
      const row = Math.floor(i / cols), col = i % cols;
      const x = (col - (cols - 1) / 2) * 11 + (row % 2 ? 5 : 0), y = -row * 9;
      s += `<g transform="translate(${x},${y})"><path d="M-5.4,0 v-6 q0,-5 5.4,-5 q5.4,0 5.4,5 v6Z" fill="${pal[i % pal.length]}"/><circle cy="-15" r="4.6" fill="${i % 3 === 1 ? '#d9b08a' : '#efcba6'}"/><path d="M-4.6,-16 a4.6,4.6 0 0 1 9.2,0 q-4.6,-3 -9.2,0Z" fill="${i % 4 === 2 ? '#8a7a66' : '#2c2723'}"/></g>`;
    }
    return `<g stroke="${INK}" stroke-width=".6" stroke-linejoin="round">${s}</g>`;
  }

  /* ── 사물 ── */
  const W = (x, y, w, h, c, rx) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"${rx ? ` rx="${rx}"` : ''} fill="${c}"/>`;
  const tree = (c1, c2) => `<rect x="-2.4" y="-16" width="4.8" height="16" fill="${DWOOD}"/><circle cx="-7" cy="-21" r="8" fill="${c1}"/><circle cx="7" cy="-22" r="8.5" fill="${c1}"/><circle cx="0" cy="-30" r="10" fill="${c2}"/>`;
  const quad = (body, head, extra) => `${W(-11, -10, 3, 10, body)}${W(-5.5, -10, 3, 10, body)}${W(4, -10, 3, 10, body)}${W(9, -10, 3, 10, body)}<ellipse cx="0" cy="-13" rx="13.5" ry="6.4" fill="${body}"/>${head}${extra || ''}`;
  const P = {
    house: () => W(-17, -19, 34, 19, WALL) + `<path d="M-21,-19 L0,-33 L21,-19Z" fill="${ROOF}"/>` + W(-4, -12, 8, 12, DWOOD) + W(8, -14, 6, 6, SKY),
    ehouse: () => W(-18, -17, 36, 17, WALL) + `<path d="M-26,-16 q5,-2 7,-9 h38 q2,7 7,9Z" fill="${TILE}"/>` + W(-4.5, -12, 9, 12, DWOOD) + W(-16, -17, 2.4, 17, RED) + W(13.6, -17, 2.4, 17, RED),
    hut: () => W(-13, -13, 26, 13, '#e6d8b8') + `<path d="M-18,-12 L0,-27 L18,-12Z" fill="#c2a25e"/>` + W(-3.5, -9, 7, 9, DWOOD),
    palace: () => W(-30, -6, 60, 6, STONE) + W(-24, -22, 48, 16, RED) + W(-6, -18, 12, 12, DWOOD) + `<path d="M-33,-21 q6,-2 8,-9 h50 q2,7 8,9Z" fill="${TILE}"/>` + W(-14, -38, 28, 9, RED) + `<path d="M-21,-37 q5,-2 6,-8 h30 q1,6 6,8Z" fill="${TILE}"/>`,
    ipalace: () => W(-30, -24, 60, 24, '#ecd9b4') + `<path d="M-5,0 v-10 q5,-7 10,0 v10Z" fill="${DWOOD}"/><path d="M-22,-8 v-6 q3,-4 6,0 v6Z M16,-8 v-6 q3,-4 6,0 v6Z" fill="${SKY}"/><path d="M-9,-24 q0,-15 9,-19 q9,4 9,19Z" fill="#d9a441"/><path d="M-27,-24 q0,-9 6,-12 q6,3 6,12Z M15,-24 q0,-9 6,-12 q6,3 6,12Z" fill="#d9a441"/><path d="M0,-43 v-6" stroke="${GOLD}" stroke-width="1.4"/>`,
    castle: () => W(-24, -24, 48, 24, STONE) + W(-32, -34, 10, 34, STONE2) + W(22, -34, 10, 34, STONE2) + `<path d="M-34,-34 l7,-11 l7,11Z M20,-34 l7,-11 l7,11Z" fill="#5a6c86"/><path d="M-5,0 v-11 q5,-6 10,0 v11Z" fill="${DWOOD}"/><path d="M-14,-16 h4 v5 h-4Z M10,-16 h4 v5 h-4Z" fill="${SKY}"/>`,
    temple: () => W(-30, -4, 60, 4, STONE2) + [-24, -12, 0, 12, 24].map(x => W(x - 2.2, -27, 4.4, 23, '#ece8dc')).join('') + W(-28, -30.4, 56, 3.4, STONE) + `<path d="M-30,-30.4 L0,-43 L30,-30.4Z" fill="${STONE}"/>`,
    stoa: () => W(-22, -3, 44, 3, STONE2) + [-16, 0, 16].map(x => W(x - 2.4, -30, 4.8, 27, '#ece8dc')).join('') + W(-21, -33.4, 42, 3.4, STONE),
    school: () => W(-28, -26, 56, 26, '#e9dcc3') + `<path d="M-31,-26 L0,-38 L31,-26Z" fill="${ROOF}"/>` + W(-4, -13, 8, 13, DWOOD) + [-21, -12, 12, 21].map(x => W(x - 2.5, -20, 5, 7, SKY)).join(''),
    univ: () => W(-28, -22, 56, 22, '#d8cdb8') + W(-7, -38, 14, 38, '#cbbfa8') + `<path d="M-8.5,-38 L0,-52 L8.5,-38Z" fill="#5a6c86"/><path d="M-28,-22 l5,-7 l5,7Z M18,-22 l5,-7 l5,7Z" fill="#5a6c86"/><path d="M-3.5,0 v-10 q3.5,-5 7,0 v10Z" fill="${DWOOD}"/><circle cx="0" cy="-30" r="3" fill="${PAPER}"/>` + [-20, 20].map(x => W(x - 2.5, -16, 5, 8, SKY)).join(''),
    shelf: () => W(-16, -34, 32, 34, DWOOD) + [0, 1, 2].map(r => [0, 1, 2, 3, 4, 5].map(i => W(-14 + i * 4.7, -32 + r * 11, 3.9, 8.6, [RED, '#5d7a86', GOLD, '#6f8362', '#7a5f7c', PAPER][(i + r) % 6])).join('')).join(''),
    eshelf: () => W(-16, -34, 32, 34, DWOOD) + [0, 1, 2].map(r => [0, 1, 2, 3].map(i => `<circle cx="${-10.5 + i * 7}" cy="${-27.5 + r * 11}" r="3.2" fill="#d8c48f"/>`).join('')).join(''),
    gate: () => W(-30, -20, 60, 20, STONE2) + `<path d="M-8,0 v-11 q8,-9 16,0 v11Z" fill="${DARK}"/>` + W(-20, -31, 40, 10, RED) + `<path d="M-27,-30 q5,-2 6,-8 h42 q1,6 6,8Z" fill="${TILE}"/>`,
    igate: () => W(-22, -30, 9, 30, '#e2cfa6') + W(13, -30, 9, 30, '#e2cfa6') + `<path d="M-24,-30 h48 l-4,-8 h-40Z" fill="#c98d5a"/><path d="M-13,-30 q13,10 26,0" fill="none" stroke="#c98d5a" stroke-width="2"/>`,
    wallb: () => W(-34, -44, 68, 44, '#a9a295') + `<path d="M-34,-33h68M-34,-22h68M-34,-11h68" stroke="#8d8679" stroke-width=".7"/>` + W(-9, -38, 18, 12, DARK) + `<path d="M-4.5,-38v12M0,-38v12M4.5,-38v12" stroke="${STONE2}" stroke-width="1.4"/>`,
    tree: () => tree(LEAF, LEAF2),
    bodhi: () => `<path d="M-4,0 q2,-14 -1,-26 h10 q-3,12 -1,26Z" fill="${DWOOD}"/><circle cx="-17" cy="-32" r="13" fill="${LEAF}"/><circle cx="17" cy="-33" r="13.5" fill="${LEAF}"/><circle cx="0" cy="-45" r="16" fill="${LEAF2}"/><circle cx="-8" cy="-27" r="9" fill="${LEAF2}"/><circle cx="9" cy="-27" r="9" fill="${LEAF}"/>`,
    pine: () => W(-2, -8, 4, 8, DWOOD) + `<path d="M-11,-8 L0,-24 L11,-8Z" fill="#4d7a5a"/><path d="M-8.5,-18 L0,-33 L8.5,-18Z" fill="#5b8b66"/>`,
    forest: () => at(-15, 0, P.pine(), 1.1) + at(14, 0, tree(LEAF, LEAF2), .9) + at(0, 1, P.pine(), 1.35),
    bare: () => `<path d="M0,0 V-22 M0,-12 l-8,-8 M0,-16 l8,-7 M0,-22 l-4,-7 M0,-22 l5,-6" fill="none" stroke="${DWOOD}" stroke-width="2.4" stroke-linecap="round"/>`,
    sapling: () => `<path d="M0,0 V-11" stroke="${DWOOD}" stroke-width="1.6"/><path d="M0,-9 q-7,-2 -7,-8 q7,0 7,8Z M0,-11 q7,-2 7,-9 q-7,1 -7,9Z" fill="${LEAF2}"/>`,
    mountain: () => `<path d="M-36,0 L-10,-36 L4,-16 L16,-28 L38,0Z" fill="#a7b3a6"/><path d="M-10,-36 l-6.4,9 l4,-2 l3,3 l3.4,-3 l2,1.2Z" fill="#f6f6f2"/>`,
    hill: () => `<path d="M-34,0 q16,-26 34,-8 q14,-12 32,8Z" fill="#b9c8a4"/>`,
    cliff: () => `<path d="M-30,0 V-26 h22 l6,8 l8,2 l4,16Z" fill="#b7ad98"/>`,
    sea: () => W(-44, -7, 88, 8, WATER) + [0, 1].map(i => `<g transform="translate(${i * 6},${-7 + i * 4})"><g class="wave"><path d="M-46,0 q5.5,-5 11,0 t11,0 t11,0 t11,0 t11,0 t11,0 t11,0 t11,0" fill="none" stroke="#f4fbfc" stroke-width="1.8"/></g></g>`).join(''),
    river: () => `<path d="M-44,-2 q14,-7 30,-2 t30,0 t28,-1 v6 h-88Z" fill="${WATER}"/>`,
    ship: () => `<path d="M0,-12 V-42" stroke="${DWOOD}" stroke-width="1.8"/><path d="M2,-40 q16,8 2,24Z" fill="${PAPER}"/><path d="M-2,-38 q-12,8 -1,20Z" fill="#efe3c4"/><path d="M-22,-13 h44 l-7,13 h-30Z" fill="${WOOD}"/>`,
    steamer: () => W(-9, -26, 6, 12, DARK) + W(2, -24, 5, 10, DARK) + W(-16, -18, 30, 7, PAPER) + `<path d="M-28,-12 h56 l-8,12 h-40Z" fill="#3f4a55"/><path d="M-22,-6 h44" stroke="${RED}" stroke-width="1.6"/>` + an('rise', -6, -27, `<circle r="3.6" fill="#c9c9c4" stroke="none"/>`),
    cart: () => W(-16, -19, 30, 10, WOOD) + `<path d="M-16,-19 q15,-13 30,0Z" fill="#e6d8b8"/><path d="M14,-12 h12" stroke="${DWOOD}" stroke-width="1.6"/>` + an('spin', -6, -6, `<circle r="6" fill="none" stroke="${DWOOD}" stroke-width="1.8"/><path d="M-6,0h12M0,-6v12" stroke="${DWOOD}" stroke-width="1"/>`),
    horse: () => quad('#8a5f3c', `<path d="M9,-16 l7,-13 l5,2 l2,7 l-4,1 l-3,8Z" fill="#8a5f3c"/><path d="M15,-29 l2,-4 l2,5Z" fill="#8a5f3c"/><path d="M-13,-15 q-7,3 -6,11" fill="none" stroke="#4a3322" stroke-width="2.2"/>`),
    ox: () => quad('#6d7f8c', `<path d="M10,-17 h8 q5,1 5,6 q-2,4 -7,3 l-6,-3Z" fill="#6d7f8c"/><path d="M15,-17 q-1,-6 4,-7 M19,-17 q2,-5 6,-4" fill="none" stroke="${PAPER}" stroke-width="1.6"/><path d="M-13,-14 q-5,2 -4,9" fill="none" stroke="#4a5862" stroke-width="1.8"/>`),
    train: () => W(-30, -17, 22, 13, '#5d6f7c') + W(-27, -14, 5, 5, SKY) + W(-19, -14, 5, 5, SKY) + W(-6, -15, 26, 11, DARK) + W(10, -23, 5, 9, DARK) + W(-6, -22, 9, 8, '#3a4047') + `<path d="M20,-4 l7,4 h-7Z" fill="${RED}"/>` + [-24, -14, 0, 12].map(x => `<circle cx="${x}" cy="-3" r="3.4" fill="${IRON}"/>`).join('') + an('rise', 12, -25, `<circle r="4" fill="#d9d9d4" stroke="none"/>`),
    plane: () => `<path d="M-24,-3 q4,-6 34,-6 q12,0 14,5 q-3,4 -14,4 h-30Z" fill="#e9edf0"/><path d="M-4,-6 l-10,-13 h7 l14,13Z M-2,-2 l-8,9 h6 l12,-9Z" fill="#b9c4cc"/><path d="M-24,-4 l-5,-9 h5 l6,8Z" fill="${RED}"/>`,
    cradle: () => `<path d="M-13,0 q13,7 26,0" fill="none" stroke="${DWOOD}" stroke-width="2"/><path d="M-12,-12 h24 l-2.5,10 h-19Z" fill="${WOOD}"/><ellipse cx="1.5" cy="-12.5" rx="8.5" ry="3" fill="${PAPER}"/><circle cx="-6" cy="-14.5" r="3.6" fill="#efcba6"/>`,
    bed: () => W(-27, -9, 54, 5, '#e9e2d0') + W(-28, -5, 3.4, 5, DWOOD) + W(24.6, -5, 3.4, 5, DWOOD) + W(-29, -17, 3.6, 17, DWOOD) + `<ellipse cx="-20" cy="-10.5" rx="6.4" ry="2.6" fill="#fbf8ee"/>`,
    blanket: () => `<path d="M-8,-11.5 q16,-7 33,0 v4 h-33Z" fill="#8aa0b4"/>`,
    grave: () => `<path d="M-15,0 q15,-22 30,0Z" fill="#9fb58a"/>` + W(-3, -6, 6, 6, STONE),
    tomb: () => `<path d="M-7,0 v-15 q7,-8 14,0 v15Z" fill="${STONE}"/><path d="M-3.5,-12h7M-3.5,-8.6h7" stroke="${STONE2}" stroke-width=".8"/><path d="M-13,0 q3,-5 5,0 M9,0 q3,-5 5,0" fill="none" stroke="${LEAF}" stroke-width="1.4"/>`,
    coffin: () => `<path d="M-9,-7 h18 l2,7 h-22Z" fill="${DWOOD}"/><path d="M0,-5.4 v3.6 M-1.6,-4.2 h3.2" stroke="${PAPER}" stroke-width=".8"/>`,
    book: (o) => `<path d="M-13,-28 h23 q3,0 3,3 v25 h-23 q-3,0 -3,-3Z" fill="${(o && o.c) || RED}"/><path d="M-10,0 h23 v-3 h-23 q-1.5,0 -1.5,1.5 t1.5,1.5Z" fill="${PAPER}"/>${o && o.t ? `<text class="bt" x="1.5" y="-13" text-anchor="middle">${esc(o.t)}</text>` : `<path d="M-6,-19h14M-6,-14h14" stroke="${PAPER}" stroke-width="1.3"/>`}`,
    books: () => W(-11, -5, 22, 5, '#5d7a86') + W(-9, -10, 20, 5, RED) + W(-10, -15, 19, 5, GOLD) + W(-7, -20, 16, 5, '#6f8362'),
    slips: () => W(-13, -15, 26, 15, '#d8c48f') + `<path d="M-9,-15v15M-5,-15v15M-1,-15v15M3,-15v15M7,-15v15" stroke="${DWOOD}" stroke-width=".6"/><path d="M-13,-11h26M-13,-4h26" stroke="${RED}" stroke-width=".8"/>`,
    desk: () => W(-15, -14, 30, 3, WOOD) + W(-13, -11, 3, 11, DWOOD) + W(10, -11, 3, 11, DWOOD) + `<path d="M-8,-14 l2,-1.6 h9 l-2,1.6Z" fill="${PAPER}"/>` + W(8, -18, 3.4, 4, DARK),
    candle: () => W(-1.6, -10, 3.2, 10, PAPER) + an('flick', 0, -10, `<path d="M0,-7 q3.2,4 0,7 q-3.2,-3 0,-7Z" fill="#f2a13a" stroke="none"/>`),
    stove: () => W(-11, -30, 22, 30, '#c7d3cf') + W(-13, -33, 26, 4, '#9fb0aa') + W(-6, -13, 12, 9, DARK) + an('flick', 0, -5, `<path d="M0,-8 q4.4,5 0,8 q-4.4,-3 0,-8Z" fill="#f2a13a" stroke="none"/>`) + `<path d="M-11,-20h22" stroke="#9fb0aa" stroke-width=".8"/>`,
    board: () => W(-17, -34, 34, 22, '#33473f') + W(-18.5, -35.5, 37, 2.2, WOOD) + W(-18.5, -12.6, 37, 2.2, WOOD) + `<path d="M-12,-12 l-4,12 M12,-12 l4,12" stroke="${DWOOD}" stroke-width="1.6"/><path d="M-12,-28h13M-12,-23h20M-12,-18h9" stroke="#e9efe9" stroke-width="1.1"/>`,
    sign: (o) => W(-1.4, -13, 2.8, 13, DWOOD) + W(-21, -27, 42, 14, PAPER, 2) + `<text class="sg" y="-17" text-anchor="middle">${esc((o && o.t) || '')}</text>`,
    star: () => an('twinkle', 0, 0, `<path d="M0,-8 l2.2,5.4 l5.8,.5 l-4.4,3.8 l1.4,5.7 l-5,-3.1 l-5,3.1 l1.4,-5.7 l-4.4,-3.8 l5.8,-.5Z" fill="#f6d04a" stroke="${INK}" stroke-width=".6" stroke-linejoin="round"/>`),
    stars: () => [[-22, 4, .5], [0, -6, .7], [20, 5, .45], [-10, -14, .4], [12, -13, .5]].map(p => at(p[0], p[1], P.star(), p[2])).join(''),
    moon: () => `<path d="M3,-10 a10,10 0 1 0 6,17 a8,8 0 1 1 -6,-17Z" fill="#f6e59a" stroke="${INK}" stroke-width=".6"/>`,
    sun: () => `<circle r="8" fill="#f6c84a" stroke="${INK}" stroke-width=".6"/>` + an('spin slow', 0, 0, `<path d="M0,-14v-5M0,14v5M-14,0h-5M14,0h5M-10,-10l-3.5,-3.5M10,10l3.5,3.5M-10,10l-3.5,3.5M10,-10l3.5,-3.5" stroke="#f6c84a" stroke-width="2" stroke-linecap="round"/>`),
    heart: () => an('beat', 0, 0, `<path d="M0,6 q-11,-7 -8.5,-13.5 q2.6,-5 8.5,-.4 q5.9,-4.6 8.5,.4 q2.5,6.5 -8.5,13.5Z" fill="#d9525a" stroke="${INK}" stroke-width=".6"/>`),
    spark: () => an('twinkle', 0, 0, `<path d="M0,-11 l2.6,8.4 l8.4,2.6 l-8.4,2.6 l-2.6,8.4 l-2.6,-8.4 l-8.4,-2.6 l8.4,-2.6Z" fill="#f6d04a" stroke="${INK}" stroke-width=".6" stroke-linejoin="round"/>`),
    clash: () => an('twinkle', 0, 0, `<path d="M-2,-12 l5,8 l-4,1 l4,10 l-8,-10 l4,-1Z" fill="#f08a3c" stroke="${INK}" stroke-width=".6" stroke-linejoin="round"/>`),
    cloud: () => an('float', 0, 0, `<path d="M-14,0 q-6,-1 -4,-6 q2,-4 7,-2 q2,-7 10,-5 q6,2 5,7 q7,0 5,6Z" fill="#f4f6f6" stroke="${INK}" stroke-width=".5"/>`),
    rain: () => at(0, 0, P.cloud().replace('#f4f6f6', '#bfc7cc')) + [-9, -1, 7].map((x, i) => `<g transform="translate(${x},2)"><g class="fall" style="animation-delay:${i * .3}s"><path d="M0,0 l-1.6,5" stroke="${WATER}" stroke-width="1.4" stroke-linecap="round"/></g></g>`).join(''),
    snow: () => [[-20, 0], [-8, -8], [4, -2], [16, -9], [26, 1], [-28, -9]].map((p, i) => `<g transform="translate(${p[0]},${p[1]})"><g class="fall" style="animation-delay:${i * .37}s"><circle r="1.7" fill="#fff" stroke="${STONE2}" stroke-width=".4"/></g></g>`).join(''),
    fire: () => an('flick', 0, 0, `<path d="M0,-22 q11,11 6,20 q-2,3 -6,2 q-4,1 -6,-2 q-5,-9 6,-20Z" fill="#ef7b2e" stroke="${INK}" stroke-width=".6"/><path d="M0,-11 q5,5 2,10 q-2,1 -4,0 q-3,-5 2,-10Z" fill="#f6d04a" stroke="none"/>`),
    smoke: () => [0, 1, 2].map(i => `<g transform="translate(${i * 5 - 5},0)"><g class="rise" style="animation-delay:${i * .6}s"><circle r="${4 + i}" fill="#b9bbb8" stroke="none" opacity=".8"/></g></g>`).join(''),
    dove: () => an('float', 0, 0, `<path d="M-10,0 q4,-7 11,-4 l6,-6 q1,6 -3,9 q-5,5 -14,1Z" fill="#fbfbf7" stroke="${INK}" stroke-width=".6"/><path d="M-10,0 l-4,1" stroke="${GOLD}" stroke-width="1.4"/><path d="M-2,-3 q2,-9 9,-10 q-1,6 -5,9Z" fill="#eef0ee" stroke="${INK}" stroke-width=".6"/>`),
    rays: () => an('spin slow', 0, 0, [0, 30, 60, 90, 120, 150].map(a => `<path d="M-30,0 h60" stroke="#f6d04a" stroke-width="2.4" opacity=".55" transform="rotate(${a})"/>`).join('')),
    leaf: () => [[-8, -30], [6, -36], [14, -24]].map((p, i) => `<g transform="translate(${p[0]},${p[1]})"><g class="fall slow" style="animation-delay:${i * .8}s"><path d="M0,0 q4,-3 6,1 q-4,3 -6,-1Z" fill="#c98d3a" stroke="none"/></g></g>`).join(''),
    bars: () => W(-24, -50, 48, 3, IRON) + W(-24, -1, 48, 3, IRON) + [-20, -12, -4, 4, 12, 20].map(x => W(x - 1.2, -48, 2.4, 48, IRON)).join(''),
    tower: () => W(-11, -40, 22, 40, STONE2) + `<path d="M-13,-40 h4 v-4 h4 v4 h5 v-4 h5 v4 h4 v-4 h4 v8 h-26Z" fill="${STONE2}"/>` + W(-2.5, -30, 5, 8, DARK) + W(-3.5, -9, 7, 9, DWOOD),
    scales: () => `<path d="M0,0 V-30 M-8,0 h16" stroke="${DWOOD}" stroke-width="2"/>` + an('tilt', 0, -30, `<path d="M-16,0 h32" stroke="${DWOOD}" stroke-width="1.8"/><path d="M-16,0 l-5,11 h10Z M16,0 l-5,11 h10Z" fill="none" stroke="${DWOOD}" stroke-width=".8"/><path d="M-22,11 q6,5 12,0Z M10,11 q6,5 12,0Z" fill="${GOLD}"/>`),
    podium: () => `<path d="M-10,-20 h20 l-2,20 h-16Z" fill="${WOOD}"/>` + W(-12, -22.5, 24, 3, DWOOD),
    bench: () => W(-17, -27, 34, 15, DWOOD) + W(-19, -13, 38, 13, WOOD),
    throne: () => W(-11, -42, 22, 42, '#8d2f3a') + W(-13, -12, 26, 12, GOLD) + `<path d="M-11,-42 l5.5,-7 l5.5,7 l5.5,-7 l5.5,7Z" fill="${GOLD}"/>`,
    flag: (o) => `<path d="M0,0 V-38" stroke="${DWOOD}" stroke-width="1.6"/>` + an('flap', 0, -38, `<path d="M0,0 h20 l-4,6 l4,6 h-20Z" fill="${(o && o.c) || RED}" stroke="${INK}" stroke-width=".6"/>`),
    cup: () => `<path d="M-4.5,-12 h9 l-1.4,7 q-3.1,2.4 -6.2,0Z" fill="${STONE}"/>` + W(-1, -5, 2, 4, STONE) + W(-3.6, -1.4, 7.2, 1.4, STONE),
    bowl: () => `<path d="M-9,-7 h18 q-1.6,7 -9,7 q-7.4,0 -9,-7Z" fill="#c98d5a"/><ellipse cx="0" cy="-7" rx="9" ry="2" fill="#fbf4e2"/>`,
    jar: () => `<path d="M-6,-15 h12 q5,8 0,15 h-12 q-5,-7 0,-15Z" fill="#c98d5a"/>` + W(-5, -18, 10, 3, '#a87248') + `<path d="M-2,-8 l4,0 l1,4 h-6Z" fill="#f2d98a"/>`,
    bread: () => `<ellipse cx="0" cy="-4" rx="9" ry="4.4" fill="#d9a05a"/><path d="M-4,-6.5 l2,3 M0,-7.2 l2,3 M4,-6.5 l2,3" stroke="#a87248" stroke-width=".9"/>`,
    sack: () => `<path d="M-8,0 q-4,-12 2,-17 h12 q6,5 2,17Z" fill="#cdb98a"/><path d="M-3,-17 q3,-4 6,0" fill="none" stroke="${DWOOD}" stroke-width="1.2"/>`,
    salt: () => `<path d="M-12,0 q12,-17 24,0Z" fill="#fbfbf7"/>`,
    coins: () => [0, 1, 2].map(i => `<ellipse cx="${-5 + i * 5}" cy="${-2 - (i % 2) * 3}" rx="4.4" ry="1.9" fill="${GOLD}"/>`).join('') + `<ellipse cx="0" cy="-8.4" rx="4.4" ry="1.9" fill="${GOLD}"/>`,
    vessels: () => [-9, 0, 9].map((x, i) => `<path d="M${x - 3.4},${-9 - (i === 1 ? 3 : 0)} h6.8 l-1.2,${5 + (i === 1 ? 3 : 0)} h-1.6 v3 h1.8 v1 h-4.8 v-1 h1.8 v-3 h-1.6Z" fill="#8a6f4a"/>`).join(''),
    zither: () => W(-15, -9, 30, 4, '#6e3f2a', 1.5) + `<path d="M-13,-8h26M-13,-6.6h26" stroke="${PAPER}" stroke-width=".4"/>` + W(-12, -5, 2.4, 5, DWOOD) + W(9.6, -5, 2.4, 5, DWOOD),
    loom: () => `<path d="M-13,0 V-26 M13,0 V-26 M-13,-26 h26 M-13,-4 h26" fill="none" stroke="${DWOOD}" stroke-width="2"/>` + W(-10, -23, 20, 13, PAPER) + `<path d="M-6,-23v13M-2,-23v13M2,-23v13M6,-23v13" stroke="${STONE2}" stroke-width=".5"/>`,
    wheel: () => W(-16, -3, 32, 3, WOOD) + `<path d="M8,-3 V-11 M9,-11 l10,3" stroke="${DWOOD}" stroke-width="1.4"/>` + an('spin', -6, -13, `<circle r="10" fill="none" stroke="${DWOOD}" stroke-width="1.8"/><path d="M-10,0h20M0,-10v20M-7,-7l14,14M-7,7l14,-14" stroke="${DWOOD}" stroke-width=".8"/>`),
    wolf: () => quad('#8a8d8c', `<path d="M10,-17 l5,-9 l1.5,4 l4,-2 l-.5,6 l6,4 l-7,2 l-6,1Z" fill="#8a8d8c"/><circle cx="18.4" cy="-17.6" r="1" fill="#5fbf5f" stroke="none"/><path d="M-13,-15 q-8,-2 -9,5" fill="none" stroke="#6a6d6c" stroke-width="3" stroke-linecap="round"/>`),
    deer: () => quad('#b98a5a', `<path d="M10,-16 l4,-12 l5,0 l2,5 l-5,3 l-1,6Z" fill="#b98a5a"/><path d="M15,-28 l-2,-7 M15,-31 l-4,-2 M18,-28 l2,-7 M19,-32 l4,-1" fill="none" stroke="${DWOOD}" stroke-width="1.2"/>`),
    sheep: () => quad('#f4f2ea', `<circle cx="14" cy="-17" r="4.6" fill="#4a4540"/>`),
    chicken: () => `<path d="M-8,-6 q0,-8 8,-8 q5,0 6,-5 q5,2 3,8 q-2,8 -10,8 q-7,0 -7,-3Z" fill="#f4f2ea"/><path d="M7,-19 q2,-3 4,0" fill="${RED}"/><path d="M11,-15 l4,1 l-4,1.4Z" fill="${GOLD}"/><path d="M-2,-3 v3 M2,-3 v3" stroke="${GOLD}" stroke-width="1.2"/>`,
    fish: () => an('float', 0, 0, `<path d="M-9,0 q7,-7 15,0 q-8,7 -15,0Z" fill="#7da7c6" stroke="${INK}" stroke-width=".6"/><path d="M6,0 l6,-4 v8Z" fill="#7da7c6" stroke="${INK}" stroke-width=".6"/>`),
    octopus: () => `<path d="M-6,-8 q0,-8 6,-8 q6,0 6,8Z" fill="#c9776a"/><path d="M-6,-8 q-4,4 -6,8 M-3,-8 q-1,5 -3,8 M0,-8 v8 M3,-8 q1,5 3,8 M6,-8 q4,4 6,8" fill="none" stroke="#c9776a" stroke-width="2" stroke-linecap="round"/>`,
    duck: () => `<path d="M-9,-3 q0,-6 8,-6 q3,0 4,-4 q5,-1 5,4 q0,9 -9,9 q-8,0 -8,-3Z" fill="#8a6f4a"/><path d="M8,-10 l4,.6 l-4,1.4Z" fill="${GOLD}"/>`,
    dog: () => quad('#c9a26a', `<path d="M10,-17 l3,-8 l4,3 l6,2 l-1,4 l-8,3Z" fill="#c9a26a"/><path d="M-13,-15 q-5,-5 -3,-10" fill="none" stroke="#c9a26a" stroke-width="2.4" stroke-linecap="round"/>`),
    news: (o) => W(-15, -40, 30, 40, PAPER) + W(-12, -37, 24, 5, DARK) + `<path d="M-12,-28h24M-12,-24h24M-12,-20h24M-12,-16h16M-12,-12h24M-12,-8h20" stroke="${STONE2}" stroke-width="1"/>` + (o && o.x ? an('stamp', 0, -20, `<path d="M-12,-12 L12,12 M12,-12 L-12,12" stroke="${RED}" stroke-width="4.5" stroke-linecap="round"/>`) : ''),
    letter: () => W(-11, -15, 22, 15, PAPER) + `<path d="M-11,-15 l11,8 l11,-8" fill="none" stroke="${INK}" stroke-width=".6"/>`,
    medal: () => `<path d="M-5,-30 l5,13 l5,-13" fill="none" stroke="${RED}" stroke-width="4"/><circle cx="0" cy="-10" r="9" fill="${GOLD}"/><circle cx="0" cy="-10" r="5.6" fill="none" stroke="#b98f2a" stroke-width="1"/>`,
    globe: () => W(-7, -3, 14, 3, DWOOD) + W(-1, -8, 2, 5, DWOOD) + `<circle cx="0" cy="-19" r="11" fill="${WATER}"/><path d="M-6,-25 q5,-3 8,1 q-2,5 -6,4Z M2,-16 q6,-2 7,3 q-4,5 -8,1Z" fill="${LEAF2}"/>`,
    factory: () => W(-26, -20, 52, 20, '#b6a58f') + `<path d="M-26,-20 l10,-8 v8 l10,-8 v8 l10,-8 v8Z" fill="#9a8a76"/>` + W(12, -42, 8, 42, '#8c5a4a') + [-20, -9, 2].map(x => W(x, -12, 6, 6, SKY)).join('') + an('rise', 16, -44, `<circle r="5" fill="#9b9d9a" stroke="none"/>`),
    stall: () => W(-16, -11, 32, 11, WOOD) + W(-15, -26, 2, 15, DWOOD) + W(13, -26, 2, 15, DWOOD) + `<path d="M-19,-26 h38 l-3,-7 h-32Z" fill="${RED}"/>` + [-9, 0, 9].map(x => `<circle cx="${x}" cy="-13" r="3" fill="${GOLD}"/>`).join(''),
    clock: () => `<circle cx="0" cy="-14" r="12" fill="${PAPER}"/><circle cx="0" cy="-14" r="12" fill="none" stroke="${DWOOD}" stroke-width="2.4"/><path d="M0,-14 V-22" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>` + an('spin tick', 0, -14, `<path d="M0,0 V-9" stroke="${RED}" stroke-width="1.1" stroke-linecap="round"/>`),
    cabinet: () => W(-16, -50, 32, 50, DWOOD) + W(-13, -47, 26, 44, '#f3e6c8'),
    wallc: () => [-26, -13, 13, 26].map((x, i) => `<g transform="translate(${x},0) rotate(${i === 1 ? -14 : i === 2 ? 18 : 0})">${W(-6, -30, 12, 30, '#b5b7b4')}<path d="M-4,-22 l8,-4 M-4,-12 l8,4" stroke="${RED}" stroke-width="1.2"/></g>`).join(''),
    ruin: () => `<path d="M-22,0 V-22 l6,-4 v10 l7,-12 l5,8 v-14 q9,-10 18,0 v20 l6,4 v20Z" fill="#8f8a80"/><path d="M-4,-38 q9,-9 18,0" fill="none" stroke="#6f6a60" stroke-width="1.4"/><path d="M-1,-34 v10 M5,-36 v12 M11,-34 v10" stroke="#6f6a60" stroke-width="1"/>` + W(-12, -10, 5, 6, DARK) + W(4, -12, 5, 6, DARK),
    tent: () => `<path d="M-20,0 L0,-24 L20,0Z" fill="#b9a67a"/><path d="M0,-24 L-4,0 h8Z" fill="${DARK}"/>`,
    panopticon: () => `<path d="M-30,0 v-22 q30,-16 60,0 v22Z" fill="${STONE}"/>` + [-22, -11, 0, 11, 22].map(x => W(x - 3, -15, 6, 8, DARK)).join('') + W(-4, -36, 8, 36, STONE2) + `<path d="M-6,-36 l6,-7 l6,7Z" fill="${IRON}"/><circle cx="0" cy="-29" r="2" fill="#f6d04a"/>`,
    pillars: () => W(-24, -36, 8, 36, STONE) + W(16, -36, 8, 36, STONE) + W(-26, -39, 12, 3.4, STONE2) + W(14, -39, 12, 3.4, STONE2),
    well: () => W(-9, -9, 18, 9, STONE2) + `<path d="M-9,-9 V-22 h18 V-9" fill="none" stroke="${DWOOD}" stroke-width="1.8"/>`,
    crowd: (o) => crowd((o && o.n) || 8, (o && o.cols) || 4),
    tracks: () => [0, 1, 2, 3].map(i => `<path d="M${-16 + i * 10},${i % 2 ? -3 : 0} l1.6,-3 l1.6,3" fill="none" stroke="${DWOOD}" stroke-width="1.3"/>`).join(''),
    veil: () => `<path d="M-14,-46 h28 v40 q-7,6 -14,0 q-7,6 -14,0Z" fill="#6f7f95" opacity=".88"/><text class="bt" y="-24" text-anchor="middle">?</text>`
  };

  /* 지도 위를 이동하는 모습 */
  function mover(mode, look) {
    switch (mode) {
      case 'horse': return person({ look, pose: 'sit', seat: 0, y: -15 }) + `<g class="w-bob" stroke="${INK}" stroke-width=".7" stroke-linejoin="round">${P.horse()}</g>`;
      case 'ox': return person({ look, pose: 'sit', seat: 0, y: -15 }) + `<g class="w-bob" stroke="${INK}" stroke-width=".7" stroke-linejoin="round">${P.ox()}</g>`;
      case 'cart': return person({ look, x: -2, y: -9, s: .82 }) + prop('cart') + at(34, 0, prop('horse'), .86);
      case 'ship': return `<g class="rock">${person({ look, x: -9, y: -11, s: .8 })}${prop('ship')}</g>` + at(0, 3, prop('sea'), .7);
      case 'steamer': return `<g class="rock">${person({ look, x: 16, y: -11, s: .72 })}${prop('steamer')}</g>` + at(0, 3, prop('sea'), .9);
      case 'train': return prop('train');
      case 'plane': return at(0, -22, `<g class="w-bob">${prop('plane')}</g>`);
      default: return person({ look, pose: 'walk' });
    }
  }

  /* 이름으로 사물 그리기 (외곽선 포함) */
  function prop(name, o) {
    const fn = P[name];
    if (!fn) return '';
    return `<g stroke="${INK}" stroke-width=".7" stroke-linejoin="round">${fn(o)}</g>`;
  }

  window.FIG = { person, prop, mover, crowd, at, an, esc, label, items: Object.keys(ITEM), props: Object.keys(P) };
})();
