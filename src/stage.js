// Every spending transaction is one banknote. The same notes fly from one
// arrangement to the next, so each scene is the same year seen another way.
import * as THREE from 'three';
import { drawNote, FACE, NW, NH } from './note.js';

export const denomOf = (a) => a <= 35 ? 0 : a <= 75 ? 1 : a <= 300 ? 2 : a <= 750 ? 3 : 4;

function atlas(font, skin) {
  const c = document.createElement('canvas'); c.width = NW; c.height = NH * FACE.length; const g = c.getContext('2d');
  FACE.forEach((_, i) => { g.save(); g.translate(0, i * NH); drawNote(g, i, font, skin); g.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

const VERT = `
attribute vec3 aInfo; // note, dim, bend
uniform float uShadow; varying vec2 vUv; varying float vLight; varying float vDim;
void main(){
  vec3 p = position; float u = p.x + .5;
  p.z += aInfo.z * sin(u*3.14159)*.28;
  float slope = aInfo.z*.88*cos(u*3.14159);
  vec3 n = normalize(mat3(instanceMatrix) * vec3(-slope, 0., 1.));
  n *= sign(n.z + .0001);
  vLight = .80 + .27*max(0., dot(n, normalize(vec3(-.35,.55,.85))));
  vUv = vec2(uv.x, 1. - (aInfo.x + 1. - uv.y)/${FACE.length}.); vDim = aInfo.y;
  vec4 w = instanceMatrix * vec4(p, 1.);
  if (uShadow > .5) { w.x += 3. + w.z*.10; w.y -= 4. + w.z*.16; w.z -= .6; }
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FRAG = `
uniform sampler2D uMap; uniform float uShadow; uniform vec3 uBg;
varying vec2 vUv; varying float vLight; varying float vDim;
void main(){
  if (uShadow > .5) { gl_FragColor = vec4(.08,.09,.12,.15*(1.-vDim)); return; }
  vec3 c = texture2D(uMap, gl_FrontFacing ? vUv : vec2(1. - vUv.x, vUv.y)).rgb * vLight; // both sides read the right way round
  gl_FragColor = vec4(mix(c, uBg, vDim*.8), 1.);
}`;

const ease = (t) => t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2;

export class Stage {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.r.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(30, 1, 10, 9000);
    this.bg = new THREE.Color('#ffc83d');
    this.mouse = { x: 1e6, y: 1e6, px: 0, py: 0 };
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.t = 0; this.rain = 1; this.speed = 1; this.n = 0;
    this.resize();
  }
  resize() {
    this.W = innerWidth; this.H = innerHeight;
    this.r.setSize(this.W, this.H, false);
    this.cam.aspect = this.W / this.H;
    this.cam.position.z = this.H / 2 / Math.tan(15 * Math.PI / 180);
    this.cam.updateProjectionMatrix();
    this.unit = Math.max(0.5, Math.min(1.1, this.W / 1350));
  }
  sizeOf(a) { return Math.max(20, Math.min(150, 14 + 2.2 * Math.sqrt(a))) * this.unit; }
  setNotes(notes, font, special = '') {
    // notes: [{amount, denom}]
    if (this.mesh) { this.scene.remove(this.mesh, this.shadow); this.mesh.geometry.dispose(); }
    if (!this.map || this.special !== special) { this.map?.dispose(); this.map = atlas(font, this.papers); this.special = special; }
    const n = this.n = notes.length; this.notes = notes;
    const geo = new THREE.PlaneGeometry(1, 0.46, 10, 1);
    this.info = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); this.info.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aInfo', this.info);
    const mk = (sh) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: !!sh, depthWrite: !sh, uniforms: { uMap: { value: this.map }, uShadow: { value: sh }, uBg: { value: this.bg } } });
    this.mesh = new THREE.InstancedMesh(geo, mk(0), n);
    this.shadow = new THREE.InstancedMesh(geo, mk(1), n);
    this.shadow.instanceMatrix = this.mesh.instanceMatrix;
    this.mesh.frustumCulled = this.shadow.frustumCulled = false; this.shadow.renderOrder = 1; this.mesh.renderOrder = 0;
    this.scene.add(this.mesh, this.shadow);
    const K = 7; // x y z rx ry rz size
    this.K = K; this.cur = new Float32Array(n * K); this.from = new Float32Array(n * K); this.to = new Float32Array(n * K);
    this.seed = Float32Array.from({ length: n }, () => Math.random()); this.delay = new Float32Array(n); this.dim = new Float32Array(n); this.dimTo = new Float32Array(n);
    this.spin = Float32Array.from({ length: n }, () => Math.random() < 0.5 ? -1 : 1);
    for (let i = 0; i < n; i++) this.info.array[i * 3] = notes[i].denom;
    this.rainPose = Array.from({ length: n }, (_, i) => ({ x: (Math.random() - 0.5) * 1.25, y: Math.random(), z: Math.random() * 500 - 420, v: 0.035 + Math.random() * 0.05, a: Math.random() * 6.28, show: i % Math.max(1, Math.round(n / 230)) === 0 }));
    this.start = -9; this.dur = 1;
    this.go(null, 0.01);
  }
  /** New font or new paper on the same notes, wherever they are. */
  dress(font, papers) { this.papers = papers; this.map?.dispose(); this.map = atlas(font, papers); if (this.mesh) for (const m of [this.mesh, this.shadow]) m.material.uniforms.uMap.value = this.map; }
  // layout: (i) => [x,y,z,rx,ry,rz,size]; null means rain
  go(layout, dur = 1.5) {
    this.from.set(this.cur);
    this.rainTo = !layout;
    if (layout) for (let i = 0; i < this.n; i++) this.to.set(layout(i), i * this.K);
    if (this.calm) dur = 0.01;
    this.dur = dur; this.start = this.t;
    for (let i = 0; i < this.n; i++) this.delay[i] = dur < 0.1 ? 0 : (this.seed[i] * 0.4 + (this.W ? (this.to[i * this.K] / this.W + 0.5) * 0.2 : 0)) * Math.min(1, dur);
  }
  focus(fn) { for (let i = 0; i < this.n; i++) this.dimTo[i] = fn && !fn(i) ? 1 : 0; }
  frame(dt) {
    if (!this.mesh) return;
    dt = Math.min(dt, 0.05); this.t += dt;
    const { K, W, H, cur, from, to, t } = this, m = this.mesh.instanceMatrix.array, inf = this.info.array;
    const el = t - this.start, e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), M = new THREE.Matrix4();
    this.fall = (this.fall || 0) + dt * this.speed * (this.calm ? 0 : 1);
    for (let i = 0; i < this.n; i++) {
      const o = i * K; let p = Math.max(0, Math.min(1, (el - this.delay[i]) / this.dur)); p = ease(p);
      let bend = 0.12 * Math.sin(i * 7.3), T = to, b = o;
      if (this.rainTo) {
        const r = this.rainPose[i], y = 1 - ((r.y + this.fall * r.v) % 1), a = r.a + this.fall * (0.5 + this.seed[i]);
        this.tmp ??= new Float32Array(7); T = this.tmp; b = 0;
        // On phones far notes are lowered so they still start at the line under the words.
        T[0] = (W < 760 ? r.x : r.x * 0.5 + 0.27) * W + Math.sin(a) * 40; T[1] = W < 760 ? (y * (1.1 - (this.rainTop || 0.4)) - 0.6) * H * (1 - r.z / this.cam.position.z) : (y - 0.5) * H * 1.5; T[2] = r.z; T[3] = Math.sin(a * 0.9) * 1.1; T[4] = Math.cos(a * 0.7) * 0.9; T[5] = a * 0.4;
        T[6] = r.show ? 128 * this.unit * (0.7 + this.seed[i] * 0.5) * (W < 760 ? Math.min(1, (1 - y) * 7) : 1) : 0;
        bend = Math.sin(a * 1.6) * 0.8;
      }
      for (let k = 0; k < K; k++) cur[o + k] = from[o + k] + (T[b + k] - from[o + k]) * p;
      const air = Math.sin(p * Math.PI), sp = this.spin[i];
      let x = cur[o] + air * sp * 50 * this.seed[i], y = cur[o + 1] + air * 90 * (this.seed[i] - 0.2), z = cur[o + 2] + air * (120 + 260 * this.seed[i]);
      let rx = cur[o + 3] + p * (p < 1 ? sp * 6.2832 : 0), ry = cur[o + 4], rz = cur[o + 5] + air * sp * 0.8;
      bend += air * 0.9 * sp;
      // The pointer is a breeze.
      const dx = x - this.mouse.x, dy = y - this.mouse.y, d2 = dx * dx + dy * dy, R = 95;
      if (d2 < R * R && p > 0.98 && !this.calm) { const f = 1 - Math.sqrt(d2) / R; z += f * 46; rx += f * 0.55 * Math.sign(-dy || 1); ry += f * 0.5 * Math.sign(dx || 1); bend += f * 0.7; }
      this.dim[i] += (this.dimTo[i] - this.dim[i]) * Math.min(1, dt * 9);
      inf[i * 3 + 1] = this.dim[i]; inf[i * 3 + 2] = bend;
      e.set(rx, ry, rz); q.setFromEuler(e); v.set(x, y, z); s.setScalar(Math.max(0.0001, cur[o + 6]));
      M.compose(v, q, s); M.toArray(m, i * 16);
    }
    this.mesh.instanceMatrix.needsUpdate = true; this.info.needsUpdate = true;
    this.r.render(this.scene, this.cam);
  }
  settled() { return this.t - this.start > this.dur * 1.65; }
  // Topmost note under a screen point.
  pick(px, py) {
    if (!this.mesh || !this.settled() || this.rainTo) return -1;
    const x = px - this.W / 2, y = this.H / 2 - py; let best = -1, bz = -1e9;
    for (let i = 0; i < this.n; i++) {
      const o = i * this.K, w = this.cur[o + 6]; if (w < 4 || this.dim[i] > 0.5) continue;
      const a = -this.cur[o + 5], dx = x - this.cur[o], dy = y - this.cur[o + 1];
      const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
      if (Math.abs(lx) < w * 0.54 && Math.abs(ly) < w * 0.26 && this.cur[o + 2] > bz) { bz = this.cur[o + 2]; best = i; }
    }
    return best;
  }
}
