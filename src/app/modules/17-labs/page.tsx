import { ModuleHeader } from "@/components/ui/module-header";
import { LabTunePID } from "@/components/labs/lab-tune-pid";

export default function Module17() {
  return (
    <>
      <ModuleHeader slug="17-labs" />
      <div className="px-8 py-8 max-w-5xl space-y-12">
        <section className="prose-ik max-w-none">
          <h2>Zadania laboratoryjne z auto-gradingiem</h2>
          <p>
            Interaktywne wyzwania dla studentów. Każde zadanie ma:
          </p>
          <ul>
            <li>Konkretny plant + scenariusz</li>
            <li>Cel optymalizacji (np. minimum IAE)</li>
            <li>Ograniczenia bezpieczeństwa (np. M_p &lt; 10%)</li>
            <li>
              Automatyczny scoring (0–100) z wskaźnikiem zaliczenia
            </li>
            <li>Wizualizacja trajektorii w czasie rzeczywistym</li>
          </ul>
          <p>
            Cel pedagogiczny: studenci tunują regulatory{" "}
            <em>do skutku</em>, otrzymują natychmiastową informację
            zwrotną i konkurują z optymalnym rozwiązaniem referencyjnym.
            Lepsze niż papierowe zadania domowe, bo widać konsekwencje
            decyzji.
          </p>
        </section>

        <LabTunePID />

        <section className="rounded-lg border border-dashed border-[var(--panel-border)] bg-[var(--code-bg)] px-5 py-4 text-sm leading-relaxed">
          <h3 className="text-base font-semibold mb-2">Następne zadania w planach</h3>
          <ul className="ml-5 list-disc space-y-1 text-[var(--muted)]">
            <li>
              <strong>Lab #2</strong> — dostrojenie SMC dla cart-pole (λ, η, K_smc)
              z penalty na chattering
            </li>
            <li>
              <strong>Lab #3</strong> — projekt LQR z wyborem Q, R dla osiągnięcia
              zadanej szybkości i przeregulowania
            </li>
            <li>
              <strong>Lab #4</strong> — strojenie filtra Kalmana (Q, R) dla planta
              z szumem o znanym σ
            </li>
            <li>
              <strong>Lab #5</strong> — projekt MPC z constraints: horyzont,
              wagi, u_max
            </li>
            <li>
              <strong>Lab #6</strong> — projekt pętli Bode dla planta o zadanej
              transmitancji: PM ≥ 45°, ω_c ≥ 5 rad/s
            </li>
            <li>
              <strong>Lab #7</strong> — identyfikacja MSD z zaszumionej
              odpowiedzi skokowej; sprawdzenie błędu estymacji parametrów
            </li>
          </ul>
          <p className="mt-3 text-[var(--muted)]">
            Każde zadanie z presetami trzech poziomów trudności: łatwy
            (luźne ograniczenia), standardowy (zaliczenie), trudny
            (ranking optymalny). Auto-grading przez funkcję
            scoringową specyficzną dla zadania.
          </p>
        </section>
      </div>
    </>
  );
}
