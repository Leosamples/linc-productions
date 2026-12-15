"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { isMotionPaused, onMotionChange } from "@/lib/motion";

/**
 * Home hero background: a scroll-driven portal-to-Earth sequence, ported from
 * the approved prototype (hero-portal-reference.html).
 *
 * The section is tall (650vh) with a sticky full-screen stage. Scroll progress
 * 0 -> 1 (smoothed) drives everything: start inside a glowing portal tunnel,
 * rush through it (letterbox bars slide in), come out into space (twinkling
 * stars), the Earth rises from below as a rotating sphere with drifting clouds
 * and an atmosphere glow, and the portal ends small in the sky behind.
 *
 * The hero copy (children) sits in the DOM over the effect, unchanged: visible
 * at the start, faded during the rush, back once the Earth is revealed.
 *
 * Fallbacks:
 * - prefers-reduced-motion: no pinned scroll (CSS), one static frame of the end
 *   state (small portal, Earth below) and the copy, no animation.
 * - No WebGL: a static gradient with the hero Earth still, copy kept, no pin.
 * - "Pause motion" (site-wide toggle) freezes time-based motion, including the
 *   shooting stars; scroll still moves the camera.
 * Rendering stops off screen and in hidden tabs; contexts are released on unmount.
 */

const EARTH_TEXTURE = "/images/hero-earth-poster.jpg";
// The Linc mark (the two chrome shapes, no wordmark), trimmed to its edges: 480x274.
const LOGO_MARK = "/images/hero-mark.png";
const LOGO_RATIO = 274 / 480;
const HDR_SCRIPT = `try{var h=document.querySelector("header");if(h)document.documentElement.style.setProperty("--hdr",h.offsetHeight+"px")}catch(e){}`;

const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

// Portal tunnel (ported from the prototype unchanged).
const PORTAL_FS = `precision highp float;
uniform vec2 res;uniform float T,Z,rad,pass,flare,lum;uniform vec2 c;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+7.1;a*=.5;}return v;}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*res)/(res.y*.5);
 vec2 p=(uv-c)/rad;float r=length(p);float a=atan(p.y,p.x);
 vec3 col=vec3(0.);float al=0.;
 if(r<1.){
  float d=.32/(r+.03);float z=d+Z;float tw=a+z*.28;
  vec2 cs=vec2(cos(tw),sin(tw));float s1=fbm(cs*2.2+vec2(0.,z*1.0));float s2=fbm(cs*5.5+vec2(4.,z*2.2));
  float st=pow(clamp(s1*.9+s2*.7,0.,1.5),2.4);
  float ribs=pow(.5+.5*sin(z*5.5),10.)*.9;
  vec3 deep=vec3(.015,.05,.22),mid=vec3(.12,.45,1.),hi=vec3(.75,.93,1.);
  vec3 tc=mix(deep,mid,clamp(st*1.5,0.,1.));tc=mix(tc,hi,clamp(st-.6,0.,1.));
  tc+=vec3(.2,.55,1.)*ribs*smoothstep(.05,.5,r);
  float wall=smoothstep(.0,.55,r);
  col=tc*(.25+1.1*wall)*lum;
  col+=vec3(.7,.9,1.)*(.045/(r*r+.012))*.35*lum;
  al=1.;
 }
 float rim=exp(-abs(r-1.)*16.);
 vec2 ca=vec2(cos(a-r*.8+Z*.05+T*.05),sin(a-r*.8+Z*.05+T*.05));float sw=fbm(ca*2.4+vec2(r*6.,0.));
 float halo=r>1.?exp(-(r-1.)*3.2)*(.25+sw*1.5):0.;
 vec3 ec=vec3(.25,.6,1.)*halo*.75;
 ec+=vec3(.85,.96,1.)*rim*1.1;
 ec+=vec3(1.,.5,.15)*exp(-abs(r-1.04)*34.)*.28*smoothstep(.2,1.,sw+.3);
 float fl=exp(-abs(uv.y-c.y)*(55.))*exp(-abs(uv.x-c.x)*1.1)*.35*flare;
 ec+=vec3(.35,.65,1.)*fl;
 if(r>=1.||al>0.){col+=ec;}
 float m=max(col.r,max(col.g,col.b));
 col=1.-exp(-col*1.25);
 col=mix(vec3(dot(col,vec3(.3,.59,.11))),col,1.08);
 col*=vec3(.96,1.0,1.06);
 float gr=(h(gl_FragCoord.xy+T*60.)-.5)*.035;col+=gr*step(.001,m);
 float A=max(al,clamp(max(col.r,max(col.g,col.b))*1.2,0.,1.));
 gl_FragColor=vec4(clamp(col,0.,1.)*min(1.,A),A);
}`;

// Earth sphere (ported from the prototype). The only change: the texture window
// samples the surface area of the site's hero Earth still (its lower middle,
// inside the disc) instead of the prototype's placeholder image.
const EARTH_FS = `precision highp float;uniform vec2 res;uniform float T,rot,top,ox;uniform sampler2D tex;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+7.1;a*=.5;}return v;}
vec2 mir(vec2 q){return abs(fract(q*.5)*2.-1.);}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*res)/(res.y*.5);
 float Rs=2.7;vec2 ce=vec2(ox,top-Rs);vec2 p=(uv-ce)/Rs;float d=length(p);
 vec3 col=vec3(0.);float al=0.;
 vec3 L=normalize(vec3(.55,.45,.7));
 if(d<1.){
  float z=sqrt(1.-d*d);vec3 nn=vec3(p,z);
  float tl=-.45;vec3 q=vec3(nn.x*cos(tl)-nn.y*sin(tl),nn.x*sin(tl)+nn.y*cos(tl),nn.z);
  float lon=atan(q.x,q.z)+rot;float lat=asin(clamp(q.y,-1.,1.));
  vec2 tu=vec2(lon*1.25,lat*1.7);
  vec2 m=mir(tu*.5+vec2(.3,.0));
  vec3 base=texture2D(tex,vec2(.34+m.x*.32,.72+m.y*.26)).rgb;base=pow(base,vec3(.8))*1.55;
  vec2 cu=vec2((atan(q.x,q.z)+rot*1.5)*1.6,lat*2.2);
  float cl=smoothstep(.55,.95,fbm(cu*4.5+vec2(0.,T*.01)))*.55;
  float diff=clamp(dot(nn,L),0.,1.);
  vec3 night=base*(.9+.5*diff);
  col=night+vec3(.75,.85,1.)*cl*(.12+.55*diff);
  float fres=pow(1.-z,3.);col+=vec3(.2,.5,1.)*fres*.9;
  col*=.85+.25*smoothstep(0.,1.,z);
  al=smoothstep(1.,.994,d);
 }
 float glow=exp(-(d-1.)*22.)*(d>=1.?1.:0.);
 float ang=smoothstep(-.4,.9,dot(normalize(p+1e-4),normalize(L.xy)));
 col+=vec3(.2,.5,1.)*glow*(.45+.9*ang)+vec3(.5,.8,1.)*exp(-(d-1.)*90.)*(d>=1.?1.:0.)*.5*ang;
 al=max(al,clamp(max(col.r,max(col.g,col.b)),0.,1.));
 col=clamp(col,0.,1.);
 gl_FragColor=vec4(col*min(1.,al),al);
}`;

type Prog = { gl: WebGLRenderingContext; u: Record<string, WebGLUniformLocation | null> };

function makeProgram(gl: WebGLRenderingContext, fs: string, names: string[]): Prog {
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type);
    if (!s) throw new Error("shader");
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "compile");
    return s;
  };
  const pr = gl.createProgram();
  if (!pr) throw new Error("program");
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error("link");
  gl.useProgram(pr);
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const l = gl.getAttribLocation(pr, "p");
  gl.enableVertexAttribArray(l);
  gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const u: Prog["u"] = {};
  names.forEach((k) => (u[k] = gl.getUniformLocation(pr, k)));
  return { gl, u };
}

const sm = (a: number, b: number, x: number) => {
  x = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

export default function HeroPortal({ children }: { children: ReactNode }) {
  const sectionRef = useRef<HTMLElement>(null);
  const starsRef = useRef<HTMLCanvasElement>(null);
  const earthRef = useRef<HTMLCanvasElement>(null);
  const portalRef = useRef<HTMLCanvasElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const logoImgRef = useRef<HTMLImageElement>(null);
  const sweepRef = useRef<HTMLDivElement>(null);
  const barTop = useRef<HTMLDivElement>(null);
  const barBottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current!;
    const sc = starsRef.current!;
    const ec = earthRef.current!;
    const pc = portalRef.current!;
    const text = textRef.current!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const phone = window.matchMedia("(max-width: 767px)").matches;
    let paused = isMotionPaused();
    let disposed = false;
    let raf = 0;
    let visible = true;
    let mx = 0, my = 0, t = 0, tt = 0, T = 0, last = performance.now();
    let portal: Prog | null = null, earth: Prog | null = null, earthReady = false;
    const sx = sc.getContext("2d");

    // The nav's height (the section sits under it) and a fit factor so the
    // copy never overflows the pinned screen on short viewports.
    let fit = 1;
    let hdr = 0;
    const measure = () => {
      const header = document.querySelector("header");
      hdr = header ? header.offsetHeight : 0;
      document.documentElement.style.setProperty("--hdr", hdr + "px");
      const inner = text.firstElementChild as HTMLElement | null;
      const avail = section.querySelector<HTMLElement>(".hero-portal-stage")!.clientHeight - hdr - 8;
      fit = inner && inner.offsetHeight > avail ? Math.max(0.6, avail / inner.offsetHeight) : 1;
      if (reduce || section.dataset.state === "fallback" || !portal) text.style.transform = fit < 1 ? `scale(${fit})` : "";
    };
    measure();

    const fail = () => {
      // No WebGL: static gradient + Earth still (CSS), copy visible, no pin.
      section.dataset.state = "fallback";
      text.style.opacity = "";
      text.style.pointerEvents = "";
      if (barTop.current) barTop.current.style.height = "0";
      if (barBottom.current) barBottom.current.style.height = "0";
      measure();
    };

    // Stars: twinkling points (fewer on phones), plus occasional shooting stars.
    const ST: [number, number, number][] = [];
    for (let i = 0, n = phone ? 220 : 420; i < n; i++) ST.push([Math.random(), Math.random(), Math.random()]);
    const SH: { x: number; y: number; life: number; v: number }[] = [];
    let nextSh = 2.5;

    const dprScale = () => Math.min(window.devicePixelRatio || 1, 1.5) * (phone ? 0.6 : 0.8);
    const resize = () => {
      measure();
      const d = dprScale();
      const w = window.innerWidth, h = window.innerHeight;
      pc.width = Math.round(w * d); pc.height = Math.round(h * d);
      ec.width = Math.round(w * d); ec.height = Math.round(h * d);
      sc.width = w; sc.height = h;
      if (portal) portal.gl.viewport(0, 0, pc.width, pc.height);
      if (earth) earth.gl.viewport(0, 0, ec.width, ec.height);
      draw(true);
    };

    const progress = () => {
      if (reduce) return 1;
      const r = section.getBoundingClientRect();
      const span = section.offsetHeight - window.innerHeight;
      return span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 1;
    };

    const draw = (force = false) => {
      if (!portal || disposed) return;
      const W = sc.width, H = sc.height;
      const pass = sm(0.46, 0.82, t);
      const radEnd = W < H ? 0.06 : 0.115;
      const rad = Math.exp(Math.log(5.2) + (Math.log(radEnd) - Math.log(5.2)) * sm(0.02, 0.86, t));
      // The prototype ends with the portal at top centre; here the hero logo sits
      // there, so the portal drifts a little right as it shrinks to stay in view.
      // Portrait screens: the copy fills the middle, so the portal (and the mark
      // it becomes) ends small in the top-right gap beside the copy's logo.
      const portrait = W < H;
      const lw = portrait ? Math.min(H, W) * 0.2 : H * 0.2;
      let endX = Math.min(0.9, (W / Math.max(1, H)) * 0.75), endY = 0.66;
      if (portrait) {
        endX = (W - lw / 2 - 14 - W / 2) / (H / 2);
        endY = 1 - (hdr + 12 + (lw * LOGO_RATIO) / 2) / (H / 2);
      }
      const cx = mx * 0.05 + pass * endX, cy = endY * pass - my * 0.035;
      const g = portal.gl, U = portal.u;
      g.clearColor(0, 0, 0, 0);
      g.clear(g.COLOR_BUFFER_BIT);
      g.uniform2f(U.res, pc.width, pc.height);
      g.uniform1f(U.T, T);
      g.uniform1f(U.Z, t * 20 + T * 0.7);
      g.uniform1f(U.rad, rad);
      g.uniform1f(U.pass, pass);
      g.uniform1f(U.flare, sm(0.3, 0.7, t));
      g.uniform2f(U.c, cx, cy);
      g.uniform1f(U.lum, 0.5 + 0.5 * sm(0.2, 0.55, t));
      g.drawArrays(g.TRIANGLES, 0, 3);

      // Stars and shooting stars.
      if (sx) {
        const sa = sm(0.4, 0.6, t);
        sx.clearRect(0, 0, W, H);
        if (sa > 0) {
          for (const s of ST) {
            const sp = 1 + s[1] * 3, tw = 0.55 + 0.45 * Math.sin(T * sp * 1.7 + s[0] * 90);
            const bx = s[0] * W - mx * 8 * s[2], by = s[1] * H * 0.8 - my * 5 * s[2];
            sx.globalAlpha = sa * (0.25 + 0.7 * s[2]) * tw;
            sx.fillStyle = s[2] > 0.8 ? "#ffe9d0" : s[2] < 0.3 ? "#bcd2ff" : "#e6ecff";
            const z = 0.7 + s[2] * 1.5;
            sx.fillRect(bx, by, z, z);
            if (s[2] > 0.93) {
              sx.globalAlpha = sa * 0.5 * tw;
              sx.fillRect(bx - 4 * z, by + z * 0.4, 9 * z, z * 0.25);
              sx.fillRect(bx + z * 0.4, by - 4 * z, z * 0.25, 9 * z);
            }
          }
          sx.globalAlpha = 1;
          for (let i = SH.length - 1; i >= 0; i--) {
            const q = SH[i], k = q.life / 0.9;
            if (k > 1) { SH.splice(i, 1); continue; }
            const hx = q.x - q.v * q.life, hy = q.y + q.v * q.life * 0.42, tl = Math.min(1, q.life * 5) * W * 0.13;
            const gr = sx.createLinearGradient(hx, hy, hx + tl, hy - tl * 0.42);
            gr.addColorStop(0, `rgba(255,255,255,${0.9 * (1 - k)})`);
            gr.addColorStop(1, "rgba(160,200,255,0)");
            sx.strokeStyle = gr; sx.lineWidth = 1.6;
            sx.beginPath(); sx.moveTo(hx, hy); sx.lineTo(hx + tl, hy - tl * 0.42); sx.stroke();
          }
        }
      }

      // Earth rises from below.
      if (earth && earthReady) {
        const up = sm(0.5, 0.93, t);
        const e = earth.gl, EU = earth.u;
        e.clearColor(0, 0, 0, 0);
        e.clear(e.COLOR_BUFFER_BIT);
        e.uniform2f(EU.res, ec.width, ec.height);
        e.uniform1f(EU.T, T);
        e.uniform1f(EU.rot, T * 0.035 + t * 0.5);
        e.uniform1f(EU.top, -2.9 + up * 2.95);
        e.uniform1f(EU.ox, 0.35 - mx * 0.04);
        e.uniform1i(EU.tex, 0);
        e.drawArrays(e.TRIANGLES, 0, 3);
      }

      // End of the scroll: the portal fades and the Linc mark resolves in its
      // place (blur to sharp, soft blue glow), with a light sweep every few seconds.
      const la = sm(0.9, 1, t);
      pc.style.opacity = String(1 - 0.9 * la);
      const logo = logoRef.current, img = logoImgRef.current;
      if (logo && img) {
        if (!img.getAttribute("src") && (t > 0.6 || reduce)) {
          img.src = LOGO_MARK;
          logo.classList.add("is-loaded");
        }
        const lx = W / 2 + cx * (H / 2), ly = (H / 2) * (1 - cy);
        logo.style.width = lw + "px";
        logo.style.opacity = String(la);
        logo.style.filter = `blur(${(1 - la) * 6}px) drop-shadow(0 0 ${6 + la * 18}px rgba(120,180,255,${0.5 * la}))`;
        logo.style.transform = `translate(${lx - lw / 2}px,${ly - (lw * LOGO_RATIO) / 2}px) scale(${0.75 + 0.25 * la})`;
        if (sweepRef.current) sweepRef.current.style.backgroundPosition = `${150 - ((T * 0.25) % 1.6) * 150}% 0`;
      }

      // Copy: visible at the start, gone during the rush, back over the Earth.
      if (!reduce) {
        const o1 = Math.max(0, 1 - t * 10), o2 = sm(0.84, 0.98, t);
        const o = t < 0.5 ? o1 : o2;
        text.style.opacity = String(o);
        text.style.transform = t < 0.5 ? `scale(${fit * (1 + t * 0.4)})` : `translateY(${(1 - o2) * 20}px) scale(${fit})`;
        text.style.pointerEvents = o > 0.05 ? "" : "none";
        const lb = sm(0.4, 0.9, t) * 7;
        if (barTop.current) barTop.current.style.height = lb + "vh";
        if (barBottom.current) barBottom.current.style.height = lb + "vh";
      }
      void force;
    };

    let lastDrawn = -1;
    const loop = (now: number) => {
      raf = 0;
      if (disposed || !visible || document.hidden) return;
      raf = requestAnimationFrame(loop);
      // rAF time can precede the restart stamp, so never let a step go negative.
      const raw = Math.max(0, (now - last) / 1000);
      const dt = Math.min(0.05, raw);
      last = now;
      const still = paused || reduce;
      if (!still) T += dt;
      tt = progress();
      // The prototype's 0.07 per frame at 60 fps, in real time so slow devices keep up.
      t += (tt - t) * (1 - Math.exp(-Math.min(0.25, raw) * 4.3));
      if (Math.abs(tt - t) < 0.0004) t = tt;
      if (!still && t > 0.5 && T > nextSh) {
        SH.push({ x: sc.width * (0.45 + Math.random() * 0.5), y: sc.height * (0.02 + Math.random() * 0.25), life: 0, v: sc.width * (0.9 + Math.random() * 0.5) });
        nextSh = T + 3.5 + Math.random() * 5;
      }
      if (!still) for (const q of SH) q.life += dt;
      // Paused and settled: nothing changes, so skip the redraw.
      if (still && !SH.length && t === lastDrawn && !needs) return;
      needs = false;
      lastDrawn = t;
      draw();
    };
    let needs = true;
    const kick = () => {
      needs = true;
      if (!raf && visible && !document.hidden && !disposed) { last = performance.now(); raf = requestAnimationFrame(loop); }
    };

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      mx = (e.clientX / window.innerWidth) * 2 - 1;
      my = (e.clientY / window.innerHeight) * 2 - 1;
      if (!reduce) kick();
    };
    const offMotion = onMotionChange((v) => { paused = v; kick(); });
    const onVis = () => kick();
    const io = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? true;
      if (visible) kick();
    });

    // Start the GPU work after first paint so the copy and logo come first.
    const start = () => {
      if (disposed) return;
      try {
        const opts: WebGLContextAttributes = { premultipliedAlpha: true, alpha: true, antialias: false, powerPreference: "high-performance" };
        const pg = pc.getContext("webgl", opts);
        const eg = ec.getContext("webgl", opts);
        if (!pg || !eg) throw new Error("no webgl");
        portal = makeProgram(pg, PORTAL_FS, ["res", "T", "Z", "rad", "pass", "flare", "c", "lum"]);
        earth = makeProgram(eg, EARTH_FS, ["res", "T", "rot", "top", "ox", "tex"]);
      } catch {
        portal = earth = null;
        fail();
        return;
      }
      const tex = earth.gl.createTexture();
      const im = new Image();
      im.onload = () => {
        if (disposed || !earth) return;
        const e = earth.gl;
        e.bindTexture(e.TEXTURE_2D, tex);
        e.texImage2D(e.TEXTURE_2D, 0, e.RGB, e.RGB, e.UNSIGNED_BYTE, im);
        e.texParameteri(e.TEXTURE_2D, e.TEXTURE_MIN_FILTER, e.LINEAR);
        e.texParameteri(e.TEXTURE_2D, e.TEXTURE_MAG_FILTER, e.LINEAR);
        e.texParameteri(e.TEXTURE_2D, e.TEXTURE_WRAP_S, e.CLAMP_TO_EDGE);
        e.texParameteri(e.TEXTURE_2D, e.TEXTURE_WRAP_T, e.CLAMP_TO_EDGE);
        earthReady = true;
        kick();
      };
      im.src = EARTH_TEXTURE;
      T = reduce ? 3 : 0;
      t = tt = progress();
      resize();
      section.dataset.state = "live";
      window.addEventListener("resize", resize);
      window.addEventListener("pointermove", onPointer, { passive: true });
      window.addEventListener("scroll", kick, { passive: true });
      document.addEventListener("visibilitychange", onVis);
      io.observe(section);
      kick();
    };
    const lost = (e: Event) => { e.preventDefault(); portal = earth = null; cancelAnimationFrame(raf); fail(); };
    pc.addEventListener("webglcontextlost", lost);
    ec.addEventListener("webglcontextlost", lost);

    window.addEventListener("resize", measure);
    const idle = typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(start, { timeout: 1200 }) : window.setTimeout(start, 300);

    return () => {
      disposed = true;
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idle as number); else clearTimeout(idle as number);
      cancelAnimationFrame(raf);
      io.disconnect();
      offMotion();
      window.removeEventListener("resize", resize);
      window.removeEventListener("resize", measure);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", kick);
      document.removeEventListener("visibilitychange", onVis);
      pc.removeEventListener("webglcontextlost", lost);
      ec.removeEventListener("webglcontextlost", lost);
      // Release the GPU contexts so client-side navigation never leaks them.
      [portal, earth].forEach((p) => p?.gl.getExtension("WEBGL_lose_context")?.loseContext());
    };
  }, []);

  return (
    <section ref={sectionRef} id="hero-portal" className="hero-portal" data-state="init">
      {/* Sets the nav height before first paint so the stage starts under the nav with no shift. */}
      <script dangerouslySetInnerHTML={{ __html: HDR_SCRIPT }} />
      <div className="hero-portal-stage">
        {/* Shown until the 3D is ready, and kept if WebGL isn't available. */}
        <div aria-hidden className="hero-portal-fallback" />
        <canvas ref={starsRef} aria-hidden className="hero-portal-layer" />
        <canvas ref={earthRef} aria-hidden className="hero-portal-layer" />
        <canvas ref={portalRef} aria-hidden className="hero-portal-layer" />
        <div aria-hidden className="hero-portal-shade" />
        {/* The Linc mark the portal resolves into. Decorative: the nav logo carries the name. */}
        <div ref={logoRef} aria-hidden className="hero-portal-logo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={logoImgRef} alt="" width={480} height={274} decoding="async" />
          <div ref={sweepRef} className="hero-portal-sweep" />
        </div>
        <div ref={barTop} aria-hidden className="hero-portal-bar top-0" />
        <div ref={barBottom} aria-hidden className="hero-portal-bar bottom-0" />
        <div ref={textRef} className="hero-portal-copy">
          {children}
        </div>
      </div>
    </section>
  );
}
