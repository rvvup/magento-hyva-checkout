#!/bin/bash
# The e2e need the Rvvup payment methods, which the storefront only renders when the Rvvup API answers its
# lookups in time. When it does not, every test that needs a Rvvup method fails one by one, each of them retried,
# which turns an unavailable API into a run of half an hour. Check it once, up front, and stop with a clear message.
set -u

BASE_URL="${1:-http://local.dev.rvvuptech.com:89}"
ATTEMPTS="${2:-12}"
DELAY="${3:-10}"

for attempt in $(seq 1 "$ATTEMPTS"); do
    # rvvup_parameters is printed as escaped JSON, so look for its "card" settings key (\u0022card\u0022). The page is
    # read in full before it is searched: grep -q stops at the first match, which would make curl fail on a pipe.
    page=$(curl -s --max-time 60 "$BASE_URL/")
    if grep -q 'u0022card\\u0022' <<< "$page"; then
        echo "Rvvup payment settings are served (attempt $attempt)."
        exit 0
    fi
    echo "Rvvup payment settings are not served yet (attempt $attempt of $ATTEMPTS), retrying in ${DELAY}s."
    sleep "$DELAY"
done

echo "::error::The storefront did not serve the Rvvup payment settings after $ATTEMPTS attempts. The Rvvup API is probably unavailable or too slow, the e2e would only fail one by one."
exit 1
