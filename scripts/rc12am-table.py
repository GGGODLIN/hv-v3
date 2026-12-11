# rc12am（僅 sim 摘要）: 讀 rc12am-round.sh 輸出 → 每派一行
import re,sys
d=sys.argv[1]
for sc in ['blade','bulwark','oc','arcane']:
    t=open(f'{d}/{sc}.txt').read()
    g=lambda p: (re.search(p,t) or [None,'?'])[1]
    print(f"{sc:8} floor={g(r'floorMed=([\d.]+)')} F100={g(r'f100=([\d.]+%)')} boss45 med/p90/max={g(r'AF \w+ boss45upMed=([\d.]+)')}/{g(r'boss45upP90=(\d+)')}/{g(r'boss45upMax=(\d+)')} gt25? maxLoss={g(r'maxRoundLoss%=(\d+)')}(p99 {g(r'p99=(\d+)')}) N55 med/p90/max={g(r'med55=([\d.]+)')}/{g(r'p90_55=(\d+)')}/{g(r'max55=(\d+)')} deaths={g(r'deathTypes=(\S+)')} chg3={g(r'deathsChgRun3=(\d+)')}")
    print("   ", g(r"(AJ .*)"))
    print("   ", g(r"(AN .*)"))
