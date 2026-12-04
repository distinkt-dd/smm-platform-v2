# Локальные проверки и Docker Desktop

Агент выполняет проверки в доступном окружении и фиксирует команды, результаты и непроверенные сценарии в задаче или PR. Для проверки, которую можно выполнить только в окружении Дмитрия, агент указывает каталог, команду и ожидаемый результат.

## Первый запуск

В Windows используй Node.js 26.13.0 с npm 11.20.0 как ориентир локального окружения. Эти версии указаны в [отчёте о проверке frontend](https://github.com/distinkt-dd/smm-platform-v2/issues/1). Оба Dockerfile используют Node.js 24 и npm из базового образа. [Проверка Docker Compose](https://github.com/distinkt-dd/smm-platform-v2/issues/2) подтверждает запуск обоих приложений в этом окружении.

Проверь локальные версии командами `node --version` и `npm --version`. Создай `backend/.env` по инструкции ниже. Создай `frontend/.env.local` из `frontend/.env.example`, если файла ещё нет: Vite читает `VITE_API_URL` при запуске, после изменения файла его необходимо перезапустить. Из каталога `backend` выполни `npm ci`, затем `npm exec --no -- prisma generate` — клиент Prisma генерируется в `src/generated/prisma` и в Git не хранится, поэтому без этого шага сборка и запуск падают на импортах клиента. При поднятой базе примени миграции командой `npm exec --no -- prisma migrate deploy` (в Docker Compose этот шаг выполняется автоматически, см. ниже) и запусти `npm run start:dev`. В отдельном терминале из `frontend` выполни `npm ci` и `npm run dev`. Backend по умолчанию отвечает на `http://localhost:3000/`. Адрес frontend Vite выводит в терминале.

## Локальный PostgreSQL и переменные окружения

Скопируй пример один раз: из корня проекта выполни `Copy-Item backend/.env.example backend/.env`. Не перезаписывай существующий `.env`: в нём могут быть твои настройки. Файл исключён из Git. `DATABASE_URL` используется локальным backend и Prisma CLI; значения `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` — Docker Compose. Пример согласован с портом хоста 5433. Если меняешь учётные данные или имя базы, обнови и `DATABASE_URL`. Для примера используй простые буквенно-цифровые значения: специальные символы в URL требуют отдельного кодирования. Переменные оболочки имеют приоритет над значениями файла Compose.

При запущенном Docker Desktop из корня проекта:

```powershell
docker compose --env-file backend/.env up -d db
docker compose --env-file backend/.env ps
docker compose --env-file backend/.env exec db pg_isready -U postgres -d db_name
```

Для последней команды подставь пользователя и базу из своего `.env`. Ожидаются статус `Up (healthy)` и сообщение `accepting connections`.

Сервис `backend` в Compose применяет миграции сам: `backend/docker-entrypoint.sh` выполняет `prisma migrate deploy` перед запуском приложения, а `depends_on` ждёт готовности базы. Поэтому на новом томе `docker compose --env-file backend/.env up -d --build` создаёт таблицы без ручного шага; ручной `migrate deploy` нужен только для backend, запущенного на хосте. Признак успешного старта — строка `Database is connected` в логе: `docker compose --env-file backend/.env logs backend --tail 20`. Порт 5433 доступен только с локальной машины. Контейнер хранит данные в именованном томе: обычный `docker compose --env-file backend/.env down` удаляет контейнеры и сеть, но сохраняет том. Изменение `POSTGRES_*` не меняет существующую базу в томе автоматически.

Вложения диалогов хранятся отдельно от базы: в Compose каталог `/app/uploads` смонтирован томом `uploads`, поэтому файлы переживают пересоздание контейнера и удаляются вместе с томом (`docker compose ... down --volumes`). Локальный запуск backend без Docker пишет их в `UPLOAD_DIR` из `backend/.env` (по умолчанию `backend/uploads`, каталог исключён из Git).

Backend проверяет наличие непустого `DATABASE_URL` при старте, затем выполняет `SELECT 1`, чтобы убедиться, что база отвечает. Если база недоступна, backend всё равно стартует и пишет в лог `Database is unreachable at startup: PrismaClientKnownRequestError (P2010)`: проверочный `SELECT 1` падает, и Prisma оборачивает ошибку драйвера (`ECONNREFUSED`) в код P2010. Готовность базы в любой момент видна по `GET /health`.

После старта backend проверь готовность базы:

```powershell
curl.exe -s -w "`n%{http_code}`n" http://localhost:3000/health
```

Ожидаемые ответы: `{"status":"ok","database":"up"}` с кодом `200` при работающей базе и `{"status":"error","database":"down"}` с кодом `503`, когда PostgreSQL остановлен.

## Локальный пилот VK ID

VK ID возвращает пользователя на `https://smm.local.test/profile`. Для этого адрес `smm.local.test` должен указывать на `127.0.0.1`, а Windows и браузер должны доверять локальному сертификату. Пилоты v1 и v2 используют один порт 443, поэтому запускаются по очереди. Vite принимает HTTPS и проксирует `/api` на backend `127.0.0.1:3000`.

В `backend/.env` нужны `VK_CLIENT_ID=54880279`, `VK_REDIRECT_URI=https://smm.local.test/profile` и `SOCIAL_ENCRYPTION_KEY`. Ключ должен быть отдельным и сохраняться между запусками. При первом запуске сгенерируй 32 случайных байта в base64 и сохрани результат только в `backend/.env`. Для развёртывания через Compose приложение читает те же три переменные из окружения.

1. Из корня запусти `docker compose --env-file backend/.env up -d --wait db`. Из `backend` выполни `npm exec --no -- prisma generate`, `npm exec --no -- prisma migrate deploy` и `npm run build`. В том же каталоге задай `$env:NODE_ENV = 'production'` для Secure-cookie и `$env:API_HOST = '127.0.0.1'` для локального адреса, затем запусти `node dist/main.js`.
2. Из `frontend` укажи путь к PFX через `VK_DEV_HTTPS_PFX`, его пароль через `VK_DEV_HTTPS_PASSPHRASE` и выставь `VITE_API_URL=/api`. Для настроенного локального пилота экспорт сертификата и пароль, защищённый Windows DPAPI текущего пользователя, лежат в `frontend/.tmp/vk-pilot`. Запуск в PowerShell:

   ```powershell
   $env:VK_DEV_HTTPS_PFX = (Resolve-Path .tmp/vk-pilot/smm.local.test.pfx).Path
   $vkPassword = Get-Content .tmp/vk-pilot/pfx-passphrase.dpapi | ConvertTo-SecureString
   $env:VK_DEV_HTTPS_PASSPHRASE = [System.Net.NetworkCredential]::new('', $vkPassword).Password
   $env:VITE_API_URL = '/api'
   npm run dev
   ```

3. Проверь `https://smm.local.test/api/health`. Затем войди в SMM Platform 2, открой `https://smm.local.test/profile`, нажми «Подключить ВКонтакте» и подтверди доступ у VK. После возврата подтверди привязку и нажми «Проверить доступ». При перезапуске API привязка должна сохраниться.

## Проверки без Docker

После установки зависимостей через `npm ci` в каталоге соответствующего приложения выбери команды под задачу.

| Каталог | Команда | Что проверяет |
| --- | --- | --- |
| `backend` | `npm test` | Запускает модульные тесты. |
| `backend` | `npm run test:e2e` | Запускает сквозные тесты backend. |
| `backend`, `frontend` | `npm run build` | Собирает приложение в выбранном каталоге. |
| `frontend` | `npm run lint` | Проверяет код по правилам линтера. |

Успешный запуск тестов завершается без упавших тестов. Для сборки и линтинга ориентируйся на отсутствие ошибок и код завершения `0`. В PowerShell код последней команды можно посмотреть через `$LASTEXITCODE`.

## Проверки в Docker Desktop

Используем Docker Desktop на Windows, чтобы периодически проверять почти готовые модули в окружении, приближенном к VPS. Планируем такой запуск ближе к завершению работы над модулем.

Из корня проекта при запущенном Docker Desktop:

```powershell
docker compose --env-file backend/.env up -d --build
docker compose --env-file backend/.env ps
```

Backend и frontend должны иметь статус `Up`; если база запущена, её статус должен быть `Up (healthy)`. Backend доступен по адресу http://localhost:3000, готовность базы подтверждает `GET /health` (`200 {"status":"ok","database":"up"}`). Frontend доступен по адресу http://localhost:8080 и показывает стартовую страницу со счётчиком.

На новом томе таблицы создаются миграциями из `backend/docker-entrypoint.sh`: отдельный `prisma migrate deploy` вручную не нужен. Проверить состав таблиц можно командой `docker compose --env-file backend/.env exec db psql -U <пользователь> -d <база> -c "\dt"` — в списке должны быть `users`, `master_profiles`, `services`, `confirmed_facts` и `_prisma_migrations`.

Для проверки перезапуска выполни `docker compose --env-file backend/.env restart` и снова открой оба адреса. Для остановки и удаления контейнеров и сети Compose выполни `docker compose --env-file backend/.env down`. Собранные образы при этом сохраняются.

### Локальный пилот Telegram

Если одновременно запущены несколько рабочих копий, настройте `VITE_API_URL=/api` и `VITE_DEV_API_TARGET=http://127.0.0.1:3300` в `frontend/.env.local` для копии, чей backend с токеном слушает порт 3300. Перезапустите Vite и проверьте `/api/health` на том же адресе, где открыт интерфейс. Для повторного подключения VK используйте HTTPS-адрес пилота с зарегистрированным callback.

1. Добавьте токен выделенного бота в локальный backend/.env в переменную TELEGRAM_BOT_TOKEN. Для бота должен быть доступен getUpdates и запущен один экземпляр backend с этим токеном.
2. Запустите backend и frontend по инструкции локального пилота VK ID. Если backend поднят на другом порту, в HTTPS-режиме Vite укажите VITE_DEV_API_TARGET, например http://127.0.0.1:3300.
3. Откройте профиль, нажмите «Подключить Telegram», откройте бота и нажмите «Запустить». В Telegram выберите канал или группу, затем подтвердите привязку в профиле.
4. Напишите текст и подтвердите отправку в тестовый чат. Сверьте результат в Telegram. Отзовите права бота и проверьте, что приложение показывает ошибку доступа.
