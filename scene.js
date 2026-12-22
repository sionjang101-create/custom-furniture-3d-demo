import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { T, boxH, slides, slideLen, legX, doorAt, kickIn, hang2 } from './price.js';
const M = .001, V = (x, y, z) => new THREE.Vector3(x, y, z);
const hash = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const ACCENT = 0x1d4ed8;

// 드리우는 그림자는 쓰지 않는다. 칸 안쪽과 벽·바닥에 닿는 곳만 위치로 계산해 은은하게 어둡게 한다.
// 카메라와 상관없는 값이라 화면을 돌려도 반짝이지 않는다.
const SHADE = {
  pars: `uniform vec4 uBox;uniform vec4 uCell;uniform vec4 uGrid;uniform vec4 uPot;
float shade(vec3 w,vec3 n){
  float W=uBox.x,y0=uBox.y,y1=uBox.z,D=uBox.w,o=1.;vec3 a=abs(n);
  if(abs(w.x)<W-.001&&w.y>y0+.001&&w.y<y1-.001&&w.z<D-.0004&&w.z>-.004){
    float cw=uCell.x,rh=uCell.y,t=uCell.z,x=w.x+W-t;if(x>uGrid.x)x-=t;
    float y=w.y-y0-t,px=cw+t,py=rh+t,lx=x-floor((x+t*.5)/px)*px,ly=y-floor((y+t*.5)/py)*py,d=D-w.z;
    float l=clamp(min(lx,cw-lx),0.,1.),u=clamp(rh-ly,0.,1.),f=clamp(ly,0.,1.),b=clamp(w.z-.006,0.,1.);
    o=1./(1.+pow(d/min(cw,rh)*1.0,1.4));
    o*=1.-(1.-a.x)*.30*exp(-l/.035);
    o*=1.-(1.-a.y)*(.42*exp(-u/.085)+.28*exp(-f/.03));
    o*=1.-(1.-a.z)*.30*exp(-b/.04);
    o=mix(1.,o,smoothstep(0.,.03,d));
  }else if(w.y<.02&&n.y>.5){
    vec2 q=max(vec2(abs(w.x-.02)-W,w.z-D),0.);float g=y0,e=length(q),k=exp(-g/.34);
    o=1.-k*(.50*exp(-e/(.05+g*.5))+.22*exp(-e/.30));
    float p=length(w.xz-uPot.xy)/max(uPot.z,.001);o*=1.-uPot.w*.55*exp(-p*p*1.1);
  }else if(w.z<.016&&n.z>.5){
    vec2 q=max(vec2(abs(w.x-.03)-W,abs(w.y+.02-(y0+y1)*.5)-(y1-y0)*.5),0.);float e=length(q);
    o=1.-.36*exp(-e/.045)-.18*exp(-e/.24);
  }
  if(w.z<.016||w.y<.02)o*=mix(.80,1.16,exp(-dot((w.xy-vec2(-1.1,1.55))*vec2(.36,.5),(w.xy-vec2(-1.1,1.55))*vec2(.36,.5))));
  return o;
}
`,
  use: `{ mat3 vr = transpose( mat3( viewMatrix ) ); float so = shade( vr * ( - vViewPosition - viewMatrix[ 3 ].xyz ), vr * normalize( vNormal ) );
  reflectedLight.directDiffuse *= so; reflectedLight.directSpecular *= so; reflectedLight.indirectDiffuse *= mix( so, 1., .12 ); reflectedLight.indirectSpecular *= so; }
#include <aomap_fragment>` };

export class Stage {
  constructor(box, { pick, hover, ready }) {
    this.box = box; this.cb = { pick, hover };
    const R = this.R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.ub = { uBox: { value: new THREE.Vector4(1, 0, 1, .3) }, uCell: { value: new THREE.Vector4(.4, .3, .018, 0) }, uGrid: { value: new THREE.Vector4(99, 0, 0, 0) }, uPot: { value: new THREE.Vector4(0, 0, .2, 0) } };
    R.toneMapping = THREE.AgXToneMapping; R.toneMappingExposure = 1.98;
    box.prepend(R.domElement); this.cv = R.domElement; this.cv.setAttribute('aria-hidden', 'true');
    this.scene = new THREE.Scene(); this.over = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(26, 1, .1, 40);
    this.small = matchMedia('(pointer:coarse)').matches || innerWidth < 800;
    this.max = 32; this.spp = 2; this.n = 0; this.open = 0; this.moving = []; this.props = true;
    this.texs(); this.room(); this.accum(); this.models(ready);
    const C = this.ctl = new OrbitControls(this.cam, this.cv);
    Object.assign(C, { enablePan: false, enableDamping: true, dampingFactor: .08, minPolarAngle: 1.05, maxPolarAngle: 1.56, minAzimuthAngle: -.95, maxAzimuthAngle: .95, rotateSpeed: .55, zoomSpeed: .6 });
    this.cv.style.touchAction = 'pan-y';
    C.addEventListener('change', () => this.dirty());
    this.cells = new THREE.Group(); this.cells.visible = false; this.over.add(this.cells);
    this.ray = new THREE.Raycaster(); this.pointer();
    new ResizeObserver(() => this.size()).observe(box); this.size();
    this.cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.dead = true; box.classList.add('lost'); });
    let vis = true; new IntersectionObserver(e => { vis = e[0].isIntersecting; }).observe(box);
    this.last = 0; const loop = t => { requestAnimationFrame(loop); if (vis && !document.hidden && !this.dead) this.tick(t); }; requestAnimationFrame(loop);
  }
  dirty() { this.n = 0; this.move = true; }
  // 느린 기기에서는 움직이는 동안만 낮은 해상도로 그린다
  res(q) { if (this.q === q) return; this.q = q; const w = Math.round(this.W * q), h = Math.round(this.H * q); this.lv.viewport.set(0, 0, w, h); this.lv.scissor.set(0, 0, w, h); this.fin.uniforms.s.value.set(w / this.W, h / this.H); }

  texs() {
    const L = new THREE.TextureLoader(), an = Math.min(8, this.R.capabilities.getMaxAnisotropy());
    // 참나무·호두나무 결은 그 마감을 고를 때만 받는다(첫 화면을 빨리 띄우려고)
    this.texP = []; this.lz = {}; const LZ = new Set(['oak', 'walnut']);
    const t = (f, c) => { const base = f.split('_')[0]; let x; if (LZ.has(base)) { x = new THREE.Texture(); (this.lz[base] ??= []).push([x, f]); } else { let ok; this.texP.push(new Promise(r => ok = r)); x = L.load('tex/' + f + '.jpg', () => { ok(); this.dirty(); }, undefined, () => ok()); } x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = an; if (c) x.colorSpace = THREE.SRGBColorSpace; return x; };
    const std = o => { const m = new THREE.MeshStandardMaterial(o); m.onBeforeCompile = h => { Object.assign(h.uniforms, this.ub); h.fragmentShader = h.fragmentShader.replace('void main() {', SHADE.pars + 'void main() {').replace('#include <aomap_fragment>', SHADE.use); }; m.customProgramCacheKey = () => 'shade'; return m; }, wood = n => std({ map: t(n, 1), normalMap: t(n + '_n'), roughnessMap: t(n + '_r'), roughness: 1, normalScale: new THREE.Vector2(.8, .8), envMapIntensity: .6 });
    this.std = std;
    const wn = t('wall_n'); wn.wrapS = wn.wrapT = THREE.RepeatWrapping;
    const pn = wn.clone(); pn.repeat.set(3, 3);
    const paint = (c, e = .6, r = .62) => std({ color: c, roughness: r, normalMap: pn, normalScale: new THREE.Vector2(.05, .05), envMapIntensity: e });
    const b = wood('birch'), edge = std({ map: t('ply_edge', 1), roughness: .72, envMapIntensity: .5 });
    this.mat = { birch: [b, edge], oak: [wood('oak')], walnut: [wood('walnut')], chalk: [paint(0xd9d8d2)], ink: [paint(0x1c1f22, 1.5, .5)] };
    this.mat.walnut[0].color.set(0xd2c4bb); this.seam = { oak: 0x9a7a55, walnut: 0x3a251a }; for (const k in this.seam) this.seam[k] = std({ color: this.seam[k], roughness: .8 });
    for (const m of [this.mat.oak, this.mat.walnut, this.mat.chalk, this.mat.ink]) m[1] = m[0];
    this.inner = b; this.brass = std({ color: 0xb98f4e, metalness: 1, roughness: .3 }); this.cupM = std({ color: 0x8d8a84, metalness: .4, roughness: .42, envMapIntensity: 1.3 }); this.zinc = std({ color: 0xd8d4cc, metalness: .4, roughness: .33, envMapIntensity: 1.6 }); this.steel = std({ color: 0x1b1d1f, metalness: .7, roughness: .45 });
    this.dark = std({ color: 0x0c0c0d, roughness: 1 });
    const fl = t('floor', 1); fl.wrapS = fl.wrapT = THREE.RepeatWrapping; const fr = [t('floor_n'), t('floor_r')]; for (const q of [fl, ...fr]) q.repeat.set(16 / 1.7, 9 / 1.7);
    this.floorM = std({ map: fl, normalMap: fr[0], roughnessMap: fr[1], roughness: .85, normalScale: new THREE.Vector2(.7, .7), envMapIntensity: .8 });
    const w2 = wn.clone(); w2.repeat.set(3.2, 1.5); this.wallM = std({ color: 0xc3c2be, roughness: .93, normalMap: w2, normalScale: new THREE.Vector2(.28, .28), envMapIntensity: .35 });
    this.rugM = std({ color: 0xfff0dc, map: t('rug', 1), normalMap: t('rug_n'), normalScale: new THREE.Vector2(1.1, 1.1), roughness: 1, envMapIntensity: .35 });
    this.trim = std({ color: 0xc9cdce, roughness: .6 });
  }

  room() {
    const S = this.scene, add = (g, m, x, y, z, c = 1) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.receiveShadow = true; o.castShadow = !!c; S.add(o); return o; };
    add(new THREE.PlaneGeometry(16, 5), this.wallM, 0, 2.5, 0, 0);
    const f = add(new THREE.PlaneGeometry(16, 9), this.floorM, 0, 0, 4.5, 0); f.rotation.x = -Math.PI / 2;
    add(new THREE.BoxGeometry(16, .07, .014), this.trim, 0, .035, .007);
    const rg = add(new RoundedBoxGeometry(2.5, .011, 1.5, 2, .005), this.rugM, .05, .0055, 1.42); this.rug = rg;
    const ru = rg.geometry.attributes; for (let i = 0; i < ru.uv.count; i++) ru.uv.setXY(i, ru.position.getX(i) / .42, ru.position.getZ(i) / .42);
    S.background = new THREE.Color(0xc3c2be);
    // 반사와 은은한 채움: 창이 있는 밝은 방을 만들어 한 번 구워 쓴다
    const e = new THREE.Scene(), q = (w, h, c, i, x, y, z, ry = 0, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); e.add(m); };
    q(12, 6, 0x9a9fa2, .5, 0, 2, -3); q(12, 6, 0x8d9296, .32, 0, 2, 6); q(12, 12, 0x8a6f52, .42, 0, -1, 1.5, 0, Math.PI / 2); q(12, 12, 0xc4c9cc, .6, 0, 4.5, 1.5, 0, Math.PI / 2); q(10, 6, 0x9a9fa2, .5, 5, 2, 1.5, Math.PI / 2); q(10, 6, 0x9a9fa2, .4, -5, 2, 1.5, Math.PI / 2);
    q(1.5, 3, 0xeaf2ff, 9, -4.9, 2, 1, Math.PI / 2); q(1.5, 3, 0xeaf2ff, 9, -4.9, 2, 3.2, Math.PI / 2); q(3, 1.2, 0xfff4e6, 3, 2, 3.2, 5.9);
    const pm = new THREE.PMREMGenerator(this.R); S.environment = pm.fromScene(e, .03).texture; S.environmentIntensity = .42; pm.dispose();
    const dl = (c, i, d) => { const l = new THREE.DirectionalLight(c, i); l.position.copy(d); S.add(l); };
    dl(0xffead4, 2.6, V(-1.15, .98, 1.28)); dl(0xe4ecf6, .95, V(.9, .7, 1.4));
  }

  need(k) { const a = this.lz?.[k]; if (!a) return; delete this.lz[k]; const IL = new THREE.ImageLoader(); for (const [x, f] of a) IL.load('tex/' + f + '.jpg', img => { x.image = img; x.needsUpdate = true; this.dirty(); }); }
  models(ready) {
    const L = new GLTFLoader(); this.prop = {}; const g = this.propG = new THREE.Group(); this.scene.add(g);
    const ld = (k, h) => L.loadAsync(`models/${k}/${k}_1k.gltf`).then(r => { const o = r.scene, b = new THREE.Box3().setFromObject(o), s = h / (b.max.y - b.min.y); o.scale.setScalar(s); o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.material.envMapIntensity = .6; if (/pot$/i.test(m.material.name) || /_pot/i.test(m.material.name)) { m.material.map = null; m.material.color.set(0xcfccc4); m.material.roughness = .9; m.material.metalness = 0; m.material.needsUpdate = true; } ;(this.mn ??= []).push(m.material.name); if (m.material.alphaTest || m.material.transparent) { m.material.transparent = false; m.material.alphaTest = .5; } } }); const w = new THREE.Group(); o.position.set(-(b.max.x + b.min.x) / 2 * s, -b.min.y * s, -(b.max.z + b.min.z) / 2 * s); w.add(o); w.visible = false; g.add(w); this.prop[k] = w; }).catch(() => {});
    // 화분과 화병은 뒤에서 받는다. 첫 화면은 방과 가구 결만 받으면 바로 띄운다
    Promise.all(this.texP).then(() => requestAnimationFrame(() => ready?.()));
    Promise.all([ld('potted_plant_02', .68), ld('ceramic_vase_01', .27)]).then(() => { this.place(); this.dirty(); });
  }
  place() {
    if (!this.s) return;
    if (!this.tv) { const g = this.tv = new THREE.Group(), bk = this.std({ color: 0x0b0c0d, roughness: .16, metalness: 0, envMapIntensity: 1.1 }), add = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, .004), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); }; add(1.228, .706, .028, 0, .413, 0, bk); for (const x of [-.4, .4]) { add(.02, .07, .02, x, .035, -.005, this.steel); add(.03, .008, .22, x, .004, .01, this.steel); } this.propG.add(g); }
    { const q = this.s, on = this.props && q.h <= 700 && q.w >= 1500 && q.base !== 'wall'; this.tv.visible = on; this.tv.position.set(on && q.w >= 1800 ? .12 : 0, q.h * M, q.d * M * .45); this.hasTv = on; } const s = this.s, P = this.prop, put = (k, on, ...a) => { const o = P[k]; if (!o) return; o.visible = on && this.props; o.position.set(a[0], a[1], a[2]); o.rotation.y = a[3]; };
    const half = s.w * M / 2; this.ub.uPot.value.set(half + .38, .3, .25, P.potted_plant_02 && this.props && this.cam.aspect >= 1 ? 1 : 0); this.rug.visible = this.props && s.type !== 'closet'; this.rug.scale.x = Math.min(1.15, Math.max(.8, s.w / 2000)); put('potted_plant_02', this.cam.aspect >= 1, half + .38, 0, .3, 2.2); put('ceramic_vase_01', s.h < 1500 && (!this.hasTv || s.w >= 1800), -half + (this.hasTv ? .2 : Math.min(.34, half * .4)), s.h * M + this.lift, s.d * M * .5, .3);
  }

  // 널 한 장: 모서리를 1.2mm 굴리고, 결 방향에 맞춰 실제 크기로 무늬를 편다. grain: 결이 흐르는 축
  board(w, h, d, grain, seed, r = .0012, oy = 0) {
    const key = [w, h, d].map(v => v.toFixed(4)).join() + grain, gm = this.gc.get(key) ?? (() => { const a = new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 3, h / 3, d / 3)); this.gc.set(key, a); return a; })();
    const g = gm.clone(), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, [su, sv] = this.sc, ou = hash(seed) * 2, ov = hash(seed + 5) * 2 + oy / sv, th = Math.min(w, h, d);
    for (const gr of g.groups) for (let i = gr.start; i < gr.start + gr.count; i++) {
      const ax = gr.materialIndex >> 1, q = [p.getX(i), p.getY(i), p.getZ(i)], o = [0, 1, 2].filter(k => k !== ax), dims = [w, h, d];
      const isEdge = dims[o[0]] <= th * 1.01 || dims[o[1]] <= th * 1.01;
      if (isEdge && this.ply) { const a = dims[o[0]] <= th * 1.01 ? o[0] : o[1], b = a === o[0] ? o[1] : o[0]; uv.setXY(i, q[b] / .6 + ou, q[a] / th + .5); }
      else { const gi = 'xyz'.indexOf(grain), al = o.includes(gi) ? gi : o[0], ac = o[0] === al ? o[1] : o[0]; uv.setXY(i, q[ac] / su + ou, q[al] / sv + ov); }
    }
    const dims = [w, h, d]; for (const gr of g.groups) { const ax = gr.materialIndex >> 1, o = [0, 1, 2].filter(k => k !== ax); gr.materialIndex = o.some(k => dims[k] <= th * 1.01) ? 1 : 0; }
    return g;
  }
  // 손잡이 구멍을 실제로 뚫은 앞판
  holed(w, h, t, hx, hy, seed, oy) {
    const b = .0018, W = w / 2 - b, H = h / 2 - b, sh = new THREE.Shape([[-W, -H], [W, -H], [W, H], [-W, H]].map(p => new THREE.Vector2(...p))), q = new THREE.Path(); q.absarc(hx, hy, .0175 + b, 0, Math.PI * 2, true); sh.holes.push(q);
    const g = new THREE.ExtrudeGeometry(sh, { depth: t - 2 * b, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 40 }); g.translate(0, 0, -t / 2 + b);
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, [su, sv] = this.sc, ou = hash(seed) * 2, ov = hash(seed + 5) * 2 + oy / sv;
    for (const gr of g.groups) for (let i = gr.start; i < gr.start + gr.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (gr.materialIndex === 1 && this.ply) uv.setXY(i, (Math.abs(n.getX(i)) > .7 ? y : x) / .6 + ou, z / t + .5); else { if (gr.materialIndex !== 1) uv.setXY(i, x / su + ou, y / sv + ov); else if (Math.hypot(x - hx, y - hy) < .02) uv.setXY(i, z / su + ou, (Math.atan2(y - hy, x - hx) * .0155) / sv + ov); else uv.setXY(i, z / su + ou + .37, (Math.abs(n.getX(i)) > .7 ? y : x) / sv + ov + .21); } }
    return g;
  }
  front(w, h, t, x, y, z, to, seed, oy, hole) { const g = hole ? this.holed(w, h, t, hole[0], hole[1], seed, oy) : this.board(w, h, t, 'y', seed, .0012, oy), o = new THREE.Mesh(g, this.cur); o.position.set(x, y, z); to.add(o);
    // 앞면을 두르는 얇은 마감 띠의 이음선
    const sm = this.seam[this.s.mat]; if (sm) for (const [a, b, c, d] of [[w - .004, .0005, 0, h / 2 - .0022], [w - .004, .0005, 0, .0022 - h / 2], [.0005, h - .004, w / 2 - .0022, 0], [.0005, h - .004, .0022 - w / 2, 0]]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(a, b), sm); l.position.set(x + c, y + d, z + t / 2 + .00008); to.add(l); } }
  mesh(w, h, d, x, y, z, grain, to, mat = this.cur, seed = this.sd++) { const o = new THREE.Mesh(this.board(w, h, d, grain, seed), mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; }

  build(s, p) {
    if (this.busy) { this.later = [s, p]; return; }
    this.need(s.mat); this.s = s; this.p = p; this.gc = new Map(); this.sd = 1; this.jar = 0; this.bk = 0; this.ply = s.mat === 'birch'; this.cur = this.mat[s.mat]; this.sc = { birch: [1, 1], oak: [1.83, 1.83], walnut: [1.8, 1.8] }[s.mat] ?? [.6, 1.8];
    const old = this.cab; this.cab = new THREE.Group(); this.scene.add(this.cab); if (old) { this.scene.remove(old); old.traverse(o => o.geometry?.dispose()); }
    const G = this.cab, W = s.w * M, D = s.d * M, t = T * M, hb = p.hb * M, hc = p.hc * M, H = s.h * M, cw = p.cw * M, rh = p.rh * M, X = x => x * M - W / 2, e = .0004;
    const lift = s.base === 'wall' ? Math.max(.35, Math.min(1.05, 1.95 - H)) : 0; G.position.y = lift; G.position.z = -.002; this.lift = lift;
    // 붙박이장은 벽과 벽 사이, 천장 아래에 짜 넣은 모습으로: 양옆 벽, 천장, 천장 틈을 막는 마감판(휠라)
    if (s.type === 'closet') { this.nicheM ??= this.std({ color: 0xebe9e4, roughness: .92, envMapIntensity: .5 }); const C = (s.h <= 2270 ? 2300 : s.h + 30) * M, fz = D + (s.slide ? .09 : t + .004), bx = (w, h, d, x, y, z, m, sh = true) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; G.add(o); return o; };
      for (const k of [-1, 1]) bx(.12, C, fz, k * (W / 2 + .06), C / 2, fz / 2, this.nicheM);
      this.ceilM ??= this.std({ color: 0xe6e4df, emissive: 0xb9b7b1, emissiveIntensity: .55, roughness: .95, envMapIntensity: .2 }); { const c = new THREE.Mesh(new THREE.PlaneGeometry(W + 8, 9), this.ceilM); c.rotation.x = Math.PI / 2; c.position.set(0, C, 4.5); c.receiveShadow = true; G.add(c); } // 아래에서만 보이는 천장: 카메라가 위로 가면 사라진다
      if (C - H > .004) this.mesh(W - .004, C - H - .002, t, 0, H + (C - H) / 2, D + t / 2 + .0015, 'x', G); }
    this.ub.uBox.value.set(W / 2, lift + hb, lift + hb + hc, D); this.ub.uCell.value.set(cw, rh, t, 0); this.ub.uGrid.value.x = p.split ? (p.xs[p.at] - T) * M - t * 1.5 : 99;
    const was = new Map(this.moving.map(m => [m.k, m.v])); this.moving = [];
    const ends = p.split ? [[0, p.xs[p.at - 1] + p.cw + T], [p.xs[p.at] - T, s.w]] : [[0, s.w]];
    for (const [a, b] of ends) {
      const x0 = X(a), x1 = X(b), L = x1 - x0;
      for (const x of [x0 + t / 2, x1 - t / 2]) this.mesh(t - e, hc, D, x, hb + hc / 2, D / 2, 'y', G);
      for (const y of [hb + t / 2, hb + hc - t / 2]) this.mesh(L - 2 * t - e, t, D - .0006, (x0 + x1) / 2, y, D / 2, 'x', G);
      this.mesh(L - .012, hc - .012, .006, (x0 + x1) / 2, hb + hc / 2, .006, 'y', G);
    }
    for (let c = 1; c < s.cols; c++) if (!(p.split && c === p.at)) this.mesh(t, hc - 2 * t, D - .006, X(p.xs[c]) - t / 2, hb + hc / 2, (D - .006) / 2, 'y', G);
    for (let r = 0; r < s.rows - 1; r++) for (let c = 0; c < s.cols; c++) this.mesh(cw - e, t, D - .0066, X(p.xs[c]) + cw / 2, p.ys[r] * M - t / 2, (D - .0066) / 2 + .006, 'x', G);
    if (s.base === 'plinth') { const kw = W - kickIn(s) * M; this.mesh(kw, .06, t, 0, .03, D - .05, 'x', G); this.mesh(kw, .06, t, 0, .03, .05, 'x', G); const ms = p.split ? 2 : 1, wl = kw / ms, nb = Math.max(1, Math.ceil(wl * 1000 / 600)); for (let k = 0; k < ms; k++) for (let i = 0; i <= nb; i++) this.mesh(t, .06, D - .118, -kw / 2 + k * wl + .009 + (wl - .018) * i / nb, .03, D / 2, 'z', G); }
    if (s.base === 'leg') { const xs = legX(s, p).map(v => v * M - W / 2), lg = new THREE.CylinderGeometry(.011, .009, .146, 20); for (const x of xs) for (const z of [.07, D - .07]) { const o = new THREE.Mesh(lg, this.steel); o.position.set(x, .073, z); o.castShadow = true; G.add(o); const c = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .004, 24), this.steel); c.position.set(x, .148, z); G.add(c); } }
    // 칸
    this.cells.clear(); this.cells.position.copy(G.position); this.hit = [];
    for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) {
      const k = s.cells[r][c], cx = X(p.xs[c]) + cw / 2, y0 = p.ys[r] * M, cy = y0 + rh / 2, id = r + ',' + c;
      const hb_ = new THREE.Mesh(new THREE.BoxGeometry(cw + t, rh + t, D * .25), new THREE.MeshBasicMaterial()); hb_.position.set(cx, cy, D * .88); hb_.userData = { r, c }; this.cells.add(hb_); this.hit.push(hb_);
      if (k === 'open') { this.fill(G, cx, y0, cw, rh, D, r * 31 + c * 7 + 3, r, c); continue; }
      if (s.type === 'closet') { this.inside(G, k, cx, y0, cw, rh, D, t, c); }
      const J = s.type === 'closet', z = J ? D + t / 2 + .0015 : D - t / 2 - .0012, fh = J ? rh + 2 * t - .004 : rh - .004, grain = 'y', [da, db] = J ? doorAt(s, p, c).map(X) : [cx - cw / 2, cx + cw / 2], cwD = db - da, dx0 = (da + db) / 2;
      if (J && s.slide) { /* 슬라이딩 문은 칸 반복이 끝난 뒤 한꺼번에 단다 */ } else if (k === 'door' || s.type === 'closet') {
        const eg = J ? 0 : .002, lw = (cwD - 2 * eg - (p.leaves - 1) * .003) / p.leaves, isD = n => n >= 0 && n < s.cols && (J || s.cells[r][n] === 'door');
        for (let i = 0; i < p.leaves; i++) {
          const left = p.leaves === 2 ? i === 0 : c % 2 === 0, g = new THREE.Group(), hx = left ? -cwD / 2 + eg : cwD / 2 - eg;
          g.position.set(dx0 + hx, cy, z + t / 2); const sg = left ? 1 : -1, hy = rh > .5 ? 0 : fh / 2 - .05; const nb = left ? c - 1 : c + 1, meet = isD(nb) && (p.leaves === 2 || (left ? c % 2 === 0 : c % 2 === 1)), mx = meet ? 1.5 : 1.75; /* 한 칸막이에 마주 달린 두 문은 86도까지만 열어 서로 뚫고 지나가지 않게 */ this.front(lw, fh, t, sg * lw / 2, 0, -t / 2, g, 900 + c * 3 + i, cy, !J && s.hand === 'cut' && [sg * (lw / 2 - .045), hy]); if (J && s.hand === 'cut') { const q = new THREE.Mesh(new RoundedBoxGeometry(.016, .5, .005, 2, .0015), this.zinc); q.position.set(sg * (lw - .03), hy, .0015); q.castShadow = true; g.add(q); }
          if (s.hand === 'bar') this.handle(g, 'bar', sg * (lw - .045), hy, lw, 'v', fh);
          const nh = fh > 2 ? 5 : fh > 1.6 ? 4 : fh > .9 ? 3 : 2; for (let qi = 0; qi < nh; qi++) { const q = qi * 2 / (nh - 1) - 1;
            // 경첩: 문에는 컵과 날개, 몸통에는 받침판과 팔
            const hy2 = q * (fh / 2 - Math.min(.1, fh * .24)), P = (o, to, x, y, zz, rx = 0, rz = 0) => { o.position.set(x, y, zz); o.rotation.set(rx, 0, rz); o.castShadow = o.receiveShadow = true; to.add(o); }, B = (w, h, d, r = .0015) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), this.zinc), C = (r, h, m = this.zinc) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 26), m), fl = Math.PI / 2, X0 = dx0 + hx, XW = J ? cx + (left ? -1 : 1) * cw / 2 : X0;
            P(C(.0175, .0016), g, sg * .0225, hy2, -t - .0005, fl); P(C(.0142, .0007, this.cupM), g, sg * .0225, hy2, -t - .0014, fl); P(B(.014, .052, .0018), g, sg * .0225, hy2, -t - .0006); for (const k of [-1, 1]) P(C(.0034, .0012), g, sg * .0225, hy2 + k * .021, -t - .0018, fl);
            P(B(.014, .0125, .006), g, sg * .0215, hy2, -t - .0045);
            // 문이 열리고 닫힐 때 컵과 팔을 잇는 링크
            const lk = new THREE.Group(), lb = new THREE.Mesh(new RoundedBoxGeometry(.0034, .0105, 1, 1, .001), this.zinc); lb.castShadow = lb.receiveShadow = true; lk.add(lb); G.add(lk);
            this.moving.push({ k: id + 'h' + i + q, id, o: lk, v: was.get(id + 'h' + i + q) ?? 0, set: v => { const a = (left ? -1 : 1) * v * mx, lx = sg * .0215, lz = -t - .0055, px = X0 + lx * Math.cos(a) + lz * Math.sin(a), pz = z + t / 2 - lx * Math.sin(a) + lz * Math.cos(a), tx = XW + sg * .0085, tz = D - .032, dx = px - tx, dz = pz - tz; lk.position.set((px + tx) / 2, cy + hy2, (pz + tz) / 2); lk.rotation.y = Math.atan2(dx, dz); lk.scale.z = Math.max(.004, Math.hypot(dx, dz)); } });
            P(B(.003, .05, .03), G, XW + sg * .0005, cy + hy2, D - .06); P(B(.011, .0135, .062), G, XW + sg * .0065, cy + hy2, D - .056); for (const z2 of [.05, .068]) P(C(.0032, .0012, this.cupM), G, XW + sg * .0125, cy + hy2, D - z2, 0, fl);
          }
          G.add(g); this.moving.push({ k: id + i, id, o: g, v: was.get(id + i) ?? 0, set: v => { g.rotation.y = (left ? -1 : 1) * v * mx; } });
        }
        this.mesh(cw - e, .0001 + t * .0 + .001, .001, cx, y0 + .001, .01, 'x', G);
      } else {
        const g = new THREE.Group(); g.position.set(cx, cy, 0); this.front(cw - .004, fh, t, 0, 0, z, g, 900 + c * 3, cy, s.hand === 'cut' && [0, fh / 2 - .045]);
        const bh = boxH(s, p.rh) * M, bd = slideLen(s.d - 60) * M, bw = cw - .026, by = -rh / 2 + .022 + bh / 2, tb = .012, ib = [this.inner, this.mat.birch[1]], pl = this.ply, sc = this.sc; this.ply = true; this.sc = [1, 1];
        for (const x of [-bw / 2 + tb / 2, bw / 2 - tb / 2]) this.mesh(tb, bh, bd, x, by, bd / 2 + .02, 'z', g, ib);
        for (const zz of [.02 + tb / 2, .02 + bd - tb / 2]) this.mesh(bw - 2 * tb, bh, tb, 0, by, zz, 'x', g, ib);
        this.mesh(bw - 2 * tb, .006, bd - 2 * tb, 0, by - bh / 2 + .012, .02 + bd / 2, 'x', g, ib); this.ply = pl; this.sc = sc;
        const rl = (o, w, hh, d, x, y, zz) => { const r = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), this.zinc); r.position.set(x, y, zz); r.castShadow = r.receiveShadow = true; o.add(r); }, ry = by - bh * .12;
        for (const q of [-1, 1]) {
          // 3단 레일: 몸통 쪽, 가운데, 서랍 쪽이 위아래로 턱이 지게
          const L2 = D - .07, xo = cx + q * (cw / 2 - .0016), xi = q * (bw / 2 + .0018); rl(G, .0016, .045, L2, xo, cy + ry, L2 / 2 + .02); for (const v of [-1, 1]) rl(G, .005, .0022, L2, xo - q * .0025, cy + ry + v * .0214, L2 / 2 + .02);
          rl(g, .0016, .026, bd - .01, xi, ry, bd / 2 + .02); for (const v of [-1, 1]) rl(g, .0045, .002, bd - .01, xi + q * .002, ry + v * .012, bd / 2 + .02);
          const md = new THREE.Group(); G.add(md); rl(md, .0016, .034, D * .52, cx + q * (cw / 2 - .0066), cy + ry, D * .3); for (const v of [-1, 1]) rl(md, .0042, .002, D * .52, cx + q * (cw / 2 - .0068), cy + ry + v * .0162, D * .3); this.moving.push({ k: id + 'm' + q, id, o: md, v: was.get(id + 'm' + q) ?? 0, set: v => { md.position.z = v * D * .34; } });
        }
        if (s.hand === 'bar') this.handle(g, 'bar', 0, fh / 2 - .045, cw, 'h', fh, z + t / 2); G.add(g);
        this.moving.push({ k: id, id, o: g, v: was.get(id) ?? 0, set: v => { g.position.z = v * D * .62; } });
      }
    }
    if (s.type === 'closet' && s.slide) {
      // 슬라이딩 문: 두 줄 레일(앞·뒤)에 큰 문을 번갈아 걸고, 이웃 문과 4cm 겹친다
      const np = slides(s), ov = .04, pw = (W + ov * (np - 1)) / np, ph = H - hb - .008, cy = hb + .004 + ph / 2, rail = y => { const r = new THREE.Mesh(new RoundedBoxGeometry(W, .022, .078, 2, .003), this.zinc); r.position.set(0, y, D + .039); r.castShadow = r.receiveShadow = true; G.add(r); };
      rail(H - .011); rail(hb + .002);
      for (let i = 0; i < np; i++) {
        const x0 = -W / 2 + pw / 2 + i * (pw - ov), zt = D + (i % 2 ? .022 : .058), g = new THREE.Group(); g.position.set(x0, cy, zt); G.add(g);
        this.front(pw - .002, ph - .02, t, 0, 0, 0, g, 950 + i * 5, cy, false);
        for (const q of [-1, 1]) { const e = new THREE.Mesh(new RoundedBoxGeometry(.012, ph - .02, t + .006, 2, .002), this.zinc); e.position.set(q * (pw / 2 - .007), 0, 0); e.castShadow = e.receiveShadow = true; g.add(e); } // 문 양옆 알루미늄 테: 겹친 두 문이 한 판으로 보이지 않게
        const gx = (i < np / 2 ? 1 : -1) * (pw / 2 - .05);
        if (s.hand === 'bar') this.handle(g, 'bar', gx, 0, pw, 'v', ph, t / 2);
        else if (s.hand === 'cut') { const q = new THREE.Mesh(new RoundedBoxGeometry(.016, .62, .004, 2, .0015), this.zinc); q.position.set(gx, 0, t / 2 + .001); q.castShadow = true; g.add(q); }
        const ids = []; for (let c = 0; c < s.cols; c++) { const cx = X(p.xs[c]) + cw / 2; if (cx >= x0 - pw / 2 && cx <= x0 + pw / 2) ids.push('0,' + c); }
        const dir = i < np - 1 ? 1 : -1, sh = pw - ov;
        this.moving.push({ k: 'sl' + i, id: 'sl' + i, ids, o: g, v: was.get('sl' + i) ?? 0, set: v => { if (this.shot || this.open) { g.visible = true; g.position.x = x0 + (i % 2 ? dir * v * sh : 0); } else { g.visible = true; g.position.x = x0 + dir * v * sh; } } });
      }
    }
    for (const m of this.moving) this.bake(m.o); this.bake(G, new Set(this.moving.map(m => m.o)));
    this.moving.forEach(m => m.set(m.v)); this.gc.forEach(g => g.dispose()); this.place(); this.dims(); this.aim(); this.dirty();
  }
  handle(g, kind, x, y, w, dir, fh, z = 0) {
    if (kind === 'bar') { const L = Math.min(.14, (dir === 'h' ? w : fh) * .5), o = new THREE.Mesh(new THREE.CapsuleGeometry(.0048, L, 6, 16), this.brass); if (dir === 'h') o.rotation.z = Math.PI / 2; o.position.set(x, dir === 'h' ? y : 0, z + .026); o.castShadow = true; g.add(o); for (const s of [-1, 1]) { const q = new THREE.Mesh(new THREE.CylinderGeometry(.0036, .0036, .026, 12), this.brass); q.rotation.x = Math.PI / 2; q.position.set(dir === 'h' ? x + s * L * .38 : x, dir === 'h' ? y : s * L * .38, z + .013); q.castShadow = true; g.add(q); } }
    if (kind === 'cut') { const o = new THREE.Group(), c = new THREE.Mesh(new THREE.CircleGeometry(.0155, 40), this.dark), rg = new THREE.Mesh(new THREE.TorusGeometry(.0158, .0012, 8, 48), this.cur[1]); c.position.z = .0004; o.add(c, rg); o.position.set(x, y, z + .0004); rg.receiveShadow = true; g.add(o); }
  }
  // 빈칸에 크기를 가늠할 물건을 둔다
  // 붙박이장 칸 안: 옷봉, 선반, 속서랍, 걸린 옷과 개킨 옷
  inside(G, k, cx, y0, cw, rh, D, t, c) {
    const e = .0004, dz = D - t - .03, top = y0 + rh, shelf = y => this.mesh(cw - e, t, dz - .006, cx, y, (dz - .006) / 2 + .006, 'x', G);
    const rod = (y, len) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(.0125, .0125, cw - .006, 24), this.zinc); if (this.s.d < 550) { o.rotation.x = Math.PI / 2; o.scale.y = dz * .86 / (cw - .006); } else o.rotation.z = Math.PI / 2; o.position.set(cx, y, dz * .5); o.castShadow = o.receiveShadow = true; G.add(o); for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .008, 24), this.zinc); m.rotation.z = Math.PI / 2; m.position.set(cx + sx * (cw / 2 - .004), y, dz * .5); G.add(m); } if (this.props) this.clothes(G, cx, y, cw, dz * .5, len, c * 17 + Math.round(y * 100)); };
    const topY = top - .34;
    if (k === 'shelf') { const n = 5; for (let i = 1; i <= n; i++) { const y = y0 + rh * i / (n + 1); shelf(y); if (this.props) this.stack(G, cx, y + t / 2, cw, dz, c * 13 + i); } return; }
    if (k === 'short') { const h = hang2(rh / M), hi = y0 + h.high * M, lo = y0 + h.low * M, sy = y0 + h.shelf * M, len = Math.min(.8, h.drop * M - .1); shelf(sy); if (this.props && top - sy > .24) this.stack(G, cx, sy + t / 2, cw, dz, c * 7 + 1); rod(hi, len); rod(lo, len); return; }
    shelf(topY); if (this.props) this.stack(G, cx, topY + t / 2, cw, dz, c * 7 + 1);
    if (k === 'long') { const y = topY - t / 2 - .055; rod(y, Math.min(1.15, y - y0 - .12)); return; }
    if (k === 'drawer') {
      const fh = .2, gap = .004, n = 3, inset = t + .002, fw = cw - 2 * inset; for (const q of [-1, 1]) this.mesh(t, .623, dz - .006, cx + q * (cw / 2 - t / 2), y0 + .3115, (dz - .006) / 2 + .006, 'z', G);
      for (let i = 0; i < n; i++) { const y = y0 + .012 + fh / 2 + i * (fh + gap); this.mesh(fw, fh, t, cx, y, dz - t / 2, 'y', G); const h = new THREE.Mesh(new RoundedBoxGeometry(fw * .34, .012, .006, 2, .002), this.dark); h.position.set(cx, y + fh / 2 - .03, dz + .002); G.add(h); this.mesh(fw - .022, fh - .03, dz - .05, cx, y, (dz - .05) / 2 + .02, 'z', G, this.inner); }
      const sy = y0 + .012 + n * (fh + gap) + t / 2; shelf(sy); const y = topY - t / 2 - .055; rod(y, Math.min(.95, y - sy - .08));
    }
  }
  clothes(G, cx, y, cw, z, len, sd) {
    const pal = [0xe8e4da, 0x2c333b, 0x6d7a84, 0xb9a88c, 0x7b3a2c, 0xd4d2cc, 0x3d4a5c, 0x9c9488, 0x1e2124];
    this.cm ??= pal.map(q => this.std({ color: q, roughness: .92, envMapIntensity: .3 })); this.hg ??= this.std({ color: 0x6b5a48, roughness: .5 });
    if (this.s.d < 550) { // 얕은 장: 앞으로 당겨 거는 봉에 옷을 정면으로 건다
      let zz = 2 * z - .05, i = 0;
      while (zz > .05 && i < 20) { const th = .014 + .03 * hash(sd + i * 2.3), L = len * (.62 + .38 * hash(sd + i * 1.9)), w = Math.min(.4, cw - .09), o = new THREE.Mesh(this.garment(w, L, th, hash(sd + i * 3.9)), this.cm[Math.floor(hash(sd + i * 5.7) * pal.length)]); o.position.set(cx, y - .045, zz); o.castShadow = o.receiveShadow = true; G.add(o); const hgr = new THREE.Mesh(new THREE.BoxGeometry(w * .92, .012, .006), this.hg); hgr.position.set(cx, y - .04, zz + th / 2); G.add(hgr); zz -= th + .014 + .03 * hash(sd + i * 7.1); i++; }
      return;
    }
    let x = cx - cw / 2 + .045, i = 0;
    while (x < cx + cw / 2 - .06 && i < 30) {
      const th = .014 + .03 * hash(sd + i * 2.3), L = len * (.62 + .38 * hash(sd + i * 1.9)), w = .4 + .05 * hash(sd + i * 4.1);
      const o = new THREE.Mesh(this.garment(w, L, th, hash(sd + i * 3.9)), this.cm[Math.floor(hash(sd + i * 5.7) * pal.length)]);
      o.rotation.y = Math.PI / 2; o.position.set(x, y - .045, z); o.castShadow = o.receiveShadow = true; G.add(o);
      const hgr = new THREE.Mesh(new THREE.BoxGeometry(.006, .012, w * .92), this.hg); hgr.position.set(x + th / 2, y - .04, z); G.add(hgr);
      const hk = new THREE.Mesh(new THREE.TorusGeometry(.016, .0018, 6, 16, Math.PI * 1.3), this.zinc); hk.rotation.y = Math.PI / 2; hk.position.set(x + th / 2, y + .002, z); G.add(hk);
      x += th + .012 + .03 * hash(sd + i * 7.1); i++;
    }
  }
  // 옷걸이에 걸린 옷 한 벌: 어깨가 비스듬하고 아래로 살짝 퍼지며, 가장자리는 둥글게
  garment(w, L, th, k) {
    const h = w / 2, sl = .045 + .02 * k, fl = 1 + .06 * k, sh = new THREE.Shape();
    sh.moveTo(-.035, 0); sh.quadraticCurveTo(-h * .5, -.008, -h, -sl); sh.lineTo(-h * fl, -L); sh.quadraticCurveTo(0, -L - .012, h * fl, -L); sh.lineTo(h, -sl); sh.quadraticCurveTo(h * .5, -.008, .035, 0); sh.closePath();
    const bv = Math.min(th * .45, .012), g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(.002, th - 2 * bv), bevelEnabled: true, bevelThickness: bv, bevelSize: bv * .8, bevelSegments: 3, curveSegments: 10 });
    g.translate(0, 0, -th / 2 + bv); return g;
  }
  stack(G, cx, y, cw, dz, sd) {
    this.cm ??= [0xe8e4da, 0x2c333b, 0x6d7a84, 0xb9a88c, 0x7b3a2c, 0xd4d2cc, 0x3d4a5c, 0x9c9488, 0x1e2124].map(q => this.std({ color: q, roughness: .92, envMapIntensity: .3 }));
    const n = Math.max(1, Math.floor((cw - .04) / .32)); for (let j = 0; j < n; j++) { if (hash(sd + j * 3.3) < .25) continue; const h = 2 + Math.floor(hash(sd + j) * 3), x = cx - cw / 2 + .03 + (j + .5) * (cw - .06) / n; let yy = y; for (let i = 0; i < h; i++) { const th = .035 + .02 * hash(sd + j + i * 1.3), o = new THREE.Mesh(new RoundedBoxGeometry(Math.min(.27, (cw - .06) / n - .02), th, .28, 3, .012), this.cm[Math.floor(hash(sd + j * 2 + i * 5.1) * 9)]); o.position.set(x + (hash(sd + i) - .5) * .01, yy + th / 2, dz * .5); o.castShadow = o.receiveShadow = true; G.add(o); yy += th; } }
  }
  fill(G, cx, y0, cw, rh, D, sd, r, c) {
    if (!this.props) return; const tall = this.s.h >= 1900 && this.s.cols <= 3, k = tall ? [.6, .8, .85][c % 3] : hash(sd), pal = [0xe6e2d8, 0x2f3a44, 0x8c3b2e, 0xc9b79a, 0x5b6b73, 0xd8d8d4, 0x1f2528, 0x9aa7a6, 0xb2643c, 0x3f5573];
    this.bm ??= pal.map(q => this.std({ color: q, roughness: .78, envMapIntensity: .4 })); this.pg ??= this.std({ color: 0xe9e3d4, roughness: .95 });
    const book = (w, h, d, x, y, z, m, lay, tilt = 0) => { const g = new THREE.Group(), cv = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(.0025, w / 4)), m), pb = new THREE.Mesh(new THREE.BoxGeometry(w * .78, h + .0012, d - .012), this.pg); pb.position.z = -.005; g.add(cv, pb); const bk = this.bk = (this.bk ?? 0) + 1; if (!lay && w > .017 && bk % 3) { const b = new THREE.Mesh(new THREE.PlaneGeometry(w * .62, h * (bk % 3 === 1 ? .22 : .1)), bk % 2 ? this.pg : this.bm[6]); b.position.set(0, h * (bk % 3 === 1 ? .14 : .28), d / 2 + .0003); g.add(b); } g.position.set(x, y, z); if (lay) g.rotation.z = Math.PI / 2; else g.rotation.z = tilt; g.traverse(o => { o.castShadow = o.receiveShadow = true; }); G.add(g); };
    if (k < .52 && rh > .2) { let x = cx - cw / 2 + .012; const end = cx - cw / 2 + cw * (.45 + .45 * hash(sd + 1)), hm = Math.min(rh - .03, .27); let i = 0; while (x < end && i < 40) { const w = .014 + .026 * hash(sd + i * 3.1), h = hm * (.72 + .28 * hash(sd + i * 1.7)), d = Math.min(D - .07, .15 + .05 * hash(sd + i * 2.3)); book(w, h, d, x + w / 2, y0 + h / 2, D - .05 - d / 2 - .012 * hash(sd + i), this.bm[Math.floor(hash(sd + i * 5.3) * pal.length)]); x += w + .0008; i++; } if (cx + cw / 2 - x > .12) book(.02, hm * .86, .17, x + .032, y0 + hm * .43 + .002, D - .145, this.bm[Math.floor(hash(sd + 77) * pal.length)], 0, .16); }
    else if (k < .74) { let y = y0; for (let i = 0; i < 3 && y - y0 < rh - .1; i++) { const th = .018 + .018 * hash(sd + i); book(th, .235 - i * .022, Math.min(D - .08, .19 - i * .012), cx - cw * .08 + .01 * i, y + th / 2, D * .55, this.bm[Math.floor(hash(sd + i * 9) * pal.length)], 1); y += th; } const b = this.bowl(.075, .05); b.position.set(cx - cw * .08, y, D * .55); if (rh > .2) G.add(b); }
    else if (k < .9 && rh > .2) { const b = this.bowl(Math.min(.11, cw * .25), Math.min(.2, rh * .55), 1, (this.jar = (this.jar ?? 0) + 1)); b.position.set(cx + cw * (hash(sd + 4) - .5) * .4, y0, D * .5); G.add(b, this.blob(b.position, Math.min(.11, cw * .25))); }
  }
  // 물건이 놓인 자리의 은은한 어둠
  blob(p, r) {
    if (!this.blobM) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(.45, 'rgba(0,0,0,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); this.blobM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); }
    const o = new THREE.Mesh(new THREE.PlaneGeometry(r * 2.9, r * 2.5), this.blobM); o.rotation.x = -Math.PI / 2; o.position.set(p.x + r * .12, p.y + .0006, p.z + r * .05); return o;
  }
  bowl(r, h, jar, v = 0) { const pts = jar && v % 2 ? [[0, 0], [.42, 0], [.5, .05], [.62, .3], [.6, .62], [.44, .84], [.3, .9], [.3, 1], [.25, 1], [.25, .9]] : jar ? [[0, 0], [.55, 0], [.78, .12], [1, .42], [.92, .68], [.55, .86], [.42, .93], [.46, 1], [.4, 1], [.36, .93]] : [[0, 0], [.45, 0], [.5, .06], [.8, .4], [1, 1], [.95, 1], [.74, .42], [.42, .14], [0, .12]]; const c = new THREE.CatmullRomCurve3(pts.map(p => V(p[0] * r, p[1] * h, 0)), false, 'catmullrom', .35).getPoints(48).map(p => new THREE.Vector2(Math.max(0, p.x), p.y)); this.cer ??= [this.std({ color: 0xd2cec4, roughness: .5, side: 2 }), ...[0x3c4a50, 0xb9b1a2, 0x7d4a36, 0xe2dfd8].map((c, i) => this.std({ color: c, roughness: [.42, .85, .7, .35][i], side: 2 }))]; const o = new THREE.Mesh(new THREE.LatheGeometry(c, 56), this.cer[jar ? 1 + v % 4 : 0]); o.castShadow = o.receiveShadow = true; return o; }

  // 조각을 재질별로 한 덩이로 합쳐 그리는 횟수를 줄인다
  bake(root, skip = new Set()) {
    const by = new Map(), gone = [], A = new THREE.Vector3(), N = new THREE.Matrix3(), I = new THREE.Matrix4(), old = [root.position.clone(), root.rotation.clone()];
    root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.updateMatrixWorld(true);
    const walk = o => { if (skip.has(o)) return; if (o.isMesh) gone.push(o); o.children.forEach(walk); }; root.children.forEach(walk);
    const add = (m, n) => { let b = by.get(m); if (!b) by.set(m, b = { l: [], n: 0 }); b.n += n; return b.l; };
    for (const o of gone) { const g = o.geometry, n = g.index ? g.index.count : g.attributes.position.count; if (Array.isArray(o.material)) for (const q of g.groups) add(o.material[q.materialIndex], q.count).push([o, q.start, q.count]); else add(o.material, n).push([o, 0, n]); }
    for (const [mat, b] of by) {
      const P = new Float32Array(b.n * 3), Q = new Float32Array(b.n * 3), U = new Float32Array(b.n * 2); let k = 0;
      for (const [o, st, ct] of b.l) {
        const g = o.geometry, p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv.array, ix = g.index?.array, e = I.copy(o.matrixWorld).elements; N.getNormalMatrix(I); const q = N.elements;
        for (let i = st; i < st + ct; i++, k++) { const v = ix ? ix[i] : i, x = p[v * 3], y = p[v * 3 + 1], z = p[v * 3 + 2], a = n[v * 3], c = n[v * 3 + 1], d = n[v * 3 + 2];
          P[k * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[k * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[k * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
          Q[k * 3] = q[0] * a + q[3] * c + q[6] * d; Q[k * 3 + 1] = q[1] * a + q[4] * c + q[7] * d; Q[k * 3 + 2] = q[2] * a + q[5] * c + q[8] * d; U[k * 2] = u[v * 2]; U[k * 2 + 1] = u[v * 2 + 1]; }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
      const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; b.m = m;
    }
    gone.forEach(o => { o.removeFromParent(); o.geometry.dispose(); }); [...root.children].forEach(c => { if (!skip.has(c)) root.remove(c); }); for (const b of by.values()) root.add(b.m);
    root.position.copy(old[0]); root.rotation.copy(old[1]);
  }

  // 도면처럼 따라다니는 치수선
  dims() {
    this.dim && (this.over.remove(this.dim), this.dim.geometry.dispose()); const s = this.s, W = s.w * M, H = s.h * M, D = s.d * M, y = this.lift, g = .07, a = [], L = (p, q) => a.push(...p, ...q), k = .022, z = D + .004;
    const top = y + H + g, lx = -W / 2 - g;
    L([-W / 2, top, z], [W / 2, top, z]); L([-W / 2, top - k, z], [-W / 2, top + k, z]); L([W / 2, top - k, z], [W / 2, top + k, z]);
    L([lx, y, z], [lx, y + H, z]); L([lx - k, y, z], [lx + k, y, z]); L([lx - k, y + H, z], [lx + k, y + H, z]);
    L([W / 2 + g, y + H, 0.004], [W / 2 + g, y + H, z]); L([W / 2 + g - k, y + H, .004], [W / 2 + g + k, y + H, .004]); L([W / 2 + g - k, y + H, z], [W / 2 + g + k, y + H, z]);
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); this.dim = new THREE.LineSegments(b, new THREE.LineBasicMaterial({ color: ACCENT, depthTest: false, toneMapped: false })); this.dim.visible = this.showDim ?? true; this.over.add(this.dim);
    this.lab = { w: V(0, top, z), h: V(lx, y + H / 2, z), d: V(W / 2 + g, y + H, D / 2) };
  }
  // 열어 볼 때는 서랍 속이 보이게 조금 위에서 본다
  view(open) { this.open = open; this.want = (open ? V(.46, .42, 1) : V(.36, .09, 1)).normalize(); this.aim(); }
  mark(id, on) { this.sel && (this.over.remove(this.sel), this.sel.geometry.dispose(), this.sel = null); if (id) { const [r, c] = id.split(',').map(Number), p = this.p, D = this.s.d * M, g = new THREE.EdgesGeometry(new THREE.PlaneGeometry(p.cw * M, p.rh * M)); this.sel = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: ACCENT, depthTest: false, toneMapped: false })); this.sel.position.set((p.xs[c] + p.cw / 2) * M - this.s.w * M / 2, (p.ys[r] + p.rh / 2) * M + this.lift, D + .006); this.over.add(this.sel); } this.paint = true; }
  at(id) { const [r, c] = id.split(',').map(Number), p = this.p, y = (p.ys[r] + p.rh / 2) * M + this.lift, z = this.s.d * M, x = (p.xs[c] + p.cw / 2) * M - this.s.w * M / 2, a = this.px(V(x, y, z)), b = this.px(V(x + p.cw * M / 2, y, z)); return [...a, Math.abs(b[0] - a[0])]; }
  // 가구가 화면에서 차지하는 왼쪽과 오른쪽 끝
  edge() { const s = this.s, w = s.w * M / 2, x = []; for (const a of [-w, w]) for (const z of [0, s.d * M]) for (const y of [this.lift, this.lift + s.h * M]) x.push(this.px(V(a, y, z))[0]); return [Math.min(...x), Math.max(...x)]; }
  near() { const n = !!this.s && this.cam.position.distanceTo(this.ctl.target) < this.ctl.maxDistance * .62; if (n !== this.nr) { this.nr = n; this.cv.closest('.stage').classList.toggle('near', n); this.paint = true; } if (this.dim) this.dim.visible = (this.showDim ?? true) && !n; }
  px(v) { const q = v.clone().project(this.cam); return [(q.x + 1) / 2 * this.w, (1 - q.y) / 2 * this.h]; }

  size() { const b = this.box.getBoundingClientRect(); if (!b.width || this.busy) return; this.w = b.width; this.h = b.height; const r = this.R, dpr = Math.min(devicePixelRatio, this.small ? 1.75 : 1.5, Math.sqrt((this.small ? 9e5 : 1.5e6) / (b.width * b.height))); r.setPixelRatio(dpr); r.setSize(b.width, b.height, false); this.cam.aspect = b.width / b.height; const W = Math.round(b.width * dpr), H = Math.round(b.height * dpr); this.W = W; this.H = H; [this.rt, this.a, this.b, this.lv].forEach(x => x.setSize(W, H)); this.q = 0; this.res(this.slow ? .7 : 1); this.place(); this.aim(true); this.dirty(); }
  aim(now) {
    if (!this.s) return; const s = this.s, W = s.w * M, H = s.h * M, y = this.lift, portrait = this.cam.aspect < 1, tx = portrait ? 0 : .13, ew = W * (s.type === 'closet' ? 1.14 : 1) + (portrait ? .42 : 1.25), eh = Math.max(H + y + (this.hasTv ? .8 : 0), 1) + (portrait ? .42 : .5);
    const f = Math.tan(this.cam.fov * Math.PI / 360), dist = Math.max(eh / 2 / f, ew / 2 / f / this.cam.aspect) + s.d * M;
    const ty = this.hasTv ? (H + .74) / 2 + .02 : portrait ? (H + y) / 2 + .02 : s.base === 'wall' ? y + H / 2 - .12 : Math.max((H + y) / 2 + .05, .52), cur = this.ctl, dir = this.want ? this.want.clone() : this.went ? this.cam.position.clone().sub(cur.target).normalize() : V(.36, .09, 1).normalize(); this.went = true;
    this.goal = { t: V(tx, ty, .15), d: dist, dir }; cur.minDistance = 1.2; cur.maxDistance = dist * 1.15; if (now || !this.ready1) { this.ready1 = true; cur.target.copy(this.goal.t); this.cam.position.copy(this.goal.t).addScaledVector(dir, dist); this.cam.updateProjectionMatrix(); cur.update(); this.goal = null; }
  }
  pointer() {
    let down = null; const at = e => { const b = this.cv.getBoundingClientRect(); this.ray.setFromCamera(new THREE.Vector2((e.clientX - b.x) / b.width * 2 - 1, 1 - (e.clientY - b.y) / b.height * 2), this.cam); this.cells.updateMatrixWorld(true); const h = this.ray.intersectObjects(this.hit || [], false)[0]; return h ? h.object.userData.r + ',' + h.object.userData.c : null; };
    this.cv.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; this.goal = null; this.want = null; });
    this.cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !e.buttons) { const i = at(e); if (i !== this.hov) { this.hov = i; this.cv.style.cursor = i ? 'pointer' : 'grab'; this.cb.hover?.(i); } } });
    this.cv.addEventListener('pointerleave', () => { this.hov = null; this.cb.hover?.(null); });
    this.cv.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) this.cb.pick?.(at(e)); down = null; });
  }

  // 같은 장면을 조금씩 다른 햇빛·하늘빛·화소 위치로 여러 번 그려 평균을 낸다
  accum() {
    const o = { type: THREE.HalfFloatType, depthBuffer: true, samples: 0 }, f = { type: this.R.extensions.has('EXT_color_buffer_float') && this.R.extensions.has('OES_texture_float_linear') ? THREE.FloatType : THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.rt = new THREE.WebGLRenderTarget(4, 4, o); this.lv = new THREE.WebGLRenderTarget(4, 4, { ...o, samples: 4 }); this.a = new THREE.WebGLRenderTarget(4, 4, f); this.b = new THREE.WebGLRenderTarget(4, 4, f);
    const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', q = new THREE.PlaneGeometry(2, 2);
    this.mix = new THREE.ShaderMaterial({ vertexShader: vs, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { p: { value: null }, c: { value: null }, k: { value: 1 }, s: { value: new THREE.Vector2(1, 1) } }, fragmentShader: 'varying vec2 u;uniform sampler2D p,c;uniform float k;uniform vec2 s;void main(){vec3 n=min(texture2D(c,u*s).rgb,vec3(24.));gl_FragColor=vec4(k>=1.?n:mix(texture2D(p,u*s).rgb,n,k),1.);}' });
    this.fin = new THREE.ShaderMaterial({ vertexShader: vs, depthTest: false, depthWrite: false, uniforms: { c: { value: null }, l: { value: null }, m: { value: 1 }, s: { value: new THREE.Vector2(1, 1) } }, fragmentShader: `varying vec2 u;uniform sampler2D c,l;uniform vec2 s;uniform float m;void main(){vec3 x=texture2D(c,u).rgb;if(m<1.)x=mix(min(texture2D(l,u*s).rgb,vec3(24.)),x,m);float v=smoothstep(1.15,.35,length((u-.5)*vec2(1.1,1.)));x*=mix(.86,1.,v);gl_FragColor=vec4(x,1.);
#include <tonemapping_fragment>
gl_FragColor.rgb=pow(gl_FragColor.rgb,vec3(1.13));float l=dot(gl_FragColor.rgb,vec3(.3,.59,.11));gl_FragColor.rgb=mix(vec3(l),gl_FragColor.rgb,1.16);
#include <colorspace_fragment>
gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5)/255.;}` });
    this.qs = new THREE.Scene(); this.qm = new THREE.Mesh(q, this.mix); this.qm.frustumCulled = false; this.qs.add(this.qm); this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  // 움직이는 동안은 한 장, 멈추면 화소 위치만 조금씩 옮겨 겹쳐 윤곽을 다듬는다. 빛은 늘 같다
  quick() { const R = this.R; R.setRenderTarget(this.lv); R.render(this.scene, this.cam); R.setRenderTarget(null); }
  pass() {
    const i = this.n + 1, R = this.R;
    this.cam.setViewOffset(this.W, this.H, halton(i, 2) - .5, halton(i, 3) - .5, this.W, this.H);
    R.setRenderTarget(this.rt); R.render(this.scene, this.cam); this.cam.clearViewOffset();
    this.qm.material = this.mix; this.mix.uniforms.p.value = this.a.texture; this.mix.uniforms.c.value = this.rt.texture; this.mix.uniforms.k.value = 1 / (this.n + 1);
    R.setRenderTarget(this.b); R.render(this.qs, this.qc); R.setRenderTarget(null); [this.a, this.b] = [this.b, this.a]; this.n++;
  }
  show(over = true, m = 1) { const R = this.R; this.qm.material = this.fin; this.fin.uniforms.l.value = this.lv.texture; this.fin.uniforms.m.value = m; this.fin.uniforms.c.value = this.a.texture; R.setRenderTarget(null); R.render(this.qs, this.qc); if (over) { R.autoClear = false; this.cells.visible = false; R.render(this.over, this.cam); R.autoClear = true; } }
  tick(t) {
    if (!this.s || this.busy) return; const dt = Math.min(.05, (t - this.last) / 1000 || .016); this.last = t;
    if (this.goal) { const g = this.goal, k = 1 - Math.exp(-dt * 7), c = this.ctl; c.target.lerp(g.t, k); const d = this.cam.position.distanceTo(c.target), nd = d + (g.d - d) * k, dn = this.cam.position.clone().sub(c.target).normalize().lerp(g.dir, k).normalize(); this.cam.position.copy(c.target).addScaledVector(dn, nd); if (Math.abs(g.d - nd) < .002 && c.target.distanceTo(g.t) < .002 && dn.distanceTo(g.dir) < .002) this.goal = null; this.dirty(); }
    this.ctl.update();
    this.near();
    for (const m of this.moving) { const pk = m.ids ? m.ids.includes(this.peek) : this.peek === m.id, hv = m.ids ? m.ids.includes(this.hov) : this.hov === m.id, to = this.open ? 1 : pk && this.s?.type === 'closet' ? 1 : hv || pk ? .22 : 0; if (Math.abs(m.v - to) > .001) { m.v += (to - m.v) * (1 - Math.exp(-dt * 7)); if (Math.abs(m.v - to) <= .001) m.v = to; m.set(m.v); this.dirty(); } }
    const ms = dt * 1000;
    if (this.move) { this.move = false; this.late = this.was && ms > 38 ? (this.late ?? 0) + 1 : 0; this.was = true; if (this.late > 5) { this.slow = 1; this.res(.7); } this.quick(); this.show(true, 0); this.paint = false; return; }
    this.was = false; if (this.n >= this.max && !this.paint) return; this.paint = false;
    for (let i = 0; i < 2 && this.n < this.max; i++) this.pass();
    this.show(true, Math.min(1, this.n / 8));
  }
  lit(w, h) { const g = this.R.getContext(), b = new Uint8Array(4); let n = 0; for (const [x, y] of [[.1, .9], [.5, .9], [.9, .9], [.1, .5], [.5, .5], [.9, .5]]) { g.readPixels(x * w | 0, y * h | 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); if (b[0] + b[1] + b[2] > 24) n++; } return n > 2; }
  // 견적서에 넣을 사진: 정해진 각도와 비율로 따로 찍고 화면은 원래대로 돌려놓는다
  // 붙박이장은 문을 연 모습으로 찍어 고른 안 구성이 견적서에 보이게
  async still(w = 1200, h = 600, N = 32) {
    if (this.busy || this.dead) return null; this.busy = true;
    const c = this.ctl, keep = [this.w, this.h, this.W, this.H, this.cam.position.clone(), c.target.clone(), this.went, this.goal], vs = this.moving.map(m => m.v), R = this.R, pr = R.getPixelRatio();
    const fit = (a, b, W, H, d) => { this.w = a; this.h = b; this.W = W; this.H = H; R.setPixelRatio(d); R.setSize(a, b, false); this.cam.aspect = a / b; [this.rt, this.a, this.b, this.lv].forEach(x => x.setSize(W, H)); this.q = 0; this.res(this.slow ? .7 : 1); };
    const ov = this.s?.type === 'closet' ? .62 : 0, op = [this.open, this.peek, this.hov]; if (ov) { this.open = true; this.shot = true; this.peek = this.hov = null; } this.moving.forEach(m => { m.v = ov; m.set(ov); }); fit(w, h, w, h, 1); const want = this.want; this.want = null; this.went = false; this.place(); this.aim(true); let out = null;
    // 드물게 사진이 통째로 검게 나온 적이 있어, 찍은 자리에서 확인하고 검으면 처음부터 다시 찍는다
    for (let z = 0; z < 3 && !out && !this.dead; z++) { this.n = 0; while (this.n < N) { this.pass(); this.pass(); await new Promise(r => setTimeout(r, 16)); } this.show(false); if (this.lit(w, h)) out = this.cv.toDataURL('image/jpeg', .9); }
    [this.open, this.peek, this.hov] = op; this.shot = false; this.moving.forEach((m, i) => { m.v = vs[i]; m.set(vs[i]); }); fit(keep[0], keep[1], keep[2], keep[3], pr); c.minDistance = 1.2; this.cam.position.copy(keep[4]); c.target.copy(keep[5]); this.went = true; this.want = want; this.cam.updateProjectionMatrix(); c.maxDistance = 20; c.update(); this.place(); this.aim(); if (!keep[7]) this.goal = null; this.dirty(); this.busy = false; if (this.later) { const a = this.later; this.later = null; this.build(...a); } this.size(); return out;
  }
}
