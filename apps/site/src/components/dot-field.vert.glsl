#version 300 es
// Lens adapted from React Bits Dot Field, copyright (c) 2026 David Haz.
// MIT + Commons Clause v1.0: /home/dot-field-notice.txt
precision highp float;
uniform vec2 uSize;
uniform int uColumns;
uniform float uSpacing;
uniform vec3 uLens;
out vec2 vLocal;
flat out vec3 vColor;
flat out float vAlpha;

void main() {
  vec2 cell = vec2(float(gl_InstanceID % uColumns), float(gl_InstanceID / uColumns));
  vec2 point = (cell + 0.5) * uSpacing;
  vec2 relative = point - uLens.xy;
  float radius = clamp(uSize.x * 0.18, 125.0, 210.0);
  float distance = length(relative) / radius;
  float y = clamp(1.0 - distance * distance, 0.0, 1.0);
  float weight = y * y * y * uLens.z;
  float grow = 1.0 + 0.72 * weight;
  float spread = grow - 4.32 * distance * distance * y * y * uLens.z;
  float angle = 0.44 * weight;
  vec2 turn = vec2(cos(angle), sin(angle));
  vec2 center = uLens.xy + vec2(turn.x * relative.x - turn.y * relative.y,
    turn.y * relative.x + turn.x * relative.y) * grow;
  float scale = max(0.82, sqrt(max(grow * spread, 0.02)));

  vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  vLocal = corner * 2.4;
  float gradient = clamp(dot(point / uSize, vec2(0.68, 0.32)), 0.0, 1.0);
  vColor = mix(vec3(0.10, 0.16, 0.12), vec3(0.27, 0.18, 0.31), gradient);
  vAlpha = 0.16 + 0.07 * gradient;
  vec2 position = (center + vLocal * mix(1.0, scale, 0.65)) / uSize;
  gl_Position = vec4(position.x * 2.0 - 1.0, 1.0 - position.y * 2.0, 0.0, 1.0);
}
