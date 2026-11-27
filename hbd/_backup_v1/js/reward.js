/* =========================================================
   reward.js — รายการรางวัล + หน้าต่าง Random Reward
   ✏️ แก้ชื่อ/คำอธิบายรางวัลได้ที่ REWARDS ด้านล่าง
   ========================================================= */
(function () {
  'use strict';

  const HBD = (window.HBD = window.HBD || {});

  const REWARDS = [
    { id: 'mystery',  name: 'Mystery Gift',     icon: 'i-gift',     bg: 'linear-gradient(135deg,#C9A7F0,#F48FB1)', desc: 'ของขวัญปริศนา 1 ชิ้น ที่จะเฉลยในวันเกิดเท่านั้น ห้ามแอบเดานะ!' },
    { id: 'dessert',  name: 'Sweet Dessert',    icon: 'i-cupcake',  bg: 'linear-gradient(135deg,#FFC0D9,#F48FB1)', desc: 'คูปองขนมหวานจากร้านโปรด 1 ที่ จะเป็นเค้ก ไอศกรีม หรือบิงซูก็ได้' },
    { id: 'coupon',   name: 'Special Coupon',   icon: 'i-ticket',   bg: 'linear-gradient(135deg,#F6DDB3,#D9A86C)', desc: 'คูปองพิเศษ "ขออะไรก็ได้ 1 อย่าง" ใช้ได้ตลอดปีที่ 22' },
    { id: 'letter',   name: 'Love Letter',      icon: 'i-envelope', bg: 'linear-gradient(135deg,#FFD6E7,#E2719A)', desc: 'จดหมายเขียนด้วยลายมือฉบับพิเศษ ที่ตั้งใจเขียนให้พลอยคนเดียว' },
    { id: 'surprise', name: 'Surprise Gift',    icon: 'i-balloon',  bg: 'linear-gradient(135deg,#FFB8C9,#FF8FA3)', desc: 'ของขวัญเซอร์ไพรส์ที่เตรียมไว้แล้ว รอรับได้เลย!' },
    { id: 'choose',   name: 'Choose Your Gift', icon: 'i-heart',    bg: 'linear-gradient(135deg,#F48FB1,#C75B86)', desc: 'เลือกของขวัญที่อยากได้เองได้ 1 ชิ้น (ในงบที่น่ารัก ๆ นะ)' }
  ];

  const byId = (id) => REWARDS.find((r) => r.id === id) || REWARDS[0];

  /** สุ่มรางวัล โดยพยายามไม่ให้ซ้ำกับที่เคยได้ */
  function pick(receivedIds) {
    const pool = REWARDS.filter((r) => !receivedIds.includes(r.id));
    const list = pool.length ? pool : REWARDS;
    return list[Math.floor(Math.random() * list.length)].id;
  }

  /* ---------- Reveal modal ---------- */
  const modal = document.getElementById('rewardModal');
  const card = modal.querySelector('.reward-card');
  const box = document.getElementById('rewardBox');
  const icon = document.getElementById('rewardIcon');
  const roller = document.getElementById('rewardRoller');
  const title = document.getElementById('rewardTitle');
  const desc = document.getElementById('rewardDesc');
  const eyebrow = document.getElementById('rewardEyebrow');
  const okBtn = document.getElementById('btnRewardOk');
  let onClose = null;
  let timers = [];

  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

  /**
   * แสดง Animation สุ่มรางวัล (ผลลัพธ์ถูกกำหนดและบันทึกไว้ก่อนแล้ว)
   * @param {{name:string, desc:string, icon:string, bg:string}} item
   * @param {{names:string[], eyebrow?:string, grand?:boolean, button?:string, onClose?:Function, instant?:boolean}} opt
   */
  function show(item, opt) {
    const A = HBD.Audio;
    const FX = HBD.FX;
    clearTimers();
    onClose = opt.onClose || null;

    card.classList.remove('is-revealed', 'is-grand');
    if (opt.grand) card.classList.add('is-grand');
    box.className = 'reward-box';
    box.style.display = '';
    eyebrow.textContent = opt.eyebrow || 'Random Reward';
    icon.innerHTML = '';
    icon.appendChild(FX.svgIcon(item.icon));
    icon.style.setProperty('--reward-bg', item.bg);
    title.textContent = item.name;
    desc.textContent = item.desc;
    okBtn.textContent = opt.button || 'เก็บรางวัล';
    okBtn.disabled = true;
    modal.hidden = false;

    const reveal = () => {
      box.classList.remove('is-rolling');
      box.classList.add('is-open');
      card.classList.add('is-revealed');
      A.play('reward');
      FX.confetti({ count: opt.grand ? 220 : 140, y: 0.38, power: opt.grand ? 1.2 : 1 });
      later(() => { box.style.display = 'none'; }, 520);
      later(() => { okBtn.disabled = false; okBtn.focus({ preventScroll: true }); }, 500);
    };

    if (opt.instant) {
      reveal();
      return;
    }

    // Phase 1: กล่องสั่น + ชื่อรางวัลวนเร็ว ๆ แล้วค่อย ๆ ช้าลง
    box.classList.add('is-rolling');
    const names = opt.names && opt.names.length ? opt.names : [item.name];
    let i = Math.floor(Math.random() * names.length);
    let delay = 60;
    let elapsed = 0;
    const total = 2300;
    const step = () => {
      roller.textContent = names[i % names.length];
      i++;
      if (i % 3 === 0) A.play('tick');
      elapsed += delay;
      if (elapsed < total) {
        delay = Math.min(260, delay * 1.12);
        later(step, delay);
      } else {
        roller.textContent = item.name;
        later(reveal, 250);
      }
    };
    A.play('shake');
    step();
  }

  function close() {
    clearTimers();
    modal.hidden = true;
    const cb = onClose;
    onClose = null;
    if (cb) cb();
  }

  okBtn.addEventListener('click', close);

  modal.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !okBtn.disabled) close();
  });

  HBD.Rewards = {
    list: REWARDS,
    byId,
    pick,
    /** เปิดรางวัลของเกม (ต้องให้รางวัลผ่าน Storage.grantReward ก่อน) */
    revealForGame(gameId, onDone) {
      const rec = HBD.Storage.getReward(gameId);
      if (!rec) { if (onDone) onDone(); return; }
      const item = byId(rec.id);
      show(item, {
        names: REWARDS.map((r) => r.name),
        eyebrow: 'Random Reward',
        onClose: () => {
          HBD.Storage.markRewardSeen(gameId);
          if (onDone) onDone();
        }
      });
    },
    show,
    get isOpen() { return !modal.hidden; }
  };
})();
