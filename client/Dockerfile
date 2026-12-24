# ---- Build the static site ------------------------------------------------------
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Public, build-time settings (never put secrets here). "/api" = same-origin behind nginx.
ARG VITE_API_BASE_URL=/api
ARG VITE_TAVUS_REPLICA_ID=
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL VITE_TAVUS_REPLICA_ID=$VITE_TAVUS_REPLICA_ID
RUN npm run build

# ---- Serve with nginx -----------------------------------------------------------
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
