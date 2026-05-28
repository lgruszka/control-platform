# Plan rozszerzeń Control Platform

> Stan po sesji bazowej: 10 modułów (M0–M9), foundations, atlas /topics z
> 10 stubami, 24 statyczne routy. Lista uzupełnień uporządkowana wg
> priorytetu pedagogicznego.

## Stan aktualny

Co jest gotowe:

| route | rozmiar | tematy |
|---|---|---|
| `/foundations` | 361 kB | sprzężenie zwrotne, przestrzeń stanów, klasyfikator równowagi, Lapunov, linearyzacja |
| `/modules/0-intro` | 283 kB | manualna regulacja, open vs closed, metryki, mapa kontrolerów, galeria cart-pole |
| `/modules/1-plant-models` | 225 kB | MSD, cart-pole (lin + nonlin), silnik DC |
| `/modules/2-pid` | 336 kB | P/I/D, Ziegler-Nichols, anti-windup, derivative kick |
| `/modules/3-smc-classical` | 488 kB | 10 sekcji: 3 analogie, wyścig SMC vs PID, manifold, dowody Lapunova, Filippov, matched/unmatched, phase portrait, MIMO, chattering |
| `/modules/4-smc-smooth` | 938 kB | 8 sekcji: boundary layer, super-twisting, terminal, porównanie, predefined-time, sliding mode observer, HOSM, adaptive |
| `/modules/5-mpc` | 175 kB | horyzont predykcji, LQR jako ∞-MPC, QP, robust tube |
| `/modules/6-benchmark` | 123 kB | 7 kontrolerów na cart-pole, sortowalna tabela 7 metryk |
| `/modules/7-robustness` | 162 kB | mismatch, szum, typy zaburzeń, H∞ intro |
| `/modules/8-adaptive` | 285 kB | gain scheduling, MRAC, RL, kierunki rozszerzenia |
| `/modules/9-observers` | 262 kB | Luenberger, Kalman, EKF, separation, SMO link |
| `/topics/*` | 11 stron | LQG, H∞, pole placement, backstepping, FBL, flatness, passivity, impedance ★, ILC, ESC |

Łącznie ~3.5 MB statycznego HTML, 24 routy.

---

## Plan rozszerzeń

Status: `□` planowane · `▣` w trakcie · `■` gotowe

### A. Krytyczne braki klasyczne

**A1. ■ Moduł 10 — Analiza częstotliwościowa**
- *Status*: GOTOWY (211 kB, 8 sekcji, 2 mocne wizualizacje: interaktywny pole-zero z drag&drop + rezonans 2. rzędu z suwakami ζ/ω_n)
- *Tematy*: transformata Laplace'a (intuicja), transmitancja od ODE, wykres
  Bode (amplitudowy + fazowy), wykres Nyquista, pole-zero map z drag&drop,
  marginesy wzmocnienia i fazy, loop shaping jako metoda projektowa
- *Wizualizacje*:
  - interaktywny pole-zero map (drag biegunów) z synchroniczną odpowiedzią
    skokową i Bode plotem
  - Bode plot dla wybranych transmitancji 2. rzędu z suwakiem ζ, ω_n
  - Nyquist plot z animowanym śledzeniem gain/phase margin
  - wizualizacja rezonansu pod sinusoidalnym pobudzeniem
- *Dlaczego krytyczne*: bez Bode/Nyquista nie ma klasycznego kursu automatyki.
  50% klasycznej literatury operuje w domenie częstotliwości.

**A2. ■ Moduł 11 — Systemy dyskretne i implementacja cyfrowa**
- *Status*: GOTOWY (239 kB, 7 sekcji, 2 wizualizacje: aliasing demo + dyskretyzacja Euler vs Tustin)
- *Tematy*: twierdzenie Shannona, transformata Z, dyskretyzacja kontrolerów
  ciągłych (Euler, Tustin, ZOH), kwantyzacja, wybór częstotliwości
  próbkowania, problemy implementacyjne (wind-up, integration drift)
- *Wizualizacje*:
  - aliasing — sygnał ciągły vs próbkowany przy różnych T_s
  - porównanie metod dyskretyzacji dla tego samego kontrolera PID
  - kwantyzacja sygnału — wpływ na trajektorię stanu
  - okno aliasingu w wykresie Bode (Nyquist frequency)
- *Dlaczego krytyczne*: wszystkie realne implementacje są dyskretne. Most
  między teorią a embedded.

**A3. ■ Moduł 12 — Identyfikacja parametryczna**
- *Status*: GOTOWY (252 kB, 7 sekcji, 2 wizualizacje: step response fitting + RLS online z toggle PE)
- *Tematy*: pomiar odpowiedzi skokowej + fitowanie parametrów, recursive
  least squares (RLS), modele ARX/ARMAX, identyfikacja w pętli zamkniętej,
  excitation signals (PRBS, chirp)
- *Wizualizacje*:
  - interaktywne fitowanie modelu drugiego rzędu do danych z szumem
  - RLS w czasie rzeczywistym — estymata parametrów konwerguje
  - wpływ wzbudzenia na jakość identyfikacji
- *Dlaczego krytyczne*: most między „mamy plant w wzorach" a „skąd te wzory".

### B. Rozszerzenia teoretyczne

**B1. ■ Moduł 13 — Optymalne sterowanie**
- *Status*: GOTOWY (214 kB, 8 sekcji, 2 wizualizacje: DP value iteration na siatce + LQR weights effect)
- *Tematy*: zasada maksimum Pontryagina, równanie HJB, dynamic programming,
  rachunek wariacyjny
- *Wizualizacje*:
  - rachunek wariacyjny dla problemu „brachistochrona" jako wstęp
  - wyprowadzenie LQR z HJB krok po kroku
  - dynamic programming na małej dyskretnej siatce stanu

**B2. □ Moduł 14 — Systemy z opóźnieniem**
- *Tematy*: predyktor Smitha, przybliżenia Padé, wpływ opóźnienia na
  margines fazy, internal model control (IMC)
- *Wizualizacje*:
  - jak opóźnienie destabilizuje PID dostrojony bez niego (porównanie)
  - predyktor Smitha jako kompensator
  - Bode plot z dodanym członem opóźnienia

**B3. □ Moduł 15 — MIMO**
- *Tematy*: decoupling, SVD dla MIMO, relative gain array (RGA),
  decentralized control
- *Wizualizacje*:
  - manipulator 2-DOF — sprzężenie między przegubami, dekompozycja przez RGA
  - kontroler MIMO LQR vs niezależne PID na każdej osi

**B4. □ Moduł 16 — Systemy hybrydowe**
- *Tematy*: switched systems, common Lyapunov, dwell-time, event-triggered
  control
- *Wizualizacje*:
  - auto z przekładnią — przełączanie trybu
  - dwell-time minimum dla stabilności
  - event-triggered vs periodic sampling

### C. Domeny aplikacyjne — EXTERNAL

Domeny aplikacyjne są pokrywane przez **osobne projekty użytkownika**.
Tutaj robimy tylko **hub odsyłaczy** (`/external` lub równoważne) z
krótkim opisem każdego.

- **ik-platform** — kinematyka prosta i odwrotna manipulatorów (Puma,
  metody analityczne, Jacobianowe, optymalizacyjne, neuronowe)
- **trajectory-planning-platform** — planowanie trajektorii (polynomial,
  spline, minimum jerk, A*/RRT)
- *(opcjonalnie)* power electronics, vehicle dynamics — pomijam
  całkowicie, link do literatury w razie zapotrzebowania

### D. Pedagogiczne dodatki

**D1. □ Moduł 21 — Zadania laboratoryjne**
- *Tematy*: interaktywne wyzwania studenckie z auto-gradingiem
  („dostroić PID dla cart-pole — IAE < 0.5", „znaleźć K dla SMC"),
  porównanie z optymalnym rozwiązaniem
- *Wizualizacje*: interaktywne tuning sliders, scoring system

**D2. □ Numerical examples** — dodać do każdego istniejącego modułu
brakujące wzorce liczbowe per CLAUDE.md § 5 (PID, SMC, MPC z hardcoded
krokami obliczeń)

**D3. □ Moduł 22 — Cheat sheet / synthesis**
- *Tematy*: wszystkie wzory na PID, SMC, MPC w jednym miejscu, tablica
  decyzyjna „kiedy który", design recipes, mapy decyzyjne
- *Wizualizacje*: drzewo decyzyjne wyboru kontrolera, side-by-side cheat sheets

**D4. □ Python/MATLAB bridge** — Pyodide z poprzedniej platformy, pokazujący
ten sam kontroler w TS i Pythonie (scipy.signal, control)

### E. Tematy badawcze

**E1. ■ Moduł 19 — Data-driven control**
- *Status*: GOTOWY (100 kB, sekcje: DMD/Koopman, SINDy z interaktywnym demo, DeepC, Neural ODE)
- *Tematy*: Koopman, SINDy, DeepC, behavioral systems, Neural ODE
- *Wizualizacje*: SINDy demo — sparse identyfikacja z suwakiem progu sparsity i amplitudą szumu

**E2. ■ Moduł 20 — Verification & validation**
- *Status*: GOTOWY (61 kB, sekcje: CBF z animowanym demo obstacle avoidance, reachability, SOS programming)
- *Tematy*: control barrier functions (CBF), reachability analysis,
  sum-of-squares programming
- *Wizualizacje*: CBF demo — agent omijający przeszkodę, h(x) jako bariera bezpieczeństwa

**E3. ■ Moduł 21 — Distributed control**
- *Status*: GOTOWY (83 kB, sekcje: consensus z 6-agentowym demo i 3 topologiami, Laplacian, formation, ADMM, cyber-physical security)
- *Tematy*: consensus algorithms, Laplacian grafu komunikacji, formation control, ADMM,
  Byzantine attacks, resilient state estimation
- *Wizualizacje*: consensus demo z wyborem topologii (ring/complete/star) i suwakiem K

---

## Kolejność wdrożenia

Realizujemy wg priorytetu — sekcja A najpierw, B-E w miarę zapotrzebowania.

1. **Moduł 10 — Analiza częstotliwościowa** (w realizacji)
2. **Moduł 11 — Systemy dyskretne**
3. **Moduł 12 — Identyfikacja**
4. Następnie B/C/D/E wg sygnału od użytkownika
