#!/bin/bash
# Diwali Party offline copy for macOS.
# Double-click to start. Keep the window open during class; close it (or press Control-C) to stop.
cd "$(dirname "$0")" || exit 1
if [ ! -f "kit/server.pl" ] || [ ! -d "site/diwali-party" ]; then
  echo
  echo "  Please UNZIP the whole folder first, then double-click START-Mac.command"
  echo "  inside the unzipped folder."
  echo
  read -n 1 -s -r -p "  Press any key to close."
  exit 1
fi
PERL=/usr/bin/perl
[ -x "$PERL" ] || PERL="$(command -v perl 2>/dev/null)"
if [ -z "$PERL" ]; then
  echo
  echo "  Perl was not found on this Mac."
  echo "  Please double-click OPEN-without-START.html instead."
  echo
  read -n 1 -s -r -p "  Press any key to close."
  exit 1
fi
exec "$PERL" kit/server.pl
