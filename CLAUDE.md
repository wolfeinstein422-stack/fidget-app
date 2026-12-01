# CLAUDE.md — this app's rules (read first in every thread)

**App:** Fidget app. A personal web app with separate fidget "modules"
(bubble wrap, spinner, switches, sliders, squishy blob...) to keep the
owner's hands busy. Some modules suit calm, others suit focus. Look: a
bit realistic. Sound and vibration on by default, switchable in Settings.
Devices: Android phone first, computer too. Android app later.
Technology: plain HTML, CSS and JavaScript, no build step.
**GitHub:** wolfeinstein422-stack/fidget-app (public, hosted on GitHub Pages)
**How Claude works with the owner:** in the Project instructions. If
they aren't in this session, read `docs/working-rules.md`.
**Check limit:** 5 features may wait at "passes tests" for the owner's
check.

## Commands
- Run the app: `python3 -m http.server 8000`, open http://localhost:8000
- Quick tests: `sh tests/run.sh quick`
- All tests: `sh tests/run.sh all && node tests/screens/check.cjs --all`
- One test file: `sh tests/run.sh tests/quick/settings.test.js`
- Screen check: `node tests/screens/check.cjs` (phone size; `--all` adds
  computer). Uses the pre-installed Playwright. On the owner's Android
  phone: give steps
- Live app: https://wolfeinstein422-stack.github.io/fidget-app/

## File map (open other files only when needed)
| File | What's in it | Read it when... |
|---|---|---|
| `plan.md` | Phases, features with status and "Done when", Later | Every thread |
| `progress.md` | Current state, what's broken, next step, open questions | Every thread |
| `docs/design.md` | Features, look, devices, tech explained simply, content rules, later-phase details | Building or changing a feature, or starting a new phase |
| `docs/decisions.md` | Every decision and why; index of step files | Owner asks "why did we...?", or before changing a decision |
| `docs/steps/` | One file per feature or phase: build details, sources, limits | Working on or asked about that feature |
| `docs/how-to.md` | Occasional procedures: undoing changes, test sessions, notes copies that differ, splitting a large file, slow tests, reference results, screen checks | When that situation comes up |
| `docs/working-rules.md` | Copy of the Project instructions | Only if the Project instructions aren't in this session |

If unsure whether an unread file matters, read it. Missing a rule
costs more than a few tokens.

## Rules for this app's code
- Works on an Android phone (tap, drag, flick) and a computer (mouse,
  keyboard). Never desktop-only.
- Each module lives in its own folder `modules/<name>/` and registers
  itself (name, calm or focus, icon). Adding a module must not need
  changes to other modules.
- Every sound and vibration goes through `js/feedback.js` (`playClick`,
  `buzz('tick'|'tap'|'doubleTap'|'thud'|'nudge')`), so Settings always
  work and every module feels the same.
- Style C "Realistic": reuse the colours and `.press`/`.knob` classes in
  `css/style.css`. Respect reduced motion.
- Saved data stays on the owner's device only (browser storage). No
  accounts, no sending data anywhere.
- No tools that would block an installable app or Android app later.
- Keep frequently changed data in one small file per module.

## Tests for this app
- Owner's rule: while it's a web app, features get light testing and
  no reviewer by default (don't ask each time). Still ask when closing
  a phase.
- Quick group: settings save and load, module registry, each module's
  core logic, plus a short check that the home screen lists all modules.
- Reference results: none yet.
