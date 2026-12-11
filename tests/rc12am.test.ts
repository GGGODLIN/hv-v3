// rc12am（製作人，自訂）: 四派 F25+ 擊殺首領固定 +1 藥（遊戲路徑 App.endBattle）；F70+ 守門者尖刺盾週期；F45+ 首領攻擊/HP；bw F45–60 小怪 HP。
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { App } from '../src/game/app';
import { presetPlayer, type Preset } from '../src/core/preset';
import { makePool, type MonsterRow } from '../src/core/monsters';
import { RULES, startAbyss, encounter } from '../src/core/run';
import { RUN12AK, RUN12AM, bossAtk12ak, boss12am, bwMob12am } from '../src/core/cp8';
const pool = makePool(JSON.parse(readFileSync('public/data/monsters.json', 'utf8')) as MonsterRow[]);
const presets = JSON.parse(readFileSync('public/data/cp6-presets.json', 'utf8')) as Record<string, Preset>;
const noop = () => undefined;
const stage = new Proxy({ speed: 1 }, { get: (t: any, k) => (k in t ? t[k] : k === 'lootBeams' ? async () => undefined : noop) });
const mem: Record<string, string> = {};
(globalThis as any).localStorage ??= { getItem: (k: string) => mem[k] ?? null, setItem: (k: string, v: string) => { mem[k] = String(v); }, removeItem: (k: string) => { delete mem[k]; } };
const SCHOOLS = ['blade', 'bulwark', 'oc', 'arcane'] as const;
function app(sc: string, depth: number, seed = 7) {
  const p = presetPlayer(presets[`postF20-${sc}`]!); p.lean = sc as any; p.potions.health = 0;
  const run = startAbyss(p, seed, depth) as any;
  run.tower.floors[run.floor - 1] = { n: run.floor, options: ['boss'] };
  const a = Object.create(App.prototype) as any;
  Object.assign(a, { data: { player: p, run, settings: { skipAnim: true } }, notice: [], pending: {}, stage, pool, root: { querySelectorAll: () => [] }, recent: [], log: [] });
  a.go = noop; a.render = noop; a.save = noop;
  return a;
}
describe('rc12am', () => {
  let o: boolean[] = [];
  beforeAll(() => { o = [RULES.cp4RunBuffs, RULES.cp5Bosses, RULES.cp6Abyss, RULES.cp7, RULES.cp8]; RULES.cp4RunBuffs = true; RULES.cp5Bosses = true; RULES.cp6Abyss = true; RULES.cp7 = true; RULES.cp8 = true; });
  afterAll(() => { [RULES.cp4RunBuffs, RULES.cp5Bosses, RULES.cp6Abyss, RULES.cp7, RULES.cp8] = o as [boolean, boolean, boolean, boolean, boolean]; });
  for (const sc of SCHOOLS) it(`${sc}: F25–40 與 F45+ 每場首領勝利 +1 生命藥水`, async () => {
    for (const d of [25, 30, 35, 40, 45, 50, 65, 70, 100]) {
      const a = app(sc, d); await a.enterNode(0); const b = a.battle; expect(b).toBeTruthy();
      for (const m of b.monsters) m.hp = 0; b.over = 'win'; const h0 = a.p.potions.health; await a.endBattle();
      expect([sc, d, a.p.potions.health - h0]).toEqual([sc, d, 1]); expect(a.pending.loot.bossReward?.potions).toBe(1);
    }
  });
  it('F45+ 首領攻擊倍率四派皆 ×2.5', () => { for (const sc of SCHOOLS) { expect(RUN12AK.bossAtk[sc]).toBe(2.5); expect(bossAtk12ak(45, sc)).toBe(2.5); expect(bossAtk12ak(44, sc)).toBe(1); } });
  it('F45+ 首領 HP 係數：bw/ar 0.87、bl/oc 0.85；F44 不變', () => {
    expect(boss12am(45, 'bulwark')).toBe(0.87); expect(boss12am(45, 'arcane')).toBe(0.87); expect(boss12am(80, 'blade')).toBe(0.85); expect(boss12am(80, 'oc')).toBe(0.85); expect(boss12am(44, 'arcane')).toBe(1);
  });
  it('bw 一般戰小怪 HP：F45–60 ×0.85，F65 起 ×1；其他派不變', () => {
    expect(bwMob12am(44, 'bulwark')).toBe(1); expect(bwMob12am(45, 'bulwark')).toBe(0.85); expect(bwMob12am(60, 'bulwark')).toBe(0.85); expect(bwMob12am(65, 'bulwark')).toBe(1); expect(bwMob12am(50, 'blade')).toBe(1);
    expect(bwMob12am(62, 'bulwark')).toBeGreaterThan(0.85); expect(bwMob12am(62, 'bulwark')).toBeLessThan(1);
  });
  it('F70+ 首領帶尖刺盾週期 5（F65 首領沒有）', () => {
    expect(RUN12AM.thorns70).toBe(5); expect(RUN12AM.thornsFrom).toBe(70);
    for (const [d, want] of [[65, undefined], [75, 5], [95, 5]] as const) {
      const p = presetPlayer(presets['postF20-blade']!); const run = startAbyss(p, 3, d) as any;
      const ms = encounter(run, pool, 'boss', 'blade') as any[]; const boss = ms.find((m) => m.rank === 'boss');
      expect(boss?.thornsEvery12am).toBe(want);
    }
  });
});
