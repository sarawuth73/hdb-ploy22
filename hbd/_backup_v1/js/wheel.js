/* =========================================================
   wheel.js — Grand Prize Lucky Wheel
   - ผลรางวัลถูกสุ่มและบันทึกลง LocalStorage "ก่อน" วงล้อเริ่มหมุน
     จึงหมุนซ้ำ/Refresh เพื่อสุ่มใหม่ไม่ได้
   ✏️ แก้รางวัลใหญ่ได้ที่ GRAND_PRIZES (6-8 รายการ)
   ========================================================= */
(function () {
  'use strict';

  const HBD = (window.HBD = window.HBD || {});

  const GRAND_PRIZES = [
    { id: 'trip',    label: 'Weekend Trip',   name: 'Weekend Trip',     icon: 'i-balloon',  desc: 'ทริปพักผ่อนสุดสัปดาห์ 1 ทริป ไปที่ไหนก็ได้ที่พลอยอยากไป' },
    { id: 'teddy',   label: 'Big Teddy',      name: 'Big Teddy Bear',   icon: 'i-heart',    desc: 'ตุ๊กตาหมีตัวใหญ่ไว้กอดทุกคืน' },
    { id: 'dinner',  label: 'Dinner Date',    name: 'Fancy Dinner',     icon: 'i-cake',     desc: 'ดินเนอร์มื้อพิเศษในร้านสวย ๆ บรรยากาศดี ๆ' },
    { id: 'shop',    label: 'Shopping',       name: 'Shopping Day',     icon: 'i-gift',     desc: 'วันช้อปปิ้ง 1 วัน พร้อมงบพิเศษสำหรับของที่อยากได้' },
    { id: 'spa',     label: 'Spa & Relax',    name: 'Spa & Relax Day',  icon: 'i-flower',   desc: 'แพ็กเกจสปาผ่อนคลาย ให้รางวัลตัวเองหลังเหนื่อยมาทั้งปี' },
    { id: 'jewelry', label: 'Jewelry',        name: 'Jewelry Gift',     icon: 'i-sparkle',  desc: 'เครื่องประดับชิ้นสวยที่เลือกมาให้เข้ากับพลอยที่สุด' },
    { id: 'wish',    label: 'Make a Wish',    name: 'Wish Come True',   icon: 'i-star',     desc: 'ขอพรได้ 1 ข้อ แล้วจะทำให้เป็นจริงให้ได้!' },
    { id: 'concert', label: 'Concert Day',    name: 'Concert Ticket',   icon: 'i-music',    desc: 'บัตรคอนเสิร์ตศิลปินที่ชอบ พร้อมไปด้วยกัน' }
  ];

  const COLORS = [
    ['#FFD6E7', '#C75B86'],
    ['#F48FB1', '#FFFFFF'],
    ['#FFF8F5', '#C75B86'],
    ['#FFC0D9', '#9B3D66'],
    ['#FFD6E7', '#C75B86'],
    ['#E2719A', '#FFFFFF'],
    ['#FFF8F5', '#C75B86'],
    ['#FFC0D9', '#9B3D66']
  ];

  const TAU = Math.PI * 2;
  const SEG = TAU / GRAND_PRIZES.length;

  const canvas = document.getElementById('wheelCanvas');
  const wrap = canvas.parentElement;
  const pointer = wrap.querySelector('.wheel-pointer');
  const hub = document.getElementById('wheelHub');
  const btnSpin = document.getElementById('btnSpin');
  const btnFinal = document.getElementById('btnToFinal');
  const btnSound = document.getElementById('btnWheelSound');
  const note = document.getElementById('wheelNote');

  let c = null, size = 0;
  let rotation = 0;
  let spinning = false;
  let bulbPhase = 0;
  let idleRaf = 0;

  function resize() {
    const fit = HBD.FX.fitCanvas(canvas, wrap);
    c = fit.c;
    size = fit.w;
    draw();
  }

  function fontFamily() { return "'Prompt', 'Segoe UI', sans-serif"; }

  function draw() {
    if (!c || !size) return;
    const r = size / 2;
    const cx = r, cy = r;
    c.clearRect(0, 0, size, size);

    // outer gold rim
    const rimGrad = c.createLinearGradient(0, 0, size, size);
    rimGrad.addColorStop(0, '#F6DDB3');
    rimGrad.addColorStop(0.5, '#D9A86C');
    rimGrad.addColorStop(1, '#F3D29E');
    c.beginPath();
    c.arc(cx, cy, r - 1, 0, TAU);
    c.fillStyle = rimGrad;
    c.fill();

    const inner = r * 0.88;
    // segments
    for (let i = 0; i < GRAND_PRIZES.length; i++) {
      const a0 = -Math.PI / 2 + rotation + i * SEG;
      const a1 = a0 + SEG;
      c.beginPath();
      c.moveTo(cx, cy);
      c.arc(cx, cy, inner, a0, a1);
      c.closePath();
      const [bg, fg] = COLORS[i % COLORS.length];
      const g = c.createRadialGradient(cx, cy, inner * 0.2, cx, cy, inner);
      g.addColorStop(0, HBD.FX.shade(bg, 0.35));
      g.addColorStop(1, bg);
      c.fillStyle = g;
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,.9)';
      c.lineWidth = 2;
      c.stroke();

      // label
      c.save();
      c.translate(cx, cy);
      c.rotate(a0 + SEG / 2);
      c.textAlign = 'right';
      c.textBaseline = 'middle';
      c.fillStyle = fg;
      // ย่อขนาดตัวอักษรให้พอดีช่อง (ไม่ทับหัวใจ/ปุ่มกลาง)
      const right = inner - size * 0.045;
      const avail = right - inner * 0.44;
      let fs = Math.max(11, Math.round(size * 0.04));
      c.font = `600 ${fs}px ${fontFamily()}`;
      while (fs > 9 && c.measureText(GRAND_PRIZES[i].label).width > avail) {
        fs -= 1;
        c.font = `600 ${fs}px ${fontFamily()}`;
      }
      c.fillText(GRAND_PRIZES[i].label, right, 0);
      // little heart near center
      c.fillStyle = fg === '#FFFFFF' ? 'rgba(255,255,255,.8)' : 'rgba(199,91,134,.45)';
      HBD.FX.heartPath(c, inner * 0.335, 0, size * 0.03);
      c.fill();
      c.restore();
    }

    // inner ring
    c.beginPath();
    c.arc(cx, cy, inner, 0, TAU);
    c.strokeStyle = 'rgba(255,255,255,.95)';
    c.lineWidth = 4;
    c.stroke();

    // bulbs on the rim
    const bulbs = 24;
    for (let i = 0; i < bulbs; i++) {
      const a = (i / bulbs) * TAU + rotation * 0.0;
      const bx = cx + Math.cos(a) * (r * 0.94);
      const by = cy + Math.sin(a) * (r * 0.94);
      const on = (i + bulbPhase) % 2 === 0;
      c.beginPath();
      c.arc(bx, by, Math.max(2.5, size * 0.011), 0, TAU);
      c.fillStyle = on ? '#FFFFFF' : '#FFE4A8';
      c.shadowColor = on ? 'rgba(255,255,255,.9)' : 'transparent';
      c.shadowBlur = on ? 8 : 0;
      c.fill();
      c.shadowBlur = 0;
    }
  }

  function indexAtPointer(rot) {
    const a = ((-rot % TAU) + TAU) % TAU;
    return Math.floor(a / SEG) % GRAND_PRIZES.length;
  }

  function restingRotationFor(index) {
    // ให้กึ่งกลางช่อง index อยู่ใต้ตัวชี้ (ด้านบน)
    return ((TAU - (index + 0.5) * SEG) % TAU + TAU) % TAU;
  }

  function idleBulbs() {
    cancelAnimationFrame(idleRaf);
    let last = 0;
    const tick = (t) => {
      if (!document.getElementById('page-grand').classList.contains('is-active')) { idleRaf = 0; return; }
      if (!spinning && t - last > 600) { bulbPhase = (bulbPhase + 1) % 2; draw(); last = t; }
      idleRaf = requestAnimationFrame(tick);
    };
    idleRaf = requestAnimationFrame(tick);
  }

  function updateSoundBtn() {
    const on = HBD.Storage.getSetting('sfx');
    btnSound.querySelector('use').setAttribute('href', on ? '#i-volume' : '#i-volume-off');
    btnSound.querySelector('span').textContent = 'เสียงวงล้อ: ' + (on ? 'เปิด' : 'ปิด');
    if (HBD.App) HBD.App.syncAudioButtons();
  }

  function setDoneState(grand) {
    btnSpin.hidden = true;
    btnFinal.hidden = false;
    hub.disabled = true;
    hub.textContent = 'WON';
    const prize = GRAND_PRIZES[grand.index] || GRAND_PRIZES[0];
    note.innerHTML = '';
    note.append('รางวัลใหญ่ของพลอยคือ ');
    const b = document.createElement('b');
    b.textContent = prize.name;
    b.style.color = '#C75B86';
    note.append(b);
    note.append(' (หมุนได้ครั้งเดียว บันทึกเรียบร้อยแล้ว)');
  }

  function showPrize(grand, instant) {
    const prize = GRAND_PRIZES[grand.index] || GRAND_PRIZES[0];
    HBD.Rewards.show(
      { name: prize.name, desc: prize.desc, icon: prize.icon, bg: 'linear-gradient(135deg,#F6DDB3,#D9A86C 55%,#E2719A)' },
      {
        grand: true,
        instant: true,
        eyebrow: 'GRAND PRIZE',
        button: 'OPEN MY BIG SURPRISE',
        onClose: () => {
          HBD.Storage.markGrandSeen();
          HBD.App.show('final');
        }
      }
    );
    if (!instant) HBD.FX.cannons();
  }

  function spin() {
    if (spinning) return;
    const S = HBD.Storage;
    if (!S.allCompleted()) { HBD.FX.toast('ต้องผ่านครบทั้ง 5 เกมก่อนนะ'); return; }
    const existing = S.getGrand();
    if (existing) { setDoneState(existing); showPrize(existing, true); return; }

    // 1) สุ่มและบันทึกผลทันที (กันการสุ่มซ้ำ)
    const index = Math.floor(Math.random() * GRAND_PRIZES.length);
    const saved = S.setGrand(index, GRAND_PRIZES[index].id);
    if (!saved) return;
    const target = saved.index;

    // 2) หมุนวงล้อไปหยุดที่ผลลัพธ์
    spinning = true;
    btnSpin.disabled = true;
    hub.disabled = true;
    note.textContent = 'กำลังหมุน... ลุ้น ๆ ๆ';
    HBD.Audio.play('spin');
    HBD.Audio.duck(0.3, 6500);

    const start = rotation;
    const jitter = (Math.random() - 0.5) * SEG * 0.6;
    const base = start - (((start % TAU) + TAU) % TAU);
    const end = base + TAU * 7 + restingRotationFor(target) + jitter;
    const duration = 6200;
    const t0 = performance.now();
    let lastIdx = indexAtPointer(start);
    const ease = (t) => 1 - Math.pow(1 - t, 4);

    const frame = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      rotation = start + (end - start) * ease(p);
      const idx = indexAtPointer(rotation);
      if (idx !== lastIdx) {
        lastIdx = idx;
        HBD.Audio.play('tick');
        pointer.classList.remove('is-tick');
        void pointer.offsetWidth;
        pointer.classList.add('is-tick');
        bulbPhase = (bulbPhase + 1) % 2;
      }
      draw();
      if (p < 1) {
        requestAnimationFrame(frame);
      } else {
        spinning = false;
        rotation = end % TAU;
        draw();
        setDoneState(saved);
        HBD.Audio.play('celebrate');
        setTimeout(() => showPrize(saved, false), 450);
      }
    };
    requestAnimationFrame(frame);
  }

  btnSpin.addEventListener('click', spin);
  hub.addEventListener('click', spin);
  btnFinal.addEventListener('click', () => HBD.App.show('final'));
  btnSound.addEventListener('click', () => {
    const on = !HBD.Storage.getSetting('sfx');
    HBD.Audio.setSfx(on);
    updateSoundBtn();
  });
  document.getElementById('btnGrandBack').addEventListener('click', () => {
    if (spinning) return;
    HBD.App.show('center');
  });

  window.addEventListener('resize', () => {
    if (document.getElementById('page-grand').classList.contains('is-active')) resize();
  });

  HBD.Wheel = {
    prizes: GRAND_PRIZES,
    get spinning() { return spinning; },
    enter() {
      const grand = HBD.Storage.getGrand();
      if (grand) {
        rotation = restingRotationFor(grand.index);
        setDoneState(grand);
      } else {
        rotation = 0;
        btnSpin.hidden = false;
        btnSpin.disabled = false;
        btnFinal.hidden = true;
        hub.disabled = false;
        hub.textContent = 'SPIN';
        note.textContent = 'หมุนได้เพียง 1 ครั้งเท่านั้น ตั้งใจอธิษฐานก่อนหมุนนะ';
      }
      updateSoundBtn();
      // รอให้หน้าแสดงก่อนค่อยวัดขนาด
      requestAnimationFrame(() => { resize(); idleBulbs(); });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => draw());
    },
    updateSoundBtn
  };
})();
