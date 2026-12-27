FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts && mkdir /data && chown node:node /data
COPY --chown=node:node server.js schedule.js horoscope-provider.js ./
COPY --chown=node:node public ./public
USER node
ENV DB=/data/firulis.db TZ=Europe/Madrid
EXPOSE 3000
CMD ["node","server.js"]
