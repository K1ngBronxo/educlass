import { BANK } from "./bank";

export interface Ask {
  prompt: string;
  options: string[];
  answer: number;
  why: string;
}

// UTC weeks start on Monday. Every class gets the same paper for that week.
export function periods(now: number) {
  const day = new Date(now);
  const monday = now - ((day.getUTCDay() + 6) % 7) * 86400000;
  return { week: new Date(monday).toISOString().slice(0, 10), month: day.toISOString().slice(0, 7) };
}
const WEEK = 604800000;
const weekBefore = (week: string) => new Date(Date.parse(week) - WEEK).toISOString().slice(0, 10);

export function paper(week: string, subject: string): Ask[] {
  const n = Math.floor(Date.parse(week) / WEEK);
  if (subject in BANK) {
    const bank = BANK[subject as keyof typeof BANK];
    return Array.from({ length: 5 }, (_, i) => {
      const [prompt, right, b, c, d, why] = bank[(n * 5 + i) % bank.length];
      const answer = (n * 3 + i * 7 + prompt.length) % 4;
      const options = [b, c, d];
      options.splice(answer, 0, right);
      return { prompt, options, answer, why };
    });
  }
  const a = 3 + (n % 11),
    b = 2 + (n % 7),
    c = 4 + (n % 13);
  function ask(prompt: string, value: number, why: string, unit = "", step = 1, before = "") {
    // Never offers a wrong answer of nothing or less, which would be easy to rule out.
    const most = Math.min(3, Math.ceil(value / step) - 1);
    const answer = Math.min(most, (n + prompt.length) % 4);
    const options = Array.from({ length: 4 }, (_, i) => before + String(value + (i - answer) * step) + unit);
    return { prompt, options, answer, why };
  }
  const maths = [
    ask(`Solve ${b}x + ${a} = ${b * c + a}.`, c, `Take away ${a}, then divide by ${b}.`),
    ask(`What is the mean of ${a - 2}, ${a} and ${a + 2}?`, a, `The total is ${3 * a}. Divide by 3.`),
    ask(`A triangle has base ${2 * b} cm and height ${c} cm. Find its area.`, b * c, "Area is half the base times the height.", " cm²", b),
    ask(`A bag costs GH₵${20 * a}. What is the price after a 15% discount?`, 17 * a, `15% of ${20 * a} is ${3 * a}. Take it away.`, "", a, "GH₵"),
    ask(`Find the next term in ${b}, ${b + a}, ${b + 2 * a}, … assuming a constant difference.`, b + 3 * a, `The numbers go up by ${a} each time.`, "", 2),
    ask(`How many sides does a regular polygon have if the sum of its interior angles is ${180 * c}°?`, c + 2, "The sum is 180° times two less than the number of sides."),
    ask(`A car travels ${a * b} km in ${b} hours. Find its average speed.`, a, "Speed is distance divided by time.", " km/h"),
  ];
  const science = [
    ask(`A ${a} kg trolley accelerates at ${b} m/s². Find the net force.`, a * b, "Force is mass times acceleration.", " N", b),
    ask(`A resistor of ${c} Ω carries ${a} A. Find the voltage.`, c * a, "Voltage is current times resistance.", " V", a),
    ask(`A neutral atom has ${c} protons and ${a} neutrons. How many electrons does it have?`, c, "A neutral atom has as many electrons as protons."),
    ask(`A sample weighs ${b * c} g and occupies ${b} cm³. What is its density?`, c, "Density is mass divided by volume.", " g/cm³"),
    ask(`A cell culture starts with ${a} cells and doubles twice. How many cells are present?`, 4 * a, "Doubling twice is the same as multiplying by 4.", " cells", a),
    ask(`A wave has frequency ${c} Hz and wavelength ${b} m. Find its speed.`, c * b, "Wave speed is frequency times wavelength.", " m/s", b),
    ask(`A lamp uses ${a} W for ${c} seconds. Calculate the energy transferred.`, a * c, "Energy is power times time.", " J", a),
  ];
  const pool = subject === "maths" ? maths : science;
  return Array.from({ length: 5 }, (_, i) => pool[(n + i) % pool.length]);
}

/**
 * Taking part is worth the most. The rest rewards the best round, getting better on the second try,
 * and beating your own last few weeks. Someone already at full marks earns both extras by staying there.
 */
export function points(first: number, best: number, usual: number | null = null) {
  const improved = best > first || first === 5;
  const beatSelf = usual !== null && (first > usual || first === 5);
  return 20 + best * 4 + (improved ? 10 : 0) + (beatSelf ? 5 : 0);
}

/** The average first round over someone's last four weeks in this subject, or null when it is new to them. */
export function usualScore(runs: { subject: string; week: string; first: number }[], subject: string, week: string) {
  const past = runs
    .filter((r) => r.subject === subject && r.week < week)
    .sort((a, b) => (a.week < b.week ? 1 : -1))
    .slice(0, 4);
  return past.length ? past.reduce((n, r) => n + r.first, 0) / past.length : null;
}

/** Weeks in a row with at least one challenge. This week not being done yet does not break it. */
export function weeksInRow(weeks: string[], week: string) {
  const have = new Set(weeks);
  let at = have.has(week) ? week : weekBefore(week);
  let n = 0;
  while (have.has(at)) {
    n++;
    at = weekBefore(at);
  }
  return n;
}
