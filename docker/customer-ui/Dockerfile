FROM node:22-alpine AS build

WORKDIR /app

ARG VITE_API_BASE_URL=
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_MACHINE_ID=$VITE_MACHINE_ID
ARG VITE_BASE_PATH=/
ENV VITE_BASE_PATH=$VITE_BASE_PATH

COPY cakebin-sweet-responsive/package.json cakebin-sweet-responsive/package-lock.json* ./
RUN npm ci

COPY cakebin-sweet-responsive ./

RUN npm run build

FROM nginx:1.27-alpine

COPY docker/nginx/snippets/spa.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
