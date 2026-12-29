export interface Book {
  title: string;
  subjects: string[];
  slug: string;
  pdf: string;
}

const b = (title: string, subjects: string[], slug: string, pdf: string): Book => ({
  title,
  subjects,
  slug,
  pdf: `https://assets.openstax.org/oscms-prodcms/media/documents/${pdf}`,
});

/** Free, openly licensed textbooks. We link to the publisher's own files and never copy them. */
export const BOOKS: Book[] = [
  b("Algebra 1", ["core_maths"], "algebra-1", "algebra-1_-_WEB.pdf"),
  b("Elementary Algebra", ["core_maths"], "elementary-algebra-2e", "elementary-algebra-2e_-_WEB.pdf"),
  b("Statistics", ["core_maths", "emaths"], "statistics", "high-school-statistics_-_WEB.pdf"),
  b("Precalculus", ["emaths"], "precalculus-2e", "precalculus-2e_-_WEB.pdf"),
  b("Calculus, Volume 1", ["emaths"], "calculus-volume-1", "calculus-volume-1_-_WEB.pdf"),
  b("Physics", ["physics", "int_science"], "physics", "Physics_-_WEB.pdf"),
  b("Chemistry", ["chemistry"], "chemistry-2e", "chemistry-2e_-_WEB.pdf"),
  b("Concepts of Biology", ["biology", "int_science"], "concepts-biology", "Concepts-Biology_-_WEB.pdf"),
  b("Biology", ["biology"], "biology-2e", "Biology-2e_-_WEB.pdf"),
  b("Principles of Economics", ["economics"], "principles-economics-3e", "principles-economics-3e_-_WEB.pdf"),
  b("Introduction to Political Science", ["government"], "introduction-political-science", "Introduction_to_Political_Science_-_WEB.pdf"),
  b("World History, Volume 1", ["history"], "world-history-volume-1", "World_History_Volume_1-WEB.pdf"),
  b("World History, Volume 2", ["history"], "world-history-volume-2", "World_History_Volume_2-WEB.pdf"),
  b("Writing Guide", ["english"], "writing-guide", "WritingGuide-WEB.pdf"),
  b("Financial Accounting", ["fin_accounting"], "principles-financial-accounting", "principles-financial-accounting_-_WEB.pdf"),
  b("Managerial Accounting", ["cost_accounting"], "principles-managerial-accounting", "principles-managerial-accounting_-_WEB.pdf"),
  b("Introduction to Business", ["business"], "introduction-business-2e", "Introduction_to_Business_2e_-_WEB.pdf"),
  b("Introduction to Computer Science", ["ict"], "introduction-computer-science", "Introduction_To_Computer_Science_-_WEB.pdf"),
];
