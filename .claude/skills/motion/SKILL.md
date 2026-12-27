---
name: motion
description: Use when a web page or React app needs animation - springs, scroll-linked effects, staggered entrances, layout changes, drag or hover interactions - or when code imports motion, motion/react or framer-motion.
---

# Motion (15.0.3, MIT)

Animation for web pages and React. `framer-motion` is its old name. Extras sold as Motion+ are paid; this skill uses only the free library.

`example.html` runs as is: a staggered spring and a scroll progress bar. In a project: `npm i motion@15.0.3`.

```jsx
import { motion, AnimatePresence, MotionConfig } from "motion/react";
<MotionConfig reducedMotion="user">
  <AnimatePresence>
    {open && <motion.div key="panel" layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
      transition={{ type: "spring", visualDuration: 0.4, bounce: 0.2 }} />}
  </AnimatePresence>
</MotionConfig>
```

## Watch for

- Exit animations need `AnimatePresence` to stay mounted and a `key` on each child.
- Animate `transform` and `opacity`; `width`, `top` and similar make the page stutter. Use `layout` for size changes.
- Next.js app router: the file needs `"use client"`.
- Honour reduced motion, as both examples do.
- For video, use `hyperframes`: it draws exact frames, while Motion runs on the clock. For smooth page scrolling, add `lenis`.

Tested: `example.html`, and the React snippet for entering and leaving.
