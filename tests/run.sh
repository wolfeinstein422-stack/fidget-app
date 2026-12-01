#!/bin/sh
# Usage: sh tests/run.sh quick | all
# Passing: one line. Failing: one line per failing test, then the first full reason.
set -u
case "${1:-quick}" in
  quick) pattern='tests/quick/*.test.js' ;;
  all)   pattern='tests/**/*.test.js' ;;
  *)     pattern="$1" ;;
esac
log=$(mktemp)
node --test "$pattern" >"$log" 2>&1
code=$?
pass=$(grep -E '^# pass' "$log" | awk '{print $3}')
fail=$(grep -E '^# fail' "$log" | awk '{print $3}')
if [ "$code" -eq 0 ]; then
  echo "${pass:-0} tests passed"
else
  echo "${fail:-?} failed, ${pass:-0} passed:"
  grep -E '^\s*not ok' "$log" | sed 's/^ */  /'
  echo "--- first failure ---"
  awk '/not ok/{f=1} f{print} /^\s*\.\.\.$/{if(f) exit}' "$log" | head -40
fi
rm -f "$log"
exit "$code"
