import { ModuleHeader } from "@/components/ui/module-header";
import { PoleZeroInteractive } from "@/components/frequency/pole-zero-interactive";
import { ResonanceSecondOrder } from "@/components/frequency/resonance-second-order";
import { Math as M, MathBlock } from "@/components/ui/math";

const TOC = [
  { id: "po-co", title: "1. Po co domena częstotliwości" },
  { id: "laplace", title: "2. Transformata Laplace'a — intuicja" },
  { id: "transmitancja", title: "3. Transmitancja — od ODE do G(s)" },
  { id: "pole-zero", title: "4. Pole-zero map — interaktywny" },
  { id: "rezonans", title: "5. Drugi rząd — ζ, ω_n i rezonans" },
  { id: "bode-nyquist", title: "6. Bode i Nyquist — czytanie wykresów" },
  { id: "marginesy", title: "7. Marginesy wzmocnienia i fazy" },
  { id: "loop-shaping", title: "8. Loop shaping — projekt w domenie częstotliwości" },
];

export default function Module10() {
  return (
    <>
      <ModuleHeader slug="10-frequency" />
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
            Do tej pory pracowaliśmy w domenie czasu — równania
            różniczkowe, trajektorie, odpowiedzi skokowe. Klasyczna
            automatyka XIX/XX wieku patrzy na to samo z innego punktu
            widzenia: <em>domena częstotliwości</em>. Każda dynamika
            zostaje opisana <em>jednym wzorem</em> — transmitancją G(s)
            — i analizowana przez to, jak reaguje na sinusy różnych
            częstotliwości. Dla wielu zastosowań to dużo wygodniejsze
            niż rozwiązywanie ODE.
          </p>
        </nav>

        {/* §1 po co */}
        <section id="po-co" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>1. Po co domena częstotliwości</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Wyobraź sobie dwa sposoby
              opisania utworu muzycznego: (1) zapis nutowy — przebieg
              dźwięku w czasie, każdy ułamek sekundy ma swoją wysokość;
              (2) widmo częstotliwościowe — które tony występują, jak
              głośno, w jakich oktawach. Oba opisy są równoważne (FFT
              między nimi konwertuje), ale do różnych pytań lepszy jest
              inny. „Czy partia jest długa?" — łatwiej z nut. „Czy w
              utworze są skrzypce?" — łatwiej z widma. Domena czasu vs
              domena częstotliwości w sterowaniu to dokładnie ta sama
              dualność.
            </div>

            <p>
              W domenie czasu pytamy: <em>jak trajektoria układu wygląda
              w czasie?</em> Odpowiada na to ODE i symulacja. W domenie
              częstotliwości pytamy:{" "}
              <em>jak układ reaguje na sinusoidy różnych
              częstotliwości?</em> Odpowiada na to transmitancja G(jω).
            </p>
            <p>Po co druga droga? Trzy mocne argumenty:</p>
            <ol>
              <li>
                <strong>Stabilność</strong> jest natychmiastowo widoczna.
                Wystarczy spojrzeć gdzie są bieguny G(s) na płaszczyźnie
                zespolonej — w lewej półpłaszczyźnie = stabilne, w prawej
                = niestabilne. Nie trzeba symulować.
              </li>
              <li>
                <strong>Robustność</strong> kwantyfikowana przez margines
                wzmocnienia i fazy. Klasyczna automatyka miała w XX wieku
                praktyczne reguły „margines &gt; 6 dB i 45°" na długo
                przed H∞.
              </li>
              <li>
                <strong>Projektowanie</strong> regulatora przez{" "}
                <em>kształtowanie</em> krzywej Bode pętli otwartej — high
                gain w paśmie odrzucania zaburzeń, niski przy szumie. To
                bardzo intuicyjne i często prowadzi do prostszych regulatorów
                niż optymalizacja w domenie czasu.
              </li>
            </ol>
          </div>
        </section>

        {/* §2 laplace */}
        <section id="laplace" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>2. Transformata Laplace'a — intuicja</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Wyobraź sobie urządzenie, które
              dla każdej liczby zespolonej <M tex="s" /> mówi:{" "}
              <em>„jeśli wyślę do układu sygnał <M tex="e^{st}" />, co
              wyjdzie?"</em>. Transformata Laplace'a to mapa tej
              odpowiedzi. Dla różnych <M tex="s" /> dostajesz różne
              odpowiedzi: dla <M tex="s = j\omega" /> (czysto urojonego) to
              odpowiedź na sinusoidę o częstotliwości ω; dla{" "}
              <M tex="s = -a" /> (rzeczywistego ujemnego) — odpowiedź na
              wykładnik <M tex="e^{-at}" />. Cała informacja o dynamice
              kondensuje się w funkcji <M tex="G(s)" />.
            </div>

            <p>
              Formalnie:
            </p>
            <MathBlock tex="X(s) = \mathcal{L}\{x(t)\} = \int_0^\infty x(t)\, e^{-st}\, dt" />
            <p>
              Dla nas (inżynierów sterowania) liczy się jedno fundamentalne
              twierdzenie:{" "}
              <strong>pochodna w czasie staje się mnożeniem przez{" "}
              <M tex="s" /> w domenie Laplace'a</strong>:
            </p>
            <MathBlock tex="\mathcal{L}\{\dot x(t)\} = s\,X(s) - x(0)" />
            <p>
              Konsekwencja: równania różniczkowe stają się{" "}
              <em>algebraiczne</em>. Plant{" "}
              <M tex="m\ddot x + c\dot x + kx = u" /> w domenie Laplace'a
              (przy zerowych warunkach początkowych):
            </p>
            <MathBlock tex="(m s^2 + c s + k)\, X(s) = U(s) \;\Longrightarrow\; \frac{X(s)}{U(s)} = \frac{1}{m s^2 + c s + k}." />
            <p>
              Iloraz <M tex="X(s)/U(s)" /> to{" "}
              <strong>transmitancja</strong>{" "}
              <M tex="G(s)" /> — opisuje cały plant jako jedną funkcję
              zmiennej zespolonej.
            </p>
            <h3>Co zostało stracone, co zyskane</h3>
            <ul>
              <li>
                <strong>Stracone</strong>: warunki początkowe (zakładamy
                zerowe), liczy się tylko ustalony związek wejście-wyjście.
              </li>
              <li>
                <strong>Zyskane</strong>: ODE → algebra; superpozycja
                liniowych układów = mnożenie transmitancji.
              </li>
            </ul>
            <p>
              Pomijam pełną teorię (region zbieżności, własności,
              twierdzenie o wartości początkowej/końcowej) — w praktyce
              używamy Laplace'a głównie do <em>konstrukcji</em>{" "}
              <M tex="G(s)" />, a potem operujemy na G analizie
              częstotliwościowej.
            </p>
          </div>
        </section>

        {/* §3 transmitancja */}
        <section id="transmitancja" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>3. Transmitancja — od ODE do G(s)</h2>
            <p>
              Recepta:
            </p>
            <ol>
              <li>Zapisz ODE planta wokół punktu pracy.</li>
              <li>
                Przejdź do Laplace'a (każda pochodna = mnożenie przez{" "}
                <M tex="s" />, zakładając zerowe IC).
              </li>
              <li>
                Rozwiąż algebraicznie względem <M tex="Y(s)/U(s)" />.
              </li>
            </ol>

            <h3>Przykłady ze standardowych planta z modułu 1</h3>

            <p>
              <strong>MSD</strong>: <M tex="m\ddot x + c\dot x + kx = u" />:
            </p>
            <MathBlock tex="G_{MSD}(s) = \frac{1}{ms^2 + cs + k}" />

            <p>
              <strong>Silnik DC</strong> (od napięcia do prędkości,
              przyjmując że <M tex="L" /> mała):
            </p>
            <MathBlock tex="G_{DC}(s) = \frac{K_t}{(JR + bL)s + Rb + K_t K_e} \approx \frac{K_t/Rb}{(\tau_m s + 1)}" />

            <p>
              <strong>Cart-pole zlinearyzowany</strong> wokół pionu (z
              modułu 1):
            </p>
            <MathBlock tex="G_{\theta/u}(s) = \frac{-1}{M\ell s^2 - (M + m)g}" />
            <p>
              Zauważ: ten plant ma biegun w{" "}
              <M tex="s = +\sqrt{(M+m)g/(M\ell)}" /> — w{" "}
              <em>prawej półpłaszczyźnie</em>. Stąd niestabilność. Jeden
              spojrzenie na pole-zero map mówi o całej dynamice.
            </p>

            <h3>Bieguny, zera, wzmocnienie</h3>
            <p>
              Każda transmitancja w postaci wymiernej{" "}
              <M tex="G(s) = N(s)/D(s)" /> ma:
            </p>
            <ul>
              <li>
                <strong>Bieguny</strong> = pierwiastki mianownika{" "}
                <M tex="D(s) = 0" />. Te kontrolują <em>dynamikę</em>{" "}
                układu — ich położenie wyznacza, jak szybko trajektoria
                zbiega i czy oscyluje.
              </li>
              <li>
                <strong>Zera</strong> = pierwiastki licznika{" "}
                <M tex="N(s) = 0" />. Te kontrolują <em>natychmiastową
                reakcję</em> — wzmacniają niektóre częstotliwości, tłumią
                inne. Zera w prawej półpłaszczyźnie powodują „undershoot"
                (chwilowo trajektoria idzie w odwrotnym kierunku przed
                stabilizacją).
              </li>
              <li>
                <strong>Wzmocnienie</strong> K — skala. Mnoży całą
                odpowiedź przez stałą.
              </li>
            </ul>
          </div>
        </section>

        {/* §4 pole-zero interactive */}
        <section id="pole-zero" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>4. Pole-zero map — interaktywny</h2>
            <p>
              Najsilniejsza wizualizacja klasycznej automatyki. Bieguny
              są <strong>X</strong>-ami, zera są <strong>○</strong>-ami
              na płaszczyźnie zespolonej. Z ich pozycji można odczytać
              wszystko: stabilność (lewa półpłaszczyzna), tempo
              tłumienia (Re), częstość oscylacji (Im).
            </p>
            <p>
              Ten komponent pozwala <strong>przeciągać</strong> bieguny i
              zera myszką. Trzy widoki aktualizują się synchronicznie:
              pole-zero map, odpowiedź skokowa, Bode plot.
            </p>
          </div>
          <PoleZeroInteractive />
        </section>

        {/* §5 rezonans */}
        <section id="rezonans" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>5. Drugi rząd — ζ, ω_n i rezonans</h2>
            <p>
              Większość prawdziwych systemów sprowadza się lokalnie do
              układu drugiego rzędu z parą sprzężonych biegunów.
              Standardowa forma:
            </p>
            <MathBlock tex="G(s) = \frac{\omega_n^2}{s^2 + 2\zeta\omega_n s + \omega_n^2}" />
            <p>
              Dwa parametry mówią o wszystkim: <strong>ζ</strong>{" "}
              (tłumienie) i <strong>ω_n</strong> (częstość naturalna).
              Bieguny tej transmitancji:
            </p>
            <MathBlock tex="s_{1,2} = -\zeta\omega_n \pm \omega_n\sqrt{\zeta^2 - 1}" />
            <p>
              Dla <M tex="\zeta < 1" />: zespolone, układ niedotłumiony,
              oscylacje wygasające. Dla <M tex="\zeta \ge 1" />:
              rzeczywiste, układ nadtłumiony, brak oscylacji.
            </p>
            <p>
              Najbardziej dramatyczny efekt to{" "}
              <strong>rezonans częstotliwościowy</strong>: jeśli{" "}
              <M tex="\zeta < 1/\sqrt{2} \approx 0.707" />, w wykresie Bode
              pojawia się <em>peak</em> przy częstotliwości{" "}
              <M tex="\omega_{peak} = \omega_n\sqrt{1 - 2\zeta^2}" />.
              Sygnały o tej częstotliwości są wzmacniane — to jest klasyczny
              problem w konstrukcjach mechanicznych (mosty, budynki w
              trzęsieniu, kadłub statku w fali).
            </p>
          </div>
          <ResonanceSecondOrder />
        </section>

        {/* §6 bode + nyquist */}
        <section id="bode-nyquist" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>6. Bode i Nyquist — czytanie wykresów</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Bode plot pokazuje{" "}
              <em>jak bardzo</em> układ wzmacnia/tłumi i{" "}
              <em>z jakim opóźnieniem fazowym</em> reaguje na sinusy.
              Nyquist plot pokazuje to samo w formie krzywej w
              płaszczyźnie zespolonej — punkt po punkcie po wszystkich
              częstotliwościach. Bode jest dla projektowania, Nyquist
              dla analizy stabilności.
            </div>

            <h3>Co czytać z Bode</h3>
            <ul>
              <li>
                <strong>Niskie częstotliwości</strong> — jak układ reaguje
                na stałe sygnały (np. stałą referencję). Wysoki gain w
                niskich = dobre tracking, odrzucanie stałych zaburzeń.
              </li>
              <li>
                <strong>Średnie częstotliwości</strong> — tu jest{" "}
                <em>crossover frequency</em> ω_c (gdzie |G| = 0 dB).
                Ta częstotliwość wyznacza pasmo regulatora — szybkość
                reakcji.
              </li>
              <li>
                <strong>Wysokie częstotliwości</strong> — tłumienie szumu.
                Niskie wzmocnienie = filtruje szum pomiarowy.
              </li>
              <li>
                <strong>Nachylenie -20 dB/dec</strong> = jeden biegun
                pierwszego rzędu. <strong>-40 dB/dec</strong> = dwa
                bieguny. Reguła kciuka.
              </li>
              <li>
                <strong>Faza</strong> — opóźnienie reakcji. Przy{" "}
                <M tex="-180°" /> + dodatnia faza pętli otwartej = pętla
                zamknięta na granicy stabilności.
              </li>
            </ul>

            <h3>Co czytać z Nyquista</h3>
            <p>
              Krzywa Nyquista to <M tex="G(j\omega)" /> dla{" "}
              <M tex="\omega" /> od <M tex="-\infty" /> do{" "}
              <M tex="+\infty" />, narysowana w płaszczyźnie zespolonej.{" "}
              <strong>Kryterium Nyquista</strong>: pętla zamknięta jest
              stabilna wtedy i tylko wtedy gdy krzywa Nyquista pętli
              otwartej{" "}
              <em>nie okrąża punktu</em> <M tex="(-1, 0)" />.
            </p>
            <p>
              Bliskość krzywej do punktu <M tex="(-1, 0)" /> mierzy
              jak <em>blisko niestabilności</em> jesteśmy. Stąd
              koncepcje marginesu wzmocnienia i fazy w §7.
            </p>
          </div>
        </section>

        {/* §7 marginesy */}
        <section id="marginesy" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>7. Marginesy wzmocnienia i fazy</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Wyobraź sobie chodzenie po
              krawędzi przepaści. <em>Margines</em> = jak daleko jesteś od
              upadku. Gdy chodnik jest szeroki — margines duży, możesz
              odbijać się od ściany. Gdy wąski — każdy drgawek jest
              ryzykowny. Marginesy wzmocnienia i fazy mierzą dwa
              niezależne kierunki tego ryzyka.
            </div>

            <h3>Margines wzmocnienia (gain margin, GM)</h3>
            <p>
              Ile możemy zmienić wzmocnienie pętli{" "}
              <em>zanim układ stanie się niestabilny</em>?
            </p>
            <MathBlock tex="GM = \frac{1}{|G(j\omega_{180})|}, \quad \text{gdzie } \omega_{180}: \angle G(j\omega_{180}) = -180°" />
            <p>
              Znajdujemy częstotliwość, przy której faza pętli wynosi{" "}
              <M tex="-180°" />. Sprawdzamy wzmocnienie tam. Jeśli mniej
              niż 1 (mniej niż 0 dB), pętla zamknięta stabilna. GM mówi,
              ile razy wzmocnienie może urosnąć, zanim wpadnie w
              niestabilność. <strong>Reguła kciuka</strong>: GM ≥ 6 dB.
            </p>

            <h3>Margines fazy (phase margin, PM)</h3>
            <p>
              Ile dodatkowego opóźnienia fazy możemy wprowadzić zanim
              układ stanie się niestabilny?
            </p>
            <MathBlock tex="PM = 180° + \angle G(j\omega_c), \quad \text{gdzie } \omega_c: |G(j\omega_c)| = 1" />
            <p>
              Znajdujemy częstotliwość przecięcia 0 dB. Sprawdzamy fazę
              tam. PM = jak daleko jesteśmy od <M tex="-180°" />.{" "}
              <strong>Reguła kciuka</strong>: PM ≥ 45° (60° dla większego
              komfortu).
            </p>

            <h3>Co dają w praktyce</h3>
            <ul>
              <li>
                <strong>Robustność na opóźnienie</strong>: opóźnienie
                czasowe Δt wnosi opóźnienie fazy −ω·Δt. Max dopuszczalne
                opóźnienie ≈ PM / ω_c. PM 45° + ω_c 10 rad/s = max
                opóźnienie 78 ms.
              </li>
              <li>
                <strong>Robustność na mismatch</strong>: zmiana wzmocnienia
                modelu o ±GM nie destabilizuje pętli.
              </li>
              <li>
                <strong>Tłumienie odpowiedzi skokowej</strong>: PM ≈ 100·ζ
                dla układów drugiego rzędu. PM 45° ≈ ζ 0.45 — umiarkowane
                tłumienie.
              </li>
            </ul>
            <p>
              Dla każdej transmitancji w §4 sprawdź wartości w opisie
              presetu — pokazują GM, PM dla danej konfiguracji biegunów.
            </p>
          </div>
        </section>

        {/* §8 loop shaping */}
        <section id="loop-shaping" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>8. Loop shaping — projekt w domenie częstotliwości</h2>
            <p>
              <strong>Loop shaping</strong> to klasyczna metoda projektowa
              regulatora opracowana w XX wieku przez Bode'a, Nichoslsa,
              Hornowitza. Idea: zamiast minimalizować koszt jak LQR,
              <em> kształtujesz</em> krzywą Bode pętli otwartej{" "}
              <M tex="L(s) = K(s) \cdot G(s)" /> tak, by spełniła
              specyfikację częstotliwościową.
            </p>

            <h3>Cele projektowe na Bode</h3>
            <ul>
              <li>
                <strong>Niskie częstotliwości</strong>: |L| &gt;&gt; 1 (wysoki
                gain) — odrzucanie zaburzeń, tracking referencji. Dla{" "}
                <M tex="|L|^{-1}" /> = <em>sensitivity</em> S(s) — jak
                bardzo zaburzenia wpływają na wyjście.
              </li>
              <li>
                <strong>Średnie częstotliwości (~ω_c)</strong>: nachylenie
                ~ −20 dB/dec, faza nie za blisko −180°. Daje dobry margines.
              </li>
              <li>
                <strong>Wysokie częstotliwości</strong>: |L| &lt;&lt; 1 (niski
                gain) — tłumienie szumu pomiarowego. Dla{" "}
                <M tex="|L|/(1+|L|) \approx |L|" /> = <em>complementary
                sensitivity</em> T(s) — jak bardzo szum trafia w wyjście.
              </li>
            </ul>

            <h3>Klasyczne elementy projektowe</h3>
            <p>
              Loop shaping operuje konkretnymi <em>kompensatorami</em>:
            </p>
            <ul>
              <li>
                <strong>Lead</strong>{" "}
                <M tex="K_{lead}(s) = K\,(s + z)/(s + p), p > z" /> —
                dodaje fazę w paśmie, używany do zwiększenia PM.
              </li>
              <li>
                <strong>Lag</strong>{" "}
                <M tex="K_{lag}(s) = K\,(s + z)/(s + p), p < z" /> —
                podnosi gain dla niskich częstotliwości, używany do
                tracking.
              </li>
              <li>
                <strong>Lead-lag</strong> — kombinacja obu.
              </li>
              <li>
                <strong>Notch filter</strong>{" "}
                <M tex="(s^2 + \omega_0^2)/(s^2 + 2\zeta\omega_0 s + \omega_0^2)" />{" "}
                — eliminuje wąskie pasmo (np. częstotliwość rezonansowa
                konstrukcji mechanicznej).
              </li>
            </ul>

            <h3>Workflow projektanta loop shaping</h3>
            <ol>
              <li>Wyrysuj Bode planta G(s).</li>
              <li>Określ wymagania: tracking, robustność, szum.</li>
              <li>Wybierz częstotliwość crossover ω_c (zgodnie z
                wymaganą szybkością).</li>
              <li>
                Skoryguj fazę przez dodanie kompensatorów lead/lag aż
                osiągniesz PM ≥ 45°.
              </li>
              <li>
                Skoryguj gain dla niskich częstotliwości do tracking, dla
                wysokich do tłumienia szumu.
              </li>
              <li>Zweryfikuj odpowiedź skokową i Nyquist.</li>
            </ol>

            <p>
              Loop shaping ma kompromisy: jest bardziej{" "}
              <em>iteracyjny</em> niż LQR (kilka rund tuningu), ale daje{" "}
              <em>intuicję</em> która jest niezastąpiona przy debugowaniu
              dziwnego zachowania regulatora. Wielu praktyków po LQR/MPC
              i tak otwiera Bode żeby zrozumieć „dlaczego ten regulator
              tak się zachowuje".
            </p>
            <p className="text-[var(--muted)]">
              Pełna metodyka: Skogestad & Postlethwaite „Multivariable
              Feedback Control" rozdz. 2-3; Franklin, Powell, Emami-Naeini
              „Feedback Control of Dynamic Systems" rozdz. 6-7 dla
              klasycznego podejścia.
            </p>
          </div>
        </section>

        <section className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] px-5 py-4 text-sm leading-relaxed">
          <h3 className="text-base font-semibold mb-2">
            Co świadomie pomijam
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-[var(--muted)]">
            <li>
              <strong>Root locus</strong> — geometryczna metoda projektowania
              z parametrem K, klasyczna lat 50. Wykres jak bieguny pętli
              zamkniętej zmieniają się z K. Mniej używana dziś niż Bode.
            </li>
            <li>
              <strong>QFT</strong> (Quantitative Feedback Theory) —
              uogólnienie loop shaping dla planta z niepewnościami
              parametrycznymi, Horowitz.
            </li>
            <li>
              <strong>Nichols chart</strong> — wykres gain-phase z
              poziomicami |T| i |S|. Bardziej kompaktowy niż Bode + Nyquist
              osobno.
            </li>
            <li>
              <strong>Bandwidth, settling time tradeoffs</strong> w pełnej
              ogólności — relacje analityczne Bode'a (Bode integral, sensitivity
              integral, waterbed effect).
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}
