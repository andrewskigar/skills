export function applyPercentageDiscount(subtotalCents, percent) {
  const discount = Math.ceil((subtotalCents * percent) / 100);
  return subtotalCents - discount;
}
