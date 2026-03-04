#!/bin/sh
set -e

echo "==> Running database migration..."
npx tsx --tsconfig tsconfig.json db/migrate.ts

echo "==> Seeding knowledge base..."
npx tsx --tsconfig tsconfig.json db/seed.ts

echo "==> Starting application..."
exec node server.js
