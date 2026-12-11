import type { DmgType } from './player'; // cp9 rc2 (a)（自訂）
import { RULES } from './run';
import { CP8, CP9, RC12, RC22, RUN12AB, RUN12AC, RUN12AD, RUN12Z } from './cp8';
/** cp9 (b)（自訂）: damage the player already took in the current act() (reflect / antimagic / burn / bleed) and its boss-fight budget. */
export const ACT9 = { taken: 0, tele: false, hp0: 0 };
const boss9 = (s: BattleState): boolean => RULES.cp8 && CP9.on && (CP9.allCap || s.monsters.some((m) => m.rank === 'boss')); // cp9 rc3 (2)（自訂，暫定）: the 50% telegraphed / 30% plain per-turn cap covers every fight, not only bosses
const def9 = (s: BattleState, x: number): number => (CP9.defCap > 0 && s.defendTurns > 0 ? Math.min(x, Math.ceil(CP9.defCap * s.d.hp) - 1, save9(s, ACT9.hp0) /* 防禦保命: a defending act at HP ≥ 2 leaves ≥ 1 HP; at 1 HP it holds once per fight (stand9), so it cannot stall */) : x); // cp9-rc7 item 4（自訂，暫定）: a defending turn takes < defCap × max HP
/** cp9-rc8（自訂，暫定）: 防禦保命 cap for a defending act that starts at hp. save9 off → no cap; saveOnce → at most once per fight regardless of HP (used9). */
const save9 = (s: BattleState, hp: number): number => !CP9.save9 ? Infinity : CP9.saveOnce ? (s.used9 ? Infinity : hp >= 2 ? hp - 1 : 0) : hp >= 2 ? hp - 1 : s.stand9 ? Infinity : 0;
/** cp9-rc8 (c)1（自訂，製作人定案）: boss stun immunity after a stun. Shared by sim and UI (stage.ts / log text 「暈眩抵抗中」). */
export const stunImmOn9 = (m: Monster): boolean => RULES.cp8 && CP9.on && CP9.stunImm > 0 && m.rank === 'boss';
export const stunResisting9 = (m: Monster): boolean => stunImmOn9(m) && ((m as CM).stunImm9 ?? 0) > 0;
/** cp9-rc9 item 6（自訂，QA oc1 F65）: persistent stun / stun-resist tag under a monster's HP bar (the log line alone vanished after T2). */
export const stunTag9 = (m: Monster): string => m.hp <= 0 ? '' : m.status.stun > 0 ? `暈眩 ${m.status.stun}${stunImmOn9(m) ? `（之後抵抗 ${CP9.stunImm}）` : ''}` /* cp9-rc9 step 3（自訂）: upcoming resist shown while stunned */ : stunResisting9(m) ? `暈眩抵抗中（剩 ${(m as CM).stunImm9} 回合）` : ''; // rc10 QA（自訂）
const stunResist9 = (m: Monster, ev: BEvent[], to: number): boolean => { if (!stunResisting9(m)) return false; ev.push({ t: 'status', to, text: '暈眩抵抗中' }); return true; };
/** rc12h（自訂）: a deep-curve boss may raise the un-telegraphed per-turn cap (≤ bossAtk 0.4). */
export const plain12h = (s: BattleState): number => Math.max(CP9.bossPlain, ...s.monsters.map((m) => (m.hp > 0 && (m as { plain12h?: number }).plain12h) || 0));
/** rc12h（自訂）: extra health-potion cooldown from a live deep-curve boss. */
/** rc12k round 2 製作人決定（自訂）: health-potion cooldown never exceeds this many turns (any school / floor / mods). */
export const POT_CD_MAX12K = 8;
/** rc12m item 4（自訂）: health-potion cooldown floor under cp8 — 迅捷調和 (−1) used to push the 1-turn cd to 0, so after the drink
 *  turn the Z button showed no cooldown (QA rc12l bl3 F70+). SIM_POTFLOOR=0 restores the rc12l behaviour for calibration. */
export const POT_FLOOR12M = Number(typeof process !== 'undefined' ? process.env?.SIM_POTFLOOR ?? 1 : 1);
export const potCd12h = (s: BattleState): number => Math.max(0, ...s.monsters.map((m) => (m.hp > 0 && (m as { potCd12h?: number }).potCd12h) || 0));
export const budget9 = (s: BattleState, tele: boolean): number => (boss9(s) ? Math.max(0, def9(s, tele ? Math.floor(CP9.bossBurst * (s.bwCap12i ?? 1) * s.d.hp) : Math.ceil(plain12h(s) * (s.bwCap12i ?? 1) * s.d.hp) - 1 /* cp9-rc5 (2)（自訂）: an unannounced turn stays strictly below bossPlain */) - ACT9.taken) : Infinity);
import type { BMods, Combos } from './buffs';
import { ABL9 } from './buffs'; // cp9-rc7 ablation diag（自訂）
import { CONSTANTS as C } from './data/constants';
import { maxHit, meanHit, resolveHit, ROLL_MIN, type Avoid } from './damage';
import type { Monster } from './monsters';
import { CP5, CP5_STAT, SIG_TEXT, thornsTurnsOf, type BossSig, type Cp5Mon, type PDot, emptyDot } from './cp5';
import type { Derived, Element, Prof } from './player';
import type { Rng } from './rng';
import { baseMp } from './formulas'; // rc12e: Ether Tap restores 2% of Base_MP

export type SkillId = 'shieldBash' | 'vitalStrike' | 'mercifulBlow' | 'greatCleave' | 'concussiveStrike' | 'rendingBlow' | 'shatterStrike';
export type SpellId = 'fiery' | 'freeze' | 'shock' | 'gale' | 'smite' | 'corruption';
export type PotionId = 'health' | 'mana' | 'spirit';

export interface SpellDef { id: SpellId; zh: string; element: Element; baseCost: number; mod: number; targets: number; school: Prof; statusChance: number }
export const SPELLS: Record<SpellId, SpellDef> = {
  fiery: { id: 'fiery', zh: '烈焰爆破', element: 'fire', baseCost: 6, mod: 4, targets: 3, school: 'elemental', statusChance: 0.25 },
  freeze: { id: 'freeze', zh: '冰封', element: 'cold', baseCost: 6, mod: 4, targets: 3, school: 'elemental', statusChance: 0.25 },
  shock: { id: 'shock', zh: '雷擊', element: 'elec', baseCost: 6, mod: 4, targets: 3, school: 'elemental', statusChance: 0.25 },
  gale: { id: 'gale', zh: '狂風', element: 'wind', baseCost: 6, mod: 4, targets: 3, school: 'elemental', statusChance: 0.25 },
  smite: { id: 'smite', zh: '聖擊', element: 'holy', baseCost: 14, mod: 4.5, targets: 1, school: 'divine', statusChance: 0 },
  corruption: { id: 'corruption', zh: '腐化', element: 'dark', baseCost: 14, mod: 4.5, targets: 1, school: 'forbidden', statusChance: 0 },
};
const SK = C['F-002-4.2-skills'].value;
export const SKILLS: Record<SkillId, { id: SkillId; zh: string; oc: number; cd: number; desc: string }> = {
  shieldBash: { id: 'shieldBash', zh: '盾擊', oc: SK.shieldBash.ocCost, cd: SK.shieldBash.cooldown, desc: `x${SK.shieldBash.multiplier} 打擊並暈眩 ${SK.shieldBash.stunTicks} 回合` },
  vitalStrike: { id: 'vitalStrike', zh: '要害打擊', oc: SK.vitalStrike.ocCost, cd: SK.vitalStrike.cooldown, desc: `x${SK.vitalStrike.multiplier}（對暈眩 x${SK.vitalStrike.multiplierVsStunned}）並流血` },
  mercifulBlow: { id: 'mercifulBlow', zh: '慈悲一擊', oc: SK.mercifulBlow.ocCost, cd: SK.mercifulBlow.cooldown, desc: `x${SK.mercifulBlow.multiplier}；目標流血且 HP<${SK.mercifulBlow.executeBelowHpFraction * 100}% 時直接擊殺` },
  greatCleave: { id: 'greatCleave', zh: '巨力劈砍', oc: SK.greatCleave.ocCost, cd: SK.greatCleave.cooldown, desc: `x${SK.greatCleave.multiplier} 必定暴擊（可觸發骨牌）` },
  rendingBlow: { id: 'rendingBlow', zh: '撕裂擊', oc: SK.rendingBlow.ocCost, cd: SK.rendingBlow.cooldown, desc: `x${SK.rendingBlow.multiplier} 最多 ${SK.rendingBlow.targets} 目標，無視物理減傷，命中後破甲 ${SK.rendingBlow.paStacks} 層` },
  shatterStrike: { id: 'shatterStrike', zh: '粉碎擊', oc: SK.shatterStrike.ocCost, cd: SK.shatterStrike.cooldown, desc: `x${SK.shatterStrike.multiplier} 最多 ${SK.shatterStrike.targets} 目標，破甲目標暈眩 ${SK.shatterStrike.stunTicks} 回合` },
  concussiveStrike: { id: 'concussiveStrike', zh: '震盪打擊', oc: SK.concussiveStrike.ocCost, cd: SK.concussiveStrike.cooldown, desc: `x${SK.concussiveStrike.multiplier} 魔法傷害並暈眩 ${SK.concussiveStrike.stunTicks} 回合` },
};
/** cp8-rc12 (sourced, Skills.md:55-79): each fighting style has its own skill set. rc11 gave every style the One-Handed set, so a
 *  2H fighter spent 25-100 OC on Shield Bash / Vital Strike (x4, no Domino) instead of Great Cleave (x10, always crits), and a staff
 *  caster traded its fiery quick-cast for a physical x4 staff hit. Unarmed has no style row in the source: keeps the 1H set (暫定).
 *  rc13: 2H T2/T3 Rending Blow / Shatter Strike built (Skills.md:73-75, 109-111); profRequired not enforced yet (CP9). */
export const KITS: Record<Derived['style'], SkillId[]> = {
  oneHand: ['shieldBash', 'vitalStrike', 'mercifulBlow'], unarmed: ['shieldBash', 'vitalStrike', 'mercifulBlow'],
  twoHand: ['greatCleave', 'rendingBlow', 'shatterStrike'], staff: ['concussiveStrike'],
};
export const skillKit = (s: BattleState): SkillId[] => KITS[s.d.style] ?? KITS.oneHand;
const OC = C['F-002-overcharge'].value;
const SS = C['F-002-spirit-stance'].value;
export const DEF = C['002-07'].value;
const FOC = C['F-002-4.2-focus'].value;
const ITEMS = C['F-002-items'].value;
const ITEM_CD = C['F-002-4.1A-item-cooldown'].value.turns;
/** 暫定 (round 6). */
export const HEALTH_POTION_CD = C['P-health-potion-cd'].value.turns;
/** Spirit Stance entry OC: sourced 50 (F-002-spirit-stance, Spirit_Stance.md:25). CP3: back to the original. */
export const SPIRIT_MIN_OC = SS.minOcToEnter;
const MCRIT = C['F-002-5.1B-monster-crit'].value;
const BLEED = C['F-002-5.2-bleed'].value;
const VSB = C['P-vital-strike-bleed'].value;
/** Boss telegraph (暫定): charge every 4th boss turn, release next turn at x2 damage (round 5: was x3). */
export const BOSS_CHARGE_EVERY = 4;
export const BOSS_CHARGE_MULT = 2;
/** CP3-fix 8 (暫定, gameplay layer): a boss with phases left rises at this fraction of max HP, enraged (charges every BOSS_ENRAGED_EVERY turns). */
export const BOSS_PHASE_HP = 0.3;
export const BOSS_ENRAGED_EVERY = 3;
/** rc11: revive clears stun/bleed (CP3-fix 8 code; not in any design doc — wording only, behaviour unchanged pending producer). */
export const BOSS_PHASE_TEXT = '復活！第二階段・狂暴（復活清除異常狀態與蓄力，2 回合後重新蓄力）'; // cp9-rc7 item 3（自訂）
function phaseShift(s: BattleState, ev: BEvent[]): void {
  s.monsters.forEach((m, i) => {
    if (m.hp > 0 || !m.phases) return;
    m.phases--;
    m.enraged = true;
    m.hp = Math.round(m.maxHp * BOSS_PHASE_HP);
    m.status = { stun: 0, bleed: 0, bleedTurns: 0 };
    // cp9-rc6 item 1（自訂，暫定，非原版）: the revive (new phase) also clears any wind-up — the boss must charge again, so ⚠ shows first.
    if (RULES.cp8) { const c = m as CM; c.charge = 0; c.heavyNext = false; c.pulseNext = false; c.drainNext = false; if (CP9.on) c.windCd = CP9.windRev ? CP9.windCd : 0; } // cp9-rc7 item 3（自訂）: no new wind-up for windCd boss turns after the revive
    for (let k = ev.length - 1; k >= 0; k--) { const e = ev[k]!; if (e.t === 'death' && e.to === i) ev.splice(k, 1); }
    ev.push({ t: 'status', to: i, text: BOSS_PHASE_TEXT, phase: true });
  });
  if (s.cp5) cp5Split(s, ev);
}
type CM = Monster & Cp5Mon & { arcStun9?: boolean; int9?: boolean };
/** CP5 分裂: a dead split elite becomes 2 normals (monster cap CP5.maxMonsters alive). */
function cp5Split(s: BattleState, ev: BEvent[]): void {
  s.monsters.forEach((m0) => {
    const m = m0 as CM;
    if (m.hp > 0 || !m.splitInto || m.splitDone) return;
    m.splitDone = true;
    for (const c of m.splitInto) if (alive(s).length < (RULES.cp8 && RC22.normalCap > 0 && !s.monsters.some((x) => x.rank === 'boss') ? Math.min(RC22.normalCap, CP5.maxMonsters) : CP5.maxMonsters)) /* rc22 normalCap（自訂） */ { s.monsters.push(c); ev.push({ t: 'status', to: s.monsters.length - 1, text: `分裂！${c.name} 出現` }); }
  });
}
/** CP5 鐵壁: damage halved on the elite's first turns. Returns mit unchanged otherwise. */
const PA = C['F-penetrated-armor'].value, PA_TURNS = C['P-penetrated-armor-turns'].value.turns;
/** rc13: Penetrated Armor (Equipment_Procs.md) multiplies the monster's physical mitigation by 1 − 25% × stacks. */
const paMit = (m: Monster, mit: number) => ((m.status.pa ?? 0) > 0 && (m.status.paTurns ?? 0) > 0 ? mit * (1 - PA.perStack * Math.min(PA.maxStacks, m.status.pa!)) : mit);
const ironMit = (m: Monster, mit0: number) => { const mit = paMit(m, mit0); return (m as CM).ironTurns ? 1 - (1 - mit) * CP5.ironMit : mit; };
/** rc13: the up-to-N target order shared by spells and the 2H area skills (target first, then neighbours). */
const areaOrder = (s: BattleState, t0: number, n: number) => [t0, ...[t0 - 1, t0 + 1, t0 - 2, t0 + 2, t0 - 3, t0 + 3, t0 - 4, t0 + 4].filter((i) => s.monsters[i] && s.monsters[i]!.hp > 0)].slice(0, n);
/** CP5 反傷 (守門者 stance / 尖刺 affix): reflect a share of physical damage through player physMit, spec and defend. */
function reflect(s: BattleState, ti: number, dmg: number, ev: BEvent[]): void {
  const m = s.monsters[ti] as CM;
  const frac = (m.thornTurns ? CP5.thornsFrac : 0) + (m.affixes?.includes('spikes') ? CP5.spikesFrac : 0);
  if (!frac || dmg <= 0) return;
  const out = Math.min(Math.round(s.d.hp * CP5.reflectCapHp), Math.round(dmg * frac * (1 - s.d.physMit) * (1 - s.d.specMit[m.attackType]) * (s.defendTurns > 0 ? 1 - DEF.mitigation : 1)));
  const out9 = Math.min(out, budget9(s, false)); if (out9 <= 0) return; // cp9 (b)（自訂）
  s.hp = Math.max(0, s.hp - out9); ACT9.taken += out9; CP5_STAT.reflect += out9; CP5_STAT.reflectN++;
  ev.push({ t: 'hit', from: ti, to: 'player', dmg: out9, crits: 0, avoided: null, label: `反傷 -${out9}` });
}
/** CP5 反魔 (暫定): reflect a share of spell damage (through player defend only). */
function antimagic(s: BattleState, ti: number, dmg: number, ev: BEvent[]): void {
  if (!(s.monsters[ti] as CM).affixes?.includes('antimagic') || dmg <= 0) return;
  const out = Math.round(dmg * CP5.antimagicFrac * (s.defendTurns > 0 ? 1 - DEF.mitigation : 1));
  const out9 = Math.min(out, budget9(s, false)); if (out9 <= 0) return; // cp9 (b)（自訂）
  s.hp = Math.max(0, s.hp - out9); ACT9.taken += out9; CP5_STAT.reflect += out9; CP5_STAT.reflectN++;
  ev.push({ t: 'hit', from: ti, to: 'player', dmg: out9, crits: 0, avoided: null, label: `反魔 -${out9}` });
}
/** Clear player bleed / burn (health potion, defend). */
function cleanse(s: BattleState, ev: BEvent[], by: string): void {
  const p = s.cp5?.pdot;
  if (!p || (!p.burnTurns && !p.bleedTurns)) return;
  s.cp5!.pdot = emptyDot();
  ev.push({ t: 'status', to: 'player', text: `${by}：解除流血／燃燒` });
}

export type Action =
  | { kind: 'attack'; target: number }
  | { kind: 'skill'; id: SkillId; target: number }
  | { kind: 'spell'; id: SpellId; target: number }
  | { kind: 'item'; id: PotionId }
  | { kind: 'defend' }
  | { kind: 'focus' }
  | { kind: 'spirit' };

export type BEvent =
  | { t: 'hit'; from: 'player' | number; to: 'player' | number; dmg: number; crits: number; avoided: Avoid; element?: string; label?: string; weak?: boolean; resisted?: number; rtype?: string; spirit?: boolean }
  | { t: 'heal'; res: 'hp' | 'mp' | 'sp'; amount: number; label: string }
  | { t: 'status'; to: 'player' | number; text: string; phase?: boolean }
  | { t: 'death'; to: number }
  | { t: 'charge'; from: number; drain?: boolean }
  | { t: 'sig'; from: number; sig: BossSig; text: string }
  | { t: 'pdot'; kind: 'burn' | 'bleed'; dmg: number }
  | { t: 'spirit'; on: boolean }
  | { t: 'msg'; text: string };

/** CP4 run-buff battle mods (docs/cp4-run-buffs.md). Undefined = CP3 behavior, byte for byte. Values 暫定. */
export interface BattleMods extends BMods {
  combo: Combos;
  /** CP5 rc2: bulwark (磐石) buffs held this run. */
  bulwarkN?: number;
  /** combo state */
  freeSkill?: boolean; lastElem?: string; counterReady?: boolean;
  /** stats for the sim */
  comboFires?: number;
}
export interface BattleState {
  mods?: BattleMods;
  d: Derived;
  hp: number; mp: number; sp: number; oc: number;
  /** rc12i（自訂）: bulwark physical damage multiplier vs bosses. */ bwOut12i?: number; /** rc12i（自訂） */ bwCap12i?: number;
  monsters: Monster[];
  turn: number;
  spirit: boolean;
  /** cp9 rc2 (3)（自訂，暫定）: skill OC cost multiplier (blade). */
  ocCost9?: number;
  /** CP3-fix 10: set once Spirit Stance was entered in this battle (sim usage rate). */
  spiritUsed?: boolean;
  /** CP3: systems not yet unlocked (early-unlock layer). */
  locked?: { skill: boolean; spell: boolean; spirit: boolean };
  defendTurns: number;
  /** rc12ab 1（自訂）: 每場共用蓄力鎖剩餘回合（非首領蓄力一擊命中後設 1）. */ chgLock12ab?: number;
  /** rc12ab（自訂）: consecutive enemy phases with ≥1 charged hit taken (dmg > 0), and its max this fight. */ chgRun12ab?: number; chgRunMax12ab?: number;
  /** cp9-rc7 item 4（自訂）: the once-per-fight 1-HP 防禦保命 was used. */ stand9?: boolean;
  /** cp9-rc8（自訂）: the once-per-fight 防禦保命 (CP9.saveOnce) was used. */ used9?: boolean;
  focusTurn: boolean;
  cooldowns: Record<SkillId, number>;
  itemCd: Record<PotionId, number>;
  potions: Record<PotionId, number>;
  /** Natural regen applied at the end of the last player turn (HP has no battle regen source, so it is always 0). */
  regen: { hp: number; mp: number; sp: number };
  over: 'win' | 'lose' | null;
  /** Usage counters for proficiency gain. */
  used: Partial<Record<Prof, number>>;
  bossTurns: number;
  /** CP5 (flag only): player bleed / burn. Undefined = CP4 behavior. */
  cp5?: { pdot: PDot };
  /** CP5 rc2: consecutive defend count (heal decay). */
  defStreak?: number;
  /** rc7 (c): 1H Overwhelming Strikes — turns left and Counter-Parry stacks. */
  ow?: { turns: number; stacks: number };
  /** rc12e: staff Coalesced Mana ticks left per monster index (Fighting_Styles.md:151-159). */
  cm9?: Record<number, number>;
  /** rc12e: staff Ether Tap buff on the player (Fighting_Styles.md:161-172). */
  et9?: { turns: number; stacks: number };
}

export function startBattle(d: Derived, vitals: { hp: number; mp: number; sp: number; oc?: number }, monsters: Monster[], potions: Record<PotionId, number>): BattleState {
  return {
    d, hp: vitals.hp, mp: vitals.mp, sp: vitals.sp, oc: vitals.oc ?? C['P-oc-start'].value.initial, // cp9 rc2 (a)（自訂）: OC may carry between fights of one trip
    monsters, turn: 0, spirit: false, defendTurns: 0, focusTurn: false,
    cooldowns: { shieldBash: 0, vitalStrike: 0, mercifulBlow: 0, greatCleave: 0, concussiveStrike: 0, rendingBlow: 0, shatterStrike: 0 },
    itemCd: { health: 0, mana: 0, spirit: 0 }, potions: { ...potions }, over: null, used: {}, bossTurns: 0, regen: { hp: 0, mp: 0, sp: 0 },
  };
}

export const alive = (s: BattleState) => s.monsters.filter((m) => m.hp > 0);
export const ocCap = (s: BattleState) => (s.mods ? OC.cap + (s.mods.ocCap ?? 0) : OC.cap);
/** OC cost of a skill after CP4 mods (O8, oc combo). */
export function skillOc(s: BattleState, id: SkillId): number {
  const M = s.mods; const k9 = s.ocCost9 ?? 1; // cp9 rc2 (3)（自訂，暫定）
  if (!M) return Math.round(SKILLS[id].oc * k9);
  if (M.freeSkill) return 0;
  return Math.round(SKILLS[id].oc * k9 * (1 + (M.skillOcPct ?? 0)));
}
const skillCd = (s: BattleState, id: SkillId) => (s.mods ? Math.max(0, SKILLS[id].cd + (s.mods.skillCd?.[id] ?? 0)) : SKILLS[id].cd);
const spPerTurn = (s: BattleState) => (s.mods?.ssSpPct ? Math.max(1, Math.round(SS.spPerTurn * (1 + s.mods.ssSpPct))) : SS.spPerTurn);
const fire = (s: BattleState) => { if (s.mods) s.mods.comboFires = (s.mods.comboFires ?? 0) + 1; };
/** rc12e: staff Coalesced Mana / Ether Tap. Every value is sourced; 自訂 choices are marked.
 *  cm*: Fighting_Styles.md:153-159 + findings/002:281 — chance = min(35%, 10 + (INT+WIS)*0.01 + Staff/20 %), 5 ticks,
 *       target's spell cost ×(1-0.5) (Spells.md:84,88 "coalesced 50%", stacks with Spirit Stance as a product).
 *  et*: Fighting_Styles.md:161-172 + findings/002:281 — 2% Base_MP per turn, stacks once (x2 = 4%), 4 ticks, removes the
 *       Coalesced Mana, always procs on an Arcane Blow killing blow. etChance: Fighting_Styles.md:165 "based on the staff
 *       used"; findings/003:114-118 gives staff Ether Tap "~36–40% / 4t" — 0.36 = lower end of that range (取值 自訂). */
export const STAFF9 = { on: true, cmBase: 10, cmAttrK: 0.01, cmProfDiv: 20, cmCap: 35, cmTicks: 5, cmDisc: 0.5, etChance: 0.36, etPct: 0.02, etMaxStacks: 2, etTicks: 4 };
export const coalesced9 = (s: BattleState, ti: number | undefined) => ti !== undefined && (s.cm9?.[ti] ?? 0) > 0 && (s.monsters[ti]?.hp ?? 0) > 0;
export function spellCost(s: BattleState, id: SpellId, target?: number): number {
  const sp = SPELLS[id];
  const x = s.mods?.combo.arcaneOc && s.spirit ? 0.9 : 1;
  const cm = coalesced9(s, target) ? 1 - STAFF9.cmDisc : 1; // rc12e: Spells.md:88 (1 - coalesced)
  return Math.max(1, Math.ceil(((s.d.level * sp.baseCost) / 100) * (1 + 0.005 * s.d.interference) * (1 - s.d.manaCons) * (s.spirit ? 0.75 : 1) * x * cm));
}
/** rc12e: Coalesced Mana proc roll on an enemy hit by a spell or Concussive Strike while wielding a staff. 自訂: one roll per
 *  enemy hit (the source says "on an enemy"); an avoided hit does not roll; a new proc resets the timer to 5. */
function cmProc9(s: BattleState, rng: Rng, ti: number, ev: BEvent[]): void {
  if (!STAFF9.on || s.d.style !== 'staff') return;
  const m = s.monsters[ti]; if (!m || m.hp <= 0) return;
  const a = s.d.attrs;
  if (!rng.chance(Math.min(STAFF9.cmCap, STAFF9.cmBase + STAFF9.cmAttrK * (a.int + a.wis) + s.d.wprof / STAFF9.cmProfDiv) / 100)) return;
  (s.cm9 ??= {})[ti] = STAFF9.cmTicks;
  ev.push({ t: 'status', to: ti, text: `你的法杖：魔力合流（Coalesced Mana）→ ${m.name} ${STAFF9.cmTicks} 回合（對牠施法 MP 消耗減半）` }); // rc12j: 「你的法杖：」 = player proc, not an enemy affix
}
/** rc12e: Ether Tap — Arcane Blow (the staff's normal attack) hit on a Coalesced target. 自訂: a re-proc while active refreshes 4 ticks. */
function etProc9(s: BattleState, rng: Rng, ti: number, dealt: number, ev: BEvent[]): void {
  if (!STAFF9.on || s.d.style !== 'staff' || dealt <= 0 || !s.cm9 || !((s.cm9[ti] ?? 0) > 0)) return;
  const kill = (s.monsters[ti]?.hp ?? 1) <= 0;
  if (!kill && !rng.chance(STAFF9.etChance)) return;
  s.cm9[ti] = 0;
  s.et9 = { turns: STAFF9.etTicks, stacks: Math.min(STAFF9.etMaxStacks, (s.et9?.turns ? s.et9.stacks : 0) + 1) };
  ev.push({ t: 'msg', text: `你的法杖：以太分流（Ether Tap）${s.et9.stacks > 1 ? ' x2' : ''}：之後 ${STAFF9.etTicks} 回合每回合回復 ${s.et9.stacks * STAFF9.etPct * 100}% 基礎 MP` });
}

/** CP8 rc3 (暫定): what 「A·攻擊」 does — the staff quick spell (CP8.staffQuickSpell) when usable, else a normal attack. */
// cp8-rc5 (playtest bug: bulwark in 靈動架勢 cast 烈焰爆破 on A): the UI also passes the live main-hand group; both must be a staff.
/** rc12g 自訂（非原版）: A on a 魔力合流 target = Arcane Blow instead of the quick spell (else Ether Tap was unreachable). */
export const STAFF_BLOW_ON_CM = true, /** only while MP < this share（自訂）: a blow costs ~370 damage vs 烈焰 */ STAFF_BLOW_MP = 0.5;
/** rc12j item 1（自訂）: QA rc12g saw 0 Ether Tap in real play (and the sim also logged 0 on the QA arcane snapshots: MP stays
 *  ≥ 50%, so the rc12g "blow only while MP < 50%" gate never opened). Now: a coalesced target with no Ether Tap running → Arcane
 *  Blow (one shared predicate for the A button, ★ primaryKey and the sim). */
export const staffBlow12j = (s: BattleState, target: number | undefined): boolean => STAFF_BLOW_ON_CM && s.d.style === 'staff' && coalesced9(s, target) && !((s.et9?.turns ?? 0) > 0);
export function quickAttack(s: BattleState, target: number, main?: string): Action {
  const id = CP8.staffQuickSpell as SpellId;
  if (RULES.cp8 && id && s.d.style === 'staff' && (main === undefined || main === 'staff') && SPELLS[id] && !staffBlow12j(s, target)) { const a: Action = { kind: 'spell', id, target }; if (canUse(s, a)) return a; }
  return { kind: 'attack', target };
}
/** cp8-rc4 (decision 2026-10-26, 暫定 thresholds): the health-potion hint — HP < 50%, or < 75% while a foe is charging, and a potion is usable. The UI highlights it and the naive sim AI drinks on it. */
/** rc13 item 2: pothint / danger read the crit-case estimate (SIM_EST_CRIT=0 → rc12 normal estimate, for comparison only). */
const ENV_EST_CRIT = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.SIM_EST_CRIT !== '0';
export const POT_HINT = { hp: 0.5, charging: 0.75, /** rc14 item 4（暫定）: share of the heal that must land */ minUseful: 0.5, /** rc20 item 1（暫定，製作人舉例 ≤35%；自訂，非原版）: HP at or below this share is 「HP 偏低」 even without a big estimate */ low: 0.35 };
/** cp8-rc6 item 6: estimate of a charging monster's next heavy hit (mult as enemyTurn: drain → CP5.drainMult else BOSS_CHARGE_MULT,
 *  frost ×CP5.frostMult, magMit for elemental attacks; defending applies DEF.mitigation). Excludes avoidance and the per-turn cap.
 *  rc13 item 2: crit = true → the same hit as a monster crit (× 1 + F-002-5.1B critDamageBonus 0.2, Battles.md:45). */
/** rc12q bug fix（QA rc12p bl2 F50 t9: 估計 278 vs 實際 419）: budget9/def9 read ACT9, which still held the PREVIOUS act's damage taken,
 *  so every preview after a hit shrank the boss-fight burst budget by what had just landed. Estimates are about the NEXT act → read a fresh ACT9. */
const fresh9 = <T>(s: BattleState, f: () => T): T => { const k = { ...ACT9 }, st = s.stand9; ACT9.taken = 0; ACT9.tele = false; ACT9.hp0 = s.hp;
  if (RULES.cp8 && CP9.on && CP9.defCap > 0 && s.hp === 1) s.stand9 = true; // rc12q: the act spends the 1-HP 防禦保命 at its start (monstersAct0), so the preview must not count on it
  try { return f(); } finally { Object.assign(ACT9, k); s.stand9 = st; } };
export function chargeEstimate(s: BattleState, m0: Monster, defending = false, crit = false): number { return fresh9(s, () => chargeEstimate0(s, m0, defending, crit)); }
function chargeEstimate0(s: BattleState, m0: Monster, defending = false, crit = false): number {
  const m = m0 as CM;
  const pulse = m.rank === 'boss' && !!m.pulseNext && m.charge === 0; // cp8-rc7 P1 item 3: 元素脈衝 is a telegraphed big move too
  const mult = pulse ? CP5.pulseMult : m.drainNext ? CP5.drainMult : m.charge > 0 ? BOSS_CHARGE_MULT : 1; // rc9 P0-1: heavyNext / plain hit = ×1
  const el = pulse ? m.shieldEl : m.elemAttack;
  const mit = 1 - (1 - (el ? s.d.magMit : s.d.physMit)) * (defending ? defFactor(mult > 1 || !!m.heavyNext) : 1); // cp9-rc5 (1)
  const raw = m.adb * mult * (m.elemAttack ? CP5.frostMult : 1), spec = s.d.specMit[(el ?? m.attackType) as keyof typeof s.d.specMit] ?? 0;
  // rc21 item 2（暫定，自訂，非原版）: the crit case is the worst hit — top roll (F-002-5.1D 120%) × monster crit, the same definition
  // worstHit / bigTele use. rc16–rc20 used the mean roll (100%) × crit, which under-reads a real top-roll crit by up to 1/6 (QA rc20 oc1 F16).
  const cr = ADVICE_DIAG.critRoll; // rc21 sim diag only (SIM_CRITROLL): null = rc21 top roll; a number = mean roll × that × crit
  const est = crit && cr !== null ? meanHit(raw, mit, spec) * cr * (1 + MCRIT.critDamageBonus) : crit ? maxHit(raw, mit, spec, 1 + MCRIT.critDamageBonus) : meanHit(raw, mit, spec);
  // rc12p（自訂）: after the same single-hit cap and per-turn budget the real hit uses (QA rc12o F70: preview 67670 vs real 335)
  return Math.min(est, hitCap9(s, m, mult, mult > 1 || !!m.heavyNext), RULES.cp8 && CP9.on ? budget9(s, s.monsters.some(windingUp)) : Infinity); // rc12q: same tele test as the real act (a minion wind-up opens the burst budget for the boss hit too)
}
/** rc12p（自訂）: single-hit cap for one monster hit — boss plain hit ≤ bossAtk, non-boss telegraph ≤ minionCharge, hitCap12m (rc12m).
 *  Used by the real hit (monster phase) AND chargeEstimate (preview / nextRoundEstimate / ★). */
export function hitCap9(s: BattleState, m: Monster, mult: number, labelled: boolean): number {
  const plain12g = RULES.cp8 && CP9.on && CP9.bossAtk > 0 && m.rank === 'boss' && mult === 1 && !labelled ? Math.floor(CP9.bossAtk * s.d.hp) : Infinity;
  const minion12i = RULES.cp8 && CP9.on && CP9.minionCharge > 0 && m.rank !== 'boss' && (mult > 1 || labelled) ? Math.floor((s.monsters.some((e) => e.rank === 'boss') && RUN12AC.bossMinion > 0 ? RUN12AC.bossMinion /* rc12ac 2（自訂）: 首領戰小怪 30% */ : s.monsters.some((e) => e.rank === 'boss') || (s.monsters.some((e) => e.rank === 'elite') && (m.rank === 'elite' || !RUN12AB.eliteMinion)) ? CP9.minionCharge /* rc12ab 2（自訂）: 精英戰小怪改用一般戰上限 */ : Math.min(CP9.normalCharge ? RUN12AC.minion || CP9.normalCharge : CP9.minionCharge /* rc12ac 1（自訂）: 非 arcane 一般/精英戰小怪 25%（normalCharge 0 = 舊 40% 測試釘選） */, (m as { chg12aa?: number }).chg12aa || 1) /* rc12aa 1（自訂） */) * s.d.hp) : Infinity; // rc12s item 3（自訂）: normal fight 30%, elite/boss fight 40%
  const hit12m = (m as { hitCap12m?: number }).hitCap12m ? Math.floor((m as { hitCap12m?: number }).hitCap12m! * s.d.hp) : Infinity;
  return Math.min(plain12g, minion12i, hit12m);
}
/** cp8-rc10 P0-3: the biggest plain (×1) hit this monster can land now: top roll, monster crit (+ its crit bonus damage), current mitigation. */
export function worstHit(s: BattleState, m0: Monster, defending = false): number {
  const m = m0 as CM; const el = m.elemAttack;
  const mit = 1 - (1 - (el ? s.d.magMit : s.d.physMit)) * (defending ? 1 - DEF.mitigation : 1);
  return maxHit(m.adb * (el ? CP5.frostMult : 1), mit, s.d.specMit[(el ?? m.attackType) as keyof typeof s.d.specMit] ?? 0, 1 + MCRIT.critDamageBonus);
}
/** cp8-rc7 P1 item 3: a monster whose next attack is a telegraphed big move (charge / drain / 元素脈衝). */
/** cp9-rc5 (1)（自訂，暫定）: damage factor left after the player's defend for one hit — a telegraphed hit takes CP9.chargeDef, a plain hit 1 − DEF.mitigation. */
export const defFactor = (charged: boolean): number => (charged && RULES.cp8 && CP9.on ? CP9.chargeDef : 1 - DEF.mitigation);
export const windingUp = (m: Monster): boolean => m.hp > 0 && (m.charge > 0 || !!(m as CM).heavyNext || (m.rank === 'boss' && !!(m as CM).pulseNext));
/** rc9 P0-2: summed estimate of every live monster's next hit (wind-ups at their release multiplier; stunned monsters skip). */
/** cp9-rc9 item 1（自訂）: damage the hint used to leave out — the player's burn/bleed tick next round and the worst 反傷 (尖刺 / 守門者)
 *  if the player attacks a reflecting monster (upper bound: CP5.reflectCapHp × max HP). Defending cleanses DoTs and does not attack → 0. */
export function extra9(s: BattleState, def: boolean): number {
  if (def || NOEXTRA9) return 0;
  const p = s.cp5?.pdot; const dot = p ? (p.burnTurns > 0 ? p.burn : 0) + (p.bleedTurns > 0 ? p.bleed : 0) : 0;
  const refl = s.monsters.some((m0) => { const m = m0 as CM; return m.hp > 0 && (!!m.thornTurns || !!m.affixes?.includes('spikes')); }) ? Math.round(s.d.hp * CP5.reflectCapHp) : 0;
  return dot + refl;
}
/** rc12q（自訂）: a stunned boss with a phase left whose HP is within REVIVE12Q × the player's best expected action can be killed by the player's action, revive
 *  (phaseShift clears the stun and the wind-up) and hit in the same round — count that revived, enraged plain hit.
 *  Above the threshold the stun holds for the round, so ★ is not made passive by every stunned boss. */
export const REVIVE12Q = 1.25; // margin on the player's best expected action damage (crit variance)（自訂）
function revive12q(s: BattleState, m: Monster): boolean {
  if (!RULES.cp8 || !CP9.on || m.rank !== 'boss' || !((m.phases ?? 0) > 0) || !(m.status.stun > 0)) return false;
  const i = s.monsters.indexOf(m), hp = m.hp; m.hp = 1e12;
  try {
    let best = attackValue(s, i);
    for (const id of skillKit(s)) if (canUse(s, { kind: 'skill', id, target: i })) best = Math.max(best, skillValue(s, id, i));
    for (const id of Object.keys(SPELLS) as SpellId[]) if (canUse(s, { kind: 'spell', id, target: i })) best = Math.max(best, spellValue(s, id, i));
    return best * REVIVE12Q >= hp;
  } finally { m.hp = hp; }
}
function reviveHit12q(s: BattleState, m: Monster, def: boolean, crit: boolean): number {
  const c = m as CM, k = { hp: m.hp, st: m.status, en: m.enraged, ch: c.charge, hn: c.heavyNext, pn: c.pulseNext, dn: c.drainNext };
  m.hp = Math.round(m.maxHp * BOSS_PHASE_HP); m.status = { stun: 0, bleed: 0, bleedTurns: 0 }; m.enraged = true; c.charge = 0; c.heavyNext = false; c.pulseNext = false; c.drainNext = false;
  try { return chargeEstimate0(s, m, def, crit); } finally { m.hp = k.hp; m.status = k.st; m.enraged = k.en; c.charge = k.ch; c.heavyNext = k.hn; c.pulseNext = k.pn; c.drainNext = k.dn; }
}
export function nextRoundEstimate(s: BattleState, crit = false, def = s.defendTurns > 1, noSave = false): number { return fresh9(s, () => nextRoundEstimate0(s, crit, def, noSave)); }
/** rc12ae 1（自訂，bug fix，不改數值）: per-monster next-round hit, replaying monstersAct0's order (battle.ts monster phase):
 *  a non-boss monster that is NOT winding up and whose worst plain hit ≥ CP8.bigTele × maxHP never lands that hit unannounced —
 *  it starts a wind-up (0 damage) when the rc12ab shared lock allows, else it is held to RUN12AB.heldHit × maxHP. Non-boss charged hits
 *  share RUN12AB.chgBudget. rc12ad summed every monster at its full plain/charged value (QA rc12ad: 352/354 rounds actual < lo, ×0.50). */
export function actHits12ae(s: BattleState, def: boolean, crit: boolean): number[] {
  const on = RULES.cp8 && CP9.on, lockOn = on && RUN12AB.chgLock > 0, noBoss = !s.monsters.some((e) => e.rank === 'boss' && e.hp > 0);
  const wound = s.monsters.map((m) => windingUp(m)); let started = false;
  const chgCap = on && RUN12AB.chgBudget > 0 && noBoss ? Math.floor(RUN12AB.chgBudget * s.d.hp) : Infinity; let chgTook = 0;
  return s.monsters.map((m0, i) => {
    const m = m0 as CM;
    if (m.hp <= 0) return 0;
    if (m.status.stun > 0) return revive12q(s, m) ? reviveHit12q(s, m, def, crit) : 0; // same as rc12q: a stunned boss the player can kill now revives and hits
    const e = chargeEstimate(s, m, def, crit);
    if (wound[i]) { wound[i] = false; if (m.rank === 'boss') return e; const d = Math.min(e, Math.max(0, chgCap - chgTook)); chgTook += d; return d; }
    if (!on || m.rank === 'boss' || !(CP8.bigTele > 0) || (m as { noWind12y?: boolean }).noWind12y || (m as { tired12z?: boolean }).tired12z || worstHit(s, m, def) < CP8.bigTele * s.d.hp) return e;
    const may = !lockOn || !((s.chgLock12ab ?? 0) > 0 || started || wound.some((w, j) => j !== i && w));
    if (may) { started = true; return 0; } // winds up this round, no hit
    return Math.min(e, Math.floor(RUN12AB.heldHit * s.d.hp)); // held by the shared lock → plain hit ≤ heldHit
  });
}
function nextRoundEstimate0(s: BattleState, crit = false, def = s.defendTurns > 1, noSave = false): number {
  const raw = actHits12ae(s, def, crit).reduce((t, x) => t + x, 0) + (RULES.cp8 ? extra9(s, def) : 0);
  // cp9 (b/c)（自訂）: the estimate knows the per-round caps (CP8.turnCap, boss-fight burst budget) so Z/D advice is not scared by damage that cannot land
  if (!RULES.cp8 || !CP9.on) return raw;
  const tc = CP8.turnCap > 0 ? CP8.turnCap * s.d.hp : Infinity, bb = boss9(s) ? (s.monsters.some(windingUp) ? CP9.bossBurst : plain12h(s)) * s.d.hp : Infinity;
  const dc = boss9(s) && def && CP9.defCap > 0 ? Math.min(Math.ceil(CP9.defCap * s.d.hp) - 1, noSave ? Infinity : save9(s, s.hp)) : Infinity; /* cp9-rc9 item 8（自訂）: noSave = without the 防禦保命 clamp (hp−1) */ // cp9-rc7 item 4（自訂）: < defCap, and 防禦保命 (HP ≥ 2 → leaves ≥ 1 HP; at 1 HP once per fight)
  return Math.min(raw, tc, bb, dc);
}
/** cp8-rc12 item 5（自訂，非原版）: the HP-danger test behind potHint, without the 「can drink now」 gate. */
/** rc16（製作人要求，自訂）: physical hits log resistance only when it is at least this %. */
export const PHYS_RESIST_LOG = 25;
/** rc20 item 1（自訂，非原版）: HP ≤ POT_HINT.low of max (暫定 35%). */
/** rc21 item 2（製作人 40%）: the next round could take ≥ this share of max HP → show the decision even when HP survives it. */
export const BIG_NEXT = 0.4;
export const bigNext = (s: BattleState): boolean => !ADVICE_DIAG.revert.has('warn40') && s.hp > 0 && nextRoundEstimate(s, true) >= s.d.hp * BIG_NEXT;
export const lowHp = (s: BattleState): boolean => s.hp > 0 && s.hp <= s.d.hp * POT_HINT.low;
/** cp9-rc8 QA bug b（自訂）: the post-defend estimate the decision line uses (null when D is unavailable) — shared by the banner. */
export function defendEst9(s: BattleState): number | null { return RULES.cp8 && canUse(s, { kind: 'defend' }) ? Math.round(nextRoundEstimate(s, true, true)) : null; }
/** cp9-rc9 item 8（自訂）: defended estimate without the 防禦保命 clamp. */
export function defendRaw9(s: BattleState): number | null { return RULES.cp8 && canUse(s, { kind: 'defend' }) ? Math.round(nextRoundEstimate(s, true, true, true)) : null; }
/** cp9-rc5 QA bug 1（自訂，暫定）: one rule for 「下回合全體暴擊估計 ≥ HP」 — the rounded estimate vs the rounded HP, exactly what is printed. */
export const isLethal = (est: number, hp: number): boolean => Math.round(est) >= Math.round(hp);
/** rc10 item 1（自訂）: the ONE defend verdict behind the 「HP 危險」 banner (urgentLine), the decision line (chargeAdvice) and the cooldown line.
 *  none = D unavailable; safe = defended estimate < HP; saveOnly = < HP only through 防禦保命 (raw ≥ HP); fails = defended estimate ≥ HP. */
export type DefendVerdict9 = 'none' | 'safe' | 'saveOnly' | 'fails';
export function defendVerdict9(estD: number | null, estDR: number | null, hp: number): DefendVerdict9 {
  if (estD === null) return 'none';
  if (isLethal(estD, hp)) return 'fails';
  return estDR !== null && isLethal(estDR, hp) ? 'saveOnly' : 'safe';
}
/** rc11 item 2（自訂）: defendVerdict9 on the live state — the same inputs urgentLine gets (defendEst9 / defendRaw9). */
export const defVerdictAt9 = (s: BattleState, hp: number): DefendVerdict9 => defendVerdict9(defendEst9(s), defendRaw9(s), hp);
export function hpDanger(s: BattleState): boolean {
  // rc16 item 1（自訂，非原版）: danger when the next round's crit-case estimate reaches current HP.
  // rc20 item 1（自訂，非原版）: …or HP is low (≤ POT_HINT.low), so the hint looks at HP, not only at a charge.
  if (RULES.cp8) return nextRoundEstimate(s, true) >= s.hp || (!ADVICE_DIAG.revert.has('lowz') && lowHp(s)) || bigNext(s); // rc22 diag: SIM_REVERT=lowz drops the rc20 low-HP trigger // rc21 item 2: …or the next round could take ≥ 40% max HP
  const th = s.monsters.some((m) => m.hp > 0 && m.charge > 0) ? POT_HINT.charging : POT_HINT.hp;
  return s.hp < s.d.hp * th;
}
/** cp8-rc12 item 5（自訂，非原版）: HP in danger but the health potion cannot be drunk (cooldown / empty) → hint S (Spirit Stance) when usable.
 *  D is NOT hinted here: rc12 sim (preset arcane, 64 paired seeds, naive hinted) — pressing D on every such turn cut the trip median
 *  24 → 12, and D only on a wind-up still 24 → 19 (D skips the attack and takes only 25% off). */
export function guardHint(s: BattleState): 'spirit' | null {
  if (s.over || canUse(s, { kind: 'item', id: 'health' }) || !hpDanger(s)) return null;
  return !s.spirit && canUse(s, { kind: 'spirit' }) ? 'spirit' : null;
}
/** rc16 items 1–2（自訂，非原版）: the single charge-turn decision used by the battle panel, the status bar, the urgent line and the
 *  death screen. keys: what to press, in order of preference. */
export type ChargeAdvice = { danger: boolean; est: number; hp: number; keys: string[]; text: string };
/** rc21 sim diagnostics only (set by auto.ts from SIM_ZRULE; the game never changes it). 'rc21' = default.
 *  'rc20order' = ablation: only the Z-first ordering reverts to rc20 (lethal → D,Z; low → Z,D).
 *  'lethal' = variant (非預設，自訂): Z forced only when the estimate ≥ HP; HP ≤ 35% but survivable → A first, Z second. */
export const ADVICE_DIAG: { zRule: 'rc21' | 'rc20order' | 'lethal'; critRoll: number | null; revert: Set<string> } = { zRule: 'rc21', critRoll: 1, revert: new Set() }; // rc22 decision (a): mean roll is the default (自訂); null = rc21 top roll (SIM_CRITROLL=max)
/** cp9-rc4 (C2)（自訂，暫定，無來源）: the targeted monster is winding up a 吸血重擊 and a stun skill is usable on it → that skill
 *  key comes first (a stun cancels the drain, battle.ts monstersAct0). The rest of the advice is unchanged. */
// rc12 scheme 6（預設開，SIM_RC12_SHATTER=0 關）: the 2H (blade) interrupt is the sourced Rending Blow → Shatter Strike chain — Skills.md:73-75
// (Rending Blow: 3 Penetrated Armor stacks, x4, bypasses phys mit; Shatter Strike: x3, stuns 5 ticks targets with Penetrated Armor). No new numbers.
export const STUN_SKILLS: SkillId[] = ['shieldBash', 'concussiveStrike', ...((globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.SIM_RC12_SHATTER !== '0' ? ['shatterStrike' as const] : [])]; // = RC12.shatter, read directly: cp8 may not be initialised yet here (import cycle)
const paOn9 = (m: Monster): boolean => (m.status.pa ?? 0) > 0 && (m.status.paTurns ?? 0) > 0;
/** rc12 scheme 6: a stun skill that will actually stun `t` now (Shatter Strike only on a Penetrated Armor target). */
export const stunReady9 = (s: BattleState, id: SkillId, t: number): boolean => canUse(s, { kind: 'skill', id, target: t }) && (id !== 'shatterStrike' || (!!s.monsters[t] && paOn9(s.monsters[t]!)));
/** cp9-rc7 QA item 4（自訂，暫定）: UI keys that are never held or dropped when a boss starts a wind-up — D / Z / X / C / S and the
 *  stun skills (the interrupt the hint asks for). rc6 bug (QA oc F35 T4): Q pressed while the previous turn animated was queued, the boss
 *  then began charging, and the fresh-wind-up rule (app.ts) dropped the queued Q — only the 2nd press ran and showed 「蓄力被打斷」. */
/** rc12r 製作人決定（自訂）: after a monster phase, decide what happens to buffered keys. ONLY when a monster began a NEW telegraph this
 *  round (windingUp now, not before the act) every queued key is dropped (dropped = true → UI flashes 「蓄力預告！排隊指令已取消」).
 *  Otherwise the existing rule stays: on a wind-up turn only windSafeKey keys (D / items / 靈動 / stun skills, rc7 QA item 4) survive. */
export function queueAfterAct(wasWinding: boolean[], s: BattleState, q: { q: string | null; queued: string | null; queued2: string | null }): { q: string | null; queued: string | null; queued2: string | null; dropped: boolean } {
  const fresh = s.monsters.some((m, i) => windingUp(m) && !wasWinding[i]);
  if (fresh) return { q: null, queued: null, queued2: null, dropped: !!(q.q || q.queued || q.queued2) };
  if (!s.monsters.some(windingUp)) return { ...q, dropped: false };
  return { q: q.q && windSafeKey(q.q) ? q.q : null, queued: q.queued && windSafeKey(q.queued) ? q.queued : null, queued2: q.queued2, dropped: false };
}
export const windSafeKey = (cmd: string): boolean => /^(defend|item:|spirit)/.test(cmd) || STUN_SKILLS.some((id) => cmd === `skill:${id}`);
export function drainStunKey(s: BattleState, target = 0): string | null {
  if (!RULES.cp8 || !CP9.on || ADVICE_DIAG.revert.has('drainstun')) return null;
  const m = s.monsters[target] as (Monster & { drainNext?: boolean }) | undefined;
  if (!m || m.hp <= 0 || !(m.drainNext || (CP9.stunAll && windingUp(m))) || m.status.stun > 0 || stunResisting9(m)) return null; // rc10 QA（自訂）: no stun hint while 暈眩抵抗中 · cp9-rc5 (1)（自訂）: any wind-up
  const kit = skillKit(s), id = STUN_SKILLS.find((k) => kit.includes(k) && stunReady9(s, k, target));
  return id ? `${'QWE'[kit.indexOf(id)]}·${SKILLS[id].zh}` : null;
}
/** cp9-rc5 QA3（自訂，暫定）: true only when a stun on `target` surely cancels every point of next round's damage.
 *  Not guaranteed when: another monster can still act; a burn/bleed ticks on the player; the target reflects (反傷) the stun hit;
 *  or the stun hit may drop a boss with a phase left — the revive (BOSS_PHASE_TEXT) clears the stun but keeps the charge
 *  (QA oc4 F25 285 vs HP 265, oc5 F15 185 vs 168). */
export function stunGuaranteed(s: BattleState, target: number, id: SkillId): boolean {
  const m = s.monsters[target] as CM | undefined;
  if (!m || m.hp <= 0) return false;
  if (s.monsters.some((o, i) => i !== target && o.hp > 0 && !(o.status.stun > 1))) return false;
  const d = s.cp5?.pdot; if (d && (d.burnTurns > 0 || d.bleedTurns > 0)) return false;
  if (id === 'shieldBash' && (m.thornTurns || m.affixes?.includes('spikes'))) return false;
  const hitMax = (id === 'shieldBash' ? physExp(s, m, SK.shieldBash.multiplier, { dtype: 'crushing' }) : id === 'shatterStrike' ? physExp(s, m, SK.shatterStrike.multiplier) : s.d.mdb * SK.concussiveStrike.multiplier * (1 - m.magMit)) * 2.5; // crit / top-roll margin
  if (m.phases && hitMax >= m.hp) return false;
  return true;
}
/** rc10 item 2（自訂）: on the turn a boss's telegraphed hit lands (post-hit lock CP9.windHitCd just set), the log says when it can charge again. */
export function rewindNote9(m: Monster | undefined, label?: string): string {
  if (!m || m.rank !== 'boss' || !label || !/重擊|蓄力一擊|脈衝/.test(label) || !(RULES.cp8 && CP9.on)) return '';
  const cd = (m as CM).windCd ?? 0; return cd > 0 ? `（${cd} 回合後重新蓄力）` : '';
}
/** rc10 item 0（自訂）: potions left but on cooldown. */
export const potCooling9 = (s: BattleState): boolean => s.potions.health > 0 && s.itemCd.health > 0;
/** rc10 item 0（自訂）: a usable stun skill on a live monster that can still be stunned (target first) — the 冷卻中 alternative to Z. */
export function coolStunKey9(s: BattleState, target = 0): string | null {
  const kit = skillKit(s), order = [target]; // the UI presses skills on the current target
  for (const t of order) { const m = s.monsters[t]; if (!m || m.hp <= 0 || m.status.stun > 0 || stunResisting9(m)) continue;
    const id = STUN_SKILLS.find((k) => kit.includes(k) && stunReady9(s, k, t)); if (id) return `${'QWE'[kit.indexOf(id)]}·${SKILLS[id].zh}`; }
  return null;
}
/** cp9-rc5 QA3: the stun-skill id behind a drainStunKey label. */
const stunIdOf = (s: BattleState, k: string): SkillId => (skillKit(s)['QWE'.indexOf(k[0]!)] ?? 'shieldBash') as SkillId;
/** cp9-rc9 item 1（自訂，製作人定案）: minions are not under the post-hit wind-up lock → say so when one is winding up. */
export const minionLockTag9 = (s: BattleState): string => (s.monsters.some((m) => m.rank !== 'boss' && windingUp(m)) ? '（小怪不受蓄力鎖）' : '');
/** rc10 spec item 5（自訂，提示層）: QA bulwark b3 — HP 1, no potion, hint A, the boss's 反傷 26 killed the player. Upper-bound reflect of
 *  a physical hit (A or a physical skill) on `target`, same terms as reflect() with the expected hit (attackValue × 2 for a crit/skill margin). */
export function reflectRisk9(s: BattleState, target: number): number {
  const m = s.monsters[target] as CM | undefined; if (!m || m.hp <= 0 || !s.cp5) return 0;
  const frac = (m.thornTurns ? CP5.thornsFrac : 0) + (m.affixes?.includes('spikes') ? CP5.spikesFrac : 0); if (!frac) return 0;
  return Math.min(Math.round(s.d.hp * CP5.reflectCapHp), Math.round(attackValue(s, target) * 2 * frac * (1 - s.d.physMit) * (1 - s.d.specMit[m.attackType])));
}
const physA9 = (s: BattleState, target: number): boolean => quickAttack(s, target).kind !== 'spell';
/** rc12k item 3（自訂）: QA rc12j bulwark-1 F75 — ★ pressed Q/A into a 尖刺盾 boss at HP 283–374 because the reflect alone (≤ 107) was below HP,
 *  but the monsters still swing after the reflect in the same round. Lethal = reflect + this round's incoming estimate ≥ HP. */
export const reflectLethal9 = (s: BattleState, target: number): boolean => { if (!(RULES.cp8 && CP9.on) || !physA9(s, target)) return false; const r = reflectRisk9(s, target); return r > 0 && r + nextRoundEstimate(s) >= Math.round(s.hp); };
/** rc12 bug b（QA bulwark F40 t14）: the status banner said 「不防禦會死！建議 A」 while the decision line said 「不必防禦」. Root cause: the banner
 *  label checked only defVerdictAt9 === 'safe' (defending survives) and never whether the hit is lethal — hpDanger also fires on low HP / the 40% trigger,
 *  and then CP9.dMin or the HP 1 rule turns the advice into A. Now 「不防禦會死！」 needs a lethal estimate AND D as the advice. */
export function dangerTag9(s: BattleState, a: ChargeAdvice): string {
  if (!isLethal(a.est, a.hp)) return 'HP 偏低！';
  return RULES.cp8 && a.keys[0] === 'D' && defVerdictAt9(s, a.hp) === 'safe' ? '不防禦會死！' : 'HP 危險！';
}
export function chargeAdvice(s: BattleState, target = 0): ChargeAdvice {
  const a0 = chargeAdvice2(s, target), tag = minionLockTag9(s);
  const a1 = tag && !a0.text.includes(tag) ? { ...a0, text: a0.text + tag } : a0;
  return doomed9(s, a1) && !a1.text.includes(DOOM9) ? { ...a1, text: `${DOOM9}（HP 1、沒有藥水，沒有選項能確保存活或擊殺）；${a1.text}` } : a1;
}
/** rc12d QA item 1（製作人規則）: 「此戰幾乎必敗」 is added after every filter (reflect / minion tag), so no later rewrite drops it. */
export const DOOM9 = '此戰幾乎必敗';
/** rc12d（製作人）: HP 1 + no usable potion + a live boss, and the first key neither ensures survival (guaranteed stun, est 0, or D with
 *  verdict 'safe' — 保命 alone only buys one hit at HP 1) nor ensures a kill (one hit ≥ every live foe's HP). */
export function doomed9(s: BattleState, a: ChargeAdvice): boolean {
  if (!(RULES.cp8 && CP9.on) || Math.round(s.hp) > 1 || canUse(s, { kind: 'item', id: 'health' }) || !s.monsters.some((m) => m.hp > 0)) return false; // rc12d+ item 4（製作人，自訂）: normal fights too (QA oc2 F36), was boss-only
  if (Math.round(nextRoundEstimate(s, true)) === 0) return false;
  const k = a.keys[0] ?? '';
  if (k === 'D' && defVerdictAt9(s, s.hp) === 'safe') return false;
  const sk = coolStunKey9(s, 0);
  if (sk && k === sk && stunGuaranteed(s, 0, stunIdOf(s, sk)) && s.monsters.filter((m) => m.hp > 0).length === 1) return false;
  return true;
}
/** rc12d QA item 2（自訂）: one wording for the 防禦保命-only verdict, shared by the decision line and the red urgent line. */
export const saveOnlyNote9 = (estDR: number, hp: number): string => `防禦只靠保命剩 1 HP（未保命估 ${estDR} ≥ HP ${hp}）：這一擊只能靠保命活下來，之後再被打就會倒下`;
function chargeAdvice2(s: BattleState, target: number): ChargeAdvice {
  const a = chargeAdvice1(s, target);
  if (!reflectLethal9(s, target) || !a.keys.length) return a;
  const keep = a.keys.filter((k) => k !== 'A' && !/^[QWE]·/.test(k) && !/盾擊|震盪打擊|粉碎擊/.test(k)); // A and every skill hit physically → all reflect
  if (keep.length === a.keys.length) return a;
  const r = reflectRisk9(s, target), alt = s.monsters.findIndex((m, i) => i !== target && m.hp > 0 && reflectRisk9(s, i) < Math.round(s.hp));
  const keys = keep.length ? keep : canUse(s, { kind: 'defend' }) ? ['D'] : ['A'];
  const e12ae = Math.round(nextRoundEstimate(s)); const why = `攻擊${s.monsters[target]!.name ?? '目標'}會吃反傷約 ${r}，加上下回合敵方估計 ${e12ae}，合計 ${r + e12ae} ≥ HP ${Math.round(s.hp)}，會自殺` /* rc12ae 2（自訂）: reflectLethal9 比的是 r + nextRoundEstimate，文字原本只印 r */;
  return { ...a, keys, text: `${keys[0] === 'D' ? 'D·防禦' : keys[0]}（${why}${alt >= 0 ? `；或切換目標打 ${s.monsters[alt]!.name}` : ''}）` };
}
function chargeAdvice1(s: BattleState, target = 0): ChargeAdvice {
  const a = chargeAdvice0(s, target), k = drainStunKey(s, target);
  if (!k) return a;
  // cp9-rc5 QA3（自訂）: lethal + potion usable → Z before the stun unless the stun surely cancels all incoming damage
  if (isLethal(a.est, a.hp) && canUse(s, { kind: 'item', id: 'health' }) && !stunGuaranteed(s, target, stunIdOf(s, k)))
    return { ...a, keys: ['Z', k, ...a.keys.filter((x) => x !== k && x !== 'Z')], text: `Z·喝藥（下回合全體暴擊估計 ${a.est} ≥ HP ${a.hp}，${k} 不保證擋下全部傷害）；否則 ${k}` };
  // rc12b item 1（製作人）: lethal unless defending and the stun is not guaranteed → survival (D) first, the interrupt second.
  if (isLethal(a.est, a.hp) && a.keys[0] === 'D' && !stunGuaranteed(s, target, stunIdOf(s, k)))
    return { ...a, keys: ['D', k, ...a.keys.filter((x) => x !== k && x !== 'D')], text: `${a.text}；${k} 打斷不保證擋下全部傷害，存活優先` };
  return { ...a, keys: [k, ...a.keys.filter((x) => x !== k)], text: `${k}（打斷${(s.monsters[target] as { drainNext?: boolean } | undefined)?.drainNext ? '吸血重擊' : '蓄力'}）；否則 ${a.text}` };
}
/** cp9-rc7 producer items 1/2（自訂，暫定）: post-filter of the shared hint (UI + sim use this same function).
 *  (1) no usable potion and HP 1 → A directly (no 「擋不住」 text). (2) D only when next round's intent is ≥ CP9.dMin (20%) of max HP; else skill or A. */
function chargeAdvice0(s: BattleState, target = 0): ChargeAdvice {
  const a = chargeAdvice00(s, target);
  if (!(RULES.cp8 && CP9.on)) return a;
  const pot = canUse(s, { kind: 'item', id: 'health' });
  const alt = (why: string): ChargeAdvice => { const g = a.danger ? null /* rc20 item 2: potion-unusable danger → never a skill */ : suggestSkill(s, target), gk = g ? `${'QWE'[skillKit(s).indexOf(g)] ?? '?'}·${SKILLS[g].zh}` : ''; return { ...a, keys: g ? [gk, 'A'] : ['A'], text: `${g ? `${gk} 或 ` : ''}A·攻擊（${why}）` }; };
  // rc12 item 4（自訂）: HP 1 + no potion + a boss winding up → never plain A. Guaranteed stun > D that holds (incl. 保命) > 「此戰幾乎必敗」. No in-battle retreat exists.
  if (RC12.hp1Tele && CP9.hp1A && !pot && Math.round(s.hp) <= 1 && s.monsters.some((m) => m.rank === 'boss' && windingUp(m))) {
    const put = (k: string, text: string): ChargeAdvice => ({ ...a, keys: [k, ...a.keys.filter((x) => x !== k)], text });
    const sk = coolStunKey9(s, target);
    if (sk && stunGuaranteed(s, target, stunIdOf(s, sk))) return put(sk, `${sk}（HP 1、沒有藥水、首領蓄力中：必中暈眩打斷）`);
    const v = defVerdictAt9(s, s.hp), dOk = canUse(s, { kind: 'defend' });
    if (dOk && (v === 'safe' || v === 'saveOnly')) return put('D', `D（HP 1、沒有藥水、首領蓄力中：${v === 'saveOnly' ? saveOnlyNote9(Math.round(nextRoundEstimate(s, true, true, true)), Math.round(s.hp)) : '防禦撐得住'}）`);
    return put(dOk ? 'D' : 'A', `此戰幾乎必敗（HP 1、沒有藥水、首領蓄力中，防禦也擋不住）；${dOk ? 'D 賭保命' : 'A 拚輸出'}`);
  }
  if (CP9.hp1A && !pot && Math.round(s.hp) <= 1) {
    const r = a.keys[0] !== 'A' ? alt(`HP ${a.hp}、沒有可用藥水：直接輸出`) : a;
    // rc12b item 3（製作人）: HP 1, no potion, a boss alive (not winding up — that case is above) → still A (design), but say the fight is nearly lost.
    return s.monsters.some((m) => m.rank === 'boss' && m.hp > 0) && !r.text.includes('此戰幾乎必敗') ? { ...r, text: `此戰幾乎必敗（HP 1、沒有藥水）；${r.text}` } : r;
  }
  // cp9-rc9 item 7（自訂，QA oc1 F73）: lethal vs current HP wins over the 20%-of-max exemption.
  if (CP9.dMin > 0 && a.keys[0] === 'D' && a.est < s.d.hp * CP9.dMin && !isLethal(a.est, a.hp)) return alt(`下回合估計 ${a.est} < 最大 HP ${Math.round(CP9.dMin * 100)}%，不必防禦`);
  return a;
}
/** rc12r QA bug（bl1 F36 t8 / F46 t2: 「下回合全體暴擊估計」174 vs 實際 349，同面板 「預估傷害」349）: ONE round estimate for the ★ decision
 *  and the panel — the summed, capped round estimate, never below the biggest single wind-up hit the panel shows (chargeEstimate of a
 *  non-stunned charger, same caps). Both chargeAdvice and app.chargeExtra read this. */
export function roundEstimate(s: BattleState, crit = true, def = s.defendTurns > 1, noSave = false): number {
  const hit = Math.max(0, ...s.monsters.filter((m) => windingUp(m) && !(m.status.stun > 0)).map((m) => chargeEstimate(s, m, def, crit)));
  return Math.max(nextRoundEstimate(s, crit, def, noSave), hit);
}
/** rc12ad 4（自訂）: 「預估傷害」 line is ONE charger; when ≥ 2 live non-stunned monsters act next round the panel also prints the
 *  whole-round range (all monsters, same caps as ★) — QA bw2 F53 「278 → 390」 was charger 223 + another monster's plain 167. null = single actor. */
/** rc12af 4b（自訂）: run f with the crit estimate at the top roll (ADVICE_DIAG.critRoll = null) — panel upper bound only; ★/Z/D advice keeps the rc22 mean-roll crit. */
export const topRoll12af = <T>(f: () => T): T => { const k = ADVICE_DIAG.critRoll; ADVICE_DIAG.critRoll = null; try { return f(); } finally { ADVICE_DIAG.critRoll = k; } };
/** rc12ag 5（自訂，非數值）: 面板上限。每隻活著、未暈眩的怪都以「最高擲骰暴擊」計入：正在蓄力的算蓄力一擊（不套 chgBudget 共用額度，
 *  QA oc1 F25 T1 實際 280 > hi 173 = 兩隻同時蓄力暴擊），可能起手蓄力但還沒蓄的照普攻算（QA F31 T2：actHits12ae 預測起手 0，實際普攻）。
 *  只影響面板 hi；★／Z／D 建議仍用 roundEstimate。 */
export function hiRound12ag(s: BattleState): number {
  return topRoll12af(() => {
    const sum = s.monsters.reduce((t, m0) => { const m = m0 as CM; if (m.hp <= 0) return t + (m.rank === 'boss' && (m.phases ?? 0) > 0 ? reviveHit12q(s, m, false, true) : 0) /* rc12ak（自訂，非數值）: 已倒地待復活的首領本回合會復活出手（bw F45 hi206 < 實際 249） */; if (m.status.stun > 0) return t + (revive12q(s, m) ? reviveHit12q(s, m, false, true) : 0); return t + chargeEstimate(s, m, false, true); }, 0) + (RULES.cp8 ? extra9(s, false) : 0);
    return Math.ceil(Math.max(sum, roundEstimate(s, true, false)) + thornPending12aj(s));
  });
}
/** rc12aj（自訂，非數值）: QA probe bulwark F55 T6 — hi 351 < 實際 352 = 28 + 反傷 130 + 194。尖刺盾在本回合才展開（sigPending），
 *  玩家的反擊打在剛展開的盾上吃反傷；extra9 只看已展開的盾 → 漏算。只加進面板 hi（上限 = ⌈maxHp × reflectCapHp⌉），已計入 extra9 時不重複。 */
export function thornPending12aj(s: BattleState): number {
  if (!RULES.cp8 || NOEXTRA9) return 0;
  const on = s.monsters.some((m0) => { const m = m0 as CM; return m.hp > 0 && (!!m.thornTurns || !!m.affixes?.includes('spikes')); });
  const pend = s.monsters.some((m0) => { const m = m0 as CM; return m.hp > 0 && m.sig === 'thorns' && !!m.sigPending; });
  return !on && pend ? Math.ceil(s.d.hp * CP5.reflectCapHp) : 0;
}
/** rc12ag 5（自訂，非數值）: 按 D 時的回血量（同 act 'defend'：OC 足夠才回血，bulwark 連續防禦遞減）。 */
export function defHeal12ag(s: BattleState): number {
  if (s.oc < DEF.ocCost) return 0;
  const decay = s.cp5 && (s.mods?.bulwarkN ?? 0) > 0 ? CP5.bulwarkDefDecay ** (s.defStreak ?? 0) : 1;
  return Math.min(s.d.hp, s.hp + Math.round(s.d.hp * DEF.hpRecover * (1 + (s.mods?.defHpPct ?? 0)) * decay)) - s.hp;
}
/** rc12ah 3（自訂，非數值）: 「防禦回血後淨 HP 約 A–B」。rc12ag 只扣最大一隻蓄力怪的防禦一擊（QA ar1 F25 T1：同回合塔主 160 + 蓄力 146 = 306 > 262，
 *  實際落在 A 以下）。A = min(maxHp, hp+h) − 同回合全體防禦時「最高擲骰暴擊」之和（每隻活著、未暈眩的怪：蓄力中算蓄力一擊，其餘算普攻；
 *  暈眩怪只算復活一擊；加 DoT／反傷）；B = min(maxHp, hp+h) − ⌊全體防禦、不暴擊 × ROLL_MIN⌋（下限擲骰，QA ar1 F31 實際 307 < 估 351）。 */
export function defNet12ah(s: BattleState): { h: number; a: number; b: number; hiD: number; loD: number } {
  const h = defHeal12ag(s), base = Math.min(s.d.hp, s.hp + h);
  const hiD = topRoll12af(() => { const sum = s.monsters.reduce((t, m0) => { const m = m0 as CM; if (m.hp <= 0) return t; if (m.status.stun > 0) return t + (revive12q(s, m) ? reviveHit12q(s, m, true, true) : 0); return t + chargeEstimate(s, m, true, true); }, 0) + (RULES.cp8 ? extra9(s, false) : 0); return Math.max(sum, roundEstimate(s, true, true)); });
  const loD = Math.floor(nextRoundEstimate(s, false, true) * ROLL_MIN);
  return { h, a: Math.max(0, Math.round(base - hiD)), b: Math.max(0, Math.round(base - loD)), hiD: Math.round(hiD), loD };
}
export function roundRange12ad(s: BattleState): { lo: number; hi: number } | null {
  if (s.monsters.filter((m) => m.hp > 0 && !(m.status.stun > 0)).length < 2) return null;
  return { lo: Math.floor(nextRoundEstimate(s, false, true) * ROLL_MIN) /* rc12ae 1（自訂，非數值）: floor = defended, no crit, bottom roll, per actHits12ae */, hi: Math.ceil(hiRound12ag(s)) /* rc12aj: round→ceil，hi 不可低估 */ /* rc12ag 5: hiRound12ag； rc12af 4b（自訂，非數值）: 面板上限用最高擲骰暴擊（QA rc12ae bl2 F45 T12: 平均擲骰暴擊 353 < 實際 381） */ };
}
function chargeAdvice00(s: BattleState, target = 0): ChargeAdvice {
  const est = Math.round(roundEstimate(s, true)), hp = Math.round(s.hp), danger = hpDanger(s);
  if (!danger) { const g = suggestSkill(s, target), gk = g ? `${'QWE'[skillKit(s).indexOf(g)] ?? '?'}·${SKILLS[g].zh}` : ''; /* rc20 item 5: skill names carry their hotkey */ return { danger, est, hp, keys: g ? [gk, 'A'] : ['A'], text: `${g ? `${gk} 或 ` : ''}A·攻擊（HP 安全：下回合全體暴擊估計 ${est} < HP ${hp}，不需防禦）` }; }
  const lethal = isLethal(est, hp); // cp9-rc5 QA bug 1（自訂）: the same rounded numbers the text shows
  // cp9-rc7 item 4（自訂，暫定）: nothing can hit next round (every monster stunned) and no potion to drink → attack; rc6 hinted D through a 5-turn stun at 1 HP
  if (RULES.cp8 && CP9.on && CP9.stunA && est === 0 && !canUse(s, { kind: 'item', id: 'health' })) return { danger: false, est, hp, keys: ['A'], text: `A·攻擊（敵人無法行動：下回合估計 0，趁現在輸出）` };
  const why = lethal ? (defVerdictAt9(s, hp) === 'safe' ? `不防禦會死：下回合全體暴擊估計 ${est} ≥ HP ${hp}` /* rc11 item 2（自訂）: same verdict as urgentLine's orange 「不防禦會死」; 「HP 危險」 is kept only when defending does not save */ : `HP 危險：下回合全體暴擊估計 ${est} ≥ HP ${hp}`) : lowHp(s) ? `HP 偏低：${hp}/${Math.round(s.d.hp)}（≤ ${Math.round(POT_HINT.low * 100)}%）` : `下回合最多可能受 ${est}（≥ 最大 HP ${Math.round(BIG_NEXT * 100)}%）`;
  const estD = Math.round(nextRoundEstimate(s, true, true)); // cp9（自訂）: capped like est
  // cp9-rc9 item 8（自訂，QA oc2 F30 T38–39）: estD is clamped to hp−1 by 防禦保命, so 「estD < HP」 always held and read 「撐得住」 while HP drained 272→177→1.
  // saveOnly = only the save keeps HP ≥ 1. Then a usable potion beats D, and the text says so.
  const estDR = Math.round(nextRoundEstimate(s, true, true, true)), saveOnly = RULES.cp8 && CP9.on && defendVerdict9(estD, estDR, hp) === 'saveOnly'; // rc10 item 1: same verdict as urgentLine
  const potOk9 = canUse(s, { kind: 'item', id: 'health' });
  const dOk = RULES.cp8 && canUse(s, { kind: 'defend' }) && estD < hp && !(saveOnly && potOk9);
  const dTxt = saveOnly ? saveOnlyNote9(estDR, hp) : `防禦後估計 ${estD} < HP ${hp}，防禦後撐得住`;
  // rc21 item 1（製作人）: potion usable → Z first; D only when the defended estimate is below HP (blade8: 966 vs 681 → no D).
  const big = !lethal && !lowHp(s); // only the rc21 40% trigger holds
  // rc21 item 2（暫定，自訂）: on a survivable ≥ 40% warning, Z only when at least half of its heal would land (rc14 POT_HINT.minUseful, same rule as potHint).
  const zUseful = !big || ADVICE_DIAG.revert.has('zuseful') || s.d.hp - s.hp >= Math.round(s.d.hp * ITEMS.healthPotion.fraction) * POT_HINT.minUseful;
  const zr = ADVICE_DIAG.zRule;
  if (zr !== 'rc21' && canUse(s, { kind: 'item', id: 'health' }) && s.hp < s.d.hp && zUseful) {
    if (zr === 'rc20order') return { danger, est, hp, keys: lethal ? ['D', 'Z'] : ['Z', 'D'], text: 'diag rc20order' };
    if (!lethal && !big) return { danger, est, hp, keys: ['A', 'Z'], text: 'diag lethal-only Z' };
  }
  // cp9 (c)（自訂，非原版）: Z only when the estimate ≥ HP or HP ≤ 50%; a telegraphed charge above that → D (else A).
  // a lethal estimate that D brings under HP also gets D (the potion is kept for when D is not enough).
  if (RULES.cp8 && CP9.on && (!lethal || dOk) && s.hp > s.d.hp * CP9.zHp) {
    const tele = s.monsters.some(windingUp) && !(RUN12AD.teleA && !lethal && !s.monsters.some((m) => m.rank === 'boss' && m.hp > 0) && !s.monsters.some((m) => m.rank === 'elite' && windingUp(m))) /* rc12ad 1（自訂）: 小怪蓄力不致死 → 不推 D */, dCan = canUse(s, { kind: 'defend' });
    if ((tele || lethal) && dCan) return { danger, est, hp, keys: ['D'], text: lethal ? `D·防禦（${why}；${dTxt}${saveOnly ? '' : '，先不喝藥'}）` /* cp9-rc7 QA item 5（自訂）: same judgement as the 「HP 危險」 line — only the defended estimate is survivable */ : `D·防禦（敵人蓄力中，HP ${hp} 撐得住，不必喝藥；${why}）` };
    return { danger, est, hp, keys: dOk ? ['A', 'D'] : ['A'], text: `A·攻擊${dOk ? ` 或 D·防禦（防禦後估計 ${estD}）` : ''}（${why}，HP ${hp} 還夠，不必喝藥）` };
  }
  if (canUse(s, { kind: 'item', id: 'health' }) && s.hp < s.d.hp && zUseful) return { danger, est, hp, keys: dOk ? ['Z', 'D'] : ['Z'], text: `Z·生命藥水（剩 ${s.potions.health} 瓶）${dOk ? `或 D·防禦（防禦後估計 ${estD} < HP ${hp}）` : saveOnly ? `（${dTxt}，先喝藥）` : `（防禦後估計 ${estD} ≥ HP ${hp}，防禦擋不住）`}（${why}）` };
  if (big) return { danger, est, hp, keys: dOk ? ['A', 'D'] : ['A'], text: `A·攻擊${dOk ? ` 或 D·防禦（防禦後估計 ${estD}）` : ''}（${why}，HP ${hp} 撐得住）` }; // rc21（暫定，自訂）: survivable warning → A first; D-first here made the UI-following sim defend every turn (blade s0 median 22 → 9)
  // rc19 (d)（製作人要求，自訂，非原版）: potion unusable → D if the defended estimate is below HP, else S, else A.
  // rc21 QA (arcane3 F11/F15): give the real reason Z is out — full HP, none left, or on cooldown (never 「冷卻 0 回合」).
  const pn = `生命藥水${s.potions.health <= 0 ? '已用完' : s.itemCd.health > 0 ? `冷卻 ${s.itemCd.health} 回合` : s.hp >= s.d.hp ? '滿血無需喝藥' : '目前不能用'}`;
  // rc10 item 0（自訂）: lethal while the potion is only cooling down → an interrupting stun skill first, then S / D (never Z).
  const sk9 = RULES.cp8 && CP9.on && lethal && potCooling9(s) && (!dOk || saveOnly) ? coolStunKey9(s, target) : null;
  if (sk9) { const rest = [...(guardHint(s) === 'spirit' ? ['S'] : []), ...(canUse(s, { kind: 'defend' }) ? ['D'] : [])]; return { danger, est, hp, keys: [sk9, ...rest], text: `${sk9}（打斷：${pn}；${saveOnly ? dTxt : `防禦後估計 ${estD} ≥ HP ${hp}，防禦也擋不住`}；${why}）${rest.length ? `；否則 ${rest.map((k) => (k === 'S' ? 'S·靈動架勢' : 'D·防禦')).join(' 或 ')}` : ''}` }; }
  if (dOk) return { danger, est, hp, keys: ['D'], text: `D·防禦（${pn}；${saveOnly ? dTxt : `防禦後估計 ${estD} < HP ${hp}`}，${why}）` };
  const sp = guardHint(s) === 'spirit';
  // cp9-rc6 item 3（自訂，暫定）: lethal and Z unavailable → never A; S if it is the guard, else D (still cuts the hit) — never hint Z here.
  if (RULES.cp8 && CP9.on && lethal && !sp && canUse(s, { kind: 'defend' })) return { danger, est, hp, keys: ['D'], text: `D·防禦（${pn}；防禦後估計 ${estD} ≥ HP ${hp}，防禦也擋不住，但能減傷；${why}）` };
  return { danger, est, hp, keys: [sp ? 'S' : 'A'], text: `${sp ? 'S·靈動架勢' : 'A·攻擊（儘快收掉怪物）'}（${RULES.cp8 ? `防禦後估計 ${estD} ≥ HP ${hp}，防禦也擋不住；` : ''}${pn}，${why}）` };
}
/** cp9-rc4 (A)（自訂，暫定）: the ONE source of the per-turn battle hints, shared by the UI (app.ts battleHtml) and the sim's naive/ui
 *  policy (auto.ts chooseNaive / decide0). rc3 bug: the UI gated the skill hint on lean blade/oc while the sim pressed it for every
 *  school (bulwark sim boss 3–5 turns vs QA 8–10). No lean gate here: every school gets the skill hint; staff users get the spell hint. */
export function turnHints(s: BattleState, target: number): { adv: ChargeAdvice | null; danger: boolean; skill: SkillId | null; spell: { id: SpellId; type: string; pct: number } | null } {
  const adv = RULES.cp8 ? chargeAdvice(s, target) : null, danger = !!adv?.danger;
  const skill = !danger ? suggestSkill(s, target) : null; // rc10 spec 5: no physical skill into a lethal reflect; pre-cp8: no danger gate (as before)
  const spell = !danger && quickAttack(s, target).kind === 'spell' ? suggestSpell(s, target) : null;
  return { adv, danger, skill: skill && reflectLethal9(s, target) ? null : skill /* rc10 spec 5 */, spell };
}
/** rc19 (a)（自訂，非原版）: the Z·生命藥水 button highlight. QA rc16 oc4 F6: HP 357/792 (45%), biggest hit 44, decision said A, yet Z
 *  lit — the button used potHint, whose "HP < 50%" branch ignores the estimate and so bypassed chargeAdvice. In cp8 the button now
 *  lights only when chargeAdvice itself recommends Z (HP danger + potion usable), never at full HP. potHint stays as the sim policy. */
export function zHint(s: BattleState, target = 0): boolean {
  if (!RULES.cp8) return potHint(s);
  return s.hp < s.d.hp && chargeAdvice(s, target).keys.includes('Z');
}
export function potHint(s: BattleState): boolean {
  if (!canUse(s, { kind: 'item', id: 'health' })) return false;
  if (s.hp >= s.d.hp) return false; // rc13 item 4: never at full HP (Z would heal +0)
  // rc14 item 4（暫定、自訂，非原版）: above 50% HP, no hint while less than half of the potion's heal would land (the rest is wasted).
  if (RULES.cp8 && s.hp >= s.d.hp * POT_HINT.hp && s.d.hp - s.hp < Math.round(s.d.hp * ITEMS.healthPotion.fraction) * POT_HINT.minUseful) return false;
  if (RULES.cp8 && CP8.potAfter > 0) return s.hp < s.d.hp * POT_HINT.hp || s.hp - nextRoundEstimate(s, ENV_EST_CRIT) < s.d.hp * CP8.potAfter; // rc9 P0-2（自訂，非原版）
  const th = s.monsters.some((m) => m.hp > 0 && m.charge > 0) ? POT_HINT.charging : POT_HINT.hp;
  return s.hp < s.d.hp * th;
}
/** cp8-rc12 item 2: the arcane element suggestion (UI 💡 + highlighted spell button; the hinted sim follows it).
 *  rc8–rc11 ('old'): the castable spell matching the target's biggest weakness — ignores MP cost (聖擊／腐化 cost 14 vs 6, hit
 *  1 target vs 3), the other targets the spell splashes, and the spell's EDB. 'new'（自訂，非原版）: expected damage of every
 *  castable spell over the targets it would hit (EDB × mod × weakness/resist, the same terms spellHit uses), per MP when MP is
 *  short (< `SPELL_HINT_MP_CASTS` casts of the cheapest spell left after it); a spell is only suggested when it beats the A·攻擊
 *  quick spell by > `SPELL_HINT_EDGE`. */
export const SPELL_HINT_MP_CASTS = 3; // 暫定（自訂，非原版）
export const SPELL_HINT_EDGE = 0.1; // 暫定（自訂，非原版）
export function spellValue(s: BattleState, id: SpellId, target: number): number {
  const def = SPELLS[id], t0 = s.monsters[target]?.hp ? target : s.monsters.findIndex((m) => m.hp > 0);
  if (t0 < 0) return 0;
  const order = [t0, ...[t0 - 1, t0 + 1, t0 - 2, t0 + 2].filter((i) => s.monsters[i] && s.monsters[i]!.hp > 0)].slice(0, def.targets);
  const base = (1 + s.d.edb[def.element] / 100) * def.mod;
  return order.reduce((a, i) => { const m = s.monsters[i]!; const sp = m.spec[def.element] / 100;
    return a + Math.min(m.hp, s.d.mdb * base * (s.mods?.weakMult && sp < 0 ? 1 + s.mods.weakMult : 1) * (1 - m.magMit) * (1 - sp)); }, 0);
}
export function suggestSpell(s: BattleState, target: number, mode: 'old' | 'new' = 'new'): { id: SpellId; type: string; pct: number } | null {
  const m = s.monsters[target]; if (!m || m.hp <= 0) return null;
  const ids = (Object.keys(SPELLS) as SpellId[]).filter((id) => canUse(s, { kind: 'spell', id, target }));
  if (mode === 'old') {
    for (const w of weaknesses(m).filter((x) => x.type in ELEM_OF).sort((x, y) => y.pct - x.pct)) {
      const id = ids.find((sp) => SPELLS[sp].element === w.type); if (id) return { id, type: w.type, pct: w.pct };
    }
    return null;
  }
  if (!ids.length) return null;
  const cheap = Math.min(...ids.map((id) => spellCost(s, id, target)));
  const score = (id: SpellId) => { const c = spellCost(s, id, target), v = spellValue(s, id, target); return s.mp - c < cheap * SPELL_HINT_MP_CASTS ? v / c : v; };
  const best = ids.reduce((a, id) => (score(id) > score(a) ? id : a));
  const q = quickAttack(s, target); const qid = q.kind === 'spell' ? q.id : null;
  if (qid && (best === qid || score(best) <= score(qid) * (1 + SPELL_HINT_EDGE))) return null;
  const el = SPELLS[best].element; return { id: best, type: el, pct: Math.max(0, -m.spec[el]) };
}
/** rc13 item 3(b)（自訂，非原版）: a skill is hinted only when its expected damage beats the quick attack by > SKILL_HINT_EDGE (same edge as the spell hint). */
export const SKILL_HINT_EDGE = SPELL_HINT_EDGE;
const physExp = (s: BattleState, m: Monster, mult: number, opts: { noMit?: boolean; crit?: boolean; dtype?: DmgType } = {}) => {
  const ce = opts.crit ? 1 + s.d.critMod : 1 + Math.min(1, s.d.physCrit) * s.d.critMod;
  const mit = opts.noMit ? 0 : ironMit(m, m.physMit);
  return Math.min(m.hp, s.d.adb * mult * (s.spirit ? 1 + SS.damageBonus + (s.mods?.ssDamage ?? 0) : 1) * ce * (1 - mit) * (1 - m.spec[opts.dtype ?? s.d.damageType] / 100)); // cp9 rc2 (a)（自訂）: a skill's own damage type meets the monster's (sourced) weakness/resistance
};
/** rc13 item 3(b): expected damage of one skill this turn (overkill capped at each target's HP; area skills sum their targets). */
/** cp9 (a)（自訂，非原版）: a stun that lands on a monster winding up (蓄力／重擊預告) is worth the hit it cancels for a turn,
 *  so the skill hint lights at that moment instead of always 「A」. Counted as damage-equivalent (×CP9.stunW). */
function stunWorth9(s: BattleState, m: Monster): number {
  if (!RULES.cp8 || !CP9.on || m.hp <= 0 || !windingUp(m) || stunResisting9(m)) return 0; // rc10 QA（自訂）: a resisted stun is worth nothing
  return CP9.stunW * Math.min(chargeEstimate(s, m, s.defendTurns > 1, false), s.hp);
}
export function skillValue(s: BattleState, id: SkillId, target: number): number {
  const t0 = s.monsters[target]?.hp ? target : s.monsters.findIndex((m) => m.hp > 0); if (t0 < 0) return 0;
  const m = s.monsters[t0]!;
  switch (id) {
    case 'shieldBash': return physExp(s, m, SK.shieldBash.multiplier, { dtype: 'crushing' }) + stunWorth9(s, m);
    case 'vitalStrike': return physExp(s, m, m.status.stun > 0 ? SK.vitalStrike.multiplierVsStunned : SK.vitalStrike.multiplier);
    case 'mercifulBlow': return m.status.bleedTurns > 0 && m.status.bleed > 0 && m.hp < m.maxHp * SK.mercifulBlow.executeBelowHpFraction ? m.hp : physExp(s, m, SK.mercifulBlow.multiplier);
    case 'greatCleave': return physExp(s, m, SK.greatCleave.multiplier, { crit: true });
    case 'rendingBlow': return areaOrder(s, t0, SK.rendingBlow.targets).reduce((a, i) => a + physExp(s, s.monsters[i]!, SK.rendingBlow.multiplier, { noMit: true }), 0);
    case 'shatterStrike': return areaOrder(s, t0, SK.shatterStrike.targets).reduce((a, i) => a + physExp(s, s.monsters[i]!, SK.shatterStrike.multiplier), 0);
    case 'concussiveStrike': return Math.min(m.hp, s.d.mdb * SK.concussiveStrike.multiplier * (1 - m.magMit)) + (m.status.stun > 0 ? 0 : stunWorth9(s, m));
  }
}
/** Expected damage of the quick attack (A) on this target. */
export function attackValue(s: BattleState, target: number): number {
  const q = quickAttack(s, target);
  if (q.kind === 'spell') return spellValue(s, q.id, target);
  const m = s.monsters[target] ?? s.monsters.find((x) => x.hp > 0); return m ? physExp(s, m, 1) : 0;
}
/** rc13 item 3(b): the skill worth pressing now, or null when none beats A by more than the edge (e.g. A already kills the target). */
/** rc16 item 5 diag: why the skill hint did or did not light (counts only, no behaviour). */
export const SKILL_HINT_STATS = { on: false, calls: 0, lit: 0, noOc: 0, belowEdge: 0, other: 0, ratios: [] as number[] };
/** rc10 spec item 3/4（自訂，提示層，不改數值）: sim diag — arcane boss wind-ups found the 50-OC stun unaffordable 76% of the time
 *  because the hint spent it as a damage skill between wind-ups. While a live boss can still be stunned, the stun skill is kept
 *  for the interrupt (drainStunKey still leads with it on a wind-up). SIM_RESERVEQ=0 = rc9 behaviour (A/B). */
export const RC10H = { reserveQ: (Number(typeof process !== 'undefined' ? process.env?.SIM_RESERVEQ ?? 1 : 1)) > 0 };
function reserveStun9(s: BattleState, id: SkillId): boolean {
  if (!RC10H.reserveQ || !RULES.cp8 || !CP9.on || !STUN_SKILLS.includes(id as never)) return false;
  const b = s.monsters.find((m) => m.hp > 0 && m.rank === 'boss');
  return !!b && !windingUp(b) && !stunResisting9(b);
}
export function suggestSkill(s: BattleState, target: number): SkillId | null {
  const H = SKILL_HINT_STATS; if (H.on) H.calls++;
  const ids = skillKit(s).filter((id) => canUse(s, { kind: 'skill', id, target }) && !reserveStun9(s, id));
  if (!ids.length) { if (!H.on) return null; if (skillKit(s).some((id) => !s.locked?.skill && s.cooldowns[id] <= 0 && s.oc < skillOc(s, id))) H.noOc++; else H.other++; return null; }
  // rc12 scheme 6: keep Penetrated Armor up on a boss so Shatter Strike can interrupt its next wind-up.
  // rc12b item 1（製作人）: the chain's second half — Penetrated Armor on the target and Shatter Strike usable → Shatter (stun 5 ticks), even with no wind-up yet.
  const tm = s.monsters[target];
  if (RC12.shatter && STUN_SKILLS.includes('shatterStrike') && skillKit(s).includes('shatterStrike') && tm && tm.status.stun <= 0 && !stunResisting9(tm) && stunReady9(s, 'shatterStrike', target)) return 'shatterStrike';
  if (RC12.shatter && ids.includes('rendingBlow') && tm?.rank === 'boss' && !paOn9(tm)) return 'rendingBlow';
  const best = ids.reduce((a, id) => (skillValue(s, id, target) > skillValue(s, a, target) ? id : a));
  const ratio = skillValue(s, best, target) / Math.max(1e-9, attackValue(s, target)); if (H.on && H.ratios.length < 200) H.ratios.push(ratio);
  if (ratio > 1 + SKILL_HINT_EDGE) { if (H.on) H.lit++; return best; } if (H.on) H.belowEdge++; return null;
}
const ELEM_OF: Record<string, true> = { fire: true, cold: true, elec: true, wind: true, holy: true, dark: true };
export function canUse(s: BattleState, a: Action): boolean {
  if (s.over) return false;
  switch (a.kind) {
    case 'attack': return true;
    case 'skill': {
      if (s.locked?.skill || !skillKit(s).includes(a.id)) return false;
      if (s.cooldowns[a.id] > 0 || s.oc < skillOc(s, a.id)) return false;
      return true;
    }
    case 'spell': return !s.locked?.spell && s.mp >= spellCost(s, a.id, retarget(s, a.target));
    case 'item': return s.potions[a.id] > 0 && s.itemCd[a.id] <= 0;
    case 'defend': case 'focus': return true;
    case 'spirit': return s.spirit || (!s.locked?.spirit && s.oc >= SPIRIT_MIN_OC && s.sp >= spPerTurn(s));
  }
}

/** Player-facing reason an action is unavailable (shown in the battle log). */
export function whyNot(s: BattleState, a: Action): string {
  if ((a.kind === 'skill' && s.locked?.skill) || (a.kind === 'spell' && s.locked?.spell) || (a.kind === 'spirit' && s.locked?.spirit && !s.spirit)) return '尚未解鎖';
  switch (a.kind) {
    case 'skill': return s.cooldowns[a.id] > 0 ? `冷卻中（${s.cooldowns[a.id]} 回合）` : s.oc < skillOc(s, a.id) ? `OC 不足（需 ${skillOc(s, a.id)}，現有 ${Math.floor(s.oc)}）` : '目標血量未低於門檻';
    case 'spell': return `MP 不足（需 ${spellCost(s, a.id, retarget(s, a.target))}）`;
    case 'item': return s.potions[a.id] <= 0 ? '藥水用完了' : `藥水冷卻中（還剩 ${s.itemCd[a.id]} 回合）`;
    case 'spirit': return s.oc < SPIRIT_MIN_OC ? `OC 不足（需 ${SPIRIT_MIN_OC}，現有 ${Math.floor(s.oc)}）` : `SP 不足（需 ${SS.spPerTurn}）`;
    default: return '無法行動';
  }
}

/** A weakness is a negative specific resistance in the monster's monsters.json row (no extra bonus is invented: the
 * negative value already raises damage through (1 - spec) in damage.ts). */
export function isWeak(m: Monster, type: keyof Monster['spec']): boolean { return m.spec[type] < 0; }
/** rc6 item 2: resistances (spec > 0) shown on the battle panel, highest first. */
export function resistances(m: Monster): { type: keyof Monster['spec']; pct: number }[] {
  return (Object.keys(m.spec) as (keyof Monster['spec'])[]).filter((k) => m.spec[k] > 0).map((k) => ({ type: k, pct: m.spec[k] })).sort((a, b) => b.pct - a.pct);
}
/** rc6 item 2: what the battle panel shows for one monster (weaknesses as negative, resistances as positive; unshown = 0).
 * The UI renders exactly this, and the UI-only sim AI reads only this. */
export function panelSpec(m: Monster): Monster['spec'] {
  const out = Object.fromEntries(Object.keys(m.spec).map((k) => [k, 0])) as Monster['spec'];
  for (const w of weaknesses(m)) out[w.type] = -w.pct;
  for (const r of resistances(m)) out[r.type] = r.pct;
  return out;
}
export function weaknesses(m: Monster): { type: keyof Monster['spec']; pct: number }[] {
  return (Object.keys(m.spec) as (keyof Monster['spec'])[]).filter((k) => m.spec[k] < 0).map((k) => ({ type: k, pct: -m.spec[k] })).sort((a, b) => b.pct - a.pct);
}

function retarget(s: BattleState, t: number): number {
  if (s.monsters[t] && s.monsters[t]!.hp > 0) return t;
  return s.monsters.findIndex((m) => m.hp > 0);
}

/** 暫定 (decision 2026-10-25 #1): bulwark combo 'next hit after defend' multiplier, was 1.3. */
export const BULWARK_COUNTER_MULT = 1.5;
/** 暫定 (decision 2026-10-25 #1): bulwark combo riposte after block/evade/parry, × normal attack (physHit, ADB). */
export const BULWARK_RIPOSTE_MULT = 0.5; // CP4 rc: was 0.8
/** 暫定 (CP4 rc balance): riposte limit per enemy phase, and which avoids trigger it. Mutated only by sim scripts. */
/** 暫定 (CP4 rc balance): blade combo 連斬 also deals × (1 + this) physical damage to elites and bosses. Mutated only by sim scripts. */
export const BLADE_BIG_GAME = { pct: 0.5 }; // CP4 rc: new
export const BULWARK_RIPOSTE = { mult: BULWARK_RIPOSTE_MULT, perTurn: 1 /* CP4 rc: was unlimited */ }; // mutable for sim overrides only (scripts/cp4-balance.ts)

/** rc7 (c): Fighting Styles passives (findings 002 §4 style table; parsed_wiki/Fighting_Styles.md). Sim A/B switch only. */
export const STYLE_PASSIVES = { on: true };
const DOMINO = { base: 40, attrK: 0.02, profDiv: 10, cap: 0.9, reach: 2, reachAt100: 3, mult: [0.75, 0.6, 0.4], multCap: [1, 0.85, 0.65], perTenProf: 0.01, ocGain: 1 };
const OVERWHELM = { base: 5, attrK: 0.01, profDiv: 20, cap: 0.3, ticks: 4 /* 暫定: 4 ticks mapped to 4 player turns */, dmg: 0.15, acc: 0.5, counterParry: 0.2, maxStacks: 5 };
/** After a normal attack that connected: 2H Domino Strike (chain to neighbours) or 1H Overwhelming Strikes (buff). */
function stylePassive(s: BattleState, rng: Rng, t: number, dealt: number, ev: BEvent[]): void {
  if (!STYLE_PASSIVES.on || dealt <= 0) return;
  const a = s.d.attrs, p = s.d.wprof;
  if (s.d.style === 'twoHand') {
    // Fighting_Styles.md:88-98: proc on the primary hit, then may proc again for each next enemy in line (dead ones are passed over).
    const chance = Math.min(DOMINO.cap, (DOMINO.base + DOMINO.attrK * (a.str + a.dex) + p / DOMINO.profDiv) / 100);
    const reach = p >= 100 ? DOMINO.reachAt100 : DOMINO.reach;
    for (const side of [-1, 1]) for (let k = 1; k <= reach; k++) {
      const m = s.monsters[t + side * k];
      if (!m || !rng.chance(chance)) break;
      if (m.hp <= 0) continue;
      const mult = Math.min(DOMINO.multCap[k - 1]!, DOMINO.mult[k - 1]! + DOMINO.perTenProf * Math.floor(p / 10));
      const oc = s.oc; physHit(s, rng, t + side * k, mult, ev, '連擊');
      s.oc = Math.min(ocCap(s), oc + DOMINO.ocGain); // findings 002 style table: +1% OC per Domino hit, not the normal-hit gain
    }
  } else if (s.d.style === 'oneHand') {
    if (!rng.chance(Math.min(OVERWHELM.cap, (OVERWHELM.base + OVERWHELM.attrK * (a.str + a.end) + p / OVERWHELM.profDiv) / 100))) return;
    s.ow = { turns: OVERWHELM.ticks, stacks: Math.min(OVERWHELM.maxStacks, (s.ow?.turns ? s.ow.stacks : 0) + 1) };
  }
}

const COUNTER = { base: 25, attrK: 0.02, profDiv: 10, cap: 0.75 };
/** rc7 (c): 1H Counter-Attack after a block or parry (Fighting_Styles.md:71-84): main-hand damage, no crit, cannot be evaded or parried; OC once per turn. */
function counterAttack(s: BattleState, rng: Rng, ti: number, done: number, ev: BEvent[], extra = 0, extraMult = 1): boolean {
  const a = s.d.attrs, p = s.d.wprof, m = s.monsters[ti]!;
  if (done >= (p >= 200 ? 3 : p >= 100 ? 2 : 1) + extra) return false;
  if (!rng.chance(Math.min(COUNTER.cap, (COUNTER.base + COUNTER.attrK * (a.str + a.dex) + p / COUNTER.profDiv) / 100))) return false;
  const raw = s.d.adb * (s.spirit ? 1 + SS.damageBonus + (s.mods?.ssDamage ?? 0) : 1) * (s.ow && s.ow.turns > 0 ? 1 + OVERWHELM.dmg : 1);
  const r = resolveHit(rng, { raw, magic: false, acc: s.d.physAcc, evade: 0, parry: 0, block: 0, resist: 0, critChance: 0, critMod: 0, mit: ironMit(m, m.physMit), spec: m.spec[s.d.damageType] / 100 });
  if (extra > 0 && done >= (p >= 200 ? 3 : p >= 100 ? 2 : 1)) r.damage = Math.floor(r.damage * extraMult); // cp9-rc8 item 2（自訂）: the bulwarkDefCounter extra counter deals ×bwdcBoss vs bosses
  m.hp = Math.max(0, m.hp - r.damage);
  if (done === 0) s.oc = Math.min(ocCap(s), s.oc + rng.int(OC.hitGainMin, OC.hitGainMax));
  ev.push({ t: 'hit', from: 'player', to: ti, dmg: r.damage, crits: 0, avoided: null, label: '反擊（單手）', weak: false, spirit: s.spirit });
  if (m.hp <= 0) ev.push({ t: 'death', to: ti });
  return true;
}

function physHit(s: BattleState, rng: Rng, ti: number, mult: number, ev: BEvent[], label?: string, dtype = s.d.damageType, critOverride?: number, noMit = false): number {
  const m = s.monsters[ti]!;
  const M = s.mods;
  let raw = s.d.adb * mult * (s.bwOut12i && m.rank === 'boss' ? s.bwOut12i : 1) * (s.spirit ? 1 + SS.damageBonus + (M?.ssDamage ?? 0) : 1);
  let critChance = critOverride ?? s.d.physCrit;
  if (M) {
    if (M.weakMult && isWeak(m, dtype)) raw *= 1 + M.weakMult;
    if (M.counterReady) { M.counterReady = false; raw *= BULWARK_COUNTER_MULT; fire(s); }
    if (M.combo.bladeOc && s.spirit) critChance += 0.05;
    if (M.combo.blade && (m.rank === 'elite' || m.rank === 'boss')) raw *= 1 + BLADE_BIG_GAME.pct;
  }
  const ow = STYLE_PASSIVES.on && s.ow && s.ow.turns > 0 ? s.ow : null;
  if (ow) raw *= 1 + OVERWHELM.dmg;
  const r = resolveHit(rng, {
    raw, magic: false, acc: s.d.physAcc * (ow ? 1 + OVERWHELM.acc : 1),
    evade: m.status.stun > 0 ? 0 : m.evade, parry: m.status.stun > 0 ? 0 : m.parry * (ow ? Math.max(0, 1 - OVERWHELM.counterParry * ow.stacks) : 1), block: 0, resist: 0,
    critChance, critMod: s.d.critMod, mit: noMit ? 0 : ironMit(m, m.physMit), spec: m.spec[dtype] / 100,
  });
  if (r.avoidMult > 0) {
    m.hp = Math.max(0, m.hp - r.damage);
    const cap = ocCap(s);
    s.oc = Math.min(cap, s.oc + rng.int(OC.hitGainMin, OC.hitGainMax) + (M?.ocGain ?? 0) + (M?.combo.blade && r.crits > 0 ? 5 : 0));
    if (M?.combo.blade && r.crits > 0) fire(s);
    if (M?.combo.oc && !ABL9.includes('freeskill') && s.oc >= cap && !M.freeSkill) { M.freeSkill = true; fire(s); }
  }
  ev.push({ t: 'hit', from: 'player', to: ti, dmg: r.avoidMult > 0 ? r.damage : 0, crits: r.crits, avoided: r.avoided, label, weak: r.avoidMult > 0 && isWeak(m, dtype), spirit: s.spirit, ...(r.avoidMult > 0 && m.spec[dtype] >= PHYS_RESIST_LOG ? { resisted: m.spec[dtype], rtype: dtype } : {}) });
  if (s.d.weaponProf) s.used[s.d.weaponProf] = (s.used[s.d.weaponProf] ?? 0) + 1;
  if (m.hp <= 0) ev.push({ t: 'death', to: ti });
  if (s.cp5 && r.avoidMult > 0) reflect(s, ti, r.damage, ev);
  return r.avoidMult > 0 ? r.damage : 0;
}

/** cp8-rc12: Concussive Strike — MDB x6 magic damage (findings/002 4.2 "MDB x 6"). The source names no element: untyped here
 *  (no element bonus / specific mitigation; 暫定). Magic mitigation and resist apply like a spell. rc12e: procs Coalesced Mana (cmProc9). */
function magicStrike(s: BattleState, rng: Rng, ti: number, mult: number, ev: BEvent[]): void {
  const m = s.monsters[ti]!;
  const r = resolveHit(rng, {
    raw: s.d.mdb * mult, magic: true, acc: s.d.magAcc,
    evade: m.status.stun > 0 ? 0 : m.evade, parry: 0, block: 0, resist: m.resist, counterResist: s.d.counterResist,
    critChance: s.d.magCrit, critMod: s.d.spellCritMod, mit: ironMit(m, m.magMit), spec: 0,
  });
  if (r.avoidMult > 0) m.hp = Math.max(0, m.hp - r.damage);
  ev.push({ t: 'hit', from: 'player', to: ti, dmg: r.avoidMult > 0 ? r.damage : 0, crits: r.crits, avoided: r.avoided, label: '震盪打擊' });
  if (r.avoidMult > 0) cmProc9(s, rng, ti, ev); // rc12e: Skills.md:79 "Can proc Coalesced Mana"
  if (m.hp <= 0) ev.push({ t: 'death', to: ti });
  if (s.cp5 && r.avoidMult > 0) antimagic(s, ti, r.damage, ev);
}
/** CP7 P2 (sourced): Damage.md:63 — specific mitigation is reduced additively but "cannot be reduced below 0, or reduced further
 * if the mitigation is already negative". cp6 subtracted the proficiency reduction from a weakness too (amplifying it). */
function cp7SpellSpec(spec: number, reduce: number): number {
  if (!RULES.cp7) return spec - reduce;
  return spec < 0 ? spec : Math.max(0, spec - reduce);
}
function spellHit(s: BattleState, rng: Rng, ti: number, def: SpellDef, profVal: number, ev: BEvent[]): void {
  const m = s.monsters[ti]!;
  const pf = Math.max(0, Math.min(1, (profVal - m.level) / Math.max(1, m.level)));
  const specReduce = Math.pow(pf, 1.5) * 0.5;
  const M = s.mods;
  let raw = s.d.mdb * (1 + s.d.edb[def.element] / 100) * def.mod;
  if (M) {
    if (M.combo.arcane && !ABL9.includes('resonance') && M.lastElem === def.element) { raw = s.d.mdb * (1 + (s.d.edb[def.element] + 20) / 100) * def.mod; fire(s); }
    if (M.weakMult && isWeak(m, def.element)) raw *= 1 + M.weakMult;
  }
  const r = resolveHit(rng, {
    raw, magic: true, acc: s.d.magAcc,
    evade: m.status.stun > 0 ? 0 : m.evade, parry: 0, block: 0, resist: m.resist, counterResist: 0.5 * pf + s.d.counterResist,
    critChance: s.d.magCrit, critMod: s.d.spellCritMod, mit: ironMit(m, m.magMit), spec: cp7SpellSpec(m.spec[def.element] / 100, specReduce),
  });
  if (r.avoidMult > 0) m.hp = Math.max(0, m.hp - r.damage);
  ev.push({ t: 'hit', from: 'player', to: ti, dmg: r.avoidMult > 0 ? r.damage : 0, crits: r.crits, avoided: r.avoided, element: def.element, weak: r.avoidMult > 0 && isWeak(m, def.element), resisted: r.avoidMult > 0 && m.spec[def.element] > 0 ? m.spec[def.element] : undefined });
  if (m.hp > 0 && r.full && def.statusChance && rng.chance(def.statusChance)) {
    if (def.element === 'cold' || def.element === 'elec') { if (!ABL9.includes('arcstun') /* rc9 step 2 ablation（自訂，sim only） */ && !stunResist9(m, ev, ti)) { m.status.stun = Math.max(m.status.stun, M?.combo.bulwarkArcane ? 2 : 1); (m as CM).arcStun9 = true; ev.push({ t: 'status', to: ti, text: def.element === 'cold' ? '凍結' : '麻痺' }); } }
    else { m.status.bleed = Math.max(m.status.bleed, Math.ceil(r.damage * 0.15 * (1 + (M?.bleedMult ?? 0)))); m.status.bleedTurns = 3; ev.push({ t: 'status', to: ti, text: def.element === 'fire' ? '燃燒' : '撕裂' }); }
  }
  if (m.hp <= 0) ev.push({ t: 'death', to: ti });
  if (s.cp5 && r.avoidMult > 0) antimagic(s, ti, r.damage, ev);
}

/** Apply one player action, then let every live monster act. Returns the events for the renderer. */
export function act(s: BattleState, a: Action, rng: Rng, profs: Partial<Record<Prof, number>> = {}): BEvent[] {
  const ev: BEvent[] = [];
  if (!canUse(s, a)) return [{ t: 'msg', text: '無法使用' }];
  ACT9.taken = 0; ACT9.tele = false; ACT9.hp0 = s.hp; // cp9 (b)（自訂）; hp0: cp9-rc7 item 4
  let free = false;
  let noRegen = false;
  s.focusTurn = false;
  // CP5 r4 (暫定): bulwark 3-set rule (no riposte while defending) keys on the formed combo.
  const bulCp5 = !!(s.cp5 && s.mods?.combo.bulwark);
  // CP5 rc2 fix 1: consecutive-defend heal decay (×CP5.bulwarkDefDecay^n) applies as soon as any 磐石 buff is held — the r4
  // code gated it on the formed 3-set (combo.bulwark), so 1–2 piece bulwark builds (不動之盾+撕裂) healed in full every press.
  const bulDecay = !!(s.cp5 && (s.mods?.bulwarkN ?? 0) > 0);
  if (bulDecay && a.kind !== 'defend') s.defStreak = 0;
  switch (a.kind) {
    case 'attack': {
      const t = retarget(s, a.target);
      const dealt = physHit(s, rng, t, 1, ev);
      etProc9(s, rng, t, dealt, ev); // rc12e: Arcane Blow
      stylePassive(s, rng, t, dealt, ev);
      break;
    }
    case 'skill': {
      const t = retarget(s, a.target);
      const m = s.monsters[t]!;
      s.oc -= skillOc(s, a.id);
      if (s.mods?.freeSkill) s.mods.freeSkill = false;
      s.cooldowns[a.id] = skillCd(s, a.id) + 1;
      if (a.id === 'shieldBash') {
        physHit(s, rng, t, SK.shieldBash.multiplier, ev, '盾擊', 'crushing');
        if (m.hp > 0 && !stunResist9(m, ev, t)) { m.status.stun = SK.shieldBash.stunTicks + (s.mods?.bashStun ?? 0); ev.push({ t: 'status', to: t, text: `暈眩 ${m.status.stun} 回合（無法行動、無法迴避）` }); }
      } else if (a.id === 'vitalStrike') {
        const stunned = m.status.stun > 0;
        const dmg = physHit(s, rng, t, stunned ? SK.vitalStrike.multiplierVsStunned + (s.mods?.combo.bulwarkBlade ? 0.5 : 0) : SK.vitalStrike.multiplier, ev, stunned ? '要害！' : '要害打擊');
        if (m.hp > 0 && dmg > 0) {
          m.status.bleed = Math.max(m.status.bleed, Math.ceil((dmg * BLEED.damageFactor * (1 + (s.mods?.bleedMult ?? 0))) / VSB.ticks));
          m.status.bleedTurns = VSB.ticks;
          ev.push({ t: 'status', to: t, text: `流血：每回合 ${m.status.bleed}，持續 ${VSB.ticks} 回合` });
        }
      } else if (a.id === 'greatCleave') {
        // Skills.md:73 / findings/002 4.2: x10, always crits, can trigger Domino (the 2H style passive).
        stylePassive(s, rng, t, physHit(s, rng, t, SK.greatCleave.multiplier, ev, '巨力劈砍', s.d.damageType, 1), ev);
      } else if (a.id === 'concussiveStrike') {
        magicStrike(s, rng, t, SK.concussiveStrike.multiplier, ev);
        if (m.hp > 0 && m.status.stun <= 0 && !stunResist9(m, ev, t)) { m.status.stun = SK.concussiveStrike.stunTicks; ev.push({ t: 'status', to: t, text: `暈眩 ${m.status.stun} 回合（無法行動、無法迴避）` }); }
      } else if (a.id === 'rendingBlow') {
        // Skills.md:73: up to 5 targets, damage bypasses monster physical mitigation, then 3 stacks of Penetrated Armor (applied after the damage).
        for (const ti of areaOrder(s, t, SK.rendingBlow.targets)) {
          const mm = s.monsters[ti]!;
          physHit(s, rng, ti, SK.rendingBlow.multiplier, ev, '撕裂擊', s.d.damageType, undefined, true);
          if (mm.hp > 0) { mm.status.pa = Math.min(PA.maxStacks, (mm.status.pa ?? 0) + SK.rendingBlow.paStacks); mm.status.paTurns = PA_TURNS; ev.push({ t: 'status', to: ti, text: `破甲 ${mm.status.pa} 層（物理減傷 ×${1 - PA.perStack * mm.status.pa}，${PA_TURNS} 回合）` }); }
        }
      } else if (a.id === 'shatterStrike') {
        // Skills.md:75: up to 5 targets; a target with Penetrated Armor is stunned 5 ticks (an existing stun is not refreshed).
        for (const ti of areaOrder(s, t, SK.shatterStrike.targets)) {
          const mm = s.monsters[ti]!;
          const had = (mm.status.pa ?? 0) > 0 && (mm.status.paTurns ?? 0) > 0;
          physHit(s, rng, ti, SK.shatterStrike.multiplier, ev, '粉碎擊');
          if (mm.hp > 0 && had && mm.status.stun <= 0 && !stunResist9(mm, ev, ti)) { mm.status.stun = SK.shatterStrike.stunTicks; ev.push({ t: 'status', to: ti, text: `暈眩 ${mm.status.stun} 回合（無法行動、無法迴避）` }); }
        }
      } else {
        // Skills.md:61 / 103: x10 damage; on a target with Bleeding Wound below 25% HP it kills instantly (rc13; rc12 wrongly gated the skill on HP < 25%).
        if (m.status.bleedTurns > 0 && m.status.bleed > 0 && m.hp < m.maxHp * SK.mercifulBlow.executeBelowHpFraction) {
          const dmg = m.hp; m.hp = 0;
          ev.push({ t: 'hit', from: 'player', to: t, dmg, crits: 0, avoided: null, label: '慈悲一擊・處決' }); ev.push({ t: 'death', to: t });
        } else physHit(s, rng, t, SK.mercifulBlow.multiplier, ev, '慈悲一擊');
      }
      break;
    }
    case 'spell': {
      const def = SPELLS[a.id];
      const t0 = retarget(s, a.target);
      const cost = spellCost(s, a.id, t0); // rc12e 自訂: a multi-target spell is priced by its primary target
      s.mp -= cost;
      ev.push({ t: 'msg', text: `${def.zh}：消耗 ${cost} MP（剩 ${Math.floor(s.mp * 100) / 100}）` });
      const order = [t0, ...[t0 - 1, t0 + 1, t0 - 2, t0 + 2].filter((i) => s.monsters[i] && s.monsters[i]!.hp > 0)];
      for (const ti of order.slice(0, def.targets)) { const hp0 = s.monsters[ti]!.hp; spellHit(s, rng, ti, def, profs[def.school] ?? 0, ev); if (s.monsters[ti]!.hp < hp0) cmProc9(s, rng, ti, ev); }
      if (s.mods) s.mods.lastElem = def.element;
      s.used[def.school] = (s.used[def.school] ?? 0) + 1;
      break;
    }
    case 'item': {
      const f = ITEMS[`${a.id}Potion` as 'healthPotion'];
      s.potions[a.id]--;
      s.itemCd[a.id] = Math.max(a.id === 'health' && RULES.cp8 ? POT_FLOOR12M : 0, (a.id === 'health' ? (RULES.cp8 && RC22.potCd !== null ? RC22.potCd : HEALTH_POTION_CD) + potCd12h(s) : ITEM_CD) + (s.mods?.itemCd ?? 0)) + 1; if (a.id === 'health' && RULES.cp8) s.itemCd.health = Math.min(POT_CD_MAX12K, s.itemCd.health!); // rc12h（自訂）: deep boss potion pressure; rc12k（自訂）: total ≤ 8
      const res = f.resource as 'hp' | 'mp' | 'sp';
      const max = s.d[res];
      const before = s[res];
      s[res] = Math.min(max, s[res] + Math.round(max * f.fraction));
      ev.push({ t: 'heal', res, amount: s[res] - before, label: a.id === 'health' ? '生命藥水' : a.id === 'mana' ? '法力藥水' : '靈力藥水' });
      if (s.cp5 && a.id === 'health') cleanse(s, ev, '生命藥水');
      break;
    }
    case 'defend': {
      if (s.oc >= DEF.ocCost) {
        s.oc -= DEF.ocCost;
        const before = s.hp;
        const decay = bulDecay ? CP5.bulwarkDefDecay ** (s.defStreak ?? 0) : 1;
        s.hp = Math.min(s.d.hp, s.hp + Math.round(s.d.hp * DEF.hpRecover * (1 + (s.mods?.defHpPct ?? 0)) * decay));
        ev.push({ t: 'heal', res: 'hp', amount: s.hp - before, label: '防禦' });
      } else ev.push({ t: 'status', to: 'player', text: '防禦' });
      s.defendTurns = DEF.turns;
      if (s.cp5) cleanse(s, ev, '防禦');
      if (s.mods?.combo.bulwark) s.mods.counterReady = true;
      if (bulDecay) s.defStreak = (s.defStreak ?? 0) + 1;
      break;
    }
    case 'focus': {
      const focCost = s.mods?.focOcPct ? Math.round(FOC.ocCost * (1 + s.mods.focOcPct)) : FOC.ocCost;
      if (s.oc >= focCost) {
        s.oc -= focCost;
        const before = s.mp;
        s.mp = Math.min(s.d.mp, s.mp + Math.round(s.d.mp * FOC.mpRecover * (1 + (s.mods?.focMpPct ?? 0))));
        ev.push({ t: 'heal', res: 'mp', amount: s.mp - before, label: '專注' });
      } else ev.push({ t: 'status', to: 'player', text: '專注' });
      s.focusTurn = true;
      break;
    }
    case 'spirit': {
      s.spirit = !s.spirit;
      if (s.spirit) s.spiritUsed = true;
      ev.push({ t: 'spirit', on: s.spirit });
      free = true;
      noRegen = true;
      break;
    }
  }
  phaseShift(s, ev);
  if (alive(s).length === 0) { s.over = 'win'; return ev; }
  if (s.cp5 && s.hp <= 0) { s.over = 'lose'; return ev; } // reflected damage
  if (free) return ev;
  endOfPlayerTurn(s, ev, noRegen);
  monstersAct(s, rng, ev);
  if (s.hp <= 0) s.over = 'lose';
  else if (alive(s).length === 0) { phaseShift(s, ev); if (alive(s).length === 0) s.over = 'win'; } // a riposte can end the fight
  return ev;
}

function endOfPlayerTurn(s: BattleState, ev: BEvent[], noRegen: boolean): void {
  s.turn++;
  if (s.ow && s.ow.turns > 0) s.ow.turns--;
  for (const k of Object.keys(s.cooldowns) as SkillId[]) if (s.cooldowns[k] > 0) s.cooldowns[k]--;
  for (const k of Object.keys(s.itemCd) as PotionId[]) if (s.itemCd[k] > 0) s.itemCd[k]--;
  if (s.spirit) {
    if (s.sp >= spPerTurn(s) && s.oc >= SS.ocPerTurn) { s.sp -= spPerTurn(s); s.oc -= SS.ocPerTurn; }
    else { s.spirit = false; ev.push({ t: 'spirit', on: false }); }
  }
  s.regen = { hp: 0, mp: 0, sp: 0 };
  if (!noRegen) {
    // findings 002 §(B)4: per-tick battle regen. Reported as events so a spell's MP cost is not silently refilled.
    const mp0 = s.mp, sp0 = s.sp;
    s.mp = Math.min(s.d.mp, s.mp + 5 + s.d.attrs.wis / 25);
    s.sp = Math.min(s.d.sp, s.sp + 1 + Object.values(s.d.attrs).reduce((a, b) => a + b, 0) / 600);
    const r2 = (x: number) => Math.floor(x * 100) / 100;
    s.regen = { hp: 0, mp: r2(s.mp - mp0), sp: r2(s.sp - sp0) };
    if (r2(s.mp - mp0) > 0) ev.push({ t: 'heal', res: 'mp', amount: r2(s.mp - mp0), label: '自然回復' });
    if (r2(s.sp - sp0) > 0) ev.push({ t: 'heal', res: 'sp', amount: r2(s.sp - sp0), label: '自然回復' });
  }
  // rc12e: Ether Tap restore (2% Base_MP per stack per turn) and Coalesced Mana countdown. Base_MP = 10 + Lv + WIS (formulas.ts baseMp).
  if (s.et9 && s.et9.turns > 0) {
    const mp0 = s.mp; s.mp = Math.min(s.d.mp, s.mp + s.et9.stacks * STAFF9.etPct * baseMp(s.d.level, s.d.attrs.wis)); s.et9.turns--;
    const g = Math.floor((s.mp - mp0) * 100) / 100; if (g > 0) ev.push({ t: 'heal', res: 'mp', amount: g, label: '以太分流' });
  }
  if (s.cm9) for (const k of Object.keys(s.cm9)) if (s.cm9[+k]! > 0) s.cm9[+k]!--;
  s.mp = Math.floor(s.mp * 100) / 100;
  s.sp = Math.floor(s.sp * 100) / 100;
  s.monsters.forEach((m, i) => {
    if (m.hp > 0 && m.status.bleedTurns > 0) {
      m.hp = Math.max(0, m.hp - m.status.bleed);
      m.status.bleedTurns--;
      ev.push({ t: 'hit', from: 'player', to: i, dmg: m.status.bleed, crits: 0, avoided: null, label: '持續' });
      if (m.hp <= 0) ev.push({ t: 'death', to: i });
    }
  });
  if (s.cp5) {
    const p = s.cp5.pdot;
    // cp9 (b)（自訂）: DoT ticks count toward the boss-fight turn budget
    if (p.burnTurns > 0) { const x = Math.min(p.burn, budget9(s, ACT9.tele)); s.hp = Math.max(0, s.hp - x); ACT9.taken += x; p.burnTurns--; ev.push({ t: 'pdot', kind: 'burn', dmg: x }); }
    if (p.bleedTurns > 0) { const x = Math.min(p.bleed, budget9(s, ACT9.tele)); s.hp = Math.max(0, s.hp - x); ACT9.taken += x; p.bleedTurns--; ev.push({ t: 'pdot', kind: 'bleed', dmg: x }); }
    if (!p.burnTurns) p.burn = 0;
    if (!p.bleedTurns) p.bleed = 0;
  }
  phaseShift(s, ev);
  if (alive(s).length === 0) s.over = 'win';
}

/** CP5 boss signature turn (not drain). Returns true when the signature used the boss's action. */
function sigTurn(s: BattleState, m: CM, i: number, ev: BEvent[]): boolean {
  const per = (base: number) => Math.max(2, base - (m.enraged ? 1 : 0));
  if (m.sig === 'summon' || m.sig === 'thorns') {
    if (m.sigPending) {
      m.sigPending = false;
      if (m.sig === 'thorns') { m.thornTurns = thornsTurnsOf(m) /* rc12an（自訂） */; CP5_STAT.thornsOn++; ev.push({ t: 'status', to: i, text: `尖刺盾展開（${m.thornTurns} 回合）` }); return false; }
      const minions = s.monsters.filter((x) => x.hp > 0 && (x as CM).summoned).length;
      const c = m.reserve?.shift();
      if (c && minions < CP5.summonMax && alive(s).length < CP5.maxMonsters) { s.monsters.push(c); ev.push({ t: 'status', to: s.monsters.length - 1, text: `援軍 ${c.name} 出現` }); return true; }
      return false;
    }
    m.sigTurns = (m.sigTurns ?? 0) + 1;
    if (m.sigTurns % per(m.sig === 'summon' ? CP5.summonEvery : m.thornsEvery12am ?? CP5.thornsEvery /* rc12am（自訂） */) === 0) { m.sigPending = true; ev.push({ t: 'sig', from: i, sig: m.sig, text: SIG_TEXT[m.sig].tele }); }
    return false;
  }
  m.sigTurns = (m.sigTurns ?? 0) + 1;
  if (m.sigTurns % per(CP5.shieldEvery) === 0) {
    rotateShield(m, i, ev);
    if (CP5.pulseMult > 0) { m.pulseNext = true; ev.push({ t: 'sig', from: i, sig: 'shield', text: SIG_TEXT.shield.tele }); }
  }
  return false;
}
/** 深淵之王: rotate fire → cold → elec → wind. Shield element spec +75, breach (next) -50, others back to base. */
export function rotateShield(m: CM, i: number, ev: BEvent[]): void {
  const o = CP5.shieldOrder;
  m.specBase ??= { ...m.spec };
  const k = m.shieldEl ? (o.indexOf(m.shieldEl) + 1) % o.length : 0;
  m.spec = { ...m.specBase };
  m.shieldEl = o[k]!; m.breachEl = o[(k + 1) % o.length]!;
  m.spec[m.shieldEl] = CP5.shieldSpec; m.spec[m.breachEl] = CP5.breachSpec;
  const Z: Record<string, string> = { fire: '火', cold: '冰', elec: '雷', wind: '風' };
  ev.push({ t: 'sig', from: i, sig: 'shield', text: `深淵之王展開 ${Z[m.shieldEl]} 之盾，破綻：${Z[m.breachEl]}` });
}
/** CP5 on-hit: vampire strike heal, 嗜血 heal + bleed, 烈焰 burn. */
function cp5OnHit(s: BattleState, m: CM, i: number, dmg: number, drain: boolean, ev: BEvent[], defending = false): void {
  const heal = (f: number, t: string) => { const h = Math.min(m.maxHp - m.hp, Math.round(dmg * f)); if (h > 0) { m.hp += h; ev.push({ t: 'status', to: i, text: `${t} +${h}` }); } };
  if (drain) { CP5_STAT.drainHits++; heal(CP5.drainFrac * (RULES.cp8 && CP9.on && defending ? CP9.drainDef : 1), defending && RULES.cp8 && CP9.on && CP9.drainDef < 1 ? '吸血（防禦減半）' : '吸血'); } // cp9-rc4 (C1)（自訂，暫定）: D halves the lifesteal
  const p = s.cp5!.pdot;
  if (m.affixes?.includes('leech')) {
    heal(CP5.leechFrac, '嗜血');
    p.bleed = Math.max(p.bleed, Math.ceil(dmg * CP5.bleed.frac)); p.bleedTurns = CP5.bleed.turns;
    ev.push({ t: 'status', to: 'player', text: `流血：每回合 ${p.bleed}，${p.bleedTurns} 回合` });
  }
  if (m.affixes?.includes('flame')) {
    p.burn = Math.max(p.burn, Math.ceil(dmg * CP5.burn.frac)); p.burnTurns = CP5.burn.turns;
    ev.push({ t: 'status', to: 'player', text: `燃燒：每回合 ${p.burn}，${p.burnTurns} 回合` });
  }
}

/** CP5: attach battle state (flag on). Starts the 深淵之王 shield. Returns the opening events. */
export function armCp5(s: BattleState, pdot?: PDot): BEvent[] {
  s.cp5 = { pdot: pdot ? { ...pdot } : emptyDot() };
  const ev: BEvent[] = [];
  s.monsters.forEach((m, i) => { if ((m as CM).sig === 'shield') rotateShield(m as CM, i, ev); });
  // CP8 P1 (暫定): boss battles open already in Spirit Stance when it can be used (a naive player never presses the toggle).
  if (RULES.cp8 && CP8.bossSpirit && !s.spirit && s.monsters.some((m) => m.rank === 'boss') && canUse(s, { kind: 'spirit' })) { s.spirit = true; s.spiritUsed = true; ev.push({ t: 'spirit', on: true }); }
  return ev;
}

/** cp9-rc8 QA (c) diag（自訂，sim only）: boss wind-up on the boss turn right after one of its telegraphed hits landed (windHitCd bypass). */
/** cp9-rc8 備案實驗（自訂，僅 sim，預設關）: SIM_ARCINT=1 → a boss whose wind-up was interrupted by an arcane cold/elec stun skips the post-hit lock on its next telegraphed hit. */
/** cp9-rc9 item 2（自訂）: minions (non-boss) get the same post-hit wind-up lock (CP9.windHitCd) after their own telegraphed hit. */
/** cp9-rc9 step 1（自訂，製作人定案）: ablation showed the minion lock alone lifted arcane mr 79→94–99 → reverted; minions never use windHitCd. */
const MIN9 = false;
/** cp9-rc9 item 4 diag（自訂，僅 sim）: SIM_NOEXTRA9=1 → estimate without item 1's DoT/reflect (before/after comparison). */
const NOEXTRA9 = !!(globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.SIM_NOEXTRA9;
const ARCINT9 = !!(globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.SIM_ARCINT;
export const WIND9 = { hits: 0, viol: 0, minHits: 0, minViol: 0, minion: 0, ex: [] as string[] };
function wind9diag(s: BattleState, ev: BEvent[], e0: number): void {
  const nw = ev.slice(e0) as (BEvent & { from?: number | string; label?: string; to?: unknown; t: string })[];
  s.monsters.forEach((m0, i) => {
    const m = m0 as CM & { hit9?: boolean }; const boss = m.rank === 'boss';
    const hitNow = nw.some((e) => e.t === 'hit' && e.from === i && e.to === 'player' && /重擊|脈衝|蓄力一擊/.test(e.label ?? ''));
    const wind = nw.find((e) => (e.t === 'charge' || (e.t === 'sig' && !/召喚|援軍|尖刺/.test(String((e as { text?: string }).text)) && e.sig !== 'summon' && e.sig !== 'thorns')) && e.from === i);
    if (m.hit9 && wind && !boss) WIND9.minViol++; if (m.hit9 && wind && boss) { WIND9.viol++; if (WIND9.ex.length < 8) WIND9.ex.push(`turn ${s.turn} ${wind.t} ${JSON.stringify(wind).slice(0, 80)} windCd=${m.windCd} n=${s.monsters.length} stun=${m.status.stun} phases=${(m as { phases?: number }).phases}`); }
    if (boss && m.hit9 && !wind && nw.some((e) => e.t === 'charge' && e.from !== i)) WIND9.minion++;
    if (hitNow) { if (boss) WIND9.hits++; else WIND9.minHits++; }
    m.hit9 = hitNow;
  });
}
if ((globalThis as { process?: { env?: Record<string, string | undefined>; on?: (e: string, f: () => void) => void } }).process?.env?.SIM_WIND9) (globalThis as unknown as { process: { on: (e: string, f: () => void) => void } }).process.on('exit', () => console.error('WIND9', JSON.stringify(WIND9)));
/** cp8-rc4 diagnostic: worst single monster round (fraction of max HP) since the last reset, with its hits. */
export const RDMG = { max: 0, raw: 0 /* cp8-rc5 injury p95: same round before CP8.turnCap */, clip: 0, hits: [] as Record<string, unknown>[], av: {} as Record<string, number> };
function monstersAct(s: BattleState, rng: Rng, ev: BEvent[]): void {
  const hits: Record<string, unknown>[] = [], h0 = s.hp;
  RDMG.clip = 0;
  const e0 = ev.length; monstersAct0(s, rng, ev, hits); wind9diag(s, ev, e0);
  const f = (h0 - s.hp) / s.d.hp;
  RDMG.raw = Math.max(RDMG.raw, f + RDMG.clip / s.d.hp);
  if (f > RDMG.max) { RDMG.max = f; RDMG.hits = hits; RDMG.av = { hp: s.d.hp, evade: s.d.evade, parry: s.d.parry, block: s.d.block, physMit: s.d.physMit, magMit: s.d.magMit }; }
}
function monstersAct0(s: BattleState, rng: Rng, ev: BEvent[], hits: Record<string, unknown>[]): void {
  if (s.over) return;
  if (RULES.cp8 && CP9.on && RUN12Z.tiredAt > 0 && s.turn > RUN12Z.tiredAt && !s.monsters.some((m) => m.rank === 'boss')) for (const m of s.monsters) if (!(m as { tired12z?: boolean }).tired12z) { (m as { tired12z?: boolean }).tired12z = true; (m as { hitCap12m?: number }).hitCap12m = Math.min((m as { hitCap12m?: number }).hitCap12m || 1, RUN12Z.tiredCap); } // rc12z 3（自訂）: 一般戰長戰敵人疲憊
  const defending = s.defendTurns > 0;
  if (RULES.cp8 && CP9.on && CP9.defCap > 0 && defending && s.hp === 1) s.stand9 = true; // cp9-rc7 item 4（自訂）: the 1-HP 防禦保命 is spent
  let ripostes = 0, counters = 0;
  const lockOn12ab = RULES.cp8 && CP9.on && RUN12AB.chgLock > 0, locked12ab = lockOn12ab && (s.chgLock12ab ?? 0) > 0; if (lockOn12ab) s.chgLock12ab = 0; let started12ab = false; // rc12ab 1（自訂）
  const chgCap12ab = RULES.cp8 && CP9.on && RUN12AB.chgBudget > 0 && !s.monsters.some((e) => e.rank === 'boss') ? Math.floor(RUN12AB.chgBudget * s.d.hp) : Infinity; let chgTook12ab = 0, chgN12ab = 0; // rc12ab 1（自訂）: 一般/精英戰每回合蓄力傷害預算
  const bw1x9 = RULES.cp8 && CP9.on && CP9.bwOpt === 2 && defending; // cp9-rc8 (c)2 option ii（自訂）: ≤1 counter per defending turn
  const defBonus = RULES.cp8 && defending && (s.mods?.combo.bulwark || (s.d.style === 'oneHand' && s.d.block > 0)) ? CP8.bulwarkDefCounter : 0; // bulwark = 1H + shield layout (or the bulwark combo) // cp8-rc8 P2-1 自訂，非原版
  // CP8 P5 (暫定): the monsters' hits in one round add up to at most CP8.turnCap × max HP (multi-monster burst, cp7 d20/d23 724/1034).
  const hp0 = s.hp, cap = Math.min(RULES.cp8 && CP8.turnCap > 0 ? CP8.turnCap * s.d.hp : Infinity, budget9(s, (ACT9.tele = s.monsters.some(windingUp)))); let took9 = 0; // cp9 (b)（自訂）: boss-fight burst ≤ 50% telegraphed / 30% plain
  s.monsters.forEach((m0, i) => {
    const m = m0 as CM;
    if (m.hp <= 0 || s.hp <= 0) return;
    if (s.cp5) { // rc11b item 2: expiry lines (QA could not tell when the 尖刺盾 / 鐵壁 ended)
      if (m.thornTurns && --m.thornTurns === 0) ev.push({ t: 'status', to: i, text: '尖刺盾消失了（物理攻擊不再反彈）' });
      if (m.ironTurns && --m.ironTurns === 0) ev.push({ t: 'status', to: i, text: '鐵壁消失了' }); }
    if ((m.status.paTurns ?? 0) > 0 && --m.status.paTurns! <= 0) m.status.pa = 0;
    const lock9 = (m.windCd ?? 0) > 0; if (lock9) m.windCd!--; // cp9-rc7 items 2/3（自訂）: wind-up lockout (counts every boss turn, stunned or not)
    if ((m.stunImm9 ?? 0) > 0 && m.status.stun <= 0) m.stunImm9!--; // cp9-rc8 (c)1（自訂）: stun-immunity countdown (boss turns)
    if (m.status.stun > 0) {
      m.status.stun--;
      if (ARCINT9 && m.arcStun9 && (m.heavyNext || m.pulseNext || m.drainNext || m.charge > 0)) m.int9 = true; // cp9-rc8 備案實驗（自訂，僅 sim，預設關）
      if (m.status.stun <= 0) m.arcStun9 = false;
      if (m.status.stun <= 0 && stunImmOn9(m)) m.stunImm9 = CP9.stunImm; // cp9-rc8 (c)1（自訂）: a boss whose stun just ended resists stuns for CP9.stunImm turns
      if (m.sig === 'summon' && m.sigPending) { m.sigPending = false; ev.push({ t: 'status', to: i, text: '召喚被打斷！' }); }
      if (m.sig === 'drain' && m.drainNext) { m.drainNext = false; m.charge = 0; ev.push({ t: 'status', to: i, text: '吸血重擊被打斷！' }); }
      if (m.pulseNext) { m.pulseNext = false; ev.push({ t: 'status', to: i, text: '元素脈衝被打斷！' }); }
      if (m.heavyNext) { m.heavyNext = false; ev.push({ t: 'status', to: i, text: '蓄力一擊被打斷！' }); }
      if (RULES.cp8 && CP9.on && CP9.stunAll && m.charge > 0) { m.charge = 0; ev.push({ t: 'status', to: i, text: '蓄力被打斷！' }); } // cp9-rc5 (1)（自訂）
      return;
    }
    const may12ab = (): boolean => !lockOn12ab || m.rank === 'boss' || !(locked12ab || started12ab || s.monsters.some((e, j) => j !== i && windingUp(e))); // rc12ab 1（自訂）
    let held12ab = false; // rc12ab 1（自訂）: 被蓄力鎖擋下的怪改普攻，單擊 ≤ RUN12AB.heldHit × maxHP（不可變成未預告大招）
    let mult = 1;
    let label: string | undefined;
    let drain = false;
    let el = m.elemAttack;
    if (m.rank === 'boss' && m.pulseNext && m.charge === 0) { m.pulseNext = false; mult = CP5.pulseMult; el = m.shieldEl; label = '元素脈衝！'; }
    else if (m.rank === 'boss') {
      if (m.charge > 0) { mult = BOSS_CHARGE_MULT; m.charge = 0; label = '重擊！'; if (m.drainNext) { m.drainNext = false; drain = true; mult = CP5.drainMult; label = '吸血重擊！'; } }
      else if (++s.bossTurns % (m.enraged ? BOSS_ENRAGED_EVERY : (m as { chargeEvery12k?: number }).chargeEvery12k || RC12.chargeEvery || BOSS_CHARGE_EVERY) === 0 && !lock9) {
        m.charge = 1;
        if (m.sig === 'drain' && (m.charges = (m.charges ?? 0) + 1) % CP5.drainEvery === 0) { m.drainNext = true; CP5_STAT.drainTele++; ev.push({ t: 'charge', from: i, drain: true }); ev.push({ t: 'sig', from: i, sig: 'drain', text: SIG_TEXT.drain.tele }); }
        else ev.push({ t: 'charge', from: i });
        return;
      } else if (m.sig && m.sig !== 'drain' && !(lock9 && m.sig === 'shield') && sigTurn(s, m, i, ev)) return; // cp9-rc7（自訂）: 脈衝 wind-up also locked
    } else if (s.cp5 && m.affixes?.includes('berserk')) {
      if (!m.enraged && m.hp < m.maxHp * 0.5) { m.enraged = true; m.ownTurns = 0; ev.push({ t: 'status', to: i, text: '狂戰：狂暴！' }); }
      if (m.enraged) {
        if (m.charge > 0) { mult = BOSS_CHARGE_MULT; m.charge = 0; label = '重擊！'; }
        else if ((m.ownTurns = (m.ownTurns ?? 0) + 1) % BOSS_ENRAGED_EVERY === 0 && !(lock9 && MIN9) && may12ab()) { /* cp9-rc9 item 2（自訂） */ m.charge = 1; started12ab = true; ev.push({ t: 'charge', from: i }); return; }
      }
    }
    // rc9 P0-1（自訂，非原版，暫定）: a boss / elite plain hit estimated ≥ CP8.bigTele × max HP winds up for 1 round first.
    // cp8-rc10 P0-3: every rank (rc9 skipped normal monsters — the d26 frost caster hit 462 ≈ 50% unannounced), and judged on the
    // largest possible hit (top roll × monster crit), not the mean, so no unannounced single hit can reach bigTele × max HP.
    if (RULES.cp8 && CP8.bigTele > 0 && mult === 1 && !label) {
      if (m.heavyNext) { m.heavyNext = false; label = '蓄力一擊！'; }
      else if (!(lock9 && (m.rank === 'boss' || MIN9)) && !(m as { noWind12y?: boolean }).noWind12y /* rc12y r2（自訂） */ && !(m as { tired12z?: boolean }).tired12z /* rc12z 3（自訂） */ && worstHit(s, m, defending) >= CP8.bigTele * s.d.hp && (may12ab() || !(held12ab = true))) { m.heavyNext = true; started12ab = true; ev.push({ t: 'charge', from: i }); return; }
    }
    if (RULES.cp8 && CP9.on && CP9.windHit && CP9.windCd > 0 && (m.rank === 'boss' || MIN9) && (mult !== 1 || label)) { if (ARCINT9 && m.int9) m.int9 = false; else m.windCd = CP9.windHitCd; } // cp9-rc8 item 1（自訂）: post-hit lock 2→1 turn (revive keeps CP9.windCd = 2)
    // cp9-rc7 item 2（自訂）: a telegraphed hit landed → no new wind-up for windCd turns
    const zero = s.focusTurn;
    const r = resolveHit(rng, {
      raw: m.adb * mult * (m.elemAttack ? CP5.frostMult : 1), magic: false, acc: m.acc,
      evade: zero ? 0 : s.d.evade, parry: zero ? 0 : s.d.parry, block: zero ? 0 : s.d.block, resist: 0,
      critChance: 0, critMod: 0, flatCrit: { chance: MCRIT.critChance + (m.critBonus ?? 0), bonus: MCRIT.critDamageBonus },
      mit: 1 - (1 - (el ? s.d.magMit : s.d.physMit)) * (defending ? defFactor(mult > 1 || label === '蓄力一擊！') : 1), spec: s.d.specMit[el ?? m.attackType], // cp9-rc5 (1)（自訂）
    });
    const hc9 = hitCap9(s, m, mult, !!label); // rc12p（自訂）: the ONE single-hit cap (shared with chargeEstimate → preview and ★)
    const chg12ab = mult !== 1 || !!label;
    const dmg = Math.min(r.avoidMult > 0 ? r.damage : 0, hc9, Math.max(0, Math.floor(cap - Math.max(hp0 - s.hp, took9))), chg12ab ? Math.max(0, chgCap12ab - chgTook12ab) : Infinity, held12ab ? Math.floor(RUN12AB.heldHit * s.d.hp) : Infinity);
    if (chg12ab) { chgTook12ab += dmg; if (dmg > 0) chgN12ab++; if (lockOn12ab) s.chgLock12ab = 1; } // rc12ab 1（自訂）: 任何蓄力一擊（含首領）命中後下一回合非首領不得起手
    s.hp = Math.max(0, s.hp - dmg); took9 += dmg; ACT9.taken += dmg; // cp9 (b): reflect / burn / bleed later this act share the budget;（自訂）: count hits, not net HP (mid-round heals no longer reopen the cap)
    RDMG.clip += (r.avoidMult > 0 ? r.damage : 0) - dmg;
    hits.push({ rank: m.rank, raw: Math.round(m.adb * mult), label, avoided: r.avoided, avoidMult: r.avoidMult, crit: r.crits, mit: +(1 - (1 - (el ? s.d.magMit : s.d.physMit)) * (defending ? defFactor(mult > 1 || label === '蓄力一擊！') : 1)).toFixed(3), spec: s.d.specMit[el ?? m.attackType], dmg, def: defending });
    ev.push({ t: 'hit', from: i, to: 'player', dmg, crits: r.crits, avoided: r.avoided, label, ...(el ? { element: el } : {}) });
    if (s.cp5 && dmg > 0) cp5OnHit(s, m, i, dmg, drain, ev, defending);
    // rc12 2b（自訂，sim 開關 SIM_RC12_DCOUNTER，預設關）: D against a boss telegraph still deals adb×K (counterAttack-style physical hit).
    if (RC12.dCounter > 0 && defending && m.rank === 'boss' && (mult > 1 || label) && s.hp > 0 && m.hp > 0) {
      const rc = resolveHit(rng, { raw: s.d.adb * RC12.dCounter, magic: false, acc: s.d.physAcc, evade: 0, parry: 0, block: 0, resist: 0, critChance: 0, critMod: 0, mit: ironMit(m, m.physMit), spec: m.spec[s.d.damageType] / 100 });
      m.hp = Math.max(0, m.hp - rc.damage);
      ev.push({ t: 'hit', from: 'player', to: i, dmg: rc.damage, crits: 0, avoided: null, label: '防禦反擊', weak: false, spirit: s.spirit });
      if (m.hp <= 0) ev.push({ t: 'death', to: i });
    }
    if (STYLE_PASSIVES.on && s.d.style === 'oneHand' && (r.avoided === 'parry' || r.avoided === 'block') && !(bw1x9 && counters + ripostes >= 1) && s.hp > 0 && m.hp > 0 && counterAttack(s, rng, i, counters, ev, defBonus, (m.rank === 'boss' || CP9.bwOpt === 1) && RULES.cp8 && CP9.on ? CP9.bwdcBoss : 1)) counters++;
    // Decision 2026-10-25 #1: bulwark combo riposte after a block/evade/parry, a normal physHit at a 暫定 multiplier.
    if (s.mods?.combo.bulwark && !(bw1x9 && counters + ripostes >= 1) && !(s.cp5 && defending && CP5.bulwarkNoRiposteDef && !defBonus) && r.avoided && r.avoided !== 'resist' && s.hp > 0 && m.hp > 0 && ripostes++ < BULWARK_RIPOSTE.perTurn + defBonus) {
      const keep = s.mods.counterReady; s.mods.counterReady = false;
      physHit(s, rng, i, BULWARK_RIPOSTE.mult * (RULES.cp8 && CP9.on && ripostes > BULWARK_RIPOSTE.perTurn && (m.rank === 'boss' || CP9.bwOpt === 1) ? CP9.bwdcBoss : 1), ev, '反擊'); // cp9-rc8 item 2（自訂）: the bulwarkDefCounter extra riposte deals ×bwdcBoss vs bosses
      s.mods.counterReady = keep;
    }
    for (const p of s.d.armorProfs) s.used[p] = (s.used[p] ?? 0) + 1;
  });
  if (CP9.saveOnce && defending && boss9(s) && s.hp === 1 && ACT9.taken < ACT9.hp0) s.used9 = true; // cp9-rc8（自訂）: survived a defended act at 1 HP → save spent for this fight
  if (s.stand9 && !defending && ACT9.taken === 0) s.stand9 = false; // cp9-rc7 item 4（自訂）: a non-defending act that took no damage (stun / evade / kill) re-arms the 1-HP 防禦保命
  s.chgRun12ab = chgN12ab > 0 ? (s.chgRun12ab ?? 0) + 1 : 0; s.chgRunMax12ab = Math.max(s.chgRunMax12ab ?? 0, s.chgRun12ab); // rc12ab（自訂）: 連續吃到蓄力一擊的回合數（驗收用）
  if (s.defendTurns > 0) s.defendTurns--;
}

/** rc19 (e)（製作人要求，自訂，非原版）: death-screen hint for a non-charged death. A last hit ≥ 15% of max HP is never
 *  called 「被慢慢磨光」. topDmg = biggest single hit of the last turns, lastDmg = the killing hit. */
export const DEATH_BIG_LAST = 0.15;
/** rc20 item 3: damage in the last 2 enemy turns at or above this share of max HP counts as a burst death, never "slowly worn down". 暫定（自訂，非原版） */
export const DEATH_BURST_2T = 0.5;
/** cp9 (d) bug 1（自訂）: all damage the player took from one act() — enemy hits, reflects AND player burn/bleed ticks (pdot).
 *  rc22 counted only 'hit' events, so a turn with a DoT tick showed less than the HP lost (blade8 -240 @ 263, bulwark8 -188 @ 214). */
export function turnDamage(ev: BEvent[]): number {
  return ev.reduce((t, e) => t + (e.t === 'hit' && e.to === 'player' ? e.dmg : e.t === 'pdot' ? e.dmg : 0), 0);
}
/** cp9 (d) bug 2（自訂）: the charged hit the death advice names. The killing hit wins when it was charged; otherwise the latest
 *  charged hit of the last 2 turns (rc22 took the first one, so a mid-turn charger was named instead of the killer). */
export function deathCharge<T extends { charged: boolean }>(h2: T[], last: T): T | undefined {
  return last.charged ? last : [...h2].reverse().find((x) => x.charged);
}
/** cp9-rc3 bug 5（自訂，暫定）: one concrete, never-empty death tip from the potion state and the killing hit (bulwark4: no tip; bulwark6/8: generic). */
export function deathTip(o: { lastDmg: number; maxHp: number; reflect?: boolean; pots: number; potCd: number; charged?: boolean }): string {
  const pct = Math.round((o.lastDmg / Math.max(1, o.maxHp)) * 100);
  if (o.reflect) return `致命的是你自己攻擊時的反傷（${o.lastDmg}，${pct}%）：HP 低於反傷值的兩倍時，先喝藥或改打別的怪，不要再普攻有反傷的敵人。`;
  if (o.pots > 0 && o.potCd > 0) return `藥水沒用完，是還在冷卻（剩 ${o.pots} 瓶，冷卻還要 ${o.potCd} 回合）：HP 高時不要連喝，HP ≤ ${Math.min(100, pct * 2)}% 時要確定藥水已冷卻好；冷卻中改用打斷技能（暈眩）、S·靈動架勢 或 D·防禦。`; // cp9-rc5 bug 2（自訂，暫定）; rc10 item 0（自訂）: cooldown → stun / S / D
  if (o.pots > 0) return `倒下時還剩 ${o.pots} 瓶生命藥水：最後一擊 ${pct}%，HP 低於 ${Math.min(100, pct * 2)}% 時就按 Z（藥水冷卻中則改用打斷技能（暈眩）、S·靈動架勢 或 D·防禦）。`; // rc10 item 0（自訂）
  if (o.charged) return `生命藥水已用完，最後是蓄力大招（${pct}%）：看到 ⚠ 蓄力就按 D·防禦，出發前多買藥水。`;
  return `生命藥水已用完：出發前多買藥水，或 HP 低於一半時在休息點回復、撤退。`;
}
/** cp9-rc5 bug 1（自訂，暫定）: the death headline is the lethal turn's total damage (same number as the turn log "第 N 回合 -X"),
 *  not the single last hit (oc8: headline 97 / 13% while the turn was -375 / 50%). The killing hit is named alongside. */
export function deathHeadline(recent: { turn: number; taken: number }[], last: { who: string; label?: string; dmg: number; charged: boolean }, maxHp: number, esc: (x: string) => string = (x) => x): string {
  const t = recent[recent.length - 1]!, pct = Math.round((t.taken / Math.max(1, maxHp)) * 100);
  const by = `${last.charged ? '（蓄力大招）' : ''}${esc(last.who)}${last.label ? ' ' + esc(last.label) : ''}`;
  return `死因：第 ${t.turn} 回合共受 ${t.taken} 傷害（佔最大 HP ${pct}%），最後一擊是 ${by} ${last.dmg}`;
}
export function deathHint(topDmg: number, lastDmg: number, maxHp: number, last2Taken = 0): string {
  if (last2Taken >= maxHp * DEATH_BURST_2T) return `最後兩回合共受 ${last2Taken} 傷害（佔最大 HP ${Math.round((last2Taken / maxHp) * 100)}%）：兩回合內就會被打穿，HP 低於這個數字前就先喝藥或防禦。`;
  if (topDmg >= maxHp * 0.3) return '單擊佔最大 HP 三成以上：HP 低於這個數字前就先喝藥或撤退。';
  if (lastDmg >= maxHp * DEATH_BIG_LAST) return `最後一擊佔最大 HP ${Math.round((lastDmg / maxHp) * 100)}%（≥ ${DEATH_BIG_LAST * 100}%）：HP 低於這一擊的兩倍前就先喝藥或防禦。`;
  return 'HP 被慢慢磨光：HP 剩一半時就喝藥，或在休息點回復後再前進。';
}

/** rc12c item 1–2（製作人 (c)/(b)，自訂）: the ONE preferred key per turn. The UI shows it in the status bar, the 決策 line and as the only
 *  ★ button; the sim's 'primary' policy (SIM_POLICY=primary) presses exactly this action. Order:
 *  1. a telegraph is winding up or HP is in danger → the first usable key of chargeAdvice (the same text the 決策 line explains);
 *  2. HP danger with the potion unusable → S (guardHint);
 *  3. the hinted skill (turnHints.skill) → Q/W/E; 4. staff: the hinted spell → 1–5; 5. A (quickAttack: staff A may be a quick-cast). */
export type PrimaryKey = { key: string; label: string; action: Action; why: string; src: 'advice' | 'guard' | 'skill' | 'spell' | 'attack' };
/** rc12d diag（自訂，僅統計，不改行為）: which key primaryKey returned and, for staff users, why no spell (1–5) was chosen. */
export const PK_DIAG = { on: false, key: {} as Record<string, number>, spellWhy: {} as Record<string, number> };
export function primaryKey(s: BattleState, target: number): PrimaryKey {
  const r = primaryKey0(s, target);
  if (PK_DIAG.on) { PK_DIAG.key[r.key] = (PK_DIAG.key[r.key] ?? 0) + 1;
    if (s.d.style === 'staff' && !/^[1-6]$/.test(r.key)) { const w = spellWhy9(s, target, r); PK_DIAG.spellWhy[w] = (PK_DIAG.spellWhy[w] ?? 0) + 1; } }
  return r;
}
function spellWhy9(s: BattleState, target: number, r: PrimaryKey): string {
  if (r.src !== 'attack') return `pre-empted:${r.src}${turnHints(s, target).spell ? '+spellHint' : ''}`;
  if (quickAttack(s, target).kind !== 'spell') return s.d.style !== 'staff' ? `A-not-spell:style=${s.d.style}` : s.locked?.spell ? 'A-not-spell:locked' : `A-not-spell:mp<${spellCost(s, 'fiery')} ${Math.floor(s.mp)}/${s.d.mp}`;
  const ids = (Object.keys(SPELLS) as SpellId[]).filter((id) => canUse(s, { kind: 'spell', id, target }));
  if (ids.length <= 1) return 'only-quick-castable';
  const q = spellValue(s, (quickAttack(s, target) as { id: SpellId }).id, target), b = Math.max(...ids.map((id) => spellValue(s, id, target)));
  return b <= q ? 'fiery-best' : b <= q * (1 + SPELL_HINT_EDGE) ? 'within-edge' : 'mp-per-cost';
}
/** rc12j item 2: the usable + affordable spell with the highest spellValue (shared by ★ in the UI and SIM_POLICY=primary). */
export function bestSpell12j(s: BattleState, target: number): SpellId | undefined {
  let best: SpellId | undefined, v = -Infinity;
  for (const id of Object.keys(SPELLS) as SpellId[]) if (canUse(s, { kind: 'spell', id, target })) { const x = spellValue(s, id, target); if (x > v) { v = x; best = id; } }
  return best;
}
function primaryKey0(s: BattleState, target: number): PrimaryKey {
  // rc12k item 3（自訂）: target reflects lethally → ★ switches to a live foe it can hit safely (UI and SIM_POLICY=primary share this).
  if (reflectLethal9(s, target)) { const alt = s.monsters.findIndex((m, i) => i !== target && m.hp > 0 && !reflectLethal9(s, i));
    if (alt >= 0) { const r = primaryKey0(s, alt); if (r.action.kind !== 'defend' && r.action.kind !== 'item' && r.action.kind !== 'spirit') return { ...r, why: `改打${s.monsters[alt]!.name ?? '其他敵人'}（攻擊${s.monsters[target]!.name ?? '目標'}的反傷可能致命）；${r.why}` }; } }
  const th = turnHints(s, target), adv = th.adv, kit = skillKit(s), spells = Object.keys(SPELLS) as SpellId[];
  const qa = (): PrimaryKey => ({ key: 'A', label: 'A·攻擊', action: quickAttack(s, target), why: '普通攻擊', src: 'attack' });
  const fromKey = (k: string): Omit<PrimaryKey, 'why' | 'src'> | null => {
    if (k === 'A') { const a = qa(); return { key: a.key, label: a.label, action: a.action }; }
    if (k === 'D') return canUse(s, { kind: 'defend' }) ? { key: 'D', label: 'D·防禦', action: { kind: 'defend' } } : null;
    if (k === 'Z') return canUse(s, { kind: 'item', id: 'health' }) ? { key: 'Z', label: 'Z·生命藥水', action: { kind: 'item', id: 'health' } } : null;
    if (k === 'S') return !s.spirit && canUse(s, { kind: 'spirit' }) ? { key: 'S', label: 'S·靈動架勢', action: { kind: 'spirit' } } : null;
    const m = /^([QWE])·/.exec(k); const id = m ? kit['QWE'.indexOf(m[1]!)] : undefined;
    return id && canUse(s, { kind: 'skill', id, target }) ? { key: m![1]!, label: `${m![1]}·${SKILLS[id].zh}`, action: { kind: 'skill', id, target } } : null;
  };
  const showDecide = !!adv && !s.over && (th.danger || s.monsters.some((m) => windingUp(m)));
  // rc12k（自訂）: ★ accounts for the potion cooldown — HP in danger, potion unusable, S ready → S before offensive advice (D advice still wins).
  if (RULES.cp8 && guardHint(s) && !(showDecide && adv!.keys.find((k) => fromKey(k)) === 'D')) return { key: 'S', label: 'S·靈動架勢', action: { kind: 'spirit' }, why: `HP 危險、藥水冷卻中（還剩 ${s.itemCd.health ?? 0} 回合）：靈動架勢`, src: 'guard' };
  if (showDecide) for (const k of adv!.keys) { const p = fromKey(k); if (p) return { ...p, why: adv!.text, src: 'advice' }; }
  if (RULES.cp8 && guardHint(s)) return { key: 'S', label: 'S·靈動架勢', action: { kind: 'spirit' }, why: 'HP 危險、藥水不能用：靈動架勢', src: 'guard' };
  if (th.skill) { const i = kit.indexOf(th.skill); return { key: 'QWE'[i]!, label: `${'QWE'[i]}·${SKILLS[th.skill].zh}`, action: { kind: 'skill', id: th.skill, target }, why: SKILLS[th.skill].desc, src: 'skill' }; }
  // rc12j item 1/2（自訂）: staff ★ — Arcane Blow on a coalesced target (Ether Tap), else the best affordable spell, never a bare 「普通攻擊」.
  if (RULES.cp8 && s.d.style === 'staff') {
    if (staffBlow12j(s, target) && canUse(s, { kind: 'attack', target })) return { key: 'A', label: 'A·秘法打擊', action: { kind: 'attack', target }, why: '目標魔力合流中：秘法打擊可觸發以太分流', src: 'attack' };
    if (!th.spell) { const best = bestSpell12j(s, target); if (best) { const i = spells.indexOf(best); return { key: String(i + 1), label: `${i + 1}·${SPELLS[best].zh}`, action: { kind: 'spell', id: best, target }, why: '傷害最高的可用法術', src: 'spell' }; } }
  }
  if (th.spell) { const i = spells.indexOf(th.spell.id); return { key: String(i + 1), label: `${i + 1}·${SPELLS[th.spell.id].zh}`, action: { kind: 'spell', id: th.spell.id, target }, why: `${th.spell.pct > 0 ? '弱點' : '傷害較高'}元素`, src: 'spell' }; }
  if (reflectLethal9(s, target) && canUse(s, { kind: 'defend' })) return { key: 'D', label: 'D·防禦', action: { kind: 'defend' }, why: ((r, e) => `攻擊會吃反傷約 ${r}，加上本回合敵方估計 ${e}，合計 ${r + e} ≥ HP ${Math.round(s.hp)}：先防禦`)(reflectRisk9(s, target), Math.round(nextRoundEstimate(s))) /* rc12ae 2（自訂） */, src: 'advice' }; // rc12k item 3（自訂）
  return qa();
}
