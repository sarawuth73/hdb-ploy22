/* =========================================================
   GAME 2: POP THE HEARTS — Canvas
   กดเก็บหัวใจที่ลอยขึ้นมาให้ได้ 20 คะแนน ภายใน 30 วินาที
   ========================================================= */
(function () {
  'use strict';

  const HBD = (window.HBD = window.HBD || {});
  HBD.Games = HBD.Games || [];

  const TARGET = 20;
  const TIME_LIMIT = 30;

  let raf = 0;
  let alive = false;
  let cleanup = [];

  HBD.Games.push({
    id: 'pop-hearts',
    order: 2,
    title: 'Pop the Hearts',
    desc: 'หัวใจกำลังลอยขึ้นฟ้า! รีบแตะเก็บให้ได้ 20 คะแนนภายใน 30 วินาที',
    icon: 'i-heart',
    subIcons: ['i-heart', 'i-sparkle', 'i-star'],
    artBg: 'linear-gradient(135deg,#FFB8D2 0%,#E2719A 100%)',
    goal: `เก็บให้ได้ ${TARGET} คะแนน ภายใน ${TIME_LIMIT} วินาที`,
    howTo: [
      'หัวใจจะลอยขึ้นมาจากด้านล่างของจอ',
      'แตะ/คลิกที่หัวใจเพื่อเก็บ — หัวใจชมพู +1 คะแนน',
      'หัวใจสีทองหายาก ลอยเร็วกว่า แต่ได้ +2 คะแนน',
      `เก็บครบ ${TARGET} คะแนนก่อนหมดเวลา = ผ่านด่าน`
    ],

    start(stage, api) {
      alive = true;
      const wrap = document.createElement('div');
      wrap.className = 'canvas-wrap';
      const canvas = document.createElement('canvas');
      const hint = document.createElement('div');
      hint.className = 'canvas-hint';
      hint.textContent = 'แตะที่หัวใจเพื่อเก็บคะแนน';
      wrap.append(canvas, hint);
      stage.appendChild(wrap);

      let { c, w, h } = HBD.FX.fitCanvas(canvas, wrap);
      const onResize = () => { ({ c, w, h } = HBD.FX.fitCanvas(canvas, wrap)); };
      window.addEventListener('resize', onResize);
      cleanup.push(() => window.removeEventListener('resize', onResize));

      let hearts = [];
      let particles = [];
      let texts = [];
      let score = 0;
      let popped = 0;
      let timeLeft = TIME_LIMIT;
      let spawnIn = 0;
      let running = false;
      let ended = false;
      let last = 0;

      const scale = () => Math.max(0.75, Math.min(1.25, Math.min(w, h) / 480));

      const hud = () => api.hud([
        ['Time', Math.ceil(timeLeft) + 's', timeLeft <= 5],
        ['Score', score + '/' + TARGET]
      ]);
      hud();

      function spawn() {
        const gold = Math.random() < 0.16;
        const s = scale();
        const r = (gold ? HBD.FX.rand(20, 26) : HBD.FX.rand(24, 36)) * s;
        hearts.push({
          x: HBD.FX.rand(r + 6, w - r - 6),
          y: h + r + 10,
          r,
          vy: (gold ? HBD.FX.rand(150, 200) : HBD.FX.rand(70, 135)) * s * (1 + (TIME_LIMIT - timeLeft) / 60),
          phase: Math.random() * Math.PI * 2,
          sway: HBD.FX.rand(14, 34) * s,
          gold,
          color: gold ? '#E8B04B' : ['#F48FB1', '#FF8FB8', '#E2719A', '#FFA6C9'][(Math.random() * 4) | 0],
          wobble: 0
        });
      }

      function burst(x, y, color) {
        for (let i = 0; i < 14; i++) {
          const a = (Math.PI * 2 * i) / 14 + Math.random() * 0.3;
          const sp = HBD.FX.rand(90, 240);
          particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: HBD.FX.rand(0.4, 0.8), size: HBD.FX.rand(4, 9), color: Math.random() < 0.3 ? '#FFFFFF' : color, heart: Math.random() < 0.5 });
        }
      }

      function onPointer(e) {
        if (!running || ended) return;
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const px = ((e.clientX - rect.left) / rect.width) * w;
        const py = ((e.clientY - rect.top) / rect.height) * h;
        // หาหัวใจที่ใกล้ที่สุดภายในระยะ (เผื่อนิ้วสัมผัส)
        let hit = -1;
        let best = Infinity;
        for (let i = hearts.length - 1; i >= 0; i--) {
          const hh = hearts[i];
          const d = Math.hypot(px - hh.x, py - hh.y);
          const reach = hh.r * 1.15 + (e.pointerType === 'touch' ? 12 : 4);
          if (d < reach && d < best) { best = d; hit = i; }
        }
        if (hit < 0) return;
        const hh = hearts.splice(hit, 1)[0];
        const pts = hh.gold ? 2 : 1;
        score += pts;
        popped++;
        burst(hh.x, hh.y, hh.color);
        texts.push({ x: hh.x, y: hh.y - hh.r, text: '+' + pts, life: 0, gold: hh.gold });
        api.play(hh.gold ? 'catch' : 'pop');
        hint.style.opacity = '0';
        hud();
        if (score >= TARGET) end(true);
      }
      canvas.addEventListener('pointerdown', onPointer);
      cleanup.push(() => canvas.removeEventListener('pointerdown', onPointer));

      function end(passed) {
        if (ended) return;
        ended = true;
        running = false;
        setTimeout(() => {
          if (!alive) return;
          api.finish({
            passed,
            message: passed
              ? 'เก็บหัวใจได้ครบแล้ว! หัวใจทุกดวงนี้เป็นของพลอยนะ'
              : `ได้ ${score} คะแนน อีกนิดเดียวเอง ลองใหม่อีกครั้งนะ!`,
            stats: [
              { label: 'คะแนน', value: score + '/' + TARGET },
              { label: 'หัวใจที่เก็บ', value: String(popped) },
              { label: 'เวลาที่เหลือ', value: Math.max(0, Math.ceil(timeLeft)) + 's' }
            ],
            best: { value: Math.max(0, Math.round(timeLeft * 10) / 10), text: 'เหลือ ' + Math.max(0, timeLeft).toFixed(1) + 's', lowerIsBetter: false }
          });
        }, 700);
      }

      function drawHeart(hh) {
        const r = hh.r;
        c.save();
        c.translate(hh.x, hh.y);
        const wob = Math.sin(hh.wobble) * 0.08;
        c.rotate(wob);
        const g = c.createLinearGradient(0, -r, 0, r);
        g.addColorStop(0, HBD.FX.shade(hh.color, 0.35));
        g.addColorStop(1, hh.color);
        c.shadowColor = hh.gold ? 'rgba(232,176,75,.6)' : 'rgba(226,113,154,.35)';
        c.shadowBlur = hh.gold ? 18 : 10;
        c.shadowOffsetY = 4;
        HBD.FX.heartPath(c, 0, 0, r * 2);
        c.fillStyle = g;
        c.fill();
        c.shadowBlur = 0;
        c.shadowOffsetY = 0;
        // gloss
        c.beginPath();
        c.ellipse(-r * 0.45, -r * 0.42, r * 0.22, r * 0.13, -0.7, 0, Math.PI * 2);
        c.fillStyle = 'rgba(255,255,255,.65)';
        c.fill();
        if (hh.gold) {
          c.fillStyle = '#fff';
          HBD.FX.starPath(c, r * 0.05, r * 0.02, r * 0.32, r * 0.14, 5);
          c.fill();
        }
        c.restore();
      }

      function bg(t) {
        c.clearRect(0, 0, w, h);
        // soft bokeh circles
        for (let i = 0; i < 6; i++) {
          const x = (w * (i + 0.5)) / 6 + Math.sin(t / 2000 + i) * 20;
          const y = h * (0.2 + 0.12 * (i % 3)) + Math.cos(t / 2500 + i) * 14;
          c.beginPath();
          c.arc(x, y, 30 + (i % 3) * 18, 0, Math.PI * 2);
          c.fillStyle = 'rgba(255,255,255,.35)';
          c.fill();
        }
      }

      function frame(now) {
        if (!alive) return;
        const dt = Math.min(0.05, (now - last) / 1000 || 0);
        last = now;

        if (running) {
          timeLeft -= dt;
          if (timeLeft <= 0) { timeLeft = 0; hud(); end(score >= TARGET); }
          spawnIn -= dt;
          if (spawnIn <= 0 && hearts.length < 9) {
            spawn();
            spawnIn = HBD.FX.rand(0.38, 0.62) * (1 - (TIME_LIMIT - timeLeft) / 90);
          }
          // update HUD ~ every 0.2s
          if (Math.floor(timeLeft * 5) !== Math.floor((timeLeft + dt) * 5)) hud();
        }

        for (let i = hearts.length - 1; i >= 0; i--) {
          const hh = hearts[i];
          hh.y -= hh.vy * dt;
          hh.phase += dt * 2.2;
          hh.wobble += dt * 6;
          hh.x += Math.cos(hh.phase) * hh.sway * dt;
          if (hh.y < -hh.r * 2) hearts.splice(i, 1);
        }
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.life += dt;
          p.x += p.vx * dt; p.y += p.vy * dt;
          p.vx *= 0.92; p.vy = p.vy * 0.92 + 200 * dt;
          if (p.life > p.max) particles.splice(i, 1);
        }
        for (let i = texts.length - 1; i >= 0; i--) {
          texts[i].life += dt;
          texts[i].y -= 50 * dt;
          if (texts[i].life > 0.8) texts.splice(i, 1);
        }

        bg(now);
        hearts.forEach(drawHeart);
        particles.forEach((p) => {
          c.globalAlpha = Math.max(0, 1 - p.life / p.max);
          c.fillStyle = p.color;
          if (p.heart) { HBD.FX.heartPath(c, p.x, p.y, p.size * 1.6); c.fill(); }
          else { c.beginPath(); c.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2); c.fill(); }
        });
        c.globalAlpha = 1;
        texts.forEach((t) => {
          c.globalAlpha = Math.max(0, 1 - t.life / 0.8);
          c.font = `700 ${Math.round(22 * scale())}px 'Playfair Display', serif`;
          c.textAlign = 'center';
          c.fillStyle = t.gold ? '#C9902E' : '#C75B86';
          c.fillText(t.text, t.x, t.y);
        });
        c.globalAlpha = 1;

        raf = requestAnimationFrame(frame);
      }

      last = performance.now();
      raf = requestAnimationFrame(frame);
      api.countdown(wrap, () => {
        if (!alive) return;
        running = true;
        for (let i = 0; i < 3; i++) { spawn(); hearts[hearts.length - 1].y -= i * 90; }
      });
    },

    stop() {
      alive = false;
      cancelAnimationFrame(raf);
      cleanup.forEach((fn) => fn());
      cleanup = [];
    }
  });
})();
