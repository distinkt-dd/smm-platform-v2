#!/bin/sh
# Применяет миграции Prisma до старта приложения.
# Без этого шага `docker compose up` на новом томе оставляет базу пустой:
# backend отвечает 200 на /health, но падает с 500 на запросах к данным.
set -e

npm exec --no -- prisma migrate deploy

exec "$@"
