import { ModuleHeader } from "@/components/ui/module-header";
import { Math as M, MathBlock } from "@/components/ui/math";

export default function Module18() {
  return (
    <>
      <ModuleHeader slug="18-cheatsheet" />
      <div className="px-8 py-8 max-w-5xl space-y-10">
        <section className="prose-ik max-w-none">
          <h2>Cheat sheet — wszystkie wzory w jednym miejscu</h2>
          <p>
            Końcowa ściąga: kluczowe formuły, tabele decyzyjne i mapy z
            modułów 0–17 zestawione razem. Nie zastępuje wyprowadzeń —
            daje materiał do szybkiej powtórki przed projektem albo
            egzaminem.
          </p>
        </section>

        {/* PID */}
        <section className="space-y-3">
          <h3 className="text-xl font-semibold">Regulator PID</h3>
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-4 space-y-2">
            <MathBlock tex="u(t) = K_p\,e(t) + K_i\!\int_0^t e(\tau)\,d\tau + K_d\,\dot e(t), \quad e = r - y" />
            <p className="text-sm text-[var(--muted)]">
              Człony: P — natychmiastowa odpowiedź, I — eliminacja błędu
              ustalonego, D — tłumienie oscylacji.
            </p>
            <div className="text-sm">
              <strong>Ziegler-Nichols (closed loop)</strong>: zmierz K_u i T_u.
              <MathBlock tex="K_p = 0.6\,K_u,\quad T_i = T_u/2,\quad T_d = T_u/8" />
            </div>
            <div className="text-sm">
              <strong>Anti-windup (clamping)</strong>: gdy u nasycone i e pcha w
              saturację, zatrzymaj integrację.
            </div>
            <div className="text-sm">
              <strong>D na pomiarze</strong> (anti-kick):{" "}
              <M tex="D = -K_d\,\dot y" /> zamiast <M tex="K_d\,\dot e" />.
            </div>
          </div>
        </section>

        {/* SMC */}
        <section className="space-y-3">
          <h3 className="text-xl font-semibold">SMC</h3>
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-4 space-y-2">
            <div className="text-sm font-semibold">Powierzchnia liniowa</div>
            <MathBlock tex="s = \dot e + \lambda\,e \quad (\lambda > 0)" />
            <div className="text-sm font-semibold pt-1">Sterowanie</div>
            <MathBlock tex="u = u_{eq} + \eta\,\mathrm{sgn}(s), \quad \eta > D" />
            <p className="text-sm text-[var(--muted)]">
              gdzie <M tex="u_{eq}" /> kompensuje nominalną dynamikę, η{" "}
              większe od ograniczenia zaburzenia D.
            </p>
            <div className="text-sm font-semibold pt-1">Reaching time</div>
            <MathBlock tex="t_{reach} \le \frac{m\,|s_0|}{\eta - D}" />
            <div className="text-sm font-semibold pt-1">Warianty</div>
            <ul className="ml-5 list-disc text-sm space-y-0.5">
              <li>
                <strong>Boundary layer</strong>:{" "}
                <M tex="\mathrm{sgn}(s) \to \mathrm{sat}(s/\Phi)" /> — eliminuje
                chattering kosztem błędu O(Φ)
              </li>
              <li>
                <strong>Super-twisting</strong>:{" "}
                <M tex="u = u_{eq} - k_1\sqrt{|s|}\mathrm{sgn}(s) + v, \;\dot v = -k_2\mathrm{sgn}(s)" />
              </li>
              <li>
                <strong>Terminal</strong>:{" "}
                <M tex="s = \dot e + \lambda\,|e|^\alpha\mathrm{sgn}(e)" /> dla{" "}
                <M tex="0 < \alpha < 1" /> — zbieżność w czasie skończonym
              </li>
              <li>
                <strong>Predefined-time</strong>: górne ograniczenie czasu
                zbieżności jako parametr projektowy T_c
              </li>
            </ul>
          </div>
        </section>

        {/* LQR/MPC */}
        <section className="space-y-3">
          <h3 className="text-xl font-semibold">LQR i MPC</h3>
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-4 space-y-2">
            <div className="text-sm font-semibold">LQR koszt i sterowanie</div>
            <MathBlock tex="J = \int_0^\infty (x^T Q x + u^T R u)\,dt, \quad u^* = -K x" />
            <MathBlock tex="K = R^{-1} B^T P, \quad A^T P + P A - P B R^{-1} B^T P + Q = 0 \;\text{(ARE)}" />
            <div className="text-sm font-semibold pt-1">MPC z ograniczeniami</div>
            <MathBlock tex="\min_{u_0..u_{N-1}} \sum_{k=0}^{N-1}(x_k^T Q x_k + R u_k^2) + x_N^T P_f x_N" />
            <p className="text-sm text-[var(--muted)]">
              s.t. <M tex="x_{k+1} = Ax_k + Bu_k" />,{" "}
              <M tex="|u_k| \le u_{max}" />, <M tex="x_k \in \mathcal X" />.
              Rozwiązanie: QP w każdej chwili, aplikuj tylko u_0
              (receding horizon).
            </p>
          </div>
        </section>

        {/* Observers */}
        <section className="space-y-3">
          <h3 className="text-xl font-semibold">Obserwatory</h3>
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-4 space-y-2">
            <div className="text-sm font-semibold">Luenberger</div>
            <MathBlock tex="\dot{\hat x} = A\hat x + Bu + L(y - C\hat x), \quad L: A-LC \text{ stabilne}" />
            <div className="text-sm font-semibold pt-1">Kalman (dyskretny)</div>
            <MathBlock tex="\textbf{predict:}\; \hat x \leftarrow A\hat x + Bu,\; P \leftarrow APA^T + Q" />
            <MathBlock tex="\textbf{update:}\; K = PC^T(CPC^T + R)^{-1},\; \hat x \leftarrow \hat x + K(y-C\hat x),\; P \leftarrow (I-KC)P" />
            <div className="text-sm font-semibold pt-1">SMO (Walcott-Żak)</div>
            <MathBlock tex="\dot{\hat x} = A\hat x + Bu + L(y - C\hat x) + B\,\nu, \; \nu = -\rho\,\mathrm{sgn}(y - C\hat x)" />
            <p className="text-sm text-[var(--muted)]">
              Bonus: <M tex="\nu_{eq}" /> rekonstruuje zaburzenie.
            </p>
          </div>
        </section>

        {/* Frequency domain */}
        <section className="space-y-3">
          <h3 className="text-xl font-semibold">Domena częstotliwości</h3>
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-4 space-y-2">
            <div className="text-sm font-semibold">Margines fazy i wzmocnienia</div>
            <MathBlock tex="PM = 180° + \angle G(j\omega_c),\; \omega_c: |G|=1" />
            <MathBlock tex="GM = 1/|G(j\omega_{180})|,\; \omega_{180}: \angle G = -180°" />
            <p className="text-sm text-[var(--muted)]">
              Reguły kciuka: PM ≥ 45°, GM ≥ 6 dB. Margines opóźnienia:{" "}
              <M tex="\tau_{max} \approx PM/\omega_c" />.
            </p>
            <div className="text-sm font-semibold pt-1">Układ 2. rzędu</div>
            <MathBlock tex="G(s) = \frac{\omega_n^2}{s^2 + 2\zeta\omega_n s + \omega_n^2}" />
            <MathBlock tex="M_p = \exp\!\Big(-\frac{\pi\zeta}{\sqrt{1-\zeta^2}}\Big),\quad t_s \approx \frac{4}{\zeta\omega_n}" />
            <p className="text-sm text-[var(--muted)]">
              Peak Bode dla <M tex="\zeta < 0.707" />:{" "}
              <M tex="\omega_{peak} = \omega_n\sqrt{1-2\zeta^2}" />.
            </p>
          </div>
        </section>

        {/* Discrete */}
        <section className="space-y-3">
          <h3 className="text-xl font-semibold">Dyskretyzacja</h3>
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-4 space-y-2">
            <div className="text-sm font-semibold">Nyquist</div>
            <MathBlock tex="f_s > 2\,f_{max} \;\Rightarrow\; aliasing\;\;f_{alias}=|f-kf_s|" />
            <div className="text-sm font-semibold pt-1">Metody dyskretyzacji</div>
            <ul className="ml-5 list-disc text-sm space-y-0.5">
              <li>
                Euler forward: <M tex="s \to (z-1)/T_s" /> — niestabilne dla
                dużych T_s
              </li>
              <li>
                Euler backward: <M tex="s \to (z-1)/(T_s z)" /> — zawsze
                stabilne, dodaje opóźnienie
              </li>
              <li>
                Tustin/bilinear: <M tex="s \to (2/T_s)(z-1)/(z+1)" /> —
                stabilne, dokładność O(T_s²) ★
              </li>
              <li>
                ZOH: dokładne dla planta zerowego-rzędu hold
              </li>
            </ul>
            <div className="text-sm font-semibold pt-1">Reguła praktyczna</div>
            <p className="text-sm text-[var(--muted)]">
              T_s ≤ τ_plant / 10 (komfort), T_s ≤ τ / 100 (sterowanie precyzyjne).
            </p>
          </div>
        </section>

        {/* Decyzja */}
        <section className="space-y-3">
          <h3 className="text-xl font-semibold">Tablica decyzyjna — kiedy który regulator</h3>
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left">
                  <th className="px-2 py-1 font-mono text-xs uppercase tracking-wider text-[var(--muted)]">
                    sytuacja
                  </th>
                  <th className="px-2 py-1 font-mono text-xs uppercase tracking-wider text-[var(--muted)]">
                    regulator
                  </th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["plant liniowy, znany, bez ograniczeń", "LQR"],
                  ["plant liniowy + |u| ≤ u_max", "MPC"],
                  ["plant liniowy + stałe zaburzenie", "PID + anti-windup"],
                  ["plant nieliniowy + matched D", "SMC (jeśli OK z chatteringiem)"],
                  ["j.w. + gładkie u potrzebne", "SMC super-twisting"],
                  ["wymóg zbieżności w T_c", "predefined-time SMC"],
                  ["nieznane ograniczenie D", "adaptive SMC"],
                  ["tylko część stanu mierzona", "SMO + SMC, LQG"],
                  ["parametry plant zmienne", "gain scheduling, MRAC"],
                  ["plant z opóźnieniem L/τ > 0.5", "Smith predictor / IMC"],
                  ["MIMO sprzężone", "decoupling + PID / LQR / MPC"],
                  ["embedded, krótki czas obliczeń", "PID / Explicit MPC"],
                  ["nieliniowy z ograniczeniami", "NMPC"],
                  ["niepewność strukturalna", "H∞"],
                  ["złożony, brak modelu", "RL-based"],
                ].map(([s, c]) => (
                  <tr key={s} className="border-t border-[var(--panel-border)]">
                    <td className="px-2 py-1.5">{s}</td>
                    <td className="px-2 py-1.5 font-mono">{c}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Mapa modułów */}
        <section className="space-y-3">
          <h3 className="text-xl font-semibold">Mapa modułów kursu</h3>
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] p-4 text-sm leading-relaxed">
            <p className="mb-2">Sugerowana ścieżka:</p>
            <ol className="ml-5 list-decimal space-y-1">
              <li>
                <a href="/foundations" className="text-[var(--accent)] hover:underline">
                  /foundations
                </a>{" "}
                — fundamenty (przestrzeń stanów, Lapunov, linearyzacja)
              </li>
              <li>
                M0–M1 — wprowadzenie + modele plantów
              </li>
              <li>
                M2–M5 — algorytmy: PID, SMC, MPC
              </li>
              <li>M6 — benchmark wszystkich</li>
              <li>M7–M8 — robustność, adaptacja</li>
              <li>M9 — obserwatory stanu</li>
              <li>M10–M11 — analiza częstotliwościowa i dyskretyzacja</li>
              <li>M12 — identyfikacja parametryczna</li>
              <li>M13 — fundamenty optymalnego sterowania (HJB, Pontryagin)</li>
              <li>M14–M16 — opóźnienia, MIMO, hybrydowe</li>
              <li>M17 — zadania laboratoryjne</li>
              <li>
                <a href="/topics" className="text-[var(--accent)] hover:underline">
                  /topics
                </a>{" "}
                — atlas pominiętych metod (LQG, H∞, backstepping, impedance, ILC...)
              </li>
              <li>
                <a href="/external" className="text-[var(--accent)] hover:underline">
                  /external
                </a>{" "}
                — domeny aplikacyjne (kinematyka, planowanie trajektorii)
              </li>
            </ol>
          </div>
        </section>
      </div>
    </>
  );
}
