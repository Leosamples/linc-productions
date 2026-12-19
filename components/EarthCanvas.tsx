"use client";

import { useEffect, useRef, useState } from "react";
import { isMotionPaused, onMotionChange } from "@/lib/motion";
import { getEarthPose, onEarthPose } from "@/lib/earth-pose";

/**
 * The home page's one Earth: a photoreal, rotating planet on a single fixed,
 * full-viewport WebGL2 canvas. The shader is ported from the approved
 * reference (earth-reference.html): NASA Blue Marble (day) and Black Marble
 * (city lights), a ray-sphere shader with a rotating cloud layer, ocean glint,
 * terminator, night lights and atmosphere, and the textureGrad seam fix.
 * Imagery credit: docs/EARTH-IMAGERY.md.
 *
 * Where the planet sits comes from lib/earth-pose (the hero moves it).
 * It spins in a requestAnimationFrame loop that stops when the tab is hidden
 * or motion is paused. Reduced motion, phones (under 700px) and low-power
 * devices get still frames only (redrawn when the pose changes, never looped)
 * and lighter textures. No WebGL2: the existing hero Earth still.
 */

const VS = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;

// From the reference, unchanged.
const FS = `#version 300 es
precision highp float;out vec4 o;
uniform vec2 res;uniform vec3 geo;uniform float rot,tilt,tm,soft,bright;uniform sampler2D bm,nt;
const float PI=3.14159265;
float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.07+vec3(1.7,9.2,3.1);a*=.5;}return s;}
vec3 rx(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x,c*v.y-s*v.z,s*v.y+c*v.z);}
vec3 ry(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(c*v.x+s*v.z,v.y,-s*v.x+c*v.z);}
vec3 sampleTex(sampler2D t,vec3 b){
 float lon=atan(b.x,b.z),lat=asin(clamp(b.y,-1.,1.));
 vec2 uv=vec2(lon/(2.*PI)+.5,.5-lat/PI);vec2 uv2=vec2(fract(uv.x+.5)-.5,uv.y);
 vec2 g=fwidth(uv).x<fwidth(uv2).x?uv:uv2;
 return textureGrad(t,uv,dFdx(g)*soft,dFdy(g)*soft).rgb;}
void main(){
 vec2 fc=gl_FragCoord.xy;vec2 q=(fc-geo.xy)/geo.z;float d2=dot(q,q),d=sqrt(d2);
 vec3 L=normalize(vec3(-.84,.36,.4));
 vec3 col=vec3(0.);float a=1.;
 if(d<1.){
  float z=sqrt(1.-d2);vec3 n=vec3(q.x,q.y,z);
  vec3 b=ry(rx(n,tilt),-rot);
  vec3 day=pow(sampleTex(bm,b),vec3(1.05));
  vec3 city=sampleTex(nt,b);
  float land=smoothstep(.02,.16,day.g-day.b*.55+.12);
  float ocean=1.-land;
  float ndl=dot(n,L);
  float dl=smoothstep(-.12,.28,ndl);
  float det=fbm(b*190.)*.5+fbm(b*620.)*.5;day*=.86+.28*det*mix(.6,1.,land);
  vec3 cb=ry(rx(n,tilt),-rot*.86+tm*.004);
  float c1=fbm(cb*3.1+vec3(0,0,tm*.01)),c2=fbm(cb*7.+c1*1.4);
  float cl=smoothstep(.5,.78,c1*.62+c2*.48);cl*=1.-.22*smoothstep(.0,.5,abs(b.y)-.8+.1);
  vec3 lit=day*(.07+1.18*max(ndl,0.));
  vec3 H=normalize(L+vec3(0,0,1));float sp=pow(max(dot(n,H),0.),90.);
  lit+=ocean*sp*vec3(.75,.85,1.)*.9*dl;
  float nightW=1.-smoothstep(-.1,.14,ndl);
  vec3 lights=city*vec3(1.,.74,.44)*1.7;
  vec3 nightBase=day*.012+vec3(.003,.006,.016);
  vec3 surf=mix(nightBase+lights*nightW,lit,dl);
  vec3 cc=vec3(.95,.97,1.)*(.05+1.15*max(ndl+.05,0.));cc=mix(vec3(.01,.012,.02),cc,dl);
  surf=mix(surf,cc,cl*.92);
  float term=exp(-pow((ndl-.02)/.14,2.));surf+=vec3(.55,.28,.12)*term*.14*(1.-cl*.6);
  float fr=pow(1.-z,2.6);vec3 atm=vec3(.22,.5,1.)*fr*(.25+1.3*smoothstep(-.3,.6,ndl));
  surf=surf*(1.-fr*.35)+atm;
  col=surf;
 } else {
  float k=d-1.;vec3 dirn=normalize(vec3(q,0.));
  float lit=smoothstep(-.35,.6,dot(dirn,L.xyz*vec3(1,1,0)));
  float g=exp(-k*26.)*.85+exp(-k*7.)*.22+exp(-k*2.2)*.035;
  col=vec3(.2,.48,1.)*g*lit;
 }
 col*=bright;
 col=1.-exp(-col*1.55);col=pow(col,vec3(.92));
 o=vec4(col,1.);}`;

export default function EarthCanvas() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    // A fresh canvas per mount: a context released on unmount can never be reused.
    const canvas = document.createElement("canvas");
    canvas.className = "earth-canvas";
    canvas.setAttribute("aria-hidden", "true");
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
    if (!gl) {
      setFallback(true);
      return;
    }
    host.appendChild(canvas);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
    const lowPower = !!nav.connection?.saveData || (nav.deviceMemory !== undefined && nav.deviceMemory < 4);
    const small = window.innerWidth < 700;
    // Phones, low-power devices and reduced motion: still frames, lighter textures.
    const still = reduce || small || lowPower;
    const light = small || lowPower;

    let disposed = false, raf = 0, last = 0, spin = 0.9, tm = 0;
    let paused = isMotionPaused();
    const loaded = { bm: false, nt: false };

    const mk = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "compile");
      return s;
    };
    let U: Record<string, WebGLUniformLocation | null> = {};
    try {
      const prog = gl.createProgram()!;
      gl.attachShader(prog, mk(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("link");
      gl.useProgram(prog);
      const bf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, bf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const l = gl.getAttribLocation(prog, "p");
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
      U = Object.fromEntries(["res", "geo", "rot", "tilt", "tm", "soft", "bright", "bm", "nt"].map((n) => [n, gl.getUniformLocation(prog, n)]));
    } catch {
      canvas.remove();
      setFallback(true);
      return;
    }

    const draw = () => {
      if (disposed || !loaded.bm || !loaded.nt) return;
      const W = window.innerWidth, H = window.innerHeight, ED = canvas.width / Math.max(1, W);
      const p = getEarthPose();
      const cx = p.x * W, cy = p.y * H, R = p.r * H;
      gl.uniform2f(U.res, canvas.width, canvas.height);
      gl.uniform3f(U.geo, cx * ED, (H - cy) * ED, R * ED);
      gl.uniform1f(U.rot, spin);
      gl.uniform1f(U.tilt, -0.38);
      gl.uniform1f(U.tm, tm);
      gl.uniform1f(U.soft, 1.0);
      gl.uniform1f(U.bright, 1.05);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const running = () => !still && !paused && !document.hidden && !disposed;
    const loop = (now: number) => {
      raf = 0;
      if (!running()) return;
      const dt = Math.min(50, now - (last || now));
      last = now;
      spin += dt * 0.00003;
      tm += dt * 0.001;
      draw();
      raf = requestAnimationFrame(loop);
    };
    const kick = () => {
      if (raf || disposed) return;
      if (running()) { last = 0; raf = requestAnimationFrame(loop); }
      // Still: one frame now (e.g. the pose moved with the scroll).
      else raf = requestAnimationFrame(() => { raf = 0; draw(); });
    };

    const resize = () => {
      const ED = Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.round(window.innerWidth * ED);
      canvas.height = Math.round(window.innerHeight * ED);
      gl.viewport(0, 0, canvas.width, canvas.height);
      kick();
    };

    const load = (key: "bm" | "nt", unit: number, src: string) => {
      const im = new Image();
      im.decoding = "async";
      im.onload = () => {
        if (disposed) return;
        const t = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.uniform1i(U[key], unit);
        loaded[key] = true;
        if (loaded.bm && loaded.nt) canvas.dataset.ready = "1";
        kick();
      };
      im.src = src;
    };

    // Textures after first paint, so the hero copy comes first.
    const start = () => {
      if (disposed) return;
      load("bm", 0, light ? "/images/earth/earth-blue-marble-2048.jpg" : "/images/earth/earth-blue-marble.jpg");
      load("nt", 1, light ? "/images/earth/earth-night-2048.jpg" : "/images/earth/earth-night.jpg");
    };
    const idle = typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(start, { timeout: 1500 }) : window.setTimeout(start, 300);

    resize();
    window.addEventListener("resize", resize);
    const offPose = onEarthPose(kick);
    const offMotion = onMotionChange((v) => { paused = v; kick(); });
    const onVis = () => kick();
    document.addEventListener("visibilitychange", onVis);
    const lost = (e: Event) => { e.preventDefault(); disposed = true; setFallback(true); };
    canvas.addEventListener("webglcontextlost", lost);

    return () => {
      disposed = true;
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idle as number); else clearTimeout(idle as number);
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
      canvas.removeEventListener("webglcontextlost", lost);
      offPose();
      offMotion();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, []);

  if (fallback) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src="/images/hero-earth-poster.jpg" alt="" aria-hidden className="earth-canvas earth-canvas--still" />
    );
  }
  return <div ref={hostRef} aria-hidden className="contents" />;
}
