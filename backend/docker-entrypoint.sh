#!/bin/sh
set -e
echo "Running database migrations..."
npx typeorm-ts-node-commonjs migration:run -d src/database/data-source.ts
echo "Starting API..."
exec node dist/main.js
