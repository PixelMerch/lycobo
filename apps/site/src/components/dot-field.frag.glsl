#version 300 es
// Dot rendering adapted from React Bits Dot Field, copyright (c) 2026 David Haz.
// MIT + Commons Clause v1.0: /home/dot-field-notice.txt
precision highp float;
in vec2 vLocal;
flat in vec3 vColor;
flat in float vAlpha;
out vec4 fragColor;

void main() {
  float distance = length(vLocal);
  float edge = max(fwidth(distance), 0.0001);
  float cover = 1.0 - smoothstep(-0.5 * edge, 0.5 * edge, distance - 1.18);
  float alpha = cover * vAlpha;
  fragColor = vec4(vColor * alpha, alpha);
}
