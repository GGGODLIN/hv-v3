import { describe, it, expect } from 'vitest';
import { merchantHp, MERCHANT_HP_POTIONS, MERCHANT_HP_POTIONS_DEEP, MERCHANT_HP_DEEP_FROM, MERCHANT_HP_DEEP_TO, type RunState } from '../src/core/run';
// rc12aj（自訂，非原版）: 深淵 F45+ 商人每位賣 2 瓶生命藥水；之前 1 瓶
describe('rc12aj merchant deep potions', () => {
  const at = (d: number) => ({ floor: 1, abyss: { start: d } }) as unknown as RunState;
  // rc12ak（自訂）: 深層 2 瓶商人預設關閉（DEEP_FROM 999，SIM_MERCHFROM 可開）
  // rc12am（自訂）: F45–54 每位 2 瓶，其餘 1 瓶
  it('rc12am F45–54 2 瓶', () => {
    expect(MERCHANT_HP_DEEP_FROM).toBe(45); expect(MERCHANT_HP_DEEP_TO).toBe(55); expect(MERCHANT_HP_POTIONS_DEEP).toBe(2); expect(MERCHANT_HP_POTIONS).toBe(1);
    expect(merchantHp(at(44))).toBe(1); expect(merchantHp(at(45))).toBe(2); expect(merchantHp(at(54))).toBe(2); expect(merchantHp(at(55))).toBe(1); expect(merchantHp(at(59))).toBe(1); expect(merchantHp(at(60))).toBe(0); expect(merchantHp(at(80))).toBe(0); /* rc12an（自訂）: F60+ 不賣 */
  });
});
