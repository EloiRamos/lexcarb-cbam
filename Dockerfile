FROM node:24.21.0-bookworm-slim@sha256:d6aa754f16b3197301076f047b5def2f02ea1dbbc2ca920407d46d7ec7f87b20 AS npm-base
WORKDIR /app
RUN npm install --global npm@11.19.0 --no-audit --no-fund && npm cache clean --force
COPY package.json package-lock.json ./

FROM npm-base AS build
RUN npm ci --no-audit --no-fund
COPY index.html vite.config.ts tsconfig*.json ./
COPY assets ./assets
COPY src ./src
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_PUBLISHABLE_KEY
ARG VITE_API_BASE_URL=/api
RUN npm run build

FROM npm-base AS runtime-dependencies
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force

FROM node:24.21.0-bookworm-slim@sha256:d6aa754f16b3197301076f047b5def2f02ea1dbbc2ca920407d46d7ec7f87b20 AS api
WORKDIR /app
ENV NODE_ENV=production
COPY --from=runtime-dependencies /app/node_modules ./node_modules
COPY package.json tsconfig.json LICENSE THIRD_PARTY_NOTICES.md ./
COPY src ./src
USER node
CMD ["node", "--import", "tsx", "src/api/index.ts"]

FROM nginxinc/nginx-unprivileged:1.28-alpine@sha256:7377697a821c131a924a7105fafbe7414db4e9fcc77a6f08f776f33f141ec3f8 AS web
COPY --from=build /app/dist/app/ /usr/share/nginx/html/
COPY deploy/local/nginx.conf /etc/nginx/lexcarb.conf.template
COPY LICENSE THIRD_PARTY_NOTICES.md /usr/share/licenses/lexcarb/
USER 101:101
ENTRYPOINT ["/bin/sh", "-ec", "envsubst '$LEXCARB_LOCAL_PROJECT' < /etc/nginx/lexcarb.conf.template > /tmp/lexcarb.conf; exec nginx -c /tmp/lexcarb.conf -g 'daemon off;'"]
