type SavingsItem = {
  mrp?: unknown
  sale_price?: unknown
  price?: unknown
  quantity?: unknown
}

function amount(value: unknown) {
  if (typeof value === 'number') return value
  if (typeof value !== 'string') return NaN
  const cleaned = value.replace(/[\s,\u20B9]/g, '')
  return cleaned ? Number(cleaned) : NaN
}

// Item prices already include offers. Redeemed points apply once per order.
export function orderSavings(items: readonly SavingsItem[], redeemed: number) {
  const points = Number.isFinite(redeemed) ? Math.max(0, redeemed) : 0
  return items.reduce((sum, item) => {
    const mrp = amount(item.mrp)
    const price = amount(item.sale_price ?? item.price)
    const quantity = amount(item.quantity ?? 1)
    const discount = (mrp - price) * quantity
    return price >= 0 && quantity > 0 && Number.isFinite(discount) && discount > 0
      ? sum + discount
      : sum
  }, points)
}
