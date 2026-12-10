# MUSIC-TEAM

VK Mini App для музыкальных коллективов.

## Стек

- React + TypeScript + Vite + VKUI
- GitHub Pages — публикация клиентского приложения
- Supabase Edge Functions — серверный ИИ
- Supabase Postgres / Auth / Storage — backend и синхронизация (следующий этап)

## Локальный запуск

```bash
npm install
npm run dev
```

## Сборка

```bash
npm run build
npm run preview
```

## Публикация

Каждый push в `main` запускает GitHub Actions workflow `.github/workflows/deploy-pages.yml`.
Приложение публикуется по адресу:

https://inkpeople.github.io/MUSIC-TEAM/

Для VK Mini App этот адрес указывается как URL приложения в настройках VK.

## ИИ МУЗЫКАНТ

Чат обращается к Supabase Edge Function:

`https://jgzzdsittnzomedvsspj.supabase.co/functions/v1/music-team-chat`

Ключ Supabase в клиенте — только публичный anon key. Секретные ключи и service-role key в frontend не добавлять.

## Важно о текущем этапе

Сейчас часть рабочих данных интерфейса сохраняется в `localStorage` браузера. Это означает, что данные пока не синхронизируются между устройствами и участниками. Подключение авторизации, таблиц Supabase, политик RLS и Storage — отдельный обязательный этап до полноценного командного использования.
