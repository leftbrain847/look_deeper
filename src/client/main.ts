/**
 * Look Deeper: a 3D visual learning app. Pull a subject apart, tap a part to learn it.
 * Runs fully in the browser (no network). Scene pieces here are meant to move into 3D_engine.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { explodeDistance, explodedCenter } from '../explode';
import { SUBJECTS, type Part, type Subject } from '../subjects';
import { showBuildStamp } from './build_stamp';
import { el } from './ui';

const VIEW = { fov: 40, nearDistance: 21, perInch: 2.1, opacity: 0.86, pickedOpacity: 0.95, dimOpacity: 0.12, ease: 0.15, tapSlopPx: 6 };
/** Surface look: brain-tissue pink with a light tint of each part's colour, and folds (gyri) pressed into it. */
const TISSUE = { base: '#e7b3ae', tint: 0.22, foldDepth: 0.13, foldScale: 6.5, segments: [112, 80] as const };

/** Ridged sum of waves in 3D: cheap, deterministic stand-in for brain folds. */
const FOLD_DIRS = [[0.8, 0.3, 0.5], [-0.4, 0.9, 0.2], [0.3, -0.5, 0.8], [0.6, 0.6, -0.5], [-0.7, 0.2, 0.7], [0.1, 0.8, -0.6]];
function fold(x: number, y: number, z: number): number {
  let v = 0;
  FOLD_DIRS.forEach(([a, b, c], i) => {
    const f = TISSUE.foldScale * (1 + i * 0.37);
    v += 1 - Math.abs(Math.sin(f * (a! * x + b! * y + c! * z) + i * 1.7 + Math.sin(f * 0.5 * (b! * x - c! * z))));
  });
  return v / FOLD_DIRS.length;
}

function foldedGeometry(seed: number): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, TISSUE.segments[0], TISSUE.segments[1]);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const k = 1 - TISSUE.foldDepth + TISSUE.foldDepth * fold(x + seed, y - seed * 0.5, z + seed * 0.3);
    pos.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
}

function mount(subject: Subject): void {
  const app = document.getElementById('app')!;
  const stage = el('div', { className: 'stage' });
  const title = el('h1', { text: subject.title });
  const blurb = el('p', { className: 'muted', text: subject.blurb });
  const slider = Object.assign(document.createElement('input'), { type: 'range', min: '0', max: '1', step: '0.01', value: '0' });
  slider.setAttribute('aria-label', 'Pull apart');
  const sliderLabel = el('span', { className: 'muted', text: 'Together' });
  const card = el('section', { className: 'card hidden' });
  app.replaceChildren(el('header', {}, [title, blurb]), el('div', { className: 'controls' }, [el('span', { text: 'Pull apart' }), slider, sliderLabel]), stage, card);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  stage.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(VIEW.fov, 1, 0.1, 200);
  camera.position.set(20, 12, 30);
  scene.add(new THREE.HemisphereLight(0xfff4ee, 0x3a2a30, 1.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(5, 10, 8);
  scene.add(sun);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.enableZoom = false;

  const meshes = subject.parts.map((p, i) => {
    const color = new THREE.Color(TISSUE.base).lerp(new THREE.Color(p.color), TISSUE.tint);
    const mat = new THREE.MeshStandardMaterial({ color, transparent: true, opacity: VIEW.opacity, roughness: 0.6, metalness: 0, flatShading: false, depthWrite: false });
    const m = new THREE.Mesh(foldedGeometry(i * 1.37), mat);
    m.scale.set(...p.size);
    m.position.set(...p.center);
    m.userData.part = p;
    scene.add(m);
    return m;
  });

  let target = 0;
  let picked: THREE.Mesh | null = null;
  slider.addEventListener('input', () => {
    target = explodeDistance(subject, Number(slider.value));
    sliderLabel.textContent = target < 0.1 ? 'Together' : `${target.toFixed(1)} in`;
  });

  const showPart = (p: Part | null) => {
    card.classList.toggle('hidden', !p);
    if (!p) return card.replaceChildren();
    const close = el('button', { className: 'close', text: 'Close', onClick: () => select(null) });
    card.replaceChildren(el('div', { className: 'card-head' }, [el('h2', { text: p.name }), close]), el('p', { text: p.does }), el('ul', {}, p.facts.map((f) => el('li', { text: f }))));
  };
  const select = (m: THREE.Mesh | null) => {
    picked = m;
    for (const x of meshes) (x.material as THREE.MeshStandardMaterial).opacity = !m ? VIEW.opacity : x === m ? VIEW.pickedOpacity : VIEW.dimOpacity;
    showPart(m ? (m.userData.part as Part) : null);
  };

  const ray = new THREE.Raycaster();
  let down: { x: number; y: number } | null = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > VIEW.tapSlopPx) return;
    const r = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const hit = ray.intersectObjects(meshes)[0];
    select(hit ? (hit.object as THREE.Mesh) : null);
  });

  let shown = 0;
  const resize = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(stage);
  resize();
  renderer.setAnimationLoop(() => {
    shown += (target - shown) * VIEW.ease;
    for (const m of meshes) m.position.set(...explodedCenter(subject, m.userData.part as Part, shown));
    controls.target.set(0, 0, 0);
    camera.position.setLength(VIEW.nearDistance + shown * VIEW.perInch); // frame the parts as they spread
    controls.update();
    renderer.render(scene, camera);
  });
  void picked;
}

mount(SUBJECTS[0]!);
showBuildStamp();
