// UTC weeks start on Monday. Every class gets the same paper for that week.
export function periods(now: number) {
  const day = new Date(now);
  const monday = now - ((day.getUTCDay() + 6) % 7) * 86400000;
  return { week: new Date(monday).toISOString().slice(0, 10), month: day.toISOString().slice(0, 7) };
}
export function paper(week: string, subject: string) {
  const n = Math.floor(Date.parse(week) / 604800000);
  const a = 3 + (n % 11),
    b = 2 + (n % 7),
    c = 4 + (n % 13);
  function ask(prompt: string, value: number, unit = "", step = 1) {
    const answer = (n + prompt.length) % 4;
    const options = Array.from({ length: 4 }, (_, i) => String(value + (i - answer) * step) + unit);
    return { prompt, options, answer };
  }
  const maths = [
    ask(`Solve ${b}x + ${a} = ${b * c + a}.`, c),
    ask(`What is the mean of ${a - 2}, ${a} and ${a + 2}?`, a),
    ask(`A triangle has base ${2 * b} cm and height ${c} cm. Find its area.`, b * c, " cm²", b),
    ask(`A bag costs GH₵${20 * a}. What is the price after a 15% discount?`, 17 * a, " GH₵", a),
    ask(`Find the next term in ${b}, ${b + a}, ${b + 2 * a}, … assuming a constant difference.`, b + 3 * a, "", 2),
    ask(`How many sides does a regular polygon have if the sum of its interior angles is ${180 * c}°?`, c + 2),
    ask(`A car travels ${a * b} km in ${b} hours. Find its average speed.`, a, " km/h"),
  ];
  const science = [
    ask(`A ${a} kg trolley accelerates at ${b} m/s². Find the net force.`, a * b, " N", b),
    ask(`A resistor of ${c} Ω carries ${a} A. Find the voltage.`, c * a, " V", a),
    ask(`A neutral atom has ${c} protons and ${a} neutrons. How many electrons does it have?`, c),
    ask(`A sample weighs ${b * c} g and occupies ${b} cm³. What is its density?`, c, " g/cm³"),
    ask(`A cell culture starts with ${a} cells and doubles twice. How many cells are present?`, 4 * a, " cells", a),
    ask(`A wave has frequency ${c} Hz and wavelength ${b} m. Find its speed.`, c * b, " m/s", b),
    ask(`A lamp uses ${a} W for ${c} seconds. Calculate the energy transferred.`, a * c, " J", a),
  ];
  const pool = subject === "maths" ? maths : science;
  return Array.from({ length: 5 }, (_, i) => pool[(n + i) % pool.length]);
}

export function points(first: number, best: number) {
  return 20 + best * 4 + (best > first || first === 5 ? 10 : 0);
}
