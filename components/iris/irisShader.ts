// Procedural macro iris: WebGL2 fragment shader for the /linc-os backdrop.
// Coordinates: q = screen position in viewport-height units, origin at the
// screen center, y up. The pupil sits at uC0 (about 68% x, 48% y).

export const IRIS_VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

export const IRIS_FRAG = `#version 300 es
precision highp float;
out vec4 outColor;

uniform vec2  uRes;     // render size in pixels
uniform float uTime;    // seconds
uniform vec2  uC0;      // pupil center (q units)
uniform float uR;       // iris (limbus) radius (q units)
uniform vec2  uPar;     // parallax shift of the inner iris (q units)
uniform vec2  uLight;   // light position (q units)
uniform float uPupil;   // pupil radius as a fraction of the iris radius
uniform float uScale;   // scroll push-in (1.0 .. 1.25)
uniform float uBright;  // scroll brightening
uniform vec3  uRip;     // click ripple: x, y (q units), age in seconds
uniform sampler2D uTex; // optional photo / video base layer
uniform float uHasTex;
uniform vec2  uTexSize;

const float TAU = 6.28318530718;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// Value noise, periodic in x with period P (so the angle wraps without a seam).
float noiseP(vec2 x, float P) {
  vec2 i = floor(x), f = fract(x);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float i0 = mod(i.x, P), i1 = mod(i.x + 1.0, P);
  float a = hash12(vec2(i0, i.y)), b = hash12(vec2(i1, i.y));
  float c = hash12(vec2(i0, i.y + 1.0)), d = hash12(vec2(i1, i.y + 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbmP(vec2 x, float P) {
  float v = 0.0, amp = 0.5;
  for (int k = 0; k < 4; k++) { v += amp * noiseP(x, P); x *= 2.0; P *= 2.0; amp *= 0.5; }
  return v;
}

struct Polar { float r; float a; float s; float px; };

// r: radius / iris radius. a: angle 0..1 (with drift). s: 0 at the pupil edge,
// 1 at the limbus, so the tissue compresses as the pupil dilates.
Polar polar(vec2 p, float drift) {
  Polar o;
  float len = length(p);
  o.r = len / uR;
  o.a = fract(atan(p.y, p.x) / TAU + 0.5 + drift);
  o.s = (o.r - uPupil) / (1.0 - uPupil);
  o.px = TAU * len * uRes.y; // circumference in render pixels
  return o;
}

// Fiber / crypt height field. w = low-frequency warp, shared by neighbours.
float heightAt(Polar P, float w, float t) {
  float s = P.s;
  float a = P.a + w * 0.018 + 0.0025 * sin(t * 0.37 + s * 7.0);
  // detail fades out where the cells would be smaller than a pixel
  float k2 = smoothstep(1.3, 3.2, P.px / 620.0);
  float k3 = smoothstep(1.3, 3.2, P.px / 1400.0);

  float f1 = noiseP(vec2(a * 260.0, s * 3.0 + w), 260.0);
  float f2 = noiseP(vec2(a * 620.0 + 7.0, s * 5.0 - w), 620.0);
  float f3 = noiseP(vec2(a * 1400.0 + 3.0, s * 9.0), 1400.0);
  float fib = (f1 * 0.5 + f2 * 0.32 * k2 + f3 * 0.18 * k3) / (0.5 + 0.32 * k2 + 0.18 * k3);
  fib = pow(fib, 1.6);

  // clumps of fibers bundling together
  float clump = noiseP(vec2(a * 48.0, s * 2.5 + w * 0.5), 48.0);
  fib *= mix(0.55, 1.35, clump);

  // collarette: a raised, zig-zagging ridge around s ~ 0.3
  float cs = 0.3 + 0.03 * sin(a * TAU * 18.0 + w * 4.0) + 0.03 * (noiseP(vec2(a * 30.0, 1.0), 30.0) - 0.5);
  float collar = exp(-pow((s - cs) / 0.045, 2.0));

  // crypts: deep holes either side of the collarette, with bumpy rims
  float cr = noiseP(vec2(a * 130.0, s * 26.0 + w * 2.0), 130.0) * 0.75 + noiseP(vec2(a * 300.0, s * 40.0), 300.0) * 0.25;
  float band = smoothstep(0.1, 0.2, s) * smoothstep(0.46, 0.3, s);
  float crypt = smoothstep(0.66, 0.86, cr) * band;
  float rim = smoothstep(0.56, 0.66, cr) * (1.0 - smoothstep(0.66, 0.74, cr)) * band;

  // radial clefts and circular contraction furrows in the outer iris
  float cleft = smoothstep(0.78, 0.95, noiseP(vec2(a * 90.0, s * 0.6), 90.0)) * smoothstep(0.35, 0.6, s);
  float furrow = smoothstep(0.82, 1.0, sin(s * 48.0 + w * 18.0) * 0.5 + 0.5) * smoothstep(0.55, 0.8, s) * smoothstep(1.0, 0.9, s);

  return fib * 0.75 + collar * 0.55 - crypt * 0.45 + rim * 0.2 - cleft * 0.3 - furrow * 0.22;
}

float lemniscate(vec2 q, float A) {
  float x2 = q.x * q.x, y2 = q.y * q.y, rr = x2 + y2;
  float f = rr * rr - A * A * (x2 - y2);
  vec2 g = vec2(4.0 * q.x * rr - 2.0 * A * A * q.x, 4.0 * q.y * rr + 2.0 * A * A * q.y);
  return abs(f) / (length(g) + 1e-5);
}

void main() {
  float t = uTime;
  vec2 q = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;

  // click ripple through the fibers
  if (uRip.z < 4.0) {
    vec2 d = q - uRip.xy;
    float dist = length(d);
    float front = uRip.z * 0.55;
    float wave = sin(dist * 70.0 - uRip.z * 16.0) * exp(-uRip.z * 1.3) * exp(-pow((dist - front) / 0.14, 2.0));
    q += (d / (dist + 1e-4)) * wave * 0.006;
  }

  // camera push-in around the pupil, then parallax: the inner iris shifts more
  vec2 p = (q - uC0) / uScale;
  float r0 = length(p) / uR;
  p -= uPar * mix(1.0, 0.28, smoothstep(0.1, 1.0, r0));

  float drift = t * 0.01 / TAU; // ~0.01 rad/s
  Polar P = polar(p, drift);
  float r = P.r, s = P.s, a = P.a;

  float w = fbmP(vec2(a * 6.0, s * 2.0 - t * 0.012), 6.0) - 0.5;

  // height field + normal by finite differences (one render pixel apart)
  float e = 1.0 / uRes.y;
  float h  = heightAt(P, w, t);
  float hx = heightAt(polar(p + vec2(e, 0.0), drift), w, t);
  float hy = heightAt(polar(p + vec2(0.0, e), drift), w, t);
  float bump = mix(0.012, 0.02, smoothstep(0.0, 0.5, s)); // inner ring reads "closer"
  vec3 N = normalize(vec3(-(hx - h) / e * bump, -(hy - h) / e * bump, 1.0));

  // ── base color by zone ────────────────────────────────────────────
  vec3 tealD = vec3(0.106, 0.498, 0.620); // #1B7F9E
  vec3 tealL = vec3(0.208, 0.718, 1.000); // #35B7FF
  vec3 blue  = vec3(0.13, 0.36, 0.95);
  vec3 peri  = vec3(0.52, 0.58, 1.00);
  vec3 wblue = vec3(0.82, 0.92, 1.00);
  vec3 ambD  = vec3(0.478, 0.294, 0.165); // #7A4B2A
  vec3 ambL  = vec3(0.773, 0.545, 0.357); // #C58B5B
  vec3 limb  = vec3(0.03, 0.15, 0.17);

  float hn = clamp(h, 0.0, 1.0);
  float tone = noiseP(vec2(a * 14.0, s * 3.0 + w), 14.0);

  vec3 inner = mix(tealD, tealL, smoothstep(0.15, 0.85, hn));
  vec3 mid = mix(blue, peri, smoothstep(0.3, 0.8, hn * 0.7 + tone * 0.5));
  mid = mix(mid, wblue, smoothstep(0.72, 0.98, hn) * 0.75);
  vec3 outer = mix(ambD, ambL, smoothstep(0.2, 0.9, hn));
  // amber flecks reaching into the blue
  float fleck = smoothstep(0.66, 0.8, noiseP(vec2(a * 34.0, s * 5.0 + w * 3.0), 34.0));

  vec3 col = inner;
  col = mix(col, mid, smoothstep(0.3, 0.46, s + w * 0.08));
  col = mix(col, outer * 1.25, smoothstep(0.5, 0.72, s + w * 0.14 + (tone - 0.5) * 0.1));
  col = mix(col, ambD * (0.6 + hn), fleck * smoothstep(0.4, 0.6, s) * 0.55);
  col = mix(col, limb * (0.6 + 0.8 * hn), smoothstep(0.9, 1.0, s));
  col *= 0.42 + 0.9 * hn;                          // fiber contrast
  float glow = exp(-pow((s - 0.3) / 0.12, 2.0));
  col += tealL * glow * 0.18 * (0.5 + hn);
  col *= 1.0 - 0.5 * smoothstep(0.55, 0.85, h * -1.0 + 0.4); // crypt shadows

  // optional photo / video base layer, cover-fit, sharing the parallax
  if (uHasTex > 0.5) {
    vec2 uv = gl_FragCoord.xy / uRes;
    vec2 qq = (q - uC0) / uScale - uPar * 0.6 + uC0;
    uv = vec2(qq.x * uRes.y / uRes.x + 0.5, qq.y + 0.5);
    float sa = uRes.x / uRes.y, ta = uTexSize.x / max(uTexSize.y, 1.0);
    vec2 cover = sa > ta ? vec2(1.0, ta / sa) : vec2(sa / ta, 1.0);
    uv = (uv - 0.5) * cover + 0.5;
    vec3 tex = texture(uTex, vec2(uv.x, 1.0 - uv.y)).rgb;
    col = mix(col, tex * (0.75 + 0.5 * hn), 0.62);
  }

  // ── lighting: bump-lit from a soft light that follows the cursor ───
  vec2 Lp = (uLight - uC0) / uScale;
  vec3 L = normalize(vec3(Lp - p, 0.75));
  float diff = max(dot(N, L), 0.0);
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float nh = max(dot(N, H), 0.0);
  float near = exp(-dot(Lp - p, Lp - p) * 0.9);
  col *= 0.38 + 0.95 * diff + 0.25 * near;
  col += vec3(0.75, 0.88, 1.0) * pow(nh, 70.0) * 0.28 * (0.4 + near);  // specular
  col += vec3(0.5, 0.7, 0.85) * pow(nh, 9.0) * 0.05;                   // wet sheen

  // chromatic depth: a slight colour split on the closer inner ring
  float cd = smoothstep(0.55, 0.0, s) * step(0.0, s);
  col *= vec3(1.0 + 0.07 * N.x * cd * 8.0, 1.0, 1.0 - 0.07 * N.x * cd * 8.0);

  // twinkling glints in the inner ring
  vec2 gc = vec2(a * 180.0, s * 36.0);
  vec2 gi = floor(gc);
  float gh = hash12(gi + 17.0);
  if (gh > 0.972 && s > 0.03 && s < 0.45) {
    vec2 gf = fract(gc) - 0.5;
    gf.x *= P.px / 180.0 / (uRes.y * uR * (1.0 - uPupil) / 36.0); // keep the dot round
    float tw = 0.5 + 0.5 * sin(t * (1.2 + gh * 3.0) + gh * 60.0);
    col += vec3(0.75, 0.95, 1.0) * exp(-dot(gf, gf) * 60.0) * tw * tw * 0.9;
  }

  // Linc signature: a faint ring of infinity loops in the collarette
  float ringS = 0.33;
  float ls = s - ringS;
  if (abs(ls) < 0.06) {
    float n = 14.0;
    float arc = TAU * (uPupil + ringS * (1.0 - uPupil)) / n; // r-units per glyph
    vec2 lq = vec2((fract(a * n) - 0.5) * arc, ls * (1.0 - uPupil));
    float d = lemniscate(lq, arc * 0.32);
    float line = smoothstep(0.0035, 0.0, d);
    col += vec3(0.55, 0.9, 1.0) * line * (0.07 + 0.03 * sin(t * 0.6));
  }

  // slow light sweep every ~12s
  vec2 sd = normalize(vec2(1.0, -0.35));
  float sp = mod(t, 12.0) / 12.0 * 4.0 - 2.0;
  float sweep = exp(-pow((dot(q, sd) - sp) / 0.22, 2.0));
  col += col * sweep * 0.45 + vec3(0.04, 0.06, 0.08) * sweep;

  // pupil: dark halo, thin dark edge, pure black center
  float pr = uPupil;
  col *= mix(0.2, 1.0, smoothstep(pr, pr + 0.07, r));
  col = mix(col, vec3(0.03, 0.02, 0.02), exp(-pow((r - pr - 0.008) / 0.006, 2.0)) * 0.85);
  float pupil = smoothstep(pr + 0.0035, pr - 0.0035, r);
  col = mix(col, vec3(0.0), pupil);

  // corneal glint toward the light, close to the pupil
  vec2 gp = mix(vec2(0.0), Lp, 0.22) + vec2(-0.02, 0.03) * uR;
  vec2 gd = (p - gp) / uR;
  col += vec3(0.9, 0.96, 1.0) * exp(-dot(gd, gd) * 2600.0) * 0.55;
  col += vec3(0.6, 0.8, 1.0) * exp(-dot(gd, gd) * 180.0) * 0.05;

  // limbus and beyond: dark teal fading to near black
  col *= mix(1.0, 0.18, smoothstep(0.92, 1.06, r));
  col = mix(col, vec3(0.008, 0.03, 0.035), smoothstep(1.02, 1.2, r));

  // screen vignette, scroll brightening, grain
  float vig = smoothstep(1.35, 0.35, length(q * vec2(0.75, 1.0)));
  col *= mix(0.45, 1.0, vig);
  col *= uBright;
  col = col / (1.0 + col * 0.35);                 // soft highlight roll-off
  col = pow(max(col, 0.0), vec3(0.92));
  float grain = hash12(gl_FragCoord.xy + fract(t * 7.13) * 431.0) - 0.5;
  col += grain * 0.045;

  outColor = vec4(max(col, 0.0), 1.0);
}
`;
