#!/usr/bin/env node
// Inline every #include "lygia/..." so the shader is one self-contained string.
// Usage: node resolve.mjs shader.frag <folder that contains lygia/> > out.frag
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
const [, , file, root] = process.argv;
if (!file || !root) { console.error("usage: node resolve.mjs <shader> <folder that contains lygia/>"); process.exit(2); }
const seen = new Set();
function inline(path) {
  return readFileSync(path, "utf8").replace(/^[ \t]*#include\s+"([^"]+)".*$/gm, (_, inc) => {
    const p = inc.startsWith("lygia/") ? resolve(root, inc) : resolve(dirname(path), inc);
    if (seen.has(p)) return "";
    seen.add(p); return inline(p);
  });
}
process.stdout.write(inline(resolve(file)));
