/* 舞师工作台 MVP — 状态持久化与发布订阅 */
window.DanceMVP = window.DanceMVP || {};

(function (ns) {
  const STORAGE_KEY = "dance_teacher_workflow_mvp_v1";
  const listeners = new Set();

  function cloneSeed() {
    return JSON.parse(JSON.stringify(ns.SEED_DATA));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneSeed();
      const parsed = JSON.parse(raw);
      return Object.assign(cloneSeed(), parsed);
    } catch (e) {
      return cloneSeed();
    }
  }

  let state = loadState();

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Ignore quota errors on private browsing
    }
  }

  function notify() {
    persist();
    listeners.forEach((fn) => fn(state));
  }

  ns.store = {
    getState() {
      return state;
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    update(mutator) {
      mutator(state);
      notify();
    },
    reset() {
      state = cloneSeed();
      notify();
    }
  };
})(window.DanceMVP);
