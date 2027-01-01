#!/bin/zsh
# From repository root. Each batch owns its ports and uses a fresh private directory.
set -eu
unsetopt BG_NICE
V=${0:A:h}
T=$(mktemp -d /private/tmp/ss07-test.XXXXXX)
R=$PWD
baseline=/private/tmp/ss07.3aLN9N/baseline
old=/private/tmp/claude-501/s/675347695515/scratchpad/base06b
export PYTHONDONTWRITEBYTECODE=1
unset HORIZONS_CONTACT
servers=()
function finish_servers {
 for pid in "${servers[@]}"; do kill "$pid" 2>/dev/null || true; done
}
trap finish_servers EXIT
function serve_test {
 python3 -m http.server "$1" --bind 127.0.0.1 --directory "$2" > "$T/server-$1.log" 2>&1 &
 servers+=($!)
 sleep 0.4
 kill -0 $!
}
function run_test { echo "$(date) node $1.mjs $T $2 ${*:3}"; node "$V/$1.mjs" "$T" "${@:2}"; }
function verify_pages { run_test pages "$V/browser" http://127.0.0.1:8765/ "$@"; }
function browser_checks {
 export TEST_PORT=$1;shift
 for job in "$@";do
  case $job in
  route) run_test route "$V/route" route ;;
  dock) run_test dock "$V/dock" ;;
  drops) run_test drops "$V" "$R/public" "$baseline" ;;
  occlusion) P=699 DAY=47 run_test occlusion "$V/shots" ;;
  moonpick|behind) for d in 47 90;do for p in 599 699 799 899;do P=$p DAY=$d run_test $job "$V/shots";done;done ;;
  *) run_test $job "$V" ;;
  esac
 done
}
function mutants {
 export TEST_PORT=$1
 shift
 run_test faults "$V/$1.txt" 2 "${@:2}"
}
echo "$(date) $V $T $@"
case $1 in
 offline)
 python3 "$V/hashes.py" > "$V/hashes.txt"
 zsh "$V/offline.sh" "$T"
 node "$V/dayone.mjs" "$R" "$old" > "$V/dayone.txt"
 ;;
 focus)
 serve_test 18761 "$R/public"
 export TEST_PORT=18761
 browser_checks 18761 interaction keyboard edges
 verify_pages 1 earth-playback
 verify_pages 2 weeks clock loading earth-playback
 ;;
 residual)
 serve_test 18771 "$R/public"
 export TEST_PORT=18771
 browser_checks 18771 keyboard edges
 verify_pages 1 earth-playback
 verify_pages 2 weeks clock loading earth-playback
 ;;
 budgets)
 serve_test 18762 "$R/public"
 export TEST_PORT=18762
 sw_vers; sysctl -n machdep.cpu.brand_string
 run_test budget "$V";verify_pages 2 budget
 ;;
 startup)
 serve_test 18763 "$R/public"
 run_test startup "$V/startup-alone.txt" 18763 80 alone
 serve_test 18764 "$R/public"
 loaders=(); for k in 1 2 3; do run_test startup "$V/startup.txt" 18764 120 concurrent > "$T/load-$k.txt" 2>&1 & loaders+=($!);done
 for pid in "${loaders[@]}";do wait $pid;done
 cat "$V/startup.txt"
 ;;
 pages)
 serve_test 18765 "$R/public"
 export TEST_PORT=18765
 verify_pages 2 satellites satellites-playback ephemeris earth mars orientation planets sun sky playback planets-playback orientation-playback
 ;;
 other)
 serve_test "$2" "$R/public"
 browser_checks "${@:2}"
 ;;
 faults)
 mkdir "$T/mutants"
 python3 "$V/mutants.py" "$R" "$T/mutants"
 python3 "$V/mutants2.py" "$R" "$T/mutants" > "$T/w2"
 python3 "$V/mutants3.py" "$R" "$T/mutants" > "$T/w3"
 python3 "$V/newfaults.py" "$R" "$T/mutants" > "$T/new"
 for port in 18772 18773 18774; do serve_test $port "$T/mutants"; done
 mutants 18772 faults $(cat "$V/jobs.txt") &
 a=$!
 mutants 18773 w1 $(cat "$T/new" "$T/w3"; tr ' ' '\n' < "$T/w2" | awk 'NR%2==1') &
 c=$!
 mutants 18774 w2 $(tr ' ' '\n' < "$T/w2" | awk 'NR%2==0') &
 d=$!
 wait "$a";wait "$c";wait "$d"
 ;;
 *) echo 'unknown batch' >&2;exit 1 ;;
esac
echo "done $(date)"
