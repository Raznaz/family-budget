/** Share of `amount` in `total`, as shown next to a group. */
export function shareLabel(amount: number, total: number) {
  const percent = total ? (amount / total) * 100 : 0;
  return percent > 0 && percent < 1 ? '<1%' : `${Math.round(percent)}%`;
}
