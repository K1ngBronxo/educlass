export interface StarterPack {
  id: string;
  subjectId: string;
  title: string;
  sections: { heading: string; paragraphs: string[]; workedExample: string }[];
  cards: { front: string; back: string }[];
}

/** Short notes written for EduClass, for students who have nothing to upload yet. */
export const STARTER_PACKS: StarterPack[] = [
  {
    "id": "emaths",
    "subjectId": "emaths",
    "title": "Differentiation & Turning Points",
    "sections": [
      {
        "heading": "First Principles & Differentiation Rules",
        "paragraphs": [
          "For any polynomial term y = a·xⁿ, its derivative is dy/dx = a·n·xⁿ⁻¹. The derivative of any constant c is always 0.",
          "Product Rule: d/dx (u·v) = u·(dv/dx) + v·(du/dx). Quotient Rule: d/dx (u/v) = [v·(du/dx) − u·(dv/dx)] / v².",
          "Chain Rule: dy/dx = (dy/du)·(du/dx). Ideal for composite brackets such as y = (3x − 5)⁴."
        ],
        "workedExample": "Find the tangent to y = 3x² − 4x + 7 at x = 2.\n1. dy/dx = 6x − 4.\n2. At x = 2, gradient m = 8 and y = 11.\n3. Tangent: y − 11 = 8(x − 2) → y = 8x − 5."
      },
      {
        "heading": "Stationary Points & Second Derivative Test",
        "paragraphs": [
          "A curve has a stationary point wherever dy/dx = 0. Solve for x first.",
          "Classify via d²y/dx²: positive (> 0) is a Local Minimum; negative (< 0) is a Local Maximum; zero (= 0) requires checking sign change around x."
        ],
        "workedExample": "y = x³ − 3x² − 9x + 5 → dy/dx = 3(x − 3)(x + 1) = 0 → x = 3 (min, d²y/dx² = +12) and x = −1 (max, d²y/dx² = −12)."
      }
    ],
    "cards": [
      {
        "front": "When does y = f(x) have a local maximum?",
        "back": "When dy/dx = 0 AND d²y/dx² < 0."
      },
      {
        "front": "State the Quotient Rule for y = u / v.",
        "back": "dy/dx = [v·(du/dx) − u·(dv/dx)] / v²."
      }
    ]
  },
  {
    "id": "core_maths",
    "subjectId": "core_maths",
    "title": "Circle Theorems & Mensuration",
    "sections": [
      {
        "heading": "The Six High-Yield WASSCE Circle Theorems",
        "paragraphs": [
          "1. Angle at centre = 2 × angle at circumference subtended by the same arc.",
          "2. Angle in a semicircle is always 90°. 3. Angles in the same segment are equal.",
          "4. Opposite angles of a cyclic quadrilateral sum to 180°. 5. Tangent meets radius at 90°. 6. Alternate Segment Theorem."
        ],
        "workedExample": "Exam Tip: Always write the geometrical theorem in brackets beside every angle step to earn full WAEC reasoning marks."
      },
      {
        "heading": "Mensuration: Cones, Cylinders & Frustums",
        "paragraphs": [
          "Cylinder CSA = 2πrh. Cone CSA = πrl where l = √(r² + h²). Cone Volume = ⅓πr²h.",
          "Frustum Volume = ⅓πh(R² + Rr + r²). Take π = 22/7 unless stated otherwise."
        ],
        "workedExample": "Closed cone r = 7 cm, h = 24 cm → l = √(7² + 24²) = 25 cm → TSA = (22/7)(7)(32) = 704 cm²."
      }
    ],
    "cards": [
      {
        "front": "Sum of opposite angles in a cyclic quadrilateral?",
        "back": "180° (supplementary)."
      },
      {
        "front": "Slant height formula for a right circular cone?",
        "back": "l = √(r² + h²)."
      }
    ]
  },
  {
    "id": "biology",
    "subjectId": "biology",
    "title": "Mitosis, Meiosis & Genetics",
    "sections": [
      {
        "heading": "Mitosis vs. Meiosis (PMAT Breakdown)",
        "paragraphs": [
          "Mitosis produces 2 genetically identical diploid (2n) daughter cells for growth and tissue repair.",
          "Meiosis undergoes two divisions yielding 4 haploid (n) varied gametes; crossing over at chiasmata occurs in Prophase I."
        ],
        "workedExample": "Plant cytokinesis builds a cell plate from the centre outward; animal cytokinesis pinches inward via a cleavage furrow."
      },
      {
        "heading": "Mendelian Inheritance & Ratios",
        "paragraphs": [
          "Monohybrid F2 phenotypic ratio (complete dominance) is 3:1; genotypic ratio is 1:2:1. Dihybrid F2 phenotypic ratio is 9:3:3:1.",
          "A Test Cross crosses a dominant phenotype with homozygous recessive (tt) to reveal whether it is TT or Tt."
        ],
        "workedExample": "Cross Tt × Tt → Genotypes TT, Tt, Tt, tt → 75% Tall, 25% Dwarf (3:1)."
      }
    ],
    "cards": [
      {
        "front": "When does crossing over occur in meiosis?",
        "back": "Prophase I at chiasmata."
      }
    ]
  },
  {
    "id": "physics",
    "subjectId": "physics",
    "title": "Kinematics, Projectiles & Electricity",
    "sections": [
      {
        "heading": "Equations of Uniformly Accelerated Motion",
        "paragraphs": [
          "SUVAT: v = u + at; s = ut + ½at²; v² = u² + 2as; s = ½(u + v)t.",
          "Projectile (g = 10 m/s²): T = (2u sin θ)/g, H = (u² sin²θ)/(2g), R = (u² sin 2θ)/g (max at θ = 45°)."
        ],
        "workedExample": "Ball kicked at 20 m/s at 30°: T = (2×20×0.5)/10 = 2.0 s; H = (400×0.25)/20 = 5.0 m."
      },
      {
        "heading": "Current Electricity & Internal Resistance",
        "paragraphs": [
          "Ohm's Law: V = IR. With internal resistance r: E = I(R + r) = V + Ir (lost volts = Ir). Power P = IV = I²R = V²/R."
        ],
        "workedExample": "12 V cell (r = 1 Ω) driving R = 5 Ω → I = 12/6 = 2.0 A, V = 10 V, lost volts = 2 V."
      }
    ],
    "cards": [
      {
        "front": "Launch angle for maximum horizontal range?",
        "back": "45° (where sin 2θ = 1)."
      }
    ]
  },
  {
    "id": "economics",
    "subjectId": "economics",
    "title": "Demand, Supply & Elasticity",
    "sections": [
      {
        "heading": "Demand, Supply & Market Equilibrium",
        "paragraphs": [
          "Own-price changes cause movement along the curve. Income, tastes, population, and related-good prices shift the entire curve.",
          "Equilibrium occurs where Qd = Qs."
        ],
        "workedExample": "Qd = 80 − 2P, Qs = 20 + 4P → 60 = 6P → Equilibrium P = GH₵ 10, Q = 60 units."
      },
      {
        "heading": "Price Elasticity of Demand (PED)",
        "paragraphs": [
          "PED = (%ΔQd) / (%ΔP). Elastic (|PED| > 1): lower price raises revenue. Inelastic (|PED| < 1): higher price raises revenue."
        ],
        "workedExample": "Price rises 20%, Qd falls 10% → |PED| = 0.5 (Inelastic)."
      }
    ],
    "cards": [
      {
        "front": "Movement along DD vs. shift of DD?",
        "back": "Own price moves along; non-price determinants shift the curve."
      }
    ]
  },
  {
    "id": "government",
    "subjectId": "government",
    "title": "1992 Constitution & Separation of Powers",
    "sections": [
      {
        "heading": "Arms of Government & Checks and Balances",
        "paragraphs": [
          "Ghana's 1992 Constitution shares power among the Executive, Unicameral Parliament, and independent Judiciary.",
          "Article 78 requires a majority of Ministers to come from Parliament, creating a hybrid system with judicial review by the Supreme Court."
        ],
        "workedExample": "Cite Article 78 as direct proof of partial separation of powers in Ghana's Fourth Republic."
      }
    ],
    "cards": [
      {
        "front": "Why is Ghana's 1992 Constitution hybrid?",
        "back": "Elected executive President plus majority of Ministers appointed from Parliament (Art. 78)."
      }
    ]
  },
  {
    "id": "geography",
    "subjectId": "geography",
    "title": "West African Climate & Map Reading",
    "sections": [
      {
        "heading": "ITCZ, Harmattan & Monsoon Winds in Ghana",
        "paragraphs": [
          "Tropical Maritime (SW Monsoon, mT) from the Atlantic brings double-maxima rains to southern Ghana. Tropical Continental (NE Trade Winds, cT) from the Sahara brings dry, dusty Harmattan (Nov–Feb).",
          "Representative Fraction 1:50,000 means 1 cm = 0.5 km on the ground."
        ],
        "workedExample": "6.4 cm on a 1:50,000 map equals 6.4 × 0.5 = 3.2 km ground distance."
      }
    ],
    "cards": [
      {
        "front": "Which air mass brings Harmattan to Ghana?",
        "back": "Tropical Continental (cT) North-East Trade Winds from the Sahara."
      }
    ]
  },
  {
    "id": "crs",
    "subjectId": "crs",
    "title": "Synoptic Gospels & Leadership Themes",
    "sections": [
      {
        "heading": "Biblical Leadership & Discipleship",
        "paragraphs": [
          "Moses (Exodus 3), Joshua, and Deborah (Judges 4) illustrate humility, faithful succession, judicial wisdom, and courageous leadership.",
          "The Beatitudes (Matthew 5) emphasize inner righteousness, peacemaking, and integrity."
        ],
        "workedExample": "Link Part (b) moral lessons directly to Ghanaian school leadership, exam integrity, and civic peace."
      }
    ],
    "cards": [
      {
        "front": "Two standard parts of WASSCE CRS essays?",
        "back": "(a) Accurate biblical narration; (b) Practical moral lessons for modern society."
      }
    ]
  }
];
