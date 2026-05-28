export type ModuleMeta = {
  slug: string;
  index: number;
  title: string;
  subtitle: string;
  category:
    | "wprowadzenie"
    | "modele"
    | "częstotliwościowa"
    | "klasyczne"
    | "ślizgowe"
    | "predykcyjne"
    | "estymacja"
    | "identyfikacja"
    | "optymalne"
    | "analiza"
    | "praktyka"
    | "bonus"
    | "badawcze";
  href: string;
  status: "gotowy" | "w trakcie" | "planowany";
};

export const MODULES: readonly ModuleMeta[] = [
  {
    slug: "0-intro",
    index: 0,
    title: "Wprowadzenie do sterowania",
    subtitle:
      "Sprzężenie zwrotne, klasyfikacja kontrolerów (klasyczne / nieliniowe / predykcyjne), wskaźniki jakości i mapa kursu.",
    category: "wprowadzenie",
    href: "/modules/0-intro",
    status: "gotowy",
  },
  {
    slug: "1-plant-models",
    index: 1,
    title: "Modele plantów",
    subtitle:
      "Mass-spring-damper, cart-pole, silnik DC — równania ruchu, linearyzacja, transmitancja, otwarta pętla.",
    category: "modele",
    href: "/modules/1-plant-models",
    status: "gotowy",
  },
  {
    slug: "2-pid",
    index: 2,
    title: "Regulator PID",
    subtitle:
      "Człony P/I/D w izolacji i razem, tuning Z-N, anti-windup, derivative kick, feed-forward.",
    category: "klasyczne",
    href: "/modules/2-pid",
    status: "gotowy",
  },
  {
    slug: "3-smc-classical",
    index: 3,
    title: "SMC klasyczne",
    subtitle:
      "Powierzchnia ślizgowa, warunek osiągania, dowód Lapunowa, chattering jako konsekwencja sgn.",
    category: "ślizgowe",
    href: "/modules/3-smc-classical",
    status: "gotowy",
  },
  {
    slug: "4-smc-smooth",
    index: 4,
    title: "SMC z wygładzaniem",
    subtitle:
      "Boundary layer (sat), super-twisting, terminal SMC — kompromis chattering ↔ precyzja, porównanie 4 wariantów.",
    category: "ślizgowe",
    href: "/modules/4-smc-smooth",
    status: "gotowy",
  },
  {
    slug: "5-mpc",
    index: 5,
    title: "MPC — sterowanie predykcyjne",
    subtitle:
      "Horyzont predykcji (rolling horizon), LQR jako MPC z ∞ horyzontem, linear MPC z ograniczeniami (QP per krok).",
    category: "predykcyjne",
    href: "/modules/5-mpc",
    status: "gotowy",
  },
  {
    slug: "6-benchmark",
    index: 6,
    title: "Benchmark kontrolerów",
    subtitle:
      "Wszystkie kontrolery na identycznym scenariuszu — settling time, overshoot, IAE, ITAE, energia sterowania.",
    category: "analiza",
    href: "/modules/6-benchmark",
    status: "gotowy",
  },
  {
    slug: "7-robustness",
    index: 7,
    title: "Robustność i niepewność",
    subtitle:
      "Mismatch modelu, szum pomiarowy, zaburzenia stanu i wejścia — porównanie odporności PID/SMC/MPC.",
    category: "analiza",
    href: "/modules/7-robustness",
    status: "gotowy",
  },
  {
    slug: "8-adaptive",
    index: 8,
    title: "Sterowanie adaptacyjne",
    subtitle:
      "Gain scheduling, MRAC, kontrolery uczone (RL) — krótki przegląd kierunków rozszerzenia.",
    category: "bonus",
    href: "/modules/8-adaptive",
    status: "gotowy",
  },
  {
    slug: "9-observers",
    index: 9,
    title: "Obserwatory stanu",
    subtitle:
      "Luenberger, Kalman, EKF/UKF, separation principle, observer + controller. Estymacja zmiennych nie-mierzonych.",
    category: "estymacja",
    href: "/modules/9-observers",
    status: "gotowy",
  },
  {
    slug: "10-frequency",
    index: 10,
    title: "Analiza częstotliwościowa",
    subtitle:
      "Laplace, transmitancja, pole-zero map z drag&drop, Bode, Nyquist, marginesy GM/PM, loop shaping.",
    category: "częstotliwościowa",
    href: "/modules/10-frequency",
    status: "gotowy",
  },
  {
    slug: "11-discrete",
    index: 11,
    title: "Systemy dyskretne",
    subtitle:
      "Aliasing, transformata Z, dyskretyzacja regulatorów (Euler/Tustin/ZOH), kwantyzacja, wybór T_s, specyfika embedded.",
    category: "częstotliwościowa",
    href: "/modules/11-discrete",
    status: "gotowy",
  },
  {
    slug: "12-identification",
    index: 12,
    title: "Identyfikacja parametryczna",
    subtitle:
      "Fitowanie modelu do pomiarów, ARX/ARMAX, RLS online, persistent excitation, closed-loop ID, praktyczny workflow.",
    category: "identyfikacja",
    href: "/modules/12-identification",
    status: "gotowy",
  },
  {
    slug: "13-optimal",
    index: 13,
    title: "Optymalne sterowanie",
    subtitle:
      "Rachunek wariacyjny, Bellman, dynamic programming, zasada maksimum Pontryagina, HJB, wyprowadzenie LQR, RL connection.",
    category: "optymalne",
    href: "/modules/13-optimal",
    status: "gotowy",
  },
  {
    slug: "14-delays",
    index: 14,
    title: "Systemy z opóźnieniem",
    subtitle:
      "Skąd opóźnienia, wpływ na stabilność, Padé, predyktor Smitha, IMC, strojenie PID dla FOPDT.",
    category: "analiza",
    href: "/modules/14-delays",
    status: "gotowy",
  },
  {
    slug: "15-mimo",
    index: 15,
    title: "MIMO",
    subtitle:
      "Sprzężenie wejść-wyjść, RGA, decoupling, SVD, condition number, decentralized control, distributed MPC.",
    category: "analiza",
    href: "/modules/15-mimo",
    status: "gotowy",
  },
  {
    slug: "16-hybrid",
    index: 16,
    title: "Systemy hybrydowe",
    subtitle:
      "Switched systems, common Lyapunov, dwell-time, multiple Lyapunov, event-triggered control, robot chodzący.",
    category: "analiza",
    href: "/modules/16-hybrid",
    status: "gotowy",
  },
  {
    slug: "17-labs",
    index: 17,
    title: "Zadania laboratoryjne",
    subtitle:
      "Interaktywne wyzwania studenckie z auto-gradingiem (PID, SMC, LQR, MPC, identyfikacja).",
    category: "praktyka",
    href: "/modules/17-labs",
    status: "gotowy",
  },
  {
    slug: "18-cheatsheet",
    index: 18,
    title: "Cheat sheet — synteza",
    subtitle:
      "Wszystkie wzory PID/SMC/MPC/LQR/observers w jednym miejscu, tablica decyzyjna, mapa modułów.",
    category: "praktyka",
    href: "/modules/18-cheatsheet",
    status: "gotowy",
  },
  {
    slug: "19-data-driven",
    index: 19,
    title: "Data-driven control",
    subtitle:
      "DMD, Koopman, SINDy, DeepC, Neural ODE — sterowanie bez modelu fizycznego, identyfikacja dynamiki z danych.",
    category: "badawcze",
    href: "/modules/19-data-driven",
    status: "gotowy",
  },
  {
    slug: "20-verification",
    index: 20,
    title: "Formalna weryfikacja",
    subtitle:
      "Control Barrier Functions (CBF), reachability analysis, SOS programming — bezpieczeństwo sterowania z dowodami.",
    category: "badawcze",
    href: "/modules/20-verification",
    status: "gotowy",
  },
  {
    slug: "21-distributed",
    index: 21,
    title: "Sterowanie rozproszone",
    subtitle:
      "Consensus, Laplacian grafu, formation control, ADMM, cyber-physical security — wieloagentowe systemy sterowania.",
    category: "badawcze",
    href: "/modules/21-distributed",
    status: "gotowy",
  },
] as const;
