(() => {
  'use strict';

  const ns = (globalThis.MaccabiRu = globalThis.MaccabiRu || {});
  ns.content = ns.content || {};

  const { STORAGE_KEYS, SESSION_DURATION_MS } = ns.constants;
  const { storageGet, storageSet, storageRemove, onStorageChanged } = ns.api;

  const TIMER_ID = 'mac-ru-session-timer';
  const SESSION_EXPIRY_GRACE_MS = 2 * 60 * 1000;

  function formatRemaining(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function isAuthenticatedPortalPath() {
    const path = (window.location?.pathname || '').toLowerCase();
    return path.startsWith('/sonline/') || path.startsWith('/online/');
  }

  function initSessionTimer({ isLoginHost = false } = {}) {
    let badgeEl = null;
    let intervalId = null;
    let sessionStart = null;
    let active = false;
    let lastRenderedText = '';
    let lastRenderedLevel = '';

    // On login host, clear any previous session timestamp so post-login starts fresh at 60:00
    if (isLoginHost) {
      void storageRemove(STORAGE_KEYS.SESSION_START);
      return Object.freeze({
        start: () => {},
        stop: () => {},
        isLikelyExpired: () => false
      });
    }

    if (!isAuthenticatedPortalPath()) {
      return Object.freeze({
        start: () => {},
        stop: () => {},
        isLikelyExpired: () => false
      });
    }

    function clearTimerInterval() {
      if (intervalId) {
        window.clearInterval(intervalId);
        intervalId = null;
      }
    }

    function ensureTimerInterval() {
      if (!active || document.hidden || intervalId) return;
      if (typeof sessionStart === 'number' && sessionStart + SESSION_DURATION_MS <= Date.now()) {
        return;
      }
      intervalId = window.setInterval(render, 1000);
    }

    function render() {
      if (!badgeEl || typeof sessionStart !== 'number') return;
      const remainingMs = sessionStart + SESSION_DURATION_MS - Date.now();

      let nextText;
      let nextLevel = '';

      if (remainingMs <= 0) {
        nextText = 'Сессия: истекла';
        nextLevel = 'danger';
        clearTimerInterval();
      } else {
        nextText = `Сессия: ~${formatRemaining(remainingMs)}`;
        if (remainingMs <= 3 * 60 * 1000) {
          nextLevel = 'danger';
        } else if (remainingMs <= 10 * 60 * 1000) {
          nextLevel = 'warning';
        }
      }

      if (nextText !== lastRenderedText) {
        badgeEl.textContent = nextText;
        lastRenderedText = nextText;
      }

      if (nextLevel !== lastRenderedLevel) {
        badgeEl.classList.toggle('is-warning', nextLevel === 'warning');
        badgeEl.classList.toggle('is-danger', nextLevel === 'danger');
        lastRenderedLevel = nextLevel;
      }
    }

    function handleVisibilityChange() {
      if (!active) return;
      if (document.hidden) {
        clearTimerInterval();
      } else {
        render();
        ensureTimerInterval();
      }
    }

    function ensureBadge() {
      if (!document.body) return null;
      let el = document.getElementById(TIMER_ID);
      if (!el) {
        const hint =
          'Ориентировочное время 60-минутной сессии Maccabi. Нажмите, чтобы сбросить таймер.';
        el = document.createElement('button');
        el.id = TIMER_ID;
        el.type = 'button';
        el.setAttribute('translate', 'no');
        el.setAttribute('aria-description', hint);
        el.title = hint;
        el.addEventListener('click', () => {
          sessionStart = Date.now();
          void storageSet({ [STORAGE_KEYS.SESSION_START]: sessionStart });
          render();
          ensureTimerInterval();
        });
        document.body.appendChild(el);
      }
      badgeEl = el;
      return el;
    }

    async function loadOrInitSessionStart() {
      try {
        const stored = await storageGet({ [STORAGE_KEYS.SESSION_START]: null });
        const saved = stored[STORAGE_KEYS.SESSION_START];
        const now = Date.now();
        if (
          typeof saved === 'number' &&
          Number.isFinite(saved) &&
          saved <= now &&
          now - saved < SESSION_DURATION_MS + 5 * 60 * 1000
        ) {
          sessionStart = saved;
          return;
        }
        sessionStart = now;
        await storageSet({ [STORAGE_KEYS.SESSION_START]: sessionStart });
      } catch (_err) {
        sessionStart = Date.now();
      }
    }

    onStorageChanged((changes, areaName) => {
      if (areaName !== 'local' || !changes[STORAGE_KEYS.SESSION_START]) return;
      const nextVal = changes[STORAGE_KEYS.SESSION_START].newValue;
      if (typeof nextVal === 'number' && Number.isFinite(nextVal)) {
        sessionStart = nextVal;
        if (active) {
          render();
          ensureTimerInterval();
        }
      }
    });

    async function start() {
      if (active) return;
      active = true;
      await loadOrInitSessionStart();
      if (!active) return;
      ensureBadge();
      lastRenderedText = '';
      lastRenderedLevel = '';
      render();
      document.addEventListener('visibilitychange', handleVisibilityChange);
      ensureTimerInterval();
    }

    function stop() {
      active = false;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      clearTimerInterval();
      lastRenderedText = '';
      lastRenderedLevel = '';
      if (badgeEl) {
        badgeEl.remove();
        badgeEl = null;
      }
    }

    function isLikelyExpired() {
      return (
        typeof sessionStart === 'number' &&
        Date.now() - sessionStart >= SESSION_DURATION_MS - SESSION_EXPIRY_GRACE_MS
      );
    }

    return Object.freeze({ start, stop, isLikelyExpired });
  }

  ns.content.initSessionTimer = initSessionTimer;
})();
