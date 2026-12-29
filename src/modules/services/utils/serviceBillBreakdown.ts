// Bill Details breakdown from the checkout preview's `summary.bill` (buildBill on the server):
//   MRP excl. GST − Redeem Rewards + GST + Govt. / Statutory Fees + Follow-up Fees = Total Payable
// Every amount is the server's decimal string; nothing is recalculated here.

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);

/** A non-negative decimal rupee string, or null. Numbers are accepted. */
const amount = (v: unknown): string | null => {
  const text = typeof v === 'number' && Number.isFinite(v) ? v.toFixed(2) : typeof v === 'string' ? v.trim() : '';
  return /^\d+(\.\d+)?$/.test(text) ? text : null;
};
const positive = (v: string | null) => (v !== null && Number(v) > 0 ? v : null);
const rateText = (v: unknown) => {
  const r = amount(v);
  return r && Number(r) > 0 ? r.replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1') : null;
};

export type BillBreakdownLine = {
  name: string;
  quantity: number;
  /** Base price of the line (display_price), per unit as the server sends it. */
  displayPrice: string;
  gstRate: string | null;
};

export type BillBreakdown = {
  /** totals.display_price: MRP excl. GST for the whole bill. */
  displayPrice: string;
  /** totals.rp_deduction, only when coins were redeemed. */
  rpDeduction: string | null;
  rpCoins: number;
  gstAmount: string | null;
  /** "18" when every taxed line shares one rate. */
  gstRate: string | null;
  cgst: string | null;
  sgst: string | null;
  igst: string | null;
  govtFee: string | null;
  followUpFee: string | null;
  /** totals.final_payable: the server's amount to pay. */
  finalPayable: string;
  lines: BillBreakdownLine[];
};

export function parseBillBreakdown(raw: unknown): BillBreakdown | null {
  if (!isObject(raw) || !isObject(raw.totals)) return null;
  const t = raw.totals;
  const rawLines = Array.isArray(raw.lines) ? raw.lines.filter(isObject) : [];
  // An inclusive legacy line without an exclusive amount cannot be shown as base + tax.
  if (rawLines.some(line => line.gst_inclusive === true && !amount(line.mrp_excl_gst) && !amount(line.display_price))) return null;
  const displayPrice = amount(t.display_price);
  const finalPayable = amount(t.final_payable);
  if (!displayPrice || !finalPayable) return null;

  const rpDeduction = t.rp_coins != null && Number(t.rp_coins) === 0 ? null : positive(amount(t.rp_deduction ?? t.rp_benefit));
  const gstAmount = positive(amount(t.gst_amount));
  const govtFee = positive(amount(t.govt_fee));
  const followUpFee = positive(amount(t.follow_up_fee));

  const lineRates = rawLines.filter(line => line.gst_configured !== false).map(line => rateText(line.gst_rate)).filter(Boolean);
  const rates = Array.isArray(raw.gst_rates) ? raw.gst_rates.map(rateText).filter(Boolean) : [];
  const uniqueRates = [...new Set([...lineRates, ...rates])];

  return {
    displayPrice,
    rpDeduction,
    rpCoins: rpDeduction && Number.isFinite(Number(t.rp_coins)) ? Math.max(0, Math.floor(Number(t.rp_coins))) : 0,
    gstAmount,
    gstRate: uniqueRates.length === 1 ? (uniqueRates[0] as string) : null,
    cgst: gstAmount ? positive(amount(t.cgst_amount)) : null,
    sgst: gstAmount ? positive(amount(t.sgst_amount)) : null,
    igst: gstAmount ? positive(amount(t.igst_amount)) : null,
    govtFee,
    followUpFee,
    finalPayable,
    lines: rawLines.flatMap(line => {
      const price = amount(line.display_price) ?? amount(line.mrp_excl_gst);
      if (!price) return [];
      const quantity = Number.isSafeInteger(Number(line.quantity)) && Number(line.quantity) > 0 ? Number(line.quantity) : 1;
      return [{
        name: typeof line.service_name === 'string' && line.service_name.trim() ? line.service_name.trim() : 'Service',
        quantity,
        displayPrice: price,
        gstRate: gstAmount && line.gst_configured !== false ? rateText(line.gst_rate) : null,
      }];
    }),
  };
}
