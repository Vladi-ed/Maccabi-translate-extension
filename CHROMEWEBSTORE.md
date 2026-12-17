# Chrome Web Store Listing — Русский перевод для Maccabi Online

> Last Updated: 2026-12-03

## Store Listing

**Extension Name** [REQUIRED]
<!-- Must match manifest.json "name". Max 75 characters. -->
Русский перевод для Maccabi Online

**Short Description** [REQUIRED]
<!-- Max 132 characters. Shown in search results and tiles. Be specific about function. -->
Офлайн-перевод интерфейсов Maccabi Online, Tivi, Pharm и Dent на русский язык. Без отправки данных, поиск врачей по-русски.

**Detailed Description** [REQUIRED]
<!-- Max 16,000 characters. Plain text only — CWS strips Markdown. Written in Russian for the target audience. -->
Переводит интерфейсы личного кабинета и сервисов Maccabi на русский язык полностью офлайн, прямо в вашем браузере — без отправки медицинских или личных данных на внешние серверы.

Неофициальное расширение для русскоязычной аудитории Израиля (не связано с Maccabi Healthcare Services).

ОСНОВНЫЕ ВОЗМОЖНОСТИ
• 100% офлайн-перевод по встроенному словарю — без сторонних сервисов, трекеров и сетевых запросов.
• Поддержка всех основных порталов Maccabi: Maccabi Online (личный кабинет и каталог врачей), экраны входа, Maccabi Tivi Online, интернет-аптека Maccabi Pharm и Maccabi Dent.
• Поиск врачей, лабораторий и направлений по-русски, включая бытовые синонимы (например, «окулист», «лор», «терапевт», «спина»).
• Быстрый поиск по разделам бокового меню личного кабинета на русском языке.
• Транслитерация имён врачей и специалистов с мгновенной подсказкой оригинального имени на иврите при наведении курсора.
• Комфортная кириллическая типографика и улучшенное выравнивание текста слева направо (включая полноценный LTR-режим в Maccabi Tivi).
• Отключение всплывающего облачного переводчика браузера на страницах Maccabi, чтобы медицинская информация не отправлялась на внешние серверы.
• Мгновенное включение и выключение перевода в один клик без перезагрузки страницы.

КАК ПОЛЬЗОВАТЬСЯ
1. Установите расширение и откройте любой поддерживаемый портал Maccabi (Maccabi Online, Tivi, Pharm или Dent).
2. Интерфейс автоматически отобразится на русском языке.
3. Нажмите на иконку расширения на панели браузера, чтобы временно переключиться обратно на оригинал на иврите или открыть Maccabi Online.

ПРИВАТНОСТЬ И РАЗРЕШЕНИЯ
Расширение не собирает, не хранит на серверах и не передаёт третьим лицам никаких данных. Все словари находятся внутри расширения, а состояние переключателя «Вкл/Выкл» запоминается только на время текущей вкладки и исчезает при её закрытии.
Доступ к сайтам Maccabi (maccabi4u.co.il и maccabi-dent.com) нужен исключительно для локального перевода интерфейса и улучшения читаемости этих страниц.

ПОДДЕРЖКА И ОБРАТНАЯ СВЯЗЬ
Нашли непереведённую кнопку или ошибку? Напишите в Telegram (@vonder: https://t.me/vonder) или в GitHub Issues:
https://github.com/Vladi-ed/Maccabi-translate-extension/issues

Версия 1.1.0 — добавлена поддержка интернет-аптеки Maccabi Pharm, улучшены перевод, поиск по-русски и читаемость на всех порталах Maccabi.

**Category** [REQUIRED]
<!-- Pick one in CWS Dashboard: Productivity (or Accessibility) -->
Productivity

**Single Purpose** [REQUIRED]
<!-- Internal field for reviewers (English). One narrow sentence. -->
Provides 100% offline, privacy-safe Russian UI translation using a bundled local dictionary (with zero network requests and no data leaving the browser) exclusively for Maccabi Healthcare Services web portals.

**Primary Language** [REQUIRED]
Russian

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon [REQUIRED] | 128×128 PNG | ✅ Ready | icons/icon128.png |
| Edge Store Logo [Edge REQUIRED] | 300×300 PNG | ✅ Ready | store-assets/edge-logo-300.png |
| Opera Package Icon [Opera REC] | 64×64 PNG | ✅ Ready | icons/icon64.png |
| Screenshot 1 [REQUIRED] | 1280×800 PNG/JPG | ✅ Ready | store-assets/screenshot-1-maccabi-online-login-1280x800.png |
| Screenshot 2 [RECOMMENDED] | 1280×800 PNG/JPG | ✅ Ready | store-assets/screenshot-2-maccabi-dent-1280x800.png |
| Screenshot 3 [RECOMMENDED] | 1280×800 PNG/JPG | ✅ Ready | store-assets/screenshot-3-maccabi-pharm-login-1280x800.png |
| Screenshot 4 | 1280×800 PNG/JPG | ✅ Ready | store-assets/screenshot-4-maccabi-tivi-login-1280x800.png |
| Opera Screenshots [Opera REQ ×2] | 640×400 PNG (≤ 800×600) | ✅ Ready | store-assets/opera-1-maccabi-online-login-640x400.png, store-assets/opera-2-maccabi-dent-640x400.png |
| Small Promo Tile [RECOMMENDED] | 440×280 PNG/JPG | ✅ Ready | store-assets/small-promo-tile-440x280.png |
| Marquee Promo Tile | 1400×560 PNG/JPG | ⬜ Not created (Phase 4) | |

### Screenshot Notes
- Capture only **public or fully anonymized screens** — never expose real patient names, Teudat Zehut IDs, phone numbers, lab results, or medical records.
- Recommended shots (1280×800 for Chrome/Edge/Firefox; 2 resized to 612×408 for Opera):
  1. Doctor directory (`online.maccabi4u.co.il/serguide/heb/doctors/`) with Russian specialty search dropdown open.
  2. Login screen (`mac.maccabi4u.co.il/login`) translated into Russian with the extension popup visible.
  3. Maccabi Pharm (`maccabipharm.maccabi4u.co.il`) translated homepage/catalog.
  4. Maccabi Dent (`maccabi-dent.com`) translated page.

## Permissions Justification

<!-- Written in English for Chrome / Edge / Firefox / Opera reviewers. -->

| Permission | Type | Justification |
|------------|------|---------------|
| *(None — `permissions` omitted in production store packages)* | permissions | Production store packages built via `scripts/package.ps1` request zero API permissions. Per-tab on/off toggle state lives in the tab's ephemeral `sessionStorage`. |
| `https://online.maccabi4u.co.il/*` | host_permissions | Translates visible Hebrew UI labels locally in-browser on the main Maccabi Online patient portal and doctor directory (`/serguide/`), provides Russian-language search overlays, and allows the popup to detect an active Maccabi tab without requesting the broader `tabs` permission. |
| `https://mac.maccabi4u.co.il/*` | host_permissions | Translates visible Hebrew UI labels locally on the shared Maccabi login screens (`/login`, `/tivi/login`, `/magento/login`). |
| `https://tivi.maccabi4u.co.il/*` | host_permissions | Translates visible Hebrew UI labels locally and applies left-to-right (LTR) layout and Cyrillic font styling on Maccabi Tivi Online (`/tontv/`). |
| `https://maccabipharm.maccabi4u.co.il/*` | host_permissions | Translates visible Hebrew UI labels locally and improves Cyrillic readability and layout on the Maccabi Pharm online pharmacy portal. |
| `https://maccabi-dent.com/*` | host_permissions | Translates visible Hebrew UI labels locally and fixes Russian text layout on the Maccabi Dent portal (apex domain). |
| `https://www.maccabi-dent.com/*` | host_permissions | Translates visible Hebrew UI labels locally and fixes Russian text layout on the Maccabi Dent portal (`www` subdomain used by site links/redirects). |

### Combined Host Permission Justification (for Edge / CWS single text field)
The extension translates visible Hebrew UI labels into Russian locally inside the browser using a static built-in dictionary (100% offline, zero network requests, no external APIs) and adjusts RTL/LTR layout exclusively on six official Maccabi Healthcare Services web portals: the main patient portal and doctor directory (`online.maccabi4u.co.il`), shared login screens (`mac.maccabi4u.co.il`), Maccabi Tivi (`tivi.maccabi4u.co.il`), Maccabi Pharm (`maccabipharm.maccabi4u.co.il`), and Maccabi Dent (`maccabi-dent.com` and `www.maccabi-dent.com`). Host permissions are also used by the popup to detect whether the active tab is a supported Maccabi portal without requesting the broader `tabs` permission. Because all translation happens strictly on-device via a bundled dictionary, no personal or medical data is ever read for collection, stored persistently, or transmitted off-device.

## Privacy & Data Use

### Data Collection
**Does the extension collect user data?** No

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy Policy

**Privacy Policy URL** [REQUIRED]
https://github.com/Vladi-ed/Maccabi-translate-extension/blob/main/PRIVACY.md

## Distribution

**Visibility**: Public  
**Regions**: All regions

## Developer Info

**Publisher Name** [REQUIRED]
Vladi-ed

**Contact Email** [REQUIRED for Chrome Web Store only — CWS paused for now]
[Опционально для CWS в будущем: отдельный email-алиас, чтобы не светить личную почту; для Edge, Firefox и Opera публичный email не требуется]

**Support URL / Contact** [RECOMMENDED]
https://t.me/vonder (Telegram `@vonder`) / https://github.com/Vladi-ed/Maccabi-translate-extension/issues

**Homepage URL** [RECOMMENDED]
https://github.com/Vladi-ed/Maccabi-translate-extension

## Published Store Links
- **Microsoft Edge Add-ons**: https://microsoftedge.microsoft.com/addons/detail/%D1%80%D1%83%D1%81%D1%81%D0%BA%D0%B8%D0%B9-%D0%BF%D0%B5%D1%80%D0%B5%D0%B2%D0%BE%D0%B4-%D0%B4%D0%BB%D1%8F-macca/fkabncpfebabblkhfdfmmhipnfglippn
- **Firefox Add-ons (AMO)**: https://addons.mozilla.org/en-US/firefox/addon/maccabi-online-ru/
- **Opera Add-ons**: Awaiting moderation

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 1.1.0 | 2026-12-03 | Added offline Russian translation for Maccabi Pharm, improved doctor/menu Russian search, LTR layout fixes, and cross-browser packaging. | Published (Edge, Firefox); In Review (Opera) |

## Review Notes

### Testing Instructions for Reviewers
- Authenticated patient portal pages (`/sonline/`) require an active Israeli Maccabi Healthcare Services membership and cannot be accessed without personal medical credentials.
- Reviewers can verify full translation, layout adjustments, and the popup on/off toggle immediately without logging in on these public pages:
  - Maccabi Dent portal & clinics finder: `https://maccabi-dent.com/`
  - Maccabi Online login UI: `https://mac.maccabi4u.co.il/login`
  - Maccabi Pharm login UI: `https://maccabipharm.maccabi4u.co.il/` (redirects to `mac.maccabi4u.co.il/magento/login`)
  - Maccabi Tivi login UI: `https://tivi.maccabi4u.co.il/tontv/` (redirects to `mac.maccabi4u.co.il/tivi/login`)
- Note: Some Maccabi endpoints may enforce Israeli geo-restrictions depending on reviewer IP.
- The extension is 100% offline with zero network calls (`fetch`/`XHR`/`WebSocket`), zero remote code, and unminified plain-JS source code.
- Production store packages built via `scripts/package.ps1` exclude the dev-only background reload script (`src/background.js`) and the dev-only `storage` permission, so the published package requests zero API permissions and all dev-only popup buttons remain hidden (`isDevMode()` checks for unpacked installs).

### Known Issues / Limitations
- If publishing to Chrome Web Store later, add a dedicated Contact Email alias.

### Rejection History
<!-- None yet -->
