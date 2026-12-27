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
| A quick explainer from a template | `explainer-video` | Yes |
| A film in a striking art style | `lemo-opuscar`; `art-motion` for art history | Yes |
| To compare animation looks | `animation-styles` | Yes, up to 3 people (Remotion) |
| A cartoon reel: game look, stick figures, map, number graph | `game-cartoons` | Yes; no brand names or logos |
| A stop-motion cartoon with drawn characters | `lemo-animi` | **No**, except small individual creators |
| One unbroken camera move | `onetake` | **No** |
| A video written in React | `remotion` | Yes, up to 3 people |
| A deck to present live / a Figma design in a video / Remotion code moved over | `slideshow` / `figma` / `remotion-to-hyperframes` | Yes |
| Final export, colour, loudness, trims, joining sound | `ffmpeg` | Yes |
| Music or a sound from a description | `audiocraft` | **No**: models are non-commercial |
| Sound effects that match a silent clip | `mmaudio` | **No**: model is non-commercial |
| A rigged 3D person | `mpfb` | Yes |
| Someone's real movement as 3D data | `freemocap` | Output yes; building it into a product needs a licence check |
| Lights in a 3D scene | `gaffer`, or `blender-lighting-lookdev` for studio setups and turntables | Yes |
| Anything else in Blender | `blender-core` first; it routes to the other `blender-*` skills | Yes |
| Claude working in the Blender window on their computer | `blender-live` | Yes |
| Movement from one video on to a Mixamo character | `mixamo-mocap` (needs a graphics card) | **Not until its model licences are checked** |
| A picture painted in code, no AI image generator | `claude-drawing` | Yes |
| Animated ink line drawings | `line-art` | Yes |
| A drawing that blinks and talks | `live2d-forge` (paid Gemini key, hard set-up) | Yes, with rights to the art |
| AI images and video on their own graphics card | `comfyui` | Depends on each model |
| Pixel-art effects | `pixelfx` | Yes |
| Interactive 3D on a web page | `threejs`; `drei` in React; `aframe` for simple scenes and VR | Yes |
| An animation seen elsewhere, rebuilt in their code | `reanimate` | Only with their own words, pictures and brand |
| Animated web pages | `motion`; `gsap` for timelines and scroll scenes; `lenis` for smooth scrolling; `lottie` for After Effects files | Yes |
| Generative art and patterns | `p5js` | Yes |
| Shader effects: noise, water, light | `lygia` | **No**: needs a paid licence after a 30-day trial |
| A real globe or city flyover / map data in 3D | `cesium` / `deckgl` | Yes; detailed maps need a provider account |
| 2D physics | `matterjs` for page effects, `box2d` for games and big stacks | Yes |
| Accurate physics: robots, mechanisms, cloth, cables | `mujoco-python` first, then `mujoco-spec-editing`, `mujoco-deformables`, `mujoco-rendering` | Yes |
| A part to 3D print / a precise part for a workshop | `openscad` / `cadquery` | Yes |
| Hand, body or face tracking from one camera | `mediapipe` | Yes |
| To look at and test a finished page in a real browser | `browser-use` (local use is free) | Yes |

`3d-character` is unfinished work for the Nova character: it has no instructions yet. Do not use or continue it unless the user asks for Nova.

## Jobs that need several tools

| Goal | Order |
|---|---|
| Finished 3D character | `mpfb` → `blender-hair-grooming`, `blender-clothing`, `blender-pbr-materials` → `blender-facial-shapekeys` → `blender-asset-qa` |
| Character that moves like a real person | `freemocap` → `blender-animation` (retarget) → `gaffer` → `blender-rendering` |
| 3D character on a website | character above → `blender-game-optimization` → `blender-export-pipelines` (GLB) → `threejs` |
| Video with matched sound | `hyperframes` → `mmaudio`, or `media-use` when it is commercial |
| My own version of a video I like | `rea-video` → `hyperframes`, or `popost` for the paid route |
| Launch page with 3D | `threejs` or `drei` → `lenis` and `motion` → `browser-use` to check it |
| Film finishing | `hyperframes` or `blender-rendering` → sound → `ffmpeg` |
| Idea to cartoon | `claude-drawing` or `line-art` (look) → `mpfb` or `blender-core` (3D, if needed) → `pixelfx` or `blender-simulation` (effects) → `game-cartoons`, `lemo-opuscar` or `hyperframes` (film) → `ffmpeg` |
| 3D shot inside a promo | `blender-rendering` → `hyperframes` |

Check each stage's output before starting the next; a bad mesh or a gap in the motion only gets costlier later.

## Set-up in a new session

| Tools | How they arrive |
|---|---|
| `hyperframes` family, `popost`, the `rea-video` command | Installed by the user's cloud environment. Missing elsewhere: `popost` and `hyperframes` must then be installed again |
| Blender for `mpfb`, `gaffer` and `blender-*` | `mpfb/scripts/setup.sh`, about 1 GB |
| `freemocap` | Its `scripts/setup.sh`, about 9 GB |
| `audiocraft` | Its `scripts/setup.sh`, about 6 GB plus models |
| `mujoco-*`, `cadquery`, `mediapipe`, `openscad`, `browser-use` | Short install commands at the top of each skill |
| `motion`, `lottie`, `p5js`, `lenis`, `aframe`, `cesium`, `deckgl`, `drei`, `matterjs`, `box2d`, `lygia` | Nothing to set up: loaded per project from npm or a CDN |
| `lemo-animi`, `lemo-opuscar`, `explainer-video`, `animation-styles`, `game-cartoons`, `art-motion`, `claude-drawing`, `line-art`, `live2d-forge`, `mixamo-mocap`, `pixelfx`, `comfyui`, `gsap`, `onetake`, `reanimate`, `remotion` | `scripts/get-tool.sh <name>` in this skill downloads the checked version to `~/.local/share/studio-tools`. Browser or font trouble: `references/cloud-fixes.md` |
| `blender-live` | On the user's own computer only |
| `mmaudio` | Its `scripts/setup.sh`, about 13 GB |

Install only what the job needs. The cloud machine has no graphics card: stills and short clips are fine, long or detailed 3D renders are slow. Blender there has no window, so camera tracking, add-on packaging and FreeMoCap's `.blend` export need the full program on a computer.

## Adding a new tool

1. Read the repository: what it is, its licence (code **and** model weights), downloads, tracking, uploads and costs.
2. If it ships skills, copy them unmodified with their licence. If its licence forbids that or it is large, add it to `scripts/get-tool.sh` instead. If it has none, write one that covers when to use it, set-up, a tested example and its limits.
3. Pin the version, run the example exactly as written and look at the output.
4. Look at the picture yourself. "Ready" with no errors can still be a blank page.
5. Add a row to the tables above, then report what works, what was not tested and any licence limit.
