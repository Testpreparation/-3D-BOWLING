import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createBowlerAvatar, type AvatarMotion, type AvatarStyle } from './Avatar';

const stage = document.querySelector<HTMLElement>('#stage')!;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x202733);
const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
camera.position.set(0, 2.05, 8.6);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
stage.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1.05, 2);
controls.enableDamping = true;
controls.dampingFactor = .07;
controls.minDistance = 3.6;
controls.maxDistance = 9;
controls.maxPolarAngle = Math.PI * .82;

scene.add(new THREE.HemisphereLight(0xdce8ff, 0x33303a, 2.0));
const key = new THREE.DirectionalLight(0xffffff, 3.1);
key.position.set(-3, 6, 4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); scene.add(key);
const fill = new THREE.DirectionalLight(0x9bbcff, 1.15); fill.position.set(4, 3, -3); scene.add(fill);
const rim = new THREE.PointLight(0xd7a84e, 18, 8); rim.position.set(0, 3.4, -2.5); scene.add(rim);

const floor = new THREE.Mesh(new THREE.CircleGeometry(3.1, 64), new THREE.MeshStandardMaterial({color:0x303a48,roughness:.86}));
floor.rotation.x = -Math.PI/2; floor.position.y = -.02; floor.position.z = 2; floor.receiveShadow = true; scene.add(floor);
const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05,.012,8,96), new THREE.MeshBasicMaterial({color:0x66788d,transparent:true,opacity:.45}));
ring.rotation.x = Math.PI/2; ring.position.y = .005; ring.position.z = 2; scene.add(ring);

let style: AvatarStyle = {gender:'male',hairStyle:'short'};
let avatar = createBowlerAvatar(style);
avatar.group.position.set(0, 0, 0);
scene.add(avatar.group);
let motion: AvatarMotion = 'idle';
const clock = new THREE.Clock();

function rebuild() {
  scene.remove(avatar.group);
  avatar = createBowlerAvatar(style);
  avatar.group.position.set(0, 0, 0);
  avatar.setMotion(motion);
  scene.add(avatar.group);
}
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  camera.aspect = w / Math.max(h,1); camera.updateProjectionMatrix();
  renderer.setSize(w,h,false);
}
new ResizeObserver(resize).observe(stage); resize();

document.querySelectorAll<HTMLSelectElement>('select').forEach(el => {
  el.addEventListener('change', () => {
    const v = el.value;
    if (el.id === 'gender') { style.gender = v as 'male'|'female'; if (v === 'female' && style.hairStyle === 'short') style.hairStyle = 'long'; }
    if (el.id === 'hairStyle') style.hairStyle = v as 'short'|'long'|'spiky';
    if (el.id === 'skin') style.skin = Number(v);
    if (el.id === 'hair') style.hair = Number(v);
    if (el.id === 'shirt') style.shirt = Number(v);
    if (el.id === 'pants') style.pants = Number(v);
    rebuild();
  });
});
document.querySelectorAll<HTMLButtonElement>('[data-motion]').forEach(btn => btn.addEventListener('click', () => {
  motion = btn.dataset.motion as AvatarMotion;
  avatar.setMotion(motion);
  document.querySelectorAll('[data-motion]').forEach(b => b.classList.toggle('active', b === btn));
}));
document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach(btn => btn.addEventListener('click', () => {
  const view = btn.dataset.view;
  const positions: Record<string, THREE.Vector3> = {
    front: new THREE.Vector3(0,2.05,8.6),
    side: new THREE.Vector3(6.6,2.05,2),
    back: new THREE.Vector3(0,2.05,-4.6)
  };
  camera.position.copy(positions[view!]); controls.target.set(0,1.05,2); controls.update();
  document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('active', b === btn));
}));
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), .05);
  avatar.update(dt); controls.update(); renderer.render(scene,camera);
}
animate();
