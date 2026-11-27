/* =========================================================
   app.js — ตัวควบคุมหลัก: เปลี่ยนหน้า, Game Center, Game Shell,
   จดหมาย, ปุ่มเสียง, Final Surprise, รายการรางวัล, รีเซ็ต
   ========================================================= */
(function () {
  'use strict';

  const HBD = (window.HBD = window.HBD || {});
  const S = HBD.Storage;
  const A = HBD.Audio;
  const FX = HBD.FX;
  const R = HBD.Rewards;

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const GAMES = (HBD.Games || []).slice().sort((a, b) => a.order - b.order);
  const gameById = (id) => GAMES.find((g) => g.id === id);
  const pad2 = (n) => String(n).padStart(2, '0');

  /* =======================================================
     PAGE ROUTER
     ======================================================= */
  const pages = {};
  $$('.page').forEach((p) => { pages[p.dataset.page] = p; });
  let current = 'welcome';

  function show(name) {
    if (!pages[name]) return;
    if (name === 'grand' && !S.allCompleted()) { FX.toast('ผ่านครบทั้ง 5 เกมก่อนนะ แล้ว Grand Prize จะปลดล็อก'); name = 'center'; }
    if (name === 'final' && !S.getGrand()) { name = S.allCompleted() ? 'grand' : 'center'; }

    const prev = current;
    if (prev === 'game') Shell.stop();
    if (prev === 'final') Final.leave();

    if (prev !== name) {
      const old = pages[prev];
      old.classList.add('is-leaving');
      old.classList.remove('is-active');
      setTimeout(() => old.classList.remove('is-leaving'), 700);
    }
    current = name;
    const page = pages[name];
    page.classList.add('is-active');
    page.scrollTop = 0;

    if (name === 'center') Center.render();
    if (name === 'grand') HBD.Wheel.enter();
    if (name === 'final') Final.enter();
  }

  /* =======================================================
     AUDIO BUTTONS
     ======================================================= */
  const btnMusic = $('#btnMusic');
  const btnSfx = $('#btnSfx');

  function syncAudioButtons() {
    const m = !!S.getSetting('music');
    const s = !!S.getSetting('sfx');
    btnMusic.setAttribute('aria-pressed', String(m));
    btnMusic.title = m ? 'ปิดเพลง' : 'เปิดเพลง';
    btnSfx.setAttribute('aria-pressed', String(s));
    btnSfx.title = s ? 'ปิดเสียงเอฟเฟกต์' : 'เปิดเสียงเอฟเฟกต์';
    $('use', btnSfx).setAttribute('href', s ? '#i-volume' : '#i-volume-off');
  }

  btnMusic.addEventListener('click', () => {
    const on = !S.getSetting('music');
    A.setMusic(on);
    syncAudioButtons();
    FX.toast(on ? 'เปิดเพลงแล้ว' : 'ปิดเพลงแล้ว', 1400);
  });
  btnSfx.addEventListener('click', () => {
    const on = !S.getSetting('sfx');
    A.setSfx(on);
    syncAudioButtons();
    if (current === 'grand') HBD.Wheel.updateSoundBtn();
    FX.toast(on ? 'เปิดเสียงเอฟเฟกต์แล้ว' : 'ปิดเสียงเอฟเฟกต์แล้ว', 1400);
  });

  // เปิด AudioContext เมื่อผู้ใช้แตะครั้งแรก (ไม่มีการเล่นเพลงอัตโนมัติ)
  const firstGesture = () => {
    A.unlock();
    window.removeEventListener('pointerdown', firstGesture);
    window.removeEventListener('keydown', firstGesture);
  };
  window.addEventListener('pointerdown', firstGesture);
  window.addEventListener('keydown', firstGesture);

  // เสียงคลิกสำหรับปุ่มทั้งหมด
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.btn, .icon-btn, .link-btn');
    if (b && !b.disabled && !b.hasAttribute('data-nosfx')) A.play('click');
  });

  /* =======================================================
     PAGE 1: WELCOME
     ======================================================= */
  const gift = $('#giftBox');
  const giftStage = $('#giftStage');
  let opening = false;

  function openGift() {
    if (opening) return;
    opening = true;
    A.unlock();
    A.startMusic();
    $('#btnOpenGift').disabled = true;
    gift.classList.add('is-shaking');
    A.play('shake');
    setTimeout(() => A.play('shake'), 260);
    setTimeout(() => {
      gift.classList.remove('is-shaking');
      gift.classList.add('is-open');
      giftStage.classList.add('is-open');
      A.play('reward');
      const r = gift.getBoundingClientRect();
      FX.confetti({ count: 180, x: (r.left + r.width / 2) / window.innerWidth, y: (r.top + r.height * 0.3) / window.innerHeight, power: 1.1 });
      FX.sparkleEl(gift, 12);
    }, 750);
    setTimeout(() => {
      show('letter');
      setTimeout(() => {
        // คืนสภาพกล่อง เผื่อกลับมาหน้าแรกอีกครั้ง
        gift.classList.remove('is-open');
        giftStage.classList.remove('is-open');
        $('#btnOpenGift').disabled = false;
        opening = false;
      }, 1000);
    }, 2100);
  }
  gift.addEventListener('click', openGift);
  $('#btnOpenGift').addEventListener('click', openGift);

  /* =======================================================
     PAGE 2: LETTER (แก้ไขได้ด้วย ?edit=1)
     ======================================================= */
  const Letter = (() => {
    const els = {
      greeting: $('[data-edit="greeting"]'),
      body: $('[data-edit="body"]'),
      sign: $('[data-edit="sign"]')
    };
    const defaults = {
      greeting: els.greeting.textContent.trim(),
      body: $$('p', els.body).map((p) => p.textContent.trim()),
      sign: els.sign.textContent.trim()
    };
    const bar = $('#letterEditBar');
    const btnEdit = $('#btnLetterEdit');
    const btnSave = $('#btnLetterSave');
    const btnReset = $('#btnLetterReset');
    let editing = false;

    function renderBody(paras) {
      els.body.innerHTML = '';
      paras.forEach((t) => {
        const p = document.createElement('p');
        p.textContent = t;
        els.body.appendChild(p);
      });
    }
    function apply(data) {
      els.greeting.textContent = data.greeting;
      renderBody(data.body);
      els.sign.textContent = data.sign;
    }
    function load() {
      const saved = S.getLetter();
      apply(saved && Array.isArray(saved.body) ? saved : defaults);
    }
    function setEditing(on) {
      editing = on;
      Object.values(els).forEach((el) => {
        if (on) el.setAttribute('contenteditable', 'true');
        else el.removeAttribute('contenteditable');
      });
      btnEdit.hidden = on;
      btnSave.hidden = !on;
      if (on) els.body.focus();
    }
    function save() {
      const body = els.body.innerText.split(/\n+/).map((s) => s.trim()).filter(Boolean);
      const data = {
        greeting: els.greeting.innerText.trim() || defaults.greeting,
        body: body.length ? body : defaults.body,
        sign: els.sign.innerText.trim() || defaults.sign
      };
      S.setLetter(data);
      apply(data);
      setEditing(false);
      FX.toast('บันทึกจดหมายแล้ว');
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get('edit') === '1' || window.location.hash === '#edit') bar.hidden = false;

    btnEdit.addEventListener('click', () => setEditing(true));
    btnSave.addEventListener('click', save);
    btnReset.addEventListener('click', () => {
      S.clearLetter();
      apply(defaults);
      setEditing(false);
      FX.toast('คืนค่าจดหมายเริ่มต้นแล้ว');
    });

    load();
    return { load, get editing() { return editing; } };
  })();

  $('#btnLetsPlay').addEventListener('click', () => show('center'));

  /* =======================================================
     PAGE 3: GAME CENTER
     ======================================================= */
  const Center = (() => {
    const grid = $('#gamesGrid');
    const banner = $('#grandBanner');

    function statusOf(g) {
      if (S.isCompleted(g.id)) return 'completed';
      if (S.isUnlocked(g.id)) return 'ready';
      return 'locked';
    }

    function render() {
      S.refresh();
      const done = S.completedCount();
      $('#progressText').textContent = done + ' / ' + GAMES.length;
      $('#progressFill').style.width = (done / GAMES.length) * 100 + '%';
      $('#rewardCount').textContent = String(S.rewardCount());

      const steps = $('#progressSteps');
      steps.innerHTML = '';
      GAMES.forEach((g, i) => {
        const s = document.createElement('span');
        s.className = 'progress-step' + (S.isCompleted(g.id) ? ' done' : '');
        s.title = g.title;
        if (S.isCompleted(g.id)) s.appendChild(FX.svgIcon('i-check'));
        else s.textContent = String(i + 1);
        steps.appendChild(s);
      });
      const gs = document.createElement('span');
      gs.className = 'progress-step grand' + (S.getGrand() ? ' done' : '');
      gs.title = 'Grand Prize';
      gs.appendChild(FX.svgIcon('i-crown'));
      steps.appendChild(gs);

      grid.innerHTML = '';
      GAMES.forEach((g, i) => grid.appendChild(card(g, i)));
      renderBanner();
    }

    function card(g, i) {
      const status = statusOf(g);
      const rec = S.getGame(g.id);
      const reward = S.getReward(g.id);
      const el = document.createElement('article');
      el.className = 'game-card is-' + status;
      el.style.setProperty('--i', i);

      const subs = (g.subIcons || []).map((ic, k) => `<svg class="art-sub s${k + 1}"><use href="#${ic}"/></svg>`).join('');
      el.innerHTML = `
        <div class="game-art" style="--art-bg:${g.artBg}">
          ${subs}
          <svg class="art-main"><use href="#${g.icon}"/></svg>
          ${status === 'locked' ? '<div class="lock-overlay"><span><svg><use href="#i-lock"/></svg></span></div>' : ''}
        </div>
        <div class="game-body">
          <div class="game-row">
            <span class="game-num">GAME ${pad2(i + 1)}</span>
            <span class="status-badge status-${status}">
              <svg><use href="#${status === 'locked' ? 'i-lock' : status === 'completed' ? 'i-check' : 'i-play'}"/></svg>
              ${status === 'locked' ? 'Locked' : status === 'completed' ? 'Completed' : 'Ready'}
            </span>
          </div>
          <h3 class="game-name"></h3>
          <p class="game-desc"></p>
          <div class="game-meta"></div>
          <div class="game-reward"></div>
          <div class="game-actions"></div>
        </div>`;
      $('.game-name', el).textContent = g.title;
      $('.game-desc', el).textContent = g.desc;

      const meta = $('.game-meta', el);
      const pill = (label, value) => {
        const p = document.createElement('span');
        p.className = 'meta-pill';
        p.append(label + ' ');
        const b = document.createElement('b');
        b.textContent = value;
        p.appendChild(b);
        meta.appendChild(p);
      };
      if (status === 'locked') pill('ปลดล็อก:', 'ผ่าน GAME ' + pad2(i));
      else {
        pill('เป้าหมาย:', g.goal);
        if (rec.plays) pill('เล่นแล้ว', rec.plays + ' ครั้ง');
        if (rec.bestText) pill('Best', rec.bestText);
      }

      const rw = $('.game-reward', el);
      if (reward) {
        const chip = document.createElement('div');
        chip.className = 'reward-chip';
        chip.appendChild(FX.svgIcon('i-gift'));
        const txt = document.createElement('span');
        if (reward.seen) {
          txt.append('รางวัล: ');
          const b = document.createElement('b');
          b.textContent = R.byId(reward.id).name;
          txt.appendChild(b);
          txt.append(' (รับแล้ว)');
        } else {
          txt.textContent = 'มีรางวัลรอเปิดอยู่ 1 กล่อง!';
        }
        chip.appendChild(txt);
        rw.appendChild(chip);
      }

      const actions = $('.game-actions', el);
      if (status === 'locked') {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn btn-ghost btn-sm';
        b.innerHTML = '<svg><use href="#i-lock"/></svg> Locked';
        b.addEventListener('click', () => FX.toast('ผ่าน GAME ' + pad2(i) + ' ก่อนเพื่อปลดล็อกเกมนี้นะ'));
        actions.appendChild(b);
      } else {
        if (reward && !reward.seen) {
          const ob = document.createElement('button');
          ob.type = 'button';
          ob.className = 'btn btn-gold btn-sm';
          ob.innerHTML = '<svg><use href="#i-gift"/></svg> เปิดรางวัล';
          ob.addEventListener('click', () => R.revealForGame(g.id, afterReward));
          actions.appendChild(ob);
        }
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn ' + (status === 'completed' ? 'btn-soft' : 'btn-primary') + ' btn-sm';
        b.innerHTML = status === 'completed'
          ? '<svg><use href="#i-redo"/></svg> Play Again'
          : '<svg><use href="#i-play"/></svg> Play';
        b.addEventListener('click', () => Shell.open(g.id));
        actions.appendChild(b);
      }
      return el;
    }

    function renderBanner() {
      const done = S.completedCount();
      const grand = S.getGrand();
      banner.className = 'grand-banner ' + (S.allCompleted() ? 'is-unlocked' : 'is-locked');
      banner.innerHTML = `
        <div class="gb-left">
          <div class="gb-icon"><svg><use href="#${S.allCompleted() ? 'i-crown' : 'i-lock'}"/></svg></div>
          <div><h3>Grand Prize</h3><p></p></div>
        </div>
        <div class="gb-right"></div>`;
      const p = $('p', banner);
      const right = $('.gb-right', banner);
      const btn = document.createElement('button');
      btn.type = 'button';
      if (!S.allCompleted()) {
        p.textContent = `ผ่านครบทั้ง 5 เกมเพื่อปลดล็อกวงล้อรางวัลใหญ่ (ตอนนี้ ${done}/5)`;
        btn.className = 'btn btn-ghost';
        btn.innerHTML = '<svg><use href="#i-lock"/></svg> Locked';
        btn.addEventListener('click', () => FX.toast(`เหลืออีก ${5 - done} เกมนะ สู้ ๆ!`));
      } else if (!grand) {
        p.textContent = 'ปลดล็อกแล้ว! ไปหมุนวงล้อ Lucky Wheel รับรางวัลใหญ่กันเลย';
        btn.className = 'btn btn-gold btn-lg pulse-soft';
        btn.innerHTML = '<svg><use href="#i-wheel"/></svg> SPIN THE LUCKY WHEEL';
        btn.addEventListener('click', () => show('grand'));
      } else {
        const prize = HBD.Wheel.prizes[grand.index];
        p.textContent = 'รางวัลใหญ่ของพลอย: ' + (prize ? prize.name : '') + ' — ดูเซอร์ไพรส์อีกครั้งได้เลย';
        btn.className = 'btn btn-primary';
        btn.innerHTML = '<svg><use href="#i-gift"/></svg> View Big Surprise';
        btn.addEventListener('click', () => show(grand.seen ? 'final' : 'grand'));
      }
      right.appendChild(btn);
    }

    $('#btnShowLetter').addEventListener('click', () => show('letter'));
    $('#btnMyRewards').addEventListener('click', () => RewardsList.open());

    return { render };
  })();

  function afterReward() {
    if (current === 'center') Center.render();
    if (current === 'game') Shell.refreshResultReward();
    $('#rewardCount').textContent = String(S.rewardCount());
    if (S.allCompleted() && !S.getGrand()) {
      setTimeout(() => FX.toast('ปลดล็อก Grand Prize แล้ว! ไปหมุนวงล้อกันเลย', 3200), 300);
    }
  }

  /* =======================================================
     PAGE 4: GAME SHELL (intro → play → result)
     ======================================================= */
  const Shell = (() => {
    const stage = $('#gameStage');
    const hudEl = $('#gameHud');
    const titleEl = $('#gameTitle');
    const kickerEl = $('#gameKicker');
    let game = null;
    let runId = 0;
    let running = false;
    let timers = [];
    let resultRewardBox = null;

    function clearTimers() { timers.forEach(clearTimeout); timers = []; }

    function setHud(items) {
      const keys = items.map((it) => it[0]).join('|');
      if (hudEl.dataset.keys !== keys) {
        hudEl.dataset.keys = keys;
        hudEl.innerHTML = '';
        items.forEach(([label]) => {
          const p = document.createElement('div');
          p.className = 'hud-pill';
          const s = document.createElement('small');
          s.textContent = label;
          const b = document.createElement('b');
          p.append(s, b);
          hudEl.appendChild(p);
        });
      }
      const pills = hudEl.children;
      items.forEach(([, value, warn], i) => {
        const b = pills[i].querySelector('b');
        if (b.textContent !== value) b.textContent = value;
        pills[i].classList.toggle('is-warn', !!warn);
      });
    }
    function clearHud() { hudEl.innerHTML = ''; hudEl.dataset.keys = ''; }

    function open(id) {
      const g = gameById(id);
      if (!g) return;
      if (!S.isUnlocked(id)) { FX.toast('เกมนี้ยังล็อกอยู่นะ'); return; }
      stop();
      game = g;
      const idx = GAMES.indexOf(g);
      kickerEl.textContent = 'GAME ' + pad2(idx + 1);
      titleEl.textContent = g.title;
      show('game');
      intro();
    }

    function intro() {
      stop();
      clearHud();
      const g = game;
      const done = S.isCompleted(g.id);
      const reward = S.getReward(g.id);
      stage.innerHTML = `
        <div class="panel intro-panel">
          <div class="intro-art" style="--art-bg:${g.artBg}"><svg><use href="#${g.icon}"/></svg></div>
          <h2 class="intro-title"></h2>
          <p class="intro-desc"></p>
          <div class="howto"><h4><svg><use href="#i-sparkle"/></svg> วิธีเล่น</h4><ol></ol></div>
          <div class="goal-chip"><svg><use href="#i-trophy"/></svg><span></span></div>
          <p class="note-line"></p>
          <div class="panel-actions">
            <button class="btn btn-primary btn-lg" type="button" data-act="start"><svg><use href="#i-play"/></svg> START GAME</button>
            <button class="btn btn-ghost" type="button" data-act="back"><svg><use href="#i-grid"/></svg> Game Center</button>
          </div>
        </div>`;
      $('.intro-title', stage).textContent = g.title;
      $('.intro-desc', stage).textContent = g.desc;
      const ol = $('ol', stage);
      g.howTo.forEach((t) => { const li = document.createElement('li'); li.textContent = t; ol.appendChild(li); });
      $('.goal-chip span', stage).textContent = 'เป้าหมาย: ' + g.goal;
      const note = $('.note-line', stage);
      if (done) {
        note.textContent = reward
          ? 'ผ่านด่านนี้แล้ว — เล่นซ้ำได้ แต่รางวัลจากเกมนี้รับได้เพียง 1 ครั้ง'
          : 'ผ่านด่านนี้แล้ว — เล่นซ้ำได้เพื่อทำสถิติใหม่';
      } else {
        note.textContent = 'ผ่านด่านนี้เพื่อรับสิทธิ์สุ่มรางวัล 1 ครั้ง และปลดล็อกเกมถัดไป';
      }
      $('[data-act="start"]', stage).addEventListener('click', start);
      $('[data-act="back"]', stage).addEventListener('click', () => show('center'));
      pages.game.scrollTop = 0;
    }

    function start() {
      stop();
      const g = game;
      const myRun = ++runId;
      running = true;
      stage.innerHTML = '';
      clearHud();
      const area = document.createElement('div');
      area.className = 'play-area';
      stage.appendChild(area);
      pages.game.scrollTop = 0;

      const api = {
        hud: (items) => { if (myRun === runId && running) setHud(items); },
        play: (name) => A.play(name),
        finish: (result) => { if (myRun === runId && running) finish(result); },
        countdown: (host, cb) => {
          const ov = document.createElement('div');
          ov.className = 'countdown';
          host.appendChild(ov);
          const seq = ['3', '2', '1', 'GO!'];
          seq.forEach((txt, i) => {
            timers.push(setTimeout(() => {
              if (myRun !== runId) return;
              ov.innerHTML = '';
              const s = document.createElement('span');
              s.textContent = txt;
              ov.appendChild(s);
              A.play(i === 3 ? 'go' : 'count');
            }, i * 700));
          });
          timers.push(setTimeout(() => {
            if (myRun !== runId) return;
            ov.remove();
            cb();
          }, seq.length * 700));
        }
      };
      try {
        g.start(area, api);
      } catch (err) {
        console.error(err);
        FX.toast('เกิดข้อผิดพลาด ลองใหม่อีกครั้งนะ');
      }
    }

    function stop() {
      clearTimers();
      if (game && running) {
        try { game.stop(); } catch (e) { /* ignore */ }
      }
      running = false;
    }

    function finish(result) {
      stop();
      const g = game;
      const rec = S.recordPlay(g.id, result);
      let grant = null;
      if (result.passed) {
        grant = S.grantReward(g.id, R.pick);
        A.play('success');
        FX.confetti({ count: 150, y: 0.3 });
      } else {
        A.play('fail');
      }
      renderResult(result, rec, grant);
      if (grant && grant.isNew) {
        timers.push(setTimeout(() => {
          if (current === 'game' && !R.isOpen) R.revealForGame(g.id, afterReward);
        }, 1400));
      }
    }

    function renderResult(result, rec, grant) {
      const g = game;
      const passed = result.passed;
      clearHud();
      stage.innerHTML = `
        <div class="panel result-panel ${passed ? 'is-pass' : 'is-fail'}">
          <div class="result-icon"><svg><use href="#${passed ? 'i-trophy' : 'i-heart'}"/></svg></div>
          <p class="eyebrow">${passed ? 'Stage Clear' : 'Almost There'}</p>
          <h2 class="result-title">${passed ? 'ผ่านแล้ว! เก่งมาก' : 'ยังไม่ผ่าน ลองอีกครั้งนะ'}</h2>
          <p class="result-msg"></p>
          <div class="stats"></div>
          <div class="result-extra"></div>
          <div class="result-reward-wrap"></div>
          <div class="panel-actions"></div>
        </div>`;
      $('.result-msg', stage).textContent = result.message || '';

      const stats = $('.stats', stage);
      (result.stats || []).forEach((s) => {
        const d = document.createElement('div');
        d.className = 'stat';
        const sm = document.createElement('small');
        sm.textContent = s.label;
        const b = document.createElement('b');
        b.textContent = s.value;
        d.append(sm, b);
        stats.appendChild(d);
      });
      const gr = S.getGame(g.id);
      if (passed && gr.bestText) {
        const d = document.createElement('div');
        d.className = 'stat is-best';
        const sm = document.createElement('small');
        sm.textContent = rec.newBest ? 'New Best!' : 'Best';
        const b = document.createElement('b');
        b.textContent = gr.bestText;
        d.append(sm, b);
        stats.appendChild(d);
      }
      if (result.extra) $('.result-extra', stage).appendChild(result.extra);

      resultRewardBox = $('.result-reward-wrap', stage);
      refreshResultReward();

      const actions = $('.panel-actions', stage);
      const mk = (cls, icon, text, fn) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn ' + cls;
        b.innerHTML = `<svg><use href="#${icon}"/></svg>`;
        b.append(' ' + text);
        b.addEventListener('click', fn);
        actions.appendChild(b);
        return b;
      };
      if (passed && S.allCompleted() && !S.getGrand()) {
        mk('btn-gold', 'i-crown', 'ไปที่ Grand Prize', () => show('grand'));
      }
      mk(passed ? 'btn-soft' : 'btn-primary', 'i-redo', 'เล่นใหม่', start);
      mk('btn-ghost', 'i-grid', 'กลับ Game Center', () => show('center'));
      const nextGame = GAMES[GAMES.indexOf(g) + 1];
      if (passed && nextGame && S.isUnlocked(nextGame.id)) {
        mk('btn-primary', 'i-play', 'เกมถัดไป', () => open(nextGame.id));
      }
      pages.game.scrollTop = 0;
    }

    function refreshResultReward() {
      if (!resultRewardBox || !resultRewardBox.isConnected || !game) return;
      const box = resultRewardBox;
      box.innerHTML = '';
      if (!S.isCompleted(game.id)) return;
      const reward = S.getReward(game.id);
      if (!reward) return;
      const wrap = document.createElement('div');
      wrap.className = 'result-reward';
      const p = document.createElement('p');
      if (!reward.seen) {
        p.textContent = 'คุณได้รับสิทธิ์สุ่มรางวัล 1 ครั้งจากเกมนี้!';
        wrap.appendChild(p);
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn btn-gold pulse-soft';
        b.innerHTML = '<svg><use href="#i-gift"/></svg> OPEN YOUR REWARD';
        b.addEventListener('click', () => R.revealForGame(game.id, afterReward));
        wrap.appendChild(b);
      } else {
        p.append('รางวัลจากเกมนี้: ');
        const bb = document.createElement('b');
        bb.textContent = R.byId(reward.id).name;
        p.appendChild(bb);
        wrap.appendChild(p);
        const p2 = document.createElement('p');
        p2.textContent = 'รับรางวัลแล้ว — เล่นซ้ำได้ แต่รับรางวัลจากเกมเดิมซ้ำไม่ได้';
        p2.style.fontSize = '12.5px';
        p2.style.opacity = '.8';
        wrap.appendChild(p2);
      }
      box.appendChild(wrap);
    }

    $('#btnGameBack').addEventListener('click', () => show('center'));

    return { open, stop, refreshResultReward };
  })();

  /* =======================================================
     FINAL SURPRISE
     ======================================================= */
  const Final = (() => {
    let rainTimer = 0;
    function enter() {
      S.markGrandSeen();
      FX.buildFinalHearts($('#finalHearts'));
      let sel = null;
      try { sel = JSON.parse(localStorage.getItem('hbd-ploy-22:cake') || 'null'); } catch (e) { sel = null; }
      if (!sel || !sel.cream) sel = { cream: 'strawberry', topping: 'strawberries', candle: 'number', text: 'Happy Birthday Ploy' };
      $('#finalCake').innerHTML = HBD.CakeArt.svg(sel);

      const grand = S.getGrand();
      const fp = $('#finalPrize');
      fp.innerHTML = '';
      if (grand) {
        const prize = HBD.Wheel.prizes[grand.index];
        const chip = document.createElement('span');
        chip.className = 'fp-chip';
        chip.appendChild(FX.svgIcon('i-crown'));
        chip.append('Grand Prize: ' + (prize ? prize.name : ''));
        fp.appendChild(chip);
      }

      // replay wish animation
      $$('.final-wish p').forEach((p) => { p.style.animation = 'none'; void p.offsetWidth; p.style.animation = ''; });

      A.startMusic();
      setTimeout(() => { if (current === 'final') { A.play('celebrate'); FX.cannons(); } }, 400);
      FX.rain(6000, 35);
      clearInterval(rainTimer);
      rainTimer = setInterval(() => FX.rain(6000, 18), 5000);
    }
    function leave() {
      clearInterval(rainTimer);
      rainTimer = 0;
      FX.stopRain();
    }
    $('#btnCelebrate').addEventListener('click', () => {
      A.play('celebrate');
      FX.cannons();
      FX.confetti({ count: 160, y: 0.35 });
    });
    $('#btnFinalBack').addEventListener('click', () => show('center'));
    $('#btnFinalRewards').addEventListener('click', () => RewardsList.open());
    return { enter, leave };
  })();

  /* =======================================================
     MODALS: Rewards list / Confirm
     ======================================================= */
  function bindModal(modal) {
    modal.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeModal(modal); });
    modal.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(modal); });
  }
  function openModal(modal) {
    modal.hidden = false;
    const f = modal.querySelector('[data-close].icon-btn, .btn');
    if (f) setTimeout(() => { try { f.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }, 50);
  }
  function closeModal(modal) { modal.hidden = true; }

  const RewardsList = (() => {
    const modal = $('#rewardsListModal');
    const list = $('#rewardsList');
    bindModal(modal);

    function item(cls, icon, bg, title, desc, from) {
      const row = document.createElement('div');
      row.className = 'rl-item ' + cls;
      const ic = document.createElement('div');
      ic.className = 'rl-icon';
      ic.style.setProperty('--reward-bg', bg);
      ic.appendChild(FX.svgIcon(icon));
      const tx = document.createElement('div');
      tx.className = 'rl-text';
      const f = document.createElement('span');
      f.className = 'rl-from';
      f.textContent = from;
      const h = document.createElement('h4');
      h.textContent = title;
      const p = document.createElement('p');
      p.textContent = desc;
      tx.append(f, h, p);
      row.append(ic, tx);
      return row;
    }

    function open() {
      S.refresh();
      list.innerHTML = '';
      const rewards = S.listRewards();
      const grand = S.getGrand();
      if (!rewards.length && !grand) {
        const e = document.createElement('div');
        e.className = 'rl-empty';
        e.appendChild(FX.svgIcon('i-gift'));
        e.append('ยังไม่มีรางวัล ผ่านเกมแรกเพื่อรับรางวัลชิ้นแรกกันเลย!');
        list.appendChild(e);
      }
      if (grand) {
        const prize = HBD.Wheel.prizes[grand.index];
        if (prize) list.appendChild(item('is-grand', prize.icon, 'linear-gradient(135deg,#F6DDB3,#D9A86C)', prize.name, prize.desc, 'GRAND PRIZE · LUCKY WHEEL'));
      }
      rewards.forEach((r) => {
        const g = gameById(r.gameId);
        const from = 'จาก ' + (g ? g.title : r.gameId);
        if (r.seen) {
          const rw = R.byId(r.id);
          list.appendChild(item('', rw.icon, rw.bg, rw.name, rw.desc, from));
        } else {
          list.appendChild(item('is-pending', 'i-question', 'linear-gradient(135deg,#E6D3DC,#C9A5B6)', 'กล่องรางวัลรอเปิด', 'ไปที่ Game Center แล้วกด "เปิดรางวัล" ที่การ์ดเกมนี้', from));
        }
      });
      openModal(modal);
    }
    return { open };
  })();

  const Confirm = (() => {
    const modal = $('#confirmModal');
    let onOk = null;
    bindModal(modal);
    $('#confirmOk').addEventListener('click', () => {
      closeModal(modal);
      const fn = onOk;
      onOk = null;
      if (fn) fn();
    });
    return {
      ask(title, text, fn) {
        $('#confirmTitle').textContent = title;
        $('#confirmText').textContent = text;
        onOk = fn;
        openModal(modal);
      }
    };
  })();

  $('#btnReset').addEventListener('click', () => {
    Confirm.ask(
      'รีเซ็ตความคืบหน้า?',
      'สถานะเกม รางวัลทั้งหมด และ Grand Prize จะถูกลบ (เหมาะสำหรับผู้จัดทำใช้ทดสอบก่อนส่งให้เจ้าของวันเกิด)',
      () => {
        S.resetProgress();
        try { localStorage.removeItem('hbd-ploy-22:cake'); } catch (e) { /* ignore */ }
        Center.render();
        FX.toast('รีเซ็ตเรียบร้อยแล้ว');
      }
    );
  });

  /* =======================================================
     INIT
     ======================================================= */
  S.onExternalChange(() => {
    syncAudioButtons();
    if (current === 'center') Center.render();
  });

  HBD.App = { show, syncAudioButtons, get current() { return current; } };

  FX.buildBackground();
  syncAudioButtons();
  Center.render();

  if (!S.isPersistent) {
    setTimeout(() => FX.toast('เบราว์เซอร์ไม่อนุญาตให้บันทึกข้อมูล ความคืบหน้าจะหายเมื่อปิดหน้าเว็บ', 4200), 800);
  }
})();
