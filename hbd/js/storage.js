/* =========================================================
   storage.js — บันทึกความคืบหน้าด้วย LocalStorage
   - ผ่านเกมแล้วจำไว้ (Refresh ไม่หาย)
   - ผลการหมุนวงล้อบันทึก "ก่อน" วงล้อเริ่มหมุน → หมุนซ้ำ/สุ่มใหม่ไม่ได้
   ========================================================= */
(function () {
  'use strict';

  const HBD = (window.HBD = window.HBD || {});
  const KEY = 'hbd-ploy-22:v2';
  const GAME_ORDER = ['stroop', 'twothirds', 'doors', 'trust', 'code'];

  function defaults() {
    return {
      version: 2,
      games: {},            // { [id]: { cleared, clearedAt, plays } }
      spins: [],            // [prizeId, prizeId]
      settings: { music: true, sfx: true }
    };
  }

  let memoryCopy = null;
  const clone = (o) => JSON.parse(JSON.stringify(o));

  function read() {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (!raw) return memoryCopy ? clone(memoryCopy) : defaults();
      const d = JSON.parse(raw);
      const base = defaults();
      return {
        ...base, ...d,
        games: d.games || {},
        spins: Array.isArray(d.spins) ? d.spins : [],
        settings: { ...base.settings, ...(d.settings || {}) }
      };
    } catch (e) {
      return memoryCopy ? clone(memoryCopy) : defaults();
    }
  }

  let state = read();
  function write() {
    memoryCopy = clone(state);
    try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode */ }
  }
  function refresh() { state = read(); return state; }

  const Storage = {
    KEY, GAME_ORDER, refresh,

    getSetting(n) { return state.settings[n]; },
    setSetting(n, v) { refresh(); state.settings[n] = v; write(); },

    isCleared(id) { return !!(state.games[id] && state.games[id].cleared); },
    isUnlocked(id) {
      const i = GAME_ORDER.indexOf(id);
      return i <= 0 || Storage.isCleared(GAME_ORDER[i - 1]);
    },
    clearedCount() { return GAME_ORDER.filter(Storage.isCleared).length; },
    allCleared() { return Storage.clearedCount() === GAME_ORDER.length; },
    nextGame() { return GAME_ORDER.find((id) => !Storage.isCleared(id)) || null; },

    /** บันทึกผล 1 รอบ → คืน true ถ้าเพิ่งผ่านครั้งแรก */
    recordPlay(id, passed) {
      refresh();
      const g = state.games[id] || (state.games[id] = { cleared: false, plays: 0 });
      g.plays = (g.plays || 0) + 1;
      let first = false;
      if (passed && !g.cleared) { g.cleared = true; g.clearedAt = Date.now(); first = true; }
      write();
      return first;
    },

    getSpins() { return state.spins.slice(); },
    /** บันทึกผลการหมุนครั้งถัดไป (ถ้าหมุนครบแล้วคืน null) */
    addSpin(prizeId, max) {
      refresh();
      if (state.spins.length >= max) return null;
      state.spins.push(prizeId);
      write();
      return state.spins.length;
    },

    resetProgress() {
      state = { ...defaults(), settings: state.settings };
      write();
    }
  };

  HBD.Storage = Storage;
})();
