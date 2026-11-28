(() => {
  'use strict';

  const {
    STORAGE_KEYS,
    MESSAGE_TYPES,
    HOST_ORIGINS,
    MACCABI_HOME_URL,
    isMaccabiUrl
  } = globalThis.MaccabiRu.constants;
  const api = globalThis.MaccabiRu.api;

  const permissionsSection = document.getElementById('permissionsSection');
  const grantPermissionsBtn = document.getElementById('grantPermissionsBtn');
  const openMaccabiBtn = document.getElementById('openMaccabiBtn');
  const reloadAllBtn = document.getElementById('reloadAllBtn');
  const toggleSwitch = document.getElementById('toggleSwitch');
  const statusText = document.getElementById('statusText');
  const statsSection = document.getElementById('statsSection');
  const harvestSection = document.getElementById('harvestSection');
  const notMaccabiNotice = document.getElementById('notMaccabiNotice');
  const dictCount = document.getElementById('dictCount');
  const translatedCount = document.getElementById('translatedCount');
  const untranslatedCount = document.getElementById('untranslatedCount');
  const copyBtn = document.getElementById('copyUntranslatedBtn');
  const copyStatus = document.getElementById('copyStatus');

  let activeTabId = null;
  let lastUntranslated = {};
  let devMode = false;
  let copyStatusTimerId = null;
  let lastCopyAnnouncement = '';

  function showCopyFeedback(message, isError = false) {
    if (!copyStatus) return;
    clearTimeout(copyStatusTimerId);
    copyStatus.textContent = '';
    copyStatus.classList.toggle('is-error', isError);

    let announcement = message;
    if (announcement === lastCopyAnnouncement) {
      announcement += '\u00A0';
    }
    lastCopyAnnouncement = announcement;

    requestAnimationFrame(() => {
      copyStatus.textContent = announcement;
      copyStatus.classList.add('is-visible');
    });

    copyStatusTimerId = window.setTimeout(() => {
      copyStatus.classList.remove('is-visible', 'is-error');
      copyStatus.textContent = '';
      copyStatusTimerId = null;
    }, 2500);
  }

  function updateStatusLabel(enabled) {
    statusText.textContent = enabled
      ? 'Включён (офлайн-словарь)'
      : 'Выключен (оригинал на иврите)';
  }

  function renderStats(data) {
    if (!data) return;
    const enabled = Boolean(data.enabled);
    toggleSwitch.disabled = false;
    toggleSwitch.checked = enabled;
    updateStatusLabel(enabled);

    dictCount.textContent = String(data.dictionarySize ?? 0);
    translatedCount.textContent = String(data.translatedCount ?? 0);
    untranslatedCount.textContent = String(data.untranslatedCount ?? 0);
    lastUntranslated = data.untranslated || {};

    statsSection.hidden = false;
    harvestSection.hidden = !devMode;
    notMaccabiNotice.hidden = true;
    copyBtn.disabled = Object.keys(lastUntranslated).length === 0;
  }

  async function init() {
    try {
      const [isDev, hasAccess] = await Promise.all([
        api.isDevMode(),
        api.hasHostPermissions(HOST_ORIGINS)
      ]);

      devMode = isDev;
      reloadAllBtn.hidden = !devMode;
      activeTabId = null;

      if (!hasAccess) {
        toggleSwitch.disabled = true;
        toggleSwitch.checked = true;
        statusText.textContent = 'Требуется доступ к сайтам Maccabi';
        permissionsSection.hidden = false;
        statsSection.hidden = true;
        harvestSection.hidden = true;
        notMaccabiNotice.hidden = true;
        return;
      }

      permissionsSection.hidden = true;

      const tab = await api.getActiveTab();
      if (!tab || !isMaccabiUrl(tab.url)) {
        toggleSwitch.disabled = true;
        toggleSwitch.checked = true;
        statusText.textContent = 'Откройте портал Maccabi';
        statsSection.hidden = true;
        harvestSection.hidden = true;
        notMaccabiNotice.hidden = false;
        return;
      }

      activeTabId = tab.id;
      try {
        const response = await api.sendTabMessage(activeTabId, {
          type: MESSAGE_TYPES.GET_STATUS
        });
        renderStats(response);
      } catch (_err) {
        // Content script not injected yet (e.g., tab opened before installing extension)
        activeTabId = null;
        toggleSwitch.disabled = true;
        toggleSwitch.checked = true;
        statusText.textContent = 'Обновите страницу (F5)';
        notMaccabiNotice.textContent =
          'Обновите страницу Maccabi (F5), чтобы подключить расширение к уже открытой вкладке.';
        notMaccabiNotice.hidden = false;
      }
    } catch (err) {
      console.error('[MaccabiRU] Popup init failed:', err);
      updateStatusLabel(toggleSwitch.checked);
    }
  }

  grantPermissionsBtn.addEventListener('click', async () => {
    grantPermissionsBtn.disabled = true;
    try {
      const granted = await api.requestHostPermissions(HOST_ORIGINS);
      if (granted) {
        const tab = await api.getActiveTab();
        if (tab && typeof tab.id === 'number' && isMaccabiUrl(tab.url)) {
          await api.reloadTab(tab.id);
        }
        await init();
      }
    } catch (err) {
      console.error('[MaccabiRU] Permission request failed:', err);
    } finally {
      grantPermissionsBtn.disabled = false;
    }
  });

  openMaccabiBtn.addEventListener('click', async () => {
    try {
      await api.openTab(MACCABI_HOME_URL);
      window.close();
    } catch (err) {
      console.error('[MaccabiRU] Failed to open Maccabi tab:', err);
    }
  });

  reloadAllBtn.addEventListener('click', async () => {
    reloadAllBtn.disabled = true;
    reloadAllBtn.textContent = 'Обновляю…';

    try {
      const tab = await api.getActiveTab();
      if (tab && typeof tab.id === 'number' && isMaccabiUrl(tab.url)) {
        await api.storageSet({ [STORAGE_KEYS.PENDING_RELOAD_TAB_ID]: tab.id });
      }
    } catch (_err) {
      // Proceed with extension reload even if active tab check fails
    }

    api.reloadExtension();
  });

  toggleSwitch.addEventListener('change', async () => {
    const enabled = toggleSwitch.checked;
    updateStatusLabel(enabled);

    if (activeTabId !== null) {
      try {
        const response = await api.sendTabMessage(activeTabId, {
          type: MESSAGE_TYPES.SET_ENABLED,
          enabled
        });
        renderStats(response);
      } catch (_err) {
        // Ignore if tab closed or navigated away
      }
    }
  });

  copyBtn.addEventListener('click', async () => {
    const count = Object.keys(lastUntranslated).length;
    if (count === 0) return;

    const json = JSON.stringify(lastUntranslated, null, 2);
    try {
      await navigator.clipboard.writeText(json);
      showCopyFeedback(`Скопировано в буфер обмена (${count} строк).`);
    } catch (_err) {
      showCopyFeedback('Не удалось скопировать в буфер обмена.', true);
    }
  });

  void init();
})();
