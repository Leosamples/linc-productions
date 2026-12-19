"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { isMotionPaused, onMotionChange } from "@/lib/motion";
import { RESTING_POSE, setEarthPose } from "@/lib/earth-pose";

/**
 * Home hero: scroll into the portal (ported from the approved
 * portal-hero-preview.html, 2026-12-19; its fragment shader is unchanged below).
 *
 * The section is 420vh tall with a sticky full-screen stage. Scroll progress
 * through it drives the shader's S uniform:
 *   0-.12 quiet space; .12-.56 a patch of space bends (gravitational-lens style)
 *   and grows to fill the screen; ~.54 a soft light swell marks the crossing;
 *   .50-.58 into the other sky; .62-.90 the Linc mark arrives; .93-1 chrome sheen.
 * Then the portal crossfades to the page's one rotating NASA Earth
 * (components/EarthCanvas, fixed behind the page, at its resting pose) and the
 * hero copy (children) comes in over it. The rest of the page follows unchanged.
 *
 * Desktop: the cursor bends the patch slightly (smoothed). Touch: no cursor, so
 * the mouse uniform stays centred. DPR is capped at 1.5 (1.0 on touch screens).
 * Rendering stops off screen, in hidden tabs and once the portal has faded out.
 *
 * Reduced motion, no WebGL, or a lost context: a plain starfield still, then a
 * scroll-driven crossfade to the Earth (shorter section). The starfield still is
 * also what shows until the shader's first frame is ready.
 */

// The Linc chrome mark already in the repo (the preview's linc-mark.png).
const LOGO_MARK = "/images/hero-mark.png";
const HDR_SCRIPT = `try{var h=document.querySelector("header");if(h)document.documentElement.style.setProperty("--hdr",h.offsetHeight+"px")}catch(e){}`;

const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

// Fragment shader: ported from portal-hero-preview.html unchanged.
const FS = `precision highp float;
uniform vec2 res,mouse;uniform vec3 rip;uniform float T,S,imgAsp,logoAsp;uniform sampler2D img,logo;
#define PI 3.14159265
const vec2 P=vec2(.5,.505);const vec2 AX=vec2(.125,.37);
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec2 cover(vec2 u){float sa=res.x/res.y;vec2 s=sa>imgAsp?vec2(1.,imgAsp/sa):vec2(sa/imgAsp,1.);return .5+(u-.5)*s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 stars(vec2 uv,float sc,float seed){
 vec2 g=uv*sc;vec2 id=floor(g);vec2 f=fract(g)-.5;float r=h(id+seed);
 vec2 o=vec2(h(id*1.7+seed)-.5,h(id*2.3+seed)-.5)*.7;float d=length(f-o);
 float tw=.6+.4*sin(T*(1.+r*3.)+r*40.);
 return mix(vec3(.7,.8,1.),vec3(1.,.85,.65),h(id+9.1))*smoothstep(.07+.05*r,0.,d)*step(.88,r)*tw;}
// space you can barely see bending: the portal is felt, not drawn
vec3 sky(vec2 p,float seed,vec3 tint){
 vec3 c=vec3(.004,.007,.016);
 c+=tint*pow(n(p*1.3+seed),3.)*.10;
 c+=tint*pow(n(p*3.1+seed*2.),4.)*.05;
 c+=stars(p+.5,9.,1.+seed)+stars(p*1.02+.5,19.,5.+seed)*.8+stars(p*1.05+.5,41.,9.+seed)*.6;
 return c;}
void main(){
 vec2 su=gl_FragCoord.xy/res;float asp=res.x/res.y;
 vec2 m=(mouse-.5)*.04;
 float push=1.+.12*smoothstep(0.,.6,S);
 vec2 p=(su-.5)*vec2(asp,1.)/push;
 vec2 d=p-m;float r=length(d);
 float R=mix(.05,1.9,pow(smoothstep(.12,.56,S),1.6));
 float k=R*R/(r*r+R*R);
 vec2 bent=p+d*k*.9;
 float inside=smoothstep(R*1.02,R*.78,r+(n(normalize(d+1e-5)*3.+T*.2)-.5)*R*.12);
 vec3 A=sky(bent,0.,vec3(.35,.5,.9));
 vec2 q=m+d*(.55+.45*min(r/R,1.));
 vec3 B=sky(q*.8+vec2(3.1,1.7),13.,vec3(.55,.45,.8));
 float through=smoothstep(.50,.58,S);
 vec3 col=mix(A,B,max(inside,through));
 float edge=exp(-pow((r-R)/(.02+R*.04),2.))*(1.-through)*smoothstep(.05,.2,S);
 col+=vec3(.5,.7,1.)*edge*.06*n(normalize(d+1e-5)*6.+T*.3);
 float cross=exp(-pow((S-.54)/.035,2.));
 col+=vec3(.55,.7,1.)*cross*.28*(1.-r*.4);
 float logoP=smoothstep(.62,.9,S);float settle=smoothstep(.93,1.,S);
 float sc=mix(.55,1.,smoothstep(0.,1.,logoP));float lh=.21*sc;
 vec2 lu=(p-m*.5)/vec2(lh*logoAsp,lh)+.5;
 vec4 lg=texture2D(logo,lu);float lin=step(0.,lu.x)*step(lu.x,1.)*step(0.,lu.y)*step(lu.y,1.);lg.a*=lin*logoP;
 float sheen=exp(-pow((lu.x+lu.y*.35-fract(T*.22)*2.4+.5)/.07,2.))*.45*settle;
 col=mix(col,lg.rgb+sheen,lg.a);
 col+=vec3(.25,.5,.9)*exp(-pow(length(p/vec2(.34,.2)),2.)*1.6)*logoP*.12;
 col=col/(1.+col*.4)*1.3;
 col*=1.-.5*smoothstep(.4,1.1,length((su-.5)*vec2(asp,1.)));
 col+=(h(gl_FragCoord.xy+T*60.)-.5)*.04;
 gl_FragColor=vec4(clamp(col,0.,1.),1.);}`;

const UNIFORMS = ["res", "mouse", "rip", "T", "S", "imgAsp", "logoAsp", "img", "logo"] as const;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const sm = (a: number, b: number, x: number) => {
  x = clamp01((x - a) / (b - a));
  return x * x * (3 - 2 * x);
};

// Where each part happens, as a fraction of the hero's scroll.
const SHADER_END = 0.86; // the shader's S runs 0 -> 1 over [0, SHADER_END]
const FADE = [0.86, 0.95] as const; // portal -> Earth crossfade
const COPY = [0.9, 0.99] as const; // the hero copy comes in over the Earth
// Still mode (reduced motion, no WebGL): starfield -> Earth over a shorter section.
const STILL_FADE = [0.1, 0.55] as const;
const STILL_COPY = [0.4, 0.8] as const;

/** A plain starfield still: deterministic dots on near-black, drawn once per size. */
function drawStarfield(cv: HTMLCanvasElement) {
  const d = Math.min(window.devicePixelRatio || 1, 2);
  const w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !h) return;
  cv.width = Math.round(w * d);
  cv.height = Math.round(h * d);
  const x = cv.getContext("2d");
  if (!x) return;
  x.setTransform(d, 0, 0, d, 0, 0);
  x.fillStyle = "#02040a";
  x.fillRect(0, 0, w, h);
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const count = Math.round((w * h) / 2600);
  for (let i = 0; i < count; i++) {
    const px = rnd() * w, py = rnd() * h, b = rnd(), tint = rnd();
    x.globalAlpha = 0.25 + 0.7 * b * b;
    x.fillStyle = tint > 0.85 ? "#ffe2c4" : tint < 0.3 ? "#c4d4ff" : "#e8eeff";
    const z = b > 0.96 ? 1.8 : b > 0.75 ? 1.2 : 0.8;
    x.fillRect(px, py, z, z);
  }
  x.globalAlpha = 1;
  // The same soft edge darkening as the shader's frame.
  const g = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.55);
  g.addColorStop(0, "rgba(2,4,10,0)");
  g.addColorStop(1, "rgba(2,4,10,0.55)");
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
}

export default function PortalHero({ children }: { children: ReactNode }) {
  const sectionRef = useRef<HTMLElement>(null);
  const stillRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const cueRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current!;
    const still = stillRef.current!;
    const copy = copyRef.current!;
    const cue = cueRef.current!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const touch = window.matchMedia("(hover: none)").matches || window.matchMedia("(pointer: coarse)").matches;
    let disposed = false;
    let paused = isMotionPaused();
    let visible = true;
    let raf = 0;
    let gl: WebGLRenderingContext | null = null;
    let U: Record<string, WebGLUniformLocation | null> = {};
    let firstFrame = false;
    let tm: [number, number] = [0.5, 0.5], mm: [number, number] = [0.5, 0.5];
    let rip: [number, number, number] = [0.5, 0.5, -1], clickT = -1;
    let T = 0, lastNow = performance.now();

    // The page's one Earth waits at its resting pose behind the portal.
    setEarthPose(RESTING_POSE);

    // The nav's height (the stage sits under it) and a fit factor so the copy
    // never overflows the screen on short viewports.
    let fit = 1;
    const measure = () => {
      const header = document.querySelector("header");
      const hdr = header ? header.offsetHeight : 0;
      document.documentElement.style.setProperty("--hdr", hdr + "px");
      const inner = copy.firstElementChild as HTMLElement | null;
      const stage = section.querySelector<HTMLElement>(".portal-hero-stage")!;
      const avail = stage.clientHeight - hdr - 8;
      fit = inner && inner.offsetHeight > avail ? Math.max(0.6, avail / inner.offsetHeight) : 1;
    };

    const progress = () => {
      const r = section.getBoundingClientRect();
      const span = section.offsetHeight - window.innerHeight;
      return span > 0 ? clamp01(-r.top / span) : 1;
    };

    const mode = () => section.dataset.state;

    // Opacity of the portal (GL or still), the stage's dark floor and the copy.
    const applyScroll = (t: number) => {
      const isStill = mode() !== "live";
      const fade = isStill ? 1 - sm(STILL_FADE[0], STILL_FADE[1], t) : 1 - sm(FADE[0], FADE[1], t);
      const co = isStill ? sm(STILL_COPY[0], STILL_COPY[1], t) : sm(COPY[0], COPY[1], t);
      if (isStill) still.style.opacity = String(fade);
      else {
        // Live: the shader (opaque) replaces the still, then fades to the Earth.
        still.style.opacity = "0";
        if (glRef.current) glRef.current.style.opacity = String(fade);
      }
      // A dark floor under the stage, so nothing shows below it while the portal is up.
      section.style.backgroundColor = fade > 0 ? `rgba(2,4,10,${fade.toFixed(3)})` : "transparent";
      copy.style.opacity = String(co);
      copy.style.transform = `translateY(${((1 - co) * 20).toFixed(1)}px)${fit < 1 ? ` scale(${fit})` : ""}`;
      copy.style.pointerEvents = co > 0.05 ? "" : "none";
      cue.style.opacity = (isStill ? t : t / SHADER_END) > 0.02 ? "0" : "1";
      return fade;
    };

    const onStillScroll = () => applyScroll(progress());

    const toStill = () => {
      section.dataset.state = "still";
      cancelAnimationFrame(raf);
      raf = 0;
      if (gl) gl.getExtension("WEBGL_lose_context")?.loseContext();
      gl = null;
      measure();
      drawStarfield(still);
      applyScroll(progress());
      window.addEventListener("scroll", onStillScroll, { passive: true });
    };

    const resizeStill = () => {
      measure();
      if (mode() !== "live" || !firstFrame) drawStarfield(still);
      applyScroll(progress());
    };

    // The starfield still shows first, whatever happens next.
    measure();
    drawStarfield(still);
    applyScroll(progress());
    window.addEventListener("resize", resizeStill);

    if (reduce) {
      toStill();
      return () => {
        disposed = true;
        window.removeEventListener("resize", resizeStill);
        window.removeEventListener("scroll", onStillScroll);
      };
    }

    const frame = (now: number) => {
      raf = 0;
      if (disposed || !gl || !visible || document.hidden) return;
      const t = progress();
      const fade = applyScroll(t);
      // Faded out (past the portal): nothing to draw until the visitor scrolls back.
      if (firstFrame && fade <= 0) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;
      if (!paused) T += dt;
      const cv = glRef.current!;
      const dpr = Math.min(window.devicePixelRatio || 1, touch ? 1 : 1.5);
      const w = (cv.clientWidth * dpr) | 0, hh = (cv.clientHeight * dpr) | 0;
      if (cv.width !== w || cv.height !== hh) {
        cv.width = w;
        cv.height = hh;
        gl.viewport(0, 0, w, hh);
      }
      // Touch: no cursor, so the mouse uniform stays centred.
      mm = [mm[0] + (tm[0] - mm[0]) * 0.08, mm[1] + (tm[1] - mm[1]) * 0.08];
      rip[2] = clickT < 0 ? -1 : (now - clickT) / 1000;
      if (rip[2] > 3) rip[2] = -1;
      gl.uniform2f(U.res, w, hh);
      gl.uniform2f(U.mouse, mm[0], mm[1]);
      gl.uniform3f(U.rip, rip[0], rip[1], rip[2]);
      gl.uniform1f(U.T, T);
      gl.uniform1f(U.S, clamp01(t / SHADER_END));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!firstFrame) {
        firstFrame = true;
        section.dataset.state = "live";
        applyScroll(t);
      }
    };
    const kick = () => {
      if (!raf && gl && visible && !document.hidden && !disposed) {
        lastNow = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      tm = [e.clientX / window.innerWidth, 1 - e.clientY / window.innerHeight];
      kick();
    };
    const onDown = (e: PointerEvent) => {
      rip = [e.clientX / window.innerWidth, 1 - e.clientY / window.innerHeight, 0];
      clickT = performance.now();
    };
    const onVis = () => kick();
    const offMotion = onMotionChange((v) => {
      paused = v;
      kick();
    });
    const io = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? true;
      if (visible) kick();
    });

    const cv = glRef.current!;
    const lost = (e: Event) => {
      e.preventDefault();
      if (!disposed) toStill();
    };
    cv.addEventListener("webglcontextlost", lost);

    // Start the GPU work after first paint, so the copy and nav come first.
    const start = () => {
      if (disposed) return;
      try {
        const g = cv.getContext("webgl", { antialias: false });
        if (!g) throw new Error("no webgl");
        const sh = (type: number, src: string) => {
          const o = g.createShader(type);
          if (!o) throw new Error("shader");
          g.shaderSource(o, src);
          g.compileShader(o);
          if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o) || "compile");
          return o;
        };
        const pr = g.createProgram();
        if (!pr) throw new Error("program");
        g.attachShader(pr, sh(g.VERTEX_SHADER, VS));
        g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS));
        g.linkProgram(pr);
        if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error("link");
        g.useProgram(pr);
        g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
        g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
        const ap = g.getAttribLocation(pr, "p");
        g.enableVertexAttribArray(ap);
        g.vertexAttribPointer(ap, 2, g.FLOAT, false, 0, 0);
        U = {};
        UNIFORMS.forEach((k) => (U[k] = g.getUniformLocation(pr, k)));
        g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true);
        const tex = (unit: number) => {
          const t = g.createTexture();
          g.activeTexture(g.TEXTURE0 + unit);
          g.bindTexture(g.TEXTURE_2D, t);
          g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
          g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
          g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
          g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
          g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
          return t;
        };
        // Unit 0 (img): the shader no longer samples the portal still, so it stays a 1x1 texture.
        tex(0);
        const logoTex = tex(1);
        g.uniform1i(U.img, 0);
        g.uniform1i(U.logo, 1);
        g.uniform1f(U.imgAsp, 1);
        g.uniform1f(U.logoAsp, 480 / 274);
        const im = new Image();
        im.decoding = "async";
        im.onload = () => {
          if (disposed || !gl) return;
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, logoTex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
          gl.uniform1f(U.logoAsp, im.width / im.height);
          kick();
        };
        im.src = LOGO_MARK;
        gl = g;
      } catch {
        toStill();
        return;
      }
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerdown", onDown, { passive: true });
      window.addEventListener("scroll", kick, { passive: true });
      window.addEventListener("resize", kick);
      document.addEventListener("visibilitychange", onVis);
      io.observe(section);
      kick();
    };
    const idle =
      typeof window.requestIdleCallback === "function"
        ? window.requestIdleCallback(start, { timeout: 1200 })
        : window.setTimeout(start, 200);

    return () => {
      disposed = true;
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idle as number);
      else clearTimeout(idle as number);
      cancelAnimationFrame(raf);
      io.disconnect();
      offMotion();
      window.removeEventListener("resize", resizeStill);
      window.removeEventListener("scroll", onStillScroll);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
      document.removeEventListener("visibilitychange", onVis);
      cv.removeEventListener("webglcontextlost", lost);
      // Release the GPU context so client-side navigation never leaks it.
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      setEarthPose(RESTING_POSE);
    };
  }, []);

  return (
    <section ref={sectionRef} id="hero-portal" className="hero-portal portal-hero after-portal" data-state="init">
      {/* Sets the nav height before first paint so the stage starts under the nav with no shift. */}
      <script dangerouslySetInnerHTML={{ __html: HDR_SCRIPT }} />
      <div className="portal-hero-stage">
        {/* The starfield still: shown until the shader is ready, and kept for reduced motion or no WebGL. */}
        <canvas ref={stillRef} aria-hidden className="portal-hero-layer" />
        <canvas ref={glRef} aria-hidden className="portal-hero-layer portal-hero-gl" />
        <div ref={copyRef} className="hero-portal-copy" style={{ opacity: 0 }}>
          {children}
        </div>
        <div ref={cueRef} aria-hidden className="portal-hero-cue">
          Scroll
        </div>
      </div>
    </section>
  );
}
