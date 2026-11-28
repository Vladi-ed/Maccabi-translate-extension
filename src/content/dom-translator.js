(() => {
  'use strict';

  const ns = (globalThis.MaccabiRu = globalThis.MaccabiRu || {});
  ns.content = ns.content || {};

  const { ENABLED_CLASS, TIVI_CLASS, DENT_CLASS, PHARM_CLASS } = ns.constants;
  const { yieldToMain } = ns.api;
  const {
    DICTIONARY,
    HEBREW_RE,
    normalizeKey,
    wrapWhitespace,
    isDoctorLabelText,
    extractOriginalPersonName,
    resolveTranslation
  } = ns.core;

  const SKIP_TAGS = new Set([
    'SCRIPT',
    'STYLE',
    'NOSCRIPT',
    'TEMPLATE',
    'CODE',
    'PRE',
    'TEXTAREA',
    'SVG',
    'MATH'
  ]);

  const SKIP_IDS = new Set([
    'mac-ru-session-timer',
    'mac-ru-nav-search-results',
    'mac-ru-specialty-dropdown',
    'mac-ru-name-tooltip'
  ]);

  const TRANSLATABLE_ATTRS = Object.freeze(['placeholder', 'title']);
  const INPUT_BUTTON_ATTRS = Object.freeze([...TRANSLATABLE_ATTRS, 'value']);
  const OBSERVED_ATTR_FILTER = [...INPUT_BUTTON_ATTRS];
  const MULTILINE_ATTR = 'data-mac-ru-multiline';
  const ORIG_NAME_ATTR = 'data-mac-ru-orig-name';
  const TOOLTIP_ID = 'mac-ru-name-tooltip';
  const APOBOT_OPEN_CLASS = 'mac-ru-apobot-open';
  const APOBOT_TRIGGER_LABELS = new Set(['Фармацевт-бот', 'בוט רוקחי']);
  const SLICE_BUDGET_MS = 40;
  const BUDGET_CHECK_INTERVAL = 64;

  function isSkippedElement(el, isLoginHost = false) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    if (el.id && SKIP_IDS.has(el.id)) return true;
    if (isLoginHost && el.id === 'greeting') return true;
    return SKIP_TAGS.has(el.tagName) || Boolean(el.isContentEditable);
  }

  function hasSkippedAncestor(node, isLoginHost = false) {
    let cur = node.parentElement;
    while (cur) {
      if (isSkippedElement(cur, isLoginHost)) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  const SEPARATOR_ONLY_RE = /^[\s|:·•\-–—]+$/;

  function findPreviousMeaningfulNode(node) {
    let cur = node.previousSibling;
    while (cur) {
      if (cur.nodeType === Node.TEXT_NODE) {
        const val = cur.nodeValue || '';
        if (val.trim() && !SEPARATOR_ONLY_RE.test(val)) return cur;
      }
      if (cur.nodeType === Node.ELEMENT_NODE) {
        const val = cur.textContent || '';
        if (val.trim() && !SEPARATOR_ONLY_RE.test(val)) return cur;
      }
      cur = cur.previousSibling;
    }
    return null;
  }

  const ERROR_CONTACT_KEYS = new Set([
    'ניתן ליצור קשר עם מוקד מכבי ללא הפסקה ב 3555*',
    'ניתן ליצור קשר עם מוקד מכבי ללא הפסקה ב *3555'
  ]);
  const SESSION_EXPIRED_HINT =
    'Скорее всего, истекла 60-минутная сессия — обновите страницу, чтобы войти заново';
  const DATEPICKER_WEEKDAY_LETTERS = Object.freeze({
    א: 'Вс',
    ב: 'Пн',
    ג: 'Вт',
    ד: 'Ср',
    ה: 'Чт',
    ו: 'Пт',
    ש: 'Сб'
  });

  const PHARM_CONTEXT_OVERRIDES = Object.freeze({
    כניסה: 'Войти',
    עור: 'Кожа',
    עיניים: 'Глаза',
    ילדים: 'Дети',
    תוצאות: 'результатов'
  });

  function createDomTranslator({
    isLoginHost = false,
    isTiviHost = false,
    isDentHost = false,
    isPharmHost = false,
    isSessionLikelyExpired = () => false
  } = {}) {
    // React-safe maps: never replace DOM nodes, only update nodeValue / attributes in place.
    const originalTextMap = new WeakMap();
    const appliedTextMap = new WeakMap();
    const checkedTextMap = new WeakMap();
    const multilineTextNodes = new WeakSet();
    const origNameNodes = new WeakMap();
    const originalAttrMap = new WeakMap(); // Element -> Map<attr, origValue>
    const appliedAttrMap = new WeakMap();  // Element -> Map<attr, appliedValue>

    let originalTitle = null;
    let appliedTitle = null;
    let originalHtmlDir = null;
    let enabled = true;
    let observer = null;
    let nameTooltipEl = null;
    let activeTooltipTarget = null;
    let tooltipListenersBound = false;
    const pendingRoots = new Set();
    const pendingAttrTargets = new Set();
    let scheduledFlush = false;
    let runEpoch = 0;

    function getOriginalNodeText(node) {
      if (!node) return '';
      if (node.nodeType === Node.TEXT_NODE) {
        return originalTextMap.has(node) ? originalTextMap.get(node) : (node.nodeValue || '');
      }
      if (node.nodeType === Node.ELEMENT_NODE) {
        let combined = '';
        for (const child of node.childNodes) {
          combined += getOriginalNodeText(child);
        }
        return combined;
      }
      return '';
    }

    function isDoctorNameContext(textNode) {
      if (!textNode?.parentElement) return false;

      // 1. Direct previous sibling is a doctor label (e.g. "רופא מפנה :" + "איגור קזנסקי")
      const prevDirect = findPreviousMeaningfulNode(textNode);
      if (prevDirect && isDoctorLabelText(getOriginalNodeText(prevDirect))) {
        return true;
      }

      // 2. Parent wrapper (e.g. <span>איגור קזנסקי</span>) follows a doctor label
      const parent = textNode.parentElement;
      if (parent.childNodes.length <= 2) {
        const prevParentSib = findPreviousMeaningfulNode(parent);
        if (prevParentSib && isDoctorLabelText(getOriginalNodeText(prevParentSib))) {
          return true;
        }
      }

      // 3. Inside a combobox preceded by "הרופאה שלי" / "הרופא שלי"
      const combobox =
        typeof parent.closest === 'function' ? parent.closest('[role="combobox"]') : null;
      if (combobox) {
        const prevComboSib = findPreviousMeaningfulNode(combobox);
        if (prevComboSib && isDoctorLabelText(getOriginalNodeText(prevComboSib))) {
          return true;
        }
      }

      return false;
    }

    function syncMultilineAttr(node, isMultiline) {
      const parent = node?.parentElement;
      if (isMultiline) {
        multilineTextNodes.add(node);
        if (parent) parent.setAttribute(MULTILINE_ATTR, '1');
        return;
      }
      if (!multilineTextNodes.has(node)) return;
      multilineTextNodes.delete(node);
      if (parent) {
        const hasOtherMultiline = Array.from(parent.childNodes).some((child) =>
          multilineTextNodes.has(child)
        );
        if (!hasOtherMultiline) {
          parent.removeAttribute(MULTILINE_ATTR);
        }
      }
    }

    function syncOrigNameAttr(node, origName) {
      const parent = node?.parentElement;
      if (origName) {
        origNameNodes.set(node, origName);
        if (parent) parent.setAttribute(ORIG_NAME_ATTR, origName);
        return;
      }
      if (!origNameNodes.has(node)) return;
      origNameNodes.delete(node);
      if (parent) {
        let fallback = null;
        for (const child of parent.childNodes) {
          if (origNameNodes.has(child)) {
            fallback = origNameNodes.get(child);
            break;
          }
        }
        if (fallback) {
          parent.setAttribute(ORIG_NAME_ATTR, fallback);
        } else {
          parent.removeAttribute(ORIG_NAME_ATTR);
        }
      }
    }

    function hideNameTooltip() {
      activeTooltipTarget = null;
      if (nameTooltipEl) {
        nameTooltipEl.classList.remove('is-visible');
      }
    }

    function showNameTooltip(target) {
      if (!enabled || !target?.isConnected || !document.body) return;
      const origName = target.getAttribute(ORIG_NAME_ATTR);
      if (!origName) return;

      if (!nameTooltipEl || !nameTooltipEl.isConnected) {
        nameTooltipEl = document.createElement('div');
        nameTooltipEl.id = TOOLTIP_ID;
        nameTooltipEl.setAttribute('role', 'tooltip');
        document.body.appendChild(nameTooltipEl);
      }

      activeTooltipTarget = target;
      nameTooltipEl.textContent = origName;
      nameTooltipEl.classList.remove('is-visible');

      const rect = target.getBoundingClientRect();
      const tipRect = nameTooltipEl.getBoundingClientRect();
      const margin = 8;
      const gap = 6;
      const centerX = rect.left + rect.width / 2;
      const left = Math.max(
        margin,
        Math.min(centerX - tipRect.width / 2, window.innerWidth - tipRect.width - margin)
      );
      const placeBelow = rect.top - tipRect.height - gap < margin;
      const top = placeBelow ? rect.bottom + gap : rect.top - tipRect.height - gap;

      nameTooltipEl.style.left = `${Math.round(left)}px`;
      nameTooltipEl.style.top = `${Math.round(top)}px`;
      nameTooltipEl.classList.add('is-visible');
    }

    function bindTooltipListeners() {
      if (tooltipListenersBound || typeof document === 'undefined') return;
      tooltipListenersBound = true;

      document.addEventListener(
        'pointerover',
        (e) => {
          if (!enabled) return;
          const target = e.target?.closest?.(`[${ORIG_NAME_ATTR}]`);
          if (target) {
            if (target !== activeTooltipTarget) showNameTooltip(target);
          } else if (activeTooltipTarget) {
            hideNameTooltip();
          }
        },
        true
      );

      document.addEventListener(
        'pointerout',
        (e) => {
          if (!activeTooltipTarget) return;
          const next = e.relatedTarget?.closest?.(`[${ORIG_NAME_ATTR}]`);
          if (!next) hideNameTooltip();
        },
        true
      );

      document.addEventListener(
        'focusin',
        (e) => {
          if (!enabled) return;
          const target = e.target?.closest?.(`[${ORIG_NAME_ATTR}]`);
          if (target) showNameTooltip(target);
        },
        true
      );

      document.addEventListener(
        'focusout',
        () => {
          if (activeTooltipTarget) hideNameTooltip();
        },
        true
      );

      window.addEventListener('scroll', hideNameTooltip, { capture: true, passive: true });
    }

    function translateTextNode(node, skipAncestorCheck = false) {
      if (!node || node.nodeType !== Node.TEXT_NODE) return;
      if (!node.parentElement) return;
      if (!skipAncestorCheck && hasSkippedAncestor(node, isLoginHost)) return;

      const current = node.nodeValue;
      if (!current) return;

      if (appliedTextMap.has(node) && current === appliedTextMap.get(node)) {
        return; // Already translated and unchanged by React
      }
      if (checkedTextMap.get(node) === current) {
        return; // Already inspected and no translation applies
      }

      const isReadMoreToggle =
        !isLoginHost &&
        node.parentElement.getAttribute('data-testid') === 'showOrHideMoreText';
      const normalizedCurrent =
        !isLoginHost && HEBREW_RE.test(current) ? normalizeKey(current) : '';

      const isDocCtx = !isLoginHost && isDoctorNameContext(node);
      let translated;
      if (isReadMoreToggle && (normalizedCurrent === 'סגור' || normalizedCurrent === 'סגירה')) {
        translated = wrapWhitespace(current, 'скрыть');
      } else if (
        isDentHost &&
        normalizedCurrent &&
        DATEPICKER_WEEKDAY_LETTERS[normalizedCurrent] &&
        typeof node.parentElement.closest === 'function' &&
        node.parentElement.closest('.ui-datepicker-calendar th')
      ) {
        translated = wrapWhitespace(current, DATEPICKER_WEEKDAY_LETTERS[normalizedCurrent]);
      } else if (
        isDentHost &&
        normalizedCurrent === 'כניסה'
      ) {
        translated = wrapWhitespace(current, 'Войти');
      } else if (
        isPharmHost &&
        normalizedCurrent &&
        PHARM_CONTEXT_OVERRIDES[normalizedCurrent]
      ) {
        translated = wrapWhitespace(current, PHARM_CONTEXT_OVERRIDES[normalizedCurrent]);
      } else if (
        !isLoginHost &&
        normalizedCurrent &&
        ERROR_CONTACT_KEYS.has(normalizedCurrent) &&
        isSessionLikelyExpired()
      ) {
        translated = wrapWhitespace(current, SESSION_EXPIRED_HINT);
      } else {
        translated = resolveTranslation(current, {
          isLoginHost,
          isDoctorContext: isDocCtx
        });
      }

      if (translated && translated !== current) {
        originalTextMap.set(node, current);
        appliedTextMap.set(node, translated);
        checkedTextMap.delete(node);
        node.nodeValue = translated;
        syncMultilineAttr(node, translated.trim().includes('\n'));
        const origName =
          typeof extractOriginalPersonName === 'function'
            ? extractOriginalPersonName(current, { isLoginHost, isDoctorContext: isDocCtx })
            : null;
        syncOrigNameAttr(node, origName);
      } else {
        if (originalTextMap.has(node)) {
          originalTextMap.delete(node);
          appliedTextMap.delete(node);
          syncMultilineAttr(node, false);
          syncOrigNameAttr(node, null);
        }
        checkedTextMap.set(node, current);
      }
    }

    function restoreTextNode(node) {
      if (!node || node.nodeType !== Node.TEXT_NODE) return;
      checkedTextMap.delete(node);
      if (!originalTextMap.has(node)) return;

      if (node.nodeValue === appliedTextMap.get(node)) {
        node.nodeValue = originalTextMap.get(node);
      }
      originalTextMap.delete(node);
      appliedTextMap.delete(node);
      syncMultilineAttr(node, false);
      syncOrigNameAttr(node, null);
    }

    function translateElementAttrs(el) {
      if (!el || el.nodeType !== Node.ELEMENT_NODE || isSkippedElement(el, isLoginHost)) return;

      const isInputButton =
        el.tagName === 'INPUT' && (el.type === 'button' || el.type === 'submit');
      const attrsToCheck = isInputButton ? INPUT_BUTTON_ATTRS : TRANSLATABLE_ATTRS;

      for (const attr of attrsToCheck) {
        if (!el.hasAttribute(attr)) continue;
        const current = el.getAttribute(attr);
        if (!current) continue;

        let appliedForEl = appliedAttrMap.get(el);
        if (appliedForEl?.get(attr) === current) continue;

        const translated =
          (isDentHost || isPharmHost) && attr === 'value' && normalizeKey(current) === 'כניסה'
            ? wrapWhitespace(current, 'Войти')
            : resolveTranslation(current, { isLoginHost });
        if (translated && translated !== current) {
          let origForEl = originalAttrMap.get(el);
          if (!origForEl) {
            origForEl = new Map();
            originalAttrMap.set(el, origForEl);
          }
          if (!appliedForEl) {
            appliedForEl = new Map();
            appliedAttrMap.set(el, appliedForEl);
          }
          origForEl.set(attr, current);
          appliedForEl.set(attr, translated);
          el.setAttribute(attr, translated);
        } else if (originalAttrMap.has(el)) {
          originalAttrMap.get(el).delete(attr);
          appliedForEl?.delete(attr);
        }
      }
    }

    function restoreElementAttrs(el) {
      if (!el || el.nodeType !== Node.ELEMENT_NODE) return;
      const origForEl = originalAttrMap.get(el);
      if (!origForEl) return;

      const appliedForEl = appliedAttrMap.get(el);
      for (const [attr, origVal] of origForEl.entries()) {
        if (appliedForEl && el.getAttribute(attr) === appliedForEl.get(attr)) {
          el.setAttribute(attr, origVal);
        }
      }
      originalAttrMap.delete(el);
      appliedAttrMap.delete(el);
    }

    let apoBotRevealBound = false;

    function bindPharmApoBotReveal() {
      if (!isPharmHost || apoBotRevealBound) return;
      apoBotRevealBound = true;
      document.addEventListener(
        'click',
        (event) => {
          if (!enabled) return;
          const target =
            event.target && event.target.nodeType === Node.ELEMENT_NODE
              ? event.target
              : event.target?.parentElement;
          if (!target) return;
          const interactive = target.closest('a, button, [role="button"], li');
          const interactiveLabel = interactive ? (interactive.textContent || '').trim() : '';
          const directLabel = (target.textContent || '').trim();
          if (
            APOBOT_TRIGGER_LABELS.has(interactiveLabel) ||
            APOBOT_TRIGGER_LABELS.has(directLabel)
          ) {
            document.documentElement.classList.add(APOBOT_OPEN_CLASS);
          }
        },
        true
      );
    }

    function translateTitle() {
      if (!document.title) return;
      if (appliedTitle !== null && document.title === appliedTitle) return;

      const translated = resolveTranslation(document.title, { isLoginHost });
      if (translated && translated !== document.title) {
        originalTitle = document.title;
        appliedTitle = translated;
        document.title = translated;
      }
    }

    function restoreTitle() {
      if (originalTitle !== null && document.title === appliedTitle) {
        document.title = originalTitle;
      }
      originalTitle = null;
      appliedTitle = null;
    }

    function createContentWalker(root) {
      return document.createTreeWalker(
        root,
        NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
        {
          acceptNode(node) {
            if (node.nodeType === Node.ELEMENT_NODE) {
              return isSkippedElement(node, isLoginHost)
                ? NodeFilter.FILTER_REJECT
                : NodeFilter.FILTER_ACCEPT;
            }
            return NodeFilter.FILTER_ACCEPT;
          }
        }
      );
    }

    function coalesceRoots(rootSet) {
      if (document.body && rootSet.has(document.body)) {
        return [document.body];
      }
      const result = [];
      for (const node of rootSet) {
        if (!node?.isConnected) continue;
        let ancestor = node.parentNode;
        let coveredByAncestor = false;
        while (ancestor) {
          if (rootSet.has(ancestor)) {
            coveredByAncestor = true;
            break;
          }
          ancestor = ancestor.parentNode;
        }
        if (!coveredByAncestor) {
          result.push(node);
        }
      }
      return result;
    }

    function drainOwnMutations() {
      if (!observer) return;
      const records = observer.takeRecords();
      if (!records.length) return;
      for (const mutation of records) {
        if (mutation.type === 'childList') {
          for (const added of mutation.addedNodes) {
            if (added.nodeType === Node.ELEMENT_NODE || added.nodeType === Node.TEXT_NODE) {
              scheduleRoot(added);
            }
          }
        }
      }
    }

    async function translateSubtreeChunked(root, epoch) {
      if (!root || !enabled || epoch !== runEpoch || !root.isConnected) return;

      if (root.nodeType === Node.TEXT_NODE) {
        translateTextNode(root, false);
        return;
      }

      if (root.nodeType === Node.ELEMENT_NODE) {
        if (isSkippedElement(root, isLoginHost) || hasSkippedAncestor(root, isLoginHost)) return;
        translateElementAttrs(root);
      }

      const walker = createContentWalker(root);
      let deadline = performance.now() + SLICE_BUDGET_MS;
      let processed = 0;
      let cur = walker.nextNode();

      while (cur) {
        if (cur.nodeType === Node.TEXT_NODE) {
          translateTextNode(cur, true);
        } else if (cur.nodeType === Node.ELEMENT_NODE) {
          translateElementAttrs(cur);
        }

        processed++;
        if (processed % BUDGET_CHECK_INTERVAL === 0 && performance.now() >= deadline) {
          drainOwnMutations();
          await yieldToMain();
          if (!enabled || epoch !== runEpoch || !root.isConnected || !cur.isConnected) {
            return;
          }
          deadline = performance.now() + SLICE_BUDGET_MS;
        }

        cur = walker.nextNode();
      }
    }

    function restoreSubtree(root) {
      if (!root) return;

      if (root.nodeType === Node.ELEMENT_NODE) {
        restoreElementAttrs(root);
      }

      const walker = document.createTreeWalker(
        root,
        NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT
      );
      let cur = walker.nextNode();
      while (cur) {
        if (cur.nodeType === Node.TEXT_NODE) {
          restoreTextNode(cur);
        } else if (cur.nodeType === Node.ELEMENT_NODE) {
          restoreElementAttrs(cur);
        }
        cur = walker.nextNode();
      }
    }

    async function flushPending() {
      scheduledFlush = false;
      if (!enabled) {
        pendingRoots.clear();
        pendingAttrTargets.clear();
        return;
      }

      const epoch = runEpoch;
      const roots = coalesceRoots(pendingRoots);
      const attrTargets = Array.from(pendingAttrTargets);
      pendingRoots.clear();
      pendingAttrTargets.clear();

      for (const el of attrTargets) {
        if (!enabled || epoch !== runEpoch) return;
        if (el?.isConnected && !hasSkippedAncestor(el, isLoginHost)) {
          translateElementAttrs(el);
        }
      }

      for (const root of roots) {
        if (!enabled || epoch !== runEpoch) return;
        await translateSubtreeChunked(root, epoch);
      }

      if (!enabled || epoch !== runEpoch) return;
      translateTitle();
      drainOwnMutations();
    }

    function scheduleFlush() {
      if (!scheduledFlush) {
        scheduledFlush = true;
        requestAnimationFrame(() => {
          void flushPending();
        });
      }
    }

    function scheduleRoot(node) {
      if (!node) return;
      pendingRoots.add(node);
      scheduleFlush();
    }

    function scheduleAttrTarget(el) {
      if (!el || el.nodeType !== Node.ELEMENT_NODE) return;
      pendingAttrTargets.add(el);
      scheduleFlush();
    }

    function startObserver() {
      if (observer || !document.body) return;
      observer = new MutationObserver((mutations) => {
        if (!enabled) return;
        for (const mutation of mutations) {
          if (mutation.type === 'characterData') {
            scheduleRoot(mutation.target);
          } else if (mutation.type === 'attributes') {
            scheduleAttrTarget(mutation.target);
          } else if (mutation.type === 'childList') {
            for (const added of mutation.addedNodes) {
              if (
                added.nodeType === Node.ELEMENT_NODE ||
                added.nodeType === Node.TEXT_NODE
              ) {
                scheduleRoot(added);
              }
            }
          }
        }
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: OBSERVED_ATTR_FILTER
      });
    }

    function stopObserver() {
      if (observer) {
        observer.disconnect();
        observer = null;
      }
      pendingRoots.clear();
      pendingAttrTargets.clear();
      scheduledFlush = false;
    }

    function enable() {
      enabled = true;
      const epoch = ++runEpoch;
      document.documentElement.classList.add(ENABLED_CLASS);
      if (isTiviHost) {
        if (originalHtmlDir === null) {
          originalHtmlDir = document.documentElement.getAttribute('dir') || '';
        }
        document.documentElement.classList.add(TIVI_CLASS);
        document.documentElement.setAttribute('dir', 'ltr');
      }
      if (isDentHost) {
        document.documentElement.classList.add(DENT_CLASS);
      }
      if (isPharmHost) {
        document.documentElement.classList.add(PHARM_CLASS);
        bindPharmApoBotReveal();
      }
      translateTitle();
      if (document.body) {
        bindTooltipListeners();
        startObserver();
        void (async () => {
          await translateSubtreeChunked(document.body, epoch);
          if (enabled && epoch === runEpoch) {
            drainOwnMutations();
          }
        })();
      }
    }

    function disable() {
      enabled = false;
      runEpoch++;
      stopObserver();
      hideNameTooltip();
      document.documentElement.classList.remove(ENABLED_CLASS);
      if (isTiviHost) {
        document.documentElement.classList.remove(TIVI_CLASS);
        if (originalHtmlDir) {
          document.documentElement.setAttribute('dir', originalHtmlDir);
        } else {
          document.documentElement.removeAttribute('dir');
        }
      }
      if (isDentHost) {
        document.documentElement.classList.remove(DENT_CLASS);
      }
      if (isPharmHost) {
        document.documentElement.classList.remove(APOBOT_OPEN_CLASS);
        document.documentElement.classList.remove(PHARM_CLASS);
      }
      restoreTitle();
      if (document.body) {
        restoreSubtree(document.body);
      }
    }

    function collectStatsAndUntranslated() {
      const translatedSet = new Set();
      const untranslatedSet = new Set();

      if (!document.body) {
        return {
          enabled,
          dictionarySize: DICTIONARY.size,
          translatedCount: 0,
          untranslatedCount: 0,
          untranslated: {}
        };
      }

      const inspectString = (raw, wasTranslated) => {
        if (!raw || !HEBREW_RE.test(raw)) return;
        const key = normalizeKey(raw);
        if (!key || key.length < 2) return;
        if (wasTranslated || DICTIONARY.has(key)) {
          translatedSet.add(key);
        } else if (key.length <= 140) {
          untranslatedSet.add(key);
        }
      };

      const walker = createContentWalker(document.body);
      let cur = walker.nextNode();
      while (cur) {
        if (cur.nodeType === Node.TEXT_NODE) {
          if (originalTextMap.has(cur)) {
            inspectString(originalTextMap.get(cur), true);
          } else {
            inspectString(cur.nodeValue, false);
          }
        } else if (cur.nodeType === Node.ELEMENT_NODE) {
          const origForEl = originalAttrMap.get(cur);
          for (const attr of TRANSLATABLE_ATTRS) {
            if (origForEl?.has(attr)) {
              inspectString(origForEl.get(attr), true);
            } else if (cur.hasAttribute(attr)) {
              inspectString(cur.getAttribute(attr), false);
            }
          }
        }
        cur = walker.nextNode();
      }

      const untranslated = {};
      const sortedUntranslated = Array.from(untranslatedSet).sort((a, b) =>
        a.localeCompare(b, 'he')
      );
      for (const phrase of sortedUntranslated) {
        untranslated[phrase] = '';
      }

      return {
        enabled,
        dictionarySize: DICTIONARY.size,
        translatedCount: translatedSet.size,
        untranslatedCount: untranslatedSet.size,
        untranslated
      };
    }

    return Object.freeze({
      enable,
      disable,
      isEnabled: () => enabled,
      collectStatsAndUntranslated
    });
  }

  ns.content.createDomTranslator = createDomTranslator;
})();
