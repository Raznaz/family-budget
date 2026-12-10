# Tasks

## 1. Основа API и e2e-инфраструктура

- [x] 1.1 Установить `@nestjs/throttler` (deps) и `supertest`, `@types/supertest` (devDeps) в `apps/api`; проверить: `npm ls -w apps/api @nestjs/throttler supertest` без ошибок
- [x] 1.2 Вынести глобальную настройку в `src/app.setup.ts` (`configureApp`) и вызвать её из `main.ts`; проверить: `npm run build -w apps/api` проходит, `npm run dev` поднимает Swagger на `/api/docs`
- [x] 1.3 Добавить `PrismaExceptionFilter` (P2002/P2003 → 409, P2025 → 404) через `APP_FILTER` с unit-тестом маппинга кодов; проверить: `npm test -w apps/api -- prisma-exception` зелёный
- [x] 1.4 Настроить e2e: `test/jest-e2e.json`, `globalSetup` (создание `<db>_test` + `prisma migrate deploy`), `setupFiles` с тестовым `DATABASE_URL`, `test/utils.ts` (`createTestApp`, `resetDb`), скрипт `test:e2e` (`--runInBand`), smoke-тест (несуществующий маршрут → 404); проверить: `npm run test:e2e -w apps/api` зелёный при запущенном `db:up`

## 2. Аутентификация в API

- [x] 2.1 Написать e2e-тесты `test/auth.e2e-spec.ts` по сценариям `specs/user-auth/spec.md` (регистрация, дубль email в другом регистре → 409, валидация → 400, вход, одинаковый 401, атрибуты cookie, `/me` с/без/подделанной cookie и для удалённого пользователя, logout → 204 и затем 401, 11-й вход → 429, отсутствие `passwordHash` в ответах); проверить: тесты падают до реализации
- [x] 2.2 Реализовать `UsersModule` (`UsersService`, `toPublicUser`) и декораторы `@Public()`, `@CurrentUser()` в `src/common`; проверить: `npm run build -w apps/api` проходит
- [x] 2.3 Реализовать `AuthModule`: DTO с class-validator и Swagger-декораторами, `AuthService` (argon2id, фиктивный verify для неизвестного email, выпуск JWT), `JwtStrategy` из cookie, глобальный `JwtAuthGuard` через `APP_GUARD`, `AuthController` с установкой/очисткой cookie, throttling на `register`/`login`; проверить: `npm run test:e2e -w apps/api` — все тесты из 2.1 зелёные
- [x] 2.4 Проверить вручную в Swagger `/api/docs`: эндпоинты `auth` описаны, register → `/me` работает с cookie

## 3. Веб: связка с API

- [x] 3.1 Добавить `rewrites` `/api/:path*` → `API_URL` в `next.config.ts`, заменить `NEXT_PUBLIC_API_URL` на `API_URL` в `apps/web/.env.example`; проверить: при `npm run dev` `curl -i localhost:3000/api/auth/me` возвращает 401 от API
- [x] 3.2 Добавить `src/lib/api.ts` (`api<T>`, `ApiError`, 204 → `undefined`) и глобальный 401-редирект в `QueryClient` (`providers.tsx`); проверить: `npm run build -w apps/web` и `npm run lint` проходят
- [x] 3.3 Добавить `src/proxy.ts` с редиректами по наличию cookie и matcher без `api`/`_next`; проверить: без cookie `curl -I localhost:3000/` → 307 на `/login`, `/login` открывается

## 4. Веб: страницы входа и регистрации

- [x] 4.1 Реализовать `src/features/auth/` (`useMe`, `useLogin`, `useRegister`, `useLogout`, zod-схемы, `AuthForm` с доступными label/ошибками) и страницы `/login`, `/register`; проверить: `npm run build -w apps/web` и `npm run lint` проходят
- [x] 4.2 Обновить главную `/`: email пользователя и кнопка «Выйти»; проверить: `npm run build -w apps/web` проходит
- [ ] 4.3 Пройти сценарии «Защита страниц приложения» в браузере (`npm run dev`): редирект без сессии, регистрация, выход, вход, ошибки 401/409 в форме, редирект с `/login` при активной сессии

## 5. Документация и итоговая проверка

- [x] 5.1 Обновить `CLAUDE.md` и `README.md`: `API_URL`, same-origin `/api`, `test:e2e` и тестовая БД, глобальный guard/`@Public()`, фильтр ошибок Prisma; проверить: описанные команды выполняются как написано
- [x] 5.2 Итоговая проверка: `npm run build`, `npm run lint`, `npm test`, `npm run test:e2e -w apps/api`, `npm run format:check` — всё зелёное

## Workflow follow-up

- `/opsx:archive foundation-auth` после зелёной проверки.
- Отметить фазу 1 в `ROADMAP.md`, добавить ссылку на PR.
- Коммиты, push ветки `feat/foundation-auth`, PR в `main`.
