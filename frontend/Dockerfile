# Multi-stage build for the Vite React app

# Stage 1: Build
FROM oven/bun:1-alpine AS builder

WORKDIR /app

# Copy package files
COPY package.json bun.lock ./

# Install dependencies
RUN bun install --frozen-lockfile

# Copy source
COPY . .

# Build with PUBLIC_URL for subdirectory support
ARG PUBLIC_URL=/pepper
ENV PUBLIC_URL=${PUBLIC_URL}
ARG VITE_S3_ENDPOINT
ARG VITE_S3_BUCKET
ENV VITE_S3_ENDPOINT=${VITE_S3_ENDPOINT}
ENV VITE_S3_BUCKET=${VITE_S3_BUCKET}

RUN bun run build

# Stage 2: Production
FROM nginx:stable-alpine

# Copy built app
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy custom nginx config for SPA
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port (standardized to 3000 for React apps)
EXPOSE 3000

# Health check (use IPv4 explicitly to avoid IPv6 connection issues)
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://127.0.0.1:3000/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
