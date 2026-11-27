/* =========================================================
   fx.js — Visual effects: Confetti, Floating hearts, Petals,
   Sparkle bursts, Toast และฟังก์ชันวาดรูปบน Canvas ที่ใช้ร่วมกัน
   ========================================================= */
(function () {
  'use strict';

  const HBD = (window.HBD = window.HBD || {});
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PALETTE = ['#FFD6E7', '#FFC0D9', '#F48FB1', '#E2719A', '#FFFFFF', '#F3D29E', '#D9A86C', '#C75B86'];
  const SVG_NS = 'http://www.w3.org/2000/svg';

  /* ---------- Shared canvas drawing helpers ---------- */
  /** วาด path รูปหัวใจ (cx,cy = กึ่งกลาง, size = ความกว้าง) */
  function heartPath(c, cx, cy, size) {
    const s = size;
    const x = cx;
    const y = cy - s * 0.45;
    c.beginPath();
    c.moveTo(x, y + s * 0.28);
    c.bezierCurveTo(x, y, x - s * 0.5, y - s * 0.02, x - s * 0.5, y + s * 0.3);
    c.bezierCurveTo(x - s * 0.5, y + s * 0.58, x - s * 0.18, y + s * 0.72, x, y + s * 0.9);
    c.bezierCurveTo(x + s * 0.18, y + s * 0.72, x + s * 0.5, y + s * 0.58, x + s * 0.5, y + s * 0.3);
    c.bezierCurveTo(x + s * 0.5, y - s * 0.02, x, y, x, y + s * 0.28);
    c.closePath();
  }
  /** วาด path รูปดาว */
  function starPath(c, cx, cy, outer, inner, points) {
    const n = points || 5;
    c.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (Math.PI * i) / n - Math.PI / 2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
  }
  function roundRect(c, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }
  /** ปรับความสว่างสี hex (amt -1..1) */
  function shade(hex, amt) {
    let h = hex.replace('#', '');
    if (h.length === 3) h = h.split('').map((ch) => ch + ch).join('');
    const num = parseInt(h, 16);
    let r = (num >> 16) & 255;
    let g = (num >> 8) & 255;
    let b = num & 255;
    if (amt >= 0) {
      r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt;
    } else {
      r *= 1 + amt; g *= 1 + amt; b *= 1 + amt;
    }
    const to = (v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0');
    return '#' + to(r) + to(g) + to(b);
  }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function rand(min, max) { return min + Math.random() * (max - min); }

  /** สร้าง Canvas ที่ปรับขนาดตาม container และรองรับจอความละเอียดสูง */
  function fitCanvas(canvas, wrap) {
    // ใช้ client size (ไม่รวม CSS transform ระหว่างเปลี่ยนหน้า)
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(wrap.clientWidth));
    const h = Math.max(1, Math.round(wrap.clientHeight));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { c, w, h, dpr };
  }

  /* ---------- Confetti system (full-screen overlay) ---------- */
  const fxCanvas = document.getElementById('fxCanvas');
  const fctx = fxCanvas ? fxCanvas.getContext('2d') : null;
  let fw = 0, fh = 0;
  let parts = [];
  let rainUntil = 0;
  let rainRate = 0;
  let raf = 0;
  let lastT = 0;

  function resizeFx() {
    if (!fxCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    fw = window.innerWidth;
    fh = window.innerHeight;
    fxCanvas.width = Math.round(fw * dpr);
    fxCanvas.height = Math.round(fh * dpr);
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function makePart(x, y, vx, vy) {
    const r = Math.random();
    return {
      x, y, vx, vy,
      size: rand(6, 12),
      color: PALETTE[(Math.random() * PALETTE.length) | 0],
      shape: r < 0.45 ? 'rect' : r < 0.75 ? 'heart' : r < 0.9 ? 'circle' : 'star',
      rot: rand(0, Math.PI * 2),
      vr: rand(-6, 6),
      tilt: rand(0, Math.PI * 2),
      vt: rand(3, 8),
      life: 0,
      maxLife: rand(3.2, 5.5)
    };
  }

  function ensureLoop() {
    if (raf || !fctx) return;
    lastT = performance.now();
    raf = requestAnimationFrame(loop);
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    fctx.clearRect(0, 0, fw, fh);

    if (now < rainUntil) {
      const n = rainRate * dt;
      const count = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
      for (let i = 0; i < count; i++) parts.push(makePart(rand(0, fw), -20, rand(-30, 30), rand(60, 160)));
    }

    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life += dt;
      p.vy += 380 * dt;
      p.vx *= 1 - 1.6 * dt;
      p.vy *= 1 - 1.2 * dt;
      p.x += (p.vx + Math.sin(p.life * 3 + p.tilt) * 30) * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      p.tilt += p.vt * dt;
      if (p.y > fh + 40 || p.life > p.maxLife) { parts.splice(i, 1); continue; }

      const alpha = Math.min(1, (p.maxLife - p.life) * 1.5);
      fctx.save();
      fctx.globalAlpha = alpha;
      fctx.translate(p.x, p.y);
      fctx.rotate(p.rot);
      fctx.scale(1, Math.abs(Math.cos(p.tilt)) * 0.7 + 0.3);
      fctx.fillStyle = p.color;
      if (p.color === '#FFFFFF') { fctx.strokeStyle = '#F7C6D9'; fctx.lineWidth = 1; }
      if (p.shape === 'rect') {
        fctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      } else if (p.shape === 'circle') {
        fctx.beginPath(); fctx.arc(0, 0, p.size / 3, 0, Math.PI * 2); fctx.fill();
      } else if (p.shape === 'heart') {
        heartPath(fctx, 0, 0, p.size * 1.1); fctx.fill();
        if (p.color === '#FFFFFF') fctx.stroke();
      } else {
        starPath(fctx, 0, 0, p.size * 0.6, p.size * 0.26, 5); fctx.fill();
      }
      fctx.restore();
    }

    if (parts.length || now < rainUntil) {
      raf = requestAnimationFrame(loop);
    } else {
      raf = 0;
      fctx.clearRect(0, 0, fw, fh);
    }
  }

  const FX = {
    heartPath, starPath, roundRect, shade, shuffle, rand, fitCanvas,
    PALETTE,

    /** ยิง Confetti จากจุด (x,y เป็นสัดส่วนของหน้าจอ 0..1) */
    confetti(opts = {}) {
      if (!fctx || reduceMotion) return;
      const count = opts.count || 120;
      const ox = (opts.x === undefined ? 0.5 : opts.x) * fw;
      const oy = (opts.y === undefined ? 0.4 : opts.y) * fh;
      const power = opts.power || 1;
      for (let i = 0; i < count; i++) {
        const a = rand(0, Math.PI * 2);
        const sp = rand(180, 620) * power;
        parts.push(makePart(ox, oy, Math.cos(a) * sp, Math.sin(a) * sp - 260 * power));
      }
      if (parts.length > 900) parts.splice(0, parts.length - 900);
      ensureLoop();
    },
    /** Confetti ยิงจากมุมซ้ายและขวา */
    cannons() {
      if (!fctx || reduceMotion) return;
      [[0, 1], [1, -1]].forEach(([sx, dir]) => {
        for (let i = 0; i < 90; i++) {
          const a = rand(-1.25, -0.7);
          const sp = rand(500, 950);
          parts.push(makePart(sx * fw, fh * 0.85, Math.cos(a) * sp * dir, Math.sin(a) * sp));
        }
      });
      ensureLoop();
    },
    /** โปรยลงมาจากด้านบนต่อเนื่อง */
    rain(ms, rate) {
      if (!fctx || reduceMotion) return;
      rainUntil = Math.max(rainUntil, performance.now() + ms);
      rainRate = rate || 60;
      ensureLoop();
    },
    stopRain() { rainUntil = 0; },

    /** ประกายดาวกระจายจากจุดบนหน้าจอ (px) */
    sparkleAt(x, y, n) {
      if (reduceMotion) return;
      const count = n || 8;
      for (let i = 0; i < count; i++) {
        const el = document.createElement('span');
        el.className = 'burst-sparkle';
        const a = (Math.PI * 2 * i) / count + rand(-0.3, 0.3);
        const d = rand(30, 70);
        el.style.left = x + 'px';
        el.style.top = y + 'px';
        el.style.setProperty('--tx', Math.cos(a) * d + 'px');
        el.style.setProperty('--ty', Math.sin(a) * d + 'px');
        el.style.color = i % 2 ? '#F48FB1' : '#D9A86C';
        el.innerHTML = '<svg><use href="#i-sparkle"/></svg>';
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 850);
      }
    },
    sparkleEl(el, n) {
      const r = el.getBoundingClientRect();
      FX.sparkleAt(r.left + r.width / 2, r.top + r.height / 2, n);
    },

    /** ข้อความแจ้งเตือนสั้น ๆ */
    toast(msg, ms) {
      const t = document.getElementById('toast');
      if (!t) return;
      t.textContent = msg;
      t.classList.add('is-show');
      clearTimeout(FX._toastTimer);
      FX._toastTimer = setTimeout(() => t.classList.remove('is-show'), ms || 2400);
    },

    svgIcon(id, cls) {
      const svg = document.createElementNS(SVG_NS, 'svg');
      if (cls) svg.setAttribute('class', cls);
      const use = document.createElementNS(SVG_NS, 'use');
      use.setAttribute('href', '#' + id);
      svg.appendChild(use);
      return svg;
    },

    /** พื้นหลัง: หัวใจลอย, กลีบดอกไม้ร่วง, ประกายดาว */
    buildBackground() {
      const host = document.getElementById('bgDecor');
      if (!host || reduceMotion) return;
      host.innerHTML = '';
      const small = window.innerWidth < 640;
      const hearts = small ? 7 : 12;
      const petals = small ? 6 : 11;
      const sparkles = small ? 6 : 12;
      const frag = document.createDocumentFragment();

      for (let i = 0; i < hearts; i++) {
        const el = document.createElement('span');
        el.className = 'deco deco-heart';
        const size = rand(14, 34);
        el.style.width = el.style.height = size + 'px';
        el.style.setProperty('--x', rand(0, 96) + 'vw');
        el.style.setProperty('--sway', rand(-50, 50) + 'px');
        el.style.setProperty('--dur', rand(12, 22) + 's');
        el.style.setProperty('--delay', -rand(0, 20) + 's');
        el.style.setProperty('--o', rand(0.35, 0.75).toFixed(2));
        el.style.color = ['#FFC0D9', '#F48FB1', '#FFD6E7', '#F3D29E'][i % 4];
        el.appendChild(FX.svgIcon('i-heart'));
        frag.appendChild(el);
      }
      for (let i = 0; i < petals; i++) {
        const el = document.createElement('span');
        el.className = 'deco deco-petal';
        const size = rand(10, 18);
        el.style.width = size + 'px';
        el.style.height = size * 0.8 + 'px';
        el.style.setProperty('--x', rand(0, 96) + 'vw');
        el.style.setProperty('--sway', rand(-80, 80) + 'px');
        el.style.setProperty('--dur', rand(10, 18) + 's');
        el.style.setProperty('--delay', -rand(0, 18) + 's');
        el.style.setProperty('--o', rand(0.5, 0.9).toFixed(2));
        frag.appendChild(el);
      }
      for (let i = 0; i < sparkles; i++) {
        const el = document.createElement('span');
        el.className = 'deco deco-sparkle';
        const size = rand(8, 16);
        el.style.width = el.style.height = size + 'px';
        el.style.left = rand(2, 96) + 'vw';
        el.style.top = rand(8, 92) + 'vh';
        el.style.setProperty('--dur', rand(2, 4.5) + 's');
        el.style.setProperty('--delay', -rand(0, 4) + 's');
        el.appendChild(FX.svgIcon('i-sparkle'));
        frag.appendChild(el);
      }
      host.appendChild(frag);
    },

    /** หัวใจลอยเต็มจอสำหรับหน้า Final */
    buildFinalHearts(host) {
      if (!host || reduceMotion || host.childElementCount) return;
      const n = window.innerWidth < 640 ? 14 : 24;
      for (let i = 0; i < n; i++) {
        const el = document.createElement('span');
        el.className = 'final-heart';
        const size = rand(18, 46);
        el.style.width = el.style.height = size + 'px';
        el.style.left = '0';
        el.style.setProperty('--x', rand(0, 96) + 'vw');
        el.style.setProperty('--sway', rand(-60, 60) + 'px');
        el.style.setProperty('--dur', rand(7, 13) + 's');
        el.style.setProperty('--delay', -rand(0, 12) + 's');
        el.style.setProperty('--o', rand(0.5, 0.95).toFixed(2));
        el.style.color = ['#F48FB1', '#FFC0D9', '#E2719A', '#F3D29E', '#FFFFFF'][i % 5];
        el.appendChild(FX.svgIcon('i-heart'));
        host.appendChild(el);
      }
    }
  };

  resizeFx();
  window.addEventListener('resize', resizeFx);

  HBD.FX = FX;
})();
