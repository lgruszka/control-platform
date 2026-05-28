import { ModuleHeader } from "@/components/ui/module-header";
import { PIDIsolation } from "@/components/control/pid-isolation";
import { ZNTuning } from "@/components/control/zn-tuning";
import { AntiWindupDemo } from "@/components/control/antiwindup-demo";
import { DerivativeKickDemo } from "@/components/control/derivative-kick-demo";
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
