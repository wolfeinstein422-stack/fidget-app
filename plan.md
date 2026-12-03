# plan.md

Waiting for your check: 2 of 5
Status words: pending · in progress · passes tests · owner-confirmed ·
accepted for now

## Done
- ✅ Phase 0 — Project setup
- ✅ Phase 1 — Bubble wrap working on your phone: F1 App frame and Settings, F7 Look and feel, F2 Bubble wrap, F8 Counter reset (with a reset in each module), F9 Theme and colour. All owner-confirmed; closed 2026-12-02 after full tests and a reviewer (full details in Git history; Git label `phase-1-done` on commit 1fa3949, added by the owner on GitHub because this session cannot add labels).

## Phase 2 — Fidget spinner and its extras (current; split 2026-12-02 when 5 spinner extras were added; size: 6 features; F12 moved to the last phase 2026-12-03, now 5)
- F3 [owner-confirmed] Fidget spinner
- F10 [owner-confirmed] Spinner shapes, including 2 to 6 arms (minor, light testing)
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
- F11 [passes tests] Spinner colours (its own colour and finish) (minor, light testing)
  - You'll be able to give the spinner its own colour and finish in the
    same panel as its shape (the button is renamed "Style"): "Match app"
    (follows your accent colour, as now) or one of 10 colours (the 8 app
    colours plus Black and Silver), and a finish: Glossy, Matte, Metal or
    Rainbow (the shimmering oil-slick look of real metal spinners).
  - Done when (on your phone):
    1. Every colour and finish changes the spinner straight away, on
       every shape and arm count, without stopping it.
    2. Each one looks real in every theme, and the blur when it spins fast
       is the spinner's own colour.
    3. "Match app" follows your accent colour from Settings; your choice
       is still there after closing the app.
  - Not included: a different colour on each arm, choosing any colour
    you like from a colour wheel, glowing or light-up spinners.
- F13 [passes tests] Spin by tilting the phone (minor, light testing; throwaway
  test on the owner's phone 2026-12-03: motion readings work)
  - You'll be able to switch on "Motion" in the Style panel, then spin
    the spinner by moving your phone (owner added flick and shake
    2026-12-03). How fast you move sets how fast it spins:
    - twist or flick the phone (turn it quickly, like a steering wheel
      or a flick of the wrist): it spins the way you turned;
    - shake the phone: it spins on in the way it's already going
      (clockwise if it was still);
    - hold the phone tilted left or right: a gentle, steady push that way.
    Flicking the spinner with your finger still works. Motion is off
    until you switch it on.
  - Done when (on your phone):
    1. With Motion on, a slow twist, flick or shake gives a slow spin and
       a fast one gives a fast spin.
    2. Holding the phone tilted keeps it turning gently that way; held
       still and flat, it coasts and stops as usual.
    3. With Motion off, moving the phone does nothing; your choice is
       remembered, and nothing happens while the app is in the background.
  - Not included: motion in the other modules, spinning while the screen
    is off.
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
  - F12 [pending] Spinner records and challenges (moved here from Phase 2 on 2026-12-03, owner's choice; minor, light testing)
    - You'll be able to tap "Records" on the spinner screen to see your
      best spins (longest spin, top speed, most turns in one spin) and a
      list of 8 challenges that tick off as you do them. A "New record!"
      or "Challenge done!" note pops up with a little buzz when it
      happens. Picture: `mockups/f12-spinner-records.png`.
    - The 8 challenges: spin for 30 seconds; spin for a whole minute;
      reach 600 per minute; reach 1,200 per minute; brake it to a stop
      from over 600 per minute; spin it the other way; try every shape;
      10,000 turns in total. Unfinished ones show how close you are.
    - Done when (on your phone):
      1. After a spin, the Records panel shows the right longest spin, top
         speed and most turns; a better spin replaces them and shows the
         pop-up note.
      2. Each challenge ticks off the first time you do it, with its note,
         and stays ticked after closing the app.
      3. The Turns Reset button and Settings → Reset counters clear Turns
         only; the Records panel has its own "Clear records" button (asks
         first) that clears records and challenges.
    - Not included: sharing records, comparing with other people, daily
      challenges, rewards that unlock things.

## Later (ideas not yet scheduled; reviewed when a phase closes)
- none
