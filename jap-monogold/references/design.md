# Design and finishing recipes

> Optional reference only. Adapt or omit any technique according to the new footage and transcript. Follow the Plan, Frame and Video making review stages in SKILL.md.

[Layout comparisons](../assets/layouts.jpg) and [consecutive frames](../assets/motion.jpg). Coordinates use the upper left of a 960 x 720 canvas. Scale dimensions proportionally. Measurements describe decoded frames. Fonts, curves, effects and sound processing are practical approximations because the source is flattened.

## Grade in two passes

1. Balance exposure and white balance on the actual subject. Convert studio footage to neutral monochrome. Start with standard luminance mixing. Lift warm skin tones selectively if the face merges into the wall. Shape an S curve with a soft shoulder. Keep texture in forehead, light clothes and glasses. Darken the room behind the copy with a wide feather. Preserve sharp eyes against the soft background. Add very fine monochrome noise only if the source looks too smooth.
2. Keep location footage in color. Preserve subdued green grass, cool water, warm skin and creamy highlights. Start around 80% saturation and soften contrast if the source looks more vivid. Give the setting visual weight. Place lettering in open sky or water. Composite all type and gold graphics after grading.

Decoded 8-bit grayscale percentiles across the entire frame, including overlays

| PNG | 2% | Median | 98% |
|---|---:|---:|---:|
| 75 studio hook | 2 | 25 | 239 |
| 2385 studio list | 2 | 24 | 242 |
| 645 light board | 15 | 242 | 251 |
| 1335 dark board | 9 | 10 | 249 |
| 2985 mountains | 24 | 101 | 234 |
| 3255 table | 11 | 102 | 218 |

Use these to compare similar compositions. A different shirt or background changes the median. Avoid crushing the subject to force a match.

## Type and framing

- Use a heavy, tightly set grotesk with double-storey a. Try Inter Bold or ExtraBold, tracking -0.04em, line height 0.9 to 1.0. For the irregular dry pen try Caveat Regular with a roughened edge or hand-letter the word. Check actual ink bounds after rendering. Neither original typeface is confirmed.
- Use near white #FAFAFA on black #0A0A0A. Sampled gold varies with compression and edge blending. Start at #F4CF5D. Keep a single accent idea per beat. On white, use black script and gold underlining. Avoid thick outlines.
- Write in sentence case. Set one to four words per line, wrap by meaning, omit filler. Put the change of meaning in script. Example for new footage, white "More tools" then "less" with gold "focus". Preserve the speaker's actual claim.
- [Hook](../assets/75.png) places eyes near x660 y280. White gets ink spans x51-197 y130-196. Gold cheap spans roughly x53-330 y211-348. Try 76 px bold and fit the script to 277 px width. Mirror the layout by moving layers, keeping letters readable. For wider phrases aim for 46-52 px capital height. See [stack](../assets/1605.png).
- Centered explanation uses a lower caption around y550 and a soft shadow gradient below the chest. Keep hands visible when they demonstrate scale. Allow clean speech between overlays.

## Build reusable components

- [List](../assets/2385.png) uses a nearly opaque black rounded rectangle x48 y130 w384 h396, radius 28, hairline gray rim, faint 41 px square grid. Header starts x86 y168. Align row text at x168, centers y270,365,460. Try 40 px header, 34 px bold rows. Center gold icons near x108. Keep previous rows visible.
- [Metric](../assets/915.png) places translucent charcoal glass at x534 y140 w370 h264. Blur the backdrop about 14 px, add a fine white translucent border and 25 px corners. Use a small heading, huge numerals, thin arrow and smaller units. [Dataset](../assets/2775.png) uses 11 columns by 5 rows of rounded cells. Stagger their reveal, varying gold among grays. Use as illustration only.
- [Light board](../assets/645.png) uses a faint grid, 10 by 5 stagger-revealed drops, heading near x76 y95, arrow near y586. Live circle centered near (756,280), diameter 280, white rim and diffuse shadow. [Dark board](../assets/1335.png) centers a 248 px live circle near (480,163), rail at y376. Stack white plates left and gold right. Keep the face moving in sync throughout.
- Four original transparent SVGs in assets/icons are starter shapes. For a new concept draw a simple silhouette or request "One isolated [object] pictogram, imperfect dry marker, rounded terminals, warm yellow #F4CF5D, transparent background, no shadow, no words, legible at 60 pixels." Match stroke thickness across a set. Use supplied or authorized marks for brands.

## Animate to spoken emphasis

Read motion.jpg left to right. Top three rows crop the hook. Bottom three show full frames. Red numbers are inspection labels only.

- f0-5 shows gold soft text rising about 20 source pixels and settling white. Repeat near f11. Script stays gold. Fade first block over f44-45 and start replacement f46. Approximate with ease-out, 3 px blur to zero, no bounce. Keep settled words locked.
- f512-517 shows white opening around a shrinking circular mask. f1194-1205 shows the black variation. Animate mask and portrait scale together, soften fast edges, draw the rail from center, add plates then labels. Keep the portrait centered on eyes and mouth.
- f1558-1565 shows a warm left-edge light leak crossing the cut at f1563. Use a short amber screen blend, peak at cut and clear promptly. Reserve for chapter changes. Use straight cuts elsewhere.

## Sound

The 33-50 s sample has close clear speech over soft sustained melodic backing. Hear the space between cheap, fast and easy. Retain those pauses for the graphic builds. Use a quiet licensed instrumental, duck under words, and avoid a loud hit per reveal. A soft tick on a diagram completion is optional. Exact music and effect stems are unknown.

Full mix measured -14.0 LUFS integrated, 5.5 LU loudness range and -0.3 dBFS true peak. Start with light dialogue compression around 2:1, automate uneven words, then aim near -14 LUFS with a conservative -1 dBTP export ceiling. Check again after AAC encoding.
