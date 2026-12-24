// 생애 장면을 한 줄씩 훑어보기 좋게 찍는다. 쓰임: node build/dump-v2.js [시작 번호] [끝 번호]
global.window = {};
for (const f of ['data/land.js', 'data/thinkers.js', 'figures.js', 'scenes.js', 'data/lives-1.js', 'data/lives-2.js', 'data/disputes.js']) require('../site-v2/' + f);
const L = window.LIVES, a = +process.argv[2] || 1, b = +process.argv[3] || 99;
for (const id of Object.keys(L)) {
  const T = L[id];
  if (T.no < a || T.no > b) continue;
  console.log(`\n## ${T.no} ${id} ${T.n}`);
  T.sc.forEach((s, i) => {
    const flags = ['nohero', 'kid', 'ride', 'pose', 'as', 'dispute'].filter(k => s[k]).map(k => k + '=' + s[k]).join(' ');
    const line = s.say ? ` 〔say${s.by ? ' by' + s.by : ''}: ${s.say}〕` : s.talk ? ` 〔talk${s.by ? ' by' + s.by : ''}: ${s.talk}〕` : s.nar ? ` 〔nar: ${s.nar}〕` : '';
    console.log(`${i + 1}. [${s.yt}${s.age ? '/' + s.age : ''} ${T.places[s.at][0]}] ${s.k}/${s.tpl}${s.cast ? ' cast=' + s.cast.join(',') : ''}${flags ? ' ' + flags : ''}${line}\n   ${s.t} :: ${s.d}`);
  });
}
