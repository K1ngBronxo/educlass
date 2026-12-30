export interface FormulaItem {
  id: string;
  title: string;
  topic: string;
  /** KaTeX-formatted markdown using $$...$$ and $...$ */
  formula: string;
  whenToUse: string;
  examTrap: string;
}

export interface FormulaSheet {
  subjectId: string;
  label: string;
  items: FormulaItem[];
}

export const FORMULA_SHEETS: FormulaSheet[] = [
  {
    subjectId: "core_maths",
    label: "Core Mathematics",
    items: [
      {
        id: "cm-quadratic",
        title: "Quadratic Formula & Discriminant",
        topic: "Algebra",
        formula: "$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}, \\quad \\Delta = b^2 - 4ac$$",
        whenToUse: "Solving $ax^2 + bx + c = 0$ when factorisation is slow or roots are surds/decimals.",
        examTrap: "Always rearrange to $= 0$ first, and keep the negative sign inside $b^2$ (e.g. $(-3)^2 = +9$, not $-9$).",
      },
      {
        id: "cm-ap",
        title: "Arithmetic Progression (AP)",
        topic: "Sequences & Series",
        formula: "$$T_n = a + (n - 1)d, \\quad S_n = \\frac{n}{2}\\bigl(2a + (n - 1)d\\bigr) = \\frac{n}{2}(a + l)$$",
        whenToUse: "Finding the $n$-th term or sum when consecutive terms differ by a constant $d$.",
        examTrap: "Check whether the sequence is decreasing ($d < 0$) and never confuse $T_n$ with $S_n$.",
      },
      {
        id: "cm-gp",
        title: "Geometric Progression (GP)",
        topic: "Sequences & Series",
        formula: "$$T_n = ar^{n-1}, \\quad S_n = \\frac{a(r^n - 1)}{r - 1} \\;(r \\neq 1), \\quad S_\\infty = \\frac{a}{1 - r} \\;(|r| < 1)$$",
        whenToUse: "Finding terms or sums when consecutive terms have a constant ratio $r = \\frac{T_2}{T_1}$.",
        examTrap: "Sum to infinity only exists when $|r| < 1$; do not apply it if $r \\ge 1$.",
      },
      {
        id: "cm-sine-cosine",
        title: "Sine Rule & Cosine Rule",
        topic: "Trigonometry & Bearings",
        formula: "$$\\frac{a}{\\sin A} = \\frac{b}{\\sin B} = \\frac{c}{\\sin C}, \\quad a^2 = b^2 + c^2 - 2bc\\cos A$$",
        whenToUse: "Non-right triangles and WASSCE bearing diagrams (Cosine rule for SAS or SSS; Sine rule for opposite side-angle pairs).",
        examTrap: "If $\\cos A$ is negative, angle $A$ is obtuse ($90^\\circ < A < 180^\\circ$). Make sure your calculator is in DEG mode.",
      },
      {
        id: "cm-sector",
        title: "Arc Length, Sector Area & Triangle Area",
        topic: "Mensuration",
        formula: "$$L = \\frac{\\theta}{360^\\circ} \\cdot 2\\pi r, \\quad A_{\\text{sector}} = \\frac{\\theta}{360^\\circ} \\pi r^2, \\quad A_{\\triangle} = \\frac{1}{2}ab\\sin C$$",
        whenToUse: "Circle sectors, segments ($A_{\\text{sector}} - A_{\\triangle}$), and non-right triangle areas.",
        examTrap: "Perimeter of a sector is $L + 2r$ — students frequently forget to add the two radii!",
      },
      {
        id: "cm-solids",
        title: "Cone, Cylinder & Sphere Mensuration",
        topic: "Mensuration",
        formula: "$$V_{\\text{cone}} = \\frac{1}{3}\\pi r^2 h, \\quad CSA_{\\text{cone}} = \\pi r l, \\quad V_{\\text{sphere}} = \\frac{4}{3}\\pi r^3$$",
        whenToUse: "Volume and curved surface area of 3D solids and frustums.",
        examTrap: "In a cone, $l = \\sqrt{r^2 + h^2}$ is the slant height, NOT the vertical height $h$.",
      },
      {
        id: "cm-stats",
        title: "Grouped Mean & Standard Deviation",
        topic: "Statistics",
        formula: "$$\\bar{x} = \\frac{\\sum fx}{\\sum f}, \\quad \\sigma = \\sqrt{\\frac{\\sum fx^2}{\\sum f} - \\bar{x}^2}$$",
        whenToUse: "Grouped frequency tables in WASSCE Paper 2 Statistics questions.",
        examTrap: "Use class midpoints for $x$, and use class boundaries (not class limits) when plotting a cumulative frequency ogive.",
      },
      {
        id: "cm-finance",
        title: "Simple & Compound Interest",
        topic: "Business Mathematics",
        formula: "$$I = \\frac{PRT}{100}, \\quad A = P\\left(1 + \\frac{R}{100}\\right)^n$$",
        whenToUse: "Savings, loans, depreciation (use minus sign), and hire purchase calculations.",
        examTrap: "$A$ is the total Amount, so Compound Interest $= A - P$. Adjust $R$ and $n$ if compounded half-yearly or quarterly.",
      },
    ],
  },
  {
    subjectId: "emaths",
    label: "Additional Mathematics",
    items: [
      {
        id: "em-calculus-rules",
        title: "Product, Quotient & Chain Rules",
        topic: "Differentiation",
        formula: "$$\\frac{d}{dx}(uv) = u\\frac{dv}{dx} + v\\frac{du}{dx}, \\quad \\frac{d}{dx}\\left(\\frac{u}{v}\\right) = \\frac{v\\frac{du}{dx} - u\\frac{dv}{dx}}{v^2}$$",
        whenToUse: "Differentiating products, rational functions, and composite functions ($\\frac{dy}{dx} = \\frac{dy}{du} \\cdot \\frac{du}{dx}$).",
        examTrap: "In the quotient rule, the numerator starts with $v\\frac{du}{dx}$ — reversing the subtraction flips the sign.",
      },
      {
        id: "em-integration",
        title: "Power Rule Integration & Area Under Curve",
        topic: "Integration",
        formula: "$$\\int x^n\\,dx = \\frac{x^{n+1}}{n+1} + C \\;(n \\neq -1), \\quad A = \\int_a^b y\\,dx$$",
        whenToUse: "Finding primitives, areas bounded by curves, and volumes of revolution ($V = \\pi \\int_a^b y^2\\,dx$).",
        examTrap: "Area below the $x$-axis gives a negative integral — split at the $x$-intercepts and take absolute values.",
      },
      {
        id: "em-binomial",
        title: "Binomial Theorem",
        topic: "Algebra",
        formula: "$$(a + b)^n = \\sum_{r=0}^n \\binom{n}{r} a^{n-r} b^r, \\quad T_{r+1} = \\binom{n}{r} a^{n-r} b^r$$",
        whenToUse: "Expanding $(1 + kx)^n$ or finding a specific coefficient (e.g. coefficient of $x^3$).",
        examTrap: "The $4$-th term uses $r = 3$, not $r = 4$, and don't drop the negative sign if $b$ is negative.",
      },
      {
        id: "em-matrix",
        title: "2×2 Matrix Determinant & Inverse",
        topic: "Matrices",
        formula: "$$A = \\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix} \\implies |A| = ad - bc, \\quad A^{-1} = \\frac{1}{ad - bc}\\begin{pmatrix} d & -b \\\\ -c & a \\end{pmatrix}$$",
        whenToUse: "Solving simultaneous linear equations and linear transformations.",
        examTrap: "Swap the leading diagonal ($a, d$), negate the other diagonal ($-b, -c$). If $|A| = 0$, the matrix is singular and has no inverse.",
      },
      {
        id: "em-vectors",
        title: "Dot Product & Angle Between Vectors",
        topic: "Vectors",
        formula: "$$\\mathbf{a} \\cdot \\mathbf{b} = a_1 b_1 + a_2 b_2 = |\\mathbf{a}||\\mathbf{b}|\\cos\\theta$$",
        whenToUse: "Finding angles between two vectors or testing perpendicularity ($\\mathbf{a} \\cdot \\mathbf{b} = 0$).",
        examTrap: "Unit vector in direction of $\\mathbf{a}$ is $\\hat{\\mathbf{a}} = \\frac{\\mathbf{a}}{|\\mathbf{a}|}$ — do not forget the square root in $|\\mathbf{a}|$.",
      },
      {
        id: "em-trig",
        title: "Compound & Double-Angle Identities",
        topic: "Trigonometry",
        formula: "$$\\sin(A \\pm B) = \\sin A\\cos B \\pm \\cos A\\sin B, \\quad \\cos 2A = \\cos^2 A - \\sin^2 A = 2\\cos^2 A - 1$$",
        whenToUse: "Exact surd values (like $\\sin 75^\\circ$) and proving trigonometric identities.",
        examTrap: "In $\\cos(A + B) = \\cos A\\cos B - \\sin A\\sin B$, the middle sign is OPPOSITE to the bracket sign.",
      },
      {
        id: "em-perm-comb",
        title: "Permutations, Combinations & Binomial Probability",
        topic: "Probability",
        formula: "$${}^nP_r = \\frac{n!}{(n-r)!}, \\quad {}^nC_r = \\frac{n!}{r!(n-r)!}, \\quad P(X = r) = \\binom{n}{r} p^r q^{n-r}$$",
        whenToUse: "Counting arrangements (order matters = $P$), selections (order irrelevant = $C$), and repeated independent trials.",
        examTrap: "Verify $q = 1 - p$, and read carefully for 'at least' ($1 - P(\\text{none})$) vs 'at most'.",
      },
      {
        id: "em-spearman",
        title: "Spearman's Rank Correlation Coefficient",
        topic: "Statistics",
        formula: "$$r_s = 1 - \\frac{6\\sum d^2}{n(n^2 - 1)}$$",
        whenToUse: "Measuring agreement between two rankings of $n$ items.",
        examTrap: "Only the fraction is subtracted from $1$ — never divide $(1 - 6\\sum d^2)$ by $n(n^2 - 1)$. Check $\\sum d = 0$.",
      },
    ],
  },
  {
    subjectId: "physics",
    label: "Physics",
    items: [
      {
        id: "ph-suvat",
        title: "Equations of Uniformly Accelerated Motion",
        topic: "Mechanics",
        formula: "$$v = u + at, \\quad s = ut + \\frac{1}{2}at^2, \\quad v^2 = u^2 + 2as$$",
        whenToUse: "Linear motion and vertical free fall when acceleration $a$ (or $g \\approx 10\\,\\text{m s}^{-2}$) is constant.",
        examTrap: "Pick a positive direction first! For upward projection, $a = -g$ and at maximum height $v = 0$.",
      },
      {
        id: "ph-projectile",
        title: "Projectile Time, Height & Range",
        topic: "Mechanics",
        formula: "$$T = \\frac{2u\\sin\\theta}{g}, \\quad H = \\frac{u^2\\sin^2\\theta}{2g}, \\quad R = \\frac{u^2\\sin 2\\theta}{g}$$",
        whenToUse: "Objects launched at angle $\\theta$ to level horizontal ground without air resistance.",
        examTrap: "Maximum range occurs at $\\theta = 45^\\circ$ ($\\sin 90^\\circ = 1$). Horizontal velocity $u\\cos\\theta$ stays constant.",
      },
      {
        id: "ph-newton-energy",
        title: "Newton's 2nd Law, Impulse & Mechanical Energy",
        topic: "Dynamics & Energy",
        formula: "$$F = ma = \\frac{mv - mu}{t}, \\quad E_k = \\frac{1}{2}mv^2, \\quad E_p = mgh, \\quad P = \\frac{W}{t} = Fv$$",
        whenToUse: "Force, collisions (momentum conservation $m_1 u_1 + m_2 u_2 = m_1 v_1 + m_2 v_2$), and energy conversions.",
        examTrap: "Convert mass to $\\text{kg}$ and speed to $\\text{m s}^{-1}$ before substituting! $F$ must be the NET force.",
      },
      {
        id: "ph-electricity",
        title: "Ohm's Law, Resistors & Electric Power",
        topic: "Electricity",
        formula: "$$V = IR, \\quad R_{\\text{series}} = R_1 + R_2, \\quad \\frac{1}{R_{\\text{parallel}}} = \\frac{1}{R_1} + \\frac{1}{R_2}, \\quad P = IV = I^2R = \\frac{V^2}{R}$$",
        whenToUse: "DC circuits, EMF with internal resistance ($E = I(R + r)$), and electrical heating ($H = I^2Rt$).",
        examTrap: "After finding $\\frac{1}{R_{\\text{parallel}}}$, remember to INVERT the fraction to get $R_{\\text{parallel}}$.",
      },
      {
        id: "ph-waves-optics",
        title: "Wave Speed, Snell's Law & Mirror/Lens Formula",
        topic: "Waves & Optics",
        formula: "$$v = f\\lambda, \\quad n = \\frac{\\sin i}{\\sin r} = \\frac{c}{v}, \\quad \\frac{1}{f} = \\frac{1}{u} + \\frac{1}{v}, \\quad m = \\frac{v}{u}$$",
        whenToUse: "Sound/light wave calculations, refraction, critical angle ($\\sin c = \\frac{1}{n}$), and lenses/curved mirrors.",
        examTrap: "Virtual images have negative $v$, and diverging lenses/convex mirrors have negative focal length $f$ (real-is-positive convention).",
      },
      {
        id: "ph-thermal",
        title: "Heat Capacity & Latent Heat",
        topic: "Thermal Physics",
        formula: "$$Q = mc\\Delta\\theta, \\quad Q = mL$$",
        whenToUse: "Method of mixtures and phase changes (melting/boiling at constant temperature).",
        examTrap: "Temperature stays constant during a change of state — add BOTH $mc\\Delta\\theta$ and $mL$ when ice melts and warms up.",
      },
      {
        id: "ph-nuclear",
        title: "Radioactive Decay & Half-Life",
        topic: "Atomic & Nuclear Physics",
        formula: "$$N = N_0\\left(\\frac{1}{2}\\right)^{t / T_{1/2}}, \\quad \\lambda = \\frac{\\ln 2}{T_{1/2}} \\approx \\frac{0.693}{T_{1/2}}$$",
        whenToUse: "Finding remaining mass/activity or elapsed time from half-life $T_{1/2}$.",
        examTrap: "Check whether the question asks for the fraction REMAINING ($N$) or the fraction DECAYED ($N_0 - N$).",
      },
    ],
  },
  {
    subjectId: "chemistry",
    label: "Chemistry",
    items: [
      {
        id: "ch-moles",
        title: "Mole Concept & Solution Concentration",
        topic: "Stoichiometry",
        formula: "$$n = \\frac{m}{M}, \\quad c = \\frac{n}{V\\,(\\text{dm}^3)}, \\quad n = \\frac{N}{N_A}\\;(N_A = 6.02 \\times 10^{23})$$",
        whenToUse: "Every quantitative WASSCE Chemistry problem converting mass, particles, and aqueous concentration.",
        examTrap: "Always convert volume from $\\text{cm}^3$ to $\\text{dm}^3$ by dividing by $1000$ before multiplying by concentration!",
      },
      {
        id: "ch-titration",
        title: "Volumetric Titration & Dilution Equations",
        topic: "Acid-Base Analysis",
        formula: "$$\\frac{C_a V_a}{C_b V_b} = \\frac{n_a}{n_b}, \\quad C_1 V_1 = C_2 V_2$$",
        whenToUse: "Acid-base titrations (Paper 3 Practical & Paper 2) and preparing standard diluted solutions.",
        examTrap: "$n_a$ and $n_b$ come from the BALANCED equation (e.g. $\\text{H}_2\\text{SO}_4 + 2\\text{NaOH}$ gives $n_a = 1, n_b = 2$).",
      },
      {
        id: "ch-gas",
        title: "Ideal Gas Equation & Molar Volume",
        topic: "States of Matter",
        formula: "$$PV = nRT, \\quad \\frac{P_1 V_1}{T_1} = \\frac{P_2 V_2}{T_2}, \\quad V_m = 22.4\\,\\text{dm}^3\\text{ mol}^{-1}\\text{ at s.t.p.}$$",
        whenToUse: "Gas volume, pressure, and temperature conversions.",
        examTrap: "Temperature MUST be in Kelvin ($T(\\text{K}) = \\theta(^\\circ\\text{C}) + 273$). Using $^\\circ\\text{C}$ loses all method marks.",
      },
      {
        id: "ch-ph",
        title: "pH, pOH & Ionic Product of Water",
        topic: "Acids, Bases & Salts",
        formula: "$$\\text{pH} = -\\log_{10}[\\text{H}^+], \\quad \\text{pOH} = -\\log_{10}[\\text{OH}^-], \\quad \\text{pH} + \\text{pOH} = 14\\;(25^\\circ\\text{C})$$",
        whenToUse: "Finding pH of strong acids (like $\\text{HCl}, \\text{H}_2\\text{SO}_4$) and strong alkalis (like $\\text{NaOH}$).",
        examTrap: "For diprotic $\\text{H}_2\\text{SO}_4$, $[\\text{H}^+] = 2 \\times [\\text{H}_2\\text{SO}_4]$!",
      },
      {
        id: "ch-electrolysis",
        title: "Faraday's First Law of Electrolysis",
        topic: "Electrochemistry",
        formula: "$$Q = It, \\quad n(e^-) = \\frac{Q}{F}\\;(F = 96500\\,\\text{C mol}^{-1}), \\quad m = \\frac{M I t}{z F}$$",
        whenToUse: "Mass of metal deposited or volume of gas liberated during electrolysis.",
        examTrap: "Convert time $t$ to SECONDS, and match $z$ to the ion charge (e.g. $\\text{Cu}^{2+} \\to z = 2$; $\\text{Al}^{3+} \\to z = 3$).",
      },
      {
        id: "ch-enthalpy",
        title: "Calorimetry & Molar Enthalpy Change",
        topic: "Energetics",
        formula: "$$q = mc\\Delta T, \\quad \\Delta H = -\\frac{q}{n}$$",
        whenToUse: "Enthalpy of neutralization, combustion, or solution experiments.",
        examTrap: "Exothermic reactions release heat ($T$ rises) so $\\Delta H$ is NEGATIVE. Endothermic reactions have positive $\\Delta H$.",
      },
      {
        id: "ch-equilibrium",
        title: "Equilibrium Constant ($K_c$) & Percentage Yield",
        topic: "Chemical Equilibrium",
        formula: "$$aA + bB \\rightleftharpoons cC + dD \\implies K_c = \\frac{[C]^c[D]^d}{[A]^a[B]^b}, \\quad \\%\\text{Yield} = \\frac{\\text{Actual}}{\\text{Theoretical}} \\times 100\\%$$",
        whenToUse: "Reversible reactions, Haber/Contact process conditions, and industrial reaction yields.",
        examTrap: "Pure solids and pure liquids are omitted from $K_c$ expressions. Only temperature changes the value of $K_c$.",
      },
    ],
  },
  {
    subjectId: "biology",
    label: "Biology",
    items: [
      {
        id: "bio-photosynthesis",
        title: "Photosynthesis Balanced Equation",
        topic: "Plant Nutrition",
        formula: "$$6\\text{CO}_2 + 6\\text{H}_2\\text{O} \\xrightarrow{\\text{light, chlorophyll}} \\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\text{O}_2$$",
        whenToUse: "Light-dependent and Calvin cycle questions, leaf adaptations, and limiting factors.",
        examTrap: "Always write BOTH light energy AND chlorophyll over/under the arrow, and check that the equation is balanced.",
      },
      {
        id: "bio-respiration",
        title: "Aerobic & Anaerobic Respiration",
        topic: "Cellular Respiration",
        formula: "$$\\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\text{O}_2 \\to 6\\text{CO}_2 + 6\\text{H}_2\\text{O} + \\text{ATP}, \\quad \\text{Yeast: } \\text{C}_6\\text{H}_{12}\\text{O}_6 \\to 2\\text{C}_2\\text{H}_5\\text{OH} + 2\\text{CO}_2$$",
        whenToUse: "Comparing energy yield (38 ATP aerobic vs 2 ATP anaerobic) in muscles (lactic acid) and yeast (ethanol + $\\text{CO}_2$).",
        examTrap: "Anaerobic respiration in human muscles produces LACTIC ACID (no $\\text{CO}_2$), whereas yeast produces ethanol AND $\\text{CO}_2$.",
      },
      {
        id: "bio-magnification",
        title: "Drawing & Microscope Magnification",
        topic: "Cell Biology & Practicals",
        formula: "$$M = \\frac{\\text{Image (Drawing) Size}}{\\text{Actual Specimen Size}}, \\quad M_{\\text{total}} = M_{\\text{eyepiece}} \\times M_{\\text{objective}}$$",
        whenToUse: "WASSCE Biology Paper 3 specimen drawings and micrograph calculations.",
        examTrap: "Both sizes must be in the SAME unit ($1\\,\\text{mm} = 1000\\,\\mu\\text{m}$), and write magnification as $\\times 2$ (no units).",
      },
      {
        id: "bio-genetics",
        title: "Mendelian Monohybrid & Dihybrid Ratios",
        topic: "Genetics & Heredity",
        formula: "$$\\text{Monohybrid } F_2 = 3:1, \\quad \\text{Codominance } F_2 = 1:2:1, \\quad \\text{Dihybrid } F_2 = 9:3:3:1$$",
        whenToUse: "Genetic crosses, sickle-cell anaemia ($Hb^A Hb^S$), and ABO blood group inheritance.",
        examTrap: "In WASSCE genetic diagrams, always label Parental Phenotypes, Parental Genotypes, Gametes (circled), $F_1$ Genotypes, and Phenotypic Ratio.",
      },
      {
        id: "bio-ecology",
        title: "Population Size (Capture–Recapture) & Density",
        topic: "Ecology",
        formula: "$$N = \\frac{M \\times C}{R}, \\quad \\text{Population Density} = \\frac{\\text{Total Individuals}}{\\text{Total Area}}$$",
        whenToUse: "Estimating mobile animal populations ($M$ marked first, $C$ caught second, $R$ recaptured with marks) and quadrat sampling.",
        examTrap: "Capture–recapture assumes no migration, no births/deaths, and marks do not make animals easier for predators to spot.",
      },
      {
        id: "bio-cardiac",
        title: "Cardiac Output & Surface Area to Volume Ratio",
        topic: "Transport in Mammals",
        formula: "$$\\text{Cardiac Output} = \\text{Heart Rate} \\times \\text{Stroke Volume}, \\quad \\text{SA:V}_{\\text{cube}} = \\frac{6}{L}$$",
        whenToUse: "Explaining circulatory efficiency during exercise and why large organisms need specialized transport systems.",
        examTrap: "As organism size $L$ increases, $\\text{SA:V}$ ratio DECREASES — simple diffusion alone becomes too slow.",
      },
    ],
  },
  {
    subjectId: "int_science",
    label: "General Science",
    items: [
      {
        id: "is-density",
        title: "Density & Relative Density",
        topic: "Measurement & Matter",
        formula: "$$\\rho = \\frac{m}{V}, \\quad \\text{Relative Density} = \\frac{\\rho_{\\text{substance}}}{\\rho_{\\text{water}}}$$",
        whenToUse: "Identifying materials, flotation problems, and Eureka can displacement experiments.",
        examTrap: "Relative density has NO units. Density in $\\text{g cm}^{-3} \\times 1000 = \\text{kg m}^{-3}$.",
      },
      {
        id: "is-pressure",
        title: "Pressure in Solids & Liquids",
        topic: "Forces & Pressure",
        formula: "$$P = \\frac{F}{A}, \\quad P_{\\text{liquid}} = h\\rho g$$",
        whenToUse: "Hydraulic presses ($\\frac{F_1}{A_1} = \\frac{F_2}{A_2}$), dam wall thickness, and atmospheric pressure.",
        examTrap: "Convert area from $\\text{cm}^2$ to $\\text{m}^2$ by dividing by $10{,}000$ ($10^4$), NOT $100$!",
      },
      {
        id: "is-machines",
        title: "Simple Machines: MA, VR & Efficiency",
        topic: "Work & Machines",
        formula: "$$\\text{MA} = \\frac{\\text{Load}}{\\text{Effort}}, \\quad \\text{VR} = \\frac{d_{\\text{effort}}}{d_{\\text{load}}}, \\quad \\eta = \\frac{\\text{MA}}{\\text{VR}} \\times 100\\%$$",
        whenToUse: "Pulleys, inclined planes ($\\text{VR} = \\frac{1}{\\sin\\theta}$), levers, and wheel-and-axle calculations.",
        examTrap: "Efficiency of a real machine is ALWAYS less than $100\\%$ because work is lost overcoming friction and lifting moving parts.",
      },
      {
        id: "is-power-cost",
        title: "Electrical Power & Cost of Electricity (ECG Bill)",
        topic: "Electricity",
        formula: "$$P = IV, \\quad E\\,(\\text{kWh}) = P\\,(\\text{kW}) \\times t\\,(\\text{h}), \\quad \\text{Cost} = E \\times \\text{Unit Rate}$$",
        whenToUse: "Calculating household appliance consumption in kilowatt-hours (units) and monthly bills in Ghana Cedis.",
        examTrap: "Divide watts by $1000$ to get $\\text{kW}$, and convert minutes to hours before multiplying!",
      },
      {
        id: "is-motion",
        title: "Speed, Acceleration & Weight",
        topic: "Motion & Forces",
        formula: "$$v = \\frac{d}{t}, \\quad a = \\frac{v - u}{t}, \\quad W = mg$$",
        whenToUse: "Velocity-time graphs (gradient = acceleration, area under graph = distance) and mass vs weight.",
        examTrap: "Mass ($\\text{kg}$) is constant everywhere; Weight ($\\text{N}$) depends on gravity $g$ (usually $10\\,\\text{m s}^{-2}$ in WASSCE).",
      },
      {
        id: "is-acids",
        title: "Neutralization & Carbonate Reactions",
        topic: "Acids, Bases & Salts",
        formula: "$$\\text{Acid} + \\text{Base} \\to \\text{Salt} + \\text{H}_2\\text{O}, \\quad \\text{Acid} + \\text{Carbonate} \\to \\text{Salt} + \\text{H}_2\\text{O} + \\text{CO}_2$$",
        whenToUse: "Salt preparation, soil liming in agriculture, and testing for $\\text{CO}_2$ (turns limewater milky).",
        examTrap: "Acid + Metal produces HYDROGEN gas (pops with burning splint), whereas Acid + Carbonate produces $\\text{CO}_2$.",
      },
    ],
  },
  {
    subjectId: "economics",
    label: "Economics",
    items: [
      {
        id: "ec-ped",
        title: "Price Elasticity of Demand (PED)",
        topic: "Demand & Elasticity",
        formula: "$$\\text{PED} = \\frac{\\%\\Delta Q_d}{\\%\\Delta P} = \\frac{Q_2 - Q_1}{Q_1} \\div \\frac{P_2 - P_1}{P_1}$$",
        whenToUse: "Testing whether demand is elastic ($|\\text{PED}| > 1$), inelastic ($|\\text{PED}| < 1$), or unitary ($= 1$), and predicting total revenue changes.",
        examTrap: "Always put Quantity change in the NUMERATOR and Price change in the DENOMINATOR. State the economic interpretation!",
      },
      {
        id: "ec-cost-rev",
        title: "Cost, Revenue & Profit Maximization",
        topic: "Theory of the Firm",
        formula: "$$TC = TFC + TVC, \\quad MC = \\frac{\\Delta TC}{\\Delta Q}, \\quad MR = \\frac{\\Delta TR}{\\Delta Q}, \\quad \\text{Max Profit: } MC = MR$$",
        whenToUse: "Completing WASSCE cost-output tables and finding the profit-maximizing output of a firm.",
        examTrap: "At zero output ($Q = 0$), $TVC = 0$, so $TC = TFC$! That gives you Fixed Cost for every row of the table.",
      },
      {
        id: "ec-gdp",
        title: "National Income (Expenditure Method) & Per Capita",
        topic: "National Income",
        formula: "$$GDP = C + I + G + (X - M), \\quad \\text{Income per Capita} = \\frac{\\text{National Income}}{\\text{Total Population}}$$",
        whenToUse: "Calculating GDP, GNP ($GDP + \\text{Net Factor Income from Abroad}$), and living standard comparisons.",
        examTrap: "Subtract Imports ($M$) from Exports ($X$); do NOT add imports! Exclude transfer payments (gifts, pensions) from GDP.",
      },
      {
        id: "ec-multiplier",
        title: "Keynesian Multiplier",
        topic: "Macroeconomics",
        formula: "$$k = \\frac{1}{1 - MPC} = \\frac{1}{MPS}, \\quad \\Delta Y = k \\cdot \\Delta I$$",
        whenToUse: "Finding how much national income rises after an injection of investment or government spending.",
        examTrap: "Remember $MPC + MPS = 1$. If given $MPC = 0.8$, then $k = \\frac{1}{0.2} = 5$, NOT $\\frac{1}{0.8}$.",
      },
      {
        id: "ec-inflation",
        title: "Price Index (CPI) & Inflation Rate",
        topic: "Money & Inflation",
        formula: "$$\\text{CPI} = \\frac{\\text{Cost of Basket in Current Year}}{\\text{Cost in Base Year}} \\times 100, \\quad \\text{Inflation} = \\frac{\\text{CPI}_2 - \\text{CPI}_1}{\\text{CPI}_1} \\times 100\\%$$",
        whenToUse: "Measuring inflation rates and changes in the value of money between two periods.",
        examTrap: "The base year index is ALWAYS $100$. A CPI rise from $120$ to $132$ is $10\\%$ inflation ($\\frac{12}{120}$), NOT $12\\%$.",
      },
      {
        id: "ec-tot",
        title: "Terms of Trade (ToT)",
        topic: "International Trade",
        formula: "$$\\text{Terms of Trade} = \\frac{\\text{Index of Export Prices}}{\\text{Index of Import Prices}} \\times 100$$",
        whenToUse: "Evaluating whether trade conditions improved (favourable, $> 100$) or worsened (unfavourable, $< 100$) for Ghana.",
        examTrap: "Export prices go on TOP; import prices go on the BOTTOM. Don't confuse Terms of Trade (prices) with Balance of Trade (values).",
      },
    ],
  },
  {
    subjectId: "fin_accounting",
    label: "Financial Accounting",
    items: [
      {
        id: "fa-equation",
        title: "Accounting Equation",
        topic: "Foundations",
        formula: "$$\\text{Assets} = \\text{Capital} + \\text{Liabilities}, \\quad \\text{Working Capital} = \\text{Current Assets} - \\text{Current Liabilities}$$",
        whenToUse: "Balance sheet (Statement of Financial Position) checks and incomplete records (single entry).",
        examTrap: "Drawings REDUCE Capital, while Net Profit INCREASES Capital: $\\text{Closing Capital} = \\text{Opening Capital} + \\text{Net Profit} - \\text{Drawings}$.",
      },
      {
        id: "fa-cogs",
        title: "Cost of Goods Sold & Gross Profit",
        topic: "Final Accounts",
        formula: "$$\\text{COGS} = \\text{Opening Inventory} + \\text{Net Purchases} + \\text{Carriage Inwards} - \\text{Closing Inventory}$$",
        whenToUse: "Preparing the Trading section of the Income Statement (Gross Profit = Net Sales − COGS).",
        examTrap: "Carriage INWARDS is added to purchases (Trading Account), while Carriage OUTWARDS is an operating expense (Profit & Loss)!",
      },
      {
        id: "fa-depreciation",
        title: "Straight-Line & Reducing-Balance Depreciation",
        topic: "Adjustments",
        formula: "$$D_{\\text{straight}} = \\frac{\\text{Cost} - \\text{Scrap Value}}{\\text{Useful Life}}, \\quad D_{\\text{reducing}} = \\text{Rate} \\times (\\text{Cost} - \\text{Accum. Depr.})$$",
        whenToUse: "Year-end adjustments for non-current assets (motor vehicles, machinery, fixtures).",
        examTrap: "In reducing balance, apply the rate to the NET BOOK VALUE (Cost − Accumulated Depreciation), NOT the original cost.",
      },
      {
        id: "fa-liquidity",
        title: "Current Ratio & Acid-Test (Quick) Ratio",
        topic: "Accounting Ratios",
        formula: "$$\\text{Current Ratio} = \\frac{\\text{Current Assets}}{\\text{Current Liabilities}}, \\quad \\text{Acid-Test} = \\frac{\\text{Current Assets} - \\text{Closing Inventory}}{\\text{Current Liabilities}}$$",
        whenToUse: "Assessing short-term liquidity and ability to pay suppliers on time.",
        examTrap: "Express liquidity ratios as $x : 1$ (e.g. $2 : 1$ ideal for Current Ratio; $1 : 1$ for Acid-Test) and deduct Prepayments too if listed.",
      },
      {
        id: "fa-profitability",
        title: "Margin, Mark-Up & ROCE",
        topic: "Accounting Ratios",
        formula: "$$\\text{Margin} = \\frac{\\text{Gross Profit}}{\\text{Sales}} \\times 100\\%, \\quad \\text{Mark-up} = \\frac{\\text{Gross Profit}}{\\text{COGS}} \\times 100\\%, \\quad \\text{ROCE} = \\frac{\\text{Net Profit}}{\\text{Capital Employed}} \\times 100\\%$$",
        whenToUse: "Incomplete records (converting between margin and mark-up) and evaluating business performance.",
        examTrap: "Quick conversion: if Mark-up is $\\frac{1}{n}$ (e.g. $25\\% = \\frac{1}{4}$), Margin is $\\frac{1}{n+1}$ ($\\frac{1}{5} = 20\\%$).",
      },
      {
        id: "fa-control",
        title: "Inventory Turnover & Control Account Checks",
        topic: "Control Accounts & Ratios",
        formula: "$$\\text{Rate of Stock Turn} = \\frac{\\text{COGS}}{\\text{Average Inventory}}, \\quad \\text{Average Inventory} = \\frac{\\text{Opening} + \\text{Closing}}{2}$$",
        whenToUse: "Measuring how many times a year a business sells and replaces stock.",
        examTrap: "Use COGS (not Sales!) in the numerator of Inventory Turnover, and express the answer in 'times' (e.g. $6.5\\text{ times}$).",
      },
    ],
  },
];

export function formulaSheetBySubject(subjectId: string): FormulaSheet | undefined {
  return FORMULA_SHEETS.find((s) => s.subjectId === subjectId);
}

export function searchFormulas(subjectId: string, query: string): Array<FormulaItem & { subjectId: string; subjectLabel: string }> {
  const q = query.trim().toLowerCase();
  const sheets = subjectId === "all" ? FORMULA_SHEETS : FORMULA_SHEETS.filter((s) => s.subjectId === subjectId);
  const out: Array<FormulaItem & { subjectId: string; subjectLabel: string }> = [];
  for (const sheet of sheets) {
    for (const item of sheet.items) {
      if (
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q) ||
        item.whenToUse.toLowerCase().includes(q) ||
        item.examTrap.toLowerCase().includes(q) ||
        sheet.label.toLowerCase().includes(q)
      ) {
        out.push({ ...item, subjectId: sheet.subjectId, subjectLabel: sheet.label });
      }
    }
  }
  return out;
}
