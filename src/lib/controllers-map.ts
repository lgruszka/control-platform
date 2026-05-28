/**
 * Pojedyncze źródło prawdy dla mapy kontrolerów. Każdy wpis ląduje:
 *   - jako kropka na <ControllersMap />
 *   - jako klikalny węzeł prowadzący do modułu (`coverage: "course"`)
 *     albo do hasła w atlasie (`coverage: "stub"`)
 *
 * Dodanie nowego kontrolera = dopisanie wpisu poniżej. Promocja stubu
 * do pełnego modułu = zmiana `coverage` na "course" i podmiana `href`
 * z `/topics/<slug>` na `/modules/N-...`.
 */

export type Coverage = "course" | "stub";

/** Oś X mapy. */
export type AxisModel = "none" | "linear" | "nonlinear" | "learned";
/** Oś Y mapy. */
export type AxisForm = "continuous" | "switching" | "optimization";
/** Oś Z mapy (parametry kontrolera w czasie). */
export type AxisParam = "fixed" | "adaptive" | "online-learning";

export type Tag =
  | "liniowy"
  | "nieliniowy"
  | "robust"
  | "adaptive"
  | "predykcyjny"
  | "pasywny"
  | "observer-based"
  | "ciągły"
  | "przełączający";

export type Reference = {
  author: string;
  title: string;
  note?: string;
};

export type ControllerEntry = {
  slug: string;
  name: string;
  shortName: string;
  subtitle: string;
  coverage: Coverage;
  href: string;
  /**
   * Kategorialne wartości na trzech osiach + ciągłe `coords` (0..1) używane
   * do dokładnego pozycjonowania kropki na wykresie (rozsuwanie nakładających
   * się kategorii).
   */
  axes: {
    model: AxisModel;
    form: AxisForm;
    param: AxisParam;
    coords: { x: number; y: number; z: number };
  };
  tags: readonly Tag[];
  /** Krótki opis na stronę stubu (paragraf 1: czym jest). */
  summary?: string;
  /** Krótki opis na stronę stubu (paragraf 2: kiedy stosować). */
  whenToUse?: string;
  /** Lektury uzupełniające. */
  references?: readonly Reference[];
  /** Dla course: opcjonalna kotwica wewnątrz strony modułu. */
  moduleAnchor?: string;
  /** Pole semantyczne — moduł zaplanowany jako kolejny do rozbudowy. */
  flaggedAsNextModule?: boolean;
};

export const AXIS_LABELS = {
  model: {
    title: "informacja o plant",
    ticks: [
      { coord: 0.0, label: "brak", value: "none" as const },
      { coord: 0.33, label: "liniowy", value: "linear" as const },
      { coord: 0.66, label: "nieliniowy", value: "nonlinear" as const },
      { coord: 1.0, label: "uczony", value: "learned" as const },
    ],
  },
  form: {
    title: "forma sygnału sterowania",
    ticks: [
      { coord: 0.0, label: "formuła", value: "continuous" as const },
      { coord: 0.5, label: "przełączanie", value: "switching" as const },
      { coord: 1.0, label: "optymalizacja", value: "optimization" as const },
    ],
  },
  param: {
    title: "parametry w czasie",
    ticks: [
      { coord: 0.0, label: "stałe", value: "fixed" as const },
      { coord: 0.5, label: "adaptacyjne", value: "adaptive" as const },
      { coord: 1.0, label: "online", value: "online-learning" as const },
    ],
  },
} as const;

// ─── KONTROLERY ───────────────────────────────────────────────────────────

export const CONTROLLERS: readonly ControllerEntry[] = [
  // ════ COURSE — ściśle z planu kursu ═══════════════════════════════════
  {
    slug: "pid",
    name: "Regulator PID",
    shortName: "PID",
    subtitle:
      "Klasyczny regulator z proporcjonalnym, całkującym i różniczkującym członem.",
    coverage: "course",
    href: "/modules/2-pid",
    axes: {
      model: "none",
      form: "continuous",
      param: "fixed",
      coords: { x: 0.03, y: 0.04, z: 0.0 },
    },
    tags: ["liniowy", "ciągły"],
  },
  {
    slug: "smc-classical",
    name: "SMC klasyczne",
    shortName: "SMC",
    subtitle:
      "Sterowanie ślizgowe z nieciągłym członem sgn(s) — robustne, ale chatteruje.",
    coverage: "course",
    href: "/modules/3-smc-classical",
    axes: {
      model: "nonlinear",
      form: "switching",
      param: "fixed",
      coords: { x: 0.7, y: 0.55, z: 0.0 },
    },
    tags: ["nieliniowy", "robust", "przełączający"],
  },
  {
    slug: "smc-smooth",
    name: "SMC z wygładzaniem",
    shortName: "SMC*",
    subtitle:
      "Boundary layer, super-twisting, terminal SMC — eliminacja chatteringu kosztem precyzji bądź złożoności.",
    coverage: "course",
    href: "/modules/4-smc-smooth",
    axes: {
      model: "nonlinear",
      form: "switching",
      param: "fixed",
      coords: { x: 0.78, y: 0.38, z: 0.0 },
    },
    tags: ["nieliniowy", "robust", "ciągły"],
  },
  {
    slug: "mpc-linear",
    name: "MPC liniowy",
    shortName: "MPC",
    subtitle:
      "Sterowanie predykcyjne z horyzontem N i ograniczeniami — QP per krok.",
    coverage: "course",
    href: "/modules/5-mpc",
    axes: {
      model: "linear",
      form: "optimization",
      param: "fixed",
      coords: { x: 0.4, y: 0.95, z: 0.0 },
    },
    tags: ["liniowy", "predykcyjny"],
  },
  {
    slug: "lqr",
    name: "LQR",
    shortName: "LQR",
    subtitle:
      "Liniowo-kwadratowy regulator — szczególny przypadek MPC z ∞ horyzontem.",
    coverage: "course",
    href: "/modules/5-mpc",
    moduleAnchor: "lqr",
    axes: {
      model: "linear",
      form: "continuous",
      param: "fixed",
      coords: { x: 0.30, y: 0.04, z: 0.0 },
    },
    tags: ["liniowy", "ciągły", "predykcyjny"],
  },
  {
    slug: "mrac",
    name: "MRAC",
    shortName: "MRAC",
    subtitle:
      "Model Reference Adaptive Control — uczy parametrów regulatora żeby gonić model odniesienia.",
    coverage: "course",
    href: "/modules/8-adaptive",
    moduleAnchor: "mrac",
    axes: {
      model: "linear",
      form: "continuous",
      param: "adaptive",
      coords: { x: 0.40, y: 0.04, z: 0.5 },
    },
    tags: ["liniowy", "adaptive", "ciągły"],
  },
  {
    slug: "gain-scheduling",
    name: "Gain scheduling",
    shortName: "GS",
    subtitle:
      "Tablica wzmocnień zależna od punktu pracy — adaptacja przez interpolację po obwiedni roboczej.",
    coverage: "course",
    href: "/modules/8-adaptive",
    moduleAnchor: "gain-scheduling",
    axes: {
      model: "linear",
      form: "continuous",
      param: "adaptive",
      coords: { x: 0.50, y: 0.04, z: 0.4 },
    },
    tags: ["liniowy", "adaptive", "ciągły"],
  },
  {
    slug: "rl-control",
    name: "RL-based",
    shortName: "RL",
    subtitle:
      "Reinforcement learning — uczy polityki sterowania bez modelu analitycznego, z trajektorii nagród.",
    coverage: "course",
    href: "/modules/8-adaptive",
    moduleAnchor: "rl",
    axes: {
      model: "learned",
      form: "continuous",
      param: "online-learning",
      coords: { x: 0.95, y: 0.05, z: 1.0 },
    },
    tags: ["adaptive", "ciągły"],
  },

  // ════ STUBS — atlas, /topics/<slug> ═══════════════════════════════════
  {
    slug: "lqg",
    name: "LQG",
    shortName: "LQG",
    subtitle:
      "LQR + filtr Kalmana — optymalna estymacja stanu plus optymalne sprzężenie zwrotne.",
    coverage: "stub",
    href: "/topics/lqg",
    axes: {
      model: "linear",
      form: "continuous",
      param: "fixed",
      coords: { x: 0.27, y: 0.20, z: 0.0 },
    },
    tags: ["liniowy", "ciągły", "observer-based"],
    summary:
      "Łączy LQR (optymalne sprzężenie wokół minimum kwadratowego kryterium) z filtrem Kalmana (optymalna w sensie kowariancji estymacja stanu z pomiarów szumowych). Pod założeniem szumu Gaussa daje regulator minimalizujący E[xᵀQx + uᵀRu], gdy mamy dostęp tylko do y = Cx + ν. Twierdzenie o separacji: optymalny estymator i optymalne sprzężenie projektuje się niezależnie, a złożenie pozostaje optymalne.",
    whenToUse:
      "Plant liniowy, znany, pomiary szumowe i tylko części stanu. Standard w lotnictwie (autopiloty), procesach przemysłowych i sterowaniu wokół punktu pracy. Kruszy się, gdy szum nie jest gaussowski lub gdy parametry plant się zmieniają — wtedy pchamy się ku H∞ albo MRAC.",
    references: [
      {
        author: "Kwakernaak & Sivan",
        title: "Linear Optimal Control Systems",
        note: "klasyczna referencja — rozdz. 5–6",
      },
      {
        author: "Anderson & Moore",
        title: "Optimal Control: Linear Quadratic Methods",
      },
      {
        author: "Åström & Murray",
        title: "Feedback Systems",
        note: "rozdz. 7 — wprowadzenie pedagogiczne, dostępne online",
      },
    ],
  },
  {
    slug: "h-infinity",
    name: "H∞",
    shortName: "H∞",
    subtitle:
      "Synteza minimalizująca normę H∞ funkcji od zaburzeń do wyjść — formalna gwarancja robustności.",
    coverage: "stub",
    href: "/topics/h-infinity",
    axes: {
      model: "linear",
      form: "continuous",
      param: "fixed",
      coords: { x: 0.40, y: 0.20, z: 0.0 },
    },
    tags: ["liniowy", "robust", "ciągły"],
    summary:
      "Projektowanie regulatora minimalizującego H∞-normę przekształcenia od zaburzeń w do wyjść z — gwarantuje robustność na worst-case zaburzenia w klasie sygnałów ‖w‖₂ ≤ 1. Rozwiązuje się przez parę równań Riccatiego (algorytm DGKF) lub liniowe nierówności macierzowe (LMI). Mixed-sensitivity formuluje wagi częstotliwościowe, by przykroić odpowiedź dla każdego kanału.",
    whenToUse:
      "Gdy znana jest struktura niepewności modelu (parametryczna lub niemodelowane dynamiki) i potrzebna formalna gwarancja marginesu robustności — lotnictwo, energetyka, sterowanie elektrowniami. Wymaga zaprojektowania wag częstotliwościowych dla każdego kanału, co jest sztuką i często etapem najtrudniejszym.",
    references: [
      {
        author: "Skogestad & Postlethwaite",
        title: "Multivariable Feedback Control: Analysis and Design",
        note: "rozdz. 9 — najbardziej praktyczne ujęcie",
      },
      {
        author: "Zhou, Doyle & Glover",
        title: "Robust and Optimal Control",
        note: "kanon teoretyczny",
      },
      {
        author: "Doyle, Glover, Khargonekar & Francis",
        title: "State-space solutions to standard H₂ and H∞ control problems",
        note: "IEEE TAC 1989 — algorytm DGKF",
      },
    ],
  },
  {
    slug: "pole-placement",
    name: "Pole placement",
    shortName: "PP",
    subtitle:
      "Synteza sprzężenia stanowego u = -Kx tak, by bieguny układu zamkniętego trafiły w zadane miejsca.",
    coverage: "stub",
    href: "/topics/pole-placement",
    axes: {
      model: "linear",
      form: "continuous",
      param: "fixed",
      coords: { x: 0.20, y: 0.04, z: 0.0 },
    },
    tags: ["liniowy", "ciągły"],
    summary:
      "Dla sterowalnej pary (A, B) projektujemy K tak, by wartości własne A − BK znalazły się w zadanych miejscach. Algorytmy: Ackermann (SISO), Bass-Gura (postać kanoniczna sterowalna), MIMO przez sparowanie z wektorami własnymi. Daje pełną kontrolę nad dynamiką układu zamkniętego — szybkością i tłumieniem każdej mody.",
    whenToUse:
      "Punkt wyjścia prawie każdej syntezy liniowej; budulec dla LQR i LQG. Najprostsza metoda manualna, gdy chce się intuicyjnie umieścić bieguny (np. wymóg dominującej pary z zadanym ζ i ωₙ). Słabość — ignoruje koszt sterowania i wartości pośrednie K, co LQR optymalizuje wprost.",
    references: [
      {
        author: "Friedland, B.",
        title: "Control System Design: An Introduction to State-Space Methods",
        note: "rozdz. 6",
      },
      {
        author: "Ogata, K.",
        title: "Modern Control Engineering",
        note: "rozdz. 11",
      },
    ],
  },
  {
    slug: "backstepping",
    name: "Backstepping",
    shortName: "BS",
    subtitle:
      "Rekurencyjna synteza nieliniowa dla układów w postaci ścisłego sprzężenia.",
    coverage: "stub",
    href: "/topics/backstepping",
    axes: {
      model: "nonlinear",
      form: "continuous",
      param: "fixed",
      coords: { x: 0.62, y: 0.20, z: 0.0 },
    },
    tags: ["nieliniowy", "ciągły"],
    summary:
      "Dla układów rzędu n w postaci strict-feedback (każda warstwa dynamiki zależy tylko od stanów niższych) konstruuje się kontroler w n krokach: w każdej warstwie definiujemy wirtualne sterowanie i pochodną Lapunowa, aż dochodzimy do rzeczywistego u. Każdy krok zwiększa kandydata Lapunowa o człon kwadratowy w nowym błędzie i wymusza ujemność jego pochodnej.",
    whenToUse:
      "Układy silnie nieliniowe z hierarchiczną strukturą — śmigłowce, dynamika pojazdów, układy elektromechaniczne — gdzie linearyzacja zwrotna nie ma zastosowania (brak płaskiego wyjścia) lub daje nieakceptowalnie duże sterowanie. Standardowa technika nieliniowej syntezy z lat 90.",
    references: [
      {
        author: "Krstić, Kanellakopoulos & Kokotović",
        title: "Nonlinear and Adaptive Control Design",
        note: "kanoniczna referencja",
      },
      {
        author: "Khalil, H.",
        title: "Nonlinear Systems",
        note: "rozdz. 14 (3rd ed.)",
      },
    ],
  },
  {
    slug: "feedback-linearization",
    name: "Feedback linearization",
    shortName: "FBL",
    subtitle:
      "Dokładna kompensacja nieliniowości przez przekształcenie zmiennych i nieliniowe sprzężenie.",
    coverage: "stub",
    href: "/topics/feedback-linearization",
    axes: {
      model: "nonlinear",
      form: "continuous",
      param: "fixed",
      coords: { x: 0.62, y: 0.04, z: 0.0 },
    },
    tags: ["nieliniowy", "ciągły"],
    summary:
      "Dla układu afinowego ẋ = f(x) + g(x)u istnieje przekształcenie z = T(x) i sprzężenie u = α(x) + β(x)v, po którym układ w nowych współrzędnych staje się liniowy względem v. Wymaga nieosobliwości macierzy odsprzężenia i pełnego stopnia względnego — geometrycznie warunek inwolutywności rozkładu sterowalności (twierdzenie Frobeniusa).",
    whenToUse:
      "Robotyka manipulatorów (computed torque control), sterowanie silnikami elektrycznymi, dynamika pojazdów — gdy model jest dokładny i mamy pełen pomiar stanu. Wrażliwość na błędy modelu jest jego achillesową piętą: każde uproszczenie zostaje w pętli i nie jest tłumione. Dlatego często łączy się z SMC (robust feedback linearization).",
    references: [
      {
        author: "Slotine & Li",
        title: "Applied Nonlinear Control",
        note: "rozdz. 6 — najbardziej dydaktyczne",
      },
      {
        author: "Khalil, H.",
        title: "Nonlinear Systems",
        note: "rozdz. 13 (3rd ed.)",
      },
      {
        author: "Isidori, A.",
        title: "Nonlinear Control Systems",
        note: "kanon teoretyczny — geometria różniczkowa",
      },
    ],
  },
  {
    slug: "flatness-based",
    name: "Flatness-based control",
    shortName: "Flat",
    subtitle:
      "Wykorzystanie płaskości różniczkowej — planowanie trajektorii w przestrzeni wyjścia płaskiego.",
    coverage: "stub",
    href: "/topics/flatness-based",
    axes: {
      model: "nonlinear",
      form: "continuous",
      param: "fixed",
      coords: { x: 0.72, y: 0.04, z: 0.0 },
    },
    tags: ["nieliniowy", "ciągły"],
    summary:
      "Układ jest płaski (differentially flat), gdy istnieje wyjście y_f(x, u, u̇, …) takie, że stan i sterowanie wyrażają się przez y_f i jego skończenie wiele pochodnych. Wtedy trajektorię w przestrzeni y_f można planować jako wielomian/spline, a sterowanie wynika algebraicznie — bez optymalizacji online. To uogólnienie linearyzacji zwrotnej na układy nieafinowe.",
    whenToUse:
      "Sterowanie predykcyjne trajektorii w czasie skończonym dla układów płaskich: drony quadrotor (płaskie wyjście — pozycja CoM + yaw), układy chemiczne, suwnice, systemy lotnicze. Daje konstruktywne plannery bez QP per krok — ogromna zaleta w aplikacjach embedded.",
    references: [
      {
        author: "Fliess, Lévine, Martin & Rouchon",
        title: "Flatness and defect of nonlinear systems",
        note: "International Journal of Control 1995 — pionierska praca",
      },
      {
        author: "Sira-Ramírez & Agrawal",
        title: "Differentially Flat Systems",
      },
    ],
  },
  {
    slug: "passivity-based",
    name: "Passivity-based control",
    shortName: "PBC",
    subtitle:
      "Synteza kształtująca energię układu zamkniętego — globalna stabilność z fizycznej intuicji.",
    coverage: "stub",
    href: "/topics/passivity-based",
    axes: {
      model: "nonlinear",
      form: "continuous",
      param: "fixed",
      coords: { x: 0.82, y: 0.04, z: 0.0 },
    },
    tags: ["nieliniowy", "pasywny", "ciągły"],
    summary:
      "Dla układów pasywnych pochodna funkcji magazynowej (najczęściej energii) jest niedodatnia. PBC projektuje sterowanie kształtujące funkcję magazynową układu zamkniętego (energy shaping) i wstrzykujące dodatkowe tłumienie (damping injection). Sformułowanie port-Hamiltonowskie ujmuje to elegancko: ẋ = (J(x) − R(x))∂H/∂x + g(x)u, sterowanie modyfikuje J, R i H docelowe.",
    whenToUse:
      "Robotyka (kooperacyjna i z elastycznymi ogniwami), mikrosieci elektryczne, układy mechaniczne z ograniczonym dostępem energii. Daje globalną stabilność z prostą interpretacją fizyczną — ważne, gdy mamy do czynienia z systemami niedoaktuowanymi (underactuated) jak rolle lub ramiona z elastycznym ogniwem.",
    references: [
      {
        author: "Ortega, Loría, Nicklasson & Sira-Ramírez",
        title: "Passivity-Based Control of Euler-Lagrange Systems",
      },
      {
        author: "van der Schaft, A.",
        title: "L₂-Gain and Passivity Techniques in Nonlinear Control",
      },
    ],
  },
  {
    slug: "impedance-control",
    name: "Impedance & admittance control",
    shortName: "Imp",
    subtitle:
      "Regulacja zależności pozycja↔siła — kontroler nadaje robotowi pożądaną dynamikę impedancji.",
    coverage: "stub",
    href: "/topics/impedance-control",
    axes: {
      model: "nonlinear",
      form: "continuous",
      param: "fixed",
      coords: { x: 0.55, y: 0.20, z: 0.0 },
    },
    tags: ["nieliniowy", "ciągły"],
    flaggedAsNextModule: true,
    summary:
      "Zamiast regulować pozycję lub siłę osobno, kontroler kształtuje zależność między nimi — nadaje robotowi pożądaną dynamikę impedancji M Δẍ + B Δẋ + K Δx = F_ext. W trybie impedancyjnym mierzymy pozycję i generujemy siłę; w trybie admittance — odwrotnie. Wybór trybu zależy od sztywności środowiska i dostępnego sensora.",
    whenToUse:
      "Każda interakcja robota z otoczeniem nieznanym lub z człowiekiem: rehabilitacja, montaż przemysłowy, chirurgia robotowa, kobotyka. Standard w cobotach (UR, Franka Emika, Doosan). Klucz do bezpiecznego współdzielenia przestrzeni roboczej.",
    references: [
      {
        author: "Hogan, N.",
        title:
          "Impedance Control: An Approach to Manipulation (Parts I–III)",
        note: "ASME JDSMC 1985 — klasyk trzy-częściowy",
      },
      {
        author: "Siciliano, Sciavicco, Villani & Oriolo",
        title: "Robotics: Modelling, Planning and Control",
        note: "rozdz. 9",
      },
      {
        author: "Albu-Schäffer et al.",
        title:
          "Soft robotics: From torque feedback-controlled lightweight robots to intrinsically compliant systems",
        note: "Robotics & Automation Magazine 2008",
      },
    ],
  },
  {
    slug: "ilc",
    name: "Iterative Learning Control",
    shortName: "ILC",
    subtitle:
      "Dla zadań powtarzalnych — kontroler poprawia sygnał z próby na próbę z błędu poprzedniej iteracji.",
    coverage: "stub",
    href: "/topics/ilc",
    axes: {
      model: "none",
      form: "continuous",
      param: "online-learning",
      coords: { x: 0.10, y: 0.04, z: 1.0 },
    },
    tags: ["ciągły", "adaptive"],
    summary:
      "Dla zadań powtarzalnych (każda próba k podąża tą samą trajektorią pożądaną) ILC aktualizuje sygnał sterowania międzypróbnie: u_{k+1}(t) = u_k(t) + L · e_k(t). Operator uczący L może być prostym wzmocnieniem skalarnym, filtrem PD lub modelem odwrotnym plant. Konwergencja monotoniczna w domenie częstotliwości pod warunkiem ‖I − L · G‖ < 1.",
    whenToUse:
      "Roboty przemysłowe wykonujące powtarzalne zadania (spawanie, lakierowanie, pakowanie), litografia, drukarki 3D i 2D. Dobrze działa, gdy zaburzenia są periodyczne lub trajektoria pożądana jest znana z góry — wtedy ILC redukuje błąd o rzędy wielkości względem klasycznego sprzężenia.",
    references: [
      {
        author: "Bristow, Tharayil & Alleyne",
        title: "A Survey of Iterative Learning Control",
        note: "IEEE Control Systems Magazine 2006",
      },
      {
        author: "Ahn, Chen & Moore",
        title:
          "Iterative Learning Control: Robustness and Monotonic Convergence for Interval Systems",
      },
    ],
  },
  {
    slug: "esc",
    name: "Extremum-seeking control",
    shortName: "ESC",
    subtitle:
      "Dryf w stronę ekstremum nieznanej funkcji wydajności — sondowanie sinusoidą + estymata gradientu.",
    coverage: "stub",
    href: "/topics/esc",
    axes: {
      model: "none",
      form: "continuous",
      param: "adaptive",
      coords: { x: 0.06, y: 0.13, z: 0.55 },
    },
    tags: ["adaptive", "ciągły"],
    summary:
      "Gdy nie mamy modelu ani analitycznej funkcji kosztu, ale mierzymy metrykę wydajności (moc, sprawność), ESC napędza system do ekstremum przez nakładkę sinusoidalną a sin(ωt) na sterowanie i demodulację odpowiedzi. Filtracja górnoprzepustowa wydobywa pochodną metryki względem fazy a — to estymata gradientu, którą integrujemy.",
    whenToUse:
      "Maximum power point tracking (PV, wind), sterowanie spalaniem silnikowym (dostrajanie zapłonu dla minimalnego BSFC), optymalizacja parametrów online bez znajomości plant. Działa, gdy ekstremum jest gładkie i izolowane, a separacja skal czasowych (probing >> dynamika plant >> integracja) jest spełniona.",
    references: [
      {
        author: "Krstić & Wang",
        title:
          "Stability of Extremum Seeking Feedback for General Nonlinear Dynamic Systems",
        note: "Automatica 2000 — pierwszy formalny dowód stabilności",
      },
      {
        author: "Ariyur & Krstić",
        title: "Real-Time Optimization by Extremum-Seeking Control",
      },
    ],
  },
] as const;

// ─── HELPERS ───────────────────────────────────────────────────────────────

export const COURSE_CONTROLLERS = CONTROLLERS.filter(
  (c) => c.coverage === "course",
);

export const STUB_CONTROLLERS = CONTROLLERS.filter(
  (c) => c.coverage === "stub",
);

export function findController(slug: string): ControllerEntry | undefined {
  return CONTROLLERS.find((c) => c.slug === slug);
}

export const ALL_TAGS: readonly Tag[] = [
  "liniowy",
  "nieliniowy",
  "robust",
  "adaptive",
  "predykcyjny",
  "pasywny",
  "observer-based",
  "ciągły",
  "przełączający",
] as const;
