# F3 Fidget spinner — build details

Files: `modules/spinner/spin.js` (logic and numbers to tweak),
`module.js` (screen, touch, sound), `spinner.css` (look).
Saved data: `fidget.spinner.v1` → `{ "turns": n }` in browser storage.

## How the feel works
- Slowing down: a small steady drag (0.33 rad/s²) plus 5% of the speed
  per second, like a real bearing. Top speed (25 turns a second, 1,500
  per minute) coasts about a minute; a gentle flick a few seconds.
- Finger on it: a still finger brakes it (stops in about a second); a
  moving finger drags it along. Letting go: a mild flick keeps about the
  finger's own speed; the boost grows with the square of the finger's
  speed, so a hard flick (about 4 turns a second) reaches top speed.
  (First version threw every flick at 2.5× or more; the owner found
  even mild flicks spun very fast on their phone, fixed 2026-12-02.) Lifting a still finger doesn't throw it. Near the very middle
  the finger's angle is ignored, because it jumps about there.
- Clicks: one per arm passing the top, up to 3.5 turns a second.
  Vibration ticks (8 ms): up to 2.5 turns a second, so the phone never
  buzzes nonstop. From 2 turns a second a quiet whir fades in
  (`createWhir` in `js/feedback.js`, made from soft noise; follows the
  Sound setting). Above 4 turns a second the arms blur into a disc.
- App hidden: the whir stops and the count is saved. A long pause counts
  as 1/20 of a second, so it carries on where it was when you return.
- Keyboard: Space or right/up arrow adds one turn a second, left/down
  the other way, Escape stops.
- Reduced motion: the spinner still turns, because it only moves when
  you flick it; nothing moves on its own.

## F10 Shapes (2026-12-02)
- `modules/spinner/shapes.js`: the 3 pictures (Classic, Blade, Disc) for
  2 to 6 arms, and the saved choice (`fidget.spinner.look.v1` →
  `{ shape, arms }`; anything odd falls back to Classic, 3 arms).
- Classic lobes shrink as arms are added so they never touch. Blades are
  kept inside the picture (a first try poked 1 px past the edge; the
  screen check now measures every shape and arm count).
- More arms = more clicks per turn; the click and tick limits count
  clicks a second, so 6 arms switch to the whir sooner.
- The home card always shows the classic 3-arm picture.

## F11 Colours and finishes (2026-12-02)
- Same saved choice as F10, plus `colour` ("match" or one of 10) and
  `finish` (glossy, matte, metal, rainbow). "Match app" sets nothing, so
  the accent colour from Settings shows through; the others set
  `--sp-1/--sp-2/--sp-edge/--sp-rgb` on the spinner (the speed blur uses
  `--sp-rgb` too). Colour values copy the 8 app colours plus Black and
  Silver.
- Finishes: how strong the white highlight is, plus a fine brushed
  stripe layer (Metal) or an oil-slick rainbow layer (Rainbow).
- The pictures carry `data-sp-colour`/`data-sp-finish` (not
  `data-colour`): the panel's buttons use `data-colour`, and a picture
  inside a button with the same name made taps pick the wrong thing.
- The panel covers most of the spinner while open; the small pictures
  in it show the current colour and finish.

## F13 Motion (2026-12-03)
- `modules/spinner/motion.js` turns the phone's readings into spins.
  Twist (rotation rate around the screen, "alpha"): clockwise twist spins
  clockwise, through the same strength curve as a finger flick; under
  60°/s is ignored; the twist back within 0.4 s is ignored (a wrist
  flick comes back). Shake (movement over 6 m/s²) or a forward/sideways
  flick (over 120°/s): strength only, so it keeps the current direction.
  Tilt over 8° left/right: steady push of 1.5 × sin(tilt), so about
  100-150 turns a minute when held at 30-40°.
- Off by default; saved as `motion` in the look choice. Listens only
  while the spinner screen is open and Motion is on. Newer Chrome has a
  permission step that may answer "prompt" and still send readings, so
  only "denied" counts as refused; if nothing arrives in 3 s a hint
  points to Chrome's Motion sensors site setting.
- Limits: the numbers are first guesses (tests use made-up readings);
  tilt uses the phone's upright left/right, so sideways (landscape) it
  reacts to the wrong direction.

## Limits
- Speed is measured from the last 0.1 s of finger movement; very short
  flicks on slow phones may give less speed.
- Sound and vibration can't start until the first touch after a reload
  (same browser rule as bubble wrap).

## Sources
- Idea reference only: samccone/fidgetspin.xyz (MIT). No code copied.
