// The light and debris of a blow: flashes, sparks, shock rings, slashes, chips, the smear a
// whip leaves in the air, and enemies burning away as they die. Everything here is drawn from
// plain colored triangles rebuilt each frame (at 384x224 they come out as crisp pixels), so a
// busy fight is still two draw calls. game/impact.ts decides what a blow looks like.
import * as THREE from 'three';
import type { Sheet, Sprite } from './view';
import { rand } from '../core/util';

export type RGB = [number, number, number];

/** Most triangles a batch can hold; anything past it is simply not drawn that frame. */
const MAX_TRIS = 3000;

/** One draw call's worth of colored triangles, filled from scratch every frame. */
export class Batch {
  private pos = new Float32Array(MAX_TRIS * 9);
  private col = new Float32Array(MAX_TRIS * 12);
  private geo = new THREE.BufferGeometry();
  private n = 0;
  constructor(parent: THREE.Object3D, order: number, additive: boolean) {
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('color', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    const mesh = new THREE.Mesh(
      this.geo,
      new THREE.MeshBasicMaterial({
        vertexColors: true, transparent: true, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      }),
    );
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    parent.add(mesh);
  }
  begin() {
    this.n = 0;
  }
  /** One corner. World points are y-down like the rest of the game. */
  private v(x: number, y: number, c: RGB, a: number) {
    const p = this.n * 3, q = this.n * 4;
    this.pos[p] = x;
    this.pos[p + 1] = -y;
    this.col[q] = c[0];
    this.col[q + 1] = c[1];
    this.col[q + 2] = c[2];
    this.col[q + 3] = a;
    this.n++;
  }
  tri(x0: number, y0: number, a0: number, x1: number, y1: number, a1: number, x2: number, y2: number, a2: number, c: RGB) {
    if (this.n + 3 > MAX_TRIS * 3) return;
    this.v(x0, y0, c, a0);
    this.v(x1, y1, c, a1);
    this.v(x2, y2, c, a2);
  }
  /** An axis-aligned square, so debris stays blocky like the sprites. */
  square(x: number, y: number, s: number, c: RGB, a = 1) {
    const l = Math.round(x - s / 2), t = Math.round(y - s / 2);
    this.tri(l, t, a, l + s, t, a, l, t + s, a, c);
    this.tri(l + s, t, a, l + s, t + s, a, l, t + s, a, c);
  }
  /** A sliver, thickest at `mid` of the way along and pointed at both ends. */
  lens(x0: number, y0: number, x1: number, y1: number, w: number, c: RGB, a: number, mid = 0.5) {
    const d = Math.hypot(x1 - x0, y1 - y0) || 1, nx = (-(y1 - y0) / d) * w * 0.5, ny = ((x1 - x0) / d) * w * 0.5;
    const mx = x0 + (x1 - x0) * mid, my = y0 + (y1 - y0) * mid;
    this.tri(x0, y0, a, mx + nx, my + ny, a, mx - nx, my - ny, a, c);
    this.tri(x1, y1, a, mx + nx, my + ny, a, mx - nx, my - ny, a, c);
  }
  end() {
    this.geo.setDrawRange(0, this.n);
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
  }
}

interface Shape {
  kind: 'spark' | 'chip' | 'ring' | 'star' | 'slash';
  x: number;
  y: number;
  vx: number;
  vy: number;
  grav: number;
  drag: number;
  t: number;
  life: number;
  size: number;
  /** Heading of a star or slash, in radians. */
  a: number;
  c: RGB;
}

const WHITE: RGB = [1, 1, 1];

/** An enemy's last frame, thrown by the blow and eaten away from its edges by a burning line. */
interface Husk {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  vx: number;
  vy: number;
  grav: number;
  t: number;
  life: number;
}

const HUSK_VERT = /* glsl */ `
varying vec2 vUv;
uniform float flipX;
void main() {
  vUv = vec2(flipX > 0.5 ? 1.0 - uv.x : uv.x, uv.y);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const HUSK_FRAG = /* glsl */ `
varying vec2 vUv;
uniform sampler2D map;
uniform vec4 uvRect;
uniform vec2 cell;
uniform vec3 tint;
uniform vec3 edge;
uniform float gone;
uniform float flash;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float blot(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  vec4 c = texture2D(map, uvRect.xy + vUv * uvRect.zw);
  if (c.a < 0.5) discard;
  vec2 px = floor(vUv * cell);
  // burns in blots with a ragged edge, the top of it going last as the embers climb
  float n = blot(px * 0.22) * 0.62 + h(px) * 0.2 + vUv.y * 0.18;
  float left = n - gone;
  if (left < 0.0) discard;
  float burn = 1.0 - smoothstep(0.0, 0.1, left);
  burn *= step(0.001, gone);
  vec3 col = mix(c.rgb * tint * (1.0 - gone * 0.75), edge * (1.0 + burn), burn);
  gl_FragColor = vec4(mix(col, vec3(1.0), flash), 1.0);
  #include <colorspace_fragment>
}`;
const quad = new THREE.PlaneGeometry(1, 1);
const MAX_HUSKS = 14;

export class ImpactFx {
  private shapes: Shape[] = [];
  private husks: Husk[] = [];
  private light: Batch;
  private solid: Batch;
  constructor(private parent: THREE.Object3D) {
    this.solid = new Batch(parent, 21, false);
    this.light = new Batch(parent, 22, true);
  }

  private add(s: Partial<Shape> & Pick<Shape, 'kind' | 'x' | 'y' | 'life' | 'size' | 'c'>) {
    if (this.shapes.length < 500) this.shapes.push({ vx: 0, vy: 0, grav: 0, drag: 1, t: 0, a: 0, ...s });
  }
  /** Sparks sprayed in a fan of +-`spread` radians round heading `a`. */
  sparks(x: number, y: number, n: number, a: number, spread: number, speed: number, c: RGB, grav = 0.12) {
    for (let i = 0; i < n; i++) {
      const h = a + rand(-spread, spread), v = speed * rand(0.35, 1.15);
      this.add({ kind: 'spark', x, y, vx: Math.cos(h) * v, vy: Math.sin(h) * v, grav, drag: 0.9, life: Math.round(rand(9, 20)), size: rand(1, 2.2), c });
    }
  }
  /** Solid bits knocked off (bone, splinters, scraps, drops). They fall. */
  chips(x: number, y: number, n: number, a: number, spread: number, speed: number, colors: RGB[], o: { grav?: number; size?: number; life?: number; drag?: number } = {}) {
    for (let i = 0; i < n; i++) {
      const h = a + rand(-spread, spread), v = speed * rand(0.3, 1.1);
      this.add({
        kind: 'chip', x: x + rand(-3, 3), y: y + rand(-3, 3), vx: Math.cos(h) * v, vy: Math.sin(h) * v - 0.8,
        grav: o.grav ?? 0.2, drag: o.drag ?? 0.98, life: Math.round((o.life ?? 30) * rand(0.6, 1.2)), size: Math.round(rand(1, o.size ?? 3)), c: colors[Math.floor(Math.random() * colors.length)],
      });
    }
  }
  /** A shock ring that opens to `size` px. */
  ring(x: number, y: number, size: number, c: RGB, life = 11) {
    this.add({ kind: 'ring', x, y, life, size, c });
  }
  /** The flash at the point of contact: a white-hot four-pointed star, gone in a few frames. */
  star(x: number, y: number, size: number, c: RGB, life = 6, a = rand(-0.5, 0.5)) {
    this.add({ kind: 'star', x, y, life, size, c, a });
  }
  /** A cut of light drawn through the target along heading `a`. */
  slash(x: number, y: number, size: number, a: number, c: RGB, life = 8) {
    this.add({ kind: 'slash', x, y, life, size, c, a });
  }

  /** The dead enemy's sprite carries on without it: thrown by the blow, then burning away. */
  husk(s: Sprite, vx: number, vy: number, grav: number, edge: RGB, life = 34) {
    if (this.husks.length >= MAX_HUSKS) this.drop(0);
    const u = s.mat.uniforms, sheet: Sheet = s.sheet;
    const mat = new THREE.ShaderMaterial({
      vertexShader: HUSK_VERT, fragmentShader: HUSK_FRAG, transparent: true, depthTest: false, depthWrite: false,
      uniforms: {
        map: { value: sheet.tex }, uvRect: { value: u.uvRect.value.clone() }, flipX: { value: u.flipX.value },
        cell: { value: new THREE.Vector2(sheet.cw, sheet.ch) }, tint: { value: u.tint.value.clone() },
        edge: { value: new THREE.Color(...edge) }, gone: { value: 0 }, flash: { value: 1 },
      },
    });
    const mesh = new THREE.Mesh(quad, mat);
    mesh.position.copy(s.mesh.position);
    mesh.rotation.copy(s.mesh.rotation);
    mesh.scale.copy(s.mesh.scale);
    mesh.renderOrder = s.mesh.renderOrder;
    mesh.frustumCulled = false;
    this.parent.add(mesh);
    this.husks.push({ mesh, vx, vy, grav, t: 0, life });
  }
  private drop(i: number) {
    const [h] = this.husks.splice(i, 1);
    h.mesh.removeFromParent();
    h.mesh.material.dispose(); // the texture is the enemy sheet's and stays
  }

  /**
   * One frame. While the game is `frozen` in a hit-stop the sparks keep flying and the flash
   * keeps burning; only the bodies hold still. `floor` says whether a point is inside a wall.
   */
  update(frozen: boolean, floor: (x: number, y: number) => boolean) {
    for (let i = this.shapes.length - 1; i >= 0; i--) {
      const s = this.shapes[i];
      if (++s.t >= s.life) {
        this.shapes.splice(i, 1);
        continue;
      }
      s.vx *= s.drag;
      s.vy = s.vy * s.drag + s.grav;
      s.x += s.vx;
      s.y += s.vy;
      if (s.kind === 'chip' && s.vy > 0 && floor(s.x, s.y)) {
        // a bounce, then it settles
        s.y -= s.vy;
        s.vy *= -0.35;
        s.vx *= 0.6;
      }
    }
    if (frozen) return;
    for (let i = this.husks.length - 1; i >= 0; i--) {
      const h = this.husks[i], u = h.mesh.material.uniforms;
      if (++h.t >= h.life) {
        this.drop(i);
        continue;
      }
      h.vx *= 0.93;
      h.vy = h.vy * 0.96 + h.grav;
      const x = h.mesh.position.x + h.vx, y = -h.mesh.position.y + h.vy;
      if (!floor(x, -h.mesh.position.y)) h.mesh.position.x = x;
      if (!floor(h.mesh.position.x, y + h.mesh.scale.y * 0.3)) h.mesh.position.y = -y;
      else h.vy = 0;
      const k = h.t / h.life;
      u.flash.value = Math.max(0, 1 - h.t / 5);
      u.gone.value = Math.max(0, (k - 0.12) / 0.88);
    }
  }

  /** Fill the batches. `trail` adds the whip's smear on top (see whipSmear). */
  draw(trail?: (b: Batch) => void) {
    const L = this.light, S = this.solid;
    L.begin();
    S.begin();
    trail?.(L);
    for (const s of this.shapes) {
      const k = s.t / s.life, f = 1 - k;
      if (s.kind === 'chip') {
        if (k > 0.7 && s.t % 4 < 2) continue; // blinks out
        S.square(s.x, s.y, s.size, s.c);
      } else if (s.kind === 'spark') {
        const len = 2.4 + s.size;
        L.lens(s.x - s.vx * len, s.y - s.vy * len, s.x, s.y, s.size, k < 0.35 ? WHITE : s.c, Math.min(1, f * 1.6), 0.8);
      } else if (s.kind === 'star') {
        const r = s.size * (k < 0.2 ? 1 : f), w = s.size * 0.42 * f;
        for (let i = 0; i < 4; i++) {
          const a = s.a + (i * Math.PI) / 2, m = i % 2 ? 0.55 : 1;
          L.lens(s.x - Math.cos(a) * w * 0.3, s.y - Math.sin(a) * w * 0.3, s.x + Math.cos(a) * r * m, s.y + Math.sin(a) * r * m, w, s.c, f, 0.2);
          L.lens(s.x, s.y, s.x + Math.cos(a) * r * m * 0.7, s.y + Math.sin(a) * r * m * 0.7, w * 0.6, WHITE, f, 0.2);
        }
      } else if (s.kind === 'slash') {
        const r = s.size * (0.6 + 0.4 * Math.min(1, k * 4)), cx = Math.cos(s.a) * r, cy = Math.sin(s.a) * r;
        L.lens(s.x - cx, s.y - cy, s.x + cx, s.y + cy, 7 * f * f, s.c, f);
        L.lens(s.x - cx * 0.8, s.y - cy * 0.8, s.x + cx * 0.8, s.y + cy * 0.8, 3 * f, WHITE, f);
      } else {
        const r = s.size * (1 - f * f * f), w = Math.max(0.8, s.size * 0.16 * f), N = 22;
        for (let i = 0; i < N; i++) {
          const a = (i / N) * Math.PI * 2, b = ((i + 1) / N) * Math.PI * 2;
          const [ax, ay, bx, by] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
          L.tri(s.x + ax * r, s.y + ay * r, f, s.x + bx * r, s.y + by * r, f, s.x + ax * (r - w), s.y + ay * (r - w), 0, s.c);
          L.tri(s.x + bx * r, s.y + by * r, f, s.x + bx * (r - w), s.y + by * (r - w), 0, s.x + ax * (r - w), s.y + ay * (r - w), 0, s.c);
        }
      }
    }
    L.end();
    S.end();
  }

  clear() {
    this.shapes = [];
    while (this.husks.length) this.drop(0);
  }
}

/**
 * The bright smear behind a moving whip: the area its outer half swept over the last few
 * frames, fading with age. `pose(back)` gives the chain's points as they were `back` frames ago.
 */
export function whipSmear(b: Batch, pose: (back: number) => [number, number][], frames: number, c: RGB, strength: number) {
  const STEP = 0.25; // fine steps between frames, so the arc is smooth however fast it turns
  let prev = pose(0);
  for (let t = STEP; t <= frames; t += STEP) {
    const cur = pose(t), a0 = 1 - (t - STEP) / frames, a1 = 1 - t / frames, n = cur.length;
    for (let i = Math.floor(n * 0.3); i < n - 1; i++) {
      const f0 = strength * (i / n) ** 2, f1 = strength * ((i + 1) / n) ** 2;
      const [p, q, r, s] = [prev[i], prev[i + 1], cur[i], cur[i + 1]];
      b.tri(p[0], p[1], a0 * f0, q[0], q[1], a0 * f1, r[0], r[1], a1 * f0, c);
      b.tri(q[0], q[1], a0 * f1, s[0], s[1], a1 * f1, r[0], r[1], a1 * f0, c);
    }
    prev = cur;
  }
}
