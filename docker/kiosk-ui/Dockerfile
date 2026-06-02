FROM node:22-alpine AS build

WORKDIR /app

ARG VITE_API_BASE_URL=
ARG VITE_MACHINE_UUID=

ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_MACHINE_UUID=$VITE_MACHINE_UUID

COPY kiosk-ui/package.json kiosk-ui/package-lock.json* ./
RUN npm ci

COPY kiosk-ui ./

RUN npm run build

FROM nginx:1.27-alpine

COPY docker/nginx/snippets/spa.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
