#!/bin/zsh
set -eu
cd tasks/UI-01
export TEST_PORT=18765
python3 -m http.server $TEST_PORT --bind 127.0.0.1 --directory ../../public > "$1/focused-server.log" 2>&1 & s=$!
trap 'kill $s 2>/dev/null' EXIT
sleep 0.5
kill -0 $s
node focused.mjs "$1" > "$1/focused.txt" 2>&1
