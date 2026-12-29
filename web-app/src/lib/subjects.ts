export interface Subject {
  id: string;
  name: string;
  /** Taught only at technical and vocational institutes */
  trade?: true;
}

const s = (id: string, name: string): Subject => ({ id, name });
const t = (id: string, name: string): Subject => ({ id, name, trade: true });

export const SUBJECTS: Subject[] = [
  s("core_maths", "Mathematics"),
  s("english", "English Language"),
  s("int_science", "General Science"),
  s("social", "Social Studies"),
  s("emaths", "Additional Mathematics"),
  s("physics", "Physics"),
  s("chemistry", "Chemistry"),
  s("biology", "Biology"),
  s("maths_support", "Intervention Mathematics"),
  s("english_support", "Intervention English"),
  s("rme", "Religious and Moral Education"),
  s("peh", "Core Physical Education and Health"),
  s("peh_elective", "Elective Physical Education and Health"),
  s("biomedical", "Biomedical Science"),
  s("aerospace", "Aviation and Aerospace Engineering"),
  s("engineering", "Engineering"),
  s("manufacturing", "Manufacturing Engineering"),
  s("applied_tech", "Applied Technology"),
  s("agriculture", "Agriculture"),
  s("clothing", "Clothing and Textiles"),
  s("art_foundation", "Art and Design Foundation"),
  s("art_studio", "Art and Design Studio"),
  s("music", "Music"),
  s("performing", "Performing Arts"),
  s("arabic", "Arabic"),
  s("spanish", "Spanish"),
  s("ghanaian_language", "Ghanaian Language"),
  s("akuapem_twi", "Akuapem Twi"),
  s("asante_twi", "Asante Twi"),
  s("dagaare", "Dagaare"),
  s("dagbanli", "Dagbanli"),
  s("dangme", "Dangme"),
  s("ewe", "Ewe"),
  s("ga", "Ga"),
  s("gonja", "Gonja"),
  s("gurene", "Gurene"),
  s("kasem", "Kasem"),
  s("mfantse", "Mfantse"),
  s("nzema", "Nzema"),
  s("economics", "Economics"),
  s("government", "Government"),
  s("geography", "Geography"),
  s("history", "History"),
  s("literature", "Literature in English"),
  s("crs", "Christian Religious Studies"),
  s("irs", "Islamic Religious Studies"),
  s("french", "French"),
  s("fin_accounting", "Accounting"),
  s("cost_accounting", "Cost Accounting"),
  s("business", "Business Management"),
  s("robotics", "Robotics"),
  s("computing", "Computing"),
  s("engineering_design", "Engineering Design"),
  s("ict", "Information and Communication Technology (ICT)"),
  s("graphic", "Graphic Design"),
  s("gka", "General Knowledge in Art"),
  s("food", "Food and Nutrition"),
  s("living", "Management in Living"),
  s("agric", "Agricultural Science"),
  // SHTS subjects: the Applied Technology areas in NaCCA's curriculum, then the older WASSCE names private candidates still sit
  s("design_comm", "Design and Communication Technology"),
  s("auto_metal", "Automotive and Metal Technology"),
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

// Preserve historical IDs for existing work and national technical programmes.
const historical = new Set(["cost_accounting", "graphic", "gka", "engineering_design", "building_con", "woodwork", "metalwork", "auto_mech", "applied_elec", "electronics", "tech_drawing", "entrepreneurship"]);
const equivalents: Record<string,string[]> = {
  graphic:["art_studio"], gka:["art_foundation"], cost_accounting:["fin_accounting"],
  engineering_design:["engineering"], tech_drawing:["design_comm"], building_con:["building_wood"],
  woodwork:["building_wood"], auto_mech:["auto_metal"], metalwork:["auto_metal"],
  applied_elec:["electrical_electronic"], electronics:["electrical_electronic"]
};
export function curriculumIds(ids:string[]){
  return [...new Set(ids.flatMap(id=>[id,...(Object.hasOwn(equivalents,id)?equivalents[id]:[])]))];
}
const aliases: Record<string,string> = {
  core_maths:"core maths core mathematics", emaths:"additional maths elective maths elective mathematics e maths",
  int_science:"integrated science", computing:"computer science coding", ict:"information communication technology",
  literature:"literature in english", crs:"crs religious studies christian", irs:"irs religious studies islamic",
  fin_accounting:"financial accounting cost accounting", agric:"general agriculture", peh:"pe peh", peh_elective:"pe peh",
  art_foundation:"gka general knowledge in art", art_studio:"visual arts graphic design", auto_metal:"automobile auto mechanics metalwork",
  design_comm:"technical drawing", engineering:"engineering design", rme:"rme", mfantse:"fante fantse akan", asante_twi:"ashanti twi akan",
  akuapem_twi:"akwapem twi akan", maths_support:"intervention maths", dagbanli:"dagbani"
};
export const searchTerms=(s:string)=>s.toLowerCase().normalize("NFKD").replace(/\p{M}+/gu,"").replace(/[^\p{L}0-9]+/gu," ").trim().split(/ +/).filter(Boolean);
export function subjectTerms(id:string){
 return searchTerms(subjectById(id).name+" "+(aliases[id]??""));
}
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
  { name: "STEM", electives: ["emaths", "physics", "chemistry", "biology", "computing", "robotics", "engineering", "manufacturing", "biomedical", "aerospace"] },
  { name: "General Science", electives: ["emaths", "physics", "chemistry", "biology"] },
  { name: "General Arts", electives: ["literature", "government", "economics", "geography", "history", "crs", "irs", "ghanaian_language", "french"] },
  { name: "Business", electives: ["fin_accounting", "business", "computing", "economics"] },
  { name: "Home Economics", electives: ["food", "living", "clothing", "biology"] },
  { name: "Visual Arts", electives: ["art_foundation", "art_studio", "design_comm"] },
  { name: "Agricultural Science", electives: ["agric", "agriculture", "chemistry", "physics"] },
  { name: "Technical", electives: ["design_comm", "auto_metal", "building_wood", "electrical_electronic", "applied_tech", "emaths", "physics"] },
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
  return shs ? [...CORE, "peh", "rme", ...shs.electives] : [];
}

/** The subjects that belong to this person: the ones they chose, then the rest of their course. */
export const mySubjects = (p: { programme: string; subjects: string[] }) => [...new Set([...p.subjects, ...courseSubjects(p.programme)])];

/** Every subject worth offering them, their own first. SHS students are not shown the institute trades. */
export function offeredSubjects(p: { programme: string; subjects: string[] }): Subject[] {
  const mine = curriculumIds(mySubjects(p));
  const shs = PROGRAMMES.some((x) => x.name === p.programme);
  return [...mine.map(subjectById), ...SUBJECTS.filter((x) => !mine.includes(x.id) && !(shs && x.trade) && !historical.has(x.id))].filter((x) => x !== OTHER);
}
