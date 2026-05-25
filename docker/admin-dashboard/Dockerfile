FROM node:22-alpine AS build

WORKDIR /app

ARG VITE_API_BASE_URL=
ARG VITE_BASE_PATH=/admin/
ARG VITE_MACHINE_ID=1

ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_BASE_PATH=$VITE_BASE_PATH
ENV VITE_MACHINE_ID=$VITE_MACHINE_ID

COPY admin-dashboard/package.json admin-dashboard/package-lock.json* ./
RUN npm ci

COPY admin-dashboard ./

RUN npm run build

FROM nginx:1.27-alpine

COPY docker/nginx/snippets/spa-admin.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html/admin

EXPOSE 80
