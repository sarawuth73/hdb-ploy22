/* =========================================================
   GAME 1: MEMORY LOVE — เกมจับคู่การ์ด 12 ใบ (6 คู่)
   ========================================================= */
(function () {
  'use strict';

  const HBD = (window.HBD = window.HBD || {});
  HBD.Games = HBD.Games || [];

  const ICONS = [
    { id: 'i-heart',   color: '#F48FB1' },
    { id: 'i-star',    color: '#E8B04B' },
    { id: 'i-flower',  color: '#F7A6C4' },
    { id: 'i-gift',    color: '#C75B86' },
    { id: 'i-cake',    color: '#E2719A' },
    { id: 'i-balloon', color: '#B08AE0' }
  ];

  let timer = 0;
  let timeouts = [];
  let alive = false;

  function fmt(ms) {
    const s = Math.floor(ms / 1000);
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }

  HBD.Games.push({
    id: 'memory',
    order: 1,
    title: 'Memory Love',
    desc: 'เปิดการ์ดทีละ 2 ใบ แล้วจับคู่ภาพที่เหมือนกันให้ครบทุกคู่ ยิ่งเร็วยิ่งดี!',
    icon: 'i-cards',
    subIcons: ['i-heart', 'i-star', 'i-sparkle'],
    artBg: 'linear-gradient(135deg,#FFC0D9 0%,#F48FB1 100%)',
    goal: 'จับคู่การ์ดให้ครบ 6 คู่ (12 ใบ)',
    howTo: [
      'แตะ/คลิกการ์ดเพื่อเปิดดูภาพ',
      'เปิดการ์ดครั้งละ 2 ใบ ถ้าภาพเหมือนกันจะจับคู่สำเร็จ',
      'ถ้าไม่เหมือน การ์ดจะคว่ำกลับ ให้จำตำแหน่งไว้',
      'จับคู่ครบทั้ง 6 คู่ = ผ่านด่าน (ระบบจะจับเวลาไว้)'
    ],

    start(stage, api) {
      alive = true;
      const deck = HBD.FX.shuffle(ICONS.concat(ICONS)).map((ic, i) => ({ ...ic, key: ic.id, idx: i }));
      const board = document.createElement('div');
      board.className = 'memory-board';
      stage.appendChild(board);

      let first = null;
      let lock = false;
      let matches = 0;
      let moves = 0;
      const t0 = performance.now();

      const update = () => {
        api.hud([
          ['Time', fmt(performance.now() - t0)],
          ['Pairs', matches + '/6'],
          ['Moves', String(moves)]
        ]);
      };
      update();
      timer = setInterval(update, 250);

      deck.forEach((card) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mem-card';
        btn.setAttribute('aria-label', 'การ์ดคว่ำ');
        btn.innerHTML =
          '<span class="mem-inner">' +
            '<span class="mem-face mem-front"></span>' +
            '<span class="mem-face mem-back"><svg style="color:' + card.color + '"><use href="#' + card.id + '"/></svg></span>' +
          '</span>';
        btn.style.animation = 'cardIn .5s var(--ease) both';
        btn.style.animationDelay = card.idx * 40 + 'ms';
        card.el = btn;
        btn.addEventListener('click', () => onPick(card));
        board.appendChild(btn);
      });

      function onPick(card) {
        if (!alive || lock || card.matched || card === first) return;
        card.el.classList.add('is-flipped');
        card.el.setAttribute('aria-label', 'การ์ดหงาย');
        api.play('flip');
        if (!first) { first = card; return; }

        moves++;
        const a = first, b = card;
        first = null;
        if (a.key === b.key) {
          a.matched = b.matched = true;
          matches++;
          timeouts.push(setTimeout(() => {
            a.el.classList.add('is-matched');
            b.el.classList.add('is-matched');
            api.play('match');
            HBD.FX.sparkleEl(b.el, 8);
          }, 300));
          update();
          if (matches === ICONS.length) {
            const ms = performance.now() - t0;
            clearInterval(timer);
            timeouts.push(setTimeout(() => {
              api.finish({
                passed: true,
                message: 'จับคู่ได้ครบทุกใบแล้ว ความจำดีมากเลยนะพลอย!',
                stats: [
                  { label: 'เวลา', value: fmt(ms) },
                  { label: 'จำนวนครั้ง', value: String(moves) }
                ],
                best: { value: Math.round(ms / 1000), text: fmt(ms), lowerIsBetter: true }
              });
            }, 900));
          }
        } else {
          lock = true;
          update();
          timeouts.push(setTimeout(() => {
            a.el.classList.add('is-wrong');
            b.el.classList.add('is-wrong');
            api.play('wrong');
          }, 450));
          timeouts.push(setTimeout(() => {
            [a, b].forEach((x) => {
              x.el.classList.remove('is-flipped', 'is-wrong');
              x.el.setAttribute('aria-label', 'การ์ดคว่ำ');
            });
            lock = false;
          }, 950));
        }
      }
    },

    stop() {
      alive = false;
      clearInterval(timer);
      timeouts.forEach(clearTimeout);
      timeouts = [];
    }
  });
})();
