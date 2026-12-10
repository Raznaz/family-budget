# Roadmap

Верхнеуровневый TODO-лист. Одна фаза = один OpenSpec change = одна ветка = один PR.
Детальные задачи фазы — в `openspec/changes/<имя>/tasks.md` (после архивации — `openspec/changes/archive/`).

- [x] 1. **foundation-auth** — Prisma-ошибки → HTTP, e2e-инфраструктура, same-origin прокси, регистрация/логин/логаут (JWT в httpOnly cookie)
- [ ] 1.5. **web-design-base** — дизайн-токены (палитра в духе Monefy), оболочка дашборда с демо-данными, стили auth-форм — _в работе_
- [ ] 2. **categories** — CRUD категорий доходов/расходов
- [ ] 3. **transactions** — CRUD транзакций, список за месяц с фильтрами
- [ ] 4. **monthly-summary** — сводка за месяц: доход, расход, баланс, разбивка по категориям
- [ ] 5. **profile-settings** — имя и валюта пользователя
- [ ] 6. **household** — общий семейный бюджет (после MVP)
