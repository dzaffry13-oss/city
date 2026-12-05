# CITY Telegram Mini App — изолированный прототип

Самостоятельный фронтенд Telegram Mini App в папке `telegram/`. Он не меняет текущие файлы сайта и не подключён к production.

## Что уже есть
- Читает публичный каталог из `/listings.json`.
- Исключает объекты с `hidden: true` и `demo: true`.
- Использует существующие изображения из `/assets/`.
- Поиск по названию, адресу и описанию.
- Фильтры по категории и типу сделки.
- Карточка объекта с галереей, избранное в localStorage, звонок и WhatsApp.
- Форма заявки в карточке объекта: отправляет на существующий Worker `city-leads` (тот же, что на сайте), тема содержит объект, страница — «Telegram Mini App».
- Поддержка Telegram WebApp SDK, Telegram theme colors и BackButton.

## Планируемый адрес после отдельного preview-развёртывания
`https://city05.ru/telegram/`

## Ограничения прототипа
- Telegram-бот и Main Mini App в @BotFather ещё не настроены.
- Нет серверной проверки Telegram `initData`.
- Заявка не привязана к проверенному Telegram-аккаунту (имя/@username из Telegram передаются как «не проверено»).
- Требуется тестирование в Telegram на iOS и Android.

## Защита существующего сайта
Не заменять и не редактировать `index.html`, `object.html`, текущие CSS/JS, `listings.json`, sitemap, Worker или Pages Functions ради этого прототипа. Перед production нужен отдельный review и явное согласие владельца.
