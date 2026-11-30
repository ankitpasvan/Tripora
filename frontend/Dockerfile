# syntax=docker/dockerfile:1
# Tripora frontend — multi-stage: Node 20 build + slim Node runtime.
# Build context is ./frontend (see docker-compose.yml).
# NOTE: next.config.mjs does NOT set output: 'standalone', so the runtime
# runs `next start` with node_modules + .next copied from the build stage.
FROM node:20 AS build
WORKDIR /app
COPY package.json ./
# No package-lock.json is committed yet, so install (not ci) here.
# Once a lockfile is committed, switch this to `npm ci` for reproducibility.
RUN npm install --no-audit --no-fund
COPY . .
ARG NEXT_PUBLIC_API_URL=http://localhost:8080
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
RUN npm run build

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
COPY --from=build /app/next.config.mjs ./next.config.mjs
EXPOSE 3000
CMD ["npm", "start"]
