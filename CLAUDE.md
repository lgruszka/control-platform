# CLAUDE.md — bootstrap dla nowego projektu dydaktycznego (teoria sterowania)

Ten dokument jest **kompletnym briefem startowym** dla nowej instancji Claude Code, który ma zbudować analogiczną aplikację jak `ik-platform` (interaktywne materiały dydaktyczne dla studentów politechniki), ale na temat **algorytmów sterowania automatycznego** — PID, SMC (z wariantami), MPC. Dokument zawiera:

1. **Filozofię projektu** — jak myśleć o materiale dydaktycznym, żeby nie był abstrakcyjny.
2. **Stack i konwencje techniczne** — co wybrać i dlaczego.
3. **Wzorce komponentów i wizualizacji** — przepisy, które się sprawdziły.
4. **Pułapki techniczne** — szczególnie SSR/hydration, których nie odkryjesz sam.
5. **Propozycja struktury modułów** — punkt wyjścia, do dyskusji z użytkownikiem.

Skopiuj ten plik jako `CLAUDE.md` do katalogu nowego projektu i powiedz Claude: „Przeczytaj `CLAUDE.md` i zaproponuj plan pracy."

---

## 1. Profil użytkownika i odbiorców

**Użytkownik** to wykładowca robotyki/automatyki na politechnice. Solidne tło teoretyczne (równania różniczkowe, przestrzeń stanów, Lapunow, optymalizacja wypukła) i programistyczne. Język komunikacji: **polski**. Używaj precyzyjnej terminologii bez popularno-naukowych uproszczeń.

**Studenci** to grupa kierunkowa Politechniki, kurs zaawansowany (semestr 5+). Mają już za sobą: rachunek różniczkowy, podstawy układów dynamicznych, transformatę Laplace'a. Brakuje im **intuicji** za algorytmami sterowania — wiedzą wzór na PID, ale nie czują dlaczego I-człon prowadzi do wind-upu, dlaczego SMC „chattereruje", co MPC „przewiduje" i jak.

**Cel**: aplikacja nie ma „uczyć od zera". Ma **wytwarzać intuicję** za algorytmami, których wzory studenci już widzą w notatkach. Każdy moduł odpowiada na pytanie typu „dlaczego tak się dzieje", pokazując to **na konkretnym, sterowanym obiekcie** w przeglądarce.

## 2. Filozofia: „mniej abstrakcyjnie, bardziej namacalnie"

Każdy algorytm sterowania ma być pokazany przez:

1. **Konkretny obiekt fizyczny** (plant) — wahadło odwrócone, masa-sprężyna-tłumik, silnik DC, pojazd boczny, dwa zbiorniki.
2. **Wykres czasowy z parametrem do regulowania** — student rusza suwakiem `Kp` i widzi natychmiast jak zmienia się odpowiedź skokowa.
3. **Trajektorię w przestrzeni stanów** (phase portrait) — szczególnie ważne dla SMC (powierzchnia ślizgowa) i MPC (horyzont predykcji).
4. **Animację „co algorytm myśli"** — dla MPC: pokazana w każdym kroku przewidywana trajektoria 10 kroków w przód; dla SMC: aktualny punkt w fazie + ślizgawka.
5. **Porównanie obok siebie** — ten sam plant, ten sam scenariusz, różne kontrolery.
6. **Zaburzenie / niepewność** — żeby pokazać robustność (lub jej brak) — disturbance impulse, model mismatch, szum pomiarowy.

**Przykłady tego, co znaczy „mniej abstrakcyjnie":**

- **PID**: zamiast pisać tylko wzór `u = Kp·e + Ki·∫e + Kd·de/dt`, pokaż: (a) studencki PID na wahadle z włączonym/wyłączonym każdym członem (jeden suwak Ki=0 → student widzi błąd ustalony), (b) wind-up po nasyceniu silnika i jak anti-windup naprawia, (c) derivative kick przy skokowej zmianie referencji.
- **SMC**: zamiast pisać `u = -k·sign(s)`, pokaż: (a) trajektorię w 2D (e, ė) zbiegającą do prostej `s=0`, (b) chattering jako szybkie oscylacje wokół s=0 z zoom-in, (c) jak boundary layer (saturacja zamiast sgn) wygładza chattering kosztem precyzji, (d) super-twisting jako alternatywę bez chatteringu.
- **MPC**: zamiast pisać LQR z constraintami, pokaż: (a) horyzont predykcji jako „cień" w przyszłość — w każdej chwili rysuj 10 punktów które MPC „widzi", (b) jak constraint (np. `|u| ≤ u_max`) deformuje trajektorię predykowaną, (c) różnicę między receding-horizon a one-shot — pokazując że trajektoria rzeczywista odbiega od predykowanej.

## 3. Stack techniczny — sprawdzone wybory

```
Frontend:    Next.js 16 (App Router, Turbopack, Server Components)
Język:       TypeScript strict mode
React:       19.2 (Server Components + Client Components mix)
Style:       Tailwind 4 (oklch kolory, custom CSS tylko gdy konieczne)
Math:        KaTeX (komponent <Math /> i <MathBlock />)
Stan:        Zustand (lekki, bez boilerplate)
3D (opcj.):  React Three Fiber (@react-three/drei) — tylko jeśli plant 3D
Wykresy:     custom SVG (nie używaj recharts/d3 — za dużo zależności i style)
Symulacja:   numeryczna w TS (RK4, w razie potrzeby Euler dla prostych)
Python:      Pyodide w web workerze — do uruchomienia tego samego algorytmu
             w Pythonie obok TS (przełącznik w UI)
Deploy:      Vercel (push-to-deploy z GitHub)
Analytics:   @vercel/analytics
```

**Dlaczego tak:**

- **Next.js App Router** + Server Components — cała trasa typu `/modules/2-pid` to statyczna strona, ale z osadzonymi komponentami klienckimi (interaktywnymi). Build prerenderuje wszystkie strony, dostajesz SEO + szybkie ładowanie + tani hosting.
- **TypeScript strict** — wymuszone, bez `any`. Studenci patrzą w kod, bałagan ich myli.
- **KaTeX** zamiast MathJax — szybciej, mniejszy bundle, identyczna składnia LaTeX.
- **Zustand** zamiast Redux/Context — `useStore()` zamiast `useContext()` + reducer. Mniej boilerplate, lepsze types.
- **Custom SVG** zamiast recharts — pełna kontrola nad każdym pikselem, brak hydration issues, łatwo dodać annotacje matematyczne. Recharts/d3 rośnie bundle o 100kB i nie daje istotnej wartości dla typowych wykresów dydaktycznych.
- **Pyodide** — niezbędne, jeśli pokazujesz studentom „taki sam algorytm w Pythonie do uruchomienia w notebooku". Płaci się ~10MB pierwszego ładowania, ale to standard w nauce.

## 4. Konwencje matematyczne i kodowe

**Komponenty `<Math />` i `<MathBlock />`** (`src/components/ui/math.tsx`) — wrapper na KaTeX, używaj **wszędzie** zamiast Unicode lub ASCII. Przykłady:

```tsx
import { Math as M, MathBlock } from "@/components/ui/math";

// inline
<M tex="\dot x = Ax + Bu" />

// blok wycentrowany
<MathBlock tex="V(x) = \tfrac12 x^\top P x \;\Rightarrow\; \dot V \le -\alpha V" />
```

**Notacja standardowa dla projektu sterowania:**
- `x` — wektor stanu, `\dot x` — pochodna
- `u` — sygnał sterowania, `y` — wyjście
- `r` — referencja, `e = r - y` — błąd
- `\hat x` — estymata, `\tilde x = x - \hat x` — błąd estymacji
- `K` — wzmocnienie, `P` — macierz kowariancji / Lapunowa
- `s = c^\top e` — powierzchnia ślizgowa (SMC)
- `J(\cdot)` — kryterium kosztu (MPC)
- `N` — horyzont predykcji
- Dla zmiennych dyskretnych: `x_k`, `x_{k+1}`. Dla ciągłych: `x(t)`.

**Konwencja kolorów (Tailwind / oklch):**

| Rola | Kolor |
|---|---|
| Wartość referencyjna / cel | `#10b981` (emerald) |
| Pomiar / aktualny stan | `#0ea5e9` (sky) |
| Sterowanie u | `#f97316` (orange) |
| Błąd / coś złego / niedopuszczalne | `#ef4444` (red) |
| Predykcja / przyszłość (MPC) | `#a855f7` (purple) |
| Zaburzenie / disturbance | `#f59e0b` (amber) |
| Granica / constraint | `#ef4444` z `strokeDasharray="6 4"` |
| Tło panelu | `var(--panel)`, ramka `var(--panel-border)`, kod `var(--code-bg)` |

Trzymaj się tej palety **wszędzie** — student czyta wykresy szybciej, gdy „zielone = cel" jest stałe.

## 5. Wzorce komponentów (kanoniczne)

### `<StepPanel number={1} title="…">` — krok wyprowadzenia

Każdy moduł, w którym wyprowadzasz coś matematycznie, dziel na ponumerowane kroki. Nie blok 5-stronnicowy, tylko 6–8 paneli po 200–400 słów każdy. Wzór:

```tsx
<StepPanel number={3} title="Wybór powierzchni ślizgowej">
  <p>Definicja: <M tex="s(x) = c^\top e + \dot e" />, gdzie …</p>
  <MathBlock tex="\dot s = c^\top \dot e + \ddot e = -k \,\mathrm{sign}(s)" />
  <p>Geometryczna interpretacja: …</p>
  <PhasePlotS />  {/* wizualizacja */}
  <details><summary>▸ Pełne wyprowadzenie warunku reaching</summary>
    <p>…</p>
  </details>
  <pre><code>{`const s = c.dot(e) + edot;
const u = -k * Math.sign(s);`}</code></pre>
</StepPanel>
```

Każdy krok musi mieć: motywację → jawny wzór → wizualizację → fragment kodu. Opcjonalne: rozwijane pełne wyprowadzenie w `<details>`.

### `<NumericalExample />` — wzorzec liczbowy

Po wyprowadzeniu symbolicznym, wybierz **jeden konkretny scenariusz** (np. wahadło z m=0.1kg, l=0.5m, x₀=0.3 rad, parametry kontrolera Kp=10, Kd=1) i policz wszystkie wartości pośrednie krok po kroku. Liczby **bake-in** w JSX, nie obliczaj on-the-fly:

```tsx
const NUM = {
  m: 0.1, l: 0.5, g: 9.81,
  x0: 0.3, xdot0: 0.0,
  Kp: 10, Kd: 1,
  // dt=0.01, krok 1:
  e1: 0.3, edot1: 0.0,
  u1: 3.0,           // = -Kp·e - Kd·edot
  xddot1: -29.43,    // = (g/l)·sin(x) - u/(m·l²)
  // krok 2:
  x2: 0.299853, …
};
```

To jest **referencja dla studenta** który implementuje algorytm po swojemu i chce sprawdzić czy ma to samo. Stałe liczby = brak hydration issues, brak losowości.

### `<CheatSheet />` — ściąga formuł

Na końcu każdego dłuższego modułu — wszystkie wzory finalne w jednym panelu. Nie zastępuje wyprowadzenia, ale daje materiał do powtórki. Oddziel od derywacji (osobna sekcja `<section>`).

### `<TimeSeriesChart />` — wykres czasowy (kanoniczny dla sterowania)

Customowy SVG, oś czasu pozioma, oś wartości pionowa. Argumenty:

```tsx
<TimeSeriesChart
  series={[
    { label: "y (pomiar)", color: "#0ea5e9", data: pointsY },
    { label: "r (cel)",    color: "#10b981", data: pointsR, dashed: true },
    { label: "u (sterowanie)", color: "#f97316", data: pointsU, axis: "right" },
  ]}
  width={720} height={280}
  xRange={[0, T]} yRange={[-1.5, 1.5]}
  annotations={[
    { type: "vline", x: 2.5, label: "zaburzenie", color: "#f59e0b" },
    { type: "hband", y: [-0.05, 0.05], label: "tolerancja", color: "#10b98120" },
  ]}
/>
```

Implementacja: cała w jednym pliku `src/components/control/time-series-chart.tsx`. Bez bibliotek. Annotations to po prostu dodatkowe elementy SVG w odpowiednim miejscu.

### `<PhasePortrait />` — trajektoria w przestrzeni stanów

Dla układów 2D (np. wahadło: x = kąt, ẋ = prędkość). Bardzo ważne dla SMC. Pokazuje:
- Trajektorię rzeczywistą (linia)
- Punkt aktualny (kropka)
- Powierzchnię ślizgową (linia/krzywa) — `s(x) = 0`
- Wektor pole `(ẋ, ẍ)` w wybranych punktach (opcjonalnie)
- Zaburzenia jako odchylenie wektora pola

```tsx
<PhasePortrait
  trajectory={trajPoints}              // [(x, xdot), ...]
  slidingSurface={(x) => -2*x}         // rysuje krzywą s(x)=0
  vectorField={(x, xdot) => ({...})}   // strzałka w (x, ẋ)
  current={{ x: 0.12, xdot: -0.05 }}
  xRange={[-1, 1]} xdotRange={[-2, 2]}
/>
```

### `<SimulationControls />` — pasek kontroli symulacji

Każda symulacja ma: ▶ play / ■ pause / ↻ reset / ← step back / step forward → / slider „czas: 1.23s / 5.00s". Identyczny wzór we wszystkich modułach. Komponent uniwersalny.

### `<ParameterSliders />` — panel z suwakami

Wszystkie parametry kontrolera w jednym panelu, każdy z labelem, zakresem, aktualną wartością. Kliknięcie liczby pozwala wpisać dokładną wartość. Reset → wartości domyślne.

```tsx
<ParameterSliders
  params={[
    { name: "Kp", min: 0, max: 50, step: 0.1, value: Kp, onChange: setKp },
    { name: "Ki", min: 0, max: 20, step: 0.1, value: Ki, onChange: setKi },
    { name: "Kd", min: 0, max: 10, step: 0.1, value: Kd, onChange: setKd },
  ]}
  onReset={() => { setKp(10); setKi(2); setKd(1); }}
/>
```

## 6. Pułapki techniczne — z doświadczenia poprzedniego projektu

### 6.1 Hydration mismatches z FP precision

`Math.cos`, `Math.sin`, `Math.sqrt`, `Math.log` mogą różnić się **ostatnimi bitami** między SSR (Node) a klientem (V8) w przeglądarce. Jeśli rysujesz SVG path lub points wynikające z tych funkcji, powstaje hydration error.

**Rozwiązania (od najlepszego):**

1. **Zaokrąglij output** do 2 miejsc po przecinku przed wstawieniem do DOM:
   ```tsx
   const r = (n: number) => Math.round(n * 100) / 100;
   <polygon points={pts.map(p => `${r(proj.sx(p.x))},${r(proj.sy(p.y))}`).join(" ")} />
   ```
   Sub-pixelowa precyzja więcej niż wystarczy.

2. **Render po mount** — użyj `useMounted()` hook (`src/lib/hooks.ts`):
   ```tsx
   const mounted = useMounted();
   return <svg>{mounted && <ComplexComputedThing />}</svg>;
   ```
   Server renderuje placeholder, klient po hydration renderuje pełną treść.

3. **Hardcoded liczby** dla statycznych wzorców (zob. `<NumericalExample />`).

### 6.2 Symulacja w `useEffect` vs `useMemo`

Symulacja deterministyczna od parametrów = `useMemo`. Symulacja z animacją (krok co 16ms) = `useEffect` + `requestAnimationFrame` lub `setInterval`.

```tsx
// Statyczna trajektoria zależna od parametrów — useMemo
const trajectory = useMemo(() => simulateForward(plant, ctrl, params, T), [params, T]);

// Animowane odtwarzanie — useEffect z RAF
useEffect(() => {
  if (!playing) return;
  let raf: number;
  const tick = () => {
    setStep(s => Math.min(maxStep, s + 1));
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}, [playing, maxStep]);
```

### 6.3 Inicjalizacja stanu — sensowne wartości domyślne

Jeśli moduł porównuje 3 metody, **domyślne wartości muszą być takie, by porównanie miało sens od razu**, bez manipulacji slidersami. W IK Platform pierwotnie domyślny target = FK(home), więc residuum od razu = 0 i porównania pokazywały płaskie wykresy. To było mylące. Zawsze wybieraj domyślne wartości tak, by **scenariusz był nietrywialny** od pierwszego renderu.

### 6.4 R3F (jeśli używasz 3D)

- Konwencja Z-up (jak w robotyce): `<Canvas camera={{ position: [...], up: [0, 0, 1] }}>`.
- Obiekty geometryczne three.js mają oś Y jako up domyślnie — przy walcach/cylindrach podstawy używaj `rotation={[Math.PI/2, 0, 0]}` żeby stały „pionowo".
- Multi-canvas (3 niezależne wizualizacje obok siebie) działa lepiej niż jeden canvas z 3 kamerami — łatwiejsze do interpretacji.

### 6.5 TypeScript strict + tuple types

Funkcje przyjmujące tuple typu `[number, number, number]` (np. wektor stanu) — używaj `as const` przy literałach i `as unknown as Tuple` przy konwersjach z `number[]`. Strict mode jest niewybaczający, ale to dobrze.

## 7. Struktura katalogów

```
control-platform/
├── src/
│   ├── app/
│   │   ├── layout.tsx              # Root layout, fonty, <Analytics />
│   │   ├── globals.css             # Tailwind + custom CSS dla .prose-ik
│   │   ├── page.tsx                # Landing — lista modułów
│   │   └── modules/
│   │       ├── layout.tsx          # Z bocznym nawigatorem
│   │       ├── 0-intro/page.tsx
│   │       ├── 1-plant-models/page.tsx
│   │       ├── 2-pid/page.tsx
│   │       └── …
│   ├── components/
│   │   ├── ui/
│   │   │   ├── math.tsx            # <Math />, <MathBlock />
│   │   │   ├── module-header.tsx
│   │   │   └── card.tsx
│   │   ├── control/                # Komponenty wspólne dla wszystkich kontrolerów
│   │   │   ├── time-series-chart.tsx
│   │   │   ├── phase-portrait.tsx
│   │   │   ├── parameter-sliders.tsx
│   │   │   ├── simulation-controls.tsx
│   │   │   └── step-panel.tsx
│   │   ├── plants/                 # Wizualizacje obiektów (cart-pole, …)
│   │   │   ├── cart-pole.tsx
│   │   │   ├── mass-spring-damper.tsx
│   │   │   └── dc-motor.tsx
│   │   ├── pid/                    # Komponenty specyficzne dla PID
│   │   ├── smc/                    # SMC: sliding-surface-vis, chattering-zoom
│   │   └── mpc/                    # MPC: prediction-horizon-vis, constraint-vis
│   ├── lib/
│   │   ├── controllers/            # Implementacje kontrolerów (TS)
│   │   │   ├── pid.ts
│   │   │   ├── smc-classical.ts
│   │   │   ├── smc-boundary.ts
│   │   │   ├── smc-supertwisting.ts
│   │   │   └── mpc-linear.ts
│   │   ├── plants/                 # Modele dynamiki
│   │   │   ├── cart-pole.ts
│   │   │   ├── mass-spring-damper.ts
│   │   │   └── dc-motor.ts
│   │   ├── numerics/
│   │   │   ├── rk4.ts              # Runge-Kutta 4. rzędu
│   │   │   ├── euler.ts
│   │   │   └── linalg.ts           # mnożenia/inwersje 4x4 i mniejsze
│   │   ├── store.ts                # Zustand: aktualny stan symulacji
│   │   └── hooks.ts                # useMounted, useAnimationFrame, …
│   └── lib/pyodide/                # (opcjonalnie) ten sam algorytm w Pythonie
├── public/
│   ├── pyodide-worker.js
│   └── images/                     # Wikimedia Commons z atrybucją
├── docs/
│   ├── plan-wykladu.md             # 90-min lecture plan
│   ├── kontrolery-cookbook.md      # Cookbook PID/SMC/MPC
│   ├── case-study-liczbowy.md
│   └── zadania.md                  # 10+ zadań studenckich
├── scripts/
│   ├── preflight.sh                # tsc + build + smoke test routów
│   └── docs-to-pdf.sh              # pandoc + xelatex → PDF
├── vercel.json                     # framework: nextjs, build: next build
├── package.json
└── CLAUDE.md                       # ten plik
```

## 8. Propozycja struktury modułów (do dyskusji z użytkownikiem)

```
0. Wprowadzenie do sterowania
   - Co to jest sprzężenie zwrotne, otwarte vs zamknięte
   - Klasyfikacja kontrolerów (klasyczne vs nowoczesne, liniowe vs nieliniowe)
   - Co znaczy „sterować dobrze" — wskaźniki jakości (settling time, overshoot, IAE)
   - Zapowiedź: 6 modułów, każdy na konkretnym obiekcie

1. Modele plantów — interaktywna piaskownica
   - Mass-spring-damper (1D, drugie rzędu)
   - Cart-pole (4D, niestabilne)
   - DC motor (3D, obejmuje elektrykę)
   - Dla każdego: równania, linearizacja, transmitancja, animacja
   - Symulacja open-loop pod skokowym wymuszeniem

2. PID — od podstaw
   - Wzór i intuicja każdego członu (P/I/D osobno potem razem)
   - Tuning: Ziegler-Nichols + ręczny, side-by-side comparison
   - Anti-windup (back-calculation, clamping)
   - Derivative kick i filtr na D
   - Feed-forward dla śledzenia trajektorii
   - Zadanie studenta: dostroić PID dla wahadła odwróconego

3. SMC klasyczne i wprowadzenie do nieciagłości
   - Wybór powierzchni ślizgowej (linear, niezhomogenicznej)
   - Reaching condition i dowód Lapunowa
   - Animacja w fazie 2D — trajektoria zbiega do s=0, potem ślizga
   - Chattering — zoom-in pokazujący szybkie oscylacje
   - Powiązanie z dyskretyzacją (chattering się pogłębia z dt)

4. SMC z wygładzaniem
   - Boundary layer (sat zamiast sgn) — kompromis chattering vs precyzja
   - Twierdzenie Filipowa (krótko, bez formalności) — co to znaczy „rozwiązanie ślizgowe"
   - Super-twisting (drugiego rzędu SMC) — eliminacja chatteringu bez utraty robustności
   - Terminal SMC — zbieżność w czasie skończonym
   - Porównanie 4 wariantów obok siebie na tym samym plant

5. MPC — predykcyjne sterowanie modelowe
   - Idea horyzontu predykcji (rolling horizon) — wizualizacja „cienia w przyszłość"
   - LQR jako MPC z ∞ horyzontem (intuicja)
   - Linear MPC z ograniczeniami liniowymi (QP per krok)
   - Constraint na sterowanie i stan — pokazane jako odkształcenie predykcji
   - Robust MPC (krótko) — tube-based jako margines bezpieczeństwa
   - Zadanie studenta: dobrać horyzont i wagi dla regulacji wahadła

6. Porównanie i benchmark
   - Wszystkie kontrolery z m2-m5 na identycznym scenariuszu (np. cart-pole z zaburzeniami)
   - Wskaźniki: settling time, overshoot, IAE, ITAE, energia sterowania
   - Tabela, wykresy nakładające
   - Dyskusja: kiedy który kontroler

7. Robustność i niepewność (rozszerzenie)
   - Mismatch modelu — pokaz jak PID, SMC, MPC sobie z tym radzą
   - Szum pomiarowy
   - Zaburzenia stanu vs wejścia
   - Wprowadzenie do H∞ jako kierunek rozszerzenia (krótko)

8. (Bonus) Adaptive control / inteligentne kontrolery
   - Krótki przegląd: gain scheduling, MRAC, RL-based
   - Bez głębi — sygnał dla zainteresowanych do dalszego studiowania
```

## 9. Zasady pracy (od użytkownika, sprawdzone przez 4 tygodnie)

1. **„Po kolei profesjonalnie i wyczerpująco"** — moduł albo ukończony (z testami i wzorcem liczbowym), albo nie zaczęty. Żadnych szkiców z `// TODO`.
2. **Zachowuj precyzję terminologiczną** — nie pisz „PID stabilizuje", pisz „PID zapewnia zerowy uchyb ustalony pod warunkiem niewystąpienia nasycenia oraz przy spełnieniu warunków stabilności (np. kryterium Routh-Hurwitza dla zlinearyzowanego systemu)".
3. **Każde uproszczenie wskazuj otwarcie** — jeśli pokazujesz LQR a nie LMI-H∞, powiedz to: „dla zachowania prostoty pokazujemy klasyczne LQR; bardziej zaawansowane warianty…". Studenci tracą zaufanie, gdy odkrywają że demo udaje pełnowartościowy algorytm.
4. **Nie powielaj błędów terminologicznych** — IK Platform miało błąd „warunek Piepera jest konieczny" — sufficient ≠ necessary. W teorii sterowania częste pułapki: „SMC jest robustne na wszystko" (nie na unbounded matched disturbances), „MPC zawsze jest stabilne" (tylko z odpowiednim terminal cost / set), „PID nie potrafi…". Zawsze sprawdzaj pełne sformułowanie matematyczne.
5. **Wszystkie wyprowadzenia mają tłumaczyć dlaczego** — nie „bo tak", ale „bo Lapunow gwarantuje że…". Studenci politechniki znają matematykę, traktuj ich poważnie.
6. **Obrazy z Wikimedia Commons z atrybucją** — zob. `<CommonsImage />` w starym projekcie; licencja, autor, link do oryginału.
7. **Skrypty `preflight.sh` i `docs-to-pdf.sh`** — skopiuj prosto z `ik-platform/scripts/`, działają out-of-the-box.
8. **Polski język** — wszędzie. Niektóre terminy zostają po angielsku (chattering, reaching condition), bo są standardowo nieprzetłumaczalne — pokaż obie nazwy.
9. **Numeryka** — dt = 0.01s domyślnie dla większości plantów, RK4 dla wszystkiego co wymaga dokładności (cart-pole, super-twisting). Euler tylko dla bardzo prostych dem dydaktycznych.
10. **Nie ufać deteministyce JS Math.\*** — patrz pkt 6.1 (FP precision and hydration).

## 10. Pierwszy prompt do nowej instancji Claude Code

Skopiuj poniższy blok jako pierwszą wiadomość po wczytaniu `CLAUDE.md`:

> Jestem wykładowcą automatyki/robotyki na politechnice. Buduję interaktywną aplikację dydaktyczną o algorytmach sterowania (PID, SMC z wariantami, MPC) — analogiczną w podejściu do mojego poprzedniego projektu `ik-platform`, ale na inny temat.
>
> Przeczytałeś `CLAUDE.md` — to brief startowy z konwencjami, wzorcami i propozycją modułów.
>
> Zacznijmy od **scaffold projektu**: zainicjuj Next.js 16 z App Router, TypeScript strict, Tailwind 4, Turbopack. Dodaj `vercel.json`, `.gitignore` z wykluczeniem `.env*`, `*.pdf`, materiały referencyjne. Zbuduj minimalny szkielet:
> - Layout główny z fontami Geist + `<Analytics />`
> - Strona główna `/` z listą modułów (placeholder)
> - Layout modułów `/modules/` z bocznym nawigatorem
> - Komponenty `<Math />`, `<MathBlock />`, `<StepPanel />`, `<ModuleHeader />`
> - Skopiuj `scripts/preflight.sh` z poprzedniego projektu i dostosuj listę routów
>
> Po tym — zaproponuj **moduł 0 (wprowadzenie)** zgodnie ze strukturą z `CLAUDE.md`, ale to jeszcze do dyskusji: chcę widzieć Twój pomysł zanim podejmę decyzję jak głęboko wchodzimy w klasyfikację metod.
>
> Stack i konwencje narzucone przez `CLAUDE.md` są nienegocjowalne (sprawdzone przez 4 tygodnie poprzedniego projektu). Treść merytoryczna i kolejność modułów — do uzgodnienia.

---

## 11. Co zostało w starym projekcie warte podjrzenia jako referencja

Jeśli trafisz na sytuację „jak to zrobić" — zerknij do `ik-platform`:

- `src/components/ui/math.tsx` — komponent KaTeX
- `src/components/walkthrough/step-panel.tsx` — szablon panelu kroku
- `src/components/walkthrough/cosine-triangle-diagram.tsx` — przykład statycznego diagramu z formułami i annotacjami
- `src/components/walkthrough/numerical-example.tsx` — wzorzec liczbowy z hardcoded values
- `src/components/walkthrough/cheat-sheet.tsx` — końcowa ściąga
- `src/components/optimization/nelder-mead-visualization.tsx` — animowany solver z play/pause/step
- `src/components/optimization/sqp-visualization.tsx` — projektowanie 2D z constraintami
- `src/components/jacobian/solver-comparison.tsx` — porównanie 4 metod side-by-side
- `src/lib/hooks.ts` — `useMounted()`
- `scripts/preflight.sh` — pre-deploy check end-to-end
- `docs/plan-wykladu.md` — szablon planu wykładu

Te pliki są na GitHubie publicznie: `https://github.com/lgruszka/ik-platform`. Można czerpać struktury (nie kopiować jeden do jeden — kontekst inny).

---

**Powodzenia. Zbuduj coś, czego student nie zapomni po sesji.**
