// The 3D backdrops of the rebuilt Vael Keep's own areas. buildBackdrop (backdrops.ts) calls
// buildVaelBackdrop for the eight themes below and hands over its helpers in a `Stage`.
//
// Rooms here can be six screens tall, so everything is laid out on a loop over the screens
// and repeated parts are instanced (one draw call however many there are).
import * as THREE from 'three';
import { VH } from '../config';
import { CAM_DIST } from './view';
import { hex } from './pixel';
import { hash2 } from '../core/util';
import type { Room } from '../world/room';
import type { Theme } from '../world/rooms';
import {
  extent, plane, wallPlane, stoneTex, checkerTex, bannerTex, ridgeTex, treeTex, peakTex, cloudTex,
  skyMaterial, waterSurfaceMaterial, glowMaterial, motes, snowfall, horizonMid,
} from './backdrops';

export interface Stage {
  room: Room;
  g: THREE.Group;
  floorY: number;
  /** Called every frame with the time in seconds and the camera's position. */
  anim: ((t: number, cx: number, cy: number) => void)[];
  lights: { l: THREE.PointLight; base: number; seed: number }[];
  addTorch(x: number, y: number, d: number, color?: string, inten?: number, dist?: number, sprite?: boolean): void;
  floorPlane(tex: THREE.Texture, depth: number, y?: number, scale?: number): THREE.Mesh;
  ceilingPlane(tex: THREE.Texture, depth: number, y?: number, scale?: number): void;
  chain(x: number, d: number, y0: number, y1: number): void;
}
export interface Mood {
  bg: THREE.Color;
  fog: THREE.Fog;
}

const lambert = (o: THREE.MeshLambertMaterialParameters) => new THREE.MeshLambertMaterial(o);
const mood = (bg: string, fog: string, near: number, far: number): Mood => ({ bg: new THREE.Color(bg), fog: new THREE.Fog(fog, CAM_DIST + near, CAM_DIST + far) });

/** One geometry in many places: add() them, then done(). */
class Many {
  private at: THREE.Matrix4[] = [];
  constructor(private g: THREE.Group, private geo: THREE.BufferGeometry, private mat: THREE.Material) {}
  add(x: number, y: number, d: number, sx = 1, sy = 1, sz = 1, rz = 0, ry = 0, rx = 0) {
    this.at.push(new THREE.Matrix4().compose(new THREE.Vector3(x, -y, -d), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
    return this;
  }
  done() {
    const m = new THREE.InstancedMesh(this.geo, this.mat, Math.max(1, this.at.length));
    m.count = this.at.length;
    this.at.forEach((a, i) => m.setMatrixAt(i, a));
    m.frustumCulled = false;
    this.g.add(m);
    return m;
  }
}
const box = () => new THREE.BoxGeometry(1, 1, 1);

/** A pointed gothic opening, w wide and h tall, standing on y = 0. */
function lancet(w: number, h: number) {
  const s = new THREE.Shape(), r = w / 2, spring = h - w * 0.9;
  s.moveTo(-r, 0);
  s.lineTo(-r, spring);
  s.quadraticCurveTo(-r, h - w * 0.3, 0, h);
  s.quadraticCurveTo(r, h - w * 0.3, r, spring);
  s.lineTo(r, 0);
  s.closePath();
  return s;
}
/** A wall panel w x h (from y = 0 up) with holes cut through it, `thick` deep. */
function pierced(w: number, h: number, holes: { x: number; y: number; w: number; h: number }[], thick: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h);
  s.lineTo(-w / 2, h);
  s.closePath();
  for (const o of holes) s.holes.push(new THREE.Path(lancet(o.w, o.h).getPoints(6).map((p) => new THREE.Vector2(p.x + o.x, p.y + o.y))));
  const geo = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false });
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 64, uv.getY(i) / 64);
  return geo;
}
/** A gear lying flat to the viewer: `teeth` square teeth, spokes and a hub hole. */
function gear(r: number, teeth: number, thick: number) {
  const s = new THREE.Shape(), step = (Math.PI * 2) / teeth, inner = r * 0.88;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    for (const [da, rr] of [[0, inner], [0.12, r], [0.42, r], [0.54, inner]] as [number, number][]) {
      const x = Math.cos(a + da * step) * rr, y = Math.sin(a + da * step) * rr;
      if (i === 0 && da === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
  }
  s.closePath();
  const spokes = r > 40 ? 6 : 4;
  for (let i = 0; i < spokes; i++) {
    const a0 = ((i + 0.16) / spokes) * Math.PI * 2, a1 = ((i + 0.84) / spokes) * Math.PI * 2;
    const p = new THREE.Path();
    p.absarc(0, 0, r * 0.72, a0, a1, false);
    p.absarc(0, 0, r * 0.26, a1, a0, true);
    p.closePath();
    s.holes.push(p);
  }
  return new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 6 });
}

/** Soft slanting shafts of light. */
function shafts(S: Stage, xs: number[], y: number, d: number, w: number, h: number, color: string, k: number, lean = 0.28) {
  for (const x of xs) {
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { t: { value: 0 }, col: { value: new THREE.Color(color) }, k: { value: k } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: `varying vec2 vUv; uniform float t; uniform vec3 col; uniform float k;
        void main(){ float e = smoothstep(0.0,0.3,vUv.x)*smoothstep(1.0,0.7,vUv.x);
          float a = e * pow(vUv.y, 1.3) * k * (0.85 + 0.15*sin(t*0.6 + vUv.x*9.0));
          gl_FragColor = vec4(col * floor(a*10.0)/10.0, 1.0); }`,
    });
    const m = plane(w, h, mat);
    m.position.set(x - lean * h * 0.5, -(y + h / 2), -d);
    m.rotation.z = -lean;
    m.renderOrder = 1;
    S.g.add(m);
    S.anim.push((t) => (mat.uniforms.t.value = t + x));
  }
}
function glow(S: Stage, x: number, y: number, d: number, w: number, h: number, color: string, k: number, speed = 0.4) {
  const m = plane(w, h, glowMaterial(color, k));
  m.position.set(x, -y, -d);
  m.renderOrder = 1;
  S.g.add(m);
  S.anim.push((t) => ((m.material as THREE.ShaderMaterial).uniforms.t.value = t * speed + x));
  return m;
}
/** A steady colored light with no sprite. */
function lamp(S: Stage, x: number, y: number, d: number, color: string, k: number, dist: number) {
  const l = new THREE.PointLight(color, k, dist, 0);
  l.position.set(x, -y, -d);
  S.g.add(l);
  S.lights.push({ l, base: k, seed: x + y });
}
/** At most `n` lamp spots spread over the room, one screen apart or more. */
function spots(room: Room, n: number, dx: number, dy = VH) {
  const out: [number, number][] = [];
  for (let y = dy / 2; y < room.H; y += dy) for (let x = dx / 2; x < room.W; x += dx) out.push([x, y]);
  const skip = Math.ceil(out.length / n);
  return out.filter((_, i) => i % skip === 0);
}
/** The night sky behind an outdoor room, with ranges of peaks along its horizon. */
function night(S: Stage, top: string, hor: string, ranges: [number, string, string, number, number][], moon = true) {
  const { room, g } = S;
  const sky = wallPlane(room, 1800, skyMaterial(top, hor, moon));
  (sky.material as THREE.ShaderMaterial).fog = false;
  g.add(sky);
  S.anim.push((t) => ((sky.material as THREE.ShaderMaterial).uniforms.t.value = t));
  const mid = horizonMid(room);
  for (const [d, col, cap, seed, y] of ranges) {
    const s = (CAM_DIST + d) / CAM_DIST, e = extent(room, d), w = e.x1 - e.x0;
    const tex = peakTex(hex(col), hex(cap), seed);
    tex.repeat.set(w / s / 512, 1);
    const m = plane(w, 160 * s, new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.5 }));
    m.position.set((e.x0 + e.x1) / 2, -(mid + (y - VH / 2) * s + 80 * s), -d);
    g.add(m);
  }
}
function clouds(S: Stage, n: number, y: number, speed: number, opacity = 0.7) {
  const { room } = S;
  for (let i = 0; i < n; i++) {
    const m = plane(256, 64, new THREE.MeshBasicMaterial({ map: cloudTex(i + 40), transparent: true, opacity, depthWrite: false }));
    const x0 = (i / n) * (room.W + 700);
    m.position.set(x0, -(y + (i % 3) * 44), -(280 + i * 70));
    S.g.add(m);
    S.anim.push((t) => (m.position.x = ((x0 + t * speed * (1 + i * 0.2)) % (room.W + 900)) - 400));
  }
}
/** A creeper: a tube along a wandering line, with leaves instanced along it. */
function creeper(S: Stage, leaves: Many, mat: THREE.Material, x: number, y0: number, y1: number, d: number, r: number, seed: number) {
  const pts: THREE.Vector3[] = [], n = Math.max(4, Math.round((y1 - y0) / 40));
  for (let i = 0; i <= n; i++) pts.push(new THREE.Vector3(x + Math.sin(i * 1.3 + seed) * 16 + (hash2(i, seed, 5) - 0.5) * 18, -(y0 + ((y1 - y0) * i) / n), -d + Math.sin(i * 0.9 + seed) * 5));
  const curve = new THREE.CatmullRomCurve3(pts);
  S.g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, n * 3, r, 5, false), mat));
  for (let i = 0; i < n * 4; i++) {
    const p = curve.getPoint(i / (n * 4)), s = 3 + hash2(i, seed, 6) * 5;
    leaves.add(p.x + (i % 2 ? r + 2 : -r - 2), -p.y, -p.z - 2, s, s * 0.7, s, (i % 2 ? 0.5 : 2.6) + hash2(i, seed, 7));
  }
}

// ────────────────────────────────────────────────────────────── the eight themes

/** The Throat: a shaft as wide as a cathedral, a stair winding round it, and one great chain. */
function throat(S: Stage): Mood {
  const { room, g, anim } = S, W = room.W, H = room.H, cx = W / 2;
  // how deep in the shaft we are: moonlight from the Lantern Eye above, red breath from below
  const down = Math.min(1, Math.max(0, (room.def.gy + 12) / 18));
  const cold = new THREE.Color('#8ea0f0').lerp(new THREE.Color('#ff5a38'), down * down), css = '#' + cold.getHexString();
  const R = 330, seg = 28, stone = lambert({ map: stoneTex(hex('#4a4660'), hex('#191630'), false, 301), side: THREE.DoubleSide });
  const top = -260, bottom = H + 260, tall = bottom - top;
  const tube = new THREE.CylinderGeometry(R, R, tall, seg, 1, true, Math.PI / 2, Math.PI);
  const uv = tube.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 16, (uv.getY(i) * tall) / 64);
  const shell = new THREE.Mesh(tube, stone);
  shell.position.set(cx, -(top + tall / 2), -40);
  g.add(shell);
  // ribs, and tall niches with a light burning in some of them
  const ribs = new Many(g, box(), stone), steps = new Many(g, box(), lambert({ color: '#57506e' })), rail = new Many(g, box(), lambert({ color: '#2a2640' }));
  const niche = new Many(g, new THREE.ShapeGeometry(lancet(34, 78), 5), new THREE.MeshBasicMaterial({ color: '#0a0816' }));
  const lit = new Many(g, new THREE.ShapeGeometry(lancet(22, 56), 5), new THREE.MeshBasicMaterial({ color: down > 0.75 ? '#b8482c' : '#6a78c8' }));
  for (let k = 0; k <= 8; k++) {
    const a = Math.PI + (k / 8) * Math.PI, rx = Math.cos(a), rz = Math.sin(a);
    ribs.add(cx + rx * (R - 8), (top + bottom) / 2, 40 - rz * (R - 8), 20, tall, 20, 0, -a);
    if (k < 8)
      for (let y = 100; y < H + 200; y += 168) {
        const b = a + Math.PI / 16, turn = -b - Math.PI / 2;
        niche.add(cx + Math.cos(b) * (R - 6), y, 40 - Math.sin(b) * (R - 6), 1, 1, 1, 0, turn);
        if (hash2(k, Math.round(y), room.def.gy) < 0.4) lit.add(cx + Math.cos(b) * (R - 9), y - 6, 40 - Math.sin(b) * (R - 9), 1, 1, 1, 0, turn);
      }
  }
  // the stair: treads climbing round the wall, one turn every three screens
  const turnH = VH * 3;
  for (let i = 0, n = Math.ceil((tall / turnH) * 72); i < n; i++) {
    const a = (i / 72) * Math.PI * 2, s = Math.sin(a);
    if (s > 0.12) continue; // the near half of the turn would be in front of us
    const y = bottom - (i / 72) * turnH;
    steps.add(cx + Math.cos(a) * (R - 34), y, 40 - s * (R - 34), 50, 9, 32, 0, -a);
    rail.add(cx + Math.cos(a) * (R - 58), y - 16, 40 - s * (R - 58), 3, 26, 3, 0, -a);
  }
  for (const m of [ribs, niche, lit, steps, rail]) m.done();
  // the chain the keep was built to hold, down the middle of everything
  const iron = lambert({ color: '#4e4a62', emissive: '#0a0812' });
  const links = new Many(g, new THREE.TorusGeometry(16, 4.6, 6, 12), iron);
  for (let y = top, i = 0; y < bottom; y += 27, i++) links.add(cx + Math.sin(y * 0.004) * 4, y, 190, 0.8, 1.25, 1, 0, i % 2 ? Math.PI / 2.2 : 0.25);
  links.done();
  const gleam = new Many(g, new THREE.TorusGeometry(8, 2, 5, 8), iron);
  for (const [x, d] of [[cx - 120, 110], [cx + 150, 140]]) for (let y = top, i = 0; y < bottom; y += 14, i++) gleam.add(x, y, d, 0.8, 1.2, 1, 0, i % 2 ? Math.PI / 2 : 0);
  gleam.done();
  g.add(new THREE.AmbientLight('#5c5684', 2.1));
  const fall = new THREE.DirectionalLight(css, 1.1);
  fall.position.set(0.3, down > 0.7 ? -1 : 1, 0.8);
  g.add(fall);
  if (down < 0.7) shafts(S, [cx + 60, cx + 170], -60, 150, 90, H + 120, css, 0.34 * (1 - down), 0.12);
  else {
    // the breath of what sleeps under the floor, swelling and fading
    const breath = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: `varying vec2 vUv; uniform float t;
        void main(){ float x = abs(vUv.x - 0.5)*2.0; float a = pow(1.0 - vUv.y, 2.2) * (1.0 - x*x*0.6) * (0.42 + 0.14*sin(t*0.9));
          vec2 q = mod(floor(gl_FragCoord.xy / 2.0), 2.0); a = floor(a*22.0 + (q.x*0.5 + q.y*0.25)) / 22.0;
          gl_FragColor = vec4(vec3(0.95, 0.2, 0.08)*a, 1.0); }`,
    });
    const m = plane(W + 700, Math.min(H, 520), breath);
    m.position.set(cx, -(H - Math.min(H, 520) / 2 + 20), -130);
    m.renderOrder = 1;
    g.add(m);
    anim.push((t) => (breath.uniforms.t.value = t));
  }
  for (const [x, y] of spots(room, 5, W, VH)) S.addTorch(x + 150, y + 10, 60, '#ffa050', 2.4, 260);
  g.add(motes(room, 60, down > 0.7 ? '#ff8050' : '#a0a8f0', [10, 260]));
  return mood('#06050e', '#0e0c1e', 150, 620);
}

/** The Marrow Theatre: velvet, gilt boxes in tiers, and a chandelier nobody has let down. */
function theatre(S: Stage): Mood {
  const { room, g, anim, floorY } = S, W = room.W, H = room.H;
  // the back wall: damask panels, tier on tier of lit boxes
  g.add(wallPlane(room, 150, lambert({ map: stoneTex(hex('#4a1c28'), hex('#200a10'), false, 311) }), 64));
  const gilt = lambert({ color: '#b07a34', emissive: '#2c1806' }), dark = new THREE.MeshBasicMaterial({ color: '#160608' });
  const front = new Many(g, box(), lambert({ color: '#6a2230' })), trim = new Many(g, box(), gilt), post = new Many(g, new THREE.CylinderGeometry(3, 4, 1, 6), gilt);
  const hole = new Many(g, new THREE.ShapeGeometry(lancet(62, 74), 6), dark), warm = new Many(g, new THREE.ShapeGeometry(lancet(54, 64), 6), new THREE.MeshBasicMaterial({ color: '#7a3018' }));
  const guest = new Many(g, new THREE.SphereGeometry(1, 6, 5), new THREE.MeshBasicMaterial({ color: '#1c080a' }));
  const e = extent(room, 140);
  for (let y = VH / 2 + 10; y < H + 60; y += VH / 2) {
    for (let x = Math.floor(e.x0 / 92) * 92; x < e.x1; x += 92) {
      const lit = hash2(x, y, 312) < 0.5;
      (lit ? warm : hole).add(x, y, 148);
      if (lit && hash2(x, y, 313) < 0.75)
        for (const dx of hash2(x, y, 314) < 0.4 ? [-12, 13] : [2]) guest.add(x + dx, y - 26, 146, 5, 6, 3).add(x + dx, y - 12, 146, 9, 10, 3); // still in their seats
      front.add(x, y - 6, 138, 78, 20, 18);
      trim.add(x, y - 17, 137, 82, 3, 20).add(x, y + 4, 137, 82, 2, 20);
      post.add(x + 46, y - 44, 136, 1, 84, 1);
    }
    trim.add(W / 2, y - 88, 142, W + 700, 5, 12);
  }
  for (const m of [front, trim, post, hole, warm, guest]) m.done();
  // velvet: great swags hanging from the flies, stirring a little
  const velvet = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { t: { value: 0 } },
    vertexShader: `varying vec2 vUv; varying float f; uniform float t;
      void main(){ vUv = uv; vec3 p = position; f = sin(uv.x*46.0 + sin(uv.y*3.0)*0.8 + t*0.5);
        p.z += f*5.0; p.x += sin(t*0.6 + uv.y*4.0)*3.0*(1.0-uv.y); gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.0);}`,
    fragmentShader: `varying vec2 vUv; varying float f;
      void main(){ float l = floor((0.5 + 0.5*f)*6.0)/6.0; vec3 c = mix(vec3(0.10,0.01,0.03), vec3(0.50,0.07,0.12), l*l);
        if (vUv.y < 0.035) c = mix(vec3(0.35,0.2,0.05), vec3(0.85,0.6,0.25), l); else if (vUv.y < 0.05) c *= 0.4;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  anim.push((t) => (velvet.uniforms.t.value = t));
  for (let x = -40, i = 0; x < W + 120; x += 300, i++) {
    const h = Math.min(H, VH) * (0.62 + hash2(i, 1, 315) * 0.3);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(92, h + 60, 24, 6), velvet);
    m.position.set(x, -(h / 2 - 40), -84);
    g.add(m);
  }
  for (let i = 0; i * 200 < W + 200; i++) {
    // the pelmet: scallops along the top
    const m = new THREE.Mesh(new THREE.PlaneGeometry(206, 54, 24, 2), velvet);
    m.position.set(i * 200, -14, -76);
    g.add(m);
  }
  // chandeliers, one screen in two, swaying on long chains
  const crystal = lambert({ color: '#f0d8a0', emissive: '#a06a28' });
  const flame = new THREE.MeshBasicMaterial({ color: '#ffe0a0' });
  for (const [x, y] of spots(room, 5, 430, VH)) {
    const c = new THREE.Group();
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 260, 4), gilt);
    rope.position.y = 130;
    c.add(rope);
    const cups = new Many(c, new THREE.CylinderGeometry(1.4, 1.8, 7, 5), crystal), fl = new Many(c, new THREE.ConeGeometry(1.6, 6, 4), flame), drops = new Many(c, new THREE.OctahedronGeometry(2.4), crystal);
    for (const [r, h, n] of [[42, 0, 12], [27, -14, 8], [12, -26, 5]] as [number, number, number][]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 1.8, 5, 20), gilt);
      ring.rotation.x = Math.PI / 2.3;
      ring.position.y = -h;
      c.add(ring);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2, px = Math.cos(a) * r, pz = Math.sin(a) * r;
        cups.add(px, h - 5 + Math.sin(a) * r * 0.2, -pz);
        fl.add(px, h - 12 + Math.sin(a) * r * 0.2, -pz);
        drops.add(px, h + 8 + Math.sin(a) * r * 0.2, -pz, 0.8, 1.6, 0.8);
      }
    }
    for (const m of [cups, fl, drops]) m.done();
    c.position.set(x, -(y - 34), -70);
    g.add(c);
    anim.push((t) => (c.rotation.z = Math.sin(t * 0.5 + x) * 0.025));
    lamp(S, x, y - 20, 40, '#ffb060', 2.4, 330);
    glow(S, x, y - 34, 72, 210, 150, '#ffa040', 0.4, 0.8);
  }
  S.floorPlane(checkerTex(hex('#4a2028'), hex('#2c1018')), 150);
  g.add(new THREE.AmbientLight('#6a3a3e', 1.15));
  if (room.def.boss) shafts(S, [W * 0.42, W * 0.68], 10, 60, 90, floorY - 30, '#ffe0b0', 0.5, 0.05); // the follow spots
  g.add(motes(room, 50, '#ffcf90', [10, 130]));
  return mood('#0a0305', '#1c080c', 100, 460);
}

/** The Clock Tower: trains of gears in three depths, pendulums, and the moon behind the dial. */
function clock(S: Stage): Mood {
  const { room, g, anim } = S, W = room.W, H = room.H;
  g.add(wallPlane(room, 230, lambert({ map: stoneTex(hex('#4a3a28'), hex('#181008'), false, 321) }), 64));
  const brass = lambert({ color: '#a87a38', emissive: '#1c1004' }), bronze = lambert({ color: '#6e4c26', emissive: '#100802' }), iron = lambert({ color: '#3c3a40' });
  // the dial: a pale disc of milk glass with the hands seen from behind
  const dials = spots(room, 2, Math.min(W, 1100), Math.max(VH, H / 2));
  for (const [x, y] of dials) {
    const dial = new THREE.Group(), R = 96;
    const face = new THREE.Mesh(new THREE.CircleGeometry(R, 40), new THREE.MeshBasicMaterial({ color: '#b8bcd8', fog: false }));
    dial.add(face);
    for (const [r, t] of [[R, 6], [R * 0.7, 1.6]]) dial.add(new THREE.Mesh(new THREE.TorusGeometry(r, t, 6, 48), bronze));
    const marks = new Many(dial, box(), iron);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      marks.add(Math.cos(a) * R * 0.84, Math.sin(a) * R * 0.84, -2, k % 3 ? 14 : 20, k % 3 ? 3 : 6, 2, -a);
      marks.add(Math.cos(a) * R * 0.35, Math.sin(a) * R * 0.35, -1, R * 0.7, 1.4, 1, -a); // the glazing bars
    }
    marks.done();
    for (const [len, w, a] of [[R * 0.52, 7, 2.2], [R * 0.78, 4, 1.35]]) {
      const hand = new THREE.Mesh(new THREE.BoxGeometry(len, w, 3).translate(len * 0.42, 0, 5), iron);
      hand.rotation.z = a; // stopped, nine days ago
      dial.add(hand);
    }
    dial.position.set(x, -y, -224);
    g.add(dial);
    glow(S, x, y, 215, 420, 420, '#8090d0', 0.35, 0.2);
    lamp(S, x, y, 150, '#a0b0f0', 1.6, 380);
  }
  // gears, meshing in pairs, slower the bigger they are
  const train = (x: number, y: number, d: number, r: number, dir: number, mat: THREE.Material) => {
    const teeth = Math.round(r / 3.2);
    const m = new THREE.Mesh(gear(r, teeth, 9), mat);
    m.position.set(x, -y, -d);
    g.add(m);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.12, r * 0.12, 22, 8), iron);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(x, -y, -d + 6);
    g.add(hub);
    // it moves in ticks: a jerk and a rest
    anim.push((t) => {
      const s = t * 0.8 + r, k = Math.floor(s), f = Math.min(1, (s - k) * 5);
      m.rotation.z = (dir * (k + f * f * (3 - 2 * f)) * Math.PI) / teeth;
    });
  };
  for (let i = 0, n = Math.min(12, Math.ceil((W * H) / 60000)); i < n; i++) {
    const x = ((i + hash2(i, 1, 322)) / n) * W, y = hash2(i, 2, 322 + room.def.gx) * H, r = 34 + hash2(i, 3, 322) * 44, dir = i % 2 ? 1 : -1;
    const far = i % 3 !== 0;
    train(x, y, far ? 170 : 96, r, dir, far ? bronze : brass);
    const r2 = r * (0.45 + hash2(i, 4, 322) * 0.3), a = hash2(i, 5, 322) * 6.28;
    train(x + Math.cos(a) * (r + r2) * 0.95, y + Math.sin(a) * (r + r2) * 0.95, far ? 170 : 96, r2, -dir, far ? brass : bronze);
  }
  // pendulums as tall as a screen, and the lead weights that drove them
  for (let i = 0, n = Math.max(1, Math.round(W / 520)); i < n; i++) {
    const x = ((i + 0.5) / n) * W + 70, len = Math.min(H * 0.55, 300), p = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.BoxGeometry(4, len, 4).translate(0, -len / 2, 0), brass);
    const bob = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 7, 20).rotateX(Math.PI / 2).translate(0, -len, 0), brass);
    const boss = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 10, 12).rotateX(Math.PI / 2).translate(0, -len, 0), iron);
    p.add(rod, bob, boss);
    p.position.set(x, 10, -70);
    g.add(p);
    anim.push((t) => (p.rotation.z = Math.sin(t * 1.4 + i) * 0.24));
    const wy = Math.min(H * 0.4, 190) + i * 30;
    S.chain(x - 130, 60, -20, wy);
    const lead = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 46, 8), iron);
    lead.position.set(x - 130, -(wy + 22), -60);
    g.add(lead);
  }
  const beams = new Many(g, box(), lambert({ color: '#2e2014' }));
  for (let y = 40; y < H + 100; y += VH / 1.5) beams.add(W / 2, y, 128, W + 600, 12, 16);
  for (let x = 0; x < W + 200; x += 210) beams.add(x, H / 2, 122, 14, H + 500, 14);
  beams.done();
  g.add(new THREE.AmbientLight('#74604c', 2.1));
  for (const [x, y] of spots(room, 6, 380)) S.addTorch(x, y + 24, 112, '#ffb050', 2.6, 300);
  g.add(motes(room, 50, '#ffd898', [10, 160]));
  return mood('#080604', '#17100a', 130, 560);
}

/** The Ramparts: the night outside, curtain walls marching off, beacon fires, far campfires. */
function rampart(S: Stage): Mood {
  const { room, g, anim, floorY } = S, W = room.W, H = room.H;
  night(S, '#050818', '#3a3454', [[1500, '#262c4c', '#9aa6cc', 331, 30], [1000, '#181d38', '#5a6690', 332, 74]]);
  clouds(S, 7, floorY - 220, 9);
  const wallTex = stoneTex(hex('#3e4660'), hex('#141828'), false, 333), wall = lambert({ map: wallTex }), roofM = lambert({ color: '#22253c' });
  // two curtain walls at different distances, with merlons and drum towers
  const merlon = new Many(g, box(), wall), slit = new Many(g, box(), new THREE.MeshBasicMaterial({ color: '#ffb858', fog: false }));
  for (const [d, top, step] of [[520, 40, 300], [250, 86, 420]] as [number, number, number][]) {
    const e = extent(room, d), w = e.x1 - e.x0, y = floorY - top + (d > 400 ? -34 : 0), h = 420;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 30), wall);
    const uv = m.geometry.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 64, (uv.getY(i) * h) / 64);
    m.position.set((e.x0 + e.x1) / 2, -(y + h / 2), -d);
    g.add(m);
    for (let x = e.x0; x < e.x1; x += 26) merlon.add(x, y - 7, d - 4, 15, 15, 24);
    for (let x = e.x0 + 80 + hash2(d, room.def.gx) * 90, i = 0; x < e.x1; x += step, i++) {
      const r = 34 + hash2(i, d) * 14, th = 150 + hash2(i, d, 2) * 90;
      const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, th + 300, 10), wall);
      t.position.set(x, -(y - th + (th + 300) / 2), -d + 6);
      g.add(t);
      if (hash2(i, d, 3) < 0.55) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(r * 1.25, r * 2, 10), roofM);
        cone.position.set(x, -(y - th - r), -d + 6);
        g.add(cone);
      } else {
        // a beacon, lit on a bare tower
        for (let k = 0; k < 8; k++) merlon.add(x + Math.cos(k * 0.785) * r, y - th - 5, d - 6 - Math.sin(k * 0.785) * r, 10, 14, 8);
        glow(S, x, y - th - 20, d - 50, 120, 130, '#ff8a30', 0.9, 3);
      }
      for (let k = 0; k < 3; k++) if (hash2(i, k, d + 4) < 0.7) slit.add(x + (k - 1) * 12, y - th * (0.3 + k * 0.2), d - r - 8, 3, 10, 1);
    }
  }
  merlon.done();
  slit.done();
  // banners on poles, snapping in the wind
  const flag = bannerTex();
  for (let x = 120; x < W; x += 460) {
    const geo = new THREE.PlaneGeometry(58, 30, 10, 2), rest = (geo.attributes.position.array as Float32Array).slice();
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: flag, side: THREE.DoubleSide, color: '#9a94b0' }));
    m.geometry.attributes.uv.array.forEach((_, i, a) => { if (i % 2 === 0) [a[i], a[i + 1]] = [1 - a[i + 1], 1 - a[i]]; }); // hung sideways from the pole
    m.position.set(x + 30, -(floorY - 150), -120);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.4, 220, 5), lambert({ color: '#3a2c22' }));
    pole.position.set(x, -(floorY - 60), -122);
    g.add(m, pole);
    anim.push((t) => {
      const p = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(rest[i * 3] * 0.14 - t * 7 + x) * (rest[i * 3] + 29) * 0.16);
      p.needsUpdate = true;
    });
  }
  g.add(new THREE.AmbientLight('#4c5480', 1.3));
  const moon = new THREE.DirectionalLight('#a0b0f0', 1.4);
  moon.position.set(1, 1, 0.8);
  g.add(moon);
  if (H > VH * 2.5) {
    // the inside of a corner tower or a cliff stair: a wall close behind, open in places
    for (let y = -40; y < H + 100; y += 210) {
      const m = new THREE.Mesh(pierced(W + 500, 210, [{ x: -90, y: 50, w: 60, h: 110 }, { x: 80, y: 50, w: 60, h: 110 }], 16), wall);
      m.position.set(W / 2, -(y + 210), -96);
      g.add(m);
    }
    for (const [x, y] of spots(room, 4, W, VH)) S.addTorch(x - 20, y, 74, '#ffa048', 2, 240);
  }
  g.add(snowfall(room, 110, [20, 420], 1, 2.2));
  g.add(snowfall(room, 24, [2, 20], 2, 2.4, 1.3));
  return mood('#080b1c', '#1c2140', 320, 1700);
}

/** The Mire: what leaks out of the keep. Drowned arches, hanging roots, lights that lead away. */
function mire(S: Stage): Mood {
  const { room, g, anim, floorY } = S, W = room.W, H = room.H;
  g.add(wallPlane(room, 300, new THREE.MeshBasicMaterial({ color: '#3a5440' })));
  const mud = lambert({ map: stoneTex(hex('#38402c'), hex('#12160c'), true, 341) });
  // broken arcades sunk at different angles, further ones paler with mist
  for (const [d, k] of [[230, 0], [130, 1]] as [number, number][])
    for (let y = VH; y < H + VH; y += VH)
      for (let x = -60 + k * 110; x < W + 200; x += 330) {
        if (hash2(x, y, 342) < 0.28) continue;
        const m = new THREE.Mesh(pierced(210, 170, [{ x: -48, y: 1, w: 70, h: 124 }, { x: 48, y: 1, w: 70, h: 124 }], 18), mud);
        m.position.set(x + hash2(x, y, 343) * 60, -(y + 34), -d);
        m.rotation.z = (hash2(x, y, 344) - 0.5) * 0.16;
        g.add(m);
      }
  // dead trees up out of the water, black on the mist
  for (let i = 0; i < Math.min(16, (W * H) / 40000); i++) {
    const d = 60 + hash2(i, 1, 345) * 190, s = 1.5 + hash2(i, 2, 345) * 1.3, y = VH * (1 + Math.floor(hash2(i, 3, 345) * (H / VH)));
    const m = plane(64 * s, 96 * s, new THREE.MeshLambertMaterial({ map: treeTex(i + 60), transparent: true, alphaTest: 0.5, color: '#5a6a4a', emissive: '#10180e' }));
    m.position.set(hash2(i, 4, 345 + room.def.gx) * W, -(Math.min(y, floorY + 20) - 44 * s), -d);
    g.add(m);
  }
  // roots and moss from above
  const root = lambert({ color: '#2c2a18' }), moss = new Many(g, new THREE.ConeGeometry(1, 1, 4), lambert({ color: '#4a6a2a', emissive: '#0c1406' }));
  for (let i = 0; i < W / 46; i++) {
    const x = i * 46 + hash2(i, 1, 346) * 30, len = 50 + hash2(i, 2, 346) * 130, d = 30 + hash2(i, 3, 346) * 90;
    const pts = [0, 1, 2, 3].map((k) => new THREE.Vector3(x + Math.sin(k * 1.7 + i) * 12, 20 - (k / 3) * len, -d));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 1.4 + hash2(i, 4, 346) * 2.4, 4, false), root));
    for (let k = 0; k < 4; k++) moss.add(x + (k - 2) * 7, 10 + k * 5, d - 4, 3, 26 + hash2(i, k, 347) * 34, 3, Math.PI);
  }
  moss.done();
  // black water with a sheen, and toadstools that make their own light
  for (let y = floorY; y > 0; y -= VH * 2) {
    const e = extent(room, 300), water = new THREE.Mesh(new THREE.PlaneGeometry(e.x1 - e.x0, 300), waterSurfaceMaterial('#18281c', '#8ac070'));
    water.rotation.x = -Math.PI / 2;
    water.position.set(W / 2, -(y + 6), -160);
    g.add(water);
    anim.push((t) => ((water.material as THREE.ShaderMaterial).uniforms.t.value = t * 0.35));
  }
  const cap = new Many(g, new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), lambert({ color: '#6ad0a0', emissive: '#1e7a5a' })), stem = new Many(g, new THREE.CylinderGeometry(0.5, 0.7, 1, 5), lambert({ color: '#a8b890', emissive: '#26321c' }));
  for (let i = 0; i < W / 60; i++) {
    const x = i * 60 + hash2(i, 5, 348) * 44, d = 26 + hash2(i, 6, 348) * 60, s = 5 + hash2(i, 7, 348) * 11;
    stem.add(x, floorY - s * 0.6, d, s * 0.35, s * 1.4, s * 0.35);
    cap.add(x, floorY - s * 1.2, d, s, s * 0.8, s);
    if (i % 3 === 0) glow(S, x, floorY - s, d - 4, 70, 60, '#40d090', 0.4, 0.8);
  }
  cap.done();
  stem.done();
  // will-o'-wisps, wandering
  for (let i = 0; i < 5; i++) {
    const w = glow(S, 0, 0, 40 + i * 22, 38, 38, i % 2 ? '#b0ff90' : '#80f0d0', 0.9, 2), x0 = ((i + 0.5) / 5) * W, y0 = floorY - 60 - hash2(i, 1, 349) * Math.min(H * 0.6, 180);
    anim.push((t) => w.position.set(x0 + Math.sin(t * 0.21 + i * 2) * 120, -(y0 + Math.sin(t * 0.5 + i) * 26), w.position.z));
  }
  // banks of mist across the floor
  for (let i = 0; i < 6; i++) {
    const m = plane(460, 90, new THREE.MeshBasicMaterial({ map: cloudTex(i + 80), color: '#a8c89a', transparent: true, opacity: 0.32, depthWrite: false })), x0 = (i / 6) * (W + 500);
    m.position.set(x0, -(floorY - 26 - (i % 2) * 22), -(34 + i * 26));
    m.renderOrder = 1;
    g.add(m);
    anim.push((t) => (m.position.x = ((x0 + t * (5 + i)) % (W + 700)) - 300));
  }
  g.add(new THREE.AmbientLight('#6a8060', 2.3));
  for (const [x, y] of spots(room, 6, 420)) lamp(S, x, y + 40, 40, '#90d880', 1.3, 300);
  g.add(motes(room, 60, '#a8e880', [10, 200]));
  return mood('#0c140e', '#2c4432', 40, 400);
}

/** The Glasshouse: an iron vault of old panes, the moon through it, and what the Abbess grew. */
function glasshouse(S: Stage): Mood {
  const { room, g, anim, floorY } = S, W = room.W, H = room.H;
  const sky = wallPlane(room, 900, skyMaterial('#081420', '#3a5a5c', true));
  (sky.material as THREE.ShaderMaterial).fog = false;
  g.add(sky);
  anim.push((t) => ((sky.material as THREE.ShaderMaterial).uniforms.t.value = t));
  for (const [d, col, seed, up] of [[620, '#16302c', 351, 20], [420, '#0f2420', 352, 50]] as [number, string, number, number][]) {
    const e = extent(room, d), w = e.x1 - e.x0, tex = ridgeTex(hex(col), seed, 5);
    tex.repeat.set(w / 512, 1);
    const m = plane(w, 260, new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.5 }));
    m.position.set(W / 2, -(floorY - 130 + up), -d);
    g.add(m);
  }
  // the panes: faint, uneven, some broken out, some catching the moon
  const e = extent(room, 170), pw = 38, ph = 56, iron = lambert({ color: '#93aaa0', emissive: '#1a2824' });
  const pane = new Many(g, new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#6ab0a0', transparent: true, opacity: 0.13, depthWrite: false })), bright = new Many(g, new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#c8f0e0', transparent: true, opacity: 0.22, depthWrite: false }));
  const bars = new Many(g, box(), iron);
  for (let x = Math.floor(e.x0 / pw) * pw; x < e.x1; x += pw) {
    bars.add(x, H / 2, 168, (x / pw) % 5 ? 2 : 7, H + 400, 4);
    for (let y = -60; y < H + 80; y += ph) {
      const h = hash2(x, y, 353);
      if (h > 0.12) (h > 0.88 ? bright : pane).add(x + pw / 2, y + ph / 2, 172, pw, ph, 1);
    }
  }
  for (let y = -60; y < H + 80; y += ph) bars.add(W / 2, y, 168, W + 600, Math.round((y + 60) / ph) % 3 ? 2 : 5, 4);
  for (const m of [pane, bright, bars]) m.done();
  // the ribs of the vault, springing from iron columns
  const col = new Many(g, new THREE.CylinderGeometry(5, 6, 1, 8), iron), ring = new Many(g, new THREE.TorusGeometry(8, 2, 5, 10).rotateX(Math.PI / 2), iron), rib = new Many(g, new THREE.TorusGeometry(120, 3, 5, 18, Math.PI), iron), scroll = new Many(g, new THREE.TorusGeometry(15, 1.6, 4, 14, Math.PI * 1.5), iron);
  for (let x = 0; x < W + 240; x += 240) {
    col.add(x, H / 2, 74, 1, H + 300, 1);
    for (let y = 130; y < H + 100; y += VH) {
      rib.add(x + 120, y, 74);
      ring.add(x, y, 74).add(x, y + 60, 74);
      scroll.add(x + 24, y - 6, 74, 1, 1, 1, 2.4).add(x - 24, y - 6, 74, -1, 1, 1, -2.4);
    }
  }
  for (const m of [col, ring, rib, scroll]) m.done();
  // creepers up the columns, roses on them
  const leaf = new THREE.CircleGeometry(1, 5), leaves = new Many(g, leaf, lambert({ color: '#4c9a48', emissive: '#0e260e', side: THREE.DoubleSide })), stem = lambert({ color: '#2c5a30', emissive: '#081408' });
  const petal = new Many(g, new THREE.SphereGeometry(1, 7, 5), lambert({ color: '#c0304c', emissive: '#4a0818' })), heart = new Many(g, new THREE.SphereGeometry(1, 5, 4), lambert({ color: '#f07a80', emissive: '#701828' }));
  for (let x = 0, i = 0; x < W + 120; x += 120, i++) {
    const d = i % 2 ? 130 : 64, y0 = hash2(i, 1, 354) * H * 0.5 - 40;
    creeper(S, leaves, stem, x, y0, H + 30, d, 2.4 + hash2(i, 2, 354) * 2.6, i + 7);
    for (let k = 0; k < 2 + H / 220; k++) {
      const rx = x + (hash2(i, k, 355) - 0.5) * 46, ry = y0 + hash2(i, k, 356) * (H - y0), s = 5 + hash2(i, k, 357) * 6;
      for (let q = 0; q < 5; q++) petal.add(rx + Math.cos(q * 1.257) * s * 0.55, ry + Math.sin(q * 1.257) * s * 0.55, d - 8, s * 0.62, s * 0.62, s * 0.4);
      heart.add(rx, ry, d - 11, s * 0.4, s * 0.4, s * 0.3);
    }
  }
  // beds of ferns along the floor
  const fern = new Many(g, new THREE.ConeGeometry(1, 1, 3), lambert({ color: '#2e6a3a', emissive: '#0a1e0e' }));
  for (let i = 0; i < W / 9; i++) fern.add(i * 9, floorY - 10, 24 + hash2(i, 1, 358) * 40, 3, 26 + hash2(i, 2, 358) * 26, 3, (hash2(i, 3, 358) - 0.5) * 1.1);
  for (const m of [leaves, petal, heart, fern]) m.done();
  S.floorPlane(checkerTex(hex('#4a6052'), hex('#34483c')), 170);
  shafts(S, Array.from({ length: Math.min(6, Math.ceil(W / 300)) }, (_, i) => i * 300 + 200), -40, 110, 110, Math.min(H, 520), '#9adcc0', 0.36);
  g.add(new THREE.AmbientLight('#5a7a6a', 1.3));
  const moon = new THREE.DirectionalLight('#b8e8d8', 1.3);
  moon.position.set(1, 1, 0.9);
  g.add(moon);
  for (const [x, y] of spots(room, 4, 480)) S.addTorch(x, y + 30, 56, '#ffc870', 1.7, 220);
  g.add(motes(room, 80, '#e0f0a0', [10, 150]));
  return mood('#07100f', '#16302c', 170, 900);
}

/** The Observatory: a great orrery turning under a painted dome, and the real stars past it. */
function observatory(S: Stage): Mood {
  const { room, g, anim, floorY } = S, W = room.W, H = room.H;
  const sky = wallPlane(room, 900, skyMaterial('#080c26', '#5a4684', !room.def.boss));
  (sky.material as THREE.ShaderMaterial).fog = false;
  g.add(sky);
  anim.push((t) => ((sky.material as THREE.ShaderMaterial).uniforms.t.value = t));
  // a wall of tall windows; the sky is what is between the piers
  const marble = lambert({ map: stoneTex(hex('#565c80'), hex('#1c2040'), false, 361) }), gold = lambert({ color: '#c89a48', emissive: '#30200a' });
  for (let y = 0; y < H; y += VH)
    for (let x = 0; x < W + 260; x += 260) {
      const m = new THREE.Mesh(pierced(260, VH, [{ x: -65, y: 26, w: 88, h: 176 }, { x: 65, y: 26, w: 88, h: 176 }], 20), marble);
      m.position.set(x, -(y + VH), -170);
      g.add(m);
    }
  const mull = new Many(g, box(), gold), star = new Many(g, new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ color: '#ffe8a8' })), line = new Many(g, box(), new THREE.MeshBasicMaterial({ color: '#7080d0' }));
  for (let y = 0; y < H; y += VH) {
    for (let x = -65; x < W + 260; x += 130) mull.add(x, y + 110, 160, 2, 176, 2).add(x, y + 90, 160, 86, 2, 2).add(x, y + 150, 160, 86, 2, 2);
    mull.add(W / 2, y + VH - 12, 148, W + 700, 5, 6).add(W / 2, y + 8, 148, W + 700, 4, 6);
    // constellations inlaid on the piers' frieze
    for (let i = 0; i < W / 180; i++) {
      let px = i * 180 + hash2(i, y, 362) * 60, py = y + 14 + hash2(i, y, 363) * 20;
      for (let k = 0; k < 4; k++) {
        const nx = px + 18 + hash2(i, k, 364) * 26, ny = y + 8 + hash2(i, k, 365 + y) * 38, s = 1.6 + hash2(i, k, 366) * 2;
        star.add(px, py, 140, s, s, s);
        line.add((px + nx) / 2, (py + ny) / 2, 141, Math.hypot(nx - px, ny - py), 0.8, 0.8, -Math.atan2(ny - py, nx - px));
        [px, py] = [nx, ny];
      }
    }
  }
  for (const m of [mull, star, line]) m.done();
  // the orreries: rings in rings, a sun, planets carried round
  for (const [x, y] of spots(room, 3, Math.min(W, 620), Math.min(H, VH * 2))) {
    const o = new THREE.Group(), sun = new THREE.Mesh(new THREE.SphereGeometry(13, 14, 10), new THREE.MeshBasicMaterial({ color: '#ffd880', fog: false }));
    o.add(sun);
    const tones = ['#7ab0e8', '#e08a5a', '#a8d8a0', '#c8a0e8', '#e8d8b0'];
    for (let k = 0; k < 5; k++) {
      const r = 30 + k * 17, orbit = new THREE.Group();
      orbit.add(new THREE.Mesh(new THREE.TorusGeometry(r, 1.3, 5, 48), gold));
      const ball = new THREE.Mesh(new THREE.SphereGeometry(4 + hash2(k, 1, 367) * 4, 10, 8), lambert({ color: tones[k], emissive: '#141428' }));
      const arm = new THREE.Mesh(new THREE.BoxGeometry(r, 1.4, 1.4).translate(r / 2, 0, 0), gold);
      const carry = new THREE.Group();
      ball.position.x = r;
      carry.add(ball, arm);
      if (k === 3) {
        const halo = new THREE.Mesh(new THREE.TorusGeometry(11, 1.4, 3, 20), gold);
        halo.position.x = r;
        halo.rotation.x = 1.1;
        carry.add(halo);
      }
      orbit.add(carry);
      orbit.rotation.set(1.05 + k * 0.12, 0.3 - k * 0.16, 0);
      o.add(orbit);
      anim.push((t) => (carry.rotation.z = t * (0.5 / (k + 1)) + k * 2));
    }
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 300, 6).translate(0, 150, 0), gold);
    o.add(shaft);
    o.position.set(x, -y, -104);
    g.add(o);
    anim.push((t) => (o.rotation.y = Math.sin(t * 0.12) * 0.35));
    glow(S, x, y, 96, 190, 190, '#ffc860', 0.55, 0.6);
    lamp(S, x, y, 60, '#ffd890', 2, 330);
  }
  // a telescope at the parapet, every other bay
  const bronze = lambert({ color: '#7a5a30', emissive: '#140c04' });
  for (let x = 200; x < W; x += 700) {
    const t = new THREE.Group();
    for (const [r, l, at] of [[9, 60, 0], [12, 46, 48], [15, 10, 74]]) t.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 10).translate(0, at, 0), at === 74 ? gold : bronze));
    t.rotation.z = -0.8;
    t.position.set(x, -(floorY - 52), -54);
    const legs = new Many(g, box(), bronze);
    for (const k of [-1, 0, 1]) legs.add(x + k * 12, floorY - 24, 54, 3, 58, 3, k * 0.4);
    legs.done();
    g.add(t);
  }
  S.floorPlane(checkerTex(hex('#38407a'), hex('#23284e')), 170);
  g.add(new THREE.AmbientLight('#6c70a0', 1.5));
  const moon = new THREE.DirectionalLight('#a8b4ff', 1);
  moon.position.set(0.8, 1, 0.8);
  g.add(moon);
  g.add(motes(room, 70, '#c0c8ff', [10, 160]));
  return mood('#04061a', '#141a44', 160, 900);
}

/** The Cinder Chapel: a nave that never finished burning. Ember windows, charred ribs, falling ash. */
function chapel(S: Stage): Mood {
  const { room, g, anim, floorY } = S, W = room.W, H = room.H;
  const e = extent(room, 210);
  // behind the wall: the fire, seen only through the windows
  const fire = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 w; void main(){ vec4 p = modelMatrix*vec4(position,1.0); w = p.xy; gl_Position = projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec2 w; uniform float t;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec2 p = floor(w/3.0)*3.0; float f = n(p*0.018 - vec2(0.0,t*0.5))*0.6 + n(p*0.05 - vec2(3.0,t*1.1))*0.4;
        vec3 c = mix(vec3(0.16,0.02,0.02), vec3(0.9,0.28,0.06), smoothstep(0.3,0.65,f)); c = mix(c, vec3(1.0,0.75,0.3), smoothstep(0.64,0.82,f));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const back = plane(e.x1 - e.x0, e.y1 - e.y0, fire);
  back.position.set(W / 2, -H / 2, -210);
  g.add(back);
  anim.push((t) => (fire.uniforms.t.value = t));
  const char = lambert({ map: stoneTex(hex('#3e3432'), hex('#120a08'), false, 371) }), coal = lambert({ color: '#241a18' });
  for (let y = 0; y < H; y += VH)
    for (let x = 0; x < W + 220; x += 220) {
      const m = new THREE.Mesh(pierced(220, VH, [{ x: -56, y: 34, w: 40, h: 150 }, { x: 0, y: 34, w: 44, h: 172 }, { x: 56, y: 34, w: 40, h: 150 }], 18), char);
      m.position.set(x, -(y + VH), -180);
      g.add(m);
    }
  // leading in the windows, clustered piers, and the ribs that still meet overhead
  const lead = new Many(g, box(), new THREE.MeshBasicMaterial({ color: '#120806' })), pier = new Many(g, new THREE.CylinderGeometry(1, 1, 1, 8), char), rib = new Many(g, new THREE.TorusGeometry(1, 0.05, 5, 14, Math.PI), char);
  for (let y = 0; y < H; y += VH) {
    for (let x = 0; x < W + 220; x += 220) for (const dx of [-56, 0, 56]) {
      lead.add(x + dx, y + 116, 172, 2, 150, 2);
      for (let k = 0; k < 5; k++) lead.add(x + dx, y + 66 + k * 26, 172, 42, 1.6, 2, hash2(x + dx, k, 372) < 0.2 ? 0.5 : 0);
    }
    for (let x = 110; x < W + 320; x += 220) rib.add(x - 110, y + 78, 92, 110, 84, 60);
  }
  for (let x = 110; x < W + 220; x += 220) for (const dx of [-7, 0, 7]) pier.add(x + dx, H / 2, 92 - (dx ? 0 : 7), 7, H + 300, 7);
  for (const m of [lead, pier, rib]) m.done();
  // fallen beams, glowing at the breaks, and pews burnt to their frames
  const beam = new Many(g, box(), coal), ember = new Many(g, box(), new THREE.MeshBasicMaterial({ color: '#ff7a28' }));
  for (let i = 0; i < W / 170; i++) {
    const x = i * 170 + hash2(i, 1, 373) * 80, a = (hash2(i, 2, 373) - 0.5) * 1.5, len = 100 + hash2(i, 3, 373) * 90, y = floorY - 30 - hash2(i, 4, 373) * 40;
    beam.add(x, y, 64, len, 9, 9, a);
    ember.add(x + (Math.cos(a) * len) / 2, y - (Math.sin(a) * len) / 2, 63, 5, 8, 8, a);
    for (let k = 0; k < 4; k++) ember.add(x + (k - 1.5) * 16 * Math.cos(a), y - (k - 1.5) * 16 * Math.sin(a) + 3, 59, 5, 1.4, 1, a + 0.4);
  }
  for (let x = 40; x < W; x += 52) if (hash2(x, 1, 374) < 0.7) beam.add(x, floorY - 9, 40, 34, 3, 12).add(x - 15, floorY - 14, 40, 3, 28, 12, 0.06).add(x + 14, floorY - 5, 40, 3, 10, 12);
  beam.done();
  ember.done();
  // censers on long chains, still smoking
  const brass = lambert({ color: '#9a7038', emissive: '#3a1406' });
  for (const [x, y] of spots(room, 5, 420)) {
    const c = new THREE.Group();
    c.add(new THREE.Mesh(new THREE.SphereGeometry(11, 10, 7), brass), new THREE.Mesh(new THREE.ConeGeometry(9, 13, 8).translate(0, 14, 0), brass), new THREE.Mesh(new THREE.TorusGeometry(11.5, 1.6, 5, 16).rotateX(Math.PI / 2), brass));
    c.add(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 200, 4).translate(0, 118, 0), brass));
    const arm = new THREE.Group();
    c.position.y = -200;
    arm.add(c);
    arm.position.set(x + 100, -(y - 200), -66);
    g.add(arm);
    anim.push((t) => (arm.rotation.z = Math.sin(t * 0.8 + x) * 0.12));
    lamp(S, x + 100, y, 50, '#ff8a40', 2.1, 300);
    glow(S, x + 100, y + 4, 60, 100, 100, '#ff7a30', 0.6, 1.6);
  }
  S.floorPlane(checkerTex(hex('#3a302e'), hex('#221a18')), 190);
  g.add(new THREE.AmbientLight('#6a4a42', 1.15));
  shafts(S, Array.from({ length: Math.min(5, Math.ceil(W / 340)) }, (_, i) => i * 340 + 220), -10, 120, 90, Math.min(H, 420), '#ff8a48', 0.32, -0.24);
  g.add(snowfall(room, 90, [10, 160], 2, 0.25, 0.45)); // ash
  g.add(motes(room, 80, '#ff8030', [5, 150], 2));
  return mood('#0c0504', '#24100a', 130, 560);
}

const THEMES: Partial<Record<Theme, (S: Stage) => Mood>> = { throat, theatre, clock, rampart, mire, glasshouse, observatory, chapel };

/** Build the backdrop of one of the rebuilt keep's themes into the stage's group. */
export function buildVaelBackdrop(theme: Theme, S: Stage): Mood | null {
  return THEMES[theme]?.(S) ?? null;
}

