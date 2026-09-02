export function formatMoneyParts(amount: number) {
  const [whole, cents = "00"] = amount.toFixed(2).split(".");
  return {
    whole: `$${Number(whole).toLocaleString()}`,
    cents: `.${cents}`,
  };
}
