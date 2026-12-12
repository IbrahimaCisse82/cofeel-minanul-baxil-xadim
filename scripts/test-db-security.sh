#!/usr/bin/env bash
# Rejoue toutes les migrations Supabase sur un PostgreSQL vierge puis lance
# les tests de sécurité RLS/RPC. Utilisé par la CI (GitHub Actions).
#
# Connexion via les variables standard PostgreSQL : PGHOST, PGPORT, PGUSER, PGPASSWORD.
# Usage : PGHOST=localhost PGUSER=postgres PGPASSWORD=postgres scripts/test-db-security.sh
# Ne JAMAIS pointer ces variables vers la base de production.
set -euo pipefail

export PGOPTIONS="${PGOPTIONS:-} -c client_min_messages=warning"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DB_NAME="cofeel_security_test"
ADMIN_URL="${PGDATABASE:-postgres}"
TEST_URL="$DB_NAME"

psql -d "$ADMIN_URL" -qX -c "DROP DATABASE IF EXISTS ${DB_NAME}" -c "CREATE DATABASE ${DB_NAME}"

psql -d "$TEST_URL" -qX -v ON_ERROR_STOP=1 -f "$ROOT/supabase/tests/00_supabase_stub.sql" >/dev/null

for f in $(ls "$ROOT"/supabase/migrations/*.sql | sort); do
  # pg_net est simulé par le stub (schéma net)
  sed 's/^CREATE EXTENSION IF NOT EXISTS pg_net.*$/-- pg_net simulé/' "$f" \
    | psql -d "$TEST_URL" -qX -v ON_ERROR_STOP=1 --set=client_min_messages=warning >/dev/null \
    || { echo "Échec de la migration $(basename "$f")"; exit 1; }
done
echo "Migrations rejouées : $(ls "$ROOT"/supabase/migrations/*.sql | wc -l)"

psql -d "$TEST_URL" -qX -v ON_ERROR_STOP=1 -f "$ROOT/supabase/tests/10_security_tests.sql" 2>&1 \
  | sed -n 's/^psql:[^:]*:[0-9]*: NOTICE:  //p; /^==/p; /ÉCHEC\|ERROR/p'
status=${PIPESTATUS[0]}

psql -d "$ADMIN_URL" -qX -c "DROP DATABASE IF EXISTS ${DB_NAME}" >/dev/null
exit "$status"
