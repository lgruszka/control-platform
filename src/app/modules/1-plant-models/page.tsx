import { ModuleHeader } from "@/components/ui/module-header";
import { MassSpringExplorer } from "@/components/plants/mass-spring-explorer";
import { CartPoleExplorer } from "@/components/plants/cart-pole-explorer";
import { DCMotorExplorer } from "@/components/plants/dc-motor-explorer";
import { Math as M, MathBlock } from "@/components/ui/math";

const TOC = [
  { id: "msd", title: "1. Mass-spring-damper — drugi rząd, dyssypatywny" },
  { id: "cartpole", title: "2. Cart-pole — czwarty rząd, niestabilny" },
  { id: "dcmotor", title: "3. Silnik DC — trzeci rząd, dwie skale czasu" },
  { id: "porownanie", title: "4. Porównanie — co trzeba wiedzieć dla każdego" },
];

export default function Module1() {
  return (
    <>
      <ModuleHeader slug="1-plant-models" />
      <div className="px-8 py-8 max-w-5xl space-y-12">
        <aside className="rounded-lg border-l-4 border-[var(--accent)] bg-[var(--accent-muted)] px-5 py-4 prose-ik max-w-none">
          <h3 className="!mt-0">Co to jest „plant"</h3>
          <p>
            W literaturze automatyki <strong>plant</strong> (z angielskiego —
            dosłownie <em>zakład</em>, <em>instalacja</em>) to{" "}
            <strong>obiekt sterowania</strong>: fizyczny system, którego
            zachowanie chcemy kształtować — silnik, reaktor chemiczny,
            manipulator, dron, układ ogrzewania. W polskich podręcznikach
            spotyka się też terminy <em>obiekt regulacji</em>,{" "}
            <em>obiekt sterowany</em> albo skrót <em>OS</em>; w praktyce
            inżynierskiej angielskie „plant" jest powszechnie używane bez
            tłumaczenia.
          </p>
          <p>
            Plant w sensie matematycznym to zwykle{" "}
            <strong>model dynamiczny</strong> — układ równań różniczkowych
            opisujących zależność wyjść <M tex="y" /> (mierzonych) od wejść{" "}
            <M tex="u" /> (sterowania) i zaburzeń <M tex="d" />. To, co
            kontroler „widzi", to właśnie ten model — wszystkie kolejne
            wyprowadzenia (PID, SMC, MPC) pracują na nim, nie na surowej
            fizyce. Stąd ten moduł: zanim zaczniemy projektować kontrolery,
            musimy umieć zapisać równania ruchu trzech archetypowych
            obiektów i rozumieć ich charakter (rząd, stabilność, liniowość,
            skale czasu).
          </p>
          <p className="!mb-0 text-[var(--muted)] text-[13px]">
            <strong>Konwencja</strong>: w tej platformie używamy „plant"
            jednolicie, żeby uniknąć przeskakiwania między tłumaczeniami w
            jednym akapicie. Tam, gdzie potrzebny jest precyzyjny polski
            odpowiednik (np. w opisach formalnych), piszemy{" "}
            <em>obiekt sterowania</em>.
          </p>
        </aside>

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
            Trzy plantów reprezentujących trzy archetypy: stabilny dyssypatywny
            drugiego rzędu, niestabilny mechaniczny czwartego rzędu, i
            elektromechaniczny trzeciego rzędu z separowanymi skalami czasu.
            Pozostałe moduły kursu używają tych samych modeli — tutaj zaczynamy
            od pełnego zrozumienia, czym sterujemy.
          </p>
        </nav>

        {/* §1 mass-spring-damper */}
        <section id="msd" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>1. Mass-spring-damper — drugi rząd, dyssypatywny</h2>
            <p>
              Najprostszy plant dydaktyczny: masa <M tex="m" /> na sprężynie o
              sztywności <M tex="k" />, z tłumikiem o współczynniku{" "}
              <M tex="c" />. Druga zasada dynamiki:
            </p>
            <MathBlock tex="m\,\ddot x + c\,\dot x + k\,x = u" />
            <p>
              W postaci stanowej (stan{" "}
              <M tex="\mathbf{x} = [x, \dot x]^\top" />, wejście <M tex="u" />,
              wyjście <M tex="y = x" />
              ):
            </p>
            <MathBlock tex="\dot{\mathbf{x}} = \begin{bmatrix} 0 & 1 \\ -k/m & -c/m \end{bmatrix}\mathbf{x} + \begin{bmatrix} 0 \\ 1/m \end{bmatrix} u, \qquad y = \begin{bmatrix} 1 & 0 \end{bmatrix}\mathbf{x}." />
            <p>
              Charakterystyczne wielkości: częstość naturalna{" "}
              <M tex="\omega_n = \sqrt{k/m}" /> i tłumienie{" "}
              <M tex="\zeta = c/(2\sqrt{mk})" />. Dla{" "}
              <M tex="\zeta < 1" /> układ jest niedotłumiony — odpowiedź skokowa
              oscyluje wokół wartości docelowej{" "}
              <M tex="x_{ss} = u_{step}/k" />. Dla <M tex="\zeta \ge 1" /> nie
              ma oscylacji.
            </p>
          </div>

          <MassSpringExplorer />
        </section>

        {/* §2 cart-pole */}
        <section id="cartpole" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>2. Cart-pole — czwarty rząd, niestabilny</h2>
            <p>
              Wahadło odwrócone na wózku: cztery stany{" "}
              <M tex="[x, \dot x, \theta, \dot\theta]" />, jedno wejście{" "}
              <M tex="u" /> (siła pozioma), dwa wyjścia{" "}
              <M tex="(x, \theta)" />. Niestabilna w pionie równowaga (
              <M tex="\theta = 0" />
              ) — bez sterowania wahadło spada, lokalna dynamika jest
              wykładnicza dla małych odchyleń.
            </p>
            <p>
              Wyprowadzenie z lagrangianu{" "}
              <M tex="L = T - V" />, gdzie energia kinetyczna obejmuje wkład
              wózka i pełną prędkość pozycji środka masy wahadła. Pełne
              równania:
            </p>
            <MathBlock tex="(M+m)\ddot x + m\ell\ddot\theta\cos\theta - m\ell\dot\theta^2\sin\theta = u" />
            <MathBlock tex="m\ell\ddot x \cos\theta + m\ell^2 \ddot\theta = m g \ell \sin\theta" />
            <p>
              Po rozwiązaniu względem <M tex="\ddot x, \ddot\theta" /> dostajemy
              układ nieliniowy. Dla projektowania kontrolerów linearyzujemy
              wokół równowagi pionowej (<M tex="\theta \to 0" />,{" "}
              <M tex="\sin\theta \to \theta" />, <M tex="\cos\theta \to 1" />,{" "}
              <M tex="\dot\theta^2 \to 0" />
              ):
            </p>
            <MathBlock tex="\dot{\mathbf{x}} = \underbrace{\begin{bmatrix} 0 & 1 & 0 & 0 \\ 0 & 0 & -mg/M & 0 \\ 0 & 0 & 0 & 1 \\ 0 & 0 & (M+m)g/(M\ell) & 0 \end{bmatrix}}_{A}\mathbf{x} + \underbrace{\begin{bmatrix} 0 \\ 1/M \\ 0 \\ -1/(M\ell) \end{bmatrix}}_{B} u" />
            <p>
              Wartości własne <M tex="A" /> dla{" "}
              <M tex="M=1, m=0.1, \ell=0.5" />: dwie zerowe (cart bez
              sprzężenia ma swobodny ruch translacyjny) i para{" "}
              <M tex="\pm \sqrt{(M+m)g/(M\ell)} \approx \pm 4.65" /> rad/s — z
              której dodatnia wskazuje niestabilność.
            </p>
            <p>
              Suwak poniżej kontroluje początkowy kąt <M tex="\theta_0" />.
              Symulacja dla <M tex="u = 0" /> pokazuje swobodny upadek wahadła
              w pełnym modelu nieliniowym vs. modelu zlinearyzowanym. Dla
              małych kątów modele się pokrywają; dla dużych — linearyzacja
              przewiduje wykładnicze rośnięcie kąta, podczas gdy fizyka
              utrzymuje go w przedziale <M tex="\pm \pi" /> (wahadło może się
              obrócić).
            </p>
          </div>

          <CartPoleExplorer />
        </section>

        {/* §3 silnik DC */}
        <section id="dcmotor" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>3. Silnik DC — trzeci rząd, dwie skale czasu</h2>
            <p>
              Pierwszy plant z <em>elektryką</em> w pętli. Trzy stany:{" "}
              <M tex="[\theta, \omega, i_a]" /> (kąt obrotu, prędkość, prąd
              twornika). Wejście: napięcie <M tex="V" />. Wyjście: zwykle{" "}
              <M tex="\omega" /> (sterowanie prędkościowe) lub <M tex="\theta" />{" "}
              (sterowanie pozycyjne).
            </p>
            <p>
              Model wynika z dwóch równań fizycznych. <em>Mechaniczne</em>{" "}
              (drugie prawo Newtona dla rotacji):
            </p>
            <MathBlock tex="J\,\dot\omega = K_t\, i_a - b\,\omega - \tau_{load}" />
            <p>
              gdzie <M tex="K_t" /> to stała momentowa (moment ∝ prąd),{" "}
              <M tex="b" /> tłumienie viscous, <M tex="\tau_{load}" /> moment
              obciążenia zewnętrzny. <em>Elektryczne</em> (prawo napięciowe
              Kirchhoffa wokół obwodu twornika):
            </p>
            <MathBlock tex="L\,\dot i_a = V - R\,i_a - K_e\,\omega" />
            <p>
              gdzie <M tex="R, L" /> to rezystancja i indukcyjność uzwojeń,{" "}
              <M tex="K_e\,\omega" /> to back-EMF (siła elektromotoryczna
              indukowana przez wirujący wirnik). W jednostkach SI{" "}
              <M tex="K_t = K_e" /> dla idealnego silnika.
            </p>
            <p>
              Dwie naturalne stałe czasowe: elektryczna{" "}
              <M tex="\tau_e = L/R" /> (zwykle ms) i mechaniczna{" "}
              <M tex="\tau_m = JR/(K_t K_e + bR)" /> (zwykle 100&nbsp;ms+).
              Gdy <M tex="\tau_e \ll \tau_m" />, można pominąć indukcyjność i
              uzyskać model pierwszego rzędu w <M tex="\omega" />. Suwak{" "}
              <M tex="L" /> poniżej pozwala zobaczyć przejście — przy małym{" "}
              <M tex="L" /> prąd ustala się natychmiast i ω rośnie czysto
              wykładniczo; przy dużym <M tex="L" /> dochodzi „elektryczne"{" "}
              opóźnienie.
            </p>
          </div>

          <DCMotorExplorer />
        </section>

        {/* §4 porównanie */}
        <section id="porownanie" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>4. Porównanie — co trzeba wiedzieć dla każdego</h2>
            <p>
              Trzy plant są reprezentantami trzech klas, które pojawiają się w
              kolejnych modułach kursu jako benchmarki:
            </p>
            <table>
              <thead>
                <tr>
                  <th>plant</th>
                  <th>rząd</th>
                  <th>stabilny w open-loop?</th>
                  <th>liniowy?</th>
                  <th>cel sterowania</th>
                  <th>moduły</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>mass-spring-damper</td>
                  <td>2</td>
                  <td>tak (dyssypatywny)</td>
                  <td>tak</td>
                  <td>regulacja pozycji do zadanej wartości</td>
                  <td>2 (PID), 3 (step response benchmark)</td>
                </tr>
                <tr>
                  <td>cart-pole</td>
                  <td>4</td>
                  <td>nie (równowaga niestabilna)</td>
                  <td>nie</td>
                  <td>stabilizacja wahadła w pionie + anchor wózka</td>
                  <td>3 (SMC), 5 (MPC), 6 (benchmark wszystkich)</td>
                </tr>
                <tr>
                  <td>silnik DC</td>
                  <td>3</td>
                  <td>tak (z tłumieniem)</td>
                  <td>tak (idealny)</td>
                  <td>tracking prędkości / pozycji</td>
                  <td>2 (PID kaskadowy), 8 (adaptive)</td>
                </tr>
              </tbody>
            </table>
            <p>
              Dla każdej klasy „dobry kontroler" oznacza co innego.
              Mass-spring-damper jest stabilny sam z siebie, więc <em>dowolne</em>{" "}
              ujemne sprzężenie zwrotne pomaga; pytanie tylko o jakość
              odpowiedzi (przeregulowanie, czas ustalania). Cart-pole bez
              sterowania spada — kontroler musi dostarczać <em>dodatnie</em>{" "}
              wzmocnienie żeby skompensować dynamikę dodatnich biegunów. Silnik
              DC ma łagodne dyssypatywne zachowanie, ale dynamika prądu jest
              dużo szybsza niż prędkości — typowo używa się{" "}
              <em>kaskady</em>: szybka pętla prądowa wewnątrz pętli prędkości
              wewnątrz pętli pozycji.
            </p>
            <h3>Co ten moduł NIE pokazuje</h3>
            <ul>
              <li>
                <strong>Tarcie statyczne i Coulomba</strong> — prawdziwe układy
                mechaniczne mają nieliniowe tarcie, które linearyzacja ignoruje.
                Dla cart-pole'a tarcie wózka o tor jest pomijalne tylko w
                warunkach laboratoryjnych.
              </li>
              <li>
                <strong>Ograniczenia aktuatora</strong> — silniki mają maksymalny
                moment, hydraulika maksymalne ciśnienie. Modele tu są ciągłe i{" "}
                <M tex="u \in \mathbb{R}" />; kontrolery z saturacją (np. MPC z
                ograniczeniami) traktują to formalnie.
              </li>
              <li>
                <strong>Niepewność parametrów</strong> — masa, sztywność,
                bezwładność znamy z tolerancją kilku procent. Kontrolery robust
                (SMC, H∞) projektowane są dla całej rodziny modeli, nie dla
                jednego.
              </li>
              <li>
                <strong>Pomiar — szum i opóźnienia</strong> — encoder rotor ma
                kwantyzację, IMU szum żyroskopowy, kamera latencję. Te efekty
                pojawią się przy projekcie obserwatorów (LQG, EKF) — poza
                zakresem aktualnego planu kursu.
              </li>
            </ul>
            <p>
              Modele tu zaprezentowane są <em>idealnymi</em> przybliżeniami,
              które wystarczą do projektu klasycznych kontrolerów. Każdy
              moduł, który ich używa, wskazuje wprost, jakie założenia
              upraszczające przyjmuje.
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
