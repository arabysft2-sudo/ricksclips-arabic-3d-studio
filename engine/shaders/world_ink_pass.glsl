// engine/shaders/world_ink_pass.glsl
// Production RicksClips3000 World Ink Shader (MUST execute BEFORE Depth of Field)
// - Roberts Cross edge detection on linear depth + view-space normals
// - Grazing-angle attenuation (prevents noisy lines on floors/walls)
// - Far-plane horizon cutoff (no black horizon bar)
// - Layer mask exclusion so Layer-2 characters retain their own plum #201628 ink

precision highp float;

uniform sampler2D tDiffuse;
uniform sampler2D tDepth;
uniform sampler2D tNormal;
uniform sampler2D tCharMask;     // 1.0 where Layer-2 character pixels exist, 0.0 elsewhere
uniform vec2 uResolution;
uniform float uCameraNear;
uniform float uCameraFar;
uniform float uThicknessPx;      // 3.0 at 1080w, 4.0 at 1440w (2K)
uniform vec3 uInkColor;          // #0B0A0C -> vec3(0.043, 0.039, 0.047)
uniform float uDepthThreshold;   // default 0.015
uniform float uNormalThreshold;  // default 0.35

varying vec2 vUv;

float readLinearDepth(vec2 uv) {
  float z = texture2D(tDepth, uv).x;
  float ndc = z * 2.0 - 1.0;
  return (2.0 * uCameraNear * uCameraFar) / (uCameraFar + uCameraNear - ndc * (uCameraFar - uCameraNear));
}

void main() {
  vec4 baseColor = texture2D(tDiffuse, vUv);

  // Exclude Layer-2 characters from world ink completely
  float charMask = texture2D(tCharMask, vUv).r;
  if (charMask > 0.5) {
    gl_FragColor = baseColor;
    return;
  }

  vec2 texel = (uThicknessPx * 0.5) / uResolution;
  vec2 uvTL = vUv + vec2(-texel.x,  texel.y);
  vec2 uvTR = vUv + vec2( texel.x,  texel.y);
  vec2 uvBL = vUv + vec2(-texel.x, -texel.y);
  vec2 uvBR = vUv + vec2( texel.x, -texel.y);

  // Normalized linear depth [0..1]
  float dC  = readLinearDepth(vUv)  / uCameraFar;
  float dTL = readLinearDepth(uvTL) / uCameraFar;
  float dTR = readLinearDepth(uvTR) / uCameraFar;
  float dBL = readLinearDepth(uvBL) / uCameraFar;
  float dBR = readLinearDepth(uvBR) / uCameraFar;

  // Horizon / sky cutoff: never ink the far horizon
  float horizonFade = 1.0 - smoothstep(0.88, 0.98, dC);
  if (horizonFade <= 0.001) {
    gl_FragColor = baseColor;
    return;
  }

  // Roberts Cross on depth (relative to center depth so thickness stays distance-invariant)
  float dDiff1 = dTL - dBR;
  float dDiff2 = dTR - dBL;
  float depthEdge = sqrt(dDiff1 * dDiff1 + dDiff2 * dDiff2) / max(dC, 0.002);

  // View-space normals + grazing-angle damping (eliminates wall/floor join artifacts)
  vec3 nC  = normalize(texture2D(tNormal, vUv).xyz * 2.0 - 1.0);
  vec3 nTL = normalize(texture2D(tNormal, uvTL).xyz * 2.0 - 1.0);
  vec3 nTR = normalize(texture2D(tNormal, uvTR).xyz * 2.0 - 1.0);
  vec3 nBL = normalize(texture2D(tNormal, uvBL).xyz * 2.0 - 1.0);
  vec3 nBR = normalize(texture2D(tNormal, uvBR).xyz * 2.0 - 1.0);

  vec3 nDiff1 = nTL - nBR;
  vec3 nDiff2 = nTR - nBL;
  float normalEdge = sqrt(dot(nDiff1, nDiff1) + dot(nDiff2, nDiff2));

  // Suppress flat-floor grazing false edges
  float viewDot = abs(nC.z);
  float depthMask = smoothstep(uDepthThreshold, uDepthThreshold * 2.4, depthEdge * mix(0.45, 1.0, viewDot));
  float normalMask = smoothstep(uNormalThreshold, uNormalThreshold * 1.9, normalEdge);

  float edge = clamp(max(depthMask, normalMask * 0.85), 0.0, 1.0) * horizonFade;
  vec3 finalRgb = mix(baseColor.rgb, uInkColor, edge * 0.94);
  gl_FragColor = vec4(finalRgb, baseColor.a);
}
