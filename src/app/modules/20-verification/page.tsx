import { ModuleHeader } from "@/components/ui/module-header";
import { CBFDemo } from "@/components/research/cbf-demo";
import { Math as M, MathBlock } from "@/components/ui/math";

export default function Module20() {
  return (
    <>
      <ModuleHeader slug="20-verification" />
      <div className="px-8 py-8 max-w-5xl space-y-12">
        <section className="prose-ik max-w-none">
          <h2>Verification & Validation — formalne gwarancje bezpieczeństwa</h2>
          <p>
            Stabilność (Lyapunov) mówi <em>czy stan zbiega do zera</em>.
            W aplikacjach safety-critical (autonomiczne pojazdy, medycyna,
            roboty współpracujące) potrzebujemy mocniejszej gwarancji:
            <em> czy stan nigdy nie wejdzie w obszar niedopuszczalny</em>.
            To jest <strong>safety verification</strong>.
          </p>
        </section>

        <section className="prose-ik max-w-none">
          <h3>Control Barrier Functions (CBF)</h3>
          <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
            <strong>Analogia.</strong> Wyobraź sobie ogrodzenie wokół
            obszaru niedopuszczalnego (np. przepaść). Nominalny kontroler
            może chcieć tam wejść (gradient celu prowadzi przez przepaść).
            CBF to <em>minimalna modyfikacja</em> sterowania, która
            gwarantuje, że ogrodzenie zostanie nieprzekroczone — bez
            zmiany nominalnego zachowania gdziekolwiek indziej.
          </div>

          <p>
            <strong>Idea</strong> (Ames, Coogan, Egerstedt 2017): zdefiniuj
            funkcję barriera <M tex="h(x)" /> taką że bezpieczny obszar
            to <M tex="\{x : h(x) \ge 0\}" />. Wtedy gwarantujemy
            niezmienność obszaru przez warunek:
          </p>
          <MathBlock tex="\dot h(x) + \alpha\,h(x) \ge 0, \quad \alpha > 0" />
          <p>
            Co prowadzi do liniowego warunku na <M tex="u" />:
          </p>
          <MathBlock tex="\nabla h(x)^T (f(x) + g(x) u) + \alpha h(x) \ge 0" />
          <p>
            <strong>Minimum-modification</strong> sterowanie: rozwiąż QP:
          </p>
          <MathBlock tex="u^* = \arg\min_u \|u - u_{nom}\|^2 \;\text{s.t. CBF constraint}" />
          <p>
            Gdy <M tex="u_{nom}" /> jest bezpieczne, CBF nic nie robi
            (u* = u_nom). Gdy <M tex="u_{nom}" /> łamie barrier, CBF
            modyfikuje minimalnie żeby barriera zostać zachowana.
          </p>
        </section>

        <CBFDemo />

        <section className="prose-ik max-w-none">
          <h3>Reachability analysis</h3>
          <p>
            Dla danego zbioru stanów początkowych <M tex="X_0" /> i
            ograniczonej polityki, <em>reachable set</em>{" "}
            <M tex="\mathcal R" /> = wszystkie stany osiągalne. Verification:
            sprawdź, czy <M tex="\mathcal R \cap X_{unsafe} = \emptyset" />.
          </p>
          <p>
            Algorytmy:
          </p>
          <ul>
            <li>
              <strong>Hamilton-Jacobi reachability</strong> (Mitchell,
              Bayen, Tomlin 2005) — PDE na funkcji wartości najgorszego
              przypadku. Skalowalne do ~5 wymiarów.
            </li>
            <li>
              <strong>Zonotopes, polytopy</strong> (Althoff, Krogh 2014) —
              reprezentacja reachable set jako wielokąty/zbiory wypukłe.
              Skalowalność do 10+ wymiarów ale tylko dla układów liniowych
              i sektorowych nieliniowości.
            </li>
            <li>
              <strong>Numerical sampling</strong> — Monte Carlo dla wysoko
              wymiarowych. Brak formalnych gwarancji, ale praktyczne.
            </li>
          </ul>
        </section>

        <section className="prose-ik max-w-none">
          <h3>Sum-of-Squares (SOS) programming</h3>
          <p>
            Parrilo 2000 — technika konstrukcji funkcji Lapunova dla
            układów wielomianowych przez convex optimization. Funkcja{" "}
            <M tex="V(x)" /> jest sum-of-squares jeśli{" "}
            <M tex="V = \sum_i p_i(x)^2 \ge 0" />. Warunek{" "}
            <M tex="-\dot V \ge 0" /> dla układów wielomianowych można
            sprawdzić przez programming SDP.
          </p>
          <p>
            Pozwala <em>automatycznie</em> generować dowody stabilności
            dla układów wielomianowych — bez wyboru kandydata V „z głowy".
            Krytyczne dla weryfikacji złożonych nieliniowych regulatorów
            (np. sieci neuronowe).
          </p>
        </section>

        <section className="prose-ik max-w-none">
          <h3>Aktualne kierunki badawcze</h3>
          <ul>
            <li>
              <strong>Safe RL z CBF</strong> — RL eksploruje, CBF
              gwarantuje że eksploracja nie naruszy ograniczeń. Krytyczne
              dla autonomicznych systemów uczących się online.
            </li>
            <li>
              <strong>Neural network verification</strong> — algorytmy do
              dowodzenia własności sieci jako kontrolerów (Reluplex,
              Marabou).
            </li>
            <li>
              <strong>Hybrid verification</strong> — łączenie SMT solvers
              z reachability dla systemów hybrydowych.
            </li>
          </ul>
          <p className="text-[var(--muted)]">
            Lektura: Ames et al. „Control Barrier Functions: Theory and
            Applications" (ECC 2019) — przegląd; Tedrake „Underactuated
            Robotics" — Lyapunov methods w robotyce.
          </p>
        </section>
      </div>
    </>
  );
}
