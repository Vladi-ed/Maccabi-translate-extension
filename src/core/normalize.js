(() => {
  'use strict';

  const ns = (globalThis.MaccabiRu = globalThis.MaccabiRu || {});
  ns.core = ns.core || {};

  const HEBREW_RE = /[\u0590-\u05FF]/;
  const TRAILING_LINE_PUNCTUATION_RE = /([?!:.,)»"])(?=\n|$)/g;

  function normalizeKey(str) {
    if (!str) return '';
    return str
      .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '') // strip bidi control marks
      .replace(/\u00A0/g, ' ') // non-breaking space -> space
      .replace(/[\u05F4\u201C\u201D]/g, '"') // gershayim / smart quotes -> "
      .replace(/[\u05F3\u2018\u2019]/g, "'") // geresh / smart apostrophe -> '
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Preserves original leading/trailing whitespace and appends an LRM (\u200E)
   * after trailing punctuation (?, !, :, .) on each line so it stays on the
   * right side of Russian LTR text inside RTL containers.
   */
  function wrapWhitespace(rawText, translated) {
    const bidiSafe = translated.replace(TRAILING_LINE_PUNCTUATION_RE, '$1\u200E');
    const leadMatch = rawText.match(/^(\s*)/);
    const trailMatch = rawText.match(/(\s*)$/);
    let lead = leadMatch ? leadMatch[1] : '';
    let trail = trailMatch ? trailMatch[1] : '';
    if (translated.includes('\n')) {
      lead = lead.replace(/[\r\n]+/g, '');
      trail = trail.replace(/[\r\n]+/g, '');
    }
    return `${lead}${bidiSafe}${trail}`;
  }

  function buildNormalizedMap(rawObject) {
    const map = new Map();
    for (const [rawKey, value] of Object.entries(rawObject)) {
      const key = normalizeKey(rawKey);
      if (key) {
        map.set(key, value);
      }
    }
    return map;
  }

  function buildSpecialtiesIndex(specialtyKeys, keywordsByKey, dictionary, fieldIdsByKey) {
    return Object.freeze(
      specialtyKeys.map((he) => {
        const key = normalizeKey(he);
        const ru = dictionary.get(key) || he;
        const keywords = keywordsByKey[he] || '';
        const searchText = `${ru} ${keywords}`.toLowerCase().replace(/ё/g, 'е');
        const words = Object.freeze(searchText.split(/[\s\-–—/(),.«»"]+/).filter(Boolean));
        const fieldId = fieldIdsByKey?.[he] || '';
        return Object.freeze({ he: key, ru, searchText, words, fieldId });
      })
    );
  }

  ns.core.HEBREW_RE = HEBREW_RE;
  ns.core.normalizeKey = normalizeKey;
  ns.core.wrapWhitespace = wrapWhitespace;
  ns.core.buildNormalizedMap = buildNormalizedMap;
  ns.core.buildSpecialtiesIndex = buildSpecialtiesIndex;
})();
