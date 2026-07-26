# Build stage: install everything, generate the Prisma client, compile the app.
FROM node:22-bookworm-slim AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npx prisma generate
RUN npm run build

# Runtime stage: only the compiled standalone server plus migration/seed tooling.
FROM node:22-bookworm-slim AS runner
ENV NODE_ENV=production
WORKDIR /app

# Prisma needs libssl to pick its query/migration engine; slim images ship without it.
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*

# Prisma CLI + dotenv are genuine runtime tools here: the container applies database
# migrations against the mounted volume on every start (prisma.config.ts drives the CLI).
# Installed BEFORE the standalone copy so npm never touches the app's traced files.
COPY prisma.config.ts ./
COPY prisma ./prisma
# @napi-rs/canvas is an optional native dep of pdfjs-dist that the standalone
# tracer misses; without it scanned-PDF rendering (the OCR path) breaks.
RUN npm install --no-package-lock --no-audit --no-fund "prisma@^7.9.0" "dotenv@^17.4.2" "@napi-rs/canvas@0.1.80" \
    && npm cache clean --force

COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
COPY scripts/dockerSeedUser.mjs ./scripts/dockerSeedUser.mjs

# SQLite database lives on a volume so data survives image rebuilds.
ENV DATABASE_URL="file:/data/legalsimplifier.db"
RUN mkdir -p /data && chown -R node:node /data /app
VOLUME /data

USER node
EXPOSE 3000
ENV HOSTNAME=0.0.0.0 PORT=3000

# Migrate, ensure the sign-in user exists, then hand PID 1 to the server.
CMD ["sh", "-c", "npx prisma migrate deploy && node scripts/dockerSeedUser.mjs && exec node server.js"]
