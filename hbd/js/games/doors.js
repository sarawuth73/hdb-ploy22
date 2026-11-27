/* ♠7 — ประตูสามบาน (Truth & Lie Logic)
   ป้ายบนประตูอาจพูดจริงหรือโกหก ใช้ตรรกะหาประตูที่มีของขวัญ */
(function () {
  'use strict';
  const HBD = (window.HBD = window.HBD || {});
  HBD.Games = HBD.Games || {};

  const ROUNDS = 3, TIME = 75;

  // answer = ลำดับประตู (0,1,2) — ทุกข้อตรวจแล้วว่ามีคำตอบเดียว
  const PUZZLES = [
    { rule: 'มีป้ายที่ <b>พูดจริงเพียงป้ายเดียว</b>',
      signs: ['ของขวัญอยู่หลังประตูนี้', 'ของขวัญไม่ได้อยู่หลังประตูนี้', 'ของขวัญไม่ได้อยู่หลังประตู 1'], answer: 1,
      why: 'ถ้าของขวัญอยู่ประตู 2 จะมีแค่ป้ายประตู 3 ที่พูดจริง' },
    { rule: 'ป้าย <b>ทุกป้ายโกหก</b>',
      signs: ['ของขวัญอยู่หลังประตู 3', 'ประตูนี้ว่างเปล่า', 'ของขวัญอยู่หลังประตูนี้'], answer: 1,
      why: 'ป้ายประตู 2 โกหกว่า "ว่างเปล่า" แปลว่าของขวัญอยู่ประตู 2' },
    { rule: 'ป้ายบนประตูที่มีของขวัญ <b>พูดจริง</b> · ป้ายบนประตูว่าง <b>โกหก</b>',
      signs: ['ของขวัญไม่ได้อยู่หลังประตู 3', 'ของขวัญอยู่หลังประตู 1', 'ประตู 1 ว่างเปล่า'], answer: 2,
      why: 'มีแค่กรณีประตู 3 ที่ป้ายประตู 3 จริง และอีกสองป้ายโกหกพร้อมกัน' },
    { rule: 'มีป้ายที่ <b>โกหกเพียงป้ายเดียว</b>',
      signs: ['ประตู 3 ว่างเปล่า', 'ของขวัญอยู่หลังประตู 3', 'ของขวัญอยู่หลังประตู 1'], answer: 0,
      why: 'ป้าย 1 กับ 2 ขัดแย้งกันเสมอ จึงต้องมีหนึ่งป้ายโกหก ป้าย 3 ต้องจริง → ประตู 1' },
    { rule: 'ประตู 1 <b>พูดจริงเสมอ</b> · ประตู 2 <b>โกหกเสมอ</b> · ประตู 3 จะจริงหรือโกหกก็ได้',
      signs: ['ของขวัญไม่ได้อยู่หลังประตูนี้', 'ของขวัญอยู่หลังประตู 3', 'ของขวัญอยู่หลังประตู 2'], answer: 1,
      why: 'ประตู 1 จริง → ไม่ใช่ 1 · ประตู 2 โกหก → ไม่ใช่ 3 · จึงเหลือประตู 2' },
    { rule: 'มีป้ายที่ <b>พูดจริงเพียงป้ายเดียว</b>',
      signs: ['ของขวัญไม่ได้อยู่หลังประตูนี้', 'ของขวัญไม่ได้อยู่หลังประตูนี้', 'ของขวัญอยู่หลังประตู 2'], answer: 0,
      why: 'ถ้าของขวัญอยู่ประตู 1 จะมีแค่ป้ายประตู 2 ที่พูดจริง' }
  ];

  HBD.Games.doors = {
    id: 'doors', no: 3, suit: 'spade', rank: '7',
    title: 'THREE DOORS', th: 'ประตูสามบาน', genre: 'ตรรกะ · จริงหรือโกหก',
    intro: 'คำพูดบางคำคือกุญแจ บางคำคือกับดัก... เลือกให้ดี เพราะเปิดได้แค่บานเดียว',
    rules: [
      'มีประตู 3 บาน ของขวัญซ่อนอยู่หลังประตูเพียงบานเดียว',
      'แต่ละประตูมีป้ายข้อความ — ป้ายอาจพูด <b>จริง</b> หรือ <b>โกหก</b> ตามกฎของรอบนั้น',
      'อ่านกฎ คิดให้รอบคอบ แล้วเลือกประตู · เลือกผิด = จบเกม',
      'ผ่านให้ครบ ' + ROUNDS + ' รอบ · รอบละ ' + TIME + ' วินาที'
    ],

    mount(ctx) {
      const set = HBD.FX.shuffle(PUZZLES).slice(0, ROUNDS);
      let round = 0, left = TIME, sel = -1, busy = false;

      ctx.stage.innerHTML = `
        <div class="dr-wrap">
          <div class="rule-banner" id="drRule"></div>
          <div class="dr-doors" id="drDoors"></div>
          <div class="dr-actions">
            <button class="btn btn-neon" type="button" id="drOpen" disabled>เลือกประตูก่อน</button>
          </div>
        </div>`;
      const ruleEl = ctx.$('#drRule'), doorsEl = ctx.$('#drDoors'), openBtn = ctx.$('#drOpen');
      ctx.hud([{ k: 'round', label: 'รอบ', v: '1/' + ROUNDS }, { k: 'time', label: 'เวลา', v: TIME }]);

      function draw() {
        const p = set[round];
        sel = -1; busy = false; left = TIME;
        ctx.set('round', (round + 1) + '/' + ROUNDS);
        ctx.set('time', left);
        ruleEl.innerHTML = '<small>กฎของรอบนี้</small>' + p.rule;
        openBtn.disabled = true;
        openBtn.textContent = 'เลือกประตูก่อน';
        doorsEl.innerHTML = p.signs.map((s, i) => `
          <button class="door" type="button" data-i="${i}">
            <span class="door-no">${i + 1}</span>
            <span class="door-panel">
              <span class="door-knob"></span>
              <span class="door-behind"></span>
            </span>
            <span class="door-sign">“${s}”</span>
          </button>`).join('');
        doorsEl.querySelectorAll('.door').forEach((d) => d.addEventListener('click', () => {
          if (busy) return;
          sel = +d.dataset.i;
          doorsEl.querySelectorAll('.door').forEach((x) => x.classList.toggle('sel', x === d));
          openBtn.disabled = false;
          openBtn.innerHTML = '<svg><use href="#i-door"/></svg> เปิดประตู ' + (sel + 1);
          ctx.sfx('soft');
        }));
      }

      function open() {
        if (busy || sel < 0) return;
        busy = true;
        openBtn.disabled = true;
        const p = set[round];
        const doors = doorsEl.querySelectorAll('.door');
        const d = doors[sel];
        ctx.sfx('beat');
        ctx.later(700, () => {
          const ok = sel === p.answer;
          d.classList.add('open', ok ? 'win' : 'lose');
          d.querySelector('.door-behind').innerHTML = ok ? '<svg><use href="#i-gift"/></svg>' : '<svg><use href="#i-x"/></svg>';
          ctx.sfx('door');
          if (ok) {
            ctx.later(350, () => ctx.sfx('right'));
            ctx.later(1700, () => {
              round++;
              if (round >= ROUNDS) ctx.finish(true, 'ตรรกะเฉียบคม เปิดถูกครบ ' + ROUNDS + ' ประตู');
              else draw();
            });
          } else {
            ctx.later(250, () => ctx.sfx('laser'));
            const right = doors[p.answer];
            ctx.later(900, () => {
              right.classList.add('open', 'win', 'reveal');
              right.querySelector('.door-behind').innerHTML = '<svg><use href="#i-gift"/></svg>';
            });
            ctx.later(2200, () => ctx.finish(false, 'ของขวัญอยู่หลังประตู ' + (p.answer + 1) + ' — ' + p.why));
          }
        });
      }
      openBtn.addEventListener('click', open);

      ctx.every(1000, () => {
        if (busy) return;
        left--;
        ctx.set('time', left, left <= 10);
        if (left <= 5 && left > 0) ctx.sfx('tick');
        if (left <= 0) { busy = true; ctx.finish(false, 'หมดเวลา! ประตูถูกล็อกตาย'); }
      });
      draw();
    }
  };
})();
