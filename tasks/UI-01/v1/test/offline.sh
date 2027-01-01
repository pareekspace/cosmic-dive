#!/bin/zsh
# offline.sh <T>: everything that needs no browser, one part after another.
R="/Users/amitpareek/Documents/pareekspace/Cosmic Dive";V=${0:A:h};T=$1;cd "$R";unset HORIZONS_CONTACT;export PYTHONDONTWRITEBYTECODE=1 HTTPS_PROXY=http://127.0.0.1:9
mkdir -p $T/rb/acquisition $T/rb/cache $T/rb/public/ephemeris $T/rb/.sky-tools/spice $T/bl
cp acquisition/*.py $T/rb/acquisition/;cp -R cache/jpl $T/rb/cache/;cp -R .sky-tools/spice/kernels $T/rb/.sky-tools/spice/
cp public/ephemeris.js $T/rb/public/;cp -R science explorer atlas workspace.blood package.lock field desktop browser gpu $T/bl/;mkdir -p $T/bl/.blood-web/pkg;cp -R .blood-web/pkg/web $T/bl/.blood-web/pkg/
(cd $T/rb;"$R/.sky-tools/spice/venv/bin/python" acquisition/ephemeris.py;echo "exit $?") > "$V/rebuild.txt" 2>&1
n=0;for f in $(cd "$R";ls public/ephemeris) ;do cmp "$T/rb/public/ephemeris/$f" "$R/public/ephemeris/$f" && n=$((n+1));done;cmp $T/rb/public/check-ephemeris.json "$R/public/check-ephemeris.json" && n=$((n+1));echo "$n files identical of 15" >> "$V/rebuild.txt"
node "$V/dump.mjs" "$R" $T/dump.json;.sky-tools/spice/venv/bin/python "$V/raw.py" "$R" $T/dump.json > "$V/raw.txt" 2>&1;echo "raw exit $?"
node "$V/engine.mjs" "$R" > "$V/engine.txt" 2>&1;echo "engine exit $?"
PYTHONPATH=.sky-tools python3 acquisition/check_sample.py > "$V/check_sample.txt" 2>&1;echo "check_sample exit $?"
(cd $T/bl;export PATH="$R/.toolchain/toolchains/v0.0.26:$PATH";for x in science explorer atlas;do blood test $x/;echo "exit $x $?";done
for x in explorer:sky atlas:atlas;do blood build ${x%:*}.root -o ${x#*:}.wasm --emit cdylib --target wasm32-unknown-unknown --opt 3;cmp ${x#*:}.wasm "$R/public/${x#*:}.wasm" && echo ${x#*:} same;done) > "$V/blood.txt" 2>&1
echo offline done
