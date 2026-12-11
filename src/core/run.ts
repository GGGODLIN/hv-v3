import { BOSS_SEP, markDuplicates } from './names';
import { AFFIX_IDS, BOSS_BY_FLOOR, CP5, CP5_FORCE, type AffixId, type Cp5Mon, affixWeight, applyAffixes, compatible, themeOf, themeWeight } from './cp5';
import { CONSTANTS as C } from './data/constants';
import { attrCost, monsterExp } from './formulas';
import { type Equip, type Quality, QUALITIES, generateEquip, sellPrice, equipName } from './items';
import { buildMonster, pickRows, pickTop, plWindow, type Monster, type MonsterPool, type Rank } from './monsters';
import { type Player, type Prof, PROFS, allocate, equip, derive, level, profValue, powerScore } from './player';
import { Rng } from './rng';
import { CP7, betterThanWorn, pityPiece, pityWeapon } from './cp7';
import { bossAtk12ak, CP8, CP9, RC12, RC22, bossHp9, refHp9, DEEP12G, bwBossHp12i, aoBossHp12j, ocDmg12l, ocPlain12l, mob12m, r12m, RUN12M, RUN12O, RUN12U, RUN12X, RUN12Y, RUN12Z, RUN12AA, RUN12AB, RUN12AD, RUN12AF, RUN12AG, RUN12AH, arcMdb12ai, mob12ag, boss12ag, bossHp12al, boss12am, bwMob12am, RUN12AM, RUN12AN, winHeal12ab, ocBoss12aa, boss70, bladeBossHp12q, bladeBoss12af, curveSchool12g, bwCap12i, deep12g, deepK12g, plainAt12h, potCdAt12h, cp8ThemeDmg, startBuffs } from './cp8';
import { openOffer } from './buffoffer';
import type { MonsterRow } from './monsters';
import { type NodeType, type Tower, NODE_ZH, TOWER, floorLevel, floorPl, generateTower } from './tower';
import { F3_GIFT, F3_GIFT_POTIONS, STARTER_POTIONS, TIPS, carryMult, has, prog, tip, unlock } from './progress';
import type { BattleState, PotionId } from './battle';
import { ADVICE_DIAG } from './battle';
import { combos, formed, schoolCounts, sumMods } from './buffs';
/** cp9-rc7 producer item 2（自訂，暫定）: an oc-dominant build's F30+ bosses use boss30oc instead of boss30. */
import { ABYSS, abyssCarry, titleFor, abyssBaseLevel, abyssMonLevel, abyssFloor, abyssMult, abyssPl, affixCount, bossAffixCount, bossKey, guaranteeQuality, pickAffixes, themeKey, TRIPLE_BANNED, type AbyssSchool } from './abyss';

/** Approved design defaults + provisional tuning. */
/** rc12aa 4（自訂，診斷用計數，不影響行為）: abyss F15+ elite wins rolled / potion drops. */
export const ELITE_POT12AA = { n: 0, drop: 0 };
export const RULES = {
  dropAccel: 8,
  /** rc19 (b): battle potion drops use the original Restoratives rolls when cp8 is on. false = rc18 (3:1:1 on every non-equip drop). */
  origPotionDrop: true,
  /** rc10 spec item 1（自訂，非原版）: QA rc9 runs got 0 potions from battles — the original rolls (F-003-restorative-rolls 0.35 × 0.19,
   *  Draught/Elixir unbuilt) give ~0.2–0.4% health per monster. Like equipmentRoll × dropAccel, each consumable roll is multiplied by
   *  dropAccel (8×, the single-player drop boost) and capped at 1. The type split stays the original equal 1/3. false = original rate. */
  potDropAccel: true,
  /** rc20 item 4（自訂，非原版）: with origPotionDrop the original rolls give ~0.5% potion per monster, so an elite battle also guarantees 1 health potion. */
  eliteHealthPotion: true,
  /** CP3: EXP multiplier back to the original x1 (P-exp-multiplier). Early pacing comes from the trip carry-back multiplier. */
  expMult: C['P-exp-multiplier'].value.playerMultipliers,
  /** 暫定 (gameplay layer, CP3-2; CP3-fix 3 was 5/2): boss / elite kill EXP multipliers (no findings source). */
  /** 暫定 (CP3-fix 8): extra boss phases (see battle.ts BOSS_PHASE_HP). */
  bossPhases: 1,
  /** 暫定 (CP3-bugfix 4, gameplay layer): monster level follows the player: + round(k × max(0, playerLv − free)). No source. */
  monLvFollow: { k: 0.8, free: 4, bossHp: 0.18 },
  /** rc11 (OFF, producer decision): findings 003 §1.1 — Crude/Fair/Average drop "Level Unassigned" (synced to the player's level when first worn),
   *  Superior+ get the player's current level at drop. ON = main-tower loot level = player level at run start. OFF = floorLevel(floor) (rc10). */
  lootPlayerLevel: false,
  /** 暫定 (CP3-fix 10): boss battles open with this much OC once Spirit Stance is unlocked (sourced start OC 0 and entry 50 unchanged). */
  bossOpenOc: 50,
  rankExp: { boss: 8, elite: 3, normal: 1 },
  /** 暫定 (CP3-4): in-tower merchant sells equipment at sellPrice x this (no source for an equipment shop price). */
  merchantMarkup: 1.25, // CP3-fix 1: was 3.5 (Average ~8,845 C, about 5 trips of income)
  death: { exp: 0.5, credits: 0.5, keepBestItems: 1, loseConsumables: true },
  potionPrice: { health: 50, mana: 100, spirit: 100 } as Record<PotionId, number>,
  restHeal: 0.5,
  floorCredits: 15,
  /** 暫定 (round 5): at least one equipment drop is guaranteed by this floor. */
  earlyEquipByFloor: 4,
  /** CP4 feature flag (docs/cp4-run-buffs.md §11). Off = identical to tag cp3-pass. On by default since cp4-pass (2026-10-25). */
  cp4RunBuffs: true, // CP4 accepted 2026-10-25 (cp4-pass): run buffs on by default
  /** CP4 decision 5 (暫定): boss max HP × (1 + k × buffs held). Gameplay layer, monsters.json untouched. */
  cp4BossHpPerBuff: 0.06,
  /** CP5 feature flag (docs/cp5-bosses-floors.md). Off = identical to the CP4 baseline. On by default since cp5-pass (2026-10-26). */
  cp5Bosses: true, // CP5 accepted 2026-10-26 (cp5-pass): bosses/floors on by default
  /** CP6 feature flag (docs/cp6-abyss.md §9). Off = identical to cp5-rc. `?cp6` in the URL turns it on (implies cp5Bosses). */
  cp6Abyss: true, // CP6 accepted (cp6-pass): default on
  /** CP7 手感 feature flag (docs/cp7-feel.md). Off = identical to cp6-pass. On by default since cp7-pass. */
  cp7: true, // CP7 accepted (cp7-pass): default on
  /** CP8 真實遊玩 flag (docs/cp8-real-play.md). Off = identical to cp7-pass. `?cp8` in the URL turns it on. */
  cp8: false,
};

export interface Shrine { id: 'might' | 'vigor' | 'gamble'; zh: string; desc: string }
export const SHRINES: Shrine[] = [
  { id: 'might', zh: '力量祝福', desc: '本趟攻擊與法術傷害 +15%' },
  { id: 'vigor', zh: '生命祝福', desc: '本趟最大 HP +20%，並回滿 HP' },
  { id: 'gamble', zh: '血之賭注', desc: '失去 30% 目前 HP，換一件優良以上裝備' },
];

/** rc19 item 3（製作人要求，自訂，非原版）: hpLeft = health potions this merchant still sells (MERCHANT_HP_POTIONS each, town price). */
export interface MerchantStock { equips: { e: Equip; price: number }[]; hpLeft?: number }
/** cp9-rc8 WIP（自訂，暫定，非原版）: 3 → 1. Original HV has no in-tower merchant (findings 004: only the town shop, Health Potion 50C, unlimited = 原版, kept).
 *  Potion analysis: merchant-first QA-like route bought 73–80 potions per trip at 3/merchant (net +16…+59) → F100 76–100%. */
export const MERCHANT_HP_POTIONS = 1;
/** rc12aj（製作人要求，自訂，非原版）: 深淵 F45+ 商人每位賣 MERCHANT_HP_POTIONS_DEEP 瓶生命藥水（F50 後藥水不足）。 */
export const MERCHANT_HP_DEEP_FROM = Number((globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.SIM_MERCHFROM ?? 45); // rc12am（自訂）: 999→45 恢復 F45+ 每位商人 2 瓶（製作人）；rc12ak 輪3：45→999＝關閉（F45/55 起 2 瓶時 sim 樓層過高）（SIM_MERCHFROM 僅 sim 調參）
export const MERCHANT_HP_POTIONS_DEEP = Number((globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.SIM_MERCHDEEP ?? 2); // 自訂（輪1 試 3 瓶：sim F100 bl48%/oc58%，過強）；SIM_MERCHDEEP 僅 sim 調參
/** rc12am（自訂）: F≥MERCHANT_HP_DEEP_TO 起每位商人回到 MERCHANT_HP_POTIONS 瓶（深層 F65+ 收尾難度；SIM_MERCHTO 僅 sim 調參）。 */
export const MERCHANT_HP_DEEP_TO = Number((globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.SIM_MERCHTO ?? 55); // 自訂：rc12am 輪3（2 瓶只在 F45–54；試過 65：sim 樓層 bl80/oc86）
/** rc12an（自訂）: F≥MERCHANT_HP_LATE_FROM 起每位商人賣 MERCHANT_HP_POTIONS_LATE 瓶（深層 F65+ 收尾壓力，不加怪物 HP；SIM_MERCHLATE / SIM_MERCHLATEFROM 僅 sim 調參）。 */
export const MERCHANT_HP_LATE_FROM = Number((globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.SIM_MERCHLATEFROM ?? 60); // 自訂（rc12an：F60+）
export const MERCHANT_HP_POTIONS_LATE = Number((globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.SIM_MERCHLATE ?? 0); // 自訂（rc12an：F60+ 商人不賣生命藥水）
/** rc12an（自訂）: 商人生命藥水按鈕的限購文字（依該樓層 merchantHp）。 */
export const merchantCapText = (run: RunState, left: number): string => { const n = merchantHp(run); return n > 0 ? `每位商人限 ${n} 瓶，剩 ${left}` : `F${MERCHANT_HP_LATE_FROM}+ 商人不賣生命藥水`; };
/** rc12an（自訂）: 出發前提示的商人藥水規則（依常數產生，不寫死）。 */
export const merchantRuleText = (): string => `一趟裡的商人每位只賣 ${MERCHANT_HP_POTIONS} 瓶，深淵 F${MERCHANT_HP_DEEP_FROM}–${MERCHANT_HP_DEEP_TO - 1} 每位 ${MERCHANT_HP_POTIONS_DEEP} 瓶${MERCHANT_HP_LATE_FROM < 999 ? `，F${MERCHANT_HP_LATE_FROM}+ ${MERCHANT_HP_POTIONS_LATE > 0 ? `每位 ${MERCHANT_HP_POTIONS_LATE} 瓶` : '不賣'}` : ''}，其餘樓層每位 ${MERCHANT_HP_POTIONS} 瓶`;
export const merchantHp = (run: RunState): number => { const d = depthOf(run); return d >= MERCHANT_HP_DEEP_FROM && d < MERCHANT_HP_DEEP_TO ? MERCHANT_HP_POTIONS_DEEP : d >= MERCHANT_HP_LATE_FROM ? MERCHANT_HP_POTIONS_LATE : MERCHANT_HP_POTIONS; };

export interface RunState {
  seed: number;
  /** rc11b item 1: QA run id (turn log / pre-boss snapshot key). */
  qaId?: string;
  /** CP3-bugfix 4: player level at trip start (monster level follow). */
  plv?: number;
  /** cp9 rc2 (a)（自訂）: OC carried from the last fight (CP9.ocCarry). */
  oc?: number;
  rng: number;
  tower: Tower;
  floor: number;
  /** Index of the chosen option on each cleared floor. */
  path: number[];
  hp: number; mp: number; sp: number;
  bonus: { dmg: number; hp: number };
  bag: Equip[];
  exp: number;
  credits: number;
  profExp: Partial<Record<Prof, number>>;
  kills: number;
  current: { type: NodeType; option: number } | null;
  merchant: MerchantStock | null;
  done: 'clear' | 'dead' | 'retreat' | null;
  /** Some equipment has dropped this run (early-loot guarantee). */
  foundEquip?: boolean;
  /** CP3: 1-based trip number (carry-back multiplier) and pending unlock / tutorial messages for the UI. */
  trip?: number;
  /** CP7 P1: better-than-worn drops this trip (counted at drop time). */
  upg?: number;
  tutorial?: boolean;
  /** Next elite is picked with an elemental weakness (CP3-7 grimoire lesson). */
  weakNext?: boolean;
  notes?: string[];
  /** CP4 (flag): buff ids held this run. Cleared every run, never written to Player. */
  buffs?: string[];
  /** CP4: open pick-one offer, offer stream counter, pending extra offers (boss gives 2). */
  offer?: { src: 'shrine' | 'elite' | 'boss'; ids: string[] } | null;
  offerN?: number;
  offersLeft?: number;
  /** cp8-rc5: start-pick offer set aside when the player went into a node first (「待選」, pickable any time this trip) + offers still owed. */
  held?: { src: 'shrine' | 'elite' | 'boss'; ids: string[] } | null;
  heldLeft?: number;
  /** CP4: elite wins this trip (for winOffers) */
  eliteWins?: number;
  /** CP4 step 4: shrine risk shown, curse mitigation penalty, next battle opens at OC 0. */
  risk?: import('./buffoffer').RiskId | null;
  curse?: number;
  ocZeroNext?: boolean;
  buffStock?: { id: string; price: number }[];
  /** CP4-rc-fix 3: non-stackable buffs already shown by a merchant this trip (never listed again). */
  merchantSeen?: string[];
  /** CP5 (flag): this run uses the 20-floor tower and CP5 mechanics; f10 = the floor-10 boss was beaten this run. */
  cp5?: boolean;
  f10?: boolean;
  /** CP5: player bleed / burn carried between battles (cleared by rest, health potion, defend). */
  pdot?: import('./cp5').PDot;
  /** CP8: ids of drops auto-worn this run (CP8.autoWear). */
  worn?: string[];
  /** CP8 P3: the start-buff picks are still open (map screen shows them before the first node). */
  startPick?: boolean;
  /** CP8 P2: 戰力 (powerScore) at run start, for the settlement screen. */
  pw0?: number;
  /** CP6 (flag): abyss trip; start = depth of floor 1. Depth of the current floor = start + floor − 1. */
  abyss?: { start: number; /** highest milestone depth already claimed (record) */ ms?: number; /** titles earned this trip */ titles?: string[] };
}

export function startRun(p: Player, seed: number): RunState {
  const rng = new Rng(seed);
  const g = prog(p);
  const trip = g.trips + 1;
  const notes: string[] = [];
  if (trip >= 2) { const m = unlock(p, 'shrine'); if (m) notes.push(m + '（本趟保證出現 1 個神龕）'); }
  // CP3-fix 2: before the town shop opens there is no way to restock, so top up to the starter stock.
  if (!has(p, 'shop')) for (const k of Object.keys(STARTER_POTIONS) as PotionId[]) p.potions[k] = Math.max(p.potions[k], STARTER_POTIONS[k]);
  const tutorial = !has(p, 'spell');
  const locked: NodeType[] = [];
  if (!has(p, 'shrine')) locked.push('shrine');
  if (!has(p, 'merchant')) locked.push('merchant');
  const tower = generateTower(rng, { tutorial, locked, shrine: notes.length > 0, ...(RULES.cp5Bosses ? { long: true } : {}), ...(RULES.cp6Abyss ? { distinct: true } : {}), ...(RULES.cp8 ? { restBeforeBoss: true } : {}) });
  const d = derive(p);
  return {
    seed, plv: level(p), rng: rng.state, tower, floor: 1, path: [], hp: d.hp, mp: d.mp, sp: d.sp, bonus: { dmg: 0, hp: 0 },
    bag: [], exp: 0, credits: 0, profExp: {}, kills: 0, current: null, merchant: null, done: null, trip, tutorial, notes,
    ...(RULES.cp4RunBuffs ? { buffs: [] as string[] } : {}),
    ...(RULES.cp5Bosses ? { cp5: true } : {}),
    ...(RULES.cp8 ? { pw0: powerScore(d) } : {}),
  };
}

/** CP6: abyss depth of the current floor (0 = not an abyss run). */
export const depthOf = (run: RunState): number => (run.abyss ? run.abyss.start + run.floor - 1 : 0);
/** CP6: unlocked by the first full 20-floor clear (doc §4; Arena 'clear the previous stage' rule, findings 003 §3.2(2)). */
export const abyssOpen = (p: Player): boolean => !!(prog(p) as { abyssOpen?: boolean }).abyssOpen;
/** CP6: start an abyss trip at depth `start` (a checkpoint). Uses CP5 mechanics; does not count as a main-tower trip. */
export function startAbyss(p: Player, seed: number, start = 1, ms = 0): RunState {
  const rng = new Rng(seed);
  const d = derive(p);
  const tower: Tower = { floors: [abyssFloor(rng, start, 1)] };
  const run: RunState = {
    seed, plv: level(p), rng: rng.state, tower, floor: 1, path: [], hp: d.hp, mp: d.mp, sp: d.sp, bonus: { dmg: 0, hp: 0 },
    bag: [], exp: 0, credits: 0, profExp: {}, kills: 0, current: null, merchant: null, done: null, trip: 99, notes: [],
    ...(RULES.cp4RunBuffs ? { buffs: [] as string[] } : {}), cp5: true, abyss: { start, ms, titles: [] },
    ...(RULES.cp8 ? { pw0: powerScore(d) } : {}),
  };
  // CP8 P3 (暫定 N): from a checkpoint, pick startBuffs(start) run buffs from the CP4 pool before the first floor.
  const n = RULES.cp8 && RULES.cp4RunBuffs ? startBuffs(start) : 0;
  if (n > 0) { run.startPick = true; run.offersLeft = n - 1; openOffer(p, run, 'boss'); }
  return run;
}
/** CP6: monster / item / merchant / chest level at the current depth (r2 decision 7: one formula). */
/** CP6: carry-back multiplier an abyss run would get if it ended now (same as settle). */
/** rc5 (a): floor number shown in titles — absolute abyss depth in the abyss, tower floor otherwise. */
export const floorLabel = (run: RunState): number => (run.abyss ? depthOf(run) : run.floor);
/** rc5 (c): new-record notice; the record counts depths cleared. */
/** cp8-rc9 P1-10: one wording everywhere — 「到達第 N 層（已通過 M 層）」 (reached = the depth stood on, passed = depths cleared). */
export const reachedMsg = (reached: number, passed: number, abyss = true): string => `到達${abyss ? '深淵' : ''}第 ${reached} 層（已通過 ${passed} 層）`;
export const abyssBestMsg = (n: number): string => `深淵新紀錄：${reachedMsg(n + 1, n, false)}`;
/** rc5 (d): on death, say what the run had so a +0 result (died before any reward) is explained. */
export const deathCarryMsg = (exp: number, credits: number): string => `戰死：本趟累積 ${exp} EXP、${credits} C，帶回 ${Math.round(RULES.death.exp * 100)}%${exp || credits ? '' : '（本趟尚未獲得任何獎勵）'}`;
export const abyssCarryAt = (run: RunState): number => abyssCarry(depthOf(run));
/** rc5: monster-level follow added on top of the depth base (the map used to show the base only: d16 'Lv71' while the fight is Lv80 for a Lv15 player). */
export const abyssLvFollow = (run: RunState): number => Math.round(ABYSS.lvFollowK * Math.max(0, (run.plv ?? 0) - RULES.monLvFollow.free));
export const abyssLevel = (run: RunState): number => abyssMonLevel(depthOf(run), run.plv ?? 0, abyssLvFollow(run));
/** CP6: deepest depth cleared by a finished abyss run. */
export function abyssCleared(run: RunState): number {
  if (!run.abyss) return 0;
  return depthOf(run) - 1;
}
/** CP6: record key = first formed CP4 school, else none. */
export const abyssSchool = (run: RunState): AbyssSchool => (formed(run.buffs ?? [])[0] as AbyssSchool | undefined) ?? 'none';

/** CP3: called when a node is entered. Unlocks and one-time tutorial tips; returns the messages to show. */
export function enterNode(p: Player, run: RunState, type: NodeType): string[] {
  const out: string[] = [];
  const push = (m: string | null) => { if (m) out.push(m); };
  const f = run.floor;
  if (type === 'battle' || type === 'elite' || type === 'boss') { push(unlock(p, 'defend')); push(unlock(p, 'potion')); push(tip(p, 'f1', TIPS.f1)); }
  if (f >= 2) { push(unlock(p, 'ocSkill')); push(tip(p, 'f2', TIPS.f2)); }
  if (type === 'merchant' && run.tutorial && f === 3) {
    push(unlock(p, 'spell')); push(unlock(p, 'merchant'));
    const t = tip(p, 'f3', TIPS.f3);
    if (t) { push(t + `（+${F3_GIFT} 金、生命藥水 +${F3_GIFT_POTIONS}）`); run.credits += F3_GIFT; p.potions.health += F3_GIFT_POTIONS; run.weakNext = true; }
  }
  if (f >= 4) push(unlock(p, 'spirit'));
  run.notes = [...(run.notes ?? []), ...out];
  return out;
}

/** Battle-time locks for systems not yet opened (CP3-7). */
export function battleLocks(p: Player): { skill: boolean; spell: boolean; spirit: boolean } {
  return { skill: !has(p, 'ocSkill'), spell: !has(p, 'spell'), spirit: !has(p, 'spirit') };
}

/** CP3-fix 10: run buff "首領戰意" — opening OC for a battle of this node type. */
export function openingOc(p: Player, type: NodeType, run?: RunState): number {
  const base = type === 'boss' && has(p, 'spirit') ? RULES.bossOpenOc : 0;
  if (RULES.cp4RunBuffs && run?.ocZeroNext) return 0;
  if (!cp4On(run)) return base;
  const b = sumMods(run!.buffs!).b;
  return base + (type === 'boss' ? (b.bossOc ?? 0) : (b.ocOpen ?? 0));
}

/** CP4: flag on and the run holds buffs. */
export const cp4On = (run?: RunState): boolean => RULES.cp4RunBuffs && !!run?.buffs?.length;

/** CP4: attach run-buff battle mods (combo triggers included). No-op with the flag off. */
export function armBattle(b: BattleState, run: RunState, lean?: string, shield = true): void {
  if (RULES.cp8 && CP9.on && lean === 'bulwark' && DEEP12G.bwOut !== 1) b.bwOut12i = DEEP12G.bwOut; // rc12i（自訂）
  if (RULES.cp8 && CP9.on && lean === 'bulwark' && DEEP12G.bwCap !== 1) b.bwCap12i = bwCap12i(depthOf(run) || run.floor); // rc12i（自訂）
  if (RULES.cp8 && CP9.on && lean === 'blade' && CP9.bladeOc < 1) b.ocCost9 = CP9.bladeOc; // cp9 rc2 (3)（自訂，暫定，無來源）: blade skill OC cost cut
  if (!RULES.cp4RunBuffs) return;
  if (run.ocZeroNext) { run.ocZeroNext = false; b.oc = 0; }
  if (!cp4On(run)) return;
  const ids = run.buffs!;
  b.mods = { ...sumMods(ids).b, combo: combos(ids), ...(schoolCounts(ids).bulwark ? { bulwarkN: schoolCounts(ids).bulwark } : {}) };
  if (!shield) delete b.mods.bashStun; // rc12g item 3（自訂）: 震盪 needs a shield
}

export function withRng<T>(run: RunState, f: (r: Rng) => T): T {
  const r = new Rng(1);
  r.state = run.rng;
  const out = f(r);
  run.rng = r.state;
  return out;
}

/** rc12o（自訂）: boss guaranteed piece minimum quality = abyss guarantee + RUN12O.bossGear tiers. */
/** rc12p（自訂）: health potions for an abyss boss kill at depth ab — deterministic, shared by sim and game. */
export const bossPot12p = (ab: number): number => (RUN12M.on && RUN12O.on && ab >= RUN12O.bossPotFrom && ab < RUN12AB.bossPotTo /* rc12ab（自訂）: F70+ 停 */ ? Math.round(RUN12O.bossPot) : RUN12M.on && RUN12O.on && ab >= RUN12AB.bossPotTo && RUN12AD.bossPot70 > 0 && ab % RUN12AD.bossPot70 === 0 ? 1 /* rc12ad 3（自訂）: F70+ 保底 */ : 0);
export const bossGearQ12o = (q: Quality): Quality => QUALITIES[Math.min(QUALITIES.length - 1, QUALITIES.indexOf(q) + Math.max(0, Math.round(RUN12O.bossGear)))]!;
/** Derived stats with run bonuses applied. */
export function runDerived(p: Player, run: RunState) {
  const d = derive(p);
  const out = { ...d, adb: d.adb * (1 + run.bonus.dmg), mdb: d.mdb * (1 + run.bonus.dmg), hp: Math.round(d.hp * (1 + run.bonus.hp)) };
  if (RULES.cp8 && CP9.on && RUN12M.on && RUN12O.on && RUN12O.arcHp > 0 && p.lean === 'arcane' && run.abyss) out.hp = Math.max(out.hp, Math.round(RUN12O.arcHp * refHp9(depthOf(run) || run.floor))); // rc12o（自訂）: arcane max-HP floor
  if (RULES.cp8 && CP9.on && RUN12M.on && p.lean === 'arcane' && run.abyss) out.mdb *= arcMdb12ai(depthOf(run) || run.floor); // rc12ai（自訂）: arcane spell output ramp
  if (!cp4On(run)) return out;
  // CP4 step 2: run-buff derived mods (doc §1 variables only; all values 暫定).
  const m = sumMods(run.buffs!).d;
  const cap = (x: number) => Math.min(1, x);
  out.adb *= 1 + (m.adbPct ?? 0); out.mdb *= 1 + (m.mdbPct ?? 0);
  out.hp = Math.round(out.hp * (1 + (m.hpPct ?? 0))); out.mp = Math.round(out.mp * (1 + (m.mpPct ?? 0))); out.sp = Math.round(out.sp * (1 + (m.spPct ?? 0)));
  out.physAcc *= 1 + (m.physAccPct ?? 0); out.magAcc *= 1 + (m.magAccPct ?? 0);
  out.physCrit = cap(out.physCrit + (m.physCrit ?? 0)); out.magCrit = cap(out.magCrit + (m.magCrit ?? 0));
  out.critMod += m.critMod ?? 0; out.spellCritMod += m.spellCritMod ?? 0;
  out.evade = cap(out.evade + (m.evade ?? 0)); out.parry = cap(out.parry + (m.parry ?? 0)); out.block = cap(out.block + (m.block ?? 0));
  out.physMit = Math.min(0.9, out.physMit + (m.physMit ?? 0)); out.magMit = Math.min(0.9, out.magMit + (m.magMit ?? 0));
  if (m.specMitAll) out.specMit = Object.fromEntries(Object.entries(out.specMit).map(([k, v]) => [k, v + m.specMitAll!])) as typeof out.specMit;
  if (m.edb || m.edbAll) out.edb = Object.fromEntries(Object.entries(out.edb).map(([k, v]) => [k, v + (m.edbAll ?? 0) + ((m.edb as Record<string, number> | undefined)?.[k] ?? 0)])) as typeof out.edb;
  out.manaCons = Math.min(0.5, out.manaCons + (m.manaCons ?? 0));
  out.counterResist += m.counterResist ?? 0;
  if (run.curse) { out.physMit = Math.max(0, out.physMit - run.curse); out.magMit = Math.max(0, out.magMit - run.curse); }
  return out;
}

const ELEM_COLS = [9, 10, 11, 12] as const; // cold, wind, elec, fire in monsters.json rows
/** CP3-7: an elite row with a negative elemental resistance, nearest the window (monster data unchanged). */
function weakRow(pool: MonsterPool, lo: number, hi: number) {
  const weak = pool.rows.filter((r) => ELEM_COLS.some((c) => (r[c] as number) < 0));
  if (!weak.length) return null;
  const mid = (lo + hi) / 2;
  return weak.reduce((a, r) => (Math.abs(r[3] - mid) < Math.abs(a[3] - mid) ? r : a));
}

/** CP3-bugfix 4 (暫定): floor monster level, raised when the player out-levels the floor. */
export function monsterLevel(run: RunState): number {
  const { k, free } = RULES.monLvFollow;
  return floorLevel(run.floor) + Math.round(k * Math.max(0, (run.plv ?? 0) - free));
}
export function encounter(run: RunState, pool: MonsterPool, type: NodeType, lean?: string): Monster[] {
  const ab = depthOf(run);
  /** CP6: CP5 key floor (boss signature / theme) for this depth. */
  const f = ab ? (type === 'boss' ? bossKey(ab) : themeKey(ab)) : run.floor;
  const L = ab ? abyssLevel(run) : monsterLevel(run);
  const { lo, hi } = plWindow(pool, ab ? abyssPl(ab) : floorPl(f));
  return withRng(run, (rng) => {
    const plan: Rank[] =
      type === 'boss' ? (RULES.cp8 && lean === 'oc' && RUN12Y.ocSolo && ab >= RUN12Y.ocSoloFrom && ab <= RUN12Y.ocSoloTo ? ['boss'] /* rc12y 候選（自訂）: oc F45–65 boss fights alone */ : ['boss', 'normal']) /* 暫定 (round 6): floor-10 boss has at most 1 minion */ :
      type === 'elite' ? (run.weakNext || (run.cp5 && CP5.eliteSolo) ? ['elite'] /* 暫定 (CP3-7): tutorial elite fights alone */ : ['elite', 'normal']) :
      (['normal', 'normal'] as Rank[]).slice(0, RULES.cp8 && RC22.normalCap > 0 ? RC22.normalCap : 2) /* rc22 normalCap（自訂）;  暫定 (CP2b/CP2c): at most 2 per wave on every floor (CP2c: floors 1-4 too, was 2-3) */;
    const th = run.cp5 && !CP5_FORCE.themeOff ? themeOf(f) : null;
    const w = th ? (r: MonsterRow) => themeWeight(th, r) : undefined;
    const out = plan.map((rank) => {
      const weak = rank === 'elite' && run.weakNext ? weakRow(pool, lo, hi) : null;
      const row = weak ?? (rank === 'normal' ? pickRows(rng, pool, lo, hi, 1, w)[0] : pickTop(rng, pool, lo, hi, w));
      const m = buildMonster(row!, rank === 'boss' ? L + 2 : rank === 'elite' ? L + 1 : L, rank);
      if (rank === 'boss') {
        m.phases = RULES.bossPhases;
        // CP3-bugfix 4 (暫定): boss HP grows with player level over the free level so trips 2+ last 10-15 turns.
        const g = 1 + RULES.monLvFollow.bossHp * Math.max(0, (run.plv ?? 0) - (floorLevel(ab ? 20 : run.floor) / 2 - 1)); // free level for bosses = half the floor level - 1
        m.maxHp = m.hp = Math.round(m.maxHp * g * (RULES.cp8 && CP9.on ? bossHp9(ab ? 20 : run.floor) : 1)); /* cp9-rc7（自訂）: the oc-only ×1.3 was removed (producer) */ // cp9 rc2 (2)（自訂，暫定，無來源）: per-floor boss HP curve
      }
      if (rank === 'boss' && run.cp5 && BOSS_BY_FLOOR[f]) m.name = `${BOSS_BY_FLOOR[f]!.title}${BOSS_SEP}${row![2]}`;
      if (rank === 'boss' && cp4On(run)) { m.maxHp = Math.round(m.maxHp * (1 + (CP9.buffHp ?? RULES.cp4BossHpPerBuff) * run.buffs!.length)); m.hp = m.maxHp; }
      if (run.cp5) cp5Monster(rng, pool, lo, hi, L, f, m, w, ab);
      if (run.cp5 && !ab && type === 'boss' && rank === 'normal') m.adb *= CP5.bossMinionAdb[f] ?? 1; // CP5 rc2 fix 5
      if (ab) { const k = abyssMult(ab); m.maxHp = m.hp = Math.max(1, Math.round(m.maxHp * k.hp)); m.adb *= k.dmg * (rank === 'boss' ? (RULES.cp8 && ab === 25 ? CP8.boss25Dmg : ABYSS.bossDmgAt[ab] ?? 1) : 1);
      // rc12 scheme 1（自訂，SIM_RC12_CURVE，預設關）: deep abyss boss HP = smooth c(d) = c(20) + slope·(d−20) instead of the abyssMult.hp × CP5.bossHp[bossKey] sawtooth (d30 jump).
      // rc12 smooth（自訂，製作人：鋸齒可改平滑但各層不得變弱；SIM_RC12_SMOOTH=0 關）: boss HP = running max of the upper concave hull of
      // the sawtooth points c(d)=abyssMult(d).hp×CP5.bossHp[bossKey(d)] for d≥20 → every floor ≥ its original value, no dips.
      if (ab > 20 && rank === 'boss' && RC12.smooth && !(RC12.curve > 0)) { const c = (d: number) => abyssMult(d).hp * (run.cp5 ? CP5.bossHp[bossKey(d)] ?? 1 : 1); const now = c(ab), env = smoothEnv12(c, ab); if (env > now) m.maxHp = m.hp = Math.max(1, Math.round(m.maxHp * env / now)); }
      if (ab > 20 && rank === 'boss' && RC12.curve > 0) { const now = abyssMult(ab).hp * (run.cp5 ? CP5.bossHp[f] ?? 1 : 1), c20 = abyssMult(20).hp * (run.cp5 ? CP5.bossHp[20] ?? 1 : 1); m.maxHp = m.hp = Math.max(1, Math.round(m.maxHp * (c20 + RC12.curve * (ab - 20)) / now)); }
        if (RULES.cp7 && type !== 'boss') m.adb *= 1 - CP7.themeK * (1 - (RULES.cp8 && ab > 20 ? cp8ThemeDmg(f) : CP7.themeDmg[f] ?? 1));
        if (ABYSS.physResScale !== 1) { m.physMit *= ABYSS.physResScale; for (const t of ['piercing', 'crushing', 'slashing'] as const) if (m.spec[t] > 0) m.spec[t] = Math.round(m.spec[t] * ABYSS.physResScale); } }
      if (RULES.cp8 && CP9.on && deepK12g(lean) > 0 && (ab || run.floor) > DEEP12G.from) { const F = ab || run.floor; m.maxHp = m.hp = Math.max(1, Math.round(m.maxHp * deep12g(F, 'hp', lean))); m.adb *= deep12g(F, 'dmg', lean); if (m.rank === 'boss') { const pl = plainAt12h(F, lean); if (pl != null) (m as { plain12h?: number }).plain12h = pl; const pc = potCdAt12h(F, lean); if (pc) (m as { potCd12h?: number }).potCd12h = pc; const ce = lean ? DEEP12G.chgE[lean] : undefined; if (ce && F >= DEEP12G.chgFrom) (m as { chargeEvery12k?: number }).chargeEvery12k = ce; } } // rc12g item 1（自訂）
      if (rank === 'boss' && RULES.cp8 && CP9.on && lean === 'bulwark' && DEEP12G.bwBossHp !== 1) m.maxHp = m.hp = Math.max(1, Math.round(m.maxHp * bwBossHp12i(ab || run.floor))); // rc12i（自訂）
      if (rank === 'boss' && RULES.cp8 && CP9.on && (lean === 'arcane' || lean === 'oc')) { m.maxHp = m.hp = Math.max(1, Math.round(m.maxHp * aoBossHp12j(ab || run.floor, lean))); if (lean === 'oc') { m.adb *= ocDmg12l(ab || run.floor); const pl = ocPlain12l(ab || run.floor); if (pl != null) (m as { plain12h?: number }).plain12h = pl; } } // rc12j item 4 / rc12l（自訂）
      if (RUN12M.on && RULES.cp8 && CP9.on) (m as { hitCap12m?: number }).hitCap12m = RUN12M.hit;
      if (RULES.cp8 && CP9.on && type === 'boss' && rank !== 'boss' && ((lean === 'oc' && RUN12Y.ocNoWind) || (RUN12Z.noWind && (lean === 'bulwark' || lean === 'arcane'))) && ab >= RUN12Y.ocSoloFrom && ab <= RUN12Y.ocSoloTo) /* rc12z（自訂）: bulwark/arcane 同 oc */ (m as { noWind12y?: boolean }).noWind12y = true; // rc12y r2（自訂） // rc12m（自訂）: any monster single hit ≤ 40% max HP
      if (rank !== 'boss' && RULES.cp8 && CP9.on && RUN12M.on) { const F = ab || run.floor, ad = type === 'boss', kh = ad ? RUN12U.addHpK : 1, kd = ad ? RUN12U.addDmgK : 1; m.maxHp = m.hp = Math.max(1, Math.round(m.maxHp * (1 + (mob12m(F, lean, 'mobHp') - 1) * kh) * mob12ag(F, lean) /* rc12ag（自訂） */ * (type === 'battle' ? bwMob12am(F, lean) : 1) /* rc12am（自訂） */)); m.adb *= 1 + (mob12m(F, lean, 'mobDmg') - 1) * kd; } /* rc12u（自訂）: boss-fight adds take RUN12U.addHpK / addDmgK of the mob layer */ // rc12m（自訂）
      if (rank === 'boss' && RULES.cp8 && CP9.on && RUN12M.on) { const F = ab || run.floor; m.maxHp = m.hp = Math.max(1, Math.round(m.maxHp * boss70(F, lean, 'bossHp70') * bladeBossHp12q(F, lean) * bladeBoss12af(F, lean) /* rc12af（自訂） */ * boss12ag(F, lean) /* rc12ag（自訂） */ * bossHp12al(F, lean) /* rc12al（自訂） */ * boss12am(F, lean) /* rc12am（自訂） */)); if (F >= RUN12AM.thornsFrom) { (m as { thornsEvery12am?: number }).thornsEvery12am = RUN12AM.thorns70; /* rc12am（自訂） */ (m as { thornsTurns12an?: number }).thornsTurns12an = RUN12AN.thornsTurns70; /* rc12an（自訂） */ } m.adb *= boss70(F, lean, 'bossDmg70'); } // rc12o（自訂）; rc12q bladeBossHp12q（自訂，預設關）
      if (RULES.cp8 && CP9.on && type === 'boss' && rank !== 'boss' && lean === 'bulwark' && (ab || run.floor) >= RUN12Z.bwAddFrom && (ab || run.floor) <= RUN12Z.bwAddTo && RUN12Z.bwAddCap > 0) (m as { hitCap12m?: number }).hitCap12m = Math.min((m as { hitCap12m?: number }).hitCap12m || 1, RUN12Z.bwAddCap); // rc12z 1（自訂）
      if (RULES.cp8 && CP9.on && rank === 'boss' && lean === 'oc') m.maxHp = m.hp = Math.max(1, Math.round(m.maxHp * ocBoss12aa(ab || run.floor))); // rc12aa 2（自訂）: 取代 rc12z 2 的 F45–65 固定 ×0.6，改平滑曲線
      if (RULES.cp8 && CP9.on && (type === 'battle' || (type === 'elite' && RUN12AB.eliteMinion > 0 && rank !== 'elite')) && lean === 'arcane' && RUN12AA.arcChg > 0) /* rc12ab 2（自訂）: 精英戰小怪也 20% */ (m as { chg12aa?: number }).chg12aa = RUN12AA.arcChg; // rc12aa 1（自訂）
      if (RULES.cp8 && CP9.on && rank === 'boss' && (ab || run.floor) >= 70) { m.maxHp = m.hp = Math.max(1, Math.round(m.maxHp * RUN12AA.b70Hp)); if (RUN12AA.b70Plain > 0) (m as { plain12h?: number }).plain12h = Math.max((m as { plain12h?: number }).plain12h ?? 0, RUN12AA.b70Plain); } // rc12aa 3（自訂）
      if (rank === 'boss' && RULES.cp8 && CP9.on && CP9.bossAtk > 0) m.adb = Math.min(m.adb, CP9.bossAtk * refHp9(ab || run.floor)); // rc12f item 1（自訂，CP9 第 5 條）
      if (RULES.cp8 && CP9.on && rank === 'boss' && (ab || run.floor) >= 70 && RUN12AA.b70Dmg !== 1) m.adb *= RUN12AA.b70Dmg;
      if (RULES.cp8 && CP9.on && rank === 'boss') m.adb *= bossAtk12ak(ab || run.floor, lean); // rc12ak（自訂）: 深層首領攻擊 × // rc12aa 3（自訂）: F70+ 首領傷害 ×（在 bossAtk 上限之後；單擊仍受 hitCap 40%）
      return m;
    });
    if (RULES.cp8 && ab && ab > 17 && type !== 'boss' && out.length >= 2 && RC22.multiK !== 1) { const k = 1 - (1 - RC22.multiK) * Math.min(1, (ab - 17) / 3); for (const m of out) m.adb *= k; } // rc22 item 2（自訂，非原版）: ramps d18→d20 to multiK
    if (type === 'elite') run.weakNext = false;
    markDuplicates(out.map((m) => m.name)).forEach((n, i) => { out[i]!.name = n; });
    return out;
  });
}

/** CP5: boss signature + summon reserve, elite affixes + split children. Only called with the flag on. */
function cp5Monster(rng: Rng, pool: MonsterPool, lo: number, hi: number, L: number, f: number, m: Monster, w?: (r: MonsterRow) => number, ab = 0): void {
  const x = m as Monster & Cp5Mon;
  if (m.rank === 'boss' && BOSS_BY_FLOOR[f]) {
    x.sig = BOSS_BY_FLOOR[f]!.sig; x.sigTurns = 0;
    const hk = CP5.bossHp[f] ?? 1, ak = CP5.bossAdb[f] ?? 1;
    if (hk !== 1) m.maxHp = m.hp = Math.max(1, Math.round(m.maxHp * hk));
    if (ak !== 1) m.adb *= ak;
    if (x.sig === 'summon') x.reserve = pickRows(rng, pool, lo, hi, CP5.summonMax, w).map((r) => Object.assign(buildMonster(r, L, 'normal'), { summoned: true }));
    // CP6 (暫定): bosses gain affixes from the 2nd rotation, never 法抗/反魔.
    if (ab && bossAffixCount(ab)) applyAffixes(m, pickAffixes(rng, bossAffixCount(ab), [...TRIPLE_BANNED, 'split']));
  }
  if (m.rank !== 'elite') return;
  if (CP5.eliteHp !== 1) m.maxHp = m.hp = Math.max(1, Math.round(m.maxHp * CP5.eliteHp));
  if (CP5.eliteAdb !== 1) m.adb *= CP5.eliteAdb;
  let ids: AffixId[];
  if (CP5_FORCE.affixes) ids = [...CP5_FORCE.affixes];
  else if (ab) ids = pickAffixes(rng, affixCount(rng, ab));
  else {
    ids = [rng.weighted(AFFIX_IDS.map((a) => [a, affixWeight(a)] as [AffixId, number]))];
    if (f >= CP5.eliteDoubleFloor && rng.chance(CP5.eliteDoubleChance)) ids.push(rng.weighted(AFFIX_IDS.filter((b) => compatible(ids[0]!, b, f)).map((a) => [a, affixWeight(a)] as [AffixId, number])));
  }
  if (ids.length > 1 && CP5.doubleHp !== 1) m.maxHp = m.hp = Math.max(1, Math.round(m.maxHp * CP5.doubleHp));
  if (ab && ids.length > 2) m.maxHp = m.hp = Math.max(1, Math.round(m.maxHp * ABYSS.tripleHp));
  if (ids.includes('split')) x.splitInto = pickRows(rng, pool, lo, hi, 2, w).map((r) => { const c = buildMonster(r, L, 'normal'); c.maxHp = c.hp = Math.max(1, Math.round(m.maxHp * CP5.splitHp)); return c; });
  applyAffixes(m, ids);
}

export interface Loot { /** rc12p（自訂）: abyss boss clear reward shown as 「王戰獎勵：藥水 ×N、裝備保底 X 階」 */ bossReward?: { potions: number; quality: Quality }; /** rc12g: weapon swap log lines */ swaps?: string[]; equips: Equip[]; credits: number; potions: Partial<Record<PotionId, number>>; exp: number; /** rc10: ids of the boss's guaranteed pieces (UI label only; rc11 adds the main-tower clear-bonus piece). */ guaranteed?: string[]; /** CP7: id of the smart-loot pity piece (UI label). */ better?: string[]; /** rc22 decision (b): max HP lost to auto-wear on this loot (UI 「最大 HP −N」). */ hpDrop?: number }

const LR = C['F-003-loot-rolls'].value;
export function equipDropChance(pl: number, accel = RULES.dropAccel): number {
  const drop = LR.baseDrop + Math.min(LR.plBonus.cap, Math.max(0, (pl - LR.plBonus.offset) / LR.plBonus.divisor));
  return drop * Math.min(1, LR.equipmentRoll * accel);
}

/** Quality floor rises every 5 floors (design §5). */
// 暫定 (round 5): floors 1-5 raised from crude to fair to speed early progression.
export const floorMinQuality = (_f: number): Quality => 'fair';

/** rc11: main-tower loot level (see RULES.lootPlayerLevel). */
/** CP7 decision 1: RULES.cp7 implies lootPlayerLevel (findings 003 §1.1), plus CP7.lootLvAdd (暫定) so main-tower gear keeps up with floor monsters. */
export const lootLevel = (run: RunState): number =>
  RULES.cp7 ? Math.max(1, (run.plv ?? 1) + CP7.lootLvAdd) : RULES.lootPlayerLevel ? Math.max(1, run.plv ?? 1) : floorLevel(run.floor);
/** cp7-rc3: drop level for every loot source (battle, chest, merchant, pity) under CP7 = player level + lootLvAdd, in the main
 *  tower AND the abyss. rc2 used abyssLevel (= player level, no +5) for abyss drops — playtest: drops mostly at player level. */
export const dropLevel = (run: RunState): number => RULES.cp7 ? lootLevel(run) : run.abyss ? abyssLevel(run) : lootLevel(run);
export function battleLoot(run: RunState, monsters: Monster[], type: NodeType, p?: Player): Loot {
  const ab = depthOf(run);
  const L = dropLevel(run);
  return withRng(run, (rng) => {
    const loot: Loot = { equips: [], credits: 0, potions: {}, exp: 0 };
    // CP5 r3 (暫定): a solo elite rolls the drop table once more for the missing normal add (producer decision 1).
    const extra = run.cp5 && type === 'elite' && CP5.eliteSolo && CP5.eliteExtraRoll && !monsters.some((m) => m.rank === 'normal')
      ? monsters.filter((m) => m.rank === 'elite').slice(0, 1).map((m) => ({ ...m, rank: 'normal' as Rank })) : [];
    for (const m of [...monsters, ...extra]) {
      loot.exp += Math.round(monsterExp(m.level, m.pl, RULES.expMult) * RULES.rankExp[m.rank]);
      const drop = LR.baseDrop + Math.min(LR.plBonus.cap, Math.max(0, (m.pl - LR.plBonus.offset) / LR.plBonus.divisor));
      if (rng.chance(drop)) {
        if (rng.chance(Math.min(1, LR.equipmentRoll * RULES.dropAccel * (cp4On(run) ? 1 + (sumMods(run.buffs!).r.dropAccelMult ?? 0) : 1)))) loot.equips.push(generateEquip(rng, L, { minQuality: floorMinQuality(run.floor) }));
        else {
          if (RULES.cp8 && RULES.origPotionDrop) {
            // rc19 (b) producer 2026-10-27: potion drops follow the original rolls (F-003-restorative-rolls). Unbuilt items (Draught/Elixir/crystals...) drop nothing.
            const RR = C['F-003-restorative-rolls'].value;
            const ac = RULES.potDropAccel && !ADVICE_DIAG.revert.has('potdrop') ? RULES.dropAccel : 1; // rc10 spec item 1（自訂）
            if (rng.chance(Math.min(1, RR.restoratives * ac * (RULES.cp8 ? r12m(p && curveSchool12g(p), 'drop') : 1))) && rng.chance(Math.min(1, RR.potion * ac))) { const k = RR.types[rng.int(0, RR.types.length - 1)] as PotionId; loot.potions[k] = (loot.potions[k] ?? 0) + 1; }
          } else {
            const k = rng.weighted<PotionId>([['health', 3], ['mana', 1], ['spirit', 1]]); // pre-rc19 (no source)
            loot.potions[k] = (loot.potions[k] ?? 0) + 1;
          }
        }
      } else if (rng.chance(0.2)) loot.credits += Math.round((5 + m.level * 2) * (0.8 + rng.next() * 0.4));
    }
    if (type === 'elite' && run.abyss && RUN12M.on && RUN12O.on && RULES.cp8 && RUN12U.elitePot > 0 && depthOf(run) >= RUN12U.elitePotFrom && ++ELITE_POT12AA.n && rng.chance(depthOf(run) >= RUN12AB.elite70From ? RUN12AB.elite70P : RUN12U.elitePotP) /* rc12v / rc12ab（自訂） */ && ++ELITE_POT12AA.drop) loot.potions.health = (loot.potions.health ?? 0) + RUN12U.elitePot; // rc12u（自訂，非原版）: abyss elite win → 1 health potion from F15
    if (type === 'elite' && !(run.abyss && RUN12M.on && RUN12O.on && RULES.cp8) /* rc12p（自訂）: abyss potions only from boss kills (QA rc12o 'normal' drops were elites) */ && RULES.cp8 && RULES.origPotionDrop && RULES.eliteHealthPotion && !ADVICE_DIAG.revert.has('elitepot') && (!RULES.cp8 || r12m(p && curveSchool12g(p), 'elite') >= 1 || rng.chance(r12m(p && curveSchool12g(p), 'elite')))) loot.potions.health = (loot.potions.health ?? 0) + 1; // rc20 item 4（自訂，非原版）
    if (type === 'elite') loot.equips.push(generateEquip(rng, L, { minQuality: 'fair', qualityBump: (run.floor > 5 ? 1 : 0) + (cp4On(run) ? sumMods(run.buffs!).r.qualityBump ?? 0 : 0) }));
    if (type === 'boss') {
      const n = ab ? ABYSS.bossDrops : run.floor >= 10 ? 3 : 2; // CP6 r2 decision 6 (暫定): abyss bosses 2 + guaranteed
      for (let i = 0; i < n; i++) loot.equips.push(generateEquip(rng, L, { minQuality: C['F-003-clear-bonus'].value.minQuality as Quality, qualityBump: i === 0 ? 1 : 0 }));
      // rc11: main tower — the first piece is the sourced clear-bonus guarantee (F-003-clear-bonus: 1 drop, Average+); label it 保底. Extra pieces are 暫定.
      if (!ab) (loot.guaranteed ??= []).push(loot.equips[loot.equips.length - n]!.id);
      loot.credits += 40 * run.floor;
      // CP6 decision 5: guaranteed piece every 5 depths, min quality from the original trophy table (Items.md).
      const o12 = !!ab && RULES.cp8 && RUN12M.on && RUN12O.on;
      if (ab) { const q12 = o12 ? bossGearQ12o(guaranteeQuality(ab)) : guaranteeQuality(ab); const g = generateEquip(rng, L, { minQuality: q12 }); loot.equips.push(g); (loot.guaranteed ??= []).push(g.id); if (o12) loot.bossReward = { potions: 0, quality: q12 }; }
      if (o12) { // rc12o（自訂）: every abyss boss kill = a clear reward (guaranteed piece +bossGear quality; potions concentrated here)
        if (ab >= RUN12O.bossPotFrom && RUN12O.bossPot > 0) { const n = bossPot12p(ab); const n2 = (ab < 45 ? Math.round(n * (RUN12AG.potEarly[(p ? curveSchool12g(p) : '') ?? ''] ?? 1)) : n) + (ab >= 45 && ab < 70 ? RUN12AG.bossPot + (RUN12AH.bossPot[(p ? curveSchool12g(p) : '') ?? ''] ?? 0) /* rc12ah（自訂） */ : 0) /* rc12ag（自訂） */; if (n2) { loot.potions.health = (loot.potions.health ?? 0) + n2; loot.bossReward!.potions = n2; } } // rc12p: deterministic (no roll)
      }
      // CP6 r2 decision 9 (暫定): first clear of every 10th depth → 1 more guaranteed piece + a title.
      if (ab && ab % ABYSS.milestoneEvery === 0 && ab > (run.abyss!.ms ?? 0)) {
        const g = generateEquip(rng, L, { minQuality: guaranteeQuality(ab) }); loot.equips.push(g); (loot.guaranteed ??= []).push(g.id);
        run.abyss!.ms = ab; (run.abyss!.titles ??= []).push(titleFor(ab));
        (run.notes ??= []).push(`里程碑：深淵 ${ab} 層，獲得稱號「${titleFor(ab)}」與 1 件保底裝備`);
      }
      // rc10: tell the player a checkpoint was passed (next trip may start right after it).
      if (ab && ab % ABYSS.checkpoint === 0) (run.notes ??= []).push(`檢查點：已通過深淵 ${ab} 層，回城後下一趟可從第 ${ab + 1} 層出發`);
    }
    loot.credits += RULES.floorCredits * run.floor;
    // 暫定 early-loot guarantee (round 5): the first won battle on floors 1-4 with no equipment found yet this run drops one.
    if (run.floor <= RULES.earlyEquipByFloor && !run.foundEquip && loot.equips.length === 0) loot.equips.push(generateEquip(rng, L, { minQuality: floorMinQuality(run.floor) }));
    if (loot.equips.length) run.foundEquip = true;
    if (RULES.cp7 && p) cp7Pity(rng, p, run, loot, L);
    return loot;
  });
}

/** CP7 P1: count better-than-worn drops this trip; add the smart-loot pity piece when needed (CP7.pityUntil). */
function cp7Pity(rng: Rng, p: Player, run: RunState, loot: Loot, L: number): void {
  let u = loot.equips.filter((e) => betterThanWorn(p, e)).length;
  if (u === 0 && (run.upg ?? 0) < CP7.pityUntil) {
    const e = pityPiece(rng, p, L) ?? pityWeapon(rng, p, L); // cp7-rc3: weapon fallback everywhere (was abyss only)
    if (e) { loot.equips.push(e); (loot.better ??= []).push(e.id); u = 1; }
  }
  run.upg = (run.upg ?? 0) + u;
}

export function chestLoot(run: RunState, p?: Player): Loot {
  const L = dropLevel(run); // CP6 r2 decision 7; cp7-rc3 +lootLvAdd in the abyss
  // design §5: chests drop 2-3 items (暫定 single-player acceleration).
  return withRng(run, (rng) => {
    const loot: Loot = {
      equips: Array.from({ length: rng.int(2, 3) }, () => generateEquip(rng, L, { minQuality: 'fair', qualityBump: (rng.chance(0.25) ? 1 : 0) + (cp4On(run) ? sumMods(run.buffs!).r.qualityBump ?? 0 : 0) })),
      credits: rng.int(10, 30) * run.floor, potions: rng.chance(0.5 * (RULES.cp8 ? r12m(p && curveSchool12g(p), 'chest') : 1)) ? { health: 1 } : {} /* rc12m（自訂） */, exp: 0,
    };
    if (RULES.cp7 && p) { cp7Pity(rng, p, run, loot, L); }
    return loot;
  });
}

/** rc12g（自訂）: auto-wear never changes the weapon type or drops a shield — lean → leanAllows (in betterThanWorn); no lean → same main-hand group, and no 2H/staff over a worn shield. */
export function keepsWeaponType12g(p: Player, e: Equip): boolean {
  const w = p.equipped.mainHand;
  if (e.slot === 'mainHand' && w && e.group !== w.group) return false;
  if (e.slot === 'mainHand' && p.equipped.offHand?.group === 'shield' && (e.group === 'twoHand' || e.group === 'staff')) return false;
  return true;
}
export function applyLoot(p: Player, run: RunState, loot: Loot): void {
  run.bag.push(...loot.equips);
  const hp0 = runDerived(p, run).hp;
  if (RULES.cp8 && CP8.autoWear) for (const e of loot.equips) if (betterThanWorn(p, e) && keepsWeaponType12g(p, e)) {
    if (e.slot === 'mainHand' || e.slot === 'offHand') (loot.swaps ??= []).push(`自動換武器：${p.equipped[e.slot] ? equipName(p.equipped[e.slot]!) : '空'} → ${equipName(e)}`); // rc12g（自訂）: every weapon swap is logged
    // CP8 P1 (暫定): wear a badged drop at once so it survives death; the replaced piece goes to the (persistent) inventory.
    equip(p, e); run.bag = run.bag.filter((x) => x !== e); (run.worn ??= []).push(e.id);
  }
  if (ADVICE_DIAG.revert.has('hpclamp')) { const d = runDerived(p, run); if (d.hp < hp0) loot.hpDrop = hp0 - d.hp; } else // rc22 diag: SIM_REVERT=hpclamp = rc19 (no clamp)
  { const d = runDerived(p, run); run.hp = Math.min(run.hp, d.hp); run.mp = Math.min(run.mp, d.mp); run.sp = Math.min(run.sp, d.sp); if (d.hp < hp0) loot.hpDrop = hp0 - d.hp; } // rc20 item 5: auto-wear can lower max HP (QA 786/756)
  run.credits += loot.credits;
  run.exp += loot.exp;
  for (const [k, v] of Object.entries(loot.potions)) p.potions[k as PotionId] += v!;
}

export function finishBattle(p: Player, run: RunState, b: BattleState, monsters: Monster[], type: NodeType): Loot | null {
  run.hp = b.hp; run.mp = b.mp; run.sp = b.sp;
  if (RULES.cp8 && CP9.on && CP9.ocCarry > 0) run.oc = Math.round(b.oc * CP9.ocCarry); // cp9 rc2 (a)（自訂，暫定）: part of the OC carries to the next fight of the trip
  p.potions = { ...b.potions };
  if (run.cp5) run.pdot = undefined; // CP5 rc2 fix 2: all DoTs end with the battle (was carried into the next fight)
  if (b.over !== 'win') { run.done = 'dead'; return null; }
  if (run.cp5 && type === 'boss' && run.floor === 10) run.f10 = true;
  run.kills += monsters.length;
  const loot = battleLoot(run, monsters, type, p);
  if (RULES.cp7 && run.abyss && CP7.winHeal > 0) { const d = runDerived(p, run); run.hp = Math.min(d.hp, run.hp + Math.round(d.hp * (CP7.winHeal + (type === 'battle' || RUN12X.winHealAll ? CP7.winHealNormal : 0) /* rc12x（自訂）: every win 20% (was normal fights only) */) * winHeal12ab(depthOf(run) || run.floor) / RUN12AB.healHi /* rc12ab（自訂）: F60+ 線性降 */ * (p.lean === 'blade' ? RUN12AF.bladeHeal : 1) /* rc12af（自訂）: blade 勝利回血 × bladeHeal */)); run.mp = Math.min(d.mp, run.mp + Math.round(d.mp * CP7.winHeal)); run.sp = Math.min(d.sp, run.sp + Math.round(d.sp * CP7.winHeal)); }
  // Proficiency EXP (002-02a): battle EXP x4, shared across what was used.
  const total = Object.values(b.used).reduce((a, c) => a + (c ?? 0), 0) || 1;
  for (const k of PROFS) {
    const u = b.used[k];
    if (u) run.profExp[k] = (run.profExp[k] ?? 0) + Math.round((loot.exp * C['002-02a'].value.proficiencyExpPerBattleExp * u) / total);
  }
  applyLoot(p, run, loot);
  return loot;
}

export function merchantStock(run: RunState): MerchantStock {
  const L = dropLevel(run); // CP6 r2 decision 7; cp7-rc3 +lootLvAdd in the abyss
  return withRng(run, (rng) => ({
    equips: [0, 1, 2].map((i) => {
      const e = generateEquip(rng, L, { minQuality: i === 0 ? 'average' : 'fair' });
      return { e, price: Math.round(sellPrice(e) * RULES.merchantMarkup * (cp4On(run) ? 1 + (sumMods(run.buffs!).r.priceMult ?? 0) : 1)) };
    }),
   ...(RULES.cp8 ? { hpLeft: merchantHp(run) } : {}),
  }));
}

export function rest(p: Player, run: RunState, choice: 'heal' | 'upgrade', equipSlot?: string): string {
  const d = runDerived(p, run);
  if (choice === 'heal') {
    if (run.cp5) run.pdot = undefined;
    run.hp = Math.min(d.hp, run.hp + Math.round(d.hp * RULES.restHeal * (RULES.cp8 ? r12m(curveSchool12g(p), 'rest') : 1)));
    run.mp = Math.min(d.mp, run.mp + Math.round(d.mp * RULES.restHeal));
    run.sp = Math.min(d.sp, run.sp + Math.round(d.sp * RULES.restHeal));
    return `回復 ${Math.round(RULES.restHeal * 100)}% HP／MP／SP`;
  }
  const e = p.equipped[equipSlot as keyof Player['equipped']];
  if (!e) return '沒有裝備可強化';
  e.iw++;
  return `${e.base} 強化至 +${e.iw}`;
}

export function shrine(p: Player, run: RunState, id: Shrine['id']): string {
  const d = runDerived(p, run);
  if (id === 'might') { run.bonus.dmg += 0.15; return '傷害 +15%'; }
  if (id === 'vigor') { run.bonus.hp += 0.2; run.hp = runDerived(p, run).hp; return '最大 HP +20%，HP 全滿'; }
  run.hp = Math.max(1, Math.round(run.hp - d.hp * 0.3));
  const e = withRng(run, (rng) => generateEquip(rng, RULES.cp7 ? dropLevel(run) : floorLevel(run.floor), { minQuality: 'superior' }));
  run.bag.push(e);
  return `獲得 ${e.quality} 裝備`;
}

export function advance(run: RunState, option: number): void {
  run.path.push(option);
  run.current = null;
  run.merchant = null;
  run.buffStock = undefined; // stale stock must not leak to the next node
  if (run.abyss) { const d = depthOf(run) + 1; withRng(run, (r) => run.tower.floors.push(abyssFloor(r, d, run.floor + 1))); run.floor++; return; }
  if (run.floor >= run.tower.floors.length) run.done = 'clear';
  else run.floor++;
}

export interface Settlement {
  outcome: 'clear' | 'dead' | 'retreat';
  /** cp8-rc9 P1-10: floors / depths cleared this trip. */
  passed?: number;
  exp: number; credits: number; kept: Equip[]; lost: number; lostItems: Equip[]; lostPotions: Partial<Record<PotionId, number>>; levelBefore: number; levelAfter: number;
  /** CP8 P2: what came back (戰力 at start → now, auto-worn drops, attribute points now affordable). */
  cp8?: { pw0: number; pw1: number; worn: string[]; attrPts: number };
  floor: number;
  /** CP3: carry-back multiplier applied and systems opened by this return. */
  mult: number; unlocks: string[];
  /** CP6 (abyss runs only): `floor` is then the abyss depth reached. */
  abyss?: boolean;
}

/** Apply the run result to the persistent character (design §8 death rules). */
export function settle(p: Player, run: RunState): Settlement {
  const outcome = run.done ?? 'retreat';
  const dead = outcome === 'dead';
  const before = level(p);
  const g = prog(p);
  const mult = run.abyss ? abyssCarryAt(run) : carryMult(run.trip ?? g.trips + 1);
  const exp = Math.round(run.exp * (dead ? RULES.death.exp : 1) * mult);
  const credits = Math.round(run.credits * (dead ? RULES.death.credits : 1) * mult);
  if (RULES.cp8) p.lastWorn = (run.worn ?? []).filter((id) => Object.values(p.equipped).some((e) => e?.id === id)); // cp8-rc3 item 2
  let kept = run.bag;
  let lostPotions: Partial<Record<PotionId, number>> = {};
  if (dead) {
    kept = [...run.bag].sort((a, b) => score(b) - score(a)).slice(0, RULES.death.keepBestItems);
    if (RULES.death.loseConsumables) { lostPotions = { ...p.potions }; p.potions = { health: 0, mana: 0, spirit: 0 }; }
  }
  p.exp = Math.round(p.exp + exp);
  p.credits += credits;
  for (const [k, v] of Object.entries(run.profExp)) p.profExp[k as Prof] += Math.round(v! * (dead ? RULES.death.exp : 1) * mult);
  p.inventory.push(...kept);
  if (!run.abyss) g.trips++;
  const unlocks: string[] = [];
  if (RULES.cp6Abyss && run.cp5 && !run.abyss && outcome === 'clear' && !abyssOpen(p)) { (g as { abyssOpen?: boolean }).abyssOpen = true; unlocks.push('深淵塔開放：城鎮可以進入無限層的深淵塔'); }
  if (g.trips >= 1) { const m = unlock(p, 'alloc'); if (m) unlocks.push(m); }
  if (g.trips >= 2) { const m = unlock(p, 'shop'); if (m) unlocks.push(m); }
  if (outcome === 'clear' || run.f10) { const m = unlock(p, 'iw'); if (m) unlocks.push(m + '（第一次免費）'); }
  return { outcome, exp, credits, mult, unlocks, kept, lost: run.bag.length - kept.length, lostItems: run.bag.filter((e) => !kept.includes(e)), lostPotions, levelBefore: before, levelAfter: level(p), floor: run.abyss ? depthOf(run) : run.floor, passed: run.abyss ? abyssCleared(run) : outcome === 'clear' ? run.floor : run.floor - 1, ...(run.abyss ? { abyss: true } : {}),
    ...(RULES.cp8 ? { cp8: { pw0: Math.round(run.pw0 ?? 0), pw1: Math.round(powerScore(derive(p))), worn: [...(run.worn ?? [])], attrPts: cp8AttrPts(p) } } : {}) };
}

/** CP8 P2: attribute points the 「自動分配」 logic could buy now (same greedy rule as the sim's autoAllocate). */
export function cp8AttrPts(p: Player): number {
  const t: Player = JSON.parse(JSON.stringify(p)); let n = 0;
  for (let g = 0; g < 2000; g++) { const a = (['str', 'dex', 'end', 'agi', 'int', 'wis'] as const).map((k) => [k, attrCost(t.attrs[k] + 1) - attrCost(t.attrs[k])] as const).sort((x, y) => x[1] - y[1])[0]!; if (allocate(t, a[0]) === 0) break; n++; }
  return n;
}
export function score(e: Equip): number {
  return QUALITIES.indexOf(e.quality) * 1000 + e.roll + e.level * 5 + e.iw * 200;
}

export { powerScore, profValue };

/** rc16 item 3（自訂，非原版）: drink a health potion on the map, no cooldown. parsed_wiki only describes Restoratives as Battle Items,
 *  so out-of-battle use is our own rule; the heal amount is the same as in battle. Returns HP gained (0 = nothing done). */
export const MAP_LOW_HP = 0.5; // 暫定: map warning below this HP fraction
export function mapPotion(p: Player, run: RunState): number {
  const d = runDerived(p, run);
  if (p.potions.health <= 0 || run.hp >= d.hp) return 0;
  const before = run.hp; p.potions.health--;
  run.hp = Math.min(d.hp, run.hp + Math.round(d.hp * C['F-002-items'].value.healthPotion.fraction));
  return run.hp - before;
}

/** rc10 spec item 2（自訂，非原版，全部數值無出處）: the route-map recommendation (UI ★建議 + the SIM_ROUTE=hint sim).
 *  QA rc9: merchants entered 6–11 of 11–18 offers (the floor before a boss went to rest) and chests opened 1–2 of 10–14, then every
 *  death was 「藥水用完 → 防禦剩 1 HP → 死」. potLow = health potions below 3（自訂：約一場首領戰的用量，推測）. */
export const ROUTE9 = { potLow: 3, restBelow: 0.6, preBossRestBelow: 0.9, retreatBelow: 0.25, retreatPots: 1 };
/** rc11 item 7（自訂）: abyss d%5==1/3 floors offer only battle/elite (abyssFloor), so QA oc-4 at F31 with HP 80/792 and 0 potions had no safe
 *  node and ★ fell on 戰鬥. Below retreatBelow HP with no health potion and only fights on offer, the advice becomes 撤退回城 (keeps 100%). */
export function nextIsBoss9(run: RunState): boolean {
  const nx = run.tower.floors[run.floor];
  if (nx) return nx.options.includes('boss');
  return !!run.abyss && (depthOf(run) + 1) % 5 === 0;
}
/** rc11 item 5（自訂，非原版，估算無出處）: health potions the next boss fight is expected to need. Method: QA rc9/rc10 boss fights drank
 *  about 2–4 potions up to F20 and 4–19 from F30 on (median rising with depth), so need = 3 up to depth 20, +1 per 5 depths after, capped at 8
 *  (= the merchant's useful top-up in one visit, 推測). Depth = the next boss depth (multiple of 5) in the abyss, else the floor number. */
export const POTNEED9 = { base: 3, from: 20, per5: 1, cap: 8 };
export function potNeed9(run: RunState): number {
  const d = (run.abyss ? depthOf(run) : run.floor) + 1, boss = Math.ceil(d / 5) * 5;
  return Math.min(POTNEED9.cap, POTNEED9.base + Math.max(0, Math.floor((boss - POTNEED9.from) / 5)) * POTNEED9.per5);
}
/** rc12d+ item 2（自訂）: the low-HP map hint names only nodes this floor actually has (QA oc1 F37: 「優先走休息節點」 with no rest node). */
/** rc12j item 3（自訂）: one decision source — when the ★ route advice (routeAdvice9) is given, the red text follows it
 *  (QA ar3 F49: 「優先走休息節點」 shown while ★ = 撤退回城). Without `ra` the old per-node wording is kept. */
export function lowHpMapText9(opts: readonly NodeType[], pots: number, canBuy: boolean, ra?: { i: number; retreat?: true } | null): { head: string; noPot: string } {
  if (ra?.retreat) return { head: '建議撤退回城（保留 100%）', noPot: pots > 0 ? '' : '沒有生命藥水了：建議撤退回城（保留 100%）' };
  const star = ra ? opts[ra.i] : undefined;
  if (star && pots <= 0) {
    const t = star === 'rest' ? '優先走休息節點' : star === 'merchant' ? '先去商人補藥' : star === 'chest' ? '寶箱有機會開出藥水' : `建議走【${NODE_ZH[star]}】`;
    return { head: `進戰鬥前先喝藥${star === 'rest' ? '或走休息節點' : ''}`, noPot: `沒有生命藥水了：${t}` };
  }
  const rest = opts.includes('rest'), merch = opts.includes('merchant'), chest = opts.includes('chest');
  const head = `進戰鬥前先喝藥${rest ? '或走休息節點' : ''}`;
  const noPot = pots > 0 ? '' : rest ? '沒有生命藥水了：優先走休息節點' : merch && canBuy ? '沒有生命藥水了：本層沒有休息節點，先去商人補藥' : merch ? '沒有生命藥水了：本層沒有休息節點，金幣也不夠買藥，考慮撤退回城' : chest ? '沒有生命藥水了：本層沒有休息節點，寶箱有機會開出藥水，或撤退回城' : '沒有生命藥水了：本層沒有休息節點也沒有商人，考慮撤退回城';
  return { head, noPot };
}
export function routeAdvice9(p: Player, run: RunState): { i: number; why: string; retreat?: true } | null {
  const opts = run.tower.floors[run.floor - 1]?.options ?? [];
  if (opts.length < 2) return null;
  const frac = run.hp / Math.max(1, runDerived(p, run).hp), pots = p.potions.health ?? 0, need = ROUTE9.potLow > 0 ? potNeed9(run) : 0, low = pots < need; // rc11 item 5: was a fixed potLow 3
  const pre = nextIsBoss9(run), buy = p.credits >= RULES.potionPrice.health;
  const sc = (t: NodeType): [number, string] => {
    switch (t) {
      case 'merchant': return buy && low ? [pre ? 100 : 70, `生命藥水 ${pots} 瓶 < 下一隻首領預估 ${need} 瓶${pre ? '（下一層是首領）' : ''}：先去商人補藥（${RULES.potionPrice.health}C／瓶）`] : buy ? [35, '可補藥水'] : [10, '金幣不足'];
      case 'rest': return frac < ROUTE9.restBelow ? [80, `HP ${Math.round(frac * 100)}%：先休息回血`] : pre && frac < ROUTE9.preBossRestBelow ? [50, `下一層是首領，HP ${Math.round(frac * 100)}%：休息補滿`] : [15, 'HP 充足'];
      case 'chest': return [low ? 60 : 45, low ? `藥水只剩 ${pots} 瓶：寶箱有機會開出藥水` : '寶箱：裝備／金幣／藥水，沒有戰鬥風險'];
      case 'battle': return [frac >= ROUTE9.restBelow ? 30 : 5, '一般戰鬥'];
      case 'elite': return [frac > 0.8 && !low ? 40 : 0, '精英：HP 與藥水都充足'];
      case 'shrine': return [30, '神龕'];
      default: return [1000, ''];
    }
  };
  // rc12d+ item 3（製作人，自訂，非原版）: retreat ★ when health potions ≤ ROUTE9.retreatPots and HP < retreatBelow, whatever nodes are offered (was: 0 potions + only fights).
  if (frac < ROUTE9.retreatBelow && pots <= ROUTE9.retreatPots)
    return { i: -1, retreat: true, why: `HP ${Math.round(frac * 100)}%、生命藥水 ${pots} 瓶（≤ ${ROUTE9.retreatPots}）：建議撤退回城（保留 100%）` };
  let best = 0, bs = -1, why = '';
  opts.forEach((t, i) => { const [s, w] = sc(t); if (s > bs) { bs = s; best = i; why = w; } });
  return { i: best, why };
}

/** rc12 smooth（自訂）: running max of the upper hull of c(d) over boss floors 20,25,…,max(100,ab+20); ≥ c(ab) by construction. */
export function smoothEnv12(c: (d: number) => number, ab: number): number {
  const top = Math.max(100, Math.ceil((ab + 20) / 5) * 5), P: [number, number][] = []; for (let d = 20; d <= top; d += 5) P.push([d, c(d)]);
  const H: [number, number][] = []; for (const p of P) { while (H.length >= 2) { const [a, b] = [H[H.length - 2]!, H[H.length - 1]!]; if ((b[1] - a[1]) * (p[0] - a[0]) <= (p[1] - a[1]) * (b[0] - a[0])) H.pop(); else break; } H.push(p); }
  const at = (d: number) => { for (let i = 1; i < H.length; i++) if (d <= H[i]![0]) { const [a, b] = [H[i - 1]!, H[i]!]; return a[1] + ((b[1] - a[1]) * (d - a[0])) / (b[0] - a[0]); } return H[H.length - 1]![1]; };
  let mx = 0; for (let d = 20; d <= ab; d += 5) mx = Math.max(mx, at(d)); mx = Math.max(mx, at(ab)); return Math.max(mx, c(ab));
}
