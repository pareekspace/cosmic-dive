#!/bin/zsh
# balance.sh <T> <V> ports...: one block of three browsers with 20 loads each per port, in the given order.
T=$1;V=$2;shift 2
for port in $@;do for k in 1 2 3;do node "$V/startup.mjs" $T "$V/startup.txt" $port 20 balanced >/dev/null & done;wait;done;echo done
