# ---- API image ----------------------------------------------------------------
FROM node:20-alpine
ENV NODE_ENV=production
WORKDIR /app

# Install production dependencies only (reproducible, uses package-lock.json)
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY . .

# Run as the unprivileged "node" user
USER node
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT:-3001}/api/health || exit 1

CMD ["node", "server.js"]
