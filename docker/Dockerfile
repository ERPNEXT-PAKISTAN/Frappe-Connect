FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps ./apps
COPY packages ./packages
COPY tsconfig.base.json tsconfig.json eslint.config.js vitest.config.ts ./
RUN npm ci
RUN npx tsc -b --force \
  && npm run build -w @frappe-connect/web \
  && test -f packages/shared/dist/index.js \
  && test -f apps/api/dist/index.js
RUN npm prune --omit=dev

FROM node:22-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates curl \
  && rm -rf /var/lib/apt/lists/* \
  && groupadd --system frappeconnect \
  && useradd --system --gid frappeconnect --home-dir /app --shell /usr/sbin/nologin frappeconnect
COPY --from=build /app /app
COPY docker/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh && chown -R frappeconnect:frappeconnect /app /entrypoint.sh
USER frappeconnect
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=5s --retries=8 CMD curl -fsS http://127.0.0.1:8080/api/v1/health || exit 1
ENTRYPOINT ["/entrypoint.sh"]
