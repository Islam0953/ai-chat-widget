FROM node:20-alpine

WORKDIR /app

# Install build dependencies for better-sqlite3
RUN apk add --no-cache python3 make g++

# Copy widget package and install deps
COPY widget/package.json widget/package-lock.json* widget/
RUN cd widget && npm install

# Copy widget source and build
COPY widget/ widget/
RUN mkdir -p server/public && cd widget && npm run build

# Copy server package and install deps
COPY server/package.json server/package-lock.json* server/
RUN cd server && npm install

# Copy server source
COPY server/ server/

# Copy env example as fallback
COPY .env.example .env.example

# Create data directory for SQLite
RUN mkdir -p server/data

EXPOSE 3000

WORKDIR /app/server

CMD ["npx", "tsx", "src/index.ts"]
