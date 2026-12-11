# QA cp9-rc12al (49f16d5) 報告（時間 Asia/Taipei）

## bl1 (事件行 1–1014)
### 自動統計（已驗證）
```
last floor 75
BOSS rounds: [(5, 2, ''), (10, 6, ''), (15, 7, ''), (20, 7, ''), (25, 9, ''), (30, 2, ''), (35, 2, ''), (40, 2, ''), (45, 8, ''), (50, 13, ''), (55, 8, ''), (60, 8, ''), (65, 7, ''), (70, 4, ''), (75, 27, '⚠')]
normal rounds F>=75: []
normal >=20: []
normal F55+: [(56, 9), (58, 9), (61, 10), (63, 7), (66, 16), (68, 11), (71, 11), (73, 13)]
GRP 33 1 A 164 492 0 below_lo  dodge/block:False kill:True stun:False chg:True
GRP 45 5 A 165 335 33 below_lo  dodge/block:False kill:False stun:False chg:True
GRP 45 6 A 232 335 39 below_lo  dodge/block:False kill:True stun:False chg:False
GRP 58 2 Q 232 499 208 below_lo  dodge/block:False kill:True stun:False chg:True
GRP 60 1 E 173 582 0 below_lo  dodge/block:False kill:True stun:False chg:True
GRP 61 1 Q 166 499 0 below_lo  dodge/block:False kill:True stun:False chg:True
[(23, 196, 252), (24, 55, 56), (25, 0, 1), (26, 0, 1)]
ckpt [(10, 13), (20, 10), (30, 9), (40, 11), (50, 12), (60, 7), (70, 4)]
GRP in-range: 10
D 檢查 10 回合（重複略過 0，喝藥/回血排除 0）  實際<A 0 (0.0%，目標 ≤5%)  實際>B 1 (10.0%，僅資訊)
grphi 0
MERCHANT [(37, 11, 0, 11), (59, 6, 1, 7), (62, 6, 1, 7), (64, 6, 1, 7), (67, 3, 1, 4), (69, 3, 1, 4), (72, 3, 1, 4), (74, 3, 1, 4)]
```
```
王F30 回合(turnlog列數)=2 [driver fightEnd.turns=1] 對王總傷=2844 平均/回合=1422 最大單擊=0(0%maxHP) 王戰喝藥=0 藥 戰前9→戰後10 HP末 505/820
王F35 回合(turnlog列數)=2 [driver fightEnd.turns=1] 對王總傷=3037 平均/回合=1518 最大單擊=155(19%maxHP) 王戰喝藥=0 藥 戰前10→戰後11 HP末 564/820
王F40 回合(turnlog列數)=2 [driver fightEnd.turns=1] 對王總傷=3172 平均/回合=1586 最大單擊=70(9%maxHP) 王戰喝藥=0 藥 戰前11→戰後12 HP末 708/820
王F45 回合(turnlog列數)=8 [driver fightEnd.turns=7] 對王總傷=9732 平均/回合=1216 最大單擊=164(20%maxHP) 王戰喝藥=1 藥 戰前13→戰後13 HP末 805/832
王F50 回合(turnlog列數)=13 [driver fightEnd.turns=12] 對王總傷=18405 平均/回合=1415 最大單擊=199(24%maxHP) 王戰喝藥=2 藥 戰前12→戰後11 HP末 659/832
王F55 回合(turnlog列數)=8 [driver fightEnd.turns=7] 對王總傷=16570 平均/回合=2071 最大單擊=249(30%maxHP) 王戰喝藥=1 藥 戰前9→戰後9 HP末 342/832
王F60 回合(turnlog列數)=8 [driver fightEnd.turns=7] 對王總傷=26254 平均/回合=3281 最大單擊=277(33%maxHP) 王戰喝藥=1 藥 戰前7→戰後7 HP末 600/832
王F65 回合(turnlog列數)=7 [driver fightEnd.turns=6] 對王總傷=22337 平均/回合=3191 最大單擊=291(35%maxHP) 王戰喝藥=2 藥 戰前7→戰後6 HP末 412/832
王F70 回合(turnlog列數)=4 [driver fightEnd.turns=3] 對王總傷=28266 平均/回合=7066 最大單擊=291(35%maxHP) 王戰喝藥=1 藥 戰前4→戰後4 HP末 569/832
```
### 手動記錄 bl1
- 結束：F75 首領戰死亡（27 回合 ⚠，藥已用完）。F60 開場藥 7。死因：第 27 回合 -216（佔最大 HP 26%，蓄力大招），前 3 回合 -55 / -0 / -216。死亡截圖：/workspace/qa-cp9-rc12al-shots/bl1-death.png（含死因）。
- 存檔：/workspace/qa-saves/rc12al-blade1-end.json（turnlog 112 列，&fresh 後為本局資料，runId 單一）。
- driver 的 fightEnd.turns 比 turnlog 列數與死亡訊息少 1（如 F75 driver 26、遊戲訊息 27），本報告以 turnlog 列數為準（已驗證）。無法用 window.hvFight（page.evaluate 被工具禁止），平均每回合對王傷害＝turnlog.bossDmg 總和／列數。
- over-hi（D 實際 < A）0；整回合 > hi：grphi 0。
- 手感（推測）：2/5 — F75 王 27 回合拖太久、藥用光後被蓄力大招收掉。

## bw1 (事件行 1015–1712)
### 自動統計（已驗證）
```
last floor 55
BOSS rounds: [(5, 8, ''), (10, 6, ''), (15, 4, ''), (20, 5, ''), (25, 10, ''), (30, 5, ''), (35, 10, ''), (40, 14, ''), (45, 4, ''), (50, 14, ''), (55, 7, '')]
normal rounds F>=75: []
normal >=20: []
normal F55+: []
[(3, 313, 201), (4, 137, 827), (5, 285, 514), (6, 0, 229)]
ckpt [(10, 12), (20, 11), (30, 11), (40, 10), (50, 8)]
GRP in-range: 3
D 檢查 3 回合（重複略過 0，喝藥/回血排除 0）  實際<A 0 (0.0%，目標 ≤5%)  實際>B 1 (33.3%，僅資訊)
grphi 0
MERCHANT [(4, 13, 0, 13), (7, 12, 0, 12), (9, 12, 0, 12), (12, 12, 0, 12), (19, 11, 0, 11), (22, 11, 0, 11), (27, 11, 0, 11), (34, 11, 0, 11), (52, 4, 1, 5), (54, 3, 1, 4)]
```
```
王F30 回合(turnlog列數)=5 [driver fightEnd.turns=4] 對王總傷=2885 平均/回合=577 最大單擊=193(17%maxHP) 王戰喝藥=1 藥 戰前11→戰後11 HP末 1085/1132
王F35 回合(turnlog列數)=10 [driver fightEnd.turns=9] 對王總傷=3827 平均/回合=382 最大單擊=169(15%maxHP) 王戰喝藥=2 藥 戰前11→戰後10 HP末 1132/1132
王F40 回合(turnlog列數)=14 [driver fightEnd.turns=13] 對王總傷=4592 平均/回合=328 最大單擊=263(23%maxHP) 王戰喝藥=1 藥 戰前10→戰後10 HP末 1102/1132
王F45 回合(turnlog列數)=4 [driver fightEnd.turns=3] 對王總傷=5879 平均/回合=1469 最大單擊=171(15%maxHP) 王戰喝藥=0 藥 戰前10→戰後11 HP末 677/1140
王F50 回合(turnlog列數)=14 [driver fightEnd.turns=13] 對王總傷=10478 平均/回合=748 最大單擊=284(25%maxHP) 王戰喝藥=3 藥 戰前8→戰後6 HP末 629/1140
```
### 手動記錄 bw1
- 結束：F55 首領戰（守護狂戰・守門者・風羽野豬）第 7 回合死亡（7 回合，未到 F60，F60 藥數 n/a）。死前 3 回合：T5 -285、T6 -0、T7 -399（蓄力大招重擊，單擊 399 = 35% 最大 HP，剛好在 35% 邊界）。死時剩 3 瓶藥但「藥水冷卻中（還剩 1 回合）」；HP 229，面板預估 399、防禦淨 HP 約 0–475，★ 建議 S 靈動架勢 → Q 盾擊（打斷），首領仍完成蓄力大招。死亡截圖：/workspace/qa-cp9-rc12al-shots/bw1-death.png。
- 本場 F55 王沒有 fightEnd（死亡），對王傷害見存檔 turnlog：/workspace/qa-saves/rc12al-bulwark1-end.json。
- D 檢查實際<A 0；grphi 0；over-hi 0。
- 手感（推測）：2/5 — 藥水冷卻 + 蓄力大招在 HP 229 時被一擊收掉，沒有可行解。

## oc1 (事件行 1713–2509)
### 自動統計（已驗證）
```
last floor 60
BOSS rounds: [(5, 5, ''), (10, 5, ''), (15, 4, ''), (20, 3, ''), (25, 3, ''), (30, 7, ''), (35, 5, ''), (40, 8, ''), (45, 16, ''), (50, 13, ''), (55, 12, ''), (60, 14, '')]
normal rounds F>=75: []
normal >=20: []
normal F55+: [(56, 14), (58, 11)]
GRP 10 3 Q 180 528 144 below_lo  dodge/block:False kill:True stun:False chg:False
GRP 30 3 Q 88 574 0 below_lo  dodge/block:False kill:True stun:False chg:True
GRP 35 3 Q 122 664 7 below_lo  dodge/block:False kill:True stun:False chg:True
GRP 40 6 Q 108 584 10 below_lo  dodge/block:False kill:True stun:False chg:True
GRP 43 1 Q 164 492 0 below_lo  dodge/block:False kill:True stun:False chg:True
GRP 50 8 D 229 574 164 below_lo  dodge/block:False kill:True stun:False chg:False
[(10, 0, 205), (11, 0, 42), (12, 0, 42), (13, 0, 1)]
ckpt [(10, 13), (20, 12), (30, 14), (40, 14), (50, 9), (60, 2)]
GRP in-range: 7
D 檢查 13 回合（重複略過 0，喝藥/回血排除 0）  實際<A 0 (0.0%，目標 ≤5%)  實際>B 3 (23.1%，僅資訊)
grphi 0
MERCHANT [(14, 12, 0, 12), (19, 12, 0, 12), (24, 13, 0, 13), (29, 14, 0, 14), (34, 14, 0, 14), (42, 13, 0, 13), (49, 9, 0, 9), (54, 4, 1, 5), (59, 1, 1, 2)]
```
```
王F30 回合(turnlog列數)=7 [driver fightEnd.turns=6] 對王總傷=2500 平均/回合=357 最大單擊=236(29%maxHP) 王戰喝藥=1 藥 戰前14→戰後13 HP末 822/822
王F35 回合(turnlog列數)=5 [driver fightEnd.turns=4] 對王總傷=2951 平均/回合=590 最大單擊=123(15%maxHP) 王戰喝藥=0 藥 戰前14→戰後14 HP末 602/822
王F40 回合(turnlog列數)=8 [driver fightEnd.turns=7] 對王總傷=3911 平均/回合=488 最大單擊=0(0%maxHP) 王戰喝藥=1 藥 戰前14→戰後13 HP末 531/822
王F45 回合(turnlog列數)=17 [driver fightEnd.turns=16] 對王總傷=8278 平均/回合=486 最大單擊=164(20%maxHP) 王戰喝藥=4 藥 戰前12→戰後9 HP末 813/822
王F50 回合(turnlog列數)=13 [driver fightEnd.turns=12] 對王總傷=16414 平均/回合=1262 最大單擊=164(20%maxHP) 王戰喝藥=3 藥 戰前9→戰後7 HP末 816/822
王F55 回合(turnlog列數)=12 [driver fightEnd.turns=11] 對王總傷=13252 平均/回合=1104 最大單擊=163(20%maxHP) 王戰喝藥=2 藥 戰前5→戰後4 HP末 816/816
```
### 手動記錄 oc1
- 結束：F60 首領戰第 14 回合死亡（14 回合，未過 ⚠）。F60 開場藥 2（F55 王前 5 瓶 → 王戰後 4 → F60 前 2，藥耗盡後被風晶遊俠 163 收掉）。死前 3 回合：T12 -0、T13 -41、T14 -163（最後一擊佔 20% 最大 HP）。死亡截圖：/workspace/qa-cp9-rc12al-shots/oc1-death.png。
- F45 王：turnlog 列數 17、an 腳本 16（相差 1，已驗證兩者都 ≤20）。F55+ 一般戰：F56 14、F58 11。
- 手感（推測）：2/5 — 藥水供應追不上王戰消耗（F45 王一場喝 4 瓶），F60 前只剩 2 瓶。

## ar1 (事件行 2510–3527)
### 自動統計（已驗證）
```
last floor 65
BOSS rounds: [(5, 6, ''), (10, 8, ''), (15, 10, ''), (20, 12, ''), (25, 8, ''), (30, 7, ''), (35, 8, ''), (40, 12, ''), (45, 21, ''), (50, 11, ''), (55, 14, ''), (60, 13, ''), (65, 12, '')]
normal rounds F>=75: []
normal >=20: []
normal F55+: [(56, 11), (58, 11), (61, 8), (63, 11)]
GRP 35 1 D 249 564 126 below_lo  dodge/block:False kill:False stun:False chg:True
GRP 45 18 D 260 411 92 below_lo  dodge/block:False kill:False stun:False chg:True
GRP 53 7 A 267 526 143 below_lo  dodge/block:False kill:True stun:False chg:False
GRP 56 9 A 270 532 193 below_lo  dodge/block:False kill:True stun:False chg:True
GRP 63 8 A 158 545 0 below_lo  dodge/block:False kill:True stun:False chg:True
GRP 65 9 D 40 415 38 below_lo  dodge/block:False kill:False stun:False chg:True
[(8, 0, 52), (9, 38, 52), (10, 13, 14), (11, 0, 1)]
ckpt [(10, 13), (20, 12), (30, 13), (40, 12), (50, 8), (60, 4)]
GRP in-range: 24
D 檢查 15 回合（重複略過 0，喝藥/回血排除 1）  實際<A 0 (0.0%，目標 ≤5%)  實際>B 3 (20.0%，僅資訊)
grphi 0
MERCHANT [(4, 13, 0, 13), (19, 12, 0, 12), (29, 13, 0, 13), (32, 13, 0, 13), (34, 13, 0, 13), (37, 13, 0, 13), (47, 7, 1, 8), (49, 7, 1, 8), (52, 7, 1, 8), (54, 6, 1, 7), (57, 5, 1, 6), (59, 3, 1, 4), (64, 0, 1, 1)]
```
```
王F30 回合(turnlog列數)=7 [driver fightEnd.turns=6] 對王總傷=3662 平均/回合=523 最大單擊=175(20%maxHP) 王戰喝藥=1 藥 戰前13→戰後13 HP末 876/876
王F35 回合(turnlog列數)=8 [driver fightEnd.turns=7] 對王總傷=4774 平均/回合=596 最大單擊=0(0%maxHP) 王戰喝藥=1 藥 戰前13→戰後13 HP末 723/894
王F40 回合(turnlog列數)=12 [driver fightEnd.turns=11] 對王總傷=5491 平均/回合=457 最大單擊=182(20%maxHP) 王戰喝藥=2 藥 戰前12→戰後11 HP末 912/912
王F45 回合(turnlog列數)=21※ [driver fightEnd.turns=20] 對王總傷=8049 平均/回合=383 最大單擊=325(35%maxHP) 王戰喝藥=4 藥 戰前11→戰後8 HP末 700/930
王F50 回合(turnlog列數)=11 [driver fightEnd.turns=10] 對王總傷=8650 平均/回合=786 最大單擊=331(35%maxHP) 王戰喝藥=1 藥 戰前8→戰後8 HP末 807/948
王F55 回合(turnlog列數)=14 [driver fightEnd.turns=13] 對王總傷=10825 平均/回合=773 最大單擊=0(0%maxHP) 王戰喝藥=1 藥 戰前7→戰後7 HP末 926/966
王F60 回合(turnlog列數)=13 [driver fightEnd.turns=12] 對王總傷=12469 平均/回合=959 最大單擊=344(35%maxHP) 王戰喝藥=2 藥 戰前4→戰後3 HP末 641/984
```
### 手動記錄 ar1
- 結束：F65 首領戰（嗜血迅捷・塔主・風冠騎士）第 12 回合死亡（F65 王 12 回合）。F60 開場藥 4；F64 商人後只剩 1 瓶、F65 開戰藥 0。死前 3 回合：T10 -38、T11 -13、T12 -322（蓄力大招，佔最大 HP 32%）。HP 1、0 藥時 ★ 為 D 防禦賭保命。死亡截圖：/workspace/qa-cp9-rc12al-shots/ar1-death.png。
- F45 王 21 回合 ※（turnlog 列數）。最大單擊最高 35%（F45 325/930、F50 331/948、F60 344/984，皆未超過 35%）。
- 手感（推測）：2/5 — 藥水逐場耗盡（F45 王 4 瓶），F65 前 0 瓶只能賭防禦。

## bl2 (事件行 3528–4414)
### 自動統計（已驗證）
```
last floor 68
BOSS rounds: [(5, 4, ''), (10, 2, ''), (15, 5, ''), (20, 17, ''), (25, 9, ''), (30, 3, ''), (35, 6, ''), (40, 2, ''), (45, 4, ''), (50, 9, ''), (55, 10, ''), (60, 13, ''), (65, 25, '')]
normal rounds F>=75: []
normal >=20: []
normal F55+: [(56, 10), (58, 11), (61, 16), (63, 11), (66, 12), (68, 8)]
GRP 25 7 A 116 323 25 below_lo  dodge/block:False kill:True stun:False chg:False
GRP 56 5 W 167 502 0 below_lo  dodge/block:False kill:True stun:False chg:True
GRP 65 2 D 239 555 151 below_lo  dodge/block:False kill:False stun:False chg:True
GRP 65 13 A 161 341 0 below_lo  dodge/block:False kill:True stun:False chg:True
GRP 68 5 D 129 641 -239 below_lo  dodge/block:False kill:False stun:False chg:True
[(4, 0, 323), (5, 162, 163), (7, 27, 28), (8, 0, 1)]
ckpt [(10, 12), (20, 12), (30, 10), (40, 11), (50, 13), (60, 8)]
GRP in-range: 7
D 檢查 8 回合（重複略過 0，喝藥/回血排除 0）  實際<A 0 (0.0%，目標 ≤5%)  實際>B 3 (37.5%，僅資訊)
grphi 0
MERCHANT [(22, 9, 0, 9), (32, 11, 0, 11), (52, 13, 0, 13), (59, 7, 1, 8), (64, 4, 1, 5), (67, 0, 1, 1)]
```
```
王F30 回合(turnlog列數)=3 [driver fightEnd.turns=2] 對王總傷=3266 平均/回合=1088 最大單擊=167(20%maxHP) 王戰喝藥=0 藥 戰前10→戰後11 HP末 549/838
王F35 回合(turnlog列數)=6 [driver fightEnd.turns=5] 對王總傷=4935 平均/回合=822 最大單擊=0(0%maxHP) 王戰喝藥=1 藥 戰前11→戰後11 HP末 733/838
王F40 回合(turnlog列數)=2 [driver fightEnd.turns=1] 對王總傷=3579 平均/回合=1789 最大單擊=146(17%maxHP) 王戰喝藥=0 藥 戰前11→戰後12 HP末 722/838
王F45 回合(turnlog列數)=4 [driver fightEnd.turns=3] 對王總傷=10001 平均/回合=2500 最大單擊=293(35%maxHP) 王戰喝藥=0 藥 戰前13→戰後14 HP末 395/838
王F50 回合(turnlog列數)=9 [driver fightEnd.turns=8] 對王總傷=13410 平均/回合=1490 最大單擊=293(35%maxHP) 王戰喝藥=1 藥 戰前13→戰後13 HP末 367/838
王F55 回合(turnlog列數)=10 [driver fightEnd.turns=9] 對王總傷=19982 平均/回合=1998 最大單擊=147(18%maxHP) 王戰喝藥=2 藥 戰前12→戰後11 HP末 348/838
王F60 回合(turnlog列數)=13 [driver fightEnd.turns=12] 對王總傷=22400 平均/回合=1723 最大單擊=160(19%maxHP) 王戰喝藥=2 藥 戰前8→戰後7 HP末 455/838
王F65 回合(turnlog列數)=25※ [driver fightEnd.turns=24] 對王總傷=23247 平均/回合=929 最大單擊=299(35%maxHP) 王戰喝藥=5 藥 戰前5→戰後1 HP末 560/856
```
### 手動記錄 bl2
- 結束：F68 一般戰（炎刃騎士＋炎鬃巨人）第 9 回合死亡，藥用盡（F65 王 5→1 瓶，F67 商人買 1）。F60 開場藥 8。死前 3 回合：T7 -374、T8 -27、T9 -160。死亡截圖：/workspace/qa-cp9-rc12al-shots/bl2-death.png。
- F65 王 25 回合（turnlog；driver 24）※（>20，未超過 25），喝藥 5。F45 最大單擊 35%（293/838）。
- 疑似 over-hi（待總結彙整）：F68 T6 ★D 防禦，面板「防禦時受到的傷害約 267–267」，實際 HP 402→28 = 374（單擊最大 214 + 招架者 炎鬃巨人 160，無反傷），> hi 107。面板淨 HP 約 0–103、實際 28 在範圍內，故淨 HP 行未違規；但「防禦時受到的傷害」一行（含同回合其他怪？）低估。事件在 /workspace/rc12al-evflush.jsonl 行 4407 附近（estmis）。當時未截圖（driver 在此回合後才停）。
- 手感（推測）：2/5 — 藥水用完後一般戰被兩隻怪磨死，F65 王 25 回合太久。

## bw2 (事件行 4415–5203)
### 自動統計（已驗證）
```
last floor 51
BOSS rounds: [(5, 6, ''), (10, 11, ''), (15, 11, ''), (20, 12, ''), (25, 11, ''), (30, 7, ''), (35, 10, ''), (40, 18, ''), (45, 8, ''), (50, 13, '')]
normal rounds F>=75: []
normal >=20: [(51, 24)]
normal F55+: []
GRP 43 2 Q 362 777 324 below_lo  dodge/block:False kill:True stun:False chg:True
GRP 46 7 W 259 777 0 below_lo  dodge/block:False kill:True stun:False chg:True
GRP 51 11 Q 259 777 0 below_lo  dodge/block:False kill:True stun:False chg:True
[(20, 0, 487), (21, 324, 487), (22, 162, 163), (23, 0, 1)]
ckpt [(10, 13), (20, 10), (30, 8), (40, 8), (50, 3)]
GRP in-range: 11
D 檢查 8 回合（重複略過 0，喝藥/回血排除 0）  實際<A 0 (0.0%，目標 ≤5%)  實際>B 2 (25.0%，僅資訊)
grphi 0
MERCHANT [(19, 10, 0, 10), (34, 8, 0, 8), (37, 6, 1, 7), (39, 8, 0, 8), (42, 4, 1, 5), (44, 4, 1, 5), (47, 2, 1, 3), (49, 2, 1, 3)]
```
```
王F30 回合(turnlog列數)=7 [driver fightEnd.turns=6] 對王總傷=3004 平均/回合=429 最大單擊=181(14%maxHP) 王戰喝藥=1 藥 戰前8→戰後8 HP末 1144/1287
王F35 回合(turnlog列數)=10 [driver fightEnd.turns=9] 對王總傷=3863 平均/回合=386 最大單擊=386(30%maxHP) 王戰喝藥=2 藥 戰前8→戰後7 HP末 808/1287
王F40 回合(turnlog列數)=18 [driver fightEnd.turns=17] 對王總傷=4205 平均/回合=233 最大單擊=386(30%maxHP) 王戰喝藥=3 藥 戰前8→戰後6 HP末 545/1287
王F45 回合(turnlog列數)=8 [driver fightEnd.turns=7] 對王總傷=8062 平均/回合=1007 最大單擊=152(12%maxHP) 王戰喝藥=2 藥 戰前5→戰後4 HP末 1211/1297
王F50 回合(turnlog列數)=13 [driver fightEnd.turns=12] 對王總傷=11149 平均/回合=857 最大單擊=296(23%maxHP) 王戰喝藥=2 藥 戰前3→戰後2 HP末 1016/1297
```
### 手動記錄 bw2
- 結束：F52 撤退回城（★ 建議：HP 20%、藥 0 瓶；driver 按 ★ 撤退，已記錄 retreatStar，並非死亡）。最高到 F52（通過 51 層）。F60 開場藥 n/a（未到 F60）。F50 開戰藥 3；F51 一般戰 24 回合，打到 HP 1/1297（藥 0）才贏。
- 王戰：F40 18 回合；F35 最大單擊 386（30%）；其餘未過 25。王掉藥：F35/F45/F50 皆 +1（已驗證）。
- 撤退截圖：/workspace/qa-cp9-rc12al-shots/bw2-retreat.png（非死亡）。
- 手感（推測）：2/5 — F51 小戰 24 回合打到 HP 1，之後 0 藥只能撤退。

## oc2 (事件行 5324–6017)
### 自動統計（已驗證）
```
last floor 50
BOSS rounds: [(5, 6, ''), (10, 9, ''), (15, 5, ''), (20, 8, ''), (25, 30, '⚠'), (30, 5, ''), (35, 6, ''), (40, 3, ''), (45, 22, ''), (50, 14, '')]
normal rounds F>=75: []
normal >=20: []
normal F55+: []
GRP 25 14 Q 145 339 15 below_lo  dodge/block:False kill:False stun:False chg:False
GRP 25 25 Q 145 339 15 below_lo  dodge/block:False kill:False stun:False chg:False
[(10, 0, 260), (11, 0, 245), (12, 161, 230), (13, 0, 54)]
ckpt [(10, 3), (20, 4), (30, 2), (40, 6), (50, 2)]
GRP in-range: 6
D 檢查 9 回合（重複略過 0，喝藥/回血排除 0）  實際<A 0 (0.0%，目標 ≤5%)  實際>B 3 (33.3%，僅資訊)
grphi 0
MERCHANT [(4, 3, 1, 4), (12, 2, 1, 3), (14, 3, 1, 4), (27, 0, 1, 1), (29, 1, 1, 2), (32, 2, 1, 3), (34, 3, 1, 4), (37, 4, 1, 5), (39, 5, 1, 6), (42, 6, 1, 7), (44, 6, 1, 7), (47, 1, 1, 2), (49, 1, 1, 2)]
```
```
王F30 回合(turnlog列數)=5 [driver fightEnd.turns=4] 對王總傷=3518 平均/回合=703 最大單擊=128(15%maxHP) 王戰喝藥=0 藥 戰前2→戰後2 HP末 754/840
王F35 回合(turnlog列數)=6 [driver fightEnd.turns=5] 對王總傷=3672 平均/回合=612 最大單擊=111(13%maxHP) 王戰喝藥=0 藥 戰前4→戰後4 HP末 737/840
王F40 回合(turnlog列數)=3 [driver fightEnd.turns=2] 對王總傷=2971 平均/回合=990 最大單擊=0(0%maxHP) 王戰喝藥=0 藥 戰前6→戰後6 HP末 697/840
王F45 回合(turnlog列數)=22※ [driver fightEnd.turns=21] 對王總傷=8950 平均/回合=406 最大單擊=167(20%maxHP) 王戰喝藥=6 藥 戰前7→戰後2 HP末 840/840
王F50 回合(turnlog列數)=14 [driver fightEnd.turns=13] 對王總傷=11488 平均/回合=820 最大單擊=308(35%maxHP) 王戰喝藥=2 藥 戰前2→戰後1 HP末 177/882
```
### 手動記錄 oc2
- 結束：F51 撤退回城（★ 建議：HP 20%＝177/882、藥 1 瓶 ≤1；driver 按 ★ 撤退，非死亡）。最高到 F51（通過 50 層）。F60 開場藥 n/a（未到 F60）。
- 王戰：**F25 turnlog 30 列（≈29 回合）⚠**（driver 只對 F30+ 出 fightEnd，F25 由 turnlog 交叉）；F45 21 回合※（喝藥 6，戰前 7→戰後 2，掉藥 +1 ✓）；F50 13 回合，最大單擊 308＝35%（上限剛好 35%，未超）。F30/35/40 皆 ≤5 回合。掉藥 F30/35/40/45/50 皆 +1（已驗證）。
- over-hi：0（grphi 0）。低於 A 0%。
- 截圖：/workspace/qa-cp9-rc12al-shots/oc2-retreat.png（捲到底部的戰利品畫面，非死亡）。
- 手感（推測）：2/5 — F25 王 29 回合極拖、F45 要喝 6 瓶，F51 藥盡 HP 20% 撤退。

## ar2 (事件行 6018–6718)
### 自動統計（已驗證）
```
last floor 56
BOSS rounds: [(5, 6, ''), (10, 4, ''), (15, 7, ''), (20, 8, ''), (25, 4, ''), (30, 9, ''), (35, 9, ''), (40, 5, ''), (45, 17, ''), (50, 16, ''), (55, 13, '')]
normal rounds F>=75: []
normal >=20: []
normal F55+: [(56, 9)]
GRP 38 1 A 303 596 217 below_lo  dodge/block:False kill:True stun:False chg:True
[(5, 232, 757), (6, 406, 525), (7, 118, 119), (8, 0, 1)]
ckpt [(10, 4), (20, 4), (30, 6), (40, 8), (50, 8)]
GRP in-range: 11
D 檢查 2 回合（重複略過 0，喝藥/回血排除 0）  實際<A 0 (0.0%，目標 ≤5%)  實際>B 0 (0.0%，僅資訊)
grphi 0
MERCHANT [(4, 3, 1, 4), (9, 3, 1, 4), (22, 3, 1, 4), (32, 5, 1, 6), (34, 7, 1, 8), (44, 8, 0, 8), (47, 6, 1, 7), (49, 7, 1, 8), (54, 2, 1, 3)]
```
```
王F30 回合(turnlog列數)=9 [driver fightEnd.turns=8] 對王總傷=2787 平均/回合=309 最大單擊=306(35%maxHP) 王戰喝藥=2 藥 戰前6→戰後5 HP末 701/876
王F35 回合(turnlog列數)=9 [driver fightEnd.turns=8] 對王總傷=3314 平均/回合=368 最大單擊=154(14%maxHP) 王戰喝藥=1 藥 戰前8→戰後8 HP末 646/1073
王F40 回合(turnlog列數)=5 [driver fightEnd.turns=4] 對王總傷=4009 平均/回合=801 最大單擊=0(0%maxHP) 王戰喝藥=0 藥 戰前8→戰後9 HP末 680/1094
王F45 回合(turnlog列數)=17 [driver fightEnd.turns=16] 對王總傷=7442 平均/回合=437 最大單擊=390(35%maxHP) 王戰喝藥=3 藥 戰前8→戰後6 HP末 1116/1116
王F50 回合(turnlog列數)=16 [driver fightEnd.turns=15] 對王總傷=9452 平均/回合=590 最大單擊=398(35%maxHP) 王戰喝藥=5 藥 戰前8→戰後4 HP末 968/1138
王F55 回合(turnlog列數)=13 [driver fightEnd.turns=12] 對王總傷=10774 平均/回合=828 最大單擊=405(35%maxHP) 王戰喝藥=3 藥 戰前3→戰後1 HP末 1159/1159
```
### 手動記錄 ar2
- 結束：F56 一般戰死亡（通過 55 層）。死因：第 9 回合受 174（15% 最大 HP），最後一擊 雷影飛龍 174；藥 0。F60 開場藥 n/a（未到 F60）。
- 死前 3 回合受傷：第 7 回合 -406、第 8 回合 -118、第 9 回合 -174。F56 一般戰 9 回合。
- 王戰：F45 16、F50 15、F55 12 回合，皆未超 20；最大單擊 35%（F30/45/50/55 剛好 35%，未超）；掉藥 +1 皆 ✓。
- over-hi：0；低於 A 0%。
- 死亡截圖（死因在畫面頂部）：/workspace/qa-cp9-rc12al-shots/ar2-death.png
- 手感（推測）：3/5 — 王戰節奏尚可（≤16 回合），但 F56 一般戰藥盡後被 3 連擊磨死。

## bl3 (事件行 6719–7276)
### 自動統計（已驗證）
```
last floor 55
BOSS rounds: [(5, 2, ''), (10, 3, ''), (15, 4, ''), (20, 2, ''), (25, 5, ''), (30, 2, ''), (35, 2, ''), (40, 2, ''), (45, 3, ''), (50, 13, ''), (55, 12, '')]
normal rounds F>=75: []
normal >=20: []
normal F55+: []
GRP 28 1 A 236 506 168 below_lo  dodge/block:False kill:True stun:False chg:False
GRP 36 1 A 173 520 0 below_lo  dodge/block:False kill:True stun:False chg:True
GRP 38 1 A 173 520 0 below_lo  dodge/block:False kill:True stun:False chg:True
GRP 48 9 A 183 549 0 below_lo  dodge/block:False kill:True stun:False chg:True
GRP 53 1 Q 186 559 0 below_lo  dodge/block:False kill:True stun:False chg:True
[(8, 326, 608), (9, 0, 282), (10, 141, 142), (11, 0, 1)]
ckpt [(10, 4), (20, 4), (30, 5), (40, 7), (50, 6)]
GRP in-range: 9
D 檢查 2 回合（重複略過 0，喝藥/回血排除 0）  實際<A 0 (0.0%，目標 ≤5%)  實際>B 0 (0.0%，僅資訊)
grphi 0
MERCHANT [(9, 3, 1, 4), (27, 4, 1, 5), (39, 6, 1, 7), (49, 5, 1, 6), (54, 2, 1, 3)]
```
```
王F30 回合(turnlog列數)=2 [driver fightEnd.turns=1] 對王總傷=3266 平均/回合=1633 最大單擊=63(7%maxHP) 王戰喝藥=0 藥 戰前5→戰後6 HP末 554/844
王F35 回合(turnlog列數)=2 [driver fightEnd.turns=1] 對王總傷=3165 平均/回合=1582 最大單擊=0(0%maxHP) 王戰喝藥=0 藥 戰前6→戰後7 HP末 614/850
王F40 回合(turnlog列數)=2 [driver fightEnd.turns=1] 對王總傷=4162 平均/回合=2081 最大單擊=72(8%maxHP) 王戰喝藥=0 藥 戰前7→戰後8 HP末 760/868
王F45 回合(turnlog列數)=3 [driver fightEnd.turns=2] 對王總傷=7676 平均/回合=2558 最大單擊=0(0%maxHP) 王戰喝藥=0 藥 戰前8→戰後9 HP末 480/910
王F50 回合(turnlog列數)=13 [driver fightEnd.turns=12] 對王總傷=15529 平均/回合=1194 最大單擊=320(35%maxHP) 王戰喝藥=2 藥 戰前6→戰後5 HP末 401/916
```
### 手動記錄 bl3
- 結束：F55 首領戰死亡（通過 54 層）。死因：第 12 回合受 326（35% 最大 HP），最後一擊 冰霜鐵壁・守門者・風翼機兵 的蓄力一擊；HP 1、藥 0。F60 開場藥 n/a（未到 F60）。F55 開戰前藥約 1（driver 紀錄 pot=1），王戰 12 回合內藥用盡後被蓄力擊殺（F55 無 fightEnd）。
- 死前 3 回合受傷：第 10 回合 -140、第 11 回合 -141、第 12 回合 -326。
- 王戰：F30/35/40/45 僅 1–2 回合（極快）；F50 12 回合（最大單擊 320＝35%）。掉藥 F30/35/40/45/50 皆 +1（已驗證）。
- over-hi：0；低於 A 0%。
- 死亡截圖：/workspace/qa-cp9-rc12al-shots/bl3-death.png
- 手感（推測）：2/5 — 前段王戰秒殺但 F50 起藥不夠，F55 王戰消耗戰後被蓄力擊殺。

## bw3 (事件行 7277–8209)
### 自動統計（已驗證）
```
last floor 55
BOSS rounds: [(5, 13, ''), (10, 14, ''), (15, 5, ''), (20, 6, ''), (25, 20, ''), (30, 10, ''), (35, 17, ''), (40, 15, ''), (45, 16, ''), (50, 23, ''), (55, 17, '')]
normal rounds F>=75: []
normal >=20: []
normal F55+: []
GRP 5 4 Q 76 235 62 below_lo  dodge/block:False kill:False stun:False chg:False
GRP 55 9 D 316 565 184 below_lo  dodge/block:False kill:False stun:False chg:True
GRP 55 14 D 10 139 6 below_lo  dodge/block:False kill:False stun:False chg:False
[(13, 27, 28), (14, 0, 14), (15, 7, 8), (16, 0, 1)]
ckpt [(10, 4), (20, 5), (30, 5), (40, 8), (50, 5)]
GRP in-range: 4
D 檢查 13 回合（重複略過 0，喝藥/回血排除 1）  實際<A 0 (0.0%，目標 ≤5%)  實際>B 6 (46.2%，僅資訊)
grphi 0
MERCHANT [(4, 3, 1, 4), (9, 3, 1, 4), (12, 2, 1, 3), (14, 3, 1, 4), (17, 4, 1, 5), (27, 4, 1, 5), (32, 5, 1, 6), (34, 6, 1, 7), (42, 6, 1, 7), (44, 6, 1, 7), (47, 5, 1, 6), (49, 4, 1, 5), (54, 0, 1, 1)]
```
```
王F30 回合(turnlog列數)=10 [driver fightEnd.turns=9] 對王總傷=3292 平均/回合=329 最大單擊=127(11%maxHP) 王戰喝藥=0 藥 戰前5→戰後6 HP末 718/1132
王F35 回合(turnlog列數)=18 [driver fightEnd.turns=17] 對王總傷=4118 平均/回合=228 最大單擊=169(15%maxHP) 王戰喝藥=1 藥 戰前7→戰後7 HP末 953/1132
王F40 回合(turnlog列數)=15 [driver fightEnd.turns=14] 對王總傷=4851 平均/回合=323 最大單擊=285(25%maxHP) 王戰喝藥=2 藥 戰前8→戰後7 HP末 1132/1132
王F45 回合(turnlog列數)=16 [driver fightEnd.turns=15] 對王總傷=8206 平均/回合=512 最大單擊=251(22%maxHP) 王戰喝藥=3 藥 戰前7→戰後5 HP末 1132/1132
王F50 回合(turnlog列數)=23※ [driver fightEnd.turns=22] 對王總傷=8933 平均/回合=388 最大單擊=310(27%maxHP) 王戰喝藥=4 藥 戰前5→戰後2 HP末 985/1132
```
### 手動記錄 bw3
- 結束：F55 首領戰死亡（通過 54 層）。死因：第 17 回合受 61（5%），最後一擊 嗜血鐵壁・守門者・霜晶砲台；HP 1/1132、藥 0（F53 起藥 0，F55 王開戰藥 0，F50 戰後剩 2 → F51–54 用盡）。F60 開場藥 n/a（未到 F60）。
- 死前 3 回合受傷：第 15 回合 -13、第 16 回合 -7、第 17 回合 -61（F55 王戰共 17 回合，被磨光）。
- 王戰：F50 **22 回合（turnlog 23※，fightEnd.turns=22）**；F35 17、F45 15、F40 14、F30 9；F5/F10/F25 早期王也偏長（turnlog 13/14/20 列）。最大單擊 ≤27%（未超 35%）。掉藥 F30/35/40/45/50 皆 +1（已驗證）。
- 反傷提示（driver 的 refl 事件為 ★ 說明中的「會吃反傷…會自殺」提示，並非實際受傷超過 hi）：F55 兩筆；截圖 /workspace/qa-cp9-rc12al-shots/bw3-refl-F55.png。over-hi（grphi）= 0；低於 A 0%。
- 死亡截圖：/workspace/qa-cp9-rc12al-shots/bw3-death.png
- 手感（推測）：1/5 — 王戰普遍 14–22 回合，藥耗盡後 F55 王拖到死，節奏明顯偏慢。

## oc3 (事件行 8210–9220)
### 自動統計（已驗證）
```
last floor 75
BOSS rounds: [(5, 2, ''), (10, 4, ''), (15, 4, ''), (20, 4, ''), (25, 3, ''), (30, 4, ''), (35, 4, ''), (40, 4, ''), (45, 3, ''), (50, 12, ''), (55, 10, ''), (60, 15, ''), (65, 13, ''), (70, 11, ''), (75, 11, '')]
normal rounds F>=75: []
normal >=20: [(56, 23)]
normal F55+: [(56, 23), (58, 14), (61, 14), (63, 13), (66, 14), (68, 14), (71, 17), (73, 11)]
GRP 40 1 D 256 440 193 below_lo  dodge/block:False kill:False stun:False chg:True
GRP 55 1 Q 256 734 183 below_lo  dodge/block:False kill:False stun:False chg:True
GRP 56 8 A 229 688 0 below_lo  dodge/block:False kill:True stun:False chg:True
GRP 66 8 A 229 688 0 below_lo  dodge/block:False kill:True stun:False chg:True
GRP 70 6 Q 311 802 0 below_lo  dodge/block:False kill:True stun:False chg:True
GRP 75 6 D 128 437 79 below_lo  dodge/block:False kill:False stun:False chg:False
[(7, 82, 83), (8, 18, 19), (9, 0, 10), (10, 0, 10)]
ckpt [(10, 5), (20, 6), (30, 8), (40, 9), (50, 11), (60, 7), (70, 2)]
GRP in-range: 2
D 檢查 11 回合（重複略過 0，喝藥/回血排除 0）  實際<A 0 (0.0%，目標 ≤5%)  實際>B 4 (36.4%，僅資訊)
grphi 0
MERCHANT [(4, 3, 1, 4), (9, 4, 1, 5), (14, 5, 1, 6), (29, 7, 1, 8), (39, 9, 0, 9), (44, 9, 0, 9), (52, 9, 0, 9), (54, 9, 0, 9), (57, 6, 1, 7), (59, 6, 1, 7), (62, 4, 1, 5), (64, 3, 1, 4), (67, 1, 1, 2), (69, 1, 1, 2), (72, 0, 1, 1), (74, 0, 1, 1)]
```
```
王F30 回合(turnlog列數)=4 [driver fightEnd.turns=3] 對王總傷=2546 平均/回合=636 最大單擊=177(20%maxHP) 王戰喝藥=0 藥 戰前8→戰後8 HP末 779/900
王F35 回合(turnlog列數)=4 [driver fightEnd.turns=3] 對王總傷=3550 平均/回合=887 最大單擊=0(0%maxHP) 王戰喝藥=0 藥 戰前9→戰後9 HP末 765/906
王F40 回合(turnlog列數)=4 [driver fightEnd.turns=3] 對王總傷=3202 平均/回合=800 最大單擊=137(15%maxHP) 王戰喝藥=0 藥 戰前9→戰後9 HP末 644/918
王F45 回合(turnlog列數)=3 [driver fightEnd.turns=2] 對王總傷=9000 平均/回合=3000 最大單擊=183(20%maxHP) 王戰喝藥=0 藥 戰前9→戰後10 HP末 736/918
王F50 回合(turnlog列數)=12 [driver fightEnd.turns=11] 對王總傷=14567 平均/回合=1213 最大單擊=321(35%maxHP) 王戰喝藥=3 藥 戰前11→戰後9 HP末 918/918
王F55 回合(turnlog列數)=10 [driver fightEnd.turns=9] 對王總傷=15543 平均/回合=1554 最大單擊=183(20%maxHP) 王戰喝藥=2 藥 戰前9→戰後8 HP末 918/918
王F60 回合(turnlog列數)=15 [driver fightEnd.turns=14] 對王總傷=16525 平均/回合=1101 最大單擊=171(15%maxHP) 王戰喝藥=3 藥 戰前7→戰後5 HP末 920/1148
王F65 回合(turnlog列數)=13 [driver fightEnd.turns=12] 對王總傷=12570 平均/回合=966 最大單擊=229(20%maxHP) 王戰喝藥=2 藥 戰前4→戰後3 HP末 648/1148
王F70 回合(turnlog列數)=11 [driver fightEnd.turns=10] 對王總傷=11333 平均/回合=1030 最大單擊=344(30%maxHP) 王戰喝藥=1 藥 戰前2→戰後2 HP末 641/1148
王F75 回合(turnlog列數)=11 [driver fightEnd.turns=10] 對王總傷=12941 平均/回合=1176 最大單擊=401(35%maxHP) 王戰喝藥=1 藥 戰前-1→戰後1 HP末 110/1148
```
### 手動記錄 oc3
- 結束：F76 撤退回城（★ 建議：HP 10%＝110/1148、藥 1 瓶 ≤1；driver 按 ★ 撤退，非死亡）。最高到 F76（通過 75 層，F75 王已擊殺）。**F60 開場藥 7**（ckpt）。
- F55+ 一般戰回合數：F56 23（≥20）、F58 14、F61 14、F63 13、F66 14、F68 14、F71 17、F73 11。
- 王戰（fightEnd.turns）：F30/35/40 3、F45 2、F50 11、F55 9、F60 14、F65 12、F70 10、F75 10；全部 ≤20。最大單擊最高 F50 321、F75 401＝35%（未超）。掉藥：F75 戰前 driver 讀到 -1（藥 0 時讀不到數字，視為 0），戰後 1＝+1 ✓；其餘 +1 一致（F60 7→5 含 3 喝 +1、F65 4→3 喝 2 +1）。
- over-hi：0（grphi 0）。低於 A 0%。反傷提示（★ 說明「會自殺」，非實際超 hi）：F75，截圖 /workspace/qa-cp9-rc12al-shots/oc3-refl-F75.png。
- 撤退截圖：/workspace/qa-cp9-rc12al-shots/oc3-retreat.png（非死亡）。
- 手感（推測）：4/5 — F50 前王戰極快、F60+ 王戰 10–14 回合節奏尚可，唯 F56 小戰 23 回合偏拖，F75 後藥盡撤退。

## ar3 (事件行 9221–10036)
### 自動統計（已驗證）
```
last floor 58
BOSS rounds: [(5, 4, ''), (10, 4, ''), (15, 4, ''), (20, 4, ''), (25, 9, ''), (30, 4, ''), (35, 14, ''), (40, 7, ''), (45, 22, ''), (50, 13, ''), (55, 18, '')]
normal rounds F>=75: []
normal >=20: []
normal F55+: [(56, 9), (58, 3)]
GRP 35 1 D 249 589 126 below_lo  dodge/block:False kill:False stun:False chg:True
GRP 56 5 A 154 532 0 below_lo  dodge/block:False kill:True stun:False chg:True
GRP 58 1 D 117 536 -97 below_lo  dodge/block:False kill:False stun:False chg:True
[(0, 0, 294), (1, 147, 148), (3, 0, 1)]
ckpt [(10, 5), (20, 6), (30, 8), (40, 8), (50, 5)]
GRP in-range: 10
D 檢查 15 回合（重複略過 0，喝藥/回血排除 0）  實際<A 0 (0.0%，目標 ≤5%)  實際>B 1 (6.7%，僅資訊)
grphi 0
MERCHANT [(4, 3, 1, 4), (9, 4, 1, 5), (19, 5, 1, 6), (29, 7, 1, 8), (34, 10, 0, 10), (37, 7, 1, 8), (44, 7, 1, 8), (47, 4, 1, 5), (49, 4, 1, 5), (52, 0, 1, 1), (54, 1, 1, 2)]
```
```
王F30 回合(turnlog列數)=4 [driver fightEnd.turns=3] 對王總傷=3183 平均/回合=795 最大單擊=175(20%maxHP) 王戰喝藥=0 藥 戰前8→戰後9 HP末 595/876
王F35 回合(turnlog列數)=14 [driver fightEnd.turns=13] 對王總傷=3975 平均/回合=283 最大單擊=312(35%maxHP) 王戰喝藥=4 藥 戰前10→戰後7 HP末 894/894
王F40 回合(turnlog列數)=7 [driver fightEnd.turns=6] 對王總傷=5167 平均/回合=738 最大單擊=115(13%maxHP) 王戰喝藥=0 藥 戰前8→戰後9 HP末 611/912
王F45 回合(turnlog列數)=22※ [driver fightEnd.turns=21] 對王總傷=9271 平均/回合=421 最大單擊=325(35%maxHP) 王戰喝藥=4 藥 戰前8→戰後5 HP末 573/930
王F50 回合(turnlog列數)=13 [driver fightEnd.turns=12] 對王總傷=8308 平均/回合=639 最大單擊=331(35%maxHP) 王戰喝藥=3 藥 戰前5→戰後3 HP末 571/948
王F55 回合(turnlog列數)=18 [driver fightEnd.turns=17] 對王總傷=11558 平均/回合=642 最大單擊=338(35%maxHP) 王戰喝藥=2 藥 戰前2→戰後1 HP末 574/966
```
### 手動記錄 ar3
- 結束：F58 一般戰死亡（通過 57 層）。死因：第 4 回合受 146（15% 最大 HP），最後一擊 炎眼遊俠 146（霜鬃殭屍蓄力一擊同戰）；HP 1、藥 0。F60 開場藥 n/a（未到 F60）。
- 死前 3 回合受傷：第 2 回合 -147、第 3 回合 -244、第 4 回合 -146。F56 一般戰 9 回合、F58 3 回合（死亡戰）。
- 王戰（fightEnd.turns）：F30 3、F35 13、F40 6、F45 **21※**（喝藥 4，戰前 8→戰後 5＝+1 ✓）、F50 12、F55 17（藥 2、2→1）；最大單擊 F35/45/50/55 皆 35%（未超）。掉藥 +1 皆 ✓。
- over-hi：0（grphi 0）；低於 A 0%。
- 死亡截圖：/workspace/qa-cp9-rc12al-shots/ar3-death.png
- 手感（推測）：2/5 — F45 王 21 回合、F50 起藥耗盡，F56–58 以 0 藥硬撐被連擊收掉。

---
# rc12al 12 局總結（bl1 bw1 oc1 ar1 bl2 bw2 oc2 ar2 bl3 bw3 oc3 ar3；build 49f16d5，無 +dirty）

## 備註（已驗證）
- 事件檔 /workspace/rc12al-evflush.jsonl 共 10036 行；前 6 局 1–5203；**5204–5323 是 box 重啟前被中斷的 oc2 殘局（約 F18）**，未清除、未納入統計；重跑的 oc2 為 5324–6017。
- 各局存檔：/workspace/qa-saves/rc12al-<局名>-end.json（本次 oc2/ar2/bl3/bw3/oc3/ar3 新增）。
- 「fightEnd.turns」統計僅涵蓋 F30+ 王（driver 只在 F30+ 輸出 fightEnd）；F5–F25 王只有 turnlog 列數（≈ turns+1）。死亡的王戰（bl1 F75、bw1 F55、oc1 F60、ar1 F65、bl3 F55、bw3 F55）沒有 fightEnd，另列。

## 1. 最高樓層與手感（手感全部為推測）
| 局 | 結束 | 最高層 | F60 開場藥 | 手感(推測) |
|---|---|---|---|---|
| bl1 | F75 王戰死亡 | 75 | 7 | 2 |
| bl2 | F68 一般戰死亡 | 68 | 8 | 2 |
| bl3 | F55 王戰死亡 | 55 | n/a | 2 |
| bw1 | F55 王戰死亡 | 55 | n/a | 2 |
| bw2 | F52 ★撤退 | 52 | n/a | 2 |
| bw3 | F55 王戰死亡 | 55 | n/a | 1 |
| oc1 | F60 王戰死亡 | 60 | 2 | 2 |
| oc2 | F51 ★撤退 | 51 | n/a | 2 |
| oc3 | F76 ★撤退 | 76 | 7 | 4 |
| ar1 | F65 王戰死亡 | 65 | 4 | 2 |
| ar2 | F56 一般戰死亡 | 56 | n/a | 3 |
| ar3 | F58 一般戰死亡 | 58 | n/a | 2 |

手感平均（推測）：blade 2.0、bulwark 1.7、oc 2.7、arcane 2.3；全體 2.2/5。

## 2. 派別中位最高樓層（已驗證）
- blade 75/68/55 → 中位 **68**；bulwark 55/52/55 → **55**；oc 60/51/76 → **60**；arcane 65/56/58 → **58**。
- 派間差距 68 − 55 = **13 ≤ 15 ✅**。
- 到達 F100 的局數：**0 / 12**（最高 F76）。

## 3. 王戰 fightEnd.turns（F30+，共 77 場）
| 派 | 全部 n | 中位 | p90 | 最大 | F45+ n | F45+ 中位 | F45+ p90 | F45+ 最大 |
|---|---|---|---|---|---|---|---|---|
| blade | 22 | 4 | 12.0 | 24 | 13 | 7 | 12.0 | 24 |
| bulwark | 15 | 12 | 17.0 | 22 | 6 | 12.5 | 18.5 | 22 |
| oc | 21 | 9 | 14.0 | 21 | 12 | 11.5 | 15.8 | 21 |
| arcane | 19 | 12 | 17.6 | 21 | 10 | 14 | 20.1 | 21 |
| **合計** | 77 | 9 | **16.4** | 24 | 41 | 12 | **20.0** | 24 |
- 目標 p90 ≤ 20：全部王戰 16.4 ✅；F45+ 20.0（剛好在線上，arcane 20.1 略超）⚠臨界。
- ※（>20）：bl2 F65 24、oc2 F45 21、bw3 F50 22、ar3 F45 21（fightEnd.turns）。⚠（>25）：fightEnd 無；但**死亡王戰 bl1 F75 約 27 回合 ⚠**（turnlog 27 列）、**oc2 F25 turnlog 30 列（≈29 回合）⚠**（F25 無 fightEnd，turnlog 交叉）。
- 含 F5–F25（turnlog 列數，約 turns+1）的全部 143 場：中位 8、p90 16、最大 30。

## 4. 各派 F45+ 平均每回合對王傷害（Σ對王總傷 / Σ turns）
blade ≈ 2088、bulwark ≈ 732、oc ≈ 1070、arcane ≈ 654。（bl 偏高因 F45–F55 王多為 1–2 回合速殺；bulwark/arcane 王戰拖長。）

## 5. 王戰喝藥與掉藥
- 平均每場喝藥（F30+ / F45+）：blade 0.95 / 1.54；bulwark 1.80 / 2.33；oc 1.48 / 2.42；arcane 2.05 / 2.80。
- **掉藥穩定度**：F25–F100 王擊殺共 89 場（含 victory 事件）：**77 場固定 +1 瓶 ✅；12 場未掉（全是 oc 派 F25/30/35/40，oc1/oc2/oc3 各 4 場）** ❌。oc 從 F45 起才掉 +1（已驗證）。blade/bulwark/arcane 的 F25 起皆正常 +1。
- 每場王戰「戰前藥 − 戰後藥 + 喝藥」除上述 oc F30–F40 外皆 = 1。

## 6. 最大單擊（占怪物最大 HP）
- 77 場 F30+ 王戰最大單擊 **最高 35%，無任何一場 >35% ✅**；多場剛好 35%（bl、ar、oc、bw3 死亡戰 326/35%）。

## 7. F55+ 一般戰回合數（turnlog 列數）
- 共 31 場：[3,7,8,8,9,9,9,9,10,10,11×9,12,13,13,14×5,16,16,17,23]；中位 11；>20 僅 1 場（oc3 F56 = 23）。另 F<55：bw2 F51 24 回合（打到 HP 1）。
- blade [7–16]、oc [11–23]、arcane [3–11]；bulwark 無樣本（全在 F55 前結束）。

## 8. over-hi 與低於 A
- **over-hi（grphi）：0 / 12 局 ✅**。driver 的 refl 事件（★ 說明中「會吃反傷…會自殺」提示）共出現數筆，為建議文字而非實際超 hi；截圖 bw3-refl-F55.png、oc3-refl-F75.png。
- D 檢查（al_dchk）共 109 回合，實際 HP 低於 A：**0（0.0%，目標 ≤5% ✅）**；高於 B 比例僅供參考（bw3 46%、oc3 36%、oc2 33%）。

## 9. 結論：建議 **不過（暫不通過）**
理由（已驗證）：
1. 到達 F100 = 0/12，最高 F76；12 局中 9 局死於 F75 前、全體中位約 F58。
2. oc 派 F25–F40 擊殺王不掉藥（12/12 場），與指南「F25–F100 每場首領 +1」不符，屬 bug；oc 因此在 F50+ 藥水吃緊（oc1 F60 剩 2、oc2 F51 撤退）。
3. 長戰：F45+ 王 p90 = 20.0（臨界），bl2 F65 24 回合、bl1 F75 約 27 回合 ⚠、oc2 F25 約 29 回合 ⚠；bulwark/arcane 王戰普遍 12–22 回合、喝藥 2–3 瓶。
4. 藥水經濟不足：多局在 F50–F56 前耗盡藥（bw2、oc2、ar2、ar3、bl3、bw3）。
達標項目：派間差距 13 ≤ 15 ✅、全部王戰 p90 16.4 ≤ 20 ✅、over-hi 0 ✅、低於 A 0% ✅、單擊 ≤ 35% ✅。
（推測）手感整體偏低（平均 2.2/5），主因是藥水耗盡後的消耗戰與蓄力大招。
