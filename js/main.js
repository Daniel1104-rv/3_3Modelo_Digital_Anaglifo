import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { AnaglyphEffect } from 'three/addons/effects/AnaglyphEffect.js';

let container, camera, scene, renderer, effect, controls, mixer;
const clock = new THREE.Clock();

init();
animate();

function init() {
  // 📦 Obtener el contenedor del HTML
  container = document.getElementById('viewer-container');

  // 🎥 Cámara con proporción inicial basada en el contenedor
  const rect = container.getBoundingClientRect();
  camera = new THREE.PerspectiveCamera(65, rect.width / rect.height, 1, 4000);
  camera.position.set(0, 170, 380);

  // 🌆 Escena
  scene = new THREE.Scene();

  const path = 'textures/cube/pisa/';
  const format = '.png';
  const urls = [
    path + 'px' + format, path + 'nx' + format,
    path + 'py' + format, path + 'ny' + format,
    path + 'pz' + format, path + 'nz' + format
  ];
  const textureCube = new THREE.CubeTextureLoader().load(urls);
  scene.background = textureCube;
  scene.environment = textureCube;

  // 💡 Iluminación
  const ambient = new THREE.AmbientLight(0xffffff, 0.6);
  scene.add(ambient);

  const warmLight = new THREE.DirectionalLight(0xffcc88, 1.3);
  warmLight.position.set(200, 300, 150);
  scene.add(warmLight);

  const coolLight = new THREE.DirectionalLight(0x88ccff, 1.3);
  coolLight.position.set(-200, 200, -150);
  scene.add(coolLight);

  // 🌍 Piso con cuadrícula
  const grid = new THREE.GridHelper(3000, 100, 0x00ffff, 0xff0000);
  grid.position.y = -100;
  grid.material.opacity = 0.25;
  grid.material.transparent = true;
  scene.add(grid);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(5000, 5000),
    new THREE.MeshStandardMaterial({
      color: 0x444444,
      roughness: 0.7,
      metalness: 0.3
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -100;
  floor.receiveShadow = true;
  scene.add(floor);

  // 🖥️ Renderer ajustado al contenedor
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(rect.width, rect.height);
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);

  // 🕶️ Efecto Anaglifo
  effect = new AnaglyphEffect(renderer);
  effect.setSize(rect.width, rect.height);
  effect.eyeSep = 0.06; // ajuste natural para que no se vea exagerado

  // 🔴 Rojo izquierda | 🔵 Cian derecha (correctamente invertido)
  effect.colorMatrixLeft = new THREE.Matrix3().fromArray([
    -0.0434706, 0.378476, -0.0721527,
    -0.0879388, 0.73364, -0.112961,
    -0.00155529, -0.0184503, 1.2264
  ]);
  effect.colorMatrixRight = new THREE.Matrix3().fromArray([
    0.456100, -0.0400822, -0.0152161,
    0.500484, -0.0378246, -0.0205971,
    0.176381, -0.0157589, -0.00546856
  ]);

  // 🎮 Controles
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.target.set(0, 120, 40);
  controls.update();

  // 📦 Cargar modelo FBX
  const loader = new FBXLoader();
  loader.load(
    'models/fbx/Maw J Laygo.fbx',
    function (object) {
      mixer = new THREE.AnimationMixer(object);
      object.scale.set(1.5, 1.5, 1.5);
      object.position.set(0, -100, 80);
      object.rotation.y = Math.PI;

      object.traverse(function (child) {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          child.material.envMap = textureCube;
          child.material.envMapIntensity = 0.8;
          child.material.metalness = 0.6;
          child.material.roughness = 0.35;
          child.material.color = new THREE.Color(0xdddddd);
        }
      });

      scene.add(object);
      console.log('✅ Modelo cargado con proporción real y efecto 3D correcto.');
    },
    (xhr) => console.log((xhr.loaded / xhr.total * 100) + '% cargado'),
    (error) => console.error('❌ Error al cargar modelo:', error)
  );

  // 📏 Evento resize
  window.addEventListener('resize', onWindowResize);
}

function onWindowResize() {
  const rect = container.getBoundingClientRect();
  camera.aspect = rect.width / rect.height;
  camera.updateProjectionMatrix();
  effect.setSize(rect.width, rect.height);
}

function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  if (mixer) mixer.update(delta);
  // 🔁 Movimiento simulado (balanceo suave)
if (scene.children.length > 0) {
  const model = scene.children.find(obj => obj.type === "Group" || obj.type === "Object3D");
  if (model) {
    const t = performance.now() * 0.001;
    model.rotation.y = Math.PI + Math.sin(t * 0.5) * 0.05; // ligero balanceo lateral
    model.position.y = -100 + Math.sin(t * 2) * 2; // leve movimiento vertical
  }
}

  controls.update();
  effect.render(scene, camera);
}
