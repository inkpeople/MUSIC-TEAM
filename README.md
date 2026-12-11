# MUSIC-TEAM

VK Mini App для музыкальных коллективов.

## Стек

- React + TypeScript + Vite + VKUI
- GitHub Pages — публикация клиентского приложения
- Supabase Postgres / Auth / Realtime / Storage — авторизация, группы, облачные данные, чат и аудиофайлы
- Vercel API / AI Gateway — серверный ИИ-музыкант с резервным локальным помощником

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

## Текущая реализация

- Вход и регистрация по email через Supabase Auth.
- Несколько музыкальных групп на одном аккаунте, приглашения по email и общей ссылке.
- Облачные данные группы: библиотека, сет-лист, репетиции, концерты, банк идей, цели и аудиобанк.
- Личные заметки, задачи и история ИИ-музыканта синхронизируются с аккаунтом.
- Групповой чат использует Supabase Realtime.
- Аудиофайлы и записи репетиций хранятся в закрытом Supabase Storage; доступ проверяется политиками RLS.
- Инструменты браузера: метроном, тюнер и запись с микрофона с возможностью сохранить запись в общий аудиобанк.

Локальное хранилище используется как состояние интерфейса и кэш. Источником облачной синхронизации являются таблицы и Storage Supabase. Возможность записи и тюнера зависит от разрешения на микрофон и поддержки Web Audio / MediaRecorder в браузере или VK WebView.
