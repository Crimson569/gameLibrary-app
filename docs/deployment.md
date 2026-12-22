# Deployment — Game Library

## Публичные адреса

- Frontend: https://gamelibrary-frontend.onrender.com
- Backend: https://gamelibrary-api.onrender.com
- Health check: https://gamelibrary-api.onrender.com/api/health
- Repository: https://github.com/USERNAME/gameLibrary-app

## Архитектура приложения

Frontend реализован на React, TypeScript и Vite и опубликован как Render Static Site.

Backend реализован на Node.js, Express и TypeScript и опубликован как Render Web Service.

Supabase используется для хранения данных, авторизации пользователей и разграничения доступа посредством RLS.

## Backend

- Root directory: backend
- Build command: npm ci && npm run build
- Start command: npm start
- Node.js: 24
- Host: 0.0.0.0
- Health check: /api/health

Переменные окружения:

- SUPABASE_URL
- SUPABASE_PUBLISHABLE_KEY
- FRONTEND_ORIGIN
- PORT
- HOST
- NODE_VERSION

Порт предоставляется платформой Render.

## Frontend

- Root directory: frontend
- Build command: npm ci && npm run build
- Publish directory: dist

Переменные окружения:

- VITE_SUPABASE_URL
- VITE_SUPABASE_PUBLISHABLE_KEY
- VITE_API_BASE_URL
- NODE_VERSION

Переменные VITE_ используются во время сборки приложения. После изменения их значений необходима повторная сборка.

## SPA fallback

- Source: /*
- Destination: /index.html
- Action: Rewrite

## Supabase Auth

Site URL: https://gamelibrary-frontend.onrender.com

Redirect URLs:

- https://gamelibrary-frontend.onrender.com
- http://localhost:5173
- http://localhost:4173

## Миграции базы данных

Миграции находятся в каталоге supabase-migrations/supabase/migrations.

Порядок применения:

1. 202610250001_initial_schema.sql
2. 202611020001_games_owner_policies.sql
3. 202611220001_update_games_foreign_key_and_indexes.sql

Справочник жанров заполняется файлом supabase/seed.sql.

## API

- GET /api/health — проверка доступности сервера.
- POST /api/games — создание игры авторизованным пользователем.
- GET /api/summary?from=YYYY-MM-DD&to=YYYY-MM-DD — получение личной сводки.

## Сценарий демонстрации

1. Открыть публичный frontend.
2. Зарегистрироваться и войти в аккаунт.
3. Создать игру через Node API.
4. Открыть карточку и обновить страницу.
5. Изменить жанр и статус игры.
6. Проверить фильтры по жанру и статусу.
7. Рассчитать сводку.
8. Проверить изоляцию данных второго аккаунта.
9. Удалить игру и выйти из аккаунта.

## Безопасность

Реальные файлы переменных окружения исключены из Git. Backend и frontend используют один Supabase-проект. Защищённые запросы к Node API выполняются с access token пользователя. Доступ к личным данным ограничивается RLS.

## Известные ограничения

При использовании бесплатного тарифа хостинга первый запрос к backend после периода неактивности может выполняться дольше обычного. Изменение build-time переменных frontend требует повторной сборки приложения.