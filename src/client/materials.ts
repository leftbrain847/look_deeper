/** Physical finishes for generated parts. One table so a new subject only names keys. */
import * as THREE from 'three';
import type { MaterialKey } from '../subjects/types';

type Spec = { color: string; metalness: number; roughness: number; clearcoat?: number; opacity?: number };
export const FINISHES: Record<Exclude<MaterialKey, 'tissue'>, Spec> = {
  aluminum: { color: '#c3c7cd', metalness: 1, roughness: 0.36 },
  cast_iron: { color: '#55585e', metalness: 0.85, roughness: 0.62 },
  steel: { color: '#b4b9c2', metalness: 1, roughness: 0.24 },
  chrome: { color: '#eceef2', metalness: 1, roughness: 0.07 },
  black: { color: '#1d1e22', metalness: 0.2, roughness: 0.5 },
  red_paint: { color: '#a3121c', metalness: 0.35, roughness: 0.32, clearcoat: 1 },
  blue_paint: { color: '#1d55b0', metalness: 0.3, roughness: 0.35, clearcoat: 0.8 },
  copper: { color: '#b87349', metalness: 1, roughness: 0.32 },
  ceramic: { color: '#f1ede4', metalness: 0, roughness: 0.28, clearcoat: 0.6 },
  rubber: { color: '#141416', metalness: 0, roughness: 0.9 },
  heat_iron: { color: '#6a5850', metalness: 0.85, roughness: 0.55 },
  muscle: { color: '#8e2a2c', metalness: 0, roughness: 0.42, clearcoat: 0.6 },
  vessel_red: { color: '#b8323a', metalness: 0, roughness: 0.4, clearcoat: 0.6 },
  vessel_blue: { color: '#3f5c9e', metalness: 0, roughness: 0.4, clearcoat: 0.6 },
  valve: { color: '#efe2cf', metalness: 0, roughness: 0.5 },
  sclera: { color: '#f1ece3', metalness: 0, roughness: 0.45, clearcoat: 0.5 },
  cornea: { color: '#d6ecff', metalness: 0, roughness: 0.03, clearcoat: 1, opacity: 0.28 },
  iris: { color: '#6b4a24', metalness: 0, roughness: 0.6 },
  lens: { color: '#f3e7c4', metalness: 0, roughness: 0.08, clearcoat: 1, opacity: 0.6 },
  vitreous: { color: '#c7e3ff', metalness: 0, roughness: 0.1, opacity: 0.16 },
  retina: { color: '#c4513d', metalness: 0, roughness: 0.5 },
  nerve: { color: '#e9d8b4', metalness: 0, roughness: 0.6 },
  titanium: { color: '#9aa3ae', metalness: 0.95, roughness: 0.3 },
  nickel: { color: '#bba778', metalness: 0.95, roughness: 0.35 },
  brass: { color: '#cfa94c', metalness: 1, roughness: 0.28 },
  ruby: { color: '#b0123a', metalness: 0.1, roughness: 0.1, clearcoat: 1 },
  blued_steel: { color: '#2c4fa3', metalness: 1, roughness: 0.25 },
  dial: { color: '#f3f0e8', metalness: 0, roughness: 0.55 },
  glass: { color: '#e2f0ff', metalness: 0, roughness: 0.02, clearcoat: 1, opacity: 0.2 },
};

export function finish(key: Exclude<MaterialKey, 'tissue'>): THREE.MeshPhysicalMaterial {
  const s = FINISHES[key];
  const m = new THREE.MeshPhysicalMaterial({ color: s.color, metalness: s.metalness, roughness: s.roughness, clearcoat: s.clearcoat ?? 0, transparent: true, opacity: s.opacity ?? 1 });
  m.userData.baseOpacity = s.opacity ?? 1;
  if (s.opacity !== undefined) m.depthWrite = false;
  return m;
}
