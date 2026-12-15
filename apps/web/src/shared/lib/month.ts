export const monthName = (d: Date) =>
  new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' }).format(
    d,
  );

export function currentMonth() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}
