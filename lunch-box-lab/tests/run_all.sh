#!/bin/bash
# Runs every regression suite against the built file (default: ../index.html next to this folder; set LBL_URL=file:///path/to/file.html to test another build). Exit code 1 if anything fails.
cd "$(dirname "$0")"
# Without LBL_URL the suites used to look for a file that is not there, crash, and still print "ok".
# Default to the page in this folder's parent, and count any crash as a failure.
export LBL_URL="${LBL_URL:-file://$(cd .. && pwd)/index.html}"
case "$LBL_URL" in file://*) [ -f "${LBL_URL#file://}" ] || { echo "page not found: $LBL_URL"; exit 1; };; esac
echo "testing $LBL_URL"
fail=0
for t in classes leaks axe nostore voice anime weights rubric review3 full pack speed wheel soak stamps review4 names home offline pack3d speed3d roll qrpop intro fit book book-story bento3d icecream; do
  out=$(node $t.js 2>&1); code=$?
  if [ $code -ne 0 ] || echo "$out" | grep -qE "FAIL|Error:|TimeoutError|ERR_FILE_NOT_FOUND|triggerUncaughtException|ERR \[ '|ERRORS \[ '|^overflow"; then
    echo "== $t FAILED"; echo "$out" | tail -15; fail=1
  else
    echo "== $t ok"
  fi
done
exit $fail
