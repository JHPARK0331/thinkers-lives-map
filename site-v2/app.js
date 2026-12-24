/* 사상가의 생애 지도 — 지도 엔진과 장면 재생
   자료: data/lives-1.js·lives-2.js(생애 장면), data/disputes.js(논박 장면), data/thinkers.js(버전 1의 사상가 자료), data/land.js(지도 바탕)
   그림: figures.js(사람·사물), scenes.js(장면 틀)
   구조: 바탕 지도는 <canvas>에, 이동선과 장면은 그 위의 <svg>에 그린다. 장면의 제목과 말풍선은 HTML 요소이다.
   주소: #hub(처음 화면) · #life-<사상가>-<장면 번호> · #dispute-<논박 장면>-<주장 번호> · #lab(그림 확인용)
   주소에는 영문자, 숫자, 붙임표만 쓴다. 다른 사이트에 넣어 보일 때 그 꼴만 바깥 주소와 오가기 때문이다. */
(function () {
  'use strict';

  const LAND = window.ATLAS_LAND;
  const LIVES = window.LIVES || {};
  const DISPUTES = window.DISPUTES || [];
  const SCN = window.SCN, FIG = window.FIG;
  const K = LAND.K;
  const D2R = Math.PI / 180;
  const $ = (s, r) => (r || document).querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const r1 = n => Math.round(n * 10) / 10;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const BASE_TITLE = document.title;   // 다른 사이트 안에 넣었을 때는 그 사이트의 제목 형식을 따른다.
  const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const PARTS = ['', '좋은 삶과 행복의 조건', '인간과 자연의 관계', '도덕적 판단과 개인의 자유', '사회 정의와 평화', '시장경제의 원리와 국가의 역할'];
  const KIND = { birth: '탄생', child: '어린 시절', study: '배움', work: '일', teach: '가르침', write: '책', travel: '길 위에서', meet: '만남', dispute: '논박', persec: '핍박',
    war: '전쟁', marriage: '결혼', family: '가족', loss: '상실', illness: '병과 위기', turning: '전환점', found: '세움', honor: '영예', death: '죽음', legacy: '그 뒤' };
  const DARK_KIND = { persec: 1, war: 1, loss: 1, illness: 1, death: 1 };
  const DKIND = { record: '기록에 남은 문답', real: '실제로 벌어진 논쟁', legend: '전해지는 이야기', imagined: '가상의 대결' };
  const SRC = { b: '책 원고', t: '교과서', g: '널리 알려진 전기 사실' };

  /* ── 투영 (메르카토르, land.js와 같은 식) ── */
  const mercRaw = lat => -K / D2R * Math.log(Math.tan(Math.PI / 4 + clamp(lat, -85, 85) * D2R / 2));
  const Y0 = mercRaw(LAND.latTop);
  const proj = (lon, lat) => [(lon + 180) * K, mercRaw(lat) - Y0];

  /* ── 자료 준비 ── */
  const THK = {};
  ((window.ATLAS || {}).thinkers || []).forEach(t => { THK[t.id] = t; });
  const mkPlace = a => { const p = proj(a[2], a[1]); return { n: a[0], x: p[0], y: p[1] }; };
  const ORDER = Object.keys(LIVES).sort((a, b) => LIVES[a].no - LIVES[b].no);
  ORDER.forEach(id => {
    const T = LIVES[id];
    T.id = id;
    T.info = THK[id] || {};
    Object.keys(T.places).forEach(k => { T.places[k] = mkPlace(T.places[k]); });
  });
  const DBY = {};
  DISPUTES.forEach(D => {
    DBY[D.id] = D;
    D.place = mkPlace(D.at);
    D.names = [LIVES[D.a].n].concat(D.b.map(s => SCN.castOf(LIVES[D.a], s, LIVES).label));
    D.ids = [D.a].concat(D.b.filter(s => s[0] === '@').map(s => s.slice(1).split(':')[0]));
  });
  const fmtYear = y => (y < 0 ? '기원전 ' + (-y) : String(y));
  const lifeText = t => (t.b == null ? '' : t.life || fmtYear(t.b) + '~' + (t.d == null ? '' : fmtYear(t.d)));

  /* 논박 장면을 생애와 같은 꼴(장면의 목록)로 바꾼다. 주장 하나가 장면 하나이다. */
  function disputeStory(D) {
    const A = LIVES[D.a];
    return Object.assign({}, A, {
      isDispute: true, D: D, places: { p: D.place },
      sc: D.rounds.map(r => ({
        yt: D.yt, at: 'p', k: 'dispute', t: r.h, d: r.d, who: r.w, talk: r.h, tpl: D.tpl || 'debate', as: D.as, bg: D.bg, cast: D.b, fx: [],
        pose: r.w === 0 ? 'talk' : (D.idle || 'stand'),
        cpose: D.b.map((_, j) => (r.w === j + 1 ? 'talk' : (D.idleB || 'stand')))
      }))
    });
  }

  /* ── 상태 ── */
  const S = {
    W: 0, H: 0, dpr: 1, view: { cx: LAND.W / 2, cy: LAND.H / 2, s: 0.05 }, flyId: 0,
    T: null, key: '', i: null, upto: 0, zs: 0.4, tok: 0, timer: 0, playing: false, speed: 1,
    sceneOn: false, moving: null, xs: [0], sound: true, voiceGen: 0, focusK: 1, focusId: 0, sayX: 0, sayY: 62
  };
  const stage = $('#stage'), base = $('#base'), overlay = $('#overlay');
  const ctx = base.getContext('2d');
  const gTrail = $('#g-trail'), gScene = $('#g-scene'), gMover = $('#g-mover');
  const cap = $('#cap'), say = $('#say'), nar = $('#nar'), slider = $('#slider');

  /* ── 화면 이동 ── */
  function minScale() { return Math.min(S.W / LAND.W, S.H / LAND.H); }
  function normView(v) {
    v.s = clamp(v.s, minScale(), 3);
    v.cx = clamp(v.cx, 0, LAND.W);
    v.cy = clamp(v.cy, 0, LAND.H);
    return v;
  }
  /* 돌려주는 Promise는 이동이 끝났거나 다른 움직임에 밀려 중단되었을 때 풀린다. */
  function flyTo(target, ms) {
    const id = ++S.flyId;
    target = normView(target);
    return new Promise(res => {
      if (!ms || reduced()) { S.view = target; redraw(); res(); return; }
      const from = { cx: S.view.cx, cy: S.view.cy, s: S.view.s };
      const t0 = performance.now();
      const step = now => {
        if (id !== S.flyId) { res(); return; }
        let k = clamp((now - t0) / ms, 0, 1);
        k = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        S.view = {
          cx: from.cx + (target.cx - from.cx) * k,
          cy: from.cy + (target.cy - from.cy) * k,
          s: Math.exp(Math.log(from.s) + (Math.log(target.s) - Math.log(from.s)) * k)
        };
        redraw();
        if (k < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
  }
  function zoomAt(factor, px, py, ms) {
    const v = S.view;
    const s = clamp(v.s * factor, minScale(), 3);
    if (px == null) { px = S.W / 2; py = S.H / 2; }
    const wx = (px - S.W / 2) / v.s + v.cx, wy = (py - S.H / 2) / v.s + v.cy;
    const target = normView({ cx: wx - (px - S.W / 2) / s, cy: wy - (py - S.H / 2) / s, s: s });
    if (ms) flyTo(target, ms); else { S.flyId++; S.view = target; redraw(); }
  }
  const scr = p => [(p.x - S.view.cx) * S.view.s + S.W / 2, (p.y - S.view.cy) * S.view.s + S.H / 2];
  const sceneK = () => clamp(Math.min(S.W / 430, S.H / 300), 0.85, 2.1);
  /* 장면을 볼 때의 화면: 장소가 화면 가로 가운데, 세로로는 아래쪽 3분의 1 지점에 오게 한다. */
  const sceneView = p => normView({ cx: p.x, cy: p.y - (S.H * 0.17) / S.zs, s: S.zs });
  /* 두 장소가 함께 보이는 화면 (이동할 때) */
  function pairView(a, b) {
    const w = Math.abs(a.x - b.x), h = Math.abs(a.y - b.y);
    const s = Math.max(Math.min(S.W * 0.6 / Math.max(w, 1), S.H * 0.46 / Math.max(h, 1), S.zs), minScale());
    return normView({ cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 - (S.H * 0.05) / s, s: s });
  }
  /* 사상가가 다닌 범위에 맞추어 장면을 볼 배율을 정한다. 한곳에서만 산 사람은 가깝게, 멀리 다닌 사람은 넓게 본다. */
  function setZoom() {
    const ps = Object.keys(S.T.places).map(k => S.T.places[k]);
    const xs = ps.map(p => p.x), ys = ps.map(p => p.y);
    const ext = Math.max(Math.max.apply(null, xs) - Math.min.apply(null, xs), Math.max.apply(null, ys) - Math.min.apply(null, ys), 1);
    S.zs = clamp(S.W * 0.45 / ext, 0.25, 0.6);
  }
  function resize() {
    const r = stage.getBoundingClientRect();
    if (!r.width || !r.height) return;
    S.W = r.width; S.H = r.height;
    S.dpr = Math.min(window.devicePixelRatio || 1, 2);
    base.width = Math.round(S.W * S.dpr);
    base.height = Math.round(S.H * S.dpr);
    overlay.setAttribute('viewBox', '0 0 ' + S.W + ' ' + S.H);
    if (S.T) setZoom();
    S.view = normView(S.view);
    redraw();
  }

  /* ── 바탕 지도 (canvas) ── */
  let paths = null;
  const C = {};
  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    ['sea', 'land', 'coast', 'river', 'grid'].forEach(k => { C[k] = cs.getPropertyValue('--' + k).trim() || '#ccc'; });
  }
  function buildPaths() {
    const mk = (arrs, close) => {
      const p = new Path2D();
      for (const a of arrs) {
        let x = a[0], y = a[1];
        p.moveTo(x, y);
        for (let i = 2; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; p.lineTo(x, y); }
        if (close) p.closePath();
      }
      return p;
    };
    paths = { land: mk(LAND.land, true), lakes: mk(LAND.lakes, true), rivers: mk(LAND.rivers, false) };
  }
  function drawBase() {
    const v = S.view, d = S.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = C.sea;
    ctx.fillRect(0, 0, base.width, base.height);
    ctx.setTransform(d * v.s, 0, 0, d * v.s, d * (S.W / 2 - v.cx * v.s), d * (S.H / 2 - v.cy * v.s));
    const stepDeg = v.s < 0.08 ? 30 : v.s < 0.3 ? 10 : 5;
    ctx.beginPath();
    for (let lon = -180; lon <= 180; lon += stepDeg) { const x = (lon + 180) * K; ctx.moveTo(x, 0); ctx.lineTo(x, LAND.H); }
    for (let lat = -50; lat <= 80; lat += stepDeg) { const y = mercRaw(lat) - Y0; ctx.moveTo(0, y); ctx.lineTo(LAND.W, y); }
    ctx.strokeStyle = C.grid;
    ctx.lineWidth = 1 / v.s;
    ctx.stroke();
    ctx.fillStyle = C.land;
    ctx.fill(paths.land, 'evenodd');
    ctx.strokeStyle = C.coast;
    ctx.lineWidth = 1 / v.s;
    ctx.lineJoin = 'round';
    ctx.stroke(paths.land);
    if (v.s > 0.045) {
      ctx.strokeStyle = C.river;
      ctx.lineWidth = (v.s > 0.3 ? 1.3 : 0.9) / v.s;
      ctx.stroke(paths.rivers);
    }
    ctx.fillStyle = C.sea;
    ctx.fill(paths.lakes);
    ctx.strokeStyle = C.coast;
    ctx.lineWidth = 0.8 / v.s;
    ctx.stroke(paths.lakes);
  }

  /* ── 지도 위의 그림 (svg): 이동선, 장소, 장면, 이동하는 모습 ── */
  function drawOverlay() {
    const T = S.T;
    if (!T || S.i == null) return;
    const mvOf = j => T.sc[j].mv || T.mv || 'walk';
    // 지나온 장소를 차례로 잇는다. 이동 수단이 none인 구간(지도를 가로지르지 않는 이동)은 잇지 않는다.
    const seq = [];
    for (let j = 0; j <= S.upto; j++) {
      const p = T.places[T.sc[j].at];
      if (!seq.length || seq[seq.length - 1].p !== p) seq.push({ p: p, cut: j > 0 && mvOf(j) === 'none' });
    }
    let d = '';
    seq.forEach((q, n) => { const a = scr(q.p); d += (n === 0 || q.cut ? 'M' : 'L') + r1(a[0]) + ',' + r1(a[1]); });
    if (S.moving) {
      const m = S.moving;
      const cur = { x: m.a.x + (m.b.x - m.a.x) * m.t, y: m.a.y + (m.b.y - m.a.y) * m.t };
      const a = scr(m.a), c = scr(cur);
      d += 'M' + r1(a[0]) + ',' + r1(a[1]) + 'L' + r1(c[0]) + ',' + r1(c[1]);
      const mv = gMover.firstChild;
      if (mv) mv.setAttribute('transform', 'translate(' + r1(c[0]) + ',' + r1(c[1]) + ')');
    }
    let h = d ? '<path class="trail" d="' + d + '"/>' : '';
    const seen = new Set(seq.map(q => q.p));
    const here = T.places[T.sc[S.i].at];
    Object.keys(T.places).forEach(k => {
      const p = T.places[k], a = scr(p);
      if (a[0] < -60 || a[0] > S.W + 60 || a[1] < -30 || a[1] > S.H + 30) return;
      const x = r1(a[0]), y = r1(a[1]);
      if (!seen.has(p)) {
        h += '<circle class="pl-dot yet" cx="' + x + '" cy="' + y + '" r="3.5"/>';
        if (S.moving && S.moving.b === p) h += '<text class="pl-name" x="' + r1(a[0] + 9) + '" y="' + r1(a[1] + 4.5) + '">' + esc(p.n) + '</text>';
        return;
      }
      h += '<circle class="pl-dot" cx="' + x + '" cy="' + y + '" r="4.5"/>';
      if (p === here && !S.moving && !S.sceneOn) h += '<circle class="pl-ring" cx="' + x + '" cy="' + y + '" r="9"/>';
      if (!(p === here && S.sceneOn)) h += '<text class="pl-name" x="' + r1(a[0] + 9) + '" y="' + r1(a[1] + 4.5) + '">' + esc(p.n) + '</text>';
    });
    gTrail.innerHTML = h;
    // 장면과 그 위의 제목, 말풍선
    if (S.sceneOn && gScene.firstChild) {
      const a = scr(here), k0 = sceneK(), f = S.focusK || 1, k = k0 * f;
      // 클로즈업: 말하는 사람을 화면 자리 그대로 두고 장면 전체를 키운다.
      const ox = a[0] - (S.focusX || 0) * k0 * (f - 1) * 0.85, oy = a[1] + 26 * k0 * (f - 1) * 0.55;
      gScene.firstChild.setAttribute('transform', 'translate(' + r1(ox) + ',' + r1(oy) + ') scale(' + k + ')');
      let capY = oy - 86 * k;
      if (!say.hidden) {
        const sy = oy - S.sayY * k;
        const sx = ox + S.sayX * k, hw = say.offsetWidth / 2;
        const left = clamp(sx, hw + 6, Math.max(hw + 6, S.W - hw - 6));
        say.style.left = left + 'px';
        say.style.setProperty('--tail', clamp(sx - left, 14 - hw, hw - 14) + 'px');
        say.style.top = sy + 'px';
        capY = Math.min(capY, sy - say.offsetHeight - 16);
      }
      cap.style.left = clamp(ox, 110, Math.max(110, S.W - 110)) + 'px';
      cap.style.top = Math.max(capY, cap.offsetHeight + 6) + 'px';
      if (!nar.hidden) {
        nar.style.left = clamp(ox, 130, Math.max(130, S.W - 130)) + 'px';
        nar.style.top = (oy + 15 * k) + 'px';
      }
    }
  }
  function redraw() { if (!S.W) return; drawBase(); drawOverlay(); }

  /* ── 장면 보이기와 감추기 ── */
  function hideScene() {
    S.sceneOn = false;
    S.focusK = 1; S.focusId++;
    gScene.innerHTML = '';
    cap.hidden = true;
    say.hidden = true;
    nar.hidden = true;
  }
  const replay = el => { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; };
  /* 말하는 사람: 0은 주인공, 1부터는 함께 나오는 사람의 차례이다. 논박 장면은 who, 생애 장면은 by로 적는다. */
  const spk = (T, sc) => (T.isDispute ? sc.who : sc.by) || 0;
  function spkName(T, sc) {
    const w = spk(T, sc);
    if (T.isDispute) return T.D.names[w];
    if (!w) return T.n;
    const cast = sc.cast || SCN.defCast(sc.tpl);
    return cast[w - 1] ? SCN.castOf(T, cast[w - 1], LIVES).label : '';
  }
  function showScene() {
    const T = S.T, sc = T.sc[S.i], P = T.places[sc.at];
    const r = SCN.build(sc, T, LIVES);
    // 논박 장면에서 주장만 바뀔 때에는 사람들이 다시 걸어 들어오지 않게 한다.
    const still = T.isDispute && S.shown === S.key;
    S.shown = S.key;
    gScene.innerHTML = '<g' + (still ? ' class="still"' : '') + '>' + r.svg + '</g>';
    S.sceneOn = true;
    if (T.isDispute) cap.innerHTML = '<b>' + esc(T.D.names[sc.who]) + '</b><span>주장 ' + (S.i + 1) + ' / ' + T.sc.length + '</span>';
    else cap.innerHTML = '<b>' + esc(sc.t) + '</b><span>' + esc(sc.yt + ' · ' + P.n) + '</span>';
    cap.hidden = false;
    replay(cap);
    // 말풍선: 생애 장면은 기록에 전하는 말(say)만, 논박 장면은 풀어쓴 주장을 띄운다.
    const line = T.isDispute ? sc.talk : sc.say;
    const w = spk(T, sc);
    S.sayX = r.xs[w] || 0;
    S.sayY = r.hs[w] || 62;
    // 클로즈업과 강조는 해설이 가리키는 주인공(논박은 주장하는 사람)을 향한다.
    S.focusX = T.isDispute ? S.sayX : (r.xs[0] || 0);
    gScene.setAttribute('class', 'speaking spk' + (T.isDispute ? w : 0));
    if (line) {
      const badge = T.isDispute ? '풀어쓴 주장' : '기록된 말';
      say.innerHTML = '<span class="say-badge">' + badge + '</span>' + esc(line);
      say.className = 'say' + (T.isDispute ? ' made' : '');
      say.hidden = false;
      replay(say);
    }
    // 해설 자막: 도슨트 해설을 장면 아래 고정 띠에 띄운다. 논박 첫 주장에는 도입 해설을 함께 보인다.
    const guide = T.isDispute ? (S.i === 0 ? T.D.guide : '') : sc.guide;
    if (guide) {
      nar.innerHTML = '<span class="say-badge nar-badge">해설</span>' + esc(guide);
      nar.hidden = false;
      replay(nar);
    }
    drawOverlay();
    // 장면이 자리 잡은 뒤 말하는 사람 쪽으로 천천히 다가간다. 죽음·상실 장면은 덜 다가간다.
    const dark = !!DARK_KIND[sc.k];
    const target = reduced() ? 1 : dark ? 1.1 : (S.W < 560 ? 1.14 : 1.2);
    animateFocus(target);
    if (window.SND) SND.setScene(T.era, dark || sc.k === 'death');
  }
  function animateFocus(to) {
    const id = ++S.focusId, from = S.focusK || 1, t0 = performance.now(), ms = 1100;
    if (reduced() || Math.abs(to - from) < 0.01) { S.focusK = to; drawOverlay(); return; }
    const step = now => {
      if (id !== S.focusId) return;
      let k = clamp((now - t0) / ms, 0, 1);
      k = 1 - Math.pow(1 - k, 3);
      S.focusK = from + (to - from) * k;
      drawOverlay();
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  /* 장면 음성의 열쇠: 생애는 사상가-장면번호, 논박은 dispute-논박id-주장번호 */
  const sceneKey = () => S.T.isDispute ? 'dispute-' + S.T.D.id + '-' + (S.i + 1) : S.T.id + '-' + (S.i + 1);
  const voiceRate = () => S.speed;
  function playSceneVoice() {
    if (!S.sound || !window.SND || !S.T || S.i == null) return null;
    const sc = S.T.sc[S.i], rate = voiceRate();
    // 해설을 먼저 읽고, 기록에 전하는 말이 있으면 짧은 침묵 뒤에 이어 읽는다.
    const keys = [];
    if (S.T.isDispute && S.i === 0) keys.push('dispute-' + S.T.D.id + '-0');
    keys.push(sceneKey());
    if (!S.T.isDispute && sc.say) keys.push(S.T.id + '-' + (S.i + 1) + 'q');
    const gen = ++S.voiceGen;
    const done = SND.playSequence(keys, { rate, gap: 0.7 }).then(() => gen);
    if (S.i + 1 < S.T.sc.length) SND.preload(S.T.isDispute ? 'dispute-' + S.T.D.id + '-' + (S.i + 2) : S.T.id + '-' + (S.i + 2));
    return done;
  }
  /* 다음 장면으로 넘어가는 예약: 음성이 실제로 끝난 뒤 여운을 두고 넘어간다.
     음성 파일이 늦게 실려도 해설이 중간에 끊기지 않는다. */
  function scheduleNext(tok, voiceDone, tailMs) {
    clearTimeout(S.timer);
    const T = S.T;
    const advance = () => {
      if (tok !== S.tok || !S.playing) return;
      if (S.i >= T.sc.length - 1) stop();
      else go(S.i + 1, { anim: true });
    };
    if (voiceDone) voiceDone.then(gen => {
      // 배속 변경·다시 듣기로 음성을 다시 시작한 경우, 옛 음성의 종료 신호는 무시한다.
      if (tok !== S.tok || !S.playing || gen !== S.voiceGen) return;
      S.timer = setTimeout(advance, tailMs);
    });
    else S.timer = setTimeout(advance, tailMs);
  }
  function moveAlong(a, b, mode, look, tok) {
    return new Promise(res => {
      const p0 = scr(a), p1 = scr(b);
      const ms = clamp(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) * 5, 1300, 2800) / S.speed;
      const k = sceneK() * 0.62;
      gMover.innerHTML = '<g><g transform="scale(' + (b.x < a.x ? -k : k) + ',' + k + ')">' + FIG.mover(mode, look) + '</g></g>';
      S.moving = { a: a, b: b, t: 0 };
      const t0 = performance.now();
      const step = now => {
        if (tok !== S.tok) { res(); return; }
        const t = clamp((now - t0) / ms, 0, 1);
        S.moving.t = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        drawOverlay();
        if (t < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
  }

  /* ── 장면 옮기기 ──
     opt.anim이 참이고 바로 다음 장면으로 넘어갈 때에는, 장소가 바뀌면 이동하는 모습을 먼저 보여 준다. */
  async function go(i, opt) {
    const T = S.T;
    if (!T) return;
    opt = opt || {};
    i = clamp(i, 0, T.sc.length - 1);
    const tok = ++S.tok;
    clearTimeout(S.timer);
    const prev = S.i;
    S.i = i;
    const sc = T.sc[i], P = T.places[sc.at];
    hideScene();
    S.moving = null;
    gMover.innerHTML = '';
    renderStatus();
    const anim = !!opt.anim && !reduced();
    const A = anim && prev === i - 1 ? T.places[T.sc[prev].at] : null;
    const mode = sc.mv || T.mv || 'walk';
    if (A && A !== P && mode !== 'none') {
      S.upto = i - 1;
      await flyTo(pairView(A, P), 650);
      if (tok !== S.tok) return;
      const look = sc.mvAs ? SCN.castOf(T, sc.mvAs, LIVES).look : SCN.lookOf(T, sc.as);
      await moveAlong(A, P, mode, look, tok);
      if (tok !== S.tok) return;
      S.moving = null;
      gMover.innerHTML = '';
      S.upto = i;
      await flyTo(sceneView(P), 650);
    } else {
      S.upto = i;
      // 이미 그 장소를 보고 있으면 화면을 옮기는 시간을 두지 않고 장면만 바꾼다.
      const tv = sceneView(P), v = S.view;
      const near = Math.abs(v.cx - tv.cx) * v.s < 2 && Math.abs(v.cy - tv.cy) * v.s < 2 && Math.abs(v.s / tv.s - 1) < 0.01;
      await flyTo(tv, anim && !near ? 750 : 0);
    }
    if (tok !== S.tok) return;
    showScene();
    // 기본은 멈춘 상태이다. 재생 중일 때만 해설 음성이 나온다.
    const voiceDone = S.playing ? playSceneVoice() : null;
    if (S.playing) {
      const dark = !!DARK_KIND[sc.k];
      if (voiceDone) scheduleNext(tok, voiceDone, dark ? 2800 : 1800);
      else scheduleNext(tok, null,
        clamp(2500 + ((sc.guide || T.D.guide || '').length + (sc.say || sc.talk || '').length) * 95, 6000, 16000) / S.speed + (dark ? 1500 : 0));
    }
  }
  function play() {
    if (!S.T) return;
    S.playing = true;
    go(S.i >= S.T.sc.length - 1 ? 0 : S.i, { anim: false });
  }
  function stop() {
    S.playing = false;
    clearTimeout(S.timer);
    if (window.SND) SND.stopVoice();
    updPlay();
  }
  function step(dir) {
    if (!S.T) return;
    const j = clamp(S.i + dir, 0, S.T.sc.length - 1);
    stop();
    if (j !== S.i) go(j, { anim: true });
  }
  function jump(j) { stop(); go(j, { anim: j === S.i + 1 }); }
  function updPlay() {
    const b = $('#btn-play');
    b.textContent = S.playing ? '⏸ 멈춤' : '▶ 재생';
    b.title = S.playing ? '멈춤 (스페이스 바)' : '재생 (스페이스 바)';
  }

  /* ── 화면의 글자 부분 ── */
  function face(T, as) {
    return '<svg class="face" viewBox="0 0 28 32" aria-hidden="true"><g transform="translate(14,59)">' + FIG.person({ look: SCN.lookOf(T, as) }) + '</g></svg>';
  }
  function srcText(s) {
    const a = String(s || '').split('').map(c => SRC[c]).filter(Boolean);
    return a.join(' · ') + (s === 'g' ? ' (책 원고에는 없는 내용)' : '');
  }
  function renderWho() {
    const T = S.T;
    if (T.isDispute) {
      const D = T.D;
      $('#p-who').innerHTML = '<p class="p-label">논박 장면 · ' + esc(DKIND[D.kind]) + '</p><h2>' + esc(D.t) + '</h2>' +
        '<p class="card-tag"><span>' + esc(D.names.join(' × ')) + '</span></p>' +
        '<p class="small muted">주장 ' + D.rounds.length + '개 · 전체 재생 ' + disputeRuntime(D) + ' (1.0배속)</p><p class="p-text">' + esc(D.q) + '</p>';
      $('#map-kicker').textContent = '논박 장면 · ' + D.names.join(' × ');
      $('#map-title').textContent = D.t;
      document.title = D.t + ' · ' + BASE_TITLE;
      return;
    }
    const f = T.info;
    $('#p-who').innerHTML = '<p class="p-label">' + T.part + '부 ' + esc(PARTS[T.part]) + ' · ' + T.no + ' / ' + ORDER.length + '</p>' +
      '<div class="who">' + face(T) + '<h2>' + esc(T.n) + '</h2><p class="who-o">' + esc([f.o, lifeText(f)].filter(Boolean).join(' · ')) + '</p></div>' +
      '<p class="card-tag"><span>' + esc(T.sub) + '</span></p>' +
      '<p class="small muted">장면 ' + T.sc.length + '개 · 전체 재생 ' + lifeRuntime(T.id) + ' (1.0배속)</p>' +
      (f.k && f.k.length ? '<div class="chips">' + f.k.map(k => '<span class="tag">' + esc(k) + '</span>').join('') + '</div>' : '') +
      (f.w && f.w.length ? '<p class="small muted">주요 저서: ' + esc(f.w.join(', ')) + '</p>' : '');
    $('#map-kicker').textContent = '사상가의 생애 · ' + T.no + ' / ' + ORDER.length;
    $('#map-title').textContent = T.n;
    document.title = T.n + ' · ' + BASE_TITLE;
  }
  function renderMore() {
    const T = S.T;
    let h = '';
    if (T.isDispute) {
      const D = T.D;
      h += '<p class="p-label">이 장면에 대하여</p><p class="p-text">' + esc(D.note) + '</p>' +
        '<div class="qbox"><b>함께 생각해 볼 질문</b>' + D.ask.map(q => '<span>· ' + esc(q) + '</span>').join('') + '</div>' +
        '<p class="p-label">등장한 사상가의 생애</p><div class="link-list">' +
        D.ids.filter(id => LIVES[id]).map(id => '<a class="linkish" href="#life-' + id + '">' + esc(LIVES[id].n) + '의 생애 →</a>').join('') + '</div>' +
        '<p class="sc-src">근거: ' + esc(srcText(D.src)) + '</p>';
    } else {
      const ds = DISPUTES.filter(D => D.ids.indexOf(T.id) >= 0);
      if (ds.length) {
        h += '<p class="p-label">' + esc(T.n) + '의 논박 장면</p><div class="link-list">' +
          ds.map(D => '<a class="linkish" href="#dispute-' + D.id + '">' + esc(D.t) + ' (' + esc(D.names.join(' × ')) + ') →</a>').join('') + '</div>';
      }
      const n = ORDER.indexOf(T.id), pv = ORDER[n - 1], nx = ORDER[n + 1];
      h += '<div class="row">' + (pv ? '<a class="abtn small" href="#life-' + pv + '">← ' + esc(LIVES[pv].n) + '</a>' : '') +
        (nx ? '<a class="abtn small" href="#life-' + nx + '">' + esc(LIVES[nx].n) + ' →</a>' : '') + '</div>';
    }
    $('#p-more').innerHTML = h;
  }
  function renderList() {
    const T = S.T;
    $('#p-list').innerHTML = '<p class="p-label">' + (T.isDispute ? '주장의 차례' : '장면 목록') + '</p><ol class="steps">' + T.sc.map((sc, j) =>
      '<li><button type="button" class="step" data-go="' + j + '"><span class="st-name">' + (T.isDispute ? '주장' : '장면') + (j + 1) + ' · ' + esc(T.isDispute ? T.D.names[sc.who] + ': ' + sc.t : sc.t) + '</span>' +
      (T.isDispute ? '' : '<span class="st-yt">' + esc(sc.yt) + '</span>') + '</button></li>').join('') + '</ol>';
    $('#sc-tabs').innerHTML = T.sc.map((sc, j) => '<button type="button" class="sc-tab" role="tab" data-go="' + j + '" title="' + esc(sc.t) + '">' + (T.isDispute ? '주장' : '장면') + (j + 1) + '</button>').join('');
    slider.max = T.sc.length - 1;
  }
  /* 장면이 바뀔 때마다 고치는 부분: 연도 카드, 조작부, 패널의 현재 장면 */
  function renderStatus() {
    const T = S.T, i = S.i, sc = T.sc[i], P = T.places[sc.at], n = T.sc.length;
    $('#sc-idx').textContent = (T.isDispute ? '주장' : '장면') + (i + 1) + ' / ' + n;
    const yb = $('#year-big');
    yb.textContent = sc.yt;
    yb.classList.toggle('long', sc.yt.length > 8);
    $('#year-sub').textContent = [sc.age, P.n].filter(Boolean).join(' · ');
    slider.value = i;
    const pb = $('#sc-progress'); if (pb) pb.style.width = ((i + 1) / n * 100) + '%';
    document.querySelectorAll('#sc-tabs .sc-tab').forEach((b, j) => { b.setAttribute('aria-selected', j === i ? 'true' : 'false'); b.classList.toggle('done', j < i); });
    document.querySelectorAll('#p-list .step').forEach((b, j) => { b.classList.toggle('cur', j === i); b.classList.toggle('done', j < i); });
    $('#btn-prev').disabled = i === 0;
    $('#btn-next').disabled = i === n - 1;
    updPlay();
    let h;
    if (T.isDispute) {
      h = '<div class="row"><span class="tag">' + esc(T.D.names[sc.who]) + '의 주장</span><span class="sc-meta mono">주장' + (i + 1) + ' / ' + n + '</span></div>' +
        '<h3>' + esc(sc.t) + '</h3><p class="p-text">' + esc(sc.d) + '</p>';
    } else {
      const D = sc.dispute && DBY[sc.dispute];
      const sn = sc.by ? spkName(T, sc) : '';
      const who = sn ? ' · ' + esc(sn) : '';
      h = '<div class="row"><span class="tag' + (DARK_KIND[sc.k] ? ' dk' : '') + '">' + esc(KIND[sc.k] || '') + '</span><span class="sc-meta mono">장면' + (i + 1) + ' / ' + n + '</span></div>' +
        '<h3>' + esc(sc.t) + '</h3><p class="sc-meta">' + esc([sc.yt, sc.age, P.n].filter(Boolean).join(' · ')) + '</p>' +
        '<p class="p-text">' + esc(sc.d) + '</p>' +
        (sc.say ? '<div class="qbox"><b>기록에 전하는 말' + who + '</b><span>' + esc(sc.say) + '</span></div>' : '') +
        (sc.guide ? '<div class="qbox made"><b>해설</b><span>' + esc(sc.guide) + '</span></div>' : '') +
        (D ? '<div class="row"><a class="abtn small" href="#dispute-' + D.id + '">논박 장면 보기: ' + esc(D.t) + ' →</a></div>' : '') +
        '<p class="sc-src">근거: ' + esc(srcText(sc.src)) + '</p>';
    }
    $('#p-scene').innerHTML = h;
    try { history.replaceState(null, '', '#' + S.key + '-' + (i + 1)); } catch (e) { /* 주소를 바꿀 수 없는 환경에서는 그대로 둔다. */ }
  }

  /* 전체 재생 시간(1.0배속): 음성 길이 + 기록된 말 앞 침묵 + 장면 뒤 여운 + 장소 이동 어림 */
  function runtimeText(sec) {
    const r = Math.round(sec / 10) * 10;
    return '약 ' + Math.floor(r / 60) + '분' + (r % 60 ? ' ' + (r % 60) + '초' : '');
  }
  function lifeRuntime(id) {
    const T = LIVES[id]; let sec = 0;
    T.sc.forEach((sc, j) => {
      sec += SND.dur(id + '-' + (j + 1)) + (sc.say ? 0.7 + SND.dur(id + '-' + (j + 1) + 'q') : 0);
      sec += DARK_KIND[sc.k] ? 2.8 : 1.8;
      if (j && T.sc[j - 1].at !== sc.at) sec += 3;
    });
    return runtimeText(sec);
  }
  function disputeRuntime(D) {
    let sec = SND.dur('dispute-' + D.id + '-0') + 0.7;
    D.rounds.forEach((r, j) => { sec += SND.dur('dispute-' + D.id + '-' + (j + 1)) + 1.8; });
    return runtimeText(sec);
  }

  /* ── 처음 화면 ── */
  function renderHub() {
    const total = ORDER.reduce((n, id) => n + LIVES[id].sc.length, 0);
    $('#hub-note').textContent = '통합사회와 윤리 교과서에 나오는 사상가 ' + ORDER.length + '명의 삶을 장면 ' + total + '개로 엮었습니다. 사상가를 고르면 태어난 곳에서 시작해 공부, 여행, 결혼, 책, 핍박, 죽음의 장면이 지도 위에서 차례로 재생됩니다. ' +
      '서로 맞선 주장을 차례로 들어 보는 논박 장면도 ' + DISPUTES.length + '개 있습니다.';
    let h = '';
    for (let part = 1; part < PARTS.length; part++) {
      const ids = ORDER.filter(id => LIVES[id].part === part);
      if (!ids.length) continue;
      h += '<section class="part"><h2 class="part-h"><span class="mono">' + part + '부</span>' + esc(PARTS[part]) + '</h2><ul class="p-grid">' + ids.map(id => {
        const T = LIVES[id];
        return '<li><a class="p-card" href="#life-' + id + '">' + face(T) + '<span class="p-txt"><b>' + esc(T.n) + '</b><span class="p-sub">' + esc(T.sub) + '</span>' +
          '<span class="mono">장면 ' + T.sc.length + '개 · ' + lifeRuntime(id) + '</span></span></a></li>';
      }).join('') + '</ul>';
      const ds = DISPUTES.filter(D => D.part === part);
      if (ds.length) {
        h += '<ul class="d-grid">' + ds.map(D => '<li><a class="d-card" href="#dispute-' + D.id + '"><span class="d-kind">논박 장면 · ' + esc(DKIND[D.kind]) + '</span><b>' + esc(D.t) + '</b>' +
          '<span class="d-who">' + esc(D.names.join(' × ')) + '</span>' +
          '<span class="mono">주장 ' + D.rounds.length + '개 · ' + disputeRuntime(D) + '</span></a></li>').join('') + '</ul>';
      }
      h += '</section>';
    }
    $('#hub-body').innerHTML = h;
    $('#hub-foot').innerHTML = '<h2>자료의 근거</h2>' +
      '<p>장면의 내용은 출간 예정 도서 『통합사회, 사람부터 읽습니다』(가제)의 원고와 2022 개정 교육과정 교과서를 바탕으로 썼습니다. 원고에 없는 연도와 지명은 널리 알려진 전기 사실로 보충했고, 장면마다 근거를 표시했습니다.</p>' +
      '<p>석가모니와 노자처럼 기록이 분명하지 않은 인물은 전해지는 이야기를 따랐습니다. 논박 장면 가운데 가상의 대결은 두 사상가의 책에 담긴 주장을 마주 세운 것이며, 실제로 만나서 나눈 대화가 아닙니다.</p>' +
      '<p>장면 아래 해설은 미술관 도슨트처럼 생애를 이어 주는 설명이고, 노란 말풍선은 책이나 기록에 전하는 말을 옮긴 것입니다. 해설과 기록된 말은 배지로 구분합니다.</p>' +
      '<p>해설자 한 사람이 미술관 도슨트처럼 생애를 이어 줍니다. 기록에 전하는 말은 노란 말풍선으로 따로 표시하고 해설자가 차분히 낭독합니다. 논박 장면의 목소리는 주장을 간추린 말이며, 자세한 내용은 오른쪽 설명에 있습니다.</p>' +
      '<p>지도 위의 이동선은 두 장소를 직선으로 이은 것이어서 실제로 지나간 길과 다릅니다. 인물의 생김새와 옷차림은 시대를 짐작할 수 있도록 단순하게 그렸습니다.</p>' +
      '<h2>사용법</h2>' +
      '<p>▶ 재생을 누르면 장면이 차례로 넘어갑니다. ← → 키로 장면을 옮기고 스페이스 바로 재생과 멈춤을 바꿉니다. 지도는 끌어서 옮기고 휠로 확대할 수 있습니다. 목소리는 항상 나오며, 다시 듣기는 R 키, 배속은 1.0·1.2·1.3배속 가운데 고를 수 있습니다.</p>' +
      '<p><a href="#lab">그림 확인용 화면</a></p>' +
      '<p class="credit">하태준(육아대디 하코치) 님의 허락을 받고 \'<a href="https://history-map-atlas-kr.funnyjuice.chatgpt.site/" target="_blank" rel="noopener noreferrer">역사 지형도</a>\'를 본따 개발하였습니다.</p>';
  }

  /* ── 그림 확인용 화면 (#lab): 사람, 자세, 사물, 이동하는 모습, 장면 틀을 한눈에 본다. ── */
  function renderLab(mode) {
    const lineText = (T, sc) => sc.say || sc.talk ? ' ｜ ' + (sc.say ? '기록' : '대사') + (sc.by ? '(' + (spkName(T, sc) || '조연 ' + sc.by) + ')' : '') + ': ' + (sc.say || sc.talk) : sc.nar ? ' ｜ 설명: ' + sc.nar : ' ｜ (대사 없음)';
    const cell = (w, hgt, ox, oy, inner, name) => '<div class="lab-cell"><svg viewBox="0 0 ' + w + ' ' + hgt + '"><g transform="translate(' + ox + ',' + oy + ')">' + inner + '</g></svg><span>' + esc(name) + '</span></div>';
    const K0 = LIVES.kant;
    let h = '<header class="hub-head"><p class="eyebrow mono">그림 확인용 화면</p><h1>사람, 사물, 장면 틀</h1><p class="hub-note"><a href="#hub">← 처음 화면</a> · <a href="#lab">그림 목록</a> · <a href="#lab-scenes">모든 장면</a></p></header>';
    if (mode === 'scenes') {
      ORDER.forEach(id => {
        const T = LIVES[id];
        h += '<section class="part"><h2 class="part-h">' + T.no + '. ' + esc(T.n) + '</h2><div class="lab-grid sm">' + T.sc.map((sc, j) =>
          cell(270, 112, 135, 96, SCN.build(sc, T, LIVES).svg, (j + 1) + ' ' + sc.t + lineText(T, sc))).join('') + '</div></section>';
      });
      DISPUTES.forEach(D => {
        const T = disputeStory(D);
        h += '<section class="part"><h2 class="part-h">논박 · ' + esc(D.t) + '</h2><div class="lab-grid sm">' + T.sc.map((sc, j) =>
          cell(270, 112, 135, 96, SCN.build(sc, T, LIVES).svg, (j + 1) + ' ' + D.names[sc.who] + ': ' + sc.t)).join('') + '</div></section>';
      });
      $('#lab-body').innerHTML = h;
      return;
    }
    h += '<section class="part"><h2 class="part-h">사상가와 모습 변형</h2><div class="lab-grid">' + ORDER.map(id => {
      const T = LIVES[id];
      return [null].concat(Object.keys(T.alt || {})).map(as => cell(60, 74, 30, 64, FIG.person({ look: SCN.lookOf(T, as) }), T.n + (as ? ' · ' + as : ''))).join('');
    }).join('') + '</div></section>';
    h += '<section class="part"><h2 class="part-h">자세</h2><div class="lab-grid">' + ['stand', 'talk', 'point', 'give', 'hold', 'read', 'desk', 'sit', 'med', 'walk', 'bow', 'lie', 'cheer', 'grief'].map(p =>
      cell(70, 74, 30, 64, FIG.person({ look: SCN.lookOf(K0), pose: p, hold: p === 'hold' || p === 'read' ? 'book' : p === 'desk' ? 'pen' : null }), p)).join('') + '</div></section>';
    h += '<section class="part"><h2 class="part-h">손에 드는 물건</h2><div class="lab-grid">' + FIG.items.map(it =>
      cell(70, 74, 30, 64, FIG.person({ look: SCN.lookOf(LIVES.mill), pose: 'hold', hold: it }), it)).join('') + '</div></section>';
    ['east', 'india', 'greek', 'early', 'enl', 'c19', 'c20'].forEach(era => {
      h += '<section class="part"><h2 class="part-h">조연 · ' + era + '</h2><div class="lab-grid">' + Object.keys(SCN.ROLE).map(role => {
        const c = SCN.castOf({ era: era }, role, LIVES);
        return cell(60, 74, 30, 64, FIG.person({ look: c.look, child: c.child, hold: c.hold, pose: c.hold ? 'hold' : 'stand' }), role);
      }).join('') + '</div></section>';
    });
    h += '<section class="part"><h2 class="part-h">사물</h2><div class="lab-grid">' + FIG.props.map(p => cell(110, 84, 55, 74, FIG.prop(p, p === 'sign' ? { t: '리케이온' } : null), p)).join('') + '</div></section>';
    h += '<section class="part"><h2 class="part-h">이동하는 모습</h2><div class="lab-grid">' + ['walk', 'horse', 'ox', 'cart', 'ship', 'steamer', 'train', 'plane'].map(m =>
      cell(130, 84, 60, 72, FIG.mover(m, SCN.lookOf(K0)), m)).join('') + '</div></section>';
    h += '<section class="part"><h2 class="part-h">장면 틀</h2><div class="lab-grid big">' + SCN.tpls.map(t =>
      cell(270, 110, 135, 94, SCN.build({ tpl: t, ride: 'cart' }, K0, LIVES).svg, t)).join('') + '</div></section>';
    $('#lab-body').innerHTML = h;
  }

  /* ── 화면 전환 ── */
  function openStory(kind, id, n) {
    const key = kind + '-' + id;
    if (S.key === key && S.T) { if (n - 1 !== S.i) jump(clamp(n - 1, 0, S.T.sc.length - 1)); return; }
    stop();
    S.tok++;
    S.key = key;
    S.T = kind === 'life' ? LIVES[id] : disputeStory(DBY[id]);
    S.i = null;
    S.shown = '';
    $('#hub').hidden = true;
    $('#lab').hidden = true;
    $('#atlas').hidden = false;
    document.body.classList.add('atlas-on');
    window.scrollTo(0, 0);
    $('#panel').scrollTop = 0;
    hideScene();
    gTrail.innerHTML = '';
    gMover.innerHTML = '';
    renderWho();
    renderMore();
    renderList();
    resize();
    go(clamp(n - 1, 0, S.T.sc.length - 1), { anim: false });
  }
  function closeStory(showLab) {
    stop();
    S.tok++;
    S.flyId++;
    S.T = null;
    S.key = '';
    S.i = null;
    hideScene();
    $('#atlas').hidden = true;
    $('#hub').hidden = !!showLab;
    $('#lab').hidden = !showLab;
    document.body.classList.remove('atlas-on');
    document.title = BASE_TITLE;
    if (showLab) renderLab(showLab);
    window.scrollTo(0, 0);
  }
  function route() {
    const h = (location.hash || '').replace(/^#/, '');
    const m = /^(life|dispute)-(.+?)(?:-(\d+))?$/.exec(h);
    if (m && m[1] === 'life' && LIVES[m[2]]) openStory('life', m[2], +m[3] || 1);
    else if (m && m[1] === 'dispute' && DBY[m[2]]) openStory('dispute', m[2], +m[3] || 1);
    else closeStory(h === 'lab' ? 'list' : h === 'lab-scenes' ? 'scenes' : null);
  }

  /* ══════════════ 입력 처리 ══════════════ */
  const ptrs = new Map();
  let drag = null, pinch = null;
  const local = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  stage.addEventListener('pointerdown', e => {
    if (e.target.closest('.ui')) return;
    S.flyId++;
    stage.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, local(e));
    if (ptrs.size === 1) {
      const p = local(e);
      drag = { x: p[0], y: p[1], cx: S.view.cx, cy: S.view.cy, moved: false };
    } else if (ptrs.size === 2) {
      const a = Array.from(ptrs.values());
      pinch = { d: Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), s: S.view.s };
      drag = null;
    }
  });
  stage.addEventListener('pointermove', e => {
    const p = local(e);
    if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, p);
    if (pinch && ptrs.size === 2) {
      const a = Array.from(ptrs.values());
      const d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]);
      zoomAt(pinch.s * d / pinch.d / S.view.s, (a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2);
      return;
    }
    if (drag) {
      const dx = p[0] - drag.x, dy = p[1] - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) > 4) { drag.moved = true; stage.classList.add('dragging'); }
      if (drag.moved) {
        S.view = normView({ cx: drag.cx - dx / S.view.s, cy: drag.cy - dy / S.view.s, s: S.view.s });
        redraw();
      }
    }
  });
  const endPtr = e => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (ptrs.size < 2) pinch = null;
    if (drag && ptrs.size === 0) { stage.classList.remove('dragging'); drag = null; }
  };
  stage.addEventListener('pointerup', endPtr);
  stage.addEventListener('pointercancel', endPtr);
  stage.addEventListener('wheel', e => {
    if (e.target.closest('.ui')) return;
    e.preventDefault();
    const p = local(e);
    zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)), p[0], p[1]);
  }, { passive: false });

  $('#zoom-in').addEventListener('click', () => zoomAt(1.7, null, null, 300));
  $('#zoom-out').addEventListener('click', () => zoomAt(1 / 1.7, null, null, 300));
  $('#zoom-fit').addEventListener('click', () => { if (S.T && S.i != null) flyTo(sceneView(S.T.places[S.T.sc[S.i].at]), 500); });

  $('#btn-play').addEventListener('click', () => { if (S.playing) stop(); else play(); });
  $('#btn-replay').addEventListener('click', () => {
    const d = playSceneVoice(); if (S.playing && d) scheduleNext(S.tok, d, 1800);
  });
  $('#btn-first').addEventListener('click', () => { stop(); go(0, { anim: false }); });
  $('#btn-prev').addEventListener('click', () => step(-1));
  $('#btn-next').addEventListener('click', () => step(1));
  slider.addEventListener('input', () => { stop(); go(+slider.value, { anim: false }); });
  $('#speed').addEventListener('change', e => {
    S.speed = +e.target.value || 1;
    if (S.playing && S.T && S.i != null) { const d = playSceneVoice(); if (d) scheduleNext(S.tok, d, 1800); }
  });
  const onGo = e => { const b = e.target.closest('[data-go]'); if (b) jump(+b.dataset.go); };
  $('#sc-tabs').addEventListener('click', onGo);
  $('#p-list').addEventListener('click', onGo);

  document.addEventListener('keydown', e => {
    if (!S.T || e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
    if (e.key === ' ' && tag !== 'button' && tag !== 'a') { e.preventDefault(); if (S.playing) stop(); else play(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (e.key === 'Home') { e.preventDefault(); stop(); go(0, { anim: false }); }
    else if (e.key === 'r' || e.key === 'R') {
      const d = playSceneVoice(); if (S.playing && d) scheduleNext(S.tok, d, 1800);
    }
    else if (e.key === '+' || e.key === '=') zoomAt(1.5, null, null, 200);
    else if (e.key === '-') zoomAt(1 / 1.5, null, null, 200);
  });

  /* ══════════════ 시작 ══════════════ */
  buildPaths();
  readColors();
  renderHub();
  if (window.ResizeObserver) new ResizeObserver(() => { if (S.T) resize(); }).observe(stage);
  else window.addEventListener('resize', () => { if (S.T) resize(); });
  const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  const onTheme = () => { readColors(); redraw(); };
  if (mq && mq.addEventListener) mq.addEventListener('change', onTheme);
  new MutationObserver(onTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(redraw);
  window.addEventListener('hashchange', route);
  route();
})();
