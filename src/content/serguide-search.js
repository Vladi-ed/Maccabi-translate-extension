(() => {
  'use strict';

  const ns = (globalThis.MaccabiRu = globalThis.MaccabiRu || {});
  ns.content = ns.content || {};

  const { nextFrame, sleep } = ns.api;
  const { DICTIONARY, DOCTOR_SPECIALTIES, LABS_THERAPISTS_SPECIALTIES, normalizeKey } = ns.core;

  const CYRILLIC_RE = /[\u0400-\u04FF]/;
  const DROPDOWN_ID = 'mac-ru-specialty-dropdown';
  const MAX_WAIT_FRAMES = 8;

  function isSerguidePage() {
    return Boolean(
      typeof window !== 'undefined' &&
      window.location?.pathname?.toLowerCase().includes('/serguide/')
    );
  }

  function isLabsAndTherapistsPage() {
    const path = typeof window !== 'undefined' ? (window.location?.pathname || '').toLowerCase() : '';
    return path.includes('/labsandtherapists');
  }

  function getSectionConfig() {
    if (isLabsAndTherapistsPage() && LABS_THERAPISTS_SPECIALTIES?.length) {
      return {
        primary: LABS_THERAPISTS_SPECIALTIES,
        secondary: DOCTOR_SPECIALTIES,
        secondaryPath: '/serguide/heb/doctors/',
        secondaryLabel: 'Раздел «Врачи» ↗'
      };
    }
    return {
      primary: DOCTOR_SPECIALTIES,
      secondary: LABS_THERAPISTS_SPECIALTIES || [],
      secondaryPath: '/serguide/heb/labsandtherapists/',
      secondaryLabel: 'Раздел «Лаборатории, центры и специалисты» ↗'
    };
  }

  function buildCrossSectionUrl(sectionPath, fieldId) {
    const target = new URL(sectionPath, window.location.origin);
    const currentParams = new URLSearchParams(window.location.search);
    if (fieldId) {
      target.searchParams.set('Field', fieldId);
    }
    for (const key of ['os', 'relative', 'onlinegoback']) {
      if (currentParams.has(key)) {
        target.searchParams.set(key, currentParams.get(key));
      }
    }
    return target.toString();
  }

  function isSpecialtyInput(el) {
    if (!el || el.tagName !== 'INPUT') return false;
    if (el.id === 'serviceType') return true;
    if (el.id === 'type') {
      const dialog = el.closest('[role="dialog"]');
      return Boolean(dialog?.querySelector('.popUpList'));
    }
    return false;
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

  function normalizeQuery(str) {
    return (str || '').trim().toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ');
  }

  function scoreItem(item, norm, tokens) {
    if (!tokens.every((t) => item.searchText.includes(t))) return 0;

    const ruLower = item.ru.toLowerCase().replace(/ё/g, 'е');
    if (ruLower.startsWith(norm)) return 4;

    const words = item.words || item.searchText.split(/[\s\-–—/(),.«»"]+/).filter(Boolean);
    if (tokens.every((t) => words.some((w) => w.startsWith(t)))) return 3;
    if (ruLower.includes(norm)) return 2;
    return 1;
  }

  function searchSpecialties(query) {
    const norm = normalizeQuery(query);
    if (!norm) return [];
    const tokens = norm.split(' ').filter(Boolean);

    const { primary, secondary, secondaryPath, secondaryLabel } = getSectionConfig();
    const primaryHeSet = new Set(primary.map((item) => item.he));
    const scored = [];

    for (const item of primary) {
      const score = scoreItem(item, norm, tokens);
      if (!score) continue;
      // Tier: strong primary (4) > strong cross-section (3) > weak primary (2) > weak cross-section (1)
      const tier = score >= 3 ? 4 : 2;
      scored.push({ item, score, tier });
    }

    for (const item of secondary) {
      if (primaryHeSet.has(item.he)) continue;
      const score = scoreItem(item, norm, tokens);
      if (!score) continue;
      const tier = score >= 3 ? 3 : 1;
      scored.push({
        item: {
          ...item,
          crossSection: true,
          sectionPath: secondaryPath,
          sectionLabel: secondaryLabel
        },
        score,
        tier
      });
    }

    scored.sort(
      (a, b) =>
        b.tier - a.tier ||
        b.score - a.score ||
        Number(a.item.ru.includes('—')) - Number(b.item.ru.includes('—')) ||
        a.item.ru.localeCompare(b.item.ru, 'ru')
    );
    return scored.slice(0, 12).map((entry) => entry.item);
  }

  function dispatchSyntheticClick(el) {
    el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  }

  async function waitForMatch(finder, maxFrames = MAX_WAIT_FRAMES) {
    for (let frame = 0; frame <= maxFrames; frame++) {
      const match = finder();
      if (match) return match;
      await nextFrame();
    }
    return null;
  }

  function findReactSelectOption(hebrewTarget) {
    const options = document.querySelectorAll(
      '#react-select-Field_select--list .Select-option, .Select-menu .Select-option'
    );
    const heNorm = normalizeKey(hebrewTarget);
    const ruTarget = DICTIONARY.get(heNorm);
    const ruNorm = ruTarget ? normalizeKey(ruTarget) : null;

    for (const opt of options) {
      const optText = normalizeKey(opt.textContent || '');
      if (optText === heNorm || (ruNorm && optText === ruNorm)) {
        return opt;
      }
    }
    return null;
  }

  function findModalSpecialtyLabel(dialog, item) {
    const labels = dialog.querySelectorAll('.popUpList .lblRadio');
    const heNorm = normalizeKey(item.he);
    const ruNorm = normalizeKey(item.ru);

    for (const lbl of labels) {
      const textEl = lbl.querySelector('.CenterImg');
      const txt = normalizeKey(textEl ? textEl.textContent : lbl.textContent);
      if (txt === heNorm || txt === ruNorm) {
        return lbl;
      }
    }
    return null;
  }

  /**
   * Russian specialty search bridge for Maccabi Serguide (/serguide/heb/doctors/).
   * Feeds the exact Hebrew specialty into React's controlled input and selects
   * the native option so Maccabi's internal numeric IDs work unchanged.
   */
  function initSerguideSearch({ isEnabled }) {
    if (!isSerguidePage()) {
      return Object.freeze({ hideDropdown() {} });
    }

    const supportsPopover =
      typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover');

    let activeInput = null;
    let dropdownEl = null;
    let currentMatches = [];
    let activeIndex = -1;
    let isSelecting = false;
    let repositionRafId = 0;

    function isDropdownOpen() {
      if (!dropdownEl?.isConnected) return false;
      if (supportsPopover) {
        return dropdownEl.matches(':popover-open');
      }
      return !dropdownEl.hidden;
    }

    function ensureDropdown() {
      if (dropdownEl?.isConnected) return dropdownEl;
      dropdownEl = document.createElement('div');
      dropdownEl.id = DROPDOWN_ID;
      dropdownEl.setAttribute('role', 'listbox');
      dropdownEl.setAttribute('aria-label', 'Выбор специализации на русском');
      if (supportsPopover) {
        dropdownEl.setAttribute('popover', 'manual');
      } else {
        dropdownEl.hidden = true;
      }
      document.body.appendChild(dropdownEl);
      return dropdownEl;
    }

    function showDropdownEl() {
      if (!dropdownEl?.isConnected) return;
      if (supportsPopover) {
        if (!dropdownEl.matches(':popover-open')) {
          try {
            dropdownEl.showPopover();
          } catch (_err) {
            dropdownEl.hidden = false;
          }
        }
      } else {
        dropdownEl.hidden = false;
      }
    }

    function hideDropdown() {
      if (repositionRafId) {
        cancelAnimationFrame(repositionRafId);
        repositionRafId = 0;
      }
      if (dropdownEl) {
        if (supportsPopover) {
          if (dropdownEl.isConnected && dropdownEl.matches(':popover-open')) {
            try {
              dropdownEl.hidePopover();
            } catch (_err) {
              // Ignore if already dismissed
            }
          }
        } else {
          dropdownEl.hidden = true;
        }
        dropdownEl.replaceChildren();
      }
      currentMatches = [];
      activeIndex = -1;
    }

    function positionDropdown(input) {
      if (!dropdownEl || !input?.isConnected) return;
      const anchor =
        (input.id === 'serviceType' && input.closest('.Select-control')) || input;
      const rect = anchor.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) {
        hideDropdown();
        return;
      }

      const gap = 4;
      const margin = 8;
      const maxH = 300;
      const viewportW = window.innerWidth;
      const viewportH = window.innerHeight;
      const width = Math.min(Math.max(rect.width, 280), Math.max(160, viewportW - margin * 2));
      const clampedLeft = Math.max(margin, Math.min(rect.left, viewportW - width - margin));

      const spaceBelow = viewportH - rect.bottom - gap - margin;
      const spaceAbove = rect.top - gap - margin;
      const flipUp = spaceBelow < 180 && spaceAbove > spaceBelow;

      dropdownEl.style.width = `${Math.round(width)}px`;

      if (supportsPopover) {
        dropdownEl.style.left = `${Math.round(clampedLeft)}px`;
        if (flipUp) {
          dropdownEl.style.top = 'auto';
          dropdownEl.style.bottom = `${Math.round(viewportH - rect.top + gap)}px`;
          dropdownEl.style.maxHeight = `${Math.min(maxH, Math.max(120, Math.floor(spaceAbove)))}px`;
          dropdownEl.dataset.placement = 'top';
        } else {
          dropdownEl.style.bottom = 'auto';
          dropdownEl.style.top = `${Math.round(rect.bottom + gap)}px`;
          dropdownEl.style.maxHeight = `${Math.min(maxH, Math.max(120, Math.floor(spaceBelow)))}px`;
          dropdownEl.dataset.placement = 'bottom';
        }
      } else {
        dropdownEl.style.left = `${Math.round(clampedLeft + window.scrollX)}px`;
        if (flipUp) {
          const h = Math.min(maxH, Math.max(120, Math.floor(spaceAbove)));
          dropdownEl.style.maxHeight = `${h}px`;
          dropdownEl.style.top = `${Math.max(margin, Math.round(rect.top + window.scrollY - gap - h))}px`;
          dropdownEl.dataset.placement = 'top';
        } else {
          dropdownEl.style.maxHeight = `${Math.min(maxH, Math.max(120, Math.floor(spaceBelow)))}px`;
          dropdownEl.style.top = `${Math.round(rect.bottom + window.scrollY + gap)}px`;
          dropdownEl.dataset.placement = 'bottom';
        }
      }
    }

    function updateHighlight() {
      if (!dropdownEl) return;
      const rows = dropdownEl.querySelectorAll('.mac-ru-spec-option');
      rows.forEach((row, idx) => {
        const isActive = idx === activeIndex;
        row.classList.toggle('is-active', isActive);
        row.setAttribute('aria-selected', isActive ? 'true' : 'false');
        if (isActive) {
          row.scrollIntoView({ block: 'nearest' });
        }
      });
    }

    async function selectSpecialty(input, item) {
      isSelecting = true;
      hideDropdown();

      try {
        if (item.crossSection && item.sectionPath) {
          window.location.assign(buildCrossSectionUrl(item.sectionPath, item.fieldId));
          return;
        }

        if (input.id === 'serviceType') {
          input.focus();
          setReactInputValue(input, item.he);
          await nextFrame();
          const option = await waitForMatch(() => findReactSelectOption(item.he));
          if (option) {
            dispatchSyntheticClick(option);
          }
          return;
        }

        if (input.id === 'type') {
          const dialog = input.closest('[role="dialog"]');
          input.focus();
          setReactInputValue(input, item.he);
          if (!dialog) return;

          await nextFrame();
          const label = await waitForMatch(() => findModalSpecialtyLabel(dialog, item));
          if (label) {
            const checkbox = label.querySelector('input[type="checkbox"]');
            (checkbox || label).click();

            const modalInput = dialog.querySelector('input#type');
            if (modalInput) {
              await sleep(50);
              setReactInputValue(modalInput, '');
            }
          }
        }
      } finally {
        isSelecting = false;
      }
    }

    function renderDropdown(input, matches) {
      const el = ensureDropdown();
      currentMatches = matches;
      activeIndex = matches.length > 0 ? 0 : -1;

      const frag = document.createDocumentFragment();

      if (matches.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'mac-ru-spec-empty';
        empty.setAttribute('role', 'status');
        empty.textContent = 'Специализация не найдена';
        frag.appendChild(empty);
      } else {
        matches.forEach((item, idx) => {
          const opt = document.createElement('div');
          opt.id = `mac-ru-spec-opt-${idx}`;
          opt.className = 'mac-ru-spec-option' + (idx === 0 ? ' is-active' : '');
          opt.setAttribute('role', 'option');
          opt.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');

          const ruSpan = document.createElement('span');
          ruSpan.className = 'mac-ru-spec-ru';
          ruSpan.textContent = item.ru;

          const heSpan = document.createElement('span');
          heSpan.className = 'mac-ru-spec-he';
          heSpan.textContent = item.he;

          opt.append(ruSpan, heSpan);

          if (item.crossSection && item.sectionLabel) {
            const badge = document.createElement('span');
            badge.className = 'mac-ru-spec-cross';
            badge.textContent = item.sectionLabel;
            opt.append(badge);
          }

          opt.addEventListener('mouseenter', () => {
            activeIndex = idx;
            updateHighlight();
          });

          // Use mousedown so React input doesn't blur before selection runs
          opt.addEventListener('mousedown', (e) => {
            e.preventDefault();
            e.stopPropagation();
            void selectSpecialty(input, item);
          });

          frag.appendChild(opt);
        });
      }

      el.replaceChildren(frag);
      positionDropdown(input);
      showDropdownEl();
    }

    document.addEventListener(
      'input',
      (e) => {
        if (isSelecting || !isEnabled()) {
          hideDropdown();
          return;
        }
        const target = e.target;
        if (!isSpecialtyInput(target)) return;

        activeInput = target;
        const val = target.value || '';
        if (!val.trim() || !CYRILLIC_RE.test(val)) {
          hideDropdown();
          return;
        }

        renderDropdown(target, searchSpecialties(val));
      },
      true
    );

    document.addEventListener(
      'keydown',
      (e) => {
        if (!isDropdownOpen() || !activeInput) return;
        if (e.target !== activeInput) return;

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
            void selectSpecialty(activeInput, currentMatches[activeIndex]);
          }
        } else if (e.key === 'Escape') {
          e.preventDefault();
          hideDropdown();
        }
      },
      true
    );

    document.addEventListener(
      'pointerdown',
      (e) => {
        if (!isDropdownOpen()) return;
        if (dropdownEl?.contains(e.target) || e.target === activeInput) return;
        hideDropdown();
      },
      true
    );

    document.addEventListener(
      'focusout',
      (e) => {
        if (e.target !== activeInput || !isDropdownOpen()) return;
        if (e.relatedTarget && dropdownEl?.contains(e.relatedTarget)) return;
        if (e.relatedTarget) {
          if (!isSelecting) hideDropdown();
          return;
        }
        void (async () => {
          await nextFrame();
          if (!isSelecting && document.activeElement !== activeInput) {
            hideDropdown();
          }
        })();
      },
      true
    );

    const repositionIfVisible = (e) => {
      if (!isDropdownOpen() || !activeInput) return;
      if (e?.type === 'scroll' && e.target === dropdownEl) return;
      if (repositionRafId) return;
      repositionRafId = requestAnimationFrame(() => {
        repositionRafId = 0;
        if (isDropdownOpen() && activeInput) {
          positionDropdown(activeInput);
        }
      });
    };

    window.addEventListener('resize', repositionIfVisible, { passive: true });
    window.addEventListener('scroll', repositionIfVisible, { capture: true, passive: true });

    return Object.freeze({ hideDropdown });
  }

  ns.content.searchSpecialties = searchSpecialties;
  ns.content.initSerguideSearch = initSerguideSearch;
})();
