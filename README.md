# Русский перевод для Maccabi Online

> **Неофициальное расширение** (не связано с Maccabi Healthcare Services).  
> Лицензия: только для личного некоммерческого использования (см. [LICENSE](LICENSE)).

Кроссбраузерное Manifest V3 расширение (Chrome, Edge, Opera, Firefox) для **100% офлайн-перевода** и UX-улучшений интерфейсов порталов Maccabi для русскоязычной аудитории Израиля:
- **Maccabi Online** ([online.maccabi4u.co.il](https://online.maccabi4u.co.il)) — личный кабинет и каталог врачей (`/serguide/`);
- **Экраны входа** ([mac.maccabi4u.co.il](https://mac.maccabi4u.co.il));
- **Maccabi Tivi Online** ([tivi.maccabi4u.co.il](https://tivi.maccabi4u.co.il/tontv/));
- **Maccabi Pharm** ([maccabipharm.maccabi4u.co.il](https://maccabipharm.maccabi4u.co.il));
- **Maccabi Dent** ([maccabi-dent.com](https://maccabi-dent.com)).

Проект не требует `node_modules` и этапа сборки — исходный код полностью открыт, не минифицирован и загружается в браузер напрямую.

## Установка
- **Microsoft Edge**: [Установить из Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/%D1%80%D1%83%D1%81%D1%81%D0%BA%D0%B8%D0%B9-%D0%BF%D0%B5%D1%80%D0%B5%D0%B2%D0%BE%D0%B4-%D0%B4%D0%BB%D1%8F-macca/fkabncpfebabblkhfdfmmhipnfglippn)
- **Mozilla Firefox**: [Установить из Firefox Add-ons (AMO)](https://addons.mozilla.org/en-US/firefox/addon/maccabi-online-ru/)
- **Opera**: на модерации в Opera Add-ons

## Возможности
- **100% офлайн и приватность**: перевод выполняется строго по встроенным локальным словарям (`src/data/`), без сетевых запросов, трекеров и сторонних API (см. [PRIVACY.md](PRIVACY.md)).
- **Только видимый интерфейс**: личные и медицинские данные не отправляются в облако и не искажаются; имена врачей и специалистов транслитерируются с мгновенной подсказкой оригинала на иврите при наведении.
- **Переключатель на лету**: в popup можно мгновенно включать и выключать перевод для текущей вкладки без перезагрузки страницы (безопасно для React SPA; состояние сохраняется в `sessionStorage` до закрытия вкладки).
- **Поиск по-русски**: поиск по разделам в боковом меню личного кабинета и кросс-секционный поиск специализаций/лабораторий в каталоге врачей (`/serguide/`) по-русски и по бытовым синонимам (*«окулист»*, *«лор»*, *«спина»*, *«терапевт»*).
- **Защита от облачного переводчика**: автоматическое подавление всплывающего переводчика браузера (`notranslate`), чтобы содержимое медицинских страниц не отправлялось на внешние серверы.
- **Адаптированная вёрстка**: кириллическая типографика, удобное чтение в Maccabi Online и Maccabi Pharm, полноценный LTR-режим для Maccabi Tivi и исправленная вёрстка для Maccabi Dent.
- **Инструменты разработчика только в dev-режиме**: кнопки «↻ Обновить расширение и страницу» и «Скопировать непереведённые (JSON)» отображаются только при локальной распакованной установке.

## Установка для разработки / проверки

### Chrome / Edge / Opera
1. Откройте `chrome://extensions/` (или `edge://extensions/`, `opera://extensions/`).
2. Включите **Режим разработчика** (Developer mode).
3. Нажмите **Загрузить распакованное расширение** (Load unpacked) и выберите папку проекта.
4. Откройте или обновите (`F5`) страницу Maccabi.

### Firefox (127+)
1. Откройте `about:debugging#/runtime/this-firefox`.
2. Нажмите **Загрузить временное дополнение…** (Load Temporary Add-on…) и выберите `manifest.json`.
3. При необходимости разрешите доступ к сайтам Maccabi через кнопку в popup расширения.

## Сборка архивов для магазинов расширений
```powershell
pwsh -File scripts/package.ps1
```
Скрипт создаст в папке `dist/` два чистых архива без служебных файлов и dev-скриптов:
- `maccabi-ru-chromium-v<version>.zip` — для Chrome Web Store, Microsoft Edge Add-ons и Opera Add-ons.
- `maccabi-ru-firefox-v<version>.zip` — для Mozilla Add-ons (AMO).

## Структура проекта
- `manifest.json` — Manifest V3 (Chromium + Gecko).
- `src/shared/` — общие константы (`constants.js`) и единый `async/await` адаптер WebExtension API (`browser-api.js`).
- `src/data/` — словари UI-фраз (`ui-phrases.js`), имён врачей и специалистов (`doctor-names.js`) и специализаций (`specialties.js`).
- `src/core/` — нормализация (`normalize.js`), транслитерация (`transliterate.js`) и резолвер перевода (`resolver.js`).
- `src/content/` — отключение облачного переводчика (`notranslate.js`), React-безопасный DOM-переводчик (`dom-translator.js`), русский поиск в `serguide` (`serguide-search.js`) и боковом меню (`nav-search.js`), точка входа (`index.js`); `session-timer.js` отключён по умолчанию.
- `src/background.js` — автоперезагрузка вкладки после dev-обновления (вместе с dev-правом `storage` автоматически исключается при упаковке для магазинов — в стор-сборках **0 API-разрешений**).
- `src/styles.css` — стили типографики и вёрстки под `html.mac-ru-enabled` (включая `mac-ru-tivi`, `mac-ru-pharm`, `mac-ru-dent`).
- `popup/` — интерфейс popup.
- `scripts/package.ps1` — сборка чистых ZIP-пакетов для Chromium и Firefox.

## Конфиденциальность, поддержка и лицензия
- Поддержка и обратная связь: Telegram [@vonder](https://t.me/vonder) или [GitHub Issues](https://github.com/Vladi-ed/Maccabi-translate-extension/issues)
- Политика конфиденциальности: [PRIVACY.md](PRIVACY.md)
- Лицензия (только личное некоммерческое использование): [LICENSE](LICENSE)
