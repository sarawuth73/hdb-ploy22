/* =========================================================
   GAME 5: BIRTHDAY QUIZ — 5 คำถาม ตอบถูก ≥ 4 ข้อจึงผ่าน
   ✏️ แก้คำถามได้ที่ QUESTIONS (answer = index ของคำตอบที่ถูกใน choices)
      ตัวเลือกจะถูกสลับตำแหน่งทุกครั้งที่เล่น
   ========================================================= */
(function () {
  'use strict';

  const HBD = (window.HBD = window.HBD || {});
  HBD.Games = HBD.Games || [];

  const QUESTIONS = [
    {
      q: 'วันเกิดของพลอยตรงกับวันที่เท่าไหร่?',
      choices: ['28 พฤศจิกายน', '18 พฤศจิกายน', '28 ธันวาคม', '22 พฤศจิกายน'],
      answer: 0,
      note: 'วันที่ 28 พฤศจิกายน วันที่โลกได้พลอยมา'
    },
    {
      q: 'ปี 2026 นี้ พลอยมีอายุครบกี่ปี?',
      choices: ['20 ปี', '21 ปี', '22 ปี', '23 ปี'],
      answer: 2,
      note: 'Happy 22nd Birthday!'
    },
    {
      q: 'ชื่อเต็มภาษาอังกฤษของพลอยคือข้อใด?',
      choices: ['Ploy Varee Lantamthong', 'Ploy Vari Lanthomthong', 'Ploy Waree Lantamtong', 'Ploy Varee Lanthamthong'],
      answer: 0,
      note: 'Ploy Varee Lantamthong — ชื่อเพราะมาก'
    },
    {
      q: 'สีหลักของเว็บไซต์วันเกิดนี้คือสีอะไร?',
      choices: ['สีฟ้าพาสเทล', 'สีชมพูพาสเทล', 'สีเขียวมิ้นต์', 'สีม่วงลาเวนเดอร์'],
      answer: 1,
      note: 'ชมพูพาสเทล น่ารักเหมือนเจ้าของวันเกิด'
    },
    {
      q: 'ในเกม Pop the Hearts ต้องเก็บหัวใจให้ได้กี่คะแนนจึงจะผ่าน?',
      choices: ['10 คะแนน', '15 คะแนน', '20 คะแนน', '22 คะแนน'],
      answer: 2,
      note: 'ต้องเก็บให้ได้ 20 คะแนนภายใน 30 วินาที'
    }
  ];
  const PASS = 4;
  const LETTERS = ['A', 'B', 'C', 'D'];

  let alive = false;
  let timeouts = [];

  HBD.Games.push({
    id: 'quiz',
    order: 5,
    title: 'Birthday Quiz',
    desc: 'ตอบคำถามเกี่ยวกับวันเกิดของพลอย 5 ข้อ ตอบถูกอย่างน้อย 4 ข้อจึงจะผ่าน',
    icon: 'i-quiz',
    subIcons: ['i-star', 'i-heart', 'i-sparkle'],
    artBg: 'linear-gradient(135deg,#D7C8F0 0%,#F48FB1 100%)',
    goal: `ตอบถูกอย่างน้อย ${PASS} จาก ${QUESTIONS.length} ข้อ`,
    howTo: [
      'คำถามจะแสดงทีละข้อ มีทั้งหมด 5 ข้อ',
      'เลือกคำตอบที่ถูกต้องจาก 4 ตัวเลือก (เลือกได้ครั้งเดียว)',
      'กด "ข้อถัดไป" เพื่อไปคำถามต่อไป',
      `ตอบถูก ${PASS} ข้อขึ้นไป = ผ่านด่าน พร้อมหน้าสรุปผล`
    ],

    start(stage, api) {
      alive = true;
      const qs = QUESTIONS.map((item) => {
        const order = HBD.FX.shuffle([0, 1, 2, 3]);
        return { q: item.q, note: item.note, choices: order.map((i) => item.choices[i]), answer: order.indexOf(item.answer) };
      });
      const answers = [];
      let idx = 0;

      const panel = document.createElement('div');
      panel.className = 'panel quiz-panel';
      stage.appendChild(panel);

      const hud = () => api.hud([
        ['Question', Math.min(idx + 1, qs.length) + '/' + qs.length],
        ['Correct', String(answers.filter((a) => a.correct).length)]
      ]);

      function renderQuestion() {
        hud();
        const item = qs[idx];
        panel.innerHTML = '';
        panel.style.animation = 'none';
        void panel.offsetWidth;
        panel.style.animation = '';

        const prog = document.createElement('div');
        prog.className = 'quiz-progress';
        qs.forEach((_, i) => {
          const d = document.createElement('span');
          d.className = 'quiz-dot' + (i === idx ? ' is-current' : '') + (answers[i] ? (answers[i].correct ? ' is-correct' : ' is-wrong') : '');
          prog.appendChild(d);
        });
        const num = document.createElement('p');
        num.className = 'quiz-qnum';
        num.textContent = 'QUESTION ' + (idx + 1);
        const q = document.createElement('h3');
        q.className = 'quiz-question';
        q.textContent = item.q;
        const list = document.createElement('div');
        list.className = 'quiz-choices';
        const fb = document.createElement('p');
        fb.className = 'quiz-feedback';
        const next = document.createElement('div');
        next.className = 'quiz-next';

        item.choices.forEach((text, i) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'quiz-choice';
          const l = document.createElement('span');
          l.className = 'quiz-letter';
          l.textContent = LETTERS[i];
          const t = document.createElement('span');
          t.textContent = text;
          b.append(l, t);
          b.addEventListener('click', () => choose(i, list, fb, next));
          list.appendChild(b);
        });

        panel.append(prog, num, q, list, fb, next);
      }

      function choose(i, list, fb, next) {
        if (!alive || answers[idx]) return;
        const item = qs[idx];
        const correct = i === item.answer;
        answers[idx] = { picked: item.choices[i], right: item.choices[item.answer], correct, q: item.q };
        const btns = list.querySelectorAll('.quiz-choice');
        btns.forEach((b, k) => {
          b.disabled = true;
          if (k === item.answer) b.classList.add('is-correct');
          if (k === i && !correct) b.classList.add('is-wrong');
        });
        fb.innerHTML = '';
        const strong = document.createElement('b');
        strong.textContent = correct ? 'ถูกต้อง! ' : 'ยังไม่ใช่นะ ';
        fb.append(strong, item.note);
        api.play(correct ? 'match' : 'wrong');
        if (correct) HBD.FX.sparkleEl(btns[i], 8);
        hud();
        const dot = panel.querySelectorAll('.quiz-dot')[idx];
        if (dot) dot.classList.add(correct ? 'is-correct' : 'is-wrong');

        const last = idx === qs.length - 1;
        const nb = document.createElement('button');
        nb.type = 'button';
        nb.className = 'btn btn-primary';
        nb.innerHTML = last ? '<svg><use href="#i-trophy"/></svg> ดูผลคะแนน' : '<svg><use href="#i-play"/></svg> ข้อถัดไป';
        nb.addEventListener('click', () => {
          if (last) summary();
          else { idx++; renderQuestion(); }
        });
        next.appendChild(nb);
        timeouts.push(setTimeout(() => { try { nb.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }, 50));
      }

      function summary() {
        const score = answers.filter((a) => a.correct).length;
        const passed = score >= PASS;
        const extra = document.createElement('div');
        extra.className = 'quiz-summary';
        answers.forEach((a, i) => {
          const row = document.createElement('div');
          row.className = 'qs-item ' + (a.correct ? 'ok' : 'no');
          const mark = document.createElement('span');
          mark.className = 'qs-mark';
          mark.appendChild(HBD.FX.svgIcon(a.correct ? 'i-check' : 'i-x'));
          const txt = document.createElement('div');
          txt.textContent = (i + 1) + '. ' + a.q;
          const small = document.createElement('small');
          small.textContent = a.correct ? 'ตอบ: ' + a.picked : 'ตอบ: ' + a.picked + ' · เฉลย: ' + a.right;
          txt.appendChild(small);
          row.append(mark, txt);
          extra.appendChild(row);
        });
        api.finish({
          passed,
          message: passed
            ? `ตอบถูก ${score} จาก ${qs.length} ข้อ รู้จักวันเกิดตัวเองดีมาก!`
            : `ตอบถูก ${score} จาก ${qs.length} ข้อ ต้องถูกอย่างน้อย ${PASS} ข้อนะ ลองใหม่อีกครั้ง!`,
          stats: [
            { label: 'คะแนน', value: score + '/' + qs.length },
            { label: 'เกณฑ์ผ่าน', value: PASS + '/' + qs.length }
          ],
          best: { value: score, text: score + '/' + qs.length, lowerIsBetter: false },
          extra
        });
      }

      renderQuestion();
    },

    stop() {
      alive = false;
      timeouts.forEach(clearTimeout);
      timeouts = [];
    }
  });
})();
