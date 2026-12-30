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
      label: isEn ? 'Main Château & 3-Storey Towers' : 'Façade & tours (3 étages)',
      tag: isEn ? '19th century · 24.3 m · 473 m²' : 'XIXe siècle · 24,3 m · 473 m²',
      desc: isEn
        ? 'Two projecting 3-storey towers and central 2-storey stone facade with white shutters, stone entry balustrade, 5 arched dormers, and steep hipped Dourgne slate roofs with horizontal ridges.'
        : 'Deux tours en saillie de 3 étages et corps central de 2 étages avec volets blancs, perron à balustrade, 5 chiens-assis cintrés et toits en croupe très pentus en ardoises de Dourgne à arête faîtière horizontale.',
      pos: [0, 7.2, 4.5],
      cam: [18, 13, 30],
      target: [0, 5.2, 1]
    },
    {
      id: 'roundabout',
      label: isEn ? 'Chemin de Fontguitard & Roundabout' : 'Chemin de Fontguitard & rond-point',
      tag: isEn ? '1 Chemin de Fontguitard' : '1 Chemin de Fontguitard',
      desc: isEn
        ? 'Chemin de Fontguitard branches off Route de Sémalens along the lime trees and ends in a dirt turning circle directly in front of the château entrance.'
        : 'Le Chemin de Fontguitard quitte la Route de Sémalens le long des tilleuls et débouche sur le rond-point en terre devant la porte d\'entrée du château.',
      pos: [-12, 1.2, 17],
      cam: [-24, 15, 42],
      target: [-8, 1.2, 14]
    },
    {
      id: 'stream',
      label: isEn ? 'Front Stream & Lower Boundary' : 'Ruisseau en contrebas (devant)',
      tag: isEn ? 'Property boundary · Lower lawn' : 'Limite de propriété · En contrebas',
      desc: isEn
        ? 'The front lawn slopes gently down to the boundary stream running in front of the château along the lower edge of the grounds.'
        : 'La pelouse devant le château descend en pente douce jusqu\'au ruisseau en contrebas qui forme la limite avant de la propriété.',
      pos: [2, -1.0, 29],
      cam: [18, 9, 46],
      target: [0, 0.5, 22]
    },
    {
      id: 'lavoir',
      label: isEn ? 'Historic Village Lavoir' : 'Ancien lavoir (en retrait)',
      tag: isEn ? 'Along Chemin de Fontguitard' : 'Le long du Chemin de Fontguitard',
      desc: isEn
        ? 'Further out along Chemin de Fontguitard near the stream sits the old stone village washhouse (lavoir), with its historic right of access.'
        : 'Plus distant du château, le long du Chemin de Fontguitard et du ruisseau, se trouve le très ancien lavoir villageois en pierre.',
      pos: [-32, 1.0, 20],
      cam: [-46, 11, 36],
      target: [-32, 1.0, 20]
    },
    {
      id: 'pool',
      label: isEn ? 'Rear Balcony & Distant 12 × 6 m Pool' : 'Arrière cuisine, balcon & piscine 12 × 6 m',
      tag: isEn ? 'Rear park · Fenced 5,000 m²' : 'Parc arrière · Zone clôturée 5 000 m²',
      desc: isEn
        ? 'Behind the kitchen side sits the rear overhanging balcony (with shower/WC), opening onto the deep rear park where the fenced 12 × 6 m pool (Roman steps, 1.50 m flat depth) lies further back among the trees.'
        : 'À l\'arrière côté cuisine se trouve le balcon / débordement (avec douche/toilette), puis le grand parc arrière menant plus loin à la piscine clôturée de 12 × 6 m (escalier roman, fond plat 1,50 m).',
      pos: [16, 1.2, -34],
      cam: [34, 16, -54],
      target: [12, 1.5, -26]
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
      cam: [0, 15, 14],
      target: [0, 0.6, 0]
    },
    {
      id: 'suite-north',
      label: isEn ? 'Left Wing Rooms' : 'Chambres aile Gauche',
      tag: isEn ? '5.30 × 4.54 m & 5.00 × 4.54 m' : '5,30 × 4,54 m & 5,00 × 4,54 m',
      desc: isEn
        ? 'Two generous period bedrooms framed by 58 cm exterior stone walls and 40 cm load-bearing walls.'
        : 'Deux grandes chambres d\'époque protégées par des murs extérieurs en pierre de 58 cm et murs porteurs de 40 cm.',
      pos: [-4.2, 1.2, 0],
      cam: [-10, 11, 13],
      target: [-4.5, 0.6, 0]
    },
    {
      id: 'tower-north',
      label: isEn ? 'Left Projecting Tower' : 'Tour en saillie Gauche',
      tag: isEn ? '4.38 × 4.33 m · Corner fireplace' : '4,38 × 4,33 m · Cheminée d\'angle',
      desc: isEn
        ? 'Projecting tower room featuring a corner fireplace, tall windows overlooking the trees and an adjacent shower/WC alcove.'
        : 'Pièce de la tour gauche avec cheminée d\'angle, grandes fenêtres sur les arbres et espace salle d\'eau / WC attenant.',
      pos: [-9.8, 1.2, 0.6],
      cam: [-17, 10, 12],
      target: [-9.8, 0.8, 0.6]
    },
    {
      id: 'suite-south',
      label: isEn ? 'Right Wing Rooms & Shower' : 'Chambres aile Droite & salle d\'eau',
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
      label: isEn ? 'Right Projecting Tower' : 'Tour en saillie Droite',
      tag: isEn ? '4.45 × 4.33 m · Curved fireplace' : '4,45 × 4,33 m · Cheminée courbe',
      desc: isEn
        ? 'Right tower room with its signature curved corner fireplace, second shower room (2.96 m) and bright views over the park.'
        : 'Pièce de la tour droite reconnaissable à sa cheminée d\'angle arrondie, sa seconde salle d\'eau (2,96 m) et sa vue sur le parc.',
      pos: [9.8, 1.2, 1.0],
      cam: [17, 10, 12],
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
renderer.toneMappingExposure = 1.06;
canvasContainer.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const daySkyColor = new THREE.Color('#dce8ec');
const nightSkyColor = new THREE.Color('#0c1522');
scene.background = daySkyColor.clone();
scene.fog = new THREE.FogExp2('#dce8ec', 0.0052);

const camera = new THREE.PerspectiveCamera(44, 16 / 10, 0.2, 340);
camera.position.set(22, 15, 36);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxPolarAngle = Math.PI / 2 - 0.03;
controls.minDistance = 7;
controls.maxDistance = 125;
controls.target.set(0, 4.5, 2);

// Lighting
const hemiLight = new THREE.HemisphereLight('#fffaf0', '#4f6b53', 0.88);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight('#fff5e0', 1.6);
sunLight.position.set(34, 46, 32);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 160;
sunLight.shadow.camera.left = -65;
sunLight.shadow.camera.right = 65;
sunLight.shadow.camera.top = 65;
sunLight.shadow.camera.bottom = -65;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight('#bfd7e8', 0.45);
fillLight.position.set(-28, 20, -30);
scene.add(fillLight);

// Materials matched to facade-chateau.jpg
const matStone = new THREE.MeshStandardMaterial({ color: '#d9ceb7', roughness: 0.88 });
const matStoneTrim = new THREE.MeshStandardMaterial({ color: '#e6dfd0', roughness: 0.78 });
const matSlate = new THREE.MeshStandardMaterial({ color: '#5f656b', roughness: 0.68, metalness: 0.08 });
const matZinc = new THREE.MeshStandardMaterial({ color: '#cfd4d8', roughness: 0.45, metalness: 0.4 });
const matTile = new THREE.MeshStandardMaterial({ color: '#a86443', roughness: 0.82 });
const matShutter = new THREE.MeshStandardMaterial({ color: '#f3f1ec', roughness: 0.62 });
const matWood = new THREE.MeshStandardMaterial({ color: '#4d3320', roughness: 0.78 });
const matParquet = new THREE.MeshStandardMaterial({ color: '#b48756', roughness: 0.72 });
const matWallCut = new THREE.MeshStandardMaterial({ color: '#e8e0cf', roughness: 0.86 });
const matPartition = new THREE.MeshStandardMaterial({ color: '#f4efe5', roughness: 0.82 });
const matGlass = new THREE.MeshStandardMaterial({
  color: '#22313b',
  emissive: '#ffb85c',
  emissiveIntensity: 0,
  roughness: 0.16,
  metalness: 0.45
});
const matPoolWater = new THREE.MeshStandardMaterial({
  color: '#22a6b6',
  emissive: '#0c4e59',
  emissiveIntensity: 0.18,
  roughness: 0.16,
  metalness: 0.15
});
const matStream = new THREE.MeshStandardMaterial({
  color: '#3c6e78',
  roughness: 0.25,
  metalness: 0.1
});
const matGrass = new THREE.MeshStandardMaterial({ color: '#567a47', roughness: 0.95 });
const matBank = new THREE.MeshStandardMaterial({ color: '#46663c', roughness: 0.95 });
const matDirt = new THREE.MeshStandardMaterial({ color: '#c8b89b', roughness: 0.95 });
const matRoad = new THREE.MeshStandardMaterial({ color: '#787b7d', roughness: 0.92 });
const matIron = new THREE.MeshStandardMaterial({ color: '#242a28', roughness: 0.48, metalness: 0.65 });
const matBed = new THREE.MeshStandardMaterial({ color: '#f6f2ea', roughness: 0.85 });
const matBlanket = new THREE.MeshStandardMaterial({ color: '#7a2f3a', roughness: 0.88 });
const matShower = new THREE.MeshStandardMaterial({ color: '#d8e7eb', roughness: 0.35 });

// Starfield (visible in night mode)
const starCount = 700;
const starPos = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  const r = 120 + Math.random() * 65;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(0.15 + Math.random() * 0.85);
  starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
  starPos[i * 3 + 1] = r * Math.cos(phi);
  starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
const starMat = new THREE.PointsMaterial({ color: '#fff8e1', size: 0.85, transparent: true, opacity: 0 });
const stars = new THREE.Points(starGeo, starMat);
scene.add(stars);

// =========================================================================
// HELPER: TRUE STEEP HIPPED ROOF ENDING IN A HORIZONTAL RIDGE (NOT PYRAMID!)
// =========================================================================
function createHippedRoof(width, depth, height, ridgeLen, ridgeAlongX = true) {
  const group = new THREE.Group();
  const hw = width / 2;
  const hd = depth / 2;
  const hr = ridgeLen / 2;

  const p0 = [-hw, 0, hd];
  const p1 = [hw, 0, hd];
  const p2 = [hw, 0, -hd];
  const p3 = [-hw, 0, -hd];

  let r0, r1;
  if (ridgeAlongX) {
    r0 = [-hr, height, 0];
    r1 = [hr, height, 0];
  } else {
    r0 = [0, height, hr];
    r1 = [0, height, -hr];
  }

  let vertices;
  if (ridgeAlongX) {
    vertices = new Float32Array([
      // Front trapezoid (p0, p1, r1, r0)
      ...p0, ...p1, ...r1,
      ...p0, ...r1, ...r0,
      // Back trapezoid (p2, p3, r0, r1)
      ...p2, ...p3, ...r0,
      ...p2, ...r0, ...r1,
      // Right hip triangle (p1, p2, r1)
      ...p1, ...p2, ...r1,
      // Left hip triangle (p3, p0, r0)
      ...p3, ...p0, ...r0
    ]);
  } else {
    vertices = new Float32Array([
      // Front hip triangle (p0, p1, r0)
      ...p0, ...p1, ...r0,
      // Back hip triangle (p2, p3, r1)
      ...p2, ...p3, ...r1,
      // Right trapezoid (p1, p2, r1, r0)
      ...p1, ...p2, ...r1,
      ...p1, ...r1, ...r0,
      // Left trapezoid (p3, p0, r0, r1)
      ...p3, ...p0, ...r0,
      ...p3, ...r0, ...r1
    ]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, matSlate);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  // Horizontal ridge bar + decorative wrought-iron cresting (like facade-chateau.jpg)
  const ridgeBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, ridgeLen + 0.14, 8),
    matZinc
  );
  if (ridgeAlongX) {
    ridgeBar.rotation.z = Math.PI / 2;
  } else {
    ridgeBar.rotation.x = Math.PI / 2;
  }
  ridgeBar.position.set(0, height + 0.02, 0);
  group.add(ridgeBar);

  // Wrought-iron roof cresting spikes along the horizontal ridge
  const spikeCount = Math.max(3, Math.floor(ridgeLen / 0.65));
  for (let i = 0; i <= spikeCount; i++) {
    const t = -hr + (i * ridgeLen) / spikeCount;
    const isEnd = i === 0 || i === spikeCount;
    const spike = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.03, isEnd ? 0.85 : 0.42, 6),
      matIron
    );
    if (ridgeAlongX) {
      spike.position.set(t, height + (isEnd ? 0.44 : 0.22), 0);
    } else {
      spike.position.set(0, height + (isEnd ? 0.44 : 0.22), t);
    }
    group.add(spike);
  }

  // Light zinc hip lines on the 4 corners (distinctive on the photo)
  const corners = ridgeAlongX
    ? [[p0, r0], [p3, r0], [p1, r1], [p2, r1]]
    : [[p0, r0], [p1, r0], [p2, r1], [p3, r1]];
  for (const [a, b] of corners) {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const dir = new THREE.Vector3().subVectors(vb, va);
    const len = dir.length();
    const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, len, 6), matZinc);
    hip.position.copy(va).addScaledVector(dir, 0.5);
    hip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    group.add(hip);
  }

  return group;
}

// =========================================================================
// HELPER: FRENCH WINDOW WITH MUNTINS & WHITE LOUVERED SHUTTERS
// =========================================================================
function createFrenchWindow(w = 1.1, h = 1.85, shuttersClosed = false, hasGuardRail = false) {
  const g = new THREE.Group();
  // Dark glass recess
  const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), matGlass);
  g.add(glass);

  // White window frame + grid muntins (petits carreaux)
  const frameT = 0.06;
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, frameT, 0.11), matShutter);
  topBar.position.y = h / 2;
  const botBar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, frameT, 0.14), matStoneTrim);
  botBar.position.y = -h / 2;
  const centerV = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, 0.10), matShutter);
  g.add(topBar, botBar, centerV);

  for (const ry of [-0.32, 0.05, 0.34]) {
    const barH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.035, 0.10), matShutter);
    barH.position.y = h * ry;
    g.add(barH);
  }

  // White shutters (either open flanking the window or closed across it)
  const sw = w * 0.48;
  const sL = new THREE.Mesh(new THREE.BoxGeometry(sw, h, 0.06), matShutter);
  const sR = new THREE.Mesh(new THREE.BoxGeometry(sw, h, 0.06), matShutter);
  if (shuttersClosed) {
    sL.position.set(-sw / 2 - 0.01, 0, 0.07);
    sR.position.set(sw / 2 + 0.01, 0, 0.07);
  } else {
    sL.position.set(-w / 2 - sw / 2 - 0.04, 0, 0.06);
    sR.position.set(w / 2 + sw / 2 + 0.04, 0, 0.06);
  }
  sL.castShadow = true;
  sR.castShadow = true;
  g.add(sL, sR);

  if (hasGuardRail) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.32, 0.06), matShutter);
    rail.position.set(0, -h / 2 + 0.18, 0.08);
    g.add(rail);
  }

  return g;
}

// =========================================================================
// MODE 1 : LE DOMAINE (FIDÈLE À LA PHOTO ET AU CADASTRE PR18)
// Orientation: +Z = Front facade facing front lawn & lower stream;
// -Z = Rear facing kitchen balcony, rear wing & distant fenced pool;
// -X = Direction of Chemin de Fontguitard, lavoir & Route de Sémalens.
// =========================================================================
const estateGroup = new THREE.Group();
scene.add(estateGroup);

// Main upper plateau (château + rear park)
const mainGround = new THREE.Mesh(new THREE.BoxGeometry(150, 2.0, 94), matGrass);
mainGround.position.set(0, -1.0, -23);
mainGround.receiveShadow = true;
estateGroup.add(mainGround);

// Gently sloping lower bank in front of château down to the stream
const frontSlope = new THREE.Mesh(new THREE.BoxGeometry(150, 2.0, 14), matBank);
frontSlope.position.set(0, -1.75, 29.5);
frontSlope.rotation.x = 0.16;
frontSlope.receiveShadow = true;
estateGroup.add(frontSlope);

// Lower meadow beyond the stream
const beyondStream = new THREE.Mesh(new THREE.BoxGeometry(150, 2.0, 34), matGrass);
beyondStream.position.set(0, -2.7, 52);
beyondStream.receiveShadow = true;
estateGroup.add(beyondStream);

// Stream running IN FRONT of the château, lower down, forming the property boundary
const streamCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-68, -1.65, 22),
  new THREE.Vector3(-36, -1.65, 27),
  new THREE.Vector3(-8, -1.65, 31.5),
  new THREE.Vector3(24, -1.65, 33.5),
  new THREE.Vector3(64, -1.65, 32)
]);
const streamGeo = new THREE.TubeGeometry(streamCurve, 64, 2.1, 8, false);
streamGeo.scale(1, 0.06, 1);
const frontStream = new THREE.Mesh(streamGeo, matStream);
frontStream.receiveShadow = true;
estateGroup.add(frontStream);

// Route de Sémalens (far left / west edge per PR18 map)
const routeSemalens = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.08, 120), matRoad);
routeSemalens.position.set(-56, 0.04, 4);
routeSemalens.rotation.y = 0.22;
routeSemalens.receiveShadow = true;
estateGroup.add(routeSemalens);

// Chemin de Fontguitard branching from Route de Sémalens all the way to the dirt roundabout!
const cheminCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-54, 0.06, 14),
  new THREE.Vector3(-38, 0.06, 15.5),
  new THREE.Vector3(-22, 0.06, 15.0),
  new THREE.Vector3(-8, 0.06, 13.5)
]);
const cheminGeo = new THREE.TubeGeometry(cheminCurve, 40, 2.2, 8, false);
cheminGeo.scale(1, 0.03, 1);
const cheminMesh = new THREE.Mesh(cheminGeo, matDirt);
cheminMesh.receiveShadow = true;
estateGroup.add(cheminMesh);

// Dirt Roundabout (rond-point en terre) directly in front of the entrance door
const roundaboutOuter = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.2, 0.07, 40), matDirt);
roundaboutOuter.position.set(-1.5, 0.04, 13.2);
roundaboutOuter.receiveShadow = true;
const roundaboutIsland = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.7, 0.14, 32), matGrass);
roundaboutIsland.position.set(-1.5, 0.08, 13.2);
roundaboutIsland.receiveShadow = true;
estateGroup.add(roundaboutOuter, roundaboutIsland);

// Wrought-iron entrance gate pillars along Chemin de Fontguitard
for (const [gx, gz] of [[-13.5, 11.8], [-12.5, 16.4]]) {
  const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.5, 0.65), matStoneTrim);
  pillar.position.set(gx, 1.25, gz);
  pillar.castShadow = true;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), matStoneTrim);
  cap.position.set(gx, 2.66, gz);
  estateGroup.add(pillar, cap);
}

// Distant Historic Lavoir along Chemin de Fontguitard near the front stream
const lavoirGroup = new THREE.Group();
lavoirGroup.position.set(-32, -0.35, 21.5);
lavoirGroup.rotation.y = 0.15;
const lavoirWalls = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.15, 2.8), matStone);
lavoirWalls.position.y = 0.58;
lavoirWalls.castShadow = true;
const lavoirWater = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.0), matStream);
lavoirWater.rotation.x = -Math.PI / 2;
lavoirWater.position.y = 1.17;
const lavoirRoof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 3.2), matTile);
lavoirRoof.position.set(0, 2.35, 0);
lavoirRoof.rotation.x = 0.16;
lavoirRoof.castShadow = true;
for (const [px, pz] of [[-1.7, -1.1], [1.7, -1.1], [-1.7, 1.1], [1.7, 1.1]]) {
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.3, 0.16), matWood);
  post.position.set(px, 1.7, pz);
  lavoirGroup.add(post);
}
lavoirGroup.add(lavoirWalls, lavoirWater, lavoirRoof);
estateGroup.add(lavoirGroup);

// =========================================================================
// MAIN CHÂTEAU (MATCHING FACADE-CHATEAU.JPG CLOSELY!)
// =========================================================================
const chateau = new THREE.Group();
estateGroup.add(chateau);

// Central body: 14.28 m wide x 9.6 m deep, 2 stone storeys (6.5 m tall)
const centralW = 14.28;
const centralD = 9.6;
const centralH = 6.5;
const body = new THREE.Mesh(new THREE.BoxGeometry(centralW, centralH, centralD), matStone);
body.position.set(0, centralH / 2, 0);
body.castShadow = true;
body.receiveShadow = true;
chateau.add(body);

// Horizontal stone belt course between ground & 1st floor + upper cornice
const midBelt = new THREE.Mesh(new THREE.BoxGeometry(centralW + 0.16, 0.18, centralD + 0.16), matStoneTrim);
midBelt.position.set(0, 3.25, 0);
const topCornice = new THREE.Mesh(new THREE.BoxGeometry(centralW + 0.42, 0.30, centralD + 0.42), matStoneTrim);
topCornice.position.set(0, centralH + 0.08, 0);
chateau.add(midBelt, topCornice);

// Steep hipped slate roof on central body ending in a HORIZONTAL RIDGE (no chimneys)
const centralRoof = createHippedRoof(centralW + 0.4, centralD + 0.4, 5.2, 8.6, true);
centralRoof.position.set(0, centralH + 0.22, 0);
chateau.add(centralRoof);

// 5 arched stone dormers ("chiens-assis") seated along the front eave (matching photo!)
for (let i = -2; i <= 2; i++) {
  const dx = i * 2.55;
  for (const side of [1, -1]) {
    const dormer = new THREE.Group();
    dormer.position.set(dx, centralH + 1.15, side * (centralD / 2 - 0.55));
    if (side === -1) dormer.rotation.y = Math.PI;

    const dBox = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.75, 1.35), matStoneTrim);
    const dArch = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.38, 16, 1, false, 0, Math.PI), matStoneTrim);
    dArch.rotation.z = Math.PI / 2;
    dArch.rotation.y = Math.PI / 2;
    dArch.position.y = 0.85;
    const dSlateCap = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.25, 16, 1, false, 0, Math.PI), matSlate);
    dSlateCap.rotation.z = Math.PI / 2;
    dSlateCap.rotation.y = Math.PI / 2;
    dSlateCap.position.set(0, 0.90, -0.06);

    const dGlass = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.25, 0.10), matGlass);
    dGlass.position.set(0, 0.05, 0.66);
    const dFrameV = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.25, 0.12), matShutter);
    dFrameV.position.set(0, 0.05, 0.67);
    const dFrameH1 = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.035, 0.12), matShutter);
    dFrameH1.position.set(0, 0.25, 0.67);
    const dFrameH2 = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.035, 0.12), matShutter);
    dFrameH2.position.set(0, -0.18, 0.67);

    dormer.add(dBox, dArch, dSlateCap, dGlass, dFrameV, dFrameH1, dFrameH2);
    chateau.add(dormer);
  }
}

// 4 bays on central facade (per photo: bay 2 from left is the double wooden entrance door with stone balustrade)
const bayXs = [-4.65, -1.65, 1.45, 4.55];
bayXs.forEach((bx, idx) => {
  // 1st floor windows with open white shutters (front & back)
  const w1Front = createFrenchWindow(1.08, 1.80, false);
  w1Front.position.set(bx, 4.85, centralD / 2 + 0.03);
  chateau.add(w1Front);

  const w1Back = createFrenchWindow(1.08, 1.80, false);
  w1Back.position.set(bx, 4.85, -centralD / 2 - 0.03);
  w1Back.rotation.y = Math.PI;
  chateau.add(w1Back);

  // Ground floor
  if (idx === 1) {
    // Double dark wooden entrance door + projecting stone lintel + stone balustrade perron
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.45, 0.14), matWood);
    door.position.set(bx, 1.38, centralD / 2 + 0.04);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.22, 0.36), matStoneTrim);
    lintel.position.set(bx, 2.72, centralD / 2 + 0.16);
    const perron = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.42, 1.5), matStoneTrim);
    perron.position.set(bx - 1.0, 0.21, centralD / 2 + 0.78);
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.12, 0.22), matStoneTrim);
    railTop.position.set(bx - 1.85, 0.92, centralD / 2 + 1.4);
    chateau.add(door, lintel, perron, railTop);
    for (let b = 0; b < 6; b++) {
      const baluster = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.55, 8), matStoneTrim);
      baluster.position.set(bx - 2.95 + b * 0.42, 0.62, centralD / 2 + 1.4);
      chateau.add(baluster);
    }
  } else {
    const w0Front = createFrenchWindow(1.08, 1.85, false);
    w0Front.position.set(bx, 1.65, centralD / 2 + 0.03);
    chateau.add(w0Front);
  }

  const w0Back = createFrenchWindow(1.08, 1.85, false);
  w0Back.position.set(bx, 1.65, -centralD / 2 - 0.03);
  w0Back.rotation.y = Math.PI;
  chateau.add(w0Back);
});

// TWO PROJECTING 3-STOREY CORNER TOWERS (MATCHING FACADE-CHATEAU.JPG!)
// Left tower (4.96 m wide), Right tower (5.03 m wide), advancing ~1.4 m forward
function addThreeStoreyTower(x, w, d, leftSide = false) {
  const towerH = 9.75; // 3 full storeys (RDC + 1er + 2e) BEFORE the roof!
  const t = new THREE.Group();
  t.position.set(x, 0, 0.85); // Projects forward in front of central body

  const tBody = new THREE.Mesh(new THREE.BoxGeometry(w, towerH, d), matStone);
  tBody.position.y = towerH / 2;
  tBody.castShadow = true;
  tBody.receiveShadow = true;
  t.add(tBody);

  // Horizontal stone stringcourses separating all 3 storeys + top cornice
  for (const by of [3.25, 6.50]) {
    const belt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.16, d + 0.16), matStoneTrim);
    belt.position.y = by;
    t.add(belt);
  }
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.45, 0.30, d + 0.45), matStoneTrim);
  cornice.position.y = towerH + 0.08;
  t.add(cornice);

  // Steep hipped slate roof ending in a HORIZONTAL RIDGE (NOT a pyramid!)
  const tRoof = createHippedRoof(w + 0.48, d + 0.48, 4.9, 1.9, true);
  tRoof.position.y = towerH + 0.22;
  t.add(tRoof);

  // 3 storeys of windows with white shutters (front, back, outer side)
  const floorYs = [1.65, 4.85, 8.10];
  const sideSign = leftSide ? -1 : 1;

  floorYs.forEach((fy, level) => {
    const isGroundRight = !leftSide && level === 0;
    const isTopLeft = leftSide && level === 2;

    // Front window (Ground floor right tower has tall French door + pediment cornice)
    const wf = createFrenchWindow(
      isGroundRight ? 1.25 : 1.12,
      isGroundRight ? 2.25 : 1.80,
      isTopLeft,
      !leftSide && level === 2
    );
    wf.position.set(0, isGroundRight ? 1.35 : fy, d / 2 + 0.03);
    t.add(wf);

    if (isGroundRight) {
      const ped = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 0.35), matStoneTrim);
      ped.position.set(0, 2.75, d / 2 + 0.16);
      t.add(ped);
    }

    // Back window
    const wb = createFrenchWindow(1.10, 1.80, false);
    wb.position.set(0, fy, -d / 2 - 0.03);
    wb.rotation.y = Math.PI;
    t.add(wb);

    // Outer side window
    const ws = createFrenchWindow(1.10, 1.80, false);
    ws.position.set(sideSign * (w / 2 + 0.03), fy, 0);
    ws.rotation.y = sideSign * (Math.PI / 2);
    t.add(ws);
  });

  chateau.add(t);
}
addThreeStoreyTower(-9.62, 4.96, 6.2, true);
addThreeStoreyTower(9.65, 5.03, 6.2, false);

// Rear kitchen overhanging balcony / deck with shower & toilet block (côté cuisine à l'arrière)
const rearBalcony = new THREE.Group();
rearBalcony.position.set(3.2, 0, -centralD / 2 - 2.0);
// Stone support pillars + enclosed ground shower/WC block under overhang
const bathBlock = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.1, 3.4), matStone);
bathBlock.position.set(-1.6, 1.55, 0);
bathBlock.castShadow = true;
bathBlock.receiveShadow = true;
const balconySlab = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.25, 3.8), matStoneTrim);
balconySlab.position.set(0, 3.22, 0);
balconySlab.castShadow = true;
const balconyRail = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.95, 0.12), matIron);
balconyRail.position.set(0, 3.78, -1.82);
for (const px of [1.8, 3.4]) {
  const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.1, 0.32), matStoneTrim);
  col.position.set(px, 1.55, -1.6);
  col.castShadow = true;
  rearBalcony.add(col);
}
rearBalcony.add(bathBlock, balconySlab, balconyRail);
chateau.add(rearBalcony);

// Rear annex / gîtes wing extending back-left (parcelle 183 / N°3 Chemin de Fontguitard)
const annex = new THREE.Mesh(new THREE.BoxGeometry(11.5, 5.2, 6.2), matStone);
annex.position.set(-9.2, 2.6, -8.5);
annex.castShadow = true;
annex.receiveShadow = true;
const annexRoof = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.35, 6.8), matTile);
annexRoof.position.set(-9.2, 5.5, -8.5);
annexRoof.rotation.x = -0.16;
annexRoof.castShadow = true;
chateau.add(annex, annexRoof);

// =========================================================================
// DISTANT FENCED SWIMMING POOL 12 x 6 m AT THE REAR (CÔTÉ CUISINE / PARC ARRIÈRE)
// =========================================================================
const poolGroup = new THREE.Group();
poolGroup.position.set(16, 0, -34); // Much further back behind the kitchen/balcony side
estateGroup.add(poolGroup);

const poolDeck = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.14, 9.6), matStoneTrim);
poolDeck.position.y = 0.07;
poolDeck.receiveShadow = true;
poolGroup.add(poolDeck);

const poolWater = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.16, 6.0), matPoolWater);
poolWater.position.y = 0.12;
poolGroup.add(poolWater);

// Roman steps semi-circle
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
  const posts = Math.max(2, Math.floor(len / 3.2));
  for (let i = 0; i <= posts; i++) {
    const px = -len / 2 + (i * len) / posts;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.2, 0.07), matIron);
    post.position.set(px, 0.6, 0);
    f.add(post);
  }
  poolGroup.add(f);
}
addFenceSide(0, -7.0, 21, 0);
addFenceSide(0, 7.0, 21, 0);
addFenceSide(-10.5, 0, 14, Math.PI / 2);
addFenceSide(10.5, 0, 14, Math.PI / 2);

// Trees: lime-tree avenue along Chemin de Fontguitard + wooded park & stream bank
const matTrunk = new THREE.MeshStandardMaterial({ color: '#563e2c', roughness: 0.9 });
const foliageColors = ['#325438', '#3f6841', '#294830', '#4c7346'];
const foliageMats = foliageColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.88 }));

function addTree(x, z, scale = 1, colorIdx = 0, baseY = 0) {
  const tree = new THREE.Group();
  tree.position.set(x, baseY, z);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.28 * scale, 2.8 * scale, 7), matTrunk);
  trunk.position.y = 1.4 * scale;
  trunk.castShadow = true;
  const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.0 * scale, 1), foliageMats[colorIdx % foliageMats.length]);
  crown1.position.set(0, 3.8 * scale, 0);
  crown1.castShadow = true;
  const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4 * scale, 1), foliageMats[(colorIdx + 1) % foliageMats.length]);
  crown2.position.set(0.8 * scale, 4.7 * scale, 0.4 * scale);
  crown2.castShadow = true;
  tree.add(trunk, crown1, crown2);
  estateGroup.add(tree);
}

// Lime trees lining Chemin de Fontguitard
for (let i = 0; i < 6; i++) {
  const tx = -46 + i * 7.2;
  addTree(tx, 11.0, 1.05, i);
  addTree(tx + 2.0, 19.2, 1.0, i + 1);
}

// Lush park trees framing the château, front stream bank and distant rear pool
const parkTrees = [
  [-20, 2, 1.45, 0], [-18, -14, 1.5, 0], [18, 8, 1.45, 0], [22, -4, 1.4, 0],
  [26, -16, 1.5, 0], [6, -22, 1.35, 0], [-4, -26, 1.5, 0], [32, -32, 1.55, 0],
  [30, -45, 1.5, 0], [14, -48, 1.45, 0], [-2, -44, 1.4, 0], [-18, -32, 1.6, 0],
  // Stream-bank trees in front (lower elevation)
  [-20, 28, 1.3, -1.1], [-4, 34, 1.35, -1.3], [14, 35, 1.4, -1.3], [32, 34, 1.35, -1.2]
];
parkTrees.forEach(([x, z, s, by], idx) => addTree(x, z, s, idx, by));

// =========================================================================
// MODE 2 : PLAN 3D DU 1ER ÉTAGE (COTES EXACTES DE PLAN_DU_CHATEAU.PDF)
// =========================================================================
const floorGroup = new THREE.Group();
floorGroup.visible = false;
scene.add(floorGroup);

const WALL_H = 2.65;

const floorBase = new THREE.Mesh(new THREE.BoxGeometry(27.0, 0.35, 13.5), matStoneTrim);
floorBase.position.y = -0.18;
floorBase.receiveShadow = true;
floorGroup.add(floorBase);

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

// Tower dividers (4.96 m left, 5.03 m right) with doorway gaps
addWall(-7.175, -2.8, 0.58, 4.0);
addWall(-7.175, 2.9, 0.58, 3.8);
addWall(7.105, -2.8, 0.55, 4.0);
addWall(7.105, 2.9, 0.55, 3.8);

// Central staircase & hallway walls (width 2.31 m + 0.40 m walls)
addWall(-1.35, -3.1, 0.40, 3.4);
addWall(-1.35, 3.1, 0.40, 3.4);
addWall(1.35, -3.1, 0.40, 3.4);
addWall(1.35, 3.1, 0.40, 3.4);

// Longitudinal corridor spine walls
addWall(-4.25, 0, 5.2, 0.40);
addWall(4.22, 0, 5.2, 0.40);

// Shower & alcove partitions (10 cm)
addWall(3.2, -2.4, 0.12, 4.2, matPartition);
addWall(4.9, -1.6, 3.3, 0.12, matPartition);
addWall(8.6, 1.4, 2.8, 0.12, matPartition);
addWall(-9.5, 1.5, 4.0, 0.12, matPartition);

// Central wooden staircase (2.31 m wide)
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

addBed(-4.3, -2.7, true, 0);
addBed(-5.1, 2.7, false, Math.PI);
addBed(-3.5, 2.7, false, Math.PI);
addBed(4.4, 2.7, true, Math.PI);
addBed(5.2, -3.2, false, 0);
addBed(-9.6, -2.6, true, Math.PI / 2);
addBed(9.7, -2.6, true, -Math.PI / 2);

addFireplace(-11.0, -4.1, Math.PI / 4);
addFireplace(11.0, 4.1, -Math.PI * 0.75);
addFireplace(-4.3, -4.5, 0);
addFireplace(4.4, 4.5, Math.PI);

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
    const pin = new THREE.Mesh(new THREE.OctahedronGeometry(mode === 'estate' ? 0.85 : 0.45, 0), markerMat.clone());
    pin.position.set(poi.pos[0], poi.pos[1] + (mode === 'estate' ? 2.4 : 2.3), poi.pos[2]);
    pin.userData = { poi };
    markerGroup.add(pin);
    activeMarkers.push(pin);
  }
}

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
    flyTo([22, 15, 36], [0, 4.5, 2]);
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
    sunLight.color.set('#fff5e0');
    sunLight.intensity = 1.6;
    hemiLight.intensity = 0.88;
    matGlass.emissiveIntensity = 0;
    matPoolWater.emissiveIntensity = 0.18;
    starMat.opacity = 0;
  }
}

btnEstate?.addEventListener('click', () => setMode('estate'));
btnFloor1?.addEventListener('click', () => setMode('floor1'));
btnTheme?.addEventListener('click', () => setNightMode(!isNight));
btnReset?.addEventListener('click', () => {
  if (currentMode === 'estate') flyTo([22, 15, 36], [0, 4.5, 2]);
  else flyTo([0, 21, 17], [0, 0.5, 0]);
});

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

function handleResize() {
  const w = canvasContainer.clientWidth || 800;
  const h = canvasContainer.clientHeight || 520;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}
new ResizeObserver(handleResize).observe(canvasContainer);
handleResize();

setMode('estate');
setNightMode(false);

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
