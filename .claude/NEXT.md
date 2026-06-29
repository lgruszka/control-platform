# NEXT

**Status:** MVP gotowy, repo zainicjowane (commit 6da9b1c), 36 routów przechodzi preflight.

**Zakres:**
- `/foundations` + moduły M0-M21 (PID, SMC ×2, MPC, observer, MIMO, MPC, ID,
  optymalne, opóźnienia, hybrydowe, laby, cheatsheet, data-driven, CBF, distributed)
- `/topics/*` — atlas 10 tematów (LQG, H∞, pole-placement, backstepping, FBL,
  flatness, passivity, impedance, ILC, ESC)
- `/external` — hub do ik-platform i trajectory-planning-platform

**Co dalej:**
- Deploy: GitHub repo + Vercel push-to-deploy (link dla studentów).
- Dług: #D2 (numerical examples per moduł z hardcoded liczbami), `docs/plan-wykladu.md`
  (CLAUDE.md wspomina, plik nie istnieje), opcjonalnie Pyodide z paralelą Pythona.
- Po feedbacku ze studentów dopiero zdecydować co rozszerzać.

**Szybki test:** `bash scripts/preflight.sh` (typecheck + build + 36 routów HTTP 200).
