# Motion and layout playbook

> Optional reference only. Adapt or omit any technique according to the new footage and transcript. Follow the Plan, Frame and Video making review stages in SKILL.md.

Use [reveal strips](../assets/reveals.jpg) alongside [motion strips](../assets/motion.jpg). Red labels are zero-based source frames. Rows in reveals.jpg sample every 2, 1, 2, 2, 6 and 5 frames respectively. Rows 1, 5 and 6 are detail crops. The recipes below are starting keyframes, not recovered project settings. Scale pixels by output width / 960 for 4:3, and timing by output fps / 30. Recompose for portrait before scaling effects.

## Choose the movement by meaning

Plan each cue with a spoken word, settled bounds, font runs, anchor, entry frames, hold, exit and next cut. Build the finished layout first. Reserve final line widths so earlier words never slide when the next one appears. Use ease-out for arrivals, ease-in for exits and linear progress for typing. Keep the resting image stable.

| Use | Suggested keyframes at 30 fps |
|---|---|
| New phrase in open space | At f0 place 18 px below final baseline at 25% opacity. At f3 reach +4 px and 95%. At f6 settle at 0 and 100%. For lateral entrances start 14 px toward the nearest outside edge. |
| Quiet addition to an existing line | Keep position and scale fixed. Fade 0 to 100% in 4 frames. Remove the group over 2-3 frames, as around source f44-46. |
| Soft script arrival | At f0 use +14 px, 0% and 6 px Gaussian blur. At f3 use +5 px, 65% and 2 px. Resolve to sharp at f6. Compare exclusive at f3215-3225. Blur the word on its own transparent layer. |
| Gold to white emphasis | Start gold, hold through f1, interpolate to white by f4. Keep the final handwritten keyword gold. See the opening word in motion.jpg. |
| Scale accent | For a number or icon, anchor at its center and grow 90% to 102% to 100% at f0/4/7. For an inline word scale 95% to 100% from its baseline. Reserve overshoot for isolated elements. |
| Slow board push | Parent the repeated word field and center word to one group. Scale 100% to about 125% through the build, replace the center word in place, then hold. Keep the texture stationary. |
| Typed prompt | Show the glass and small header first. Source f3072 reads Get, f3084 Get it done, f3102 Get it done fast. Reveal roughly 13 characters/sec with slight word pauses. Position a 2 px gold caret at the measured end of the visible substring. Blink during holds. Reserve line breaks and hold the result for reading. |

Use one dominant motion per cue. Combine rise, softness and color only when they resolve together. Time the readable state to the spoken stress.

## Compose each shot

- Scrub the entire shot for face, gesture and microphone movement. With the subject right, start copy near x50. With the subject left, start near x535 and check the right margin. Keep a left-aligned block on either side. Center short lines low when both sides are busy. Change sides on a cut or a deliberate reframe.
- Build mixed lines as separate editable spans on one baseline. See f30 in beats0.jpg for white bold gets and gold handwritten easy. Measure the first run, add 8-14 px optical space, then fit the script by visible height. Let ascenders rise above the sans. Leave room for descenders. On white use black script with a gold stroke below it. Reveal each run independently. Never squeeze letters to fit.
- Draw brush marks behind type. Measure the ink, extend 3% beyond each end and place the stroke 6-10 px below the lowest glyph. Use a slightly bowed path with a tapered tip and irregular 2-5 px thickness. Reveal along its length with an animated matte. Source f1854-1868 shows the underline growing under Hard. Use the same technique for arrows and crossed lines. For an X draw two separate diagonals.
- Select icons by meaning. Use the local key for access, bars for data, group for community and drop for the analogy. For other concepts use a matching free SVG with verified reuse terms or generate a new mark using design.md. Reveal the icon slightly before its label. For repeated icons stagger by row or diagonal wave over 10-16 frames. Preserve earlier rows.
- For a live circular portrait duplicate the synced video, mute the duplicate and track the face inside an equal-width and height mask. Leave forehead and chin space. Add a thin bright rim and soft shadow on light boards. Shrink from a full shot over 12-18 frames with brief motion blur. Keep the face live throughout. Compare f512 onward and f1194 onward.
- The source shows upper right for the grid and top center for the barbell. Other usable anchors include upper left, middle left/right, lower corners and bottom center. Choose the empty region after laying out all labels and future reveals. Start at 26-29% canvas width in 4:3, inset at least 5% from edges. Keep bottom captions and platform controls clear. If cramped, reduce the circle or omit it. Move to a new anchor when the layout changes.

## Surfaces and transitions

Build layers from back to front. Keep all textures faint at final viewing size.

1. For a diagram choose warm white #F5F4F1 with charcoal ink or #0A0A0A with white ink. The faint grid is visible at f1757. To suggest paper, overlay static fine fibers or monochrome noise at 2-4%. Draw 1 px contrasting grid lines every 32-42 px at 3-6% and feather toward the edges. Optionally add changing fine film grain at 1-2% over the picture below type. Separate paper and film layers are stylistic approximations. Remove grain if compression shimmers.
2. For glass behind a phrase, shape, icon matrix or animated panel, duplicate the live backdrop, blur it 12-20 px and clip to the rounded mask. Tint with 45-65% black, add a faint diagonal highlight and a 1 px white rim at 25-40%. Use 20-28 px corners for panels and smaller radii for tags. Keep foreground type crisp. Animate the mask, tint and rim together over 5-8 frames before revealing contents. Keep the sampled backdrop aligned to the scene. Use a more opaque backing for dense lists.
3. For a warm chapter cut place a broad soft orange gradient at the left edge with a pale yellow core. Screen blend across both clips. Ramp from zero at cut minus 5 frames to peak at the cut, then taper by cut plus 11. Compare f1971-1982 and f1563. Preserve the audio. 
4. For a soft blur flash variation, ramp picture blur 0 to 9 px and exposure 0 to +0.6 stop over 3 frames, cut at peak, restore over 5 frames. Optionally push 100% to 103% around the focal point. Clear old text before the peak and introduce new text after focus returns. This is an optional approximation. The white board at f1757 is a direct cut. Use clean cuts for most changes and avoid repeated flashes.
