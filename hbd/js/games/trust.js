/* ♥9 — เชื่อใจ หรือ หักหลัง (Trust Dilemma)
   เล่นกับ "คู่หู" 7 รอบ — รอดได้ก็ต่อเมื่อทั้งสองฝ่ายรอดไปด้วยกัน */
(function () {
  'use strict';
  const HBD = (window.HBD = window.HBD || {});
  HBD.Games = HBD.Games || {};

  const ROUNDS = 7, GOAL = 36, TIME = 20;
  // [ฉันได้, คู่หูได้]
  const PAY = { TT: [3, 3], TB: [0, 5], BT: [5, 0], BB: [1, 1] };
  const pick = (a) => a[(Math.random() * a.length) | 0];

  HBD.Games.trust = {
    id: 'trust', no: 4, suit: 'heart', rank: '9',
    title: 'TRUST OR BETRAY', th: 'เชื่อใจ หรือ หักหลัง', genre: 'จิตวิทยา · ความไว้ใจ',
    intro: 'ในเกมที่ทุกคนเอาตัวรอด... ความเชื่อใจคืออาวุธ หรือจุดอ่อน?',
    rules: [
      'เล่นกับ <b>"เงา"</b> คู่หูปริศนา ทั้งหมด ' + ROUNDS + ' รอบ ทั้งสองเลือกพร้อมกันว่าจะ <b>เชื่อใจ</b> หรือ <b>หักหลัง</b>',
      'เชื่อใจทั้งคู่ = ได้คนละ 3 · หักหลังทั้งคู่ = ได้คนละ 1',
      'ถ้าฝ่ายหนึ่งหักหลังอีกฝ่ายที่เชื่อใจ = คนหักหลังได้ 5 · คนถูกหักหลังได้ 0',
      'ผ่านเมื่อ <b>คะแนนรวมของทั้งสองคน ≥ ' + GOAL + '</b> (เต็ม ' + ROUNDS * 6 + ')'
    ],

    mount(ctx) {
      let round = 0, me = 0, them = 0, last = null, busy = false, left = TIME;
      const testRound = 2 + ((Math.random() * 3) | 0); // รอบที่ 3–5 เงาจะลองใจ
      const history = [];

      ctx.stage.innerHTML = `
        <div class="tr-wrap">
          <div class="tr-arena">
            <div class="tr-side me">
              <div class="tr-av"><svg><use href="#i-heart"/></svg></div>
              <div class="tr-name">พลอย</div>
              <div class="tr-score" id="trMe">0</div>
              <div class="tr-card" id="trMyCard"><span class="tr-back"></span><span class="tr-face"></span></div>
            </div>
            <div class="tr-vs">VS</div>
            <div class="tr-side them">
              <div class="tr-av shadow"><svg><use href="#i-spade"/></svg></div>
              <div class="tr-name">เงา</div>
              <div class="tr-score" id="trThem">0</div>
              <div class="tr-card" id="trTheirCard"><span class="tr-back"></span><span class="tr-face"></span></div>
            </div>
          </div>
          <div class="tr-bubble" id="trBubble"></div>
          <div class="tr-total">คะแนนรวมสองคน <b id="trTotal">0</b> / เป้าหมาย ${GOAL}</div>
          <div class="tr-history" id="trHist">${'<span></span>'.repeat(ROUNDS)}</div>
          <div class="tr-choices" id="trChoices">
            <button class="btn btn-trust" type="button" data-c="T"><svg><use href="#i-heart"/></svg> เชื่อใจ</button>
            <button class="btn btn-betray" type="button" data-c="B"><svg><use href="#i-dagger"/></svg> หักหลัง</button>
          </div>
        </div>`;
      const bubble = ctx.$('#trBubble'), choices = ctx.$('#trChoices');
      const myCard = ctx.$('#trMyCard'), theirCard = ctx.$('#trTheirCard');
      ctx.hud([{ k: 'round', label: 'รอบ', v: '1/' + ROUNDS }, { k: 'time', label: 'เวลา', v: TIME }]);

      function say(t) {
        bubble.textContent = t;
        bubble.classList.remove('in'); void bubble.offsetWidth; bubble.classList.add('in');
      }
      function line() {
        if (round === 0) return 'สวัสดี... เราจะเชื่อใจกันได้ไหมนะ?';
        if (round === testRound) return 'รอบนี้ฉันเชื่อใจเธอแน่นอน สัญญา';
        if (last && last.me === 'B') return pick(['ทำไมทำแบบนี้...', 'ฉันยังเชื่อเธอได้อยู่ไหม?', 'ครั้งนี้ฉันขอคิดดูก่อนนะ']);
        if (last && last.them === 'B') return 'ขอโทษนะ... ฉันแค่อยากรู้ว่าเธอจะให้อภัยฉันไหม';
        return pick(['ไปด้วยกันนะ', 'เรารอดด้วยกันได้', 'ฉันจะเชื่อใจเธอเหมือนเดิม', 'อย่าทิ้งกันนะ']);
      }
      function shadowMove() {
        if (round === testRound) return 'B';
        if (!last) return 'T';
        return last.me; // ทำตามที่เธอทำรอบที่แล้ว
      }
      function startRound() {
        busy = false; left = TIME;
        ctx.set('round', (round + 1) + '/' + ROUNDS);
        ctx.set('time', left);
        [myCard, theirCard].forEach((c) => { c.className = 'tr-card'; c.querySelector('.tr-face').innerHTML = ''; });
        choices.classList.remove('off');
        say(line());
      }
      function face(c) {
        return c === 'T'
          ? '<svg><use href="#i-heart"/></svg><b>เชื่อใจ</b>'
          : '<svg><use href="#i-dagger"/></svg><b>หักหลัง</b>';
      }
      function choose(c) {
        if (busy) return;
        busy = true;
        choices.classList.add('off');
        ctx.sfx('click');
        const t = shadowMove();
        myCard.querySelector('.tr-face').innerHTML = face(c);
        theirCard.querySelector('.tr-face').innerHTML = face(t);
        myCard.classList.add('placed');
        ctx.later(300, () => theirCard.classList.add('placed'));
        say('...');
        ctx.later(900, () => ctx.sfx('beat'));
        ctx.later(1600, () => {
          myCard.classList.add('flip', c); theirCard.classList.add('flip', t);
          ctx.sfx('flip');
          const [a, b] = PAY[c + t];
          me += a; them += b;
          ctx.$('#trMe').textContent = me;
          ctx.$('#trThem').textContent = them;
          ctx.$('#trTotal').textContent = me + them;
          const dot = ctx.stage.querySelectorAll('#trHist span')[round];
          dot.className = c + t;
          history.push(c + t);
          if (c + t === 'TT') { ctx.sfx('right'); say(pick(['ขอบคุณที่เชื่อใจกันนะ', 'เห็นไหม เราทำได้', 'แบบนี้แหละที่ฉันหวังไว้'])); }
          else if (t === 'B' && c === 'T') { ctx.sfx('wrong'); say('...ขอโทษนะ'); }
          else if (c === 'B' && t === 'T') { ctx.sfx('wrong'); say('เธอ... หักหลังฉัน?'); }
          else { ctx.sfx('wrong'); say('ไม่มีใครได้อะไรเลย...'); }
          last = { me: c, them: t };
          round++;
          ctx.later(2100, () => {
            if (round >= ROUNDS) {
              const total = me + them;
              if (total >= GOAL) ctx.finish(true, `คะแนนรวม ${total}/${ROUNDS * 6} · ความเชื่อใจพาเราทั้งคู่รอด`);
              else ctx.finish(false, `คะแนนรวม ${total} (ต้องการ ${GOAL}) · บางครั้งการให้อภัยคือทางรอดเดียว`);
              return;
            }
            const maxLeft = (ROUNDS - round) * 6;
            if (me + them + maxLeft < GOAL) return ctx.finish(false, 'คะแนนรวมไม่มีทางถึงเป้าแล้ว · บางครั้งการให้อภัยคือทางรอดเดียว');
            startRound();
          });
        });
      }
      choices.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => choose(b.dataset.c)));

      ctx.every(1000, () => {
        if (busy) return;
        left--;
        ctx.set('time', left, left <= 5);
        if (left <= 5 && left > 0) ctx.sfx('tick');
        if (left <= 0) { ctx.toast('หมดเวลา! ไม่เลือก = หักหลังโดยอัตโนมัติ'); choose('B'); }
      });
      startRound();
    }
  };
})();
