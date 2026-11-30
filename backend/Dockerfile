FROM node:24-bookworm-slim
WORKDIR /app

# Prisma CLI определяет версию OpenSSL командой `openssl version`.
# Без пакета в логах появляется предупреждение и берётся запасной движок.
RUN apt-get update -y \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm ci

COPY . .
# Prisma Client генерируется в src/generated/prisma и в Git не хранится.
# Без этого шага сборка падает на свежем клоне: `nest build` не находит клиент.
RUN npm exec --no -- prisma generate
RUN npm run build

# Миграции применяются при старте контейнера: на новом томе таблиц ещё нет.
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

EXPOSE 3000

ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["node","dist/main.js"]
