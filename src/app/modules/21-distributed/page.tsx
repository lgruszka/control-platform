import { ModuleHeader } from "@/components/ui/module-header";
import { ConsensusDemo } from "@/components/research/consensus-demo";
import { Math as M, MathBlock } from "@/components/ui/math";

export default function Module21() {
  return (
    <>
      <ModuleHeader slug="21-distributed" />
      <div className="px-8 py-8 max-w-5xl space-y-12">
        <section className="prose-ik max-w-none">
          <h2>Distributed control — wiele agentów, lokalna komunikacja</h2>
          <p>
            Wszystkie poprzednie moduły zakładały <em>jeden</em> regulator
            sterujący jednym plantem. Dla dużych systemów (flota dronów,
            sieć energetyczna, multi-robot factory) potrzebujemy{" "}
            <strong>distributed control</strong>: wielu agentów, każdy z
            własnym pomiarem i sterowaniem, ograniczona komunikacja.
          </p>
        </section>

        <section className="prose-ik max-w-none">
          <h3>Consensus algorithm — fundament</h3>
          <div className="not-prose rounded-lg border border-[var(--panel-border)] bg-[var(--accent-muted)] px-4 py-3 text-sm mb-4">
            <strong>Analogia.</strong> Wyobraź sobie grupę przyjaciół
            ustalających, którego dnia spotkać się. Każdy ma swoje
            preferencje. Bez „centralnego organizatora" rozmawiają z
            sąsiadami w kręgu, uśredniają opinie z najbliższymi. Po
            kilku rundach wszyscy zbiegają do wspólnej daty. To jest
            consensus.
          </div>

          <p>
            Sformalizowanie: N agentów ze stanami{" "}
            <M tex="x_1, x_2, \ldots, x_N \in \mathbb{R}" />. Każdy
            agent ma sąsiadów{" "}
            <M tex="\mathcal{N}_i" /> w grafie komunikacji.
            Algorytm consensus:
          </p>
          <MathBlock tex="\dot x_i = K \sum_{j \in \mathcal{N}_i} (x_j - x_i)" />
          <p>
            <strong>Twierdzenie</strong> (Olfati-Saber, Murray 2004): jeśli
            graf jest <em>spójny</em> (połączony), wszystkie{" "}
            <M tex="x_i" /> zbiegają do wspólnej wartości{" "}
            <M tex="\bar x = \tfrac{1}{N}\sum x_i(0)" /> — średniej
            stanów początkowych.
          </p>
        </section>

        <ConsensusDemo />

        <section className="prose-ik max-w-none">
          <h3>Macierz Laplacianu grafu</h3>
          <p>
            Algorytm consensus w postaci macierzowej:
          </p>
          <MathBlock tex="\dot{\mathbf{x}} = -K\,L\,\mathbf{x}" />
          <p>
            gdzie L = Laplacian grafu komunikacji. Stabilność i tempo
            zbieżności określa <em>spektrum L</em>:
          </p>
          <ul>
            <li>
              <M tex="\lambda_0 = 0" /> (zawsze) — wektor własny{" "}
              <M tex="\mathbf{1}" /> (consensus = uśrednienie)
            </li>
            <li>
              <M tex="\lambda_1 > 0" /> (drugie najmniejsze, algebraic
              connectivity) — wyznacza tempo zbieżności
            </li>
            <li>
              Im większe <M tex="\lambda_1" />, tym szybsze zbieganie
            </li>
          </ul>
          <p>
            Topologia ma znaczenie:
          </p>
          <ul>
            <li>
              <strong>Complete graph</strong> — <M tex="\lambda_1 = N" /> —
              najszybsze, ale O(N²) komunikacji
            </li>
            <li>
              <strong>Ring</strong> — <M tex="\lambda_1 = O(1/N^2)" /> — wolne,
              ale tanio komunikacyjnie
            </li>
            <li>
              <strong>Star</strong> — <M tex="\lambda_1 = 1" /> — agent
              centralny jest single-point-of-failure
            </li>
          </ul>
        </section>

        <section className="prose-ik max-w-none">
          <h3>Formation control</h3>
          <p>
            Uogólnienie consensus: zamiast tej samej wartości, agenci mają
            osiągnąć <em>zadaną formację</em> (np. flota dronów w
            trójkącie). Sterowanie:
          </p>
          <MathBlock tex="\dot x_i = K \sum_{j \in \mathcal N_i} \big((x_j - x_i) - d_{ij}\big)" />
          <p>
            Gdzie <M tex="d_{ij}" /> = pożądana różnica między agentami.
            Stabilność dla acyklicznych grafów łatwa, dla cyklicznych —
            wymagana spójność warunków <M tex="d_{ij}" />.
          </p>

          <h3>Distributed optimization</h3>
          <p>
            Każdy agent ma własną funkcję kosztu{" "}
            <M tex="f_i(x)" />, chcemy znaleźć{" "}
            <M tex="x^* = \arg\min \sum f_i(x)" />. <em>ADMM</em>{" "}
            (Alternating Direction Method of Multipliers, Boyd 2011) —
            klasyczna metoda distributed optimization.
          </p>
          <p>
            Każdy agent rozwiązuje lokalne sub-problem, wymienia
            informację z sąsiadami przez <em>dual variables</em>.
            Konwerguje do globalnego optimum bez centralnego
            koordynatora. Stosowane w smart grids, federated learning,
            distributed MPC.
          </p>
        </section>

        <section className="prose-ik max-w-none">
          <h3>Cyber-physical security</h3>
          <p>
            Systemy distributed są <em>wrażliwe</em> na ataki cybernetyczne:
            kompromitacja jednego agenta może rozprzestrzenić się przez
            graf komunikacji.
          </p>
          <ul>
            <li>
              <strong>Byzantine attacks</strong> — kompromitowany agent
              wysyła sygnały arbitralne. Klasyczne consensus zawodzi.
              <em>Byzantine-robust consensus</em> (Lamport 1982) wymaga
              co najmniej <M tex="3f + 1" /> agentów dla tolerancji f
              kompromitowanych.
            </li>
            <li>
              <strong>Replay attacks</strong> — napastnik nagrywa dane,
              odtwarza po fakcie. Wymaga timestampy i kryptografii.
            </li>
            <li>
              <strong>Resilient state estimation</strong> (Pasqualetti,
              Bicchi, Bullo 2013) — observers tolerant na małą liczbę
              kompromitowanych pomiarów.
            </li>
          </ul>
        </section>

        <section className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] px-5 py-4 text-sm leading-relaxed">
          <h3 className="text-base font-semibold mb-2">Zastosowania</h3>
          <ul className="ml-5 list-disc space-y-1 text-[var(--muted)]">
            <li>
              <strong>Floty dronów</strong> — formation flying, search and
              rescue, cargo delivery
            </li>
            <li>
              <strong>Smart grid</strong> — distributed control sieci
              elektrycznej z odnawialnymi źródłami
            </li>
            <li>
              <strong>Autonomic vehicles</strong> — platooning, cooperative
              perception, intersection management
            </li>
            <li>
              <strong>Sensor networks</strong> — distributed estimation,
              data fusion
            </li>
            <li>
              <strong>Networked manufacturing</strong> — koordynacja wielu
              robotów na linii produkcyjnej
            </li>
          </ul>
          <p className="mt-3 text-[var(--muted)]">
            Kanon: Olfati-Saber, Fax, Murray „Consensus and Cooperation in
            Networked Multi-Agent Systems" (2007) — przegląd. Bullo,
            Cortés, Martínez „Distributed Control of Robotic Networks"
            (2009) — pełna teoria.
          </p>
        </section>
      </div>
    </>
  );
}
