/* K♥ — รหัสลับ (Code Breaker)
   ถอดรหัสสัญลักษณ์ 4 ตัวจากคำใบ้ ● ○ ภายในจำนวนครั้งที่จำกัด */
(function () {
  'use strict';
  const HBD = (window.HBD = window.HBD || {});
  HBD.Games = HBD.Games || {};

  const LEN = 4, TRIES = 8, TIME = 240, HINTS = 2;
  const SYMS = [
    { id: 'i-spade', c: '#E8E6F0' },
    { id: 'i-heart', c: '#FF4D6A' },
    { id: 'i-diamond', c: '#FFB547' },
    { id: 'i-club', c: '#33E39A' },
    { id: 'i-star', c: '#B59CFF' }
  ];
  const sym = (i) => `<svg style="color:${SYMS[i].c}"><use href="#${SYMS[i].id}"/></svg>`;

  HBD.Games.code = {
    id: 'code', no: 5, suit: 'heart', rank: 'K',
    title: 'THE LAST CODE', th: 'รหัสสุดท้าย', genre: 'อนุมาน · ด่านสุดท้าย',
    intro: 'ด่านสุดท้ายก่อนถึงของขวัญ... รหัสนี้ถูกล็อกไว้รอเธอคนเดียว',
    rules: [
      'รหัสลับคือสัญลักษณ์ ' + LEN + ' ตัว จาก 5 แบบ (♠ ♥ ♦ ♣ ★) <b>ไม่ซ้ำกัน</b>',
      'กดสัญลักษณ์เพื่อเติมช่อง แล้วกด <b>ส่งรหัส</b> · แตะช่องที่เติมแล้วเพื่อลบ',
      'คำใบ้: <b class="ok">●</b> = ถูกตัวและถูกตำแหน่ง · <b>○</b> = มีตัวนี้แต่ผิดตำแหน่ง',
      'ติดตรงไหน กด <b>ขอคำใบ้</b> ได้ ' + HINTS + ' ครั้ง — ระบบจะเปิดสัญลักษณ์ที่ถูกต้องให้ 1 ตำแหน่ง',
      'ถอดรหัสให้ได้ภายใน ' + TRIES + ' ครั้ง และ ' + (TIME / 60) + ' นาที'
    ],

    mount(ctx) {
      const secret = HBD.FX.shuffle([0, 1, 2, 3, 4]).slice(0, LEN);
      let row = 0, guess = [], left = TIME, done = false;

      ctx.stage.innerHTML = `
        <div class="cd-wrap">
          <div class="cd-secret" id="cdSecret">${'<span class="cd-slot hidden"><svg><use href="#i-lock"/></svg></span>'.repeat(LEN)}</div>
          <div class="cd-board" id="cdBoard">
            ${Array.from({ length: TRIES }, (_, r) => `
              <div class="cd-row" data-r="${r}">
                <span class="cd-n">${r + 1}</span>
                <div class="cd-slots">${'<button type="button" class="cd-slot"></button>'.repeat(LEN)}</div>
                <div class="cd-pegs">${'<i></i>'.repeat(LEN)}</div>
              </div>`).join('')}
          </div>
          <div class="cd-pad" id="cdPad">
            ${SYMS.map((s, i) => `<button type="button" class="cd-key" data-s="${i}" aria-label="symbol ${i + 1}">${sym(i)}</button>`).join('')}
          </div>
          <p class="cd-feedback" id="cdFeedback">เลือกสัญลักษณ์ 4 ตัวแล้วกดส่งรหัส</p>
          <div class="cd-actions">
            <button class="btn btn-ghost btn-sm" type="button" id="cdHint"><svg><use href="#i-sparkle"/></svg> ขอคำใบ้ (${HINTS})</button>
            <button class="btn btn-ghost btn-sm" type="button" id="cdDel"><svg><use href="#i-back"/></svg> ลบ</button>
            <button class="btn btn-neon" type="button" id="cdGo" disabled>ส่งรหัส</button>
          </div>
        </div>`;
      const rows = ctx.stage.querySelectorAll('.cd-row');
      const goBtn = ctx.$('#cdGo');
      ctx.hud([{ k: 'try', label: 'ครั้งที่', v: '1/' + TRIES }, { k: 'time', label: 'เวลา', v: fmt(TIME) }]);

      function fmt(s) { return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

      function drawRow() {
        rows.forEach((r, i) => r.classList.toggle('active', i === row));
        const slots = rows[row].querySelectorAll('.cd-slot');
        slots.forEach((s, i) => { s.innerHTML = guess[i] !== undefined ? sym(guess[i]) : ''; s.classList.toggle('filled', guess[i] !== undefined); });
        goBtn.disabled = guess.length !== LEN;
        ctx.stage.querySelectorAll('.cd-key').forEach((k) => { k.disabled = guess.includes(+k.dataset.s); });
      }

      function add(s) {
        if (done || guess.length >= LEN || guess.includes(s)) return;
        guess.push(s);
        ctx.sfx('soft');
        drawRow();
      }
      function del(i) {
        if (done) return;
        if (i === undefined) guess.pop(); else guess.splice(i, 1);
        ctx.sfx('tick');
        drawRow();
      }

      function submit() {
        if (done || guess.length !== LEN) return;
        let exact = 0, near = 0;
        guess.forEach((g, i) => { if (secret[i] === g) exact++; else if (secret.includes(g)) near++; });
        const pegs = rows[row].querySelectorAll('.cd-pegs i');
        const marks = Array(exact).fill('ex').concat(Array(near).fill('nr'));
        marks.forEach((m, i) => ctx.later(i * 160, () => { pegs[i].className = m; ctx.sfx('tick'); }));
        rows[row].classList.add('done');
        if (exact === LEN) {
          done = true;
          ctx.later(700, () => { reveal(); ctx.sfx('open'); });
          ctx.later(2200, () => ctx.finish(true, `ถอดรหัสได้ในครั้งที่ ${row + 1} · เหลือเวลา ${fmt(left)}`));
          return;
        }
        ctx.sfx(exact + near > 0 ? 'flip' : 'wrong');
        feedback(exact, near);
        row++;
        guess = [];
        if (row >= TRIES) {
          done = true;
          ctx.later(600, reveal);
          ctx.later(2400, () => ctx.finish(false, 'ใช้ครบ ' + TRIES + ' ครั้งแล้ว — ลองใหม่ รหัสจะเปลี่ยนทุกครั้ง'));
          return;
        }
        ctx.set('try', (row + 1) + '/' + TRIES);
        drawRow();
      }

      /* ---------- คำใบ้ ---------- */
      let hintsLeft = HINTS;
      const hinted = [];
      const hintBtn = ctx.$('#cdHint');
      const fbEl = ctx.$('#cdFeedback');

      function feedback(exact, near) {
        const miss = LEN - exact - near;
        let t = `ถูกตำแหน่ง <b class="ok">${exact}</b> · มีแต่ผิดที่ <b>${near}</b> · ไม่มีในรหัส <b class="bad">${miss}</b>`;
        if (miss === 1 && exact + near === 3) t += ' — มีสัญลักษณ์เกินมา 1 ตัว';
        else if (exact + near === LEN) t += ' — ครบทุกตัวแล้ว เหลือแค่สลับตำแหน่ง!';
        fbEl.innerHTML = t;
      }

      function hint() {
        if (done || hintsLeft <= 0) return;
        const pool = [0, 1, 2, 3].filter((i) => !hinted.includes(i));
        const pos = pool[(Math.random() * pool.length) | 0];
        hinted.push(pos);
        hintsLeft--;
        const slot = ctx.$('#cdSecret').querySelectorAll('.cd-slot')[pos];
        slot.classList.remove('hidden');
        slot.classList.add('hinted');
        slot.innerHTML = sym(secret[pos]);
        ctx.sfx('open');
        HBD.FX.sparkleEl(slot, 8);
        fbEl.innerHTML = `คำใบ้: ตำแหน่งที่ <b class="ok">${pos + 1}</b> คือสัญลักษณ์ที่เห็นด้านบน`;
        hintBtn.innerHTML = `<svg><use href="#i-sparkle"/></svg> ขอคำใบ้ (${hintsLeft})`;
        hintBtn.disabled = hintsLeft <= 0;
      }
      hintBtn.addEventListener('click', hint);

      function reveal() {
        ctx.$('#cdSecret').querySelectorAll('.cd-slot').forEach((s, i) => {
          ctx.later(i * 180, () => { s.classList.remove('hidden'); s.innerHTML = sym(secret[i]); ctx.sfx('flip'); });
        });
      }

      ctx.stage.querySelectorAll('.cd-key').forEach((k) => k.addEventListener('click', () => add(+k.dataset.s)));
      rows.forEach((r, ri) => r.querySelectorAll('.cd-slot').forEach((s, i) => s.addEventListener('click', () => {
        if (ri === row && guess[i] !== undefined) del(i);
      })));
      ctx.$('#cdDel').addEventListener('click', () => del());
      goBtn.addEventListener('click', submit);
      function onKey(e) {
        if (e.target && e.target.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;
        const n = parseInt(e.key, 10);
        if (n >= 1 && n <= 5) add(n - 1);
        else if (e.key === 'Backspace') del();
        else if (e.key === 'Enter') submit();
      }
      document.addEventListener('keydown', onKey);
      ctx.onCleanup(() => document.removeEventListener('keydown', onKey));

      drawRow();
      ctx.every(1000, () => {
        if (done) return;
        left--;
        ctx.set('time', fmt(left), left <= 30);
        if (left <= 10 && left > 0) ctx.sfx('tick');
        if (left <= 0) { done = true; reveal(); ctx.later(1800, () => ctx.finish(false, 'หมดเวลา! รหัสถูกเปลี่ยนแล้ว ลองใหม่อีกครั้ง')); }
      });
    }
  };
})();
