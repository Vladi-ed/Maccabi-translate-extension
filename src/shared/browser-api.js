(() => {
  'use strict';

  const ns = (globalThis.MaccabiRu = globalThis.MaccabiRu || {});

  /**
   * Unified cross-browser WebExtension API namespace (Chrome, Edge, Opera, Firefox).
   * Always exposes Promise-based async/await helpers with zero callback boilerplate.
   */
  const ext = globalThis.browser ?? globalThis.chrome ?? null;

  async function storageGet(defaults) {
    if (!ext?.storage?.local) return { ...defaults };
    return await ext.storage.local.get(defaults);
  }

  async function storageSet(items) {
    if (!ext?.storage?.local) return;
    await ext.storage.local.set(items);
  }

  async function storageRemove(keys) {
    if (!ext?.storage?.local) return;
    await ext.storage.local.remove(keys);
  }

  function onStorageChanged(handler) {
    if (!ext?.storage?.onChanged) return;
    ext.storage.onChanged.addListener((changes, areaName) => {
      handler(changes, areaName);
    });
  }

  /**
   * Registers an async message handler that works reliably in both
   * Chromium (which requires sendResponse + return true) and Firefox MV3.
   */
  function onMessage(asyncHandler) {
    if (!ext?.runtime?.onMessage) return;
    ext.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (!message || typeof message.type !== 'string') return false;
      (async () => {
        try {
          const response = await asyncHandler(message, sender);
          sendResponse(response);
        } catch (err) {
          console.error('[MaccabiRU] Message handler failed:', err);
          sendResponse(null);
        }
      })();
      return true;
    });
  }

  async function getActiveTab() {
    if (!ext?.tabs?.query) return null;
    const tabs = await ext.tabs.query({ active: true, currentWindow: true });
    return tabs[0] ?? null;
  }

  async function sendTabMessage(tabId, message) {
    if (!ext?.tabs?.sendMessage) return null;
    return await ext.tabs.sendMessage(tabId, message);
  }

  async function openTab(url) {
    if (!ext?.tabs?.create) return null;
    return await ext.tabs.create({ url });
  }

  async function reloadTab(tabId) {
    if (!ext?.tabs?.reload) return;
    await ext.tabs.reload(tabId);
  }

  function reloadExtension() {
    if (ext?.runtime?.reload) {
      ext.runtime.reload();
    }
  }

  async function hasHostPermissions(origins) {
    if (!ext?.permissions?.contains) return true;
    try {
      return await ext.permissions.contains({ origins });
    } catch (_err) {
      return true;
    }
  }

  async function requestHostPermissions(origins) {
    if (!ext?.permissions?.request) return true;
    try {
      return await ext.permissions.request({ origins });
    } catch (_err) {
      return false;
    }
  }

  /**
   * Detects unpacked local development install in Chromium (no `update_url` in manifest).
   * Always returns false in Firefox (`moz-extension://`) so dev-only UI stays hidden there.
   */
  async function isDevMode() {
    if (!ext?.runtime?.getManifest) return false;
    const extensionUrl = ext.runtime.getURL?.('') ?? '';
    if (extensionUrl.startsWith('moz-extension://')) {
      return false;
    }
    return !('update_url' in ext.runtime.getManifest());
  }

  function nextFrame() {
    return new Promise((resolve) => requestAnimationFrame(resolve));
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function yieldToMain() {
    if (globalThis.scheduler && typeof globalThis.scheduler.yield === 'function') {
      return await globalThis.scheduler.yield();
    }
    return await new Promise((resolve) => setTimeout(resolve, 0));
  }

  ns.api = Object.freeze({
    ext,
    storageGet,
    storageSet,
    storageRemove,
    onStorageChanged,
    onMessage,
    getActiveTab,
    sendTabMessage,
    openTab,
    reloadTab,
    reloadExtension,
    hasHostPermissions,
    requestHostPermissions,
    isDevMode,
    nextFrame,
    sleep,
    yieldToMain
  });
})();
