export interface StarterPack {
  id: string;
  subjectId: string;
  /** Other subjects that teach the same thing */
  alsoFor?: string[];
  title: string;
  sections: { heading: string; paragraphs: string[]; workedExample: string }[];
  cards: { front: string; back: string }[];
}

/** Short notes written for EduClass, for students who have nothing to upload yet. */
export const STARTER_PACKS: StarterPack[] = [
  {
    id: "robotics", subjectId: "robotics", alsoFor: ["engineering_design", "engineering", "computing"],
    title: "Design a line-following robot",
    sections: [
      {heading: "Sense, decide, act", paragraphs: [
        "A robot follows dark tape on a pale floor. Its light sensors measure reflected light. The controller compares those readings with a threshold, then adjusts the two wheel motors.",
        "Measure both surfaces first. Recheck the threshold when the lighting changes."
      ], workedExample: "Suppose tape reads 20 and floor reads 80. The midpoint (20 + 80) ÷ 2 = 50 is a starting threshold. A reading of 32 is on the darker side."},
      {heading: "Test the steering rule", paragraphs: [
        "Put two sensors side by side. If only the left sensor detects tape, slow the left wheel to turn left. Reverse the rule for the right sensor. Stop if the robot loses the line.",
        "Keep the same track and lighting while changing speed. Count how often the robot leaves the tape over five runs at each speed."
      ], workedExample: "At low speed the robot finishes four of five runs. At high speed it finishes two. The observed completion rates are 80% and 40%. Repeat before choosing a final speed."}
    ],
    cards: [
      {front:"What converts a light measurement into a steering decision?",back:"The controller compares sensor readings with a threshold and applies the steering rule."},
      {front:"Why control lighting during a speed test?",back:"Lighting changes sensor readings and could affect the result independently of speed."}
    ]
  },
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
  },
  {
    "id": "english",
    "subjectId": "english",
    "title": "Concord: Making Verbs Agree",
    "sections": [
      {
        "heading": "Subject and Verb Agreement",
        "paragraphs": [
          "A singular subject takes a singular verb and a plural subject takes a plural verb: The boy runs. The boys run.",
          "Words between the subject and the verb do not change the verb. In 'The box of mangoes is heavy', the subject is box, not mangoes.",
          "Each, every, everyone, nobody and either are singular. They take a singular verb."
        ],
        "workedExample": "The list of names (is / are) on the board.\n1. Find the subject: list.\n2. List is singular.\n3. Answer: The list of names is on the board."
      },
      {
        "heading": "Harder Cases of Concord",
        "paragraphs": [
          "Two subjects joined by 'and' are usually plural: Ama and Kofi are here. When both words name one person or thing, use a singular verb: My friend and adviser is here.",
          "With 'or', 'either ... or' and 'neither ... nor', the verb agrees with the nearer subject.",
          "'As well as', 'together with' and 'in addition to' do not make a subject plural."
        ],
        "workedExample": "Neither the teacher nor the students (was / were) late.\n1. The nearer subject is students.\n2. Students is plural.\n3. Answer: were."
      }
    ],
    "cards": [
      {
        "front": "Which subject does the verb follow after 'neither ... nor'?",
        "back": "The one nearer to the verb."
      },
      {
        "front": "Correct this: Everyone are ready.",
        "back": "Everyone is ready. 'Everyone' is singular."
      }
    ]
  },
  {
    "id": "int_science",
    "subjectId": "int_science",
    "title": "Acids, Bases and Salts",
    "sections": [
      {
        "heading": "Acids, Bases and the pH Scale",
        "paragraphs": [
          "An acid gives hydrogen ions, H⁺, in water. It turns blue litmus red. A base neutralises an acid, and a base that dissolves in water is an alkali. An alkali turns red litmus blue.",
          "The pH scale is commonly shown from 0 to 14. Below 7 is acidic, 7 is neutral and above 7 is alkaline (at 25 °C)."
        ],
        "workedExample": "Lemon juice has a pH of about 2 and soap solution about 9.\n1. 2 is below 7, so lemon juice is acidic.\n2. 9 is above 7, so soap solution is alkaline."
      },
      {
        "heading": "Neutralisation and Salts",
        "paragraphs": [
          "Acid + base → salt + water. The salt takes its name from both: hydrochloric acid gives chlorides, sulphuric acid gives sulphates and nitric acid gives nitrates.",
          "Acid + carbonate → salt + water + carbon dioxide. Farmers use this kind of reaction when they add lime to soil that is too acidic."
        ],
        "workedExample": "Hydrochloric acid reacts with sodium hydroxide.\n1. Sodium comes from the base, chloride from the acid.\n2. HCl + NaOH → NaCl + H₂O.\n3. The salt is sodium chloride."
      }
    ],
    "cards": [
      {
        "front": "What does an acid do to litmus?",
        "back": "It turns blue litmus red."
      },
      {
        "front": "Acid + base gives what?",
        "back": "Salt + water."
      }
    ]
  },
  {
    "id": "social",
    "subjectId": "social",
    "title": "Our Environment",
    "sections": [
      {
        "heading": "Physical and Social Environment",
        "paragraphs": [
          "The physical environment is our natural surroundings and what people have built: land, water, air, plants, roads and buildings.",
          "The social environment is the people around us and how they live together: family, school, customs, religion and laws."
        ],
        "workedExample": "Sort these: a river, a naming ceremony, a market building, chieftaincy.\n1. Physical: the river and the market building.\n2. Social: the naming ceremony and chieftaincy."
      },
      {
        "heading": "Problems and Solutions",
        "paragraphs": [
          "Common problems in Ghana include poor waste disposal, illegal mining that pollutes rivers, bush burning and cutting trees without replanting.",
          "A strong exam answer gives the cause, the effect and a solution, and says who should act: individuals, communities or government."
        ],
        "workedExample": "Problem: plastic waste in gutters.\n1. Cause: people drop water sachets in drains.\n2. Effect: gutters block, floods follow and mosquitoes breed.\n3. Solution: more bins, regular collection, and enforcing sanitation by-laws."
      }
    ],
    "cards": [
      {
        "front": "Give two parts of the social environment.",
        "back": "Any two of: family, customs, religion, laws, school."
      },
      {
        "front": "What three things make a strong answer on an environmental problem?",
        "back": "The cause, the effect and a solution."
      }
    ]
  },
  {
    "id": "chemistry",
    "subjectId": "chemistry",
    "title": "The Mole and Concentration",
    "sections": [
      {
        "heading": "Moles, Mass and Molar Mass",
        "paragraphs": [
          "One mole contains 6.02 × 10²³ particles.",
          "Amount in moles: n = m ÷ M, where m is the mass in grams and M is the molar mass in g/mol. Add the relative atomic masses to find M."
        ],
        "workedExample": "How many moles are in 4.0 g of NaOH? (Na = 23, O = 16, H = 1)\n1. M = 23 + 16 + 1 = 40 g/mol.\n2. n = 4.0 ÷ 40 = 0.10 mol."
      },
      {
        "heading": "Concentration of a Solution",
        "paragraphs": [
          "Concentration: C = n ÷ V, with V in dm³.",
          "Change cm³ to dm³ by dividing by 1000. Forgetting this is the most common slip."
        ],
        "workedExample": "0.10 mol of NaOH is dissolved to make 250 cm³ of solution.\n1. V = 250 ÷ 1000 = 0.25 dm³.\n2. C = 0.10 ÷ 0.25 = 0.40 mol/dm³."
      }
    ],
    "cards": [
      {
        "front": "How do you find moles from mass?",
        "back": "n = m ÷ M."
      },
      {
        "front": "How do you change cm³ to dm³?",
        "back": "Divide by 1000."
      }
    ]
  },
  {
    "id": "ict",
    "subjectId": "ict",
    "title": "How a Computer Works",
    "sections": [
      {
        "heading": "Hardware, Software and Storage",
        "paragraphs": [
          "Hardware is the parts you can touch. Software is the programs that tell the hardware what to do.",
          "The CPU carries out instructions. RAM holds what the computer is working on and is cleared when power goes off. A hard disk or SSD keeps files without power."
        ],
        "workedExample": "You are typing a letter and the lights go off before you save.\n1. The letter was in RAM.\n2. RAM needs power, so the unsaved work is lost.\n3. Saving copies it to the disk, which keeps it."
      },
      {
        "heading": "Binary Numbers",
        "paragraphs": [
          "Computers store everything as binary, using only 0 and 1. One binary digit is a bit and 8 bits make a byte.",
          "Place values double from right to left: 1, 2, 4, 8, 16."
        ],
        "workedExample": "Change 1101 in binary to a decimal number.\n1. Place values: 8, 4, 2, 1.\n2. 8 + 4 + 0 + 1 = 13."
      }
    ],
    "cards": [
      {
        "front": "What happens to RAM when the power goes off?",
        "back": "It is cleared."
      },
      {
        "front": "How many bits are in a byte?",
        "back": "8."
      }
    ]
  },
  {
    "id": "entrepreneurship",
    "subjectId": "entrepreneurship",
    "title": "Costs, Price and Profit",
    "sections": [
      {
        "heading": "Fixed and Variable Costs",
        "paragraphs": [
          "Fixed costs stay the same however much you make, such as shop rent. Variable costs go up with each item, such as flour for bread.",
          "Total cost = fixed costs + variable costs. Profit = sales - total cost."
        ],
        "workedExample": "A baker pays GH₵300 rent, spends GH₵4 on each loaf and sells 200 loaves at GH₵7.\n1. Total cost = 300 + (4 × 200) = GH₵1,100.\n2. Sales = 7 × 200 = GH₵1,400.\n3. Profit = 1,400 - 1,100 = GH₵300."
      },
      {
        "heading": "Break-even Point",
        "paragraphs": [
          "At break-even, sales equal total cost. There is no profit and no loss.",
          "Break-even quantity = fixed costs ÷ (selling price - variable cost per item)."
        ],
        "workedExample": "Fixed costs are GH₵600. Each item costs GH₵6 to make and sells at GH₵10.\n1. Each sale leaves 10 - 6 = GH₵4.\n2. 600 ÷ 4 = 150.\n3. The business must sell 150 items to break even."
      }
    ],
    "cards": [
      {
        "front": "What is break-even?",
        "back": "The point where sales equal total cost."
      },
      {
        "front": "Is shop rent a fixed or a variable cost?",
        "back": "Fixed."
      }
    ]
  },
  {
    "id": "tech_drawing",
    "subjectId": "tech_drawing",
    "title": "Scales and Orthographic Projection",
    "alsoFor": [
      "design_comm"
    ],
    "sections": [
      {
        "heading": "Drawing to Scale",
        "paragraphs": [
          "A scale compares the drawing with the real object. At 1:50, 1 mm on paper stands for 50 mm in real life.",
          "Drawing size = real size ÷ scale factor. Work in millimetres throughout, and write real sizes on the drawing."
        ],
        "workedExample": "A wall is 4.5 m long. How long is it at 1:50?\n1. 4.5 m = 4500 mm.\n2. 4500 ÷ 50 = 90 mm."
      },
      {
        "heading": "First and Third Angle Projection",
        "paragraphs": [
          "Orthographic projection shows an object in separate flat views: front elevation, end elevation and plan.",
          "In first angle, the plan goes below the front elevation, and the view from the left is drawn on the right.",
          "In third angle, the plan goes above the front elevation, and the view from the left is drawn on the left. Always show the projection symbol."
        ],
        "workedExample": "You are drawing in first angle and need the plan and the view from the left.\n1. Draw the front elevation first.\n2. Project the plan straight down below it.\n3. Draw the view from the left on the right side."
      }
    ],
    "cards": [
      {
        "front": "Where does the plan go in first angle projection?",
        "back": "Below the front elevation."
      },
      {
        "front": "What does 1:50 mean?",
        "back": "1 unit on the drawing stands for 50 of the same units in real life."
      }
    ]
  },
  {
    "id": "t_vehicle",
    "subjectId": "t_vehicle",
    "title": "The Four-Stroke Engine",
    "alsoFor": [
      "t_heavy",
      "t_small_engine",
      "auto_metal",
      "auto_mech"
    ],
    "sections": [
      {
        "heading": "The Four Strokes",
        "paragraphs": [
          "Intake: the piston moves down and draws in the charge. Compression: it moves up and squeezes it. Power: the burning charge pushes the piston down. Exhaust: the piston moves up and pushes out the burnt gas.",
          "One full cycle takes four strokes, which is two turns of the crankshaft.",
          "A petrol engine lights the mixture with a spark plug. A diesel engine compresses air until it is hot enough to ignite the fuel sprayed in."
        ],
        "workedExample": "An engine runs at 3000 revolutions per minute. How many power strokes does one cylinder make in a minute?\n1. There is one power stroke in every two turns.\n2. 3000 ÷ 2 = 1500 power strokes."
      },
      {
        "heading": "Compression Ratio",
        "paragraphs": [
          "Swept volume is the space the piston moves through. Clearance volume is the space left above it at the top.",
          "Compression ratio = (swept volume + clearance volume) ÷ clearance volume."
        ],
        "workedExample": "Swept volume is 450 cm³ and clearance volume is 50 cm³.\n1. 450 + 50 = 500.\n2. 500 ÷ 50 = 10.\n3. The compression ratio is 10:1."
      }
    ],
    "cards": [
      {
        "front": "Name the four strokes in order.",
        "back": "Intake, compression, power, exhaust."
      },
      {
        "front": "How does a diesel engine ignite its fuel?",
        "back": "By the heat of compressed air, with no spark."
      }
    ]
  },
  {
    "id": "t_autobody",
    "subjectId": "t_autobody",
    "title": "Repairing a Damaged Panel",
    "sections": [
      {
        "heading": "Order of a Panel Repair",
        "paragraphs": [
          "Check the damage first, including behind the panel. Clean off dirt, wax and old paint before you work the metal.",
          "Straighten the panel with a hammer and dolly, then fill the small hollows left. Sand it smooth, prime it, and only then paint."
        ],
        "workedExample": "A door has a shallow dent. Put the work in order.\n1. Clean and strip the area.\n2. Beat out the dent with hammer and dolly.\n3. Fill and sand.\n4. Prime, then paint."
      },
      {
        "heading": "Preparing for Paint",
        "paragraphs": [
          "Paint shows every mark under it. Sand in stages, from coarse paper to fine, and wipe away all dust and grease.",
          "Primer helps paint grip and protects bare metal from rust. Spray in a ventilated space with the right respirator, as your instructor shows you."
        ],
        "workedExample": "New paint is peeling off in sheets.\n1. Peeling means the paint did not grip.\n2. Likely causes: grease left on the panel, no primer, or no sanding.\n3. Remedy: strip it, clean, sand, prime and repaint."
      }
    ],
    "cards": [
      {
        "front": "Why is primer used on bare metal?",
        "back": "It helps paint grip and protects against rust."
      },
      {
        "front": "Which comes first, coarse or fine sandpaper?",
        "back": "Coarse, then finer."
      }
    ]
  },
  {
    "id": "t_building",
    "subjectId": "t_building",
    "title": "Concrete and Foundations",
    "alsoFor": [
      "building_wood",
      "building_con"
    ],
    "sections": [
      {
        "heading": "Batching Concrete",
        "paragraphs": [
          "Concrete is cement, fine aggregate (sand), coarse aggregate (stones) and water. A 1:2:4 mix is 1 part cement, 2 parts sand and 4 parts stones.",
          "Too much water makes concrete easy to pour but weak. Concrete must be kept damp while it hardens. This is called curing."
        ],
        "workedExample": "You use 2 boxes of cement in a 1:2:4 mix.\n1. Sand: 2 × 2 = 4 boxes.\n2. Stones: 2 × 4 = 8 boxes.\n3. Use the same size of box for all three."
      },
      {
        "heading": "Strip Foundations",
        "paragraphs": [
          "A foundation spreads the load of a building onto firm ground. A strip foundation is a continuous band of concrete under a wall.",
          "Volume of concrete = length × width × thickness, all in metres."
        ],
        "workedExample": "A strip is 10 m long, 0.6 m wide and 0.225 m thick.\n1. 10 × 0.6 = 6 m².\n2. 6 × 0.225 = 1.35 m³ of concrete, before any allowance for waste."
      }
    ],
    "cards": [
      {
        "front": "What do the numbers in 1:2:4 stand for?",
        "back": "Cement, sand, stones."
      },
      {
        "front": "What is curing?",
        "back": "Keeping concrete damp while it hardens, so it gains strength."
      }
    ]
  },
  {
    "id": "t_wood",
    "subjectId": "t_wood",
    "title": "Seasoning and Joints",
    "alsoFor": [
      "t_furniture",
      "woodwork"
    ],
    "sections": [
      {
        "heading": "Seasoning Timber",
        "paragraphs": [
          "Seasoning is drying timber to a suitable moisture content. Seasoned timber is lighter, stronger and less likely to shrink, warp or rot.",
          "Air seasoning stacks boards with spacers so air can pass. Kiln seasoning uses a heated chamber and is faster.",
          "Moisture content (%) = (wet mass - dry mass) ÷ dry mass × 100."
        ],
        "workedExample": "A sample is 120 g wet and 100 g when fully dry.\n1. Water lost = 120 - 100 = 20 g.\n2. 20 ÷ 100 × 100 = 20%."
      },
      {
        "heading": "Choosing a Joint",
        "paragraphs": [
          "A butt joint is quick but weak. A mortise and tenon is strong and suits door and table frames. A dovetail resists being pulled apart, so it suits drawers.",
          "Mark out from a face side and a face edge, and cut on the waste side of the line."
        ],
        "workedExample": "Which joint should hold the front of a drawer?\n1. The front is pulled every time the drawer opens.\n2. The joint must resist pulling.\n3. Use a dovetail."
      }
    ],
    "cards": [
      {
        "front": "Why is timber seasoned?",
        "back": "To dry it, so it is stronger and less likely to warp, shrink or rot."
      },
      {
        "front": "Which joint resists pulling best: butt or dovetail?",
        "back": "Dovetail."
      }
    ]
  },
  {
    "id": "t_electrical",
    "subjectId": "t_electrical",
    "title": "Current, Resistance and Power",
    "alsoFor": [
      "t_electronics",
      "t_solar",
      "electrical_electronic",
      "applied_elec",
      "electronics"
    ],
    "sections": [
      {
        "heading": "Ohm's Law and Power",
        "paragraphs": [
          "Ohm's law: V = I × R. V is in volts, I in amperes and R in ohms.",
          "Power: P = V × I, in watts. A fuse should be rated just above the normal current of the appliance.",
          "Always isolate the supply and test that a circuit is dead before touching it."
        ],
        "workedExample": "A kettle is rated 2.3 kW at 230 V. Which fuse suits it: 3 A, 5 A or 13 A?\n1. 2.3 kW = 2300 W.\n2. I = P ÷ V = 2300 ÷ 230 = 10 A.\n3. Choose 13 A, the one just above 10 A."
      },
      {
        "heading": "Series and Parallel Circuits",
        "paragraphs": [
          "In series, the same current passes through every part and resistances add: R = R₁ + R₂.",
          "In parallel, every branch has the same voltage: 1/R = 1/R₁ + 1/R₂. House lights are wired in parallel, so one can fail while the others stay on."
        ],
        "workedExample": "Find the total of 6 Ω and 3 Ω in parallel.\n1. 1/R = 1/6 + 1/3 = 3/6.\n2. R = 6 ÷ 3 = 2 Ω."
      }
    ],
    "cards": [
      {
        "front": "State Ohm's law as a formula.",
        "back": "V = I × R."
      },
      {
        "front": "Why are house lights wired in parallel?",
        "back": "Each gets the full voltage, and one can fail without the others going off."
      }
    ]
  },
  {
    "id": "t_welding",
    "subjectId": "t_welding",
    "title": "Arc Welding Basics",
    "alsoFor": [
      "metalwork",
      "t_mechanical"
    ],
    "sections": [
      {
        "heading": "How Arc Welding Works",
        "paragraphs": [
          "An electric arc between the electrode and the work melts both and forms a weld pool. In manual metal arc welding, the coating on the electrode makes gas and slag that shield the hot metal from air.",
          "Wear a welding helmet with the right filter, gloves, boots and a leather apron. The arc can burn your eyes and skin. Clear anything that can burn and weld where air moves."
        ],
        "workedExample": "Before striking an arc, list your checks.\n1. Protective gear on, and others warned or screened.\n2. Nothing that can burn nearby.\n3. Return clamp firmly on clean metal.\n4. Dry electrode and correct current set."
      },
      {
        "heading": "Joints and Faults",
        "paragraphs": [
          "Common joints are butt, lap, tee, corner and edge.",
          "Porosity is small gas holes in the weld. Undercut is a groove melted along the edge of the weld. Both make the joint weaker."
        ],
        "workedExample": "A finished weld is full of small holes.\n1. Holes are porosity, caused by trapped gas.\n2. Likely causes: a damp electrode, rust or oil on the metal, or an arc that is too long.\n3. Remedy: dry electrodes, clean metal, shorter arc."
      }
    ],
    "cards": [
      {
        "front": "What does the electrode coating do?",
        "back": "It makes gas and slag that shield the weld from air."
      },
      {
        "front": "What is porosity?",
        "back": "Small gas holes in a weld."
      }
    ]
  },
  {
    "id": "t_plumbing",
    "subjectId": "t_plumbing",
    "title": "Water Pressure and Traps",
    "sections": [
      {
        "heading": "Head and Pressure",
        "paragraphs": [
          "Water pressure at a tap depends on the height of the water above it, called the head. It does not depend on how wide the tank is.",
          "Pressure = density × g × height. For water, each metre of head gives about 9.8 kPa."
        ],
        "workedExample": "The water level in a tank is 5 m above a tap.\n1. Pressure = 5 × 9.8.\n2. About 49 kPa when the water is still."
      },
      {
        "heading": "Traps and Gas Safety",
        "paragraphs": [
          "A trap is a bend that holds water under a sink or WC. That water, the trap seal, stops foul gases from the drain entering the room.",
          "Cooking gas (LPG) is heavier than air, so it collects at floor level. Test joints with soapy water, never with a flame."
        ],
        "workedExample": "There is a drain smell from a sink that is rarely used.\n1. The water in the trap has dried up.\n2. The seal is lost, so gas passes.\n3. Run the tap to fill the trap again."
      }
    ],
    "cards": [
      {
        "front": "What does a trap seal do?",
        "back": "It stops foul gases from the drain entering the room."
      },
      {
        "front": "How do you test a gas joint for a leak?",
        "back": "With soapy water. Bubbles show a leak. Never use a flame."
      }
    ]
  },
  {
    "id": "t_refrigeration",
    "subjectId": "t_refrigeration",
    "title": "The Refrigeration Cycle",
    "sections": [
      {
        "heading": "The Four Main Parts",
        "paragraphs": [
          "The compressor raises the pressure and temperature of the refrigerant gas. The condenser lets it give out heat and turn to liquid.",
          "The expansion valve or capillary tube drops the pressure, so the refrigerant becomes cold. The evaporator takes in heat from the food space, and the refrigerant boils back to gas."
        ],
        "workedExample": "Why is the back of a fridge warm?\n1. The condenser is usually at the back or side.\n2. It gives out the heat taken from inside.\n3. So it needs space and air around it."
      },
      {
        "heading": "Coefficient of Performance",
        "paragraphs": [
          "Coefficient of performance (COP) shows how well the system works: COP = heat removed ÷ work put in.",
          "It has no unit, and it can be more than 1 because the machine moves heat. It does not create it."
        ],
        "workedExample": "A unit removes 6 kW of heat using 2 kW of electrical power.\n1. COP = 6 ÷ 2.\n2. COP = 3."
      }
    ],
    "cards": [
      {
        "front": "Name the four main parts in order.",
        "back": "Compressor, condenser, expansion valve, evaporator."
      },
      {
        "front": "Where does the refrigerant take in heat?",
        "back": "In the evaporator."
      }
    ]
  },
  {
    "id": "t_it",
    "subjectId": "t_it",
    "title": "Networks and Fixing Faults",
    "alsoFor": [
      "t_hardware"
    ],
    "sections": [
      {
        "heading": "Network Basics",
        "paragraphs": [
          "A LAN joins devices in one place, such as a school lab. A WAN joins networks over long distances. The internet is the largest example.",
          "A switch connects devices inside a network. A router connects one network to another. Each device has an IP address so data can reach it."
        ],
        "workedExample": "A lab has 20 computers that must share one internet line.\n1. Connect the computers to a switch.\n2. Connect the switch to a router.\n3. Connect the router to the internet line."
      },
      {
        "heading": "Troubleshooting in Order",
        "paragraphs": [
          "Start with the simplest cause and change one thing at a time. Check power and cables first, then settings, then parts.",
          "Before opening a computer, shut it down, unplug it and touch bare metal on the case to discharge static."
        ],
        "workedExample": "One computer cannot get online but the others can.\n1. The internet line works, so the fault is at this computer.\n2. Check its cable or Wi-Fi.\n3. Restart it, then check its network settings."
      }
    ],
    "cards": [
      {
        "front": "What is the difference between a switch and a router?",
        "back": "A switch joins devices in one network. A router joins networks."
      },
      {
        "front": "What do you check first when a computer fails?",
        "back": "Power and cables."
      }
    ]
  },
  {
    "id": "t_software",
    "subjectId": "t_software",
    "title": "Thinking in Algorithms",
    "sections": [
      {
        "heading": "Sequence, Choice and Loops",
        "paragraphs": [
          "An algorithm is a clear list of steps that solves a problem. Every program is built from sequence (one step after another), selection (if ... else) and iteration (loops).",
          "Write the steps in plain words, called pseudocode, before you write code."
        ],
        "workedExample": "Say whether a mark is a pass (50 or more).\n1. INPUT mark\n2. IF mark >= 50 THEN OUTPUT 'Pass'\n3. ELSE OUTPUT 'Try again'"
      },
      {
        "heading": "Tracing a Loop",
        "paragraphs": [
          "A trace table lists the value of each variable after every step. It finds mistakes without a computer.",
          "Watch where the loop starts and stops. Being out by one is a very common error."
        ],
        "workedExample": "total = 0. FOR i = 1 TO 4: total = total + i.\n1. i = 1, total = 1.\n2. i = 2, total = 3.\n3. i = 3, total = 6.\n4. i = 4, total = 10."
      }
    ],
    "cards": [
      {
        "front": "Name the three building blocks of a program.",
        "back": "Sequence, selection, iteration."
      },
      {
        "front": "What is a trace table for?",
        "back": "To follow the value of each variable step by step and find mistakes."
      }
    ]
  },
  {
    "id": "graphic",
    "subjectId": "graphic",
    "title": "Elements and Principles of Design",
    "alsoFor": [
      "gka",
      "art_foundation",
      "art_studio",
      "t_graphic"
    ],
    "sections": [
      {
        "heading": "Elements and Principles",
        "paragraphs": [
          "The elements are what you design with: line, shape, colour, texture, space, value and form.",
          "The principles are how you arrange them: balance, contrast, emphasis, rhythm, proportion and unity."
        ],
        "workedExample": "A poster has one large yellow word on a plain black background.\n1. Yellow on black is contrast.\n2. The size gives emphasis.\n3. The empty background is good use of space."
      },
      {
        "heading": "Colour",
        "paragraphs": [
          "In paint, the primary colours are red, yellow and blue. Mixing two gives a secondary colour: orange, green or violet.",
          "Complementary colours sit opposite each other on the colour wheel, such as red and green. They give strong contrast."
        ],
        "workedExample": "Name a colour that contrasts strongly with blue.\n1. On the paint wheel, orange is opposite blue.\n2. Orange is its complementary colour."
      }
    ],
    "cards": [
      {
        "front": "Name three elements of design.",
        "back": "Any three of: line, shape, colour, texture, space, value, form."
      },
      {
        "front": "What are complementary colours?",
        "back": "Colours opposite each other on the colour wheel."
      }
    ]
  },
  {
    "id": "t_fashion",
    "subjectId": "t_fashion",
    "title": "Measuring and Drafting a Pattern",
    "sections": [
      {
        "heading": "Body Measurements and Ease",
        "paragraphs": [
          "Keep the tape firm but not tight, and level all round. Measure the bust and hips at the fullest part, and the waist at the narrowest.",
          "Ease is extra width added so the wearer can move. A garment cut to the exact body size will be too tight."
        ],
        "workedExample": "The hips measure 96 cm and you want 4 cm of ease.\n1. 96 + 4 = 100 cm.\n2. The finished garment should be 100 cm round the hips."
      },
      {
        "heading": "Quarter Drafting and Seam Allowance",
        "paragraphs": [
          "Many patterns are drafted as a quarter of the body, because the front and back are each cut on the fold.",
          "Seam allowance is the cloth outside the stitching line. Add it after you divide by four."
        ],
        "workedExample": "Draft a quarter of a 100 cm hip line with 1.5 cm seam allowance.\n1. 100 ÷ 4 = 25 cm.\n2. 25 + 1.5 = 26.5 cm from the fold to the cutting line."
      }
    ],
    "cards": [
      {
        "front": "What is ease?",
        "back": "Extra width added to a garment so the wearer can move."
      },
      {
        "front": "When do you add seam allowance?",
        "back": "After dividing the measurement, outside the stitching line."
      }
    ]
  },
  {
    "id": "t_catering",
    "subjectId": "t_catering",
    "title": "Food Safety and Recipe Quantities",
    "alsoFor": [
      "food"
    ],
    "sections": [
      {
        "heading": "Keeping Food Safe",
        "paragraphs": [
          "Germs grow fast between about 5 °C and 60 °C. Keep cold food colder than this and hot food hotter.",
          "Cook food right through. Keep raw meat and fish away from food that is ready to eat, with separate boards and knives. Wash your hands often."
        ],
        "workedExample": "Cooked rice is left on the table all afternoon. Is it safe?\n1. Room temperature is between 5 °C and 60 °C.\n2. Germs have had hours to grow.\n3. It is not safe. Reheating may not destroy the poisons some germs leave."
      },
      {
        "heading": "Changing a Recipe",
        "paragraphs": [
          "To change the number of servings, find the scale factor: servings needed ÷ servings in the recipe. Multiply every ingredient by it."
        ],
        "workedExample": "A recipe for 6 uses 450 g of rice. How much is needed for 20?\n1. One serving uses 450 ÷ 6 = 75 g.\n2. 75 × 20 = 1500 g, which is 1.5 kg."
      }
    ],
    "cards": [
      {
        "front": "Between which temperatures do germs grow fast?",
        "back": "About 5 °C to 60 °C."
      },
      {
        "front": "Why use separate boards for raw meat?",
        "back": "To stop germs passing to food that is ready to eat."
      }
    ]
  },
  {
    "id": "t_cosmetology",
    "subjectId": "t_cosmetology",
    "title": "Salon Hygiene and Hair Structure",
    "sections": [
      {
        "heading": "Clean, Disinfect, Sterilise",
        "paragraphs": [
          "Cleaning removes dirt you can see. Disinfecting kills most germs on a clean surface. Sterilising destroys all of them, including spores.",
          "Clean tools before you disinfect them, because dirt protects germs. Use a clean towel for each client, and never share blades."
        ],
        "workedExample": "A disinfectant is mixed 1 part to 9 parts water. How much do you need for 500 ml of solution?\n1. 1 + 9 = 10 parts.\n2. 500 ÷ 10 = 50 ml of disinfectant.\n3. Add 450 ml of water. Always follow the label."
      },
      {
        "heading": "Hair and Patch Tests",
        "paragraphs": [
          "A hair has up to three layers: the cuticle outside, the cortex, which gives strength and colour, and the medulla in the centre.",
          "Do a patch test before using a colour or chemical, as the product label says. If the skin itches, swells or turns red, do not use it."
        ],
        "workedExample": "A client reacts to a patch test the day before a colour appointment.\n1. The skin is showing an allergy.\n2. Do not apply the product.\n3. Record it and advise the client to see a health worker if it gets worse."
      }
    ],
    "cards": [
      {
        "front": "Which layer of the hair holds its colour?",
        "back": "The cortex."
      },
      {
        "front": "What must you do before disinfecting a tool?",
        "back": "Clean it."
      }
    ]
  },
  {
    "id": "fin_accounting",
    "subjectId": "fin_accounting",
    "title": "The Accounting Equation",
    "sections": [
      {
        "heading": "Assets, Liabilities and Capital",
        "paragraphs": [
          "Assets are what a business owns. Liabilities are what it owes to others. Capital is what the owner has put in and kept in the business.",
          "Assets = capital + liabilities. This is always true."
        ],
        "workedExample": "A shop has assets of GH₵50,000 and owes GH₵20,000.\n1. Capital = assets - liabilities.\n2. 50,000 - 20,000 = GH₵30,000."
      },
      {
        "heading": "Double Entry",
        "paragraphs": [
          "Every transaction is recorded twice: a debit in one account and a credit in another, for the same amount.",
          "Debit an asset or expense when it goes up. Credit a liability, capital or income when it goes up."
        ],
        "workedExample": "The business buys goods for GH₵500 cash.\n1. Purchases go up: debit purchases GH₵500.\n2. Cash goes down: credit cash GH₵500."
      }
    ],
    "cards": [
      {
        "front": "State the accounting equation.",
        "back": "Assets = capital + liabilities."
      },
      {
        "front": "Which side does an increase in an expense go on?",
        "back": "Debit."
      }
    ]
  },
  {
    "id": "agric",
    "subjectId": "agric",
    "alsoFor": ["agriculture"],
    "title": "Soil and Plant Spacing",
    "sections": [
      {
        "heading": "What Soil Is Made Of",
        "paragraphs": [
          "Soil is made of mineral matter, organic matter, water, air and living things.",
          "Sandy soil drains fast and holds few nutrients. Clay holds water and can become waterlogged. Loam is a balance of both and suits most crops."
        ],
        "workedExample": "Water stands for days on a farm after rain. Which soil is likely, and what can help?\n1. Slow drainage points to clay.\n2. Add organic matter, and use ridges or drains."
      },
      {
        "heading": "Working Out Plant Population",
        "paragraphs": [
          "Number of planting points = area of land ÷ (distance between rows × distance between plants).",
          "One hectare is 10,000 m². Multiply by the number of plants left at each point."
        ],
        "workedExample": "Maize is planted at 80 cm × 40 cm with 2 plants at each point, on one hectare.\n1. 0.8 × 0.4 = 0.32 m² for each point.\n2. 10,000 ÷ 0.32 = 31,250 points.\n3. 31,250 × 2 = 62,500 plants."
      }
    ],
    "cards": [
      {
        "front": "Which soil suits most crops?",
        "back": "Loam."
      },
      {
        "front": "How many square metres are in a hectare?",
        "back": "10,000."
      }
    ]
  }
];

/** The packs for these subjects, each with the subject it counts towards for this student, in the student's order. */
export const startersFor = (subjects: string[]) =>
  STARTER_PACKS.flatMap((pack) => {
    const subjectId = subjects.find((id) => id === pack.subjectId || pack.alsoFor?.includes(id));
    return subjectId ? [{ pack, subjectId }] : [];
  }).sort((a, b) => subjects.indexOf(a.subjectId) - subjects.indexOf(b.subjectId));
