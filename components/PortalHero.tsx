"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { isMotionPaused, onMotionChange } from "@/lib/motion";
import { RESTING_POSE, setEarthPose } from "@/lib/earth-pose";

/**
 * Home hero: the original portal, reversed (ported from the approved
 * portal-hero-preview.html, "reversed cut", 2026-12-19; its fragment shader is
 * unchanged below, including the lines that remap S so the scroll runs backwards).
 *
 * The section is 420vh tall with a sticky full-screen stage. The page opens
 * inside the portal tunnel; scrolling pulls back out through the mouth and comes
 * to rest on the portal itself (portal2), with the cursor lens and click ripple
 * on. No logo in this cut. Then the portal crossfades to the page's one rotating
 * NASA Earth (components/EarthCanvas, fixed behind the page, at its resting pose)
 * with the hero copy (children) over it, and the page continues unchanged.
 *
 * Desktop: DPR capped at 1.5, the cursor steers. Phones and touch screens: DPR
 * 1.0, the approach blur takes 4 samples instead of 8, the 1280px image, and the
 * preview's slow auto-drift stands in for the cursor; a tap sends the ripple.
 * Rendering stops off screen, in hidden tabs and once the portal has faded out.
 *
 * Reduced motion, no WebGL or a lost context: portal2 as a still (no tunnel),
 * then a scroll-driven crossfade to the Earth over a shorter section.
 */

// The approved portal still (portal2), sampled by the shader: 2560px, and 1280px on phones.
const PORTAL_IMG = "/images/portal/portal2.webp";
const PORTAL_IMG_PHONE = "/images/portal/portal2-1280.webp";
const HDR_SCRIPT = `try{var h=document.querySelector("header");if(h)document.documentElement.style.setProperty("--hdr",h.offsetHeight+"px")}catch(e){}`;

const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

// Fragment shader: ported from portal-hero-preview.html (reversed cut) unchanged,
// including the Sx/rawS/#define lines that reverse the scroll.
const FS = `precision highp float;
uniform vec2 res,mouse;uniform vec3 rip;uniform float T,S,imgAsp,logoAsp;uniform sampler2D img,logo;
float Sx;float rawS(){return S;}
#define S Sx
#define PI 3.14159265
const vec2 P=vec2(.5,.505);const vec2 AX=vec2(.125,.37);
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec2 cover(vec2 u){float sa=res.x/res.y;vec2 s=sa>imgAsp?vec2(1.,imgAsp/sa):vec2(sa/imgAsp,1.);return .5+(u-.5)*s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 samp(vec2 uv,float spin){
 vec2 d=(uv-P)/AX;float rn=length(d);
 float sw=smoothstep(1.05,0.,rn);
 d=rot(sw*sw*(T*.22+spin))*d;
 float rimM=exp(-pow((rn-1.)/.07,2.));
 vec2 nz=vec2(n(d*7.+T*1.3),n(d*7.+9.+T*1.1))-.5;
 vec3 col=texture2D(img,P+d*AX+nz*.006*rimM*(1.+S*3.)).rgb;
 float fl=n(normalize(d+1e-5)*3.+vec2(T*9.,0.));
 col+=col*rimM*fl*1.1;
 col+=vec3(.45,.7,1.)*exp(-rn*3.5)*(.08+.06*sin(T*1.6));
 return col;}
vec3 tun(vec2 q,float travel){
 float r=length(q);vec2 dir=q/(r+1e-4);
 float v=.20/(r+.04)+travel;
 vec3 acc=vec3(0.);
 for(int i=0;i<2;i++){float o=float(i)*.5;
  float rn=.12+.8*abs(fract(v*.16+o)*2.-1.);
  vec2 dd=rot(v*.28+T*.08+o*3.)*dir;
  acc+=texture2D(img,P+AX*rn*dd).rgb;}
 acc*=.5;
 vec3 c=pow(acc,vec3(1.25))*(.20+1.9*exp(-r*2.7));
 c+=vec3(.25,.55,1.)*pow(.5+.5*sin(v*8.),14.)*.35*smoothstep(.05,.5,r);
 c+=vec3(.5,.75,1.)*pow(n(dir*4.+vec2(v*.6,0.)),4.)*.5*(1.-exp(-r*3.));
 c=mix(vec3(.55,.75,1.)*(.5+.4*exp(-r*5.)),c,smoothstep(.0,.16,r));
 return c;}
vec3 stars(vec2 uv,float sc,float seed){
 vec2 g=uv*sc;vec2 id=floor(g);vec2 f=fract(g)-.5;float r=h(id+seed);
 vec2 o=vec2(h(id*1.7+seed)-.5,h(id*2.3+seed)-.5)*.7;float d=length(f-o);
 float tw=.6+.4*sin(T*(1.+r*3.)+r*40.);
 return mix(vec3(.7,.8,1.),vec3(1.,.85,.65),h(id+9.1))*smoothstep(.07+.05*r,0.,d)*step(.88,r)*tw;}
float streaks(vec2 sd,float amt,float ph){
 float ra=atan(sd.y,sd.x),rl=length(sd);float cells=240.;
 float cell=floor((ra+PI)/(2.*PI)*cells);float fa=fract((ra+PI)/(2.*PI)*cells)-.5;
 float rnd=h(vec2(cell,3.));float f=fract(rnd*7.+ph);float rp=f*f*1.5;float len=.03+.5*amt*f;
 float lat=fa*(2.*PI/cells)*rl;
 return exp(-pow(lat/.0011,2.))*smoothstep(rp-len,rp,rl)*step(rl,rp)*step(.5,rnd)*amt;}
void main(){
 Sx=.52*(1.-rawS());
 vec2 su=gl_FragCoord.xy/res;float asp=res.x/res.y;vec2 m=mouse-.5;
 float pA=clamp(S/.30,0.,1.);float zi=pow(pA,1.7);float zoomA=exp(zi*log(4.6));
 float tb=smoothstep(.22,.34,S);
 float x=clamp((S-.28)/.62,0.,1.);float travel=40.*x*x*(3.-2.*x);float speed=clamp(6.*x*(1.-x),0.,1.);
 float closeP=smoothstep(.70,.93,S);float logoP=smoothstep(.62,.93,S);float settle=smoothstep(.95,1.,S);
 vec2 dm=su-mouse;dm.x*=asp;float dd=dot(dm,dm);
 vec2 su2=su+(su-mouse)*.045*exp(-dd*22.)*(1.-tb);
 vec2 rv=(su-rip.xy)*vec2(asp,1.);float rd=length(rv);float band=rip.z>=0.?exp(-pow((rd-rip.z*.6)/.045,2.))*exp(-rip.z*1.3):0.;
 su2+=normalize(rv+1e-5)*band*.018/vec2(asp,1.);
 vec3 col=vec3(0.);
 vec2 vp=m*.10*(1.-closeP*.9);
 vec2 sd=(su-.5-vp)*vec2(asp,1.);float rl=length(sd);
 vec3 ca=vec3(0.);
 if(tb<1.){
  vec2 ci=cover(su2-m*.012*(1.+zi*2.));float bl=.10*zi;vec3 acc=vec3(0.);
  for(int k=0;k<8;k++){float f=float(k)/7.;acc+=samp(P+(ci-P)/(zoomA*(1.+bl*f)),S*10.);}
  ca=acc/8.;
  ca+=vec3(.6,.8,1.)*streaks((su-.5)*vec2(asp,1.),zi*smoothstep(.15,.6,pA),zi*5.)*.7;
  ca+=vec3(.55,.8,1.)*band*.35;
  ca*=1.-.5*smoothstep(.55,1.25,length((su-.5)*vec2(asp,1.)))*(.4+.6*zi);
 }
 vec3 ct=vec3(0.);
 if(tb>0.){
  vec2 q=rot(sin(T*.35)*.03+S*2.2)*sd;
  float ab=.012*speed;
  vec3 tc=vec3(tun(q*(1.-ab),travel).r,tun(q,travel).g,tun(q*(1.+ab),travel).b);
  tc*=1.-.4*smoothstep(.45,1.1,rl);
  tc+=vec3(.6,.8,1.)*streaks(sd,speed*.9,travel*.35)*.5;
  float Rt=mix(1.35,0.,closeP*closeP*(3.-2.*closeP));
  float inT=smoothstep(Rt+.02,Rt-.03,rl);
  vec3 sp=vec3(.002,.004,.012)+stars(sd+.5+vec2(T*.002,0.),9.,1.)+stars(sd*1.02+.5,19.,5.)*.9+stars(sd*1.05+.5,41.,9.)*.7;
  sp+=vec3(.6,.8,1.)*streaks(sd,speed*.5,travel*.2)*.5;
  float ring=exp(-pow((rl-Rt)/.035,2.))*closeP*(1.-smoothstep(.9,.99,S))*1.6;
  ct=mix(sp,tc,inT)+vec3(.7,.88,1.)*ring;
  ct+=vec3(.4,.7,1.)*exp(-rl*mix(5.,12.,closeP))*(.05+.35*logoP)*(1.-settle*.5);
  float sc=mix(.10,1.,smoothstep(0.,1.,logoP));float lh=.21*sc;
  vec2 lu=(sd-vp*.15)/vec2(lh*logoAsp,lh)+.5;
  vec4 lg=texture2D(logo,lu);float lin=step(0.,lu.x)*step(lu.x,1.)*step(0.,lu.y)*step(lu.y,1.);lg.a*=lin*smoothstep(.12,.5,logoP);
  vec3 lc=mix(lg.rgb,vec3(.85,.94,1.),(1.-settle)*.85);
  float sheen=exp(-pow((lu.x+lu.y*.35-fract(T*.22)*2.4+.5)/.07,2.))*.55*settle;
  ct=mix(ct,lc+sheen,lg.a);
  ct+=vec3(.25,.55,1.)*exp(-pow(length(sd/vec2(.34,.2)),2.)*1.6)*logoP*(.2+.06*sin(T*1.5))*settle;
 }
 col=mix(ca,ct,tb);
 col+=(h(gl_FragCoord.xy+T*60.)-.5)*.028;
 gl_FragColor=vec4(clamp(col,0.,1.),1.);
}`;

// Phones: the approach blur loop takes 4 samples instead of 8 (the only change).
const FS_PHONE = FS.replace("for(int k=0;k<8;k++){float f=float(k)/7.;", "for(int k=0;k<4;k++){float f=float(k)/3.;").replace("ca=acc/8.;", "ca=acc/4.;");

const UNIFORMS = ["res", "mouse", "rip", "T", "S", "imgAsp", "logoAsp", "img", "logo"] as const;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const sm = (a: number, b: number, x: number) => {
  x = clamp01((x - a) / (b - a));
  return x * x * (3 - 2 * x);
};

// Where each part happens, as a fraction of the hero's scroll.
const SHADER_END = 0.72; // the shader's raw S runs 0 -> 1 over [0, SHADER_END]; then it rests on portal2
const FADE = [0.84, 0.94] as const; // portal -> Earth crossfade
const COPY = [0.88, 0.98] as const; // the hero copy comes in over the Earth
// Still mode (reduced motion, no WebGL): portal2 -> Earth over a shorter section.
const STILL_FADE = [0.15, 0.6] as const;
const STILL_COPY = [0.45, 0.85] as const;

export default function PortalHero({ children }: { children: ReactNode }) {
  const sectionRef = useRef<HTMLElement>(null);
  const stillRef = useRef<HTMLDivElement>(null);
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
    const phone = touch || window.matchMedia("(max-width: 767px)").matches;
    let disposed = false;
    let paused = isMotionPaused();
    let visible = true;
    let raf = 0;
    let gl: WebGLRenderingContext | null = null;
    let U: Record<string, WebGLUniformLocation | null> = {};
    let firstFrame = false;
    let imgReady = false;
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
      const fade = isStill && mode() === "still" ? 1 - sm(STILL_FADE[0], STILL_FADE[1], t) : 1 - sm(FADE[0], FADE[1], t);
      const co = isStill && mode() === "still" ? sm(STILL_COPY[0], STILL_COPY[1], t) : sm(COPY[0], COPY[1], t);
      if (isStill) still.style.opacity = String(fade);
      else {
        // Live: the shader (opaque) replaces the placeholder, then fades to the Earth.
        still.style.opacity = "0";
        if (glRef.current) glRef.current.style.opacity = String(fade);
      }
      // A dark floor under the stage, so nothing shows below it while the portal is up.
      section.style.backgroundColor = fade > 0 ? `rgba(2,4,10,${fade.toFixed(3)})` : "transparent";
      copy.style.opacity = String(co);
      copy.style.transform = `translateY(${((1 - co) * 20).toFixed(1)}px)${fit < 1 ? ` scale(${fit})` : ""}`;
      copy.style.pointerEvents = co > 0.05 ? "" : "none";
      cue.style.opacity = (mode() === "still" ? t : t / SHADER_END) > 0.02 ? "0" : "1";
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
      applyScroll(progress());
      window.addEventListener("scroll", onStillScroll, { passive: true });
    };

    const onResize = () => {
      measure();
      applyScroll(progress());
    };

    measure();
    applyScroll(progress());
    window.addEventListener("resize", onResize);

    if (reduce) {
      toStill();
      return () => {
        disposed = true;
        window.removeEventListener("resize", onResize);
        window.removeEventListener("scroll", onStillScroll);
      };
    }

    const t0 = performance.now();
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
      // The portal image is sampled everywhere: wait for it before the first frame.
      if (!imgReady) return;
      const cv = glRef.current!;
      const dpr = Math.min(window.devicePixelRatio || 1, phone ? 1 : 1.5);
      const w = (cv.clientWidth * dpr) | 0, hh = (cv.clientHeight * dpr) | 0;
      if (cv.width !== w || cv.height !== hh) {
        cv.width = w;
        cv.height = hh;
        gl.viewport(0, 0, w, hh);
      }
      // No cursor: the preview's slow drift steers instead.
      if (touch) {
        const s = (now - t0) / 1000;
        tm = [0.5 + 0.18 * Math.sin(s * 0.21), 0.5 + 0.12 * Math.sin(s * 0.17 + 1)];
      }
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
    // A click (or a tap) sends the ripple.
    const onDown = (e: PointerEvent) => {
      rip = [e.clientX / window.innerWidth, 1 - e.clientY / window.innerHeight, 0];
      clickT = performance.now();
      kick();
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

    // Start the GPU work after first paint, so the nav comes first.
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
        g.attachShader(pr, sh(g.FRAGMENT_SHADER, phone ? FS_PHONE : FS));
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
        const imgTex = tex(0);
        // Unit 1 (logo): no logo in this cut (logoP stays 0), so it stays a 1x1 empty texture.
        tex(1);
        g.uniform1i(U.img, 0);
        g.uniform1i(U.logo, 1);
        g.uniform1f(U.imgAsp, 2560 / 1446);
        g.uniform1f(U.logoAsp, 1);
        const im = new Image();
        im.decoding = "async";
        im.onload = () => {
          if (disposed || !gl) return;
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, imgTex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
          gl.uniform1f(U.imgAsp, im.width / im.height);
          imgReady = true;
          kick();
        };
        im.onerror = () => {
          if (!disposed) toStill();
        };
        im.src = phone ? PORTAL_IMG_PHONE : PORTAL_IMG;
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
      window.removeEventListener("resize", onResize);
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
        {/* Until the shader is ready: the tunnel's colours. Reduced motion or no WebGL: portal2 as a still. */}
        <div ref={stillRef} aria-hidden className="portal-hero-layer portal-hero-still" />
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
