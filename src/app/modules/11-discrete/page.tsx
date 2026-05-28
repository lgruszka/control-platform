import { ModuleHeader } from "@/components/ui/module-header";
import { AliasingDemo } from "@/components/discrete/aliasing-demo";
import { DiscretizationCompare } from "@/components/discrete/discretization-compare";
import { Math as M, MathBlock } from "@/components/ui/math";

const TOC = [
  { id: "po-co", title: "1. Po co dyskretność — komputer w pętli" },
  { id: "aliasing", title: "2. Twierdzenie Shannona i aliasing" },
  { id: "z-transform", title: "3. Transformata Z — narzędzie analizy" },
  { id: "dyskretyzacja", title: "4. Dyskretyzacja kontrolerów — Euler, Tustin, ZOH" },
  { id: "kwantyzacja", title: "5. Kwantyzacja — wpływ rozdzielczości" },
  { id: "ts-wybor", title: "6. Wybór częstotliwości próbkowania w praktyce" },
  { id: "embedded", title: "7. Specyfika implementacji embedded" },
];

export default function Module11() {
  return (
    <>
      <ModuleHeader slug="11-discrete" />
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
            Wszystkie kontrolery z modułów 2–10 były projektowane w czasie
            ciągłym. W rzeczywistości implementuje się je na komputerze —
            czyli dyskretnie. Ten moduł pokazuje, jakie pułapki czekają na
            implementatora i jak je obejść.
          </p>
        </nav>

        {/* §1 po co */}
        <section id="po-co" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>1. Po co dyskretność — komputer w pętli</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Wyobraź sobie kucharkę z budzikiem.
              Pomieszać zupę, sprawdzić temperaturę, dodać przyprawy —
              ale tylko gdy budzik zadzwoni (co minutę). Między
              dzwonkami zupa „leci sama". To jest dyskretne sterowanie:
              regulator widzi i decyduje tylko co T_s sekund, plant żyje
              w czasie ciągłym. Kluczowe pytanie: co minutę wystarczy?
              Co sekundę? Co minutę zupę można już spalić.
            </div>

            <p>
              Dlaczego dyskretne, skoro analogowe regulatory istnieją?
            </p>
            <ul>
              <li>
                <strong>Programowalność</strong> — zmiana kontrolera =
                zmiana kodu, nie elementu RC.
              </li>
              <li>
                <strong>Złożoność</strong> — algorytmy typu MPC z QP per
                krok wymagają komputera; analogowo niemożliwe.
              </li>
              <li>
                <strong>Diagnostyka</strong> — logowanie sygnałów,
                detekcja uszkodzeń, fault recovery.
              </li>
              <li>
                <strong>Standardyzacja</strong> — ten sam algorytm na
                różnych platformach sprzętowych.
              </li>
            </ul>
            <p>
              Cena: trzeba uważać. Złe próbkowanie wprowadza opóźnienia,
              zamienia stabilne planty w niestabilne, generuje aliasing.
              Te artefakty są <em>nieobecne</em> w analizie ciągłej i
              łatwo je przeoczyć.
            </p>
          </div>
        </section>

        {/* §2 aliasing */}
        <section id="aliasing" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>2. Twierdzenie Shannona i aliasing</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Filmując koła samochodu kamerą
              25 klatek/s, koła wyglądają jak obracające się{" "}
              <em>wstecz</em> przy pewnych prędkościach. To nie jest
              błąd kamery — to{" "}
              <strong>aliasing</strong>: gdy częstotliwość obrotu jest
              wyższa od f_s/2 (połowa klatek na sekundę), nie da się
              odróżnić obrotu rzeczywistego od obrotu wstecznego o niższej
              częstotliwości. Ta sama zasada rządzi próbkowaniem sygnałów
              w komputerze.
            </div>

            <p>
              <strong>Twierdzenie Shannona-Nyquista</strong> (1949): sygnał
              o paśmie <M tex="[0, f_{max}]" /> da się jednoznacznie
              odzyskać z próbek wtedy i tylko wtedy gdy:
            </p>
            <MathBlock tex="f_s > 2 f_{max}." />
            <p>
              Próbkowanie wolniejsze powoduje, że częstotliwości powyżej{" "}
              <M tex="f_s/2" /> składają się do pasma <M tex="[0, f_s/2]" /> — to{" "}
              <em>aliasing</em>. Każda częstotliwość <M tex="f_{sig}" />{" "}
              powyżej <M tex="f_s/2" /> wygląda jak fałszywa{" "}
              <M tex="f_{alias} = |f_{sig} - kf_s|" />, dla{" "}
              <M tex="k = \mathrm{round}(f_{sig}/f_s)" />.
            </p>
          </div>
          <AliasingDemo />
        </section>

        {/* §3 z-transform */}
        <section id="z-transform" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>3. Transformata Z — narzędzie analizy dyskretnej</h2>
            <p>
              Transformata Z jest dla układów dyskretnych tym, czym
              transformata Laplace'a dla ciągłych. Mapuje sekwencję czasową
              <M tex="\{x_k\}_{k \geq 0}" /> w funkcję zmiennej zespolonej:
            </p>
            <MathBlock tex="X(z) = \mathcal{Z}\{x_k\} = \sum_{k=0}^\infty x_k\, z^{-k}." />
            <p>
              Kluczowa własność: <strong>opóźnienie staje się dzieleniem
              przez z</strong>:
            </p>
            <MathBlock tex="\mathcal{Z}\{x_{k-1}\} = z^{-1} X(z)." />
            <p>
              Konsekwencja: równania różnicowe stają się algebraiczne, tak
              jak ODE staje się algebra po Laplace'ie. Plant dyskretny:
            </p>
            <MathBlock tex="y_{k+1} = a\, y_k + b\, u_k \;\Longleftrightarrow\; G(z) = \frac{b}{z - a}" />

            <h3>Stabilność w domenie Z</h3>
            <p>
              W domenie Laplace'a stabilność = bieguny w lewej
              półpłaszczyźnie (<M tex="\mathrm{Re}(s) < 0" />
              ). W domenie Z stabilność = bieguny wewnątrz{" "}
              <strong>koła jednostkowego</strong> (<M tex="|z| < 1" />
              ).
            </p>
            <p>
              Mapa <M tex="z = e^{sT_s}" /> łączy obie domeny. Lewa
              półpłaszczyzna s mapuje się na wnętrze koła jednostkowego z
              — granice stabilności są zgodne.
            </p>
            <h3>Częstotliwość w Z</h3>
            <p>
              Odpowiedź częstotliwościowa układu dyskretnego:{" "}
              <M tex="G(e^{j\omega T_s})" />. Ze względu na okresowość
              <M tex="e^{j\omega T_s}" /> ma <strong>okres</strong>{" "}
              <M tex="\omega = 2\pi/T_s" />, czyli pasmo Bode jest{" "}
              <em>ograniczone</em> do <M tex="[0, \pi/T_s]" /> = pasmo
              Nyquista. Powyżej tej granicy odpowiedź się <em>zwija</em>{" "}
              i powtarza — to algebraiczna manifestacja aliasingu.
            </p>
          </div>
        </section>

        {/* §4 dyskretyzacja */}
        <section id="dyskretyzacja" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>4. Dyskretyzacja kontrolerów — Euler, Tustin, ZOH</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Mając ciągłą formułę całki{" "}
              <M tex="I = \int e\,dt" />, musisz zaaproksymować ją w
              komputerze. Trzy klasyczne metody: <em>prostokąty
              lewe</em> (Euler forward), <em>prostokąty prawe</em> (Euler
              backward), <em>trapezy</em> (Tustin/bilinearna). Trapezy są
              dokładniejsze. Ten sam wybór dotyczy całego regulatora.
            </div>

            <h3>Trzy klasyczne metody</h3>
            <MathBlock tex="\textbf{Euler forward:}\quad s \leftrightarrow \frac{z - 1}{T_s} \quad\Leftrightarrow\quad z = 1 + sT_s" />
            <p>
              Najprostsza, ale <em>nie zachowuje stabilności</em>: stabilny
              biegun w lewej s-półpłaszczyźnie może mapować się POZA koło
              jednostkowe w z. Bezpieczna tylko dla małych T_s.
            </p>
            <MathBlock tex="\textbf{Euler backward:}\quad s \leftrightarrow \frac{z - 1}{T_s\, z} \quad\Leftrightarrow\quad z = \frac{1}{1 - sT_s}" />
            <p>
              Stabilna zawsze (mapa lewa półpłaszczyzna → wnętrze koła),
              ale wprowadza dodatkowe opóźnienie fazy.
            </p>
            <MathBlock tex="\textbf{Tustin (bilinear):}\quad s \leftrightarrow \frac{2}{T_s} \cdot \frac{z - 1}{z + 1}" />
            <p>
              Zachowuje stabilność, dokładniejszy O(T_s²), <em>najczęściej
              stosowana</em> w przemyśle. Z drobnym efektem zwanym{" "}
              <em>frequency warping</em>: częstotliwości w pobliżu Nyquista
              są nieliniowo skompresowane.
            </p>
            <MathBlock tex="\textbf{ZOH:}\quad G_d(z) = (1 - z^{-1})\,\mathcal{Z}\!\left\{\frac{G(s)}{s}\right\}" />
            <p>
              <em>Dokładny</em> ekwiwalent gdy plant rzeczywiście jest
              sterowany przez ZOH (typowo w embedded — sygnał u trzymany
              między próbkami). Wymaga obliczania transformaty Z planta.
            </p>
          </div>
          <DiscretizationCompare />
        </section>

        {/* §5 kwantyzacja */}
        <section id="kwantyzacja" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>5. Kwantyzacja — wpływ rozdzielczości</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Mierzysz temperaturę termometrem
              z dokładnością do 0.5°C. Twoje pomiary nigdy nie są{" "}
              <em>dokładne</em> — zawsze zaokrąglone do najbliższej
              kreski. Sterowanie oparte na takich pomiarach też ma swoje
              granice precyzji. To samo dla rozdzielczości DAC sterowania.
            </div>

            <p>
              Komputer pracuje na liczbach skończonej precyzji:
            </p>
            <ul>
              <li>
                <strong>ADC</strong> (analog-to-digital, na pomiarze) —
                np. 12-bit → 4096 poziomów. Najczęstsze rozdzielczości:
                10, 12, 16, 24 bity.
              </li>
              <li>
                <strong>DAC</strong> (digital-to-analog, na sterowaniu) —
                podobne wartości. Kwantyzacja sterowania bezpośrednio
                wpływa na trajektorię.
              </li>
              <li>
                <strong>Wewnętrzna arytmetyka</strong> — float32, float64,
                fixed-point. Wpływa na akumulację błędów w integratorze.
              </li>
            </ul>

            <h3>Efekty kwantyzacji</h3>
            <ol>
              <li>
                <strong>Limit cycles</strong> — drobne oscylacje wokół
                punktu pracy, bo regulator nie umie zaproponować idealnej
                wartości sterowania. Dla układu LTI z kwantyzacją w pętli
                może powstać self-oscylacja.
              </li>
              <li>
                <strong>Steady-state offset</strong> — gdy idealne
                sterowanie ustalone jest między dwoma poziomami DAC.
              </li>
              <li>
                <strong>Numerical drift</strong> — integrator akumulujący
                drobne błędy float może odjechać po wielu godzinach.
              </li>
            </ol>
            <p>
              <strong>Reguły kciuka</strong>: ADC powinien mieć rozdzielczość
              co najmniej 10× większą niż wymagana precyzja regulacji. DAC
              podobnie. Sygnały krytyczne (np. moment silnika) — fixed-point
              32-bit lub float64.
            </p>
          </div>
        </section>

        {/* §6 Ts wybor */}
        <section id="ts-wybor" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>6. Wybór częstotliwości próbkowania w praktyce</h2>

            <p>
              Wytyczne projektowe:
            </p>

            <h3>Reguła z domeny czasu</h3>
            <p>
              T_s powinno być znacznie mniejsze od dominującej stałej
              czasowej planta:
            </p>
            <MathBlock tex="T_s \lesssim \tau_{plant}/10 \quad (\text{minimum}) \;\text{ do }\; \tau_{plant}/100 \quad (\text{komfort})." />
            <p>
              Dla planta z τ = 1 s (np. silnik DC z bezwładnością) ⇒ T_s ≈
              10–100 ms. Dla planta z τ = 10 ms (szybki silnik) ⇒ T_s ≈
              0.1–1 ms.
            </p>

            <h3>Reguła z domeny częstotliwości</h3>
            <p>
              T_s wyznaczone przez pożądane pasmo regulatora:
            </p>
            <MathBlock tex="f_s \gtrsim 10 \cdot f_{bandwidth}." />
            <p>
              Regulator z pasmem 10 Hz ⇒ f_s ≈ 100 Hz, T_s ≈ 10 ms.
            </p>

            <h3>Reguła z punktu widzenia szumu</h3>
            <p>
              Jeśli szum pomiarowy ma znaczące widmo do f_n, wymagane
              próbkowanie f_s ≥ 2·f_n (Nyquist). Inaczej szum będzie
              aliasingowany do pasma roboczego.
              <strong>Anti-aliasing filter analogowy</strong> jest często
              koniecznością — odcina pasma &gt; f_s/2 przed próbkowaniem.
            </p>

            <h3>Tradeoff szybkość vs koszt</h3>
            <p>
              Zwiększenie f_s → szybszy procesor wymagany, więcej
              przerwań, większy pobór mocy w embedded. Bardzo wysokie f_s
              (1 MHz dla power electronics) wymagają dedykowanego
              sprzętu (FPGA, DSP).
            </p>

            <h3>Typowe częstotliwości w przemyśle</h3>
            <ul>
              <li>
                <strong>Procesowe</strong> (temperatura, ciśnienie):{" "}
                f_s = 0.1–10 Hz (sekundy do dziesiątek minut). Plant
                bardzo wolny.
              </li>
              <li>
                <strong>Sterowanie silnikami</strong> (prędkość): f_s =
                100–1000 Hz.
              </li>
              <li>
                <strong>Pozycjonowanie precyzyjne</strong> (CNC, druk 3D):
                f_s = 1–10 kHz.
              </li>
              <li>
                <strong>Power electronics</strong> (PWM, inwertery): f_s =
                10–100 kHz.
              </li>
              <li>
                <strong>Audio i wibroakustyka</strong>: f_s = 44.1–192 kHz.
              </li>
            </ul>
          </div>
        </section>

        {/* §7 embedded */}
        <section id="embedded" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>7. Specyfika implementacji embedded</h2>
            <p>
              Praktyczne pułapki dyskretnej implementacji, na które warto
              uważać:
            </p>

            <h3>Determinizm czasowy</h3>
            <p>
              Każdy krok regulatora musi zakończyć się przed kolejnym
              próbkowaniem. Algorytmy o niedeterministycznym czasie
              (alokacja pamięci, GC, dynamic dispatching) są wykluczone w
              real-time. Embedded code: statyczna alokacja, brak
              wskaźników, deterministyczne pętle.
            </p>

            <h3>Float vs fixed-point</h3>
            <p>
              MCU bez FPU (np. Cortex-M0) wykonuje float bardzo wolno.
              Dla szybkich pętli (PWM 100 kHz) stosuje się Q15 lub Q31
              fixed-point. Trzeba uważać na overflow przy akumulacji
              całek.
            </p>

            <h3>Wind-up integratora przy zmianie trybu</h3>
            <p>
              Gdy regulator przełącza się między trybami (manual ↔
              automatyczny, różne setpointy), integrator musi być
              <strong> bumpless</strong> — żadnych skoków u. Klasyczna
              technika: <em>bumpless transfer</em> z back-calculation albo
              resetowanie integratora do wartości aktualnego u.
            </p>

            <h3>Watchdogi i fail-safe</h3>
            <p>
              Gdy regulator zawiesza się (bug, freeze procesora), plant
              musi przejść w stan bezpieczny. Sprzętowy watchdog timer
              resetuje sterowanie do u = 0 (lub innej bezpiecznej
              wartości) gdy regulator nie odświeży go w terminie.
            </p>

            <h3>Skalowanie i przemienność</h3>
            <p>
              Algorytm zaprojektowany w SI musi działać też w jednostkach
              urządzenia: pozycja w „krokach enkodera", a nie metrach;
              moment w „PWM duty cycle %", a nie N·m. Stałe konwersji
              powinny być w jednym miejscu kodu, łatwo wymienne.
            </p>

            <h3>Logging dla debugu</h3>
            <p>
              Embedded debugging jest trudny: log bufor cykliczny,
              transmitancja przez UART, semihosting. Logowanie wszystkich
              istotnych sygnałów (e, u, I, D, y_meas, y_filtered) jest
              warte początkowej inwestycji.
            </p>

            <p className="text-[var(--muted)]">
              Pełne traktowanie: Åström & Wittenmark „Computer-Controlled
              Systems" (3rd ed., 1997) — kanon dyskretnej automatyki.
              Embedded-specific: Tilbury & Brogan „Adaptive Control for
              Real-Time Industrial Applications".
            </p>
          </div>
        </section>

        <section className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] px-5 py-4 text-sm leading-relaxed">
          <h3 className="text-base font-semibold mb-2">
            Co świadomie pomijam
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-[var(--muted)]">
            <li>
              <strong>Bezpośrednia synteza w domenie Z</strong> — projekt
              regulatora bezpośrednio z dyskretnego modelu plant, bez
              przechodzenia przez ciągłą domenę. Klasyczna metoda dla
              specyficznych zastosowań (kontrola wibracji, dead-beat
              control).
            </li>
            <li>
              <strong>Multi-rate systems</strong> — pętle wewnętrzne (prąd
              silnika 10 kHz) i zewnętrzne (pozycja 1 kHz) z różnymi T_s.
              Standardowe w industrial drives.
            </li>
            <li>
              <strong>Networked control</strong> — pomiary i sterowanie
              przez sieć z opóźnieniami i zgubionymi pakietami. Aktywne
              obszar badawczy.
            </li>
            <li>
              <strong>Event-triggered control</strong> — zamiast okresowego
              T_s, regulator aktualizuje się tylko gdy stan wyjdzie poza
              zadane progi. Oszczędne dla rozproszonych systemów.
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}
