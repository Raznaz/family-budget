# Tasks

## 1. Валюта по умолчанию

- [x] 1.1 Сначала обновить ожидания `currency: 'RUB'` → `'UAH'` в `apps/api/test/auth.e2e-spec.ts`; `npm run test:e2e -w apps/api` падает на этих проверках (красная фаза)
- [x] 1.2 Поменять `@default("RUB")` на `@default("UAH")` в `schema.prisma` и создать миграцию `npm run db:migrate -- --name default_currency_uah`; в SQL только `SET DEFAULT 'UAH'`, e2e из 1.1 проходит

## 2. Список валют и эндпоинт

- [x] 2.1 Написать `apps/api/test/currencies.e2e-spec.ts`: 200 с `default = UAH` и `UAH` в списке для пользователя с сессией, 401 без сессии, все коды из `SUPPORTED_CURRENCIES` в ответе, `DEFAULT_CURRENCY` входит в список; тест красный
- [x] 2.2 Добавить `src/currencies/{currencies.constants.ts, currencies.controller.ts, currencies.module.ts}` (`UAH, USD, EUR, PLN`, названия через `Intl.DisplayNames('ru')`), подключить модуль в `AppModule` и описать эндпоинт в Swagger; тесты из 2.1 зелёные
- [x] 2.3 Проверить согласованность: в e2e регистрации `currency` равна `DEFAULT_CURRENCY`

## 3. Документация и проверка

- [x] 3.1 Обновить `CLAUDE.md` (default `UAH`, где список валют), убрать оговорку про `RUB` в `docs/design/DESIGN.md`, отметить фазу и добавить пометку в `ROADMAP.md`; `npm run format:check` чистый
- [x] 3.2 `npm run build`, `npm run lint`, `npm test`, `npm run test:e2e -w apps/api` и `openspec validate default-currency-uah --strict` зелёные (без `next build` при запущенном `next dev`)

## Workflow follow-up

- После мёржа PR заархивировать change (`openspec archive`), синхронизировать спеки `user-auth` и `currencies`.
