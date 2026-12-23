/*
 * The 3D flight. One scroll position (0 to 1) drives everything:
 *   0.00 the glass star rises under the headline
 *   0.12 it turns while three words pass behind it and bend in the glass
 *   0.37 it opens and we fly through its centre, from day into night
 *   0.50 four glass panels circle a glowing thread, one for each research area
 *   0.95 the night settles into the sky of the next section
 */
import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, ColorManagement, Group, LinearFilter, LinearSRGBColorSpace, Mesh,
  PerspectiveCamera, PlaneGeometry, Points, Scene, ShaderMaterial, Vector2, WebGLRenderTarget, WebGLRenderer
} from 'three';
import { TAU, arc, clamp, easeInOut, easeOut, lerp, smooth, type P } from './geometry';
import { DOTS, SHAPES, type Dot, type ShapeName } from './shapes';

export type Stage = { progress: () => number; hero: HTMLElement; mission: HTMLElement; head: HTMLElement; areas: HTMLElement[]; words: string[]; shapes: ShapeName[] };

const CAM = 3.8, FOV = 35, HALF = Math.tan(FOV * Math.PI / 360), VIEW = CAM * HALF * 2; // visible height at the star
const STEP = 1.95, DROP = .95, RING = .95;                                                // how the panels are spaced around the thread

/* ---------- the star: every ribbon is a lens-shaped strip between its two edges ---------- */
const strip = (a: P[], b: P[]) => {
  const n = a.length, m = 14, pos: number[] = [], idx: number[] = [], len = [0], thick = 3.9, round = 3.2;
  for (let j = 1; j < n; j++) len.push(len[j - 1] + Math.hypot((a[j][0] + b[j][0] - a[j - 1][0] - b[j - 1][0]) / 2, (a[j][1] + b[j][1] - a[j - 1][1] - b[j - 1][1]) / 2));
  for (const side of [1, -1]) {
    const base = pos.length / 3;
    for (let j = 0; j < n; j++) {
      const end = clamp(Math.min(len[j], len[n - 1] - len[j]) / round), cap = Math.sqrt(1 - (1 - end) ** 2);
      for (let i = 0; i <= m; i++) { const t = .5 - .5 * Math.cos(i / m * Math.PI), z = Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) * thick * cap * side; pos.push(lerp(a[j][0], b[j][0], t) / 71, -lerp(a[j][1], b[j][1], t) / 71, z / 71); }
    }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < m; i++) { const p = base + j * (m + 1) + i, q = p + m + 1; side > 0 ? idx.push(p, q, p + 1, p + 1, q, q + 1) : idx.push(p, p + 1, q, p + 1, q + 1, q); }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
const dense = (p: P[], k: number): P[] => p.flatMap((q, i) => i === p.length - 1 ? [q] : Array.from({ length: k }, (_, s): P => [lerp(q[0], p[i + 1][0], s / k), lerp(q[1], p[i + 1][1], s / k)]));
const pieces = () => {
  const petal = strip(dense([...arc(-18.78, -51.96, 59.76, 0, -71, 14), ...arc(0, -71, 50.8, 25.62, -28.51, 24).slice(1)], 2), dense([...arc(-10.81, -48.51, 44.67, 0, -60.2, 14), ...arc(0, -60.2, 40.27, 17.13, -27.71, 24).slice(1)], 2));
  const arrow = strip([...dense([[-13.94, -23.92], [-9.15, -22.45]], 8).slice(0, -1), ...dense(arc(-9.15, -22.45, 55.23, 10.12, -44.36, 24), 2)], [...dense([[-12.35, -14.96], [-4.74, -11.67]], 8).slice(0, -1), ...dense(arc(-4.74, -11.67, 49.77, 13.09, -36.33, 24), 2)]);
  return [petal, arrow];
};

/* ---------- shaders ---------- */
const QUAD = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,.999,1.);}';
const SKY = `varying vec2 vUv;uniform float aspect,hole,rest,wordsA,wordsY,time;uniform vec2 sun;uniform sampler2D words;
float grain(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 q=(vUv*2.-1.)*vec2(aspect,1.);float y=vUv.y;
 vec3 day=mix(vec3(.925,.925,.970),vec3(.878,.914,.978),smoothstep(0.,.42,y));day=mix(day,vec3(.988,.984,.973),smoothstep(.42,.98,y));
 float d=length((q-sun)*vec2(.8,1.));day=mix(day,vec3(.985,.880,.840),exp(-d*d*1.15)*.75);day=mix(day,vec3(1.,.800,.620),exp(-d*d*3.4)*.85);
 float w=texture2D(words,vUv+vec2(0.,wordsY)).a*wordsA;day=mix(day,vec3(.086,.090,.114),w);
 vec3 night=mix(vec3(.060,.075,.155),vec3(.102,.129,.263),smoothstep(1.,.0,y));float e=length(q-vec2(.35,-.05));
 night+=vec3(.150,.120,.270)*exp(-e*e*1.5)+vec3(.260,.110,.070)*exp(-dot(q-vec2(.2,-1.25),q-vec2(.2,-1.25))*1.5);night=mix(night,vec3(.102,.129,.263),rest);
 float m=1.-smoothstep(hole*.72,hole*1.12+.0001,length(q));vec3 c=mix(day,night,hole>6.?1.:m);
 gl_FragColor=vec4(c+(grain(gl_FragCoord.xy+time)-.5)/170.,1.);}`;

const GLASS_V = 'varying vec3 vN,vP;varying float vH;uniform float level,size;void main(){vN=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;vH=((modelMatrix*vec4(position,1.)).y-level)/size;gl_Position=projectionMatrix*p;}';
const GLASS = `varying vec3 vN,vP;varying float vH;uniform sampler2D back;uniform vec2 res;
vec3 tone(float h){vec3 a=vec3(.950,.500,.200),b=vec3(.640,.290,.360),c=vec3(.310,.270,.640),d=vec3(.110,.200,.600);h=clamp(h*.5+.5,0.,1.);return h<.36?mix(a,b,smoothstep(0.,.36,h)):h<.62?mix(b,c,smoothstep(.36,.62,h)):mix(c,d,smoothstep(.62,1.,h));}
float box(vec3 r,vec3 d,float a,float b){return smoothstep(a,b,dot(r,normalize(d)));}
void main(){vec3 N=normalize(vN),V=normalize(-vP);if(!gl_FrontFacing)N=-N;float nv=clamp(dot(N,V),0.,1.),f=pow(1.-nv,2.6);
 vec2 uv=gl_FragCoord.xy/res,o=-N.xy*(.065+.075*(1.-nv));vec3 b=vec3(texture2D(back,uv+o).r,texture2D(back,uv+o*1.16).g,texture2D(back,uv+o*1.34).b);
 vec3 t=tone(vH+N.y*.22),R=reflect(-V,N);
 vec3 c=b*mix(vec3(1.),t*1.25,.80)+t*.16;                                     // coloured glass over what is behind it
 c=mix(c,t*.42,smoothstep(.62,.05,nv)*.72);                                   // deeper towards the rim
 float key=box(R,vec3(-.55,.78,.45),.80,.97),strip=box(R,vec3(.92,.10,.42),.86,.96),low=box(R,vec3(.15,-.95,.35),.72,1.);
 c+=vec3(1.,.985,.96)*key*.82+vec3(.72,.82,1.)*strip*.45+vec3(1.,.66,.42)*low*.42;
 vec3 film=.5+.5*cos(6.283*(vec3(0.,.33,.67)+nv*1.25+vH*.35));c+=film*f*.34+vec3(.80,.87,1.)*f*f*.55;
 gl_FragColor=vec4(c,1.);}`;

const DUST_V = `attribute float seed;uniform float lift,turn,scale,shift,rise,hole,aspect;varying float vA,vS;varying vec3 vC;
void main(){vec3 p=position;p.y=mod(p.y+lift+6.,12.)-6.;float c=cos(turn),s=sin(turn);p.xz=vec2(p.x*c-p.z*s,p.x*s+p.z*c);p.x+=shift;p.y+=rise;
 vec4 v=modelViewMatrix*vec4(p,1.);float near=clamp(-v.z/2.2,0.,1.);gl_PointSize=(1.+4.6*seed*seed*seed)*scale/max(.4,-v.z);
 vA=(.35+.65*fract(seed*7.3))*near*smoothstep(3.6,1.4,abs(p.y));vS=seed;vC=mix(vec3(.98,.62,.40),vec3(.56,.66,1.),smoothstep(-1.2,1.1,p.y+(fract(seed*13.)-.5)*1.4));gl_Position=projectionMatrix*v;
 vec2 q=gl_Position.xy/gl_Position.w;vA*=smoothstep(0.,.3,hole*.9-length(q*vec2(aspect,1.)))*(aspect>.9?smoothstep(-.35,.05,q.x):smoothstep(-.45,-.1,q.y)*smoothstep(.72,.52,q.y));}`;
const DUST = 'uniform float alpha;varying float vA,vS;varying vec3 vC;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vC+.16,smoothstep(.5,.18,d)*vA*alpha);}';

const PANE_V = 'varying vec2 vUv;varying vec3 vN,vP;void main(){vUv=uv;vN=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*p;}';
const PANE = `varying vec2 vUv;varying vec3 vN,vP;uniform sampler2D back;uniform vec2 res,size;uniform float alpha,front;
void main(){vec2 p=(vUv-.5)*size,q=abs(p)-size*.5+.085;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.085,w=fwidth(d);
 vec2 uv=gl_FragCoord.xy/res,n=normalize(p+1e-4),o=n*smoothstep(-.10,0.,d)*.045;vec3 b=vec3(0.);
 for(int i=0;i<10;i++){float a=float(i)*2.39996,r=sqrt(float(i)+.5)*.0062;b+=texture2D(back,uv-o+vec2(cos(a),sin(a)*1.6)*r).rgb;}b/=10.;
 float nv=abs(dot(normalize(vN),normalize(-vP))),sheen=smoothstep(.25,.0,abs(p.x*.55+p.y-.32))*.05;
 vec3 c=b*1.08+vec3(.070,.080,.145)*(.55+.45*front)+sheen+vec3(.45,.52,.80)*pow(1.-nv,3.)*.35;
 float rim=smoothstep(.0105,.002,abs(d+.006));c+=mix(vec3(1.,.70,.50),vec3(.72,.80,1.),smoothstep(-.5,.5,p.y/size.y*2.))*rim*(.22+.78*smoothstep(-.2,1.,dot(n,normalize(vec2(-.45,.9)))*sign(1.)))*.85;
 gl_FragColor=vec4(c,smoothstep(w,-w,d)*alpha);}`;
const DOT_V = 'attribute vec3 info;uniform float scale;varying float vA,vHot,vY;void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_PointSize=info.x*scale/max(.3,-v.z);vA=info.y;vHot=info.z;vY=position.y;gl_Position=projectionMatrix*v;}';
const DOT = 'uniform float alpha;varying float vA,vHot,vY;void main(){float d=length(gl_PointCoord-.5);vec3 hot=mix(vec3(1.,.62,.36),vec3(.93,.90,1.),smoothstep(-.42,.40,vY));gl_FragColor=vec4(mix(vec3(.62,.67,.90),hot,vHot),smoothstep(.5,.38,d)*vA*alpha);}';

export function start(canvas: HTMLCanvasElement, stage: Stage): () => void {
  ColorManagement.enabled = false;
  const gl = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); gl.outputColorSpace = LinearSRGBColorSpace; gl.autoClear = false; gl.setClearColor(new Color('#fcfbf8'), 1);
  const cam = new PerspectiveCamera(FOV, 1, .01, 40); cam.position.z = CAM;
  const back = new WebGLRenderTarget(4, 4, { depthBuffer: false }), res = { value: new Vector2(1, 1) }, tex = { value: back.texture };

  /* sky, with the three words painted into it so that the glass can bend them */
  const paper = document.createElement('canvas'), words = new CanvasTexture(paper); words.minFilter = words.magFilter = LinearFilter; words.generateMipmaps = false;
  const sky = new ShaderMaterial({ vertexShader: QUAD, fragmentShader: SKY, depthTest: false, depthWrite: false, uniforms: { aspect: { value: 1 }, hole: { value: 0 }, rest: { value: 0 }, wordsA: { value: 0 }, wordsY: { value: 0 }, time: { value: 0 }, sun: { value: new Vector2(0, -.5) }, words: { value: words } } });
  const behind = new Scene(), front = new Scene(), quad = new Mesh(new PlaneGeometry(2, 2), sky); quad.frustumCulled = false; quad.renderOrder = -9; behind.add(quad);

  /* the glowing thread: two strands that weave around each other, and loose dust */
  const M = 3400, dp = new Float32Array(M * 3), ds = new Float32Array(M), r = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  for (let i = 0; i < M; i++) {
    const y = r() * 12 - 6, loose = i % 4 === 0, a = y * TAU / 3 + (i % 2) * Math.PI, w = .19 + .07 * Math.sin(y * TAU / 6), g = () => (r() + r() + r() - 1.5) * .085;
    if (loose) { const q = .3 + r() * 2.7, b = r() * TAU; dp.set([Math.cos(b) * q, y, Math.sin(b) * q], i * 3); } else dp.set([Math.cos(a) * w + g(), y, Math.sin(a) * w + g()], i * 3);
    ds[i] = r();
  }
  const dg = new BufferGeometry(); dg.setAttribute('position', new BufferAttribute(dp, 3)); dg.setAttribute('seed', new BufferAttribute(ds, 1));
  const dust = new ShaderMaterial({ vertexShader: DUST_V, fragmentShader: DUST, transparent: true, depthWrite: false, depthTest: false, uniforms: { lift: { value: 0 }, turn: { value: 0 }, scale: { value: 1 }, shift: { value: 0 }, rise: { value: 0 }, hole: { value: 0 }, aspect: { value: 1 }, alpha: { value: 0 } } });
  const thread = new Points(dg, dust), thread2 = new Points(dg, dust); thread.frustumCulled = thread2.frustumCulled = false; behind.add(thread); thread2.renderOrder = 50; front.add(thread2);

  /* the star */
  const glass = new ShaderMaterial({ vertexShader: GLASS_V, fragmentShader: GLASS, transparent: true, uniforms: { back: tex, res, level: { value: 0 }, size: { value: 1 } } });
  const star = new Group(), geo = pieces(), parts = Array.from({ length: 16 }, (_, i) => { const spin = new Group(), m = new Mesh(geo[i % 2], glass); m.renderOrder = 90; spin.rotation.z = -(i >> 1) * TAU / 8; spin.add(m); star.add(spin); return m; });
  front.add(star);

  /* the four panels */
  const size = new Vector2(1.42, 1.22), pg = new PlaneGeometry(size.x, size.y), ring = new Group(); front.add(ring);
  const panels = stage.shapes.map((name, k) => {
    const hold = new Group(), pane = new ShaderMaterial({ vertexShader: PANE_V, fragmentShader: PANE, transparent: true, depthWrite: false, depthTest: false, side: 2, uniforms: { back: tex, res, size: { value: size }, alpha: { value: 0 }, front: { value: 0 } } });
    const dots = new ShaderMaterial({ vertexShader: DOT_V, fragmentShader: DOT, transparent: true, depthWrite: false, depthTest: false, uniforms: { scale: { value: 1 }, alpha: { value: 0 } } });
    const g = new BufferGeometry(), pos = new BufferAttribute(new Float32Array(DOTS * 3), 3), info = new BufferAttribute(new Float32Array(DOTS * 3), 3); g.setAttribute('position', pos); g.setAttribute('info', info);
    const sheet = new Mesh(pg, pane), pts = new Points(g, dots); pts.frustumCulled = false; hold.add(sheet, pts); hold.rotation.y = k * STEP; hold.position.set(Math.sin(k * STEP) * RING, -k * DROP, Math.cos(k * STEP) * RING); ring.add(hold);
    return { name, pane, dots, sheet, pts, pos, info, z: 0, fresh: false };
  });
  const fill = (p: typeof panels[number], t: number) => {
    const d = {} as Dot; for (let i = 0; i < DOTS; i++) { SHAPES[p.name](i, t, d); p.pos.setXYZ(i, d.x * .5, -d.y * .5, .02 + d.hot * .1); p.info.setXYZ(i, d.r, d.a, d.hot); } p.pos.needsUpdate = p.info.needsUpdate = true; p.fresh = true;
  };

  let W = 0, H = 0, quality = 1, phone = false, aspect = 1, under = 0;
  const paint = () => {                                                       // set the three words at true size, in the page's own typeface
    const d = Math.min(2, window.devicePixelRatio || 1), g = paper.getContext('2d')!; paper.width = Math.round(W * d); paper.height = Math.round(H * d);
    const low = !phone && H < 520, fs = phone ? Math.min(W * .195, H * .115) : low ? H * .165 : Math.min(W * .128, H * .235), x = Math.max(20, W * .05), y0 = phone ? H * .13 : low ? H * .18 : (H - fs * .93 * 3) / 2 + fs * .02;
    g.scale(d, d); g.font = `400 ${fs}px Newsreader, Georgia, serif`; g.textBaseline = 'alphabetic'; if ('letterSpacing' in g) (g as { letterSpacing: string }).letterSpacing = `${-fs * .045}px`;
    stage.words.forEach((w, i) => g.fillText(w, x, y0 + fs * (.78 + i * .93))); words.dispose(); words.needsUpdate = true;
  };
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; const fresh = w !== W || h !== H; W = w; H = h; aspect = w / h; phone = aspect < .9;
    gl.setPixelRatio(Math.min(phone ? 2 : 1.75, window.devicePixelRatio || 1) * quality); gl.setSize(w, h, false); gl.getDrawingBufferSize(res.value); back.setSize(Math.ceil(res.value.x / 2), Math.ceil(res.value.y / 2));
    cam.aspect = aspect; cam.updateProjectionMatrix(); sky.uniforms.aspect.value = dust.uniforms.aspect.value = aspect; if (fresh) { paint(); under = VIEW / 2 - (stage.hero.offsetTop + stage.hero.offsetHeight + h * .055) / h * VIEW; }   // where the headline ends, so the star can rise just below it
  };

  const look = { x: 0, y: 0, tx: 0, ty: 0 }, move = (e: PointerEvent) => { if (e.pointerType === 'mouse') { look.tx = e.clientX / window.innerWidth * 2 - 1; look.ty = e.clientY / window.innerHeight * 2 - 1; } };
  const show = (e: HTMLElement, a: number, y: number) => { e.style.opacity = a.toFixed(3); e.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`; };

  let raf = 0, seen = true, p = stage.progress(), before = 0, born = 0, slow = 0, count = 0;
  const frame = (now: number) => {
    raf = 0; if (!seen) return; raf = requestAnimationFrame(frame); if (!W) resize(); if (!W) return;
    born ||= now; const dt = Math.min(.05, before ? (now - before) / 1000 : .016), gapMs = now - before; before = now; const t = (now - born) / 1000;
    if (gapMs < 200 && t > 1) { slow += gapMs; if (++count === 45) { if (slow / 45 > 23 && quality > .56) { quality *= .82; resize(); } slow = count = 0; } }   // keep it smooth on modest graphics cards
    p += (stage.progress() - p) * (1 - Math.exp(-dt * 7)); look.x += (look.tx - look.x) * .05; look.y += (look.ty - look.y) * .05;

    const vw = VIEW * aspect, S = Math.min(phone ? .56 : .80, vw * (phone ? .47 : .40)), side = smooth(.07, .17, p), centre = smooth(.31, .39, p), fly = clamp((p - .37) / .13), arrive = easeOut(t / 2.3);
    const sx = lerp(lerp(0, phone ? .06 : vw * .235, side), 0, centre), sy = lerp(lerp(Math.max(-VIEW / 2, under - S), phone ? -.12 : 0, side), 0, centre), sz = fly ** 2.4 * 4.35, scale = S * lerp(1, lerp(phone && H < 740 ? .68 : .86, .86, centre), side);
    const open = (1 - arrive) * .9 + fly ** 1.5 * .30, dist = CAM - sz;
    star.visible = p < .505; star.position.set(sx, sy, sz); star.scale.setScalar(scale);
    const calm = 1 - centre; star.rotation.set(calm * (-.30 + .16 * side + look.y * .16), easeInOut((p - .06) / .31) * TAU + calm * (Math.sin(t * .45) * .20 + look.x * .30), t * .035 + (1 - arrive) * -1.3 + fly * .9);
    parts.forEach((m, i) => { const late = clamp(open - (1 - arrive) * (i % 8) * .03, 0, 9), a = i % 2; m.position.set(0, late * (a ? .72 : 1), (a ? -1 : 1) * late * .5 * (1 - fly * .7)); m.rotation.set(late * (a ? .9 : -.7) * (1 - fly * .6), late * .5 * (1 - fly), 0); });
    glass.uniforms.level.value = sy; glass.uniforms.size.value = scale;

    const u = sky.uniforms, inside = smooth(.375, .425, p); u.hole.value = p > .497 ? 9 : inside * (.15 + open) * scale / (Math.max(.02, dist) * HALF); dust.uniforms.hole.value = u.hole.value; u.time.value = t % 10;
    u.sun.value.set(sx / VIEW * 2, sy / VIEW * 2 - .12 * (1 - side)); u.wordsA.value = smooth(.11, .18, p) * (1 - smooth(.335, .385, p)); u.wordsY.value = (1 - easeOut((p - .10) / .13)) * .34 - smooth(.30, .39, p) * .10; u.rest.value = smooth(.88, 1, p);

    /* night: turn the ring so that each panel comes to the front and rests there */
    const run = clamp((p - .555) / .415) * 3, whole = Math.min(2, Math.floor(run)), q = p < .555 ? -(1 - smooth(.47, .555, p)) * .75 : whole + smooth(.24, .82, run - whole), night = smooth(.49, .55, p);
    const fit = Math.min(1, VIEW * (CAM - RING) / CAM * aspect * (phone ? .86 : .52) / size.x), axis = phone ? 0 : vw * .17, high = (phone ? .30 : 0);
    ring.visible = night > 0; ring.position.set(axis, q * DROP * fit + high, 0); ring.scale.setScalar(fit); ring.rotation.set(0, -q * STEP + look.x * .10, 0); ring.updateMatrixWorld();
    dust.uniforms.lift.value = q * DROP * 1.35 + t * .035; dust.uniforms.turn.value = -q * STEP * .8 + t * .06; dust.uniforms.shift.value = axis; dust.uniforms.rise.value = high * .4; dust.uniforms.scale.value = res.value.y / 150; dust.uniforms.alpha.value = smooth(.42, .48, p) * (1 - smooth(.92, 1, p));
    thread2.visible = thread.visible = p > .42;
    panels.forEach((n, k) => {
      const z = Math.cos((k - q) * STEP), near = 1 - clamp(Math.abs(k - q)), a = night * smooth(1.75, .9, Math.abs(k - q)) * (z < 0 ? .55 : 1); n.z = z; const vis = a > .01; n.sheet.visible = n.pts.visible = vis;
      n.sheet.renderOrder = z < 0 ? 20 + z * 10 : 60 + z * 10; n.pts.renderOrder = n.sheet.renderOrder + .1; n.pane.uniforms.alpha.value = a; n.pane.uniforms.front.value = near; n.dots.uniforms.alpha.value = a * lerp(.35, 1, near); n.dots.uniforms.scale.value = res.value.y * .0255 * fit;
      if (vis && (near > .02 || !n.fresh)) fill(n, t);
    });

    gl.setRenderTarget(back); gl.clear(); gl.render(behind, cam); gl.setRenderTarget(null); gl.clear(); thread.visible = false; gl.render(behind, cam); gl.render(front, cam);

    const lift = H * .5; stage.hero.style.visibility = p > .085 ? 'hidden' : ''; show(stage.hero, 1 - smooth(.02, .085, p), -smooth(0, .11, p) * lift * .6); show(stage.mission, smooth(.16, .21, p) * (1 - smooth(.325, .365, p)), (1 - smooth(.15, .22, p)) * 46 - smooth(.32, .38, p) * 46);
    show(stage.head, smooth(.51, .56, p), 0); stage.areas.forEach((e, k) => { const d = q - k; show(e, night * (1 - smooth(.14, .46, Math.abs(d))), -d * 90); });
  };
  const wake = () => { if (!raf && seen) { before = 0; raf = requestAnimationFrame(frame); } };
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }), ro = new ResizeObserver(resize); io.observe(canvas); ro.observe(canvas);
  window.addEventListener('pointermove', move, { passive: true }); resize(); document.fonts?.load('400 100px Newsreader').then(() => { W = 0; resize(); }, () => {}); wake();

  return () => {
    seen = false; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); window.removeEventListener('pointermove', move);
    [dg, pg, quad.geometry, ...geo, ...panels.map(n => n.pts.geometry)].forEach(g => g.dispose()); [sky, dust, glass, ...panels.flatMap(n => [n.pane, n.dots])].forEach(m => m.dispose()); words.dispose(); back.dispose(); gl.dispose();
  };
}
