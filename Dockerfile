FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY --chmod=644 package*.json ./
RUN npm ci --include=dev --ignore-scripts
COPY scripts/build.js ./scripts/
COPY public ./public
RUN npm run build
COPY server.js schedule.js horoscope-provider.js widget-token.js *.test.js ./
RUN FIRULIS_VITE=1 npm test

FROM node:24-bookworm-slim
WORKDIR /app
COPY --chmod=644 package*.json ./
RUN npm ci --omit=dev --ignore-scripts && mkdir /data && chown node:node /data
COPY --chown=node:node server.js schedule.js horoscope-provider.js widget-token.js ./
# CommonJS modules shared with the server, outside the static root.
COPY --chown=node:node public/game.js public/horoscope.js ./public/
COPY --from=build --chown=node:node /app/dist ./dist
USER node
ENV DB=/data/firulis.db TZ=Europe/Madrid FIRULIS_VITE=1
EXPOSE 3000
CMD ["node","server.js"]
