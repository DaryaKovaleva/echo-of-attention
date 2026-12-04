# ECHO OF ATTENTION — 1.0

A Canvas 2D platform puzzle game about a Token navigating a damaged neural network. Restore eight story sectors (24 trials), then unlock INFINITE CONTEXT. The neural-network concepts are an artistic/mechanical interpretation, not a trained Transformer implementation.

## Launch

No build step or package manager is required. Serve the project root over HTTP, for example:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000/` in a modern browser. Use a browser with Canvas 2D, ES modules, `structuredClone`, localStorage, keyboard and pointer support. Settings and campaign saves are stored in that browser's localStorage. The project is silent; it has no audio playback subsystem.

## Controls

- **A / D** — move left / right; **Space** — jump.
- **Mouse** — aim attention from the Token toward the pointer.
- **E** — switch between available lenses (Matter / Memory).
- **F** — confirm an object or enter/leave a portal.
- **R** — restart the current trial; **Tab** — sector map; **P** — pause/resume.

Keyboard handling uses physical event codes (for example, `KeyA`, `KeyD`, `KeyE`), so movement and actions do not depend on the active keyboard layout.

## Core mechanics

The logical canvas is **1280×720**. The Token is **32×32 px**. Physics advances in a fixed **60 Hz** step; movement is **4 px per step**, jump impulse **−12**, and gravity **0.6** per step. Rendering interpolates between physics states. Frame-time accumulation is capped to prevent a long inactive frame from causing a large simulation catch-up. Browser blur and hidden-tab events pause gameplay.

For attention-dependent objects, the implementation uses center-to-center distance and a normalized Query direction from the Token center to the pointer:

```
weight = max(0, 1 − distance / 300) × clamp(cosAngle, 0, 1)
effectiveWeight = weight × keyMatch
```

`keyMatch` is 1 only when the object's type matches the active lens; otherwise it is 0. An attention-dependent platform is solid only when `effectiveWeight > 0.5` (equality is not enough). With no non-zero pointer direction the angular contribution is zero, avoiding NaN/Infinity. The science overlay reads the same live values used by collision and reports the platform's actual solid state. Non-attention platforms remain solid.

Matter and Memory provide two mechanically distinct object types (a game-level Multi-Head Attention analogy). The query/lens system is deterministic game logic; there are no learned parameters or neural inference.

## Story and progression

The campaign has eight sectors with three trials each: INPUT; EMBEDDING, ATTENTION and MULTI-HEAD; ENCODER and CONTEXT; DECODER; OUTPUT. Dependency rules allow the three sectors in the second group to be completed in any order; ENCODER and CONTEXT are likewise parallel after those prerequisites. DECODER requires both; OUTPUT follows DECODER. The registry and progression model gate later phases and final synchronization.

Completing each unique sector adds 12.5 percentage points once. The final OUTPUT processor performs the final synchronization; only then is 100% displayed and INFINITE CONTEXT unlocked. Replays do not award the same sector twice. Checkpoints, campaign progress, lens unlock/selection, object state, and settings persist separately from the generated mode's save.

## INFINITE CONTEXT

A 32-bit seed initializes the project's Mulberry32-style seeded PRNG. It constructs route geometry, crossings, stations, objects and puzzle data from six procedural grammars (A–F); this is not a random selection of finished campaign levels. Easy, medium and advanced parameters alter route gaps, spans and station complexity. The generator tries at most four candidates, then validates a safe fallback template.

Before use, a constructive validator creates a separate level and drives it with the same fixed-step Player, AttentionSystem, object and collision implementations. Its witness checks supported traversal, lens switching, puzzle clues/solutions, mandatory node dependencies, checkpoints, hazards/spawns, gates and exit conditions, with a 12,000-tick limit. This is evidence for the generated grammar and sampled seeds, not proof about every possible future configuration or arbitrary player behavior.

The adaptive manager counts restarts, falls, hits, puzzle errors and elapsed time for a completed route. It downgrades one profile when there are at least **3** restarts/falls/hits, at least **4** puzzle errors, or elapsed time exceeds **2×** expected time while there is at least one failure/error. A route is fluent when there are zero failures, at most one error, and time is at most **1.65×** expected. Three consecutive fluent routes upgrade one profile. A two-route cooldown follows a profile change. The profile only affects future generation. Infinite mode uses its own localStorage key and does not alter story progress.

## Project structure

- `index.html`, `style.css` — page shell and global styling; `src/main.js` wires the game.
- `src/config.js` — canvas, fixed-step physics, attention and shared constants.
- `src/core/` — `GameEngine` (single RAF and fixed-step loop), `InputManager`, `Camera`, `SceneManager`.
- `src/entities/` — Token/Player, platform and attention targets, gates, links, processors, pulses and puzzle objects.
- `src/levels/` — level registration/instantiation, central complex, three technical test areas and eight sector modules (three trials each).
- `src/systems/` — attention weights, dynamic collision, checkpoint and cinematic logic, world objects and puzzle controllers.
- `src/campaign/` — sector/trial registry and story progression.
- `src/infinite/` — seeded PRNG, generator, validator, difficulty adaptation and isolated infinite-mode persistence.
- `src/persistence/` — validated campaign save and settings storage.
- `src/rendering/` — Canvas renderer, sector artwork, science overlay, effects and fixed particle pools.
- `src/ui/` — screens, localization and styles.
- `tests/` — Node built-in test-runner tests for attention, physics, levels, campaign, persistence, rendering, generation and adaptation.
- `assets/` — bundled font and neural-core image.

## Technical audit and verification (revision 26)

### Source inspection

The required responsibilities are present without duplicate stand-in classes: GameEngine owns the one requestAnimationFrame and fixed-step update; Player resolves movement/collisions; LevelManager instantiates and unloads the current level; AttentionSystem calculates weights and platform solidity; Entity is the common base; InputManager maps physical key codes and pointer coordinates; Renderer draws the world and overlays; SceneManager changes screens and routes campaign actions; SaveManager validates campaign/settings data; WorldObjectManager delegates to puzzle controllers and updates mechanisms; LevelGenerator, LevelValidator and DifficultyManager implement procedural generation, validation and adaptation. Responsibility is split across these modules. Technical test areas remain registered. The unused orphan module `src/ui/SciencePanel.js` was removed; the live science overlay is rendered by `Renderer`/`AttentionOverlay`. Event listeners use abortable lifetimes where the engine/input managers own them; the scene overlay uses delegated listeners attached once. No extra animation loop or audio source was found. The render/effect code has bounded particle/effect pools; the current generated level replaces the previous one rather than accumulating route objects.

### Automated tests

Executed in this workspace with `node --test tests/*.test.mjs` (no package installation): **41/41 test-runner tests passed, 0 failed**. The suite includes exact attention cases (including equality at 0.5, incompatible lenses and zero direction), fixed-step physics and mouse scaling, 24-trial campaign routes/progression/save behavior, puzzle and checkpoint systems, visual-state checks, and INFINITE CONTEXT.

The INFINITE CONTEXT suite generated and independently re-generated **100 seeds per profile (300 total)**; all matched deterministically and all constructive route validations passed. For each profile, the sampled set covered all six grammars and 98 distinct platform geometries. Puzzle variants counted: easy **42**, medium **48**, advanced **53**. Simulated traversal totals were easy **55,530 ticks / 124 jumps**, medium **69,854 / 228**, advanced **89,835 / 290**. All 300 sampled seeds passed on their first candidate: **0 rejected generated candidates, 0 fallback uses, 0 traversal errors**. A separate controlled test forced four candidate rejections and verified the fifth (safe fallback) was validated; another test rejected **10 deliberately malformed configurations**. The tests also verify adaptation thresholds/hysteresis, deterministic seed behavior, isolated saves, checkpoints, and campaign non-interference. These finite tests do not establish universal reachability.

### Browser checks

A Chromium preview session loaded the page, viewed the Russian main menu/settings/About screen, switched settings to English and confirmed translated labels, started a fresh test session in the anonymous preview, skipped the prologue, opened/resumed pause with **P**, and opened the map with **Tab**. Console output: **0 errors and 0 warnings**. This was not a full browser playthrough of all 24 trials; the new-game action affected only the anonymous preview session, not the user's save.

### Performance and limitations

The source has one guarded `requestAnimationFrame` loop and fixed pools; `GameEngine` caps frame accumulation and the renderer records timing samples. No controlled FPS benchmark or device/profile comparison was performed for this audit, so **no FPS or frame-time guarantee is claimed**. The tests run in Node and validate simulation/code paths, not GPU compositing, long-duration memory use, accessibility on every device, or human playability across all routes. Full physical browser completion of every campaign sector, fullscreen behavior and all graphic/accessibility setting combinations remain unconfirmed by this audit.

### Requirements status

Confirmed by source and tests: 1280×720 canvas; 32×32 Token; 4 px movement, −12 jump, 0.6 gravity and 60 Hz fixed step; physical-code keyboard bindings and mouse aim; exact attention formula and strict threshold; scientific values tied to live attention state; all 24 registered story trials and dependency-driven sector progression; unique 12.5% sector rewards and final synchronization; three-profile seeded procedural generation, bounded validation/fallback and adaptive profiles; separate persistent saves; Russian/English text; reduced-flash setting; silent implementation; technical test areas retained.

Not fully verified in real-browser/manual conditions: full campaign completion through all levels, the final cinematic in both languages, actual fullscreen availability, hidden-tab/blur behavior beyond source/tests, real FPS on target hardware, and long-duration resource stability. Existing browser coverage is a smoke test, not certification across browsers/devices.
