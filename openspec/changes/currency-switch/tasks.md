# Tasks

## 1. API

- [x] 1.1 Тесты в `apps/api/test/currencies.e2e-spec.ts`: смена на `USD` видна в `/auth/me`, `RUB`/`PLN`/`usd`/`''` → 400, 401 без сессии, состав списка `UAH, USD, EUR`
- [x] 1.2 Убрать `PLN` из `SUPPORTED_CURRENCIES`
- [x] 1.3 `UpdateCurrencyDto` (`@IsIn`), `UsersService.updateCurrency`, `UsersController` (`PATCH /users/me/currency`), подключить в `UsersModule`
- [x] 1.4 Миграция `drop_unsupported_currencies`: перевести пользователей вне списка на `UAH`

## 2. Web

- [x] 2.1 `features/currencies/currency-select.tsx` (список из `/currencies`, мутация, `setQueryData(['me'])`) и подключение в `AppShell` (сайдбар и шапка телефона)

## 3. Документация и проверка

- [x] 3.1 Основная спека `user-auth`: `RUB` → `UAH`; `ROADMAP.md`: убрать `PLN`, пометить выбор валюты сделанным
- [ ] 3.2 `CLAUDE.md`: описать `PATCH /api/users/me/currency` и селектор в разделах про API и экраны
- [ ] 3.3 Ручная проверка в браузере: смена валюты в сайдбаре и в шапке на телефоне обновляет суммы
- [ ] 3.4 `npm run format:check`, `npm run build`, `npm run lint`, `npm test`, `npm run test:e2e -w apps/api`, `openspec validate currency-switch --strict` зелёные

## Workflow follow-up

- После мёржа PR заархивировать change (`openspec archive`), синхронизировать спеку `user-currency`.
