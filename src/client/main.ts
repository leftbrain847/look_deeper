/**
 * Look Deeper: a 3D visual learning app. Pull a subject apart, tap a part to learn it.
 * Runs fully in the browser (no network). shapes.ts and the explode/pick logic are meant to move into 3D_engine.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { explodeDistance, explodedCenter } from '../explode';
import { SUBJECTS, type Part, type Subject } from '../subjects';
import { showBuildStamp } from './build_stamp';
import { buildGeometry, tissueMaterial } from './shapes';
import { el } from './ui';

const VIEW = {
  fov: 38, fitMargin: 0.8, startDir: [1, 0.3, 0.2] as const,
  opacity: 0.92, pickedOpacity: 1, dimOpacity: 0.14, ease: 0.15, tapSlopPx: 6, autoSpin: 0.0016,
};

function mount(subject: Subject): void {
  const app = document.getElementById('app')!;
  const stage = el('div', { className: 'stage' });
  const slider = Object.assign(document.createElement('input'), { type: 'range', min: '0', max: '1', step: '0.01', value: '0' });
  slider.setAttribute('aria-label', 'Pull apart');
  const sliderLabel = el('span', { className: 'muted', text: 'Together' });
  const card = el('section', { className: 'card hidden' });
  app.replaceChildren(
    el('header', {}, [el('h1', { text: subject.title }), el('p', { className: 'muted', text: subject.blurb })]),
    el('div', { className: 'controls' }, [el('span', { text: 'Pull apart' }), slider, sliderLabel]),
    stage, card,
  );

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  stage.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(VIEW.fov, 1, 0.1, 200);
  camera.position.set(...VIEW.startDir).setLength(20);
  scene.add(new THREE.HemisphereLight(0xfff1ea, 0x2a1d24, 1.4));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(6, 10, 8);
  const rim = new THREE.DirectionalLight(0x9fc4ff, 1.4);
  rim.position.set(-8, 3, -9);
  scene.add(key, rim);
  const controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enableDamping: true, enablePan: false, enableZoom: false });

  const meshes = subject.parts.map((p) => {
    const m = new THREE.Mesh(buildGeometry(p.shape, p.center), tissueMaterial(subject.look.base, p.color, subject.look.tint, subject.look.sulcusDarken));
    m.position.set(...p.center);
    m.userData.part = p;
    m.geometry.computeBoundingSphere();
    m.userData.radius = m.geometry.boundingSphere!.radius;
    scene.add(m);
    return m;
  });

  let target = 0;
  let touched = false;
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
    for (const x of meshes) {
      const mat = x.material as THREE.MeshPhysicalMaterial;
      mat.opacity = !m ? VIEW.opacity : x === m ? VIEW.pickedOpacity : VIEW.dimOpacity;
      mat.emissive.set(x === m ? (x.userData.part as Part).color : '#000000');
      mat.emissiveIntensity = x === m ? 0.18 : 0;
    }
    showPart(m ? (m.userData.part as Part) : null);
  };

  const ray = new THREE.Raycaster();
  let down: { x: number; y: number } | null = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; touched = true; });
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
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  renderer.setAnimationLoop(() => {
    shown += (target - shown) * VIEW.ease;
    for (const m of meshes) m.position.set(...explodedCenter(subject, m.userData.part as Part, shown));
    if (!touched && !reduceMotion) camera.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), VIEW.autoSpin);
    // Fit: the closest camera distance at which every part (centre plus a bounding radius) is inside both view angles.
    const tanV = Math.tan(THREE.MathUtils.degToRad(VIEW.fov / 2));
    const tanH = tanV * camera.aspect;
    const dir = camera.position.clone().normalize();
    const right = new THREE.Vector3().crossVectors(camera.up, dir).normalize();
    const up = new THREE.Vector3().crossVectors(dir, right);
    let need = 0;
    for (const m of meshes) {
      const r = (m.userData.radius as number) * VIEW.fitMargin;
      const depth = m.position.dot(dir);
      need = Math.max(need, (Math.abs(m.position.dot(right)) + r) / tanH + depth, (Math.abs(m.position.dot(up)) + r) / tanV + depth);
    }
    camera.position.setLength(need);
    controls.update();
    renderer.render(scene, camera);
  });
}

mount(SUBJECTS[0]!);
showBuildStamp();
