export function calculateQuote(items, tier, coupon, isRush, includeGiftWrap) {
  let t = 0;
  if (items && items.length > 0) {
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.qty > 0) {
        t += it.unitCents * it.qty;
      }
    }
    if (tier === 'vip') {
      t = Math.round(t * 0.85);
    } else {
      if (tier === 'internal') {
        t = Math.round(t * 0.5);
      }
    }
    if (coupon) {
      if (coupon === 'FLAT500') {
        if (t > 500) {
          t = t - 500;
        } else {
          t = 0;
        }
      } else {
        if (coupon === 'PCT10') {
          t = Math.round(t * 0.9);
        }
      }
    }
    if (isRush) {
      if (tier !== 'internal') {
        t = t + 1500;
      }
    }
    if (includeGiftWrap) {
      let c = 0;
      for (let i = 0; i < items.length; i++) {
        if (items[i].qty > 0) c += items[i].qty;
      }
      t = t + c * 250;
    }
  }
  return t;
}
