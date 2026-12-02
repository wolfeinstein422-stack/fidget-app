# design.md

## Who it's for and scope
Just the owner. A fidget toy to keep hands busy, with some modules for
calming down and some for focusing. Built from separate modules so new
ones are easy to add.

## Features
- Home screen listing modules, each marked Calm or Focus.
- Settings: sound on/off, vibration on/off (both on by default), saved.
- Modules, each detailed: bubble wrap, fidget spinner (flick it),
  switches and buttons, sliders, squishy blob.
- Saving: counts and settings remembered on the device.
- Ideas for later, not yet planned: per-module tap counts and stats.

## Look and feel, and devices
- Style C "Realistic" (chosen 2026-12-01): dark workbench background,
  cream raised cards with a picture of each toy, glossy bubbles, metal
  knobs, rolling odometer counters. Text stays high-contrast.
  Picture: `mockups/ui-style-options.png` (column C).
- Android phone first (touch, vibration), also works on a computer.

## Technology, explained simply
- Plain HTML, CSS and JavaScript: the basic languages every web
  browser understands. No add-ons, so nothing to break or update.
- Sounds are made by code at first (Web Audio), so no sound files with
  licence questions. Recorded sounds can be added later if wanted.
- Vibration uses the browser's built-in vibration feature. It works in
  Chrome on Android, not on iPhones.
- Saving uses the browser's own storage on your phone. Clearing the
  browser's data for the site wipes it.
- Git keeps a saved snapshot of every change, so mistakes can be undone.
  To see saved versions: `git log --oneline`. GitHub keeps a copy online.

## Content rules
- No accounts, no personal data, nothing sent off the device.

## Later phases
- Phase 4: make it installable (a "progressive web app": add to home
  screen, opens full screen, works without internet). Tap counts per
  module.
- Phase 5: Android app, by wrapping the web app so it can go on the
  Play Store. Needs a Google Play developer account (one-off fee) if
  published there.
