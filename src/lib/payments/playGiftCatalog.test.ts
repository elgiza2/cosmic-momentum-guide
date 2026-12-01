import { describe, expect, it } from 'vitest';
import { PLAY_GIFT_CATALOG } from './playCatalog';
import { priceOf } from './plans';

describe('Google Play gift product setup', () => {
  it('defines all six one-time gift products separate from subscriptions', () => {
    expect(PLAY_GIFT_CATALOG.map(p => p.productId)).toEqual([
      'ceyo_gift_plus_monthly', 'ceyo_gift_plus_yearly',
      'ceyo_gift_pro_monthly', 'ceyo_gift_pro_yearly',
      'ceyo_gift_ultra_monthly', 'ceyo_gift_ultra_yearly',
    ]);
  });
  it('prices gifts at the same value as their corresponding plan', () => {
    for (const gift of PLAY_GIFT_CATALOG) expect(gift.usd).toBe(priceOf(gift.tier, gift.interval));
  });
});