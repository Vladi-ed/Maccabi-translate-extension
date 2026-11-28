'use strict';

/**
 * Background Service Worker (Chrome/Edge/Opera MV3).
 * Reloads the active Maccabi tab after dev-mode "Reload extension & page".
 */
const ext = globalThis.browser ?? globalThis.chrome;

const STORAGE_KEY_PENDING_RELOAD = 'maccabiRuPendingReloadTabId';

// Ephemeral in-flight guard (never persistent state) to avoid double-reloads
// when top-level wake-up and onInstalled/onStartup fire in the same tick.
let pendingFlush = null;

function flushPendingTabReload() {
  if (pendingFlush) return pendingFlush;

  pendingFlush = (async () => {
    try {
      const data = await ext.storage.local.get(STORAGE_KEY_PENDING_RELOAD);
      const tabId = data[STORAGE_KEY_PENDING_RELOAD];
      if (typeof tabId !== 'number') return;

      await ext.storage.local.remove(STORAGE_KEY_PENDING_RELOAD);
      await ext.tabs.reload(tabId);
    } catch (_err) {
      // Tab may have been closed before reload completed
    } finally {
      pendingFlush = null;
    }
  })();

  return pendingFlush;
}

ext.runtime.onInstalled.addListener(() => {
  void flushPendingTabReload();
});

ext.runtime.onStartup.addListener(() => {
  void flushPendingTabReload();
});

// Also check immediately when the background context wakes up after runtime.reload()
void flushPendingTabReload();
