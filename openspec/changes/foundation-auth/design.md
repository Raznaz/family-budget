# Design

## Context

Мотивация — см. `proposal.md`, требования — `specs/user-auth/spec.md`.

Текущее состояние: `main.ts` уже включает `cookieParser`, глобальный `ValidationPipe({ whitelist, transform })`, CORS с `credentials` и Swagger с `addCookieAuth('access_token')`. `PrismaModule` глобальный. Установлены, но не используются `@nestjs/jwt`, `@nestjs/passport`, `passport-jwt`, `argon2`. В схеме уже есть `User.passwordHash`, `User.email @unique`. Тестов нет, `jest` настроен только на unit (`rootDir: src`). Фронтенд — пустой App Router с `Providers` (QueryClient). Next 16: `middleware` переименован в `proxy` (`src/proxy.ts`).

## Goals / Non-Goals

**Goals:**

- Минимальная, но безопасная cookie-сессия, пригодная для всех следующих фаз (`@CurrentUser()` даёт `userId` для фильтрации данных).
- Общие механизмы, которые следующие фазы просто используют: фильтр ошибок Prisma, e2e-хелперы, `api.ts` на фронте.

**Non-Goals:**

- Refresh-токены, отзыв сессий, сброс пароля, подтверждение email, OAuth.
- Изменение профиля (фаза `profile-settings`).
- Server Components, читающие данные с API (пока весь доступ к данным — клиентский, через TanStack Query).

## Decisions

### D1. Модули API

- `src/users/` — `UsersService`: `create`, `findByEmail`, `findById`; функция `toPublicUser(user)` отдаёт только `{ id, email, name, currency }` — единственное место формирования профиля, поэтому `passwordHash` не утечёт.
- `src/auth/` — `AuthController` (`register`, `login`, `logout`, `me`), `AuthService` (argon2 hash/verify, выпуск JWT), `JwtStrategy`, `JwtAuthGuard`.
- `src/common/` — `prisma-exception.filter.ts`, декораторы `@Public()` и `@CurrentUser()`.

### D2. Сессия: passport-jwt из cookie, глобальный guard

`JwtStrategy` извлекает токен из `req.cookies.access_token` и в `validate` загружает пользователя по `sub` (удалённый пользователь → 401). `JwtAuthGuard` регистрируется через `APP_GUARD` и пропускает обработчики с `@Public()`. Закрыто по умолчанию — новый эндпоинт следующих фаз не может случайно остаться открытым. Альтернатива (guard на каждом контроллере) отклонена: легко забыть.

Payload: `{ sub: userId }`. Срок — `JWT_EXPIRES_IN` из конфигурации. `Max-Age` cookie вычисляется из `exp` выпущенного токена (`jwtService.decode`), а не парсингом `JWT_EXPIRES_IN` — один источник истины.

### D3. Пароли

argon2id (`argon2.hash` с настройками по умолчанию). Для неизвестного email при входе всё равно выполняется `argon2.verify` против фиктивного хэша, чтобы время ответа не выдавало существование email.

### D4. Ошибки Prisma — один глобальный фильтр

`PrismaExceptionFilter` ловит `Prisma.PrismaClientKnownRequestError` и отвечает: `P2002` → 409, `P2003` → 409, `P2025` → 404 (остальные — пробрасываются как 500). Регистрация пользователя полагается на unique-индекс БД (дубль → P2002 → 409), без предварительного `findUnique` — нет гонки между проверкой и вставкой. Регистрируется через `APP_FILTER`, чтобы работать и в e2e-тестах, которые собирают `AppModule` без `main.ts`.

### D5. Общая настройка приложения для main.ts и тестов

Глобальная настройка (`setGlobalPrefix`, `cookieParser`, `ValidationPipe`) выносится в `configureApp(app)` в `src/app.setup.ts`; её вызывают и `main.ts`, и e2e-тесты. Иначе тесты проверяют приложение, отличное от продакшн.

### D6. Rate limiting

`@nestjs/throttler`: `ThrottlerModule` с лимитом по умолчанию, `ThrottlerGuard` применяется только к `register` и `login` через `@UseGuards` + `@Throttle({ default: { limit: 10, ttl: 60_000 } })`. Хранилище — in-memory (одна инстанция API; при масштабировании понадобится Redis).

### D7. E2E-тесты на реальном Postgres

- `apps/api/test/jest-e2e.json` (`rootDir: .`, `testRegex: .e2e-spec.ts$`, `globalSetup`), скрипт `test:e2e`.
- `globalSetup` читает `DATABASE_URL` из `apps/api/.env`, заменяет имя БД на `<имя>_test`, создаёт базу, если её нет (`pg`, `CREATE DATABASE`), и выполняет `prisma migrate deploy` с этим URL. Тестовый `DATABASE_URL` выставляется в `process.env` до создания приложения (`setupFiles`); `ConfigModule` не перезаписывает уже заданные переменные.
- Хелпер `test/utils.ts`: `createTestApp()` (AppModule + `configureApp`), `resetDb(prisma)` (`TRUNCATE "User" CASCADE`).
- Тесты запускаются последовательно (`--runInBand`), т. к. делят одну базу.
  Альтернатива (моки Prisma) отклонена: unique/Restrict-инварианты живут в БД.

### D8. Фронтенд: same-origin

- `next.config.ts`: `rewrites` `/api/:path*` → `${API_URL ?? 'http://localhost:4000'}/api/:path*`. Браузер видит только origin фронтенда, cookie first-party, CORS в браузере не участвует (CORS в API оставляем для прямых вызовов/Swagger).
- `src/lib/api.ts`: `api<T>(path, init)` — `fetch('/api' + path, { credentials: 'same-origin', headers: JSON })`, на не-2xx бросает `ApiError { status, message }` (`message` из тела Nest; массив сообщений валидации склеивается). Ответ 204 → `undefined`.
- `QueryClient` получает глобальный обработчик (`QueryCache`/`MutationCache` `onError`): `ApiError` со статусом 401 на странице приложения → `window.location.assign('/login')`. Формы входа/регистрации обрабатывают свои ошибки сами и не триггерят этот редирект (401 там — «неверный пароль»). Перед редиректом клиент вызывает публичный `POST /auth/logout`, чтобы стереть недействительную cookie: иначе `proxy.ts` (cookie есть → `/login` → `/`) зациклит редиректы.
- `src/proxy.ts`: оптимистичная проверка наличия cookie `access_token` (без верификации подписи — секрет есть только у API). Нет cookie и путь не `/login`/`/register` → redirect `/login`; есть cookie и путь `/login`/`/register` → redirect `/`. Matcher исключает `api`, `_next/static`, `_next/image`, `favicon.ico`. Истёкшая cookie отлавливается 401-обработчиком из предыдущего пункта.
- `src/features/auth/`: `useMe()` (`queryKey: ['me']`), `useLogin`/`useRegister`/`useLogout` (мутации; после успеха — `setQueryData(['me'])` / `clear()` и навигация через `router.replace`), zod-схемы форм, общий компонент `AuthForm`.
- Страницы: `app/login/page.tsx`, `app/register/page.tsx` (клиентские формы), `app/page.tsx` — email пользователя и кнопка «Выйти».

### D9. Конфигурация

`NEXT_PUBLIC_API_URL` удаляется (клиент всегда ходит на `/api`), добавляется серверная `API_URL` в `apps/web/.env.example`. `CLAUDE.md` и `README.md` обновляются (переменные, `test:e2e`, тестовая БД).

## Risks / Trade-offs

- [JWT нельзя отозвать до истечения срока] → короткий `JWT_EXPIRES_IN` (например, `7d` для учебного MVP), logout очищает cookie; отзыв — вне scope.
- [Rate limit в памяти сбрасывается при рестарте и не делится между инстансами] → достаточно для одной инстанции; Redis-хранилище при масштабировании.
- [Rate limit по IP за прокси видит IP Next-сервера] → в dev это один пользователь; для продакшна включить `trust proxy` и передачу `X-Forwarded-For` — отметить при деплое.
- [proxy.ts проверяет только наличие cookie] → настоящую проверку делает API, 401 ведёт на `/login`.
- [E2E требуют запущенный Postgres] → `npm run db:up` указан в README; globalSetup падает с понятной ошибкой подключения.

## Migration Plan

Изменений схемы нет. Разработчикам: переименовать в `apps/web/.env.local` `NEXT_PUBLIC_API_URL` → `API_URL` (или удалить — работает значение по умолчанию). Откат — revert PR.
