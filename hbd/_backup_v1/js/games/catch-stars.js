/* =========================================================
   GAME 4: CATCH THE STARS — Canvas
   ควบคุมตะกร้าด้วย Mouse / Keyboard / Touch
   เก็บ 15 คะแนนภายใน 40 วินาที ความยากเพิ่มขึ้นทุก 8 วินาที
   ========================================================= */
(function () {
  'use strict';

  const HBD = (window.HBD = window.HBD || {});
  HBD.Games = HBD.Games || [];

  const TARGET = 15;
  const TIME_LIMIT = 40;
  const LEVEL_EVERY = 8;

  let raf = 0;
  let alive = false;
  let cleanup = [];

  HBD.Games.push({
    id: 'catch-stars',
    order: 4,
    title: 'Catch the Stars',
    desc: 'ดาวและหัวใจกำลังร่วงจากฟ้า เลื่อนตะกร้ารับให้ได้ 15 คะแนน แต่ระวังเมฆฝน!',
    icon: 'i-basket',
    subIcons: ['i-star', 'i-heart', 'i-sparkle'],
    artBg: 'linear-gradient(135deg,#F6DDB3 0%,#F48FB1 100%)',
    goal: `เก็บให้ได้ ${TARGET} คะแนน ภายใน ${TIME_LIMIT} วินาที`,
    howTo: [
      'เลื่อนเมาส์ / ลากนิ้ว / กดปุ่มลูกศร ← → (หรือ A, D) เพื่อขยับตะกร้า',
      'ดาวสีทอง +1 คะแนน · หัวใจสีชมพู +2 คะแนน',
      'เมฆฝนสีเทา −1 คะแนน หลบให้ดีนะ!',
      'ทุก ๆ 8 วินาทีของจะตกเร็วขึ้น (Level เพิ่มขึ้น)'
    ],

    start(stage, api) {
      alive = true;
      const wrap = document.createElement('div');
      wrap.className = 'canvas-wrap';
      wrap.tabIndex = 0;
      const canvas = document.createElement('canvas');
      const hint = document.createElement('div');
      hint.className = 'canvas-hint';
      hint.textContent = 'ลากนิ้ว / เลื่อนเมาส์ / กด ← → เพื่อขยับตะกร้า';
      wrap.append(canvas, hint);
      stage.appendChild(wrap);

      const touch = document.createElement('div');
      touch.className = 'touch-controls';
      touch.innerHTML =
        '<button class="btn btn-ghost" type="button" data-dir="-1" aria-label="ซ้าย"><svg><use href="#i-back"/></svg></button>' +
        '<button class="btn btn-ghost" type="button" data-dir="1" aria-label="ขวา"><svg style="transform:scaleX(-1)"><use href="#i-back"/></svg></button>';
      stage.appendChild(touch);

      let { c, w, h } = HBD.FX.fitCanvas(canvas, wrap);
      const basket = { x: w / 2, w: 0, h: 0, target: w / 2, vx: 0 };
      const sizeBasket = () => {
        basket.w = Math.max(76, Math.min(150, w * 0.2));
        basket.h = basket.w * 0.55;
        basket.x = Math.max(basket.w / 2, Math.min(w - basket.w / 2, basket.x));
        basket.target = basket.x;
      };
      sizeBasket();
      const onResize = () => { ({ c, w, h } = HBD.FX.fitCanvas(canvas, wrap)); sizeBasket(); };
      window.addEventListener('resize', onResize);
      cleanup.push(() => window.removeEventListener('resize', onResize));

      let items = [];
      let particles = [];
      let texts = [];
      let score = 0;
      let caught = 0;
      let timeLeft = TIME_LIMIT;
      let level = 1;
      let spawnIn = 0.3;
      let running = false;
      let ended = false;
      let last = 0;
      const keys = { left: false, right: false };
      let holdDir = 0;

      const hud = () => api.hud([
        ['Time', Math.ceil(timeLeft) + 's', timeLeft <= 6],
        ['Score', score + '/' + TARGET],
        ['Level', String(level)]
      ]);
      hud();

      /* ----- controls ----- */
      const setFromPointer = (e) => {
        const rect = canvas.getBoundingClientRect();
        basket.target = ((e.clientX - rect.left) / rect.width) * w;
        hint.style.opacity = '0';
      };
      const onMove = (e) => { if (running) setFromPointer(e); };
      const onDown = (e) => { if (running) { e.preventDefault(); setFromPointer(e); } };
      canvas.addEventListener('pointermove', onMove);
      canvas.addEventListener('pointerdown', onDown);
      const onKey = (e, down) => {
        const k = e.key;
        if (k === 'ArrowLeft' || k === 'a' || k === 'A') { keys.left = down; e.preventDefault(); }
        else if (k === 'ArrowRight' || k === 'd' || k === 'D') { keys.right = down; e.preventDefault(); }
        else return;
        if (down) hint.style.opacity = '0';
      };
      const kd = (e) => onKey(e, true);
      const ku = (e) => onKey(e, false);
      window.addEventListener('keydown', kd);
      window.addEventListener('keyup', ku);
      touch.querySelectorAll('[data-dir]').forEach((b) => {
        const dir = Number(b.dataset.dir);
        const on = (e) => { e.preventDefault(); holdDir = dir; };
        const off = () => { if (holdDir === dir) holdDir = 0; };
        b.addEventListener('pointerdown', on);
        b.addEventListener('pointerup', off);
        b.addEventListener('pointerleave', off);
        b.addEventListener('pointercancel', off);
      });
      cleanup.push(() => {
        canvas.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('pointerdown', onDown);
        window.removeEventListener('keydown', kd);
        window.removeEventListener('keyup', ku);
      });

      /* ----- spawn ----- */
      function spawn() {
        const badChance = Math.min(0.28, 0.1 + (level - 1) * 0.04);
        const r = Math.random();
        const type = r < badChance ? 'cloud' : r < badChance + 0.25 ? 'heart' : 'star';
        const s = Math.max(0.8, Math.min(1.2, w / 600));
        const size = (type === 'cloud' ? 26 : type === 'heart' ? 20 : 18) * s;
        const speed = (130 + Math.random() * 70) * (1 + (level - 1) * 0.22) * Math.max(0.85, h / 560);
        items.push({ type, x: HBD.FX.rand(size + 8, w - size - 8), y: -size * 2, size, vy: speed, rot: Math.random() * 6, vr: HBD.FX.rand(-2, 2), sway: Math.random() * 6 });
      }

      function addParticles(x, y, color, n) {
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = HBD.FX.rand(60, 200);
          particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, life: 0, max: HBD.FX.rand(0.4, 0.8), size: HBD.FX.rand(3, 7), color });
        }
      }

      function end(passed) {
        if (ended) return;
        ended = true;
        running = false;
        setTimeout(() => {
          if (!alive) return;
          api.finish({
            passed,
            message: passed
              ? 'รับดาวได้ครบแล้ว! ขอให้ทุกความฝันของพลอยเป็นจริงเหมือนดาวที่เก็บได้นะ'
              : `ได้ ${score} คะแนน เกือบแล้ว! ลองอีกรอบนะ`,
            stats: [
              { label: 'คะแนน', value: score + '/' + TARGET },
              { label: 'ของที่รับได้', value: String(caught) },
              { label: 'Level สูงสุด', value: String(level) }
            ],
            best: { value: Math.max(0, Math.round(timeLeft * 10) / 10), text: 'เหลือ ' + Math.max(0, timeLeft).toFixed(1) + 's', lowerIsBetter: false }
          });
        }, 700);
      }

      /* ----- drawing ----- */
      function drawSky(t) {
        const g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#FCE3EE');
        g.addColorStop(1, '#FFF6EE');
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        // twinkles
        for (let i = 0; i < 18; i++) {
          const x = (i * 97.3) % w;
          const y = ((i * 53.7) % (h * 0.7)) + 10;
          const a = 0.25 + 0.25 * Math.sin(t / 500 + i);
          c.globalAlpha = a;
          c.fillStyle = '#D9A86C';
          HBD.FX.starPath(c, x, y, 3, 1.2, 4);
          c.fill();
        }
        c.globalAlpha = 1;
        // ground
        c.fillStyle = 'rgba(255,255,255,.6)';
        c.beginPath();
        c.ellipse(w / 2, h + 20, w * 0.7, 50, 0, 0, Math.PI * 2);
        c.fill();
      }

      function drawItem(it) {
        c.save();
        c.translate(it.x, it.y);
        if (it.type === 'star') {
          c.rotate(it.rot);
          c.shadowColor = 'rgba(232,176,75,.55)';
          c.shadowBlur = 12;
          const g = c.createRadialGradient(-it.size * 0.2, -it.size * 0.2, 1, 0, 0, it.size);
          g.addColorStop(0, '#FFF1B8');
          g.addColorStop(1, '#E8B04B');
          c.fillStyle = g;
          HBD.FX.starPath(c, 0, 0, it.size, it.size * 0.45, 5);
          c.fill();
        } else if (it.type === 'heart') {
          c.rotate(Math.sin(it.rot) * 0.25);
          c.shadowColor = 'rgba(226,113,154,.45)';
          c.shadowBlur = 10;
          const g = c.createLinearGradient(0, -it.size, 0, it.size);
          g.addColorStop(0, '#FFC0D9');
          g.addColorStop(1, '#E2719A');
          c.fillStyle = g;
          HBD.FX.heartPath(c, 0, 0, it.size * 2);
          c.fill();
          c.shadowBlur = 0;
          c.fillStyle = 'rgba(255,255,255,.6)';
          c.beginPath();
          c.ellipse(-it.size * 0.42, -it.size * 0.4, it.size * 0.2, it.size * 0.12, -0.7, 0, Math.PI * 2);
          c.fill();
        } else {
          const s = it.size;
          c.fillStyle = '#A9A3B5';
          c.beginPath();
          c.arc(-s * 0.5, 0, s * 0.5, 0, Math.PI * 2);
          c.arc(0, -s * 0.3, s * 0.62, 0, Math.PI * 2);
          c.arc(s * 0.55, 0, s * 0.45, 0, Math.PI * 2);
          c.rect(-s * 0.5, 0, s * 1.05, s * 0.45);
          c.fill();
          c.fillStyle = '#C7C2D0';
          c.beginPath();
          c.arc(-s * 0.1, -s * 0.45, s * 0.3, 0, Math.PI * 2);
          c.fill();
          c.strokeStyle = '#8FB8DE';
          c.lineWidth = 2;
          c.lineCap = 'round';
          for (let i = -1; i <= 1; i++) {
            c.beginPath();
            c.moveTo(i * s * 0.4, s * 0.62);
            c.lineTo(i * s * 0.4 - 3, s * 0.9);
            c.stroke();
          }
        }
        c.restore();
      }

      function drawBasket() {
        const bw = basket.w, bh = basket.h;
        const x = basket.x - bw / 2;
        const y = h - bh - 14;
        c.save();
        // shadow
        c.fillStyle = 'rgba(199,91,134,.18)';
        c.beginPath();
        c.ellipse(basket.x, h - 10, bw * 0.45, 6, 0, 0, Math.PI * 2);
        c.fill();
        // handle
        c.strokeStyle = '#D9A86C';
        c.lineWidth = Math.max(4, bw * 0.05);
        c.beginPath();
        c.arc(basket.x, y + 4, bw * 0.36, Math.PI, 0);
        c.stroke();
        // body
        const g = c.createLinearGradient(0, y, 0, y + bh);
        g.addColorStop(0, '#F7C98F');
        g.addColorStop(1, '#D9A86C');
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + bw, y);
        c.lineTo(x + bw * 0.88, y + bh);
        c.lineTo(x + bw * 0.12, y + bh);
        c.closePath();
        c.fill();
        // weave
        c.save();
        c.clip();
        c.strokeStyle = 'rgba(255,255,255,.4)';
        c.lineWidth = 2;
        for (let i = 1; i < 4; i++) {
          c.beginPath(); c.moveTo(x, y + (bh * i) / 4); c.lineTo(x + bw, y + (bh * i) / 4); c.stroke();
        }
        for (let i = 1; i < 8; i++) {
          c.beginPath(); c.moveTo(x + (bw * i) / 8, y); c.lineTo(x + (bw * i) / 8 + (i - 4) * -2, y + bh); c.stroke();
        }
        c.restore();
        // rim
        HBD.FX.roundRect(c, x - 4, y - 6, bw + 8, 10, 5);
        c.fillStyle = '#F48FB1';
        c.fill();
        // bow
        c.fillStyle = '#E2719A';
        c.beginPath();
        c.ellipse(basket.x - 9, y + bh * 0.45, 9, 6, -0.4, 0, Math.PI * 2);
        c.ellipse(basket.x + 9, y + bh * 0.45, 9, 6, 0.4, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#FFC0D9';
        c.beginPath();
        c.arc(basket.x, y + bh * 0.45, 4.5, 0, Math.PI * 2);
        c.fill();
        c.restore();
        return y;
      }

      function frame(now) {
        if (!alive) return;
        const dt = Math.min(0.05, (now - last) / 1000 || 0);
        last = now;

        if (running) {
          timeLeft -= dt;
          const newLevel = 1 + Math.floor((TIME_LIMIT - timeLeft) / LEVEL_EVERY);
          if (newLevel !== level) {
            level = newLevel;
            texts.push({ x: w / 2, y: h * 0.4, text: 'LEVEL ' + level, life: 0, big: true });
            api.play('go');
            hud();
          }
          if (timeLeft <= 0) { timeLeft = 0; hud(); end(score >= TARGET); }
          if (Math.floor(timeLeft * 5) !== Math.floor((timeLeft + dt) * 5)) hud();

          spawnIn -= dt;
          if (spawnIn <= 0) {
            spawn();
            spawnIn = Math.max(0.32, 0.85 - (level - 1) * 0.1) * HBD.FX.rand(0.75, 1.2);
          }

          // keyboard / touch buttons
          const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0) + holdDir;
          if (dir) basket.target = basket.x + dir * w * 1.6 * dt;
        }
        basket.target = Math.max(basket.w / 2, Math.min(w - basket.w / 2, basket.target));
        basket.x += (basket.target - basket.x) * Math.min(1, dt * 16);

        const topY = h - basket.h - 14;
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          it.y += it.vy * dt;
          it.rot += it.vr * dt;
          it.x += Math.sin(now / 400 + it.sway) * 12 * dt;
          if (running && it.y + it.size * 0.6 >= topY && it.y - it.size < topY + basket.h * 0.4 &&
              Math.abs(it.x - basket.x) < basket.w / 2 + it.size * 0.3) {
            items.splice(i, 1);
            if (it.type === 'cloud') {
              score = Math.max(0, score - 1);
              api.play('bad');
              texts.push({ x: it.x, y: topY - 10, text: '−1', life: 0, bad: true });
              addParticles(it.x, topY, '#A9A3B5', 10);
            } else {
              const pts = it.type === 'heart' ? 2 : 1;
              score += pts;
              caught++;
              api.play('catch');
              texts.push({ x: it.x, y: topY - 10, text: '+' + pts, life: 0 });
              addParticles(it.x, topY, it.type === 'heart' ? '#F48FB1' : '#E8B04B', 12);
              if (score >= TARGET) end(true);
            }
            hud();
            continue;
          }
          if (it.y - it.size > h) items.splice(i, 1);
        }
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.life += dt;
          p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 400 * dt;
          if (p.life > p.max) particles.splice(i, 1);
        }
        for (let i = texts.length - 1; i >= 0; i--) {
          const t = texts[i];
          t.life += dt;
          t.y -= (t.big ? 20 : 60) * dt;
          if (t.life > (t.big ? 1.2 : 0.8)) texts.splice(i, 1);
        }

        drawSky(now);
        items.forEach(drawItem);
        drawBasket();
        particles.forEach((p) => {
          c.globalAlpha = Math.max(0, 1 - p.life / p.max);
          c.fillStyle = p.color;
          c.beginPath();
          c.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
          c.fill();
        });
        texts.forEach((t) => {
          const max = t.big ? 1.2 : 0.8;
          c.globalAlpha = Math.max(0, 1 - t.life / max);
          c.textAlign = 'center';
          c.font = t.big ? "700 34px 'Playfair Display', serif" : "700 22px 'Playfair Display', serif";
          c.fillStyle = t.bad ? '#8E87A0' : t.big ? '#D9A86C' : '#C75B86';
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
        try { wrap.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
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
