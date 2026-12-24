/* 사상가의 생애 지도 — 목소리와 배경음악
   목소리: 장면마다 미리 만든 음성 파일(audio/)을 재생한다. 파일이 없으면 조용히 넘어간다.
   배경음악: 외부 파일 없이 WebAudio로 잔잔하게 생성한다. 시대별 음계 팔레트만 바꾸고,
   대사 구간에서는 자동으로 작아지며(덕킹), 죽음·전쟁 장면에서는 거의 들리지 않게 줄인다.
   소리는 기본으로 꺼져 있고, 사용자가 버튼을 눌러야 시작된다(브라우저 자동 재생 정책). */
(function () {
  'use strict';
  const MAN = window.AUDIO_MANIFEST || {};
  let ctx = null, master = null, bgmGain = null, voiceEl = null, voiceTok = 0, pendingFin = null;
  let bgmOn = false, bgmTimer = 0, chordTimer = 0, era = 'c20', dark = false, ducked = false;
  let padOsc = [], padGain = null, step = 0, noteIdx = 3;

  /* 시대별 팔레트: 기준음(Hz)과 음계(반음), 화음 진행(도수), 음색 */
  const PAL = {
    india: { base: 196.0, scale: [0, 2, 4, 7, 9, 12], chords: [0, 3, 4, 2], wave: 'sine', tempo: 2600 },
    east:  { base: 220.0, scale: [0, 2, 4, 7, 9, 12], chords: [0, 2, 3, 1], wave: 'triangle', tempo: 2400 },
    greek: { base: 196.0, scale: [0, 2, 3, 5, 7, 9, 10, 12], chords: [0, 5, 3, 4], wave: 'triangle', tempo: 2300 },
    early: { base: 174.6, scale: [0, 2, 3, 5, 7, 8, 10, 12], chords: [0, 3, 5, 4], wave: 'triangle', tempo: 2500 },
    enl:   { base: 196.0, scale: [0, 2, 4, 5, 7, 9, 11, 12], chords: [0, 3, 4, 0], wave: 'sine', tempo: 2200 },
    c19:   { base: 185.0, scale: [0, 2, 4, 5, 7, 9, 11, 12], chords: [0, 5, 3, 4], wave: 'sine', tempo: 2400 },
    c20:   { base: 196.0, scale: [0, 2, 4, 7, 9, 11, 12], chords: [0, 3, 1, 4], wave: 'sine', tempo: 2300 }
  };
  const freq = (pal, deg, oct) => pal.base * Math.pow(2, (pal.scale[((deg % pal.scale.length) + pal.scale.length) % pal.scale.length] + 12 * (oct || 0)) / 12);

  function ensureCtx() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 1; master.connect(ctx.destination);
    bgmGain = ctx.createGain(); bgmGain.gain.value = 0; bgmGain.connect(master);
    padGain = ctx.createGain(); padGain.gain.value = 0.5;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    padGain.connect(lp); lp.connect(bgmGain);
    return true;
  }
  function bgmLevel() {
    if (!bgmOn) return 0;
    if (dark) return 0.006;
    return ducked ? 0.016 : 0.05;
  }
  function applyBgm(fast) {
    if (!ctx || !bgmGain) return;
    bgmGain.gain.setTargetAtTime(bgmLevel(), ctx.currentTime, fast ? 0.08 : 0.6);
  }
  function padChord() {
    if (!ctx) return;
    const pal = PAL[era] || PAL.c20;
    const root = pal.chords[step % pal.chords.length];
    padOsc.forEach(o => { try { o.stop(ctx.currentTime + 2.5); } catch (e) { /* 이미 멈춤 */ } });
    padOsc = [0, 2, 4].map((iv, j) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = pal.wave; o.frequency.value = freq(pal, root + iv, -1);
      o.detune.value = j === 1 ? 4 : j === 2 ? -3 : 0;
      g.gain.setValueAtTime(0, ctx.currentTime);
      g.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 2.2);
      g.gain.setTargetAtTime(0, ctx.currentTime + 6.5, 1.2);
      o.connect(g); g.connect(padGain); o.start(); o.stop(ctx.currentTime + 11);
      return o;
    });
    step++;
  }
  function pluck() {
    if (!ctx || !bgmOn) return;
    const pal = PAL[era] || PAL.c20;
    // 음계를 한 칸씩 오르내리는 느린 선율. 가끔 쉰다.
    if (Math.random() < 0.72) {
      noteIdx = Math.max(0, Math.min(pal.scale.length + 2, noteIdx + (Math.random() < 0.5 ? -1 : 1) * (Math.random() < 0.18 ? 2 : 1)));
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
      o.type = pal.wave; o.frequency.value = freq(pal, noteIdx, 1);
      o2.type = 'sine'; o2.frequency.value = o.frequency.value * 2;
      const t = ctx.currentTime;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.055, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
      const g2 = ctx.createGain(); g2.gain.value = 0.25;
      o.connect(g); o2.connect(g2); g2.connect(g); g.connect(bgmGain);
      o.start(t); o2.start(t); o.stop(t + 2.6); o2.stop(t + 2.6);
    }
    bgmTimer = setTimeout(pluck, (PAL[era] || PAL.c20).tempo * (0.8 + Math.random() * 0.5));
  }
  function startBgm() {
    if (!ensureCtx()) return;
    bgmOn = true;
    applyBgm(false);
    if (!chordTimer) { padChord(); chordTimer = setInterval(padChord, 8000); }
    if (!bgmTimer) pluck();
  }
  function stopBgm() {
    bgmOn = false;
    applyBgm(true);
    clearTimeout(bgmTimer); bgmTimer = 0;
    clearInterval(chordTimer); chordTimer = 0;
  }
  function stopVoice() {
    voiceTok++;
    if (pendingFin) { const f = pendingFin; pendingFin = null; f(); }
    if (voiceEl) { voiceEl.pause(); voiceEl.removeAttribute('src'); voiceEl.load(); }
    ducked = false; applyBgm(false);
  }
  /* 장면 음성을 재생하고, 끝나면(또는 실패하면) resolve되는 Promise를 돌려준다.
     dur는 매니페스트에 적힌 길이(초)이다. */
  function playVoice(key, opt) {
    opt = opt || {};
    const m = MAN[key];
    stopVoice();
    if (!m) return Promise.resolve(0);
    const tok = voiceTok;
    if (!voiceEl) { voiceEl = new Audio(); voiceEl.preload = 'auto'; }
    voiceEl.src = m.src;
    voiceEl.playbackRate = opt.rate || 1;
    if ('preservesPitch' in voiceEl) voiceEl.preservesPitch = true;
    ducked = true; applyBgm(true);
    return new Promise(res => {
      let done = false;
      const fin = () => { if (done) return; done = true; if (pendingFin === fin) pendingFin = null;
        if (tok === voiceTok && !opt.keepDuck) { ducked = false; applyBgm(false); } res(m.dur || 0); };
      pendingFin = fin;
      voiceEl.onended = fin;
      voiceEl.onerror = fin;
      const p = voiceEl.play();
      if (p && p.catch) p.catch(fin);
      setTimeout(fin, ((m.dur || 6) / (opt.rate || 1) + 10) * 1000);
    });
  }
  /* 해설 다음에 기록된 말을 이어 읽는 것처럼, 음성을 차례로 재생한다. 사이에는 짧은 침묵을 둔다. */
  async function playSequence(keys, opt) {
    opt = opt || {};
    let tok = voiceTok;
    for (let j = 0; j < keys.length; j++) {
      if (j > 0) {
        if (tok !== voiceTok) return;
        await new Promise(r => setTimeout(r, (opt.gap || 0.7) * 1000));
        if (tok !== voiceTok) return;
      }
      const p = playVoice(keys[j], { rate: opt.rate, keepDuck: j < keys.length - 1 });
      tok = voiceTok;
      await p;
      if (tok !== voiceTok) return;
    }
  }
  function preload(key) {
    const m = MAN[key];
    if (!m) return;
    const a = new Audio(); a.preload = 'auto'; a.src = m.src;
  }
  window.SND = {
    has: key => !!MAN[key],
    dur: key => (MAN[key] ? MAN[key].dur || 0 : 0),
    playVoice, playSequence, stopVoice, preload,
    setScene: (e, isDark) => { era = PAL[e] ? e : 'c20'; dark = !!isDark; applyBgm(false); },
    startBgm, stopBgm,
    bgmIsOn: () => bgmOn
  };
})();
