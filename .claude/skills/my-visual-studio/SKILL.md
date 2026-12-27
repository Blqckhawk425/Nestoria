---
name: my-visual-studio
description: Use when the user mentions their visual studio, creative studio or toolkit, asks which tool or skill to use for a video, sound, 3D, character, motion capture or social post job, wants something that needs several of those tools together, or shares a new repository to add to the toolkit.
---

# My visual studio

The map of the user's creative tools. Pick the tool here, then **load that skill and follow it**; this page does not replace its instructions.

## Ground rules

- **Adding a tool is not a request to build.** When the user shares a repository, inspect it, install it, test it and stop. Build only when they ask for a specific thing.
- Agree on the cost before anything paid (Popost credits, HeyGen and other online generators).
- Check the licence column before commercial work: client videos, adverts, monetised channels.
- Explain choices in plain language, and look at the result (frames, renders, screenshots) before calling it done.

## Pick a tool

| The user wants | Skill | Commercial use |
|---|---|---|
| A video from scratch: promo, explainer, captions, charts | `hyperframes` | Yes |
| Ready-made transitions, titles and effects for it | `hyperframes-registry` | Yes |
| Music, voice, images or colour for it | `media-use` | Depends on the source used |
| To know how a video was made, with a remake plan | `rea-video` | Yes |
| An editable copy of a video | `reverse-any-video` | Only with rights to the original |
| A new episode in a proven style | `style-sampling` | Yes |
| A video or image post modelled on a social link | `popost` (paid credits) | Check its terms; rights to the original |
| A deck to present live / a Figma design in a video / Remotion code moved over | `slideshow` / `figma` / `remotion-to-hyperframes` | Yes |
| Sound effects that match a silent clip | `mmaudio` | **No**: model is non-commercial |
| A rigged 3D person | `mpfb` | Yes |
| Someone's real movement as 3D data | `freemocap` | Output yes; building it into a product needs a licence check |
| Lights in a 3D scene | `gaffer`, or `blender-lighting-lookdev` for studio setups and turntables | Yes |
| Anything else in Blender | `blender-core` first; it routes to the other `blender-*` skills | Yes |
| Interactive 3D on a web page | `threejs` | Yes |

`3d-character` is unfinished work for the Nova character: it has no instructions yet. Do not use or continue it unless the user asks for Nova.

## Jobs that need several tools

| Goal | Order |
|---|---|
| Finished 3D character | `mpfb` → `blender-hair-grooming`, `blender-clothing`, `blender-pbr-materials` → `blender-facial-shapekeys` → `blender-asset-qa` |
| Character that moves like a real person | `freemocap` → `blender-animation` (retarget) → `gaffer` → `blender-rendering` |
| 3D character on a website | character above → `blender-game-optimization` → `blender-export-pipelines` (GLB) → `threejs` |
| Video with matched sound | `hyperframes` → `mmaudio`, or `media-use` when it is commercial |
| My own version of a video I like | `rea-video` → `hyperframes`, or `popost` for the paid route |
| 3D shot inside a promo | `blender-rendering` → `hyperframes` |

Check each stage's output before starting the next; a bad mesh or a gap in the motion only gets costlier later.

## Set-up in a new session

| Tools | How they arrive |
|---|---|
| `hyperframes` family, `popost`, the `rea-video` command | Installed by the user's cloud environment. Missing elsewhere: `popost` and `hyperframes` must then be installed again |
| Blender for `mpfb`, `gaffer` and `blender-*` | `mpfb/scripts/setup.sh`, about 1 GB |
| `freemocap` | Its `scripts/setup.sh`, about 9 GB |
| `mmaudio` | Its `scripts/setup.sh`, about 13 GB |

Install only what the job needs. The cloud machine has no graphics card: stills and short clips are fine, long or detailed 3D renders are slow. Blender there has no window, so camera tracking, add-on packaging and FreeMoCap's `.blend` export need the full program on a computer.

## Adding a new tool

1. Read the repository: what it is, its licence (code **and** model weights), downloads, tracking, uploads and costs.
2. If it ships skills, copy them unmodified with their licence. If not, write one that covers when to use it, set-up, a tested example and its limits.
3. Pin the version, run the example exactly as written and look at the output.
4. Add a row to the tables above, then report what works, what was not tested and any licence limit.
