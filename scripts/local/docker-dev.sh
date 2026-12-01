#!/bin/sh
set -eu
pnpm install --frozen-lockfile --store-dir /root/.local/share/pnpm/store
if [ "${1:-}" = "--site" ]; then
  # Compose 管理单个官网实例，避免重启后把旧容器 PID 误认成正在运行的 Astro。
  exec pnpm --filter @lycoboai/site dev --host 0.0.0.0 --port 4321 --ignore-lock
fi
exec node scripts/local/dev.mjs --docker "$@"
