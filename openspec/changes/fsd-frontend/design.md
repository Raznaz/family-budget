# Design

## Слои и слайсы

- `shared`: `api`, `lib` (money, month), `ui` (Card, кнопки, ShareBar, MonthSwitcher), `demo` (временные данные, удаляются в monthly-summary).
- `entities`: `user` (`useMe`, `setMe`), `category` (запросы, типы, `CategoryBadge`).
- `features`: `auth-by-email`, `logout`, `switch-currency`, `manage-category`, `add-transaction`.
- `widgets`: `app-shell`.
- `views`: `dashboard`, `transactions`, `categories`, `stats`.
- `app`: роуты Next, `providers.tsx`, `globals.css`. `proxy.ts` остаётся в корне `src`.

## Решения

- Запросы живут в сущности, мутации в фиче: `manage-category` инвалидирует кэш через `categoriesKey` из `entities/category`; `auth-by-email` и `switch-currency` пишут профиль через `setMe` из `entities/user`, ключ кэша наружу не торчит.
- `login`/`register`/`transactions/new` не получают слайс в `views`: страница только оборачивает одну фичу, роут импортирует фичу напрямую (слой `app` может).
- Без линтера границ: проверка вручную по `rg` из `CLAUDE.md`.
