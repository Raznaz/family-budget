# Family Budget

Учёт личного бюджета: категории, доходы и расходы, сводка за месяц.

| Часть    | Стек                                    | Путь       | Порт |
| -------- | --------------------------------------- | ---------- | ---- |
| Frontend | Next.js 16 (App Router), Tailwind CSS 4 | `apps/web` | 3000 |
| Backend  | Nest.js 12, Prisma 7                    | `apps/api` | 4000 |
| БД       | PostgreSQL 17 (docker-compose)          | —          | 5432 |

## Запуск

```bash
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local   # API_URL: куда Next проксирует /api/*

npm install
npm run db:up                    # поднять Postgres
npm run db:migrate -- --name init  # применить схему и сгенерировать Prisma Client
npm run dev                      # api + web одновременно
```

API доступно по `http://localhost:4000/api`, Swagger — `http://localhost:4000/api/docs`, фронтенд — `http://localhost:3000`. Браузер ходит в API через тот же origin (`/api/*` проксируется Next), поэтому cookie сессии принадлежит самому сайту.

В `apps/api/.env` задайте свой `JWT_SECRET` (`openssl rand -base64 48`).

## Скрипты (корень)

- `dev` — api и web параллельно
- `build`, `lint`, `test` — по всем workspaces (`test` — unit-тесты, запускается и на коммите; e2e запускаются вручную)
- `npm run test:e2e -w apps/api` — e2e API на реальном Postgres (нужен `db:up`; база `<имя>_test` создаётся и мигрируется автоматически)
- `format` / `format:check` — Prettier (на коммите запускается автоматически через husky + lint-staged)
- `db:up` / `db:down` — Postgres в Docker
- `db:migrate` — `prisma migrate dev`
- `db:generate` — `prisma generate`
- `db:studio` — Prisma Studio

## Модель данных

`User` → `Category` (тип INCOME/EXPENSE) → `Transaction` (сумма `Decimal(12,2)`, дата, заметка).
Схема: `apps/api/prisma/schema.prisma`.

## Аутентификация

Email + пароль (argon2), сессия — JWT в httpOnly cookie `access_token`. Все эндпоинты API закрыты, кроме `register`, `login`, `logout` и Swagger. Страницы: `/login`, `/register`.
