# Roadmap

Верхнеуровневый TODO-лист. Одна фаза = один OpenSpec change = одна ветка = один PR.
Детальные задачи фазы — в `openspec/changes/<имя>/tasks.md` (после архивации — `openspec/changes/archive/`).

## Фазы

- [x] 1. **foundation-auth** — Prisma-ошибки → HTTP, e2e-инфраструктура, same-origin прокси, регистрация/логин/логаут (JWT в httpOnly cookie). Change: `openspec/changes/archive/2026-12-10-foundation-auth`, спека `openspec/specs/user-auth`, PR #1, #2.
- [x] 1.5. **web-design-base** — дизайн-токены (палитра в духе Monefy), оболочка дашборда с демо-данными, стили auth-форм. PR #3 (смёржен). Без OpenSpec change: чисто визуальная фаза, поведения для спеки нет.
- [ ] 1.6. **web-design-implementation** — макет `docs/design` целиком на демо-данных: тёмное боковое меню (на телефоне нижняя панель), экраны «Обзор», «Операции», «Группы», «Статистика», форма добавления, шрифты Nunito, стилизованные формы входа. Лимиты по группам, «Кто потратил» и сравнение по месяцам не делались (см. «Есть в макете, но нет в ROADMAP»). Без OpenSpec change. PR: _ещё не открыт_.
- [ ] 1.7. **default-currency-uah** — валюта по умолчанию `UAH`, единый список валют и `GET /api/currencies`. Change: `openspec/changes/default-currency-uah`. PR: _ещё не открыт_.
- [x] 1.8. **cqrs-foundation** — взаимодействие между модулями API через CQRS (`@nestjs/cqrs`): модули не импортируют сервисы друг друга, а отправляют команды (`CommandBus`, меняют данные), запросы (`QueryBus`, читают данные) и публикуют события (`EventBus`). Подключить пакет, зафиксировать структуру `commands/`, `queries/`, `events/` внутри модуля и правило «модуль владеет своими таблицами, чужие данные получает только через шины»; показать на готовой связке `auth → users` (`CreateUserCommand`, `FindUserByEmailQuery`, `FindUserByIdQuery`): модуля категорий ещё нет. Модули 2–4 сразу пишутся в этом стиле (например, `transactions` проверяет `Transaction.type == Category.type` через запрос к категориям). Change: `openspec/changes/cqrs-foundation`. PR: _ещё не открыт_.
- [x] 2. **categories** — CRUD категорий доходов/расходов. Заменяет демо-группы (демо-данные `shared/demo`) на экранах «Группы», «Обзор», форме добавления; включает кнопку «+ Новая группа». Change: `openspec/changes/categories`.
- [ ] 1.9. **fsd-frontend** — фронтенд переведён на Feature-Sliced Design: слои `app → views → widgets → features → entities → shared`, публичный API через `index.ts`, слой страниц назван `views` (Next занимает `src/pages`). Поведение не меняется. Change: `openspec/changes/fsd-frontend`. PR: _ещё не открыт_.
- [ ] 3. **transactions** — CRUD транзакций, список за месяц с фильтрами. Делает рабочими форму добавления («Сохранить»), список «Операции» и переключатель месяца (сейчас он меняет только подпись); фильтр «Свой период».
      Перенос нового макета (`docs/design/claude-design`) идёт тремя этапами:
  - [x] **transactions-web** — добавление операции в окне, «Обзор» на настоящих данных. Change: `openspec/changes/archive/2026-12-27-transactions-web`.
  - [x] **home-layout** — суммы по группам с раскрытием операций, открытая группа, нижняя панель. Change: `openspec/changes/home-layout`.
  - [ ] **home-ring** — кольцо расходов и узкое окно.
- [ ] 4. **monthly-summary** — сводка за месяц: доход, расход, баланс, разбивка по категориям. Заменяет демо-итоги на «Обзоре» и «Статистике»; удалить `shared/demo`.
- [ ] 5. **profile-settings** — имя и валюта пользователя (выбор из `GET /api/currencies`; смена валюты не конвертирует суммы; сама смена уже сделана: `PATCH /api/users/me/currency` + селектор в боковом меню).
- [ ] 6. **household** — общий семейный бюджет (после MVP).

## Что фазы 2–5 берут из готового

- API: глобальный `JwtAuthGuard`, `@CurrentUser()`, `@Public()`; каждый запрос фильтруется по `user.id`, чужой ресурс — 404; конфликты БД (P2002/P2003) → 409 через общий фильтр.
- Тесты: `apps/api/test/utils.ts` (`createTestApp`, `resetDb`), e2e на реальном Postgres.
- Web: `api()` и обработка 401 в `src/shared/api`, код по слоям FSD (`views`, `widgets`, `features`, `entities`, `shared`), дизайн-токены в `globals.css`.

## Долг и проверки (вне фаз)

- [ ] «Обзор» после `transactions-web` проверен в браузере не полностью: переход на месяц сохранённой операции, телефон в светлой теме, ошибки в консоли. Закрывается проверкой `home-layout`.
- [ ] `note` в API принимает `null`, но тип DTO и Swagger этого не показывают (замечание Copilot к PR #23): в `create-transaction.dto.ts` сделать `note?: string | null` и `nullable: true`.
- [ ] Ручная проверка `categories` в браузере (задачи 4.2, 4.3, 4.5 в `openspec/changes/categories/tasks.md`): стартовый набор после регистрации, создание, правка, удаление, ошибки 409, десктоп и телефон. Расширение Chrome не подключалось, проверены только API (e2e), сборка и lint.
- [ ] Ручной прогон UI-сценариев foundation-auth (задача 4.3 в архивном `tasks.md` не отмечена): редирект без сессии, регистрация, выход, вход, ошибки 401/409 в форме.
- [ ] Визуальная проверка web-design-implementation в браузере (все экраны, `/login`, `/register`, десктоп и телефон): расширение Chrome не подключалось, проверена только сборка и lint.
- [ ] Лимит 10 запросов в минуту считается по IP, а API видит запросы через прокси Next: перед деплоем проверить `trust proxy` и `X-Forwarded-For`, иначе лимит будет общим для всех пользователей.
- [ ] CI (build, lint, unit и e2e на PR) — сейчас проверки запускаются только локально.
