/* =========================================================
   audio.js — เสียงทั้งหมดสร้างสดด้วย Web Audio API (ไม่ใช้ไฟล์)
   เพลง 2 แบบ
   - birthday : Happy Birthday (Public Domain) แบบกล่องดนตรี
   - tension  : ดนตรีลุ้นระทึกสำหรับโซนเกม
   จะไม่มีเสียงจนกว่าผู้ใช้แตะหน้าจอครั้งแรก
   ========================================================= */
(function () {
  'use strict';

  const HBD = (window.HBD = window.HBD || {});
  const S = () => HBD.Storage;

  let ctx = null, master, sfxBus, musicBus, musicIn;
  let timer = null, playing = false, nextTime = 0, idx = 0;
  let track = 'birthday';
  let mediaPaused = false;
  const MUSIC_VOL = 0.5;

  const N = (() => {
    const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const m = {};
    for (let o = 1; o <= 7; o++) names.forEach((n, i) => { m[n + o] = 440 * Math.pow(2, ((o + 1) * 12 + i - 69) / 12); });
    return m;
  })();

  const TRACKS = {
    birthday: {
      beat: 0.52,
      steps: [
        ['G4', .75], ['G4', .25], ['A4', 1], ['G4', 1], ['C5', 1], ['B4', 2],
        ['G4', .75], ['G4', .25], ['A4', 1], ['G4', 1], ['D5', 1], ['C5', 2],
        ['G4', .75], ['G4', .25], ['G5', 1], ['E5', 1], ['C5', 1], ['B4', 1], ['A4', 2],
        ['F5', .75], ['F5', .25], ['E5', 1], ['C5', 1], ['D5', 1], ['C5', 3],
        [null, 3]
      ],
      voice(f, t, d) {
        const dd = Math.min(1.4, Math.max(0.35, d * 1.1));
        tone(f, t, dd, { vol: 0.2, dest: musicIn, attack: 0.008 });
        tone(f * 2, t, dd * 0.6, { vol: 0.05, dest: musicIn });
        tone(f / 2, t, dd * 0.9, { type: 'triangle', vol: 0.05, dest: musicIn, attack: 0.02 });
      }
    },
    tension: (() => {
      // Am – F – C – E (arpeggio) + เบสหนัก ๆ ต้นห้อง
      const bars = [
        ['A2', ['A3', 'C4', 'E4', 'C4', 'A3', 'C4', 'E4', 'B3']],
        ['F2', ['F3', 'A3', 'C4', 'A3', 'F3', 'A3', 'C4', 'A3']],
        ['C3', ['C4', 'E4', 'G4', 'E4', 'C4', 'E4', 'G4', 'E4']],
        ['E2', ['E3', 'G#3', 'B3', 'G#3', 'E3', 'G#3', 'B3', 'D4']]
      ];
      const steps = [];
      bars.forEach(([bass, arp]) => arp.forEach((n, i) => steps.push([n, .5, i === 0 ? bass : null, i % 4 === 0])));
      return {
        beat: 0.36,
        steps,
        voice(f, t, d, step) {
          tone(f, t, d * 1.6, { type: 'triangle', vol: 0.07, dest: musicIn, attack: 0.01 });
          if (step[2]) {
            tone(N[step[2]], t, 2.6, { type: 'sawtooth', vol: 0.035, dest: musicIn, attack: 0.08 });
            tone(N[step[2]], t, 2.6, { vol: 0.12, dest: musicIn, attack: 0.05 });
          }
          if (step[3]) { // heartbeat pulse
            tone(62, t, 0.16, { vol: 0.22, dest: musicBus, slide: 40 });
            tone(58, t + 0.2, 0.14, { vol: 0.14, dest: musicBus, slide: 38 });
          }
        }
      };
    })()
  };

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { ctx = new AC(); } catch (e) { return false; }
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = 0; musicBus.connect(master);
    musicIn = ctx.createGain();
    const delay = ctx.createDelay(1); delay.delayTime.value = 0.32;
    const fb = ctx.createGain(); fb.gain.value = 0.28;
    const wet = ctx.createGain(); wet.gain.value = 0.35;
    musicIn.connect(musicBus); musicIn.connect(delay);
    delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(musicBus);
    return true;
  }

  function tone(freq, t, dur, o = {}) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, t + dur);
    const vol = o.vol === undefined ? 0.3 : o.vol;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (o.attack || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(o.dest || sfxBus);
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  function noise(t, dur, vol, freq, type) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = freq || 2000;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(sfxBus); src.start(t);
  }

  const SFX = {
    click(t) { tone(N.A5, t, 0.08, { type: 'triangle', vol: 0.16 }); tone(N.E6, t + 0.025, 0.07, { vol: 0.08 }); },
    soft(t) { tone(N.E5, t, 0.12, { type: 'triangle', vol: 0.12 }); },
    flip(t) { tone(520, t, 0.09, { type: 'triangle', vol: 0.14, slide: 820 }); noise(t, 0.06, 0.05, 3000); },
    open(t) { [N.C5, N.G5, N.C6, N.E6].forEach((f, i) => tone(f, t + i * 0.08, 0.6, { type: 'triangle', vol: 0.14 })); },
    right(t) { tone(N.E5, t, 0.12, { type: 'triangle', vol: 0.18 }); tone(N.B5, t + 0.07, 0.2, { type: 'triangle', vol: 0.16 }); },
    wrong(t) { tone(160, t, 0.28, { type: 'sawtooth', vol: 0.09, slide: 90 }); },
    tick(t) { tone(1600, t, 0.035, { type: 'square', vol: 0.045 }); },
    tock(t) { tone(900, t, 0.05, { type: 'square', vol: 0.05 }); },
    count(t) { tone(N.A4, t, 0.18, { type: 'square', vol: 0.06 }); tone(N.A5, t, 0.18, { vol: 0.1 }); },
    go(t) { tone(N.A5, t, 0.4, { type: 'square', vol: 0.07 }); tone(N.A6, t, 0.4, { vol: 0.1 }); },
    laser(t) { tone(1800, t, 0.35, { type: 'sawtooth', vol: 0.05, slide: 120 }); noise(t, 0.3, 0.06, 4000, 'highpass'); },
    boom(t) { tone(90, t, 0.6, { vol: 0.35, slide: 30 }); noise(t, 0.5, 0.25, 300, 'lowpass'); },
    door(t) { tone(110, t, 0.5, { type: 'sawtooth', vol: 0.04, slide: 70, attack: 0.05 }); noise(t, 0.45, 0.07, 600); },
    beat(t) { tone(62, t, 0.16, { vol: 0.3, slide: 40 }); tone(58, t + 0.2, 0.14, { vol: 0.2, slide: 38 }); },
    /* --- เสียงช่วงเปลี่ยนโทนน่ากลัว --- */
    glitch(t) {
      for (let i = 0; i < 9; i++) {
        const d = t + i * 0.07 + Math.random() * 0.03;
        noise(d, 0.05, 0.28, 600 + Math.random() * 4000);
        tone(100 + Math.random() * 1400, d, 0.04, { type: 'square', vol: 0.06 });
      }
      tone(900, t + 0.65, 0.12, { type: 'sawtooth', vol: 0.08, slide: 60 });
    },
    drone(t) {
      tone(55, t, 7, { type: 'sawtooth', vol: 0.06, attack: 1.2 });
      tone(55.9, t, 7, { type: 'sawtooth', vol: 0.06, attack: 1.4 });
      tone(41, t, 7, { vol: 0.2, attack: 1 });
      tone(87.3, t + 1.5, 5, { type: 'triangle', vol: 0.035, attack: 1.5 }); // ไทรโทนให้รู้สึกไม่สบายใจ
    },
    type(t) { tone(1900 + Math.random() * 500, t, 0.025, { type: 'square', vol: 0.025 }); },
    riser(t) {
      tone(70, t, 1.3, { type: 'sawtooth', vol: 0.08, slide: 1100, attack: 1.1 });
      tone(74, t, 1.3, { type: 'sawtooth', vol: 0.07, slide: 1180, attack: 1.1 });
      noise(t, 1.3, 0.07, 2500, 'highpass');
    },
    impact(t) {
      tone(70, t, 1.4, { vol: 0.45, slide: 25 });
      tone(140, t, 0.5, { type: 'sawtooth', vol: 0.1, slide: 40 });
      noise(t, 0.9, 0.35, 250, 'lowpass');
      noise(t, 0.25, 0.2, 5000, 'highpass');
    },
    spin(t) { tone(200, t, 0.6, { type: 'triangle', vol: 0.12, slide: 900, attack: 0.05 }); noise(t, 0.5, 0.08, 1200); },
    clear(t) {
      [N.A4, N.C5, N.E5, N.A5].forEach((f, i) => tone(f, t + i * 0.09, 0.4, { type: 'square', vol: 0.05 }));
      [N.A5, N.C6, N.E6].forEach((f) => tone(f, t + 0.4, 1.2, { type: 'triangle', vol: 0.1, attack: 0.02 }));
    },
    over(t) {
      tone(N.E3, t, 0.5, { type: 'sawtooth', vol: 0.06 }); tone(N.D3, t + 0.3, 0.5, { type: 'sawtooth', vol: 0.06 });
      tone(N.A2, t + 0.6, 1.2, { type: 'sawtooth', vol: 0.07, slide: N.A1 });
    },
    reward(t) {
      for (let i = 0; i < 10; i++) tone(1400 + Math.random() * 1800, t + i * 0.045, 0.18, { vol: 0.07 });
      [N.C5, N.E5, N.G5, N.C6, N.E6].forEach((f, i) => tone(f, t + 0.45 + i * 0.07, 0.8, { type: 'triangle', vol: 0.13 }));
    },
    celebrate(t) {
      [[N.G4, 0], [N.C5, .12], [N.E5, .24], [N.G5, .36], [N.E5, .6], [N.G5, .72], [N.C6, .84]]
        .forEach(([f, d]) => tone(f, t + d, 0.35, { type: 'triangle', vol: 0.18 }));
      [N.C5, N.E5, N.G5, N.C6].forEach((f) => tone(f, t + 1.0, 1.6, { vol: 0.09, attack: 0.04 }));
      for (let i = 0; i < 14; i++) tone(1800 + Math.random() * 2200, t + 1.0 + i * 0.06, 0.2, { vol: 0.05 });
    }
  };

  function schedule() {
    if (!ctx) return;
    const tr = TRACKS[track];
    while (nextTime < ctx.currentTime + 0.3) {
      const step = tr.steps[idx];
      if (step[0]) tr.voice(N[step[0]], nextTime, step[1] * tr.beat, step);
      nextTime += step[1] * tr.beat;
      idx = (idx + 1) % tr.steps.length;
    }
  }

  function fadeTo(v, sec) {
    const t = ctx.currentTime;
    musicBus.gain.cancelScheduledValues(t);
    musicBus.gain.setValueAtTime(musicBus.gain.value, t);
    musicBus.gain.linearRampToValueAtTime(v, t + sec);
  }

  const Audio = {
    unlock() { return ensure(); },
    play(name) {
      if (!S().getSetting('sfx') || !ensure() || !SFX[name]) return;
      try { SFX[name](ctx.currentTime + 0.01); } catch (e) { /* ignore */ }
    },
    startMusic() {
      if (!S().getSetting('music') || !ensure() || playing) return;
      playing = true;
      fadeTo(mediaPaused ? 0 : MUSIC_VOL, 1.2);
      idx = 0; nextTime = ctx.currentTime + 0.15;
      schedule();
      timer = setInterval(schedule, 90);
    },
    stopMusic() {
      if (!ctx || !playing) return;
      playing = false;
      clearInterval(timer); timer = null;
      fadeTo(0, 0.4);
    },
    /** เปลี่ยนเพลง: 'birthday' | 'tension' */
    setTrack(name) {
      if (!TRACKS[name] || name === track) return;
      track = name;
      if (!playing) return;
      fadeTo(0, 0.5);
      clearInterval(timer);
      setTimeout(() => {
        if (!playing) return;
        idx = 0; nextTime = ctx.currentTime + 0.1;
        clearInterval(timer);
        timer = setInterval(schedule, 90);
        fadeTo(mediaPaused ? 0 : MUSIC_VOL, 1);
      }, 550);
    },
    setMusic(on) { S().setSetting('music', !!on); if (on) Audio.startMusic(); else Audio.stopMusic(); },
    setSfx(on) { S().setSetting('sfx', !!on); },
    /** ลดเพลงลงเงียบระหว่างเล่นวิดีโอ */
    mediaPause(on) {
      mediaPaused = !!on;
      if (ctx && playing) fadeTo(on ? 0 : MUSIC_VOL, 0.6);
    },
    duck(amount, ms) {
      if (!ctx || !playing || mediaPaused) return;
      const t = ctx.currentTime;
      musicBus.gain.cancelScheduledValues(t);
      musicBus.gain.setValueAtTime(musicBus.gain.value, t);
      musicBus.gain.linearRampToValueAtTime(MUSIC_VOL * amount, t + 0.3);
      musicBus.gain.linearRampToValueAtTime(MUSIC_VOL, t + ms / 1000);
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {});
  });

  HBD.Audio = Audio;
})();
