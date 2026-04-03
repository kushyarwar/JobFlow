# Build stage
FROM node:20-slim AS builder
RUN apt-get update && apt-get install -y openssl
WORKDIR /app

COPY workers/package*.json ./
RUN npm install

COPY workers/ .

# Copy prisma schema from backend (shared)
COPY backend/prisma ./prisma

RUN npx prisma generate
RUN npm run build

# Production stage
FROM node:20-slim AS production
WORKDIR /app
RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

COPY workers/package*.json ./
RUN npm install --omit=dev

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma

RUN mkdir -p uploads results && chown -R node:node /app

USER node

CMD ["node", "dist/index.js"]
