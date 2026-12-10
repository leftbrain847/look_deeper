/** Geometry builders for each part shape. Kept separate so they can move into 3D_engine as-is. */
import * as THREE from 'three';
import { BRAIN_MESH, MESH_QUANT } from '../subjects/brain_mesh';
import type { Shape } from '../subjects/types';

const b64 = (s: string): Uint8Array => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** Every geometry carries a `shade` attribute: 0 on a ridge, 1 deep in a groove. */
export function buildGeometry(shape: Shape, center: [number, number, number]): THREE.BufferGeometry {
  const g = buildRaw(shape, center);
  if (!g.getAttribute('matter')) g.setAttribute('matter', new THREE.BufferAttribute(new Float32Array(g.attributes.position!.count), 1));
  return g;
}

function buildRaw(shape: Shape, center: [number, number, number]): THREE.BufferGeometry {
  if (shape.kind === 'mesh') {
    const m = BRAIN_MESH[shape.key]!;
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
    color: new THREE.Color(base).lerp(new THREE.Color(partColor), tint),
    roughness: 0.48, clearcoat: 0.35, clearcoatRoughness: 0.5, sheen: 0.6, sheenColor: new THREE.Color('#ffd9d2'),
    transparent: true, opacity: 0.92, side: THREE.DoubleSide,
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
