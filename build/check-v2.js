/* 버전 2(site-v2) 자료 점검: 장면 자료가 쓰는 장소·틀·조연·사물·효과 이름이 모두 있는지 확인하고, 모든 장면을 실제로 조립해 본다.
   실행: node build/check-v2.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..', 'site-v2');
const window = {};
const ctx = vm.createContext({ window, console });
['data/thinkers.js', 'figures.js', 'scenes.js', 'data/lives-1.js', 'data/lives-2.js', 'data/disputes.js'].forEach(f => {
  vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
});
const { LIVES, DISPUTES, SCN, FIG, ATLAS } = window;
const THK = {}; ATLAS.thinkers.forEach(t => { THK[t.id] = t; });
const errs = [], warns = [];
const E = m => errs.push(m), Wn = m => warns.push(m);
const KINDS = 'birth child study work teach write travel meet dispute persec war marriage family loss illness turning found honor death legacy'.split(' ');
const POSES = 'stand talk point give hold read desk sit med walk bow lie cheer grief'.split(' ');
const MOVES = 'walk horse ox cart ship steamer train plane none'.split(' ');
const FX = 'star stars moon sun cloud rain snow leaf dove spark heart clash smoke rays fire'.split(' ');
const DID = {}; DISPUTES.forEach(d => { DID[d.id] = d; });
const yearOf = s => { const m = /(기원전 )?(\d{3,4})년/.exec(s); return m ? (m[1] ? -1 : 1) * +m[2] : null; };

function checkCast(where, T, spec) {
  const a = String(spec).split(':');
  if (a[0][0] === '@') {
    const o = LIVES[a[0].slice(1)];
    if (!o) E(`${where}: 사상가 ${a[0]} 없음`);
    else if (a[1] && !(o.alt && o.alt[a[1]])) E(`${where}: ${a[0]}의 모습 ${a[1]} 없음`);
  } else {
    if (!SCN.ROLE[a[0]]) E(`${where}: 조연 ${a[0]} 없음`);
    if (a[2] && !SCN.ERA[a[2]]) E(`${where}: 시대 ${a[2]} 없음`);
  }
}
function checkProp(where, spec) {
  if (!spec) return;
  const n = String(spec).split(':')[0];
  if (FIG.props.indexOf(n) < 0) E(`${where}: 사물 ${n} 없음`);
}
function checkScene(where, T, sc) {
  if (!SCN.tpls.includes(sc.tpl)) E(`${where}: 틀 ${sc.tpl} 없음`);
  if (!T.places[sc.at]) E(`${where}: 장소 ${sc.at} 없음`);
  if (!KINDS.includes(sc.k)) E(`${where}: 종류 ${sc.k} 없음`);
  if (sc.as && !(T.alt && T.alt[sc.as])) E(`${where}: 모습 ${sc.as} 없음`);
  if (sc.pose && !POSES.includes(sc.pose)) E(`${where}: 자세 ${sc.pose} 없음`);
  [].concat(sc.cpose || []).forEach(p => { if (p && !POSES.includes(p)) E(`${where}: 자세 ${p} 없음`); });
  [sc.hold].concat(sc.chold || []).forEach(h => { if (h && !FIG.items.includes(h)) E(`${where}: 손에 든 물건 ${h} 없음`); });
  (sc.cast || []).forEach(c => checkCast(where, T, c));
  (sc.props || []).forEach(p => checkProp(where, p));
  [].concat(sc.bg || []).forEach(p => checkProp(where, p));
  (sc.fx || []).forEach(f => { if (!FX.includes(f)) E(`${where}: 효과 ${f} 없음`); if (!FIG.props.includes(f)) E(`${where}: 효과 그림 ${f} 없음`); });
  if (sc.mv && !MOVES.includes(sc.mv)) E(`${where}: 이동 수단 ${sc.mv} 없음`);
  if (sc.ride && !MOVES.includes(sc.ride)) E(`${where}: 탈것 ${sc.ride} 없음`);
  if (sc.mvAs) checkCast(where, T, sc.mvAs);
  if (sc.dispute && !DID[sc.dispute]) E(`${where}: 논박 장면 ${sc.dispute} 없음`);
  if (!sc.t || !sc.d || !sc.yt) E(`${where}: 제목·설명·때 가운데 빠진 것이 있음`);
  if (!T.isDispute && !/^[btg]+$/.test(sc.src || '')) E(`${where}: 근거 표시 없음`);
  try {
    const r = SCN.build(sc, T, LIVES);
    if (!r.svg || /undefined|NaN/.test(r.svg)) E(`${where}: 조립 결과에 undefined 또는 NaN`);
  } catch (e) { E(`${where}: 조립 실패 ${e.message}`); }
}

let nScenes = 0;
const lines = {};
const ids = Object.keys(LIVES);
ids.forEach(id => {
  const T = LIVES[id], f = THK[id];
  if (!f) E(`${id}: 버전 1 사상가 자료에 없음`);
  if (!SCN.ERA[T.era]) E(`${id}: 시대 ${T.era} 없음`);
  if (!MOVES.includes(T.mv)) E(`${id}: 기본 이동 수단 ${T.mv} 없음`);
  Object.keys(T.places).forEach(k => {
    const p = T.places[k];
    if (!(Array.isArray(p) && p.length === 3 && Math.abs(p[1]) <= 70 && Math.abs(p[2]) <= 180)) E(`${id}: 장소 ${k} 좌표 이상`);
  });
  const used = new Set(T.sc.map(s => s.at));
  Object.keys(T.places).forEach(k => { if (!used.has(k)) Wn(`${id}: 장소 ${k}는 쓰이지 않음`); });
  if (T.sc[0].k !== 'birth') Wn(`${id}: 첫 장면이 탄생이 아님`);
  let last = -9999;
  T.sc.forEach((sc, i) => {
    nScenes++;
    checkScene(`${id}[${i + 1}] ${sc.t}`, T, sc);
    const y = yearOf(sc.yt);
    if (y != null && f) {
      if (y < f.b - 1 || (f.d != null && y > f.d + 1 && sc.k !== 'legacy')) Wn(`${id}[${i + 1}] ${sc.t}: ${sc.yt}가 생몰 연도(${f.b}~${f.d}) 밖`);
      if (y < last) Wn(`${id}[${i + 1}] ${sc.t}: ${sc.yt}가 앞 장면(${last})보다 이름`);
      last = y;
    }
    if (sc.d.length > 260) Wn(`${id}[${i + 1}] ${sc.t}: 설명이 ${sc.d.length}자로 김`);
    // 해설과 기록된 말: 장면마다 guide(도슨트 해설)가 있어야 하고, say(기록에 전하는 말)는 있을 때만 함께 둔다.
    const w = `${id}[${i + 1}] ${sc.t}`;
    if (!sc.guide) E(`${w}: 해설 없음`);
    if (sc.talk || sc.nar) E(`${w}: 지어낸 대사·설명 줄이 남아 있음`);
    const cast = sc.cast || SCN.defCast(sc.tpl), noHero = sc.nohero || ['birth', 'legacy'].includes(sc.tpl);
    if (sc.by != null && !(sc.by >= 1 && sc.by <= cast.length)) E(`${w}: 말하는 사람 번호 ${sc.by} 이상(함께 나오는 사람 ${cast.length}명)`);
    if (sc.by && !sc.say) E(`${w}: 기록된 말이 없는데 말하는 사람이 적힘`);
    if (sc.say && !sc.by && noHero) E(`${w}: 주인공이 나오지 않는 장면인데 주인공의 말임`);
    if (sc.guide && sc.guide.length > 130) Wn(`${w}: 해설이 ${sc.guide.length}자로 김`);
    if (sc.say && sc.say.length > 50) Wn(`${w}: 기록된 말이 ${sc.say.length}자로 김`);
    lines.guide = (lines.guide || 0) + 1;
    if (sc.say) lines.say = (lines.say || 0) + 1;
  });
});
DISPUTES.forEach(D => {
  const A = LIVES[D.a];
  if (!A) { E(`논박 ${D.id}: 사상가 ${D.a} 없음`); return; }
  if (D.as && !(A.alt && A.alt[D.as])) E(`논박 ${D.id}: 모습 ${D.as} 없음`);
  if (!['record', 'real', 'legend', 'imagined'].includes(D.kind)) E(`논박 ${D.id}: 종류 ${D.kind} 없음`);
  if (!(D.at && D.at.length === 3)) E(`논박 ${D.id}: 장소 없음`);
  if (!D.note || !D.ask || !D.q || !D.guide) E(`논박 ${D.id}: 설명·질문·도입 해설 없음`);
  const T = Object.assign({}, A, { isDispute: true, places: { p: D.at } });
  D.rounds.forEach((r, i) => {
    nScenes++;
    if (!(r.w >= 0 && r.w <= D.b.length)) E(`논박 ${D.id}[${i + 1}]: 말하는 사람 번호 ${r.w} 이상`);
    checkScene(`논박 ${D.id}[${i + 1}] ${r.h}`, T, { yt: D.yt, at: 'p', k: 'dispute', t: r.h, d: r.d, tpl: D.tpl || 'debate', as: D.as, bg: D.bg, cast: D.b, fx: [],
      pose: r.w === 0 ? 'talk' : (D.idle || 'stand'), cpose: D.b.map((_, j) => (r.w === j + 1 ? 'talk' : (D.idleB || 'stand'))) });
  });
});
// 장면 틀과 사물을 하나씩 그려 본다.
SCN.tpls.forEach(t => { try { SCN.build({ tpl: t, ride: 'cart' }, LIVES.kant, LIVES); } catch (e) { E(`틀 ${t}: ${e.message}`); } });
FIG.props.forEach(p => { try { const s = FIG.prop(p); if (/undefined|NaN/.test(s)) E(`사물 ${p}: undefined 또는 NaN`); } catch (e) { E(`사물 ${p}: ${e.message}`); } });
FIG.items.forEach(it => { try { const s = FIG.person({ pose: 'hold', hold: it }); if (/undefined|NaN/.test(s)) E(`물건 ${it}: undefined 또는 NaN`); } catch (e) { E(`물건 ${it}: ${e.message}`); } });
['walk', 'horse', 'ox', 'cart', 'ship', 'steamer', 'train', 'plane'].forEach(m => { try { FIG.mover(m, {}); } catch (e) { E(`이동 ${m}: ${e.message}`); } });

const src = { b: 0, t: 0, g: 0, gOnly: 0 };
ids.forEach(id => LIVES[id].sc.forEach(sc => { for (const c of sc.src || '') src[c]++; if (sc.src === 'g') src.gOnly++; }));
console.log(`사상가 ${ids.length}명 · 생애 장면 ${ids.reduce((n, id) => n + LIVES[id].sc.length, 0)}개 · 논박 장면 ${DISPUTES.length}개(주장 ${DISPUTES.reduce((n, d) => n + d.rounds.length, 0)}개)`);
console.log(`근거 표시: 책 원고 ${src.b} · 교과서 ${src.t} · 전기 사실 ${src.g} (전기 사실만으로 쓴 장면 ${src.gOnly})`);
console.log(`생애 장면의 해설 ${lines.guide || 0}개 · 기록에 전하는 말 ${lines.say || 0}개`);
console.log(`사물 ${FIG.props.length}종 · 손에 드는 물건 ${FIG.items.length}종 · 장면 틀 ${SCN.tpls.length}종`);
if (warns.length) console.log('\n주의 ' + warns.length + '건\n' + warns.map(w => '  - ' + w).join('\n'));
if (errs.length) { console.log('\n오류 ' + errs.length + '건\n' + errs.map(w => '  - ' + w).join('\n')); process.exit(1); }
console.log('\n오류 없음');
