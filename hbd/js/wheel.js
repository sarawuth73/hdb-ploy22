/* =========================================================
   wheel.js — วงล้อสุ่มของขวัญ (หมุน 2 ครั้ง ได้ 2 รางวัล)
   ผลของแต่ละครั้งกำหนดไว้ที่ CONFIG.fixedResults
   และบันทึกลง LocalStorage ก่อนวงล้อเริ่มหมุน
   ========================================================= */
(function () {
  'use strict';

  const HBD = (window.HBD = window.HBD || {});
  const CFG = HBD.CONFIG;
  const MAX_SPINS = 2;
  const byId = {};
  CFG.prizes.forEach((p) => { byId[p.id] = p; });
  const ORDER = (CFG.wheelOrder || CFG.prizes.map((p) => p.id)).filter((id) => byId[id]);

  const COLORS = [
    ['#E5163F', '#FFFFFF'],
    ['#1C1527', '#F2D48F'],
    ['#FF5C8A', '#FFFFFF'],
    ['#2A1F3A', '#FFC2D4']
  ];
  const TAU = Math.PI * 2;
  const SEG = TAU / ORDER.length;

  const canvas = document.getElementById('wheelCanvas');
  const wrap = canvas.parentElement;
  const pointer = wrap.querySelector('.wheel-pointer');
  const hub = document.getElementById('wheelHub');
  const btnSpin = document.getElementById('btnSpin');
  const btnFinal = document.getElementById('btnToFinal');
  const note = document.getElementById('wheelNote');
  const slots = document.getElementById('prizeSlots');

  let c = null, size = 0, rotation = 0, spinning = false, bulb = 0, idleRaf = 0;
  let shown = []; // รางวัลที่เปิดเผยแล้ว (ไม่ทำเครื่องหมายก่อนวงล้อหยุด)

  function resize() {
    const fit = HBD.FX.fitCanvas(canvas, wrap);
    c = fit.c; size = fit.w;
    draw();
  }

  function draw() {
    if (!c || !size) return;
    const won = shown;
    const r = size / 2, cx = r, cy = r;
    c.clearRect(0, 0, size, size);

    const rim = c.createLinearGradient(0, 0, size, size);
    rim.addColorStop(0, '#F7E1AE'); rim.addColorStop(0.5, '#B8873F'); rim.addColorStop(1, '#F2D48F');
    c.beginPath(); c.arc(cx, cy, r - 1, 0, TAU); c.fillStyle = rim; c.fill();
    c.beginPath(); c.arc(cx, cy, r * 0.9, 0, TAU); c.fillStyle = '#0B0910'; c.fill();

    const inner = r * 0.88;
    ORDER.forEach((id, i) => {
      const a0 = -Math.PI / 2 + rotation + i * SEG, a1 = a0 + SEG;
      const [bg, fg] = COLORS[i % COLORS.length];
      const isWon = won.includes(id);
      c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, inner, a0, a1); c.closePath();
      const g = c.createRadialGradient(cx, cy, inner * 0.15, cx, cy, inner);
      g.addColorStop(0, HBD.FX.shade(bg, 0.25)); g.addColorStop(1, bg);
      c.fillStyle = g; c.fill();
      c.strokeStyle = 'rgba(242,212,143,.55)'; c.lineWidth = 1.5; c.stroke();
      if (isWon) { c.fillStyle = 'rgba(0,0,0,.55)'; c.fill(); }

      c.save();
      c.translate(cx, cy);
      c.rotate(a0 + SEG / 2);
      c.textAlign = 'right'; c.textBaseline = 'middle';
      c.fillStyle = isWon ? 'rgba(255,255,255,.45)' : fg;
      const right = inner - size * 0.04, avail = right - inner * 0.36;
      let fs = Math.max(11, Math.round(size * 0.038));
      const font = (s) => `600 ${s}px 'Prompt','Segoe UI',sans-serif`;
      c.font = font(fs);
      const label = byId[id].label;
      while (fs > 8 && c.measureText(label).width > avail) { fs--; c.font = font(fs); }
      c.fillText(label, right, 0);
      if (isWon) {
        c.fillStyle = '#F2D48F';
        c.font = `700 ${Math.round(size * 0.04)}px 'Prompt',sans-serif`;
        c.textAlign = 'center';
        c.fillText('✓', inner * 0.3, 0);
      }
      c.restore();
    });

    c.beginPath(); c.arc(cx, cy, inner, 0, TAU);
    c.strokeStyle = '#F2D48F'; c.lineWidth = 3; c.stroke();

    const bulbs = 30;
    for (let i = 0; i < bulbs; i++) {
      const a = (i / bulbs) * TAU;
      const on = (i + bulb) % 2 === 0;
      c.beginPath();
      c.arc(cx + Math.cos(a) * r * 0.945, cy + Math.sin(a) * r * 0.945, Math.max(2.2, size * 0.01), 0, TAU);
      c.fillStyle = on ? '#FFFFFF' : '#FF9DB8';
      c.shadowColor = on ? 'rgba(255,255,255,.9)' : 'rgba(255,92,138,.8)';
      c.shadowBlur = on ? 10 : 4;
      c.fill();
      c.shadowBlur = 0;
    }
  }

  const indexAt = (rot) => Math.floor((((-rot % TAU) + TAU) % TAU) / SEG) % ORDER.length;
  const restFor = (i) => ((TAU - (i + 0.5) * SEG) % TAU + TAU) % TAU;

  function idle() {
    cancelAnimationFrame(idleRaf);
    let last = 0;
    const tick = (t) => {
      if (!document.getElementById('page-gift').classList.contains('is-active')) { idleRaf = 0; return; }
      if (!spinning && t - last > 550) { bulb = (bulb + 1) % 2; draw(); last = t; }
      idleRaf = requestAnimationFrame(tick);
    };
    idleRaf = requestAnimationFrame(tick);
  }

  function renderSlots() {
    const won = HBD.Storage.getSpins();
    slots.innerHTML = '';
    for (let i = 0; i < MAX_SPINS; i++) {
      const p = byId[won[i]];
      const d = document.createElement('div');
      d.className = 'prize-slot' + (p ? ' filled' : '');
      d.innerHTML = p
        ? `<span class="ps-no">รางวัลที่ ${i + 1}</span><svg class="ps-icon"><use href="#${p.icon}"/></svg><span class="ps-name"></span>`
        : `<span class="ps-no">รางวัลที่ ${i + 1}</span><svg class="ps-icon q"><use href="#i-gift"/></svg><span class="ps-name">รอสุ่ม...</span>`;
      if (p) d.querySelector('.ps-name').textContent = p.name;
      slots.appendChild(d);
    }
  }

  function syncUi() {
    const n = HBD.Storage.getSpins().length;
    renderSlots();
    if (n >= MAX_SPINS) {
      btnSpin.hidden = true;
      btnFinal.hidden = false;
      hub.disabled = true;
      hub.textContent = '♥';
      note.textContent = 'สุ่มครบ 2 ครั้งแล้ว ของขวัญทั้งสองชิ้นเป็นของพลอย!';
    } else {
      btnSpin.hidden = false;
      btnSpin.disabled = false;
      btnFinal.hidden = true;
      hub.disabled = false;
      hub.textContent = 'SPIN';
      btnSpin.querySelector('span').textContent = n === 0 ? 'หมุนครั้งที่ 1' : 'หมุนครั้งที่ 2';
      note.textContent = n === 0
        ? 'หมุนได้ 2 ครั้ง ได้รางวัล 2 ชิ้น · ตั้งใจอธิษฐานก่อนหมุนนะ'
        : 'เหลืออีก 1 ครั้ง! ลุ้นรางวัลที่สองกัน';
    }
  }

  function chooseNext() {
    const won = HBD.Storage.getSpins();
    const fixed = (CFG.fixedResults || [])[won.length];
    if (fixed && byId[fixed] && !won.includes(fixed)) return fixed;
    const rest = ORDER.filter((id) => !won.includes(id));
    return rest[(Math.random() * rest.length) | 0];
  }

  function spin() {
    if (spinning) return;
    const S = HBD.Storage;
    if (!S.allCleared()) { HBD.FX.toast('ต้องผ่านครบทั้ง 5 เกมก่อนนะ'); return; }
    if (S.getSpins().length >= MAX_SPINS) { syncUi(); return; }

    const prizeId = chooseNext();
    const no = S.addSpin(prizeId, MAX_SPINS);
    if (!no) { syncUi(); return; }
    const target = ORDER.indexOf(prizeId);

    spinning = true;
    btnSpin.disabled = true;
    hub.disabled = true;
    note.textContent = 'กำลังหมุน... ลุ้น ๆ ๆ';
    HBD.Audio.play('spin');
    HBD.Audio.duck(0.3, 7000);

    const start = rotation;
    const jitter = (Math.random() - 0.5) * SEG * 0.7;
    const base = start - (((start % TAU) + TAU) % TAU);
    const end = base + TAU * (7 + no) + restFor(target) + jitter;
    const duration = 6200 + no * 600;
    const t0 = performance.now();
    let lastIdx = indexAt(start);
    const ease = (t) => 1 - Math.pow(1 - t, 4);

    const frame = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      rotation = start + (end - start) * ease(p);
      const idx = indexAt(rotation);
      if (idx !== lastIdx) {
        lastIdx = idx;
        HBD.Audio.play('tick');
        pointer.classList.remove('is-tick'); void pointer.offsetWidth; pointer.classList.add('is-tick');
        bulb = (bulb + 1) % 2;
      }
      draw();
      if (p < 1) { requestAnimationFrame(frame); return; }
      spinning = false;
      rotation = end % TAU;
      shown = HBD.Storage.getSpins();
      draw();
      HBD.Audio.play('celebrate');
      HBD.FX.cannons();
      setTimeout(() => {
        HBD.App.showPrize(byId[prizeId], no, MAX_SPINS, () => syncUi());
      }, 500);
    };
    requestAnimationFrame(frame);
  }

  btnSpin.addEventListener('click', spin);
  hub.addEventListener('click', spin);
  btnFinal.addEventListener('click', () => HBD.App.show('final'));
  window.addEventListener('resize', () => {
    if (document.getElementById('page-gift').classList.contains('is-active')) resize();
  });

  HBD.Wheel = {
    MAX_SPINS,
    get spinning() { return spinning; },
    wonPrizes() { return HBD.Storage.getSpins().map((id) => byId[id]).filter(Boolean); },
    enter() {
      const won = (shown = HBD.Storage.getSpins());
      rotation = won.length ? restFor(ORDER.indexOf(won[won.length - 1])) : 0;
      syncUi();
      requestAnimationFrame(() => { resize(); idle(); });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
    }
  };
})();
