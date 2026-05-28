import { ModuleHeader } from "@/components/ui/module-header";
import { BoundaryLayerDemo } from "@/components/control/boundary-layer-demo";
import { SuperTwistingDemo } from "@/components/control/super-twisting-demo";
import { TerminalSMCDemo } from "@/components/control/terminal-smc-demo";
import { SMCComparison } from "@/components/control/smc-comparison";
import { PredefinedTimeDemo } from "@/components/control/predefined-time-demo";
import { SlidingModeObserverDemo } from "@/components/control/sliding-mode-observer-demo";
import { Math as M, MathBlock } from "@/components/ui/math";

const TOC = [
  { id: "boundary", title: "1. Boundary layer — sat zamiast sgn" },
  { id: "filippov", title: '2. Twierdzenie Filippova — co to znaczy „rozwiązanie ślizgowe"' },
  { id: "stwisting", title: "3. Super-twisting — drugiego rzędu SMC" },
  { id: "terminal", title: "4. Terminal SMC — zbieżność w czasie skończonym" },
  { id: "porownanie", title: "5. Porównanie 4 wariantów" },
  { id: "predefined", title: "6. Predefined-time SMC — zbieżność w zadanym czasie" },
  { id: "observer", title: "7. Sliding mode observer — robust estymator stanu" },
  { id: "extras", title: "8. Pozostałe warianty — HOSM, adaptive, output-feedback" },
];

export default function Module4() {
  return (
    <>
      <ModuleHeader slug="4-smc-smooth" />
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
            Klasyczny SMC z modułu 3 ma jeden wielki problem: chattering.
            Tutaj poznajemy trzy klasyczne sposoby na jego eliminację —
            każdy z innym kompromisem. Na końcu — porównanie obok siebie na
            tym samym scenariuszu.
          </p>
        </nav>

        <section className="prose-ik max-w-none">
          <h2>Mapa kompromisów</h2>
          <p>
            Wszystkie modyfikacje SMC, które tu rozważamy, można sklasyfikować
            wg dwóch wymiarów:
          </p>
          <table>
            <thead>
              <tr>
                <th>wariant</th>
                <th>precyzja w sliding</th>
                <th>chattering w u</th>
                <th>złożoność</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>klasyczny SMC</td>
                <td>idealna (s ≡ 0)</td>
                <td>bardzo duży</td>
                <td>najprostszy</td>
              </tr>
              <tr>
                <td>boundary layer</td>
                <td>ograniczona ~Φ/λ</td>
                <td>brak (wewnątrz pasma)</td>
                <td>jedna linia kodu</td>
              </tr>
              <tr>
                <td>super-twisting</td>
                <td>idealna asymptotycznie</td>
                <td>bardzo mały (sgn w v̇)</td>
                <td>+ jeden integrator</td>
              </tr>
              <tr>
                <td>terminal</td>
                <td>idealna w czasie skończonym</td>
                <td>średni (sgn w u)</td>
                <td>krzywa powierzchnia + singularity</td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* §1 */}
        <section id="boundary" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>1. Boundary layer — sat zamiast sgn</h2>
            <p>
              Najprostsza modyfikacja: w sąsiedztwie powierzchni{" "}
              <M tex="s = 0" /> zamień{" "}
              <M tex="\mathrm{sgn}(s)" /> na liniową funkcję{" "}
              <M tex="s/\Phi" />. Poza pasmem zachowanie identyczne jak
              klasyczny SMC; wewnątrz — sterowanie ciągłe i proporcjonalne
              do <M tex="s" />, więc bez przełączania.
            </p>
            <MathBlock tex="\mathrm{sat}(s/\Phi) = \begin{cases} \mathrm{sgn}(s), & |s| \ge \Phi \\ s/\Phi, & |s| < \Phi \end{cases}" />
            <p>
              Cena: trajektoria nie wraca już do <M tex="s = 0" /> dokładnie,
              tylko zatrzymuje się w pasie szerokości <M tex="\Phi" />.
              Odpowiada to błędowi <M tex="|e_{ss}| \sim \Phi/\lambda" />{" "}
              (na manifoldzie ė = -λe, więc gdy s utrzymuje się w paśmie,
              e oscyluje w pasie proporcjonalnym).
            </p>
          </div>
          <BoundaryLayerDemo />
        </section>

        {/* §2 */}
        <section id="filippov" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>
              2. Twierdzenie Filippova — co to znaczy „rozwiązanie ślizgowe"
            </h2>
            <p>
              Klasyczne SMC ma w sterowaniu funkcję{" "}
              <M tex="\mathrm{sgn}(s)" />, która jest nieciągła w <M tex="s = 0" />.
              Z punktu widzenia teorii równań różniczkowych pojawia się
              problem: dla nieciągłej prawej strony klasyczna definicja
              rozwiązania (ciągłej różniczkowalnej trajektorii) nie ma sensu.
              Co zatem w ogóle jest <em>rozwiązaniem</em>, gdy układ ślizga
              się po powierzchni <M tex="s = 0" />?
            </p>
            <p>
              Twierdzenie Filippova (1960) podaje konstruktywną odpowiedź.
              W każdym punkcie nieciągłości definiujemy <em>powłokę
              wypukłą</em> wszystkich możliwych pochodnych z otoczenia tego
              punktu. Trajektoria filippovska to absolutnie ciągła funkcja
              spełniająca różniczkowe inkluzje:
            </p>
            <MathBlock tex="\dot x(t) \in F(x(t)), \qquad F(x) = \mathrm{conv}\!\left\{\lim_{x'\to x, x'\in\mathcal{R}} f(x')\right\}." />
            <p>
              W praktyce dla SMC: gdy trajektoria osiąga <M tex="s = 0" />,
              filippovskie rozwiązanie to to, w którym <M tex="\dot s = 0" />{" "}
              <em>średnio</em> (bo sgn przełącza się nieskończenie szybko).
              Z tego warunku wynika tzw. <em>sterowanie równoważne</em>{" "}
              <M tex="u_{eq}" /> — jest to jedyna gładka wartość{" "}
              <M tex="u" />, która utrzymuje <M tex="s \equiv 0" />.
            </p>
            <p>
              Dla naszego planta i powierzchni <M tex="s = \dot e + \lambda e" />{" "}
              z modułu 3:
            </p>
            <MathBlock tex="u_{eq} = (c - \lambda m)\dot x + k x." />
            <p>
              To jest <em>matematyczne uzasadnienie</em>, dlaczego{" "}
              <M tex="u_{eq}" /> w naszym sterowniku ma taką a nie inną
              postać. Pełny sterownik to <M tex="u_{eq} + \eta\,\mathrm{sgn}(s)" />:
              część równoważna utrzymuje system na manifoldzie, część
              robust pcha go na manifold.
            </p>
            <p className="text-[var(--muted)]">
              Pomijam tu formalne dowody (wymagałyby teorii miary
              Lebesgue'a). Praktycznie ważne jest tylko: <strong>1)</strong>{" "}
              filippovskie rozwiązania <em>istnieją</em> dla SMC i są
              jednoznaczne pod naturalnymi założeniami; <strong>2)</strong>{" "}
              wzór na <M tex="u_{eq}" /> wynika z warunku <M tex="\dot s = 0" />,{" "}
              nie z hand-wavingu. Dalsze szczegóły: Utkin „Sliding Modes
              in Control and Optimization" rozdz. 2, lub Edwards & Spurgeon
              „Sliding Mode Control" rozdz. 1.4.
            </p>
          </div>
        </section>

        {/* §3 */}
        <section id="stwisting" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>3. Super-twisting — drugiego rzędu SMC</h2>
            <p>
              Algorytm Levanta z 1993 r. — zastępuje klasyczne{" "}
              <M tex="\eta\,\mathrm{sgn}(s)" /> w sterowaniu kombinacją
              dwóch składowych:
            </p>
            <MathBlock tex="u = u_{eq} - k_1 \sqrt{|s|}\,\mathrm{sgn}(s) + v, \qquad \dot v = -k_2\,\mathrm{sgn}(s)." />
            <p>
              Kluczowe: <M tex="\mathrm{sgn}(s)" /> występuje tylko w
              pochodnej <M tex="v" />, nie w <M tex="u" /> bezpośrednio.
              Całka funkcji znaku jest funkcją trójkątną — ciągłą. Więc{" "}
              <M tex="u(t)" /> jest ciągłe (Lipschitz), <em>mimo</em> że
              algorytm wewnętrznie wykorzystuje informację o znaku{" "}
              <M tex="s" />. To paradoksalna własność „drugiego rzędu" SMC:
              zarówno <M tex="s" /> jak i <M tex="\dot s" /> dążą do zera w
              czasie skończonym.
            </p>
            <p>
              Dowód zbieżności jest niełatwy — klasycznie używa się funkcji
              Lapunowa nieciągłej (Polyakov, Moreno) lub niegładkiej
              (homogeneity-based, Bernuau). Pomijam pełne wyprowadzenie;{" "}
              <em>warunek wystarczający</em> stabilności pod ograniczonym
              zaburzeniem <M tex="|d| \le D" /> to:
            </p>
            <MathBlock tex="k_2 > D, \qquad k_1 > \sqrt{2(k_2 + D)}." />
            <p>
              W praktyce <M tex="k_1 \approx 1.5\sqrt{D}" />,{" "}
              <M tex="k_2 \approx 1.1 D" /> dla małych <M tex="D" />, lub
              większe wartości dla większego marginesu.
            </p>
          </div>
          <SuperTwistingDemo />
        </section>

        {/* §4 */}
        <section id="terminal" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>4. Terminal SMC — zbieżność w czasie skończonym</h2>
            <p>
              Linear sliding daje zbieżność <em>asymptotyczną</em> na
              manifoldzie: <M tex="\dot e = -\lambda e \Rightarrow e(t) \propto e^{-\lambda t}" />.
              Nigdy ostro do 0. Terminal sliding zmienia powierzchnię na
              krzywą:
            </p>
            <MathBlock tex="s = \dot e + \lambda\,|e|^\alpha\mathrm{sgn}(e), \qquad 0 < \alpha < 1." />
            <p>
              Na <M tex="s = 0" />: <M tex="\dot e = -\lambda |e|^\alpha\mathrm{sgn}(e)" />.
              Rozwiązanie tego ODE schodzi do zera w czasie:
            </p>
            <MathBlock tex="t_c = \frac{|e_0|^{1-\alpha}}{\lambda(1-\alpha)}." />
            <p>
              Wykładnik <M tex="\alpha < 1" /> daje przyspieszenie zbieżności
              w okolicy zera (im mniejsze <M tex="|e|" />, tym większa
              względna pochodna). Cena: <M tex="\dot s" /> zawiera czynnik{" "}
              <M tex="|e|^{\alpha-1}" /> rozbieżny przy <M tex="e \to 0" />,
              co prowadzi do <em>singularity</em> w <M tex="u_{eq}" />. W
              praktyce stosuje się Nonsingular Terminal SMC (Feng, Yu, Man
              2002), gdzie struktura powierzchni jest tak dobrana, że
              singularity nie pojawia się. W naszej implementacji
              regularyzujemy <M tex="|e| \ge \epsilon = 10^{-2}" /> dla
              numerycznej stabilności.
            </p>
          </div>
          <TerminalSMCDemo />
        </section>

        {/* §5 */}
        <section id="porownanie" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>5. Porównanie 4 wariantów</h2>
            <p>
              Cztery sterowniki, ten sam plant (MSD z modułu 1), to samo
              zaburzenie <M tex="d(t) = 0.5\sin(8t)" />, ten sam scenariusz
              (skok <M tex="r = 1" /> w <M tex="t = 0" />, T = 4 s, dyskretny
              kontroler 5 ms). Tabelka pokazuje liczbowo, kto co kupuje za
              co.
            </p>
          </div>
          <SMCComparison />
        </section>

        {/* §6 predefined-time */}
        <section id="predefined" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>6. Predefined-time SMC — zbieżność w zadanym czasie</h2>
            <p>
              Dotychczasowe warianty SMC dają zbieżność w czasie{" "}
              <em>skończonym</em>, ale zależnym od warunku początkowego —
              dla większego <M tex="|s_0|" /> dłużej. Predefined-time SMC
              (PT-SMC, Polyakov 2012, Aldana-López et al. 2019) zmienia tę
              zależność: czas zbieżności jest{" "}
              <strong>parametrem projektowym</strong>{" "}
              <M tex="T_c" />, niezależnym od stanu początkowego.
            </p>

            <h3>Hierarchia własności zbieżności</h3>
            <table>
              <thead>
                <tr>
                  <th>typ stabilności</th>
                  <th>czas zbieżności</th>
                  <th>kontrolowalność T</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>asymptotyczna</td>
                  <td><M tex="t \to \infty" /></td>
                  <td>brak — pojęcie nie istnieje</td>
                </tr>
                <tr>
                  <td>wykładnicza</td>
                  <td><M tex="\propto e^{-\lambda t}" /></td>
                  <td>parametr <M tex="\lambda" /> kontroluje szybkość</td>
                </tr>
                <tr>
                  <td>skończony czas</td>
                  <td><M tex="T(x_0) < \infty" /></td>
                  <td>zależny od <M tex="x_0" /></td>
                </tr>
                <tr>
                  <td>fixed time</td>
                  <td><M tex="T \le T_{max}" /></td>
                  <td>niezależny od <M tex="x_0" />, ale wynikowy z gainów</td>
                </tr>
                <tr>
                  <td>predefined time</td>
                  <td><M tex="T \le T_c" /></td>
                  <td><strong>parametr</strong> w projekcie</td>
                </tr>
              </tbody>
            </table>

            <h3>Konstrukcja PT-SMC</h3>
            <p>
              Klasyczna konstrukcja Aldana-López et al. (2019) dla{" "}
              <M tex="\dot s = u + d" />, <M tex="|d| \le D" />:
            </p>
            <MathBlock tex="u = -\frac{1}{p\,T_c}\,|s|^{1-p}\mathrm{sgn}(s) - \frac{1}{(1-p)\,T_c}\,|s|^{1+p}\mathrm{sgn}(s) - K\,\mathrm{sgn}(s)" />
            <p>
              gdzie <M tex="p \in (0, 1)" />, <M tex="K > D" />.
            </p>
            <ul>
              <li>
                Pierwsza składowa <M tex="|s|^{1-p}" /> jest super-linearna
                wokół <M tex="s = 0" /> — przyspiesza zbieżność w okolicy
                origin.
              </li>
              <li>
                Druga składowa <M tex="|s|^{1+p}" /> jest sub-linearna —
                kontroluje zachowanie dla dużych <M tex="|s|" />.
              </li>
              <li>
                Trzecia <M tex="K\,\mathrm{sgn}(s)" /> kompensuje zaburzenie.
              </li>
            </ul>

            <h3>Górne ograniczenie czasu zbieżności</h3>
            <p>
              Dla powyższej konstrukcji można pokazać:
            </p>
            <MathBlock tex="t_{conv} \le \frac{T_c}{p\,(1-p)}." />
            <p>
              Przy <M tex="p = 1/2" />: <M tex="t_{conv} \le 4\,T_c" />.
              Współczynnik 4 wynika z konstrukcji; istnieją warianty z
              ostrzejszym ograniczeniem (Sánchez-Torres et al. 2018:{" "}
              <M tex="t \le T_c" /> dokładnie).
            </p>

            <h3>Zastosowania</h3>
            <ul>
              <li>
                <strong>Misje czasowe</strong> — drony bojowe, rakiety,
                pociski; wymóg „dotrzeć w 4 s" przy nieznanych zaburzeniach.
              </li>
              <li>
                <strong>Synchronizacja MAS</strong> — multi-agent systems;
                wszyscy roboty muszą zbiec do konsensu w tym samym czasie
                niezależnie od pozycji startowych.
              </li>
              <li>
                <strong>Fault recovery</strong> — gdy wykryto uszkodzenie,
                system musi wrócić do bezpiecznej trajektorii w
                gwarantowanym czasie.
              </li>
            </ul>
          </div>
          <PredefinedTimeDemo />
        </section>

        {/* §7 observer */}
        <section id="observer" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>7. Sliding mode observer — robust estymator stanu</h2>
            <p>
              Wszystkie poprzednie sterowniki SMC zakładały dostęp do{" "}
              <em>pełnego</em> stanu. W rzeczywistości typowo mamy tylko
              część stanu (np. encoder mierzy pozycję, ale nie prędkość).
              Tradycyjne rozwiązanie: <em>obserwator stanu</em> (Luenberger,
              filtr Kalmana). Problem: te klasyczne obserwatory mają błąd
              estymacji <em>asymptotyczny</em>, i pod zaburzeniem dają
              trwały bias.
            </p>

            <h3>Idea SMO</h3>
            <p>
              <strong>Sliding mode observer</strong> dodaje do struktury
              Luenbergera człon nieciągły wstrzyknięty <em>tym samym
              kanałem</em> co zaburzenie:
            </p>
            <MathBlock tex="\dot{\hat x} = A\,\hat x + B\,u + L\,(y - C\,\hat x) + B\,\nu, \qquad \nu = -\rho\,\mathrm{sgn}(y - C\,\hat x)." />
            <p>
              Pod warunkiem <M tex="\rho > \rho_*" /> (gdzie{" "}
              <M tex="|\xi| \le \rho_*" />, <M tex="\xi" /> to nieznane
              zaburzenie), SMO uzyskuje:
            </p>
            <ul>
              <li>
                <strong>Zbieżność w czasie skończonym</strong> wyjścia{" "}
                <M tex="C\,\hat x \to y" />.
              </li>
              <li>
                <strong>Zbieżność asymptotyczna</strong> nieobserwowanej
                części stanu, niezależnie od zaburzenia.
              </li>
              <li>
                <strong>Bonus</strong>: <em>średnia wartość</em>{" "}
                <M tex="\nu" /> w fazie sliding rekonstruuje samo
                zaburzenie. Tj. SMO daje „za darmo" estymator zaburzeń.
              </li>
            </ul>

            <h3>Walcott-Żak (1987) — pierwsza forma</h3>
            <p>
              Plant z dopasowanym zaburzeniem <M tex="\xi" />:
            </p>
            <MathBlock tex="\dot x = A\,x + B\,u + B\,\xi(t), \quad y = C\,x" />
            <p>
              Założenia: para <M tex="(A, C)" /> jest obserwowalna,
              istnieje <M tex="P > 0" /> i <M tex="L" /> takie, że{" "}
              <M tex="(A - LC)^T P + P(A - LC) < 0" /> oraz <M tex="PB = C^T" />{" "}
              (warunek macierzowy określający „matched" w sensie
              estymacji). Pod tymi warunkami obserwator z poprzedniej
              formuły konwerguje.
            </p>

            <h3>Edwards-Spurgeon (1994) — generalizacja</h3>
            <p>
              Klasyczna struktura Walcotta-Żaka jest ograniczona warunkiem{" "}
              <M tex="PB = C^T" />, który nie zachodzi dla większości
              planta. Edwards i Spurgeon zaproponowali transformację
              współrzędnych do <em>postaci kanonicznej obserwatora SMO</em>:
            </p>
            <MathBlock tex="z = T\,x \;\Rightarrow\; \dot z_1 = A_{11} z_1 + A_{12} z_2 + B_1 \xi, \;\; \dot z_2 = A_{21} z_1 + A_{22} z_2, \;\; y = z_1." />
            <p>
              W tej postaci <M tex="z_1 = y" /> (mierzone), <M tex="z_2" />{" "}
              (niemierzone). SMO wstrzykuje sgn-człon w równanie{" "}
              <M tex="\dot z_1" />, co prowadzi do sliding na{" "}
              <M tex="z_1 = \hat z_1" />, a następnie zastosowanie
              equivalent injection daje rekonstrukcję{" "}
              <M tex="z_2" />.
            </p>

            <h3>Output-feedback SMC</h3>
            <p>
              Połączenie SMO + SMC daje{" "}
              <strong>output-feedback SMC</strong>: pełny pipeline
              wyłącznie z mierzonych wyjść. Schemat:
            </p>
            <MathBlock tex="y \;\rightarrow\; \boxed{\text{SMO}} \;\rightarrow\; \hat x \;\rightarrow\; \boxed{\text{SMC}} \;\rightarrow\; u." />
            <p>
              Ważne: pojawia się tu interakcja między SMO a SMC. Dla
              poprawności potrzebne <em>twierdzenie o separacji</em> —
              dynamikę obserwatora można projektować niezależnie od
              kontrolera. Dla LTI-SMO twierdzenie zachodzi przy
              odpowiednich założeniach (Edwards & Spurgeon rozdz. 6); dla
              ogólnych konstrukcji nieliniowych — nie zawsze.
            </p>
          </div>
          <SlidingModeObserverDemo />
        </section>

        {/* §8 extras */}
        <section id="extras" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>8. Pozostałe warianty — HOSM, adaptive, output-feedback</h2>
            <p>
              Trzy obszary, których pełne wyłożenie wymaga osobnych modułów,
              ale warto wiedzieć że istnieją.
            </p>

            <h3>Higher-Order Sliding Modes (HOSM)</h3>
            <p>
              Klasyczne SMC wymusza <M tex="s = 0" />. Higher-order SMC
              wymusza dodatkowo <M tex="\dot s = 0, \ddot s = 0, \ldots, s^{(r-1)} = 0" />.
              Super-twisting (z §3) jest specjalnym przypadkiem r=2.
            </p>
            <p>
              Klasyfikacja Levant (1993, 2003):
            </p>
            <ul>
              <li>
                <strong>Twisting algorithm</strong> — drugiego rzędu, z
                czterema parametrami; bez singularity dla wszystkich{" "}
                <M tex="s" />, ale wymaga znajomości <M tex="\dot s" />.
              </li>
              <li>
                <strong>Super-twisting</strong> — drugiego rzędu, ciągłe{" "}
                <M tex="u" />, wymaga znajomości tylko <M tex="s" />. Stąd
                jest najczęściej stosowane.
              </li>
              <li>
                <strong>Quasi-continuous</strong> — uogólnienie na rząd r
                z prawem stałożalonym.
              </li>
              <li>
                <strong>Discontinuous integral</strong> — dyskontynuość
                nadal w pochodnej, sprowadzona do rzędu integratora.
              </li>
            </ul>
            <p>
              Wybór rzędu r wynika z dynamiki planta i pożądanej dokładności
              w sliding. Wyższy r = lepsza precyzja przy dyskretyzacji
              (chattering jest{" "}
              <M tex="\propto T_s^r" /> zamiast <M tex="T_s" />), ale
              wymaga znajomości większej liczby pochodnych <M tex="s" />.
            </p>
            <p className="text-[var(--muted)]">
              Lektura: Shtessel, Edwards, Fridman, Levant „Sliding Mode
              Control and Observation" (2014), rozdz. 4–5.
            </p>

            <h3>Adaptive SMC</h3>
            <p>
              Klasyczne SMC wymaga znajomości <em>górnego ograniczenia</em>{" "}
              <M tex="D" /> zaburzenia. Gdy <M tex="D" /> jest nieznane lub
              zmienne w czasie, używa się{" "}
              <strong>adaptive SMC</strong>: wzmocnienie{" "}
              <M tex="\eta" /> jest aktualizowane online tak, by zawsze
              było większe od bieżącego <M tex="|d|" />.
            </p>
            <p>
              Klasyczne prawo adaptacji (Plestan et al. 2010):
            </p>
            <MathBlock tex="\dot \eta = \begin{cases} K\,|s|, & |s| > \epsilon \\ 0, & |s| \le \epsilon \end{cases}" />
            <p>
              Gain rośnie tak długo, jak trajektoria jest poza pasem{" "}
              <M tex="\epsilon" /> wokół manifoldu. Po wejściu w pas —{" "}
              <M tex="\eta" /> się stabilizuje. Wartość ustalona{" "}
              <M tex="\eta" /> będzie dokładnie taka, jak potrzebna do
              kompensacji aktualnego zaburzenia.
            </p>
            <p>
              Wariant tego — <strong>barrier function adaptive SMC</strong>{" "}
              (Obeid et al. 2018) — dostosowuje <M tex="\eta" /> tak, że{" "}
              <M tex="|s|" /> nigdy nie przekracza ustalonego progu.
              Praktycznie eliminuje overshoot w fazie reaching.
            </p>

            <h3>Output-feedback SMC</h3>
            <p>
              Już omówione w §7. Krótko: kompozycja SMO i SMC. Główne
              tematy badawcze: warunki zbieżności pod redukowaną
              obserwowalnością, separation principle dla nieliniowych
              układów, robustność na unmatched zaburzenia.
            </p>

            <h3>Mapa terenu — co kiedy</h3>
            <table>
              <thead>
                <tr>
                  <th>scenariusz</th>
                  <th>wariant SMC</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>klasyczny problem regulatora, znane D</td>
                  <td>klasyczne SMC (moduł 3)</td>
                </tr>
                <tr>
                  <td>aktuator nie wytrzyma chatteringu</td>
                  <td>boundary layer (§1) lub super-twisting (§3)</td>
                </tr>
                <tr>
                  <td>wymóg zbieżności w czasie skończonym</td>
                  <td>terminal SMC (§4)</td>
                </tr>
                <tr>
                  <td>wymóg zbieżności w gwarantowanym czasie T_c</td>
                  <td>predefined-time SMC (§6)</td>
                </tr>
                <tr>
                  <td>nieznane ograniczenie zaburzenia</td>
                  <td>adaptive SMC (§8)</td>
                </tr>
                <tr>
                  <td>tylko część stanu mierzona</td>
                  <td>output-feedback SMC = SMO + SMC (§7)</td>
                </tr>
                <tr>
                  <td>plant wyższego rzędu, wymóg precyzji</td>
                  <td>HOSM (§8) — twisting, quasi-continuous</td>
                </tr>
                <tr>
                  <td>wykrywanie uszkodzeń</td>
                  <td>SMO + analiza ν_eq (§7)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] px-5 py-4 text-sm leading-relaxed">
          <h3 className="text-base font-semibold mb-2">
            Co świadomie pomijam
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-[var(--muted)]">
            <li>
              <strong>Higher-order SMC</strong> w pełnej ogólności
              (3., 4. rząd). Super-twisting to specjalny przypadek
              drugiego rzędu z polynomial homogeneity; uogólnienia
              (twisting, drift, prescribed convergence) wykraczają poza ten
              kurs.
            </li>
            <li>
              <strong>Adaptive SMC</strong> — kontrolery, które same
              dostrajają <M tex="\eta" /> w trakcie pracy, bez znajomości
              ograniczenia <M tex="D" />. Pojawia się w module 8 obok MRAC.
            </li>
            <li>
              <strong>Integral SMC</strong> — surface zawierająca człon
              całkujący, daje matched-disturbance rejection idealne nawet
              dla niezerowego <M tex="d" /> stałego.
            </li>
            <li>
              <strong>Continuous SMC</strong> przez <em>continuous twisting</em>{" "}
              (Levant 2007) — w pełni gładkie u i s, ale wymaga znajomości{" "}
              <M tex="\dot s" />, czyli pochodnej rzędu drugiego (nie
              zawsze mierzalnej).
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}
