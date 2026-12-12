# Tasks

## 1. Подключение CQRS

- [x] 1.1 Установить `@nestjs/cqrs` в `apps/api` (`npm install @nestjs/cqrs -w apps/api`) и импортировать `CqrsModule.forRoot()` в `AppModule`; `npm run build -w apps/api` и `npm run test:e2e -w apps/api` остаются зелёными (базовая линия до рефакторинга)

## 2. Модуль users за шинами

- [x] 2.1 Добавить в `users/` команду `CreateUserCommand` и запросы `FindUserByEmailQuery`, `FindUserByIdQuery` с handlers (класс и handler в одном файле, handler вызывает `UsersService`), зарегистрировать handlers в `providers` `UsersModule`; `npm run build -w apps/api` зелёный
- [x] 2.2 Написать unit-тест на три handlers (`users/*.spec.ts`, `PrismaService` подменён): каждый вызывает ожидаемый метод и возвращает его результат без обёртки; `npm test -w apps/api -- users` зелёный

## 3. Перевод auth на шины

- [x] 3.1 В `AuthService` заменить `UsersService` на `CommandBus`/`QueryBus` (`register` → `CreateUserCommand`, `login` → `FindUserByEmailQuery`); `npm run test:e2e -w apps/api -- auth` зелёный без изменений в тестах
- [x] 3.2 В `JwtStrategy` заменить `UsersService.findById` на `FindUserByIdQuery`; e2e сценарии с сессией (`/auth/me`, 401 при несуществующем пользователе) зелёные
- [x] 3.3 Убрать `exports: [UsersService]` из `UsersModule` и `UsersModule` из `imports` `AuthModule`; `grep -rn "users.service" apps/api/src/auth` ничего не находит, `npm run build -w apps/api` и полный `npm run test:e2e -w apps/api` зелёные

## 4. Документация и проверка

- [x] 4.1 Описать правило в `CLAUDE.md` (раздел Backend architecture): шины между модулями, раскладка `commands/`/`queries/`, сервис модуля не экспортируется, внутри модуля прямой вызов допустим; в `ROADMAP.md` отметить фазу 1.8 и заменить пример `GetCategoryQuery` на реально сделанный `auth → users`; `npm run format:check` чистый
- [x] 4.2 Финальная проверка: `npm run build`, `npm run lint`, `npm test`, `npm run test:e2e -w apps/api` и `openspec validate cqrs-foundation --strict` зелёные

## Workflow follow-up

- После мёржа PR заархивировать change (`openspec archive`); спеки не меняются (`skip_specs: true`).
