"use client";

import { useEffect, useRef } from "react";
import { IRIS_FRAG, IRIS_VERT } from "./irisShader";
import { isMotionPaused, onMotionChange } from "@/lib/motion";

// Full-screen macro iris behind the /linc-os page.
//
// - WebGL2 fragment shader (components/iris/irisShader.ts), no libraries.
// - CSS radial-gradient iris underneath as the fallback: it shows until the
//   first WebGL frame lands, and stays if WebGL2 is missing or the context is
//   lost, so the page is never blank.
// - Optional photo/video base layer: drop public/images/portal-eye.jpg (or
//   portal-eye.mp4), e.g. a Higgsfield render, and the shader blends it under
//   the procedural fibers with the same parallax. Frame the pupil at about
//   68% across, 48% down. app/linc-os/page.tsx detects the file at build time.

export type IrisOverride = { kind: "image" | "video"; src: string } | null;

// Pupil position on screen (fractions of the viewport, from top-left).
export const PUPIL_X = 0.68;
export const PUPIL_Y = 0.48;

const BASE_PUPIL = 0.17;
const FLOOR = 0.6;

export default function IrisBackdrop({ override = null, fadeBelowHero = false }: { override?: IrisOverride; fadeBelowHero?: boolean }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const touch = window.matchMedia("(hover: none), (pointer: coarse)").matches;

    let gl: WebGL2RenderingContext | null = null;
    let prog: WebGLProgram | null = null;
    let U: Record<string, WebGLUniformLocation | null> = {};
    let tex: WebGLTexture | null = null;
    let texSize: [number, number] = [0, 0];
    let media: HTMLImageElement | HTMLVideoElement | null = null;
    let raf = 0;
    let running = false;
    let visible = !document.hidden;
    let onScreen = true;
    let dead = false;
    let covered = false; // fully shaded below the hero → stop rendering

    // render resolution
    let dprBase = Math.min(window.devicePixelRatio || 1, 1.5);
    let quality = 1;
    let slowFor = 0;

    // interaction state (q units: viewport heights from screen center, y up)
    const W = () => window.innerWidth;
    const H = () => window.innerHeight;
    const c0 = () => ({ x: (PUPIL_X - 0.5) * (W() / H()), y: 0.5 - PUPIL_Y });
    const toQ = (cx: number, cy: number) => ({ x: (cx / W() - 0.5) * (W() / H()), y: 0.5 - cy / H() });

    const start0 = c0();
    const target = { x: start0.x - 0.55, y: start0.y + 0.32 }; // light from upper left by default
    const mouse = { ...target };
    const light = { ...target };
    let hasPointer = false;
    let tilt: { x: number; y: number } | null = null;
    let dil = 0;
    let dilTarget = 0;
    let prevDist = -1;
    let scrollP = 0;
    let scrollTarget = 0;
    let rip = { x: 0, y: 0, born: -100 };
    const t0 = performance.now();
    let last = t0;

    const irisRadius = () => (0.62 * Math.max(W(), H())) / H();

    // ── WebGL setup ──────────────────────────────────────────────────
    function compile(type: number, src: string) {
      const s = gl!.createShader(type)!;
      gl!.shaderSource(s, src);
      gl!.compileShader(s);
      if (!gl!.getShaderParameter(s, gl!.COMPILE_STATUS)) {
        console.warn("[iris] shader:", gl!.getShaderInfoLog(s));
        return null;
      }
      return s;
    }

    function init(): boolean {
      try {
        gl = canvas!.getContext("webgl2", {
          antialias: false,
          alpha: false,
          depth: false,
          stencil: false,
          premultipliedAlpha: false,
          preserveDrawingBuffer: false,
          powerPreference: "high-performance",
        });
      } catch {
        gl = null;
      }
      if (!gl) return false;

      const vs = compile(gl.VERTEX_SHADER, IRIS_VERT);
      const fs = compile(gl.FRAGMENT_SHADER, IRIS_FRAG);
      if (!vs || !fs) return false;
      prog = gl.createProgram()!;
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.bindAttribLocation(prog, 0, "aPos");
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
      gl.useProgram(prog);

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

      U = {};
      for (const n of ["uRes", "uTime", "uC0", "uR", "uPar", "uLight", "uPupil", "uScale", "uBright", "uRip", "uTex", "uHasTex", "uTexSize"]) {
        U[n] = gl.getUniformLocation(prog, n);
      }

      tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
      gl.uniform1i(U.uTex, 0);
      if (media) uploadMedia();

      // A good desktop GPU gets up to 2x; integrated / software GPUs stay at 1.5x.
      let strong = !touch;
      try {
        const info = gl.getExtension("WEBGL_debug_renderer_info");
        const name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
        if (/swiftshader|llvmpipe|software|intel\(r\) (hd|uhd)|mali|adreno|powervr/i.test(name)) strong = false;
      } catch {}
      dprBase = Math.min(window.devicePixelRatio || 1, strong ? 2 : 1.5);
      return true;
    }

    function uploadMedia() {
      if (!gl || !tex || !media) return;
      const ready = media instanceof HTMLVideoElement ? media.readyState >= 2 : media.complete && media.naturalWidth > 0;
      if (!ready) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, media);
      texSize = media instanceof HTMLVideoElement ? [media.videoWidth, media.videoHeight] : [media.naturalWidth, media.naturalHeight];
    }

    function resize() {
      const ratio = dprBase * quality;
      const w = Math.max(1, Math.round(W() * ratio));
      const h = Math.max(1, Math.round(H() * ratio));
      if (canvas!.width !== w || canvas!.height !== h) {
        canvas!.width = w;
        canvas!.height = h;
      }
      gl?.viewport(0, 0, w, h);
    }

    // ── per-frame state ──────────────────────────────────────────────
    function step(now: number, dt: number) {
      const t = (now - t0) / 1000;
      const C = c0();

      if (!reduce) {
        if (tilt) {
          target.x = C.x + tilt.x;
          target.y = C.y + tilt.y;
        } else if (touch || !hasPointer) {
          if (touch) {
            // slow figure-eight drift
            target.x = C.x + Math.sin(t * 0.21) * 0.42;
            target.y = C.y + Math.sin(t * 0.42) * 0.24;
          }
        }
      }

      const k = (rate: number) => 1 - Math.exp(-dt * rate);
      mouse.x += (target.x - mouse.x) * k(3);
      mouse.y += (target.y - mouse.y) * k(3);
      light.x += (target.x - light.x) * k(6);
      light.y += (target.y - light.y) * k(6);

      // pupil reacts to the cursor approaching / leaving
      const dist = Math.hypot(mouse.x - C.x, mouse.y - C.y);
      if (prevDist >= 0 && dt > 0) {
        const approach = (prevDist - dist) / dt; // > 0 moving toward the pupil
        dilTarget += Math.max(-0.08, Math.min(0.08, approach * 0.05));
      }
      prevDist = dist;
      const proximity = 0.05 * (1 - Math.min(dist / 1.1, 1));
      dilTarget += (proximity - dilTarget) * k(1.2);
      dil += (dilTarget - dil) * k(2.5);

      scrollP += (scrollTarget - scrollP) * k(4);

      const breath = reduce ? 0 : 0.04 * Math.sin((t * Math.PI * 2) / 8);
      const pupil = BASE_PUPIL * (1 + breath + Math.max(-0.06, Math.min(0.1, dil)));
      const par = reduce ? { x: 0, y: 0 } : { x: (mouse.x - C.x) * 0.045, y: (mouse.y - C.y) * 0.045 };

      return { t: reduce ? 24 : t, C, pupil, par };
    }

    function draw(now: number, dt: number) {
      if (!gl || !prog) return;
      const s = step(now, dt);
      if (media instanceof HTMLVideoElement) uploadMedia();
      gl.uniform2f(U.uRes, canvas!.width, canvas!.height);
      gl.uniform1f(U.uTime, s.t);
      gl.uniform2f(U.uC0, s.C.x, s.C.y);
      gl.uniform1f(U.uR, irisRadius());
      gl.uniform2f(U.uPar, s.par.x, s.par.y);
      gl.uniform2f(U.uLight, reduce ? s.C.x - 0.55 : light.x, reduce ? s.C.y + 0.32 : light.y);
      gl.uniform1f(U.uPupil, s.pupil);
      gl.uniform1f(U.uScale, 1 + 0.25 * scrollP);
      gl.uniform1f(U.uBright, 1 + 0.14 * scrollP);
      const age = (now - rip.born) / 1000;
      gl.uniform3f(U.uRip, rip.x, rip.y, reduce ? 99 : age);
      gl.uniform1f(U.uHasTex, texSize[0] > 0 ? 1 : 0);
      gl.uniform2f(U.uTexSize, texSize[0], texSize[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (root!.dataset.gl !== "on") root!.dataset.gl = "on";
    }

    function frame(now: number) {
      raf = 0;
      if (!running) return;
      const dt = Math.min((now - last) / 1000, 0.1);
      const gap = now - last;
      last = now;

      // adaptive resolution: >24ms frames for 2s → drop 25%, floor 0.6x
      if (gap < 250) {
        slowFor = gap > 24 ? slowFor + gap : 0;
        if (slowFor > 2000 && quality > FLOOR) {
          quality = Math.max(FLOOR, quality * 0.75);
          slowFor = 0;
          resize();
        }
      }
      draw(now, dt);
      raf = requestAnimationFrame(frame);
    }

    function play() {
      if (dead || reduce || isMotionPaused() || !gl || running || !visible || !onScreen || covered) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
    function pause() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }
    function drawStill() {
      resize();
      draw(performance.now(), 1 / 60);
    }

    // ── events ───────────────────────────────────────────────────────
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || reduce) return;
      hasPointer = true;
      const q = toQ(e.clientX, e.clientY);
      target.x = q.x;
      target.y = q.y;
    };
    const onPointerDown = (e: PointerEvent) => {
      if (reduce) return;
      const q = toQ(e.clientX, e.clientY);
      rip = { x: q.x, y: q.y, born: performance.now() };
    };
    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - H());
      scrollTarget = Math.min(1, Math.max(0, window.scrollY / max));
      if (fadeBelowHero && shadeRef.current) {
        // matte black below the hero: the iris fades out over the first screen
        const shade = Math.min(1, Math.max(0, (window.scrollY - H() * 0.25) / (H() * 0.8)));
        shadeRef.current.style.opacity = String(shade);
        const nowCovered = shade >= 0.999;
        if (nowCovered !== covered) {
          covered = nowCovered;
          if (covered) pause();
          else play();
        }
      }
    };
    const onResize = () => {
      resize();
      onScroll();
      if (reduce || isMotionPaused()) drawStill();
    };
    const onVisibility = () => {
      visible = !document.hidden;
      if (visible) play();
      else pause();
    };
    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.beta == null || e.gamma == null) return;
      const gx = Math.max(-1, Math.min(1, e.gamma / 30));
      const gy = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
      tilt = { x: gx * 0.45, y: -gy * 0.3 };
    };
    let orientAsked = false;
    const askOrientation = () => {
      if (orientAsked) return;
      orientAsked = true;
      const DOE = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
      if (DOE && typeof DOE.requestPermission === "function") {
        DOE.requestPermission()
          .then((state) => {
            if (state === "granted") window.addEventListener("deviceorientation", onOrient);
          })
          .catch(() => {});
      }
    };
    const onLost = (e: Event) => {
      e.preventDefault();
      pause();
      gl = null;
      prog = null;
      delete root.dataset.gl;
    };
    const onRestored = () => {
      if (init()) {
        resize();
        if (reduce || isMotionPaused()) drawStill();
        else play();
      }
    };

    // ── optional photo / video base layer ────────────────────────────
    if (override) {
      if (override.kind === "image") {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => uploadMedia();
        img.src = override.src;
        media = img;
      } else {
        const v = document.createElement("video");
        v.muted = true;
        v.loop = true;
        v.playsInline = true;
        v.autoplay = !reduce;
        v.preload = "auto";
        v.src = override.src;
        v.addEventListener("loadeddata", () => uploadMedia());
        if (!reduce) v.play().catch(() => {});
        media = v;
      }
    }

    // Compile after first paint / idle so it doesn't block the page loading.
    const boot = () => {
      if (dead) return;
      if (!init()) return; // CSS fallback stays visible
      onScroll();
      resize();
      if (reduce || isMotionPaused()) drawStill();
      else play();
    };
    const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const bootHandle = ric ? ric(boot, { timeout: 600 }) : window.setTimeout(boot, 120);

    // "Pause motion" freezes the iris on its current frame (and any video base layer).
    const offMotion = onMotionChange((paused) => {
      if (media instanceof HTMLVideoElement) {
        if (paused) media.pause();
        else if (!reduce) media.play().catch(() => {});
      }
      if (paused) pause();
      else play();
    });
    if (isMotionPaused() && media instanceof HTMLVideoElement) media.pause();

    const io = new IntersectionObserver((entries) => {
      onScreen = entries.some((en) => en.isIntersecting);
      if (onScreen) play();
      else pause();
    });
    io.observe(canvas);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    if (touch && !reduce) {
      window.addEventListener("deviceorientation", onOrient);
      window.addEventListener("touchend", askOrientation, { once: true, passive: true });
    }

    return () => {
      offMotion();
      dead = true;
      pause();
      const cic = (window as unknown as { cancelIdleCallback?: (h: number) => void }).cancelIdleCallback;
      if (ric && cic) cic(bootHandle);
      else window.clearTimeout(bootHandle);
      io.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("deviceorientation", onOrient);
      window.removeEventListener("touchend", askOrientation);
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      if (media instanceof HTMLVideoElement) {
        media.pause();
        media.removeAttribute("src");
        media.load();
      }
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [override, fadeBelowHero]);

  return (
    <div ref={rootRef} aria-hidden className="iris-root pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-ink">
      <div className="iris-fallback" />
      <canvas ref={canvasRef} className="iris-canvas absolute inset-0 h-full w-full" />
      {/* readability: dark on the left where the copy sits, clear by 60% */}
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(5,5,5,0.86)_0%,rgba(5,5,5,0.76)_36%,rgba(5,5,5,0)_64%)]" />
      <div className="absolute inset-0 bg-ink/60 md:hidden" />
      {fadeBelowHero && <div ref={shadeRef} className="absolute inset-0 bg-[#070708]" style={{ opacity: 0 }} />}
    </div>
  );
}
