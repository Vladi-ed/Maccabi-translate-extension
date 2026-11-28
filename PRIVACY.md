# Политика конфиденциальности — Русский перевод для Maccabi Online

> Последнее обновление: 2026-11-28

## Кратко
Расширение **«Русский перевод для Maccabi Online»** работает **на 100% офлайн** и **не собирает, не хранит на внешних серверах и не передаёт третьим лицам никаких данных**. Это неофициальное расширение, не связанное с Maccabi Healthcare Services.

## Какие данные обрабатываются
- Расширение переводит видимые элементы интерфейса страниц `online.maccabi4u.co.il`, `mac.maccabi4u.co.il`, `tivi.maccabi4u.co.il`, `maccabipharm.maccabi4u.co.il`, `maccabi-dent.com` и `www.maccabi-dent.com` локально в вашем браузере по встроенному офлайн-словарю.
- Личные и медицинские данные (результаты анализов, диагнозы, рецепты, личные документы) не собираются, не сохраняются и не передаются во внешние сервисы перевода.
- Состояние переключателя перевода («Включён / Выключен») временно запоминается только в памяти текущей вкладки (`window.sessionStorage`) на время её работы и автоматически удаляется при закрытии вкладки. Расширение в публикациях для магазинов не запрашивает разрешение `storage`.

## Сетевые запросы, аналитика и третьи стороны
- Расширение **не выполняет** никаких сетевых запросов (`fetch`, `XMLHttpRequest`, `WebSocket` и т. п.).
- В расширении **нет** аналитики, телеметрии, трекеров, рекламы и сторонних SDK.
- Расширение также отключает встроенное всплывающее предложение облачного перевода браузера на страницах Maccabi, чтобы содержимое медицинских страниц случайно не отправлялось во внешние сервисы перевода.

## Права доступа
- В сборках для магазинов расширений **не запрашиваются** API-разрешения (`permissions`).
- Доступ к доменам `online.maccabi4u.co.il`, `mac.maccabi4u.co.il`, `tivi.maccabi4u.co.il`, `maccabipharm.maccabi4u.co.il`, `maccabi-dent.com` и `www.maccabi-dent.com` — исключительно для локального перевода интерфейса, поиска по-русски и адаптации вёрстки на этих сайтах, а также для определения в popup, открыт ли портал Maccabi.

## Хранение и удаление данных
Расширение не сохраняет постоянные данные на диске. Временное состояние переключателя в `sessionStorage` автоматически исчезает при закрытии вкладки.

## Изменения политики и контакты
Если политика конфиденциальности обновится, новая версия будет опубликована на этой странице с обновлённой датой.

По вопросам приватности и поддержки:
- Telegram: https://t.me/vonder (`@vonder`)
- GitHub Issues: https://github.com/Vladi-ed/Maccabi-translate-extension/issues

---

## English Summary (for Browser Store Reviewers)

**Last Updated:** 2026-11-28

**Русский перевод для Maccabi Online** is an unofficial, 100% offline browser extension that translates visible Hebrew UI labels into Russian locally on six Maccabi Healthcare Services web portals (`online.maccabi4u.co.il`, `mac.maccabi4u.co.il`, `tivi.maccabi4u.co.il`, `maccabipharm.maccabi4u.co.il`, `maccabi-dent.com`, `www.maccabi-dent.com`).

- **No Data Collection:** The extension does not collect, store off-device, sell, or transmit any personal, health, or browsing data.
- **Zero Network Requests:** All dictionaries are bundled locally. There are no external API calls, analytics, telemetry, cookies, or third-party services.
- **Zero Persistent Storage / Zero API Permissions:** Store packages request no browser API permissions (only host access to the six Maccabi domains). The per-tab on/off toggle uses ephemeral `window.sessionStorage` and clears automatically when the tab closes.
- **Contact:** Telegram https://t.me/vonder (`@vonder`) or GitHub Issues https://github.com/Vladi-ed/Maccabi-translate-extension/issues
