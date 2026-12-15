# Tasks

## 1. Перенос

- [x] 1.1 `shared`: `api`, `lib`, `ui`, `demo`
- [x] 1.2 `entities`: `user`, `category`
- [x] 1.3 `features`: `auth-by-email`, `logout`, `switch-currency`, `manage-category`, `add-transaction`
- [x] 1.4 `widgets/app-shell`, `views/*`, тонкие роуты в `src/app`, удалены старые папки

## 2. Документация и проверка

- [x] 2.1 `CLAUDE.md` (раздел Frontend architecture), `ROADMAP.md` (фаза 1.9)
- [x] 2.2 `tsc --noEmit`, `npm run lint`, `npm run build`, grep на нарушения границ слоёв
- [ ] 2.3 Ручной прогон в браузере: `/login`, `/register`, `/`, `/transactions`, `/transactions/new`, `/categories`, `/stats`, смена валюты, выход
- [x] 2.4 `npm run format:check` (замечание только по `.claude/settings.local.json`, не наш файл). `openspec validate` не применим: change без дельт спек, поведение не менялось
