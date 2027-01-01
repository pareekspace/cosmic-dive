#!/bin/zsh
# Run from repository root. A rerun resumes completed batches for the
# identical frozen tree. Evidence remains in the candidate directory.
set -eu
unsetopt BG_NICE
V=${0:A:h}
stamp=$(shasum -a 256 "$V/../candidate.txt" | awk '{print $1}')
python3 "$V/hashes.py" > "$V/initial-hashes.txt"
function batch {
 local label=$1
 shift
 if [[ -f "$V/$label.done" && "$(<"$V/$label.done")" = "$stamp" ]]; then
  echo "$(date) $label already executed on $stamp";return 0
 fi
 echo "$(date) begin $label $*"
 zsh "$V/suite.sh" "$@" >> "$V/$label.log" 2>&1 || { echo "ERROR $label, see $label.log";return 1; }
 echo "$stamp" > "$V/$label.done"
 echo "$(date) complete $label"
}
function concurrent {
 local pid result=0
 for pid in "$@";do wait "$pid" || result=1;done
 return $result
}
function check_focus {
 if [[ -f "$V/STOP" ]]; then echo "Tester confirmed defect. See STOP.";exit 2;fi
 if grep -Eh '^FAIL|^ABORT' "$V"/{interaction,keyboard,edges}.txt "$V"/browser/{weeks,clock,loading,earth-playback,earth-playback-1x}.txt;then
  if [[ ! -f "$V/focus-reviewed.txt" ]];then echo "Focused checks need review before full run.";exit 2;fi
 fi
}
batch offline offline & off=$!
batch focus focus & foc=$!
concurrent "$off" "$foc"
check_focus
batch budgets budgets
batch startup startup
batch pages pages & pa=$!
batch routes other 18766 viewer http messages route late-mobile & routes=$!
batch network other 18767 drops & network=$!
concurrent "$pa" "$routes" "$network"
batch docks other 18768 dock moonpick & docks=$!
batch hidden other 18769 behind occlusion & hidden=$!
concurrent "$docks" "$hidden"
batch faults faults
python3 "$V/hashes.py" > "$V/final-hashes.txt"
echo "All batches returned. Inspect verdicts and evidence."
