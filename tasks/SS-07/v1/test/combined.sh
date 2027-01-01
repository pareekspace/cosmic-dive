#!/bin/zsh
# Execute all gates on one frozen tree. Each suite.sh invocation owns
# its process group, local server(s), port(s), evidence and scratch.
set -eu
V=${0:A:h}
function batch {
 local label=$1
 shift
 echo "$(date) begin $label $*"
 zsh "$V/suite.sh" "$@" > "$V/$label.log" 2>&1 || { echo "ERROR $label"; return 1; }
 echo "$(date) complete $label"
}
function concurrent {
 local pid
 for pid in "$@"; do wait "$pid" || return 1; done
}
python3 "$V/hashes.py" > "$V/initial-hashes.txt"
batch offline offline & off=$!
batch focus focus & foc=$!
concurrent "$off" "$foc"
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
