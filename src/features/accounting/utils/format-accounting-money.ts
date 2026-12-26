export function formatAccountingMoney(
  amount: number | string | null | undefined,
  currency: string
): string {
  if (amount === null || amount === undefined || amount === "") {
    return "—";
  }
  const num = Number(amount);
  if (!Number.isFinite(num)) return "—";
  const cur = (currency || "THB").toUpperCase();
  const sign = num < 0 ? "-" : "";
  const absFormatted = Math.abs(num).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${sign}${cur} ${absFormatted}`;
}
