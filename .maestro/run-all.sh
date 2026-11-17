#!/usr/bin/env bash
# Runs every Maestro flow on the attached phone and puts the videos, screenshots,
# logs and a JUnit report in e2e-output/<timestamp>/ (gitignored).
#
# The flows run on the live server and are browse-only. Before running, this
# script refuses any flow that taps a label that would write to the server.
#
# Needs: Maestro on PATH, Metro running (npm run phone), and these variables
# (accounts and jobs that already exist on live):
#   MAESTRO_CUSTOMER_EMAIL, MAESTRO_CUSTOMER_PASSWORD
#   MAESTRO_TRADE             a trade name on the customer's Home
#   MAESTRO_BOOK_PROVIDER     a provider in that trade with free times
#   MAESTRO_REVIEW_JOB_ID     the customer's completed job with no review
#   MAESTRO_PROVIDER_EMAIL, MAESTRO_PROVIDER_PASSWORD   a paused provider
#   MAESTRO_PROVIDER_JOB_ID   their job under way, a scheduled next visit, no open proposal
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
FLOWS="$ROOT/.maestro"

REQUIRED=(
  MAESTRO_CUSTOMER_EMAIL MAESTRO_CUSTOMER_PASSWORD MAESTRO_TRADE MAESTRO_BOOK_PROVIDER
  MAESTRO_REVIEW_JOB_ID MAESTRO_PROVIDER_EMAIL MAESTRO_PROVIDER_PASSWORD MAESTRO_PROVIDER_JOB_ID
)
missing=0
for name in "${REQUIRED[@]}"; do
  if [ -z "${!name:-}" ]; then
    echo "Missing $name" >&2
    missing=1
  fi
done
[ "$missing" -eq 0 ] || exit 1

# Live guard: a tap on any of these labels would write to the server.
WRITES='Send request|Send review|Create account|Accept|Decline|Mark as|Start job|Propose this time|Book this visit|Save|Cancel|Withdraw|Log out|Keep current time|Send a quote|Send new price'
if grep -rnE "(tapOn|text):.*($WRITES)" "$FLOWS/flows" "$FLOWS/subflows"; then
  echo "Refused: a flow above taps a label that writes to the server." >&2
  exit 1
fi

adb reverse tcp:8081 tcp:8081

OUT="$ROOT/e2e-output/$(date +%Y-%m-%d_%H-%M-%S)"
mkdir -p "$OUT"
cd "$OUT"

status=0
maestro test "$FLOWS" \
  --test-output-dir "$OUT" \
  --format junit --output "$OUT/report.xml" || status=$?

echo "Output: $OUT"
exit "$status"
