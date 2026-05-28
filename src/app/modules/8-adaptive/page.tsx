import { ModuleHeader } from "@/components/ui/module-header";
import { GainSchedulingDemo } from "@/components/control/gain-scheduling-demo";
import { MRACDemo } from "@/components/control/mrac-demo";
import { Math as M, MathBlock } from "@/components/ui/math";

const TOC = [
  { id: "scheduling", title: "1. Gain scheduling — tablica gainów" },
  { id: "mrac", title: "2. MRAC — adaptacja parametrów online" },
  { id: "rl", title: "3. RL-based — uczenie polityki bez modelu" },
  { id: "dalej", title: "4. Co dalej — kierunki rozszerzenia" },
];

export default function Module8() {
  return (
    <>
      <ModuleHeader slug="8-adaptive" />
      <div className="px-8 py-8 max-w-5xl space-y-12">
        <nav className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel)] px-5 py-4">
          <div className="font-mono text-xs uppercase tracking-[0.15em] text-[var(--muted)] mb-3">
            Sekcje modułu (bonus)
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
            Wszystkie kontrolery z modułów 2–5 mają <em>stałe wzmocnienia</em>,
            zaprojektowane offline pod nominalny model. Ten moduł — bonus —
            pokazuje jak rozszerza się je, gdy parametry planta się zmieniają
            albo są nieznane. Trzy klasy: gain scheduling (tablica),
            MRAC (estymacja online), RL (uczenie z eksperymentu).
          </p>
        </nav>

        <section className="prose-ik max-w-none">
          <h2>Mapa adaptacyjnych metod</h2>
          <p>
            Wybór zależy od <em>co wiemy</em> i <em>co możemy mierzyć</em>:
          </p>
          <table>
            <thead>
              <tr>
                <th>metoda</th>
                <th>wymaga modelu?</th>
                <th>wymaga pomiaru zmiany?</th>
                <th>kiedy stosować</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>gain scheduling</td>
                <td>znany w punktach roboczych</td>
                <td>tak (scheduling variable)</td>
                <td>znana zależność dynamiki od jednego parametru</td>
              </tr>
              <tr>
                <td>MRAC / self-tuning</td>
                <td>strukturalny (znany rząd, B z odpowiednim znakiem)</td>
                <td>nie</td>
                <td>nieznane parametry, ale model strukturalnie OK</td>
              </tr>
              <tr>
                <td>RL-based</td>
                <td>nie (model-free) lub uczony (model-based RL)</td>
                <td>nie</td>
                <td>złożone nieliniowe układy bez zwartego modelu</td>
              </tr>
            </tbody>
          </table>
          <p>
            Każda z metod ma swój kanon teoretyczny — ich pełne
            wyprowadzenia wymagają osobnego semestru. Tu pokazujemy{" "}
            <em>dlaczego</em> i <em>jak wygląda zachowanie</em> — z linkami
            do dalszej lektury.
          </p>
        </section>

        {/* §1 gain scheduling */}
        <section id="scheduling" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>1. Gain scheduling — tablica gainów</h2>
            <p>
              Najprostsza forma adaptacji: zamiast jednego stałego{" "}
              <M tex="K_p" />, mamy <em>tablicę</em> wzmocnień indeksowaną
              po <em>scheduling variable</em> — obserwowalnym parametrze
              wpływającym na dynamikę. Wartości gainów są precomputowane
              offline (linearyzacja w punktach roboczych + LQR/PID per
              punkt); online robi się tylko interpolację.
            </p>
            <MathBlock tex="K_p(t) = \mathrm{lookup}\big(\xi(t)\big), \qquad \xi = \text{wysokość, prędkość, kąt, temperatura...}" />
            <p>
              W demo poniżej plant jest pierwszego rzędu z jawnie zmieniającym
              się parametrem <M tex="a(t)" />. Kontroler scheduled używa{" "}
              <M tex="K_p(a)" /> tak, by zamknięta pętla zawsze miała ten
              sam biegun; fixed używa stałego K_p obliczonego dla{" "}
              <M tex="a_0" />.
            </p>
          </div>
          <GainSchedulingDemo />
        </section>

        {/* §2 MRAC */}
        <section id="mrac" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>2. MRAC — adaptacja parametrów online</h2>
            <p>
              MRAC (Model Reference Adaptive Control) jest klasykiem z lat
              60. (Whitaker, MIT). Klucz: zamiast tabeli gainów,
              <em>kontroler sam dostraja</em> swoje parametry tak, by
              wymusić zachowanie planta zgodnie z reference model. Zaletą
              względem gain scheduling: nie wymaga obserwowalności
              parametrów planta — obserwujemy tylko błąd śledzenia.
            </p>
            <p>
              Plant pierwszego rzędu z nieznanymi parametrami:
            </p>
            <MathBlock tex="\dot x = a\,x + b\,u, \qquad \text{(a, b nieznane)}" />
            <p>
              Reference model:
            </p>
            <MathBlock tex="\dot x_m = a_m\,x_m + b_m\,r, \qquad a_m < 0\;\text{(stabilny)}." />
            <p>
              Kontroler:
            </p>
            <MathBlock tex="u = \theta_x\,x + \theta_r\,r" />
            <p>
              z adaptowanymi parametrami. Prawo adaptacji wynika z
              kandydata Lapunowa{" "}
              <M tex="V = \tfrac12 e^2 + \tfrac{b}{2\gamma}(\tilde\theta_x^2 + \tilde\theta_r^2)" />:
            </p>
            <MathBlock tex="\dot \theta_x = \gamma\, e\, x, \qquad \dot \theta_r = \gamma\, e\, r." />
            <p>
              Stąd <M tex="\dot V = a_m\, e^2 \le 0" />, więc{" "}
              <M tex="e \to 0" /> (zbieżność błędu śledzenia z lematu
              Barbalata). Konwergencja parametrów do{" "}
              <M tex="\theta^*" /> wymaga warunku PE — sygnał <M tex="r" />{" "}
              musi mieć „dość dużo" niezależnych częstotliwości.
            </p>
          </div>
          <MRACDemo />
        </section>

        {/* §3 RL */}
        <section id="rl" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>3. RL-based — uczenie polityki bez modelu</h2>
            <p>
              Reinforcement learning zaszedł do sterowania od strony
              uczenia maszynowego. Idea: zamiast pisać kontroler analitycznie
              z modelu planta, niech <em>polityka sterowania</em>{" "}
              <M tex="\pi(s) \mapsto u" /> będzie funkcją uczoną z eksperymentów
              („symulator albo realny plant + nagroda za dobre zachowanie").
            </p>
            <p>
              Setup MDP (Markov Decision Process):
            </p>
            <ul>
              <li>
                Stan <M tex="s_t" /> — pełna obserwacja planta
              </li>
              <li>
                Akcja <M tex="a_t = \pi(s_t)" /> — sterowanie wybrane przez
                politykę
              </li>
              <li>
                Plant: <M tex="s_{t+1} = f(s_t, a_t)" />
              </li>
              <li>
                Nagroda <M tex="r_t = R(s_t, a_t)" /> — funkcja sukcesu.
                Klasycznie ujemna od kosztu LQR:{" "}
                <M tex="r_t = -(s_t^T Q s_t + u_t^T R u_t)" />.
              </li>
            </ul>
            <p>
              Cel: znaleźć politykę maksymalizującą oczekiwaną dyskontowaną
              sumę nagród <M tex="\mathbb{E}\left[\sum_t \gamma^t r_t\right]" />.
              Algorytmy:
            </p>
            <ul>
              <li>
                <strong>Q-learning</strong> (Watkins 1989), DQN (Mnih 2015) —
                uczy funkcji wartości akcji, polityka pochodna
              </li>
              <li>
                <strong>Policy gradient</strong>, PPO, TRPO — uczy bezpośrednio
                polityki gradientem nagród
              </li>
              <li>
                <strong>Actor-critic</strong>, SAC, DDPG — łączy oba podejścia
              </li>
              <li>
                <strong>Model-based RL</strong> — uczy modelu f̂ obok polityki,
                planuje na nim
              </li>
            </ul>
            <p>
              Dla układów liniowych klasyczny LQR jest <em>RL z dokładnie
              znanym modelem i analitycznym rozwiązaniem</em>. RL ma sens
              wtedy, gdy:
            </p>
            <ul>
              <li>plant jest silnie nieliniowy i nie da się z niego zrobić zwartego modelu</li>
              <li>cel sterowania nie da się sformułować jako prosty kwadrat (rozproszone wymagania, sukces binarny)</li>
              <li>
                interakcja z plantem jest tania (symulator, gra, robot z
                resetowalnym otoczeniem)
              </li>
            </ul>
            <p>
              <strong>Przykłady udanych zastosowań RL w sterowaniu</strong>:
              quadrotor sterowany przez polityki uczone w symulacji
              (Hwangbo 2017), robotyka miękkiego dotyku (OpenAI 2019),
              fuzja plazmy w tokamaku (Degrave 2022), redukcja kosztu
              chłodzenia w data centers (DeepMind 2016).
            </p>
            <p>
              <strong>Główne wyzwania RL w sterowaniu</strong>: sample
              efficiency (potrzeba wielu epizodów), bezpieczeństwo podczas
              uczenia (eksploracja może uszkodzić plant), brak gwarancji
              stabilności (polityka uczona to czarna skrzynka — żadna
              analiza Lapunowa). Aktywny obszar badawczy: <em>safe RL</em>,{" "}
              <em>constrained RL</em>, łączenie RL z gwarancjami klasycznej
              teorii sterowania (RL guided by CBF, RL constrained by
              MPC).
            </p>
          </div>
        </section>

        {/* §4 dalej */}
        <section id="dalej" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>4. Co dalej — kierunki rozszerzenia</h2>
            <p>
              Cały kurs — moduły 0–7 plus ten bonus — pokrywa kanon
              klasycznego sterowania liniowego, ślizgowego i predykcyjnego.
              Świat jest większy. Trzy główne kierunki dalszego studiowania:
            </p>

            <h3>A. Pogłębienie klasyki</h3>
            <ul>
              <li>
                <strong>Robust control formal</strong> — H∞, μ-synthesis,
                LMI-based methods. Kanon: Skogestad &amp; Postlethwaite,
                Zhou Doyle Glover.{" "}
                <a href="/topics/h-infinity" className="text-[var(--accent)] hover:underline">
                  /topics/h-infinity
                </a>
              </li>
              <li>
                <strong>Sterowanie nieliniowe</strong> — backstepping,
                feedback linearization, flatness, passivity-based.
                Kanon: Khalil „Nonlinear Systems", Krstić „Nonlinear and
                Adaptive Control Design", Slotine &amp; Li „Applied
                Nonlinear Control". Patrz{" "}
                <a href="/topics" className="text-[var(--accent)] hover:underline">
                  atlas
                </a>{" "}
                — 6 z 10 stubów to właśnie nieliniowe metody.
              </li>
              <li>
                <strong>Estymacja stanu</strong> — Kalman, EKF, UKF,
                particle filters, sliding mode observer. Niezbędne, gdy
                plant ma więcej zmiennych stanu niż czujników.
              </li>
              <li>
                <strong>Higher-order MPC</strong> — Nonlinear MPC, Robust
                MPC (tube), Stochastic MPC, Economic MPC, Distributed MPC.
                Kanon: Rawlings, Mayne, Diehl „Model Predictive Control".
              </li>
            </ul>

            <h3>B. Sterowanie domenowe</h3>
            <ul>
              <li>
                <strong>Sterowanie impedancyjne</strong> — robotyka
                współpracująca, kobotyka. Patrz{" "}
                <a href="/topics/impedance-control" className="text-[var(--accent)] hover:underline">
                  /topics/impedance-control
                </a>{" "}
                — flagowane jako kandydat na kolejny pełny moduł kursu.
              </li>
              <li>
                <strong>Visual servoing</strong> — sterowanie z pomiarem
                kamerą, IBVS, PBVS. Manipulacja, drony.
              </li>
              <li>
                <strong>Distributed and networked control</strong> —
                sterowanie z ograniczonym pasmem komunikacji, multi-agent
                systems, consensus algorithms.
              </li>
              <li>
                <strong>Power electronics control</strong> — modulacja PWM,
                konwersja DC/AC, sterowanie inwerterami.
              </li>
            </ul>

            <h3>C. Uczące się sterowanie</h3>
            <ul>
              <li>
                <strong>Model-based RL</strong> — łączy klasyczne MPC z
                uczonymi modelami dynamiki (e.g., Gaussian processes,
                neural ODEs).
              </li>
              <li>
                <strong>Imitation learning</strong> — kontroler uczy się od
                eksperta (nagrane sterowania, behavioural cloning).
              </li>
              <li>
                <strong>Iterative Learning Control</strong> — patrz{" "}
                <a href="/topics/ilc" className="text-[var(--accent)] hover:underline">
                  /topics/ilc
                </a>
                . Klasyk dla zadań powtarzalnych — łączy się dobrze z RL.
              </li>
              <li>
                <strong>Safe RL i Control Barrier Functions</strong> —
                klasycznie inżynierski sposób na gwarancje bezpieczeństwa
                w RL. Aktywny obszar badawczy.
              </li>
            </ul>

            <h3>D. Lektury rekomendowane do dalszego kursu</h3>
            <ul>
              <li>
                <strong>Khalil, „Nonlinear Systems"</strong> (3rd ed.) —
                kanon dla wszystkiego nieliniowego.
              </li>
              <li>
                <strong>Åström &amp; Murray, „Feedback Systems"</strong> —
                doskonały podręcznik wprowadzający (online za darmo).
              </li>
              <li>
                <strong>Rawlings, Mayne &amp; Diehl, „Model Predictive
                Control"</strong> — kanon MPC.
              </li>
              <li>
                <strong>Sutton &amp; Barto, „Reinforcement Learning"</strong>{" "}
                — kanon RL (online za darmo).
              </li>
              <li>
                <strong>Bertsekas, „Reinforcement Learning and Optimal
                Control"</strong> — most między klasycznym sterowaniem
                optymalnym a RL.
              </li>
            </ul>

            <p className="text-[var(--muted)]">
              Tam, gdzie kurs się kończy, zaczyna się badanie. Każdy z
              punktów A/B/C to oddzielny semestr lub specjalizacja
              doktoranta.
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
