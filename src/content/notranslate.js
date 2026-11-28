(() => {
  'use strict';

  const META_ATTR = 'data-mac-ru-notranslate';

  function applyNotranslate() {
    const root = document.documentElement;
    if (root) {
      root.setAttribute('translate', 'no');
      root.classList.add('notranslate');
    }

    if (document.head) {
      if (!document.head.querySelector('meta[name="google"][content="notranslate"]')) {
        const meta = document.createElement('meta');
        meta.name = 'google';
        meta.content = 'notranslate';
        meta.setAttribute(META_ATTR, '1');
        document.head.insertBefore(meta, document.head.firstChild);
      }
      return true;
    }
    return false;
  }

  if (!applyNotranslate() && document.documentElement) {
    const observer = new MutationObserver(() => {
      if (applyNotranslate()) {
        observer.disconnect();
      }
    });
    observer.observe(document.documentElement, { childList: true });
  }
})();
