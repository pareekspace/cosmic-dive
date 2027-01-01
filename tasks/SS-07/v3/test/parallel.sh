#!/bin/zsh
# From repository root: zsh tasks/SS-07/v3/test/parallel.sh
# The whole mandatory suite on the frozen candidate. Independent jobs run five at a time,
# each with its own server, port, log and output file. Budgets and startup then run alone.
# The command returns 0 when everything ran: read the summary it prints for the verdicts.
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
  page) node "$V/pages.mjs" "$T" "$V/browser" http://127.0.0.1:8765/ ${cmd[3]:-2} $cmd[2] ;;
  offline) zsh "$V/offline.sh" "$T"; node "$V/dayone.mjs" "$R" /private/tmp/claude-501/s/675347695515/scratchpad/base06b > "$V/dayone.txt" ;;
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
T=$(mktemp -d /private/tmp/ss07-test.XXXXXX); mkdir -p "$V/logs" "$V/faults" "$T/mutants"; rm -f "$V"/faults/*.txt(N) "$V"/startup*.txt(N); : > "$V/parallel.txt"
python3 "$V/hashes.py" > "$V/hashes.txt" || { echo "ABORT candidate mismatch"; exit 1; }
python3 "$V/mutants.py" "$R" "$T/mutants" > "$T/w1" && python3 "$V/mutants2.py" "$R" "$T/mutants" > "$T/w2" && python3 "$V/mutants3.py" "$R" "$T/mutants" > "$T/w3" && python3 "$V/newfaults.py" "$R" "$T/mutants" > "$T/new" || { echo "ABORT fault setup"; exit 1; }
cat "$V/jobs.txt" "$T/w2" "$T/w3" "$T/new" | tr ' ' '\n' | grep : > "$V/fault-jobs.txt"
{
 n=18800
 echo "$((n++)) drops public drops"; echo "$((n++)) offline public offline"; echo "$((n++)) dock public dock"
 for j in interaction keyboard edges; do echo "$((n++)) $j public $j"; done
 echo "$((n++)) page-earth-playback-1x public page earth-playback 1"
 for p in weeks clock loading earth-playback satellites satellites-playback ephemeris earth mars orientation planets sun sky playback planets-playback orientation-playback; do echo "$((n++)) page-$p public page $p"; done
 for j in viewer http messages route late-mobile; do echo "$((n++)) $j public $j"; done
 for d in 47 90; do for p in 599 699 799 899; do for j in moonpick behind; do echo "$((n++)) $j-$p-$d public shots $j $p $d"; done; done; done
 echo "$((n++)) occlusion public shots occlusion 699 47"
 split -l 8 "$V/fault-jobs.txt" "$T/chunk-"
 for c in "$T"/chunk-*; do echo "$((n++)) faults-${c##*-} mutants faults $(tr '\n' ' ' < $c)"; done
} > "$T/list"
wc -l "$T/list" "$V/fault-jobs.txt"; echo "begin $(date) $T"
tr '\n' '\0' < "$T/list" | xargs -0 -n 1 -P 5 zsh "$V/parallel.sh" job "$T"
zsh "$V/parallel.sh" job "$T" "18990 budget public budget"
zsh "$V/parallel.sh" job "$T" "18991 page-budget public page budget"
python3 -m http.server 18992 --bind 127.0.0.1 --directory "$R/public" > "$T/server-18992.log" 2>&1 & s=$!
sleep 0.5
node "$V/startup.mjs" "$T" "$V/startup-alone.txt" 18992 80 alone > "$V/logs/startup-alone.log" 2>&1
w=(); for k in 1 2 3; do node "$V/startup.mjs" "$T" "$V/startup.txt" 18992 120 concurrent > "$V/logs/startup-$k.log" 2>&1 & w+=($!); done
wait $w; kill $s
python3 "$V/hashes.py" > "$V/final-hashes.txt"
echo "end $(date)"; cat "$V/final-hashes.txt"
echo "nonzero exits:"; grep -v ' exit 0 ' "$V/parallel.txt"
echo "missing jobs: $(( $(wc -l < "$T/list") + 2 - $(wc -l < "$V/parallel.txt") )); fault results $(cat "$V"/faults/*.txt | wc -l) of $(wc -l < "$V/fault-jobs.txt")"
echo "startup:"; cat "$V"/startup-alone.txt "$V/startup.txt"; grep ' exit ' "$V/logs/offline.log" "$V/blood.txt" "$V/rebuild.txt"; tail -n 1 "$V"/{rebuild,raw,engine}.txt
echo "faults undetected or timed out:"; grep -hE '\| (PASS|TIMEOUT)' "$V"/faults/*.txt
echo "failures outside faults:"; grep -lE '^(FAIL|ABORT)|RESULT FAIL|x FAIL' "$V"/*.txt "$V"/browser/*.txt "$V"/shots/*.txt(N) "$V"/dock/*.txt(N) "$V"/route/*.txt(N) "$V"/logs/[^f]*.log
true
