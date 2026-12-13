# Proposal

## Why

Гривна уже валюта по умолчанию, но сменить её нельзя: пользователь навсегда остаётся на `UAH`. Нужен выбор между гривной, долларом и евро, а лишние валюты (`RUB`, `PLN`) должны исчезнуть из проекта.

## What Changes

- Новый эндпоинт `PATCH /api/users/me/currency` принимает `{ currency }` и меняет валюту текущего пользователя; допустимы только коды из `SUPPORTED_CURRENCIES`, иначе 400. Суммы не конвертируются: меняется только подпись и формат.
- Список поддерживаемых валют сокращается до `UAH`, `USD`, `EUR` (убирается `PLN`).
- Миграция переводит пользователей с валютой вне списка (`RUB`, `PLN`) на `UAH`. Прошлые миграции не редактируются.
- В боковом меню (на телефоне — в верхней шапке) появляется селектор валюты, данные берутся из `GET /api/currencies`.
- Сценарий регистрации в основной спеке `user-auth` ожидает `UAH` вместо `RUB`.
- Из `ROADMAP.md` (фаза `profile-settings`) убирается выбор валюты как нереализованное; остаётся смена имени.

## Capabilities

### New Capabilities

- `user-currency`: смена валюты пользователя и состав допустимых валют.

### Modified Capabilities

- `user-auth`: валюта нового пользователя — `UAH` вместо `RUB` (правка уже внесена в основную спеку).

## Impact

- `apps/api`: `UsersController`, `UpdateCurrencyDto`, `UsersService.updateCurrency`, `currencies.constants.ts`, миграция `drop_unsupported_currencies`, e2e в `currencies.e2e-spec.ts`.
- `apps/web`: `features/currencies/currency-select.tsx`, `features/shell/app-shell.tsx`.
- Документация: `CLAUDE.md`, `ROADMAP.md`.
- Зависит от change `default-currency-uah` (спека `currencies` пока не синхронизирована в основные спеки).
