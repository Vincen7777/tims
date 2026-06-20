#!/bin/bash
# deploy.sh — Update TIMS production

set -e

echo "📦 Building frontend..."
cd frontend
npm ci
npm run build
cd ..

echo "🐳 Building & restarting containers..."
docker compose -f docker-compose.prod.yml build backend
docker compose -f docker-compose.prod.yml up -d --no-deps backend nginx

echo "🔄 Running database migration..."
docker compose -f docker-compose.prod.yml exec backend npx prisma migrate deploy

echo "✅ Deployment selesai!"
echo "🌐 https://tims.yourcompany.com"
