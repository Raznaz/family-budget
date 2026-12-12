# Tasks

## 1. Схема и константы

- [x] 1.1 Добавить `Category.icon String @default("tag")` в `schema.prisma`, создать миграцию `npm run db:migrate -- --name add_category_icon`, выполнить `npm run db:generate`; в SQL только `ADD COLUMN`, `npm run build -w apps/api` зелёный
- [x] 1.2 Создать `categories/categories.constants.ts`: `CATEGORY_ICONS` (~36 ключей), `CATEGORY_COLORS` (12 hex из палитры токенов), `DEFAULT_CATEGORIES` (8 расходных и 2 доходных из спеки, все иконки и цвета из списков); unit-тест проверяет, что значения набора по умолчанию входят в списки и нет дублей `(name, type)`

## 2. API категорий

- [x] 2.1 Написать `test/categories.e2e-spec.ts` (красный): `GET /categories/options`; создание 201/400/409; тот же имя в другом типе → 201; список только своих и `?type=`; `PATCH` 200, тип не меняется, дубль → 409, чужая → 404; `DELETE` 204, с операцией → 409 и категория остаётся, чужая → 404; без сессии → 401
- [x] 2.2 Реализовать `CategoriesModule` (`controller`, `service`, DTO с `@IsIn`/`@Length(1, 30)`/trim, Swagger, подключение в `AppModule`); `remove` превращает P2003 в `ConflictException` с понятным текстом; e2e из 2.1 зелёный
- [x] 2.3 Добавить `UserCreatedEvent` в `users/events/`, публиковать его из `CreateUserHandler` через `EventBus`; дополнить unit-тест users: событие опубликовано с `userId`, исключение подписчика не меняет результат команды

## 3. Стартовый набор

- [x] 3.1 Дописать e2e (красный): после регистрации опросом с таймаутом появляются 8 расходных и 2 доходных категории; повторный вызов `seedDefaults` не создаёт дублей
- [x] 3.2 Реализовать `CategoriesService.seedDefaults` (`createMany` с `skipDuplicates`) и `SeedDefaultCategoriesHandler` на `UserCreatedEvent`; логировать ошибку, не пробрасывать; e2e из 3.1 и существующие `auth` e2e зелёные

## 4. Web

- [x] 4.1 Прочитать `docs/design/DESIGN.md` и гайд в `apps/web/node_modules/next/dist/docs/`; установить `lucide-react`; создать `features/categories/` : типы, zod-схема, хуки (`useCategories`, `useCategoryOptions`, create/update/delete с инвалидацией), соответствие ключ → иконка с фолбэком; `npm run build -w apps/web` и `npm run lint` зелёные
- [ ] 4.2 Переписать `CategoryGrid` на реальные данные (карточка: иконка в цветном круге и имя, разделы «Расходы» и «Доходы», состояния загрузки, ошибки и пустого списка, без сумм и `DemoNote`); `/categories` показывает стартовый набор у нового пользователя
- [ ] 4.3 Диалог «+ Новая группа» и правки: имя, тип (только при создании), сетка иконок и палитра цветов (клавиатура, `aria-pressed`, фокус), удаление с подтверждением и текстом 409 из API; создание, правка и удаление работают в браузере
- [x] 4.4 Форма добавления операции берёт группы из `useCategories` вместо `DEMO_CATEGORIES`; «Обзор», «Операции», «Статистика» без изменений; `npm run build`, `npm run lint` зелёные
- [ ] 4.5 Проверить в браузере (Claude in Chrome или вручную): регистрация → стартовый набор, создание, правка, удаление, дубль и удаление с операцией (через БД) показывают понятные ошибки, десктоп и телефон

## 5. Документация и проверка

- [x] 5.1 Обновить `CLAUDE.md` (модуль `categories`, события в `users/events`, `lucide-react`), `docs/design/DESIGN.md` (форма новой группы, правка и удаление), отметить фазу 2 в `ROADMAP.md`; `npm run format:check` чистый
- [x] 5.2 `npm run build`, `npm run lint`, `npm test`, `npm run test:e2e -w apps/api` и `openspec validate categories --strict` зелёные

## Workflow follow-up

- После мёржа PR заархивировать change (`openspec archive`), синхронизировать спеку `categories`.
