---
name: gsap
description: "Use when a web page or HTML video needs precisely timed animation with GSAP: timelines, ScrollTrigger, SplitText, MorphSVG, draggable or path motion, or when existing GSAP code misbehaves."
---

# GSAP 3.15.1

Timeline animation for any web page. Free, including the former paid plug-ins and commercial use, under GreenSock's own licence rather than an open-source one. Read https://gsap.com/standard-license before building an animation-making product with it.

In a project: `npm i gsap@3.15.1` (React: add `@gsap/react`). In a page:

```html
<div id="box" style="width:80px;height:80px;background:#0a7"></div>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.1/dist/gsap.min.js"></script>
<script>
  const tl = gsap.timeline({ paused: true });
  tl.to("#box", { x: 400, rotation: 90, duration: 1, ease: "none" });
  tl.seek(0.5); // exact moment, useful for video frames; tl.play() to run
</script>
```

## The official guides (MIT)

```bash
T=$(bash .claude/skills/my-visual-studio/scripts/get-tool.sh gsap)     # then read $T/skills/<name>/SKILL.md
```

| Job | Guide |
|---|---|
| Basics / sequences | `gsap-core` / `gsap-timeline` |
| Scroll effects | `gsap-scrolltrigger` |
| Text, SVG, drag and other plug-ins | `gsap-plugins` |
| React / Vue, Svelte | `gsap-react` / `gsap-frameworks` |
| Jerky motion / helpers | `gsap-performance` / `gsap-utils` |

## Watch for

- Register plug-ins first: `gsap.registerPlugin(ScrollTrigger)`.
- In React use `useGSAP`, so animations are cleaned up.
- Respect reduced motion with `gsap.matchMedia()`.
- In React pages `motion` is often simpler; choose one library per element.

Tested: the example gives x = 200 at half a second.
