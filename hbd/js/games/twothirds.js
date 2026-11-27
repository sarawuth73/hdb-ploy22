/* ♦5 — สองในสาม (Guess 2/3 of the Average)
   เกมทฤษฎีเกมคลาสสิก: ต้องเดาว่าคนอื่นจะคิดลึกแค่ไหน */
(function () {
  'use strict';
  const HBD = (window.HBD = window.HBD || {});
  HBD.Games = HBD.Games || {};

  const ROUNDS = 5, NEED = 2, ROUND_TIME = 25;
  const ri = (a, b) => Math.round(a + Math.random() * (b - a));
  const clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));

  const BOTS = [
    { name: 'นักพนัน', tag: 'ใช้ดวง', color: '#FFB547', pick: () => ri(25, 75) },
    { name: 'นักบัญชี', tag: 'คิดหนึ่งชั้น', color: '#43B0FF', pick: (r, h) => (r === 0 ? ri(30, 36) : clamp(h.target * (0.85 + Math.random() * 0.2))) },
    { name: 'หมอ', tag: 'คิดสองชั้น', color: '#33E39A', pick: (r, h) => (r === 0 ? ri(12, 20) : clamp(h.target * (0.55 + Math.random() * 0.2))) },
    { name: 'เด็กฝึกงาน', tag: 'ตามกระแส', color: '#B59CFF', pick: (r, h) => (r === 0 ? ri(40, 60) : clamp(h.avg + ri(-8, 8))) }
  ];

  HBD.Games.twothirds = {
    id: 'twothirds', no: 2, suit: 'diamond', rank: '5',
    title: 'TWO THIRDS', th: 'สองในสาม', genre: 'ทฤษฎีเกม · อ่านใจคน',
    intro: 'ตัวเลขที่ชนะ ไม่ใช่ตัวเลขที่ถูก... แต่คือตัวเลขที่อ่านใจคนอื่นได้ขาด',
    rules: [
      'ผู้เล่น 5 คน (เธอ + อีก 4 คน) เลือกตัวเลข 0 – 100 พร้อมกัน',
      'นำตัวเลขทุกคนมาหาค่าเฉลี่ย แล้วคูณด้วย <b>2/3</b> ได้เป็น "เป้าหมาย"',
      'ใครเลือกได้ <b>ใกล้เป้าหมายที่สุด</b> ชนะรอบนั้น (เสมอ = เธอชนะ)',
      'ชนะให้ได้ ' + NEED + ' รอบ จากทั้งหมด ' + ROUNDS + ' รอบ · มีเวลาคิดรอบละ ' + ROUND_TIME + ' วินาที'
    ],

    mount(ctx) {
      let round = 0, wins = 0, value = 50, left = ROUND_TIME, busy = false;
      const hist = { target: 33, avg: 50 };

      ctx.stage.innerHTML = `
        <div class="tt-wrap">
          <div class="tt-players" id="ttPlayers"></div>
          <div class="tt-line" id="ttLine">
            <div class="tt-axis"><span>0</span><span>25</span><span>50</span><span>75</span><span>100</span></div>
            <div class="tt-marks" id="ttMarks"></div>
          </div>
          <div class="tt-result" id="ttResult">ล็อกตัวเลขของเธอก่อนหมดเวลา</div>
          <div class="tt-input" id="ttInput">
            <button class="round-btn" type="button" data-d="-1" aria-label="ลด">−</button>
            <div class="tt-value" id="ttValue">50</div>
            <button class="round-btn" type="button" data-d="1" aria-label="เพิ่ม">+</button>
            <input type="range" min="0" max="100" value="50" id="ttRange" aria-label="ตัวเลข">
            <button class="btn btn-neon" type="button" id="ttLock"><svg><use href="#i-lock"/></svg> ล็อกตัวเลข</button>
          </div>
        </div>`;
      const playersEl = ctx.$('#ttPlayers'), marks = ctx.$('#ttMarks'), result = ctx.$('#ttResult');
      const valEl = ctx.$('#ttValue'), range = ctx.$('#ttRange'), lockBtn = ctx.$('#ttLock');

      const people = [{ name: 'พลอย', tag: 'เธอ', color: '#FF5C8A', me: true }].concat(BOTS);
      playersEl.innerHTML = people.map((p, i) => `
        <div class="tt-p${p.me ? ' me' : ''}" data-i="${i}" style="--pc:${p.color}">
          <div class="tt-av">${p.name.charAt(0)}</div>
          <div class="tt-name">${p.name}</div>
          <div class="tt-tag">${p.tag}</div>
          <div class="tt-pick">?</div>
        </div>`).join('');

      ctx.hud([
        { k: 'round', label: 'รอบ', v: '1/' + ROUNDS },
        { k: 'wins', label: 'ชนะ', v: '0/' + NEED },
        { k: 'time', label: 'เวลา', v: ROUND_TIME }
      ]);

      function setValue(v) { value = clamp(v); valEl.textContent = value; range.value = value; }
      range.addEventListener('input', () => setValue(+range.value));
      ctx.stage.querySelectorAll('.round-btn').forEach((b) => b.addEventListener('click', () => { setValue(value + +b.dataset.d); ctx.sfx('tick'); }));

      function startRound() {
        busy = false;
        left = ROUND_TIME;
        ctx.set('round', (round + 1) + '/' + ROUNDS);
        ctx.set('time', left);
        marks.innerHTML = '';
        playersEl.querySelectorAll('.tt-p').forEach((p) => { p.classList.remove('win'); p.querySelector('.tt-pick').textContent = '?'; });
        result.innerHTML = round === 0
          ? 'ล็อกตัวเลขของเธอก่อนหมดเวลา'
          : `รอบ ${round + 1} — ทุกคนเห็นผลรอบที่แล้ว... พวกเขาจะคิดยังไงต่อ?`;
        lockBtn.disabled = false;
        ctx.$('#ttInput').classList.remove('off');
      }

      function mark(v, color, label, cls) {
        const m = document.createElement('div');
        m.className = 'tt-mark ' + (cls || '');
        m.style.left = v + '%';
        m.style.setProperty('--pc', color);
        m.innerHTML = `<span>${label}</span>`;
        marks.appendChild(m);
      }

      function lock() {
        if (busy) return;
        busy = true;
        lockBtn.disabled = true;
        ctx.$('#ttInput').classList.add('off');
        ctx.sfx('click');
        const picks = [value].concat(BOTS.map((b) => b.pick(round, hist)));
        const avg = picks.reduce((a, b) => a + b, 0) / picks.length;
        const target = Math.round(avg * (2 / 3) * 100) / 100;
        const dist = picks.map((p) => Math.abs(p - target));
        const best = Math.min(...dist);
        const winners = dist.map((d, i) => (d === best ? i : -1)).filter((i) => i >= 0);
        const iWin = winners.includes(0);

        const cards = playersEl.querySelectorAll('.tt-p');
        picks.forEach((p, i) => ctx.later(250 + i * 380, () => {
          cards[i].querySelector('.tt-pick').textContent = p;
          ctx.sfx('flip');
          mark(p, people[i].color, people[i].name.charAt(0));
        }));
        ctx.later(250 + picks.length * 380 + 400, () => {
          mark(target, '#fff', '★', 'target');
          ctx.sfx('beat');
          (iWin ? [0] : winners).forEach((i) => cards[i].classList.add('win'));
          hist.avg = avg; hist.target = target;
          if (iWin) { wins++; ctx.sfx('right'); }
          else ctx.sfx('wrong');
          ctx.set('wins', wins + '/' + NEED);
          result.innerHTML = `ค่าเฉลี่ย <b>${avg.toFixed(1)}</b> × 2/3 = เป้าหมาย <b class="hl">${target.toFixed(1)}</b> — ` +
            (iWin ? '<b class="ok">เธอชนะรอบนี้!</b>' : `<b class="bad">${people[winners[0]].name} ชนะ</b>`);
          round++;
          ctx.later(2600, () => {
            if (wins >= NEED) return ctx.finish(true, `ชนะ ${wins} จาก ${round} รอบ — อ่านใจคนอื่นขาดจริง ๆ`);
            if (round >= ROUNDS || wins + (ROUNDS - round) < NEED) return ctx.finish(false, `ชนะ ${wins} รอบ (ต้องการ ${NEED}) · เคล็ดลับ: คนส่วนใหญ่คิดแค่ชั้นเดียว`);
            startRound();
          });
        });
      }
      lockBtn.addEventListener('click', lock);

      ctx.every(1000, () => {
        if (busy) return;
        left--;
        ctx.set('time', left, left <= 5);
        if (left <= 5 && left > 0) ctx.sfx('tick');
        if (left <= 0) { ctx.toast('หมดเวลา! ล็อกตัวเลขปัจจุบันให้อัตโนมัติ'); lock(); }
      });
      startRound();
    }
  };
})();
