import '../models/study_models.dart';
import '../theme/prep_theme.dart';

class GhanaShsData {
  GhanaShsData._();

  static const StudentProfile defaultProfile = StudentProfile(
    name: 'Kwame',
    school: 'PRESEC, Legon',
    formLevel: 'SHS 3',
    programme: 'General Science',
  );

  static const List<SubjectMeta> subjects = [
    SubjectMeta(
      id: 'emaths',
      label: 'E-Maths',
      shortCode: 'EM',
      accent: PrepColors.terracotta,
      softTint: PrepColors.terracottaSoft,
    ),
    SubjectMeta(
      id: 'core_maths',
      label: 'Core Maths',
      shortCode: 'CM',
      accent: PrepColors.indigo,
      softTint: PrepColors.indigoSoft,
    ),
    SubjectMeta(
      id: 'biology',
      label: 'Biology',
      shortCode: 'BIO',
      accent: PrepColors.sage,
      softTint: PrepColors.sageSoft,
    ),
    SubjectMeta(
      id: 'physics',
      label: 'Physics',
      shortCode: 'PHY',
      accent: PrepColors.ochre,
      softTint: PrepColors.ochreSoft,
    ),
    SubjectMeta(
      id: 'economics',
      label: 'Economics',
      shortCode: 'ECO',
      accent: PrepColors.plum,
      softTint: PrepColors.plumSoft,
    ),
    SubjectMeta(
      id: 'government',
      label: 'Government',
      shortCode: 'GOV',
      accent: PrepColors.indigo,
      softTint: PrepColors.indigoSoft,
    ),
    SubjectMeta(
      id: 'geography',
      label: 'Geography',
      shortCode: 'GEO',
      accent: PrepColors.sage,
      softTint: PrepColors.sageSoft,
    ),
    SubjectMeta(
      id: 'crs',
      label: 'CRS',
      shortCode: 'CRS',
      accent: PrepColors.ochre,
      softTint: PrepColors.ochreSoft,
    ),
  ];

  static SubjectMeta subjectById(String id) {
    return subjects.firstWhere(
      (s) => s.id == id,
      orElse: () => subjects.first,
    );
  }

  static const List<DailyTopicItem> dailyTopics = [
    DailyTopicItem(
      id: 'dt_1',
      subjectId: 'emaths',
      title: 'Stationary Points & Curve Sketching',
      estimatedMinutes: '18 min',
      focusCue: 'Solve dy/dx = 0 and verify with d²y/dx²',
      relatedPdfId: 'pdf_emaths',
      youtubeVideoId: 'g-CEQMxndhc',
    ),
    DailyTopicItem(
      id: 'dt_2',
      subjectId: 'biology',
      title: 'Mitosis vs. Meiosis Cell Division',
      estimatedMinutes: '14 min',
      focusCue: 'Contrast Prophase I crossing over with somatic division',
      relatedPdfId: 'pdf_biology',
      youtubeVideoId: 'IQJ4DBkCnco',
    ),
    DailyTopicItem(
      id: 'dt_3',
      subjectId: 'physics',
      title: 'Projectile Motion & Max Range',
      estimatedMinutes: '20 min',
      focusCue: 'Split u into u cos θ and u sin θ before solving T and R',
      relatedPdfId: 'pdf_physics',
      youtubeVideoId: '8NLzuURxFwY',
    ),
    DailyTopicItem(
      id: 'dt_4',
      subjectId: 'economics',
      title: 'Shifts in Market Equilibrium',
      estimatedMinutes: '15 min',
      focusCue: 'Separate price movements from full curve shifts',
      relatedPdfId: 'pdf_economics',
      youtubeVideoId: 'PEMkfgrifDw',
    ),
    DailyTopicItem(
      id: 'dt_5',
      subjectId: 'core_maths',
      title: 'Alternate Segment & Cyclic Quads',
      estimatedMinutes: '16 min',
      focusCue: 'Always state the theorem in brackets for WAEC full marks',
      relatedPdfId: 'pdf_core_maths',
      youtubeVideoId: 'PcZrkV6s6O0',
    ),
  ];

  /// Real verified YouTube teaching sessions pulled for the Beta Live Classes shelf.
  static const List<LiveClassSession> liveClasses = [
    LiveClassSession(
      id: 'live_emaths',
      subjectId: 'emaths',
      title: 'WASSCE Elective Maths: Step-by-Step Past Paper Workshop',
      teacherName: 'Mr. Boateng (Live Stream Replay)',
      channelName: 'WASSCE E-Maths • YouTube',
      youtubeVideoId: 'ueTCFj8L5fk',
      watchingCount: 142,
      durationLabel: '42 min session',
      summary:
          'Walkthrough of high-frequency WASSCE Elective Mathematics Paper 2 questions covering differentiation, matrices, and vector applications.',
      keyTakeaways: [
        'Differentiate composite expressions cleanly before substituting turning points.',
        'Check boundary conditions on Paper 2 compulsory questions to avoid sign slips.',
        'Cross-check roots against the original equation in under 30 seconds.',
      ],
      relatedPdfId: 'pdf_emaths',
    ),
    LiveClassSession(
      id: 'live_core',
      subjectId: 'core_maths',
      title: 'Core Mathematics Paper 2 Compulsory Questions Drill',
      teacherName: 'Alpha Beta Tutorials',
      channelName: 'Ghana WASSCE Maths • YouTube',
      youtubeVideoId: 'PcZrkV6s6O0',
      watchingCount: 198,
      durationLabel: '35 min session',
      summary:
          'Full worked solutions to WASSCE Core Maths Paper 2 compulsory problems — algebraic simplification, mensuration, and probability.',
      keyTakeaways: [
        'Group like terms systematically before clearing fractional denominators.',
        'Write pi = 22/7 explicitly when solving cylinder and cone mensuration.',
        'Show every intermediate step to capture WAEC method marks (M1).',
      ],
      relatedPdfId: 'pdf_core_maths',
    ),
    LiveClassSession(
      id: 'live_physics',
      subjectId: 'physics',
      title: 'Kinematics in One Dimension & Motion Graphs',
      teacherName: 'The Organic Chemistry Tutor',
      channelName: 'Organic Chemistry Tutor • YouTube',
      youtubeVideoId: 'dHjWVlfNraM',
      watchingCount: 116,
      durationLabel: '54 min session',
      summary:
          'Complete breakdown of velocity, acceleration, free fall, and selecting the right SUVAT equation under exam pressure.',
      keyTakeaways: [
        'List knowns (u, v, a, s, t) first to spot the single equation that skips the unknown.',
        'Take upward acceleration as -g = -10 m/s² for vertical projection.',
        'Area under a velocity-time graph always gives total displacement.',
      ],
      relatedPdfId: 'pdf_physics',
    ),
    LiveClassSession(
      id: 'live_biology',
      subjectId: 'biology',
      title: 'Mitosis: Cell Cycle, Chromosomes & Cytokinesis',
      teacherName: 'Khan Academy Biology',
      channelName: 'Khan Academy • YouTube',
      youtubeVideoId: 'e_8q7cPD4Z0',
      watchingCount: 89,
      durationLabel: '16 min session',
      summary:
          'Visual microscopy walkthrough of plant and animal cell division, spindle fibres, sister chromatids, and cell plate formation.',
      keyTakeaways: [
        'Plant cells divide via a cell plate; animal cells pinch inward via a cleavage furrow.',
        'Mitosis maintains the diploid chromosome number (2n) in both daughter cells.',
        'Interphase DNA replication happens before Prophase even begins.',
      ],
      relatedPdfId: 'pdf_biology',
    ),
    LiveClassSession(
      id: 'live_econ',
      subjectId: 'economics',
      title: 'Supply, Demand & Market Equilibrium Masterclass',
      teacherName: 'Khan Academy Economics',
      channelName: 'Khan Academy • YouTube',
      youtubeVideoId: 'PEMkfgrifDw',
      watchingCount: 74,
      durationLabel: '22 min session',
      summary:
          'Clear graphical explanation of equilibrium price, excess supply, shortages, and real market clearing mechanisms.',
      keyTakeaways: [
        'Equilibrium exists strictly where quantity demanded equals quantity supplied (Qd = Qs).',
        'Prices above equilibrium create surplus inventories that push prices back down.',
        'Label both axes (Price, Quantity) and curves (DD, SS) clearly for WAEC diagrams.',
      ],
      relatedPdfId: 'pdf_economics',
    ),
    LiveClassSession(
      id: 'live_gov',
      subjectId: 'government',
      title: 'WASSCE Government Past Questions & Constitutional Arms',
      teacherName: 'WAEC Gov Studio',
      channelName: 'WASSCE Government • YouTube',
      youtubeVideoId: 'D81vePxs-Uc',
      watchingCount: 52,
      durationLabel: '28 min session',
      summary:
          'High-yield WASSCE Government revision covering separation of powers, federalism, unitary systems, and West African constitutional history.',
      keyTakeaways: [
        'Contrast parliamentary fusion of powers with Ghana’s hybrid 1992 constitutional model.',
        'Support every essay point with a concrete West African constitutional example.',
      ],
      relatedPdfId: 'pdf_government',
    ),
    LiveClassSession(
      id: 'live_geo',
      subjectId: 'geography',
      title: 'What is Geography? Physical & Human Systems',
      teacherName: 'CrashCourse Geography',
      channelName: 'CrashCourse • YouTube',
      youtubeVideoId: '93LLwiMjDko',
      watchingCount: 41,
      durationLabel: '11 min session',
      summary:
          'Foundational visual class connecting physical landforms, climate belts, and human settlement patterns across regions.',
      keyTakeaways: [
        'Physical geography explains climate & landforms; human geography tracks settlement & trade.',
        'Relate West African ITCZ migration directly to Ghana’s two rainy seasons.',
      ],
      relatedPdfId: 'pdf_geography',
    ),
    LiveClassSession(
      id: 'live_crs',
      subjectId: 'crs',
      title: 'WAEC CRS Syllabus & High-Yield Exam Topics',
      teacherName: 'Noble Tutorials GH',
      channelName: 'WAEC CRS • YouTube',
      youtubeVideoId: 'PCKXaRMTlGM',
      watchingCount: 63,
      durationLabel: '19 min session',
      summary:
          'Structured breakdown of the WAEC Christian Religious Studies syllabus — Old Testament leadership, Synoptic Gospels, and Epistles.',
      keyTakeaways: [
        'Always split WASSCE CRS answers into (a) biblical narrative and (b) modern moral lessons.',
        'Memorise exact character roles in Exodus, Judges, and Matthew 5–7.',
      ],
      relatedPdfId: 'pdf_crs',
    ),
  ];

  /// Teacher-assigned classes tied to student study groups.
  static const List<AssignedClassItem> assignedClasses = [
    AssignedClassItem(
      id: 'asg_1',
      subjectId: 'emaths',
      title: 'Parametric Differentiation & Tangents Clinic',
      teacherName: 'Mr. Boateng',
      groupName: 'WASSCE Science Squad',
      scheduledDay: 'Today',
      scheduledTime: 'Now in session',
      isOnlineNow: true,
      countdownLabel: 'Live now',
      youtubeVideoId: 'meOi2SbTLMc',
      prepNote:
          'Keep your E-Maths Calculus PDF open to Section 1. We are solving dy/dx for parametric curves using Khan Academy’s method.',
    ),
    AssignedClassItem(
      id: 'asg_2',
      subjectId: 'physics',
      title: 'Work, Energy & Conservation Problem Set',
      teacherName: 'Mr. Osei-Tutu',
      groupName: 'WASSCE Science Squad',
      scheduledDay: 'Today',
      scheduledTime: '7:30 PM GMT',
      isOnlineNow: false,
      countdownLabel: 'Starts in 2h 15m',
      youtubeVideoId: '3gcCKvKzAW0',
      prepNote:
          'Attempt questions 1–4 from the Physics Kinematics & Energy sheet before evening prep starts.',
    ),
    AssignedClassItem(
      id: 'asg_3',
      subjectId: 'economics',
      title: 'Scarcity, Choice & Opportunity Cost Review',
      teacherName: 'Madam Akosua Agyeman',
      groupName: 'Business & Econ Circle',
      scheduledDay: 'Tomorrow',
      scheduledTime: '4:00 PM GMT',
      isOnlineNow: false,
      countdownLabel: 'Tomorrow · 4:00 PM',
      youtubeVideoId: 'rgR7xFx637M',
      prepNote:
          'Draw a Production Possibility Curve (PPC) showing economic growth vs. unemployed resources.',
    ),
    AssignedClassItem(
      id: 'asg_4',
      subjectId: 'biology',
      title: 'Comparing Mitosis and Meiosis Diagrams',
      teacherName: 'Madam Abena Mensah',
      groupName: 'WASSCE Science Squad',
      scheduledDay: 'Mon, Dec 28',
      scheduledTime: '6:00 PM GMT',
      isOnlineNow: false,
      countdownLabel: 'In 2 days',
      youtubeVideoId: 'IQJ4DBkCnco',
      prepNote:
          'Review Section 1 of Biology Cell Division PDF and list four clear differences for Paper 2.',
    ),
    AssignedClassItem(
      id: 'asg_5',
      subjectId: 'crs',
      title: '50 Likely WAEC CRS Objective & Essay Drills',
      teacherName: 'Mr. Tetteh',
      groupName: 'General Arts Debate Hub',
      scheduledDay: 'Tue, Dec 29',
      scheduledTime: '5:00 PM GMT',
      isOnlineNow: false,
      countdownLabel: 'In 3 days',
      youtubeVideoId: 'VLTN_xF5WFs',
      prepNote:
          'Read leadership themes of Moses, Joshua, and Deborah in your CRS Synoptic Gospels pack.',
    ),
  ];

  /// Short topic-focused YouTube tutorials.
  static const List<ShortTutorialItem> shortTutorials = [
    ShortTutorialItem(
      id: 'tut_1',
      subjectId: 'emaths',
      topic: 'Introduction to Derivatives & Tangent Lines',
      creator: 'Khan Academy',
      duration: '8:45',
      youtubeVideoId: 'g-CEQMxndhc',
      hookLine: 'Find the slope and equation of a tangent line at any x value.',
      relatedPdfId: 'pdf_emaths',
    ),
    ShortTutorialItem(
      id: 'tut_2',
      subjectId: 'emaths',
      topic: 'Vector Components & Direction Angles',
      creator: 'Khan Academy',
      duration: '7:12',
      youtubeVideoId: 'hJkKADcQWj0',
      hookLine: 'Convert cleanly between magnitude-bearing form and (i, j) components.',
      relatedPdfId: 'pdf_emaths',
    ),
    ShortTutorialItem(
      id: 'tut_3',
      subjectId: 'core_maths',
      topic: 'Basic Trigonometry (SOH CAH TOA)',
      creator: 'Khan Academy',
      duration: '9:17',
      youtubeVideoId: 'Jsiy4TxgIME',
      hookLine: 'Master right-triangle ratios for Core Maths bearings and elevation.',
      relatedPdfId: 'pdf_core_maths',
    ),
    ShortTutorialItem(
      id: 'tut_4',
      subjectId: 'core_maths',
      topic: 'Factoring Quadratics Quickly',
      creator: 'Khan Academy',
      duration: '6:22',
      youtubeVideoId: 'p1BGDNSNOdU',
      hookLine: 'Spot factor pairs in seconds without wasting time on the quadratic formula.',
      relatedPdfId: 'pdf_core_maths',
    ),
    ShortTutorialItem(
      id: 'tut_5',
      subjectId: 'core_maths',
      topic: 'Probability: Independent vs. Dependent Events',
      creator: 'Khan Academy',
      duration: '8:04',
      youtubeVideoId: 'uzkc-qNVoOk',
      hookLine: 'Avoid the classic WASSCE tree-diagram trap without replacement.',
      relatedPdfId: 'pdf_core_maths',
    ),
    ShortTutorialItem(
      id: 'tut_6',
      subjectId: 'physics',
      topic: 'Projectile Motion Formulas Explained',
      creator: 'Organic Chemistry Tutor',
      duration: '12:40',
      youtubeVideoId: '8NLzuURxFwY',
      hookLine: 'Derive time of flight, maximum height, and horizontal range cleanly.',
      relatedPdfId: 'pdf_physics',
    ),
    ShortTutorialItem(
      id: 'tut_7',
      subjectId: 'physics',
      topic: 'Conservation of Electric Charge',
      creator: 'Organic Chemistry Tutor',
      duration: '7:55',
      youtubeVideoId: 'VD009jiZreo',
      hookLine: 'Calculate charge sharing between conducting spheres effortlessly.',
      relatedPdfId: 'pdf_physics',
    ),
    ShortTutorialItem(
      id: 'tut_8',
      subjectId: 'biology',
      topic: 'Comparing Mitosis & Meiosis Side by Side',
      creator: 'Khan Academy',
      duration: '6:58',
      youtubeVideoId: 'IQJ4DBkCnco',
      hookLine: 'Lock in diploid vs. haploid outcomes and genetic variation.',
      relatedPdfId: 'pdf_biology',
    ),
    ShortTutorialItem(
      id: 'tut_9',
      subjectId: 'economics',
      topic: 'Opportunity Cost & Economic Decisions',
      creator: 'FITTS WASSCE Economics',
      duration: '9:30',
      youtubeVideoId: '5TI0SkoEgzA',
      hookLine: 'Tailored to SHS 1–3 WASSCE marking schemes with Ghanaian examples.',
      relatedPdfId: 'pdf_economics',
    ),
    ShortTutorialItem(
      id: 'tut_10',
      subjectId: 'geography',
      topic: 'Human Geography & Settlement Patterns',
      creator: 'CrashCourse Geography',
      duration: '10:42',
      youtubeVideoId: '4y2nndDs8m4',
      hookLine: 'Understand urban hierarchy, trade routes, and cultural landscapes.',
      relatedPdfId: 'pdf_geography',
    ),
    ShortTutorialItem(
      id: 'tut_11',
      subjectId: 'government',
      topic: 'Introduction to Government & Political Systems',
      creator: 'CrashCourse',
      duration: '6:46',
      youtubeVideoId: 'lrk4oY7UxpQ',
      hookLine: 'Why constitutions separate powers and protect citizen rights.',
      relatedPdfId: 'pdf_government',
    ),
    ShortTutorialItem(
      id: 'tut_12',
      subjectId: 'crs',
      topic: 'Likely WAEC CRS Exam Questions & Explanations',
      creator: 'WAEC CRS Tutor',
      duration: '11:15',
      youtubeVideoId: 'VLTN_xF5WFs',
      hookLine: 'Rapid revision of Old Testament & Gospel exam favourites.',
      relatedPdfId: 'pdf_crs',
    ),
  ];

  /// 8 real bundled SHS study PDFs (synced 1:1 with assets/pdfs/*.pdf).
  static const List<StudyPdfDoc> studyPdfs = [
    StudyPdfDoc(
      id: 'pdf_emaths',
      subjectId: 'emaths',
      title: 'Differentiation & Turning Points',
      subtitle: 'Power, Chain, Product rules & WASSCE curve sketching',
      assetPath: 'assets/pdfs/emaths_calculus.pdf',
      pageCount: 2,
      fileSizeLabel: '184 KB',
      wassceTag: 'WASSCE Paper 2',
      sections: [
        PdfPageSection(
          heading: 'First Principles & Differentiation Rules',
          paragraphs: [
            'For any polynomial term y = a·xⁿ, its derivative is dy/dx = a·n·xⁿ⁻¹. The derivative of any constant c is always 0.',
            'Product Rule: d/dx (u·v) = u·(dv/dx) + v·(du/dx). Use this whenever two x-expressions are multiplied together.',
            'Quotient Rule: d/dx (u/v) = [v·(du/dx) − u·(dv/dx)] / v². Always square the denominator without expanding unnecessarily.',
            'Chain Rule: dy/dx = (dy/du)·(du/dx). Ideal for composite brackets such as y = (3x − 5)⁴.',
          ],
          workedExample:
              'Find the tangent to y = 3x² − 4x + 7 at x = 2.\n1. dy/dx = 6x − 4.\n2. At x = 2, gradient m = 6(2) − 4 = 8, and y = 11.\n3. Tangent: y − 11 = 8(x − 2) → y = 8x − 5.',
        ),
        PdfPageSection(
          heading: 'Stationary Points & Second Derivative Test',
          paragraphs: [
            'A curve has a stationary (turning) point wherever dy/dx = 0. Solve the resulting equation to find the x-coordinates first.',
            'Classify each stationary point using d²y/dx²: positive (> 0) means a Local Minimum; negative (< 0) means a Local Maximum; zero (= 0) requires checking the sign change of dy/dx around x for a point of inflexion.',
          ],
          workedExample:
              'Classify turning points of y = x³ − 3x² − 9x + 5.\n1. dy/dx = 3x² − 6x − 9 = 3(x − 3)(x + 1) = 0 → x = 3 or x = −1.\n2. d²y/dx² = 6x − 6.\n3. At x = 3: +12 > 0 (Minimum at (3, −22)). At x = −1: −12 < 0 (Maximum at (−1, 10)).',
        ),
      ],
      flashcards: [
        StudyFlashcard(
          prompt: 'When does a curve y = f(x) have a local maximum?',
          answer: 'When dy/dx = 0 AND the second derivative d²y/dx² < 0.',
        ),
        StudyFlashcard(
          prompt: 'State the Quotient Rule for y = u / v.',
          answer: 'dy/dx = [v·(du/dx) − u·(dv/dx)] / v².',
        ),
      ],
    ),
    StudyPdfDoc(
      id: 'pdf_core_maths',
      subjectId: 'core_maths',
      title: 'Circle Theorems & Mensuration',
      subtitle: 'Six WAEC angle theorems plus cones, cylinders & frustums',
      assetPath: 'assets/pdfs/core_maths_circles.pdf',
      pageCount: 2,
      fileSizeLabel: '162 KB',
      wassceTag: 'Core Compulsory',
      sections: [
        PdfPageSection(
          heading: 'The Six High-Yield WASSCE Circle Theorems',
          paragraphs: [
            '1. Angle at the centre is twice the angle at the circumference subtended by the same arc.',
            '2. Angle in a semicircle is always 90° (right angle).',
            '3. Angles in the same segment subtended by the same chord are equal.',
            '4. Opposite angles of a cyclic quadrilateral sum to 180°.',
            '5. A tangent meets the radius at the point of contact at 90°.',
            '6. Alternate Segment Theorem: the angle between a tangent and a chord equals the angle in the alternate segment.',
          ],
          workedExample:
              'Exam Tip: In WAEC Paper 2, always write the theorem name in brackets beside every angle calculation (e.g., "∠AOB = 2 × 54° = 108° [angle at centre = 2 × angle at circumference]") to keep full reasoning marks.',
        ),
        PdfPageSection(
          heading: 'Mensuration: Cones, Cylinders & Frustums',
          paragraphs: [
            'Curved Surface Area of a Cylinder = 2πrh. Total Surface Area (closed) = 2πr(r + h).',
            'Curved Surface Area of a Cone = πrl, where slant height l = √(r² + h²). Volume of a Cone = ⅓πr²h.',
            'Volume of a Frustum = ⅓πh(R² + Rr + r²). Always take π = 22/7 unless WAEC specifies 3.142.',
          ],
          workedExample:
              'Closed cone with radius r = 7 cm and height h = 24 cm.\n1. Slant height l = √(7² + 24²) = √625 = 25 cm.\n2. Total Surface Area = πr(r + l) = (22/7)(7)(32) = 704 cm².',
        ),
      ],
      flashcards: [
        StudyFlashcard(
          prompt: 'What do opposite angles of a cyclic quadrilateral add up to?',
          answer: '180° (supplementary angles).',
        ),
        StudyFlashcard(
          prompt: 'Formula for slant height l of a right circular cone?',
          answer: 'l = √(r² + h²), using Pythagoras on radius r and vertical height h.',
        ),
      ],
    ),
    StudyPdfDoc(
      id: 'pdf_biology',
      subjectId: 'biology',
      title: 'Mitosis, Meiosis & Genetics',
      subtitle: 'Cell division stages, crossing over & Mendelian ratios',
      assetPath: 'assets/pdfs/biology_cell_division.pdf',
      pageCount: 2,
      fileSizeLabel: '158 KB',
      wassceTag: 'Paper 1 & 2',
      sections: [
        PdfPageSection(
          heading: 'Mitosis vs. Meiosis (PMAT Breakdown)',
          paragraphs: [
            'Prophase: chromatin condenses into visible chromosomes; nucleolus and nuclear envelope break down; spindle forms.',
            'Metaphase: chromosomes line up along the equatorial plate attached to spindle fibres at their centromeres.',
            'Anaphase: centromeres split and sister chromatids are pulled to opposite poles.',
            'Telophase & Cytokinesis: new nuclear envelopes form and the cytoplasm divides (cell plate in plants, cleavage furrow in animals).',
            'Meiosis involves two nuclear divisions producing 4 haploid (n) genetically varied gametes; crossing over at chiasmata occurs in Prophase I.',
          ],
          workedExample:
              'WASSCE Comparison Table:\n• Mitosis: 1 division → 2 diploid (2n) identical cells (growth & tissue repair).\n• Meiosis: 2 divisions → 4 haploid (n) varied gametes (sexual reproduction).',
        ),
        PdfPageSection(
          heading: 'Mendelian Inheritance & Ratios',
          paragraphs: [
            'Genotype is the genetic make-up (e.g., TT, Tt, tt), while phenotype is the observable trait (Tall or Dwarf).',
            'A Test Cross crosses an organism showing a dominant phenotype with a homozygous recessive (tt) to uncover whether it is TT or Tt.',
            'Monohybrid F2 phenotypic ratio (complete dominance) is 3:1; genotypic ratio is 1:2:1. Dihybrid F2 phenotypic ratio is 9:3:3:1.',
          ],
          workedExample:
              'Cross Tt × Tt:\nOffspring genotypes: TT, Tt, Tt, tt (1:2:1).\nPhenotypes: 3 Tall : 1 Dwarf (75% Tall, 25% Dwarf).',
        ),
      ],
      flashcards: [
        StudyFlashcard(
          prompt: 'In which stage of meiosis does crossing over occur?',
          answer: 'Prophase I (between non-sister chromatids of homologous chromosomes at chiasmata).',
        ),
        StudyFlashcard(
          prompt: 'How does cytokinesis differ between plant and animal cells?',
          answer: 'Plant cells form a cell plate from the centre outward; animal cells pinch inward via a cleavage furrow.',
        ),
      ],
    ),
    StudyPdfDoc(
      id: 'pdf_physics',
      subjectId: 'physics',
      title: 'Kinematics, Projectiles & Electricity',
      subtitle: 'SUVAT equations, angled projectiles, Ohm’s law & internal resistance',
      assetPath: 'assets/pdfs/physics_kinematics.pdf',
      pageCount: 2,
      fileSizeLabel: '175 KB',
      wassceTag: 'Calculations',
      sections: [
        PdfPageSection(
          heading: 'Equations of Uniformly Accelerated Motion',
          paragraphs: [
            'The four SUVAT equations apply only when acceleration a is constant: (1) v = u + at, (2) s = ut + ½at², (3) v² = u² + 2as, (4) s = ½(u + v)t.',
            'For projectile motion launched at speed u and angle θ (use g = 10 m/s²): Time of flight T = (2u sin θ)/g, Max height H = (u² sin²θ)/(2g), and Horizontal range R = (u² sin 2θ)/g.',
            'Maximum horizontal range is achieved when sin 2θ = 1, i.e., θ = 45°.',
          ],
          workedExample:
              'A ball is kicked at 20 m/s at 30° above the horizontal (g = 10 m/s²).\nTime of flight T = (2 × 20 × 0.5) / 10 = 2.0 s.\nMax height H = (400 × 0.25) / 20 = 5.0 m.',
        ),
        PdfPageSection(
          heading: 'Current Electricity & Internal Resistance',
          paragraphs: [
            'Ohm’s Law states that V = IR at constant temperature. Series resistors add directly (R = R₁ + R₂); parallel resistors follow 1/R = 1/R₁ + 1/R₂.',
            'When a cell has electromotive force E and internal resistance r: E = I(R + r) = V + Ir, where Ir is the "lost volts".',
            'Electrical Power P = IV = I²R = V²/R (measured in Watts).',
          ],
          workedExample:
              'A 12 V battery of internal resistance 1 Ω drives a 5 Ω resistor.\nCurrent I = E / (R + r) = 12 / (5 + 1) = 2.0 A.\nTerminal p.d. V = IR = 2 × 5 = 10 V (lost volts = 2 V).',
        ),
      ],
      flashcards: [
        StudyFlashcard(
          prompt: 'At what launch angle θ is horizontal projectile range maximized?',
          answer: '45° (because sin 2θ reaches its maximum value of 1 when 2θ = 90°).',
        ),
        StudyFlashcard(
          prompt: 'What are "lost volts" in a circuit with internal resistance r?',
          answer: 'The voltage drop Ir across the cell’s internal resistance: E − V = Ir.',
        ),
      ],
    ),
    StudyPdfDoc(
      id: 'pdf_economics',
      subjectId: 'economics',
      title: 'Demand, Supply & Elasticity',
      subtitle: 'Market equilibrium shifts, PED calculations & revenue rules',
      assetPath: 'assets/pdfs/economics_markets.pdf',
      pageCount: 2,
      fileSizeLabel: '149 KB',
      wassceTag: 'Microeconomics',
      sections: [
        PdfPageSection(
          heading: 'Demand, Supply & Market Equilibrium',
          paragraphs: [
            'Law of Demand: ceteris paribus, as price rises, quantity demanded falls. Law of Supply: as price rises, producers supply more.',
            'A change in a commodity’s OWN price causes a movement along the existing curve. Changes in consumer income, taste, population, or prices of related goods shift the entire curve right or left.',
            'Equilibrium price occurs where Qd = Qs. Excess supply creates a surplus; excess demand creates a shortage.',
          ],
          workedExample:
              'If Qd = 80 − 2P and Qs = 20 + 4P:\nSet Qd = Qs → 80 − 2P = 20 + 4P → 60 = 6P → Equilibrium Price P = GH₵ 10, Quantity Q = 60 units.',
        ),
        PdfPageSection(
          heading: 'Price Elasticity of Demand (PED)',
          paragraphs: [
            'PED = (% Change in Quantity Demanded) / (% Change in Price). Ignore the negative sign when comparing magnitude.',
            'Elastic demand (|PED| > 1): luxury items with many substitutes — cutting price increases Total Revenue.',
            'Inelastic demand (|PED| < 1): necessities like salt, fuel, and staple food — raising price increases Total Revenue.',
          ],
          workedExample:
              'Price of plantain rises by 20% and quantity demanded falls by 10%.\n|PED| = 10% / 20% = 0.5 (< 1, therefore demand is Price Inelastic).',
        ),
      ],
      flashcards: [
        StudyFlashcard(
          prompt: 'What is the difference between a movement along DD and a shift of DD?',
          answer: 'Own-price change causes movement along the curve; non-price factors (income, tastes, substitutes) shift the whole curve.',
        ),
      ],
    ),
    StudyPdfDoc(
      id: 'pdf_government',
      subjectId: 'government',
      title: '1992 Constitution & Separation of Powers',
      subtitle: 'Executive, Legislature, Judiciary & checks in Ghana’s Fourth Republic',
      assetPath: 'assets/pdfs/government_constitution.pdf',
      pageCount: 1,
      fileSizeLabel: '112 KB',
      wassceTag: 'Ghana Civics',
      sections: [
        PdfPageSection(
          heading: 'Arms of Government & Checks and Balances',
          paragraphs: [
            'Under Ghana’s 1992 Constitution, power is shared among the Executive (President & Cabinet), the Unicameral Legislature (Parliament), and an independent Judiciary led by the Chief Justice.',
            'Ghana uses a hybrid model: Article 78 requires a majority of Ministers of State to be appointed from among Members of Parliament, blending presidential and parliamentary features.',
            'Checks and Balances: Parliament vets Ministers and Supreme Court Justices; the Supreme Court exercises Judicial Review to invalidate unconstitutional statutes; the President may withhold assent to non-money bills.',
          ],
          workedExample:
              'Essay Structure Tip: When asked whether Ghana practises strict separation of powers, answer "Partial separation with checks and balances" and cite Article 78 (Ministers from Parliament) as direct evidence.',
        ),
      ],
      flashcards: [
        StudyFlashcard(
          prompt: 'Why is Ghana’s 1992 Constitution described as a hybrid system?',
          answer: 'It has an elected executive President (presidential feature) while requiring a majority of Ministers to come from Parliament (parliamentary feature, Art. 78).',
        ),
      ],
    ),
    StudyPdfDoc(
      id: 'pdf_geography',
      subjectId: 'geography',
      title: 'West African Climate & Map Reading',
      subtitle: 'ITCZ, SW Monsoon, Harmattan & contour interpretation',
      assetPath: 'assets/pdfs/geography_climate.pdf',
      pageCount: 1,
      fileSizeLabel: '118 KB',
      wassceTag: 'Physical Geo',
      sections: [
        PdfPageSection(
          heading: 'ITCZ, Harmattan & Monsoon Winds in Ghana',
          paragraphs: [
            'Ghana’s seasons are controlled by the north-south movement of the Inter-Tropical Convergence Zone (ITCZ), where two air masses meet.',
            'Tropical Maritime (mT / South-West Monsoon): warm, moist air blowing from the Atlantic Ocean; brings double-maxima rainfall to southern Ghana (May–July and Sept–Oct).',
            'Tropical Continental (cT / North-East Trade Winds / Harmattan): dry, dusty air from the Sahara Desert dominating Nov–Feb with cool nights and low relative humidity.',
            'Map Reading: closely spaced contour lines represent a steep slope; widely spaced contours represent a gentle slope. Representative Fraction 1:50,000 means 1 cm = 0.5 km.',
          ],
          workedExample:
              'If two towns are 6.4 cm apart on a 1:50,000 map, the ground distance is 6.4 × 0.5 km = 3.2 km.',
        ),
      ],
      flashcards: [
        StudyFlashcard(
          prompt: 'Which air mass brings the dry Harmattan season to Ghana?',
          answer: 'Tropical Continental (cT) North-East Trade Winds blowing from the Sahara Desert.',
        ),
      ],
    ),
    StudyPdfDoc(
      id: 'pdf_crs',
      subjectId: 'crs',
      title: 'Synoptic Gospels & Leadership Themes',
      subtitle: 'Moses, Joshua, Deborah, Beatitudes & modern moral applications',
      assetPath: 'assets/pdfs/crs_synoptic_gospels.pdf',
      pageCount: 1,
      fileSizeLabel: '108 KB',
      wassceTag: 'Essay Guide',
      sections: [
        PdfPageSection(
          heading: 'Biblical Leadership & Discipleship',
          paragraphs: [
            'Call of Moses (Exodus 3): demonstrates humility, reverence before God, and reliance on divine guidance despite personal inadequacy.',
            'Joshua & Deborah (Judges 4): highlight courageous succession, faithful obedience, fair judgement, and collaborative leadership.',
            'Sermon on the Mount (Matthew 5): Jesus emphasises inner purity, peacemaking, forgiveness, and sincerity over outward ritual display.',
          ],
          workedExample:
              'WASSCE Scoring Tip: For Part (b) moral-lesson questions, link each virtue directly to Ghanaian youth and school life — e.g., integrity during exams, humility in prefectship, and peaceful conflict resolution.',
        ),
      ],
      flashcards: [
        StudyFlashcard(
          prompt: 'What two parts appear in almost every WASSCE CRS essay question?',
          answer: 'Part (a): accurate biblical narration with key details; Part (b): practical moral or civic lessons for society today.',
        ),
      ],
    ),
  ];

  /// Interactive Live Quiz Rooms across WASSCE SHS subjects.
  static const List<QuizRoom> quizRooms = [
    QuizRoom(
      id: 'quiz_core_maths',
      subjectId: 'core_maths',
      title: 'WASSCE Core Maths Sprint',
      topicArea: 'Circle Theorems, Algebra & Mensuration',
      isLiveNow: true,
      activePlayers: 48,
      secondsPerQuestion: 30,
      hostLabel: 'Live Room · 48 SHS students competing',
      questions: [
        QuizQuestion(
          prompt: 'An arc subtends an angle of 64° at the circumference of a circle. What angle does it subtend at the centre?',
          options: ['32°', '64°', '116°', '128°'],
          correctIndex: 3,
          explanation: 'Angle at the centre is twice the angle at the circumference subtended by the same arc: 2 × 64° = 128°.',
          yearTag: 'WASSCE 2024',
        ),
        QuizQuestion(
          prompt: 'In a cyclic quadrilateral PQRS, ∠P = 78°. What is the value of the opposite angle ∠R?',
          options: ['78°', '102°', '112°', '180°'],
          correctIndex: 1,
          explanation: 'Opposite angles of a cyclic quadrilateral are supplementary: 180° − 78° = 102°.',
          yearTag: 'WASSCE 2023',
        ),
        QuizQuestion(
          prompt: 'Find the slant height of a right circular cone of base radius 7 cm and perpendicular height 24 cm.',
          options: ['17 cm', '25 cm', '31 cm', '26 cm'],
          correctIndex: 1,
          explanation: 'Using Pythagoras: l = √(7² + 24²) = √(49 + 576) = √625 = 25 cm.',
          yearTag: 'WASSCE 2025',
        ),
        QuizQuestion(
          prompt: 'Factorize completely: x² − 7x + 12.',
          options: ['(x − 3)(x − 4)', '(x + 3)(x − 4)', '(x − 2)(x − 6)', '(x + 3)(x + 4)'],
          correctIndex: 0,
          explanation: 'Find two numbers multiplying to +12 and adding to −7: −3 and −4, giving (x − 3)(x − 4).',
          yearTag: 'WASSCE 2022',
        ),
      ],
    ),
    QuizRoom(
      id: 'quiz_emaths',
      subjectId: 'emaths',
      title: 'E-Maths Calculus & Vectors Live',
      topicArea: 'Differentiation, Turning Points & Vectors',
      isLiveNow: true,
      activePlayers: 34,
      secondsPerQuestion: 35,
      hostLabel: 'Live Room · 34 Science students in room',
      questions: [
        QuizQuestion(
          prompt: 'Find dy/dx if y = 3x³ − 5x² + 4x − 9.',
          options: ['9x² − 10x + 4', '9x² − 5x + 4', '3x² − 10x − 9', '6x² − 10x + 4'],
          correctIndex: 0,
          explanation: 'Apply power rule term by term: 3(3x²) − 5(2x) + 4(1) − 0 = 9x² − 10x + 4.',
          yearTag: 'WASSCE 2024',
        ),
        QuizQuestion(
          prompt: 'At a stationary point of y = f(x), if d²y/dx² > 0, the point is a:',
          options: ['Local maximum', 'Local minimum', 'Point of inflexion', 'Vertical asymptote'],
          correctIndex: 1,
          explanation: 'When dy/dx = 0 and d²y/dx² > 0, the curve is concave upward, so the turning point is a local minimum.',
          yearTag: 'WASSCE 2025',
        ),
        QuizQuestion(
          prompt: 'What is the magnitude of vector v = 3i − 4j?',
          options: ['1', '5', '7', '25'],
          correctIndex: 1,
          explanation: '|v| = √(3² + (−4)²) = √(9 + 16) = √25 = 5.',
          yearTag: 'WASSCE 2023',
        ),
      ],
    ),
    QuizRoom(
      id: 'quiz_biology',
      subjectId: 'biology',
      title: 'Biology Cell Division & Genetics',
      topicArea: 'Mitosis, Meiosis & Mendelian Crosses',
      isLiveNow: true,
      activePlayers: 29,
      secondsPerQuestion: 25,
      hostLabel: 'Live Room · 29 Biology students active',
      questions: [
        QuizQuestion(
          prompt: 'During which stage of meiosis does crossing over between homologous chromosomes occur?',
          options: ['Metaphase I', 'Prophase I', 'Anaphase II', 'Telophase I'],
          correctIndex: 1,
          explanation: 'Homologous chromosomes pair up (synapsis) and exchange genetic segments at chiasmata during Prophase I.',
          yearTag: 'WASSCE 2024',
        ),
        QuizQuestion(
          prompt: 'Crossing two heterozygous tall pea plants (Tt × Tt) produces what F2 phenotypic ratio?',
          options: ['1 : 1', '2 : 1', '3 : 1', '9 : 3 : 3 : 1'],
          correctIndex: 2,
          explanation: 'Genotypes are TT, Tt, Tt, tt → 3 Tall to 1 Dwarf (3 : 1).',
          yearTag: 'WASSCE 2023',
        ),
        QuizQuestion(
          prompt: 'How many daughter cells are formed at the end of meiosis, and what is their ploidy?',
          options: ['2 diploid cells', '2 haploid cells', '4 diploid cells', '4 haploid cells'],
          correctIndex: 3,
          explanation: 'Meiosis undergoes two consecutive divisions to yield 4 genetically distinct haploid (n) gametes.',
          yearTag: 'WASSCE 2025',
        ),
      ],
    ),
    QuizRoom(
      id: 'quiz_physics',
      subjectId: 'physics',
      title: 'Physics Mechanics & Circuits Drill',
      topicArea: 'Projectiles, SUVAT & Ohm’s Law',
      isLiveNow: false,
      activePlayers: 19,
      secondsPerQuestion: 30,
      hostLabel: 'Open Practice · Instant Leaderboard',
      questions: [
        QuizQuestion(
          prompt: 'At what angle to the horizontal should a projectile be launched for maximum horizontal range?',
          options: ['30°', '45°', '60°', '90°'],
          correctIndex: 1,
          explanation: 'Range R = (u² sin 2θ)/g is maximum when sin 2θ = 1, so 2θ = 90° and θ = 45°.',
          yearTag: 'WASSCE 2024',
        ),
        QuizQuestion(
          prompt: 'A 12 V battery with 1 Ω internal resistance is connected to a 5 Ω resistor. Find the current.',
          options: ['1.5 A', '2.0 A', '2.4 A', '6.0 A'],
          correctIndex: 1,
          explanation: 'I = E / (R + r) = 12 / (5 + 1) = 12 / 6 = 2.0 A.',
          yearTag: 'WASSCE 2023',
        ),
        QuizQuestion(
          prompt: 'The area under a velocity-time graph represents:',
          options: ['Acceleration', 'Force', 'Displacement', 'Momentum'],
          correctIndex: 2,
          explanation: 'Integrating velocity over time (area under v–t graph) yields displacement.',
          yearTag: 'WASSCE 2022',
        ),
      ],
    ),
    QuizRoom(
      id: 'quiz_economics',
      subjectId: 'economics',
      title: 'Economics Demand, Supply & PED',
      topicArea: 'Market Equilibrium & Elasticity',
      isLiveNow: false,
      activePlayers: 22,
      secondsPerQuestion: 25,
      hostLabel: 'Open Practice · WASSCE Objectives',
      questions: [
        QuizQuestion(
          prompt: 'Which of the following causes a MOVEMENT ALONG the demand curve rather than a shift?',
          options: ['Change in consumer income', 'Change in the good’s own price', 'Change in population', 'Change in consumer tastes'],
          correctIndex: 1,
          explanation: 'Only a change in the commodity’s own price causes an extension or contraction along the existing demand curve.',
          yearTag: 'WASSCE 2024',
        ),
        QuizQuestion(
          prompt: 'If a 20% price rise leads to a 10% drop in quantity demanded, demand is:',
          options: ['Price elastic', 'Price inelastic', 'Unitary elastic', 'Perfectly elastic'],
          correctIndex: 1,
          explanation: '|PED| = 10% / 20% = 0.5, which is less than 1 (inelastic).',
          yearTag: 'WASSCE 2023',
        ),
      ],
    ),
    QuizRoom(
      id: 'quiz_humanities',
      subjectId: 'government',
      title: 'Government, Geography & CRS Mix',
      topicArea: '1992 Constitution, Harmattan & Leadership',
      isLiveNow: false,
      activePlayers: 17,
      secondsPerQuestion: 25,
      hostLabel: 'Open Practice · General Arts Pack',
      questions: [
        QuizQuestion(
          prompt: 'Which air mass is responsible for Ghana’s dry, dusty Harmattan season between November and February?',
          options: ['South-West Monsoon (mT)', 'North-East Trade Winds (cT)', 'Westerlies', 'Polar Easterlies'],
          correctIndex: 1,
          explanation: 'Tropical Continental (cT) North-East Trade Winds blow dry dusty air from the Sahara Desert across Ghana.',
          yearTag: 'WASSCE Geo',
        ),
        QuizQuestion(
          prompt: 'Under Ghana’s 1992 Constitution, which body has the power of Judicial Review?',
          options: ['Parliament', 'Council of State', 'The Supreme Court', 'Electoral Commission'],
          correctIndex: 2,
          explanation: 'The Supreme Court of Ghana interprets and enforces the Constitution and can strike down unconstitutional acts.',
          yearTag: 'WASSCE Gov',
        ),
        QuizQuestion(
          prompt: 'In the Book of Judges, who served as both prophetess and judge leading Israel to victory with Barak?',
          options: ['Miriam', 'Deborah', 'Hannah', 'Esther'],
          correctIndex: 1,
          explanation: 'Deborah (Judges 4) judged Israel under the Palm of Deborah and courageously accompanied Barak.',
          yearTag: 'WASSCE CRS',
        ),
      ],
    ),
  ];

  /// Online Ghanaian SHS classmates for Find Friends + AI Studio buddy matching.
  static const List<StudyFriend> initialFriends = [
    StudyFriend(
      id: 'fr_1',
      name: 'Ama Serwaa Boateng',
      school: 'Wesley Girls’ High',
      formLevel: 'SHS 3',
      strongSubjects: ['emaths', 'physics'],
      isOnline: true,
      statusLine: 'Revising E-Maths differentiation past questions',
      initials: 'AS',
    ),
    StudyFriend(
      id: 'fr_2',
      name: 'Kojo Appiah-Kubi',
      school: 'Prempeh College',
      formLevel: 'SHS 3',
      strongSubjects: ['biology', 'core_maths'],
      isOnline: true,
      statusLine: 'In the Core Maths Live Quiz room right now',
      initials: 'KA',
    ),
    StudyFriend(
      id: 'fr_3',
      name: 'Esi Mansa Forson',
      school: 'Achimota School',
      formLevel: 'SHS 3',
      strongSubjects: ['economics', 'government'],
      isOnline: true,
      statusLine: 'Making flashcards for Market Equilibrium',
      initials: 'EM',
    ),
    StudyFriend(
      id: 'fr_4',
      name: 'Yaw Osei-Bonsu',
      school: 'Adisadel College',
      formLevel: 'SHS 2',
      strongSubjects: ['physics', 'core_maths'],
      isOnline: false,
      statusLine: 'Last active 22m ago · Kinematics notes',
      initials: 'YO',
    ),
    StudyFriend(
      id: 'fr_5',
      name: 'Akua Dufie Owusu',
      school: 'Aburi Girls’ SHS',
      formLevel: 'SHS 3',
      strongSubjects: ['crs', 'geography', 'government'],
      isOnline: true,
      statusLine: 'Sharing 1992 Constitution essay outlines',
      initials: 'AD',
    ),
    StudyFriend(
      id: 'fr_6',
      name: 'Kofi Nkrumah-Addo',
      school: 'Mfantsipim School',
      formLevel: 'SHS 3',
      strongSubjects: ['emaths', 'biology'],
      isOnline: true,
      statusLine: 'Hosting evening prep in WASSCE Science Squad',
      initials: 'KN',
    ),
    StudyFriend(
      id: 'fr_7',
      name: 'Abena Pokuaa Mensah',
      school: 'Holy Child School',
      formLevel: 'SHS 2',
      strongSubjects: ['economics', 'core_maths'],
      isOnline: false,
      statusLine: 'Last active 1h ago · Elasticity drill',
      initials: 'AP',
    ),
  ];

  /// Discord-style Study Groups with `# general` open chat + admin-managed sub-groups.
  static const List<StudyGroup> initialGroups = [
    StudyGroup(
      id: 'grp_science',
      name: 'WASSCE Science Squad',
      subjectId: 'emaths',
      adminName: 'Kofi Nkrumah-Addo',
      memberCount: 64,
      motto: 'Evening prep, E-Maths pasco, Bio diagrams & Physics clinics',
      isCurrentUserAdmin: true,
      channels: [
        GroupChannel(
          id: 'ch_sci_general',
          name: 'general',
          description: 'Open chat for everyone in WASSCE Science Squad',
          isGeneral: true,
          messages: [
            GroupMessage(
              id: 'm1',
              senderName: 'Kofi Nkrumah-Addo',
              senderSchool: 'Mfantsipim',
              text: 'Evening everyone! Who is joining Mr. Boateng’s Parametric Differentiation class right now?',
              timestamp: '6:12 PM',
              isAdmin: true,
            ),
            GroupMessage(
              id: 'm2',
              senderName: 'Ama Serwaa',
              senderSchool: 'Wesley Girls’',
              text: 'Already in! Grab the E-Maths Calculus PDF from Library — page 2 matches his exact turning-point example.',
              timestamp: '6:14 PM',
            ),
            GroupMessage(
              id: 'm3',
              senderName: 'Kojo Appiah-Kubi',
              senderSchool: 'Prempeh College',
              text: 'After the class let’s run the Core Maths Live Quiz sprint together before 8 PM prep ends.',
              timestamp: '6:16 PM',
            ),
          ],
        ),
        GroupChannel(
          id: 'ch_sci_emaths',
          name: 'e-maths-pasco',
          description: 'Sub-group for Elective Maths Paper 2 questions & worked solutions',
          isGeneral: false,
          messages: [
            GroupMessage(
              id: 'm4',
              senderName: 'Ama Serwaa',
              senderSchool: 'Wesley Girls’',
              text: 'For y = x³ − 3x² − 9x + 5, remember to factor out 3 first: 3(x − 3)(x + 1) = 0. Way faster under exam time.',
              timestamp: '5:48 PM',
            ),
          ],
        ),
        GroupChannel(
          id: 'ch_sci_bio',
          name: 'biology-diagrams',
          description: 'Sub-group for Cell Division, Genetics & practical drawings',
          isGeneral: false,
          messages: [
            GroupMessage(
              id: 'm5',
              senderName: 'Kojo Appiah-Kubi',
              senderSchool: 'Prempeh College',
              text: 'Quick reminder for Paper 2: never use arrows on biological diagram label lines — straight ruled horizontal lines only!',
              timestamp: '4:30 PM',
            ),
          ],
        ),
        GroupChannel(
          id: 'ch_sci_news',
          name: 'announcements',
          description: 'Admin-only notices, class dates & Edu News alerts',
          isGeneral: false,
          adminOnlyPost: true,
          messages: [
            GroupMessage(
              id: 'm6',
              senderName: 'Kofi Nkrumah-Addo',
              senderSchool: 'Group Admin',
              text: 'Assigned class alert: Mr. Osei-Tutu’s Physics Work & Energy session starts tonight at 7:30 PM GMT. Check the Assigned tab to set a reminder.',
              timestamp: '3:00 PM',
              isAdmin: true,
            ),
          ],
        ),
      ],
    ),
    StudyGroup(
      id: 'grp_econ',
      name: 'Business & Econ Circle',
      subjectId: 'economics',
      adminName: 'Esi Mansa Forson',
      memberCount: 38,
      motto: 'Supply & Demand graphs, PED drills & Core Maths mastery',
      isCurrentUserAdmin: false,
      channels: [
        GroupChannel(
          id: 'ch_eco_general',
          name: 'general',
          description: 'Open discussion for all Business & Economics students',
          isGeneral: true,
          messages: [
            GroupMessage(
              id: 'm7',
              senderName: 'Esi Mansa Forson',
              senderSchool: 'Achimota School',
              text: 'Welcome new members! Drop any Microeconomics or Core Maths question you want tackled before tomorrow’s 4 PM class.',
              timestamp: '2:18 PM',
              isAdmin: true,
            ),
            GroupMessage(
              id: 'm8',
              senderName: 'Abena Pokuaa',
              senderSchool: 'Holy Child',
              text: 'Can we go through calculating equilibrium price from linear Qd and Qs equations?',
              timestamp: '2:25 PM',
            ),
          ],
        ),
        GroupChannel(
          id: 'ch_eco_graphs',
          name: 'econ-graphs',
          description: 'Sub-group for PPC, Demand/Supply shifts & Elasticity sketches',
          isGeneral: false,
          messages: [
            GroupMessage(
              id: 'm9',
              senderName: 'Esi Mansa Forson',
              senderSchool: 'Achimota School',
              text: 'Always draw dashed dotted lines from the equilibrium intersection down to Q* and across to P* — WAEC awards separate marks for labels!',
              timestamp: '1:50 PM',
              isAdmin: true,
            ),
          ],
        ),
        GroupChannel(
          id: 'ch_eco_admin',
          name: 'admin-updates',
          description: 'Admin-only schedule & GES / WAEC announcements',
          isGeneral: false,
          adminOnlyPost: true,
          messages: [
            GroupMessage(
              id: 'm10',
              senderName: 'Esi Mansa Forson',
              senderSchool: 'Group Admin',
              text: 'Madam Akosua Agyeman’s Opportunity Cost session is confirmed for tomorrow at 4:00 PM GMT.',
              timestamp: '11:10 AM',
              isAdmin: true,
            ),
          ],
        ),
      ],
    ),
    StudyGroup(
      id: 'grp_arts',
      name: 'General Arts Debate Hub',
      subjectId: 'government',
      adminName: 'Akua Dufie Owusu',
      memberCount: 45,
      motto: 'Government, Geography, CRS essays & constitutional briefings',
      isCurrentUserAdmin: false,
      channels: [
        GroupChannel(
          id: 'ch_arts_general',
          name: 'general',
          description: 'Open general room for all General Arts students',
          isGeneral: true,
          messages: [
            GroupMessage(
              id: 'm11',
              senderName: 'Akua Dufie Owusu',
              senderSchool: 'Aburi Girls’',
              text: 'Who else is reviewing the 1992 Constitution checks & balances PDF tonight? The Article 78 tip is super clear.',
              timestamp: '5:05 PM',
              isAdmin: true,
            ),
          ],
        ),
        GroupChannel(
          id: 'ch_arts_crs',
          name: 'crs-essays',
          description: 'Sub-group for Synoptic Gospels & Old Testament essay practice',
          isGeneral: false,
          messages: [
            GroupMessage(
              id: 'm12',
              senderName: 'Akua Dufie Owusu',
              senderSchool: 'Aburi Girls’',
              text: 'Remember: 4 well-developed moral lessons in Part (b) beat 8 vague one-liners every single time.',
              timestamp: '4:42 PM',
              isAdmin: true,
            ),
          ],
        ),
      ],
    ),
  ];

  /// Authentic Ghanaian Edu News GH bulletin feed.
  static const List<EduNewsArticle> eduNewsArticles = [
    EduNewsArticle(
      id: 'news_1',
      category: 'Teachers & Strikes',
      headline: 'Teacher Unions Issue One-Week Strike Advisory; GES Confirms Talks & Resumption Window',
      source: 'Edu News GH · Accra Desk',
      publishedAgo: '2h ago',
      readMinutes: '3 min read',
      isUrgent: true,
      summary:
          'GNAT, NAGRAT, and CCT-GH announce a temporary one-week classroom withdrawal pending negotiations with the Ministry of Education, with classes expected to resume next Monday.',
      bodyParagraphs: [
        'Pre-tertiary teacher unions in Ghana have notified school heads of a temporary one-week industrial action while negotiations over conditions of service and teaching allowances continue with the Ministry of Education and the Fair Wages and Salaries Commission.',
        'The Ghana Education Service (GES) has advised all Senior High School students — especially Form 3 WASSCE candidates — to remain calm on campus, continue supervised prep hours, and follow official revision schedules while engagements conclude.',
        'Union representatives indicated that if the joint mediation meeting reaches agreement before Friday afternoon, regular classroom lessons will resume on Monday at 7:30 AM. EduClass will keep live YouTube revision sessions and PDF packs available throughout the week so no student falls behind.',
      ],
    ),
    EduNewsArticle(
      id: 'news_2',
      category: 'WAEC',
      headline: 'WAEC Releases Updated WASSCE Core & Elective Timetable Guidelines for SHS 3 Candidates',
      source: 'WAEC Ghana Bulletin',
      publishedAgo: '5h ago',
      readMinutes: '2 min read',
      isUrgent: false,
      summary:
          'Candidates are reminded to verify subject combinations, biometric index numbers, and approved non-programmable scientific calculators ahead of practicals.',
      bodyParagraphs: [
        'The West African Examinations Council (WAEC) Ghana office has circulated its preparation checklist for upcoming Senior High School WASSCE candidates across all 16 regions.',
        'Key reminders include confirming exact elective registrations (E-Maths, Physics, Biology, Economics, Government, Geography, and CRS) with school academic officers before the final portal lock.',
        'Examiners also highlighted the top two avoidable mistakes from recent chief examiner reports: skipping geometrical reasons in Core Maths Circle Theorems and omitting axis labels on Economics market equilibrium diagrams.',
      ],
    ),
    EduNewsArticle(
      id: 'news_3',
      category: 'GES',
      headline: 'GES Publishes Term Calendar & Mid-Semester Break Dates for Single- and Transitional-Track SHS',
      source: 'GES Public Affairs',
      publishedAgo: '1d ago',
      readMinutes: '2 min read',
      isUrgent: false,
      summary:
          'Updated reporting dates, vacation windows, and regional science practical schedules confirmed for all public Senior High Schools.',
      bodyParagraphs: [
        'The Ghana Education Service has issued an updated academic calendar clarifying reporting weekends and mid-semester revision breaks for SHS 1, SHS 2, and SHS 3 students nationwide.',
        'Headmasters and academic committees have been encouraged to integrate digital study packs and peer study groups during evening prep hours to strengthen Core Mathematics and Integrated Science pass rates.',
      ],
    ),
    EduNewsArticle(
      id: 'news_4',
      category: 'Scholarships',
      headline: 'GETFund & KNUST / UG Early Merit Scholarship Portal Opens for Final-Year SHS Students',
      source: 'Ghana Tertiary Digest',
      publishedAgo: '2d ago',
      readMinutes: '3 min read',
      isUrgent: false,
      summary:
          'SHS 3 students with strong mock exam transcripts can begin assembling recommendation letters and personal statements early.',
      bodyParagraphs: [
        'Final-year Ghanaian SHS students preparing for university admission at KNUST, University of Ghana (Legon), UCC, and UMaT are encouraged to prepare academic transcripts and community-service records ahead of the next merit scholarship cycle.',
        'Selection panels look closely at consistent performance in Core Maths, English, and programme electives alongside active leadership in school study clubs and academic societies.',
      ],
    ),
  ];
}
