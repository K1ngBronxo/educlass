// Server-only original revision material. Never return these rows directly to clients.
import type { McqQuestion } from "./exams-db";
type Fact = [string, string, string];
const science: Fact[] = [
  ["Cells", "Which cell structure controls what enters and leaves a cell?", "Cell membrane"],
  ["Nutrition", "Which green pigment absorbs light for photosynthesis?", "Chlorophyll"],
  ["Respiration", "Which gas is used in aerobic respiration?", "Oxygen"],
  ["Matter", "What is the direct change from a solid to a gas called?", "Sublimation"],
  ["Mixtures", "Which method separates insoluble sand from water using porous paper?", "Filtration"],
  ["Energy", "What energy does a moving object possess because of its motion?", "Kinetic energy"],
  ["Forces", "What is the SI unit of force?", "Newton"],
  ["Electricity", "Which instrument measures electric current?", "Ammeter"],
  ["Ecology", "What is the role of an organism that makes its own food in a food chain?", "Producer"],
  ["Health", "Which parasite causes malaria in humans?", "Plasmodium"],
  ["Matter", "Which process forms liquid droplets from water vapour?", "Condensation"],
  ["Energy", "What is the transfer of thermal energy by bulk movement of a fluid called?", "Convection"],
];
const computing: Fact[] = [
  ["Hardware", "Which volatile memory normally holds running programs?", "RAM"],
  ["Networks", "Which device forwards packets between different IP networks?", "Router"],
  ["Data", "Which base uses only digits zero and one?", "Binary"],
  ["Programming", "What is a finite sequence of instructions for solving a problem called?", "Algorithm"],
  ["Databases", "Which field or combination of fields uniquely identifies each record in a table?", "Primary key"],
  ["Spreadsheets", "Which spreadsheet function adds a range of numbers?", "SUM"],
  ["Programming", "What control structure repeats instructions?", "Loop"],
  [
    "Security",
    "What is a deceptive message designed to trick someone into revealing personal details called?",
    "Phishing",
  ],
  ["Hardware", "Which component executes general-purpose machine instructions?", "CPU"],
  ["Networks", "Which service translates domain names into IP addresses?", "DNS"],
  ["Data", "What is a separate copy kept for data recovery called?", "Backup"],
  ["Software", "What system software manages hardware resources and running applications?", "Operating system"],
];
const circuits: Fact[] = [
  ["Measurements", "What is the SI unit of resistance?", "Ohm"],
  ["Measurements", "Which instrument is connected in parallel to measure potential difference?", "Voltmeter"],
  ["Protection", "Which device breaks a circuit by melting a wire during excessive current?", "Fuse"],
  ["Components", "Which component stores energy in an electric field between two plates?", "Capacitor"],
  ["Components", "Which component allows current mainly in one direction?", "Diode"],
  ["Circuits", "Which connection gives each load the same supply voltage across its terminals?", "Parallel"],
  ["Circuits", "Which connection provides only one path for current through all loads?", "Series"],
  ["Power", "What is the SI unit of electrical power?", "Watt"],
  ["Machines", "Which device changes AC voltage using magnetic coupling between windings?", "Transformer"],
  ["Tools", "Which hand tool removes insulation from a conductor without cutting the core?", "Wire stripper"],
  ["Materials", "Which reddish metal is widely used for electrical conductors?", "Copper"],
  ["Measurements", "Which unit measures electric charge?", "Coulomb"],
];
const english: Fact[] = [
  ["Grammar", "Identify the verb in “The young pupils read quietly.”", "read"],
  ["Grammar", "Identify the adverb in “Ama walked slowly home.”", "slowly"],
  ["Grammar", "Identify the adjective in “The tall tree fell.”", "tall"],
  ["Grammar", "Identify the pronoun in “She teaches science today.”", "She"],
  ["Grammar", "Identify the conjunction in “Kojo tried but failed.”", "but"],
  ["Grammar", "Identify the preposition in “The key is under a book.”", "under"],
  ["Grammar", "Identify the proper noun in “We visited Kumasi yesterday.”", "Kumasi"],
  ["Grammar", "Identify the abstract noun in “Courage helped the team.”", "Courage"],
  ["Grammar", "Identify the article in “I saw an elephant.”", "an"],
  ["Grammar", "Identify the modal verb in “They can swim well.”", "can"],
  ["Grammar", "Identify the plural noun in “Many children sang loudly.”", "children"],
  ["Grammar", "Identify the past-tense verb in “Kofi wrote a letter.”", "wrote"],
];
const social: Fact[] = [
  ["Governance", "Which arm of government interprets laws in Ghana?", "Judiciary"],
  ["Governance", "Which institution debates and passes bills in Ghana?", "Parliament"],
  ["Governance", "Which independent body conducts national elections in Ghana?", "Electoral Commission"],
  ["Geography", "What is the capital of Ghana?", "Accra"],
  ["Geography", "Which line of latitude is numbered zero degrees?", "Equator"],
  ["Environment", "What is the removal of forest cover over a large area called?", "Deforestation"],
  ["Population", "What is the official count of the population at a given time called?", "Census"],
  ["Economics", "What term describes a sustained rise in the general price level?", "Inflation"],
  ["Economics", "What is the next best alternative forgone when making a choice?", "Opportunity cost"],
  ["Population", "What is movement from the countryside to towns for settlement called?", "Rural–urban migration"],
  ["Environment", "What is the wearing away and removal of soil by wind or water?", "Erosion"],
  ["Governance", "What is the supreme law of Ghana?", "Constitution"],
];
// Plausible alternatives in the same discipline. Never mix unrelated subject answers.
const alternatives: Record<string, string[]> = {
  "Cell membrane": ["Cytoplasm", "Cell wall", "Nucleus"],
  Chlorophyll: ["Starch", "Haemoglobin", "Glucose"],
  Oxygen: ["Carbon dioxide", "Hydrogen", "Nitrogen"],
  Sublimation: ["Evaporation", "Freezing", "Condensation"],
  Filtration: ["Distillation", "Decantation", "Evaporation"],
  "Kinetic energy": ["Gravitational potential energy", "Chemical energy", "Nuclear energy"],
  Newton: ["Joule", "Pascal", "Watt"],
  Ammeter: ["Voltmeter", "Ohmmeter", "Thermometer"],
  Producer: ["Secondary consumer", "Primary consumer", "Scavenger"],
  Plasmodium: ["Tapeworm", "Trypanosoma", "Hookworm"],
  Condensation: ["Evaporation", "Sublimation", "Melting"],
  Convection: ["Conduction", "Radiation", "Reflection"],
  RAM: ["ROM", "SSD", "DVD"],
  Router: ["Repeater", "Hub", "Network cable"],
  Binary: ["Hexadecimal", "Octal", "Decimal"],
  Algorithm: ["Compiler", "Variable", "Syntax error"],
  "Primary key": ["Report", "Form", "Query"],
  SUM: ["MAX", "COUNT", "AVERAGE"],
  Loop: ["Assignment", "Declaration", "Comment"],
  Phishing: ["Defragmentation", "Compression", "Encryption"],
  CPU: ["RAM", "SSD", "Power supply"],
  DNS: ["FTP", "SMTP", "DHCP"],
  Backup: ["Shortcut", "Directory", "File name"],
  "Operating system": ["Spreadsheet", "Web browser", "Word processor"],
  Ohm: ["Volt", "Watt", "Ampere"],
  Voltmeter: ["Ammeter", "Wattmeter", "Frequency counter"],
  Fuse: ["Switch", "Relay", "Socket"],
  Capacitor: ["Resistor", "Diode", "Inductor"],
  Diode: ["Capacitor", "Resistor", "Inductor"],
  Parallel: ["Series", "Open circuit", "Short circuit"],
  Series: ["Parallel", "Open circuit", "Short circuit"],
  Watt: ["Joule", "Ohm", "Volt"],
  Transformer: ["Motor", "Rectifier", "Inverter"],
  "Wire stripper": ["Hammer", "Spanner", "Soldering iron"],
  Copper: ["Aluminium", "Brass", "Steel"],
  Coulomb: ["Ampere", "Volt", "Joule"],
  Judiciary: ["Executive", "Legislature", "Civil service"],
  Parliament: ["Supreme Court", "Cabinet", "Council of State"],
  "Electoral Commission": [
    "Council of State",
    "National Development Planning Commission",
    "Public Services Commission",
  ],
  Accra: ["Kumasi", "Tamale", "Cape Coast"],
  Equator: ["Prime Meridian", "Tropic of Cancer", "Tropic of Capricorn"],
  Deforestation: ["Afforestation", "Irrigation", "Reforestation"],
  Census: ["Sample survey", "Immigration", "Referendum"],
  Inflation: ["Deflation", "Depreciation", "Scarcity"],
  "Opportunity cost": ["Profit", "Fixed cost", "Interest"],
  "Rural–urban migration": ["Urban–rural migration", "Emigration", "International migration"],
  Erosion: ["Weathering", "Deposition", "Mulching"],
  Constitution: ["Standing orders", "Presidential directive", "District by-law"],
};
const sets: Record<string, Fact[]> = {
  int_science: science,
  computing,
  ict: computing,
  t_it: computing,
  english,
  social,
  t_electrical: circuits,
  t_electronics: circuits,
  electrical_electronic: circuits,
};

function mix<T>(values: T[]) {
  const result = values.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function mathematics(level: number) {
  const rows: Fact[] = [];
  for (let i = 1; i <= 10; i++) {
    const x = i + level * 4,
      a = i + 2,
      b = 3 * level + i;
    rows.push(
      ["Algebra", "Solve for x when " + a + "x + " + b + " = " + (a * x + b) + ".", String(x)],
      ["Percentages", "Find " + 5 * i + "% of " + 20 * x + ".", String(i * x)],
      [
        "Geometry",
        "A triangle has base " + 2 * x + " cm and perpendicular height " + a + " cm. Find its area in cm².",
        String(x * a),
      ],
      [
        "Ratio",
        "Share GH₵" + (a + 2) * x + " in the ratio 2:" + a + ". How many cedis is the smaller share?",
        String(2 * x),
      ],
    );
  }
  return rows;
}
const methods: Record<string, string> = {
  Algebra: "Subtract the constant and divide by the coefficient of x.",
  Percentages: "Divide the percentage by 100, then multiply by the given number.",
  Geometry: "Multiply the base by the perpendicular height and divide by two.",
  Ratio: "Divide the total by the sum of the ratio parts, then multiply by two.",
};

export function bankPaper(
  subject: string,
  count: number,
  weak: string[] = [],
  bece = false,
): Omit<McqQuestion, "id">[] | null {
  const math = subject === "core_maths";
  const pool = math ? mathematics(bece ? 0 : 1) : Object.hasOwn(sets, subject) ? sets[subject] : undefined;
  if (!pool || pool.length < count) return null;
  const focus = new Set(pool.filter(([, q]) => weak.includes(q)).map(([topic]) => topic));
  const ranked = mix(pool).sort(([a], [b]) => Number(focus.has(b)) - Number(focus.has(a)));
  const selected = ranked.slice(0, Math.ceil(count / 2));
  selected.push(...mix(ranked.filter((row) => !selected.includes(row))).slice(0, count - selected.length));
  return mix(selected).map(([topic, prompt, key]) => {
    const wrong =
      pool === english
        ? prompt
            .split("“")[1]
            .split(".")[0]
            .split(" ")
            .filter((word) => word !== key)
        : math
          ? [1, -1, 2, -2, 3, 5].map((d) => String(Number(key) + d)).filter((x) => Number(x) >= 0)
          : alternatives[key];
    const options = mix([key, ...mix(wrong).slice(0, 3)]);
    return {
      type: "mcq",
      topic,
      prompt,
      options,
      answer: options.indexOf(key),
      marks: 1,
      explanation: math ? methods[topic] + " The result is " + key + "." : prompt + " — " + key + ".",
    };
  });
}

// Only server-authored short-answer questions carry this ID prefix.
export function exactAnswer(response: string, expected: string) {
  const clean = (s: string) =>
    s
      .normalize("NFKC")
      .toLowerCase()
      .trim()
      .replace(/^(the|a|an)\s+/, "")
      .replace(/[.!?]+$/, "")
      .replace(/\s+/g, " ");
  const text = clean(response);
  if (/^\d+$/.test(expected)) return /^\d+(\.0+)?$/.test(text) && Number(text) === Number(expected);
  const alternatives: Record<string, string[]> = {
    "cell membrane": ["plasma membrane"],
    ram: ["random access memory"],
    cpu: ["central processing unit"],
    dns: ["domain name system"],
    ohm: ["ω"],
    watt: ["w"],
    newton: ["n"],
    coulomb: ["c"],
    router: ["network router"],
    oxygen: ["o2"],
    binary: ["base 2", "base two"],
    constitution: ["1992 constitution", "constitution of ghana"],
  };
  const key = clean(expected);
  return text === key || (alternatives[key]?.includes(text) ?? false);
}
