import { ModuleHeader } from "@/components/ui/module-header";
import { StepResponseFitting } from "@/components/identification/step-response-fitting";
import { RLSDemo } from "@/components/identification/rls-demo";
import { Math as M, MathBlock } from "@/components/ui/math";

const TOC = [
  { id: "po-co", title: "1. Po co identyfikacja — most teoria↔praktyka" },
  { id: "step", title: "2. Odpowiedź skokowa + fitowanie" },
  { id: "arx", title: "3. Modele ARX i ARMAX" },
  { id: "rls", title: "4. Recursive Least Squares — online" },
  { id: "pe", title: "5. Persistent Excitation — warunek istnienia rozwiązania" },
  { id: "closed-loop", title: "6. Identyfikacja w pętli zamkniętej" },
  { id: "praktyka", title: "7. Praktyczny workflow identyfikacji" },
];

export default function Module12() {
  return (
    <>
      <ModuleHeader slug="12-identification" />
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
            Wszystkie poprzednie moduły zakładały, że <em>znamy</em>{" "}
            parametry planta. Skąd te liczby? Identyfikacja parametryczna
            to dyscyplina dobierania wartości m, c, k, J, R, L itp. na
            podstawie eksperymentu. Praktyka inżynierska, której nie da
            się ominąć.
          </p>
        </nav>

        {/* §1 po co */}
        <section id="po-co" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>1. Po co identyfikacja — most teoria↔praktyka</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Dostajesz na biurko nowy
              instrument — mówią Ci tylko, że to gitara. Nie znasz
              napięcia strun, długości pudła, materiału. Nie zagrasz
              gitarą, nie wiedząc tego. Identyfikacja parametryczna to{" "}
              <em>strojenie instrumentu</em> przed użyciem: wzbudzasz
              znanym sygnałem (palcami trącasz strunę), mierzysz odpowiedź
              (słuchasz tonu), wyciągasz parametry (długość, napięcie).
            </div>

            <p>
              Wszystkie poprzednie moduły miały{" "}
              <em>dane parametry planta</em> — m, c, k z modelu MSD; J, R, L
              z silnika DC; M, m, ℓ z cart-pole. Skąd je wzięliśmy?
            </p>
            <ul>
              <li>
                <strong>Z katalogu producenta</strong> — najczęściej, ale
                tolerancje 5–10%.
              </li>
              <li>
                <strong>Z pomiarów fizycznych</strong> — masa wagą,
                długość linijką. Dokładne dla mechanicznych, niemożliwe
                dla elektrycznych „wewnętrznych" (R uzwojenia, L pod
                napięciem) i nieliniowych (tarcie statyczne).
              </li>
              <li>
                <strong>Z first principles</strong> — wyprowadzenie z
                praw fizyki. Wymaga pełnej znajomości geometrii i
                materiałów.
              </li>
              <li>
                <strong>Z identyfikacji</strong> — eksperyment + dopasowanie
                modelu do danych. Standard dla profesjonalnego
                projektowania kontrolerów.
              </li>
            </ul>

            <p>
              Identyfikacja to{" "}
              <strong>jedyna metoda</strong>, która pozwala uchwycić:
            </p>
            <ul>
              <li>
                <strong>Rzeczywiste tarcia, lufy, niedokładności</strong>{" "}
                — to czego idealne wzory nie modelują.
              </li>
              <li>
                <strong>Zmiany w czasie</strong> — np. opór zwiększa się ze
                temperaturą, łożyska zużywają się.
              </li>
              <li>
                <strong>Niemodelowane dynamiki</strong> — np. rezonanse
                konstrukcji, których nie ma w idealnym modelu drugiego
                rzędu.
              </li>
            </ul>

            <p>
              Z perspektywy kursu: identyfikacja to <em>pierwszy</em> krok
              projektu sterowania. Bez modelu nie ma LQR/MPC/SMC.
            </p>
          </div>
        </section>

        {/* §2 step */}
        <section id="step" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>2. Odpowiedź skokowa + fitowanie</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Wyobraź sobie, że masz tłumik
              hydrauliczny i chcesz wyznaczyć jego sztywność. Pociągasz
              za drążek skokowo (zadajesz step), patrzysz jak
              urządzenie wraca do równowagi (mierzysz y(t)). Z kształtu
              krzywej (jak szybko zbiega, czy oscyluje) odczytujesz
              parametry. Komputer robi to systematycznie przez
              dopasowanie matematycznego modelu.
            </div>

            <p>
              Najprostszy eksperyment identyfikacyjny:
            </p>
            <ol>
              <li>
                Wzbudź plant skokiem (z 0 do U_step w t = 0).
              </li>
              <li>
                Mierz y(t) przez czas dostateczny do osiągnięcia stanu
                ustalonego.
              </li>
              <li>
                Dopasuj parametry teoretycznego modelu tak, by jego
                odpowiedź skokowa minimalizowała SSE względem
                pomiaru.
              </li>
            </ol>
            <p>
              Dla planta drugiego rzędu typu MSD parametry to (m, c, k). W
              demie poniżej możesz spróbować ręcznie — automatyczny
              optimizer zrobiłby to samo, ale szybciej.
            </p>
          </div>
          <StepResponseFitting />
        </section>

        {/* §3 arx */}
        <section id="arx" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>3. Modele ARX i ARMAX</h2>
            <p>
              Modele ciągłe wymagają znajomości struktury fizycznej (jak
              MSD). W praktyce częściej używa się <strong>modeli
              dyskretnych</strong> ARX/ARMAX — czysto matematycznych
              relacji wejścia-wyjścia, niezależnych od konkretnej fizyki.
            </p>

            <h3>ARX (AutoRegressive with eXogenous input)</h3>
            <MathBlock tex="y_k = a_1 y_{k-1} + a_2 y_{k-2} + \ldots + a_n y_{k-n} + b_1 u_{k-1} + \ldots + b_m u_{k-m} + e_k" />
            <p>
              Wyjście jest liniową kombinacją swoich poprzednich wartości
              i wejść. Parametry <M tex="\theta = [a_1, \ldots, a_n, b_1, \ldots, b_m]" />{" "}
              wyznacza się <em>metodą najmniejszych kwadratów</em>:
            </p>
            <MathBlock tex="\hat\theta = (\Phi^T \Phi)^{-1} \Phi^T Y" />
            <p>
              gdzie <M tex="\Phi" /> to macierz regresji (każdy wiersz to{" "}
              <M tex="\varphi_k = [y_{k-1}, \ldots, y_{k-n}, u_{k-1}, \ldots, u_{k-m}]^T" />
              ), a <M tex="Y" /> wektor pomiarów. Klasyczny problem
              algebry liniowej — dla dobrze postawionej macierzy{" "}
              <M tex="\Phi^T\Phi" /> jest jednoznaczne rozwiązanie.
            </p>

            <h3>ARMAX (z modelem szumu)</h3>
            <p>
              ARX zakłada, że <M tex="e_k" /> to biały szum (niezależny w
              czasie). W praktyce szum często ma strukturę kolorową
              (skorelowany). ARMAX dodaje model szumu jako średnią
              ruchomą (MA):
            </p>
            <MathBlock tex="y_k = \sum a_i y_{k-i} + \sum b_j u_{k-j} + e_k + c_1 e_{k-1} + \ldots + c_p e_{k-p}" />
            <p>
              Estymacja ARMAX wymaga{" "}
              <em>iteracyjnej</em> procedury (LS nie wystarcza, bo
              regresory <M tex="e_k" /> nie są obserwowalne bezpośrednio).
              Klasyczne algorytmy: predict error minimization, instrumental
              variables.
            </p>

            <h3>OE, BJ — modele alternatywne</h3>
            <ul>
              <li>
                <strong>OE</strong> (Output Error) — <M tex="y = G(z)u + e" />{" "}
                bez modelu szumu w równaniu y. Lepsze gdy szum jest tylko
                pomiarowy, nie procesowy.
              </li>
              <li>
                <strong>BJ</strong> (Box-Jenkins) — najbardziej ogólny:{" "}
                <M tex="y = G(z)u + H(z)e" /> z osobnymi transmitancjami
                dla planta i szumu.
              </li>
            </ul>
            <p>
              Wybór modelu zależy od fizyki problemu i jest{" "}
              <em>części sztuki</em> identyfikacji.
            </p>
          </div>
        </section>

        {/* §4 rls */}
        <section id="rls" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>4. Recursive Least Squares — online</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Klasyczne LS to „ważenie z taśmy
              produkcyjnej": zbierasz wszystkie ważone produkty, dopiero
              po fakcie obliczasz średnią. RLS to „ważenie ciągłe": z
              każdym kolejnym produktem aktualizujesz średnią,
              wykorzystując tylko poprzedni wynik + nowy pomiar — bez
              powtarzania całej historii. Krytyczne dla embedded i
              real-time identyfikacji.
            </div>

            <p>
              Recursive Least Squares przekształca offline algorytm LS w{" "}
              <em>iteracyjną</em> formę:
            </p>
            <MathBlock tex="\hat\theta_k = \hat\theta_{k-1} + K_k\,(y_k - \varphi_k^T \hat\theta_{k-1})" />
            <p>
              Każdy nowy pomiar aktualizuje estymatę o <em>poprawkę</em>{" "}
              proporcjonalną do błędu predykcji <M tex="(y_k - \varphi_k^T \hat\theta_{k-1})" />.
              Wzmocnienie <M tex="K_k" /> dynamicznie się dostosowuje na
              podstawie macierzy kowariancji <M tex="P_k" />:
            </p>
            <MathBlock tex="K_k = \frac{P_{k-1}\,\varphi_k}{\lambda + \varphi_k^T P_{k-1}\,\varphi_k}, \quad P_k = \frac{1}{\lambda}\left(P_{k-1} - K_k\,\varphi_k^T P_{k-1}\right)" />
            <p>
              <strong>Plus offline LS</strong>: nie wymaga pamiętania całej
              historii pomiarów; konstant memory O(n²) dla n parametrów,
              constant time per sample. Idealne dla embedded.
            </p>
            <p>
              <strong>Forgetting factor</strong> <M tex="\lambda \in (0, 1]" />{" "}
              umożliwia śledzenie parametrów <em>zmieniających się w
              czasie</em>. Dla <M tex="\lambda < 1" /> stare dane są
              „zapomniane" eksponencjalnie. Trade-off: niższa wartość →
              szybsze śledzenie, ale wyższa wariancja.
            </p>
          </div>
          <RLSDemo />
        </section>

        {/* §5 PE */}
        <section id="pe" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>5. Persistent Excitation — warunek istnienia rozwiązania</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Próbujesz wyznaczyć opór elektryczny
              R używając prawa Ohma U = R·I. Jeśli mierzysz tylko przy
              jednym natężeniu prądu (np. I = 1A), masz tylko jedno
              równanie z jednej niewiadomej — OK. Ale dla R i L (oporu
              i indukcyjności) potrzebujesz <em>dwóch</em> niezależnych
              eksperymentów: przy stałym prądzie (mierzy R) i przy
              zmiennym (mierzy L). Persistent excitation to formalna
              wersja: ile niezależnych „testów" Twoje sygnały dostarczają.
            </div>

            <h3>Definicja</h3>
            <p>
              Sygnał <M tex="u_k" /> jest <strong>persistently exciting
              rzędu n</strong> jeśli istnieje stała{" "}
              <M tex="\alpha > 0" /> i N takie że:
            </p>
            <MathBlock tex="\frac{1}{N}\sum_{k=1}^N \varphi_k \varphi_k^T \succeq \alpha I_n \quad \text{dla wystarczająco dużego } N." />
            <p>
              Innymi słowy: średnia z iloczynów zewnętrznych regresorów{" "}
              <M tex="\varphi_k" /> jest dodatnio określona — sygnały
              „pokrywają" cały podprzestrzeń <M tex="\mathbb{R}^n" />.
            </p>

            <h3>Reguła praktyczna</h3>
            <p>
              Dla n parametrów do estymacji, potrzeba sygnału z{" "}
              <strong>n niezależnymi częstotliwościami</strong>.
            </p>
            <ul>
              <li>
                <strong>Step</strong> — n = 1 (DC), zwykle za mało.
              </li>
              <li>
                <strong>Sin(ω₁t)</strong> — n = 1 (jedna częstotliwość).
              </li>
              <li>
                <strong>Sin(ω₁t) + Sin(ω₂t)</strong> — n = 2.
              </li>
              <li>
                <strong>PRBS</strong> — n efektywne wielkie (szerokie pasmo).
              </li>
              <li>
                <strong>Chirp</strong> — sweep częstotliwości, n „nieskończone"
                w pewnym paśmie.
              </li>
            </ul>

            <h3>Konsekwencje braku PE</h3>
            <p>
              Gdy PE nie zachodzi, macierz informacji{" "}
              <M tex="(\Phi^T\Phi)" /> jest <em>singularna</em> (rank
              deficient). Klasyczne LS nie ma jednoznacznego rozwiązania —
              istnieje cała hyperpłaszczyzna parametrów dających ten sam
              SSE. Wybór konkretnego punktu zależy od stanu początkowego
              algorytmu albo od regularyzacji.
            </p>
            <p>
              W RLS bez PE estymata{" "}
              <em>nie zbiega do prawdy</em> — może oscylować lub
              stabilizować się na innym minimum SSE. Pokazaliśmy to w
              dema §4 — tryb „step" daje stabilną estymatę, która jest
              <em> błędna</em>.
            </p>
          </div>
        </section>

        {/* §6 closed loop */}
        <section id="closed-loop" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>6. Identyfikacja w pętli zamkniętej</h2>
            <p>
              Wszystko powyżej zakładało, że eksperyment przeprowadzasz
              <em> przed</em> uruchomieniem regulatora — z plantem w
              otwartej pętli. W praktyce często to niemożliwe:
            </p>
            <ul>
              <li>
                Plant niestabilny (cart-pole) — otwarta pętla = upadek,
                żadnych pomiarów.
              </li>
              <li>
                Plant z ograniczonym zakresem operacyjnym — trzymanie w
                otwartej pętli go niszczy (np. silnik bez sprzężenia
                pozycyjnego).
              </li>
              <li>
                Plant w produkcji — nie można wyłączyć regulatora dla
                identyfikacji.
              </li>
            </ul>

            <p>
              <strong>Closed-loop identification</strong> radzi sobie z
              tym, ale ma swoje pułapki:
            </p>

            <h3>Problem korelacji</h3>
            <p>
              W pętli zamkniętej <M tex="u_k = -K\,y_k" />, więc{" "}
              <M tex="u" /> jest funkcją <M tex="y" />. Konsekwencja:
              zaburzenie procesowe <M tex="w" /> wpływa na{" "}
              <M tex="y" />, który wpływa na <M tex="u" />, który dalej
              wpływa na <M tex="y" />. Klasyczne LS „widzi" tę korelację
              jako fałszywą dynamikę i daje biased estymaty.
            </p>

            <h3>Direct vs Indirect Approach</h3>
            <ul>
              <li>
                <strong>Direct</strong>: ignoruje regulator, robi LS z{" "}
                <M tex="(u, y)" /> jakby były niezależne. Pracuje gdy szum
                pomiarowy jest dominujący nad procesowym. Najprostszy w
                praktyce.
              </li>
              <li>
                <strong>Indirect</strong>: estymuje cały układ zamknięty
                (transmitancję od referencji do wyjścia), potem
                rekonstruuje plant przez znany regulator. Wymaga
                znajomości regulatora.
              </li>
              <li>
                <strong>Joint Input-Output</strong>: pracuje z parą sygnałów
                jako wektorem stochastycznym. Najbardziej rygorystyczne.
              </li>
            </ul>

            <h3>External excitation</h3>
            <p>
              Najczęściej praktykowane: dodaj <strong>zewnętrzny sygnał
              wzbudzenia</strong> r_k (mała sinusoida lub PRBS) do
              referencji <M tex="r = r_{setpoint} + r_{exc}" />. Sygnał
              wzbudzenia musi być{" "}
              <em>niezależny statystycznie</em> od zaburzeń procesowych —
              dzięki temu daje informację o plant, nie o regulatorze.
              Amplituda <M tex="r_{exc}" /> powinna być dostatecznie mała
              żeby nie zaburzała operacji, ale duża żeby dawała
              measurable signal-to-noise.
            </p>
          </div>
        </section>

        {/* §7 workflow */}
        <section id="praktyka" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>7. Praktyczny workflow identyfikacji</h2>

            <p>
              Profesjonalny workflow identyfikacji parametrycznej:
            </p>

            <ol>
              <li>
                <strong>Analiza fizyki</strong> — wybierz strukturę modelu
                (rząd, liniowość, czy jest opóźnienie). To wymaga
                inżynierskiej intuicji o procesie.
              </li>
              <li>
                <strong>Projekt eksperymentu</strong> — wybierz sygnał
                wzbudzenia (step, PRBS, chirp), amplitude, częstotliwość
                próbkowania. Często stosuje się PRBS o pasmie 10× pasmo
                planta.
              </li>
              <li>
                <strong>Pomiar</strong> — uruchom eksperyment, zbierz dane{" "}
                <M tex="(u_k, y_k)" /> przez czas wystarczający (typowo
                kilka razy dłuższy niż dominująca stała czasowa, dla PE
                = wiele okresów wzbudzenia).
              </li>
              <li>
                <strong>Wstępna analiza</strong> — sprawdź jakość danych:
                czy nie ma saturacji aktuatora, czy szum jest rozsądny,
                czy nie ma outlierów.
              </li>
              <li>
                <strong>Estymacja parametrów</strong> — uruchom LS, RLS,
                lub iteracyjny estymator (PEM dla ARMAX) i odczytaj{" "}
                <M tex="\hat\theta" />.
              </li>
              <li>
                <strong>Walidacja</strong> — porównaj{" "}
                <em>z innym</em> zestawem danych (innym wzbudzeniem) niż
                użyty do estymacji. Sprawdź residual analysis: czy{" "}
                <M tex="\hat e_k" /> wygląda jak biały szum (autocorrelation,
                widmo). Jeśli ma strukturę, model jest{" "}
                <em>za prosty</em>.
              </li>
              <li>
                <strong>Iteracja</strong> — jeśli walidacja słaba,
                spróbuj wyższego rzędu modelu, innego typu (ARMAX zamiast
                ARX), innego sygnału wzbudzenia.
              </li>
            </ol>

            <h3>Pułapki praktyczne</h3>
            <ul>
              <li>
                <strong>Brak wzbudzenia</strong> — eksperyment „spokojny" nie
                identyfikuje. Trzeba aktywnie wzbudzać.
              </li>
              <li>
                <strong>Saturacja</strong> — gdy amplituda wzbudzenia zbyt
                duża, aktuator wpada w nasycenie. Dane stają się
                nieliniowe, LS daje biased estymaty.
              </li>
              <li>
                <strong>Zmienność w czasie</strong> — gdy plant się
                zmienia w trakcie eksperymentu (np. ogrzewanie się
                silnika), długie eksperymenty są problematyczne. Lepiej
                RLS z forgetting.
              </li>
              <li>
                <strong>Niemodelowane nieliniowości</strong> — fitujesz
                liniowy model do nieliniowego planta. Estymata jest{" "}
                <em>lokalna</em> wokół punktu pracy. Dla innych warunków
                może być bardzo nietrafna.
              </li>
              <li>
                <strong>Overfitting</strong> — zbyt wysoki rząd modelu
                pasuje doskonale do szumu, ale generalizuje źle.
                Standardowe lekarstwa: AIC, BIC, cross-validation.
              </li>
            </ul>

            <p className="text-[var(--muted)]">
              Kanon: Ljung „System Identification: Theory for the User"
              (1999) — biblia identyfikacji. Söderström & Stoica „System
              Identification" — bardziej teoretyczne.
            </p>
          </div>
        </section>

        <section className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] px-5 py-4 text-sm leading-relaxed">
          <h3 className="text-base font-semibold mb-2">
            Co świadomie pomijam
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-[var(--muted)]">
            <li>
              <strong>Identyfikacja nieliniowa</strong> — Wiener, Hammerstein
              models, neural networks. Większa złożoność, wykraczająca
              poza ten moduł.
            </li>
            <li>
              <strong>Subspace methods</strong> (N4SID, MOESP) —
              identyfikacja state-space MIMO bezpośrednio bez
              parametryzacji ARMAX.
            </li>
            <li>
              <strong>Frequency-domain identification</strong> — używanie
              odpowiedzi częstotliwościowej zamiast czasowej. Lepsza dla
              długiego pasma.
            </li>
            <li>
              <strong>Maximum Likelihood</strong> — bardziej rygorystyczna
              estymacja przy znanym rozkładzie szumu.
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}
