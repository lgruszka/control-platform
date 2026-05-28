import { ModuleHeader } from "@/components/ui/module-header";
import { ControllersMap } from "@/components/control/controllers-map";
import { ManualTank } from "@/components/control/manual-tank";
import { OpenVsClosed } from "@/components/control/open-vs-closed";
import { StepResponseMetrics } from "@/components/control/step-response-metrics";
import { CartPoleGallery } from "@/components/control/cart-pole-gallery";
import { Math as M, MathBlock } from "@/components/ui/math";

const TOC: { id: string; title: string }[] = [
  { id: "manualny", title: "1. Manualna regulacja zbiornika — po co automatyka" },
  { id: "open-vs-closed", title: "2. Otwarta pętla vs sprzężenie zwrotne" },
  { id: "wskazniki", title: '3. Co znaczy „dobrze sterować" — wskaźniki jakości' },
  { id: "mapa", title: "4. Klasyfikacja — mapa rodzin algorytmów" },
  { id: "zapowiedz", title: "5. Zapowiedź — sześć kontrolerów na cart-pole" },
];

export default function Module0() {
  return (
    <>
      <ModuleHeader slug="0-intro" />
      <div className="px-8 py-8 max-w-5xl space-y-12">
        {/* Spis treści — sekcje + status */}
        <nav className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] px-5 py-4">
          <div className="font-mono text-xs uppercase tracking-[0.15em] text-[var(--muted)] mb-3">
            Sekcje modułu
          </div>
          <ol className="space-y-1.5">
            {TOC.map((t) => (
              <li key={t.id} className="flex items-baseline gap-3 text-sm">
                <a
                  href={`#${t.id}`}
                  className="text-[var(--accent)] hover:underline"
                >
                  {t.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {/* §1 — manualna regulacja zbiornika */}
        <section id="manualny" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>1. Manualna regulacja zbiornika — po co w ogóle automatyka</h2>
            <p>
              Najlepszy argument za sterowaniem automatycznym to{" "}
              <em>spróbuj zrobić to sam</em>. Poniżej zbiornik z dopływem{" "}
              <M tex="q_{in}" />, regulowanym przez Ciebie suwakiem, i wypływem
              proporcjonalnym do <M tex="\sqrt{h}" /> (równanie Torricellego).
              Twoje zadanie: utrzymać poziom <M tex="h = r = 0.5" /> m przez
              30 sekund.
            </p>
            <MathBlock tex="\dot h \;=\; \frac{1}{A}\Big(q_{in}(t) \;-\; c(t)\,\sqrt{h}\Big), \qquad A = 1\,\mathrm{m^2}." />
            <p>
              Haczyk: <strong>współczynnik wypływu</strong> <M tex="c(t)" />{" "}
              nie jest stały. Zmienia się powoli sinusoidalnie —{" "}
              <M tex="c(t) = c_0 + c_1\sin(\omega t)" />, z{" "}
              <M tex="c_0 = 0.05" />, <M tex="c_1 = 0.02" />,{" "}
              <M tex="\omega = 0.4" /> rad/s. Ty tego nie widzisz; widzisz tylko
              skutek (poziom dryfuje, choć dopływ trzymasz stały). Po 30 s
              porównamy Twój całkowy błąd absolutny{" "}
              <M tex="\mathrm{IAE} = \int_0^T |h - r|\,dt" /> z wynikiem PID
              dostrojonego ręcznie pod identyczne zaburzenie.
            </p>
          </div>

          <ManualTank />

          <div className="prose-ik max-w-none">
            <h3>Dlaczego ten eksperyment ma sens</h3>
            <p>
              To nie jest test umiejętności manualnej — to{" "}
              <strong>argument informacyjny</strong>. Człowiek widzi tylko{" "}
              <em>poziom</em>, a nie <em>współczynnik wypływu</em>. Każda
              korekta dopływu trafia do układu z latencją obserwacyjno-decyzyjną
              rzędu 200 ms i jest dawkowana w skokach 0.001 m³/s. Regulator PID
              widzi błąd <M tex="e = r - h" /> co milisekundę i odpowiada
              gładko proporcjonalnie do błędu, jego całki i pochodnej. Różnica
              IAE rzędu 5–10× to nie magia — to przewaga pasma decyzyjnego i
              ciągłej akcji.
            </p>
            <p>
              W modułach 2–5 rozłożymy tę przewagę na czynniki pierwsze: P
              (proporcjonalność do błędu) → I (eliminacja błędu ustalonego) →
              D (kompensacja prędkości błędu) → SMC (gwarancja zbieżności
              nawet pod zaburzeniem) → MPC (uwzględnienie ograniczeń{" "}
              <M tex="0 \le q_{in} \le q_{\max}" /> w sposób optymalny).
            </p>
          </div>
        </section>

        {/* §2 — open-loop vs closed-loop */}
        <section id="open-vs-closed" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>2. Otwarta pętla vs sprzężenie zwrotne</h2>
            <p>
              Drugi argument za sterowaniem zwrotnym jest formalniejszy: gdy
              model jest dokładny, <em>sterowanie zaplanowane z góry</em>{" "}
              (open-loop / feedforward) wystarcza. Gdy nie jest — różnica
              wychodzi natychmiast. <strong>Plant</strong> (obiekt sterowania
              — patrz <a href="/modules/1-plant-models" className="text-[var(--accent)] hover:underline">moduł 1</a>):
              drugi rząd masa-sprężyna-tłumik.
            </p>
            <MathBlock tex="m\,\ddot x + c\,\dot x + k\,x = u + d, \qquad m=1\,\mathrm{kg},\; c=2\,\tfrac{\mathrm{Ns}}{\mathrm{m}},\; k=4\,\tfrac{\mathrm{N}}{\mathrm{m}}." />
            <p>
              Cel: pozycja <M tex="x" /> ma trafić w referencję{" "}
              <M tex="r = 1" /> m. Dwa identyczne planty stoją obok siebie:
            </p>
            <ul>
              <li>
                <strong>open-loop</strong> dostaje stały feedforward{" "}
                <M tex="u_{OL} = k\,r" />, idealnie wyliczony z modelu nominalnego.
                Bez sprzężenia. Nie wie, że istnieje wyjście.
              </li>
              <li>
                <strong>closed-loop</strong> dostaje feedforward + człon
                proporcjonalny:{" "}
                <M tex="u_{CL} = K_p (r - x) + k\,r" /> z <M tex="K_p = 8" />.
                Widzi <M tex="x" /> na bieżąco i koryguje błąd.
              </li>
            </ul>
            <p>
              Bez zaburzeń <em>oba</em> osiągają <M tex="r" />. Naciśnij
              „zaburz" w trakcie biegu — wstrzykniemy stałe zaburzenie siły{" "}
              <M tex="d = 3" /> N i zobaczymy, kto się utrzyma.
            </p>
          </div>

          <OpenVsClosed />

          <div className="prose-ik max-w-none">
            <h3>Matematyka błędu ustalonego</h3>
            <p>
              W stanie ustalonym <M tex="\ddot x = \dot x = 0" />, więc dla
              open-loop:
            </p>
            <MathBlock tex="k\,x_{ss} = u_{OL} + d = k\,r + d \;\Longrightarrow\; e_{ss}^{OL} = r - x_{ss} = -\frac{d}{k}." />
            <p>
              Błąd jest <em>liniowy</em> w zaburzeniu — dwa razy większe{" "}
              <M tex="d" /> daje dwa razy większy błąd. Dla closed-loop:
            </p>
            <MathBlock tex="k\,x_{ss} = K_p(r - x_{ss}) + k\,r + d \;\Longrightarrow\; e_{ss}^{CL} = -\frac{d}{k + K_p}." />
            <p>
              Błąd nadal niezerowy, ale pomniejszony{" "}
              <M tex="(k + K_p)/k" /> razy. Dla naszych liczb to{" "}
              <M tex="12/4 = 3\times" />. Większe <M tex="K_p" /> daje
              mniejszy błąd, ale za to ryzykuje niestabilność i większe
              przeregulowanie. Pełna eliminacja{" "}
              <M tex="e_{ss}" /> wymaga członu całkującego — to PID, moduł 2.
            </p>
          </div>
        </section>

        {/* §3 — wskaźniki jakości */}
        <section id="wskazniki" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>3. Co znaczy „dobrze sterować" — wskaźniki jakości</h2>
            <p>
              Mając regulator z § 2 możemy go ocenić tylko przy konkretnej{" "}
              <em>definicji jakości</em>. Cztery klasyczne wskaźniki dla
              odpowiedzi skokowej (krok referencji <M tex="r" /> z 0 do 1 w{" "}
              <M tex="t = 0" />):
            </p>
            <ul>
              <li>
                <strong>czas wzrostu</strong> <M tex="t_r" /> — od 10 % do 90 %
                wartości docelowej. Mówi „jak szybko reaguje".
              </li>
              <li>
                <strong>czas ustalania</strong> <M tex="t_s" /> — moment, od
                którego trajektoria pozostaje na trwałe w paśmie ±2 %{" "}
                <M tex="r" />. Mówi „jak szybko się uspokaja".
              </li>
              <li>
                <strong>przeregulowanie</strong>{" "}
                <M tex="M_p = (x_{max} - r)/r" /> — jak bardzo przeskoczył
                cel. Im wyższe, tym agresywniejszy, ale ryzykowniejszy
                (ograniczenia, kolizje).
              </li>
              <li>
                <strong>IAE</strong> <M tex="= \int_0^T |e|\,dt" /> — łączny
                błąd całkowity. Jedna liczba zamiast czterech, ale traci
                informację o profilu czasowym.
              </li>
            </ul>
            <p>
              Pociągnij suwakami i obserwuj <em>kompromis</em>: większe{" "}
              <M tex="K_p" /> skraca <M tex="t_r" />, ale zwiększa{" "}
              <M tex="M_p" /> i wymagane sterowanie. Większe tłumienie{" "}
              <M tex="c" /> tłumi oscylacje, ale wydłuża <M tex="t_s" />.
              Nie ma „najlepszych" parametrów — są tylko najlepsze pod{" "}
              <em>zadane wymagania</em>. To jest to, co uczy się dostrajać w
              kolejnych modułach.
            </p>
          </div>

          <StepResponseMetrics />

          <div className="prose-ik max-w-none">
            <h3>Skąd biorą się te wzory</h3>
            <p>
              Plant z § 2 z regulatorem P + feedforward daje układ zamknięty
              drugiego rzędu:
            </p>
            <MathBlock tex="m\,\ddot x + c\,\dot x + (k + K_p)\,x = (K_p + k)\,r." />
            <p>
              Jego częstość naturalna i tłumienie:
            </p>
            <MathBlock tex="\omega_n = \sqrt{\frac{k + K_p}{m}}, \qquad \zeta = \frac{c}{2\sqrt{m\,(k + K_p)}}." />
            <p>
              Klasyczne formuły dla układu drugiego rzędu (dla{" "}
              <M tex="\zeta < 1" />):
            </p>
            <MathBlock tex="M_p = \exp\!\left(-\frac{\pi\,\zeta}{\sqrt{1 - \zeta^2}}\right), \qquad t_s \approx \frac{4}{\zeta\,\omega_n}." />
            <p>
              Możesz porównać przewidywanie analityczne z odczytaną wartością z
              symulacji — w paśmie środkowym <M tex="\zeta \in (0.3, 0.8)" />{" "}
              zgodność jest na poziomie kilku procent. Gdy <M tex="\zeta > 1" />
              {" "}wzór na <M tex="M_p" /> traci sens (nie ma przeregulowania) i
              musisz odczytać <M tex="t_s" /> z dwóch eksponent superpozycji —
              symulacja w tym pomaga.
            </p>
          </div>
        </section>

        {/* §4 — mapa */}
        <section id="mapa" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>4. Klasyfikacja — mapa rodzin algorytmów</h2>
            <p>
              Tradycyjna taksonomia metod sterowania (klasyczne / nowoczesne,
              liniowe / nieliniowe) jest historyczna i nie pomaga w wyborze
              algorytmu pod konkretny problem. Bardziej praktyczne pytanie
              brzmi: <em>co wiem o obiekcie, jak chcę kształtować sygnał i czy
              parametry kontrolera mają się zmieniać w czasie</em>. To trzy
              osie poniższej mapy:
            </p>
            <ul>
              <li>
                <strong>oś X · informacja o plant</strong> — od{" "}
                <em>brak modelu</em> (PID dostraja się empirycznie), przez{" "}
                <em>liniowy</em> (LQR/MPC ze zlinearyzowanym układem), po{" "}
                <em>uczony</em> (RL z modelem zastępczym).
              </li>
              <li>
                <strong>oś Y · forma sygnału sterowania</strong> —{" "}
                <em>algebraiczna formuła</em> (PID, LQR), <em>przełączające</em>{" "}
                z funkcją <M tex="\mathrm{sign}(s)" /> (SMC), albo{" "}
                <em>wynik optymalizacji</em> rozwiązywanej online (MPC: QP per
                krok).
              </li>
              <li>
                <strong>oś Z · parametry w czasie</strong> — <em>stałe</em>{" "}
                (zaprojektowane raz), <em>adaptacyjne</em> (wolno aktualizowane
                online — MRAC, gain scheduling), albo <em>online learning</em>{" "}
                (RL, ILC z błędu poprzedniej iteracji).
              </li>
            </ul>
            <p>
              W kursie omawiamy 8 kontrolerów rozsianych po tej mapie (kropki
              wypełnione, klik → moduł). Pozostałe 10 to <strong>atlas</strong>{" "}
              — krótkie hasła w <code>/topics/&lt;slug&gt;</code> z paragrafem
              „co", paragrafem „kiedy" i odnośnikami do klasycznej literatury.
              Atlas jest punktem startowym dla studenta, który chce wyjść poza
              kurs, oraz miejscem, do którego trafiają hasła kandydujące do
              awansu na pełny moduł (oznaczone <span className="text-[#f59e0b]">★</span>).
            </p>
            <p>
              <strong>Domyślnie</strong> mapa rzutuje oś X (model) na poziom i
              oś Y (forma) na pion; oś Z (parametry) jest zakodowana stylem
              ramki kropki — ciągła = stałe, kreskowana = adaptacyjne, kropkowana
              = online learning. Trzy przyciski powyżej wykresu pozwalają
              zamienić, które dwie z trzech osi tworzą rzut.
            </p>
          </div>

          <ControllersMap />

          <div className="prose-ik max-w-none">
            <h3>Co wynika z położenia</h3>
            <p>
              Lewy-dolny róg domyślnego rzutu (model × forma) to PID, ILC i ESC
              — metody, które <em>nie wymagają jawnego modelu</em>. PID
              dostraja się empirycznie; ILC poprawia sygnał z próby na próbę;
              ESC sonduje kosztową hiperpowierzchnię modulacją sinusoidalną.
              Wspólny mianownik: brak modelu = brak gwarancji optymalności,
              ale praktyczna odporność na drobne mismatchy.
            </p>
            <p>
              Środek-góra to MPC (i LQR jako jego graniczny przypadek): wymaga
              modelu liniowego (lub ze zlinearyzowanego), ale daje optymalność
              i łatwą obsługę ograniczeń jako liniowych nierówności w QP.
            </p>
            <p>
              Prawa kolumna (modele nieliniowe) to SMC, backstepping,
              feedback linearization, flatness-based, passivity-based i
              impedance — różniące się głównie tym, jakiej własności modelu
              używają. SMC potrzebuje tylko jawnego ograniczenia niepewności;
              feedback linearization — pełnej znajomości i dokładności modelu;
              passivity-based — pasywności (lub konstruowalnej funkcji
              magazynowej).
            </p>
            <p>
              Górny rząd (parametry adaptacyjne / online-learning) to MRAC,
              gain scheduling i RL. Tu klucz to <em>czas reakcji na zmianę
              modelu</em>: gain scheduling przełącza w stałych zaplanowanych
              punktach; MRAC adaptuje wolno, jeśli sygnał jest „bogaty"
              (persistent excitation); RL uczy w skali eksperymentów.
            </p>
            <p>
              <a href="/topics">
                ↪ Wszystkie hasła atlasu listą
              </a>
            </p>
          </div>
        </section>

        {/* §5 — galeria */}
        <section id="zapowiedz" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>5. Zapowiedź — sześć kontrolerów na cart-pole</h2>
            <p>
              Wszystko, co zobaczyłeś dotąd, było w jednym wymiarze (zbiornik) lub
              dwóch (masa-sprężyna). Cart-pole — wahadło odwrócone na wózku — to
              standardowy benchmark sterowania <em>nieliniowego</em> (4D, niestabilna
              dynamika). Stan: <M tex="[x, \dot x, \theta, \dot\theta]" />, gdzie{" "}
              <M tex="\theta" /> to odchylenie od pionu. Bez sterowania wahadło
              spada, bo równowaga jest niestabilna.
            </p>
            <p>
              Galeria poniżej pokazuje sześć kontrolerów rozwiązujących{" "}
              <em>ten sam</em> scenariusz: start z <M tex="\theta_0 = 0.3" /> rad,
              w <M tex="t = 2" /> s impulsowe zaburzenie kątowe{" "}
              <M tex="\Delta \dot\theta = +0.6" />. Czas symulacji 5 s, model
              zlinearyzowany wokół pionu (pełna nieliniowa dynamika z funkcjami{" "}
              <M tex="\sin, \cos" /> w module 1). Najedź na panel — link prowadzi
              do odpowiedniego modułu.
            </p>
          </div>

          <CartPoleGallery />

          <div className="prose-ik max-w-none">
            <h3>Co warto zauważyć</h3>
            <ul>
              <li>
                <strong>PID i PID + anti-windup</strong> dają niemal identyczną
                trajektorię, gdy sterowanie nie wchodzi głęboko w saturację. AW
                staje się krytyczne, gdy <M tex="u_{\max}" /> jest mniejsze, a
                zaburzenie większe — bez niego całkujący człon „wybija się" i
                układ ma długi przeregulowany powrót.
              </li>
              <li>
                <strong>SMC klasyczne</strong> ma{" "}
                <em>chattering</em> widoczny w trajektorii sterowania{" "}
                <M tex="u(t)" /> — szybkie oscylacje wokół powierzchni{" "}
                <M tex="s = 0" />. To jest cecha algorytmu, a nie błąd
                numeryczny: <M tex="\mathrm{sgn}(s)" /> przełącza się przy każdym
                przejściu zera <M tex="s" />.
              </li>
              <li>
                <strong>SMC super-twisting</strong> daje gładkie sterowanie
                kosztem złożoności (drugiego rzędu sliding-mode). Dla większości
                aplikacji praktycznych — pierwszy wybór z rodziny SMC.
              </li>
              <li>
                <strong>LQR i MPC</strong> dzielą tę samą funkcję sprzężenia{" "}
                <M tex="u = K x" /> — różnią się tym, co dzieje się przy{" "}
                <M tex="|u| \to u_{\max}" />. LQR niczego nie wie o tym
                ograniczeniu i jeśli zażąda 50 N, „dostanie" 50 N. MPC traktuje
                ograniczenie jako część zadania optymalizacji per krok; w tej
                galerii uproszczone do prostego przycięcia, ale w module 5
                zobaczysz pełne sformułowanie QP.
              </li>
            </ul>
          </div>
        </section>
      </div>
    </>
  );
}
