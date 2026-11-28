(() => {
  'use strict';

  const ns = globalThis.MaccabiRu;
  if (!ns?.constants || !ns?.api || !ns?.content) return;

  const { STORAGE_KEYS, MESSAGE_TYPES, HOSTS } = ns.constants;
  const { onMessage } = ns.api;
  const { createDomTranslator, initSerguideSearch, initNavSearch } = ns.content;
  // Session timer disabled (kept in src/content/session-timer.js for optional future use):
  // const { initSessionTimer } = ns.content;

  const isLoginHost =
    typeof window !== 'undefined' &&
    window.location?.hostname === HOSTS.LOGIN;
  const isTiviHost =
    typeof window !== 'undefined' &&
    window.location?.hostname === HOSTS.TIVI;
  const isDentHost =
    typeof window !== 'undefined' &&
    (window.location?.hostname === HOSTS.DENT || window.location?.hostname === HOSTS.DENT_WWW);
  const isPharmHost =
    typeof window !== 'undefined' &&
    window.location?.hostname === HOSTS.PHARM;

  function readTabEnabled() {
    try {
      const saved = window.sessionStorage.getItem(STORAGE_KEYS.ENABLED);
      if (saved === '0') return false;
      if (saved === '1') return true;
    } catch (_err) {
      // sessionStorage may be unavailable in restricted contexts
    }
    return true;
  }

  function writeTabEnabled(enabled) {
    try {
      window.sessionStorage.setItem(STORAGE_KEYS.ENABLED, enabled ? '1' : '0');
    } catch (_err) {
      // Ignore storage quota or privacy-mode errors
    }
  }

  // const sessionTimer = initSessionTimer({ isLoginHost });
  const translator = createDomTranslator({
    isLoginHost,
    isTiviHost,
    isDentHost,
    isPharmHost,
    isSessionLikelyExpired: () => false
  });
  const serguide = initSerguideSearch({
    isEnabled: () => translator.isEnabled()
  });
  const navSearch = initNavSearch({
    isEnabled: () => translator.isEnabled()
  });

  function applyEnabledState(nextEnabled) {
    if (nextEnabled) {
      translator.enable();
      // void sessionTimer.start();
    } else {
      translator.disable();
      serguide.hideDropdown();
      navSearch.hideOverlay();
      // sessionTimer.stop();
    }
  }

  onMessage(async (message) => {
    if (message.type === MESSAGE_TYPES.GET_STATUS) {
      return translator.collectStatsAndUntranslated();
    }

    if (message.type === MESSAGE_TYPES.SET_ENABLED) {
      const nextEnabled = Boolean(message.enabled);
      writeTabEnabled(nextEnabled);
      applyEnabledState(nextEnabled);
      return translator.collectStatsAndUntranslated();
    }

    return null;
  });

  function bootstrap() {
    applyEnabledState(readTabEnabled());
  }

  bootstrap();
})();
