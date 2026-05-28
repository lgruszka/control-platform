import { ModuleHeader } from "@/components/ui/module-header";
import { BenchmarkCartPole } from "@/components/control/benchmark-cartpole";
import { Math as M, MathBlock } from "@/components/ui/math";

export default function Module6() {
  return (
    <>
      <ModuleHeader slug="6-benchmark" />
      <div className="px-8 py-8 max-w-5xl space-y-12">
        <section className="prose-ik max-w-none">
          <h2>Identyczny scenariusz, różne kontrolery</h2>
          <p>
            Po pięciu modułach dydaktyki czas na <em>uczciwe</em> porównanie.
            Plant: <strong>cart-pole zlinearyzowany wokół pionu</strong>{" "}
            (M = 1, m = 0.1, ℓ = 0.5). Stan początkowy{" "}
            <M tex="x_0 = [0, 0, 0.3, 0]" /> (wahadło na 0.3 rad ≈ 17° od
            pionu, wózek nieruchomy w origin). W <M tex="t = 2" /> s wstrzykujemy
            impulsowe zaburzenie kątowe <M tex="\Delta\dot\theta = +0.6" />.
            Czas symulacji 8 s, RK4 z <M tex="\Delta t = 2" /> ms.
          </p>
          <p>
            Siedmiu kontrolerów współzawodniczy: <strong>PID</strong> i{" "}
            <strong>PID + anti-windup</strong> z modułu 2,{" "}
            <strong>SMC klasyczne</strong>, <strong>SMC z boundary
            layer</strong>, <strong>SMC super-twisting</strong> z modułów 3
            i 4, <strong>LQR</strong> i <strong>MPC</strong> z saturacją z
            modułu 5. Wszystkie używają tej samej bazy LQR (gain z DARE
            dla <M tex="Q = \mathrm{diag}(2, 1, 30, 5)" />,{" "}
            <M tex="R = 0.5" />
            ) — różnią się tylko dodatkami specyficznymi dla rodziny.
          </p>
        </section>

        <section className="prose-ik max-w-none">
          <h2>Wskaźniki</h2>
          <p>
            Liczymy siedem metryk dla każdej trajektorii:
          </p>
          <ul>
            <li>
              <strong>t_settle</strong> — czas, od którego{" "}
              <M tex="|\theta| < 0.02" /> rad pozostaje na trwałe.{" "}
              „—" oznacza, że kontroler nie wszedł w pasmo do końca
              symulacji.
            </li>
            <li>
              <strong>max |θ|, max |x|</strong> — peak odchyleń kąta i
              pozycji wózka. Mówią o najgorszym chwilowym zachowaniu.
            </li>
            <li>
              <strong>IAE</strong> = <M tex="\int_0^T |\theta(t)|\, dt" /> —
              całkowity błąd absolutny. Jedna liczba syntetyzująca cały
              profil odchyleń.
            </li>
            <li>
              <strong>ITAE</strong> = <M tex="\int_0^T t \cdot |\theta(t)|\, dt" />{" "}
              — całkowity błąd absolutny ważony czasem. Penalizuje błędy
              późne mocniej niż wczesne — odzwierciedla preferencję dla
              szybkiego oczyszczenia transient.
            </li>
            <li>
              <strong>∫u² dt</strong> — energia sterowania. Mówi o koszcie
              operacyjnym (zużycie energii silnika, zużycie aktuatora).
            </li>
            <li>
              <strong>max |u|</strong> — peak sterowania. Krytyczne, gdy
              aktuator ma fizyczne ograniczenie.
            </li>
          </ul>
          <p>
            Brak <em>jednego</em> najlepszego kontrolera — jest tylko
            najlepszy <em>pod zadane wymagania</em>. Sortowanie tabeli
            poniżej po różnych kolumnach pokazuje to wprost.
          </p>
        </section>

        <BenchmarkCartPole />

        <section className="prose-ik max-w-none">
          <h2>Co czyta się z wyników</h2>
          <p>
            Trzy klasyczne obserwacje, które warto sprawdzić sortowaniem
            tabeli:
          </p>
          <ol>
            <li>
              <strong>LQR i PID mają identyczną metryką ∫u² dt</strong>{" "}
              dla tego samego problemu liniowego bez ograniczeń. To nie
              przypadek — LQR jest <em>z definicji</em> minimalizatorem{" "}
              <M tex="\int (x^T Q x + R u^2) dt" />, a PID dla tego planta
              jest blisko niego (różni się tylko I-term, który dla braku
              stałego zaburzenia daje znikomy wkład).
            </li>
            <li>
              <strong>MPC z saturacją <em>oszczędza</em> peak |u|</strong>{" "}
              kosztem trochę gorszego ITAE. Saturacja przy 7 N to{" "}
              <em>świadome ograniczenie</em>: zamiast pozwolić u sięgnąć
              ~12 N jak LQR, MPC trzyma się 7 N i akceptuje wolniejszą
              odpowiedź. Dla aktuatorów z limitem fizycznym to JEDYNY
              sposób gwarantowanego sterowania.
            </li>
            <li>
              <strong>SMC klasyczne ma najwyższy peak |u|</strong> przez
              chattering — sterowanie skacze między ±η. SMC z boundary
              layer i super-twisting mają niższe peaki kosztem trochę
              gorszej precyzji w fazie sliding (widać to na overlay
              wykresu u(t) — klasyczny SMC ma postrzępione krawędzie,
              ST gładkie).
            </li>
          </ol>
        </section>

        <section className="prose-ik max-w-none">
          <h2>Kiedy który kontroler — praktyczna ściąga</h2>
          <table>
            <thead>
              <tr>
                <th>scenariusz</th>
                <th>preferowany kontroler</th>
                <th>dlaczego</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Plant liniowy, znany, bez ograniczeń</td>
                <td>LQR</td>
                <td>analityczny, optymalny, brak setupu QP</td>
              </tr>
              <tr>
                <td>Plant liniowy, ograniczenie u_max</td>
                <td>MPC</td>
                <td>jawnie obsługuje constraint w optymalizacji</td>
              </tr>
              <tr>
                <td>Plant liniowy, znane stałe zaburzenie</td>
                <td>PID + anti-windup</td>
                <td>I-term zeruje błąd ustalony, AW chroni przed wind-upem</td>
              </tr>
              <tr>
                <td>Plant nieliniowy, ograniczone matched zaburzenie</td>
                <td>SMC klasyczne (jeśli akceptujesz chattering)</td>
                <td>formalna gwarancja zbieżności w czasie skończonym</td>
              </tr>
              <tr>
                <td>j.w. + wymóg gładkiego u (silnik, zawór)</td>
                <td>SMC super-twisting</td>
                <td>gładkie u bez utraty robustności</td>
              </tr>
              <tr>
                <td>Embedded, krótki czas obliczeń</td>
                <td>PID lub Explicit MPC</td>
                <td>PID — kilka mnożeń per krok; explicit MPC — lookup tablica</td>
              </tr>
              <tr>
                <td>Plant nieliniowy, znany, z ograniczeniami</td>
                <td>NMPC (poza tym kursem — moduł 5 stuby)</td>
                <td>jedyna metoda jednocześnie obsługująca nieliniowość, ograniczenia, optymalność</td>
              </tr>
              <tr>
                <td>Parametry planta zmieniają się w czasie</td>
                <td>MRAC / gain scheduling (moduł 8)</td>
                <td>kontroler sam dostraja gainy</td>
              </tr>
            </tbody>
          </table>
        </section>

        <section className="prose-ik max-w-none">
          <h2>Ograniczenia tego benchmarku</h2>
          <p>
            Trzy zastrzeżenia, które trzeba wprost wskazać:
          </p>
          <ul>
            <li>
              <strong>Cart-pole zlinearyzowany</strong> — pełen model
              nieliniowy zmieniłby ranking. Dla θ &gt; 30° linearyzacja
              przestaje obowiązywać i pokazuje fałszywe trajektorie. Dla
              poprawnego porównania pod tym scenariuszem patrz moduł 1 §2,
              który pokazuje kiedy linearyzacja zawodzi.
            </li>
            <li>
              <strong>Brak zaburzeń pomiarowych</strong> — wszystkie
              kontrolery mają idealny dostęp do pełnego stanu. W
              rzeczywistości <M tex="\theta" /> mierzy enkoder z
              kwantyzacją, <M tex="\dot\theta" /> liczone jest z różnic
              numerycznych albo żyroskopu z biasem. SMC i kontrolery z
              D-termem wzmacniają szum — w tym benchmarku nie widać tej
              różnicy, ale w praktyce zmienia rankingi dramatycznie.
            </li>
            <li>
              <strong>Wszystkie kontrolery z bazą LQR</strong> — w istocie
              porównuję „LQR + dodatek". Dla autentycznego SMC bez bazy LQR
              (z własną powierzchnią ślizgową w 4 wymiarach) ranking
              metryk wyglądałby inaczej, ale projekt powierzchni dla
              cart-pole'a w pełni nieliniowego wymaga osobnej pracy
              (Edwards & Spurgeon rozdz. 4–5, lub Slotine & Li rozdz. 7).
            </li>
          </ul>
          <p>
            Mimo tych ograniczeń benchmark daje <em>jakościowy</em> obraz
            charakterów rodzin kontrolerów. Tradeoffy są dobrze wystawione:
            chattering w SMC, peak u w LQR/PID, oszczędność u w MPC, AW w
            PID + saturacja.
          </p>
        </section>
      </div>
    </>
  );
}
