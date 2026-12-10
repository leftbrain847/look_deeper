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

const VIEW = { fov: 40, distance: 26, opacity: 0.5, pickedOpacity: 0.85, ease: 0.15, tapSlopPx: 6 };

function mount(subject: Subject): void {
  const app = document.getElementById('app')!;
  const stage = el('div', { className: 'stage' });
  const title = el('h1', { text: subject.title });
  const blurb = el('p', { className: 'muted', text: subject.blurb });
  const slider = Object.assign(document.createElement('input'), { type: 'range', min: '0', max: '1', step: '0.01', value: '0' });
  slider.setAttribute('aria-label', 'Pull apart');
  const sliderLabel = el('span', { className: 'muted', text: 'Together' });
  const card = el('section', { className: 'card hidden' });
  app.replaceChildren(el('header', {}, [title, blurb]), stage, el('div', { className: 'controls' }, [el('span', { text: 'Pull apart' }), slider, sliderLabel]), card);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  stage.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(VIEW.fov, 1, 0.1, 200);
  camera.position.set(20, 12, 30);
  scene.add(new THREE.AmbientLight(0xffffff, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(5, 10, 8);
  scene.add(sun);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;

  const geo = new THREE.SphereGeometry(1, 40, 28);
  const meshes = subject.parts.map((p) => {
    const mat = new THREE.MeshStandardMaterial({ color: p.color, transparent: true, opacity: VIEW.opacity, roughness: 0.35, depthWrite: false });
    const m = new THREE.Mesh(geo, mat);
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
    for (const x of meshes) (x.material as THREE.MeshStandardMaterial).opacity = !m ? VIEW.opacity : x === m ? VIEW.pickedOpacity : 0.15;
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
    controls.update();
    renderer.render(scene, camera);
  });
  void picked;
}

mount(SUBJECTS[0]!);
showBuildStamp();
