# syntax=docker/dockerfile:1
# Build with the repository root as the context.

FROM node:24-alpine AS build
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable pnpm
WORKDIR /app

COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @waifu-picker/web... build

FROM nginx:stable-alpine
RUN rm /etc/nginx/conf.d/default.conf
COPY infra/nginx/web.conf /etc/nginx/conf.d/web.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
