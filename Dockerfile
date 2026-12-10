# Ceyo voice agent worker (LiveKit Cloud managed agent).
# Runs the LiveKit agent worker only — not the web app.
# Entrypoint: src/lib/livekit/agent-worker.ts (bun resolves the extensionless
# TS imports; plain node cannot). Env vars LIVEKIT_URL / LIVEKIT_API_KEY /
# LIVEKIT_API_SECRET are injected as agent secrets in LiveKit Cloud, never
# baked into the image.
FROM oven/bun:1-slim AS base

WORKDIR /app

# Install dependencies first (layer cache). bun.lock is the repo lockfile;
# plain `bun install` lets it resolve the LiveKit deps the lockfile predates.
COPY package.json bun.lock ./
RUN bun install

# Copy the worker's import graph: the whole src/ (the worker reaches
# src/lib/livekit, src/lib/audio and src/integrations/supabase) plus the
# tsconfig for the @/ path alias that bun resolves.
COPY tsconfig.json ./
COPY src ./src

# Non-privileged user for the runtime.
ARG UID=10001
RUN adduser --disabled-password --gecos "" --home "/app" --shell "/sbin/nologin" --uid "${UID}" appuser
USER appuser

# The @livekit/agents worker listens on :8081 for the LiveKit health check.
EXPOSE 8081

CMD ["bun", "src/lib/livekit/agent-worker.ts", "start"]
