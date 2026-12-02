# plan.md

Waiting for your check: 1 of 5 (F8, plus the F2 pop fix and new-sheet change)
Status words: pending · in progress · passes tests · owner-confirmed ·
accepted for now

## Done
- ✅ Phase 0 — Project setup

## Phase 1 — Bubble wrap working on your phone (current; original size: 2 features; F7 added by owner 2026-12-01; F8, F9 added by owner 2026-12-02, so it is now past half again its size, with the owner's OK)
- F1 [owner-confirmed] App frame and Settings
    You'll be able to: open the app on your phone, see a home screen of
    modules marked Calm or Focus, and switch sound and vibration on or
    off in Settings (remembered next time).
    Done when:
      1. Opening https://wolfeinstein422-stack.github.io/fidget-app/ on
         your phone shows the home screen with a "Bubble wrap · Calm"
         card (it says "coming soon" until F2) and a Settings button.
      2. In Settings, Sound and Vibration both start On, and the "Try
         it" button plays a click and buzzes your phone.
      3. Turn Vibration off, close the app, open it again: it's still
         off, and "Try it" only clicks.
      4. The All / Calm / Focus buttons on the home screen show only the
         matching modules.
    - Fix (found by the Phase 1 review, 2026-12-02) [passes tests]: an
      odd saved filter no longer shows an empty home screen; it falls
      back to All.
    Not included: the bubble wrap itself (F2), installing to the home
    screen or working offline (Phase 3), dark mode, volume control.
- F7 [owner-confirmed] Look and feel refresh (style C, Realistic)
    You'll be able to: use the app in the realistic style you picked,
    with buttons that press in and spring back, metal switches, shared
    vibration feels, and a rolling counter.
    Done when:
      1. The home screen has the dark workbench background, and the
         Bubble wrap card is a cream tile with a small picture of glossy
         bubbles and a green Calm tag.
      2. Tapping a filter button or a card makes it sink in and spring
         back, with a light tick of vibration. A "coming soon" card
         gives a little shake.
      3. In Settings, each switch slides a metal knob with a click and a
         short buzz, and "Try it" rolls the counter up by one.
      4. With your phone's "Remove animations" setting on, nothing
         bounces or rolls, and everything still works.
    Not included: dark/light choice, themes, the bubble wrap itself.
- F2 [owner-confirmed] Bubble wrap
    You'll be able to: pop realistic bubbles with a pop sound and a
    buzz, see how many you've popped (remembered), and get a fresh sheet.
    Done when:
      1. Tapping the Bubble wrap card opens a sheet of glossy bubbles
         that fills your screen, with a back button.
      2. Tapping a bubble pops it: it flattens and wrinkles, with a pop
         sound and a buzz. A popped bubble can't be popped again.
      3. The "Popped" rolling counter goes up with each pop, and keeps
         its number after you close and reopen the app.
      4. "New sheet" gives fresh bubbles; when every bubble is popped,
         a new sheet is offered.
      5. Sliding a finger across the sheet pops every bubble it passes
         over, like real bubble wrap; a single tap still pops just one.
    - Fix (found by the Phase 1 review, 2026-12-02) [passes tests]:
      turning the phone after popping left the sheet spilling off the
      screen. A started sheet now shrinks to fit and keeps its popped
      bubbles; an untouched sheet is redrawn for the new shape.
    Not included: different bubble sizes, daily stats.
    - Fix (asked 2026-12-02) [passes tests]: more pop animation and a new
      popped look. Owner picked style C "snap and tear" from 3 try-it
      styles: a quick bright snap, then the bubble shows torn open with a
      jagged rip, turned to a random angle on each bubble.
    - Change (asked 2026-12-02) [passes tests]: replaces check 4's "a new
      sheet is offered". When the last bubble pops, a new sheet slides in
      straight away with a double buzz, no question; a finger still
      sliding keeps popping on the new sheet.
- F8 [passes tests] Counter reset
    You'll be able to: clear your counters from Settings.
    Done when:
      1. Settings has a "Reset counters" button.
      2. Tapping it asks "Reset all counters? This can't be undone."
         Cancel leaves your Popped number alone.
      3. Choosing Reset sets Popped back to 0, and it stays 0 after you
         close and reopen the app.
    Not included: resetting one toy at a time, an undo.
    - Addition (asked 2026-12-02) [owner-confirmed]: replaces "resetting one
      toy at a time" in Not included. Each module has its own small Reset
      button next to its counter (owner picked "inside each module").
      Done when: (1) Bubble wrap shows a Reset next to Popped. (2) It asks
      "Reset the Bubble wrap counter to 0? This can't be undone."; Cancel
      keeps the number. (3) Reset sets Popped to 0, the bubbles stay as
      they are, and it stays 0 after reopening. Settings keeps "Reset
      counters" for all of them.
- F9 [owner-confirmed] Theme and colour
    You'll be able to: pick a background theme (Dark, Light, Teal or
    Midnight blue) and an accent colour (Blue, Teal, Green, Yellow,
    Orange, Red, Pink, Purple, in Material You shades) for buttons,
    switches and bubbles.
    Done when:
      1. Each of the 4 themes changes the background on every screen,
         and all text stays easy to read.
      2. Tapping a colour changes the buttons, switches and bubble tint
         straight away.
      3. Your choices are still there after you close and reopen the app.
    Default: Dark theme and Teal colour (the original look).
    - Fix (found 2026-12-02 while testing F9) [owner-confirmed]: on a slow
      phone or connection the bubble sheet could come out small, with
      only a few rows in the middle. It now lays itself out again once
      its look has loaded.
    Not included: a free colour picker, a theme per toy, matching the
    phone's own wallpaper colours or dark mode.
Accepted for now (owner chose to skip the check): none

## Phase 2 — More modules (next; original size: 4 features)
- F3 [pending] Fidget spinner
- F4 [pending] Switches and buttons
- F5 [pending] Sliders
- F6 [pending] Squishy blob

## Later phases (details: `docs/design.md` → Later phases)
- Phase 3 — Install it like an app: add to home screen, works offline,
  tap counts per module
- Phase 4 — Android app version
- Last phase — Release: loading, error and empty screens; usable with a
  keyboard and screen reader

## Later (ideas not yet scheduled; reviewed when a phase closes)
- none
