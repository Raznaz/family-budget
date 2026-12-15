# Proposal

## Why

Фронтенд лежит плоско в `src/features/<имя>/` и `src/lib`: границ между слоями нет (`dashboard` импортирует `shell`, UI-кит живёт внутри `shell/ui.tsx`). Перед фазами transactions и monthly-summary нужно зафиксировать архитектуру, чтобы новый код сразу писался по правилам.

## What Changes

- Код `apps/web/src` переносится на Feature-Sliced Design: слои `app → views → widgets → features → entities → shared`, импорт только вниз и только через `index.ts` слайса.
- Слой страниц назван `views`: `src/pages` занят Pages Router Next.
- Роуты в `src/app` остаются тонкими обёртками.
- Поведение, стили и API не меняются. Линтер границ не добавляется.
- `CLAUDE.md` и `ROADMAP.md` описывают новую структуру.

## Impact

Спеки не меняются (поведения нет). Затронут только `apps/web/src`.
