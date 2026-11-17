# RentEase - production image
# Build and run with:  docker compose up --build
FROM node:22-slim

WORKDIR /app

# Corepack ships with Node and provides the pnpm version pinned in package.json
RUN corepack enable

# Install dependencies first (this layer is cached until package.json / the lockfile change)
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --prod

# Copy the application source
COPY . .

# The SQLite database lives in /app/data (mount a volume here so data survives redeploys).
# Run as the unprivileged "node" user instead of root.
RUN mkdir -p /app/data && chown -R node:node /app/data
USER node

ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "src/app.js"]
