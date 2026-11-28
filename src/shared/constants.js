(() => {
  'use strict';

  const ns = (globalThis.MaccabiRu = globalThis.MaccabiRu || {});

  const STORAGE_KEYS = Object.freeze({
    ENABLED: 'maccabiRuEnabled',
    PENDING_RELOAD_TAB_ID: 'maccabiRuPendingReloadTabId',
    SESSION_START: 'maccabiRuSessionStart'
  });

  const SESSION_DURATION_MS = 60 * 60 * 1000;

  const MESSAGE_TYPES = Object.freeze({
    GET_STATUS: 'GET_STATUS',
    SET_ENABLED: 'SET_ENABLED'
  });

  const HOSTS = Object.freeze({
    ONLINE: 'online.maccabi4u.co.il',
    LOGIN: 'mac.maccabi4u.co.il',
    TIVI: 'tivi.maccabi4u.co.il',
    PHARM: 'maccabipharm.maccabi4u.co.il',
    DENT: 'maccabi-dent.com',
    DENT_WWW: 'www.maccabi-dent.com'
  });

  const HOST_ORIGINS = Object.freeze([
    `https://${HOSTS.ONLINE}/*`,
    `https://${HOSTS.LOGIN}/*`,
    `https://${HOSTS.TIVI}/*`,
    `https://${HOSTS.PHARM}/*`,
    `https://${HOSTS.DENT}/*`,
    `https://${HOSTS.DENT_WWW}/*`
  ]);

  const MACCABI_HOME_URL =
    `https://${HOSTS.ONLINE}/sonline/homepage/NotificationAndUpdates/`;

  const ENABLED_CLASS = 'mac-ru-enabled';
  const TIVI_CLASS = 'mac-ru-tivi';
  const DENT_CLASS = 'mac-ru-dent';
  const PHARM_CLASS = 'mac-ru-pharm';

  function isMaccabiUrl(url) {
    if (!url || typeof url !== 'string') return false;
    return (
      url.startsWith(`https://${HOSTS.ONLINE}/`) ||
      url.startsWith(`https://${HOSTS.LOGIN}/`) ||
      url.startsWith(`https://${HOSTS.TIVI}/`) ||
      url.startsWith(`https://${HOSTS.PHARM}/`) ||
      url.startsWith(`https://${HOSTS.DENT}/`) ||
      url.startsWith(`https://${HOSTS.DENT_WWW}/`)
    );
  }

  ns.constants = Object.freeze({
    STORAGE_KEYS,
    SESSION_DURATION_MS,
    MESSAGE_TYPES,
    HOSTS,
    HOST_ORIGINS,
    MACCABI_HOME_URL,
    ENABLED_CLASS,
    TIVI_CLASS,
    DENT_CLASS,
    PHARM_CLASS,
    isMaccabiUrl
  });
})();
