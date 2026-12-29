import { dayKey } from "./path.ts";

/* Days are written "2027-03-30" and months "2027-03", always in the student's own time zone. */

export const dateOf = (key: string): Date => {
  const [y, m, d = 1] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const monthOf = (key: string): string => key.slice(0, 7);

export function addDays(key: string, n: number): string {
  const d = dateOf(key);
  d.setDate(d.getDate() + n);
  return dayKey(d);
}

export function addMonths(month: string, n: number): string {
  const d = dateOf(month);
  return monthOf(dayKey(new Date(d.getFullYear(), d.getMonth() + n, 1)));
}

/** How many months `to` is after `from`. */
export function monthsBetween(from: string, to: string): number {
  const [a, b] = [dateOf(from), dateOf(to)];
  return (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
}

/** The same day in another month, or that month's last day when it is shorter. */
export function sameDayIn(key: string, n: number): string {
  const month = addMonths(monthOf(key), n);
  const last = addDays(`${addMonths(month, 1)}-01`, -1);
  const same = `${month}-${key.slice(8)}`;
  return same > last ? last : same;
}

/** Monday to Sunday rows, with gaps for days that belong to another month. */
export function weeksOf(month: string): (string | null)[][] {
  const first = `${month}-01`;
  const cells: (string | null)[] = Array((dateOf(first).getDay() + 6) % 7).fill(null);
  for (let d = first; monthOf(d) === month; d = addDays(d, 1)) cells.push(d);
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}
