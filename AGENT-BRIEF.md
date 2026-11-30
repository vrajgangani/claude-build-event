# AGENT BRIEF: Make "Argon" (claude-build-event) delightful

Paste this whole file into your coding agent (Claude Code recommended) from the project root.

---

## 0. What exists today (verified by reading the repo)

- Stack: Vite + React 18 + Three.js r170 + MapLibre GL v5 + optional Supabase. Demo mode runs on localStorage plus 27 seed hackers (`src/data/mockHackers.js`). No API keys are needed to run.
- `World3DCanvas.jsx`: two disconnected modes. `globe` = MapLibre globe projection with DOM pill markers. `cabin-interior` = a raw Three.js scene that auto-rotates a procedural cabin from `buildDetailedCabinGroup()` in `CabinPreview3D.jsx`. Switching modes unmounts one and mounts the other, so there is no transition.
- Known gaps worth fixing: shadows are set on meshes but `renderer.shadowMap.enabled` is never turned on, so no shadows render. There is no post-processing, no environment lighting, no audio, and no motion beyond the auto-rotate. Stars are 165 DOM spans. Markers are flat HTML.
- Design tokens live in `src/styles/mobbin-tokens.css` (white chrome, `#141414` ink, `#0066ff` accent used only for featured/verified, 9999px pills, 24px cards). The README mentions `DESIGN-mobbin.md` but that file is NOT in the repo. Treat the CSS tokens as the source of truth.
- Tension to resolve on purpose: the chrome is gallery-white but the world is a dark space scene (`isDark = true`). Keep it. White floating pills over a night world is a good look.

## 1. North star

**"A tiny night-side planet where every window is a real person coding right now."**

One sentence for the demo: *You fall from space, through the clouds, into a stranger's cabin at 3 AM, and a cat pushes to prod.*

Funny + meaningful + beautiful, in that order of memorability. Solo founders are lonely; the world should make them feel seen.

## 2. Hard constraints

- Keep demo mode working with zero env vars. Keep the Mobbin token system for all 2D chrome.
- Keep MapLibre for the globe (free CARTO tiles, no token). Do not swap it for a custom globe.
- Performance: 60fps on a mid laptop, DPR capped at 1.75, pause rendering when the tab is hidden, respect `prefers-reduced-motion` (replace the descent with a quick crossfade).
- Audio is off by default behind a visible toggle.
- Every feature must degrade gracefully on mobile (no hover-only interactions).
- Do not add heavy binary assets. Prefer procedural geometry and shaders. Anything under 300 KB total is fine.
- Work in phases. Commit after each phase. After each phase run `npm run build`, take a screenshot with Playwright, and look at it before moving on.

## 3. Load these skills BEFORE writing any visual code

Run `./install-skills.sh` (provided alongside this file), restart the agent session, then explicitly invoke:

1. `frontend-design` (Anthropic, official): use it to commit to an aesthetic direction before coding. Direction to give it: "night-side cozy tech, warm window light against deep blue, tactile miniature-diorama feel".
2. `react-three-fiber` and `threejs-webgl` (freshtechbro/claudedesignskills): for the scene rebuild.
3. `gsap-scrolltrigger` or Motion skill: for sequencing the descent.
4. `motion-design` (lottiefiles) and `emil-design-eng` (Emil Kowalski): for easing, timing, micro-interaction polish on the 2D chrome.
5. Optional: `algorithmic-art` / `canvas-design` (Anthropic) for generative textures and poster-grade empty states.

Review any third-party SKILL.md before trusting it. Skills are instructions your agent will follow.

## 4. MCP servers (use for 2D chrome and assets, NOT for the core 3D scene)

- 21st.dev Magic MCP: component inspiration and generation for pills, toasts, command palette polish.
- ReactBits MCP / Magic UI MCP: animated text and background effects for the 2D layer only.
- shadcn MCP: only if you need accessible primitives (dialogs, tooltips).
- Blender MCP (`ahujasid/blender-mcp`): optional, for exporting a small hero GLB (cat, mug). Only if procedural geometry looks bad.

## 5. Phases

### Phase 1: Rebuild the cabin scene in React Three Fiber
- Add `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`, `maath`.
- Create `src/components/CabinScene.jsx` as an R3F `<Canvas shadows>`. Initially mount the existing `buildDetailedCabinGroup(hacker)` with `<primitive object={...} />` so nothing regresses.
- Add: drei `Environment` (a warm night preset or a custom lightformer rig), `ContactShadows`, `OrbitControls` with damping and polar limits, `Bloom` (emissive screens, lamp, window), `Vignette`, subtle `Noise`, and a gentle tilt-shift `DepthOfField` for the miniature-diorama look.
- Acceptance: shadows visibly render, screens and lamp glow, cabin looks like a lit diorama, not flat boxes.

### Phase 2: Make cabins alive
- Window light and lamp flicker when `hacker.codingNow`.
- A small hacker silhouette at the desk with a typing loop (two boxes and a sine-driven forearm is enough).
- Coffee mug steam (drei `Sparkles` or a small points system), plant sway in the vertex shader.
- Time of day from the hacker's longitude (`offsetHours = round(lng / 15)`): daylight sky color vs night. Lamps turn on at night. This is the "meaningful" hook.
- Acceptance: two different hackers at different longitudes look visibly different in lighting.

### Phase 3: The Descent (the signature moment)
- Selecting a hacker on the globe: MapLibre `flyTo` with increasing pitch and zoom to the cabin's city, a cloud/fog overlay (CSS plus noise gradient) passes over, then crossfade into `CabinScene` with the camera dollying in through the window. Reverse on close.
- Keep the two renderers but orchestrate them from one timeline (GSAP or Motion). Total duration about 2.8s, skippable with a click or Escape.
- Acceptance: no hard cut, no blank frame, works both directions.

### Phase 4: Globe that feels like a planet
- Day/night terminator shading (compute the subsolar point from `Date.now()` and overlay a soft MapLibre layer or CSS mask).
- Replace the DOM star spans with a single canvas or CSS layer with slow parallax.
- `codingNow` markers get a pulsing beacon; add a thin vertical light beam for cabins coding at local night.
- Keep the existing pill markers (they match the Mobbin look) but add hover scale and a tiny "typing..." indicator for active ones.

### Phase 5: Coffee throw (the funny and social action)
- "Send coffee" currently only increments a counter. Make it a 1.2s arc: a mug flies on a bezier from the viewer's cabin (or screen bottom if they have none) to the target cabin, lands with a splash particle burst, the target chimney puffs, the counter ticks up with a spring.
- Optional soft "clink" sound.

### Phase 6: Easter eggs (pick 4, ship them polished)
- A cat walks across the keyboard every 20-40s and a toast says `git push --force origin main`.
- Click the rooftop billboard: MRR coins rain, the billboard does a small rocket launch.
- Konami code: whole globe turns into a disco-ball for 5 seconds.
- Rubber duck on the monitor: click it and it quacks (audio toggle permitting) and the code on screen "fixes itself".
- Empty city state: "Be the first light in {city}." with a single dark cabin waiting to be lit.

### Phase 7: The meaningful layer
- "3 AM Club" chip in the nav: live count of cabins currently lit in local night (computed from data, no backend needed). Copy: "{n} founders are awake building right now."
- Guestbook entries appear as paper lanterns drifting up from the cabin in the 3D scene, each readable on hover or tap.
- Onboarding step: after claiming a cabin, play a short "your light turns on" moment on the globe.

### Phase 8: Polish and proof
- Spatial audio via drei `PositionalAudio` (keyboard clacks, rain on the window, lo-fi bed), behind a toggle.
- `prefers-reduced-motion` fallbacks, mobile touch controls, hidden-tab pause.
- Write `docs/DEMO-PATH.md`: a 20-second scripted path for the live demo (globe spin, click Tokyo at night, descent, cat event, send coffee, back out).
- Record screenshots for each phase into `docs/screens/`.

## 6. Definition of done

- The 20-second demo path works end to end with no console errors.
- `npm run build` succeeds, no new warnings from our code.
- Someone seeing it for the first time smiles at least once and says "wait, what" at least once.

## 7. Report back

After each phase, reply with: what changed, a screenshot path, anything you chose not to do and why. If a skill or MCP is unavailable, say so and continue with the fallback instead of stopping.