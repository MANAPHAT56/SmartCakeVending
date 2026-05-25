FROM node:22-alpine AS deps

WORKDIR /app

RUN apk add --no-cache openssl

COPY backend-api/package.json backend-api/package-lock.json* ./
RUN npm ci

COPY backend-api/prisma ./prisma
RUN npx prisma generate

FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

RUN apk add --no-cache openssl

COPY --from=deps /app/node_modules ./node_modules
COPY backend-api/package.json backend-api/package-lock.json* ./
COPY backend-api/prisma ./prisma
COPY backend-api/src ./src

COPY docker/backend/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

EXPOSE 3000

ENTRYPOINT ["/entrypoint.sh"]
