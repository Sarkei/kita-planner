#!/usr/bin/env bash
#
# Deploy Kita-Planer: Image aus diesem Repo bauen, Compose neu starten, prüfen.
#
# Gebaut wird aus SOURCE_DIR (dieses Repo), gestartet in COMPOSE_DIR. Der
# Compose-Ordner enthält eine alte Kopie des Codes von Oktober — wer dort baut,
# liefert monatelang den falschen Stand aus. Deshalb steht das Image hier fest
# und Compose baut nicht selbst.
#
# Rollback: der vorherige Stand liegt als Tag rollback-<datum>-<sha>.
#   docker image tag kita_planner-kita-planner:rollback-… kita_planner-kita-planner:latest
#   cd /host/compose_files/kita_planner && docker compose up -d --no-build --no-deps kita-planner

set -euo pipefail

COMPOSE_DIR="${COMPOSE_DIR:-/volume1/docker/compose_files/kita_planner}"
SOURCE_DIR="$(cd "$(dirname "$0")/.." && pwd)"
IMAGE="kita_planner-kita-planner:latest"
HEALTH_URL="${HEALTH_URL:-https://demo-kita.nas-timgreen.com/api/health}"

# Im Agent-Container ist /volume1 nicht sichtbar, dort liegt es unter /host.
[ -d "$COMPOSE_DIR" ] || COMPOSE_DIR="/host/compose_files/kita_planner"

cd "$SOURCE_DIR"
SHA="$(git rev-parse --short HEAD 2>/dev/null || echo nogit)"
TAG="$(date +%Y%m%d)-$SHA"

if docker image inspect "$IMAGE" >/dev/null 2>&1; then
  docker image tag "$IMAGE" "kita_planner-kita-planner:rollback-$TAG"
  echo "[deploy] vorheriger Stand gesichert als rollback-$TAG"
fi

docker build --build-arg "VITE_API_URL=/api" -t "$IMAGE" -t "kita_planner-kita-planner:$TAG" .

cd "$COMPOSE_DIR"
docker compose up -d --no-build --no-deps kita-planner

for _ in $(seq 1 60); do
  if curl -fsS -o /dev/null "$HEALTH_URL"; then
    echo "[deploy] live: $HEALTH_URL"
    exit 0
  fi
  sleep 2
done

echo "[deploy] FEHLGESCHLAGEN: $HEALTH_URL antwortet nicht" >&2
exit 1
