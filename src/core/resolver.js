(() => {
  'use strict';

  const ns = (globalThis.MaccabiRu = globalThis.MaccabiRu || {});
  ns.core = ns.core || {};

  const {
    HEBREW_RE,
    normalizeKey,
    wrapWhitespace,
    buildNormalizedMap,
    buildSpecialtiesIndex,
    transliterateHebrewName
  } = ns.core;

  const DICTIONARY = buildNormalizedMap(ns.data.UI_PHRASES);
  const DOCTOR_SPECIALTIES = buildSpecialtiesIndex(
    ns.data.SERGUIDE_SPECIALTY_KEYS,
    ns.data.SPECIALTY_KEYWORDS,
    DICTIONARY,
    ns.data.DOCTOR_FIELD_IDS
  );
  const LABS_THERAPISTS_SPECIALTIES = buildSpecialtiesIndex(
    ns.data.SERGUIDE_LABS_THERAPISTS_KEYS || [],
    ns.data.LABS_THERAPISTS_KEYWORDS || {},
    DICTIONARY,
    ns.data.LABS_THERAPISTS_FIELD_IDS
  );

  const DOCTOR_TITLE_RE =
    /^(ד(?:"|''|')?ר'?|פרופ'?)\s+(?:\(\.?Ph\.?D\.?\)\s+)?([\u0590-\u05FF][\u0590-\u05FF\s'"-]{1,60}?)(?:\s+מ\.ר\.?\s*(\d+))?$/i;
  const DOCTOR_PHD_RE = /\(\.?Ph\.?D\.?\)/i;
  const HONORIFIC_NAME_RE =
    /^(?:גב'|מר)\s+([\u0590-\u05FF][\u0590-\u05FF'"-]{1,25}(?:\s+[\u0590-\u05FF][\u0590-\u05FF'"-]{1,25}){0,3})$/;
  const DOCTOR_WITH_SPECIALTY_RE =
    /^(ד(?:"|''|')?ר'?|פרופ'?)\s+([\u0590-\u05FF][\u0590-\u05FF\s'"-]{1,50})\s*,\s*(.+)$/;
  const HEBREW_MONTH_YEAR_RE =
    /^(ינואר|פברואר|מרץ|מרס|אפריל|מאי|יוני|יולי|אוגוסט|ספטמבר|אוקטובר|נובמבר|דצמבר)\s+(\d{4})$/;
  const HEBREW_MONTHS_RU = Object.freeze({
    ינואר: 'Январь',
    פברואר: 'Февраль',
    מרץ: 'Март',
    מרס: 'Март',
    אפריל: 'Апрель',
    מאי: 'Май',
    יוני: 'Июнь',
    יולי: 'Июль',
    אוגוסט: 'Август',
    ספטמבר: 'Сентябрь',
    אוקטובר: 'Октябрь',
    נובמבר: 'Ноябрь',
    דצמבר: 'Декабрь'
  });
  const NEAREST_APPT_RE = /^התור הפנוי הקרוב:\s*(.+)$/;
  const SERGUIDE_NEAREST_APPT_RE = /^תור פנוי קרוב\s+(.+)$/;
  const SLOTS_FOR_DAY_PICKTIME_RE = /^תורים פנויים ל(יום\s+.+|שבת\s+.+)$/;
  const SERGUIDE_RESULTS_COUNT_RE =
    /^נמצאו\s+(\d+)\s+תוצאות חיפוש(?:\s+רופאים)?(?:\s+בתחום:\s*(.+))?$/;
  const SERGUIDE_DOCTORS_COUNT_RE = /^נמצאו\s+(\d+)\s+רופאי\s+(.+)$/;
  const SERGUIDE_DOCTOR_CATEGORY_RE = /^רופאי\s+(.+)$/;
  const DOCTOR_EXPERT_IN_RE = /^מומח(?:ה|ית)\s+ב(.+)$/;
  const SERGUIDE_PAGES_RE = /^(\d+)\s+מתוך\s+(\d+)\s+עמודים$/;
  const SERGUIDE_GO_TO_PAGE_RE = /^מעבר לדף תוצאות\s*(\d+)$/;
  const VISIT_SUMMARY_DOCTOR_RE = /^סיכום ביקור\s+אצל\s+(.+)$/;
  const APPOINTMENT_BOOKED_FOR_DOCTOR_RE =
    /^תור\s+ל(ד(?:"|''|')?ר'?|פרופ'?)\s+([\u0590-\u05FF][\u0590-\u05FF\s'"-]{1,60}?)\s+זומן בהצלחה$/i;
  const APPOINTMENT_FOR_DOCTOR_RE =
    /^תור\s+ל(ד(?:"|''|')?ר'?|פרופ'?)\s+([\u0590-\u05FF][\u0590-\u05FF\s'"-]{1,60})$/i;
  const APPOINTMENT_SUMMARY_LINE_RE =
    /^תור\s+(.+?),\s+(.+?)\s+ב(יום\s+.+|שבת\s+.+?)\s+בשעה\s+(\d{1,2}:\d{2})$/;
  const REFERRING_DOCTOR_INLINE_RE =
    /^(.*?)?(רופא מפנה\s*:)\s*([\u0590-\u05FF][\u0590-\u05FF\s'"-]{1,60})$/;
  const REFERRAL_PREFIX_RE = /^הפניה\s*[-–—]\s*(.+)$/;
  const NO_REFERRAL_NEEDED_RE =
    /^לרופא\/ה בתחום\s+(.+?)\s+לא צריך הפניה,\s*אפשר לזמן תור כבר עכשיו$/;
  const SPECIALIST_CONSULT_RE = /^התייעצות מומחה\s*[-–—]\s*(.+)$/;
  const REFUND_PREFIX_RE = /^בקשה להחזר עבור\s*[-–—]\s*(.+)$/;
  const FILE_ACTION_PREFIX_RE = /^(מחק קובץ|פתח קובץ)\s*:\s*(.+)$/;
  const MESSAGES_COUNT_RE = /^(\d+)\s+הודע(?:ה|ות)$/;
  const FOLLOWUP_APPTS_COUNT_RE = /^(\d+)\s+תור(?:י)?\s+המשך$/;
  const FOLLOWED_TESTS_COUNT_RE = /^בדיקות במעקב שלי\s*\((\d+)\)$/;
  const UNREAD_FILTER_COUNT_RE = /^הציגו לי רק הודעות שלא קראתי או לא אישרתי\s*\((\d+)\)$/;
  const PENDING_UNREAD_POPUP_RE =
    /^ממתינ(?:ה|ות)\s+לך\s+(\d+)\s+הודע(?:ה|ות)\s+שלא\s+אושרו\s+ו\/או\s+נקראו\.\s*צפייה\s+בהודעות\s+של\s+בני\s+משפחה\s+תעביר\s+אותך\s+לאזור\s+האישי\s+שלהם$/;
  const SHOWING_DETAILS_RE = /^מציג פרטים של\s+(.+)$/;
  const VACCINATIONS_FOR_RE = /^חיסונים עבור\s+(.+)$/;
  const CANCEL_APPOINTMENT_FOR_RE = /^האם לבטל את התור של\s+(.+?)\??$/;
  const TIME_AT_RE = /^(בשעה|שעה)\s+(\d{1,2}:\d{2})$/;
  const TIVI_DATE_TIME_RE = /^בתאריך\s+([\d./-]+)\s*,?\s*בשעה\s+(\d{1,2}:\d{2})$/;
  const TIVI_DURATION_RE = /^עד\s+(\d+)\s+דקות$/;
  const TIVI_SHOW_MORE_RE = /^הצג עוד\s+(\d+)$/;
  const TIVI_ACTION_FOR_RE = /^(ביטול תור|שינוי מועד)\s+ל-(.+)$/;
  const TIVI_REMAINING_BENEFIT_RE = /^נותרו\s+(\d+)\s+טיפולים\s+מהטבת\s+(.+?)\s+עד\s+ל\s*([\d./-]+)$/;
  const TIVI_DISCOUNT_PLAN_RE = /^הנחה\s+לבעלי\s+(.+?)\s+כ\s*(\d+%)$/;
  const TIVI_CONSULT_EXPIRED_RE = /^תוקף הייעוץ הרפואי שלך(?:\s+במכבי טבעי)?\s+פג\s+ב-?\s*([\d./-]+)(\.?)$/;
  const TIVI_BOOK_UNTIL_RE = /^תוכל\/י להמשיך לקבוע תורים לכל המאוחר עד\s+([\d./-]+)(\.?)$/;
  const TIVI_SLOTS_FOR_DAY_RE =
    /^תורים פנויים ליום\s+([\u0590-\u05FF]+)\s+([\d./-]+)\s+אצל\s+המטפל(?:ת)?\s+(.+)$/;
  const TIVI_BENEFIT_PLAN_RE = /^הטבת\s+(.+?)\s+ל\s*(\d+)\s+טיפולים$/;
  const TIVI_CLINIC_INLINE_RE = /^מרפאה:\s*(.+)$/;
  const TIVI_DURATION_INLINE_RE = /^משך טיפול:\s*עד\s+(\d+)\s+דקות$/;
  const TIVI_THERAPIST_INLINE_RE = /^שם מטפל(?:ת)?:\s*(.+)$/;
  const TIVI_APPOINTMENT_DATE_INLINE_RE =
    /^תאריך התור:\s*יום\s+([\u0590-\u05FF]+)\s*,?\s*([\d./-]+(?:\s+\d{1,2}:\d{2})?)$/;
  const TIVI_GREETING_RE = /^היי\s+([\u0590-\u05FF'"-]+)\s*(,?)$/;
  const DENT_DAY_DATE_RE = /^יום\s+([\u0590-\u05FF]+)\s*,\s*([\d./-]+)$/;
  const DENT_UNAVAILABLE_SUFFIX_RE = /^(.+?)\s*[-–—]\s*לא זמין$/;
  const DENT_CLINIC_PREFIX_RE = /^במרפאת מכבידנט\s*:?\s*(.+)$/;
  const DENT_IN_CLINIC_RE = /^(.+?)\s+במרפאת\s+(.+)$/;
  const DENT_VIDEO_SUFFIX_RE = /^(.+?)\s+בשיחת וידאו$/;
  const DENT_FROM_PRICE_RE = /^החל מ-?\s*₪?\s*(\d[\d,]*)\s*₪?$/;
  const DENT_DISCOUNT_PCT_RE = /^(עד\s+)?(\d+%)\s+הנחה(?:\s*\((.+)\))?$/;
  const PLAN_PRICE_RE = /^(מכבי שלי|מכבי זהב|מכבי כסף):\s*(\d[\d,]*)\s*ש"ח$/;
  const PHARM_MORE_COUNT_RE = /^עוד\s*\((\d+)\)$/;
  const PHARM_VALID_UNTIL_STOCK_RE =
    /^בתוקף עד\s+([\d./-]+)\s+או עד גמר המלאי,?\s*המוקדם מביניהם\.?$/;
  const PHARM_VALID_UNTIL_RE = /^בתוקף עד\s+([\d./-]+)(\.?)$/;
  const PHARM_SECOND_DISCOUNT_RE = /^השני ב-?\s*(\d+%)\s+הנחה$/;
  const PHARM_ITEMS_COUNT_RE = /^(\d+)\s+פריטים$/;
  const PHARM_SEARCH_TITLE_RE = /^תוצאות חיפוש ל(.+)$/;
  const HEBREW_WEEKDAYS_RU = Object.freeze({
    ראשון: 'вс',
    שני: 'пн',
    שלישי: 'вт',
    רביעי: 'ср',
    חמישי: 'чт',
    שישי: 'пт',
    שבת: 'сб'
  });
  const UPDATED_TO_DATE_RE = /^המידע מעודכן לתאריך\s+([\d./-]+)(\.?)$/;
  const IMAGING_PERFORMED_SEPARATELY_RE = /^הצילום בוצע ב-?\s*([\d./-]+)\s+ומוצג בנפרד$/;
  const LEADING_PIPE_RE = /^(\|\s*)(.+)$/;
  const TITLE_WITH_MEMBER_RE =
    /^(.+?)\s+[-–—]\s+([\u0590-\u05FF][\u0590-\u05FF'"-]{1,25}(?:\s+[\u0590-\u05FF][\u0590-\u05FF'"-]{1,25}){0,2})$/;

  function pluralRu(n, one, few, many) {
    const abs = Math.abs(n) % 100;
    const mod10 = abs % 10;
    if (abs > 10 && abs < 20) return many;
    if (mod10 === 1) return one;
    if (mod10 >= 2 && mod10 <= 4) return few;
    return many;
  }
  const PURE_HEBREW_NAME_RE =
    /^[\u0590-\u05FF][\u0590-\u05FF'"-]{1,25}(?:\s+[\u0590-\u05FF][\u0590-\u05FF'"-]{1,25}){1,3}$/;

  const DOCTOR_LABEL_KEYS = new Set([
    'רופא מפנה :',
    'רופא מפנה:',
    'רופא מפנה',
    'הרופא שלי',
    'הרופאה שלי',
    'הרופא/ה שלי',
    'שם הרופא',
    'שם הרופא:',
    'רופא:',
    'רופא',
    'שיננית:',
    'שיננית',
    'שם השיננית:',
    'שם השיננית',
    'מטפל:',
    'מטפל',
    'מטפלת:',
    'מטפלת',
    'אצל'
  ]);

  function isDoctorLabelText(raw) {
    const key = normalizeKey(raw).replace(/^[|·•\-\s]+/, '').trim();
    if (!key) return false;
    return (
      DOCTOR_LABEL_KEYS.has(key) ||
      key.endsWith('רופא מפנה :') ||
      key.endsWith('רופא מפנה:') ||
      key.endsWith('רופא מפנה')
    );
  }

  function translateDoctorTitleText(key) {
    const match = key.match(DOCTOR_TITLE_RE);
    if (!match) return null;
    const titlePrefix = match[1].startsWith('פרופ') ? 'Проф.' : 'Доктор';
    const phd = DOCTOR_PHD_RE.test(key) ? ' (Ph.D)' : '';
    const ruName = transliterateHebrewName(match[2]);
    return match[3]
      ? `${titlePrefix}${phd} ${ruName} (лиц. ${match[3]})`
      : `${titlePrefix}${phd} ${ruName}`;
  }

  /**
   * Pure translation resolver (DOM-independent, easily testable).
   * @param {string} rawText
   * @param {{ isLoginHost?: boolean, isDoctorContext?: boolean }} [options]
   * @returns {string | null}
   */
  function resolveTranslation(rawText, options = {}) {
    if (!rawText || !HEBREW_RE.test(rawText)) return null;
    const key = normalizeKey(rawText);
    if (!key) return null;

    // 1. Exact UI dictionary match
    const exactMatch = DICTIONARY.get(key);
    if (exactMatch) {
      return wrapWhitespace(rawText, exactMatch);
    }

    if (options.isLoginHost) {
      return null;
    }

    // 2. Referral title prefix: "הפניה - <exam / specialty>" (supports nested sub-parts via "-")
    const referralMatch = key.match(REFERRAL_PREFIX_RE);
    if (referralMatch) {
      const rest = normalizeKey(referralMatch[1]);
      let restTranslated = DICTIONARY.get(rest);
      if (!restTranslated && /[-–—]/.test(rest)) {
        const subParts = rest.split(/\s*[-–—]\s*/).map((part) => {
          const normPart = normalizeKey(part);
          return DICTIONARY.get(normPart) || normPart;
        });
        restTranslated = subParts.join(' — ');
      }
      return wrapWhitespace(rawText, `Направление — ${restTranslated || rest}`);
    }

    // 2a. Specialist consultation referral: "התייעצות מומחה- <specialty>"
    const specialistConsultMatch = key.match(SPECIALIST_CONSULT_RE);
    if (specialistConsultMatch) {
      const rest = normalizeKey(specialistConsultMatch[1]);
      let restTranslated =
        DICTIONARY.get(rest) || DICTIONARY.get(normalizeKey(rest.replace(/\s*[-–—]\s*/g, ' ')));
      if (!restTranslated && /[-–—]/.test(rest)) {
        const subParts = rest.split(/\s*[-–—]\s*/).map((part) => {
          const normPart = normalizeKey(part);
          return DICTIONARY.get(normPart) || normPart;
        });
        restTranslated = subParts.join(' — ');
      }
      return wrapWhitespace(rawText, `Консультация специалиста: ${restTranslated || rest}`);
    }

    // 2b. Refund request title prefix: "בקשה להחזר עבור - <category> [- <subcategory>]"
    const refundMatch = key.match(REFUND_PREFIX_RE);
    if (refundMatch) {
      const parts = refundMatch[1].split(/\s+[-–—]\s+/).map((part) => {
        const normPart = normalizeKey(part);
        return DICTIONARY.get(normPart) || normPart;
      });
      return wrapWhitespace(rawText, `Запрос на возврат — ${parts.join(' — ')}`);
    }

    // 2c. File attachment action labels: "פתח קובץ: <filename>", "מחק קובץ: <filename>"
    const fileActionMatch = key.match(FILE_ACTION_PREFIX_RE);
    if (fileActionMatch) {
      const actionRu = fileActionMatch[1] === 'מחק קובץ' ? 'Удалить файл' : 'Открыть файл';
      return wrapWhitespace(rawText, `${actionRu}: ${fileActionMatch[2]}`);
    }

    // 2d. Dynamic UI message counters
    const messagesCountMatch = key.match(MESSAGES_COUNT_RE);
    if (messagesCountMatch) {
      const count = Number(messagesCountMatch[1]);
      return wrapWhitespace(
        rawText,
        `${count} ${pluralRu(count, 'сообщение', 'сообщения', 'сообщений')}`
      );
    }

    const followupApptsMatch = key.match(FOLLOWUP_APPTS_COUNT_RE);
    if (followupApptsMatch) {
      const count = Number(followupApptsMatch[1]);
      return wrapWhitespace(
        rawText,
        `${count} ${pluralRu(count, 'повторный визит', 'повторных визита', 'повторных визитов')}`
      );
    }

    const followedTestsMatch = key.match(FOLLOWED_TESTS_COUNT_RE);
    if (followedTestsMatch) {
      return wrapWhitespace(rawText, `Отслеживаемые анализы (${followedTestsMatch[1]})`);
    }

    const unreadFilterMatch = key.match(UNREAD_FILTER_COUNT_RE);
    if (unreadFilterMatch) {
      return wrapWhitespace(
        rawText,
        `Показать только непрочитанные или неподтверждённые сообщения (${unreadFilterMatch[1]})`
      );
    }

    const pendingUnreadPopupMatch = key.match(PENDING_UNREAD_POPUP_RE);
    if (pendingUnreadPopupMatch) {
      const count = Number(pendingUnreadPopupMatch[1]);
      const verb = count % 10 === 1 && count % 100 !== 11 ? 'ожидает' : 'ожидают';
      const noun = pluralRu(
        count,
        'неподтверждённое или непрочитанное сообщение',
        'неподтверждённых или непрочитанных сообщения',
        'неподтверждённых или непрочитанных сообщений'
      );
      return wrapWhitespace(
        rawText,
        `Вас ${verb} ${count} ${noun}. Просмотр сообщений членов семьи переключит вас в их личный кабинет.`
      );
    }

    // 2e. Dynamic profile switcher, vaccinations header, time labels, updated-to-date notice
    const showingDetailsMatch = key.match(SHOWING_DETAILS_RE);
    if (showingDetailsMatch) {
      return wrapWhitespace(rawText, `Показаны данные: ${showingDetailsMatch[1]}`);
    }

    const vaccinationsForMatch = key.match(VACCINATIONS_FOR_RE);
    if (vaccinationsForMatch) {
      return wrapWhitespace(rawText, `Прививки для ${vaccinationsForMatch[1]}`);
    }

    const cancelApptForMatch = key.match(CANCEL_APPOINTMENT_FOR_RE);
    if (cancelApptForMatch) {
      return wrapWhitespace(rawText, `Отменить запись (${cancelApptForMatch[1]})?`);
    }

    const planPriceMatch = key.match(PLAN_PRICE_RE);
    if (planPriceMatch) {
      const planRu = DICTIONARY.get(normalizeKey(planPriceMatch[1])) || planPriceMatch[1];
      return wrapWhitespace(rawText, `${planRu}: ${planPriceMatch[2]} ₪`);
    }

    const timeAtMatch = key.match(TIME_AT_RE);
    if (timeAtMatch) {
      const prefixRu = timeAtMatch[1] === 'בשעה' ? 'в' : 'Время';
      return wrapWhitespace(rawText, `${prefixRu} ${timeAtMatch[2]}`);
    }

    const updatedDateMatch = key.match(UPDATED_TO_DATE_RE);
    if (updatedDateMatch) {
      return wrapWhitespace(rawText, `Данные обновлены на ${updatedDateMatch[1]}${updatedDateMatch[2]}`);
    }

    const imagingSeparatelyMatch = key.match(IMAGING_PERFORMED_SEPARATELY_RE);
    if (imagingSeparatelyMatch) {
      return wrapWhitespace(
        rawText,
        `Снимок выполнен ${imagingSeparatelyMatch[1]} и отображается отдельно`
      );
    }

    const noReferralMatch = key.match(NO_REFERRAL_NEEDED_RE);
    if (noReferralMatch) {
      const specKey = normalizeKey(noReferralMatch[1]);
      const specRu = DICTIONARY.get(specKey) || specKey;
      return wrapWhitespace(
        rawText,
        `К врачу (${specRu}) направление не нужно, можно записаться прямо сейчас`
      );
    }

    // 2e-tivi. Maccabi Tivi dynamic appointment, duration, benefit & calendar labels
    const tiviDateTimeMatch = key.match(TIVI_DATE_TIME_RE);
    if (tiviDateTimeMatch) {
      return wrapWhitespace(rawText, `\u200E${tiviDateTimeMatch[1]}, в ${tiviDateTimeMatch[2]}`);
    }

    const tiviDurationMatch = key.match(TIVI_DURATION_RE);
    if (tiviDurationMatch) {
      return wrapWhitespace(rawText, `до ${tiviDurationMatch[1]} мин.`);
    }

    const tiviShowMoreMatch = key.match(TIVI_SHOW_MORE_RE);
    if (tiviShowMoreMatch) {
      return wrapWhitespace(rawText, `Показать ещё ${tiviShowMoreMatch[1]}`);
    }

    const tiviActionForMatch = key.match(TIVI_ACTION_FOR_RE);
    if (tiviActionForMatch) {
      const actionRu = tiviActionForMatch[1] === 'ביטול תור' ? 'Отменить запись' : 'Перенести время';
      const restKey = normalizeKey(tiviActionForMatch[2]);
      const restRu = DICTIONARY.get(restKey) || restKey;
      return wrapWhitespace(rawText, `${actionRu}: ${restRu}`);
    }

    const tiviBenefitMatch = key.match(TIVI_REMAINING_BENEFIT_RE);
    if (tiviBenefitMatch) {
      const count = Number(tiviBenefitMatch[1]);
      const planKey = normalizeKey(tiviBenefitMatch[2]);
      const planRu = DICTIONARY.get(planKey) || planKey;
      const procNoun = pluralRu(count, 'процедура', 'процедуры', 'процедур');
      return wrapWhitespace(
        rawText,
        `Осталось ${count} ${procNoun} по программе «${planRu}» до ${tiviBenefitMatch[3]}`
      );
    }

    const tiviDiscountMatch = key.match(TIVI_DISCOUNT_PLAN_RE);
    if (tiviDiscountMatch) {
      const planKey = normalizeKey(tiviDiscountMatch[1]);
      const planRu = DICTIONARY.get(planKey) || planKey;
      return wrapWhitespace(
        rawText,
        `Скидка для владельцев «${planRu}» — около ${tiviDiscountMatch[2]}`
      );
    }

    const tiviConsultExpMatch = key.match(TIVI_CONSULT_EXPIRED_RE);
    if (tiviConsultExpMatch) {
      return wrapWhitespace(
        rawText,
        `Срок действия вашей медицинской консультации истёк ${tiviConsultExpMatch[1]}${tiviConsultExpMatch[2]}`
      );
    }

    const tiviBookUntilMatch = key.match(TIVI_BOOK_UNTIL_RE);
    if (tiviBookUntilMatch) {
      return wrapWhitespace(
        rawText,
        `Вы можете записываться на процедуры не позднее ${tiviBookUntilMatch[1]}${tiviBookUntilMatch[2]}`
      );
    }

    const tiviSlotsDayMatch = key.match(TIVI_SLOTS_FOR_DAY_RE);
    if (tiviSlotsDayMatch) {
      const dayRu = HEBREW_WEEKDAYS_RU[tiviSlotsDayMatch[1]] || tiviSlotsDayMatch[1];
      const therapistRu = transliterateHebrewName(tiviSlotsDayMatch[3]);
      return wrapWhitespace(
        rawText,
        `Свободное время (${dayRu}, ${tiviSlotsDayMatch[2]}) у специалиста ${therapistRu}`
      );
    }

    const tiviBenefitPlanMatch = key.match(TIVI_BENEFIT_PLAN_RE);
    if (tiviBenefitPlanMatch) {
      const planKey = normalizeKey(tiviBenefitPlanMatch[1]);
      const planRu = DICTIONARY.get(planKey) || planKey;
      const count = Number(tiviBenefitPlanMatch[2]);
      const procNoun = pluralRu(count, 'процедуру', 'процедуры', 'процедур');
      return wrapWhitespace(rawText, `Льгота «${planRu}» на ${count} ${procNoun}`);
    }

    const tiviClinicInlineMatch = key.match(TIVI_CLINIC_INLINE_RE);
    if (tiviClinicInlineMatch) {
      return wrapWhitespace(rawText, `Клиника: ${tiviClinicInlineMatch[1]}`);
    }

    const tiviDurationInlineMatch = key.match(TIVI_DURATION_INLINE_RE);
    if (tiviDurationInlineMatch) {
      return wrapWhitespace(rawText, `Длительность процедуры: до ${tiviDurationInlineMatch[1]} мин.`);
    }

    const tiviTherapistInlineMatch = key.match(TIVI_THERAPIST_INLINE_RE);
    if (tiviTherapistInlineMatch) {
      const therapistRu = transliterateHebrewName(tiviTherapistInlineMatch[1]);
      return wrapWhitespace(rawText, `Специалист: ${therapistRu}`);
    }

    const tiviApptDateMatch = key.match(TIVI_APPOINTMENT_DATE_INLINE_RE);
    if (tiviApptDateMatch) {
      const dayRu = HEBREW_WEEKDAYS_RU[tiviApptDateMatch[1]] || tiviApptDateMatch[1];
      return wrapWhitespace(rawText, `Дата приёма: ${dayRu}, ${tiviApptDateMatch[2]}`);
    }

    const tiviGreetingMatch = key.match(TIVI_GREETING_RE);
    if (tiviGreetingMatch) {
      const nameKey = normalizeKey(tiviGreetingMatch[1]);
      const nameRu = DICTIONARY.get(nameKey) || nameKey;
      return wrapWhitespace(rawText, `Привет, ${nameRu}${tiviGreetingMatch[2]}`);
    }

    // 2e-dent. Maccabi Dent dynamic appointment, clinic, discount & availability labels
    const dentDayDateMatch = key.match(DENT_DAY_DATE_RE);
    if (dentDayDateMatch) {
      const dayRu = HEBREW_WEEKDAYS_RU[dentDayDateMatch[1]] || dentDayDateMatch[1];
      return wrapWhitespace(rawText, `${dayRu}, ${dentDayDateMatch[2]}`);
    }

    const dentUnavailableMatch = key.match(DENT_UNAVAILABLE_SUFFIX_RE);
    if (dentUnavailableMatch) {
      const baseKey = normalizeKey(dentUnavailableMatch[1]);
      const baseRu = DICTIONARY.get(baseKey) || baseKey;
      return wrapWhitespace(rawText, `${baseRu} — недоступно`);
    }

    const dentClinicPrefixMatch = key.match(DENT_CLINIC_PREFIX_RE);
    if (dentClinicPrefixMatch) {
      return wrapWhitespace(rawText, `В клинике Маккабидент: ${dentClinicPrefixMatch[1]}`);
    }

    const dentInClinicMatch = key.match(DENT_IN_CLINIC_RE);
    if (dentInClinicMatch) {
      const treatKey = normalizeKey(dentInClinicMatch[1]);
      const treatRu = DICTIONARY.get(treatKey);
      if (treatRu) {
        return wrapWhitespace(rawText, `${treatRu} в клинике ${dentInClinicMatch[2]}`);
      }
    }

    const dentVideoMatch = key.match(DENT_VIDEO_SUFFIX_RE);
    if (dentVideoMatch) {
      const treatKey = normalizeKey(dentVideoMatch[1]);
      const treatRu = DICTIONARY.get(treatKey);
      if (treatRu) {
        return wrapWhitespace(rawText, `${treatRu} по видеосвязи`);
      }
    }

    const dentFromPriceMatch = key.match(DENT_FROM_PRICE_RE);
    if (dentFromPriceMatch) {
      return wrapWhitespace(rawText, `от ₪${dentFromPriceMatch[1]}`);
    }

    const dentDiscountMatch = key.match(DENT_DISCOUNT_PCT_RE);
    if (dentDiscountMatch) {
      const prefix = dentDiscountMatch[1] ? 'До ' : '';
      const pct = dentDiscountMatch[2];
      if (dentDiscountMatch[3]) {
        const noteKey = normalizeKey(dentDiscountMatch[3]);
        const noteRu = DICTIONARY.get(noteKey) || noteKey;
        return wrapWhitespace(rawText, `${prefix}скидка ${pct} (${noteRu})`);
      }
      return wrapWhitespace(rawText, `${prefix}скидка ${pct}`);
    }

    // 2e-serguide. Serguide & appointment wizard dynamic labels (months only, keeping weekday dates untouched)
    const monthYearMatch = key.match(HEBREW_MONTH_YEAR_RE);
    if (monthYearMatch) {
      const monthRu = HEBREW_MONTHS_RU[monthYearMatch[1]];
      if (monthRu) {
        return wrapWhitespace(rawText, `${monthRu} ${monthYearMatch[2]}`);
      }
    }

    const nearestApptMatch = key.match(NEAREST_APPT_RE);
    if (nearestApptMatch) {
      return wrapWhitespace(rawText, `\u2066Ближайший приём: \u2067${nearestApptMatch[1]}\u2069\u2069`);
    }

    const serguideNearestMatch = key.match(SERGUIDE_NEAREST_APPT_RE);
    if (serguideNearestMatch) {
      return wrapWhitespace(
        rawText,
        `\u2066Ближайший приём: \u2067${serguideNearestMatch[1]}\u2069\u2069`
      );
    }

    const slotsPickTimeMatch = key.match(SLOTS_FOR_DAY_PICKTIME_RE);
    if (slotsPickTimeMatch) {
      return wrapWhitespace(rawText, `\u2066Свободное время: \u2067${slotsPickTimeMatch[1]}\u2069\u2069`);
    }

    const serguideResultsMatch = key.match(SERGUIDE_RESULTS_COUNT_RE);
    if (serguideResultsMatch) {
      const count = Number(serguideResultsMatch[1]);
      const noun = pluralRu(count, 'результат', 'результата', 'результатов');
      if (serguideResultsMatch[2]) {
        const fields = serguideResultsMatch[2]
          .split(/\s*,\s*/)
          .map((f) => DICTIONARY.get(normalizeKey(f)) || normalizeKey(f))
          .join(', ');
        return wrapWhitespace(rawText, `Найдено ${count} ${noun} по направлению: ${fields}`);
      }
      return wrapWhitespace(rawText, `Найдено ${count} ${noun}`);
    }

    const serguideDoctorsMatch = key.match(SERGUIDE_DOCTORS_COUNT_RE);
    if (serguideDoctorsMatch) {
      const count = Number(serguideDoctorsMatch[1]);
      const noun = pluralRu(count, 'врач', 'врача', 'врачей');
      const specKey = normalizeKey(serguideDoctorsMatch[2]);
      const specRu = DICTIONARY.get(specKey) || specKey;
      return wrapWhitespace(rawText, `Найдено ${count} ${noun} (${specRu})`);
    }

    const serguideDocCategoryMatch = key.match(SERGUIDE_DOCTOR_CATEGORY_RE);
    if (serguideDocCategoryMatch) {
      const specKey = normalizeKey(serguideDocCategoryMatch[1]);
      const specRu = DICTIONARY.get(specKey);
      if (specRu) {
        return wrapWhitespace(rawText, `Врачи (${specRu})`);
      }
    }

    const expertInMatch = key.match(DOCTOR_EXPERT_IN_RE);
    if (expertInMatch) {
      const specKey = normalizeKey(expertInMatch[1]);
      const specRu = DICTIONARY.get(specKey);
      if (specRu) {
        return wrapWhitespace(rawText, `Специалист: ${specRu}`);
      }
    }

    const serguidePagesMatch = key.match(SERGUIDE_PAGES_RE);
    if (serguidePagesMatch) {
      return wrapWhitespace(rawText, `Стр. ${serguidePagesMatch[1]} из ${serguidePagesMatch[2]}`);
    }

    const serguideGoToPageMatch = key.match(SERGUIDE_GO_TO_PAGE_RE);
    if (serguideGoToPageMatch) {
      return wrapWhitespace(rawText, `Перейти на страницу результатов ${serguideGoToPageMatch[1]}`);
    }

    // 2e-pharm. Maccabi Pharm dynamic filter / promo / autocomplete counters
    const pharmMoreMatch = key.match(PHARM_MORE_COUNT_RE);
    if (pharmMoreMatch) {
      return wrapWhitespace(rawText, `Ещё (${pharmMoreMatch[1]})`);
    }

    const pharmValidUntilStockMatch = key.match(PHARM_VALID_UNTIL_STOCK_RE);
    if (pharmValidUntilStockMatch) {
      return wrapWhitespace(
        rawText,
        `Акция до ${pharmValidUntilStockMatch[1]} пока есть в наличии.`
      );
    }

    const pharmValidUntilMatch = key.match(PHARM_VALID_UNTIL_RE);
    if (pharmValidUntilMatch) {
      return wrapWhitespace(rawText, `Акция до ${pharmValidUntilMatch[1]}${pharmValidUntilMatch[2]}`);
    }

    const pharmSecondDiscountMatch = key.match(PHARM_SECOND_DISCOUNT_RE);
    if (pharmSecondDiscountMatch) {
      return wrapWhitespace(rawText, `Второй со скидкой ${pharmSecondDiscountMatch[1]}`);
    }

    const pharmItemsCountMatch = key.match(PHARM_ITEMS_COUNT_RE);
    if (pharmItemsCountMatch) {
      const count = Number(pharmItemsCountMatch[1]);
      return wrapWhitespace(rawText, `${count} ${pluralRu(count, 'товар', 'товара', 'товаров')}`);
    }

    const pharmSearchTitleMatch = key.match(PHARM_SEARCH_TITLE_RE);
    if (pharmSearchTitleMatch) {
      return wrapWhitespace(rawText, `Результаты поиска: ${pharmSearchTitleMatch[1]}`);
    }

    // 2f. Visit summary title with doctor: "סיכום ביקור אצל דר <Doctor Name>"
    const visitSummaryMatch = key.match(VISIT_SUMMARY_DOCTOR_RE);
    if (visitSummaryMatch) {
      const rawDoc = normalizeKey(visitSummaryMatch[1]);
      const docRu = translateDoctorTitleText(rawDoc) || transliterateHebrewName(rawDoc);
      return wrapWhitespace(rawText, `Итоги визита — ${docRu}`);
    }

    const apptBookedForDoctorMatch = key.match(APPOINTMENT_BOOKED_FOR_DOCTOR_RE);
    if (apptBookedForDoctorMatch) {
      const rawDoc = normalizeKey(`${apptBookedForDoctorMatch[1]} ${apptBookedForDoctorMatch[2]}`);
      const docRu = translateDoctorTitleText(rawDoc) || transliterateHebrewName(rawDoc);
      return wrapWhitespace(rawText, `Запись к врачу (${docRu}) успешно оформлена`);
    }

    const apptForDoctorMatch = key.match(APPOINTMENT_FOR_DOCTOR_RE);
    if (apptForDoctorMatch) {
      const rawDoc = normalizeKey(`${apptForDoctorMatch[1]} ${apptForDoctorMatch[2]}`);
      const docRu = translateDoctorTitleText(rawDoc) || transliterateHebrewName(rawDoc);
      return wrapWhitespace(rawText, `Приём: ${docRu}`);
    }

    const apptSummaryMatch = key.match(APPOINTMENT_SUMMARY_LINE_RE);
    if (apptSummaryMatch) {
      const placeKey = normalizeKey(apptSummaryMatch[1]);
      const placeRu =
        DICTIONARY.get(normalizeKey(`תור ${placeKey}`)) ||
        DICTIONARY.get(placeKey) ||
        `Приём (${placeKey})`;
      const visitTypeKey = normalizeKey(apptSummaryMatch[2]);
      const visitTypeRu = DICTIONARY.get(visitTypeKey) || visitTypeKey;
      return wrapWhitespace(
        rawText,
        `\u2066${placeRu}, ${visitTypeRu} — \u2067${apptSummaryMatch[3]}\u2069 в ${apptSummaryMatch[4]}\u2069`
      );
    }

    // 2g. Leading pipe label ("| ביקור רגיל") and pipe-separated dictionary parts ("אורתופדיה ילדים | ביקור רגיל")
    const leadingPipeMatch = key.match(LEADING_PIPE_RE);
    if (leadingPipeMatch) {
      const restKey = normalizeKey(leadingPipeMatch[2]);
      const restRu = DICTIONARY.get(restKey);
      if (restRu) {
        return wrapWhitespace(rawText, `| ${restRu}`);
      }
    }

    if (key.includes('|')) {
      const parts = key.split(/\s*\|\s*/);
      let anyTranslated = false;
      const translatedParts = parts.map((part) => {
        const normPart = normalizeKey(part);
        const ru = DICTIONARY.get(normPart);
        if (ru) {
          anyTranslated = true;
          return ru;
        }
        return normPart;
      });
      if (anyTranslated) {
        return wrapWhitespace(rawText, translatedParts.join(' | '));
      }
    }

    // 3. Doctor name with title + specialty after comma ("דר קטיה אלגרט, אף אוזן וגרון")
    const doctorWithSpecMatch = key.match(DOCTOR_WITH_SPECIALTY_RE);
    if (doctorWithSpecMatch) {
      const specKey = normalizeKey(doctorWithSpecMatch[3]);
      const specRu = DICTIONARY.get(specKey);
      if (specRu) {
        const titlePrefix = doctorWithSpecMatch[1].startsWith('פרופ') ? 'Проф.' : 'Доктор';
        const ruName = transliterateHebrewName(doctorWithSpecMatch[2]);
        return wrapWhitespace(rawText, `${titlePrefix} ${ruName}, ${specRu}`);
      }
    }

    // 3b. Doctor name with title prefix anywhere (e.g. "דר' אולגה חן", "ד''ר מרינה מיכלסון", "פרופ' דוד כהן")
    const doctorWithTitle = translateDoctorTitleText(key);
    if (doctorWithTitle) {
      return wrapWhitespace(rawText, doctorWithTitle);
    }

    // 3c. Specialist name with honorific prefix ("גב' פאינה חסיבה", "מר ...") -> transliterate without honorific
    const honorificMatch = key.match(HONORIFIC_NAME_RE);
    if (honorificMatch) {
      return wrapWhitespace(rawText, transliterateHebrewName(honorificMatch[1]));
    }

    // 4. Combined inline "רופא מפנה : <Doctor Name>" line
    const referringMatch = key.match(REFERRING_DOCTOR_INLINE_RE);
    if (referringMatch) {
      const before = referringMatch[1] || '';
      const rawDocName = referringMatch[3];
      const docPart =
        translateDoctorTitleText(rawDocName) || transliterateHebrewName(rawDocName);
      return wrapWhitespace(rawText, `${before}Направивший врач:\u200E ${docPart}`);
    }

    // 4b. Page heading with family member name ("סיכומי ביקור - אוסקר", "הרופא/ה שלי - אוסקר")
    const titleWithMemberMatch = key.match(TITLE_WITH_MEMBER_RE);
    if (titleWithMemberMatch) {
      const titleKey = normalizeKey(titleWithMemberMatch[1]);
      const titleRu = DICTIONARY.get(titleKey);
      if (titleRu) {
        const memberKey = normalizeKey(titleWithMemberMatch[2]);
        const memberRu = DICTIONARY.get(memberKey) || memberKey;
        return wrapWhitespace(rawText, `${titleRu} — ${memberRu}`);
      }
    }

    // 4c. Comma-separated list where EVERY item is a known dictionary phrase (e.g. doctor specialties)
    if (key.includes(',')) {
      const parts = key.split(/\s*,\s*/);
      if (parts.length >= 2 && parts.every((p) => DICTIONARY.has(normalizeKey(p)))) {
        return wrapWhitespace(
          rawText,
          parts.map((p) => DICTIONARY.get(normalizeKey(p))).join(', ')
        );
      }
    }

    // 5. Plain Hebrew doctor name directly after a doctor label ("רופא מפנה :", "הרופאה שלי", etc.)
    if (options.isDoctorContext && PURE_HEBREW_NAME_RE.test(key)) {
      return wrapWhitespace(rawText, transliterateHebrewName(key));
    }

    return null;
  }

  function extractOriginalPersonName(rawText, options = {}) {
    if (!rawText || options.isLoginHost || !HEBREW_RE.test(rawText)) return null;
    const key = normalizeKey(rawText);
    if (!key || DICTIONARY.has(key)) return null;

    if (DOCTOR_TITLE_RE.test(key) || HONORIFIC_NAME_RE.test(key)) {
      return key;
    }

    const docWithSpec = key.match(DOCTOR_WITH_SPECIALTY_RE);
    if (docWithSpec && DICTIONARY.has(normalizeKey(docWithSpec[3]))) {
      return `${docWithSpec[1]} ${docWithSpec[2]}`.trim();
    }

    const visitSummary = key.match(VISIT_SUMMARY_DOCTOR_RE);
    if (visitSummary) {
      return normalizeKey(visitSummary[1]);
    }

    const apptBookedForDoctor = key.match(APPOINTMENT_BOOKED_FOR_DOCTOR_RE);
    if (apptBookedForDoctor) {
      return normalizeKey(`${apptBookedForDoctor[1]} ${apptBookedForDoctor[2]}`);
    }

    const apptForDoctor = key.match(APPOINTMENT_FOR_DOCTOR_RE);
    if (apptForDoctor) {
      return normalizeKey(`${apptForDoctor[1]} ${apptForDoctor[2]}`);
    }

    const referring = key.match(REFERRING_DOCTOR_INLINE_RE);
    if (referring) {
      return normalizeKey(referring[3]);
    }

    const tiviTherapist = key.match(TIVI_THERAPIST_INLINE_RE);
    if (tiviTherapist) {
      return normalizeKey(tiviTherapist[1]);
    }

    if (options.isDoctorContext && PURE_HEBREW_NAME_RE.test(key)) {
      return key;
    }

    return null;
  }

  ns.core.DICTIONARY = DICTIONARY;
  ns.core.DOCTOR_SPECIALTIES = DOCTOR_SPECIALTIES;
  ns.core.LABS_THERAPISTS_SPECIALTIES = LABS_THERAPISTS_SPECIALTIES;
  ns.core.isDoctorLabelText = isDoctorLabelText;
  ns.core.translateDoctorTitleText = translateDoctorTitleText;
  ns.core.extractOriginalPersonName = extractOriginalPersonName;
  ns.core.resolveTranslation = resolveTranslation;
})();
