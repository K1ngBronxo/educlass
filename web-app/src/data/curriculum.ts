export interface SubjectMeta {
  id: string;
  label: string;
  shortCode: string;
  accent: string;
  softTint: string;
}

export interface LiveClassSession {
  id: string;
  subjectId: string;
  title: string;
  teacherName: string;
  channelName: string;
  youtubeVideoId: string;
  durationLabel: string;
  summary: string;
  keyTakeaways: string[];
  relatedPdfId: string;
}

export interface ShortTutorialItem {
  id: string;
  subjectId: string;
  topic: string;
  creator: string;
  duration: string;
  youtubeVideoId: string;
  hookLine: string;
  relatedPdfId: string;
}

export interface DailyTopicItem {
  id: string;
  subjectId: string;
  title: string;
  estimatedMinutes: string;
  focusCue: string;
  relatedPdfId: string;
  youtubeVideoId: string;
}

export interface PdfPageSection {
  heading: string;
  paragraphs: string[];
  workedExample: string;
}

export interface StudyFlashcard {
  prompt: string;
  answer: string;
}

export interface CuratedPdfPack {
  id: string;
  subjectId: string;
  title: string;
  subtitle: string;
  pdfUrl: string;
  pageCount: number;
  fileSizeLabel: string;
  wassceTag: string;
  sections: PdfPageSection[];
  flashcards: StudyFlashcard[];
}

export interface QuizQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  yearTag: string;
}

export interface CuratedQuizBank {
  id: string;
  subjectId: string;
  title: string;
  topicArea: string;
  secondsPerQuestion: number;
  questions: QuizQuestion[];
}

export interface EduNewsArticle {
  id: string;
  category: "Teachers & Strikes" | "WAEC" | "GES" | "Scholarships";
  headline: string;
  source: string;
  publishedAgo: string;
  readMinutes: string;
  isUrgent: boolean;
  summary: string;
  bodyParagraphs: string[];
}

export const SHS_SCHOOLS = [
  "PRESEC, Legon",
  "Wesley Girls' High School",
  "Achimota School",
  "Prempeh College",
  "Mfantsipim School",
  "Adisadel College",
  "Aburi Girls' SHS",
  "Holy Child School",
  "Opoku Ware School",
  "St. Augustine's College",
  "Accra Academy",
  "Keta SHTS",
  "Tamale SHS",
  "Ghana National College",
];

export const SHS_FORMS = ["SHS 1", "SHS 2", "SHS 3"] as const;

export const SHS_PROGRAMMES = [
  "General Science",
  "General Arts",
  "Business",
  "Visual Arts",
  "Home Economics",
] as const;

export const SUBJECTS: SubjectMeta[] = [
  { id: "emaths", label: "E-Maths", shortCode: "EM", accent: "#B44722", softTint: "#F4E6DF" },
  { id: "core_maths", label: "Core Maths", shortCode: "CM", accent: "#334B69", softTint: "#E7ECF2" },
  { id: "biology", label: "Biology", shortCode: "BIO", accent: "#2D5947", softTint: "#E7EFEA" },
  { id: "physics", label: "Physics", shortCode: "PHY", accent: "#9C6E1D", softTint: "#F4ECDC" },
  { id: "economics", label: "Economics", shortCode: "ECO", accent: "#633D58", softTint: "#F0E7ED" },
  { id: "government", label: "Government", shortCode: "GOV", accent: "#334B69", softTint: "#E7ECF2" },
  { id: "geography", label: "Geography", shortCode: "GEO", accent: "#2D5947", softTint: "#E7EFEA" },
  { id: "crs", label: "CRS", shortCode: "CRS", accent: "#9C6E1D", softTint: "#F4ECDC" },
];

export function subjectById(id: string): SubjectMeta {
  return SUBJECTS.find((s) => s.id === id) ?? SUBJECTS[0];
}

export function youtubeUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

export function youtubeThumb(videoId: string): string {
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

export const DAILY_TOPICS: DailyTopicItem[] = [
  {
    id: "dt_1",
    subjectId: "emaths",
    title: "Stationary Points & Curve Sketching",
    estimatedMinutes: "18 min",
    focusCue: "Solve dy/dx = 0 and verify concavity with d²y/dx²",
    relatedPdfId: "pdf_emaths",
    youtubeVideoId: "g-CEQMxndhc",
  },
  {
    id: "dt_2",
    subjectId: "biology",
    title: "Mitosis vs. Meiosis Cell Division",
    estimatedMinutes: "14 min",
    focusCue: "Contrast Prophase I crossing over with somatic division",
    relatedPdfId: "pdf_biology",
    youtubeVideoId: "IQJ4DBkCnco",
  },
  {
    id: "dt_3",
    subjectId: "physics",
    title: "Projectile Motion & Max Range",
    estimatedMinutes: "20 min",
    focusCue: "Split u into u cos θ and u sin θ before solving T and R",
    relatedPdfId: "pdf_physics",
    youtubeVideoId: "8NLzuURxFwY",
  },
  {
    id: "dt_4",
    subjectId: "economics",
    title: "Shifts in Market Equilibrium",
    estimatedMinutes: "15 min",
    focusCue: "Separate own-price movements from full curve shifts",
    relatedPdfId: "pdf_economics",
    youtubeVideoId: "PEMkfgrifDw",
  },
  {
    id: "dt_5",
    subjectId: "core_maths",
    title: "Alternate Segment & Cyclic Quads",
    estimatedMinutes: "16 min",
    focusCue: "State every geometrical theorem in brackets for WAEC marks",
    relatedPdfId: "pdf_core_maths",
    youtubeVideoId: "PcZrkV6s6O0",
  },
];

export const LIVE_CLASSES: LiveClassSession[] = [
  {
    id: "live_emaths",
    subjectId: "emaths",
    title: "WASSCE Elective Maths: Step-by-Step Past Paper Workshop",
    teacherName: "Mr. Boateng (YouTube Teaching Session)",
    channelName: "WASSCE E-Maths · YouTube",
    youtubeVideoId: "ueTCFj8L5fk",
    durationLabel: "42 min",
    summary:
      "Walkthrough of high-frequency WASSCE Elective Mathematics Paper 2 questions covering differentiation, matrices, and vector applications.",
    keyTakeaways: [
      "Differentiate composite expressions cleanly before substituting turning points.",
      "Check boundary conditions on Paper 2 compulsory questions to avoid sign slips.",
      "Cross-check roots against the original equation in under 30 seconds.",
    ],
    relatedPdfId: "pdf_emaths",
  },
  {
    id: "live_core",
    subjectId: "core_maths",
    title: "Core Mathematics Paper 2 Compulsory Questions Drill",
    teacherName: "Alpha Beta Tutorials",
    channelName: "Ghana WASSCE Maths · YouTube",
    youtubeVideoId: "PcZrkV6s6O0",
    durationLabel: "35 min",
    summary:
      "Full worked solutions to WASSCE Core Maths Paper 2 compulsory problems — algebraic simplification, mensuration, and probability.",
    keyTakeaways: [
      "Group like terms systematically before clearing fractional denominators.",
      "Write pi = 22/7 explicitly when solving cylinder and cone mensuration.",
      "Show every intermediate step to capture WAEC method marks (M1).",
    ],
    relatedPdfId: "pdf_core_maths",
  },
  {
    id: "live_physics",
    subjectId: "physics",
    title: "Kinematics in One Dimension & Motion Graphs",
    teacherName: "The Organic Chemistry Tutor",
    channelName: "Organic Chemistry Tutor · YouTube",
    youtubeVideoId: "dHjWVlfNraM",
    durationLabel: "54 min",
    summary:
      "Complete breakdown of velocity, acceleration, free fall, and selecting the right SUVAT equation under exam pressure.",
    keyTakeaways: [
      "List knowns (u, v, a, s, t) first to spot the equation skipping the unknown.",
      "Take upward acceleration as -g = -10 m/s² for vertical projection.",
      "Area under a velocity-time graph always gives total displacement.",
    ],
    relatedPdfId: "pdf_physics",
  },
  {
    id: "live_biology",
    subjectId: "biology",
    title: "Mitosis: Cell Cycle, Chromosomes & Cytokinesis",
    teacherName: "Khan Academy Biology",
    channelName: "Khan Academy · YouTube",
    youtubeVideoId: "e_8q7cPD4Z0",
    durationLabel: "16 min",
    summary:
      "Visual microscopy walkthrough of plant and animal cell division, spindle fibres, sister chromatids, and cell plate formation.",
    keyTakeaways: [
      "Plant cells divide via a cell plate; animal cells use a cleavage furrow.",
      "Mitosis maintains the diploid chromosome number (2n) in both daughter cells.",
      "Interphase DNA replication happens before Prophase begins.",
    ],
    relatedPdfId: "pdf_biology",
  },
  {
    id: "live_econ",
    subjectId: "economics",
    title: "Supply, Demand & Market Equilibrium Masterclass",
    teacherName: "Khan Academy Economics",
    channelName: "Khan Academy · YouTube",
    youtubeVideoId: "PEMkfgrifDw",
    durationLabel: "22 min",
    summary:
      "Graphical explanation of equilibrium price, excess supply, shortages, and real market clearing mechanisms.",
    keyTakeaways: [
      "Equilibrium exists strictly where quantity demanded equals quantity supplied.",
      "Prices above equilibrium create surplus inventories pushing prices down.",
      "Label both axes (Price, Quantity) and curves (DD, SS) clearly for WAEC marks.",
    ],
    relatedPdfId: "pdf_economics",
  },
  {
    id: "live_gov",
    subjectId: "government",
    title: "WASSCE Government Past Questions & Constitutional Arms",
    teacherName: "WAEC Gov Studio",
    channelName: "WASSCE Government · YouTube",
    youtubeVideoId: "D81vePxs-Uc",
    durationLabel: "28 min",
    summary:
      "High-yield WASSCE Government revision covering separation of powers, federalism, unitary systems, and West African constitutions.",
    keyTakeaways: [
      "Contrast parliamentary fusion of powers with Ghana's hybrid 1992 model.",
      "Support every essay point with a concrete West African constitutional example.",
    ],
    relatedPdfId: "pdf_government",
  },
  {
    id: "live_geo",
    subjectId: "geography",
    title: "What is Geography? Physical & Human Systems",
    teacherName: "CrashCourse Geography",
    channelName: "CrashCourse · YouTube",
    youtubeVideoId: "93LLwiMjDko",
    durationLabel: "11 min",
    summary:
      "Foundational visual class connecting physical landforms, climate belts, and human settlement patterns.",
    keyTakeaways: [
      "Physical geography explains climate & landforms; human geography tracks trade.",
      "Relate West African ITCZ migration directly to Ghana's two rainy seasons.",
    ],
    relatedPdfId: "pdf_geography",
  },
  {
    id: "live_crs",
    subjectId: "crs",
    title: "WAEC CRS Syllabus & High-Yield Exam Topics",
    teacherName: "Noble Tutorials GH",
    channelName: "WAEC CRS · YouTube",
    youtubeVideoId: "PCKXaRMTlGM",
    durationLabel: "19 min",
    summary:
      "Structured breakdown of the WAEC Christian Religious Studies syllabus — Old Testament leadership, Synoptic Gospels, and Epistles.",
    keyTakeaways: [
      "Split WASSCE CRS answers into biblical narrative and modern moral lessons.",
      "Memorise exact character roles in Exodus, Judges, and Matthew 5–7.",
    ],
    relatedPdfId: "pdf_crs",
  },
];

export const SHORT_TUTORIALS: ShortTutorialItem[] = [
  {
    id: "tut_1",
    subjectId: "emaths",
    topic: "Introduction to Derivatives & Tangent Lines",
    creator: "Khan Academy",
    duration: "8:45",
    youtubeVideoId: "g-CEQMxndhc",
    hookLine: "Find the slope and equation of a tangent line at any x value.",
    relatedPdfId: "pdf_emaths",
  },
  {
    id: "tut_2",
    subjectId: "emaths",
    topic: "Vector Components & Direction Angles",
    creator: "Khan Academy",
    duration: "7:12",
    youtubeVideoId: "hJkKADcQWj0",
    hookLine: "Convert cleanly between magnitude-bearing form and (i, j) components.",
    relatedPdfId: "pdf_emaths",
  },
  {
    id: "tut_3",
    subjectId: "core_maths",
    topic: "Basic Trigonometry (SOH CAH TOA)",
    creator: "Khan Academy",
    duration: "9:17",
    youtubeVideoId: "Jsiy4TxgIME",
    hookLine: "Master right-triangle ratios for Core Maths bearings and elevation.",
    relatedPdfId: "pdf_core_maths",
  },
  {
    id: "tut_4",
    subjectId: "core_maths",
    topic: "Factoring Quadratics Quickly",
    creator: "Khan Academy",
    duration: "6:22",
    youtubeVideoId: "p1BGDNSNOdU",
    hookLine: "Spot factor pairs in seconds without wasting time on the formula.",
    relatedPdfId: "pdf_core_maths",
  },
  {
    id: "tut_5",
    subjectId: "core_maths",
    topic: "Probability: Independent vs. Dependent Events",
    creator: "Khan Academy",
    duration: "8:04",
    youtubeVideoId: "uzkc-qNVoOk",
    hookLine: "Avoid the classic WASSCE tree-diagram trap without replacement.",
    relatedPdfId: "pdf_core_maths",
  },
  {
    id: "tut_6",
    subjectId: "physics",
    topic: "Projectile Motion Formulas Explained",
    creator: "Organic Chemistry Tutor",
    duration: "12:40",
    youtubeVideoId: "8NLzuURxFwY",
    hookLine: "Derive time of flight, maximum height, and horizontal range cleanly.",
    relatedPdfId: "pdf_physics",
  },
  {
    id: "tut_7",
    subjectId: "biology",
    topic: "Comparing Mitosis & Meiosis Side by Side",
    creator: "Khan Academy",
    duration: "6:58",
    youtubeVideoId: "IQJ4DBkCnco",
    hookLine: "Lock in diploid vs. haploid outcomes and genetic variation.",
    relatedPdfId: "pdf_biology",
  },
  {
    id: "tut_8",
    subjectId: "economics",
    topic: "Opportunity Cost & Economic Decisions",
    creator: "FITTS WASSCE Economics",
    duration: "9:30",
    youtubeVideoId: "5TI0SkoEgzA",
    hookLine: "Tailored to SHS 1–3 WASSCE marking schemes with Ghanaian examples.",
    relatedPdfId: "pdf_economics",
  },
  {
    id: "tut_9",
    subjectId: "geography",
    topic: "Human Geography & Settlement Patterns",
    creator: "CrashCourse Geography",
    duration: "10:42",
    youtubeVideoId: "4y2nndDs8m4",
    hookLine: "Understand urban hierarchy, trade routes, and cultural landscapes.",
    relatedPdfId: "pdf_geography",
  },
  {
    id: "tut_10",
    subjectId: "government",
    topic: "Introduction to Government & Political Systems",
    creator: "CrashCourse",
    duration: "6:46",
    youtubeVideoId: "lrk4oY7UxpQ",
    hookLine: "Why constitutions separate powers and protect citizen rights.",
    relatedPdfId: "pdf_government",
  },
];

export const CURATED_PDFS: CuratedPdfPack[] = [
  {
    id: "pdf_emaths",
    subjectId: "emaths",
    title: "Differentiation & Turning Points",
    subtitle: "Power, Chain, Product rules & WASSCE curve sketching",
    pdfUrl: "/pdfs/emaths_calculus.pdf",
    pageCount: 2,
    fileSizeLabel: "184 KB",
    wassceTag: "WASSCE Paper 2",
    sections: [
      {
        heading: "First Principles & Differentiation Rules",
        paragraphs: [
          "For any polynomial term y = a·xⁿ, its derivative is dy/dx = a·n·xⁿ⁻¹. The derivative of any constant c is always 0.",
          "Product Rule: d/dx (u·v) = u·(dv/dx) + v·(du/dx). Quotient Rule: d/dx (u/v) = [v·(du/dx) − u·(dv/dx)] / v².",
          "Chain Rule: dy/dx = (dy/du)·(du/dx). Ideal for composite brackets such as y = (3x − 5)⁴.",
        ],
        workedExample:
          "Find the tangent to y = 3x² − 4x + 7 at x = 2.\n1. dy/dx = 6x − 4.\n2. At x = 2, gradient m = 8 and y = 11.\n3. Tangent: y − 11 = 8(x − 2) → y = 8x − 5.",
      },
      {
        heading: "Stationary Points & Second Derivative Test",
        paragraphs: [
          "A curve has a stationary point wherever dy/dx = 0. Solve for x first.",
          "Classify via d²y/dx²: positive (> 0) is a Local Minimum; negative (< 0) is a Local Maximum; zero (= 0) requires checking sign change around x.",
        ],
        workedExample:
          "y = x³ − 3x² − 9x + 5 → dy/dx = 3(x − 3)(x + 1) = 0 → x = 3 (min, d²y/dx² = +12) and x = −1 (max, d²y/dx² = −12).",
      },
    ],
    flashcards: [
      { prompt: "When does y = f(x) have a local maximum?", answer: "When dy/dx = 0 AND d²y/dx² < 0." },
      { prompt: "State the Quotient Rule for y = u / v.", answer: "dy/dx = [v·(du/dx) − u·(dv/dx)] / v²." },
    ],
  },
  {
    id: "pdf_core_maths",
    subjectId: "core_maths",
    title: "Circle Theorems & Mensuration",
    subtitle: "Six WAEC angle theorems plus cones, cylinders & frustums",
    pdfUrl: "/pdfs/core_maths_circles.pdf",
    pageCount: 2,
    fileSizeLabel: "162 KB",
    wassceTag: "Core Compulsory",
    sections: [
      {
        heading: "The Six High-Yield WASSCE Circle Theorems",
        paragraphs: [
          "1. Angle at centre = 2 × angle at circumference subtended by the same arc.",
          "2. Angle in a semicircle is always 90°. 3. Angles in the same segment are equal.",
          "4. Opposite angles of a cyclic quadrilateral sum to 180°. 5. Tangent meets radius at 90°. 6. Alternate Segment Theorem.",
        ],
        workedExample:
          "Exam Tip: Always write the geometrical theorem in brackets beside every angle step to earn full WAEC reasoning marks.",
      },
      {
        heading: "Mensuration: Cones, Cylinders & Frustums",
        paragraphs: [
          "Cylinder CSA = 2πrh. Cone CSA = πrl where l = √(r² + h²). Cone Volume = ⅓πr²h.",
          "Frustum Volume = ⅓πh(R² + Rr + r²). Take π = 22/7 unless stated otherwise.",
        ],
        workedExample:
          "Closed cone r = 7 cm, h = 24 cm → l = √(7² + 24²) = 25 cm → TSA = (22/7)(7)(32) = 704 cm².",
      },
    ],
    flashcards: [
      { prompt: "Sum of opposite angles in a cyclic quadrilateral?", answer: "180° (supplementary)." },
      { prompt: "Slant height formula for a right circular cone?", answer: "l = √(r² + h²)." },
    ],
  },
  {
    id: "pdf_biology",
    subjectId: "biology",
    title: "Mitosis, Meiosis & Genetics",
    subtitle: "Cell division stages, crossing over & Mendelian ratios",
    pdfUrl: "/pdfs/biology_cell_division.pdf",
    pageCount: 2,
    fileSizeLabel: "158 KB",
    wassceTag: "Paper 1 & 2",
    sections: [
      {
        heading: "Mitosis vs. Meiosis (PMAT Breakdown)",
        paragraphs: [
          "Mitosis produces 2 genetically identical diploid (2n) daughter cells for growth and tissue repair.",
          "Meiosis undergoes two divisions yielding 4 haploid (n) varied gametes; crossing over at chiasmata occurs in Prophase I.",
        ],
        workedExample:
          "Plant cytokinesis builds a cell plate from the centre outward; animal cytokinesis pinches inward via a cleavage furrow.",
      },
      {
        heading: "Mendelian Inheritance & Ratios",
        paragraphs: [
          "Monohybrid F2 phenotypic ratio (complete dominance) is 3:1; genotypic ratio is 1:2:1. Dihybrid F2 phenotypic ratio is 9:3:3:1.",
          "A Test Cross crosses a dominant phenotype with homozygous recessive (tt) to reveal whether it is TT or Tt.",
        ],
        workedExample: "Cross Tt × Tt → Genotypes TT, Tt, Tt, tt → 75% Tall, 25% Dwarf (3:1).",
      },
    ],
    flashcards: [
      { prompt: "When does crossing over occur in meiosis?", answer: "Prophase I at chiasmata." },
    ],
  },
  {
    id: "pdf_physics",
    subjectId: "physics",
    title: "Kinematics, Projectiles & Electricity",
    subtitle: "SUVAT equations, angled projectiles & Ohm's law",
    pdfUrl: "/pdfs/physics_kinematics.pdf",
    pageCount: 2,
    fileSizeLabel: "175 KB",
    wassceTag: "Calculations",
    sections: [
      {
        heading: "Equations of Uniformly Accelerated Motion",
        paragraphs: [
          "SUVAT: v = u + at; s = ut + ½at²; v² = u² + 2as; s = ½(u + v)t.",
          "Projectile (g = 10 m/s²): T = (2u sin θ)/g, H = (u² sin²θ)/(2g), R = (u² sin 2θ)/g (max at θ = 45°).",
        ],
        workedExample: "Ball kicked at 20 m/s at 30°: T = (2×20×0.5)/10 = 2.0 s; H = (400×0.25)/20 = 5.0 m.",
      },
      {
        heading: "Current Electricity & Internal Resistance",
        paragraphs: [
          "Ohm's Law: V = IR. With internal resistance r: E = I(R + r) = V + Ir (lost volts = Ir). Power P = IV = I²R = V²/R.",
        ],
        workedExample: "12 V cell (r = 1 Ω) driving R = 5 Ω → I = 12/6 = 2.0 A, V = 10 V, lost volts = 2 V.",
      },
    ],
    flashcards: [
      { prompt: "Launch angle for maximum horizontal range?", answer: "45° (where sin 2θ = 1)." },
    ],
  },
  {
    id: "pdf_economics",
    subjectId: "economics",
    title: "Demand, Supply & Elasticity",
    subtitle: "Market equilibrium shifts, PED & total revenue rules",
    pdfUrl: "/pdfs/economics_markets.pdf",
    pageCount: 2,
    fileSizeLabel: "149 KB",
    wassceTag: "Microeconomics",
    sections: [
      {
        heading: "Demand, Supply & Market Equilibrium",
        paragraphs: [
          "Own-price changes cause movement along the curve. Income, tastes, population, and related-good prices shift the entire curve.",
          "Equilibrium occurs where Qd = Qs.",
        ],
        workedExample: "Qd = 80 − 2P, Qs = 20 + 4P → 60 = 6P → Equilibrium P = GH₵ 10, Q = 60 units.",
      },
      {
        heading: "Price Elasticity of Demand (PED)",
        paragraphs: [
          "PED = (%ΔQd) / (%ΔP). Elastic (|PED| > 1): lower price raises revenue. Inelastic (|PED| < 1): higher price raises revenue.",
        ],
        workedExample: "Price rises 20%, Qd falls 10% → |PED| = 0.5 (Inelastic).",
      },
    ],
    flashcards: [
      { prompt: "Movement along DD vs. shift of DD?", answer: "Own price moves along; non-price determinants shift the curve." },
    ],
  },
  {
    id: "pdf_government",
    subjectId: "government",
    title: "1992 Constitution & Separation of Powers",
    subtitle: "Executive, Legislature, Judiciary & checks in Ghana",
    pdfUrl: "/pdfs/government_constitution.pdf",
    pageCount: 1,
    fileSizeLabel: "112 KB",
    wassceTag: "Ghana Civics",
    sections: [
      {
        heading: "Arms of Government & Checks and Balances",
        paragraphs: [
          "Ghana's 1992 Constitution shares power among the Executive, Unicameral Parliament, and independent Judiciary.",
          "Article 78 requires a majority of Ministers to come from Parliament, creating a hybrid system with judicial review by the Supreme Court.",
        ],
        workedExample: "Cite Article 78 as direct proof of partial separation of powers in Ghana's Fourth Republic.",
      },
    ],
    flashcards: [
      { prompt: "Why is Ghana's 1992 Constitution hybrid?", answer: "Elected executive President plus majority of Ministers appointed from Parliament (Art. 78)." },
    ],
  },
  {
    id: "pdf_geography",
    subjectId: "geography",
    title: "West African Climate & Map Reading",
    subtitle: "ITCZ, SW Monsoon, Harmattan & contour interpretation",
    pdfUrl: "/pdfs/geography_climate.pdf",
    pageCount: 1,
    fileSizeLabel: "118 KB",
    wassceTag: "Physical Geo",
    sections: [
      {
        heading: "ITCZ, Harmattan & Monsoon Winds in Ghana",
        paragraphs: [
          "Tropical Maritime (SW Monsoon, mT) from the Atlantic brings double-maxima rains to southern Ghana. Tropical Continental (NE Trade Winds, cT) from the Sahara brings dry, dusty Harmattan (Nov–Feb).",
          "Representative Fraction 1:50,000 means 1 cm = 0.5 km on the ground.",
        ],
        workedExample: "6.4 cm on a 1:50,000 map equals 6.4 × 0.5 = 3.2 km ground distance.",
      },
    ],
    flashcards: [
      { prompt: "Which air mass brings Harmattan to Ghana?", answer: "Tropical Continental (cT) North-East Trade Winds from the Sahara." },
    ],
  },
  {
    id: "pdf_crs",
    subjectId: "crs",
    title: "Synoptic Gospels & Leadership Themes",
    subtitle: "Moses, Joshua, Deborah, Beatitudes & moral lessons",
    pdfUrl: "/pdfs/crs_synoptic_gospels.pdf",
    pageCount: 1,
    fileSizeLabel: "108 KB",
    wassceTag: "Essay Guide",
    sections: [
      {
        heading: "Biblical Leadership & Discipleship",
        paragraphs: [
          "Moses (Exodus 3), Joshua, and Deborah (Judges 4) illustrate humility, faithful succession, judicial wisdom, and courageous leadership.",
          "The Beatitudes (Matthew 5) emphasize inner righteousness, peacemaking, and integrity.",
        ],
        workedExample: "Link Part (b) moral lessons directly to Ghanaian school leadership, exam integrity, and civic peace.",
      },
    ],
    flashcards: [
      { prompt: "Two standard parts of WASSCE CRS essays?", answer: "(a) Accurate biblical narration; (b) Practical moral lessons for modern society." },
    ],
  },
];

export const CURATED_QUIZ_BANKS: CuratedQuizBank[] = [
  {
    id: "quiz_core_maths",
    subjectId: "core_maths",
    title: "WASSCE Core Maths Sprint",
    topicArea: "Circle Theorems, Algebra & Mensuration",
    secondsPerQuestion: 30,
    questions: [
      {
        prompt: "An arc subtends an angle of 64° at the circumference of a circle. What angle does it subtend at the centre?",
        options: ["32°", "64°", "116°", "128°"],
        correctIndex: 3,
        explanation: "Angle at the centre is twice the angle at the circumference subtended by the same arc: 2 × 64° = 128°.",
        yearTag: "WASSCE 2024",
      },
      {
        prompt: "In a cyclic quadrilateral PQRS, ∠P = 78°. What is the value of the opposite angle ∠R?",
        options: ["78°", "102°", "112°", "180°"],
        correctIndex: 1,
        explanation: "Opposite angles of a cyclic quadrilateral are supplementary: 180° − 78° = 102°.",
        yearTag: "WASSCE 2023",
      },
      {
        prompt: "Find the slant height of a right circular cone of base radius 7 cm and perpendicular height 24 cm.",
        options: ["17 cm", "25 cm", "31 cm", "26 cm"],
        correctIndex: 1,
        explanation: "Using Pythagoras: l = √(7² + 24²) = √625 = 25 cm.",
        yearTag: "WASSCE 2025",
      },
      {
        prompt: "Factorize completely: x² − 7x + 12.",
        options: ["(x − 3)(x − 4)", "(x + 3)(x − 4)", "(x − 2)(x − 6)", "(x + 3)(x + 4)"],
        correctIndex: 0,
        explanation: "Two numbers multiplying to +12 and adding to −7 are −3 and −4.",
        yearTag: "WASSCE 2022",
      },
    ],
  },
  {
    id: "quiz_emaths",
    subjectId: "emaths",
    title: "E-Maths Calculus & Vectors",
    topicArea: "Differentiation, Turning Points & Vectors",
    secondsPerQuestion: 35,
    questions: [
      {
        prompt: "Find dy/dx if y = 3x³ − 5x² + 4x − 9.",
        options: ["9x² − 10x + 4", "9x² − 5x + 4", "3x² − 10x − 9", "6x² − 10x + 4"],
        correctIndex: 0,
        explanation: "Power rule term by term: 9x² − 10x + 4.",
        yearTag: "WASSCE 2024",
      },
      {
        prompt: "At a stationary point of y = f(x), if d²y/dx² > 0, the point is a:",
        options: ["Local maximum", "Local minimum", "Point of inflexion", "Vertical asymptote"],
        correctIndex: 1,
        explanation: "dy/dx = 0 and d²y/dx² > 0 indicates concave-upward curvature: a local minimum.",
        yearTag: "WASSCE 2025",
      },
      {
        prompt: "What is the magnitude of vector v = 3i − 4j?",
        options: ["1", "5", "7", "25"],
        correctIndex: 1,
        explanation: "|v| = √(3² + (−4)²) = √25 = 5.",
        yearTag: "WASSCE 2023",
      },
    ],
  },
  {
    id: "quiz_biology",
    subjectId: "biology",
    title: "Biology Cell Division & Genetics",
    topicArea: "Mitosis, Meiosis & Mendelian Crosses",
    secondsPerQuestion: 25,
    questions: [
      {
        prompt: "During which stage of meiosis does crossing over between homologous chromosomes occur?",
        options: ["Metaphase I", "Prophase I", "Anaphase II", "Telophase I"],
        correctIndex: 1,
        explanation: "Homologous chromosomes exchange segments at chiasmata during Prophase I.",
        yearTag: "WASSCE 2024",
      },
      {
        prompt: "Crossing two heterozygous tall pea plants (Tt × Tt) produces what F2 phenotypic ratio?",
        options: ["1 : 1", "2 : 1", "3 : 1", "9 : 3 : 3 : 1"],
        correctIndex: 2,
        explanation: "TT, Tt, Tt, tt yield 3 Tall : 1 Dwarf.",
        yearTag: "WASSCE 2023",
      },
      {
        prompt: "How many daughter cells are formed at the end of meiosis, and what is their ploidy?",
        options: ["2 diploid cells", "2 haploid cells", "4 diploid cells", "4 haploid cells"],
        correctIndex: 3,
        explanation: "Meiosis produces 4 genetically varied haploid (n) gametes.",
        yearTag: "WASSCE 2025",
      },
    ],
  },
  {
    id: "quiz_physics",
    subjectId: "physics",
    title: "Physics Mechanics & Circuits",
    topicArea: "Projectiles, SUVAT & Ohm's Law",
    secondsPerQuestion: 30,
    questions: [
      {
        prompt: "At what launch angle θ is horizontal projectile range maximized?",
        options: ["30°", "45°", "60°", "90°"],
        correctIndex: 1,
        explanation: "R = (u² sin 2θ)/g peaks when sin 2θ = 1, i.e., θ = 45°.",
        yearTag: "WASSCE 2024",
      },
      {
        prompt: "A 12 V battery with 1 Ω internal resistance drives a 5 Ω resistor. Find the current.",
        options: ["1.5 A", "2.0 A", "2.4 A", "6.0 A"],
        correctIndex: 1,
        explanation: "I = E / (R + r) = 12 / 6 = 2.0 A.",
        yearTag: "WASSCE 2023",
      },
      {
        prompt: "The area under a velocity-time graph represents:",
        options: ["Acceleration", "Force", "Displacement", "Momentum"],
        correctIndex: 2,
        explanation: "Integrating velocity over time gives displacement.",
        yearTag: "WASSCE 2022",
      },
    ],
  },
];

export const EDU_NEWS_GH: EduNewsArticle[] = [
  {
    id: "news_1",
    category: "Teachers & Strikes",
    headline: "Teacher Unions Issue One-Week Strike Advisory; GES Confirms Talks & Resumption Window",
    source: "Edu News GH · Accra Desk",
    publishedAgo: "2h ago",
    readMinutes: "3 min read",
    isUrgent: true,
    summary:
      "GNAT, NAGRAT, and CCT-GH announce a temporary one-week classroom withdrawal pending negotiations with the Ministry of Education, with classes expected to resume next Monday.",
    bodyParagraphs: [
      "Pre-tertiary teacher unions in Ghana have notified school heads of a temporary one-week industrial action while negotiations over conditions of service and teaching allowances continue with the Ministry of Education.",
      "The Ghana Education Service (GES) has advised all Senior High School students — especially Form 3 WASSCE candidates — to remain calm on campus and continue supervised prep hours.",
      "Union representatives indicated that if joint mediation reaches agreement before Friday afternoon, regular classroom lessons resume Monday at 7:30 AM. EDUCLASS keeps live YouTube revision sessions and PDF packs available throughout the week.",
    ],
  },
  {
    id: "news_2",
    category: "WAEC",
    headline: "WAEC Releases Updated WASSCE Core & Elective Timetable Guidelines for SHS 3 Candidates",
    source: "WAEC Ghana Bulletin",
    publishedAgo: "5h ago",
    readMinutes: "2 min read",
    isUrgent: false,
    summary:
      "Candidates are reminded to verify subject combinations, biometric index numbers, and approved non-programmable scientific calculators ahead of practicals.",
    bodyParagraphs: [
      "The West African Examinations Council (WAEC) Ghana office has circulated its preparation checklist for upcoming Senior High School WASSCE candidates across all 16 regions.",
      "Chief examiners highlighted two avoidable mistakes: skipping geometrical reasons in Core Maths Circle Theorems and omitting axis labels on Economics equilibrium diagrams.",
    ],
  },
  {
    id: "news_3",
    category: "GES",
    headline: "GES Publishes Term Calendar & Mid-Semester Break Dates for Single- and Transitional-Track SHS",
    source: "GES Public Affairs",
    publishedAgo: "1d ago",
    readMinutes: "2 min read",
    isUrgent: false,
    summary:
      "Updated reporting dates, vacation windows, and regional science practical schedules confirmed for all public Senior High Schools.",
    bodyParagraphs: [
      "The Ghana Education Service has issued an updated academic calendar clarifying reporting weekends and mid-semester revision breaks for SHS 1, SHS 2, and SHS 3 students nationwide.",
    ],
  },
  {
    id: "news_4",
    category: "Scholarships",
    headline: "GETFund & KNUST / UG Early Merit Scholarship Portal Opens for Final-Year SHS Students",
    source: "Ghana Tertiary Digest",
    publishedAgo: "2d ago",
    readMinutes: "3 min read",
    isUrgent: false,
    summary:
      "SHS 3 students with strong mock exam transcripts can begin assembling recommendation letters and personal statements early.",
    bodyParagraphs: [
      "Final-year Ghanaian SHS students preparing for KNUST, University of Ghana (Legon), UCC, and UMaT are encouraged to prepare academic transcripts and leadership records ahead of the merit scholarship cycle.",
    ],
  },
];
