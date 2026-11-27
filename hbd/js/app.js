/* =========================================================
   app.js — ควบคุมลำดับหน้า + ระบบเกม
   greet → memories → (cinema) → hub → game → gift → final
   ========================================================= */
(function () {
  'use strict';

  const HBD = (window.HBD = window.HBD || {});
  const CFG = HBD.CONFIG;
  const S = HBD.Storage, A = HBD.Audio, FX = HBD.FX;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const SUIT_ICON = { spade: 'i-spade', heart: 'i-heart', diamond: 'i-diamond', club: 'i-club' };
  const SUIT_CHAR = { spade: '♠', heart: '♥', diamond: '♦', club: '♣' };
  const RED = (s) => s === 'heart' || s === 'diamond';
  const games = () => S.GAME_ORDER.map((id) => HBD.Games[id]).filter(Boolean);

  let current = 'greet';
  let started = false;

  /* ================= Navigation ================= */
  const TRACK = { greet: 'birthday', memories: 'birthday', hub: 'tension', game: 'tension', gift: 'birthday', final: 'birthday' };

  /** ก่อนเข้าเกม = ธีมชมพูสดใส · โซนเกมเป็นต้นไป = ธีมมืด */
  const LIGHT_PAGES = ['greet', 'memories'];
  function setTheme(name) {
    const light = LIGHT_PAGES.includes(name);
    document.body.classList.toggle('theme-light', light);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = light ? '#FFE3EE' : '#0B0910';
  }

  function show(name, opts) {
    if (name === 'gift' && !S.allCleared()) { FX.toast('ผ่านให้ครบทั้ง 5 เกมก่อนนะ'); name = 'hub'; }
    if (name === 'final' && S.getSpins().length < HBD.Wheel.MAX_SPINS) name = S.allCleared() ? 'gift' : 'hub';
    if (current === 'game' && name !== 'game') stopGame();
    if (HBD.Memories.isOpen) HBD.Memories.close();
    const from = $('#page-' + current), to = $('#page-' + name);
    if (from && from !== to) from.classList.remove('is-active');
    to.classList.add('is-active');
    document.body.dataset.page = name;
    setTheme(name);
    current = name;
    window.scrollTo(0, 0);
    A.setTrack(TRACK[name] || 'birthday');
    if (name === 'memories') HBD.Memories.enter();
    if (name === 'hub') renderHub();
    if (name === 'gift') HBD.Wheel.enter();
    if (name === 'final') renderFinal();
    if (!opts || !opts.silent) A.play('click');
  }

  /* ================= Audio buttons ================= */
  function syncAudioButtons() {
    const m = S.getSetting('music'), s = S.getSetting('sfx');
    const bm = $('#btnMusic'), bs = $('#btnSfx');
    bm.setAttribute('aria-pressed', m); bm.classList.toggle('off', !m);
    bs.setAttribute('aria-pressed', s); bs.classList.toggle('off', !s);
    bs.querySelector('use').setAttribute('href', s ? '#i-volume' : '#i-volume-off');
  }
  $('#btnMusic').addEventListener('click', () => { A.unlock(); A.setMusic(!S.getSetting('music')); syncAudioButtons(); });
  $('#btnSfx').addEventListener('click', () => { A.unlock(); A.setSfx(!S.getSetting('sfx')); syncAudioButtons(); A.play('click'); });

  /* ================= STEP 1 : Greeting ================= */
  function buildGreeting() {
    const g = CFG.greeting;
    $('#greetTo').textContent = g.to;
    $('#greetSign').textContent = g.sign;
    $('#greetBody').innerHTML = '';
    g.paragraphs.forEach((t, i) => {
      const p = document.createElement('p');
      p.textContent = t;
      p.style.setProperty('--d', (1.6 + i * 0.5) + 's');
      $('#greetBody').appendChild(p);
    });
    $('#greetName').textContent = CFG.name;
    $('#greetDate').textContent = CFG.dateText;
    $$('.js-age').forEach((e) => { e.textContent = CFG.age; });
  }

  function openSeal() {
    if (started) return;
    started = true;
    A.unlock();
    A.startMusic();
    A.play('open');
    const gate = $('#greetGate');
    gate.classList.add('opening');
    FX.sparkleEl($('#sealBtn'), 14);
    setTimeout(() => {
      gate.hidden = true;
      $('#greetCard').classList.add('is-in');
      FX.confetti({ count: 160, y: 0.3 });
      setTimeout(() => FX.cannons(), 500);
    }, 650);
  }
  $('#sealBtn').addEventListener('click', openSeal);
  $('#btnToMemories').addEventListener('click', () => show('memories'));

  /* ================= STEP 2 → 3 : Cinema intro ================= */
  /* ลำดับเหตุการณ์ (ms) — โลกสีชมพูพัง → มืด → ข้อความขู่ → ระเบิด → ชื่อเกม */
  const CINEMA_LINES = [
    [1500, 'พลอย...'],
    [2700, 'คิดว่าของขวัญจะได้มาง่าย ๆ เหรอ?'],
    [4300, 'ต่อจากนี้... ไม่มีอะไรน่ารักอีกแล้ว']
  ];
  let cinTimers = [];

  function typeLine(host, text) {
    const p = document.createElement('p');
    p.className = 'glitch';
    host.appendChild(p);
    let i = 0;
    const id = setInterval(() => {
      i++;
      p.textContent = text.slice(0, i);
      p.setAttribute('data-text', p.textContent);
      if (i % 2) A.play('type');
      if (i >= text.length) clearInterval(id);
    }, 55);
    cinTimers.push(id);
  }

  function enterGames() {
    if (S.clearedCount() > 0) { show('hub'); return; }
    const cin = $('#cinema'), msg = $('#cinMsg');
    const at = (ms, fn) => cinTimers.push(setTimeout(fn, ms));
    cinTimers.forEach((id) => { clearTimeout(id); clearInterval(id); });
    cinTimers = [];
    msg.innerHTML = '';
    cin.onclick = null;

    // 1) หน้าชมพูกระตุก/พัง + เพลงเงียบ
    A.mediaPause(true);
    A.play('glitch');
    document.body.classList.add('glitching');

    // 2) ดับมืด
    at(800, () => {
      document.body.classList.remove('glitching');
      cin.className = 'cinema';
      cin.hidden = false;
      void cin.offsetWidth;
      cin.classList.add('dark');
      setTheme('hub');
      A.setTrack('tension');
      A.play('drone');
    });
    // 3) หัวใจเต้นเร็วขึ้นเรื่อย ๆ + ข้อความขู่
    [1200, 2100, 2900, 3600, 4200, 4700, 5100, 5450, 5750].forEach((ms) => at(ms, () => A.play('beat')));
    CINEMA_LINES.forEach(([ms, text]) => at(ms, () => typeLine(msg, text)));
    at(3300, () => { A.play('glitch'); cin.classList.add('jolt'); });
    at(3700, () => cin.classList.remove('jolt'));
    // 4) ไต่ระดับ → ระเบิด
    at(5900, () => A.play('riser'));
    at(7200, () => {
      A.play('impact');
      A.play('laser');
      cin.classList.add('reveal', 'shake');
    });
    at(7800, () => cin.classList.remove('shake'));
    // 5) พร้อมเริ่ม
    at(9000, () => {
      cin.classList.add('ready');
      cin.onclick = done;
    });

    function done() {
      cin.onclick = null;
      cinTimers.forEach((id) => { clearTimeout(id); clearInterval(id); });
      cinTimers = [];
      cin.classList.add('out');
      A.play('boom');
      setTimeout(() => {
        cin.hidden = true;
        cin.className = 'cinema';
        A.mediaPause(false);
        show('hub', { silent: true });
      }, 450);
    }
  }
  $('#btnToGames').addEventListener('click', enterGames);
  $('#btnMemBack').addEventListener('click', () => show('greet'));

  /* ================= STEP 3 : Hub ================= */
  function playingCard(g, faceUp, extra) {
    const red = RED(g.suit) ? ' red' : '';
    return `
      <div class="pcard${faceUp ? ' up' : ''}${red} ${extra || ''}">
        <div class="pcard-inner">
          <div class="pcard-back"><span class="pcard-back-mark"><svg><use href="#i-crown"/></svg></span></div>
          <div class="pcard-face">
            <span class="pc-corner tl"><b>${g.rank}</b><svg><use href="#${SUIT_ICON[g.suit]}"/></svg></span>
            <svg class="pc-big"><use href="#${SUIT_ICON[g.suit]}"/></svg>
            <span class="pc-corner br"><b>${g.rank}</b><svg><use href="#${SUIT_ICON[g.suit]}"/></svg></span>
          </div>
        </div>
      </div>`;
  }

  function renderHub() {
    const list = games();
    const grid = $('#hubCards');
    grid.innerHTML = '';
    list.forEach((g) => {
      const cleared = S.isCleared(g.id), unlocked = S.isUnlocked(g.id);
      const state = cleared ? 'cleared' : unlocked ? 'ready' : 'locked';
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'hub-game ' + state;
      b.innerHTML = `
        ${playingCard(g, cleared)}
        <div class="hg-info">
          <span class="hg-no">GAME 0${g.no} · ${g.rank}${SUIT_CHAR[g.suit]}</span>
          <span class="hg-title">${g.title}</span>
          <span class="hg-th">${g.th}</span>
          <span class="hg-state">${cleared ? '<svg><use href="#i-check"/></svg> CLEAR' : unlocked ? '<svg><use href="#i-play"/></svg> พร้อมเล่น' : '<svg><use href="#i-lock"/></svg> ล็อกอยู่'}</span>
        </div>`;
      b.addEventListener('click', () => {
        if (!unlocked) { A.play('wrong'); FX.toast('ต้องผ่านเกมก่อนหน้าก่อนนะ'); return; }
        openGame(g.id);
      });
      grid.appendChild(b);
    });
    const n = S.clearedCount();
    $('#hubProgress').textContent = n + ' / ' + list.length;
    $('#hubBar').style.width = (n / list.length * 100) + '%';
    const giftBtn = $('#btnToGift');
    giftBtn.disabled = !S.allCleared();
    giftBtn.classList.toggle('pulse', S.allCleared());
    $('#hubGiftNote').textContent = S.allCleared()
      ? 'ผ่านครบทุกเกมแล้ว! ประตูของขวัญเปิดรอแล้ว'
      : 'ผ่านให้ครบ 5 เกม เพื่อปลดล็อกการสุ่มของขวัญ';
  }
  $('#btnToGift').addEventListener('click', () => show('gift'));
  $('#btnHubBack').addEventListener('click', () => show('memories'));

  /* ================= Game runner ================= */
  let run = null; // { game, timers, cleanups, finished }

  function openGame(id) {
    const g = HBD.Games[id];
    stopGame();
    show('game');
    $('#gameKicker').textContent = `GAME 0${g.no} · ${g.rank}${SUIT_CHAR[g.suit]}`;
    $('#gameTitle').textContent = g.th;
    $('#gameHud').innerHTML = '';
    const stage = $('#gameStage');
    stage.className = 'game-stage';
    stage.innerHTML = `
      <div class="g-intro">
        ${playingCard(g, true, 'big')}
        <div class="g-intro-text">
          <p class="g-genre">${g.genre}</p>
          <h3 class="g-name">${g.title}</h3>
          <p class="g-quote">“${g.intro}”</p>
          <ol class="g-rules">${g.rules.map((r) => `<li>${r}</li>`).join('')}</ol>
          <button class="btn btn-neon btn-lg" type="button" id="btnStartGame"><svg><use href="#i-play"/></svg> เข้าร่วมเกม</button>
        </div>
      </div>`;
    $('#btnStartGame').addEventListener('click', () => countdown(g));
  }

  function countdown(g) {
    const stage = $('#gameStage');
    stage.innerHTML = '<div class="g-count"><span id="gCount">3</span></div>';
    let n = 3;
    A.play('count');
    const t = setInterval(() => {
      n--;
      const el = $('#gCount');
      if (!el) { clearInterval(t); return; }
      if (n > 0) { el.textContent = n; A.play('count'); }
      else { el.textContent = 'GAME START'; el.classList.add('go'); A.play('go'); }
      el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
      if (n < 0) { clearInterval(t); startGame(g); }
    }, 750);
    run = { timers: [t], cleanups: [], finished: true };
  }

  function startGame(g) {
    stopGame();
    const stage = $('#gameStage');
    stage.innerHTML = '';
    stage.className = 'game-stage playing g-' + g.id;
    const r = (run = { game: g, timers: [], cleanups: [], finished: false });
    const hud = $('#gameHud');
    const ctx = {
      stage,
      $: (s) => stage.querySelector(s),
      hud(items) {
        hud.innerHTML = items.map((i) => `<div class="hud-item" data-k="${i.k}"><span>${i.label}</span><b>${i.v}</b></div>`).join('');
      },
      set(k, v, warn) {
        const it = hud.querySelector(`[data-k="${k}"]`);
        if (!it) return;
        it.querySelector('b').textContent = v;
        it.classList.toggle('warn', !!warn);
      },
      sfx: (n) => A.play(n),
      toast: (m) => FX.toast(m),
      shake(el) { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); },
      every(ms, fn) { const id = setInterval(() => { if (!r.finished) fn(); }, ms); r.timers.push(id); return id; },
      later(ms, fn) { const id = setTimeout(() => { if (run === r) fn(); }, ms); r.timers.push(id); return id; },
      onCleanup(fn) { r.cleanups.push(fn); },
      finish(passed, detail) {
        if (r.finished) return;
        r.finished = true;
        r.timers.forEach((id) => { clearInterval(id); clearTimeout(id); });
        r.timers = [];
        setTimeout(() => { if (run === r) showResult(g, passed, detail); }, 350);
      }
    };
    try { g.mount(ctx); } catch (e) { console.error(e); FX.toast('เกิดข้อผิดพลาด ลองใหม่อีกครั้ง'); }
  }

  function stopGame() {
    if (!run) return;
    run.finished = true;
    run.timers.forEach((id) => { clearInterval(id); clearTimeout(id); });
    run.cleanups.forEach((fn) => { try { fn(); } catch (e) { /* ignore */ } });
    run = null;
  }

  function showResult(g, passed, detail) {
    const first = S.recordPlay(g.id, passed);
    const nextId = S.nextGame();
    const ov = document.createElement('div');
    ov.className = 'g-result ' + (passed ? 'clear' : 'over');
    ov.innerHTML = `
      <div class="gr-card">
        <p class="gr-kicker">GAME 0${g.no} · ${g.rank}${SUIT_CHAR[g.suit]}</p>
        <h2 class="gr-title">${passed ? 'GAME CLEAR' : 'GAME OVER'}</h2>
        ${passed ? playingCard(g, false, 'gr-pcard') : ''}
        <p class="gr-sub">${passed ? (first ? `ได้รับไพ่ <b>${g.rank}${SUIT_CHAR[g.suit]}</b> แล้ว` : 'ผ่านอีกครั้ง! เก่งมาก') : 'ยังไม่จบ... ลองใหม่ได้ไม่จำกัด'}</p>
        <p class="gr-detail"></p>
        <div class="gr-actions"></div>
      </div>`;
    ov.querySelector('.gr-detail').textContent = detail || '';
    const actions = ov.querySelector('.gr-actions');
    const btn = (label, icon, cls, fn) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn ' + cls;
      b.innerHTML = `<svg><use href="#${icon}"/></svg> ${label}`;
      b.addEventListener('click', fn);
      actions.appendChild(b);
    };
    if (passed) {
      if (S.allCleared()) btn('ไปสุ่มของขวัญ', 'i-gift', 'btn-gold', () => show('gift'));
      else if (nextId) btn('เกมถัดไป', 'i-play', 'btn-neon', () => openGame(nextId));
      btn('เล่นอีกครั้ง', 'i-redo', 'btn-ghost', () => openGame(g.id));
      btn('กลับหน้าเกม', 'i-grid', 'btn-ghost', () => show('hub'));
    } else {
      btn('ลองใหม่', 'i-redo', 'btn-neon', () => openGame(g.id));
      btn('กลับหน้าเกม', 'i-grid', 'btn-ghost', () => show('hub'));
    }
    $('#gameStage').appendChild(ov);
    requestAnimationFrame(() => ov.classList.add('in'));
    if (passed) {
      A.play('clear');
      FX.confetti({ count: 140, y: 0.35 });
      const pc = ov.querySelector('.gr-pcard');
      setTimeout(() => { if (pc) { pc.classList.add('up'); A.play('flip'); } }, 700);
    } else {
      A.play('over');
    }
  }
  $('#btnGameBack').addEventListener('click', () => show('hub'));

  /* ================= Prize reveal (จาก wheel.js) ================= */
  function showPrize(prize, no, max, onClose) {
    const m = $('#prizeModal');
    $('#pmKicker').textContent = `รางวัลที่ ${no} จาก ${max}`;
    $('#pmIcon').innerHTML = `<svg><use href="#${prize.icon}"/></svg>`;
    $('#pmName').textContent = prize.name;
    $('#pmDesc').textContent = prize.desc || '';
    const ok = $('#pmOk');
    ok.innerHTML = no < max
      ? '<svg><use href="#i-wheel"/></svg> หมุนครั้งที่ ' + (no + 1)
      : '<svg><use href="#i-gift"/></svg> ไปรับเซอร์ไพรส์สุดท้าย';
    m.hidden = false;
    requestAnimationFrame(() => m.classList.add('in'));
    A.play('reward');
    FX.confetti({ count: 120, y: 0.4 });
    ok.onclick = () => {
      A.play('click');
      m.classList.remove('in');
      setTimeout(() => { m.hidden = true; }, 250);
      onClose && onClose();
      if (no >= max) setTimeout(() => show('final'), 300);
    };
  }

  /* ================= Final ================= */
  function renderFinal() {
    const box = $('#finalPrizes');
    box.innerHTML = '';
    HBD.Wheel.wonPrizes().forEach((p, i) => {
      const d = document.createElement('div');
      d.className = 'final-prize';
      d.style.setProperty('--d', (0.5 + i * 0.25) + 's');
      d.innerHTML = `<span class="fp-no">ของขวัญชิ้นที่ ${i + 1}</span><svg class="fp-icon"><use href="#${p.icon}"/></svg><b class="fp-name"></b><span class="fp-desc"></span>`;
      d.querySelector('.fp-name').textContent = p.name;
      d.querySelector('.fp-desc').textContent = p.desc || '';
      box.appendChild(d);
    });
    const w = $('#finalWish');
    w.innerHTML = '';
    (CFG.finalWishes || []).forEach((t, i) => {
      const p = document.createElement('p');
      p.textContent = t;
      p.style.setProperty('--d', (1.1 + i * 0.25) + 's');
      w.appendChild(p);
    });
    celebrate();
  }
  function celebrate() {
    A.play('celebrate');
    FX.cannons();
    setTimeout(() => FX.rain(4000, 70), 400);
  }
  $('#btnCelebrate').addEventListener('click', celebrate);
  $('#btnFinalMem').addEventListener('click', () => show('memories'));
  $('#btnFinalHome').addEventListener('click', () => show('greet'));

  /* ================= Reset ================= */
  $('#btnReset').addEventListener('click', () => {
    const m = $('#confirmModal');
    m.hidden = false;
    $('#confirmOk').onclick = () => {
      S.resetProgress();
      m.hidden = true;
      renderHub();
      FX.toast('รีเซ็ตความคืบหน้าแล้ว');
    };
  });
  $$('#confirmModal [data-close]').forEach((b) => b.addEventListener('click', () => { $('#confirmModal').hidden = true; }));

  /* ================= Init ================= */
  buildGreeting();
  FX.buildBackground();
  syncAudioButtons();
  document.body.dataset.page = 'greet';
  // ใช้ ?page=hub|gift|final เพื่อทดสอบได้เร็ว
  const q = new URLSearchParams(location.search).get('page');
  if (q && $('#page-' + q)) {
    $('#greetGate').hidden = true;
    $('#greetCard').classList.add('is-in');
    started = true;
    document.addEventListener('pointerdown', function first() {
      A.unlock(); A.startMusic(); document.removeEventListener('pointerdown', first);
    });
    show(q, { silent: true });
  }

  HBD.App = { show, showPrize, syncAudioButtons };
})();
