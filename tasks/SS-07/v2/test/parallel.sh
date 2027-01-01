#!/bin/zsh
# From repository root: parallel.sh [pid of a running startup batch]
# Same runners, pages and fault cases as combined.sh after startup, five at a time.
# Every job has its own server, port, log and output file. Startup still runs alone.
set -u
V=${0:A:h}; R=$PWD
if [[ ${1:-} = job ]]; then
 T=$2; line=$3; f=(${=line}); port=$f[1]; name=$f[2]; dir=$f[3]; cmd=(${f[4,-1]})
 python3 -m http.server $port --bind 127.0.0.1 --directory "$([[ $dir = mutants ]] && echo $T/mutants || echo $R/public)" > "$T/server-$port.log" 2>&1 & s=$!
 trap 'kill $s 2>/dev/null' EXIT
 sleep 0.5; kill -0 $s || { echo "ABORT $name server"; exit 1; }
 export TEST_PORT=$port
 began=$(date +%s)
 case $cmd[1] in
  page) node "$V/pages.mjs" "$T" "$V/browser" http://127.0.0.1:8765/ 2 $cmd[2] ;;
  drops) node "$V/drops.mjs" "$T" "$V" "$R/public" /private/tmp/ss07.3aLN9N/baseline ;;
  route) node "$V/route.mjs" "$T" "$V/route" route ;;
  dock) node "$V/dock.mjs" "$T" "$V/dock" ;;
  shots) P=$cmd[3] DAY=$cmd[4] node "$V/$cmd[2].mjs" "$T" "$V/shots" ;;
  faults) node "$V/faults.mjs" "$T" "$V/faults/$name.txt" 2 ${cmd[2,-1]} ;;
  *) node "$V/$cmd[1].mjs" "$T" "$V" ;;
 esac > "$V/logs/$name.log" 2>&1
 code=$?; echo "$name exit $code $(( $(date +%s) - began )) s" | tee -a "$V/parallel.txt"; exit 0
fi
export PYTHONDONTWRITEBYTECODE=1
if [[ -n ${1:-} ]]; then while kill -0 $1 2>/dev/null; do sleep 1; done; fi
[[ $(grep -c '^concurrent.*120 of 120 started, 0 failed' "$V/startup.txt" 2>/dev/null) = 3 ]] || { echo "startup incomplete"; exit 1; }
T=$(mktemp -d /private/tmp/ss07-test.XXXXXX); mkdir -p "$V/logs" "$V/faults" "$T/mutants"; rm -f "$V"/faults/*.txt; : > "$V/parallel.txt"
python3 "$V/mutants.py" "$R" "$T/mutants" > "$T/w1" && python3 "$V/mutants2.py" "$R" "$T/mutants" > "$T/w2" && python3 "$V/mutants3.py" "$R" "$T/mutants" > "$T/w3" && python3 "$V/newfaults.py" "$R" "$T/mutants" > "$T/new" || { echo "ABORT fault setup"; exit 1; }
cat "$V/jobs.txt" "$T/w2" "$T/w3" "$T/new" | tr ' ' '\n' | grep : > "$V/fault-jobs.txt"
{
 n=18800
 for p in satellites satellites-playback ephemeris earth mars orientation planets sun sky playback planets-playback orientation-playback; do echo "$((n++)) page-$p public page $p"; done
 for j in viewer http messages route late-mobile drops dock; do echo "$((n++)) $j public $j"; done
 for d in 47 90; do for p in 599 699 799 899; do for j in moonpick behind; do echo "$((n++)) $j-$p-$d public shots $j $p $d"; done; done; done
 echo "$((n++)) occlusion public shots occlusion 699 47"
 split -l 8 "$V/fault-jobs.txt" "$T/chunk-"
 for c in "$T"/chunk-*; do echo "$((n++)) faults-${c##*-} mutants faults $(tr '\n' ' ' < $c)"; done
} > "$T/list"
wc -l "$T/list" "$V/fault-jobs.txt"; echo "begin $(date) $T"
tr '\n' '\0' < "$T/list" | xargs -0 -n 1 -P 5 zsh "$V/parallel.sh" job "$T"
python3 "$V/hashes.py" > "$V/final-hashes.txt"
echo "end $(date)"; cat "$V/final-hashes.txt"
echo "nonzero exits:"; grep -v ' exit 0 ' "$V/parallel.txt"
echo "missing jobs: $(( $(wc -l < "$T/list") - $(wc -l < "$V/parallel.txt") )); fault results $(cat "$V"/faults/*.txt | wc -l) of $(wc -l < "$V/fault-jobs.txt")"
echo "faults undetected or timed out:"; grep -hE '\| (PASS|TIMEOUT)' "$V"/faults/*.txt
echo "failures outside faults:"; grep -lE '^(FAIL|ABORT)|RESULT FAIL|x FAIL' "$V"/*.txt "$V"/browser/*.txt "$V"/shots/*.txt "$V"/dock/*.txt "$V"/route/*.txt "$V"/logs/[^f]*.log
true
