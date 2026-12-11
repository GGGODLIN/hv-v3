#!/usr/bin/env bash
# rc12am（自訂，僅 sim）: 校準後 4 派 128 seeds 驗收（env -i）。用法：scripts/rc12am-round.sh <outdir> [extra VAR=val ...]
set -e; out=${1:?outdir}; shift; mkdir -p "$out"
for sc in blade bulwark oc arcane; do
  env -i PATH="$PATH" HOME="$HOME" SC=$sc SIM_R12AL_CAL_BLADE=1.36 SIM_R12AL_CAL_BULWARK=0.76 SIM_R12AL_CAL_OC=0.9 SIM_R12AL_CAL_ARCANE=1 "$@" npx tsx scripts/rc12ab-accept.ts 128 > "$out/$sc.txt" 2>&1 &
done; wait
