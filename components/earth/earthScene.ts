/**
 * The home hero's Earth: real 3D geometry with Three.js (only this module
 * imports it, and only the home page loads this module, after first paint).
 *
 * - Sphere with NASA textures: night lights (VIIRS Day/Night Band), Blue
 *   Marble land under faint moonlight, and a cloud layer derived from a NASA
 *   VIIRS true-color mosaic. Sources: public/globe/SOURCE.md.
 * - Fresnel atmosphere shell: a thin, natural blue limb, brighter toward the
 *   sun, never a glow halo.
 * - A few hundred dim stars, no nebulae.
 *
 * The camera sits close above the planet so the horizon runs past both edges
 * of the frame. setProgress(p) (0..1, from scroll) moves it like a film
 * camera: a slow dolly and truck along the horizon, a slight roll, and the
 * sun drifting toward the limb.
 */
import * as THREE from "three";

export type EarthOptions = {
  mobile: boolean;
  textures: { night: string; day: string; clouds: string };
  maxDpr: number;
};

const EARTH_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vPosW;
void main() {
  vUv = uv;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vec4 w = modelMatrix * vec4(position, 1.0);
  vPosW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const EARTH_FRAG = /* glsl */ `
uniform sampler2D uNight;
uniform sampler2D uDay;
uniform sampler2D uClouds;
uniform vec3 uSun;
uniform float uCloudShift;
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vPosW;
void main() {
  vec3 n = normalize(vNormalW);
  vec3 v = normalize(cameraPosition - vPosW);
  float ndl = dot(n, uSun);

  vec3 day = texture2D(uDay, vUv).rgb;
  vec3 lights = texture2D(uNight, vUv).rgb;
  float cloud = texture2D(uClouds, vUv + vec2(uCloudShift, 0.0)).r;

  // Night side: NASA's night composite is itself a moonlit Earth (blue-grey land, dark ocean, ice)
  // with the city lights. Keep it as the base, warm and lift only the lights, and let clouds
  // catch the moonlight and veil the lights beneath them.
  float lightsLum = dot(lights, vec3(0.299, 0.587, 0.114));
  float city = smoothstep(0.12, 0.55, lightsLum - max(lights.b - lights.r, 0.0));
  vec3 night = lights * 1.15 + day * vec3(0.018, 0.026, 0.04);
  night += lights * city * vec3(1.25, 0.95, 0.6) * 0.9;
  night = mix(night, night * 0.35 + vec3(0.075, 0.09, 0.12), cloud * 0.6);

  // Day side, only near the terminator in this framing.
  vec3 lit = mix(day, vec3(1.0), cloud * 0.85) * clamp(ndl * 1.4, 0.0, 1.0);
  float dayMix = smoothstep(-0.08, 0.22, ndl);
  vec3 col = mix(night, lit, dayMix);

  // Atmospheric scattering on the disc edge.
  float fres = pow(1.0 - max(dot(n, v), 0.0), 4.0);
  float sunSide = smoothstep(-0.35, 0.5, ndl);
  col += vec3(0.16, 0.36, 0.8) * fres * (0.45 + 1.1 * sunSide);

  gl_FragColor = vec4(col, 1.0);
}`;

const ATMO_VERT = /* glsl */ `
varying vec3 vNormalW;
varying vec3 vPosW;
void main() {
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vec4 w = modelMatrix * vec4(position, 1.0);
  vPosW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

// Rendered on the back faces of a slightly larger sphere: light only at the limb.
const ATMO_FRAG = /* glsl */ `
uniform vec3 uSun;
uniform float uStrength;
uniform float uLimb;
varying vec3 vNormalW;
varying vec3 vPosW;
void main() {
  vec3 n = normalize(vNormalW);
  vec3 v = normalize(cameraPosition - vPosW);
  // Back faces: dot(n, v) runs from about -0.21 at the planet's limb to 0 at the shell's edge.
  float x = clamp(-dot(n, v) / uLimb, 0.0, 1.0);
  float rim = pow(x, 2.2) * (1.0 - smoothstep(0.92, 1.0, x) * 0.35);
  float sunSide = smoothstep(-0.55, 0.65, dot(n, uSun));
  float a = rim * (0.55 + 1.2 * sunSide) * uStrength;
  vec3 c = mix(vec3(0.20, 0.42, 0.95), vec3(0.55, 0.75, 1.0), sunSide);
  gl_FragColor = vec4(c * a, a);
}`;

type Shot = { pos: THREE.Vector3; look: THREE.Vector3; roll: number; fov: number };

export function createEarthScene(canvas: HTMLCanvasElement, opts: EarthOptions, onReady: () => void) {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !opts.mobile, alpha: false, powerPreference: "high-performance" });
  } catch {
    return null;
  }
  renderer.setClearColor(0x030405, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 200);

  const R = 10;
  const seg = opts.mobile ? 96 : 160;
  const loader = new THREE.TextureLoader();
  let pending = 3;
  const done = () => {
    if (--pending === 0) onReady();
  };
  const load = (url: string, srgb: boolean) =>
    loader.load(url, (t) => {
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      t.needsUpdate = true;
      done();
    });

  const sun = new THREE.Vector3();
  const earthMat = new THREE.ShaderMaterial({
    vertexShader: EARTH_VERT,
    fragmentShader: EARTH_FRAG,
    uniforms: {
      uNight: { value: load(opts.textures.night, true) },
      uDay: { value: load(opts.textures.day, true) },
      uClouds: { value: load(opts.textures.clouds, false) },
      uSun: { value: sun },
      uCloudShift: { value: 0 },
    },
  });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(R, seg, seg / 2), earthMat);
  // Face North America and the Atlantic toward the camera, with the US east coast near the horizon.
  earth.rotation.set(0, -0.35, 0);
  scene.add(earth);

  const atmoMat = new THREE.ShaderMaterial({
    vertexShader: ATMO_VERT,
    fragmentShader: ATMO_FRAG,
    uniforms: { uSun: { value: sun }, uStrength: { value: 1 }, uLimb: { value: Math.sqrt(1 - 1 / (1.022 * 1.022)) } },
    side: THREE.BackSide,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.022, seg, seg / 2), atmoMat);
  scene.add(atmo);

  // Restrained stars: small, dim, sparse, and only behind the planet's sky side.
  const starCount = opts.mobile ? 260 : 520;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const u = Math.random() * 2 - 1;
    const th = Math.random() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    const d = 120;
    starPos.set([d * s * Math.cos(th), d * Math.abs(u) * 0.9 + 4, -Math.abs(d * s * Math.sin(th))], i * 3);
    const b = 0.25 + Math.pow(Math.random(), 3) * 0.6;
    starCol.set([b, b, b * 1.04], i * 3);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute("color", new THREE.BufferAttribute(starCol, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: opts.mobile ? 1.6 : 1.4, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.75, depthWrite: false }));
  scene.add(stars);

  // Camera shots. Earth centre is the origin (radius 10); the camera sits about 0.4 R up, over the
  // eastern Pacific, looking up toward the horizon so the Americas' night side runs along it.
  // Shot B trucks the camera east along the horizon and dollies in: the surface slides beneath
  // and the curve flattens, the way an orbital camera move does. The planet itself never spins.
  const rotY = (v: THREE.Vector3, a: number) => v.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
  const A: Shot = opts.mobile
    ? { pos: new THREE.Vector3(0, 0, 15.5), look: new THREE.Vector3(-0.5, 11, 5.2), roll: 0.0, fov: 50 }
    : { pos: new THREE.Vector3(0, 0, 14), look: new THREE.Vector3(-1.07, 7.53, 7.51), roll: 0.0, fov: 34 };
  const B: Shot = {
    pos: rotY(A.pos, 0.34).multiplyScalar(opts.mobile ? 0.9 : 0.9),
    look: rotY(A.look, 0.34).add(new THREE.Vector3(0, -0.55, 0)),
    roll: opts.mobile ? 0.0 : -0.035,
    fov: A.fov - 1.5,
  };
  const shots = { a: A, b: B };
  const tmpPos = new THREE.Vector3();
  const tmpLook = new THREE.Vector3();
  const sunA = new THREE.Vector3(0.25, 0.7, -0.65).normalize();
  const sunB = new THREE.Vector3(0.12, 0.86, -0.5).normalize();

  const ease = (t: number) => t * t * (3 - 2 * t);
  let progress = 0;
  let drift = 0;

  type Dbg = { pos?: number[]; look?: number[]; rot?: number[]; fov?: number; sun?: number[] };
  function apply() {
    const dbg = process.env.NODE_ENV !== "production" ? (window as unknown as { __earthDbg?: Dbg }).__earthDbg : undefined;
    // Scene 01 -> 02 happens over the first 70% of the hero; after that the camera holds while the cut plays.
    const t = ease(Math.min(1, progress / 0.7));
    tmpPos.lerpVectors(shots.a.pos, shots.b.pos, t);
    tmpLook.lerpVectors(shots.a.look, shots.b.look, t);
    // Squarer landscape screens (e.g. 4:3) need the horizon lower so it clears the hero copy.
    if (!opts.mobile && camera.aspect >= 1 && camera.aspect < 1.6) tmpLook.y += (1.6 - camera.aspect) * 3;
    camera.position.copy(tmpPos);
    camera.up.set(Math.sin(shots.a.roll + (shots.b.roll - shots.a.roll) * t), Math.cos(shots.a.roll + (shots.b.roll - shots.a.roll) * t), 0);
    camera.lookAt(tmpLook);
    camera.fov = shots.a.fov + (shots.b.fov - shots.a.fov) * t;
    camera.updateProjectionMatrix();
    sun.lerpVectors(sunA, sunB, t).normalize();
    atmoMat.uniforms.uStrength.value = 0.85 + 0.3 * t;
    earth.rotation.y = -0.35 + drift;
    earthMat.uniforms.uCloudShift.value = drift * 0.3;
    // Dev-only framing override for tuning (window.__earthDbg); stripped from production builds.
    if (dbg) {
      if (dbg.rot) earth.rotation.set(dbg.rot[0], dbg.rot[1], dbg.rot[2]);
      if (dbg.pos) camera.position.set(dbg.pos[0], dbg.pos[1], dbg.pos[2]);
      if (dbg.fov) camera.fov = dbg.fov;
      if (dbg.sun) sun.set(dbg.sun[0], dbg.sun[1], dbg.sun[2]).normalize();
      if (dbg.look) camera.lookAt(dbg.look[0], dbg.look[1], dbg.look[2]);
      camera.updateProjectionMatrix();
    }
  }

  function resize(w: number, h: number) {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.maxDpr));
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }

  return {
    setProgress(p: number) {
      progress = Math.min(1, Math.max(0, p));
    },
    /** Very slow planetary drift (stopped by Pause motion and reduced motion). */
    addDrift(dt: number) {
      drift += dt;
    },
    render() {
      apply();
      renderer.render(scene, camera);
    },
    resize,
    dispose() {
      earth.geometry.dispose();
      atmo.geometry.dispose();
      starGeo.dispose();
      earthMat.dispose();
      atmoMat.dispose();
      Object.values(earthMat.uniforms).forEach((u) => (u.value as THREE.Texture)?.dispose?.());
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

export type EarthScene = NonNullable<ReturnType<typeof createEarthScene>>;
