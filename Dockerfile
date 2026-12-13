# Das ganze Spiel in einem Image. Partien liegen ausserhalb, in /daten.
FROM node:24-alpine
WORKDIR /spiel
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY hof-spielen.html ./
COPY server/ server/
COPY versuch/seite.mjs versuch/zuschauen.js versuch/
COPY music/ music/
ENV NODE_ENV=production DATEN=/daten PORT=5200
# Der Nutzer node hat die UID 1000, wie der Nutzer deploy auf dem Server.
USER node
EXPOSE 5200
HEALTHCHECK --interval=10s --timeout=3s --retries=5 CMD wget -q --spider http://127.0.0.1:5200/gesund || exit 1
CMD ["node", "server/server.mjs"]
