import * as THREE from 'three';

const canvas = document.getElementById('bg-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 1.8, 9);

const light1 = new THREE.DirectionalLight('#fbbf24', 1.2);
light1.position.set(4, 6, 5);
scene.add(light1);

const light2 = new THREE.DirectionalLight('#22d3ee', 1.0);
light2.position.set(-5, -3, 4);
scene.add(light2);

scene.add(new THREE.AmbientLight('#94a3b8', 0.45));

// Floating wireframe 3D punched cards & binary rings
const group = new THREE.Group();
scene.add(group);

const cardMat = new THREE.MeshStandardMaterial({
  color: '#1e293b',
  roughness: 0.5,
  metalness: 0.4,
  transparent: true,
  opacity: 0.45,
});
const wireMat = new THREE.MeshBasicMaterial({
  color: '#f59e0b',
  wireframe: true,
  transparent: true,
  opacity: 0.18,
});

for (let i = 0; i < 7; i++) {
  const card = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.45, 0.03), i % 2 === 0 ? cardMat : wireMat);
  card.position.set((i - 3) * 1.9, Math.sin(i * 1.1) * 1.2, -2 - (i % 3) * 1.4);
  card.rotation.set(0.2 * i, 0.35 * i, 0.1 * i);
  card.userData = { speed: 0.12 + i * 0.02, offset: i };
  group.add(card);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

let last = null;
function animate(now) {
  if (last === null) last = now;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;

  for (const child of group.children) {
    child.rotation.y += dt * child.userData.speed;
    child.rotation.x += dt * child.userData.speed * 0.5;
    child.position.y += Math.sin(now * 0.0008 + child.userData.offset) * 0.0015;
  }

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
