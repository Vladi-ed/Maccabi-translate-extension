(() => {
  'use strict';

  const ns = (globalThis.MaccabiRu = globalThis.MaccabiRu || {});
  ns.core = ns.core || {};

  const { HEBREW_RE, normalizeKey, buildNormalizedMap } = ns.core;
  const NAME_WORDS = buildNormalizedMap(ns.data.DOCTOR_NAMES);

  const LETTER_MAP = Object.freeze({
    ג: 'г',
    ד: 'д',
    ז: 'з',
    ח: 'х',
    ט: 'т',
    י: 'и',
    ך: 'х',
    ל: 'л',
    מ: 'м',
    ם: 'м',
    נ: 'н',
    ן: 'н',
    ס: 'с',
    ע: 'а',
    ף: 'ф',
    צ: 'ц',
    ץ: 'ц',
    ק: 'к',
    ר: 'р',
    ש: 'ш',
    ת: 'т'
  });

  function capitalize(str) {
    if (!str) return str;
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  function transliterateHebrewWord(rawWord) {
    if (!rawWord) return rawWord;
    const word = normalizeKey(rawWord);
    if (!word) return rawWord;

    // Handle hyphenated names like בר-לב
    if (word.includes('-')) {
      return word.split('-').map(transliterateHebrewWord).join('-');
    }

    if (NAME_WORDS.has(word)) {
      return NAME_WORDS.get(word);
    }

    // Rule-based phonetic Hebrew -> Russian transliteration fallback
    let out = '';
    const len = word.length;
    for (let i = 0; i < len; i++) {
      const ch = word[i];
      const next = word[i + 1] || '';

      // Apostrophe digraphs: צ', ג', ז'
      if (next === "'") {
        if (ch === 'צ') { out += 'ч'; i++; continue; }
        if (ch === 'ג') { out += 'дж'; i++; continue; }
        if (ch === 'ז') { out += 'ж'; i++; continue; }
      }

      // Common Slavic surname endings: סקי -> ский, צקי -> цкий
      if (ch === 'ס' && word.slice(i) === 'סקי') {
        out += 'ский';
        break;
      }
      if (ch === 'צ' && word.slice(i) === 'צקי') {
        out += 'цкий';
        break;
      }

      // Double letters
      if (ch === 'ו' && next === 'ו') { out += 'в'; i++; continue; }
      if (ch === 'י' && next === 'י') {
        out += i === len - 2 ? 'ий' : 'ей';
        i++;
        continue;
      }

      // Position-dependent letters
      if (ch === 'א') {
        // Silent carrier before ו/י at word start (אולגה, איגור)
        if (!(i === 0 && (next === 'ו' || next === 'י'))) {
          out += 'а';
        }
        continue;
      }
      if (ch === 'ב') { out += i === 0 ? 'б' : 'в'; continue; }
      if (ch === 'ה') { out += i === len - 1 ? 'а' : 'х'; continue; }
      if (ch === 'ו') { out += i === 0 ? 'в' : 'о'; continue; }
      if (ch === 'כ') { out += i === 0 ? 'к' : 'х'; continue; }
      if (ch === 'פ') { out += i === 0 ? 'п' : 'ф'; continue; }

      out += LETTER_MAP[ch] ?? ch;
    }

    return capitalize(out);
  }

  function transliterateHebrewName(rawName) {
    const cleaned = normalizeKey(rawName);
    if (!cleaned) return rawName;
    return cleaned
      .split(/\s+/)
      .map((part) => (HEBREW_RE.test(part) ? transliterateHebrewWord(part) : part))
      .join(' ');
  }

  ns.core.NAME_WORDS = NAME_WORDS;
  ns.core.transliterateHebrewWord = transliterateHebrewWord;
  ns.core.transliterateHebrewName = transliterateHebrewName;
})();
