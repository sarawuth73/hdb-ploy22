/* =========================================================
   audio.js — ระบบเสียงทั้งหมดสร้างสดด้วย Web Audio API
   (ไม่ต้องใช้ไฟล์เสียง จึงไม่มีปัญหาลิขสิทธิ์)
   - Background Music : ทำนอง Happy Birthday (Public Domain) แบบกล่องดนตรี
   - SFX : click, flip, match, pop, catch, success, fail, reward, tick, spin, celebrate
   - จะไม่เล่นเสียงใด ๆ จนกว่าผู้ใช้จะกด/แตะครั้งแรก
   ========================================================= */
(function () {
  'use strict';

  const HBD = (window.HBD = window.HBD || {});
  const S = () => HBD.Storage;

  let ctx = null;
  let master, sfxBus, musicBus, musicIn;
  let musicTimer = null;
  let musicPlaying = false;
  let nextNoteTime = 0;
  let noteIndex = 0;

  const NOTE_FREQ = (() => {
    const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const map = {};
    for (let oct = 2; oct <= 7; oct++) {
      names.forEach((n, i) => {
        const midi = (oct + 1) * 12 + i;
        map[n + oct] = 440 * Math.pow(2, (midi - 69) / 12);
      });
    }
    return map;
  })();

  // Happy Birthday (Public Domain) — [note, beats]
  const SONG = [
    ['G4', .75], ['G4', .25], ['A4', 1], ['G4', 1], ['C5', 1], ['B4', 2],
    ['G4', .75], ['G4', .25], ['A4', 1], ['G4', 1], ['D5', 1], ['C5', 2],
    ['G4', .75], ['G4', .25], ['G5', 1], ['E5', 1], ['C5', 1], ['B4', 1], ['A4', 2],
    ['F5', .75], ['F5', .25], ['E5', 1], ['C5', 1], ['D5', 1], ['C5', 3],
    [null, 3]
  ];
  const BEAT = 0.52;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
    } catch (e) {
      return false;
    }
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);

    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.55;
    sfxBus.connect(master);

    musicBus = ctx.createGain();
    musicBus.gain.value = 0;
    musicBus.connect(master);

    // soft echo for the music box
    musicIn = ctx.createGain();
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.32;
    const fb = ctx.createGain();
    fb.gain.value = 0.28;
    const wet = ctx.createGain();
    wet.gain.value = 0.35;
    musicIn.connect(musicBus);
    musicIn.connect(delay);
    delay.connect(fb);
    fb.connect(delay);
    delay.connect(wet);
    wet.connect(musicBus);
    return true;
  }

  function tone(freq, t, dur, o = {}) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, t + dur);
    const vol = o.vol === undefined ? 0.3 : o.vol;
    const attack = o.attack === undefined ? 0.006 : o.attack;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(o.dest || sfxBus);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  function noise(t, dur, vol, filterFreq) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = filterFreq || 2000;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(sfxBus);
    src.start(t);
  }

  const N = NOTE_FREQ;
  const SFX = {
    click(t) { tone(N.A5, t, 0.08, { type: 'triangle', vol: 0.18 }); tone(N.E6, t + 0.025, 0.07, { type: 'sine', vol: 0.1 }); },
    flip(t) { tone(520, t, 0.09, { type: 'triangle', vol: 0.14, slide: 820 }); },
    match(t) { tone(N.E5, t, 0.16, { type: 'triangle', vol: 0.2 }); tone(N.B5, t + 0.08, 0.26, { type: 'triangle', vol: 0.2 }); tone(N.E6, t + 0.16, 0.3, { vol: 0.1 }); },
    wrong(t) { tone(330, t, 0.18, { type: 'triangle', vol: 0.14, slide: 220 }); },
    pop(t) { tone(500 + Math.random() * 200, t, 0.12, { type: 'sine', vol: 0.28, slide: 1400 }); noise(t, 0.05, 0.12, 3000); },
    catch(t) { tone(N.C6, t, 0.1, { type: 'triangle', vol: 0.16 }); tone(N.G6, t + 0.05, 0.14, { vol: 0.12 }); },
    bad(t) { tone(180, t, 0.25, { type: 'sawtooth', vol: 0.07, slide: 110 }); },
    tick(t) { tone(1600, t, 0.035, { type: 'square', vol: 0.05 }); },
    count(t) { tone(N.A5, t, 0.14, { type: 'triangle', vol: 0.18 }); },
    go(t) { tone(N.E6, t, 0.25, { type: 'triangle', vol: 0.2 }); tone(N.A6, t + 0.05, 0.3, { vol: 0.1 }); },
    spin(t) { tone(200, t, 0.6, { type: 'triangle', vol: 0.12, slide: 900, attack: 0.05 }); noise(t, 0.5, 0.08, 1200); },
    success(t) {
      [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => tone(f, t + i * 0.1, 0.35, { type: 'triangle', vol: 0.2 }));
      tone(N.E6, t + 0.42, 0.6, { vol: 0.12 }); tone(N.G6, t + 0.48, 0.6, { vol: 0.08 });
    },
    fail(t) { [N.G4, N.E4, N.C4].forEach((f, i) => tone(f, t + i * 0.16, 0.3, { type: 'triangle', vol: 0.16 })); },
    reward(t) {
      for (let i = 0; i < 10; i++) tone(1400 + Math.random() * 1800, t + i * 0.045, 0.18, { vol: 0.07 });
      [N.C5, N.E5, N.G5, N.C6, N.E6].forEach((f, i) => tone(f, t + 0.45 + i * 0.07, 0.8, { type: 'triangle', vol: 0.13 }));
    },
    shake(t) { noise(t, 0.12, 0.1, 900); tone(240, t, 0.08, { type: 'triangle', vol: 0.06 }); },
    celebrate(t) {
      const seq = [[N.G4, 0], [N.C5, .12], [N.E5, .24], [N.G5, .36], [N.E5, .6], [N.G5, .72], [N.C6, .84]];
      seq.forEach(([f, d]) => tone(f, t + d, 0.35, { type: 'triangle', vol: 0.18 }));
      [N.C5, N.E5, N.G5, N.C6].forEach((f) => tone(f, t + 1.0, 1.6, { type: 'sine', vol: 0.09, attack: 0.04 }));
      for (let i = 0; i < 14; i++) tone(1800 + Math.random() * 2200, t + 1.0 + i * 0.06, 0.2, { vol: 0.05 });
    }
  };

  /* ---------- Music scheduler ---------- */
  function musicNote(freq, t, dur) {
    const d = Math.min(1.4, Math.max(0.35, dur * 1.1));
    tone(freq, t, d, { type: 'sine', vol: 0.2, dest: musicIn, attack: 0.008 });
    tone(freq * 2, t, d * 0.6, { type: 'sine', vol: 0.05, dest: musicIn, attack: 0.005 });
    tone(freq / 2, t, d * 0.9, { type: 'triangle', vol: 0.05, dest: musicIn, attack: 0.02 });
  }
  function schedule() {
    if (!ctx) return;
    while (nextNoteTime < ctx.currentTime + 0.3) {
      const [note, beats] = SONG[noteIndex];
      if (note) musicNote(N[note], nextNoteTime, beats * BEAT);
      nextNoteTime += beats * BEAT;
      noteIndex = (noteIndex + 1) % SONG.length;
    }
  }

  const Audio = {
    /** ต้องเรียกจาก event ที่ผู้ใช้กดเท่านั้น */
    unlock() { return ensure(); },
    get ready() { return !!ctx; },

    play(name) {
      if (!S().getSetting('sfx')) return;
      if (!ensure() || !SFX[name]) return;
      try { SFX[name](ctx.currentTime + 0.01); } catch (e) { /* ignore */ }
    },

    startMusic() {
      if (!S().getSetting('music')) return;
      if (!ensure()) return;
      if (musicPlaying) return;
      musicPlaying = true;
      musicBus.gain.cancelScheduledValues(ctx.currentTime);
      musicBus.gain.setValueAtTime(musicBus.gain.value, ctx.currentTime);
      musicBus.gain.linearRampToValueAtTime(0.55, ctx.currentTime + 1.2);
      noteIndex = 0;
      nextNoteTime = ctx.currentTime + 0.15;
      schedule();
      musicTimer = window.setInterval(schedule, 90);
    },

    stopMusic() {
      if (!ctx || !musicPlaying) return;
      musicPlaying = false;
      window.clearInterval(musicTimer);
      musicTimer = null;
      musicBus.gain.cancelScheduledValues(ctx.currentTime);
      musicBus.gain.setValueAtTime(musicBus.gain.value, ctx.currentTime);
      musicBus.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
    },

    get musicPlaying() { return musicPlaying; },

    setMusic(on) {
      S().setSetting('music', !!on);
      if (on) Audio.startMusic(); else Audio.stopMusic();
    },
    setSfx(on) { S().setSetting('sfx', !!on); },

    /** ลดเสียงเพลงชั่วคราว (เช่นตอนหมุนวงล้อ) */
    duck(amount, ms) {
      if (!ctx || !musicPlaying) return;
      const t = ctx.currentTime;
      musicBus.gain.cancelScheduledValues(t);
      musicBus.gain.setValueAtTime(musicBus.gain.value, t);
      musicBus.gain.linearRampToValueAtTime(0.55 * amount, t + 0.3);
      musicBus.gain.linearRampToValueAtTime(0.55, t + ms / 1000);
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else ctx.resume().catch(() => {});
  });

  HBD.Audio = Audio;
})();
