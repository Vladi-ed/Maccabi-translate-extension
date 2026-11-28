(() => {
  'use strict';

  const ns = (globalThis.MaccabiRu = globalThis.MaccabiRu || {});
  ns.content = ns.content || {};

  const { HOSTS } = ns.constants;
  const { nextFrame } = ns.api;
  const { HEBREW_RE } = ns.core;

  const OVERLAY_ID = 'mac-ru-nav-search-results';
  const BIDI_MARKS_RE = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;
  const MAX_WAIT_FRAMES = 12;

  const EXTRA_KEYWORDS_BY_HREF = [
    { match: 'testsresults', words: 'кровь моча лаборатория лаб результаты анализы' },
    { match: 'communicationwithdoctor', words: 'врач доктор письмо обращение переписка сообщение' },
    { match: 'medications', words: 'таблетки препараты рецепты аптека лекарства' },
    { match: 'visitsummary', words: 'выписка заключение прием визит доктор' },
    { match: 'documents/referrals', words: 'больничный справка направление памятка документ' },
    { match: 'mydoctor', words: 'семейный врач терапевт педиатр доктор сменить врача' },
    { match: 'vaccinations', words: 'вакцина вакцинация прививки' },
    { match: 'sensitivity', words: 'аллергия чувствительность непереносимость' },
    { match: 'reporteng', words: 'english en перевод английский заграница' },
    { match: 'newappointment', words: 'очередь записаться запись прием визит врач' },
    { match: 'futureappointments', words: 'очередь будущие предстоящие визиты отмена перенос' },
    { match: 'pastvisits', words: 'история прошлые визиты приемы' },
    { match: 'obligationrequest', words: 'тофес 17 форма 17 гарантийное письмо оплата' },
    { match: 'refundrequest', words: 'компенсация возврат денег чек квитанция' },
    { match: 'medicinerequest', words: 'одобрение лекарства препарат разрешение' },
    { match: 'debitsandcredits', words: 'счет списания платежи оплата баланс' },
    { match: 'directdebit', words: 'карта банк автоплатеж ораат кева оплата' },
    { match: 'debtpayment', words: 'долг задолженность оплатить' },
    { match: 'nocardvisit', words: 'без карты визит одноразовый' },
    { match: 'ordermagneticcard', words: 'магнитная карта заказать потерял' },
    { match: 'travelabroadinsurance', words: 'заграница поездка путешествие страховка полет' },
    { match: 'joinmymaccabi', words: 'маккаби шели страховка пакет полис' },
    { match: 'babyregistration', words: 'ребенок младенец новорожденный малыш' },
    { match: 'profile', words: 'профиль телефон адрес почта email пароль данные' },
    { match: 'personalreminders', words: 'уведомления смс рассылка права настройки' },
    { match: 'authaccountsmanager', words: 'доступ доверенность семья аккаунт' },
    { match: 'mentalhealth', words: 'психолог психиатр психотерапия душевное' },
    { match: 'macpharm', words: 'аптека фарма лекарства онлайн' },
    { match: 'childdevelopment', words: 'развитие ребенка логопед физиотерапия' }
  ];

  function isOnlinePortalHost() {
    return Boolean(
      typeof window !== 'undefined' &&
      window.location?.hostname === HOSTS.ONLINE
    );
  }

  function isNavSearchInput(el) {
    if (!el || el.tagName !== 'INPUT') return false;
    return typeof el.className === 'string' && el.className.includes('Navigation__autocompleteInput');
  }

  function cleanLabel(str) {
    return (str || '').replace(BIDI_MARKS_RE, '').replace(/\s+/g, ' ').trim();
  }

  function normalizeSearchText(str) {
    return cleanLabel(str).toLowerCase().replace(/ё/g, 'е');
  }

  function getExtraKeywords(href, labelNorm) {
    const h = (href || '').toLowerCase();
    const extras = [];
    for (const entry of EXTRA_KEYWORDS_BY_HREF) {
      if (h.includes(entry.match)) {
        extras.push(entry.words);
      }
    }
    if (!h) {
      if (labelNorm.includes('психическ')) extras.push('психолог психиатр психотерапия');
      if (labelNorm.includes('тивим') || labelNorm.includes('тиви')) {
        extras.push('альтернативная медицина остеопат массаж иглоукалывание');
      }
      if (labelNorm.includes('главная')) extras.push('дом начало старт');
      if (labelNorm.includes('сообщения от маккаби')) extras.push('уведомления письма новости');
      if (labelNorm.includes('английск') || labelNorm.includes('(en)')) {
        extras.push('english en перевод справка');
      }
    }
    return extras.join(' ');
  }

  function setReactInputValue(input, value) {
    const descriptor = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      'value'
    );
    if (descriptor?.set) {
      descriptor.set.call(input, value);
    } else {
      input.value = value;
    }
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function collectMenuItems(navRoot) {
    if (!navRoot) return [];
    const items = [];
    const seen = new Set();
    let order = 0;

    function pushItem(label, section, href, kind) {
      const cleaned = cleanLabel(label);
      if (!cleaned) return;
      const labelNorm = normalizeSearchText(cleaned);
      if (seen.has(labelNorm)) return;
      seen.add(labelNorm);

      const sectionNorm = normalizeSearchText(section || '');
      const extra = getExtraKeywords(href, labelNorm);
      items.push({
        label: cleaned,
        labelNorm,
        section: section ? cleanLabel(section) : '',
        sectionNorm,
        href: href || null,
        kind,
        order: order++,
        searchText: `${labelNorm} ${sectionNorm} ${extra}`.trim()
      });
    }

    // 1. Top-level clickable buttons / links
    const clickables = navRoot.querySelectorAll('[class*="Clickable-module__clickable"]');
    for (const el of clickables) {
      if (el.closest('[class*="Navigation__hideLogout"]')) continue;
      pushItem(el.textContent, '', el.getAttribute('href'), 'clickable');
    }

    // 2. Expandable sections (primary sections first, "Быстрые действия" last to avoid duplicates)
    const expandables = [...navRoot.querySelectorAll('[data-hook="Expandable"]')];
    const primaryExpandables = [];
    const quickActionExpandables = [];

    for (const ex of expandables) {
      const titleEl = ex.querySelector('[class*="Navigation__buttonExpand"]');
      const sectionTitle = cleanLabel(titleEl?.textContent || '');
      if (normalizeSearchText(sectionTitle) === 'быстрые действия') {
        quickActionExpandables.push({ ex, sectionTitle });
      } else {
        primaryExpandables.push({ ex, sectionTitle });
      }
    }

    for (const { ex, sectionTitle } of [...primaryExpandables, ...quickActionExpandables]) {
      const links = ex.querySelectorAll('[class*="Navigation__navLink"]');
      for (const link of links) {
        pushItem(link.textContent, sectionTitle, link.getAttribute('href'), 'navLink');
      }
    }

    return items;
  }

  function searchMenuItems(items, query) {
    const norm = normalizeSearchText(query);
    if (!norm) return [];
    const tokens = norm.split(' ').filter(Boolean);

    const scored = [];
    for (const item of items) {
      if (!tokens.every((t) => item.searchText.includes(t))) continue;

      let score = 1;
      if (item.labelNorm.startsWith(norm)) score = 4;
      else if (item.labelNorm.includes(norm)) score = 3;
      else if (tokens.every((t) => item.labelNorm.includes(t))) score = 2;

      scored.push({ item, score });
    }

    scored.sort((a, b) => b.score - a.score || a.item.order - b.item.order);
    return scored.map((entry) => entry.item);
  }

  function appendHighlightedText(container, text, queryNorm) {
    const tokens = queryNorm.split(' ').filter((t) => t.length >= 1);
    if (tokens.length === 0) {
      container.textContent = text;
      return;
    }

    const lower = text.toLowerCase().replace(/ё/g, 'е');
    const ranges = [];
    for (const token of tokens) {
      let from = 0;
      while (from < lower.length) {
        const idx = lower.indexOf(token, from);
        if (idx === -1) break;
        ranges.push([idx, idx + token.length]);
        from = idx + token.length;
      }
    }

    if (ranges.length === 0) {
      container.textContent = text;
      return;
    }

    ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    const merged = [];
    for (const [start, end] of ranges) {
      const prev = merged[merged.length - 1];
      if (prev && start <= prev[1]) {
        prev[1] = Math.max(prev[1], end);
      } else {
        merged.push([start, end]);
      }
    }

    let cursor = 0;
    for (const [start, end] of merged) {
      if (start > cursor) {
        container.appendChild(document.createTextNode(text.slice(cursor, start)));
      }
      const mark = document.createElement('mark');
      mark.className = 'mac-ru-nav-mark';
      mark.textContent = text.slice(start, end);
      container.appendChild(mark);
      cursor = end;
    }
    if (cursor < text.length) {
      container.appendChild(document.createTextNode(text.slice(cursor)));
    }
  }

  function findTargetElement(navRoot, item) {
    if (!navRoot || !item) return null;

    if (item.kind === 'navLink') {
      const links = navRoot.querySelectorAll('[class*="Navigation__navLink"]');
      if (item.href) {
        for (const el of links) {
          if (el.getAttribute('href') === item.href) return el;
        }
      }
      for (const el of links) {
        if (cleanLabel(el.textContent) === item.label) return el;
      }
      return null;
    }

    const clickables = navRoot.querySelectorAll('[class*="Clickable-module__clickable"]');
    if (item.href) {
      for (const el of clickables) {
        if (el.getAttribute('href') === item.href) return el;
      }
    }
    for (const el of clickables) {
      if (cleanLabel(el.textContent) === item.label) return el;
    }
    return null;
  }

  async function waitForMatch(finder, maxFrames = MAX_WAIT_FRAMES) {
    for (let frame = 0; frame <= maxFrames; frame++) {
      const match = finder();
      if (match) return match;
      await nextFrame();
    }
    return null;
  }

  /**
   * Russian search overlay for the right sidebar ("Поиск по разделам") on online.maccabi4u.co.il.
   * Indexes translated navigation items from the live sidebar DOM without mutating React's tree,
   * and triggers native clicks on the real React menu links/buttons when an item is selected.
   */
  function initNavSearch({ isEnabled }) {
    if (!isOnlinePortalHost()) {
      return Object.freeze({ hideOverlay() {} });
    }

    let activeInput = null;
    let activeNavRoot = null;
    let overlayEl = null;
    let cachedItems = [];
    let currentMatches = [];
    let activeIndex = -1;
    let isSelecting = false;

    function ensureOverlay() {
      if (overlayEl?.isConnected) return overlayEl;
      overlayEl = document.createElement('div');
      overlayEl.id = OVERLAY_ID;
      overlayEl.setAttribute('role', 'listbox');
      overlayEl.setAttribute('aria-label', 'Результаты поиска по разделам');
      overlayEl.hidden = true;
      overlayEl.addEventListener('mousedown', (e) => {
        // Keep focus on the search input and prevent InputAutoComplete handleClickOutside
        e.preventDefault();
        e.stopPropagation();
      });
      document.body.appendChild(overlayEl);
      return overlayEl;
    }

    function hideOverlay() {
      if (overlayEl) {
        overlayEl.hidden = true;
        overlayEl.replaceChildren();
      }
      currentMatches = [];
      activeIndex = -1;
    }

    function refreshCache(navRoot, input) {
      if (!navRoot) return;
      if (input && input.value.trim()) return;
      const collected = collectMenuItems(navRoot);
      if (collected.length > 0) {
        cachedItems = collected;
      }
    }

    function positionOverlay(input, navRoot) {
      if (!overlayEl || !input || !navRoot) return false;
      const menuBox = input.closest('#rightSideMenu') || navRoot;
      const menuRect = menuBox.getBoundingClientRect();
      if (menuRect.width === 0 || menuRect.height === 0) {
        hideOverlay();
        return false;
      }

      const inputGroup =
        input.closest('[class*="Navigation__autocompleteInputGroup"]') || input;
      const inputRect = inputGroup.getBoundingClientRect();
      const top = Math.max(Math.round(inputRect.bottom), Math.round(menuRect.top));
      const height = Math.max(120, Math.round(menuRect.bottom - top));

      overlayEl.style.top = `${top}px`;
      overlayEl.style.left = `${Math.round(menuRect.left)}px`;
      overlayEl.style.width = `${Math.round(menuRect.width)}px`;
      overlayEl.style.height = `${height}px`;
      return true;
    }

    function updateHighlight() {
      if (!overlayEl) return;
      const rows = overlayEl.querySelectorAll('.mac-ru-nav-option');
      rows.forEach((row, idx) => {
        const isActive = idx === activeIndex;
        row.classList.toggle('is-active', isActive);
        row.setAttribute('aria-selected', isActive ? 'true' : 'false');
        if (isActive) {
          row.scrollIntoView({ block: 'nearest' });
        }
      });
    }

    async function clearSearchInput(input, navRoot) {
      if (!input) return;
      const clearBtn = navRoot?.querySelector('[class*="Navigation__disableBtn"]');
      if (clearBtn) {
        clearBtn.click();
        await nextFrame();
      }
      if (input.isConnected && input.value) {
        setReactInputValue(input, '');
        await nextFrame();
      }
    }

    async function selectItem(input, navRoot, item) {
      isSelecting = true;
      hideOverlay();

      try {
        await clearSearchInput(input, navRoot);
        const targetEl = await waitForMatch(() => findTargetElement(navRoot, item));
        if (targetEl) {
          targetEl.click();
        }
        if (input?.isConnected) {
          input.blur();
        }
      } finally {
        isSelecting = false;
      }
    }

    function renderOverlay(input, navRoot, query, matches) {
      const el = ensureOverlay();
      currentMatches = matches;
      activeIndex = matches.length > 0 ? 0 : -1;

      if (!positionOverlay(input, navRoot)) return;

      const queryNorm = normalizeSearchText(query);
      const frag = document.createDocumentFragment();

      if (matches.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'mac-ru-nav-empty';
        empty.setAttribute('role', 'status');
        empty.textContent = 'Раздел не найден';
        frag.appendChild(empty);
      } else {
        matches.forEach((item, idx) => {
          const opt = document.createElement('button');
          opt.type = 'button';
          opt.id = `mac-ru-nav-opt-${idx}`;
          opt.className = 'mac-ru-nav-option' + (idx === 0 ? ' is-active' : '');
          opt.setAttribute('role', 'option');
          opt.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');

          const titleSpan = document.createElement('span');
          titleSpan.className = 'mac-ru-nav-title';
          appendHighlightedText(titleSpan, item.label, queryNorm);
          opt.appendChild(titleSpan);

          if (item.section) {
            const sectionSpan = document.createElement('span');
            sectionSpan.className = 'mac-ru-nav-section';
            appendHighlightedText(sectionSpan, item.section, queryNorm);
            opt.appendChild(sectionSpan);
          }

          opt.addEventListener('mouseenter', () => {
            activeIndex = idx;
            updateHighlight();
          });

          opt.addEventListener('mousedown', (e) => {
            e.preventDefault();
            e.stopPropagation();
            void selectItem(input, navRoot, item);
          });

          frag.appendChild(opt);
        });
      }

      el.replaceChildren(frag);
      el.hidden = false;
    }

    function handleQueryUpdate(input) {
      if (isSelecting || !isEnabled()) {
        hideOverlay();
        return;
      }

      const navRoot = input.closest('[class*="Navigation__wrapNav"]') || input.closest('#rightSideMenu');
      if (!navRoot) return;

      activeInput = input;
      activeNavRoot = navRoot;

      const val = input.value || '';
      const trimmed = val.trim();

      if (!trimmed) {
        hideOverlay();
        refreshCache(navRoot, input);
        return;
      }

      // Let Maccabi handle native Hebrew queries untouched
      if (HEBREW_RE.test(trimmed)) {
        hideOverlay();
        return;
      }

      if (cachedItems.length === 0) {
        refreshCache(navRoot, null);
      }

      const matches = searchMenuItems(cachedItems, trimmed);
      renderOverlay(input, navRoot, trimmed, matches);
    }

    document.addEventListener(
      'focusin',
      (e) => {
        if (!isEnabled()) return;
        const target = e.target;
        if (!isNavSearchInput(target)) return;
        const navRoot = target.closest('[class*="Navigation__wrapNav"]') || target.closest('#rightSideMenu');
        activeInput = target;
        activeNavRoot = navRoot;
        refreshCache(navRoot, target);
      },
      true
    );

    document.addEventListener(
      'input',
      (e) => {
        const target = e.target;
        if (!isNavSearchInput(target)) return;
        handleQueryUpdate(target);
      },
      true
    );

    document.addEventListener(
      'keydown',
      (e) => {
        if (!activeInput || e.target !== activeInput) return;

        if (e.key === 'Escape') {
          if ((overlayEl && !overlayEl.hidden) || activeInput.value) {
            e.preventDefault();
            e.stopPropagation();
            hideOverlay();
            const inputToBlur = activeInput;
            const navRootToClear = activeNavRoot;
            void (async () => {
              await clearSearchInput(inputToBlur, navRootToClear);
              if (inputToBlur?.isConnected) inputToBlur.blur();
            })();
          }
          return;
        }

        if (!overlayEl || overlayEl.hidden) return;

        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (currentMatches.length > 0) {
            activeIndex = (activeIndex + 1) % currentMatches.length;
            updateHighlight();
          }
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (currentMatches.length > 0) {
            activeIndex = (activeIndex - 1 + currentMatches.length) % currentMatches.length;
            updateHighlight();
          }
        } else if (e.key === 'Enter') {
          if (e.isComposing || e.keyCode === 229) return;
          if (activeIndex >= 0 && currentMatches[activeIndex]) {
            e.preventDefault();
            e.stopPropagation();
            void selectItem(activeInput, activeNavRoot, currentMatches[activeIndex]);
          }
        }
      },
      true
    );

    // Sync with Maccabi's native clear (×) button & make label/icon focus the search input reliably
    document.addEventListener(
      'click',
      (e) => {
        const clearBtn = e.target?.closest?.('[class*="Navigation__disableBtn"]');
        if (clearBtn) {
          void (async () => {
            await nextFrame();
            if (!activeInput || !activeInput.value.trim()) {
              hideOverlay();
              if (activeNavRoot) refreshCache(activeNavRoot, activeInput);
            }
          })();
          return;
        }

        const labelOrIcon = e.target?.closest?.(
          '[class*="Navigation__autocompleteLabel"], [class*="Navigation__autoCompleteIconClassName"]'
        );
        if (labelOrIcon) {
          const group = labelOrIcon.closest('[class*="Navigation__autocompleteInputGroup"]');
          const input = group?.querySelector('input[class*="Navigation__autocompleteInput"]');
          if (input && document.activeElement !== input) {
            input.focus();
          }
        }
      },
      true
    );

    let repositionRafId = 0;
    const repositionIfVisible = () => {
      if (!overlayEl || overlayEl.hidden || !activeInput || !activeNavRoot) return;
      if (repositionRafId) return;
      repositionRafId = requestAnimationFrame(() => {
        repositionRafId = 0;
        if (!overlayEl || overlayEl.hidden || !activeInput || !activeNavRoot) return;
        if (!activeInput.isConnected || !activeInput.value.trim()) {
          hideOverlay();
          return;
        }
        positionOverlay(activeInput, activeNavRoot);
      });
    };

    window.addEventListener('resize', repositionIfVisible, { passive: true });

    return Object.freeze({ hideOverlay });
  }

  ns.content.initNavSearch = initNavSearch;
})();
