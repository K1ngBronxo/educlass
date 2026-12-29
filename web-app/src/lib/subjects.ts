export interface Subject {
  id: string;
  name: string;
}

const s = (id: string, name: string): Subject => ({ id, name });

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
  s("ict", "ICT"),
  s("graphic", "Graphic Design"),
  s("gka", "General Knowledge in Art"),
  s("food", "Food and Nutrition"),
  s("living", "Management in Living"),
  s("agric", "General Agriculture"),
];

const OTHER = s("other", "General");

export const subjectById = (id: string): Subject => SUBJECTS.find((x) => x.id === id) ?? OTHER;

export const CORE = ["core_maths", "english", "int_science", "social"];

export const PROGRAMMES: { name: string; electives: string[] }[] = [
  { name: "General Science", electives: ["emaths", "physics", "chemistry", "biology"] },
  { name: "General Arts", electives: ["literature", "government", "economics", "geography", "history", "crs"] },
  { name: "Business", electives: ["fin_accounting", "cost_accounting", "business", "economics"] },
  { name: "Home Economics", electives: ["food", "living", "biology", "gka"] },
  { name: "Visual Arts", electives: ["graphic", "gka"] },
  { name: "Agricultural Science", electives: ["agric", "chemistry", "physics"] },
];

export const FORMS = ["SHS 1", "SHS 2", "SHS 3"];
