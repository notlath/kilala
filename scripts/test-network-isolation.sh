#!/bin/sh
# Linux-only regression for #33. Change addresses in a disposable outer
# namespace while the npm runner starts both servers and Chromium inside it.
exec unshare --map-root-user --net sh -eu <<'TEST'
ip link set lo up
ip link add transient type dummy
ip link set transient up
while true; do
  ip address add 192.0.2.2/24 dev transient
  sleep 0.025
  ip address del 192.0.2.2/24 dev transient
  sleep 0.025
done &
changes=$!
trap 'kill "$changes" 2>/dev/null || true' EXIT
npm run test:e2e -- tests/onboarding.spec.ts -g 'welcome explains' --repeat-each=6
kill -0 "$changes" 2>/dev/null || {
  echo 'Address changes stopped before the tests finished.' >&2
  exit 1
}
TEST
