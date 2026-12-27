#ifdef GL_ES
precision highp float;
#endif
uniform vec2 u_resolution;
uniform float u_time;
#include "lygia/generative/fbm.glsl"
#include "lygia/color/palette.glsl"
void main() {
  vec2 st = gl_FragCoord.xy / u_resolution.y;
  float n = fbm(vec3(st * 2.0, u_time * 0.1)) * 0.5 + 0.5;
  gl_FragColor = vec4(palette(n, vec3(0.5), vec3(0.5), vec3(1.0), vec3(0.0, 0.1, 0.2)), 1.0);
}
