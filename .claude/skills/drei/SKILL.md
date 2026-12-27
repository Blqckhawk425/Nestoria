---
name: drei
description: Use when building 3D scenes in React with react-three-fiber and drei - reflective floors, soft shadows, studio lighting, cameras, floating objects, scroll scenes, GLB models - or when imports come from @react-three/drei.
---

# drei (10.7.9, MIT)

Ready-made parts for three.js scenes in React, used with react-three-fiber.

```bash
npm i three@0.188.0 react@19 react-dom@19 @react-three/fiber@9.8.2 @react-three/drei@10.7.9
npx esbuild example.jsx --bundle --jsx=automatic --define:process.env.NODE_ENV='"production"' --outfile=app.js
```

`example.jsx` shows a floating shape over a reflective floor. The page needs `<div id="root" style="height:100vh"></div>` before `app.js`.

## Watch for

- fiber 9 and drei 10 need React 19. With React 18, use fiber 8 and drei 9.
- **Some helpers download files from other sites:** `<Environment preset>`, `<Cloud>` and default `<Text>` fonts. Give them local files, or use `Lightformer` lights as the example does.
- The canvas fills its parent, so a parent without a height shows nothing.
- `MeshReflectorMaterial` and `MeshTransmissionMaterial` draw the scene again. Use one or two, at low `resolution`.
- Change moving things in `useFrame` through refs, not with React state.
- Wrap `useGLTF` models in `<Suspense>`. Without React, use `threejs`.

Tested: `example.jsx`.
