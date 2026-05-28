import { ModuleHeader } from "@/components/ui/module-header";
import { SINDyDemo } from "@/components/research/sindy-demo";
import { Math as M, MathBlock } from "@/components/ui/math";

export default function Module19() {
  return (
    <>
      <ModuleHeader slug="19-data-driven" />
      <div className="px-8 py-8 max-w-5xl space-y-12">
        <section className="prose-ik max-w-none">
          <h2>Data-driven control — sterowanie z danych</h2>
          <p>
            Dotychczasowe metody zakładały <em>known model</em>. Dla wielu
            rzeczywistych systemów (klimat, biologia, sieci społeczne)
            nie da się zapisać dynamiki z first principles. Data-driven
            control: <strong>identyfikuj model z danych, potem steruj</strong>{" "}
            (lub łącz oba kroki).
          </p>
          <p>
            Cztery główne podejścia:
          </p>
          <ul>
            <li>
              <strong>DMD / Koopman</strong> — globalna linearizacja
              nieliniowej dynamiki przez podniesienie do wyższego wymiaru
            </li>
            <li>
              <strong>SINDy</strong> — sparse regression z biblioteką
              funkcji
            </li>
            <li>
              <strong>DeepC / Behavioral systems</strong> — sterowanie
              bezpośrednio z trajektorii historycznych, bez jawnego
              modelu
            </li>
            <li>
              <strong>Neural ODE / RL</strong> — sieci neuronowe jako
              parametryzacja dynamiki lub polityki
            </li>
          </ul>
        </section>

        <section className="space-y-5">
          <div className="prose-ik max-w-none">
            <h3>Dynamic Mode Decomposition (DMD)</h3>
            <p>
              Schmid 2010 — rozkład trajektorii na <em>tryby dynamiczne</em>.
              Mając snapshoty <M tex="X_1, X_2 \in \mathbb{R}^{n \times m-1}" />{" "}
              (przesunięte w czasie), szukamy operatora liniowego{" "}
              <M tex="A" /> takiego że <M tex="X_2 \approx A X_1" />:
            </p>
            <MathBlock tex="A = X_2 X_1^\dagger" />
            <p>
              Wartości własne A — częstotliwości i zaniki trybów; wektory
              własne — kształty modów (np. wzorce zawirowań w cieczy).
            </p>

            <h3>Koopman operator</h3>
            <p>
              Koopman 1931: dla nieliniowego układu{" "}
              <M tex="x_{k+1} = f(x_k)" /> istnieje <em>liniowy</em>
              {" "}operator <M tex="\mathcal{K}" /> działający na funkcjach
              obserwacji <M tex="g(x)" />:
            </p>
            <MathBlock tex="\mathcal{K} g(x) = g(f(x))" />
            <p>
              <em>Cała</em> nieliniowość trafia do wyboru obserwabli{" "}
              <M tex="g_1, g_2, \ldots, g_N" />. W przestrzeni rozszerzonej
              dynamika jest liniowa, klasyczne metody (LQR, MPC) działają.
              Cena: <M tex="\mathcal{K}" /> nieskończenie wymiarowy w
              ogólności. Przybliżenia (EDMD, deep Koopman) szukają
              skończonej bazy obserwabli.
            </p>
          </div>
        </section>

        <section className="space-y-5">
          <div className="prose-ik max-w-none">
            <h3>SINDy — Sparse Identification</h3>
            <p>
              Brunton, Proctor, Kutz 2016. Idea: dynamika rzeczywista jest
              zwykle <em>sparsowa</em> — niewielu termów wielomianowych,
              trygonometrycznych, eksponencjalnych. Zbuduj{" "}
              <em>dużą bibliotekę</em> funkcji kandydujących{" "}
              <M tex="\Theta(x) = [x, x^2, x^3, \sin x, \cos x, \ldots]" />,
              fituj liniowo z regularyzacją L1 (LASSO):
            </p>
            <MathBlock tex="\dot x \approx \Theta(x) \boldsymbol\xi, \quad \boldsymbol\xi = \arg\min \|\dot X - \Theta(X)\boldsymbol\xi\|^2 + \lambda \|\boldsymbol\xi\|_1" />
            <p>
              Regularyzacja L1 wymusza większość <M tex="\xi_i = 0" /> —
              zostają tylko te terminy które naprawdę są w prawdziwej
              dynamice. <strong>Interpretowalny</strong> model jako
              jawny wzór.
            </p>
          </div>
          <SINDyDemo />
        </section>

        <section className="space-y-5">
          <div className="prose-ik max-w-none">
            <h3>DeepC i behavioral systems</h3>
            <p>
              Coulson, Lygeros, Dörfler 2019 — DeepC: sterowanie używa
              <em>bezpośrednio</em> trajektorii historycznych jako modelu,
              bez jawnej identyfikacji parametrów. Bazuje na lemmacie
              Willemsa o reprezentacji behavioralnej:
            </p>
            <MathBlock tex="\begin{pmatrix} u_p \\ y_p \\ u_f \\ y_f \end{pmatrix} = \begin{pmatrix} H_u^{past} \\ H_y^{past} \\ H_u^{fut} \\ H_y^{fut} \end{pmatrix} g" />
            <p>
              Gdzie H to macierze Hankel'a zbudowane z danych
              historycznych, g to wektor wag. Sterowanie =
              optymalizacja po g, dająca u_f spełniające
              ograniczenia i minimalizujące koszt. Bez modelu state-space,
              bez identyfikacji parametrów.
            </p>

            <h3>Neural ODE i sieci jako kontrolery</h3>
            <p>
              Najnowsze podejście (Chen et al. 2018): sieć neuronowa{" "}
              <M tex="\dot x = f_\theta(x, u)" /> jako parametryzacja
              ciągłej dynamiki. Uczona z trajektorii. Kontroler:
              klasyczny MPC z uczonym modelem, albo bezpośrednio polityka
              neuronowa <M tex="u = \pi_\theta(x)" /> uczone RL.
            </p>
          </div>
        </section>

        <section className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] px-5 py-4 text-sm leading-relaxed">
          <h3 className="text-base font-semibold mb-2">Kiedy data-driven</h3>
          <ul className="ml-5 list-disc space-y-1 text-[var(--muted)]">
            <li>
              First-principles model za skomplikowany (klimat, biologia,
              sieci społeczne)
            </li>
            <li>
              Trudno walidować model fizyczny (np. system zanieczyszczeń
              w mieście)
            </li>
            <li>
              Mamy <em>dużo danych</em> historycznych z dobrego pomiaru
            </li>
            <li>Plant zmienny w czasie — model adaptacyjny lepiej śledzi</li>
          </ul>
          <p className="mt-3 text-[var(--muted)]">
            Klasyczna pułapka: ekstrapolacja poza przestrzeń danych
            treningowych. Modele data-driven świetnie interpolują, źle
            ekstrapolują. Zawsze rozsądnie ograniczać operacyjną
            przestrzeń kontrolera. Kanon: Brunton & Kutz „Data-Driven
            Science and Engineering" (2nd ed., 2022).
          </p>
        </section>
      </div>
    </>
  );
}
