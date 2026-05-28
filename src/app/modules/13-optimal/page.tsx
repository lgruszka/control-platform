import { ModuleHeader } from "@/components/ui/module-header";
import { DPGrid } from "@/components/optimal/dp-grid";
import { LQRWeightsEffect } from "@/components/optimal/lqr-weights-effect";
import { Math as M, MathBlock } from "@/components/ui/math";

const TOC = [
  { id: "po-co", title: "1. Po co optymalne sterowanie" },
  { id: "wariacyjny", title: "2. Rachunek wariacyjny — krótka historia" },
  { id: "bellman", title: "3. Zasada Bellmana i dynamic programming" },
  { id: "dp-demo", title: "4. DP na siatce — wizualizacja" },
  { id: "pontryagin", title: "5. Zasada maksimum Pontryagina" },
  { id: "hjb", title: "6. Równanie Hamiltona-Jacobiego-Bellmana" },
  { id: "lqr-hjb", title: "7. LQR jako szczególny przypadek HJB" },
  { id: "rl", title: "8. Connection z reinforcement learning" },
];

export default function Module13() {
  return (
    <>
      <ModuleHeader slug="13-optimal" />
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
            Z którego frameworku <em>wzięło się</em> LQR? Czy MPC ma
            głębsze uzasadnienie matematyczne? Dlaczego reinforcement
            learning używa równania Bellmana? Ten moduł odpowiada — przez
            wprowadzenie do teorii optymalnego sterowania.
          </p>
        </nav>

        {/* §1 po co */}
        <section id="po-co" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>1. Po co optymalne sterowanie</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Wyobraź sobie dwa sposoby
              prowadzenia auta: (1) ręcznie dostrajany regulator
              prędkości — sprawdza co jest, koryguje. (2) GPS+nawigacja
              — <em>planuje całą trasę</em> uwzględniając koszty czasu,
              paliwa, korków. Optymalne sterowanie to drugie podejście:
              nie reaguj na bieżący stan, ale <em>planuj sekwencję</em>{" "}
              która minimalizuje całkowity koszt.
            </div>

            <p>
              Wszystkie regulatory z poprzednich modułów — PID, SMC, LQR —
              wzięły się skądś. PID to historyczna heurystyka. LQR jest
              <em> matematycznie wyprowadzone</em> z głębszej teorii.
              SMC i MPC też mają fundament teoretyczny. Tym fundamentem
              jest <strong>optymalne sterowanie</strong>.
            </p>

            <p>Podstawowe pytanie:</p>
            <MathBlock tex="\min_{u(\cdot)} J = \int_0^T L(x(t), u(t), t)\, dt + \Phi(x(T)), \quad \text{przy ograniczeniach } \dot x = f(x, u)." />
            <p>
              Znajdź <em>najlepszą trajektorię sterowania</em>{" "}
              <M tex="u(t)" /> minimalizującą funkcję kosztu{" "}
              <M tex="J" />, gdzie:
            </p>
            <ul>
              <li>
                <strong>L</strong> — koszt natychmiastowy (running cost), np.
                błąd² + energia sterowania²;
              </li>
              <li>
                <strong>Φ</strong> — koszt końcowy (terminal cost), np.
                penalty za odchylenie od celu;
              </li>
              <li>
                <strong>f</strong> — dynamika planta jako ograniczenie.
              </li>
            </ul>

            <p>
              Trzy główne podejścia rozwiązania tego problemu:
            </p>
            <ol>
              <li>
                <strong>Rachunek wariacyjny</strong> — XVIII wiek, klasyczna
                metoda Eulera-Lagrange'a (§2).
              </li>
              <li>
                <strong>Zasada maksimum Pontryagina</strong> — lata 50.
                XX wieku, ZSRR (§5).
              </li>
              <li>
                <strong>Dynamic programming / HJB</strong> — Bellman
                (USA, lata 50.) (§3, §6).
              </li>
            </ol>
            <p>
              Każde podejście daje to samo rozwiązanie dla problemów{" "}
              <em>jasno postawionych</em>, ale różni się sposobem
              obliczeń i typami problemów, do których pasuje.
            </p>
          </div>
        </section>

        {/* §2 wariacyjny */}
        <section id="wariacyjny" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>2. Rachunek wariacyjny — krótka historia</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Klasyczna zagadka</strong>: brachistochrona (1696, Johann
              Bernoulli) — jaki kształt powinna mieć rynna od punktu A do B
              (gdzie B leży niżej, ale nie pionowo pod A), żeby{" "}
              <em>kulka</em> zsuwała się <em>jak najszybciej</em>? Pierwsze
              udokumentowane zadanie optymalizacji w fizyce.
            </div>

            <p>
              Odpowiedź: cykloida — krzywa zataczana przez punkt na okręgu
              toczącym się po prostej. Nie linia prosta, nie parabola.
              Geometrycznie nieoczywiste; <em>matematycznie</em> wyniknęło z{" "}
              <strong>rachunku wariacyjnego</strong>.
            </p>

            <h3>Wzór Eulera-Lagrange'a</h3>
            <p>
              Mając funkcjonał <M tex="J[y] = \int_a^b L(x, y(x), y'(x))\,dx" />,
              ekstremum <M tex="y^*(x)" /> spełnia:
            </p>
            <MathBlock tex="\frac{\partial L}{\partial y} - \frac{d}{dx}\frac{\partial L}{\partial y'} = 0." />
            <p>
              Równanie różniczkowe drugiego rzędu na <M tex="y(x)" />. Dla
              brachistochrony:{" "}
              <M tex="L = \sqrt{1 + (y')^2}/\sqrt{2gy}" />, rozwiązanie:
              cykloida.
            </p>

            <h3>Dlaczego to wszystko ważne dla sterowania</h3>
            <p>
              Klasyczny problem optymalnego sterowania{" "}
              <M tex="\min \int L(x, u)\,dt" /> z ograniczeniem{" "}
              <M tex="\dot x = f(x, u)" /> można sformułować przez
              <em> lagrangian z mnożnikami</em>:
            </p>
            <MathBlock tex="\mathcal{L} = L(x, u) + \lambda^T (f(x, u) - \dot x)" />
            <p>
              Wzór Eulera-Lagrange'a zastosowany do tego daje{" "}
              <strong>zasadę maksimum Pontryagina</strong> (§5) jako
              uogólnienie do problemów z ograniczeniami nieholonomicznymi.
            </p>
          </div>
        </section>

        {/* §3 bellman */}
        <section id="bellman" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>3. Zasada Bellmana i dynamic programming</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Wyobraź sobie planowanie podróży A
              → Z z przesiadkami w 50 miastach. Naiwnie: trzeba sprawdzić
              wszystkie ścieżki — wykładniczo kosztowne. <em>Bellman</em>:
              zacznij od końca, dla każdego miasta policz najlepszy koszt
              do Z. Potem ciągnij wstecz. Każdą decyzję podejmujesz raz, w
              porządku odwrotnym do czasu. To jest dynamic programming.
            </div>

            <h3>Zasada optymalności Bellmana (1957)</h3>
            <p>
              <em>„Optymalna polityka ma tę własność, że niezależnie od
              początkowego stanu i pierwszej decyzji, pozostałe decyzje
              muszą stanowić optymalną politykę dla stanu wynikłego z
              pierwszej decyzji."</em>
            </p>
            <p>
              Formalnie: niech <M tex="V(x, t)" /> = optymalny koszt
              pozostały <em>od stanu x w chwili t</em>:
            </p>
            <MathBlock tex="V(x, t) = \min_{u(\cdot)} \int_t^T L(x(s), u(s))\,ds + \Phi(x(T))" />
            <p>
              Bellman wykazał, że <M tex="V" /> spełnia{" "}
              <strong>rekurencję</strong>:
            </p>
            <MathBlock tex="V(x, t) = \min_u \Big( L(x, u)\,\Delta t + V(x + f(x,u)\Delta t, t + \Delta t) \Big)." />
            <p>
              Czyli: optymalne <em>od teraz</em> = najmniej (natychmiastowy
              koszt + optymalne <em>od następnego stanu</em>). To
              fundamentalne równanie — bazaza dla:
            </p>
            <ul>
              <li>Algorytmu <strong>dynamic programming</strong> (DP) — zbiorówą iteracja wstecz</li>
              <li>Równania <strong>HJB</strong> (§6) — granica DP dla Δt → 0</li>
              <li>Algorytmu <strong>value iteration</strong> w RL — dyskretny analog</li>
              <li>Q-learning, DQN — uczenie się V (lub Q) przez próbkowanie</li>
            </ul>
          </div>
        </section>

        {/* §4 DP demo */}
        <section id="dp-demo" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>4. Dynamic programming na siatce — wizualizacja</h2>
            <p>
              Klasyczny przykład DP: znalezienie najkrótszej drogi w
              siatce od dowolnego pola do celu, omijając przeszkody. Każdy
              krok kosztuje 1. Cel daje nagrodę 100.
            </p>
            <p>
              <strong>Algorytm value iteration</strong>: iteracyjnie
              aktualizuj <M tex="V(s)" /> wzorem Bellmana, aż zbiegnie.
              Każda iteracja propaguje wartość o jedno pole bliżej celu.
            </p>
          </div>
          <DPGrid />
          <div className="prose-ik max-w-none">
            <p>
              Przewijaj suwakiem od 0 do 30 iteracji — zobaczysz, jak{" "}
              <em>fala wartości</em> rozchodzi się od celu. Po ~25 iteracjach
              wszystkie pola mają V skonwergowane do prawdziwych wartości.
              Strzałki to <em>polityka</em>: gdziekolwiek się znajdziesz,
              idź tam gdzie strzałka.
            </p>
            <p>
              <strong>Kompleksowość</strong>: dla N stanów i K akcji,
              każda iteracja to O(NK). Sumarycznie do konwergencji ~D
              iteracji gdzie D to średnica grafu. Dla naszej siatki 10×8:
              ~30 iteracji. Dla ciągłej przestrzeni stanu — algorytm jest{" "}
              <em>niewykonalny</em> (curse of dimensionality). Stąd HJB i
              metody przybliżone.
            </p>
          </div>
        </section>

        {/* §5 pontryagin */}
        <section id="pontryagin" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>5. Zasada maksimum Pontryagina</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Bellman/DP zaczyna od końca i
              cofa wstecz. Pontryagin <em>nie cofa</em> — zamiast tego
              wprowadza wyimaginowany sygnał „cienia" (costate λ),
              który propaguje informację o optymalności
              <em> równolegle</em> z trajektorią stanu. To jest forma
              ciągła równań Eulera-Lagrange'a uogólniona na nieholonomiczne
              ograniczenia.
            </div>

            <h3>Hamiltonian</h3>
            <p>
              Definiujemy hamiltonian:
            </p>
            <MathBlock tex="H(x, u, \lambda) = L(x, u) + \lambda^T f(x, u)" />
            <p>
              gdzie <M tex="\lambda(t)" /> to <em>costate</em> (zmienna
              sprzężona, „mnożnik Lagrange'a" dla ograniczenia{" "}
              <M tex="\dot x = f" />
              ). Wymiar <M tex="\lambda" /> = wymiar stanu.
            </p>

            <h3>Zasada maksimum (1956)</h3>
            <p>
              Optymalna trajektoria{" "}
              <M tex="(x^*(t), u^*(t), \lambda^*(t))" /> spełnia
              jednocześnie trzy warunki:
            </p>
            <ol>
              <li>
                Dynamika stanu:{" "}
                <M tex="\dot x = \partial H/\partial \lambda = f(x, u)" />
              </li>
              <li>
                Dynamika costate (równania <em>adjoint</em>):{" "}
                <M tex="\dot \lambda = -\partial H/\partial x" />
              </li>
              <li>
                Warunek minimum:{" "}
                <M tex="u^*(t) = \arg\min_u H(x^*(t), u, \lambda^*(t))" />
              </li>
            </ol>
            <p>
              + warunki brzegowe (boundary conditions): <M tex="x(0)" />{" "}
              znany, <M tex="\lambda(T)" /> wyznaczony z funkcji
              terminalnej.
            </p>

            <h3>Interpretacja</h3>
            <p>
              Costate <M tex="\lambda(t)" /> ma fizyczną interpretację:{" "}
              <em>sensitivity kosztu</em> względem zmiany stanu w chwili t.
              Jeśli <M tex="\lambda_i(t)" /> duże — perturbacja{" "}
              <M tex="x_i" /> w chwili t bardzo wpływa na całkowity koszt.
              W chwili końcowej:{" "}
              <M tex="\lambda(T) = \partial \Phi / \partial x" />.
            </p>

            <h3>Boundary value problem</h3>
            <p>
              Pontryagin daje{" "}
              <strong>two-point boundary value problem</strong> (TPBVP):
              dwa równania (na x i λ) z warunkami brzegowymi na końcach.
              Trudniejszy do rozwiązania niż klasyczne IVP, ale algorytmy
              istnieją (shooting method, collocation, indirect methods).
            </p>

            <h3>Bang-bang i singular control</h3>
            <p>
              Gdy hamiltonian jest liniowy w u (np. dla planta liniowego z
              kwadratowym kosztem JEDNYM członem w u), warunek minimum
              daje <em>bang-bang</em>:{" "}
              <M tex="u^* = u_{max}\,\mathrm{sign}(\partial H/\partial u)" />.
              Sterowanie skacze między ekstremami. SMC ma głębokie powiązanie z bang-bang Pontryaginowskim — pełny dowód
              poza zakresem.
            </p>
            <p className="text-[var(--muted)]">
              Lektura: Liberzon „Calculus of Variations and Optimal Control
              Theory" (2012); Kirk „Optimal Control Theory" (1970) —
              klasyczny.
            </p>
          </div>
        </section>

        {/* §6 HJB */}
        <section id="hjb" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>6. Równanie Hamiltona-Jacobiego-Bellmana</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Rekurencja Bellmana z §3 to
              <em> wersja dyskretna</em>. Przejdź do granicy <M tex="\Delta t \to 0" />,
              dostaniesz równanie różniczkowe cząstkowe na funkcji
              wartości <M tex="V(x, t)" />. To jest HJB.
            </div>

            <h3>Wyprowadzenie</h3>
            <p>
              Z rekurencji Bellmana, dla małego <M tex="\Delta t" />:
            </p>
            <MathBlock tex="V(x, t) = \min_u\, \big( L(x, u)\,\Delta t + V(x + f\,\Delta t, t + \Delta t) \big)" />
            <p>
              Taylor: <M tex="V(x + f\Delta t, t + \Delta t) \approx V(x, t) + \frac{\partial V}{\partial t}\Delta t + \nabla_x V \cdot f\, \Delta t" />.
              Podstawiając i biorąc <M tex="\Delta t \to 0" />:
            </p>
            <MathBlock tex="-\frac{\partial V}{\partial t} = \min_u\, \Big( L(x, u) + \nabla_x V^T f(x, u) \Big)" />
            <p>
              To jest <strong>równanie HJB</strong> (Hamilton-Jacobi-Bellman) z
              warunkiem brzegowym <M tex="V(x, T) = \Phi(x)" />.
            </p>

            <h3>Optymalna polityka z V</h3>
            <p>
              Gdy znamy <M tex="V(x, t)" />, optymalne sterowanie wyznacza
              się <em>algebraicznie</em>:
            </p>
            <MathBlock tex="u^*(x, t) = \arg\min_u\, \big( L(x, u) + \nabla_x V^T f(x, u) \big)." />
            <p>
              Gradient <M tex="\nabla_x V" /> gra rolę costate{" "}
              <M tex="\lambda" /> z Pontryagina — dualność.
            </p>

            <h3>Problem rozwiązywalności</h3>
            <p>
              HJB to <em>nielinowe równanie cząstkowe</em> w przestrzeni
              stanu. Analitycznie rozwiązywalne tylko dla{" "}
              <em>specjalnych klas</em> (LQR, niektóre minimum-time
              problems). Dla ogólnych nieliniowych — trzeba przybliżeń:
            </p>
            <ul>
              <li>
                Galerkin / value function approximation (RL bazuje na
                tym)
              </li>
              <li>Differential dynamic programming (DDP)</li>
              <li>Policy iteration</li>
              <li>Sum-of-squares programming (dla polynomialnych)</li>
            </ul>
          </div>
        </section>

        {/* §7 LQR z HJB */}
        <section id="lqr-hjb" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>7. LQR jako szczególny przypadek HJB</h2>
            <p>
              <em>Tutaj wszystko się składa</em>: pokazujemy że LQR z modułu 5
              wynika wprost z HJB dla specyficznego problemu.
            </p>

            <h3>Setup</h3>
            <p>
              Plant liniowy:{" "}
              <M tex="\dot x = Ax + Bu" />. Koszt kwadratowy:{" "}
              <M tex="L = x^T Q x + u^T R u" />. Horyzont nieskończony:{" "}
              <M tex="T \to \infty" />.
            </p>

            <h3>Hipoteza: V jest kwadratowa</h3>
            <p>
              Spróbujmy <M tex="V(x) = x^T P x" /> dla pewnej macierzy{" "}
              <M tex="P" /> symetrycznej dodatnio określonej (V nie
              zależy od t bo problem stacjonarny).
            </p>

            <h3>Podstawiamy do HJB</h3>
            <p>
              <M tex="\nabla_x V = 2 P x" />. Optymalne u z HJB:
            </p>
            <MathBlock tex="u^* = \arg\min_u\, \big( x^T Q x + u^T R u + 2 x^T P (Ax + Bu) \big)." />
            <p>
              Gradient względem u: <M tex="2 R u + 2 B^T P x = 0" /> ⇒
            </p>
            <MathBlock tex="u^* = -R^{-1} B^T P x \equiv -K x, \quad K = R^{-1} B^T P." />
            <p>
              To jest <em>klasyczne LQR feedback</em>! K wyrażone przez P.
            </p>

            <h3>Algebraiczne równanie Riccatiego (ARE)</h3>
            <p>
              Wstawiamy <M tex="u^*" /> z powrotem do HJB:
            </p>
            <MathBlock tex="0 = x^T (Q + A^T P + P A - P B R^{-1} B^T P) x." />
            <p>
              Ponieważ to musi zachodzić dla każdego x:
            </p>
            <MathBlock tex="\boxed{\;A^T P + P A - P B R^{-1} B^T P + Q = 0\;}" />
            <p>
              <strong>Algebraiczne równanie Riccatiego</strong> dla LQR.
              Rozwiązanie P daje optymalne gain K. To dokładnie ten DARE,
              który implementujemy w module 5 (mpc.ts).
            </p>

            <h3>Co to znaczy</h3>
            <p>
              LQR <em>nie jest</em> heurystyką — jest <em>optymalnym</em>{" "}
              regulatorem dla klasy problemów LQ. Pochodzi wprost z
              fundamentalnej teorii. Stąd jego centralność w teorii
              sterowania: jeden z niewielu „dokładnie rozwiązanych"
              problemów optymalnego sterowania w nieskończonym horyzoncie.
            </p>
          </div>
          <LQRWeightsEffect />
        </section>

        {/* §8 RL */}
        <section id="rl" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>8. Connection z reinforcement learning</h2>

            <p>
              Reinforcement learning (RL) i optymalne sterowanie to dwie
              twarze tego samego problemu. Różnica:
            </p>
            <ul>
              <li>
                <strong>Optymalne sterowanie</strong> — znamy model{" "}
                <M tex="f, L" />, rozwiązujemy HJB / Pontryagina /
                Bellmana analitycznie lub numerycznie offline.
              </li>
              <li>
                <strong>RL</strong> — nie znamy modelu, uczymy się z
                eksperymentu, próbkując state-action-reward.
              </li>
            </ul>

            <h3>Bellman equation w RL</h3>
            <p>
              Q-learning używa{" "}
              <strong>tej samej</strong> rekurencji Bellmana co DP:
            </p>
            <MathBlock tex="Q(s, a) = R(s, a) + \gamma \max_{a'} Q(s', a')" />
            <p>
              Gdzie <M tex="Q(s, a)" /> = expected cumulative reward
              starting from s, taking a, then optimal. To jest dyskretna
              Bellman equation z dyskontem <M tex="\gamma" /> (zamiast{" "}
              <M tex="T" /> horizon).
            </p>

            <h3>Deep RL</h3>
            <p>
              W praktyce <M tex="Q(s, a)" /> reprezentowana przez sieć
              neuronową (DQN, Mnih 2015). Gradient descent minimalizuje
              błąd Bellmana — równoważnik value iteration dla ciągłych
              stanów.
            </p>

            <h3>Inverse optimal control / IRL</h3>
            <p>
              Inverse RL: znając{" "}
              <em>polityki ekspertów</em>, wyznacz funkcję kosztu którą
              optymalizują. Standardowe w autonomicznej jeździe (uczymy
              się ludzkich preferencji).
            </p>

            <h3>Aktywny obszar badań</h3>
            <p>
              Łączenie RL z klasycznym sterowaniem:
            </p>
            <ul>
              <li>
                <strong>Model-based RL</strong> — uczy modelu f̂ obok
                polityki, planuje na nim (jak MPC z uczonym modelem)
              </li>
              <li>
                <strong>Safe RL</strong> — ograniczenia bezpieczeństwa
                jako control barrier functions (atlas →{" "}
                <a href="/topics/h-infinity" className="text-[var(--accent)] hover:underline">
                  H∞
                </a>{" "}
                i pokrewne)
              </li>
              <li>
                <strong>Adaptive optimal control</strong> (Lewis, Vrabie) — RL
                rozwiązujący ARE online, bez znajomości A, B
              </li>
            </ul>

            <p className="text-[var(--muted)]">
              Klasyczna lektura: Bertsekas „Reinforcement Learning and
              Optimal Control" (2019) — most między klasyką a RL.
              Bertsekas, Tsitsiklis „Neuro-Dynamic Programming" (1996) —
              pionierska książka. Sutton & Barto „Reinforcement
              Learning" (2nd ed., 2018) — RL kanon.
            </p>
          </div>
        </section>

        <section className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] px-5 py-4 text-sm leading-relaxed">
          <h3 className="text-base font-semibold mb-2">
            Co świadomie pomijam
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-[var(--muted)]">
            <li>
              <strong>Differential dynamic programming (DDP)</strong> —
              algorytm numeryczny dla nieliniowych problemów; iLQR jest
              jego specjalnym przypadkiem.
            </li>
            <li>
              <strong>Direct vs indirect methods</strong> — direct dyskretizuje
              i optymalizuje (NLP), indirect używa Pontryagina i
              shooting.
            </li>
            <li>
              <strong>Stochastic optimal control</strong> — szum procesowy
              jako część modelu; HJB staje się parabolic (HJB-Bellman PDE).
            </li>
            <li>
              <strong>H₂ i H∞ jako problemy optymalne</strong> — formalnie
              są minimalizacjami norm transmitancji, mają wyprowadzenia
              przez Riccatiego.
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}
