import Link from "next/link";

export const metadata = {
  title: "Powiązane projekty — Control Platform",
  description:
    "Hub odsyłaczy do innych platform dydaktycznych: kinematyka manipulatorów (ik-platform) i planowanie trajektorii.",
};

const PROJECTS = [
  {
    slug: "ik-platform",
    title: "ik-platform — Kinematyka manipulatorów",
    subtitle: "Inverse kinematics: od metody analitycznej po neuronowe",
    description:
      "Forward + inverse kinematics manipulatorów. Puma560 krok po kroku (warunek Piepera, środek nadgarstka, q₁…q₆), metody Jakobianowe (Transpose, Pseudoinverse, DLS, SDLS), optymalizacja (Nelder-Mead, SQP, CMA-ES), sieci neuronowe (MLP, MDN, IKFlow). Benchmark wszystkich na wspólnym zbiorze.",
    topics: [
      "kinematyka prosta i odwrotna",
      "DH parameters (klasyczne i modyfikowane)",
      "Jacobian: transpose, pseudoinverse, DLS",
      "metody optymalizacyjne dla IK",
      "neural inverse kinematics (multimodalność)",
      "singularności i manipulability ellipsoid",
      "8 rozwiązań analityczne (shoulder/elbow/wrist)",
    ],
    relatedHere: [
      { href: "/modules/1-plant-models", label: "modele plantów (M1)" },
      { href: "/foundations#linearyzacja", label: "linearyzacja (foundations §6)" },
    ],
  },
  {
    slug: "trajectory-planning-platform",
    title: "trajectory-planning-platform — Planowanie trajektorii",
    subtitle: "Generowanie ruchu od polynomial po RRT",
    description:
      "Generowanie referencyjnych trajektorii dla regulatorów. Polynomial i spline trajectories, minimum jerk, profile S-curve, planowanie z ograniczeniami prędkości/przyspieszenia, A* dla grid worlds, RRT dla wysoko-wymiarowych przestrzeni konfiguracji, model predictive trajectory planning.",
    topics: [
      "polynomial i spline interpolation",
      "minimum jerk trajectories",
      "trapezoidal i S-curve velocity profiles",
      "A* w siatkach 2D/3D",
      "RRT, RRT* dla konfiguracji robota",
      "trajectory optimization z constraints",
      "model predictive trajectory planning",
    ],
    relatedHere: [
      { href: "/modules/5-mpc", label: "MPC (M5)" },
      { href: "/modules/8-adaptive#rl", label: "RL-based control (M8 §3)" },
    ],
  },
];

export default function External() {
  return (
    <main className="flex-1 max-w-5xl mx-auto w-full px-6 py-12">
      <Link
        href="/"
        className="text-sm font-mono uppercase tracking-wider text-[var(--muted)] hover:text-[var(--foreground)] mb-4 inline-block"
      >
        ← Control Platform
      </Link>

      <header className="mb-10">
        <div className="font-mono text-xs uppercase tracking-[0.15em] text-[var(--muted)] mb-2">
          Powiązane projekty dydaktyczne
        </div>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
          Domeny aplikacyjne — osobne platformy
        </h1>
        <p className="mt-3 text-[var(--muted)] text-lg max-w-3xl leading-relaxed">
          Sterowanie automatyczne dotyka wielu domen. Niektóre — robotyka
          manipulatorów, planowanie trajektorii — zostały rozwinięte w
          osobnych projektach z własnymi interaktywnymi materiałami. Ta
          strona to <em>hub odsyłaczy</em>.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6">
        {PROJECTS.map((p) => (
          <article
            key={p.slug}
            className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-6"
          >
            <div className="font-mono text-xs uppercase tracking-[0.15em] text-[var(--accent)] mb-2">
              {p.slug}
            </div>
            <h2 className="text-2xl font-semibold tracking-tight mb-1">
              {p.title}
            </h2>
            <p className="text-[var(--muted)] mb-3">{p.subtitle}</p>
            <p className="text-sm leading-relaxed mb-4">{p.description}</p>

            <div className="mb-4">
              <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-2">
                tematy
              </div>
              <div className="flex flex-wrap gap-1.5">
                {p.topics.map((t) => (
                  <span
                    key={t}
                    className="text-xs px-2 py-0.5 rounded-full bg-[var(--code-bg)] font-mono text-[var(--muted)]"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--muted)] mb-2">
                powiązane treści w tej platformie
              </div>
              <div className="flex flex-wrap gap-2">
                {p.relatedHere.map((r) => (
                  <Link
                    key={r.href}
                    href={r.href}
                    className="text-xs px-2.5 py-1 rounded bg-[var(--accent-muted)] text-[var(--accent)] font-mono hover:bg-[var(--accent)] hover:text-white transition-colors"
                  >
                    {r.label} →
                  </Link>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>

      <section className="mt-10 rounded-lg border border-dashed border-[var(--panel-border)] bg-[var(--code-bg)] px-5 py-4 text-sm leading-relaxed">
        <h3 className="font-semibold mb-2">Inne domeny — poza zakresem</h3>
        <p className="text-[var(--muted)] mb-2">
          Z świadomością pomijam tu pełne moduły dla:
        </p>
        <ul className="ml-5 list-disc space-y-1 text-[var(--muted)]">
          <li>
            <strong>Power electronics</strong> — PWM, FOC silników synchronicznych,
            modulacja wektorowa, MPPT fotowoltaiki. Standardowa referencja:
            Mohan, Undeland, Robbins „Power Electronics".
          </li>
          <li>
            <strong>Vehicle dynamics</strong> — bicycle model, slip angle,
            ABS/ESP, adaptive cruise. Rajamani „Vehicle Dynamics and Control".
          </li>
          <li>
            <strong>Biomedyczne</strong> — drug delivery, prosthetics,
            artificial pancreas. Bequette „Process Dynamics: Modeling,
            Analysis, Simulation".
          </li>
          <li>
            <strong>Procesowe</strong> — destylacja, reaktory chemiczne, MIMO
            decoupling w PI. Seborg et al. „Process Dynamics and Control".
          </li>
        </ul>
      </section>
    </main>
  );
}
