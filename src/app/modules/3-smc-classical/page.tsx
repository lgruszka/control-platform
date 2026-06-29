import { ModuleHeader } from "@/components/ui/module-header";
import { SlidingSurfaceConcept } from "@/components/control/sliding-surface-concept";
import { SMCPhasePortrait } from "@/components/control/smc-phase-portrait";
import { ChatteringDiscretization } from "@/components/control/chattering-discretization";
import { SMCvsPIDRace } from "@/components/control/smc-vs-pid-race";
import { NumericalExample } from "@/components/control/numerical-example";
import { Math as M, MathBlock } from "@/components/ui/math";

const TOC = [
  { id: "trzy-analogie", title: "1. Trzy analogie — SMC w obrazach" },
  { id: "wyscig", title: "2. Wyścig do zera — SMC vs PID" },
  { id: "manifold", title: "3. Powierzchnia ślizgowa — pomysł i geometria" },
  { id: "reaching", title: "4. Warunek osiągania — dlaczego trafiamy w manifold" },
  { id: "filippov", title: "5. Sterowanie równoważne — co dzieje się na manifoldzie" },
  { id: "matched", title: "6. Matched vs unmatched — co SMC potrafi, czego nie" },
  { id: "phase", title: "7. Mapa trajektorii — phase portrait" },
  { id: "higher-dim", title: "8. Większe układy — MIMO i wyższe wymiary" },
  { id: "chatter", title: "9. Chattering — cena nieciągłości" },
  { id: "kiedy", title: "10. Kiedy SMC ma sens" },
];

export default function Module3() {
  return (
    <>
      <ModuleHeader slug="3-smc-classical" />
      <div className="px-8 py-8 max-w-5xl space-y-12">
        <nav className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] px-5 py-4">
          <div className="font-mono text-xs uppercase tracking-[0.15em] text-[var(--muted)] mb-3">
            Sekcje modułu
          </div>
          <ol className="space-y-1.5">
            {TOC.map((t) => (
              <li key={t.id} className="text-sm">
                <a
                  href={`#${t.id}`}
                  className="text-[var(--accent)] hover:underline"
                >
                  {t.title}
                </a>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-xs text-[var(--muted)] leading-relaxed">
            SMC <em>nie zbieżą się asymptotycznie</em>. Zbiegają się
            dokładnie i w przewidywalnym czasie. Cena: w sterowaniu
            pojawia się nieciągłość, która w cyfrowej implementacji daje
            chattering. Ten moduł rozkłada to na czynniki pierwsze.
          </p>
        </nav>

        {/* §1 trzy analogie */}
        <section id="trzy-analogie" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>1. Trzy analogie — SMC w obrazach</h2>
            <p>
              Zanim wejdziemy w matematykę, trzy obrazy które pokazują o co
              chodzi.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-4">
              <div className="font-mono text-xs uppercase tracking-wider text-[var(--accent)] mb-2">
                analogia 1
              </div>
              <h3 className="font-semibold mb-2">Skater w rurze</h3>
              <p className="text-sm text-[var(--muted)] leading-relaxed">
                Wyobraź sobie skater'a startującego z krawędzi
                półrury (half-pipe). Najpierw <em>spada</em> w kierunku
                dna rury — to <strong>faza reaching</strong>. Po dotarciu na
                dno <em>jedzie po nim</em> ku środkowi — to{" "}
                <strong>faza sliding</strong>. Dno rury to{" "}
                <em>powierzchnia ślizgowa</em>: zaprojektowana ścieżka, po
                której chcemy, żeby układ poruszał się stabilnie.
              </p>
            </div>

            <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-4">
              <div className="font-mono text-xs uppercase tracking-wider text-[var(--accent)] mb-2">
                analogia 2
              </div>
              <h3 className="font-semibold mb-2">Termostat</h3>
              <p className="text-sm text-[var(--muted)] leading-relaxed">
                Klasyczny termostat: gdy temperatura jest niższa od
                zadanej — grzeje pełną mocą. Gdy wyższa — wyłącza
                grzanie. <em>Bang-bang</em>, dwa stany. SMC robi
                identyczną rzecz, tylko w dowolnej wymiarowości:{" "}
                <M tex="\mathrm{sgn}(s)" /> daje +1 lub −1 zależnie od
                tego, po której stronie powierzchni{" "}
                <M tex="s = 0" /> jesteśmy. Jak termostat — szybkie
                przełączanie wokół zadanej wartości daje średnio efekt
                ciągły.
              </p>
            </div>

            <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] p-4">
              <div className="font-mono text-xs uppercase tracking-wider text-[var(--accent)] mb-2">
                analogia 3
              </div>
              <h3 className="font-semibold mb-2">Hamulec mechaniczny</h3>
              <p className="text-sm text-[var(--muted)] leading-relaxed">
                Hamulec elektryczny w pociągu daje siłę proporcjonalną do
                prędkości — im wolniej, tym słabiej. Nigdy nie zatrzymasz
                się dokładnie. Hamulec szczękowy (mechaniczny) hamuje{" "}
                <em>tą samą siłą</em> niezależnie od prędkości — i
                zatrzymuje cię w skończonym czasie. PID jest jak elektryczny
                hamulec, SMC — jak mechaniczny.
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm leading-relaxed">
            <p>
              Wszystkie trzy mówią to samo. <strong>SMC</strong>:
              definiujemy zaprojektowaną „dolinę" w przestrzeni stanu (
              <M tex="s = 0" /> — analogia 1). Sterowanie zachowuje się jak
              przełącznik (analogia 2): pcha mocno w jedną stronę gdy{" "}
              <M tex="s > 0" />, w drugą gdy <M tex="s < 0" />. To daje{" "}
              <em>stałą</em> siłę napędzającą trajektorię do{" "}
              <M tex="s = 0" /> — stąd zbieżność w czasie skończonym
              (analogia 3).
            </p>
          </div>
        </section>

        {/* §2 wyscig */}
        <section id="wyscig" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>2. Wyścig do zera — SMC vs PID</h2>
            <p>
              Najważniejsza różnica między SMC a PID widoczna jest w
              jednym wykresie: jak <em>zbliżają się</em> do celu w czasie.
              Najprostszy układ:{" "}
              <M tex="\dot s = u" /> (jakaś zmienna <M tex="s" />, której
              chcemy zerową wartość). Dwa kontrolery:
            </p>
            <ul>
              <li>
                <strong>SMC</strong>: <M tex="u = -k \cdot \mathrm{sgn}(s)" />{" "}
                — stała siła w stronę zera, niezależnie od odległości
              </li>
              <li>
                <strong>PID/P</strong>: <M tex="u = -k \cdot s" /> — siła
                proporcjonalna do odległości (im bliżej zera, tym słabsza)
              </li>
            </ul>
          </div>
          <SMCvsPIDRace />
        </section>

        {/* §3 manifold */}
        <section id="manifold" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>3. Powierzchnia ślizgowa — pomysł i geometria</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Powierzchnia ślizgowa <M tex="s = 0" />{" "}
              to <em>tor jazdy</em>, który sami zaprojektowaliśmy w
              przestrzeni stanu. Chcemy, żeby trajektoria układu po nim
              jechała. SMC robi dwie rzeczy: (1) wpycha trajektorię na ten
              tor, (2) trzyma ją tam mimo zaburzeń.
            </div>

            <p>
              Mamy układ drugiego rzędu — np. masa-sprężyna-tłumik z modułu
              1. Stan to para <M tex="(x, \dot x)" />. Wprowadźmy{" "}
              <em>uchyb</em> <M tex="e = r - x" /> (jak daleko jesteśmy od
              celu) i jego pochodną <M tex="\dot e" />.
            </p>
            <p>
              Definiujemy{" "}
              <strong>powierzchnię ślizgową</strong> jako prostą formułę:
            </p>
            <MathBlock tex="s = \dot e + \lambda\, e, \qquad \lambda > 0." />
            <p>
              Co to znaczy <em>geometrycznie</em>: w przestrzeni{" "}
              <M tex="(e, \dot e)" /> równanie <M tex="s = 0" /> wyznacza{" "}
              <strong>linię prostą</strong> przechodzącą przez początek
              układu z nachyleniem <M tex="-\lambda" />. Czyli{" "}
              <M tex="\dot e = -\lambda\,e" />.
            </p>
            <p>
              Co to znaczy <em>dynamicznie</em>: gdy trajektoria jest na tej
              linii, dynamika błędu redukuje się do równania pierwszego
              rzędu <M tex="\dot e = -\lambda\,e" />. Rozwiązaniem jest{" "}
              <M tex="e(t) = e_0 \cdot e^{-\lambda t}" /> — eksponencjalny
              zanik z czasem charakterystycznym <M tex="\tau = 1/\lambda" />.
              <strong> Wymiar dynamiki został zredukowany z 2 do 1</strong>.
            </p>

            <h3>Co projektant wybiera</h3>
            <p>
              Tylko jeden parametr: <M tex="\lambda" />. Większe — szybsza
              zbieżność na manifoldzie, ale wymagająca większej
              początkowej siły. Praktycznie <M tex="\lambda \in [1, 10]" />{" "}
              dla planta z dynamiką w skali sekund.
            </p>
          </div>
          <SlidingSurfaceConcept />
        </section>

        {/* §4 reaching */}
        <section id="reaching" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>4. Warunek osiągania — dlaczego trafiamy w manifold</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Wyobraź sobie magnes wbudowany w
              powierzchnię <M tex="s = 0" />. Z każdej strony przyciąga z
              tą samą siłą — niezależnie od odległości. Jakkolwiek
              ułożysz układ, on go „złapie" i przyciągnie. To jest{" "}
              <em>warunek osiągania</em>.
            </div>

            <h3>Najprostsza wersja</h3>
            <p>
              Chcemy, żeby <M tex="|s|" /> malało <strong>z gwarantowaną
              prędkością</strong>. Nie wolniej niż jakaś stała{" "}
              <M tex="\eta" />:
            </p>
            <MathBlock tex="\dot s \cdot \mathrm{sgn}(s) \le -\eta, \qquad \eta > 0." />
            <p>
              Co to znaczy w trzech zdaniach: <strong>(1)</strong> Gdy{" "}
              <M tex="s > 0" />, chcemy <M tex="\dot s \le -\eta" /> (s
              maleje). <strong>(2)</strong> Gdy <M tex="s < 0" />, chcemy{" "}
              <M tex="\dot s \ge \eta" /> (s rośnie ku zeru).{" "}
              <strong>(3)</strong> W obu przypadkach{" "}
              <M tex="|s|" /> maleje co najmniej o <M tex="\eta" /> na
              sekundę. Więc czas dotarcia do zera jest ograniczony:
            </p>
            <MathBlock tex="t_{reach} \le \frac{|s_0|}{\eta}." />
            <p>
              <strong>To jest cała magia SMC w jednej linijce.</strong>{" "}
              Reaching condition + nierówność = górne ograniczenie czasu
              dotarcia, niezależne od kształtu zaburzenia.
            </p>

            <h3>Jak to skonstruować — sterowanie</h3>
            <p>
              Mając plant <M tex="m\ddot x + c\dot x + kx = u + d" /> z
              ograniczonym zaburzeniem <M tex="|d| \le D" />, projektujemy:
            </p>
            <MathBlock tex="u = \underbrace{(c - \lambda m)\,\dot x + k\,x}_{u_{eq}} \;+\; \underbrace{\eta\,\mathrm{sgn}(s)}_{u_{rob}}" />
            <p>
              Pierwsza część (<M tex="u_{eq}" />) — <strong>nominalna
              kompensacja</strong>: gdyby zaburzenia nie było, ta wartość{" "}
              <M tex="u" /> trzymałaby trajektorię na manifoldzie. Druga
              część (<M tex="u_{rob}" />) — <strong>pchacz</strong>: stała
              siła <M tex="\eta" /> w stronę manifoldu, jak magnes z
              analogii.
            </p>

            <h3>Pełny dowód Lapunowa</h3>
            <p>
              Definiujemy „energię" błędu: <M tex="V = \frac{1}{2} s^2" />.
              Liczymy jak się zmienia w czasie:
            </p>
            <MathBlock tex="\dot V = s\,\dot s = -\frac{s}{m}\big(\eta\,\mathrm{sgn}(s) + d\big)." />
            <p>
              Stosujemy nierówność <M tex="d \cdot s \ge -|d|\,|s| \ge -D|s|" />:
            </p>
            <MathBlock tex="\dot V \le -\frac{\eta - D}{m}\,|s|." />
            <p>
              Dla <M tex="\eta > D" />, prawa strona jest ujemna gdy{" "}
              <M tex="s \neq 0" />. Czyli energia maleje z gwarantowaną
              szybkością. Ze wstępu o lemacie porównawczym dochodzimy do:
            </p>
            <MathBlock tex="t_{reach} \le \frac{m\,|s_0|}{\eta - D}." />
            <p>
              <strong>Wniosek</strong>: kontroler dotrze do manifoldu w
              najdłuższym przypadku w <M tex="m|s_0|/(\eta - D)" /> sekund.
              Nie 7 sekund, nie 10 — dokładnie ta liczba lub mniej. To
              jest jakościowo różne od PID, gdzie zbieżność jest tylko w
              granicy <M tex="t \to \infty" />.
            </p>
          </div>

          <NumericalExample
            title="SMC 1. rzędu z zaburzeniem — dokładny czas osiągania"
            scenario={
              <span>
                Plant: <M tex="\dot x = u + d" /> ze stałym zaburzeniem{" "}
                <M tex="d = 0{.}5" />. Referencja <M tex="r = 0" />, stan
                początkowy <M tex="x_0 = -1" />. Powierzchnia ślizgowa:{" "}
                <M tex="s = -x" /> (bo <M tex="e = r - x" />). Sterowanie:{" "}
                <M tex="u = K \cdot \mathrm{sgn}(s)" /> z{" "}
                <M tex="K = 2" /> (wymóg <M tex="K > |d|" /> dla
                robustności). Euler <M tex="\Delta t = 0{.}1" />.
              </span>
            }
          >
            <p>
              Predykcja teoretyczna: <M tex="\dot s = -K\,\mathrm{sgn}(s) - d" />.
              Dla <M tex="s_0 = 1 > 0" /> mamy <M tex="\dot s = -K - d = -2{.}5" />,
              więc <M tex="s" /> liniowo maleje z prędkością 2.5. Czas
              osiągania: <M tex="t^* = |s_0|/2{.}5 = 0{.}4" /> s (4 kroki).
            </p>
            <div className="overflow-x-auto">
              <table className="text-xs font-mono w-full border-collapse">
                <thead>
                  <tr className="border-b border-[var(--panel-border)] text-[var(--muted)]">
                    <th className="text-left py-1.5 pr-3">k</th>
                    <th className="text-right py-1.5 px-2">t</th>
                    <th className="text-right py-1.5 px-2">x</th>
                    <th className="text-right py-1.5 px-2">s = −x</th>
                    <th className="text-right py-1.5 px-2">sgn(s)</th>
                    <th className="text-right py-1.5 px-2">u</th>
                    <th className="text-right py-1.5 pl-2">ẋ = u + d</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-[var(--panel-border)]/40">
                    <td className="py-1 pr-3">0</td>
                    <td className="text-right px-2">0.0</td>
                    <td className="text-right px-2">−1.0000</td>
                    <td className="text-right px-2">1.0000</td>
                    <td className="text-right px-2">+1</td>
                    <td className="text-right px-2 text-[var(--c-control)]">+2.0</td>
                    <td className="text-right pl-2">+2.5</td>
                  </tr>
                  <tr className="border-b border-[var(--panel-border)]/40">
                    <td className="py-1 pr-3">1</td>
                    <td className="text-right px-2">0.1</td>
                    <td className="text-right px-2">−0.7500</td>
                    <td className="text-right px-2">0.7500</td>
                    <td className="text-right px-2">+1</td>
                    <td className="text-right px-2 text-[var(--c-control)]">+2.0</td>
                    <td className="text-right pl-2">+2.5</td>
                  </tr>
                  <tr className="border-b border-[var(--panel-border)]/40">
                    <td className="py-1 pr-3">2</td>
                    <td className="text-right px-2">0.2</td>
                    <td className="text-right px-2">−0.5000</td>
                    <td className="text-right px-2">0.5000</td>
                    <td className="text-right px-2">+1</td>
                    <td className="text-right px-2 text-[var(--c-control)]">+2.0</td>
                    <td className="text-right pl-2">+2.5</td>
                  </tr>
                  <tr className="border-b border-[var(--panel-border)]/40">
                    <td className="py-1 pr-3">3</td>
                    <td className="text-right px-2">0.3</td>
                    <td className="text-right px-2">−0.2500</td>
                    <td className="text-right px-2">0.2500</td>
                    <td className="text-right px-2">+1</td>
                    <td className="text-right px-2 text-[var(--c-control)]">+2.0</td>
                    <td className="text-right pl-2">+2.5</td>
                  </tr>
                  <tr className="bg-[var(--accent-muted)]">
                    <td className="py-1 pr-3 font-semibold">4</td>
                    <td className="text-right px-2">0.4</td>
                    <td className="text-right px-2 font-semibold">0.0000</td>
                    <td className="text-right px-2 font-semibold">0.0000</td>
                    <td className="text-right px-2 text-[var(--muted)]">←</td>
                    <td className="text-right px-2 text-[var(--muted)]" colSpan={2}>
                      reaching: s = 0
                    </td>
                  </tr>
                  <tr className="text-[var(--c-error)]">
                    <td className="py-1 pr-3">5</td>
                    <td className="text-right px-2">0.5</td>
                    <td className="text-right px-2">+0.2500</td>
                    <td className="text-right px-2">−0.2500</td>
                    <td className="text-right px-2">−1</td>
                    <td className="text-right px-2 text-[var(--c-control)]">−2.0</td>
                    <td className="text-right pl-2">−1.5</td>
                  </tr>
                  <tr className="text-[var(--c-error)]">
                    <td className="py-1 pr-3">6</td>
                    <td className="text-right px-2">0.6</td>
                    <td className="text-right px-2">+0.1000</td>
                    <td className="text-right px-2">−0.1000</td>
                    <td className="text-right px-2">−1</td>
                    <td className="text-right px-2 text-[var(--c-control)]">−2.0</td>
                    <td className="text-right pl-2">−1.5</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-xs text-[var(--muted)]">
              Od <M tex="k = 5" /> zaczyna się chattering — przy idealnej
              dyskretyzacji <M tex="\Delta t = 0" /> trajektoria zostałaby na{" "}
              <M tex="s = 0" />. W praktyce <M tex="\Delta t > 0" /> powoduje
              przelot przez 0 i oscylacje wokół manifoldu. Ekwiwalentne
              sterowanie utrzymujące <M tex="s = 0" /> to{" "}
              <M tex="u_{eq} = -d = -0{.}5" /> — moduł 4 (super-twisting,
              boundary layer) pokazuje jak to wygładzić.
            </p>
          </NumericalExample>
        </section>

        {/* §5 filippov */}
        <section id="filippov" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>5. Sterowanie równoważne — co dzieje się na manifoldzie</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Wyobraź sobie skater'a na samym dnie
              półrury (z analogii §1). Cały czas musi delikatnie korygować
              postawę, żeby się utrzymać dokładnie na dnie — ani się nie
              wspinać, ani nie tracić równowagi. Te małe korekty to właśnie{" "}
              <em>sterowanie równoważne</em>.
            </div>

            <p>
              Gdy układ jest dokładnie na manifoldzie (
              <M tex="s = 0" />
              ), to <M tex="\dot s = 0" /> również — bo <M tex="s" /> ma się
              tam <em>utrzymać</em>, nie tylko być. Z warunku{" "}
              <M tex="\dot s = 0" /> wyznaczamy, jakie <M tex="u" />{" "}
              utrzymuje to równanie:
            </p>
            <MathBlock tex="\dot s = -\ddot x - \lambda\dot x = -\frac{u_{eq} - c\dot x - kx}{m} - \lambda\dot x = 0 \;\Rightarrow\; u_{eq} = (c - \lambda m)\dot x + kx." />
            <p>
              <strong>To jest źródło pierwszego członu sterowania</strong> z
              §4 — nie ad-hoc, tylko wprost z warunku pozostawania na
              manifoldzie.
            </p>

            <h3>Nieciągłość w teorii — twierdzenie Filippova</h3>
            <p>
              W formule <M tex="u = u_{eq} + \eta\,\mathrm{sgn}(s)" /> jest
              <strong> nieciągłość</strong>: <M tex="\mathrm{sgn}(s)" /> nie
              jest gładką funkcją w punkcie <M tex="s = 0" />. Z punktu
              widzenia teorii równań różniczkowych pojawia się problem: co
              jest w ogóle <em>rozwiązaniem</em> takiego równania?
            </p>
            <p>
              Filippov (1960) podał definicję: w punkcie nieciągłości
              bierzemy <em>powłokę wypukłą</em> wszystkich pochodnych z
              otoczenia. Trajektoria musi spełniać{" "}
              <M tex="\dot x \in F(x)" />, gdzie <M tex="F" /> to ten zbiór.
              Praktycznie: gdy trajektoria jest na <M tex="s = 0" />,
              wybieramy z dopuszczalnych pochodnych tę, która utrzymuje{" "}
              <M tex="s = 0" />. Tę pochodną daje właśnie sterowanie{" "}
              <M tex="u_{eq}" />.
            </p>

            <p className="text-[var(--muted)]">
              W praktyce inżynierskiej można nie wnikać. Ważne jest to: średnia{" "}
              <em>filippovska</em> wartość <M tex="\eta\,\mathrm{sgn}(s)" />{" "}
              w fazie sliding to dokładnie <M tex="-d(t)" /> — czyli
              kompensuje zaburzenie. Stąd <strong>niewrażliwość</strong>{" "}
              na matched zaburzenia.
            </p>
          </div>
        </section>

        {/* §6 matched */}
        <section id="matched" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>6. Matched vs unmatched — co SMC potrafi, czego nie</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Pchasz wózek, który ktoś dodatkowo
              ciągnie/popycha za to samo dyszło. <em>Matched</em> zaburzenie
              — twoja siła wystarczy, żeby je zneutralizować. Ale jeśli
              ktoś popycha wózek <em>z boku</em> (innej osi niż twoja siła),
              to nie umiesz tego skompensować bez ruszenia rąk po innym
              torze. To <em>unmatched</em>.
            </div>

            <h3>Definicja</h3>
            <p>
              Plant z zaburzeniem:
            </p>
            <MathBlock tex="\dot x = f(x) + g(x)\,u + p(x, t)." />
            <p>
              Mówimy, że zaburzenie <M tex="p" /> jest{" "}
              <strong>matched</strong>, jeśli istnieje skalarne{" "}
              <M tex="\delta" />:
            </p>
            <MathBlock tex="p(x, t) = g(x)\,\delta(x, t)." />
            <p>
              Co znaczy: zaburzenie wchodzi do układu <em>tym samym kanałem</em>{" "}
              co sterowanie. Można je traktować jako efektywne zaburzenie
              sterowania <M tex="u' = u + \delta" />.
            </p>

            <h3>Dlaczego SMC kompensuje matched</h3>
            <p>
              Dla planta MSD ze wstrzyknięciem <M tex="d" /> matched:
            </p>
            <MathBlock tex="\dot s = -\frac{1}{m}\big(\eta\,\mathrm{sgn}(s) + d\big)." />
            <p>
              Pod warunkiem <M tex="\eta > |d|" />, suma pod sgn ma
              znak <M tex="-\mathrm{sgn}(s)" /> — czyli zawsze pcha do
              manifoldu. Po wejściu w sliding,{" "}
              <em>średnia filippovska</em> wartość przełącznika sgn jest
              dokładnie <M tex="-d/\eta" />, więc <M tex="\eta\,\mathrm{sgn}(s) \approx -d" />.
              Człon przełączający kompensuje zaburzenie aktywnie.
            </p>

            <h3>Unmatched — przykład gdy SMC zawodzi</h3>
            <p>
              Plant ze zaburzeniem unmatched <M tex="d_1" />:
            </p>
            <MathBlock tex="\dot x_1 = x_2 + d_1(t), \qquad \dot x_2 = u." />
            <p>
              <M tex="d_1" /> wchodzi w równaniu pierwszej pochodnej, gdzie
              sterowania nie ma. SMC tego nie skompensuje — sgn(s) trafia
              tylko do <M tex="\dot x_2" />, nie do <M tex="\dot x_1" />.
              Trzeba rozszerzyć (integral SMC, hierarchical SMC) albo użyć
              innej techniki (H∞).
            </p>

            <h3>W życiu codziennym</h3>
            <ul>
              <li>
                <strong>Manipulator robotyczny</strong> — niemodelowane
                tarcie wału, błąd masy, zewnętrzny moment od siły
                kontaktowej: wszystko <em>matched</em>. SMC działa
                doskonale.
              </li>
              <li>
                <strong>Dron pod wiatrem</strong> — wiatr działa na
                kadłub poziomo, napęd śmigieł działa pionowo. Wiatr
                jest <em>unmatched</em> względem napędu pionowego. SMC
                tu nie pomoże bezpośrednio.
              </li>
              <li>
                <strong>Auto na zimnej drodze</strong> — utrata trakcji to
                zaburzenie <em>matched</em> z momentem napędowym (oba
                działają przez koło). SMC w ABS-ie i ESP wykorzystuje
                tę strukturę.
              </li>
            </ul>
          </div>
        </section>

        {/* §7 phase portrait */}
        <section id="phase" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>7. Mapa trajektorii — phase portrait</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Wyobraź sobie mapę pogody w 2D — ale
              zamiast wiatru pokazuje, w jakim kierunku ruszy się trajektoria
              układu z każdego punktu. Powierzchnia ślizgowa to{" "}
              <em>linia kolejowa</em> przechodząca przez tę mapę. Ze wszystkich
              kierunków „wiatr" wieje na tę linię. Twoja trajektoria
              dryfuje w jej stronę, dochodzi i jedzie po niej do origin.
            </div>

            <p>
              Phase portrait to wykres trajektorii w 2D przestrzeni{" "}
              <M tex="(e, \dot e)" />. Najsilniejsza wizualizacja SMC,
              bo pokazuje na raz: powierzchnię (zielona linia), wektor pole
              (strzałki — czerwone gdy <M tex="s > 0" />, niebieskie gdy{" "}
              <M tex="s < 0" />
              ), trajektorię (niebieska linia). Faza{" "}
              <em>reaching</em> to ruch z dowolnego punktu w stronę zielonej
              linii. Faza <em>sliding</em> to ruch po niej do origin.
            </p>
          </div>
          <SMCPhasePortrait />
        </section>

        {/* §8 higher-dim */}
        <section id="higher-dim" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>8. Większe układy — MIMO i wyższe wymiary</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Dla 2D mieliśmy linię (manifold 1D)
              w przestrzeni 2D. Dla cart-pole'a (4D stan, 1 wejście)
              mamy <em>hiperpłaszczyznę</em> 3D w 4D — trudniejsze do
              narysowania, ale ten sam pomysł. Dla manipulatora 6 DOF z
              6 wejściami — 6 osobnych powierzchni, jedna na każdy
              przegub.
            </div>

            <p>
              Reguła ogólna: dla planta n-D z m wejściami, projektujemy m
              powierzchni ślizgowych. Manifold <M tex="\mathcal{S}" />{" "}
              jest <M tex="(n-m)" />-wymiarowy. Na nim dynamika redukuje
              się z n do <M tex="(n-m)" />.
            </p>

            <h3>Cart-pole — 4D stan, 1 wejście</h3>
            <p>
              Stan: <M tex="[x, \dot x, \theta, \dot\theta]" />. Wejście:
              siła na wózek. Wybór powierzchni:
            </p>
            <MathBlock tex="s = c_1 x + c_2 \dot x + c_3 \theta + c_4 \dot\theta." />
            <p>
              Wagi <M tex="c_i" /> projektuje się tak, żeby na{" "}
              <M tex="s = 0" /> dynamika redukowana (3D) była stabilna.
              Standardowo: rozwiązuje się redukowane DARE.
            </p>

            <h3>Manipulator 6 DOF</h3>
            <p>
              6 osobnych powierzchni{" "}
              <M tex="s_i = \dot e_i + \lambda_i e_i" />, po jednej dla
              każdego przegubu. Mogą być sprzężone (w niektórych
              konstrukcjach <M tex="s_i" /> zawiera pochodne sąsiednich
              przegubów). Klasyczne podejście: dekoupling przez
              transformację do postaci kanonicznej.
            </p>

            <p className="text-[var(--muted)]">
              Pełny formalizm: Edwards & Spurgeon rozdz. 4–5. Praktyka
              robotyczna: Slotine & Li „Applied Nonlinear Control"
              rozdz. 7.
            </p>
          </div>
        </section>

        {/* §9 chattering */}
        <section id="chatter" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>9. Chattering — cena nieciągłości</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Wyobraź sobie kierowcę autobusu,
              który w fazie sliding ciągle wciska gaz i hamulec na
              przemian, kilkanaście razy na sekundę, żeby utrzymać
              precyzyjnie tempo. Średnio jadą zgodnie z planem, ale
              pasażerowie czują wszystkie szarpnięcia, zużywają się
              klocki hamulcowe i tłoki silnika. To chattering w SMC —
              uboczny efekt nieciągłości <M tex="\mathrm{sgn}(s)" />.
            </div>

            <h3>Trzy źródła</h3>
            <ol>
              <li>
                <strong>Próbkowanie cyfrowe.</strong> Kontroler aktualizuje
                się co <M tex="T_s" /> (1–10 ms). Nie może przełączyć
                dokładnie w momencie, gdy <M tex="s" /> przechodzi przez
                zero — przegapia o ułamek dt. Skutek: trajektoria oscyluje
                w paśmie <M tex="|s| \sim \eta T_s/m" />.
              </li>
              <li>
                <strong>Pasmo aktuatora.</strong> Silnik, zawór,
                hydraulika nie zmienią siły z <M tex="+\eta" /> na{" "}
                <M tex="-\eta" /> natychmiast — mają skończone pasmo. Ten
                sam efekt co próbkowanie.
              </li>
              <li>
                <strong>Szum pomiarowy.</strong>{" "}
                <M tex="s = \dot e + \lambda e" /> liczone z pomiarów; każdy
                szumowy przeskok przez zero powoduje przełączenie.
              </li>
            </ol>

            <h3>Konsekwencje praktyczne</h3>
            <ul>
              <li>
                Mechaniczne: zużycie zaworów, wibracje łożysk, słyszalny
                gwizd silnika.
              </li>
              <li>
                Termiczne: szybkie przełączenia silnika generują straty I²R
                (podgrzewanie uzwojeń).
              </li>
              <li>
                Elektryczne: wysokie częstotliwości przełączania powodują
                EMI.
              </li>
            </ul>
            <p>
              Moduł 4 pokazuje 3 sposoby na to: boundary layer (saturacja
              zamiast sgn), super-twisting (drugiego rzędu SMC z gładkim u),
              terminal SMC.
            </p>
          </div>
          <ChatteringDiscretization />
        </section>

        {/* §10 kiedy */}
        <section id="kiedy" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>10. Kiedy SMC ma sens</h2>
            <p>
              Wybierz SMC, gdy spełnione <em>wszystkie</em> warunki:
            </p>
            <ol>
              <li>
                <strong>Plant ma matched uncertainty.</strong> Tarcie,
                niedokładność masy, niemodelowane momenty — typowo spełnia.
              </li>
              <li>
                <strong>Znamy ograniczenie zaburzenia</strong>{" "}
                <M tex="|d| \le D" />. Bez tego nie wybierzemy{" "}
                <M tex="\eta" />. Dla nieznanego — adaptive SMC (moduł 4).
              </li>
              <li>
                <strong>Aktuator i kontroler są szybkie.</strong> Próbkowanie
                kontrolera &gt; 100× szybsze niż dynamika planta. Wolny
                aktuator = chattering nie do zniesienia.
              </li>
              <li>
                <strong>Akceptujesz chattering</strong> lub używasz wariantu
                go eliminującego.
              </li>
              <li>
                <strong>Wymóg zbieżności w czasie skończonym.</strong> Dla
                regulacji bez deadline — PID wystarczy.
              </li>
            </ol>
            <p>
              Wybierz coś innego, gdy:
            </p>
            <ul>
              <li>
                <strong>Plant liniowy bez zaburzeń</strong> — LQR/MPC są
                optymalne, SMC daje mniej.
              </li>
              <li>
                <strong>Aktuator wolny</strong> (silnik z dużą inercją,
                hydraulika) — chattering byłby drastyczny.
              </li>
              <li>
                <strong>Niepewność unmatched</strong> — klasyczne SMC nie
                pomoże.
              </li>
              <li>
                <strong>Plant silnie zmienny w czasie</strong> — SMC ze
                stałymi parametrami zawodzi; lepiej Adaptive Control albo RL.
              </li>
            </ul>
          </div>
        </section>

        <section className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] px-5 py-4 text-sm leading-relaxed">
          <h3 className="text-base font-semibold mb-2">Lektury kanoniczne</h3>
          <ul className="ml-5 list-disc space-y-1 text-[var(--muted)]">
            <li>
              <strong>Utkin, „Sliding Modes in Control and Optimization"</strong>{" "}
              (1992) — kanon teorii sterowania ślizgowego z ZSRR.
            </li>
            <li>
              <strong>Edwards & Spurgeon, „Sliding Mode Control: Theory and
              Applications"</strong> (1998) — najbardziej dostępny kurs
              inżynierski z naciskiem na MIMO i observers.
            </li>
            <li>
              <strong>Slotine & Li, „Applied Nonlinear Control"</strong>{" "}
              (1991) rozdz. 7 — najlepsze pedagogicznie omówienie w
              kontekście robotyki.
            </li>
            <li>
              <strong>Shtessel, Edwards, Fridman, Levant „Sliding Mode
              Control and Observation"</strong> (2014) — nowoczesny przegląd
              z wariantami HOSM, super-twisting, observers.
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}
