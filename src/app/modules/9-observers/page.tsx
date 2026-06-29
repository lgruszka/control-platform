import { ModuleHeader } from "@/components/ui/module-header";
import { LuenbergerDemo } from "@/components/control/luenberger-demo";
import { KalmanDemo } from "@/components/control/kalman-demo";
import { NumericalExample } from "@/components/control/numerical-example";
import { Math as M, MathBlock } from "@/components/ui/math";

const TOC = [
  { id: "po-co", title: "1. Po co obserwator — gdy nie wiemy wszystkiego" },
  { id: "obserwowalnosc", title: "2. Obserwowalność — kiedy w ogóle da się estymować" },
  { id: "luenberger", title: "3. Obserwator Luenbergera — klasyk z 1964" },
  { id: "kalman", title: "4. Filtr Kalmana — optymalny pod szumem" },
  { id: "ekf", title: "5. EKF, UKF, particle filter — dla nieliniowych" },
  { id: "separation", title: "6. Separation principle — observer + controller razem" },
  { id: "smo-link", title: "7. Sliding mode observer i inne — gdzie szukać" },
];

export default function Module9() {
  return (
    <>
      <ModuleHeader slug="9-observers" />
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
            Większość kursowych regulatorów (LQR, MPC, SMC) zakłada
            <em> pełen dostęp do stanu</em>. W rzeczywistości mierzymy
            ułamek: enkoder daje pozycję ale nie prędkość, sensor IMU daje
            przyspieszenie ale nie pozycję, kamera daje obraz ale nie
            prędkość kątową. <strong>Obserwator stanu</strong> jest
            algorytmem, który z dostępnych pomiarów{" "}
            <em>rekonstruuje</em> brakujące zmienne.
          </p>
        </nav>

        {/* §1 motywacja */}
        <section id="po-co" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>1. Po co obserwator — gdy nie wiemy wszystkiego</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Wyobraź sobie kierowcę auta z
              zasłoniętym prędkościomierzem — widzi tylko, że jedzie. Z
              odczytów spidometra rowerowego (impulsy z koła co 50 cm)
              próbuje wnioskować o prędkości chwilowej. Pomiary są
              dyskretne i hałaśliwe, ale ma dobry model fizyczny: ile
              koło się obróci, taką drogę przejedzie. Jego mózg
              <em> łączy</em> pomiar z modelem żeby estymować prędkość.
              Dokładnie to robi obserwator stanu.
            </div>

            <p>
              Typowy plant dynamiczny:
            </p>
            <MathBlock tex="\dot x = A x + B u, \qquad y = C x." />
            <p>
              Stan <M tex="x \in \mathbb{R}^n" /> — wszystkie zmienne
              opisujące układ. Wyjście{" "}
              <M tex="y \in \mathbb{R}^m" /> — to, co mierzymy. Zwykle{" "}
              <M tex="m < n" />, czyli mierzymy <em>mniej</em> niż
              potrzebujemy do sterowania.
            </p>
            <p>
              <strong>Naiwne podejście — różniczkowanie</strong>: skoro
              mierzymy pozycję x₁, to prędkość x₂ = ẋ₁ można dostać przez
              numeryczne różniczkowanie. Pułapka: pomiar zawiera szum, a
              różniczka szumu jest <em>jeszcze bardziej</em> hałaśliwa.
              Pochodna nawet słabego szumu daje sygnał nieużywalny.
            </p>
            <p>
              <strong>Mądre podejście — observer</strong>: zbudować
              „kopię" planta w komputerze, która biegnie równolegle z
              rzeczywistością. Korzystamy z dwóch źródeł informacji:
            </p>
            <ol>
              <li>
                <strong>Model dynamiczny</strong>: skoro znamy{" "}
                <M tex="A, B" />, możemy całkować{" "}
                <M tex="\dot{\hat x} = A\hat x + Bu" /> i to też daje nam
                ewolucję stanu.
              </li>
              <li>
                <strong>Pomiar</strong>: dostajemy <M tex="y = Cx" /> w
                każdej chwili — możemy je porównać z{" "}
                <M tex="\hat y = C\hat x" /> i korygować estymatę jeśli
                są rozbieżne.
              </li>
            </ol>
            <p>
              Klasyczna struktura:
            </p>
            <MathBlock tex="\dot{\hat x} = \underbrace{A\hat x + Bu}_{\text{symulacja modelu}} + \underbrace{L(y - C\hat x)}_{\text{korekta z pomiaru}}" />
            <p>
              Pierwszy człon — <em>predykcja</em> z modelu. Drugi —{" "}
              <em>aktualizacja</em> z pomiaru, ważona przez wzmocnienie{" "}
              <M tex="L" />. Każdy obserwator (Luenberger, Kalman, EKF,
              SMO) ma tę strukturę; różnią się tylko sposobem doboru{" "}
              <M tex="L" />.
            </p>
          </div>
        </section>

        {/* §2 obserwowalność */}
        <section id="obserwowalnosc" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>2. Obserwowalność — kiedy w ogóle da się estymować</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Wyobraź sobie pokój z lampką i
              wentylatorem. Mierzysz tylko prąd całkowity. Lampka pobiera 100
              W, wentylator 30 W. Jeśli prąd = 130 W — może to być oboje
              włączone, albo lampka + lekko działający wentylator z 30 W
              poboru — nie wiesz. Pomiar prądu <em>nie</em> jest
              wystarczający do rozróżnienia stanów. Plant jest{" "}
              <em>nieobserwowalny</em> z tym pomiarem.
            </div>

            <p>
              <strong>Obserwowalność</strong> = formalny warunek, że
              znajomość <M tex="y(t)" /> przez skończony czas wystarcza
              do wyznaczenia <M tex="x(t)" />. Kalman (1960) podał
              algebraiczny test.
            </p>
            <h3>Kryterium Kalmana</h3>
            <p>
              Układ <M tex="\dot x = Ax,\ y = Cx" /> jest obserwowalny
              wtedy i tylko wtedy gdy{" "}
              <strong>macierz obserwowalności</strong>:
            </p>
            <MathBlock tex="\mathcal{O} = \begin{bmatrix} C \\ CA \\ CA^2 \\ \vdots \\ CA^{n-1} \end{bmatrix}" />
            <p>
              ma rząd <M tex="n" /> (pełny rząd kolumnowy). Czyli kolumny{" "}
              <M tex="\mathcal{O}" /> rozpinają całą przestrzeń{" "}
              <M tex="\mathbb{R}^n" />.
            </p>
            <h3>Intuicja</h3>
            <p>
              <M tex="C" /> mówi: co bezpośrednio mierzymy. <M tex="CA" />{" "}
              mówi: co możemy <em>zobaczyć</em> przez pierwszą pochodną{" "}
              <M tex="\dot y" />. <M tex="CA^2" /> — przez drugą.
              Składanie pochodnych pomiaru ujawnia coraz więcej o
              ukrytych zmiennych. Jeśli ten ciąg „pokrywa" wszystkie n
              wymiarów stanu, układ jest obserwowalny.
            </p>
            <h3>Przykład: MSD z modułu 1</h3>
            <p>
              <M tex="A = \begin{pmatrix} 0 & 1 \\ -k/m & -c/m \end{pmatrix}" />
              ,{" "}
              <M tex="C = \begin{pmatrix} 1 & 0 \end{pmatrix}" /> (pomiar
              pozycji). <M tex="\mathcal{O} = \begin{pmatrix} C \\ CA \end{pmatrix} = \begin{pmatrix} 1 & 0 \\ 0 & 1 \end{pmatrix}" />{" "}
              — pełny rząd. Plant jest obserwowalny: można odzyskać
              prędkość z samego pomiaru pozycji.
            </p>
            <h3>Detectability — słabszy warunek</h3>
            <p>
              Nieobserwowalne nie zawsze znaczy „beznadziejne". Jeśli
              wszystkie nieobserwowalne mody są{" "}
              <em>stabilne</em> (zanikają same z siebie), plant jest{" "}
              <strong>detectable</strong>: te mody są nieistotne, a
              obserwator radzi sobie z resztą. Detectability to minimum,
              jakie wymagamy dla istnienia stabilnego obserwatora.
            </p>
            <p className="text-[var(--muted)]">
              Pełny formalizm: Antsaklis & Michel „Linear Systems"
              rozdz. 4; Khalil „Nonlinear Systems" rozdz. 7
              dla wersji nieliniowej (obserwowalność lokalna).
            </p>
          </div>
        </section>

        {/* §3 Luenberger */}
        <section id="luenberger" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>3. Obserwator Luenbergera — klasyk z 1964</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Wyobraź sobie dwóch biegaczy:
              jeden (plant) biegnie po prawdziwej trasie, drugi
              (observer) ma mapę i biegnie wzdłuż niej w wirtualnym
              świecie. Co kilka sekund pierwszy patrzy na siebie i podaje
              przez radio: „jestem przy drzewie X". Drugi sprawdza, gdzie
              <em> on by miał być</em> według mapy, i jeśli różnica jest
              duża — koryguje swój kurs (sam pchnie się trochę w stronę
              X). Po kilku takich poprawkach obaj biegacze są synchroniczni.
              Wzmocnienie tej korekty to L.
            </div>

            <p>
              Luenberger (1964) podał wzór:
            </p>
            <MathBlock tex="\dot{\hat x} = A\hat x + Bu + L(y - C\hat x)" />
            <p>
              Wybór <M tex="L" />: tak, by macierz dynamiki błędu{" "}
              <M tex="A - LC" /> miała wartości własne w zadanych
              miejscach (lewa półpłaszczyzna zespolona). Jest to{" "}
              <strong>dual problem</strong> do pole placement dla
              regulatora — używamy tych samych metod (Ackermann, Bass-Gura).
            </p>
            <h3>Dynamika błędu estymacji</h3>
            <p>
              Niech <M tex="\tilde x = x - \hat x" /> — błąd estymacji.
              Wtedy:
            </p>
            <MathBlock tex="\dot{\tilde x} = \dot x - \dot{\hat x} = (Ax + Bu) - (A\hat x + Bu + LC(x - \hat x)) = (A - LC)\,\tilde x." />
            <p>
              Linearny układ autonomiczny. Jeśli{" "}
              <M tex="A - LC" /> ma wszystkie wartości własne w lewej
              półpłaszczyźnie, <M tex="\tilde x \to 0" /> eksponencjalnie,
              niezależnie od warunku początkowego. Szybkość zbieżności
              kontrolujemy wyborem <M tex="L" />.
            </p>
          </div>
          <LuenbergerDemo />
        </section>

        {/* §4 Kalman */}
        <section id="kalman" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>4. Filtr Kalmana — optymalny pod szumem</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Wyobraź sobie dwa źródła
              informacji o swojej pozycji: GPS (pomiar, dokładność ±5 m)
              i licznik kroków + kompas (model, kumulujący błąd ~2% drogi).
              W każdej chwili masz dwie estymaty pozycji — która jest
              prawdziwa? Najlepsza odpowiedź: ważona kombinacja, gdzie
              waga zależy od pewności każdej. Po dłuższym chodzeniu
              błąd modelu rośnie, więc waga GPS rośnie. Tuż po GPS-fix,
              waga modelu rośnie (bo GPS zazwyczaj nie zmienia się
              szybciej niż chodzimy). Filtr Kalmana robi to automatycznie.
            </div>

            <p>
              Kalman (1960) wprowadził obserwator dla układu ze{" "}
              <em>znanym</em> szumem gaussowskim:
            </p>
            <MathBlock tex="x_{k+1} = A x_k + B u_k + w_k, \quad y_k = C x_k + v_k" />
            <MathBlock tex="w_k \sim \mathcal{N}(0, Q), \quad v_k \sim \mathcal{N}(0, R)." />
            <p>
              <M tex="Q" /> to kowariancja szumu procesowego (jak bardzo
              ufamy modelowi). <M tex="R" /> to kowariancja szumu pomiaru
              (jak bardzo ufamy sensorom). Filtr utrzymuje nie tylko
              estymatę średnią <M tex="\hat x" />, ale też pełną{" "}
              <strong>kowariancję</strong>{" "}
              <M tex="P = E[(x - \hat x)(x - \hat x)^T]" />. Kowariancja
              mówi: „jak pewna jest moja estymata, w którym kierunku
              jestem najbardziej niepewny".
            </p>
            <h3>Dwa kroki na sample</h3>
            <MathBlock tex="\textbf{predict:}\; \hat x \leftarrow A\hat x + Bu, \quad P \leftarrow APA^T + Q" />
            <MathBlock tex="\textbf{update:}\; K = PC^T(CPC^T + R)^{-1}, \quad \hat x \leftarrow \hat x + K(y - C\hat x), \quad P \leftarrow (I - KC)P" />
            <p>
              <M tex="K" /> = <strong>wzmocnienie Kalmana</strong> — jest
              dynamicznie wyliczane w każdej chwili z bieżącej{" "}
              <M tex="P" />. Dla układów stabilnych <M tex="P" /> zbiega
              do stanu ustalonego, wtedy <M tex="K" /> też się stabilizuje
              — to <em>steady-state Kalman filter</em>, z gainem K
              przedrobionym offline. Liczbowo to identyczne jak
              Luenberger z optymalnym L.
            </p>
            <h3>Optymalność</h3>
            <p>
              Filtr Kalmana <em>minimalizuje</em> błąd średniokwadratowy{" "}
              <M tex="E[\|x - \hat x\|^2]" /> pod założeniem
              gaussowskiego szumu. W tym samym ujęciu jest BLUE — Best
              Linear Unbiased Estimator. Bez założenia gaussowskiego{" "}
              <em>nadal</em> jest najlepszym liniowym estymatorem (choć
              nie globalnie najlepszym ze wszystkich nieliniowych).
            </p>
          </div>
          <KalmanDemo />

          <NumericalExample
            title="Skalarny Kalman — dwie iteracje krok po kroku"
            scenario={
              <span>
                Model: <M tex="x_{k+1} = a\,x_k + w_k" />,{" "}
                <M tex="y_k = c\,x_k + v_k" /> z <M tex="a = 1" />,{" "}
                <M tex="c = 1" />, <M tex="Q = 0{.}1" /> (proces),{" "}
                <M tex="R = 1" /> (pomiar). Inicjalizacja:{" "}
                <M tex="\hat x_0 = 0" />, <M tex="P_0 = 1" />. Pomiary:{" "}
                <M tex="y_1 = 1{.}2" />, <M tex="y_2 = 0{.}9" />.
              </span>
            }
          >
            <p>
              Iteracja Kalmana ma dwie fazy: <strong>predict</strong> (model
              dynamiki) i <strong>update</strong> (korekcja przez pomiar).
              Predict zwiększa wariancję (niepewność rośnie z czasem), update
              ją zmniejsza (pomiar przynosi informację).
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded border border-[var(--panel-border)] bg-[var(--panel)] px-3 py-2">
                <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--c-disturb)] mb-1.5">
                  k = 1 · predict
                </div>
                <div className="text-xs font-mono space-y-0.5">
                  <div><M tex="\hat x_{1|0} = a \hat x_0 = 1 \cdot 0 = 0" /></div>
                  <div><M tex="P_{1|0} = a^2 P_0 + Q = 1 + 0{.}1 = 1{.}1" /></div>
                </div>
              </div>
              <div className="rounded border border-[var(--panel-border)] bg-[var(--panel)] px-3 py-2">
                <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--c-measure)] mb-1.5">
                  k = 1 · update (y₁ = 1.2)
                </div>
                <div className="text-xs font-mono space-y-0.5">
                  <div><M tex="\nu_1 = y_1 - c \hat x_{1|0} = 1{.}2" /></div>
                  <div><M tex="S_1 = c^2 P_{1|0} + R = 2{.}1" /></div>
                  <div className="text-[var(--c-control)]">
                    <M tex="K_1 = P_{1|0} c / S_1 = 0{.}5238" />
                  </div>
                  <div><M tex="\hat x_{1|1} = 0 + 0{.}5238 \cdot 1{.}2 = 0{.}6286" /></div>
                  <div><M tex="P_{1|1} = (1 - K_1 c) P_{1|0} = 0{.}5238" /></div>
                </div>
              </div>
              <div className="rounded border border-[var(--panel-border)] bg-[var(--panel)] px-3 py-2">
                <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--c-disturb)] mb-1.5">
                  k = 2 · predict
                </div>
                <div className="text-xs font-mono space-y-0.5">
                  <div><M tex="\hat x_{2|1} = 1 \cdot 0{.}6286 = 0{.}6286" /></div>
                  <div><M tex="P_{2|1} = 0{.}5238 + 0{.}1 = 0{.}6238" /></div>
                </div>
              </div>
              <div className="rounded border border-[var(--panel-border)] bg-[var(--panel)] px-3 py-2">
                <div className="font-mono uppercase tracking-wider text-[10px] text-[var(--c-measure)] mb-1.5">
                  k = 2 · update (y₂ = 0.9)
                </div>
                <div className="text-xs font-mono space-y-0.5">
                  <div><M tex="\nu_2 = 0{.}9 - 0{.}6286 = 0{.}2714" /></div>
                  <div><M tex="S_2 = 0{.}6238 + 1 = 1{.}6238" /></div>
                  <div className="text-[var(--c-control)]">
                    <M tex="K_2 = 0{.}6238 / 1{.}6238 = 0{.}3841" />
                  </div>
                  <div><M tex="\hat x_{2|2} = 0{.}6286 + 0{.}3841 \cdot 0{.}2714 = 0{.}7329" /></div>
                  <div><M tex="P_{2|2} = (1 - 0{.}3841) \cdot 0{.}6238 = 0{.}3841" /></div>
                </div>
              </div>
            </div>
            <p className="text-xs text-[var(--muted)]">
              Obserwacja: <M tex="K" /> i <M tex="P" /> maleją — filtr coraz
              bardziej ufa swojej estymacie i mniej kolejnym pomiarom.
              Asymptotycznie zbiegają do steady-state (rozwiązanie DARE), na
              którym <M tex="K_\infty" /> jest stałe. Dla naszych parametrów
              steady-state <M tex="P_\infty \approx 0{.}3702" />,{" "}
              <M tex="K_\infty \approx 0{.}2702" /> (z równania DARE{" "}
              <M tex="P^2 = 0{.}1\,P + 0{.}1" />).
            </p>
          </NumericalExample>
        </section>

        {/* §5 EKF/UKF */}
        <section id="ekf" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>5. EKF, UKF, particle filter — dla nieliniowych</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Standardowy Kalman zakłada, że
              wszystko jest liniowe i rozkłady są gaussowskie. W praktyce
              prawie nic nie jest liniowe — manipulator z trygonometrią,
              wahadło z sin/cos. Trzy strategie podejścia:{" "}
              <em>linearyzuj wokół estymaty</em> (EKF — Extended Kalman
              Filter), <em>próbkuj wokół estymaty</em> (UKF — Unscented),{" "}
              <em>reprezentuj jako chmurę cząstek</em> (Particle Filter).
              Każde z innym kompromisem.
            </div>

            <h3>EKF — najprostsze podejście</h3>
            <p>
              Plant: <M tex="\dot x = f(x, u), \ y = h(x)" /> z gaussowskim
              szumem. Idea EKF: w każdym kroku <em>linearyzuj</em>{" "}
              <M tex="f, h" /> wokół bieżącej estymaty, potem stosuj
              klasyczne równania Kalmana:
            </p>
            <MathBlock tex="F_k = \frac{\partial f}{\partial x}\bigg|_{\hat x_k}, \quad H_k = \frac{\partial h}{\partial x}\bigg|_{\hat x_k}" />
            <MathBlock tex="\hat x_{k+1|k} = f(\hat x_k, u_k), \quad P_{k+1|k} = F_k P_k F_k^T + Q" />
            <p>
              + update krok jak w Kalmanie, z <M tex="H_k" /> zamiast{" "}
              <M tex="C" />.
            </p>
            <p>
              <strong>Plusy</strong>: prosty, identyczne wymagania jak
              Kalman + jacobiany. Standardowo używany w robotyce (SLAM,
              estymacja orientacji z IMU), nawigacji (GPS+IMU fusion),
              ekonomii.
            </p>
            <p>
              <strong>Minusy</strong>: linearyzacja wokół estymaty wnosi
              błąd; jeśli plant jest mocno nieliniowy lub niepewność
              duża, EKF dryfuje albo dywerguje. Ekstremalny przypadek:
              gdy <M tex="\hat x" /> daleko od prawdy, <M tex="F" /> jest
              wyliczony „w złym miejscu" — korekta idzie w złą stronę.
            </p>

            <h3>UKF — sigma points</h3>
            <p>
              Unscented Kalman Filter (Julier & Uhlmann 1997): zamiast
              linearyzować <M tex="f" />, propaguje{" "}
              <strong>specjalnie dobrany zestaw punktów</strong> (sigma
              points) przez nieliniową funkcję. Każdy punkt to przykład z
              rozkładu <M tex="N(\hat x, P)" />, po przejściu przez{" "}
              <M tex="f" /> reprezentuje nowy rozkład. Sigma points są
              dobrane analitycznie tak, że dokładnie reprezentują 2.
              moment (kowariancja) — bez przybliżenia.
            </p>
            <p>
              Zaleta UKF: dokładniejszy niż EKF dla mocno nieliniowych{" "}
              <M tex="f" />, koszt podobny (3 sigma + 1 = 4 punkty dla 2D,
              ogólnie 2n+1).
            </p>

            <h3>Particle filter — dowolne rozkłady</h3>
            <p>
              Kiedy szum nie jest gaussowski (np. bias kamery, drop GPS,
              multi-modal probability) — sigma points nie wystarczą.
              Particle Filter (Sequential Monte Carlo): reprezentujemy
              rozkład jako <strong>chmurę cząstek</strong> (N cząstek,
              każda z wagą). W każdym kroku: cząstki ewoluują przez{" "}
              <M tex="f" />, wagi aktualizujemy zgodnie z prawdopodobieństwem
              pomiaru, resamplujemy.
            </p>
            <p>
              Plusy: dowolne nieliniowości, dowolne rozkłady. Minusy:
              koszt obliczeniowy O(N) per sample, dobór N nietrywialny
              (typowo 100–10000), <em>particle degeneracy</em> (kilka
              cząstek absorbuje całą wagę).
            </p>
            <h3>Kiedy co</h3>
            <table>
              <thead>
                <tr>
                  <th>filtr</th>
                  <th>złożoność</th>
                  <th>kiedy stosować</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Linear Kalman</td>
                  <td>O(n³) per step</td>
                  <td>plant liniowy, szum gaussowski</td>
                </tr>
                <tr>
                  <td>EKF</td>
                  <td>O(n³)</td>
                  <td>łagodnie nieliniowy plant, szum gauss</td>
                </tr>
                <tr>
                  <td>UKF</td>
                  <td>O(n³)</td>
                  <td>silnie nieliniowy plant, szum gauss</td>
                </tr>
                <tr>
                  <td>Particle Filter</td>
                  <td>O(N·n) per step, N&gt;&gt;n</td>
                  <td>dowolnie nieliniowy plant, dowolny szum</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* §6 separation principle */}
        <section id="separation" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>6. Separation principle — observer + controller razem</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Wyobraź sobie pilota lecącego we
              mgle. Wpierw używa instrumentów żeby zorientować się gdzie
              jest (observer). Potem decyduje, jak skorygować kurs
              (controller). Te dwie czynności są <em>logicznie
              niezależne</em> — pilot najpierw ufa instrumentom, potem
              ufa swojej decyzji. Separation principle mówi, że taki
              podział jest <em>matematycznie poprawny</em> dla układów
              liniowych: można zaprojektować estymator i regulator
              osobno, a połączony układ będzie stabilny.
            </div>

            <h3>Twierdzenie o separacji (LQG)</h3>
            <p>
              Dla układu liniowego z gaussowskim szumem:
            </p>
            <ol>
              <li>
                Zaprojektuj <strong>regulator</strong>{" "}
                <M tex="u = -K\hat x" /> tak, jakbyś znał stan idealnie
                (LQR z DARE);
              </li>
              <li>
                Zaprojektuj <strong>obserwator</strong> Kalmana
                niezależnie;
              </li>
              <li>
                Złóż: <M tex="u = -K\hat x" />, gdzie <M tex="\hat x" />{" "}
                pochodzi z observera.
              </li>
            </ol>
            <p>
              Dynamika układu zamkniętego ma wartości własne{" "}
              <em>będące unią</em>: wartości własne regulatora{" "}
              <M tex="A - BK" /> i obserwatora <M tex="A - LC" />. Oba
              ustawione osobno = stabilne, więc kombinacja też. Ten
              wynik nazywa się <strong>LQG</strong> (Linear-Quadratic-Gaussian).
            </p>
            <p>
              W praktyce: zaprojektuj LQR (jakbyś miał pełen stan),
              zaprojektuj filtr Kalmana (jakbyś nie miał regulatora),
              złóż. Cała maszyneria liniowa działa.
            </p>

            <h3>Granice twierdzenia</h3>
            <p>
              Separation principle <strong>nie zachodzi</strong> dla
              nieliniowych układów w ogólności. Można zaprojektować EKF
              i nieliniowy regulator osobno, ale połączony układ nie
              musi być stabilny — interakcja dwóch nieliniowych
              dynamik może destabilizować. Dla pewnych klas układów
              (np. z odsprzężeniem przez wyjście) istnieją wyniki
              częściowej separacji.
            </p>
            <p>
              Dla SMO + SMC pokazaliśmy w module 4 §7, że separation
              zachodzi pod warunkami strukturalnymi (równość PB = C^T w
              klasycznej formie Walcotta-Żaka).
            </p>
            <p className="text-[var(--muted)]">
              Pełna teoria LQG: Kwakernaak & Sivan „Linear Optimal
              Control Systems" rozdz. 6. Nieliniowy przypadek: Khalil
              „Nonlinear Systems" rozdz. 14.
            </p>
          </div>
        </section>

        {/* §7 SMO + others */}
        <section id="smo-link" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>7. Sliding mode observer i inne — gdzie szukać</h2>
            <p>
              Dwa obserwatory pominięte w głównej narracji — bo
              omówione gdzie indziej w platformie albo wykraczają poza
              zakres bazowy:
            </p>

            <h3>Sliding mode observer (SMO)</h3>
            <p>
              Pełna sekcja w <a href="/modules/4-smc-smooth#observer" className="text-[var(--accent)] hover:underline">module 4 §7</a>{" "}
              z interaktywnym demem. SMO daje:
            </p>
            <ul>
              <li>
                <strong>Zbieżność w czasie skończonym</strong> wyjścia{" "}
                <M tex="C\hat x \to y" />, nie tylko asymptotyczną
              </li>
              <li>
                <strong>Rekonstrukcję zaburzenia</strong> — średnia
                wartość członu sgn w fazie sliding to dokładnie nieznane
                zaburzenie
              </li>
              <li>
                <strong>Robust gwarancje</strong> na ograniczone
                zaburzenia matched, w przeciwieństwie do Luenbergera i
                Kalmana które dają tylko trwałe biasy pod stałym
                zaburzeniem
              </li>
            </ul>

            <h3>High-gain observer</h3>
            <p>
              Klasyczna konstrukcja dla nieliniowych układów{" "}
              <M tex="\dot x = f(x, u),\ y = h(x)" /> w postaci
              kanonicznej (chain of integrators). Wzmocnienie{" "}
              <M tex="L" /> jest „bardzo duże" — sprawia, że dynamika
              błędu obserwatora jest szybsza niż dynamika planta, więc
              <em> dominuje</em> i estymata szybko zbiega. Plusy: prosty
              do projektu, gwarancje teoretyczne. Minusy: wzmacnia szum
              proporcjonalnie do gain (peaking phenomenon), wrażliwy na
              niemodelowane dynamiki.
            </p>

            <h3>Moving Horizon Estimation (MHE)</h3>
            <p>
              <em>Dualny</em> do MPC. Zamiast rozwiązywać rekurencyjne
              równania jak Kalman, MHE w każdej chwili rozwiązuje{" "}
              <em>problem optymalizacji</em>: znajdź taki ciąg{" "}
              <M tex="\hat x_0, \ldots, \hat x_N" /> i ciąg szumów{" "}
              <M tex="w_k" />, żeby najlepiej pasowały do ostatnich N
              pomiarów. To pozwala dodać ograniczenia (np.{" "}
              <M tex="x_k \in \mathcal{X}" />
              ) i pracować z nielinearnymi modelami w bezpiecznym
              setupie. Cena: koszt obliczeniowy — QP per krok, jak w MPC.
            </p>

            <h3>Disturbance observer (DOB)</h3>
            <p>
              Estymator <em>zaburzeń</em>, nie stanu. Rozszerzony plant{" "}
              <M tex="\dot x = Ax + Bu + B_d d" /> z dodatkową równą{" "}
              <M tex="\dot d = 0" /> (zaburzenie jest „stałe" w modelu).
              Standardowy obserwator (Luenberger, Kalman) na rozszerzonym
              stanie <M tex="[x; d]^T" /> dostarcza estymatę{" "}
              <M tex="\hat d" />, którą można odjąć od sterowania —
              feedforward kompensujący zaburzenie.
            </p>
            <p>
              DOB to industrial standard dla precyzyjnego pozycjonowania
              (CNC, dyski twarde): jakikolwiek nieznany moment
              obciążenia, tarcie suche, cogging moment silnika — DOB
              estymuje i kompensuje.
            </p>
          </div>
        </section>

        <section className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] px-5 py-4 text-sm leading-relaxed">
          <h3 className="text-base font-semibold mb-2">
            Lektury kanoniczne
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-[var(--muted)]">
            <li>
              <strong>Anderson & Moore, „Optimal Filtering"</strong>{" "}
              (1979) — kanon Kalmana i jego rozszerzeń.
            </li>
            <li>
              <strong>Simon, „Optimal State Estimation"</strong> (2006) —
              najlepszy dydaktyczny przegląd: Kalman, EKF, UKF, PF, H∞
              filtering, śmietanka.
            </li>
            <li>
              <strong>Thrun, Burgard, Fox „Probabilistic
              Robotics"</strong> (2005) — probabilistyczne podejście,
              szczególnie dla SLAM i lokalizacji.
            </li>
            <li>
              <strong>Edwards & Spurgeon, „Sliding Mode Control"</strong>{" "}
              (1998), rozdz. 6 — sliding mode observers.
            </li>
            <li>
              <strong>Kwakernaak & Sivan, „Linear Optimal Control
              Systems"</strong> (1972) — LQG i separation principle.
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}
