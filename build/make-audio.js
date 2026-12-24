/* 장면 음성 제작: 대사 자료에서 음성 파일을 만들고 매니페스트를 쓴다.
   사용법: node build/make-audio.js [--force]
   - 이미 만든 파일은 대사 해시가 같으면 건너뛴다(대사를 고치면 그 장면만 다시 만든다).
   - 음성은 한국어 음성 목록에서 확인한 것만 쓴다. 지정한 음성이 없으면
     기본 음성으로 바뀌어 버리므로, 그 경우 경고를 찍고 실패로 처리한다.
   - 완성 파일은 48kbps 모노 MP3로 줄여 site-v2/audio/에 둔다. */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..'), SITE = path.join(ROOT, 'site-v2');
global.window = {};
require(path.join(SITE, 'figures.js'));
require(path.join(SITE, 'scenes.js'));
require(path.join(SITE, 'data/lives-1.js'));
require(path.join(SITE, 'data/lives-2.js'));
require(path.join(SITE, 'data/disputes.js'));
const LIVES = window.LIVES, DISPUTES = window.DISPUTES, SCN = window.SCN;

/* 목소리 배역: [음성 id, 속도]. 같은 음성을 나눠 쓰는 인물은 시대가 멀거나 속도를 달리한다.
   웹툰 애니메이션과 겹치는 사상가(맹자·칸트·벤담)는 그쪽 배역을 그대로 쓴다. */
const V = {
  narrator: ['avocado_v2:MAI_01_ko_kr', 96],
  buddha: ['avocado_v2:vdc_2561_ko_kr', 88],        // 깊고 따뜻함, 고요한 스승
  kongzi: ['avocado_v2:vd_c8_ko_kr_c8a5ccf5c97d', 92], // 깊고 차분함
  mengzi: ['avocado_v2:vdc_5723_ko_kr', 100],       // 울림 있는 목소리, 당당한 직언
  aristotle: ['avocado_v2:vd_c8_ko_kr_8f0920621e4d', 95],
  epicurus: ['avocado_v2:vdc_31875_ko_kr', 93],     // 느긋함
  laozi: ['avocado_v2:vd_c8_ko_kr_af79a88c902b', 82], // 차분하고 거친 결, 가장 느리게
  bacon: ['avocado_v2:vdc_13210_ko_kr', 102],       // 깊고 허스키함, 야망
  descartes: ['avocado_v2:vdc_NOID15_ko_kr', 92],   // 조용하고 신중함
  leopold: ['avocado_v2:vdc_12430_ko_kr', 95],
  socrates: ['avocado_v2:vdc_NOID19_ko_kr', 98],    // 묻는 어조
  bentham: ['avocado_v2:vd_c8_ko_kr_f55df6384208', 103],
  mill: ['avocado_v2:MAI_03_ko_kr', 97],            // 부드럽고 친근함
  kant: ['avocado_v2:vdc_3756_ko_kr', 95],          // 사무적이고 정확함
  gandhi: ['avocado_v2:vd2_r82_rep5k_1159_v068_28k_g5k', 90], // 흙결의 거친 목소리, 조용하고 단호함
  rawls: ['avocado_v2:vd_c8_ko_kr_207efa763cbb', 93],
  nozick: ['avocado_v2:vdc_12430_ko_kr', 105],      // 경쾌하게 빠르게
  macintyre: ['avocado_v2:vdc_13210_ko_kr', 97],
  galtung: ['avocado_v2:MAI_03_ko_kr', 95],
  smith: ['avocado_v2:vd_c8_ko_kr_8f0920621e4d', 95],
  marx: ['avocado_v2:vd_c8_ko_kr_af79a88c902b', 103], // 거친 결을 빠르게, 날카로운 비판
  keynes: ['avocado_v2:vdc_5723_ko_kr', 105],       // 자신감 있게 빠르게
  hayek: ['avocado_v2:vdc_3756_ko_kr', 92]          // 신중하게 경고함
};
/* 조연 원형 */
const CAST = {
  mother: ['avocado_v2:vd_c8_ko_kr_bac0ff22f21c', 95],
  wife: ['avocado_v2:vd_c8_ko_kr_c0efd20f3d1c', 97],
  woman: ['avocado_v2:vd3_vd2_bright_thistle', 98],
  girl: ['avocado_v2:vdc_11859_ko_kr', 102],
  queen: ['avocado_v2:vd_c8_ko_kr_4b4c3cc8e5ff', 94],
  readerf: ['avocado_v2:vd_c8_ko_kr_70bc27d3a9a6', 100],
  followerf: ['avocado_v2:vd_c8_ko_kr_70bc27d3a9a6', 98],
  father: ['avocado_v2:vdc_2561_ko_kr', 96],
  king: ['avocado_v2:vd_c8_ko_kr_c8a5ccf5c97d', 96],
  official: ['avocado_v2:vd_c8_ko_kr_8f0920621e4d', 98],
  judge: ['avocado_v2:vd_c8_ko_kr_8f0920621e4d', 96],
  noble: ['avocado_v2:vd_c8_ko_kr_c8a5ccf5c97d', 98],
  teacher: ['avocado_v2:vd_c8_ko_kr_af79a88c902b', 90],
  sage: ['avocado_v2:vd_c8_ko_kr_af79a88c902b', 88],
  old: ['avocado_v2:vd_c8_ko_kr_af79a88c902b', 88],
  monk: ['avocado_v2:vdc_31875_ko_kr', 92],
  engels: ['avocado_v2:vdc_13210_ko_kr', 100],
  boy: ['avocado_v2:vdc_NOID15_ko_kr', 106],
  student: ['avocado_v2:MAI_03_ko_kr', 100],
  student2: ['avocado_v2:vdc_12430_ko_kr', 100],
  student3: ['avocado_v2:vdc_NOID15_ko_kr', 100],
  friend: ['avocado_v2:vdc_12430_ko_kr', 98],
  man: ['avocado_v2:MAI_03_ko_kr', 98],
  reader: ['avocado_v2:vdc_12430_ko_kr', 100],
  follower: ['avocado_v2:MAI_03_ko_kr', 98],
  worker: ['avocado_v2:vdc_13210_ko_kr', 98],
  farmer: ['avocado_v2:vd2_r82_rep5k_1159_v068_28k_g5k', 96],
  soldier: ['avocado_v2:vd_c8_ko_kr_8f0920621e4d', 100]
};
const spoken = t => t.replace(/[『』「」]/g, '').replace(/…/g, '.').replace(/\s+/g, ' ').trim();
const hash = t => crypto.createHash('sha1').update(t).digest('hex').slice(0, 10);

/* 나이 보정: 아이 장면은 조금 빠르게, 노년 장면은 조금 느리게 */
function ageAdj(sc) {
  if (sc.kid || sc.k === 'child') return 6;
  if (sc.as === 'old') return -6;
  const m = /(\d{2,3})\s*세/.exec(sc.age || '');
  if (m && +m[1] >= 65) return -6;
  if (m && +m[1] <= 14) return 5;
  return 0;
}
function lines() {
  const out = [];
  Object.keys(LIVES).sort((a, b) => LIVES[a].no - LIVES[b].no).forEach(id => {
    const T = LIVES[id];
    T.sc.forEach((sc, i) => {
      const kind = sc.say ? 'say' : sc.talk ? 'talk' : 'nar';
      const text = sc.say || sc.talk || sc.nar;
      let voice, who;
      if (kind === 'nar') { voice = V.narrator; who = '해설'; }
      else if (!sc.by) { voice = V[id]; who = T.n; }
      else {
        const spec = (sc.cast || SCN.defCast(sc.tpl))[sc.by - 1] || 'man';
        const role = spec.split(':')[0];
        who = spec.split(':')[1] || role;
        voice = role[0] === '@' ? V[role.slice(1)] : (CAST[role] || CAST.man);
      }
      const speed = Math.max(78, Math.min(112, voice[1] + (kind === 'nar' ? (sc.k === 'death' || sc.k === 'loss' ? -6 : 0) : ageAdj(sc))));
      out.push({ key: id + '-' + (i + 1), kind, who, text, voice: voice[0], speed });
    });
  });
  DISPUTES.forEach(D => {
    D.rounds.forEach((r, i) => {
      let voice, who;
      if (r.w === 0) { voice = V[D.a]; who = LIVES[D.a].n; }
      else {
        const spec = D.b[r.w - 1], role = spec.split(':')[0];
        who = spec.split(':')[1] || role;
        voice = role[0] === '@' ? V[role.slice(1)] : (CAST[role] || CAST.man);
      }
      out.push({ key: 'dispute-' + D.id + '-' + (i + 1), kind: 'dispute', who, text: r.h, voice: voice[0], speed: voice[1] });
    });
  });
  return out;
}
function run(cmd, args, input) {
  return new Promise((res, rej) => {
    const p = spawn(cmd, args, { stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '', err = '';
    p.stdout.on('data', d => out += d); p.stderr.on('data', d => err += d);
    p.on('error', rej);
    p.on('close', code => code === 0 ? res({ out, err }) : rej(new Error(cmd + ' 실패(' + code + '): ' + err.slice(-300))));
    if (input) p.stdin.write(input);
    p.stdin.end();
  });
}
async function makeOne(L, manifest, force) {
  const file = 'audio/' + L.key + '.mp3';
  const dest = path.join(SITE, file);
  const h = hash(L.voice + '|' + L.speed + '|' + spoken(L.text));
  const old = manifest[L.key];
  if (!force && old && old.h === h && fs.existsSync(dest) && fs.statSync(dest).size > 1000) return { ...old, cached: true };
  const tmp = path.join('/tmp', 'lives-' + L.key + '.mp3');
  const r = await run('/opt/hatch/bin/tts', ['speak', '--voice', L.voice, '--language', 'ko',
    '--speed', String(L.speed), '--output', tmp, '--text-stdin'], spoken(L.text));
  if (/Using TTS voice/.test(r.err)) throw new Error(L.key + ' 음성 ' + L.voice + ' 를 쓸 수 없어 기본 음성으로 바뀌었습니다');
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  await run('ffmpeg', ['-y', '-v', 'error', '-i', tmp, '-ac', '1', '-b:a', '48k', dest]);
  const probe = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', dest]);
  return { src: file, dur: Math.round(parseFloat(probe.out) * 10) / 10, kind: L.kind, who: L.who, h };
}
(async () => {
  const force = process.argv.includes('--force');
  const manPath = path.join(SITE, 'data/audio-manifest.js');
  let manifest = {};
  if (fs.existsSync(manPath)) {
    const m = /window\.AUDIO_MANIFEST = (\{[\s\S]*\});/.exec(fs.readFileSync(manPath, 'utf8'));
    if (m) manifest = JSON.parse(m[1]);
  }
  const all = lines();
  console.log('음성 대상 ' + all.length + '개');
  const next = {}; let done = 0, cached = 0; const fails = [];
  const queue = all.slice();
  async function worker() {
    while (queue.length) {
      const L = queue.shift();
      try {
        const r = await makeOne(L, manifest, force);
        if (r.cached) cached++;
        delete r.cached;
        next[L.key] = r;
      } catch (e) { fails.push(e.message); }
      if (++done % 50 === 0) console.log(done + '/' + all.length);
    }
  }
  await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
  const ordered = {};
  all.forEach(L => { if (next[L.key]) ordered[L.key] = next[L.key]; });
  fs.writeFileSync(manPath,
    '/* 장면 음성 목록: build/make-audio.js가 만든다. 손으로 고치지 않는다.\n' +
    '   열쇠는 생애 사상가-장면번호, 논박 dispute-논박id-주장번호. h는 대사 해시로, 대사가 바뀌면 다시 만든다. */\n' +
    'window.AUDIO_MANIFEST = ' + JSON.stringify(ordered, null, 1) + ';\n');
  console.log('완료 ' + Object.keys(ordered).length + '개 (그대로 둔 것 ' + cached + '개), 실패 ' + fails.length + '개');
  fails.forEach(f => console.log('실패: ' + f));
  if (fails.length) process.exit(1);
})();
