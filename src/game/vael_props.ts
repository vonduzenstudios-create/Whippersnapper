// Props that only the rebuilt Vael Keep uses:
//   WayMirror ('Q')  a tall mirror that wakes when the hero first stands before it, and
//                    carries her to any other mirror she has woken (fast travel)
//   AshFire ('F')    a curtain of pale fire: solid and burning, unless her Ashglass Ward is up
import * as THREE from 'three';
import { Ent } from './ent';
import type { DmgType } from './ent';
import type { Game } from './game';
import { Sprite } from '../gfx/view';
import { TILE } from '../config';
import { rand } from '../core/util';

/** Every way mirror in the loaded map, in the order the map lists its rooms. */
function mirrors(g: Game) {
  return g.defs.flatMap((d) => d.ents.filter((e) => e.t === 'Q').map((e) => ({ d, e })));
}
const wayFlag = (room: string) => `way_${room}`;

export class WayMirror extends Ent {
  t = 0;
  private bottom: number;
  /** Which of the other woken mirrors it is turned to (DOWN steps to the next). */
  private pick = 0;
  constructor(g: Game, x: number, bottom: number) {
    super();
    this.x = x;
    this.bottom = bottom;
    this.hw = 14;
    this.hh = 24;
    this.y = bottom - 24;
    this.sprite = new Sprite(g.sheets.tallprops, g.view.sprites, 7);
    this.sprite.setFrame(g.sheets.tallprops.anims.mirror[0]);
    this.sprite.place(x, bottom);
  }
  update(g: Game) {
    this.t++;
    const h = g.hunter, p = g.player, here = g.room.def.id, awake = h.flags.includes(wayFlag(here));
    this.sprite!.glow = awake ? 0.25 + Math.sin(this.t * 0.07) * 0.15 : 0;
    if (awake && this.t % 14 === 0) g.fx.burst(this.x + rand(-10, 10), this.bottom - rand(10, 60), 'mote', 1, 0, { vy: -0.35, life: 50, fade: true, glow: 0.8, tint: [0.8, 0.7, 1.5] });
    const near = Math.abs(p.x - this.x) < 18 && Math.abs(p.bottom - this.bottom) < 20 && p.onGround && p.state === 'normal';
    if (!near) return;
    if (!awake) {
      h.flags.push(wayFlag(here));
      g.audio.play('ward');
      g.fx.burst(this.x, this.bottom - 36, 'star', 14, 14, { vy: -0.5, life: 50, fade: true, glow: 1 });
      g.message('THE WAY MIRROR WAKES', 150);
      return;
    }
    const to = mirrors(g).filter((m) => m.d.id !== here && h.flags.includes(wayFlag(m.d.id)));
    if (!to.length) {
      g.hint = 'IT SHOWS ONLY YOU. OTHER MIRRORS STILL SLEEP';
      return;
    }
    this.pick %= to.length;
    const m = to[this.pick];
    g.hint = `${g.input.label('up')}: GO TO ${m.d.name.toUpperCase()}` + (to.length > 1 ? `   ${g.input.label('down')}: ANOTHER` : '');
    if (g.input.pressed('down')) {
      this.pick++;
      g.audio.play('menu');
    } else if (g.input.pressed('up') && g.state === 'play') {
      g.audio.play('ward');
      g.flashWhite = 10;
      g.trans = { t: 0, to: m.d, x: m.e.x * TILE + 8, y: (m.e.y + 1) * TILE - p.hh, vx: 0, vy: 0 };
      g.state = 'transition';
    }
  }
}

const VERT = /* glsl */ `
varying vec2 px;
uniform vec2 size;
void main() {
  px = vec2(uv.x, 1.0 - uv.y) * size;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const FRAG = /* glsl */ `
varying vec2 px;
uniform vec2 size;
uniform float t;
uniform float part;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  vec2 p = floor(px);
  float c = abs(p.x - size.x * 0.5) / (size.x * 0.5);
  // tongues of flame climbing: noise that scrolls upward, thinner toward the edges
  float f = n(vec2(p.x * 0.16, p.y * 0.07 + t * 3.2)) * 0.65 + n(vec2(p.x * 0.33 + 9.0, p.y * 0.15 + t * 5.0)) * 0.35;
  f = f + 0.5 - c * 0.95 - part * 0.55;
  if (f < 0.32) discard;
  vec3 col = f > 0.78 ? vec3(1.0, 1.0, 0.95) : f > 0.6 ? vec3(0.86, 0.86, 1.0) : f > 0.45 ? vec3(0.62, 0.55, 0.92) : vec3(0.34, 0.24, 0.55);
  gl_FragColor = vec4(col, f < 0.45 ? 0.75 : 0.95);
  #include <colorspace_fragment>
}`;

export class AshFire extends Ent {
  t = Math.random() * 100;
  private mesh: THREE.Mesh;
  private mat: THREE.ShaderMaterial;
  private part = 0;
  constructor(g: Game, x: number, y: number, w: number, h: number) {
    super();
    this.x = x + w / 2;
    this.y = y + h / 2;
    this.hw = w / 2 + 3; // a little past the solid tiles, so pressing against it burns
    this.hh = h / 2;
    this.touchDmg = 14;
    const size = new THREE.Vector2(w + 16, h);
    this.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false, uniforms: { t: { value: 0 }, part: { value: 0 }, size: { value: size } } });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(size.x, size.y), this.mat);
    this.mesh.position.set(this.x, -this.y, 0);
    this.mesh.renderOrder = 12; // over the hero, under the particles
    this.mesh.frustumCulled = false;
    g.view.sprites.add(this.mesh);
  }
  hitType(): DmgType {
    return 'magic';
  }
  update(g: Game) {
    this.t++;
    const open = g.room.fireOpen;
    this.hostile = !open;
    this.part += ((open ? 1 : 0) - this.part) * 0.12; // it thins while the ward is up
    this.mat.uniforms.t.value = this.t / 60;
    this.mat.uniforms.part.value = this.part;
    if (this.t % 5 < 1) g.fx.burst(this.x + rand(-this.hw, this.hw), this.y + rand(-this.hh, this.hh), 'ember', 1, 2, { vy: -0.7, life: 34, tint: [1.2, 1.1, 1.8] });
    const p = g.player;
    if (!open && Math.abs(p.x - this.x) < 64 && Math.abs(p.y - this.y) < this.hh + 20)
      g.hint = g.hunter.ward ? `${g.input.label('up')} + ${g.input.label('sub')}: RAISE THE WARD (3 HEARTS)` : 'ASHFIRE. NOTHING UNWARDED PASSES';
  }
  destroy() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mat.dispose();
    super.destroy();
  }
}

/** One AshFire for every upright block of 'F' tiles in the room. */
export function ashFires(g: Game): AshFire[] {
  const T = g.room.tiles, out: AshFire[] = [];
  const is = (x: number, y: number) => T[y]?.[x] === 'F';
  for (let y = 0; y < T.length; y++)
    for (let x = 0; x < T[y].length; x++) {
      if (!is(x, y) || is(x - 1, y) || is(x, y - 1)) continue;
      let w = 1, h = 1;
      while (is(x + w, y)) w++;
      while (is(x, y + h)) h++;
      out.push(new AshFire(g, x * TILE, y * TILE, w * TILE, h * TILE));
    }
  return out;
}
