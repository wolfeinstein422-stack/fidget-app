# plan.md

Waiting for your check: 2 of 5
Status words: pending · in progress · passes tests · owner-confirmed ·
accepted for now

## Done
- ✅ Phase 0 — Project setup
- ✅ Phase 1 — Bubble wrap working on your phone: F1 App frame and Settings, F7 Look and feel, F2 Bubble wrap, F8 Counter reset (with a reset in each module), F9 Theme and colour. All owner-confirmed; closed 2026-12-02 after full tests and a reviewer (full details in Git history; Git label `phase-1-done` on commit 1fa3949, added by the owner on GitHub because this session cannot add labels).

## Phase 2 — Fidget spinner and its extras (current; split 2026-12-02 when 5 spinner extras were added; size: 6 features)
- F3 [passes tests] Fidget spinner
- F10 [passes tests] Spinner shapes, including 2 to 6 arms (minor, light testing)
  - You'll be able to tap "Shape" on the spinner screen and pick one of
    3 shapes (Classic, Blade, Disc) and 2, 3, 4, 5 or 6 arms. Picture:
    `mockups/f10-spinner-shapes.png`.
  - Done when (on your phone):
    1. Every shape works with 2 to 6 arms, changes straight away, and
       still flicks, coasts, brakes and ticks; more arms give more clicks
       per turn.
    2. Each shape looks like a real spinner in every theme and accent
       colour, and nothing overlaps or spills off the screen.
    3. Your shape and arm choice are still there after closing the app.
    4. Changing the shape while it spins swaps it without stopping it.
  - Not included: colours and finishes (F11), drawing your own shape,
    shapes that feel heavier or lighter.
- F11 [pending] Spinner colours (its own colour and finish)
- F12 [pending] Spinner records and challenges
- F13 [pending] Spin by tilting the phone (short throwaway phone test first)
- F14 [pending] Several spinners on screen at once

## Phase 3 — More modules (original size: 3 features)
- F4 [pending] Switches and buttons
- F5 [pending] Sliders
- F6 [pending] Squishy blob

## Later phases (details: `docs/design.md` → Later phases)
- Phase 4 — Install it like an app: add to home screen, works offline,
  tap counts per module
- Phase 5 — Android app version
- Last phase — Release: loading, error and empty screens; usable with a
  keyboard and screen reader

## Later (ideas not yet scheduled; reviewed when a phase closes)
- none
