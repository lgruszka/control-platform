import { ModuleHeader } from "@/components/ui/module-header";
import { CouplingDemo } from "@/components/mimo/coupling-demo";
import { Math as M, MathBlock } from "@/components/ui/math";

const TOC = [
  { id: "po-co", title: "1. Po co MIMO — gdy SISO zawodzi" },
  { id: "coupling", title: "2. Sprzężenie wejść/wyjść — wizualizacja" },
  { id: "rga", title: "3. Relative Gain Array (RGA)" },
  { id: "decoupling", title: "4. Decoupling — pre-compensator" },
  { id: "svd", title: "5. SVD i kierunki krytyczne" },
  { id: "decentralized", title: "6. Decentralized control" },
];

export default function Module15() {
  return (
    <>
      <ModuleHeader slug="15-mimo" />
      <div className="px-8 py-8 max-w-5xl space-y-12">
        <nav className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] px-5 py-4">
          <div className="font-mono text-xs uppercase tracking-[0.15em] text-[var(--muted)] mb-3">
            Sekcje modułu
          </div>
          <ol className="space-y-1.5">
            {TOC.map((t) => (
              <li key={t.id} className="text-sm">
                <a href={`#${t.id}`} className="text-[var(--accent)] hover:underline">
                  {t.title}
                </a>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-xs text-[var(--muted)] leading-relaxed">
            Większość kursowych przykładów to SISO (single input, single
            output). Real-world systemy są MIMO: manipulator 6 DOF,
            destylacja, drony. Klasyczny PID per oś nie wystarcza — istnieje
            <em> sprzężenie</em> wejść z wyjściami, które trzeba uwzględnić.
          </p>
        </nav>

        <section id="po-co" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>1. Po co MIMO — gdy SISO zawodzi</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Wyobraź sobie dwa krany w wannie —
              ciepły i zimny — sterujące <em>razem</em> temperaturą i{" "}
              <em>przepływem</em>. Otwierasz ciepły mocniej — temperatura
              rośnie ALE przepływ też. Klasyczne PID dla temperatury i
              osobne dla przepływu trafiają w spiralę: jeden kran obraca
              się dla T, drugi dla Q, ale oba zmieniają oba parametry
              jednocześnie. <strong>MIMO</strong> rozpoznaje to sprzężenie i
              je rozplątuje.
            </div>

            <p>
              SISO (Single Input, Single Output): jedno sterowanie,
              jedno wyjście. Niemal cały kurs do tej pory: regulator
              PID dla MSD (siła → pozycja), SMC dla cart-pole (z trickiem
              full-state).
            </p>
            <p>
              MIMO (Multi Input, Multi Output): m sterowań, p wyjść,
              każde sterowanie może wpływać na każde wyjście. Klasyczna
              postać transmitancji:
            </p>
            <MathBlock tex="Y(s) = G(s) U(s), \quad G(s) \in \mathbb{C}^{p \times m}" />
            <p>
              Macierz transmitancji <M tex="G(s)" /> ma element{" "}
              <M tex="G_{ij}(s)" /> opisujący wpływ <M tex="u_j" /> na{" "}
              <M tex="y_i" />.
            </p>

            <p>
              <strong>Przykłady industrial MIMO</strong>:
            </p>
            <ul>
              <li>
                <strong>Manipulator robotyczny</strong> — 6 momentów silników,
                6 wyjść (pozycje przegubów). Pełna macierz dynamiki sprzężona
                przez Coriolisa i grawitację.
              </li>
              <li>
                <strong>Quadrotor</strong> — 4 silniki, 6 stopni swobody (3D
                pozycja + 3D orientacja). Underactuated.
              </li>
              <li>
                <strong>Destylacja</strong> — 2 sterowania (przepływ refluksu,
                podgrzewanie), 2 wyjścia (czystość góry i dołu kolumny).
                Klasyczny problem MIMO procesowy.
              </li>
              <li>
                <strong>HVAC</strong> — wiele zasłon, wiele temperatur w
                budynku. Centralne MIMO MPC.
              </li>
            </ul>
          </div>
        </section>

        <section id="coupling" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>2. Sprzężenie wejść/wyjść — wizualizacja</h2>
            <p>
              Najprostszy MIMO — 2×2 plant z parametrycznym sprzężeniem α:
            </p>
            <MathBlock tex="\dot x_1 = -x_1 + u_1 + \alpha u_2, \quad \dot x_2 = -x_2 + \alpha u_1 + u_2" />
            <p>
              Dla <M tex="\alpha = 0" /> mamy dwa niezależne układy SISO —
              dwa PID per oś działają jak należy. Dla{" "}
              <M tex="\alpha > 0" /> wejście u_1 wpływa też na y_2 (i
              odwrotnie) — klasyczne PID per oś prowadzi do{" "}
              <em>interakcji</em>.
            </p>
          </div>
          <CouplingDemo />
        </section>

        <section id="rga" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>3. Relative Gain Array (RGA)</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> RGA odpowiada na pytanie:
              <em> które wejście najlepiej parować z którym wyjściem?</em>{" "}
              Dla 2-wymiarowego problemu — kran ciepły z temperaturą,
              zimny z przepływem? Albo odwrotnie? RGA daje liczbowo
              odpowiedź — najwyższe pozycje na diagonalnej wskazują
              właściwe parowanie.
            </div>

            <h3>Definicja (Bristol 1966)</h3>
            <p>
              Niech <M tex="K = G(0)" /> = macierz wzmocnień DC. RGA to
              macierz <M tex="\Lambda" /> o elementach:
            </p>
            <MathBlock tex="\Lambda_{ij} = K_{ij} \cdot (K^{-1})_{ji}" />
            <p>
              Suma w każdym wierszu i kolumnie = 1 (jeśli K niesingularna).
              RGA jest <em>niezmiennikiem</em> względem skalowania wejść i
              wyjść — czyste „relatywne" wzmocnienia.
            </p>

            <h3>Interpretacja</h3>
            <ul>
              <li>
                <strong><M tex="\Lambda_{ij} = 1" /></strong> — pełna
                niezależność, parowanie i↔j ideałem dla niezależnego
                regulatora SISO.
              </li>
              <li>
                <strong><M tex="\Lambda_{ij} = 0" /></strong> — pełne
                sprzężenie, <em>nie</em> parować i↔j, sterowanie j i tak
                nie ma wpływu DC na wyjście i (po efekcie pętli zamkniętej).
              </li>
              <li>
                <strong><M tex="\Lambda_{ij} > 1" /></strong> — sterowanie
                j wzmacnia y_i pod warunkiem że pozostałe wyjścia są
                trzymane stałe. Większa wartość = bardziej trudne
                praktycznie do regulacji.
              </li>
              <li>
                <strong><M tex="\Lambda_{ij} < 0" /></strong> — sygnał
                obraca się w pętli zamkniętej. Wybór tego parowania
                prowadzi do niestabilności po awarii innych pętli.
              </li>
            </ul>

            <h3>Reguła parowania</h3>
            <p>
              Wybierz parowanie tak, by <strong>diagonalne RGA były
              jak najbliższe 1</strong>. Jeśli żadne parowanie tego nie
              spełnia (np. wszystkie diagonalne &lt; 0.5), system jest
              silnie sprzężony — klasyczny SISO niewystarczy, trzeba
              MIMO z decoupling lub centralnej syntezy.
            </p>
          </div>
        </section>

        <section id="decoupling" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>4. Decoupling — pre-compensator</h2>
            <p>
              Idea: jeśli plant ma macierz wzmocnień <M tex="K" /> z
              sprzężeniem, dodaj pre-compensator <M tex="D = K^{-1}" />.
              Wtedy efektywny plant widziany przez regulator to:
            </p>
            <MathBlock tex="y = K\, u = K\, (D\, u_{ctl}) = K\, K^{-1}\, u_{ctl} = u_{ctl}" />
            <p>
              Czyli identyczność — każde wyjście niezależne. Niezależne
              regulatory PID per oś mogą działać.
            </p>

            <h3>Statyczne vs dynamiczne</h3>
            <p>
              Powyższy schemat działa <em>idealnie</em> tylko w DC (kompensuje
              statyczne wzmocnienia). Dla pełnej dyskoplowanej
              odpowiedzi częstotliwościowej trzeba dynamicznego{" "}
              <M tex="D(s) = G(s)^{-1}" />. Pułapka:{" "}
              <M tex="G^{-1}" /> może być niefizyczne (improper) albo
              zawierać non-minimum phase zera — wtedy nieimplementowalne.
            </p>

            <h3>Inne podejścia</h3>
            <ul>
              <li>
                <strong>Singular Value Decomposition (SVD)</strong> — rozkład{" "}
                <M tex="K = U\Sigma V^T" />, kontroler w nowych
                współrzędnych <M tex="\tilde u = V^T u" />,{" "}
                <M tex="\tilde y = U^T y" /> — diagonalna dynamika.
              </li>
              <li>
                <strong>Centralna synteza</strong> — LQR/MPC bezpośrednio
                dla macierzowego (A, B). Optymalna w sensie kosztu.
              </li>
              <li>
                <strong>Sequential loop closing</strong> — zamykaj jedną
                pętlę na raz, dostraj, potem następną. Klasyka procesowa.
              </li>
            </ul>
          </div>
        </section>

        <section id="svd" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>5. SVD i kierunki krytyczne</h2>
            <p>
              SVD macierzy wzmocnień K daje:
            </p>
            <MathBlock tex="K = U\,\Sigma\,V^T, \quad \Sigma = \mathrm{diag}(\sigma_1, \sigma_2, \ldots)" />
            <p>
              Wartości singularne <M tex="\sigma_i" /> mówią{" "}
              <em>jak dużo gain</em> ma plant w kierunku <M tex="v_i" />.
              Kolumny <M tex="V" /> = kierunki w przestrzeni wejść,
              kolumny <M tex="U" /> = kierunki w przestrzeni wyjść.
            </p>

            <h3>Condition number</h3>
            <MathBlock tex="\kappa(K) = \sigma_{max}/\sigma_{min}" />
            <p>
              Większa wartość = plant „chory" w jakimś kierunku. Małe
              sterowanie w kierunku <M tex="v_{min}" /> daje znikomy
              efekt na wyjściu — kierunki słabo sterowalne. Duże <M tex="\kappa" />{" "}
              = sterowanie wymaga znaczącej energii w niektórych
              kierunkach, robust margin maleje.
            </p>

            <h3>Reguła ostrzeżenia</h3>
            <p>
              <M tex="\kappa > 100" /> = plant z poważnym problemem
              kierunkowości. Klasyczny SISO bez decoupling zawodzi.{" "}
              <M tex="\kappa > 10^4" /> = praktycznie nieregulowalny
              klasycznymi metodami.
            </p>
          </div>
        </section>

        <section id="decentralized" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>6. Decentralized control</h2>
            <p>
              Dla dużych systemów z setkami zmiennych (rafineria, sieć
              energetyczna) centralny MIMO MPC staje się obliczeniowo
              niewykonalny. <strong>Decentralized control</strong>: dzielimy
              system na podukłady (np. 10×10 zamiast jednego 100×100), na
              każdy lokalny regulator. Krytyczne pytania:
            </p>

            <ul>
              <li>
                <strong>Jak podzielić?</strong> — minimalizuj sprzężenia
                między podgrupami. RGA pomaga zidentyfikować klastry.
              </li>
              <li>
                <strong>Co komunikować?</strong> — pełen state share (drogo) lub
                tylko setpoints (tanio, gorsze).
              </li>
              <li>
                <strong>Jak gwarantować stabilność?</strong> — twierdzenia o
                grupach Lyapunova dla połączonych podsystemów (małe gain
                warunki).
              </li>
            </ul>

            <h3>Distributed MPC</h3>
            <p>
              Rozszerzenie: każdy podukład rozwiązuje własne MPC, ale
              komunikuje przewidywanie z sąsiadami. Iteracyjnie zbliżają
              się do centralnej optimum przez consensus-based optimization.
              Aktywny obszar badawczy (Maestre 2014, Negenborn 2010).
            </p>

            <p className="text-[var(--muted)]">
              Lektura: Skogestad & Postlethwaite „Multivariable Feedback
              Control" rozdz. 3 — RGA, SVD, decoupling. Maciejowski
              „Predictive Control with Constraints" rozdz. 5 — MIMO MPC.
            </p>
          </div>
        </section>

        <section className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] px-5 py-4 text-sm leading-relaxed">
          <h3 className="text-base font-semibold mb-2">Co świadomie pomijam</h3>
          <ul className="ml-5 list-disc space-y-1 text-[var(--muted)]">
            <li>
              <strong>μ-analysis</strong> — strukturalna niepewność dla
              MIMO (uogólnienie H∞).
            </li>
            <li>
              <strong>Network-aware MIMO</strong> — sterowanie z
              ograniczonym pasmem komunikacji, opóźnienia różne dla
              różnych kanałów.
            </li>
            <li>
              <strong>MIMO frequency-domain design</strong> — pełna teoria
              loop shaping w wielu wymiarach (singular value loop shaping).
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}
