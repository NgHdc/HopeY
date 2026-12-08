# Design formula (Monopoly instance)

Generic version: `C:/Users/Admin/Documents/Vibing/agent-kit/DESIGN_FORMULA.md`. This file only adds what is specific to Phố Giấy.

## Why
Art direction changed ~5 times in 10 days and one style test took 4 rounds (S1–S4). Many user notes ("too saturated", "the citadel turned blue") were measurable, yet only the user's eyes caught them. Root cause: the design language was prose. See `KAIZEN.md` K7.

## The language is data
- Per map: `assets/3d/style-<map>.json` (owner: Agy). Holds everything measurable: palette (hex), max saturation, shadow tint, ink color and stroke widths, scale (1 tile = 1, person 0.6, house L1 0.6, street 1.3, landmark ≤ 2.5), budgets (triangles per kind, draw calls ≤ 300, first load ≤ 3 MB), fonts + required Vietnamese glyphs, min button size 44 px.
- Prose (`docs/ART_3D.md` section S) keeps only what cannot be measured: feeling, story, and **one test sentence** per map.
- Checker: tools/art/style_check.mjs (planned, owner: Codex) reads the style file and a lab page, prints pass/fail JSON ≤ 2 KB.

## Six steps for every art/UI task
| Step | Who | Automatic or thinking |
|---|---|---|
| 1. Intent: feeling, test sentence, 3 references. Direction may change **only here** | User + Claude | Deep thinking |
| 2. Constraints: checklist generated from `style-<map>.json` | Machine | Automatic |
| 3. Small sample: one slice (one landmark, one character, one screen), never the whole board first | Agent | Follows the formula |
| 4. Machine check: palette, budgets, text overflow at 1440/390, color-blind ΔE, console errors, fixed-camera screenshots. Fail → the agent fixes it, the user never sees it | Script | Automatic |
| 5. Review: user answers only the test sentence and the feeling | User | Thinking |
| 6. Kaizen: for each note ask "measurable?" Yes → add a rule to the style file + checker. No → add to the feel checklist used by the vision subagent. **A note must not reappear in the next round** | Claude | Thinking, then automation |

## Notes already converted (seed)
| Note | Rule |
|---|---|
| "Colors too bright" (S2) | every material color saturation ≤ `maxSaturation` |
| "Citadel walls turned blue" (S4) | mapped color hue within `maxHueShift`° of the source sprite color |
| "Hat hides the face" (S2) | from the default camera, face region visible ≥ `minFaceVisible` |
| "Square river ripples", "layer-cake stripes" | feel checklist (vision subagent) |
| Text overflow, small buttons, missing diacritics | e2e at 1440 and 390 |

## Feel checklist (vision subagent, answers ≤ 500 chars)
1. Does it pass the map's test sentence?
2. Flat 2-tone shading, tinted shadows, ink on every object?
3. Anything that looks machine-made: stripes, stair-step edges, perfect circles, square tiling?
4. Does one object stand out in color or darkness against the palette?
