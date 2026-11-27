/* =========================================================
   storage.js — บันทึกความคืบหน้า / รางวัล ด้วย LocalStorage
   - รางวัลถูกสุ่ม "และบันทึก" ก่อนแสดง Animation เสมอ
     ดังนั้นแม้ Refresh / ปิด Browser ระหว่างเปิดรางวัล ก็สุ่มใหม่ไม่ได้
   - อ่านค่าล่าสุดจาก LocalStorage ทุกครั้งก่อนให้รางวัล
     (กันการเปิดหลายแท็บแล้วรับรางวัลซ้ำ)
   ========================================================= */
(function () {
  'use strict';

  const HBD = (window.HBD = window.HBD || {});
  const KEY = 'hbd-ploy-22:v1';
  const GAME_ORDER = ['memory', 'pop-hearts', 'cake', 'catch-stars', 'quiz'];

  function defaults() {
    return {
      version: 1,
      createdAt: Date.now(),
      games: {},        // { [gameId]: { completed, completedAt, plays, best, bestText } }
      rewards: {},      // { [gameId]: { id, at, seen } }   (1 รางวัลต่อ 1 เกม)
      grand: null,      // { index, id, at, seen }
      settings: { music: true, sfx: true },
      letter: null      // { greeting, body, sign }
    };
  }

  let available = true;
  let memoryCopy = null;

  function read() {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (!raw) return memoryCopy ? clone(memoryCopy) : defaults();
      const data = JSON.parse(raw);
      const base = defaults();
      return {
        ...base,
        ...data,
        games: data.games || {},
        rewards: data.rewards || {},
        settings: { ...base.settings, ...(data.settings || {}) }
      };
    } catch (e) {
      available = false;
      return memoryCopy ? clone(memoryCopy) : defaults();
    }
  }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  let state = read();

  function write() {
    memoryCopy = clone(state);
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      available = false;
    }
  }

  function refresh() { state = read(); return state; }

  const listeners = [];
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      refresh();
      listeners.forEach((fn) => { try { fn(); } catch (err) { /* ignore */ } });
    }
  });

  function gameRec(id) {
    if (!state.games[id]) state.games[id] = { completed: false, plays: 0, best: null, bestText: '' };
    return state.games[id];
  }

  const Storage = {
    KEY,
    GAME_ORDER,
    get isPersistent() { return available; },
    onExternalChange(fn) { listeners.push(fn); },
    refresh,

    /* ---------- settings ---------- */
    getSetting(name) { return state.settings[name]; },
    setSetting(name, value) { refresh(); state.settings[name] = value; write(); },

    /* ---------- games ---------- */
    getGame(id) {
      const g = state.games[id];
      return g ? { ...g } : { completed: false, plays: 0, best: null, bestText: '' };
    },
    isCompleted(id) { return !!(state.games[id] && state.games[id].completed); },
    isUnlocked(id) {
      const idx = GAME_ORDER.indexOf(id);
      if (idx <= 0) return true;
      return Storage.isCompleted(GAME_ORDER[idx - 1]);
    },
    completedCount() { return GAME_ORDER.filter((id) => Storage.isCompleted(id)).length; },
    allCompleted() { return Storage.completedCount() === GAME_ORDER.length; },

    /**
     * บันทึกผลการเล่น 1 รอบ
     * @param {string} id
     * @param {{passed:boolean, best?:{value:number, text:string, lowerIsBetter?:boolean}}} result
     * @returns {{firstClear:boolean, newBest:boolean}}
     */
    recordPlay(id, result) {
      refresh();
      const g = gameRec(id);
      g.plays = (g.plays || 0) + 1;
      let firstClear = false;
      let newBest = false;
      if (result.passed) {
        if (!g.completed) {
          g.completed = true;
          g.completedAt = Date.now();
          firstClear = true;
        }
        if (result.best && typeof result.best.value === 'number') {
          const better = g.best === null || g.best === undefined
            ? true
            : (result.best.lowerIsBetter ? result.best.value < g.best : result.best.value > g.best);
          if (better) {
            g.best = result.best.value;
            g.bestText = result.best.text;
            newBest = true;
          }
        }
      }
      write();
      return { firstClear, newBest };
    },

    /* ---------- rewards (1 per game, never twice) ---------- */
    getReward(gameId) { return state.rewards[gameId] ? { ...state.rewards[gameId] } : null; },
    hasReward(gameId) { return !!state.rewards[gameId]; },
    rewardCount() { return Object.keys(state.rewards).length + (state.grand ? 1 : 0); },
    receivedRewardIds() { return Object.values(state.rewards).map((r) => r.id); },

    /**
     * ให้รางวัลของเกมนี้ (ถ้ายังไม่เคยได้) — สุ่มด้วย picker แล้วบันทึกทันที
     * @returns {{reward:object, isNew:boolean} | null}
     */
    grantReward(gameId, picker) {
      refresh();
      if (!Storage.isCompleted(gameId)) return null;
      if (state.rewards[gameId]) return { reward: { ...state.rewards[gameId] }, isNew: false };
      const rewardId = picker(Storage.receivedRewardIds());
      state.rewards[gameId] = { id: rewardId, at: Date.now(), seen: false };
      write();
      return { reward: { ...state.rewards[gameId] }, isNew: true };
    },
    markRewardSeen(gameId) {
      refresh();
      if (state.rewards[gameId]) { state.rewards[gameId].seen = true; write(); }
    },
    listRewards() {
      return GAME_ORDER.filter((id) => state.rewards[id]).map((id) => ({ gameId: id, ...state.rewards[id] }));
    },

    /* ---------- grand prize (only once) ---------- */
    getGrand() { return state.grand ? { ...state.grand } : null; },
    /** บันทึกผลวงล้อ (ครั้งเดียว) — ถ้ามีอยู่แล้วจะคืนค่าเดิม */
    setGrand(index, id) {
      refresh();
      if (state.grand) return { ...state.grand, isNew: false };
      if (!Storage.allCompleted()) return null;
      state.grand = { index, id, at: Date.now(), seen: false };
      write();
      return { ...state.grand, isNew: true };
    },
    markGrandSeen() { refresh(); if (state.grand) { state.grand.seen = true; write(); } },

    /* ---------- letter ---------- */
    getLetter() { return state.letter ? { ...state.letter } : null; },
    setLetter(letter) { refresh(); state.letter = letter; write(); },
    clearLetter() { refresh(); state.letter = null; write(); },

    /* ---------- reset ---------- */
    resetProgress() {
      const keep = { settings: state.settings, letter: state.letter };
      state = { ...defaults(), ...keep };
      write();
    }
  };

  HBD.Storage = Storage;
})();
