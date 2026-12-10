/** Geometry builders for each part shape. Kept separate so they can move into 3D_engine as-is. */
import * as THREE from 'three';
import { BRAIN_MESH, MESH_QUANT } from '../subjects/brain_mesh';
import { HEART_MESH } from '../subjects/heart_mesh';

const MESHES = { ...BRAIN_MESH, ...HEART_MESH };
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Motion, Part, Prim, Shape, Subject, Vec3 } from '../subjects/types';
import { finish } from './materials';

const b64 = (s: string): Uint8Array => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** Every geometry carries a `shade` attribute: 0 on a ridge, 1 deep in a groove. */
export function buildGeometry(shape: Exclude<Shape, { kind: 'assembly' }>, center: Vec3): THREE.BufferGeometry {
  const g = buildRaw(shape, center);
  if (!g.getAttribute('matter')) g.setAttribute('matter', new THREE.BufferAttribute(new Float32Array(g.attributes.position!.count), 1));
  return g;
}

function buildRaw(shape: Exclude<Shape, { kind: 'assembly' }>, center: Vec3): THREE.BufferGeometry {
  if (shape.kind === 'mesh') {
    const m = MESHES[shape.key]!;
    const q = new Int16Array(b64(m.pos).buffer);
    const pos = new Float32Array(q.length);
    for (let i = 0; i < q.length; i += 3) for (let k = 0; k < 3; k++) pos[i + k] = q[i + k]! / MESH_QUANT - center[k]!;
    // First `outer` vertices are the cortex (pial) surface, the rest the white-matter surface beneath it.
    const sulc = b64(m.shade);
    const shade = new Float32Array(pos.length / 3);
    const matter = new Float32Array(pos.length / 3);
    for (let i = 0; i < m.outer; i++) { shade[i] = sulc[i]! / 255; shade[i + m.outer] = sulc[i]! / 255; matter[i + m.outer] = 1; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('shade', new THREE.BufferAttribute(shade, 1));
    g.setAttribute('matter', new THREE.BufferAttribute(matter, 1));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(b64(m.index).buffer), 1));
    g.computeVertexNormals();
    return g;
  }
  if (shape.kind === 'stem') {
    const pts = Array.from({ length: 24 }, (_, i) => {
      const t = i / 23; // 0 top .. 1 bottom
      const bulge = Math.exp(-((t - 0.38) ** 2) / 0.012) * 0.22; // the pons
      return new THREE.Vector2(shape.radiusTop + (shape.radiusBottom - shape.radiusTop) * t + bulge, shape.length * (0.5 - t));
    });
    const g = new THREE.LatheGeometry(pts, 48);
    g.setAttribute('shade', new THREE.BufferAttribute(new Float32Array(g.attributes.position!.count).fill(0.2), 1));
    g.computeVertexNormals();
    return g;
  }
  const g = new THREE.SphereGeometry(1, 160, 96);
  const p = g.attributes.position as THREE.BufferAttribute;
  const shade = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let k = 1, s = 0.2;
    if (shape.kind === 'folia') {
      const ang = Math.atan2(y, -z);                       // sweeps front-to-back over the top, like real folia
      const ridge = Math.abs(Math.sin(shape.ridges * ang * 0.5 + Math.sin(x * 3) * 0.6));
      const vermis = Math.exp(-(x * x) / 0.01) * 0.12;     // midline groove between the two halves
      const fine = Math.pow(ridge, 0.6);                    // broad crowns, thin grooves
      k = 1 - 0.035 * (1 - fine) - vermis;
      s = (1 - fine) * 0.85 + vermis * 4;
      if (y > 0.35) y = 0.35 + (y - 0.35) * 0.4;           // flattened top where it tucks under the cortex
    }
    p.setXYZ(i, x * shape.size[0] * k, y * shape.size[1] * k, z * shape.size[2] * k);
    shade[i] = Math.min(1, s);
    void z; void x;
  }
  g.setAttribute('shade', new THREE.BufferAttribute(shade, 1));
  g.computeVertexNormals();
  return g;
}

/** Tissue material: base colour lightly tinted per part, darkened inside grooves via the `shade` attribute. */
export function tissueMaterial(base: string, partColor: string, tint: number, darken: number, whiteMatter = '#f3ece2'): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    userData: { baseOpacity: 1 },
    color: new THREE.Color(base).lerp(new THREE.Color(partColor), tint),
    roughness: 0.48, clearcoat: 0.35, clearcoatRoughness: 0.5, sheen: 0.35, sheenColor: new THREE.Color('#ffd9d2'),
    transparent: true, opacity: 0.92, side: THREE.DoubleSide, envMapIntensity: 0.04,
  });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uDarken = { value: darken };
    sh.uniforms.uWhite = { value: new THREE.Color(whiteMatter) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float shade;\nattribute float matter;\nvarying float vShade;\nvarying float vMatter;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShade = shade;\nvMatter = matter;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vShade;\nvarying float vMatter;\nuniform float uDarken;\nuniform vec3 uWhite;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1.0 - uDarken * smoothstep(0.25, 0.95, vShade);\ndiffuseColor.rgb = mix(diffuseColor.rgb, uWhite, smoothstep(0.02, 0.98, vMatter));');
  };
  return mat;
}

/** A moving piece inside a built part, with its rest pose, for Run mode. */
export interface Mover { obj: THREE.Object3D; motion: Motion; pos: THREE.Vector3; rot: THREE.Euler; scl: THREE.Vector3 }

const DEG = Math.PI / 180;

function primGeometry(p: Exclude<Prim, { type: 'group' }>): THREE.BufferGeometry {
  switch (p.type) {
    case 'box': return p.round ? new RoundedBoxGeometry(p.size[0], p.size[1], p.size[2], 3, p.round) : new THREE.BoxGeometry(...p.size);
    case 'cyl': return new THREE.CylinderGeometry(p.r2 ?? p.r, p.r, p.h, p.seg ?? 40, 1, !!p.open);
    case 'torus': return new THREE.TorusGeometry(p.r, p.tube, 14, 64, (p.arc ?? 360) * DEG);
    case 'sphere': {
      const g = p.cap ? new THREE.SphereGeometry(p.r, 48, 32, 0, Math.PI * 2, p.cap[0] * DEG, p.cap[1] * DEG) : new THREE.SphereGeometry(p.r, 32, 20);
      if (p.scale) g.scale(...p.scale);
      return g;
    }
    case 'disc': return new THREE.RingGeometry(p.inner ?? 0, p.r, 64);
    case 'tube': {
      const curve = new THREE.CatmullRomCurve3(p.pts.map((v) => new THREE.Vector3(...v)), !!p.closed, 'catmullrom', 0.3);
      return new THREE.TubeGeometry(curve, p.pts.length * 16, p.r, 14, !!p.closed);
    }
  }
}

function buildPrim(p: Prim, fallback: Exclude<Prim['mat'], undefined>, movers: Mover[]): THREE.Object3D {
  const mat = p.mat ?? fallback;
  const obj = p.type === 'group'
    ? new THREE.Group().add(...p.children.map((c) => buildPrim(c, mat, movers)))
    : new THREE.Mesh(primGeometry(p), finish(mat === 'tissue' ? 'aluminum' : mat));
  if (p.type === 'disc' || (p.type === 'sphere' && p.cap) || (p.type === 'cyl' && p.open)) ((obj as THREE.Mesh).material as THREE.Material).side = THREE.DoubleSide;
  if (p.at) obj.position.set(...p.at);
  if (p.rot) obj.rotation.set(p.rot[0] * DEG, p.rot[1] * DEG, p.rot[2] * DEG);
  if (p.motion) movers.push({ obj, motion: p.motion, pos: obj.position.clone(), rot: obj.rotation.clone(), scl: obj.scale.clone() });
  return obj;
}

/** Build any part as an Object3D positioned at its centre. Collects moving pieces into `movers`. */
export function buildPart(part: Part, subject: Subject, movers: Mover[]): THREE.Object3D {
  let obj: THREE.Object3D;
  if (part.shape.kind === 'assembly') {
    obj = new THREE.Group().add(...part.shape.prims.map((p) => buildPrim(p, part.mat ?? 'aluminum', movers)));
  } else {
    obj = new THREE.Mesh(buildGeometry(part.shape, part.center), tissueMaterial(subject.look.base, part.color, subject.look.tint, subject.look.sulcusDarken));
  }
  obj.position.set(...part.center);
  obj.userData.part = part;
  const sphere = new THREE.Box3().setFromObject(obj).getBoundingSphere(new THREE.Sphere());
  obj.userData.radius = sphere.radius;
  obj.userData.offset = sphere.center.sub(obj.position); // bounding centre relative to the part's centre
  return obj;
}

/** Pose every mover for phase angle θ (radians). */
export function applyMotion(movers: Mover[], theta: number): void {
  for (const m of movers) {
    const { spin, strokes, swing, pulse } = m.motion;
    m.obj.position.copy(m.pos);
    m.obj.rotation.copy(m.rot);
    m.obj.scale.copy(m.scl);
    if (pulse) {
      const k = 1 + pulse.amp * Math.cos(pulse.rate * theta + pulse.phase);
      if (pulse.axis) m.obj.scale[pulse.axis] *= k; else m.obj.scale.multiplyScalar(k);
    }
    if (spin) m.obj.rotation[spin.axis] += spin.rate * theta;
    for (const s of strokes ?? []) m.obj.position[s.axis] += s.amp * Math.cos(s.rate * theta + s.phase);
    if (swing) m.obj.rotation[swing.axis] += swing.amp * Math.cos(swing.rate * theta + swing.phase);
  }
}
