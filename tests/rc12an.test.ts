// rc12an（製作人，自訂）: F70+ 守門者尖刺盾持續 1 回合（文字依實際回合）；商人藥水限購文字依樓層；F45–55 王 HP 曲線。
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { presetPlayer, type Preset } from '../src/core/preset';
import { makePool, type MonsterRow } from '../src/core/monsters';
import { RULES, startAbyss, encounter, merchantHp, merchantCapText, merchantRuleText, runDerived } from '../src/core/run';
import { act, armCp5, startBattle, type BEvent } from '../src/core/battle';
import { CP5, thornsTip, thornsTurnsOf } from '../src/core/cp5';
import { RUN12AL, RUN12AN, bossHp12al } from '../src/core/cp8';
import { Rng } from '../src/core/rng';
const pool = makePool(JSON.parse(readFileSync('public/data/monsters.json', 'utf8')) as MonsterRow[]);
const presets = JSON.parse(readFileSync('public/data/cp6-presets.json', 'utf8')) as Record<string, Preset>;
const FLAGS = ['cp6Abyss', 'cp5Bosses', 'cp4RunBuffs', 'cp7', 'cp8'] as const; const saved: Record<string, unknown> = {};
beforeAll(() => { for (const k of FLAGS) { saved[k] = (RULES as any)[k]; (RULES as any)[k] = true; } });
afterAll(() => { for (const k of FLAGS) (RULES as any)[k] = saved[k]; });
const runAt = (depth: number) => startAbyss(presetPlayer(presets['postF20-blade']!), 3, depth);

describe('rc12an 商人藥水文字', () => {
  it('按鈕限購數依樓層：F45–54 2 瓶、F60+ 不賣、其餘 1 瓶', () => {
    for (const [d, n] of [[30, 1], [45, 2], [47, 2], [54, 2], [55, 1], [59, 1], [60, 0], [75, 0]] as const) {
      const run = runAt(d);
      expect(merchantHp(run), `F${d}`).toBe(n);
      const t = merchantCapText(run, n);
      if (n > 0) expect(t).toBe(`每位商人限 ${n} 瓶，剩 ${n}`); else expect(t).toContain('不賣生命藥水');
    }
  });
  it('出發提示：F45–54 每位 2 瓶、其餘 1 瓶（不再寫 F45+）', () => {
    const t = merchantRuleText();
    expect(t).toContain('深淵 F45–54 每位 2 瓶'); expect(t).toContain('其餘樓層每位 1 瓶'); expect(t).toContain('F60+ 不賣'); expect(t).not.toContain('F45+');
  });
  it('app 用的是這兩個函式（不寫死「限 1 瓶」）', () => {
    const app = readFileSync('src/game/app.ts', 'utf8');
    expect(app).toContain('merchantCapText(r, st.hpLeft!)'); expect(app).toContain('${merchantRuleText()}');
    expect(app).not.toMatch(/每位商人限 \$\{MERCHANT_HP_POTIONS\}/);
  });
});

describe('rc12an F70+ 尖刺盾 1 回合', () => {
  it('F70+ 首領 thornsTurns12an = 1，F65 沒有', () => {
    expect(RUN12AN.thornsTurns70).toBe(1);
    for (const [d, want] of [[65, undefined], [75, 1], [95, 1]] as const) {
      const ms = encounter(runAt(d) as any, pool, 'boss', 'blade') as any[];
      expect(ms.find((m) => m.rank === 'boss')?.thornsTurns12an).toBe(want);
    }
  });
  it('提示文字顯示實際回合', () => {
    expect(thornsTip(1)).toContain('尖刺盾 1 回合'); expect(thornsTurnsOf({})).toBe(CP5.thornsTurns); expect(thornsTurnsOf({ thornsTurns12an: 1 })).toBe(1);
  });
  it('戰鬥中 F75 守門者展開尖刺盾「（1 回合）」，1 回合後消失', () => {
    {
      const run = runAt(75) as any; const ms = encounter(run, pool, 'boss', 'blade') as any[];
      const boss = ms.find((m) => m.rank === 'boss'); expect(boss.sig).toBe('thorns');
      const d = runDerived(run.player ?? presetPlayer(presets['postF20-blade']!), run);
      const b = startBattle(d, { hp: d.hp, mp: d.mp, sp: d.sp }, [boss], { health: 0, mana: 0, spirit: 0 }); armCp5(b);
      const texts: string[] = []; let onTurns = 0; const seq: number[] = [];
      for (let i = 0; i < 40 && !b.over; i++) { b.hp = d.hp; const ev = act(b, { kind: 'defend' }, new Rng(5 + i)) as BEvent[]; for (const e of ev) if (e.t === 'status' && typeof e.text === 'string' && e.text.startsWith('尖刺盾展開')) texts.push(e.text); if ((b.monsters[0] as { thornTurns?: number }).thornTurns) onTurns++; seq.push((b.monsters[0] as { thornTurns?: number }).thornTurns ?? 0); }
      expect(seq.join('')).not.toContain('11'); // 展開後下一個首領回合即消失
      expect(texts.length).toBeGreaterThan(0);
      for (const t of texts) expect(t).toBe('尖刺盾展開（1 回合）');
      expect(onTurns).toBeLessThanOrEqual(texts.length); // 每次展開只在場 1 回合
    }
  });
});

describe('rc12an F45–55 王 HP 曲線', () => {
  it('blade hp45 1.3（原 2.2）；F50/F55 倍率不高於 F45', () => {
    expect(RUN12AL.hp45.blade).toBe(1.3);
    for (const s of ['blade', 'bulwark', 'oc', 'arcane']) { expect(bossHp12al(50, s)).toBeLessThanOrEqual(bossHp12al(45, s)); expect(bossHp12al(55, s)).toBeLessThanOrEqual(bossHp12al(45, s)); }
  });
});
