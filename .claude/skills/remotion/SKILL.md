---
name: remotion
description: "Use when the user wants a video built with React code, has a Remotion project, or needs many versions of one video from data. To move Remotion code to HyperFrames use remotion-to-hyperframes instead."
---

# Remotion 4: videos written in React

**Licence:** free for individuals and companies of up to 3 people. **Larger companies must buy a licence**, and so must a larger client who runs the project. Ask before paid work.

`hyperframes` is the studio's normal video tool and has no such limit. Choose Remotion when the project already uses it or needs React.

## Start

```bash
npx -y create-video@latest --yes --blank --no-tailwind my-video
cd my-video && npm install
npx remotion render MyComp out.mp4 --browser-executable="$SHELL_BIN"
```

If the video loads web fonts, use `--browser-executable="$CHROME_BIN" --chrome-mode=chrome-for-testing`. Both: [cloud fixes](../my-visual-studio/references/cloud-fixes.md). On a normal computer leave those flags out. `npx remotion studio` opens the preview.

## The official guides

```bash
T=$(bash .claude/skills/my-visual-studio/scripts/get-tool.sh remotion)     # then read $T/skills/<name>/SKILL.md
```

Start with `remotion-best-practices`; it points to the rest: `remotion-markup`, `-captions`, `-maps`, `-multimedia`, `-render`, `-studio`, `-saas`, `-upgrade`, `-license`.

## Watch for

- Animate from `useCurrentFrame()`, never CSS animations or timers, or frames come out wrong.
- Never buy a licence or start cloud rendering without the user's agreement: both cost money.

Tested: a new blank project created and rendered to a 2-second video.
