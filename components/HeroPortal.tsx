"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { isMotionPaused, onMotionChange } from "@/lib/motion";

/**
 * Home hero and the page's one Earth, ported from the approved full-page
 * reference (hero-fullpage-reference.html).
 *
 * The hero is a tall section (650vh) with a sticky stage. Scroll progress
 * through it (t, 0 -> 1, smoothed) runs the portal sequence: inside a glowing
 * tunnel, rush through, out into space, the Earth rises from below, and the
 * portal ends small in the sky and resolves into the Linc mark.
 *
 * The Earth and the stars live in one fixed layer behind the whole page. After
 * the hero (aft, 0 -> 1 over the rest of the page) the Earth pulls back from the
 * horizon to a full sphere docked on the right, and keeps turning and tilting
 * as the sections scroll over it. The planet is procedural (land, ocean,
 * clouds, night-side city lights): no image file.
 *
 * Fallbacks: reduced motion gets no pinned scroll, no time-based animation and
 * no smoothing (the Earth still follows the scroll position). No WebGL gets a
 * CSS sphere on a dark gradient. Pause motion freezes everything time-based.
 * The portal renders only while the hero is on screen; nothing renders in a
 * hidden tab; the GPU contexts are released on unmount.
 */

// The Linc mark (the two chrome shapes, no wordmark), trimmed to its edges: 480x274.
const LOGO_MARK = "/images/hero-mark.png";
const LOGO_RATIO = 274 / 480;
const HDR_SCRIPT = `try{var h=document.querySelector("header");if(h)document.documentElement.style.setProperty("--hdr",h.offsetHeight+"px")}catch(e){}`;

const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

// Portal tunnel (from the reference, unchanged).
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

// The procedural Earth from the reference (its "proc" branch, used throughout):
// 3D-noise land and ocean with a specular glint, mountains, night-side city
// lights, drifting clouds, a Fresnel rim and the atmosphere glow. No texture.
const EARTH_FS = `precision highp float;uniform vec2 res;uniform float T,rot,Rs,cyv,tilt,ox;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float f3(vec3 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n3(p);p=p*2.07+vec3(3.1,1.7,5.3);a*=.5;}return v;}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*res)/(res.y*.5);
 vec2 ce=vec2(ox,cyv);vec2 p=(uv-ce)/Rs;float d=length(p);
 vec3 col=vec3(0.);float al=0.;
 vec3 L=normalize(vec3(-.8,.45,.35));
 if(d<1.){
  float z=sqrt(1.-d*d);vec3 nn=vec3(p,z);
  float tl=tilt;vec3 q=vec3(nn.x*cos(tl)-nn.y*sin(tl),nn.x*sin(tl)+nn.y*cos(tl),nn.z);
  float diff=clamp(dot(nn,L),0.,1.);
  float cr_=cos(rot),sr_=sin(rot);vec3 qr=vec3(q.x*cr_+q.z*sr_,q.y,-q.x*sr_+q.z*cr_);
  float lf=f3(qr*2.3);float land=smoothstep(.5,.56,lf);
  float mtn=f3(qr*7.+2.);
  float dayA=smoothstep(-.12,.4,dot(nn,L));
  vec3 oceanD=mix(vec3(.03,.16,.42),vec3(.07,.36,.78),clamp(diff,0.,1.));
  float spec=pow(clamp(dot(reflect(-L,nn),vec3(0.,0.,1.)),0.,1.),24.)*(1.-land);
  oceanD+=vec3(.5,.7,1.)*spec*.5;
  vec3 landD=mix(vec3(.09,.19,.08),vec3(.5,.42,.26),smoothstep(.35,.75,mtn))*(.35+diff*.9);
  vec3 dayC=mix(oceanD,landD,land);
  vec3 nightC=mix(vec3(.008,.025,.07),vec3(.03,.05,.07),land);
  float city=land*smoothstep(.6,.8,f3(qr*16.))*smoothstep(.45,.72,f3(qr*4.2+3.));
  nightC+=vec3(1.,.68,.32)*city*1.5;
  vec3 pc=mix(nightC,dayC,dayA);
  float cl3=smoothstep(.52,.78,f3(qr*3.4+vec3(T*.012,0.,T*.006)));
  col=mix(pc,vec3(.92,.95,1.)*(.18+.85*dayA),cl3*.8);
  float fres=pow(1.-z,3.);col+=vec3(.2,.5,1.)*fres*.9;
  col*=.85+.25*smoothstep(0.,1.,z);
  al=smoothstep(1.,.994,d);
 }
 float glow=d>=1.?exp(-(d-1.)*22.):0.;
 float ang=smoothstep(-.4,.9,dot(normalize(p+1e-4),normalize(L.xy)));
 col+=vec3(.2,.5,1.)*glow*(.45+.9*ang)+vec3(.5,.8,1.)*(d>=1.?exp(-(d-1.)*90.):0.)*.5*ang;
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

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const sm = (a: number, b: number, x: number) => {
  x = clamp01((x - a) / (b - a));
  return x * x * (3 - 2 * x);
};

export default function HeroPortal({ children }: { children: ReactNode }) {
  const sectionRef = useRef<HTMLElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const starsRef = useRef<HTMLCanvasElement>(null);
  const earthRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);
  const portalRef = useRef<HTMLCanvasElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const logoImgRef = useRef<HTMLImageElement>(null);
  const sweepRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current!;
    const layer = layerRef.current!;
    const sc = starsRef.current!;
    const ec = earthRef.current!;
    const pc = portalRef.current!;
    const text = textRef.current!;
    const overlay = overlayRef.current!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const phone = window.matchMedia("(max-width: 767px)").matches;
    let paused = isMotionPaused();
    let disposed = false;
    let raf = 0;
    let heroVisible = true;
    let mx = 0, my = 0, t = 0, aft = 0, T = reduce ? 3 : 0, last = performance.now();
    let portal: Prog | null = null, earth: Prog | null = null;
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
      // No WebGL: dark gradient with a CSS sphere (globals.css), copy visible, no pin.
      section.dataset.state = "fallback";
      layer.dataset.state = "fallback";
      text.style.opacity = "";
      text.style.pointerEvents = "";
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
      needs = true;
    };

    // t: progress through the hero. aft: progress through the rest of the page.
    const heroProgress = () => {
      if (reduce) return 1;
      const r = section.getBoundingClientRect();
      const span = section.offsetHeight - window.innerHeight;
      return span > 0 ? clamp01(-r.top / span) : 1;
    };
    const afterProgress = () => {
      const heroEnd = section.offsetTop + section.offsetHeight - window.innerHeight;
      const end = document.documentElement.scrollHeight - window.innerHeight;
      return end > heroEnd ? clamp01((window.scrollY - heroEnd) / (end - heroEnd)) : 0;
    };

    const draw = () => {
      if (disposed || !earth) return;
      const W = sc.width, H = sc.height, aspect = W / Math.max(1, H);
      const portrait = W < H;
      const pass = sm(0.46, 0.82, t);
      const pull = sm(0, 0.2, aft);

      // The portal: centred (as in the reference) on landscape screens; on
      // portrait screens it ends small in the top-right gap above the copy.
      const lw = portrait ? Math.min(H, W) * 0.2 : H * 0.2;
      let endX = 0, endY = 0.66;
      if (portrait) {
        endX = (W - lw / 2 - 14 - W / 2) / (H / 2);
        endY = 1 - (hdr + 12 + (lw * LOGO_RATIO) / 2) / (H / 2);
      }
      const cx = mx * 0.05 + pass * endX, cy = endY * pass - my * 0.035;
      const la = sm(0.9, 1, t);
      if (portal && heroVisible) {
        const radEnd = portrait ? 0.06 : 0.115;
        const rad = Math.exp(Math.log(5.2) + (Math.log(radEnd) - Math.log(5.2)) * sm(0.02, 0.86, t));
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
        pc.style.opacity = String(1 - 0.9 * la);
      }

      // Stars and shooting stars: from the moment the hero opens into space, all the way down.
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

      // The Earth: rises from below in the hero, then pulls back to a sphere
      // docked on the right and turns as the sections scroll over it.
      const up = sm(0.5, 0.93, t);
      const secI = Math.max(0, Math.min(3, ((aft - 0.2) / 0.8) * 3));
      // Docked size and place: the reference's values, kept on screen on narrow viewports.
      const dockR = Math.min(0.95, aspect * 0.78), dockX = Math.min(0.8, aspect - dockR * 0.55), dockY = portrait ? -0.25 : -0.02;
      const Rs = 2.7 + (dockR - 2.7) * pull;
      const ox = 0.35 + (dockX - 0.35) * pull + Math.sin(secI * 1.3) * 0.04 - mx * 0.04;
      const cyv = (-2.9 + up * 2.95 - 2.7) * (1 - pull) + dockY * pull;
      const e = earth.gl, EU = earth.u;
      e.clearColor(0, 0, 0, 0);
      e.clear(e.COLOR_BUFFER_BIT);
      e.uniform2f(EU.res, ec.width, ec.height);
      e.uniform1f(EU.T, T);
      e.uniform1f(EU.rot, T * 0.035 + t * 0.5 + secI * 0.9);
      e.uniform1f(EU.Rs, Rs);
      e.uniform1f(EU.cyv, cyv);
      e.uniform1f(EU.tilt, -0.45 + secI * 0.14);
      e.uniform1f(EU.ox, ox);
      e.drawArrays(e.TRIANGLES, 0, 3);
      // The same dark overlay the sections had before, once the hero is behind us.
      overlay.style.opacity = String(sm(0, 0.06, aft));
      // The hero's edge vignette lives here too, so there is no seam when the hero scrolls away.
      if (shadeRef.current) shadeRef.current.style.opacity = String(1 - pull);

      // The portal resolves into the Linc mark (blur to sharp, soft blue glow, light sweep).
      const logo = logoRef.current, img = logoImgRef.current;
      if (logo && img && heroVisible) {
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
      if (!reduce && heroVisible) {
        const o1 = Math.max(0, 1 - t * 10), o2 = sm(0.84, 0.98, t);
        const o = t < 0.5 ? o1 : o2;
        text.style.opacity = String(o);
        text.style.transform = t < 0.5 ? `scale(${fit * (1 + t * 0.4)})` : `translateY(${(1 - o2) * 20}px) scale(${fit})`;
        text.style.pointerEvents = o > 0.05 ? "" : "none";
      }
    };

    let needs = true;
    let lastKey = "";
    const loop = (now: number) => {
      raf = 0;
      if (disposed || document.hidden) return;
      raf = requestAnimationFrame(loop);
      // rAF time can precede the restart stamp, so never let a step go negative.
      const raw = Math.max(0, (now - last) / 1000);
      const dt = Math.min(0.05, raw);
      last = now;
      const still = paused || reduce;
      if (!still) T += dt;
      // The reference's 0.07 per frame at 60 fps, in real time so slow devices keep up.
      const k = reduce ? 1 : 1 - Math.exp(-Math.min(0.25, raw) * 4.3);
      const tt = heroProgress(), at = afterProgress();
      t += (tt - t) * k;
      aft += (at - aft) * k;
      if (Math.abs(tt - t) < 0.0004) t = tt;
      if (Math.abs(at - aft) < 0.0004) aft = at;
      if (!still && t > 0.5 && T > nextSh) {
        SH.push({ x: sc.width * (0.45 + Math.random() * 0.5), y: sc.height * (0.02 + Math.random() * 0.25), life: 0, v: sc.width * (0.9 + Math.random() * 0.5) });
        nextSh = T + 3.5 + Math.random() * 5;
      }
      if (!still) for (const q of SH) q.life += dt;
      // Paused (or reduced) and settled: nothing changes, so skip the redraw.
      const key = t.toFixed(4) + "|" + aft.toFixed(4) + "|" + mx.toFixed(3) + "|" + my.toFixed(3);
      if (still && !SH.length && key === lastKey && !needs) return;
      needs = false;
      lastKey = key;
      draw();
    };
    const kick = () => {
      needs = true;
      if (!raf && !document.hidden && !disposed) { last = performance.now(); raf = requestAnimationFrame(loop); }
    };

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      mx = (e.clientX / window.innerWidth) * 2 - 1;
      my = (e.clientY / window.innerHeight) * 2 - 1;
      if (!reduce) kick();
    };
    const offMotion = onMotionChange((v) => { paused = v; kick(); });
    const onVis = () => kick();
    // The portal, the mark and the copy only exist in the hero: skip them off screen.
    const io = new IntersectionObserver((entries) => {
      heroVisible = entries[0]?.isIntersecting ?? true;
      kick();
    });

    // Start the GPU work after first paint so the copy comes first.
    const start = () => {
      if (disposed) return;
      try {
        const opts: WebGLContextAttributes = { premultipliedAlpha: true, alpha: true, antialias: false, powerPreference: "high-performance" };
        const pg = pc.getContext("webgl", opts);
        const eg = ec.getContext("webgl", opts);
        if (!pg || !eg) throw new Error("no webgl");
        portal = makeProgram(pg, PORTAL_FS, ["res", "T", "Z", "rad", "pass", "flare", "c", "lum"]);
        earth = makeProgram(eg, EARTH_FS, ["res", "T", "rot", "Rs", "cyv", "tilt", "ox"]);
      } catch {
        portal = earth = null;
        fail();
        return;
      }
      t = heroProgress();
      aft = afterProgress();
      resize();
      section.dataset.state = "live";
      layer.dataset.state = "live";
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
    <>
      {/* The page's one Earth and its stars: a fixed layer behind everything on the home page. */}
      <div ref={layerRef} aria-hidden className="home-earth" data-state="init">
        <canvas ref={starsRef} className="home-earth-layer" />
        <canvas ref={earthRef} className="home-earth-layer" />
        <div ref={shadeRef} className="hero-portal-shade" />
        <div className="home-earth-css" />
        {/* Keeps the sections' copy readable (the same overlay the page used before). */}
        <div ref={overlayRef} className="home-earth-overlay" style={{ opacity: 0 }} />
      </div>
      <section ref={sectionRef} id="hero-portal" className="hero-portal" data-state="init">
        {/* Sets the nav height before first paint so the stage starts under the nav with no shift. */}
        <script dangerouslySetInnerHTML={{ __html: HDR_SCRIPT }} />
        <div className="hero-portal-stage">
          {/* Shown until the 3D is ready. */}
          <div aria-hidden className="hero-portal-fallback" />
          <canvas ref={portalRef} aria-hidden className="hero-portal-layer" />
          {/* The Linc mark the portal resolves into. Decorative: the nav logo carries the name. */}
          <div ref={logoRef} aria-hidden className="hero-portal-logo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={logoImgRef} alt="" width={480} height={274} decoding="async" />
            <div ref={sweepRef} className="hero-portal-sweep" />
          </div>
          <div ref={textRef} className="hero-portal-copy">
            {children}
          </div>
        </div>
      </section>
    </>
  );
}
