/* SOUND: all music and effects are made live in the browser. No audio files. */
const Sound = (() => {
  let ac, out, music, noise, timer, step = 0, next = 0, on = true, mode = 'run';
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  function start() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ac = new AC(); out = ac.createGain(); out.gain.value = on ? .55 : 0;
      const lim = ac.createDynamicsCompressor(); out.connect(lim); lim.connect(ac.destination);
      music = ac.createGain(); music.gain.value = .5; music.connect(out);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    ac.resume();
  }
  function tone(t, f, len, type, vol, f2, dest) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(g); g.connect(dest || out); o.start(t); o.stop(t + len + .02);
  }
  function hiss(t, len, vol, freq, type = 'bandpass', dest) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    s.connect(f); f.connect(g); g.connect(dest || out); s.start(t, Math.random() * .5, len + .02);
  }
  const roots = { run: [45, 45, 41, 43], boss: [40, 40, 41, 39] };
  const riff = { run: [12, 0, 15, 0, 19, 0, 15, 17, 0, 15, 12, 0, 10, 0, 12, 0], boss: [12, 12, 0, 13, 0, 12, 0, 18, 0, 17, 0, 13, 12, 0, 13, 0] };
  function tick() {
    if (!ac || ac.state !== 'running') return;
    const s16 = 60 / (mode === 'boss' ? 156 : 142) / 4;
    if (next < ac.currentTime) next = ac.currentTime + .05;
    while (next < ac.currentTime + .25) {
      const i = step % 16, bar = (step >> 4) % 4, r = roots[mode][bar], t = next;
      if (i % 4 === 0) tone(t, 150, .14, 'sine', .9, 45, music);
      if (i % 8 === 4) hiss(t, .13, .5, 1900, 'bandpass', music);
      if (i % 2 === 0) hiss(t, .035, .16, 8000, 'highpass', music);
      if (i % 2 === 0) tone(t, midi(r - (i % 4 === 2 ? 0 : 12)), s16 * 1.7, 'sawtooth', .2, 0, music);
      const n = riff[mode][i];
      if (n && (step >> 6) % 2 + bar > 0) tone(t, midi(r + 12 + n), s16 * 1.5, 'square', .085, 0, music);
      step++; next += s16;
    }
  }
  const seq = (ns, gap, type, vol) => ns.forEach((n, i) => tone(ac.currentTime + i * gap, midi(n), gap * 1.8, type, vol));
  const fx = {
    shoot: t => hiss(t, .09, .1, 1500), coin: t => { tone(t, 988, .07, 'square', .07); tone(t + .06, 1319, .13, 'square', .07); },
    pop: t => { tone(t, 500, .16, 'square', .14, 1300); hiss(t, .12, .3, 2600); },
    crash: t => { hiss(t, .45, .8, 500, 'lowpass'); tone(t, 170, .35, 'sawtooth', .3, 50); },
    splat: t => { hiss(t, .25, .7, 700); tone(t, 300, .25, 'sine', .4, 80); },
    jump: t => tone(t, 240, .24, 'square', .12, 640), whoosh: t => hiss(t, .4, .4, 900),
    flip: () => seq([72, 76, 79, 84], .06, 'square', .11), win: () => seq([67, 72, 76, 79, 84, 79, 84, 88], .11, 'square', .14),
    card: () => seq([76, 81, 88], .09, 'triangle', .3), ready: () => seq([72, 79], .08, 'triangle', .3),
    ghost: t => { tone(t, 300, .6, 'sine', .35, 900); tone(t, 304, .6, 'sine', .35, 906); },
    bark: t => { for (const d of [0, .2]) { tone(t + d, 420, .11, 'sawtooth', .28, 170); hiss(t + d, .08, .3, 900); } },
    mel: t => { for (let i = 0; i < 4; i++) tone(t + i * .22, 80 + i * 18, .24, 'sawtooth', .3, 190 + i * 30); seq([72, 72, 72, 79], .1, 'square', .13); },
    lose: () => seq([64, 63, 62, 61, 57, 52], .15, 'sawtooth', .16),
    fire: t => { hiss(t, .3, .32, 900, 'lowpass'); hiss(t, .16, .12, 2200); }, toast: t => { hiss(t, .22, .3, 5200, 'highpass'); tone(t, 330, .16, 'square', .1, 880); },
    goo: t => { tone(t, 260, .12, 'sine', .3, 90); hiss(t, .1, .2, 600); }, zap: t => tone(t, 1500, .13, 'square', .07, 300),
    fall: t => tone(t, 900, .7, 'sine', .4, 140),
    hit: t => tone(t, 190, .1, 'square', .16, 90), warn: t => tone(t, 330, .14, 'square', .09, 300)
  };
  return {
    start, play(k) { if (ac && ac.state === 'running' && on) fx[k](ac.currentTime); },
    music(m) { mode = m; if (!timer) { step = 0; next = 0; timer = setInterval(tick, 80); } }, stop() { clearInterval(timer); timer = 0; },
    pause() { ac && ac.suspend(); }, resume() { ac && ac.resume(); },
    toggle() { on = !on; if (out) out.gain.value = on ? .55 : 0; return on; }
  };
})();
