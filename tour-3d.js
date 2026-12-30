import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvasContainer = document.getElementById('stage-3d');
if (!canvasContainer) {
  throw new Error('Missing #stage-3d container');
}

const isEn = (document.documentElement.lang || '').toLowerCase().startsWith('en');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const POI_DATA = {
  estate: [
    {
      id: 'chateau',
      label: isEn ? 'Main Château (24.3 m)' : 'Château principal (24,3 m)',
      tag: isEn ? '19th century · 473 m²' : 'XIXe siècle · 473 m²',
      desc: isEn
        ? 'Central stone body (14.28 m) flanked by two 2-storey corner towers (4.96 m and 5.03 m), five dormer windows and Dourgne slate roofs.'
        : 'Corps central en pierre (14,28 m) flanqué de deux tours de 2 étages (4,96 m et 5,03 m), cinq chiens-assis et toiture en ardoises de Dourgne.',
      pos: [0, 5.5, 0],
      cam: [24, 15, 28],
      target: [0, 4.5, 0]
    },
    {
      id: 'pool',
      label: isEn ? '12 × 6 m Swimming Pool' : 'Piscine 12 × 6 m',
      tag: isEn ? 'Fenced 5,000 m² area' : 'Zone clôturée 5 000 m²',
      desc: isEn
        ? 'Outdoor 12 × 6 m pool with Roman steps and uniform 1.50 m flat depth, set inside a fully fenced lawn surrounded by mature trees.'
        : 'Bassin extérieur de 12 × 6 m avec escalier roman et fond plat uniforme de 1,50 m, dans un espace clôturé entouré de grands arbres.',
      pos: [22, 1.2, 8],
      cam: [34, 11, 22],
      target: [22, 0.5, 8]
    },
    {
      id: 'driveway',
      label: isEn ? 'Lime-Tree Driveway & Lavoir' : 'Allée de tilleuls & lavoir',
      tag: isEn ? '1 Chemin de Fontguitard' : '1 Chemin de Fontguitard',
      desc: isEn
        ? '200 m lime-tree driveway leading to the wrought-iron entrance gates, passing the historic village washhouse (lavoir).'
        : 'Allée de tilleuls de 200 m menant au portail en fer forgé, bordée par le très ancien lavoir villageois.',
      pos: [-16, 1.5, 20],
      cam: [-26, 11, 36],
      target: [-10, 1.5, 16]
    },
    {
      id: 'sor',
      label: isEn ? 'The Sor River & 2.5 ha Park' : 'La rivière du Sor & parc 2,5 ha',
      tag: isEn ? 'Pays de Cocagne · Tarn' : 'Pays de Cocagne · Tarn',
      desc: isEn
        ? '2.46 hectares of wooded parkland sloping gently down toward the Sor river, beneath unpolluted starry night skies.'
        : '2,46 hectares de parc arboré descendant doucement vers la rivière du Sor, sous un ciel étoilé sans pollution lumineuse.',
      pos: [-12, 0.5, -24],
      cam: [-24, 14, -36],
      target: [-4, 1.5, -16]
    }
  ],
  floor1: [
    {
      id: 'hallway',
      label: isEn ? 'Grand Staircase & Hallway' : 'Grand escalier & couloir',
      tag: isEn ? '10.70 m hallway · 2.31 m stairs' : 'Couloir 10,70 m · Escalier 2,31 m',
      desc: isEn
        ? 'Central wooden staircase (2.31 m wide) opening onto the 10.70 m parquet hallway linking the main bedrooms and flanking towers.'
        : 'Escalier tournant en bois (2,31 m de large) ouvrant sur le couloir central de 10,70 m en parquet distribuant les chambres et les tours.',
      pos: [0, 1.2, 0],
      cam: [0, 14, 13],
      target: [0, 0.6, 0]
    },
    {
      id: 'suite-north',
      label: isEn ? 'North Wing Rooms' : 'Chambres aile Nord',
      tag: isEn ? '5.30 × 4.54 m & 5.00 × 4.54 m' : '5,30 × 4,54 m & 5,00 × 4,54 m',
      desc: isEn
        ? 'Two generous period bedrooms facing the park and courtyard, framed by 58 cm exterior stone walls and 40 cm load-bearing walls.'
        : 'Deux grandes chambres d\'époque donnant sur le parc et la cour, protégées par des murs extérieurs en pierre de 58 cm et murs porteurs de 40 cm.',
      pos: [-4.2, 1.2, 0],
      cam: [-10, 11, 12],
      target: [-4.5, 0.6, 0]
    },
    {
      id: 'tower-north',
      label: isEn ? 'North Corner Tower' : 'Tour d\'angle Nord',
      tag: isEn ? '4.38 × 4.33 m · Corner fireplace' : '4,38 × 4,33 m · Cheminée d\'angle',
      desc: isEn
        ? 'Flanking tower room featuring a corner fireplace, tall windows overlooking the trees and an adjacent shower/WC alcove.'
        : 'Pièce de la tour Nord avec cheminée d\'angle, grandes fenêtres sur les arbres et espace salle d\'eau / WC attenant.',
      pos: [-9.8, 1.2, -1.2],
      cam: [-17, 10, 9],
      target: [-9.8, 0.8, -1.2]
    },
    {
      id: 'suite-south',
      label: isEn ? 'South Wing Rooms & Shower' : 'Chambres aile Sud & salle d\'eau',
      tag: isEn ? '5.80 × 5.50 m & 4.69 × 2.80 m' : '5,80 × 5,50 m & 4,69 × 2,80 m',
      desc: isEn
        ? 'Spacious 32 m² main bedroom paired with an adjoining room and dedicated shower room (2.81 × 2.24 m).'
        : 'Grande chambre principale d\'environ 32 m² associée à une seconde pièce et à une salle d\'eau dédiée (2,81 × 2,24 m).',
      pos: [4.6, 1.2, 0.4],
      cam: [11, 11, 13],
      target: [4.6, 0.6, 0.4]
    },
    {
      id: 'tower-south',
      label: isEn ? 'South Corner Tower' : 'Tour d\'angle Sud',
      tag: isEn ? '4.45 × 4.33 m · Curved fireplace' : '4,45 × 4,33 m · Cheminée courbe',
      desc: isEn
        ? 'South tower room with its signature curved corner fireplace, second shower room (2.96 m) and bright views over the park.'
        : 'Pièce de la tour Sud reconnaissable à sa cheminée d\'angle arrondie, sa seconde salle d\'eau (2,96 m) et sa vue sur le parc.',
      pos: [9.8, 1.2, 1.0],
      cam: [17, 10, 11],
      target: [9.8, 0.8, 1.0]
    }
  ]
};

// Renderer & Scene
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
canvasContainer.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const daySkyColor = new THREE.Color('#dce8ec');
const nightSkyColor = new THREE.Color('#0c1522');
scene.background = daySkyColor.clone();
scene.fog = new THREE.FogExp2('#dce8ec', 0.0075);

const camera = new THREE.PerspectiveCamera(44, 16 / 10, 0.2, 260);
camera.position.set(28, 18, 34);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxPolarAngle = Math.PI / 2 - 0.04;
controls.minDistance = 6;
controls.maxDistance = 85;
controls.target.set(2, 3.5, 2);

// Lighting
const hemiLight = new THREE.HemisphereLight('#fffaf0', '#4f6b53', 0.85);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight('#fff4de', 1.65);
sunLight.position.set(28, 38, 24);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 120;
sunLight.shadow.camera.left = -45;
sunLight.shadow.camera.right = 45;
sunLight.shadow.camera.top = 45;
sunLight.shadow.camera.bottom = -45;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight('#bfd7e8', 0.45);
fillLight.position.set(-22, 16, -24);
scene.add(fillLight);

// Shared Materials (inspired by real château palette)
const matStone = new THREE.MeshStandardMaterial({ color: '#e6dcc9', roughness: 0.85 });
const matStoneTrim = new THREE.MeshStandardMaterial({ color: '#f2ece0', roughness: 0.78 });
const matSlate = new THREE.MeshStandardMaterial({ color: '#394957', roughness: 0.62, metalness: 0.12 });
const matTile = new THREE.MeshStandardMaterial({ color: '#a86443', roughness: 0.8 });
const matShutter = new THREE.MeshStandardMaterial({ color: '#f8f6f1', roughness: 0.65 });
const matWood = new THREE.MeshStandardMaterial({ color: '#6b4a30', roughness: 0.78 });
const matParquet = new THREE.MeshStandardMaterial({ color: '#b48756', roughness: 0.72 });
const matWallCut = new THREE.MeshStandardMaterial({ color: '#ebe3d4', roughness: 0.86 });
const matPartition = new THREE.MeshStandardMaterial({ color: '#f5f1e8', roughness: 0.82 });
const matGlass = new THREE.MeshStandardMaterial({
  color: '#2c414f',
  emissive: '#ffb85c',
  emissiveIntensity: 0,
  roughness: 0.18,
  metalness: 0.45
});
const matPoolWater = new THREE.MeshStandardMaterial({
  color: '#28a9b8',
  emissive: '#0c4e59',
  emissiveIntensity: 0.18,
  roughness: 0.16,
  metalness: 0.15
});
const matRiver = new THREE.MeshStandardMaterial({
  color: '#3e7380',
  roughness: 0.25,
  metalness: 0.1
});
const matGrass = new THREE.MeshStandardMaterial({ color: '#5c7c52', roughness: 0.95 });
const matGravel = new THREE.MeshStandardMaterial({ color: '#d4cab6', roughness: 0.92 });
const matIron = new THREE.MeshStandardMaterial({ color: '#242a28', roughness: 0.5, metalness: 0.65 });
const matGold = new THREE.MeshStandardMaterial({ color: '#d8b062', roughness: 0.35, metalness: 0.75 });
const matBed = new THREE.MeshStandardMaterial({ color: '#f6f2ea', roughness: 0.85 });
const matBlanket = new THREE.MeshStandardMaterial({ color: '#7a2f3a', roughness: 0.88 });
const matShower = new THREE.MeshStandardMaterial({ color: '#d8e7eb', roughness: 0.35 });

// Starfield (visible in night mode)
const starCount = 650;
const starPos = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  const r = 95 + Math.random() * 55;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(0.15 + Math.random() * 0.85);
  starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
  starPos[i * 3 + 1] = r * Math.cos(phi);
  starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
const starMat = new THREE.PointsMaterial({ color: '#fff8e1', size: 0.8, transparent: true, opacity: 0 });
const stars = new THREE.Points(starGeo, starMat);
scene.add(stars);

// =========================================================================
// MODE 1 : LE DOMAINE (EXTÉRIEUR)
// =========================================================================
const estateGroup = new THREE.Group();
scene.add(estateGroup);

// Ground plane (2.5 ha park feel)
const ground = new THREE.Mesh(new THREE.CylinderGeometry(58, 60, 1.2, 64), matGrass);
ground.position.y = -0.6;
ground.receiveShadow = true;
estateGroup.add(ground);

// The Sor River (north-west / back edge)
const riverCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-48, 0.03, -18),
  new THREE.Vector3(-22, 0.03, -24),
  new THREE.Vector3(4, 0.03, -26),
  new THREE.Vector3(32, 0.03, -22),
  new THREE.Vector3(50, 0.03, -14)
]);
const riverGeo = new THREE.TubeGeometry(riverCurve, 48, 3.2, 8, false);
riverGeo.scale(1, 0.05, 1);
const river = new THREE.Mesh(riverGeo, matRiver);
river.position.y = 0.05;
river.receiveShadow = true;
estateGroup.add(river);

// Driveway (allée de tilleuls) & forecourt
const forecourt = new THREE.Mesh(new THREE.BoxGeometry(28, 0.08, 12), matGravel);
forecourt.position.set(0, 0.04, 10.5);
forecourt.receiveShadow = true;
estateGroup.add(forecourt);

const driveway = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.07, 36), matGravel);
driveway.position.set(-13, 0.035, 29);
driveway.rotation.y = 0.34;
driveway.receiveShadow = true;
estateGroup.add(driveway);

// Wrought-iron entrance gates
function addGatePillar(x, z) {
  const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.5, 0.65), matStoneTrim);
  pillar.position.set(x, 1.25, z);
  pillar.castShadow = true;
  pillar.receiveShadow = true;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), matStoneTrim);
  cap.position.set(x, 2.68, z);
  estateGroup.add(pillar, cap);
}
addGatePillar(-8.8, 16.5);
addGatePillar(-4.4, 18.0);

// Historic Lavoir along driveway
const lavoirGroup = new THREE.Group();
lavoirGroup.position.set(-16.5, 0, 22);
lavoirGroup.rotation.y = 0.34;
const lavoirBasin = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.65, 2.4), matStone);
lavoirBasin.position.y = 0.32;
lavoirBasin.castShadow = true;
const lavoirWater = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.8), matRiver);
lavoirWater.rotation.x = -Math.PI / 2;
lavoirWater.position.y = 0.66;
const lavoirRoof = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 2.8), matTile);
lavoirRoof.position.set(0, 2.1, 0);
lavoirRoof.rotation.x = 0.18;
lavoirRoof.castShadow = true;
for (const [px, pz] of [[-1.5, -1.0], [1.5, -1.0], [-1.5, 1.0], [1.5, 1.0]]) {
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.0, 0.16), matWood);
  post.position.set(px, 1.0, pz);
  lavoirGroup.add(post);
}
lavoirGroup.add(lavoirBasin, lavoirWater, lavoirRoof);
estateGroup.add(lavoirGroup);

// Main Château (true 24.27 m width: 4.96 + 14.28 + 5.03)
const chateau = new THREE.Group();
estateGroup.add(chateau);

function addWindow(parent, x, y, z, rotY = 0, w = 1.0, h = 1.75) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const pane = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), matGlass);
  const sL = new THREE.Mesh(new THREE.BoxGeometry(w * 0.45, h, 0.08), matShutter);
  sL.position.set(-w * 0.75, 0, 0.05);
  const sR = new THREE.Mesh(new THREE.BoxGeometry(w * 0.45, h, 0.08), matShutter);
  sR.position.set(w * 0.75, 0, 0.05);
  g.add(pane, sL, sR);
  parent.add(g);
}

// Central body: 14.28 m x 9.6 m, height 7.0 m (2 floors)
const body = new THREE.Mesh(new THREE.BoxGeometry(14.28, 7.0, 9.6), matStone);
body.position.set(0, 3.5, 0);
body.castShadow = true;
body.receiveShadow = true;
chateau.add(body);

// Horizontal stone cornice
const cornice = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.28, 9.95), matStoneTrim);
cornice.position.set(0, 7.05, 0);
chateau.add(cornice);

// Steep Dourgne slate mansard / hip roof on central body
const roofShape = new THREE.Shape();
roofShape.moveTo(-4.95, 0);
roofShape.lineTo(-3.2, 3.4);
roofShape.lineTo(3.2, 3.4);
roofShape.lineTo(4.95, 0);
roofShape.closePath();
const centralRoofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 14.5, bevelEnabled: false });
centralRoofGeo.rotateY(Math.PI / 2);
centralRoofGeo.translate(-7.25, 7.1, 0);
const centralRoof = new THREE.Mesh(centralRoofGeo, matSlate);
centralRoof.castShadow = true;
centralRoof.receiveShadow = true;
chateau.add(centralRoof);

// 5 dormer windows ("chiens-assis") on front & back
for (let i = -2; i <= 2; i++) {
  const dx = i * 2.6;
  for (const side of [1, -1]) {
    const dormer = new THREE.Group();
    dormer.position.set(dx, 8.25, side * 4.15);
    if (side === -1) dormer.rotation.y = Math.PI;
    const dBox = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.45, 1.1), matStoneTrim);
    const dWin = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.0, 0.14), matGlass);
    dWin.position.z = 0.52;
    const dRoof = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.75, 4), matSlate);
    dRoof.rotation.y = Math.PI / 4;
    dRoof.position.y = 1.05;
    dormer.add(dBox, dWin, dRoof);
    chateau.add(dormer);
  }
}

// Front & back windows + double entrance door
for (let i = -2; i <= 2; i++) {
  const wx = i * 2.6;
  // 1st floor windows (front & back)
  addWindow(chateau, wx, 5.1, 4.82, 0);
  addWindow(chateau, wx, 5.1, -4.82, Math.PI);
  // Ground floor windows (skip center front for entrance door)
  if (i !== 0) {
    addWindow(chateau, wx, 1.9, 4.82, 0);
  }
  addWindow(chateau, wx, 1.9, -4.82, Math.PI);
}

// Double wooden entrance door & stone steps
const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.55, 0.18), matWood);
door.position.set(0, 1.35, 4.82);
const step = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 0.9), matStoneTrim);
step.position.set(0, 0.12, 5.25);
chateau.add(door, step);

// Two flanking corner towers (4.96 m left, 5.03 m right, slightly taller)
function addTower(x, w, d) {
  const t = new THREE.Group();
  t.position.set(x, 0, 0.35);
  const tBody = new THREE.Mesh(new THREE.BoxGeometry(w, 8.2, d), matStone);
  tBody.position.y = 4.1;
  tBody.castShadow = true;
  tBody.receiveShadow = true;
  const tCornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.32, 0.28, d + 0.32), matStoneTrim);
  tCornice.position.y = 8.25;
  const tRoof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 4.2, 4), matSlate);
  tRoof.rotation.y = Math.PI / 4;
  tRoof.position.y = 10.4;
  tRoof.castShadow = true;
  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.85, 8), matGold);
  finial.position.y = 12.6;

  // Windows on front & side
  addWindow(t, 0, 2.0, d / 2 + 0.02, 0, 1.05, 1.8);
  addWindow(t, 0, 5.3, d / 2 + 0.02, 0, 1.05, 1.8);
  addWindow(t, 0, 2.0, -d / 2 - 0.02, Math.PI, 1.05, 1.8);
  addWindow(t, 0, 5.3, -d / 2 - 0.02, Math.PI, 1.05, 1.8);

  const sideSign = x < 0 ? -1 : 1;
  addWindow(t, sideSign * (w / 2 + 0.02), 2.0, 0, sideSign * Math.PI / 2, 1.0, 1.75);
  addWindow(t, sideSign * (w / 2 + 0.02), 5.3, 0, sideSign * Math.PI / 2, 1.0, 1.75);

  t.add(tBody, tCornice, tRoof, finial);
  chateau.add(t);
}
addTower(-9.62, 4.96, 10.4);
addTower(9.65, 5.03, 10.4);

// Rear annex / outbuilding wing (orangerie / gîtes wing)
const annex = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.6, 5.2), matStone);
annex.position.set(-7.5, 2.3, -7.4);
annex.castShadow = true;
annex.receiveShadow = true;
const annexRoof = new THREE.Mesh(new THREE.BoxGeometry(10.9, 0.35, 5.6), matTile);
annexRoof.position.set(-7.5, 4.9, -7.4);
annexRoof.rotation.x = -0.14;
annexRoof.castShadow = true;
chateau.add(annex, annexRoof);

// Swimming pool 12 x 6 m with Roman steps & fence
const poolGroup = new THREE.Group();
poolGroup.position.set(22, 0, 8);
estateGroup.add(poolGroup);

const poolDeck = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.14, 9.2), matStoneTrim);
poolDeck.position.y = 0.07;
poolDeck.receiveShadow = true;
poolGroup.add(poolDeck);

const poolWater = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.16, 6.0), matPoolWater);
poolWater.position.y = 0.12;
poolGroup.add(poolWater);

// Roman steps semi-circle at west end of pool
const romanSteps = new THREE.Mesh(
  new THREE.CylinderGeometry(1.5, 1.5, 0.17, 20, 1, false, Math.PI, Math.PI),
  matPoolWater
);
romanSteps.position.set(-6.0, 0.12, 0);
poolGroup.add(romanSteps);

// Perimeter pool safety fence
function addFenceSide(x, z, len, rotY = 0) {
  const f = new THREE.Group();
  f.position.set(x, 0, z);
  f.rotation.y = rotY;
  const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, 0.06), matIron);
  rail.position.y = 1.1;
  const railLow = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.05), matIron);
  railLow.position.y = 0.35;
  f.add(rail, railLow);
  const posts = Math.max(2, Math.floor(len / 3));
  for (let i = 0; i <= posts; i++) {
    const px = -len / 2 + (i * len) / posts;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.2, 0.07), matIron);
    post.position.set(px, 0.6, 0);
    f.add(post);
  }
  poolGroup.add(f);
}
addFenceSide(0, -6.2, 19, 0);
addFenceSide(0, 6.2, 19, 0);
addFenceSide(-9.5, 0, 12.4, Math.PI / 2);
addFenceSide(9.5, 0, 12.4, Math.PI / 2);

// Stylized park trees & lime-tree driveway
const matTrunk = new THREE.MeshStandardMaterial({ color: '#5c4330', roughness: 0.9 });
const foliageColors = ['#35583c', '#426b44', '#2c4c34', '#4e7548'];
const foliageMats = foliageColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.88 }));

function addTree(x, z, scale = 1, colorIdx = 0) {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.28 * scale, 2.6 * scale, 7), matTrunk);
  trunk.position.y = 1.3 * scale;
  trunk.castShadow = true;
  const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.9 * scale, 1), foliageMats[colorIdx % foliageMats.length]);
  crown1.position.set(0, 3.6 * scale, 0);
  crown1.castShadow = true;
  const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35 * scale, 1), foliageMats[(colorIdx + 1) % foliageMats.length]);
  crown2.position.set(0.8 * scale, 4.4 * scale, 0.4 * scale);
  crown2.castShadow = true;
  tree.add(trunk, crown1, crown2);
  estateGroup.add(tree);
}

// Lime trees lining the driveway
for (let i = 0; i < 5; i++) {
  const t = 18 + i * 6.5;
  addTree(-11.5 - i * 2.2, t, 1.05, i);
  addTree(-4.8 - i * 2.2, t + 1.8, 1.0, i + 1);
}

// Park trees surrounding château, pool and river
const parkTrees = [
  [-22, -6, 1.4], [-25, 4, 1.3], [-19, -15, 1.5], [-8, -16, 1.3],
  [5, -17, 1.45], [16, -15, 1.35], [28, -10, 1.5], [35, 2, 1.4],
  [35, 14, 1.35], [26, 20, 1.25], [14, 19, 1.2], [32, -4, 1.2],
  [-30, -12, 1.6], [19, -4, 1.15], [38, 8, 1.3], [-24, 14, 1.2]
];
parkTrees.forEach(([x, z, s], idx) => addTree(x, z, s, idx));

// =========================================================================
// MODE 2 : PLAN 3D DU 1ER ÉTAGE (COTES EXACTES DE PLAN_DU_CHATEAU.PDF)
// Total length 24.27 m (x: -12.135 .. +12.135), depth 10.70 m (z: -5.35 .. +5.35)
// =========================================================================
const floorGroup = new THREE.Group();
floorGroup.visible = false;
scene.add(floorGroup);

const WALL_H = 2.65;

// Base architectural plinth
const floorBase = new THREE.Mesh(new THREE.BoxGeometry(26.5, 0.35, 13.0), matStoneTrim);
floorBase.position.y = -0.18;
floorBase.receiveShadow = true;
floorGroup.add(floorBase);

// Warm wooden parquet floor inside the 24.27 x 10.70 footprint
const parquetFloor = new THREE.Mesh(new THREE.BoxGeometry(24.27, 0.06, 10.7), matParquet);
parquetFloor.position.y = 0.03;
parquetFloor.receiveShadow = true;
floorGroup.add(parquetFloor);

function addWall(x, z, w, d, mat = matWallCut, h = WALL_H) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, h / 2, z);
  m.castShadow = true;
  m.receiveShadow = true;
  floorGroup.add(m);
}

// Outer 58 cm stone perimeter walls (24.27 m x 10.70 m)
addWall(0, -5.06, 24.27, 0.58);
addWall(0, 5.06, 24.27, 0.58);
addWall(-11.845, 0, 0.58, 10.70);
addWall(11.845, 0, 0.58, 10.70);

// Interior structural load-bearing walls matching PLAN_DU_CHATEAU.pdf
// Tower North divider at x = -7.175 (4.96 m from left edge), thickness 0.58 m
addWall(-7.175, -2.6, 0.58, 4.4);
addWall(-7.175, 2.9, 0.58, 3.8);

// Tower South divider at x = +7.105 (5.03 m from right edge), thickness 0.55 m
addWall(7.105, -2.7, 0.55, 4.2);
addWall(7.105, 2.9, 0.55, 3.8);

// Central staircase & hallway walls (width 2.31 m + 0.40 m walls: x = -1.35 and x = +1.35)
addWall(-1.35, -3.1, 0.40, 3.4);
addWall(-1.35, 3.1, 0.40, 3.4);
addWall(1.35, -3.1, 0.40, 3.4);
addWall(1.35, 3.1, 0.40, 3.4);

// Longitudinal corridor spine walls (splitting front/back rooms along the 10.70 m central body)
addWall(-4.25, 0, 5.2, 0.40);
addWall(4.22, 0, 5.2, 0.40);

// Shower room & alcove partitions (10 cm)
// South-East shower (2.81 x 2.24 m)
addWall(3.2, -2.4, 0.12, 4.2, matPartition);
addWall(4.9, -1.6, 3.3, 0.12, matPartition);
// South tower shower (2.96 m)
addWall(8.6, 1.4, 2.8, 0.12, matPartition);
// North tower alcove / WC
addWall(-9.5, 1.5, 4.0, 0.12, matPartition);

// Central grand wooden staircase (2.31 m wide)
const stairGroup = new THREE.Group();
stairGroup.position.set(0, 0, -2.6);
for (let s = 0; s < 12; s++) {
  const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.18, 0.28), matWood);
  stepMesh.position.set(0, 0.09 + s * 0.18, s * 0.28 - 1.5);
  stepMesh.castShadow = true;
  stepMesh.receiveShadow = true;
  stairGroup.add(stepMesh);
}
floorGroup.add(stairGroup);

// Minimalist furniture for instant human scale (beds, fireplaces, showers)
function addBed(x, z, doubleBed = true, rotY = 0) {
  const b = new THREE.Group();
  b.position.set(x, 0, z);
  b.rotation.y = rotY;
  const w = doubleBed ? 1.65 : 0.95;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w, 0.36, 2.05), matWood);
  frame.position.y = 0.2;
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, 0.22, 1.95), matBed);
  mattress.position.y = 0.45;
  const cover = new THREE.Mesh(new THREE.BoxGeometry(w - 0.05, 0.12, 1.25), matBlanket);
  cover.position.set(0, 0.54, 0.32);
  const head = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, 1.05, 0.1), matWood);
  head.position.set(0, 0.55, -1.0);
  b.add(frame, mattress, cover, head);
  floorGroup.add(b);
}

function addFireplace(x, z, rotY = 0) {
  const fp = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.15, 0.45), matStoneTrim);
  fp.position.set(x, 0.58, z);
  fp.rotation.y = rotY;
  floorGroup.add(fp);
}

function addShowerTray(x, z) {
  const tray = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.12, 1.0), matShower);
  tray.position.set(x, 0.08, z);
  floorGroup.add(tray);
}

// Furnish the measured rooms
addBed(-4.3, -2.7, true, 0);
addBed(-5.1, 2.7, false, Math.PI);
addBed(-3.5, 2.7, false, Math.PI);
addBed(4.4, 2.7, true, Math.PI);
addBed(5.2, -3.2, false, 0);
addBed(-9.6, -2.6, true, Math.PI / 2);
addBed(9.7, -2.6, true, -Math.PI / 2);

// Fireplaces (including corner fireplaces in both towers)
addFireplace(-11.0, -4.1, Math.PI / 4);
addFireplace(11.0, 4.1, -Math.PI * 0.75);
addFireplace(-4.3, -4.5, 0);
addFireplace(4.4, 4.5, Math.PI);

// Showers marked "Douche" on the plan
addShowerTray(2.3, -3.8);
addShowerTray(8.2, 2.4);

// =========================================================================
// INTERACTIVE 3D MARKERS (CLICKABLE + ACCESSIBLE SIDEBAR SYNC)
// =========================================================================
const markerGroup = new THREE.Group();
scene.add(markerGroup);
let activeMarkers = [];

const markerMat = new THREE.MeshStandardMaterial({
  color: '#e3c486',
  emissive: '#a67c37',
  emissiveIntensity: 0.45,
  roughness: 0.3,
  metalness: 0.5
});

function rebuildMarkers(mode) {
  while (markerGroup.children.length) {
    markerGroup.remove(markerGroup.children[0]);
  }
  activeMarkers = [];
  for (const poi of POI_DATA[mode]) {
    const pin = new THREE.Mesh(new THREE.OctahedronGeometry(mode === 'estate' ? 0.75 : 0.45, 0), markerMat.clone());
    pin.position.set(poi.pos[0], poi.pos[1] + (mode === 'estate' ? 2.2 : 2.3), poi.pos[2]);
    pin.userData = { poi };
    markerGroup.add(pin);
    activeMarkers.push(pin);
  }
}

// Camera smooth glide state
let camAnim = null;
function flyTo(camPos, targetPos) {
  if (prefersReducedMotion) {
    camera.position.set(...camPos);
    controls.target.set(...targetPos);
    controls.update();
    return;
  }
  camAnim = {
    startCam: camera.position.clone(),
    endCam: new THREE.Vector3(...camPos),
    startTarget: controls.target.clone(),
    endTarget: new THREE.Vector3(...targetPos),
    t: 0
  };
}

// UI elements
const btnEstate = document.getElementById('mode-estate');
const btnFloor1 = document.getElementById('mode-floor1');
const btnTheme = document.getElementById('toggle-night');
const btnReset = document.getElementById('reset-cam');
const poiListEl = document.getElementById('poi-list');
const infoTagEl = document.getElementById('poi-tag');
const infoTitleEl = document.getElementById('poi-title');
const infoDescEl = document.getElementById('poi-desc');

let currentMode = 'estate';
let isNight = false;

function selectPoi(poi) {
  if (infoTagEl) infoTagEl.textContent = poi.tag;
  if (infoTitleEl) infoTitleEl.textContent = poi.label;
  if (infoDescEl) infoDescEl.textContent = poi.desc;

  poiListEl?.querySelectorAll('button').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.poiId === poi.id));
  });

  flyTo(poi.cam, poi.target);
}

function renderPoiButtons(mode) {
  if (!poiListEl) return;
  poiListEl.innerHTML = '';
  POI_DATA[mode].forEach((poi, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'poi-btn';
    btn.dataset.poiId = poi.id;
    btn.setAttribute('aria-pressed', idx === 0 ? 'true' : 'false');
    btn.textContent = poi.label;
    btn.addEventListener('click', () => selectPoi(poi));
    poiListEl.append(btn);
  });
}

function setMode(mode) {
  currentMode = mode;
  estateGroup.visible = mode === 'estate';
  floorGroup.visible = mode === 'floor1';

  btnEstate?.setAttribute('aria-pressed', String(mode === 'estate'));
  btnFloor1?.setAttribute('aria-pressed', String(mode === 'floor1'));

  rebuildMarkers(mode);
  renderPoiButtons(mode);

  const first = POI_DATA[mode][0];
  if (first) {
    if (infoTagEl) infoTagEl.textContent = first.tag;
    if (infoTitleEl) infoTitleEl.textContent = first.label;
    if (infoDescEl) infoDescEl.textContent = first.desc;
  }

  if (mode === 'estate') {
    flyTo([28, 18, 34], [2, 3.5, 2]);
  } else {
    flyTo([0, 21, 17], [0, 0.5, 0]);
  }
}

function setNightMode(night) {
  isNight = night;
  btnTheme?.setAttribute('aria-pressed', String(night));
  if (btnTheme) {
    btnTheme.textContent = night
      ? (isEn ? '☀ Day view' : '☀ Vue Jour')
      : (isEn ? '✦ Starry night' : '✦ Nuit étoilée');
  }

  if (night) {
    scene.background = nightSkyColor.clone();
    scene.fog.color.copy(nightSkyColor);
    sunLight.color.set('#7fa6d6');
    sunLight.intensity = 0.45;
    hemiLight.intensity = 0.28;
    matGlass.emissiveIntensity = 0.9;
    matPoolWater.emissiveIntensity = 0.55;
    starMat.opacity = 0.95;
  } else {
    scene.background = daySkyColor.clone();
    scene.fog.color.copy(daySkyColor);
    sunLight.color.set('#fff4de');
    sunLight.intensity = 1.65;
    hemiLight.intensity = 0.85;
    matGlass.emissiveIntensity = 0;
    matPoolWater.emissiveIntensity = 0.18;
    starMat.opacity = 0;
  }
}

btnEstate?.addEventListener('click', () => setMode('estate'));
btnFloor1?.addEventListener('click', () => setMode('floor1'));
btnTheme?.addEventListener('click', () => setNightMode(!isNight));
btnReset?.addEventListener('click', () => {
  if (currentMode === 'estate') flyTo([28, 18, 34], [2, 3.5, 2]);
  else flyTo([0, 21, 17], [0, 0.5, 0]);
});

// Raycasting for clicking 3D markers directly
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
renderer.domElement.addEventListener('pointerup', (event) => {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(activeMarkers, false);
  if (hits.length > 0 && hits[0].object.userData?.poi) {
    selectPoi(hits[0].object.userData.poi);
  }
});

// Responsive resize
function handleResize() {
  const w = canvasContainer.clientWidth || 800;
  const h = canvasContainer.clientHeight || 520;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}
new ResizeObserver(handleResize).observe(canvasContainer);
handleResize();

// Initial state
setMode('estate');
setNightMode(false);

// Animation loop
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  if (!prefersReducedMotion) {
    activeMarkers.forEach((pin, i) => {
      pin.rotation.y = elapsed * 1.2 + i;
      pin.position.y += Math.sin(elapsed * 2.2 + i) * 0.0025;
    });
  }

  if (camAnim) {
    camAnim.t = Math.min(1, camAnim.t + dt * 1.8);
    const ease = 1 - Math.pow(1 - camAnim.t, 3);
    camera.position.lerpVectors(camAnim.startCam, camAnim.endCam, ease);
    controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, ease);
    if (camAnim.t >= 1) camAnim = null;
  }

  controls.update();
  renderer.render(scene, camera);
}
animate();
