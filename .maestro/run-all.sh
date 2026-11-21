#!/usr/bin/env bash
# Runs the Maestro flows on the attached phone and puts the videos, screenshots,
# logs and a JUnit report in e2e-output/<timestamp>/ (gitignored).
#
#   npm run automation            every flow in config.yaml, in its order
#   npm run automation -- 01 04   only those flows (config.yaml's order and
#                                 continueOnFailure don't apply to a pick)
#   npm run automation -- --write WRITES ON LIVE: write/write.yaml, the provider
#                                 resumed and the cleanup, then W1–W5 with W3b,
#                                 under a new run tag
#   npm run automation -- --clean WRITES ON LIVE: write/clean.yaml, the provider
#                                 resumed and the jobs earlier runs left open cancelled
#
# The flows in flows/ run on the live server and are browse-only. Before running,
# this script refuses any flow that taps a label that would write to the server
# (write/ may tap only the labels in WRITE_TAPS), or that uses a Maestro command
# that changes the phone's settings. It only reads the phone's state; it never
# wakes, unlocks or reconfigures it.
#
# Run it with Metro already running (`npm run phone`).
# The values below come from .maestro/.env.local (gitignored; copy .env.example),
# or from the shell. They name accounts and jobs that already exist on live:
#   MAESTRO_CUSTOMER_EMAIL, MAESTRO_CUSTOMER_PASSWORD
#   MAESTRO_TRADE             a trade name on the customer's Home
#   MAESTRO_BOOK_PROVIDER     a provider in that trade with free times
#   MAESTRO_REVIEW_JOB_ID     the customer's completed job with no review
#   MAESTRO_PROVIDER_EMAIL, MAESTRO_PROVIDER_PASSWORD   the provider account
#   MAESTRO_WRITE_ACCOUNTS    --write and --clean: the emails writes may run as,
#                             comma-separated; both accounts above must be in it
# Only the values the chosen flows and the subflows use are required.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
FLOWS="$ROOT/.maestro"
APP_ID=com.mahjooj.fixify

# Maestro's install folder and the JDK, so no terminal setup is needed.
export PATH="$PATH:$HOME/.maestro/bin"
export JAVA_HOME="${JAVA_HOME:-C:/Program Files/Java/jdk-21}"
command -v maestro > /dev/null || { echo "Maestro isn't installed (see docs/decisions.md)." >&2; exit 1; }

# The write modes take no flow numbers.
MODE=browse
case "${1:-}" in
  --write) MODE=write ;;
  --clean) MODE=clean ;;
esac
if [ "$MODE" != browse ]; then
  if [ "$#" -gt 1 ]; then
    echo "--$MODE runs on its own: no flow numbers with it." >&2
    exit 1
  fi
  shift
fi

# Which flows: the ones config.yaml lists, all or by number.
mapfile -t LISTED < <(grep -oE 'flows/[0-9]{2}-[A-Za-z0-9-]+\.yaml' "$FLOWS/config.yaml")
SELECTED=()
for arg in "$@"; do
  match=""
  if [[ "$arg" =~ ^[0-9]{1,2}$ ]]; then
    num="$(printf '%02d' "$((10#$arg))")"
    for flow in "${LISTED[@]}"; do
      [[ "$flow" == "flows/$num-"* ]] && match="$flow"
    done
  fi
  if [ -z "$match" ]; then
    echo "No runnable flow \"$arg\". Runnable (from config.yaml):" >&2
    printf '  %s\n' "${LISTED[@]}" >&2
    exit 1
  fi
  SELECTED+=("$FLOWS/$match")
done

if [ -f "$FLOWS/.env.local" ]; then
  set -a
  # shellcheck source=/dev/null
  . "$FLOWS/.env.local"
  set +a
fi

# A write run's tag, in the job's description and address: unique per run, so a job an
# earlier run left can't be taken for this run's.
if [ "$MODE" = write ]; then
  export MAESTRO_RUN_TAG="Maestro run $(date +%Y%m%d-%H%M%S)"
fi
# Writes run only as the accounts listed for them.
if [ "$MODE" != browse ]; then
  for email in "${MAESTRO_CUSTOMER_EMAIL:-}" "${MAESTRO_PROVIDER_EMAIL:-}"; do
    if [[ -z "$email" || ",${MAESTRO_WRITE_ACCOUNTS:-}," != *",$email,"* ]]; then
      echo "Refused: \"$email\" isn't in MAESTRO_WRITE_ACCOUNTS, the accounts writes may run as." >&2
      exit 1
    fi
  done
fi

# The ${MAESTRO_*} names the flows that will run and every subflow use.
if [ "$MODE" = write ]; then
  RUN_FILES=("$FLOWS"/write/*.yaml)
elif [ "$MODE" = clean ]; then
  RUN_FILES=("$FLOWS/write/clean.yaml" "$FLOWS/write/resume-accepting.yaml"
    "$FLOWS/write/cleanup.yaml" "$FLOWS/write/cancel-open-job.yaml")
elif [ "${#SELECTED[@]}" -eq 0 ]; then
  RUN_FILES=("${LISTED[@]/#/$FLOWS/}")
else
  RUN_FILES=("${SELECTED[@]}")
fi
mapfile -t REQUIRED < <(grep -ohE '\$\{MAESTRO_[A-Z_]+\}' "${RUN_FILES[@]}" "$FLOWS"/subflows/*.yaml \
  | tr -d '${}' | sort -u)
missing=0
for name in "${REQUIRED[@]}"; do
  if [ -z "${!name:-}" ]; then
    echo "Missing $name" >&2
    missing=1
  fi
done
[ "$missing" -eq 0 ] || exit 1

# Live guard: a tap on any of these labels would write to the server. Checked on every
# tap command, on text: under one, and on ROLE_BUTTON, which login.yaml taps by
# variable; case-blind, since Maestro's docs don't say whether text matching is.
WRITES='Send request|Send review|Create account|Accept|Decline|Mark as|Mark complete|Mark paid|Start job|Start now|Propose this time|Book this visit|Save|Cancel|Withdraw|Log out|Keep current time|Send a quote|Send quote|Send new price'
TAPS='\b(tapOn|doubleTapOn|longPressOn|text)'
# Every guard reads every flow, write/ too. write/ alone may tap these, exactly as
# written: the writes of the approved write path (E2b).
SCAN=("$FLOWS/flows" "$FLOWS/subflows" "$FLOWS/write")
WRITE_TAPS='Accepting new jobs|Send request|Cancel this job|Cancel job|Send a quote|Send quote|Accept|Start job|Start now|Mark as complete|Mark complete|Mark as paid\.\*|Mark paid|Send review'
if grep -rniE "($TAPS|ROLE_BUTTON):.*($WRITES)" "${SCAN[@]}" \
  | grep -vE "^$FLOWS/write/[^:]+:[0-9]+:\s*-?\s*(tapOn|text): '($WRITE_TAPS)'\s*$"; then
  echo "Refused: a flow above taps a label that writes to the server." >&2
  exit 1
fi
# A label from a variable hides from the check above, so only these may be tapped.
# MAESTRO_RUN_TAG only in write/: run-all.sh makes it, for a write run alone.
ALLOWED_VARS='ROLE_BUTTON|MAESTRO_TRADE|MAESTRO_BOOK_PROVIDER'
if grep -rniE "$TAPS:" "${SCAN[@]}" \
  | sed -E -e "s/\\\$\{($ALLOWED_VARS)\}//g" -e "\|^$FLOWS/write/|s/\\\$\{MAESTRO_RUN_TAG\}//g" \
  | grep -E '\$\{'; then
  echo "Refused: a flow above taps a label from a variable the live guard can't check." >&2
  exit 1
fi
# A key press has no label to check, and Enter can submit a form.
if grep -rnE "^\s*-?\s*pressKey\b" "${SCAN[@]}"; then
  echo "Refused: a flow above presses a key, which the live guard can't check." >&2
  exit 1
fi
# A tap by id or point has no label to check, so only the listed ones may run.
ALLOWED_IDS='android:id/autofill_save_no'
if grep -rnE "^\s*-?\s*(id|point):" "${SCAN[@]}" | grep -vE "id: '($ALLOWED_IDS)'"; then
  echo "Refused: a flow above taps by id or point, which the live guard can't check." >&2
  exit 1
fi
# Phone guard: commands that change the phone's settings or grant/deny permissions
# (launchApp grants every permission the app asks for; clearState + openLink don't).
SETTINGS='launchApp|setAirplaneMode|toggleAirplaneMode|setLocation|travel|setOrientation|setPermissions|addMedia|clearKeychain'
if grep -rnE "^\s*-?\s*($SETTINGS)\b|:\s*['\"]?(allow|deny)['\"]?\s*$" "${SCAN[@]}"; then
  echo "Refused: a flow above changes the phone's settings or permissions." >&2
  exit 1
fi

# The phone: exactly one, awake and unlocked. Only read, never changed.
devices="$(adb devices | grep -c $'\tdevice$' || true)"
if [ "$devices" -eq 0 ]; then
  echo "No phone over adb: plug it in, unlock it and allow USB debugging." >&2
  exit 1
fi
if [ "$devices" -gt 1 ]; then
  echo "More than one device on adb: leave only the phone connected." >&2
  exit 1
fi
# Read whole, then searched: grep -q on adb's pipe can stop adb mid-output, and with
# pipefail that misreads the phone's state.
power="$(adb shell dumpsys power)"
window="$(adb shell dumpsys window)"
if [[ "$power" != *'mWakefulness=Awake'* || "$window" == *'isKeyguardShowing=true'* ]]; then
  echo "The phone is asleep or locked: turn the screen on and unlock it." >&2
  exit 1
fi
# 10 s: a Metro busy bundling can take several seconds to answer.
if ! curl -s -m 10 http://localhost:8081/status | grep -q running; then
  echo "Metro isn't running: start it with npm run phone in another terminal." >&2
  exit 1
fi

# One run at a time: two Maestro runs fight over the phone's Maestro helper.
mkdir -p "$ROOT/e2e-output"
LOCK="$ROOT/e2e-output/.run.pid"
if [ -f "$LOCK" ] && kill -0 "$(cat "$LOCK")" 2> /dev/null; then
  echo "Another run is going (pid $(cat "$LOCK")): wait for it or stop it first." >&2
  exit 1
fi
echo "$$" > "$LOCK"

# Maestro's helper apps on the phone, left running by a stopped run, make the next
# run die at its first step. Stopped before the run and after it, even on Ctrl+C.
stop_helpers() {
  adb shell am force-stop dev.mobile.maestro > /dev/null 2>&1 || true
  adb shell am force-stop dev.mobile.maestro.test > /dev/null 2>&1 || true
}
cleanup() {
  stop_helpers
  rm -f "$LOCK"
}
trap cleanup EXIT
trap 'exit 130' INT TERM

stop_helpers
# A cold app: each run logs in once per account from a clean start.
adb shell am force-stop "$APP_ID"
adb reverse tcp:8081 tcp:8081 > /dev/null

OUT="$ROOT/e2e-output/$(date +%Y-%m-%d_%H-%M-%S)"
mkdir -p "$OUT"
cd "$OUT"

if [ "$MODE" = write ]; then
  TARGETS=("$FLOWS/write/write.yaml")
  echo "WRITES ON LIVE, as $MAESTRO_CUSTOMER_EMAIL and $MAESTRO_PROVIDER_EMAIL: the provider resumed, the cleanup, then W1–W5 with W3b as \"$MAESTRO_RUN_TAG\"."
  echo "About 17 minutes: six logins and a diagnosis; W3b pauses the provider for about 2."
elif [ "$MODE" = clean ]; then
  TARGETS=("$FLOWS/write/clean.yaml")
  echo "WRITES ON LIVE, as $MAESTRO_PROVIDER_EMAIL and $MAESTRO_CUSTOMER_EMAIL: resumes the provider, cancels the open Maestro run jobs."
elif [ "${#SELECTED[@]}" -eq 0 ]; then
  TARGETS=("$FLOWS")
  echo "Running every flow: ${LISTED[*]}"
else
  TARGETS=("${SELECTED[@]}")
  echo "Running: ${*}"
fi
echo "About a minute per login (one per account), then 10-60 s a flow."
echo "Each flow's live log: $OUT/<run>/<flow>/logs/maestro.log"

status=0
maestro test "${TARGETS[@]}" \
  --test-output-dir "$OUT" \
  --format junit --output "$OUT/report.xml" || status=$?

echo "Output: $OUT"
exit "$status"
