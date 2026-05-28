import { ModuleHeader } from "@/components/ui/module-header";
import { SmithPredictorDemo } from "@/components/delay/smith-predictor-demo";
import { Math as M, MathBlock } from "@/components/ui/math";

const TOC = [
  { id: "skad", title: "1. Skąd biorą się opóźnienia" },
  { id: "wplyw", title: "2. Wpływ opóźnienia na stabilność" },
  { id: "pade", title: "3. Przybliżenie Padé" },
  { id: "smith", title: "4. Predyktor Smitha — wizualizacja" },
  { id: "imc", title: "5. Internal Model Control (IMC)" },
  { id: "praktyka", title: "6. Praktyka — pomiar i kompensacja" },
];

export default function Module14() {
  return (
    <>
      <ModuleHeader slug="14-delays" />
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
            Większość rzeczywistych systemów ma opóźnienia transportowe:
            cieczy płynące rurą, sygnały w sieci, czas reakcji człowieka.
            Klasyczne PID dostrojone bez ich uwzględnienia często
            destabilizuje pętlę. Ten moduł pokazuje skąd biorą się
            opóźnienia, jak je modelować i jak kompensować.
          </p>
        </nav>

        <section id="skad" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>1. Skąd biorą się opóźnienia</h2>
            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Wyobraź sobie sterowanie
              temperaturą wody w kranie. Otwierasz ciepły zawór — woda
              nie zmienia temperatury od razu. Musi przepłynąć przez rurę
              od bojlera. Przez te 3 sekundy <em>nic nie czujesz</em>.
              Próbujesz dostroić — przekręcasz mocniej, woda spóźniona już
              była gorąca, teraz wpada wrzątkiem. To opóźnienie
              transportowe (dead time, transport delay).
            </div>

            <p>Klasyczne źródła opóźnień w sterowaniu:</p>
            <ul>
              <li>
                <strong>Transport materiałowy</strong> — woda w rurach,
                tworzywa w wytłaczarce, taśma produkcyjna. Czas dotarcia ≈
                długość / prędkość.
              </li>
              <li>
                <strong>Pomiar</strong> — analizatory chemiczne 5–60 s na
                cykl analiz, kamera 30 fps daje ~30 ms opóźnienia.
              </li>
              <li>
                <strong>Komunikacja</strong> — sieć przemysłowa Modbus 100–500
                ms, IoT cloud 1+ s. Krytyczne dla networked control.
              </li>
              <li>
                <strong>Obliczenia</strong> — algorytmy ciężkie obliczeniowo
                (MPC z dużym horyzontem) wprowadzają T_s + jeden krok.
              </li>
              <li>
                <strong>Mechaniczne</strong> — zawory mają martwy obszar
                (backlash), serwomechanizm wymaga T_pickup zanim zacznie
                działać.
              </li>
            </ul>

            <p>
              Plant z opóźnieniem transportowym zapisujemy w domenie
              Laplace'a:
            </p>
            <MathBlock tex="G(s) = G_0(s) \cdot e^{-Ls}" />
            <p>
              Gdzie <M tex="L" /> to czas opóźnienia,{" "}
              <M tex="G_0(s)" /> to plant bez opóźnienia.{" "}
              <M tex="e^{-Ls}" /> = <em>pure delay</em>: w czasie t →
              t − L, w częstotliwości faza opóźniona o{" "}
              <M tex="-\omega L" />.
            </p>
          </div>
        </section>

        <section id="wplyw" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>2. Wpływ opóźnienia na stabilność</h2>
            <p>
              Opóźnienie dodaje liniowo rosnącą fazę:{" "}
              <M tex="\arg e^{-Ls}\big|_{s=j\omega} = -\omega L" />.
              Czyli przy częstotliwości <M tex="\omega_c" /> (crossover)
              opóźnienie ujmuje fazę o <M tex="-\omega_c L" /> radianów.
            </p>
            <p>
              <strong>Konsekwencja</strong>: margines fazy zostaje
              zjedzony. Dla PID dostrojonego na PM = 60° gdy L doda 60°
              opóźnienia fazy, PM spada do 0° — pętla na granicy
              stabilności.
            </p>
            <MathBlock tex="\Delta PM = -\omega_c \cdot L \cdot \frac{180}{\pi}\;[°]" />
            <p>
              <strong>Reguła praktyczna</strong>: dla regulatora PID na
              plant z opóźnieniem L, dopuszczalne <M tex="\omega_c" />{" "}
              powinno być nie większe niż <M tex="\sim 0.5/L" />.
              Inaczej trzeba stosować technikę kompensacji (Smith,
              IMC).
            </p>

            <p className="text-[var(--muted)]">
              W module 10 §7 widzieliśmy marginesy GM/PM dla planta bez
              opóźnienia. Dodanie opóźnienia obniża PM bez zmiany GM —
              specyficzny efekt.
            </p>
          </div>
        </section>

        <section id="pade" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>3. Przybliżenie Padé</h2>
            <p>
              <M tex="e^{-Ls}" /> jest{" "}
              <em>nieskończenie wymiarowe</em> — pełna teoria stanów
              wymaga przestrzeni Banacha. Klasyczne metody (transmitancje,
              LQR, MPC) zakładają skończenie wymiarowy plant. Stąd
              przybliżenia.
            </p>

            <h3>Padé pierwszego rzędu</h3>
            <MathBlock tex="e^{-Ls} \approx \frac{1 - Ls/2}{1 + Ls/2}" />
            <p>
              Wzór zachowuje wartość 1 dla <M tex="s = 0" /> i dobrze
              przybliża fazę do <M tex="\omega L \lesssim 1" />. Wnosi
              jednak <em>zero w prawej półpłaszczyźnie</em>{" "}
              (<M tex="s = 2/L" />
              ) — non-minimum phase. Skutek: undershoot w odpowiedzi
              skokowej.
            </p>

            <h3>Padé wyższego rzędu</h3>
            <p>
              Drugi rząd: <M tex="e^{-Ls} \approx (1 - Ls/2 + (Ls)^2/12) / (1 + Ls/2 + (Ls)^2/12)" />.
              Dokładniejsze, dla większych pasm. Każdy rząd dodaje pole
              i zero w odpowiednich pozycjach symetrycznych.
            </p>

            <h3>Po co przybliżenie</h3>
            <ul>
              <li>
                Analiza w klasycznej automatyce (root locus, Bode,
                Nyquist) wymaga transmitancji wymiernej.
              </li>
              <li>
                LQR dla planta z opóźnieniem przez Padé staje się LQR dla
                rozszerzonego planta wyższego rzędu.
              </li>
              <li>
                MPC może bezpośrednio modelować opóźnienie jako bufor
                stanu (nieskończony wektor stanu staje się skończony dla
                dyskretnego planta).
              </li>
            </ul>
          </div>
        </section>

        <section id="smith" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>4. Predyktor Smitha — wizualizacja</h2>
            <p>
              Otto Smith (1957) zaproponował elegancką strukturę: zamiast
              tłumaczyć opóźnienie w modelu, użyj <em>modelu planta jako
              kompensatora</em>. Regulator widzi efektywnie plant bez
              opóźnienia.
            </p>
            <MathBlock tex="C_{Smith}(s) = \frac{C(s)}{1 + C(s)\,G_0(s)\,(1 - e^{-Ls})}" />
            <p>
              W tej formie pętla otwarta jest <M tex="C(s) G_0(s)" /> —
              bez opóźnienia. Margines fazowy zachowany jak dla planta{" "}
              <M tex="G_0" />. Praktycznie: równoległy model bez
              opóźnienia + odjęcie modelu z opóźnieniem od pomiaru.
            </p>
          </div>
          <SmithPredictorDemo />
        </section>

        <section id="imc" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>5. Internal Model Control (IMC)</h2>

            <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
              <strong>Analogia.</strong> Smith predictor jest specjalnym
              przypadkiem ogólniejszego podejścia: IMC. Zamiast pętli{" "}
              <em>od pomiaru y</em>, sterujemy <em>różnicą</em> między
              rzeczywistym y a tym, co przewiduje wewnętrzny model planta.
              Filozofia: regulator widzi tylko to, czego model NIE
              wyjaśnia.
            </div>

            <h3>Struktura</h3>
            <MathBlock tex="u = Q(s)\,\big(r - (y - \hat y)\big), \quad \hat y = \hat G(s)\,u" />
            <p>
              Gdzie <M tex="Q(s)" /> to <em>IMC controller</em>,{" "}
              <M tex="\hat G" /> = model planta. Optymalny Q dla
              minimalizacji błędu (przy nominalnym modelu) to{" "}
              <M tex="Q^* = 1/\hat G" /> — proste inverse plant.
            </p>

            <h3>Filtr robustowy</h3>
            <p>
              Inverse plant nie zawsze jest fizycznie realizowalny (gdy
              plant non-minimum phase albo strictly proper). Stosuje się
              wtedy <M tex="Q = (1/\hat G_{stable\_min}) \cdot F(s)" />,
              gdzie F to filtr dolnoprzepustowy zapewniający realizowalność
              i robustność na mismatch modelu.
            </p>

            <h3>Zalety IMC nad Smithem</h3>
            <ul>
              <li>
                Naturalna generalizacja — działa dla planta dowolnego rzędu,
                z lub bez opóźnienia.
              </li>
              <li>
                Parametr filtru <M tex="\lambda" /> w F kontroluje
                kompromis szybkość/robustność, jasno strojenny.
              </li>
              <li>
                Daje formalną gwarancję stabilności dla nominalnego
                modelu.
              </li>
            </ul>
            <p>
              IMC jest dziś standardową bazą dla <em>lambda tuning</em>{" "}
              kontrolerów PID w przemyśle procesowym.
            </p>
          </div>
        </section>

        <section id="praktyka" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>6. Praktyka — pomiar i kompensacja</h2>

            <h3>Identyfikacja opóźnienia</h3>
            <p>
              Eksperymentalnie: zastosuj sygnał krokowy do u, mierz y.
              Czas od kroku do pierwszego widocznego ruchu y to{" "}
              <M tex="L" />. Dla planta typu first-order plus dead time
              (FOPDT):
            </p>
            <MathBlock tex="G(s) = \frac{K}{1 + \tau s} e^{-Ls}" />
            <p>
              Trzy parametry (<M tex="K, \tau, L" />
              ) wyznacza się z odpowiedzi skokowej — klasyczna procedura
              identyfikacji w procesowym (Ziegler-Nichols 2nd method).
            </p>

            <h3>Strojenie PID dla FOPDT</h3>
            <p>
              Klasyczne reguły:
            </p>
            <MathBlock tex="\text{Ziegler-Nichols (open-loop):}\quad K_p = 1.2\tau/(KL),\quad T_i = 2L,\quad T_d = 0.5L" />
            <MathBlock tex="\text{Cohen-Coon:}\quad K_p \cdot K = \tfrac{\tau}{L}\big(\tfrac{4}{3} + \tfrac{L}{4\tau}\big), \;\ldots" />
            <p>
              Większe <M tex="L/\tau" /> = trudniejsze do regulacji.{" "}
              <M tex="L/\tau > 1" /> oznacza, że opóźnienie jest dominującym
              dynamicznym elementem — wymaga predyktora.
            </p>

            <h3>Kiedy stosować co</h3>
            <ul>
              <li>
                <strong><M tex="L/\tau < 0.1" /></strong> — opóźnienie pomijalne,
                klasyczne PID działa bez modyfikacji.
              </li>
              <li>
                <strong><M tex="0.1 < L/\tau < 0.5" /></strong> — PID strojone
                z uwzględnieniem L (Cohen-Coon, IMC z PID equivalence).
              </li>
              <li>
                <strong><M tex="L/\tau > 0.5" /></strong> — predyktor Smitha
                albo IMC daje znaczącą poprawę.
              </li>
              <li>
                <strong><M tex="L/\tau > 2" /></strong> — predyktor obowiązkowy
                dla rozsądnej wydajności.
              </li>
            </ul>

            <p className="text-[var(--muted)]">
              Lektura: Åström & Hägglund „PID Controllers: Theory, Design,
              and Tuning" (1995) — kanon w procesowym; Skogestad
              „Probably the best simple PID tuning rules in the world"
              (2001).
            </p>
          </div>
        </section>

        <section className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] px-5 py-4 text-sm leading-relaxed">
          <h3 className="text-base font-semibold mb-2">Co świadomie pomijam</h3>
          <ul className="ml-5 list-disc space-y-1 text-[var(--muted)]">
            <li>
              <strong>State-space z opóźnieniem</strong> — rozszerzony stan
              do skończonego wymiaru (delayed states bufor).
            </li>
            <li>
              <strong>H∞ dla opóźnień</strong> — rozszerzenia robustowej
              syntezy.
            </li>
            <li>
              <strong>Opóźnienia w sieci IoT</strong> — networked control
              systems z stochastycznym L.
            </li>
            <li>
              <strong>Time-varying delays</strong> — opóźnienia zmienne w
              czasie (Lyapunov-Krasovskii functionals).
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}
