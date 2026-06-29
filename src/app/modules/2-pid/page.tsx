import { ModuleHeader } from "@/components/ui/module-header";
import { PIDIsolation } from "@/components/control/pid-isolation";
import { ZNTuning } from "@/components/control/zn-tuning";
import { AntiWindupDemo } from "@/components/control/antiwindup-demo";
import { DerivativeKickDemo } from "@/components/control/derivative-kick-demo";
import { NumericalExample } from "@/components/control/numerical-example";
import { Math as M, MathBlock } from "@/components/ui/math";

const TOC = [
  { id: "izolacja", title: "1. Człony P, I, D w izolacji" },
  { id: "tuning", title: "2. Strojenie — Ziegler-Nichols i ręczne" },
  { id: "antiwindup", title: "3. Anti-windup — clamping i back-calculation" },
  { id: "dkick", title: "4. Derivative kick i filtr na D" },
];

export default function Module2() {
  return (
    <>
      <ModuleHeader slug="2-pid" />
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
            PID rządzi 90% układów regulacji w przemyśle — od termostatów po
            autopiloty rakiet. Każdy z trzech członów ma jasne zadanie i
            przewidywalny tradeoff. Reszta to inżynieria detali: jak nie
            uszkodzić aktuatora, jak nie zwariować pod saturacją, jak strojąć
            bez modelu.
          </p>
        </nav>

        <section className="prose-ik max-w-none">
          <h2>Wzór i intuicja</h2>
          <p>
            Trzy człony, jedna definicja, każdy z jasną rolą:
          </p>
          <MathBlock tex="u(t) = K_p\,e(t) \;+\; K_i\!\int_0^t e(\tau)\,d\tau \;+\; K_d\,\dot e(t), \qquad e = r - y." />
          <ul>
            <li>
              <strong>P (proportional)</strong> — natychmiastowa odpowiedź na
              błąd. Większe <M tex="K_p" /> oznacza szybszą reakcję, ale i
              większe oscylacje. Dla plant typu{" "}
              <M tex="1/(ms^2 + cs + k)" /> sam P daje uchyb ustalony{" "}
              <M tex="e_{ss} = k/(k + K_p)" />.
            </li>
            <li>
              <strong>I (integral)</strong> — akumuluje błąd w czasie. Tak
              długo jak <M tex="e \neq 0" />, całka rośnie i sygnał
              sterowania się zmienia. Konsekwencja: jedyny sposób na uzyskanie
              <em> zerowego</em> uchybu ustalonego pod stałym zaburzeniem.
              Cena: opóźnienie fazowe (90°), które przyczynia się do
              oscylacji.
            </li>
            <li>
              <strong>D (derivative)</strong> — reaguje na <em>tempo zmiany</em>{" "}
              błędu. Działa jak „przewidywanie": jeśli błąd rośnie szybko,
              D dorzuca dodatkowe sterowanie wcześniej, niż zrobiłby to sam
              P. Tłumi oscylacje. Cena: wzmacnia szum pomiarowy (różniczka
              szumu jest jeszcze hałaśliwsza) i ma problem z derivative
              kick przy skokach referencji.
            </li>
          </ul>
        </section>

        <NumericalExample
          title="PID na MSD — 4 pierwsze kroki krok-po-kroku"
          scenario={
            <span>
              Plant MSD: <M tex="m = 1" />, <M tex="c = 2" />, <M tex="k = 4" />.
              Stan początkowy <M tex="x_0 = 0" />, <M tex="\dot x_0 = 0" />.
              Referencja <M tex="r = 1" /> (skok w <M tex="t=0" />). PID:{" "}
              <M tex="K_p = 8" />, <M tex="K_i = 4" />, <M tex="K_d = 2" />.
              Całkowanie: jawny Euler z <M tex="\Delta t = 0{.}01" />.
              Aproksymacja pochodnej: <M tex="\dot e \approx (e_k - e_{k-1})/\Delta t" />,
              całka: <M tex="I_k = I_{k-1} + e_{k-1} \cdot \Delta t" />.
            </span>
          }
        >
          <p>
            Iteracja kontrolera: <M tex="u_k = K_p\,e_k + K_i\,I_k + K_d\,\dot e_k" />.
            Dynamika plant: <M tex="\ddot x = (u - c\dot x - k x)/m" />.
            Schemat Euler: <M tex="x_{k+1} = x_k + \Delta t \cdot \dot x_k" />,{" "}
            <M tex="\dot x_{k+1} = \dot x_k + \Delta t \cdot \ddot x_k" />.
          </p>
          <div className="overflow-x-auto">
            <table className="text-xs font-mono w-full border-collapse">
              <thead>
                <tr className="border-b border-[var(--panel-border)] text-[var(--muted)]">
                  <th className="text-left py-1.5 pr-3">k</th>
                  <th className="text-right py-1.5 px-2">t</th>
                  <th className="text-right py-1.5 px-2">x</th>
                  <th className="text-right py-1.5 px-2">ẋ</th>
                  <th className="text-right py-1.5 px-2">e</th>
                  <th className="text-right py-1.5 px-2">I</th>
                  <th className="text-right py-1.5 px-2">ė</th>
                  <th className="text-right py-1.5 px-2">u</th>
                  <th className="text-right py-1.5 pl-2">ẍ</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-[var(--panel-border)]/40">
                  <td className="py-1 pr-3">0</td>
                  <td className="text-right px-2">0.0000</td>
                  <td className="text-right px-2">0.0000</td>
                  <td className="text-right px-2">0.0000</td>
                  <td className="text-right px-2">1.0000</td>
                  <td className="text-right px-2">0.0000</td>
                  <td className="text-right px-2">0.0000</td>
                  <td className="text-right px-2 text-[var(--c-control)]">8.0000</td>
                  <td className="text-right pl-2">8.0000</td>
                </tr>
                <tr className="border-b border-[var(--panel-border)]/40">
                  <td className="py-1 pr-3">1</td>
                  <td className="text-right px-2">0.0100</td>
                  <td className="text-right px-2">0.0000</td>
                  <td className="text-right px-2">0.0800</td>
                  <td className="text-right px-2">1.0000</td>
                  <td className="text-right px-2">0.0100</td>
                  <td className="text-right px-2">0.0000</td>
                  <td className="text-right px-2 text-[var(--c-control)]">8.0400</td>
                  <td className="text-right pl-2">7.8800</td>
                </tr>
                <tr className="border-b border-[var(--panel-border)]/40">
                  <td className="py-1 pr-3">2</td>
                  <td className="text-right px-2">0.0200</td>
                  <td className="text-right px-2">0.0008</td>
                  <td className="text-right px-2">0.1588</td>
                  <td className="text-right px-2">0.9992</td>
                  <td className="text-right px-2">0.0200</td>
                  <td className="text-right px-2">−0.0800</td>
                  <td className="text-right px-2 text-[var(--c-control)]">7.9136</td>
                  <td className="text-right pl-2">7.5928</td>
                </tr>
                <tr className="border-b border-[var(--panel-border)]/40">
                  <td className="py-1 pr-3">3</td>
                  <td className="text-right px-2">0.0300</td>
                  <td className="text-right px-2">0.0024</td>
                  <td className="text-right px-2">0.2347</td>
                  <td className="text-right px-2">0.9976</td>
                  <td className="text-right px-2">0.0300</td>
                  <td className="text-right px-2">−0.1588</td>
                  <td className="text-right px-2 text-[var(--c-control)]">7.7832</td>
                  <td className="text-right pl-2">7.3043</td>
                </tr>
                <tr>
                  <td className="py-1 pr-3">4</td>
                  <td className="text-right px-2">0.0400</td>
                  <td className="text-right px-2">0.0047</td>
                  <td className="text-right px-2">0.3078</td>
                  <td className="text-right px-2">0.9953</td>
                  <td className="text-right px-2">0.0400</td>
                  <td className="text-right px-2">−0.2347</td>
                  <td className="text-right px-2 text-[var(--c-control)]">7.6300</td>
                  <td className="text-right pl-2">7.0234</td>
                </tr>
              </tbody>
            </table>
          </div>
          <details>
            <summary className="cursor-pointer text-xs text-[var(--accent)] hover:underline">
              ▸ Wyprowadzenie wiersza <M tex="k = 2" /> ręcznie
            </summary>
            <div className="mt-2 ml-3 text-xs space-y-1 text-[var(--muted)]">
              <p>
                Z wiersza <M tex="k=1" /> mamy <M tex="x=0" />,{" "}
                <M tex="\dot x = 0{.}08" />, <M tex="\ddot x = 7{.}88" />.
                Aktualizacja Euler:
              </p>
              <p>
                <M tex="x_2 = 0 + 0{.}01 \cdot 0{.}08 = 0{.}0008" />
              </p>
              <p>
                <M tex="\dot x_2 = 0{.}08 + 0{.}01 \cdot 7{.}88 = 0{.}1588" />
              </p>
              <p>
                <M tex="e_2 = 1 - 0{.}0008 = 0{.}9992" />
              </p>
              <p>
                <M tex="I_2 = I_1 + e_1 \cdot \Delta t = 0{.}01 + 1 \cdot 0{.}01 = 0{.}02" />
              </p>
              <p>
                <M tex="\dot e_2 = (0{.}9992 - 1) / 0{.}01 = -0{.}08" />
              </p>
              <p>
                <M tex="u_2 = 8 \cdot 0{.}9992 + 4 \cdot 0{.}02 + 2 \cdot (-0{.}08) = 7{.}9936 + 0{.}08 - 0{.}16 = 7{.}9136" />
              </p>
              <p>
                <M tex="\ddot x_2 = (7{.}9136 - 2 \cdot 0{.}1588 - 4 \cdot 0{.}0008)/1 = 7{.}5928" />
              </p>
            </div>
          </details>
        </NumericalExample>

        {/* §1 izolacja */}
        <section id="izolacja" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>1. Człony P, I, D w izolacji</h2>
            <p>
              Cztery konfiguracje na tym samym plant (mass-spring-damper z
              modułu 1), pod tym samym skokiem referencji. Pokazują, co
              każdy człon robi w izolacji i jak składają się razem.
            </p>
          </div>
          <PIDIsolation />
        </section>

        {/* §2 strojenie */}
        <section id="tuning" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>2. Strojenie — Ziegler-Nichols i ręczne</h2>
            <p>
              Ziegler i Nichols zaproponowali w 1942 dwie recepty
              empiryczne — z ich pomocą można dostroić PID <em>bez</em>{" "}
              znajomości modelu. Pierwsza, którą tu prezentujemy, polega na
              doprowadzeniu zamkniętej pętli do oscylacji na granicy
              stabilności i odczytaniu dwóch liczb: wzmocnienia krytycznego{" "}
              <M tex="K_u" /> i okresu drgań <M tex="T_u" />.
            </p>
            <p>
              Dla naszego prostego mass-spring-damper'a Z-N nie zadziała —
              układ drugiego rzędu z dodatnim tłumieniem nigdy nie osiąga
              granicznych oscylacji pod sterowaniem czysto proporcjonalnym
              (bieguny pozostają w lewej półpłaszczyźnie dla{" "}
              <M tex="K_p > 0" />
              ). Potrzebujemy plant <em>wyższego rzędu</em>; tutaj używamy
              kanonicznego <M tex="G(s) = 1/(s+1)^3" />, dla którego{" "}
              <M tex="K_u = 8" /> i{" "}
              <M tex="T_u = 2\pi/\sqrt{3} \approx 3.63" /> s.
            </p>
          </div>
          <ZNTuning />
        </section>

        {/* §3 anti-windup */}
        <section id="antiwindup" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>3. Anti-windup — clamping i back-calculation</h2>
            <p>
              Każdy aktuator fizyczny ma graniczne wartości — silnik prądu
              stałego nie wytwa moment większy niż <M tex="K_t \cdot i_{a,max}" />,
              zawór nie otworzy się więcej niż na 100%. Z perspektywy
              regulatora to <em>saturacja</em>: <M tex="u" /> przycinane do{" "}
              <M tex="[u_{min}, u_{max}]" />.
            </p>
            <p>
              W obecności saturacji zwykłe PID popełnia subtelny błąd:
              integrator dalej akumuluje, mimo że jego wkład{" "}
              <M tex="K_i \int e" /> nie ma wpływu na faktyczne sterowanie.
              Po wyjściu z saturacji regulator musi „odkręcić" zgromadzone
              napięcie — odpowiedź ma długi ogon i często duże
              przeregulowanie. Anti-windup to dwie standardowe poprawki:{" "}
              <em>clamping</em> (warunkowa integracja) i{" "}
              <em>back-calculation</em>.
            </p>
          </div>
          <AntiWindupDemo />
        </section>

        {/* §4 derivative kick */}
        <section id="dkick" className="space-y-5 scroll-mt-8">
          <div className="prose-ik max-w-none">
            <h2>4. Derivative kick i filtr na D</h2>
            <p>
              Druga klasyczna pułapka PID: <em>derivative kick</em>. Gdy
              referencja zmienia się skokowo, klasyczne <M tex="D = K_d \cdot \dot e" />
              {" "}generuje impulsowy strzał w sterowaniu, który może
              uszkodzić aktuator albo wprowadzić go w głęboką saturację.
              Dwa rozwiązania: liczyć D od pomiaru zamiast od błędu, lub
              przepuścić D przez filtr dolnoprzepustowy.
            </p>
          </div>
          <DerivativeKickDemo />
        </section>

        <section className="rounded-lg border border-[var(--panel-border)] bg-[var(--code-bg)] px-5 py-4 text-sm leading-relaxed">
          <h3 className="text-base font-semibold mb-2">
            Co ten moduł świadomie pomija
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-[var(--muted)]">
            <li>
              <strong>Feed-forward</strong> dla śledzenia trajektorii (
              <M tex="u_{ff} = m\ddot r + c\dot r + k r" /> obok PID na
              uchybie) — częściowo pokazane w module 0 §2.
            </li>
            <li>
              <strong>Druga metoda Z-N</strong> z odpowiedzi skokowej w
              otwartej pętli (parametry <M tex="L, T" />) — bardziej
              użyteczna w przemyśle procesowym.
            </li>
            <li>
              <strong>Cohen-Coon, IMC, lambda-tuning</strong> — alternatywne
              recepty empiryczne, każda ze swoimi zaletami w specyficznych
              klasach planta.
            </li>
            <li>
              <strong>PID dla manipulatora odwróconego</strong> (cart-pole) —
              w module 0 §5 pokazaliśmy, że PID stabilizuje, ale jest to
              regulator wbudowany w schemat full-state. Pełen projekt PID
              dla cart-pole wymaga zewnętrznej pętli położeniowej i
              wewnętrznej kątowej (struktura kaskadowa).
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}
