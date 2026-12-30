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
        ? 'Two projecting 3-storey towers (right tower & central roof with wrought-iron ridge cresting; left tower without cresting), white shutters, stone entry balustrade, 5 arched dormers, and steep hipped Dourgne slate roofs.'
        : 'Deux tours en saillie de 3 étages (crête en fer forgé sur le toit central et la tour droite, disparue sur la tour gauche), volets blancs, perron à balustrade, 5 chiens-assis cintrés et toits en croupe pentus en ardoises de Dourgne.',
      pos: [0, 7.2, 4.5],
      cam: [18, 13, 30],
      target: [0, 5.2, 1]
    },
    {
      id: 'chemin',
      label: isEn ? 'Chemin de Fontguitard, Gates & 90° Turn' : 'Chemin de Fontguitard, grilles & rond-point',
      tag: isEn ? '1 Chemin de Fontguitard' : '1 Chemin de Fontguitard',
      desc: isEn
        ? 'Chemin de Fontguitard leaves Route de Sémalens along a roadside stream/ditch and ends at the château iron gates; inside the gates, the private drive turns 90° left into the planted dirt roundabout.'
        : 'Le Chemin de Fontguitard quitte la Route de Sémalens longé par un petit ruisseau/tranchée jusqu\'aux grilles du château ; à l\'intérieur, le chemin privé tourne à angle droit vers la gauche jusqu\'au rond-point en terre planté.',
      pos: [-16, 1.2, 13.5],
      cam: [-32, 22, 36],
      target: [-10, 1.2, 8]
    },
    {
      id: 'lavoir',
      label: isEn ? 'Collapsed Historic Lavoir' : 'Ancien lavoir effondré',
      tag: isEn ? 'Across Chemin de Fontguitard' : 'De l\'autre côté du Chemin de Fontguitard',
      desc: isEn
        ? 'Further out along Chemin de Fontguitard on the opposite side of the lane and ditch lie the collapsed stone ruins of the old village washhouse (lavoir).'
        : 'Plus distant du château, de l\'autre côté du Chemin de Fontguitard et de sa tranchée, subsistent les vestiges effondrés de l\'ancien lavoir villageois.',
      pos: [-31, 0.8, -16],
      cam: [-46, 13, -4],
      target: [-31, 0.8, -16]
    },
    {
      id: 'stream',
      label: isEn ? 'Lower Front Stream (Boundary)' : 'Ruisseau en contrebas (devant)',
      tag: isEn ? 'Front property boundary' : 'Limite avant de la propriété',
      desc: isEn
        ? 'The front lawn slopes down to the stream running below the château, forming the lower front boundary of the grounds.'
        : 'La pelouse devant le château descend en pente douce jusqu\'au ruisseau en contrebas qui forme la limite avant de la propriété.',
      pos: [4, -1.2, 32],
      cam: [20, 10, 50],
      target: [0, 0.5, 22]
    },
    {
      id: 'pool',
      label: isEn ? 'Rear Overhang (WC/Shower Above) & Distant Pool' : 'Arrière cuisine, débordement & piscine 12 × 6 m',
      tag: isEn ? 'Rear clearing (parcel A180) · Fenced 5,000 m²' : 'Parc arrière (parcelle A180) · Zone clôturée',
      desc: isEn
        ? 'On the rear kitchen side, an overhanging upper volume houses the shower and WC above the open covered terrace. Further back in the rear park clearing sits the fenced 12 × 6 m pool (Roman steps, 1.50 m flat depth).'
        : 'À l\'arrière côté cuisine, le volume douche/toilette repose au-dessus du balcon/débordement ouvert. Plus loin dans la clairière du parc arrière se trouve la piscine clôturée de 12 × 6 m (escalier roman, fond plat 1,50 m).',
      pos: [12, 1.2, -42],
      cam: [34, 18, -62],
      target: [8, 1.5, -28]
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
scene.fog = new THREE.FogExp2('#dce8ec', 0.0046);

const camera = new THREE.PerspectiveCamera(44, 16 / 10, 0.2, 380);
camera.position.set(22, 16, 38);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxPolarAngle = Math.PI / 2 - 0.03;
controls.minDistance = 7;
controls.maxDistance = 140;
controls.target.set(0, 4.5, 2);

// Lighting
const hemiLight = new THREE.HemisphereLight('#fffaf0', '#4f6b53', 0.88);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight('#fff5e0', 1.6);
sunLight.position.set(36, 52, 34);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 190;
sunLight.shadow.camera.left = -78;
sunLight.shadow.camera.right = 78;
sunLight.shadow.camera.top = 78;
sunLight.shadow.camera.bottom = -78;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight('#bfd7e8', 0.45);
fillLight.position.set(-28, 22, -32);
scene.add(fillLight);

// Materials matched to facade-chateau.jpg & IGN orthophoto
const matStone = new THREE.MeshStandardMaterial({ color: '#d9ceb7', roughness: 0.88 });
const matStoneRuin = new THREE.MeshStandardMaterial({ color: '#a89f8f', roughness: 0.94 });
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
const matLane = new THREE.MeshStandardMaterial({ color: '#b6a88e', roughness: 0.94 });
const matRoad = new THREE.MeshStandardMaterial({ color: '#707477', roughness: 0.92 });
const matIron = new THREE.MeshStandardMaterial({ color: '#242a28', roughness: 0.48, metalness: 0.65 });
const matBed = new THREE.MeshStandardMaterial({ color: '#f6f2ea', roughness: 0.85 });
const matBlanket = new THREE.MeshStandardMaterial({ color: '#7a2f3a', roughness: 0.88 });
const matShower = new THREE.MeshStandardMaterial({ color: '#d8e7eb', roughness: 0.35 });
const matShrub = new THREE.MeshStandardMaterial({ color: '#3b6639', roughness: 0.9 });
const matFlower = new THREE.MeshStandardMaterial({ color: '#c96f82', roughness: 0.8 });

// Starfield (visible in night mode)
const starCount = 700;
const starPos = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  const r = 135 + Math.random() * 70;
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
// HELPER: TRUE STEEP HIPPED ROOF ENDING IN A HORIZONTAL RIDGE
// =========================================================================
function createHippedRoof(width, depth, height, ridgeLen, ridgeAlongX = true, hasCresting = true) {
  const group = new THREE.Group();
  const hw = width / 2;
  const hd = depth / 2;
  const hr = ridgeLen / 2;

  const p0 = [-hw, 0, hd];
  const p1 = [hw, 0, hd];
  const p2 = [hw, 0, -hd];
  const p3 = [-hw, 0, -hd];

  const r0 = ridgeAlongX ? [-hr, height, 0] : [0, height, hr];
  const r1 = ridgeAlongX ? [hr, height, 0] : [0, height, -hr];

  const vertices = ridgeAlongX
    ? new Float32Array([
        ...p0, ...p1, ...r1, ...p0, ...r1, ...r0,
        ...p2, ...p3, ...r0, ...p2, ...r0, ...r1,
        ...p1, ...p2, ...r1,
        ...p3, ...p0, ...r0
      ])
    : new Float32Array([
        ...p0, ...p1, ...r0,
        ...p2, ...p3, ...r1,
        ...p1, ...p2, ...r1, ...p1, ...r1, ...r0,
        ...p3, ...p0, ...r0, ...p3, ...r0, ...r1
      ]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, matSlate);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  // Horizontal ridge bar
  const ridgeBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, ridgeLen + 0.14, 8),
    matZinc
  );
  if (ridgeAlongX) ridgeBar.rotation.z = Math.PI / 2;
  else ridgeBar.rotation.x = Math.PI / 2;
  ridgeBar.position.set(0, height + 0.02, 0);
  group.add(ridgeBar);

  // Wrought-iron cresting (only on central roof & right tower — left tower lost its cresting!)
  if (hasCresting) {
    const spikeCount = Math.max(3, Math.floor(ridgeLen / 0.65));
    for (let i = 0; i <= spikeCount; i++) {
      const t = -hr + (i * ridgeLen) / spikeCount;
      const isEnd = i === 0 || i === spikeCount;
      const spike = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.03, isEnd ? 0.85 : 0.42, 6),
        matIron
      );
      if (ridgeAlongX) spike.position.set(t, height + (isEnd ? 0.44 : 0.22), 0);
      else spike.position.set(0, height + (isEnd ? 0.44 : 0.22), t);
      group.add(spike);
    }
  }

  // Light zinc hip lines on the 4 corners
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
  const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), matGlass);
  g.add(glass);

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
// MODE 1 : LE DOMAINE (CALÉ SUR CARTES.GOUV.FR + PR18 + FACADE-CHATEAU.JPG)
// =========================================================================
const estateGroup = new THREE.Group();
scene.add(estateGroup);

// Upper estate plateau (château, rear annex 0183, rear pool clearing 0180 & woods 0817)
const mainGround = new THREE.Mesh(new THREE.BoxGeometry(170, 2.0, 112), matGrass);
mainGround.position.set(0, -1.0, -30);
mainGround.receiveShadow = true;
estateGroup.add(mainGround);

// Gently sloping bank in front of château down to the lower front boundary stream
const frontSlope = new THREE.Mesh(new THREE.BoxGeometry(170, 2.0, 16), matBank);
frontSlope.position.set(0, -1.85, 32);
frontSlope.rotation.x = 0.16;
frontSlope.receiveShadow = true;
estateGroup.add(frontSlope);

// Lower terrain beyond the front stream
const beyondStream = new THREE.Mesh(new THREE.BoxGeometry(170, 2.0, 38), matGrass);
beyondStream.position.set(0, -2.9, 58);
beyondStream.receiveShadow = true;
estateGroup.add(beyondStream);

// 1. Lower front boundary stream (devant le château, en contrebas)
const frontStreamCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-76, -1.8, 30),
  new THREE.Vector3(-34, -1.8, 33),
  new THREE.Vector3(0, -1.8, 34.5),
  new THREE.Vector3(34, -1.8, 34),
  new THREE.Vector3(74, -1.8, 28)
]);
const frontStreamGeo = new THREE.TubeGeometry(frontStreamCurve, 64, 2.1, 8, false);
frontStreamGeo.scale(1, 0.06, 1);
const frontStream = new THREE.Mesh(frontStreamGeo, matStream);
frontStream.receiveShadow = true;
estateGroup.add(frontStream);

// 2. Route de Sémalens (far back-left, running across the NW end of Chemin de Fontguitard per PR18)
const routeSemalens = new THREE.Mesh(new THREE.BoxGeometry(120, 0.08, 6.8), matRoad);
routeSemalens.position.set(-28, 0.04, -56);
routeSemalens.rotation.y = 0.25;
routeSemalens.receiveShadow = true;
estateGroup.add(routeSemalens);

// 3. Chemin de Fontguitard: runs straight from Route de Sémalens (z=-56) to the iron gates (z=+13.5) along x=-23
const cheminFontguitard = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.06, 70), matLane);
cheminFontguitard.position.set(-23, 0.03, -21.5);
cheminFontguitard.receiveShadow = true;
estateGroup.add(cheminFontguitard);

// Small stream / drainage ditch (petit ruisseau / tranchée) running right alongside Chemin de Fontguitard!
const ditchBank = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 76), matBank);
ditchBank.position.set(-26.4, -0.08, -17);
const ditchWater = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 86), matStream);
ditchWater.position.set(-26.4, -0.02, -11);
estateGroup.add(ditchBank, ditchWater);

// 4. Iron Gates (grilles du château) at the exact end of Chemin de Fontguitard (x=-23, z=+13.5)
const gatesGroup = new THREE.Group();
gatesGroup.position.set(-23, 0, 13.5);
for (const px of [-2.4, 2.4]) {
  const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.6, 0.7), matStoneTrim);
  pillar.position.set(px, 1.3, 0);
  pillar.castShadow = true;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), matStoneTrim);
  cap.position.set(px, 2.78, 0);
  gatesGroup.add(pillar, cap);
}
// Open iron gate leaves swung inward
for (const side of [-1, 1]) {
  const leaf = new THREE.Group();
  leaf.position.set(side * 2.05, 0, 0);
  leaf.rotation.y = side * 1.15;
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.07, 0.06), matIron);
  topBar.position.set(-side * 0.95, 2.1, 0);
  const botBar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.07, 0.06), matIron);
  botBar.position.set(-side * 0.95, 0.35, 0);
  leaf.add(topBar, botBar);
  for (let b = 0; b < 6; b++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.9, 0.05), matIron);
    bar.position.set(-side * (0.2 + b * 0.32), 1.25, 0);
    leaf.add(bar);
  }
  gatesGroup.add(leaf);
}
estateGroup.add(gatesGroup);

// 5. Private driveway inside the gates: 90° LEFT turn (facing +Z through the gates -> turns toward +X!)
// ending at the dirt roundabout directly in front of the front entrance door
const privateDriveCorner = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.06, 20), matDirt);
privateDriveCorner.position.set(-23, 0.03, 14.5);
const privateDrive = new THREE.Mesh(new THREE.BoxGeometry(18, 0.06, 4.2), matDirt);
privateDrive.position.set(-14, 0.03, 14.5);
privateDrive.receiveShadow = true;
estateGroup.add(privateDriveCorner, privateDrive);

// Dirt roundabout directly in front of the château entrance, WITH PLANTS/SHRUBS INSIDE!
const roundaboutX = -1.6;
const roundaboutZ = 14.5;
const roundaboutOuter = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.2, 0.07, 40), matDirt);
roundaboutOuter.position.set(roundaboutX, 0.035, roundaboutZ);
roundaboutOuter.receiveShadow = true;
const roundaboutIsland = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.9, 0.16, 32), matGrass);
roundaboutIsland.position.set(roundaboutX, 0.08, roundaboutZ);
roundaboutIsland.receiveShadow = true;
estateGroup.add(roundaboutOuter, roundaboutIsland);

// Plants, bushes & flowering shrubs inside the roundabout island
const islandPlants = [
  [0, 0, 0.95, false], [-1.1, 0.7, 0.65, true], [1.0, 0.8, 0.72, false],
  [0.9, -0.9, 0.62, true], [-0.95, -0.85, 0.70, false], [0.1, 1.35, 0.5, true]
];
for (const [px, pz, s, isFlower] of islandPlants) {
  const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 1), isFlower ? matFlower : matShrub);
  bush.scale.set(1.1, 0.85, 1.1);
  bush.position.set(roundaboutX + px, 0.16 + s * 0.55, roundaboutZ + pz);
  bush.castShadow = true;
  estateGroup.add(bush);
}

// 6. COLLAPSED Historic Lavoir ON THE OTHER SIDE of Chemin de Fontguitard & ditch (x=-31, z=-16)
const lavoirGroup = new THREE.Group();
lavoirGroup.position.set(-31, 0, -16);
// Low weathered stone basin / partially broken walls
const lavBackWall = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.1, 0.35), matStoneRuin);
lavBackWall.position.set(0, 0.55, -1.3);
const lavSideL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.85, 2.6), matStoneRuin);
lavSideL.position.set(-1.75, 0.42, 0);
const lavSideR = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.55, 2.0), matStoneRuin);
lavSideR.position.set(1.75, 0.28, -0.2);
const lavFrontLow = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.38, 0.3), matStoneRuin);
lavFrontLow.position.set(0, 0.19, 1.2);
const lavWater = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 2.0), matStream);
lavWater.rotation.x = -Math.PI / 2;
lavWater.position.y = 0.22;
// Collapsed slanted roof beams & fallen roof sections
const collapsedBeam1 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 0.16), matWood);
collapsedBeam1.position.set(-0.3, 0.72, -0.2);
collapsedBeam1.rotation.set(0.35, 0.22, -0.28);
const collapsedBeam2 = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 0.15), matWood);
collapsedBeam2.position.set(0.5, 0.52, 0.3);
collapsedBeam2.rotation.set(-0.25, -0.35, 0.32);
const fallenRoof = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 1.9), matTile);
fallenRoof.position.set(-0.5, 0.68, -0.3);
fallenRoof.rotation.set(0.42, 0.12, -0.25);
fallenRoof.castShadow = true;
// Overgrown bramble/ivy bushes around the collapsed lavoir
for (const [bx, bz, bs] of [[-1.6, 0.8, 0.75], [1.5, -1.0, 0.85], [0.9, 0.9, 0.65]]) {
  const b = new THREE.Mesh(new THREE.DodecahedronGeometry(bs, 0), matShrub);
  b.position.set(bx, bs * 0.6, bz);
  lavoirGroup.add(b);
}
lavoirGroup.add(lavBackWall, lavSideL, lavSideR, lavFrontLow, lavWater, collapsedBeam1, collapsedBeam2, fallenRoof);
estateGroup.add(lavoirGroup);

// =========================================================================
// MAIN CHÂTEAU (0182) + ATTACHED ANNEX WING (0183) + REAR OVERHANG WC/SHOWER ABOVE
// =========================================================================
const chateau = new THREE.Group();
estateGroup.add(chateau);

const centralW = 14.28;
const centralD = 9.6;
const centralH = 6.5;

const body = new THREE.Mesh(new THREE.BoxGeometry(centralW, centralH, centralD), matStone);
body.position.set(0, centralH / 2, 0);
body.castShadow = true;
body.receiveShadow = true;
chateau.add(body);

const midBelt = new THREE.Mesh(new THREE.BoxGeometry(centralW + 0.16, 0.18, centralD + 0.16), matStoneTrim);
midBelt.position.set(0, 3.25, 0);
const topCornice = new THREE.Mesh(new THREE.BoxGeometry(centralW + 0.42, 0.30, centralD + 0.42), matStoneTrim);
topCornice.position.set(0, centralH + 0.08, 0);
chateau.add(midBelt, topCornice);

// Steep central hipped roof with horizontal ridge & wrought-iron cresting (no chimneys)
const centralRoof = createHippedRoof(centralW + 0.4, centralD + 0.4, 5.2, 8.6, true, true);
centralRoof.position.set(0, centralH + 0.22, 0);
chateau.add(centralRoof);

// 5 arched stone dormers ("chiens-assis") on front & back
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

// 4 bays on central facade (white shutters + double door with balustrade perron)
const bayXs = [-4.65, -1.65, 1.45, 4.55];
bayXs.forEach((bx, idx) => {
  const w1Front = createFrenchWindow(1.08, 1.80, false);
  w1Front.position.set(bx, 4.85, centralD / 2 + 0.03);
  chateau.add(w1Front);

  const w1Back = createFrenchWindow(1.08, 1.80, false);
  w1Back.position.set(bx, 4.85, -centralD / 2 - 0.03);
  w1Back.rotation.y = Math.PI;
  chateau.add(w1Back);

  if (idx === 1) {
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

// Two projecting 3-storey towers: LEFT tower has NO cresting; RIGHT tower HAS cresting!
function addThreeStoreyTower(x, w, d, leftSide = false) {
  const towerH = 9.75;
  const t = new THREE.Group();
  t.position.set(x, 0, 0.85);

  const tBody = new THREE.Mesh(new THREE.BoxGeometry(w, towerH, d), matStone);
  tBody.position.y = towerH / 2;
  tBody.castShadow = true;
  tBody.receiveShadow = true;
  t.add(tBody);

  for (const by of [3.25, 6.50]) {
    const belt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.16, d + 0.16), matStoneTrim);
    belt.position.y = by;
    t.add(belt);
  }
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.45, 0.30, d + 0.45), matStoneTrim);
  cornice.position.y = towerH + 0.08;
  t.add(cornice);

  // Left tower lost its wrought-iron cresting (hasCresting = !leftSide)
  const tRoof = createHippedRoof(w + 0.48, d + 0.48, 4.9, 1.9, true, !leftSide);
  tRoof.position.y = towerH + 0.22;
  t.add(tRoof);

  const floorYs = [1.65, 4.85, 8.10];
  const sideSign = leftSide ? -1 : 1;

  floorYs.forEach((fy, level) => {
    const isGroundRight = !leftSide && level === 0;
    const isTopLeft = leftSide && level === 2;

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

    const wb = createFrenchWindow(1.10, 1.80, false);
    wb.position.set(0, fy, -d / 2 - 0.03);
    wb.rotation.y = Math.PI;
    t.add(wb);

    const ws = createFrenchWindow(1.10, 1.80, false);
    ws.position.set(sideSign * (w / 2 + 0.03), fy, 0);
    ws.rotation.y = sideSign * (Math.PI / 2);
    t.add(ws);
  });

  chateau.add(t);
}
addThreeStoreyTower(-9.62, 4.96, 6.2, true);
addThreeStoreyTower(9.65, 5.03, 6.2, false);

// REAR KITCHEN BALCONY / OVERHANG WITH TOILET & SHOWER VOLUME *ABOVE* IT (OPEN BELOW!)
const rearOverhang = new THREE.Group();
rearOverhang.position.set(3.2, 0, -centralD / 2 - 1.9);
// Open stone/paved area below with supporting columns
const groundPatio = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.14, 3.8), matStoneTrim);
groundPatio.position.set(0, 0.07, 0);
groundPatio.receiveShadow = true;
for (const px of [-3.3, -0.2, 3.3]) {
  const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.25, 0.32), matStoneTrim);
  col.position.set(px, 1.62, -1.65);
  col.castShadow = true;
  rearOverhang.add(col);
}
// Overhanging floor slab at 1st-floor level
const overhangSlab = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.26, 3.8), matStoneTrim);
overhangSlab.position.set(0, 3.28, 0);
overhangSlab.castShadow = true;
// Enclosed toilet & shower volume *ABOVE* the overhang (1st floor level, y = 3.4 .. 6.2)
const upperBathVolume = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.8, 3.4), matStone);
upperBathVolume.position.set(-1.5, 4.8, 0.1);
upperBathVolume.castShadow = true;
upperBathVolume.receiveShadow = true;
const upperBathRoof = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.22, 3.8), matSlate);
upperBathRoof.position.set(-1.5, 6.32, 0.05);
upperBathRoof.rotation.x = -0.18;
const smallBathWin = createFrenchWindow(0.75, 1.1, false);
smallBathWin.position.set(-1.5, 4.85, -1.62);
smallBathWin.rotation.y = Math.PI;
// Open balcony railing beside the upper toilet/shower volume
const balconyRail = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.95, 0.10), matIron);
balconyRail.position.set(1.9, 3.88, -1.8);
const balconySideRail = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.95, 3.6), matIron);
balconySideRail.position.set(3.52, 3.88, 0);

rearOverhang.add(groundPatio, overhangSlab, upperBathVolume, upperBathRoof, smallBathWin, balconyRail, balconySideRail);
chateau.add(rearOverhang);

// ATTACHED LONG ANNEX / GÎTES WING (parcelle 0183 on IGN aerial photo, extending back-left)
const annex = new THREE.Group();
annex.position.set(-9.5, 0, -14.2);
const annexBody = new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.4, 19.0), matStone);
annexBody.position.y = 2.7;
annexBody.castShadow = true;
annexBody.receiveShadow = true;
// Pitched terracotta gable roof along the long annex (matching red roof of 0183 on orthophoto)
const annexRoofL = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.24, 19.6), matTile);
annexRoofL.position.set(-1.8, 6.1, 0);
annexRoofL.rotation.z = 0.42;
annexRoofL.castShadow = true;
const annexRoofR = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.24, 19.6), matTile);
annexRoofR.position.set(1.8, 6.1, 0);
annexRoofR.rotation.z = -0.42;
annexRoofR.castShadow = true;
annex.add(annexBody, annexRoofL, annexRoofR);
chateau.add(annex);

// =========================================================================
// DISTANT FENCED SWIMMING POOL 12 x 6 m IN REAR CLEARING (PARCELLE 0180)
// =========================================================================
const poolGroup = new THREE.Group();
poolGroup.position.set(12, 0, -42); // Far back behind the rear kitchen/balcony side
estateGroup.add(poolGroup);

const poolDeck = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.14, 9.6), matStoneTrim);
poolDeck.position.y = 0.07;
poolDeck.receiveShadow = true;
poolGroup.add(poolDeck);

const poolWater = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.16, 6.0), matPoolWater);
poolWater.position.y = 0.12;
poolGroup.add(poolWater);

const romanSteps = new THREE.Mesh(
  new THREE.CylinderGeometry(1.5, 1.5, 0.17, 20, 1, false, Math.PI, Math.PI),
  matPoolWater
);
romanSteps.position.set(-6.0, 0.12, 0);
poolGroup.add(romanSteps);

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
addFenceSide(0, -7.2, 22, 0);
addFenceSide(0, 7.2, 22, 0);
addFenceSide(-11, 0, 14.4, Math.PI / 2);
addFenceSide(11, 0, 14.4, Math.PI / 2);

// =========================================================================
// TREES & WOODED GROVES MATCHED TO IGN ORTHOPHOTO (0817, 0184, 0816)
// =========================================================================
const matTrunk = new THREE.MeshStandardMaterial({ color: '#563e2c', roughness: 0.9 });
const foliageColors = ['#305236', '#3d663f', '#27462e', '#4b7245'];
const foliageMats = foliageColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.88 }));

function addTree(x, z, scale = 1, colorIdx = 0, baseY = 0) {
  const tree = new THREE.Group();
  tree.position.set(x, baseY, z);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.28 * scale, 2.8 * scale, 7), matTrunk);
  trunk.position.y = 1.4 * scale;
  trunk.castShadow = true;
  const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1 * scale, 1), foliageMats[colorIdx % foliageMats.length]);
  crown1.position.set(0, 3.9 * scale, 0);
  crown1.castShadow = true;
  const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45 * scale, 1), foliageMats[(colorIdx + 1) % foliageMats.length]);
  crown2.position.set(0.8 * scale, 4.8 * scale, 0.4 * scale);
  crown2.castShadow = true;
  tree.add(trunk, crown1, crown2);
  estateGroup.add(tree);
}

// Lime trees lining Chemin de Fontguitard (z = -46 to +8 along x = -19 and x = -28)
for (let i = 0; i < 6; i++) {
  const tz = -44 + i * 9.5;
  addTree(-19.0, tz, 1.05, i);
  addTree(-29.0, tz + 3.0, 1.0, i + 1);
}

// Dense wooded groves on right/east & front-right (0817 / 0184) + framing the distant rear pool (0180)
const parkTrees = [
  // East / right dense woods (parcel 0817)
  [21, 6, 1.5, 0], [26, 14, 1.55, 0], [31, 4, 1.6, 0], [24, -6, 1.45, 0],
  [33, -10, 1.6, 0], [29, -22, 1.55, 0], [38, -28, 1.65, 0], [32, -38, 1.55, 0],
  [30, -52, 1.5, 0], [16, -56, 1.5, 0], [-2, -52, 1.45, 0], [-14, -40, 1.55, 0],
  // Mid-park trees between château and distant pool (leaving an open corridor/clearing)
  [-4, -30, 1.4, 0], [23, -24, 1.45, 0],
  // Lower front stream-bank woods (0184, lower elevation)
  [-18, 29, 1.35, -1.2], [-2, 36, 1.4, -1.4], [14, 37, 1.45, -1.4], [30, 35, 1.45, -1.3], [42, 24, 1.5, -0.5]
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

addWall(0, -5.06, 24.27, 0.58);
addWall(0, 5.06, 24.27, 0.58);
addWall(-11.845, 0, 0.58, 10.70);
addWall(11.845, 0, 0.58, 10.70);

addWall(-7.175, -2.8, 0.58, 4.0);
addWall(-7.175, 2.9, 0.58, 3.8);
addWall(7.105, -2.8, 0.55, 4.0);
addWall(7.105, 2.9, 0.55, 3.8);

addWall(-1.35, -3.1, 0.40, 3.4);
addWall(-1.35, 3.1, 0.40, 3.4);
addWall(1.35, -3.1, 0.40, 3.4);
addWall(1.35, 3.1, 0.40, 3.4);

addWall(-4.25, 0, 5.2, 0.40);
addWall(4.22, 0, 5.2, 0.40);

addWall(3.2, -2.4, 0.12, 4.2, matPartition);
addWall(4.9, -1.6, 3.3, 0.12, matPartition);
addWall(8.6, 1.4, 2.8, 0.12, matPartition);
addWall(-9.5, 1.5, 4.0, 0.12, matPartition);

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
// INTERACTIVE 3D MARKERS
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
    flyTo([22, 16, 38], [0, 4.5, 2]);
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
  if (currentMode === 'estate') flyTo([22, 16, 38], [0, 4.5, 2]);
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
