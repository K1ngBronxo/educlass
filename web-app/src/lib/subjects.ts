export interface Subject {
  id: string;
  name: string;
  /** Taught only at technical and vocational institutes */
  trade?: true;
}

const s = (id: string, name: string): Subject => ({ id, name });
const t = (id: string, name: string): Subject => ({ id, name, trade: true });

export const SUBJECTS: Subject[] = [
  s("core_maths", "Core Maths"),
  s("english", "English Language"),
  s("int_science", "Integrated Science"),
  s("social", "Social Studies"),
  s("emaths", "Elective Maths"),
  s("physics", "Physics"),
  s("chemistry", "Chemistry"),
  s("biology", "Biology"),
  s("economics", "Economics"),
  s("government", "Government"),
  s("geography", "Geography"),
  s("history", "History"),
  s("literature", "Literature"),
  s("crs", "CRS"),
  s("irs", "IRS"),
  s("french", "French"),
  s("fin_accounting", "Financial Accounting"),
  s("cost_accounting", "Cost Accounting"),
  s("business", "Business Management"),
  s("robotics", "Robotics"),
  s("computing", "Computer Science"),
  s("engineering_design", "Engineering Design"),
  s("ict", "ICT"),
  s("graphic", "Graphic Design"),
  s("gka", "General Knowledge in Art"),
  s("food", "Food and Nutrition"),
  s("living", "Management in Living"),
  s("agric", "General Agriculture"),
  // SHTS subjects: the Applied Technology areas in NaCCA's curriculum, then the older WASSCE names private candidates still sit
  s("design_comm", "Design and Communication Technology"),
  s("auto_metal", "Automobile and Metal Technology"),
  s("building_wood", "Building Construction and Wood Technology"),
  s("electrical_electronic", "Electrical and Electronic Technology"),
  s("tech_drawing", "Technical Drawing"),
  s("building_con", "Building Construction"),
  s("woodwork", "Woodwork"),
  s("metalwork", "Metalwork"),
  s("auto_mech", "Auto Mechanics"),
  s("applied_elec", "Applied Electricity"),
  s("electronics", "Electronics"),
  s("entrepreneurship", "Entrepreneurship"),
  // Trades, as Kumasi, Takoradi and Sunyani Methodist technical institutes list them
  t("t_building", "Building Construction Technology"),
  t("t_wood", "Wood Construction Technology"),
  t("t_furniture", "Furniture Design Technology"),
  t("t_plumbing", "Plumbing and Gas Technology"),
  t("t_drafting", "Architectural Drafting"),
  t("t_electrical", "Electrical Engineering Technology"),
  t("t_electronics", "Electronics Engineering Technology"),
  t("t_refrigeration", "Refrigeration and Air Conditioning"),
  t("t_solar", "Solar Photovoltaic Technology"),
  t("t_mechanical", "Mechanical Engineering Technology"),
  t("t_welding", "Welding and Fabrication"),
  t("t_vehicle", "Motor Vehicle Technology"),
  t("t_heavy", "Heavy Duty and Diesel Mechanics"),
  t("t_autobody", "Autobody Technology"),
  t("t_small_engine", "Small Engine Repairs"),
  t("t_it", "Information Technology"),
  t("t_hardware", "Computer Hardware Technology"),
  t("t_software", "Software Development"),
  t("t_graphic", "Graphic Design Technology"),
  t("t_fashion", "Fashion Design Technology"),
  t("t_catering", "Hospitality and Catering"),
  t("t_cosmetology", "Cosmetology"),
];

const OTHER = s("other", "General");

export const subjectById = (id: string): Subject => SUBJECTS.find((x) => x.id === id) ?? OTHER;

export const CORE = ["core_maths", "english", "int_science", "social"];

/** Technical institutes teach two more to everyone. */
const INSTITUTE_CORE = [...CORE, "ict", "entrepreneurship"];

export type SchoolKind = "shs" | "institute";
export interface Programme {
  name: string;
  electives: string[];
  /** Heading it sits under, when there are many */
  area?: string;
}

const PROGRAMMES: Programme[] = [
  { name: "STEM", electives: ["emaths", "physics", "chemistry", "biology", "computing", "robotics", "engineering_design"] },
  { name: "General Science", electives: ["emaths", "physics", "chemistry", "biology"] },
  { name: "General Arts", electives: ["literature", "government", "economics", "geography", "history", "crs"] },
  { name: "Business", electives: ["fin_accounting", "cost_accounting", "business", "economics"] },
  { name: "Home Economics", electives: ["food", "living", "biology", "gka"] },
  { name: "Visual Arts", electives: ["graphic", "gka"] },
  { name: "Agricultural Science", electives: ["agric", "chemistry", "physics"] },
  { name: "Technical", electives: ["design_comm", "auto_metal", "building_wood", "electrical_electronic", "tech_drawing", "emaths", "physics"] },
];

const trades = (area: string, ids: string[], also: string[] = []): Programme[] =>
  ids.map((id) => ({ name: subjectById(id).name, area, electives: [id, ...also] }));

const TRADES: Programme[] = [
  ...trades("Building and wood", ["t_building", "t_wood", "t_furniture", "t_plumbing", "t_drafting"], ["tech_drawing"]),
  ...trades("Electrical and electronics", ["t_electrical", "t_electronics", "t_refrigeration", "t_solar"], ["tech_drawing"]),
  ...trades("Mechanical and vehicles", ["t_mechanical", "t_welding", "t_vehicle", "t_heavy", "t_autobody", "t_small_engine"], ["tech_drawing"]),
  ...trades("Computing and design", ["t_it", "t_hardware", "t_software", "t_graphic"]),
  ...trades("Fashion, food, beauty and business", ["t_fashion", "t_catering", "t_cosmetology"]),
  { name: "Business Accounting", area: "Fashion, food, beauty and business", electives: ["fin_accounting", "cost_accounting"] },
];

export const SCHOOL_KINDS: Record<SchoolKind, { name: string; note: string; forms: string[]; programmes: Programme[] }> = {
  shs: { name: "SHS, SHTS or STEM", note: "Senior high and STEM schools", forms: ["SHS 1", "SHS 2", "SHS 3", "Private candidate"], programmes: PROGRAMMES },
  institute: { name: "TVET", note: "Technical and vocational institutes", forms: ["Year 1", "Year 2", "Year 3", "Private candidate"], programmes: TRADES },
};
export const KINDS = Object.keys(SCHOOL_KINDS) as SchoolKind[];

/** What they picked decides. Before they pick, the school's name is a good guess. */
export function kindOf({ form, programme, school = "" }: { form: string; programme: string; school?: string }): SchoolKind {
  if (programme) return TRADES.some((p) => p.name === programme) ? "institute" : "shs";
  if (form && form !== "Private candidate") return form.startsWith("Year") ? "institute" : "shs";
  const trade = /\btvet\b|technical|vocation|\bvoc\b|\btech\b|gratis|community development|training (cent|school|institute)/i.test(school);
  return trade && !/senior|secondary|\bsh[ts]?s\b/i.test(school) ? "institute" : "shs";
}

/** Everything taught on a programme, core subjects first. Empty until there is a programme. */
export function courseSubjects(programme: string): string[] {
  const trade = TRADES.find((p) => p.name === programme);
  if (trade) return [...INSTITUTE_CORE, ...trade.electives];
  const shs = PROGRAMMES.find((p) => p.name === programme);
  return shs ? [...CORE, ...shs.electives] : [];
}

/** The subjects that belong to this person: the ones they chose, then the rest of their course. */
export const mySubjects = (p: { programme: string; subjects: string[] }) => [...new Set([...p.subjects, ...courseSubjects(p.programme)])];

/** Every subject worth offering them, their own first. SHS students are not shown the institute trades. */
export function offeredSubjects(p: { programme: string; subjects: string[] }): Subject[] {
  const mine = mySubjects(p);
  const shs = PROGRAMMES.some((x) => x.name === p.programme);
  return [...mine.map(subjectById), ...SUBJECTS.filter((x) => !mine.includes(x.id) && !(shs && x.trade))].filter((x) => x !== OTHER);
}
