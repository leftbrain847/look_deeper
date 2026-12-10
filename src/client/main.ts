/**
 * Look Deeper: a 3D visual learning app. A library of subjects; open one, pull it apart, tap a part to learn it.
 * Runs fully in the browser (no network). shapes.ts, materials.ts and the explode/fit/pick logic are meant to move into 3D_engine.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { explodeDistance, explodedCenter } from '../explode';
import { SUBJECTS, type Part, type Subject } from '../subjects';
import { showBuildStamp } from './build_stamp';
import { applyMotion, buildPart, type Mover } from './shapes';
import { el } from './ui';

const VIEW = {
  fov: 38, fitMargin: 0.85, focusMargin: 1.6, focusEase: 0.12, dimOpacity: 0.12, highlight: 0.2,
  ease: 0.15, tapSlopPx: 6, autoSpin: 0.0016, thumb: { w: 640, h: 400 },
};

/** A subject's built scene, shared by its library preview and the viewer. */
interface Built { scene: THREE.Scene; objects: THREE.Object3D[]; movers: Mover[] }
const built = new Map<string, Built>();

function lights(scene: THREE.Scene): void {
  scene.add(new THREE.HemisphereLight(0xfff1ea, 0x1d1a22, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(6, 10, 8);
  const rim = new THREE.DirectionalLight(0x9fc4ff, 1.3);
  rim.position.set(-8, 3, -9);
  scene.add(key, rim);
}

function build(subject: Subject): Built {
  const hit = built.get(subject.id);
  if (hit) return hit;
  const scene = new THREE.Scene();
  lights(scene);
  const movers: Mover[] = [];
  const objects = subject.parts.map((p) => buildPart(p, subject, movers));
  scene.add(...objects);
  const b = { scene, objects, movers };
  built.set(subject.id, b);
  return b;
}

const environments = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
function environmentFor(renderer: THREE.WebGLRenderer): THREE.Texture {
  let env = environments.get(renderer);
  if (!env) {
    const pm = new THREE.PMREMGenerator(renderer);
    env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    environments.set(renderer, env);
  }
  return env;
}

/** Closest camera distance along `dir` at which every part fits inside both view angles. */
function fitDistance(camera: THREE.PerspectiveCamera, objects: THREE.Object3D[], margin: number, focus = new THREE.Vector3()): number {
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const tanH = tanV * camera.aspect;
  const dir = camera.position.clone().sub(focus).normalize();
  const right = new THREE.Vector3().crossVectors(camera.up, dir).normalize();
  const up = new THREE.Vector3().crossVectors(dir, right);
  let need = 0;
  for (const o of objects) {
    const c = o.position.clone().add(o.userData.offset as THREE.Vector3).sub(focus);
    const r = (o.userData.radius as number) * margin;
    const depth = c.dot(dir);
    need = Math.max(need, (Math.abs(c.dot(right)) + r) / tanH + depth, (Math.abs(c.dot(up)) + r) / tanV + depth);
  }
  return need;
}

function placeParts(subject: Subject, b: Built, dist: number): void {
  b.objects.forEach((o) => o.position.set(...explodedCenter(subject, o.userData.part as Part, dist)));
}

/* ---------- Library ---------- */

const thumbs = new Map<string, string>();
async function renderThumbs(onEach: (id: string, url: string) => void): Promise<void> {
  const canvas = document.createElement('canvas');
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(VIEW.thumb.w, VIEW.thumb.h, false);
  r.toneMapping = THREE.ACESFilmicToneMapping;
  const cam = new THREE.PerspectiveCamera(VIEW.fov, VIEW.thumb.w / VIEW.thumb.h, 0.1, 400);
  for (const s of SUBJECTS) {
    if (thumbs.has(s.id)) { onEach(s.id, thumbs.get(s.id)!); continue; }
    await new Promise((res) => setTimeout(res, 30)); // let the page paint between subjects
    const b = build(s);
    placeParts(s, b, explodeDistance(s, 0.12));
    b.scene.environment = environmentFor(r);
    cam.position.set(...s.view.dir).normalize();
    cam.position.setLength(fitDistance(cam, b.objects, 0.95));
    cam.lookAt(0, 0, 0);
    r.render(b.scene, cam);
    const url = canvas.toDataURL('image/png');
    thumbs.set(s.id, url);
    onEach(s.id, url);
  }
  r.dispose();
}

function showLibrary(app: HTMLElement): void {
  const cards = SUBJECTS.map((s) => {
    const img = Object.assign(document.createElement('img'), { alt: '' });
    if (thumbs.has(s.id)) img.src = thumbs.get(s.id)!;
    const card = el('a', { className: 'subject' }, [
      el('div', { className: 'thumb' }, [img]),
      el('div', { className: 'meta' }, [
        el('h2', { text: s.title }),
        el('p', { className: 'muted', text: s.tagline }),
        el('span', { className: 'count', text: `${s.parts.length} parts` }),
      ]),
    ]);
    card.href = `#${s.id}`;
    card.dataset.id = s.id;
    return card;
  });
  app.replaceChildren(el('div', { className: 'library' }, [
    el('header', { className: 'lib-head' }, [el('h1', { text: 'Look Deeper' }), el('p', { className: 'muted', text: 'Pull things apart. See how they work.' })]),
    el('div', { className: 'grid' }, cards),
  ]));
  void renderThumbs((id, url) => {
    const img = app.querySelector<HTMLImageElement>(`.subject[data-id="${id}"] img`);
    if (img && !img.src) { img.src = url; img.classList.add('in'); }
  });
}

/* ---------- Viewer ---------- */

let stopViewer: (() => void) | null = null;

function showViewer(app: HTMLElement, subject: Subject): void {
  const b = build(subject);
  const stage = el('div', { className: 'stage' });
  const slider = Object.assign(document.createElement('input'), { type: 'range', min: '0', max: '1', step: '0.01', value: '0' });
  slider.setAttribute('aria-label', 'Pull apart');
  const sliderLabel = el('span', { className: 'muted value', text: 'Apart' });
  const run = subject.view.run ? el('button', { className: 'pill', text: subject.view.run.label }) : null;
  const card = el('section', { className: 'card hidden' });
  const chips = el('div', { className: 'chips' }, subject.parts.map((p) => {
    const c = el('button', { className: 'chip', text: p.name, onClick: () => select(b.objects.find((o) => (o.userData.part as Part).id === p.id) ?? null) });
    c.dataset.id = p.id;
    return c;
  }));
  const back = el('a', { className: 'back' });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  path.setAttribute('d', 'M15 5l-7 7 7 7');
  svg.appendChild(path);
  back.appendChild(svg);
  back.href = '#';
  back.setAttribute('aria-label', 'Back to library');
  app.replaceChildren(
    el('header', { className: 'bar' }, [back, el('div', {}, [el('h1', { text: subject.title }), el('p', { className: 'muted', text: subject.blurb })])]),
    el('div', { className: 'controls' }, [el('span', { className: 'muted', text: 'Together' }), slider, sliderLabel, ...(run ? [run] : [])]),
    stage, chips, card,
    el('p', { className: 'credit', text: subject.credit }),
  );

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  stage.appendChild(renderer.domElement);
  b.scene.environment = environmentFor(renderer);
  const camera = new THREE.PerspectiveCamera(VIEW.fov, 1, 0.1, 400);
  camera.position.set(...subject.view.dir).setLength(30);
  const controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enableDamping: true, enablePan: false, enableZoom: false });

  let target = 0, shown = 0, theta = 0, running = false, touched = false, last = performance.now();
  let focused: THREE.Object3D | null = null;
  const focusPoint = new THREE.Vector3();
  let dist = 30;
  slider.addEventListener('input', () => {
    target = explodeDistance(subject, Number(slider.value));
    sliderLabel.textContent = target < 0.05 ? 'Apart' : `${target.toFixed(1)} in`;
  });
  run?.addEventListener('click', () => {
    running = !running;
    run.classList.toggle('on', running);
    run.textContent = running ? 'Stop' : subject.view.run!.label;
  });

  function select(o: THREE.Object3D | null): void {
    const picked = o ? (o.userData.part as Part) : null;
    focused = o;
    for (const x of b.objects) {
      const on = x === o;
      x.traverse((m) => {
        const mat = (m as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined;
        if (!mat) return;
        const base = (mat.userData.baseOpacity as number | undefined) ?? 1;
        mat.opacity = (!o ? subject.look.opacity : on ? 1 : VIEW.dimOpacity) * base;
        mat.depthWrite = base === 1 && (!o || on);
        mat.emissive.set(on ? (x.userData.part as Part).color : '#000000');
        mat.emissiveIntensity = on ? VIEW.highlight : 0;
      });
    }
    chips.querySelectorAll<HTMLElement>('.chip').forEach((c) => c.classList.toggle('on', c.dataset.id === picked?.id));
    if (picked) chips.querySelector<HTMLElement>(`.chip[data-id="${picked.id}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    card.classList.toggle('hidden', !picked);
    if (!picked) { card.replaceChildren(); return; }
    const close = el('button', { className: 'close', text: 'Close', onClick: () => select(null) });
    card.replaceChildren(el('div', { className: 'card-head' }, [el('h2', { text: picked.name }), close]), el('p', { text: picked.does }), el('ul', {}, picked.facts.map((f) => el('li', { text: f }))));
  }
  select(null);

  const ray = new THREE.Raycaster();
  let down: { x: number; y: number } | null = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; touched = true; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > VIEW.tapSlopPx) return;
    const r = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    let hit: THREE.Object3D | null = ray.intersectObjects(b.objects, true)[0]?.object ?? null;
    while (hit && !hit.userData.part) hit = hit.parent;
    select(hit);
  });

  const resize = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  resize();
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  applyMotion(b.movers, 0);
  renderer.setAnimationLoop((now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    shown += (target - shown) * VIEW.ease;
    placeParts(subject, b, shown);
    if (running) { theta += dt * subject.view.run!.speed; applyMotion(b.movers, theta); }
    // Ease the orbit centre and distance toward the selected part, or back to the whole subject.
    const goal = focused ? focused.position.clone().add(focused.userData.offset as THREE.Vector3) : new THREE.Vector3();
    const offset = camera.position.clone().sub(controls.target);
    focusPoint.lerp(goal, VIEW.focusEase);
    if (!touched && !reduceMotion) offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), VIEW.autoSpin);
    controls.target.copy(focusPoint);
    camera.position.copy(focusPoint).add(offset);
    const want = focused ? fitDistance(camera, [focused], VIEW.focusMargin, focusPoint) : fitDistance(camera, b.objects, VIEW.fitMargin, focusPoint);
    dist += (want - dist) * VIEW.focusEase;
    camera.position.copy(focusPoint).add(offset.setLength(dist));
    controls.update();
    renderer.render(b.scene, camera);
  });

  stopViewer = () => {
    renderer.setAnimationLoop(null);
    ro.disconnect();
    controls.dispose();
    renderer.dispose();
    select(null);
    applyMotion(b.movers, 0);
    placeParts(subject, b, 0);
  };
}

/* ---------- Routing (plain #subject hash) ---------- */

function route(): void {
  const app = document.getElementById('app')!;
  stopViewer?.();
  stopViewer = null;
  const subject = SUBJECTS.find((s) => `#${s.id}` === location.hash);
  app.dataset.view = subject ? 'viewer' : 'library';
  if (subject) showViewer(app, subject);
  else showLibrary(app);
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
route();
showBuildStamp();
