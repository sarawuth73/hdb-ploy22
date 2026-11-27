/* ♣3 — สีลวงตา (Stroop Effect)
   เลือกตาม "สีของตัวอักษร" หรือ "ความหมายของคำ" — กฎจะสลับกลางเกม */
(function () {
  'use strict';
  const HBD = (window.HBD = window.HBD || {});
  HBD.Games = HBD.Games || {};

  const COLORS = [
    { n: 'แดง', c: '#FF4D6A' },
    { n: 'เขียว', c: '#33E39A' },
    { n: 'ฟ้า', c: '#43B0FF' },
    { n: 'เหลือง', c: '#FFD43B' }
  ];
  const TARGET = 16, TIME = 40, MAX_WRONG = 3, SWITCH_AT = [6, 11];

  HBD.Games.stroop = {
    id: 'stroop', no: 1, suit: 'club', rank: '3',
    title: 'COLOR TRAP', th: 'สีลวงตา', genre: 'สมาธิ · ปฏิกิริยา',
    intro: 'สมองอ่านคำได้เร็วกว่ามองสี... แล้วเธอจะเชื่อตาหรือเชื่อคำ?',
    rules: [
      'จะมีคำบอกชื่อสีปรากฏขึ้น แต่ตัวอักษรถูกระบายด้วยสีอื่น',
      'ดูป้ายด้านบนว่าตอนนี้ต้องเลือกตาม <b>สีของตัวอักษร</b> หรือ <b>ความหมายของคำ</b>',
      'กฎจะ <b>สลับกลางเกม</b> โดยไม่บอกล่วงหน้า',
      'ตอบถูกให้ได้ ' + TARGET + ' ครั้งภายใน ' + TIME + ' วินาที · ผิดได้ไม่เกิน ' + (MAX_WRONG - 1) + ' ครั้ง'
    ],

    mount(ctx) {
      let score = 0, wrong = 0, left = TIME, mode = 'ink', cur = null, locked = false;
      let order = [0, 1, 2, 3];

      ctx.stage.innerHTML = `
        <div class="st-wrap">
          <div class="rule-banner" id="stRule"></div>
          <div class="st-card"><div class="st-word" id="stWord"></div></div>
          <div class="st-pad" id="stPad"></div>
          <div class="strikes" id="stStrikes">${'<span class="strike"></span>'.repeat(MAX_WRONG)}</div>
        </div>`;
      const ruleEl = ctx.$('#stRule'), wordEl = ctx.$('#stWord'), pad = ctx.$('#stPad');
      ctx.hud([{ k: 'score', label: 'ถูก', v: '0/' + TARGET }, { k: 'time', label: 'เวลา', v: TIME }]);

      function drawRule(flash) {
        ruleEl.innerHTML = mode === 'ink'
          ? 'เลือกตาม <b>สีของตัวอักษร</b>'
          : 'เลือกตาม <b>ความหมายของคำ</b>';
        ruleEl.classList.toggle('alt', mode !== 'ink');
        if (flash) { ruleEl.classList.remove('flash'); void ruleEl.offsetWidth; ruleEl.classList.add('flash'); }
      }
      function drawPad() {
        pad.innerHTML = '';
        order.forEach((ci, i) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'st-btn';
          b.innerHTML = `<span class="sw" style="background:${COLORS[ci].c}"></span><span>${COLORS[ci].n}</span><kbd>${i + 1}</kbd>`;
          b.addEventListener('click', () => answer(ci, b));
          pad.appendChild(b);
        });
      }
      function next() {
        const w = (Math.random() * 4) | 0;
        let k = w;
        if (Math.random() < 0.85) while (k === w) k = (Math.random() * 4) | 0;
        cur = { w, k };
        wordEl.textContent = COLORS[w].n;
        wordEl.style.color = COLORS[k].c;
        wordEl.classList.remove('pop'); void wordEl.offsetWidth; wordEl.classList.add('pop');
      }
      function answer(ci, btn) {
        if (locked || !cur) return;
        const ok = mode === 'ink' ? ci === cur.k : ci === cur.w;
        if (ok) {
          score++;
          ctx.sfx('right');
          btn.classList.add('ok'); setTimeout(() => btn.classList.remove('ok'), 200);
          ctx.set('score', score + '/' + TARGET);
          if (score >= TARGET) return ctx.finish(true, `ตอบถูก ${score} ครั้ง · ผิด ${wrong} ครั้ง · เหลือเวลา ${left} วินาที`);
          if (SWITCH_AT.includes(score)) {
            mode = mode === 'ink' ? 'word' : 'ink';
            order = HBD.FX.shuffle(order);
            locked = true;
            ctx.sfx('laser');
            drawRule(true);
            drawPad();
            wordEl.textContent = 'กฎเปลี่ยน!';
            wordEl.style.color = '#fff';
            ctx.later(1100, () => { locked = false; next(); });
            return;
          }
          next();
        } else {
          wrong++;
          ctx.sfx('wrong');
          ctx.shake(ctx.stage.querySelector('.st-card'));
          const s = ctx.stage.querySelectorAll('.strike')[wrong - 1];
          if (s) s.classList.add('on');
          if (wrong >= MAX_WRONG) return ctx.finish(false, 'ผิดครบ ' + MAX_WRONG + ' ครั้ง — สมองหลอกเธอสำเร็จ!');
          next();
        }
      }
      function onKey(e) {
        const n = parseInt(e.key, 10);
        if (n >= 1 && n <= 4) { const b = pad.children[n - 1]; if (b) b.click(); }
      }
      document.addEventListener('keydown', onKey);
      ctx.onCleanup(() => document.removeEventListener('keydown', onKey));

      drawRule(false); drawPad(); next();
      ctx.every(1000, () => {
        left--;
        ctx.set('time', left, left <= 10);
        if (left <= 5 && left > 0) ctx.sfx('tick');
        if (left <= 0) ctx.finish(false, 'หมดเวลา! ตอบถูก ' + score + '/' + TARGET);
      });
    }
  };
})();
