FROM node:26-bookworm-slim AS build
WORKDIR /app
RUN npm install --global pnpm@12.23.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY tsconfig.json vite.node.config.ts ./
COPY src ./src
COPY docs/images ./docs/images
RUN pnpm run build:node

FROM node:26-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production PORT=3000 DATABASE_PATH=/data/hez-track.sqlite
RUN mkdir /data && chown node:node /data
COPY --from=build /app/dist/node/node.js ./server.mjs
COPY migrations ./migrations
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=5s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:'+process.env.PORT+'/healthz').then(r=>process.exit(r.ok?0:1))"]
CMD ["node", "server.mjs"]
