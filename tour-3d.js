import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GEO_DATA } from './geo-data.js';

const canvasContainer = document.getElementById('stage-3d');
if (!canvasContainer) {
  throw new Error('Missing #stage-3d container');
}

const isEn = (document.documentElement.lang || '').toLowerCase().startsWith('en');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// =========================================================================
// REAL IGN LiDAR HD BARE-EARTH ELEVATION SAMPLER (~5 m grid, bilinear interpolation)
// Coordinate frame: (0, 0) = Château centroid, +X = East, +Z = South (-Z = North)
// =========================================================================
const LM = GEO_DATA.lidarMnt;

function getElevation(x, z) {
  const u = THREE.MathUtils.clamp((x - LM.xMin) / (LM.xMax - LM.xMin), 0, 0.9999);
  const v = THREE.MathUtils.clamp((z - LM.zMin) / (LM.zMax - LM.zMin), 0, 0.9999);
  const fx = u * (LM.W - 1);
  const fz = v * (LM.H - 1);
  const ix = Math.floor(fx);
  const iz = Math.floor(fz);
  const tx = fx - ix;
  const tz = fz - iz;

  const v00 = LM.values[iz * LM.W + ix];
  const v10 = LM.values[iz * LM.W + ix + 1];
  const v01 = LM.values[(iz + 1) * LM.W + ix];
  const v11 = LM.values[(iz + 1) * LM.W + ix + 1];

  const a = v00 * (1 - tx) + v10 * tx;
  const b = v01 * (1 - tx) + v11 * tx;
  return a * (1 - tz) + b * tz;
}

// Château exact geographic orientation (from IGN BD TOPO front SE facade)
const AXIS_ANGLE = GEO_DATA.axisAngle; // 0.9364 rad (~53.7 deg)
const CHATEAU_X = -2.37;
const CHATEAU_Z = -0.55;
const CHATEAU_Y = getElevation(CHATEAU_X, CHATEAU_Z);

// Key GPS-calibrated coordinates (exact Google Earth 2014/2019 pins + IGN orthophotos + LiDAR HD)
const GATES_POS = [-26.16, 18.69];        // Exact GPS (2014): 43°34'42.06"N 2°06'51.33"E (Portail du château)
const FIXED_FENCE_PT = [-16.53, 12.21];   // Exact GPS: 43°34'42.27"N 2°06'51.76"E (Clôture/grille fixe prolongeant le portail)
const SHED_GATES_POS = [-14.96, 14.99];   // Exact GPS: 43°34'42.18"N 2°06'51.83"E (Cabanon devant les grilles)
const GARAGE_POS = [-15.3, -2.3];         // Garage flush on SW facade of gîtes (columns are interior!)
const GITE_ENTRY_POS = [-20.4, -5.8];     // Ground-floor gîte door (staircase is interior!)
const FOUNTAIN_POS = [21.11, -9.71];      // Exact GPS: 43°34'42.98"N 2°06'53.44"E (Fontaine/bassin circulaire délabré)
const BIFURC_POS = [-16.75, 27.95];       // Exact GPS: 43°34'41.76"N 2°06'51.75"E (Bifurcation vers cabanon n° 2)
const ROUNDABOUT_POS = [10.5, 8.8];       // Planted dirt roundabout closer to the SE front entrance door
const LAVOIR_POS = [-42.76, -25.47];      // Exact GPS: 43°34'43.49"N 2°06'50.59"E (Lavoir délabré, côté NE)
const WELL_POS = [-43.43, -11.58];        // Exact GPS: 43°34'43.04"N 2°06'50.56"E (Puits, côté NE)
const POOL_POS = [19.1, -54.0];           // Exact turquoise pool center (IGN 2016-2020 orthophoto + LiDAR terrace)
const SHED_RIVER_POS = [28.5, 32.27];     // Exact GPS center: 43°34'41.62"N 2°06'53.77"E (door [27.16,34.13] -> back [30.29,30.42])
const CEDAR_POS = [86.1, -46.7];          // Exact GPS: 43.578938, 2.115650 (LiDAR height 16.7 m!)

// Default camera: SE lawn looking NW at iconic front facade (unobstructed by pruned limes)
const DEFAULT_ESTATE_CAM = [29, CHATEAU_Y + 12.5, 21];
const DEFAULT_ESTATE_TARGET = [0, CHATEAU_Y + 4.4, 1];

const POI_DATA = {
  estate: [
    {
      id: 'chateau',
      label: isEn ? 'Symmetrical Facade, Towers & Flowerbeds' : 'Façade SE symétrique, tours & parterres',
      tag: isEn ? '19th century · 24.3 m · Symmetrical 5 bays' : 'XIXe siècle · 24,3 m · 5 travées symétriques',
      desc: isEn
        ? 'Symmetrical front facade with two windows on each side of the central entrance door, two projecting 3-storey square towers (wrought-iron cresting on central roof & right tower only), 5 arched dormers, white shutters, and 1 m planted flowerbeds.'
        : 'Façade avant symétrique avec deux fenêtres de chaque côté de la porte centrale, deux tours carrées de 3 étages (crête en fer forgé sur le toit central et la tour droite uniquement), 5 chiens-assis, volets blancs et parterres plantés (~1 m).',
      pos: [1.5, CHATEAU_Y + 7.5, 3.0],
      cam: [28, CHATEAU_Y + 12.0, 20],
      target: [-1, CHATEAU_Y + 4.5, 0]
    },
    {
      id: 'chemin',
      label: isEn ? 'Gates, Laurel Hedge, Garage & Heat Pumps' : 'Portail, haie laurier, cabanon & gîtes',
      tag: isEn ? 'GPS calibrated · SW annex · 3 heat pumps' : 'Calé GPS · Annexe SO · Garage & 3 PAC',
      desc: isEn
        ? 'Chemin de Fontguitard runs straight from Route de Sémalens along the stream to the château gate (2014 GPS), extended by a fixed railing, fully closed rectangular laurel hedge, and metal shed. Behind sit the SW annex (3 hot-water heat pumps along its NW wall), garage, gîte entrance door (interior stairs), rear gîte garden hedges, and 2 exact roof-damage zones.'
        : 'Le Chemin de Fontguitard descend en ligne droite jusqu\'au portail (GPS 2014), prolongé par la grille fixe, la haie rectangulaire fermée au SO et le cabanon. En retrait : annexe SO (3 PAC le long de son mur NO), garage, porte du gîte (escalier intérieur), haies de jardin à l\'arrière et 2 zones endommagées en toiture.',
      pos: [GATES_POS[0], getElevation(GATES_POS[0], GATES_POS[1]) + 2.0, GATES_POS[1]],
      cam: [-44, getElevation(-44, 29) + 21, 31],
      target: [-16, CHATEAU_Y + 2.0, 5]
    },
    {
      id: 'lavoir',
      label: isEn ? 'Collapsed Lavoir & Stone Well (NE Side)' : 'Lavoir effondré & puits (côté NE)',
      tag: isEn ? 'Opposite (NE) side of Chemin de Fontguitard' : 'Côté opposé (NE) du Chemin de Fontguitard',
      desc: isEn
        ? 'On the north-east side of Chemin de Fontguitard lie the collapsed stone ruins of the old lavoir and, slightly closer to the château iron gates on that same side, a traditional stone well.'
        : 'Du côté nord-est (opposé) du Chemin de Fontguitard subsistent les vestiges effondrés de l\'ancien lavoir ainsi qu\'un puits en pierre du même côté, un peu plus près des grilles du château.',
      pos: [WELL_POS[0], getElevation(WELL_POS[0], WELL_POS[1]) + 1.5, WELL_POS[1]],
      cam: [-68, getElevation(-68, -2) + 18, -2],
      target: [-43, getElevation(-43, -18) + 0.8, -18]
    },
    {
      id: 'pool',
      label: isEn ? 'NE Turret, Fountain, Overhang & Pool' : 'Tour ronde, fontaine, débordement & piscine',
      tag: isEn ? 'Weathered basin · Extended NE enclosure' : 'Bassin délabré · Enclos NE & mur NO',
      desc: isEn
        ? 'On the NE side sit the lower round corner turret (ground-floor door), shower/WC overhang (glass door underneath), and the weathered circular stone fountain/basin in the garden. Beyond lies the extended NE pool enclosure with NW cadastral wall, 2 SE gates, laurel, pump shed and circular terraced well.'
        : 'Côté NE : petite tour ronde (porte au RDC), débordement douche/toilette (porte vitrée en dessous) et fontaine/bassin circulaire délabré dans le jardin. Plus loin : enclos piscine allongé au NE fermé par le mur cadastral NO, 2 accès SE, laurier, cabanon pompe et puits terrassé.',
      pos: [POOL_POS[0], getElevation(POOL_POS[0], POOL_POS[1]) + 1.8, POOL_POS[1]],
      cam: [68, getElevation(68, -68) + 27, -68],
      target: [15, CHATEAU_Y + 1.5, -34]
    },
    {
      id: 'cedar',
      label: isEn ? 'Great Cedar of Lebanon & Meadow (NE)' : 'Grand Cèdre du Liban & clairière (NE)',
      tag: isEn ? 'GPS 43.57894, 2.11565 · LiDAR 16.7 m' : 'GPS 43.57894, 2.11565 · LiDAR 16,7 m',
      desc: isEn
        ? 'Located at your exact GPS pin north-east of the meadow (16.7 m tall in the IGN LiDAR HD laser scan), the Great Cedar of Lebanon overlooks the wide open sunlit meadow stretching to its south-west, with all surrounding park trees positioned from IGN LiDAR HD.'
        : 'Positionné sur votre repère GPS exact au nord-est de la clairière (16,7 m de haut mesurés par LiDAR HD IGN), le grand Cèdre du Liban domine la vaste prairie dégagée au sud-ouest, au milieu des arbres réels issus du scan LiDAR HD.',
      pos: [CEDAR_POS[0], getElevation(CEDAR_POS[0], CEDAR_POS[1]) + 11.5, CEDAR_POS[1]],
      cam: [116, getElevation(116, -24) + 25, -22],
      target: [CEDAR_POS[0] - 8, getElevation(CEDAR_POS[0], CEDAR_POS[1]) + 6.0, CEDAR_POS[1] + 6]
    },
    {
      id: 'stream',
      label: isEn ? 'Stream Track, Cabanon & Le Sor (LiDAR)' : 'Chemin du ruisseau, cabanon & le Sor',
      tag: isEn ? 'GPS 43°34\'41.63"N 2°06\'53.86"E · LiDAR HD' : 'GPS 43°34\'41.63"N 2°06\'53.86"E · LiDAR HD',
      desc: isEn
        ? 'Exact IGN LiDAR HD bare-earth terrain reveals the sharp ~12 m valley escarpment dropping toward the stream and Le Sor, with the alternative dirt track continuing straight past the turn to the sheet-metal cabanon at your exact Google Earth coordinates.'
        : 'Le Modèle Numérique de Terrain LiDAR HD IGN restitue l\'escarpement réel d\'environ 12 m vers le ruisseau et le Sor, longé par le chemin en terre alternatif jusqu\'au cabanon en tôle calé sur vos coordonnées exactes.',
      pos: [SHED_RIVER_POS[0], getElevation(SHED_RIVER_POS[0], SHED_RIVER_POS[1]) + 2.2, SHED_RIVER_POS[1]],
      cam: [64, getElevation(64, 68) + 28, 72],
      target: [SHED_RIVER_POS[0], getElevation(SHED_RIVER_POS[0], SHED_RIVER_POS[1]) + 1.0, SHED_RIVER_POS[1]]
    }
  ],
  floor1: [
    {
      id: 'hallway',
      label: isEn ? 'Central Corridor & Turning Staircase' : 'Couloir central & escalier tournant',
      tag: isEn ? '2.31 × 10.70 m corridor · 3.66 m stairs' : 'Couloir 2,31 × 10,70 m · Escalier 3,66 m',
      desc: isEn
        ? 'Central front-to-back parquet corridor (2.31 m wide, 10.70 m long) lit by the centered front SE window and ending at the U-shaped wooden staircase against the NW back wall (descending SW, ascending NE).'
        : 'Couloir traversant (2,31 m de large sur 10,70 m de long) éclairé par la fenêtre centrale SE et menant à l\'escalier tournant contre le mur arrière NO (descend côté SO, remonte côté NE).',
      pos: [0, 1.2, 0.5],
      cam: [0, 21, 18],
      target: [0, 0.6, 0.5]
    },
    {
      id: 'suite-north',
      label: isEn ? 'SW Wing (C1 Bedroom & C2 Linen Room)' : 'Aile Sud-Ouest (C1 & Lingerie C2)',
      tag: isEn ? '4.54 × 5.30 m & 4.54 × 5.00 m' : '4,54 × 5,30 m & 4,54 × 5,00 m',
      desc: isEn
        ? 'Front family double bedroom C1 (2 front windows, 2 NW corner closets with collapsed sink on SW side) separated by a solid 40 cm wall from C2, used as a linen room with a NW door to the partially collapsed rear floor.'
        : 'Chambre familiale avant C1 (lit double, 2 fenêtres SE, 2 placards au NO dont lavabo effondré côté SO), séparée par un mur plein de 40 cm de la lingerie C2 (porte NO vers la pièce au sol effondré).',
      pos: [-4.1, 1.2, 1.0],
      cam: [-10, 13, 15],
      target: [-4.1, 0.6, 0.5]
    },
    {
      id: 'tower-north',
      label: isEn ? 'SW Tower T1 (Owner\'s Room · Private)' : 'Tour SO T1 (Chambre privée)',
      tag: isEn ? '4.38 × 4.33 m · Not rented · 2 twin + WC' : '4,38 × 4,33 m · Non louée · 2 lits + WC',
      desc: isEn
        ? 'Owner\'s private twin bedroom (not normally rented out), aligned with the front facade, with corner fireplace, 2 single beds, NW closet and NE closet fitted with WC and small sink.'
        : 'Chambre privée du propriétaire (non louée habituellement), mur avant aligné avec la façade, cheminée d\'angle, 2 lits simples, placard NO et placard NE équipé d\'un WC et d\'un petit lavabo.',
      pos: [-9.4, 1.2, 3.2],
      cam: [-17, 11, 14],
      target: [-9.4, 0.8, 3.0]
    },
    {
      id: 'suite-south',
      label: isEn ? 'NE Wing (C3 32 m², C4a/C4b & Shower)' : 'Aile Nord-Est (C3 32 m², C4a/C4b & S1)',
      tag: isEn ? '5.80 × 5.50 m · Douche 2.81 × 2.24 m' : '5,80 × 5,50 m · Douche 2,81 × 2,24 m',
      desc: isEn
        ? 'Spacious 32 m² front double bedroom C3 (NE headboard, West-corner sink) opening onto the two unbedded rear rooms C4a and C4b (electric-heater storage) and the central tiled shower room S1.'
        : 'Grande chambre avant C3 de 32 m² (tête de lit NE, lavabo coin ouest) ouvrant sur les deux pièces arrière sans lit C4a et C4b (débarras chauffages électriques) et la douche centrale S1.',
      pos: [4.2, 1.2, 1.0],
      cam: [11, 13, 15],
      target: [4.2, 0.6, 0.5]
    },
    {
      id: 'tower-south',
      label: isEn ? 'NE Tower T2, Round Turret WC & Overhang' : 'Tour NE T2, tour ronde (WC) & débord.',
      tag: isEn ? '4.45 × 4.33 m · Turret WC · NW Shower' : '4,45 × 4,33 m · Tour ronde WC · Douche',
      desc: isEn
        ? 'NE tower room T2 (2 twin beds against NW wall, SW & North corner closets), backed by the round corner turret housing a WC and the NE overhang with its NW tiled shower.'
        : 'Tour nord-est T2 (2 lits simples tête au NO, placards coins SO et N), prolongée à l\'arrière par la tour ronde contenant un WC et le débordement avec douche côté NO.',
      pos: [9.5, 1.2, 2.2],
      cam: [18, 12, 14],
      target: [9.4, 0.8, 1.5]
    }
  ]
};

// =========================================================================
// LIVE ROTATING COMPASS ROSE HUD (N / S / E / O or W)
// =========================================================================
const westLabel = isEn ? 'W' : 'O';
const compassHud = document.createElement('div');
compassHud.className = 'compass-hud';
compassHud.setAttribute('aria-hidden', 'true');
compassHud.innerHTML = `
  <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <g id="compass-dial">
      <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(227,196,134,0.35)" stroke-width="1.2"/>
      <polygon points="50,23 55,50 50,45 45,50" fill="#e0674c"/>
      <polygon points="50,77 55,50 50,55 45,50" fill="#dce5df"/>
      <circle cx="50" cy="50" r="3.2" fill="#e3c486"/>
      <text x="50" y="16" text-anchor="middle" fill="#f3c978" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="700">N</text>
      <text x="50" y="93" text-anchor="middle" fill="#d7e2dc" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" font-weight="600">S</text>
      <text x="89" y="54" text-anchor="middle" fill="#d7e2dc" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" font-weight="600">E</text>
      <text x="11" y="54" text-anchor="middle" fill="#d7e2dc" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" font-weight="600">${westLabel}</text>
    </g>
  </svg>
`;
canvasContainer.appendChild(compassHud);
const compassDialEl = compassHud.querySelector('#compass-dial');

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
scene.fog = new THREE.FogExp2('#dce8ec', 0.0033);

const camera = new THREE.PerspectiveCamera(44, 16 / 10, 0.25, 500);
camera.position.set(...DEFAULT_ESTATE_CAM);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = true;
controls.screenSpacePanning = false; // Horizontal ground-plane panning (Google Earth style)
controls.panSpeed = 1.15;
controls.keyPanSpeed = 14.0;
controls.listenToKeyEvents(window);
controls.maxPolarAngle = Math.PI / 2 - 0.03;
controls.minDistance = 7;
controls.maxDistance = 195;
controls.target.set(...DEFAULT_ESTATE_TARGET);

// Lighting
const hemiLight = new THREE.HemisphereLight('#fffaf0', '#4f6b53', 0.9);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight('#fff5e0', 1.65);
sunLight.position.set(48, 68, 42);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 270;
sunLight.shadow.camera.left = -115;
sunLight.shadow.camera.right = 115;
sunLight.shadow.camera.top = 115;
sunLight.shadow.camera.bottom = -115;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight('#bfd7e8', 0.48);
fillLight.position.set(-42, 28, -36);
scene.add(fillLight);

// Materials matched to facade-chateau.jpg & IGN orthophotos
const matStone = new THREE.MeshStandardMaterial({ color: '#d9ceb7', roughness: 0.88 });
const matStoneRuin = new THREE.MeshStandardMaterial({ color: '#9e9585', roughness: 0.95 });
const matStoneTrim = new THREE.MeshStandardMaterial({ color: '#e6dfd0', roughness: 0.78 });
const matBoundaryWall = new THREE.MeshStandardMaterial({ color: '#c4b8a1', roughness: 0.92 });
const matContextWall = new THREE.MeshStandardMaterial({ color: '#cbc4b6', roughness: 0.9 });
const matContextRoof = new THREE.MeshStandardMaterial({ color: '#b47b5c', roughness: 0.88 });
const matSlate = new THREE.MeshStandardMaterial({ color: '#5f656b', roughness: 0.68, metalness: 0.08 });
const matZinc = new THREE.MeshStandardMaterial({ color: '#cfd4d8', roughness: 0.45, metalness: 0.4 });
const matSheetMetal = new THREE.MeshStandardMaterial({ color: '#8a9196', roughness: 0.48, metalness: 0.58 });
const matSheetRoof = new THREE.MeshStandardMaterial({ color: '#757c82', roughness: 0.42, metalness: 0.65 });
const matTile = new THREE.MeshStandardMaterial({ color: '#b5613b', roughness: 0.82 });
const matShutter = new THREE.MeshStandardMaterial({ color: '#f3f1ec', roughness: 0.62 });
const matWood = new THREE.MeshStandardMaterial({ color: '#4d3320', roughness: 0.78 });
const matSoil = new THREE.MeshStandardMaterial({ color: '#5a4635', roughness: 0.96 });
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
  color: '#346d7b',
  roughness: 0.24,
  metalness: 0.12
});
const matGrass = new THREE.MeshStandardMaterial({ color: '#5d814b', roughness: 0.95 });
const matDirt = new THREE.MeshStandardMaterial({ color: '#c7b799', roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2 });
const matTrack = new THREE.MeshStandardMaterial({ color: '#b8a586', roughness: 0.96, polygonOffset: true, polygonOffsetFactor: -2 });
const matLane = new THREE.MeshStandardMaterial({ color: '#b5a68b', roughness: 0.94, polygonOffset: true, polygonOffsetFactor: -2 });
const matRoad = new THREE.MeshStandardMaterial({ color: '#686d71', roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -2 });
const matIron = new THREE.MeshStandardMaterial({ color: '#242a28', roughness: 0.48, metalness: 0.65 });
const matBed = new THREE.MeshStandardMaterial({ color: '#f6f2ea', roughness: 0.85 });
const matBlanket = new THREE.MeshStandardMaterial({ color: '#7a2f3a', roughness: 0.88 });
const matShower = new THREE.MeshStandardMaterial({ color: '#d8e7eb', roughness: 0.35 });
const matShrub = new THREE.MeshStandardMaterial({ color: '#3b6639', roughness: 0.9 });
const matFlower = new THREE.MeshStandardMaterial({ color: '#c96f82', roughness: 0.8 });
const matFlowerWhite = new THREE.MeshStandardMaterial({ color: '#eeeae0', roughness: 0.82 });
const matCedarDark = new THREE.MeshStandardMaterial({ color: '#1e4234', roughness: 0.88 });
const matCedarMid = new THREE.MeshStandardMaterial({ color: '#295642', roughness: 0.88 });

// Starfield (visible in night mode)
const starCount = 700;
const starPos = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  const r = 185 + Math.random() * 75;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(0.15 + Math.random() * 0.85);
  starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
  starPos[i * 3 + 1] = r * Math.cos(phi);
  starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
const starMat = new THREE.PointsMaterial({ color: '#fff8e1', size: 0.9, transparent: true, opacity: 0 });
scene.add(new THREE.Points(starGeo, starMat));

// =========================================================================
// GEOMETRY HELPERS
// =========================================================================

function createCardinalSprite(letter, isNorth = false) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.fillStyle = isNorth ? 'rgba(182, 62, 46, 0.9)' : 'rgba(24, 42, 34, 0.82)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#e3c486';
  ctx.stroke();
  ctx.fillStyle = '#fdfcf9';
  ctx.font = '700 58px Plus Jakarta Sans, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 64, 67);
  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(9.5, 9.5, 1);
  return sp;
}

function createDrapedRibbon(points, width, yOffset, material, subdivideLen = 3.0) {
  const dense = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, z0] = points[i];
    const [x1, z1] = points[i + 1];
    const dist = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.max(1, Math.ceil(dist / subdivideLen));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      dense.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]);
    }
  }
  dense.push(points[points.length - 1]);

  const positions = [];
  const indices = [];
  const hw = width / 2;

  for (let i = 0; i < dense.length; i++) {
    const [x, z] = dense[i];
    const prev = dense[Math.max(0, i - 1)];
    const next = dense[Math.min(dense.length - 1, i + 1)];
    let dx = next[0] - prev[0];
    let dz = next[1] - prev[1];
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;
    const nx = -dz;
    const nz = dx;

    const lx = x + nx * hw;
    const lz = z + nz * hw;
    const rx = x - nx * hw;
    const rz = z - nz * hw;

    const ly = getElevation(lx, lz) + yOffset;
    const ry = getElevation(rx, rz) + yOffset;
    positions.push(lx, ly, lz, rx, ry, rz);

    if (i < dense.length - 1) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}

// Terrain-following stone boundary wall ("mur en pierre") along exact cadastral waypoints
function createDrapedStoneWall(points, height = 2.15, thickness = 0.42) {
  const g = new THREE.Group();
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, z0] = points[i];
    const [x1, z1] = points[i + 1];
    const dist = Math.hypot(x1 - x0, z1 - z0);
    const segs = Math.max(1, Math.ceil(dist / 8));
    const angle = Math.atan2(x1 - x0, z1 - z0);
    for (let s = 0; s < segs; s++) {
      const t0 = s / segs;
      const t1 = (s + 1) / segs;
      const ax = x0 + (x1 - x0) * t0, az = z0 + (z1 - z0) * t0;
      const bx = x0 + (x1 - x0) * t1, bz = z0 + (z1 - z0) * t1;
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      const segLen = Math.hypot(bx - ax, bz - az) + 0.12;
      const baseY = Math.min(getElevation(ax, az), getElevation(bx, bz)) - 0.35;
      const topY = (getElevation(ax, az) + getElevation(bx, bz)) / 2 + height;
      const h = Math.max(1.2, topY - baseY);

      const wall = new THREE.Mesh(new THREE.BoxGeometry(thickness, h, segLen), matBoundaryWall);
      wall.position.set(mx, baseY + h / 2, mz);
      wall.rotation.y = angle;
      wall.castShadow = true;
      wall.receiveShadow = true;

      const cap = new THREE.Mesh(new THREE.BoxGeometry(thickness + 0.12, 0.14, segLen + 0.04), matStoneTrim);
      cap.position.set(mx, topY + 0.05, mz);
      cap.rotation.y = angle;
      g.add(wall, cap);
    }
  }
  return g;
}

// Terrain-following iron pool fence with optional gated openings on specified segments
// openings: [{ segIdx, tCenter, width, isDouble }]
function createDrapedFence(points, openings = []) {
  const g = new THREE.Group();
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, z0] = points[i];
    const [x1, z1] = points[i + 1];
    const dist = Math.hypot(x1 - x0, z1 - z0);
    const angle = Math.atan2(x1 - x0, z1 - z0);
    const segOpenings = openings
      .filter((o) => o.segIdx === i)
      .map((o) => ({
        ...o,
        tStart: Math.max(0, o.tCenter - o.width / (2 * dist)),
        tEnd: Math.min(1, o.tCenter + o.width / (2 * dist))
      }))
      .sort((a, b) => a.tStart - b.tStart);

    // Build solid fence sub-intervals between openings
    const solidRanges = [];
    let cur = 0;
    for (const op of segOpenings) {
      if (op.tStart > cur) solidRanges.push([cur, op.tStart]);
      cur = op.tEnd;
    }
    if (cur < 1) solidRanges.push([cur, 1]);

    for (const [rStart, rEnd] of solidRanges) {
      const subLen = (rEnd - rStart) * dist;
      const spans = Math.max(1, Math.ceil(subLen / 4.0));
      for (let s = 0; s < spans; s++) {
        const t0 = rStart + ((rEnd - rStart) * s) / spans;
        const t1 = rStart + ((rEnd - rStart) * (s + 1)) / spans;
        const ax = x0 + (x1 - x0) * t0, az = z0 + (z1 - z0) * t0;
        const bx = x0 + (x1 - x0) * t1, bz = z0 + (z1 - z0) * t1;
        const ay = getElevation(ax, az), by = getElevation(bx, bz);
        const spanLen = Math.hypot(bx - ax, bz - az);

        const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.25, 0.07), matIron);
        post.position.set(ax, ay + 0.62, az);
        g.add(post);

        for (const ry of [0.38, 1.15]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.055, spanLen), matIron);
          rail.position.set((ax + bx) / 2, (ay + by) / 2 + ry, (az + bz) / 2);
          rail.rotation.y = angle;
          g.add(rail);
        }
      }
      const ex = x0 + (x1 - x0) * rEnd, ez = z0 + (z1 - z0) * rEnd;
      const endPost = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.25, 0.07), matIron);
      endPost.position.set(ex, getElevation(ex, ez) + 0.62, ez);
      g.add(endPost);
    }

    // Add iron gate posts & gate leaves for each opening
    for (const op of segOpenings) {
      const mx = x0 + (x1 - x0) * op.tCenter;
      const mz = z0 + (z1 - z0) * op.tCenter;
      const my = getElevation(mx, mz);
      const gateGrp = new THREE.Group();
      gateGrp.position.set(mx, my, mz);
      gateGrp.rotation.y = angle;

      for (const side of [-1, 1]) {
        const gPost = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.48, 0.11), matIron);
        gPost.position.set(0, 0.74, side * (op.width / 2));
        gateGrp.add(gPost);
      }

      if (op.isDouble) {
        // Double iron gate (2 m wide, 2 leaves)
        for (const side of [-1, 1]) {
          const leafW = op.width / 2 - 0.06;
          const leaf = new THREE.Group();
          leaf.position.set(0, 0, side * (op.width / 2));
          leaf.rotation.y = side * 0.25; // slightly ajar so clearly recognizable
          const topB = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, leafW), matIron);
          topB.position.set(0, 1.28, -side * (leafW / 2));
          const botB = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, leafW), matIron);
          botB.position.set(0, 0.28, -side * (leafW / 2));
          leaf.add(topB, botB);
          for (let b = 0; b < 4; b++) {
            const bar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.1, 0.035), matIron);
            bar.position.set(0, 0.78, -side * (0.14 + b * (leafW / 4.2)));
            leaf.add(bar);
          }
          gateGrp.add(leaf);
        }
      } else {
        // Single iron pedestrian door in south corner
        const leafW = op.width - 0.08;
        const leaf = new THREE.Group();
        leaf.position.set(0, 0, -op.width / 2);
        leaf.rotation.y = -0.35;
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.25, leafW), matIron);
        frame.position.set(0, 0.72, leafW / 2);
        leaf.add(frame);
        gateGrp.add(leaf);
      }
      g.add(gateGrp);
    }
  }
  return g;
}

// Traditional round stone well ("puits")
function createStoneWell() {
  const g = new THREE.Group();
  const curb = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.95, 16), matStoneRuin);
  curb.position.y = 0.45;
  curb.castShadow = true;
  curb.receiveShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.12, 8, 18), matStoneTrim);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.94;
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.76, 16), matStream);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.76;
  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.045, 8, 16, Math.PI), matIron);
  arch.position.y = 0.95;
  const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12), matIron);
  pulley.rotation.x = Math.PI / 2;
  pulley.position.y = 1.76;
  g.add(curb, rim, water, arch, pulley);
  return g;
}

// Corrugated sheet-metal shed ("cabane en tôle")
function createMetalShed(w, d, h = 2.45) {
  const g = new THREE.Group();
  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matSheetMetal);
  walls.position.y = h / 2;
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  const ribCount = Math.max(3, Math.floor(w / 0.65));
  for (let i = 0; i <= ribCount; i++) {
    const rx = -w / 2 + (i * w) / ribCount;
    for (const sz of [-1, 1]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, 0.04), matSheetRoof);
      rib.position.set(rx, h / 2, sz * (d / 2 + 0.01));
      g.add(rib);
    }
  }

  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.10, d + 0.45), matSheetRoof);
  roof.position.set(0, h + 0.12, 0);
  roof.rotation.x = 0.12;
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.9, 0.06), matIron);
  door.position.set(0, 0.95, d / 2 + 0.02);
  g.add(door);

  return g;
}

// Monumental Cedar of Lebanon ("Grand Cèdre du Liban") with broad horizontal tiered boughs
function createCedarOfLebanon(x, z) {
  const g = new THREE.Group();
  const baseY = getElevation(x, z) - 0.25;
  g.position.set(x, baseY, z);

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d3a2c', roughness: 0.95 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.95, 9.5, 10), trunkMat);
  trunk.position.y = 4.75;
  trunk.castShadow = true;
  g.add(trunk);

  // Heavy spreading limbs supporting flat tabular foliage tiers
  const tiers = [
    [6.8, 6.2, 1.45, 0, 0, matCedarDark],
    [9.4, 5.4, 1.35, 1.2, -0.8, matCedarMid],
    [9.8, 4.9, 1.25, -1.6, 1.1, matCedarDark],
    [12.2, 4.6, 1.2, 0.4, 0.5, matCedarMid],
    [14.5, 3.8, 1.05, -0.6, -0.4, matCedarDark],
    [16.4, 2.7, 0.95, 0.2, 0.1, matCedarMid]
  ];
  for (const [ty, rad, thick, ox, oz, mat] of tiers) {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.88, rad, thick, 11), mat);
    pad.position.set(ox, ty, oz);
    pad.castShadow = true;
    pad.receiveShadow = true;
    g.add(pad);
  }
  return g;
}

// Planted flowerbed ("parterre", ~1.1 m wide) with stone curb & shrubs/flowers
function createFlowerbed(lenX, lenZ, seedStart = 1) {
  const g = new THREE.Group();
  const curb = new THREE.Mesh(new THREE.BoxGeometry(lenX, 0.20, lenZ), matStoneTrim);
  curb.position.y = 0.10;
  curb.receiveShadow = true;
  const soil = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.2, lenX - 0.16), 0.22, Math.max(0.2, lenZ - 0.16)), matSoil);
  soil.position.y = 0.11;
  g.add(curb, soil);

  const alongX = lenX >= lenZ;
  const span = alongX ? lenX : lenZ;
  const count = Math.max(2, Math.floor(span / 1.15));
  for (let i = 0; i < count; i++) {
    const t = -span / 2 + 0.55 + (i * (span - 1.1)) / Math.max(1, count - 1);
    const s = 0.34 + ((i + seedStart) % 3) * 0.11;
    const mat = (i + seedStart) % 4 === 0 ? matFlower : (i + seedStart) % 5 === 0 ? matFlowerWhite : matShrub;
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 1), mat);
    bush.scale.set(1.1, 0.78, 1.1);
    bush.position.set(alongX ? t : 0, 0.22 + s * 0.52, alongX ? 0 : t);
    bush.castShadow = true;
    g.add(bush);
  }
  return g;
}

function pointInRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1];
    const xj = ring[j][0], zj = ring[j][1];
    if (((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / (zj - zi) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

function distToPolyline(x, z, pts) {
  let minD = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const abx = bx - ax, abz = bz - az;
    const len2 = abx * abx + abz * abz || 1;
    const t = THREE.MathUtils.clamp(((x - ax) * abx + (z - az) * abz) / len2, 0, 1);
    const d = Math.hypot(x - (ax + abx * t), z - (az + abz * t));
    if (d < minD) minD = d;
  }
  return minD;
}

function createExtrudedPolygon(ring, height, baseY, material) {
  const shape = new THREE.Shape();
  ring.forEach(([x, z], idx) => {
    if (idx === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.y = baseY;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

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

  const ridgeBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, ridgeLen + 0.14, 8),
    matZinc
  );
  if (ridgeAlongX) ridgeBar.rotation.z = Math.PI / 2;
  else ridgeBar.rotation.x = Math.PI / 2;
  ridgeBar.position.set(0, height + 0.02, 0);
  group.add(ridgeBar);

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

// Glass French door ("porte vitrée") with white mullions & stone threshold
function createGlassDoor(w = 1.35, h = 2.35) {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), matGlass);
  glass.position.y = h / 2;
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.08, h + 0.06, 0.12), matShutter);
  frameL.position.set(-w / 2, h / 2, 0.01);
  const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.08, h + 0.06, 0.12), matShutter);
  frameR.position.set(w / 2, h / 2, 0.01);
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.09, 0.14), matStoneTrim);
  frameTop.position.set(0, h + 0.04, 0.02);
  const centerV = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, 0.11), matShutter);
  centerV.position.set(0, h / 2, 0.01);
  const step = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.14, 0.45), matStoneTrim);
  step.position.set(0, 0.07, 0.18);
  g.add(glass, frameL, frameR, frameTop, centerV, step);
  for (const hy of [0.55, 1.15, 1.75]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, 0.11), matShutter);
    bar.position.set(0, hy, 0.01);
    g.add(bar);
  }
  return g;
}

// =========================================================================
// MODE 1 : LE DOMAINE SUR RELIEF & GÉOGRAPHIE RÉELS IGN (BD TOPO + RGE ALTI)
// =========================================================================
const estateGroup = new THREE.Group();
scene.add(estateGroup);

// 1. REAL IGN LiDAR HD BARE-EARTH TERRAIN MESH (310 x 232 m, 124 x 94 subdivisions!)
const TERRAIN_W = LM.xMax - LM.xMin - 4;
const TERRAIN_D = LM.zMax - LM.zMin - 4;
const TERRAIN_CX = (LM.xMin + LM.xMax) / 2;
const TERRAIN_CZ = (LM.zMin + LM.zMax) / 2;
const terrainGeo = new THREE.PlaneGeometry(TERRAIN_W, TERRAIN_D, 124, 94);
terrainGeo.rotateX(-Math.PI / 2);

const posAttr = terrainGeo.attributes.position;
const colors = new Float32Array(posAttr.count * 3);
const colUpper = new THREE.Color('#66894f');
const colMid = new THREE.Color('#527444');
const colValley = new THREE.Color('#3b5d38');
const colTmp = new THREE.Color();

for (let i = 0; i < posAttr.count; i++) {
  const vx = posAttr.getX(i) + TERRAIN_CX;
  const vz = posAttr.getZ(i) + TERRAIN_CZ;
  posAttr.setX(i, vx);
  posAttr.setZ(i, vz);
  const vy = getElevation(vx, vz);
  posAttr.setY(i, vy);

  const t = THREE.MathUtils.clamp((vy + 11.5) / 14.0, 0, 1);
  if (t < 0.5) colTmp.lerpColors(colValley, colMid, t * 2);
  else colTmp.lerpColors(colMid, colUpper, (t - 0.5) * 2);
  colors[i * 3] = colTmp.r;
  colors[i * 3 + 1] = colTmp.g;
  colors[i * 3 + 2] = colTmp.b;
}
terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
terrainGeo.computeVertexNormals();

const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 });
const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
terrainMesh.receiveShadow = true;
estateGroup.add(terrainMesh);

// 1b. 3D CARDINAL MARKERS (N / S / E / O) AROUND THE TERRAIN PERIMETER
const cardinals = [
  ['N', 20, -108, true],
  ['S', 20, 102, false],
  ['E', 172, -5, false],
  [westLabel, -108, -5, false]
];
for (const [ltr, cx, cz, isNorth] of cardinals) {
  const sp = createCardinalSprite(ltr, isNorth);
  sp.position.set(cx, getElevation(cx, cz) + 8.5, cz);
  estateGroup.add(sp);
}

// 2. CLEAN OUTER ESTATE BOUNDARY ONLY (NO internal cadastral clutter!)
if (GEO_DATA.outerBoundarySegs) {
  const boundaryMat = new THREE.LineBasicMaterial({ color: '#d8b473', transparent: true, opacity: 0.25 });
  const segPositions = [];
  for (const [[x0, z0], [x1, z1]] of GEO_DATA.outerBoundarySegs) {
    const dist = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.max(1, Math.ceil(dist / 6));
    for (let s = 0; s < steps; s++) {
      const t0 = s / steps;
      const t1 = (s + 1) / steps;
      const ax = x0 + (x1 - x0) * t0, az = z0 + (z1 - z0) * t0;
      const bx = x0 + (x1 - x0) * t1, bz = z0 + (z1 - z0) * t1;
      segPositions.push(ax, getElevation(ax, az) + 0.14, az, bx, getElevation(bx, bz) + 0.14, bz);
    }
  }
  const bGeo = new THREE.BufferGeometry();
  bGeo.setAttribute('position', new THREE.Float32BufferAttribute(segPositions, 3));
  estateGroup.add(new THREE.LineSegments(bGeo, boundaryMat));
}

// 3. REAL IGN PUBLIC ROADS
for (const road of GEO_DATA.roads) {
  const isTrack = road.name === 'Chemin';
  estateGroup.add(createDrapedRibbon(road.pts, isTrack ? 3.2 : 6.2, 0.10, isTrack ? matLane : matRoad, 3.5));
}

// 4. REAL IGN STREAMS (straight ditch running cleanly ~7-8 m SW of Chemin de Fontguitard without touching it, joining exact IGN lower stream & Le Sor)
const upperDitchPts = [
  [-105.0, -39.5],
  [-95.0, -35.5],
  [-77.0, -23.5],
  [-61.0, -4.5],
  [-48.0, 8.0],
  [-36.5, 19.5],
  [-28.0, 26.5]
];
for (const stream of GEO_DATA.streams) {
  const isSor = stream.name.toLowerCase().includes('sor');
  if (isSor) {
    estateGroup.add(createDrapedRibbon(stream.pts, 5.2, 0.08, matStream, 3.0));
  } else {
    const lowerPts = stream.pts.filter(([, z]) => z >= 28);
    const pts = stream.pts.length > 4 ? [...upperDitchPts, ...lowerPts] : stream.pts;
    estateGroup.add(createDrapedRibbon(pts, 2.0, 0.08, matStream, 3.0));
  }
}

// 5. CHEMIN DE FONTGUITARD (EXACT 2014 GOOGLE EARTH STRAIGHT WAYPOINTS TO PORTAIL!)
const cheminPts = [
  [-91.57, -42.43],
  [-72.53, -30.08],
  [-55.08, -9.73],
  [-42.06, 2.64],
  [-31.31, 13.44],
  GATES_POS
];
estateGroup.add(createDrapedRibbon(cheminPts, 3.8, 0.12, matLane, 2.5));

// Neighbor easement driveway ("servitude de passage") branching W/SW off Chemin de Fontguitard at exact GPS 43°34'42.98"N 2°06'50.04"E ([-55.08, -9.73]) toward neighbor 0523!
const servitudePts = [
  [-55.08, -9.73],
  [-65.5, -5.2],
  [-76.5, 4.5]
];
estateGroup.add(createDrapedRibbon(servitudePts, 3.0, 0.13, matLane, 2.0));

// Agricultural track joining the northern edge of the château park (43°34'46.07"N 2°06'54.21"E)
const agriTrackPts = [
  [34.91, -104.7],
  [38.36, -105.1],
  [44.5, -96.5],
  [50.5, -87.0]
];
estateGroup.add(createDrapedRibbon(agriTrackPts, 3.0, 0.11, matTrack, 2.5));

// 6. CHÂTEAU PORTAIL (2014 GPS: [-26.16, 18.69]) + FIXED IRON FENCE EXTENDING TO [-16.53, 12.21]
const gatesGroup = new THREE.Group();
const gatesY = getElevation(GATES_POS[0], GATES_POS[1]);
gatesGroup.position.set(GATES_POS[0], gatesY, GATES_POS[1]);
const driveAngleSE = Math.atan2(-23.02 - GATES_POS[0], 21.47 - GATES_POS[1]);
gatesGroup.rotation.y = driveAngleSE;

for (const px of [-2.45, 2.45]) {
  const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.72, 2.65, 0.72), matStoneTrim);
  pillar.position.set(px, 1.32, 0);
  pillar.castShadow = true;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), matStoneTrim);
  cap.position.set(px, 2.82, 0);
  gatesGroup.add(pillar, cap);
}
for (const side of [-1, 1]) {
  const leaf = new THREE.Group();
  leaf.position.set(side * 2.08, 0, 0);
  leaf.rotation.y = side * 1.15;
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.07, 0.06), matIron);
  topBar.position.set(-side * 0.95, 2.15, 0);
  const botBar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.07, 0.06), matIron);
  botBar.position.set(-side * 0.95, 0.38, 0);
  leaf.add(topBar, botBar);
  for (let b = 0; b < 6; b++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.9, 0.05), matIron);
    bar.position.set(-side * (0.2 + b * 0.32), 1.28, 0);
    leaf.add(bar);
  }
  gatesGroup.add(leaf);
}
estateGroup.add(gatesGroup);

// Fixed wrought-iron railings on BOTH sides of the portail (NE toward SW annex + SW toward stream!)
const fixedFenceNEPts = [
  [-24.2, 17.5],
  FIXED_FENCE_PT,
  [-12.2, 9.8]
];
const fixedFenceSWPts = [
  [-28.1, 19.9],
  [-32.8, 22.8]
];
estateGroup.add(createDrapedFence(fixedFenceNEPts));
estateGroup.add(createDrapedFence(fixedFenceSWPts));

// Rectangular laurel hedge ("haie de laurier") CLOSED ON ALL 4 SIDES,
// with its SE edge strictly parallel & just behind (outside / NW of) the fixed iron railing!
function createDrapedHedge(points, height = 2.2, thickness = 1.15) {
  const g = new THREE.Group();
  const hedgeMat = new THREE.MeshStandardMaterial({ color: '#245232', roughness: 0.78 });
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, z0] = points[i];
    const [x1, z1] = points[i + 1];
    const dist = Math.hypot(x1 - x0, z1 - z0);
    const segs = Math.max(2, Math.ceil(dist / 2.2));
    const angle = Math.atan2(x1 - x0, z1 - z0);
    for (let s = 0; s < segs; s++) {
      const t = (s + 0.5) / segs;
      const mx = x0 + (x1 - x0) * t;
      const mz = z0 + (z1 - z0) * t;
      const my = getElevation(mx, mz);
      const block = new THREE.Mesh(new THREE.BoxGeometry(thickness, height, dist / segs + 0.25), hedgeMat);
      block.position.set(mx, my + height / 2 - 0.1, mz);
      block.rotation.y = angle;
      block.castShadow = true;
      block.receiveShadow = true;
      g.add(block);
    }
  }
  return g;
}
estateGroup.add(createDrapedHedge([
  [-29.74, 13.13],
  [-22.35, 2.95],
  [-15.9, 10.2],
  [-23.6, 15.6],
  [-29.74, 13.13]
], 2.2, 1.15));

// Two rear hedges behind the gîtes (NE side) separating the gardens of the two gîtes!
estateGroup.add(createDrapedHedge([[-10.03, -20.21], [-6.67, -24.22]], 1.75, 0.85));
estateGroup.add(createDrapedHedge([[-5.33, -17.43], [-1.74, -22.67]], 1.75, 0.85));

// Hedge on the NE side of the roundabout (43°34'42.62"N 2°06'52.96"E -> 43°34'42.51"N 2°06'53.45"E)
estateGroup.add(createDrapedHedge([[10.35, 1.4], [21.33, 4.8]], 1.85, 1.0));

// Small garden path bordered by a hedge (43°34'42.59"N 2°06'53.52"E -> 43°34'42.98"N 2°06'54.01"E)
const smallGardenPathPts = [
  [22.9, 2.33],
  [33.88, -9.71]
];
estateGroup.add(createDrapedRibbon(smallGardenPathPts, 1.8, 0.12, matDirt, 2.0));
estateGroup.add(createDrapedHedge([[24.1, 3.4], [35.1, -8.6]], 1.7, 0.85));

// 7. PRIVATE DRIVEWAY (EXACT 2014 GOOGLE EARTH CURVE TO ROUNDABOUT) + BIFURCATION STOPPING AT CABANON #2
const privateDrivePts = [
  GATES_POS,
  [-23.02, 21.47],
  [-18.09, 23.94],
  [-13.61, 24.86],
  [-8.24, 23.63],
  [-4.21, 20.54],
  [3.63, 11.9],
  ROUNDABOUT_POS
];
estateGroup.add(createDrapedRibbon(privateDrivePts, 3.8, 0.12, matDirt, 2.0));

// Bifurcation track stopping cleanly at Cabanon #2 (exact GPS waypoints -> [29.84, 37.52])
const streamTrackPts = [
  [-18.09, 23.94],
  BIFURC_POS,
  [13.04, 44.31],
  [22.0, 42.77],
  [29.17, 39.37],
  [29.84, 37.52]
];
estateGroup.add(createDrapedRibbon(streamTrackPts, 2.8, 0.11, matTrack, 2.5));

// Dirt roundabout directly in front of the SE entrance door, WITH PLANTS INSIDE
const rbY = getElevation(ROUNDABOUT_POS[0], ROUNDABOUT_POS[1]);
const roundaboutOuter = new THREE.Mesh(new THREE.CylinderGeometry(6.1, 6.4, 0.35, 40), matDirt);
roundaboutOuter.position.set(ROUNDABOUT_POS[0], rbY + 0.04, ROUNDABOUT_POS[1]);
roundaboutOuter.receiveShadow = true;
const roundaboutIsland = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.45, 0.42, 32), matGrass);
roundaboutIsland.position.set(ROUNDABOUT_POS[0], rbY + 0.14, ROUNDABOUT_POS[1]);
roundaboutIsland.receiveShadow = true;
estateGroup.add(roundaboutOuter, roundaboutIsland);

const islandPlants = [
  [0, 0, 0.92, false], [-1.05, 0.72, 0.62, true], [1.0, 0.78, 0.70, false],
  [0.88, -0.88, 0.60, true], [-0.92, -0.82, 0.68, false], [0.1, 1.3, 0.50, true]
];
for (const [px, pz, s, isFlower] of islandPlants) {
  const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 1), isFlower ? matFlower : matShrub);
  bush.scale.set(1.1, 0.85, 1.1);
  bush.position.set(ROUNDABOUT_POS[0] + px, rbY + 0.30 + s * 0.5, ROUNDABOUT_POS[1] + pz);
  bush.castShadow = true;
  estateGroup.add(bush);
}

// 8. COLLAPSED LAVOIR & STONE WELL (PUITS) ON THE OPPOSITE (NE) SIDE OF CHEMIN DE FONTGUITARD
const lavoirGroup = new THREE.Group();
const lavY = getElevation(LAVOIR_POS[0], LAVOIR_POS[1]);
lavoirGroup.position.set(LAVOIR_POS[0], lavY, LAVOIR_POS[1]);
lavoirGroup.rotation.y = 0.55;

const lavBackWall = new THREE.Mesh(new THREE.BoxGeometry(3.9, 1.15, 0.38), matStoneRuin);
lavBackWall.position.set(0, 0.55, -1.35);
const lavSideL = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.88, 2.7), matStoneRuin);
lavSideL.position.set(-1.8, 0.42, 0);
const lavSideR = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.58, 2.1), matStoneRuin);
lavSideR.position.set(1.8, 0.28, -0.2);
const lavFrontLow = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.40, 0.32), matStoneRuin);
lavFrontLow.position.set(0, 0.20, 1.25);
const lavWater = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.1), matStream);
lavWater.rotation.x = -Math.PI / 2;
lavWater.position.y = 0.24;
const collapsedBeam1 = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.14, 0.16), matWood);
collapsedBeam1.position.set(-0.3, 0.72, -0.2);
collapsedBeam1.rotation.set(0.35, 0.22, -0.28);
const collapsedBeam2 = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.14, 0.15), matWood);
collapsedBeam2.position.set(0.5, 0.52, 0.3);
collapsedBeam2.rotation.set(-0.25, -0.35, 0.32);
const fallenRoof = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 1.95), matTile);
fallenRoof.position.set(-0.5, 0.68, -0.3);
fallenRoof.rotation.set(0.42, 0.12, -0.25);
fallenRoof.castShadow = true;
for (const [bx, bz, bs] of [[-1.7, 0.85, 0.78], [1.6, -1.0, 0.85], [0.95, 0.95, 0.68]]) {
  const b = new THREE.Mesh(new THREE.DodecahedronGeometry(bs, 0), matShrub);
  b.position.set(bx, bs * 0.55, bz);
  lavoirGroup.add(b);
}
lavoirGroup.add(lavBackWall, lavSideL, lavSideR, lavFrontLow, lavWater, collapsedBeam1, collapsedBeam2, fallenRoof);
estateGroup.add(lavoirGroup);

// Stone Well (puits) on the SAME (NE) side, slightly closer to the gates!
const wellChemin = createStoneWell();
wellChemin.position.set(WELL_POS[0], getElevation(WELL_POS[0], WELL_POS[1]), WELL_POS[1]);
estateGroup.add(wellChemin);

// =========================================================================
// 8b. TWO CORRUGATED-METAL SHEDS ("CABANES EN TÔLE")
// =========================================================================
// Shed #1: In front of the fixed fence/gates at exact GPS 43°34'42.18"N 2°06'51.83"E ([-14.96, 14.99])
const shedGates = createMetalShed(4.2, 3.2, 2.4);
shedGates.position.set(SHED_GATES_POS[0], getElevation(SHED_GATES_POS[0], SHED_GATES_POS[1]) - 0.15, SHED_GATES_POS[1]);
shedGates.rotation.y = AXIS_ANGLE;
estateGroup.add(shedGates);

// Shed #2: Exact GPS center [28.5, 32.27], door at [27.16, 34.13] facing track end, back at [30.29, 30.42] (4.85 m long)
const shedRiver = createMetalShed(3.4, 4.85, 2.45);
shedRiver.position.set(SHED_RIVER_POS[0], getElevation(SHED_RIVER_POS[0], SHED_RIVER_POS[1]) - 0.2, SHED_RIVER_POS[1]);
shedRiver.rotation.y = Math.atan2(27.16 - 28.5, 34.13 - 32.27);
estateGroup.add(shedRiver);

// =========================================================================
// 8c. GARAGE, GROUND-FLOOR GÎTE DOOR (INTERIOR STAIRS) & WEATHERED FOUNTAIN
// =========================================================================
// Garage double door flush on SW facade of gîtes (0183) — concrete reinforcement columns are inside!
const garageGroup = new THREE.Group();
garageGroup.position.set(GARAGE_POS[0], getElevation(GARAGE_POS[0], GARAGE_POS[1]), GARAGE_POS[1]);
garageGroup.rotation.y = AXIS_ANGLE;
const garFrame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.75, 4.2), matStoneTrim);
garFrame.position.set(-0.22, 1.38, 0);
const garDoor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.5, 3.6), matWood);
garDoor.position.set(-0.36, 1.25, 0);
garageGroup.add(garFrame, garDoor);
estateGroup.add(garageGroup);

// Ground-floor entrance door for the gîte above the garage (staircase is directly inside!)
const giteEntryGroup = new THREE.Group();
giteEntryGroup.position.set(GITE_ENTRY_POS[0], getElevation(GITE_ENTRY_POS[0], GITE_ENTRY_POS[1]), GITE_ENTRY_POS[1]);
giteEntryGroup.rotation.y = AXIS_ANGLE;
const giteFrame = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.25, 1.25), matStoneTrim);
giteFrame.position.set(-0.18, 1.12, 0);
const giteDoor = new THREE.Mesh(new THREE.BoxGeometry(0.20, 2.08, 1.02), matWood);
giteDoor.position.set(-0.26, 1.04, 0);
const giteStep = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 1.35), matStoneTrim);
giteStep.position.set(-0.42, 0.08, 0);
giteEntryGroup.add(giteFrame, giteDoor, giteStep);
estateGroup.add(giteEntryGroup);

// Weathered dilapidated circular stone fountain/basin ("fontaine/bassin circulaire délabré") at GPS [21.11, -9.71]
const fountainGroup = new THREE.Group();
fountainGroup.position.set(FOUNTAIN_POS[0], getElevation(FOUNTAIN_POS[0], FOUNTAIN_POS[1]), FOUNTAIN_POS[1]);
const fBase = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.25, 0.28, 24), matStoneRuin);
fBase.position.y = 0.14;
fBase.receiveShadow = true;
// Weathered broken circular stone rim (open arc showing dilapidated state)
const fRimMain = new THREE.Mesh(new THREE.TorusGeometry(2.02, 0.22, 8, 24, Math.PI * 1.62), matStoneRuin);
fRimMain.rotation.x = Math.PI / 2;
fRimMain.position.y = 0.56;
const fRimFallen = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.32, 0.42), matStoneRuin);
fRimFallen.position.set(1.95, 0.18, 0.85);
fRimFallen.rotation.set(0.18, 0.65, 0.24);
const fWater = new THREE.Mesh(new THREE.CircleGeometry(1.86, 22), new THREE.MeshStandardMaterial({ color: '#455c4b', roughness: 0.45 }));
fWater.rotation.x = -Math.PI / 2;
fWater.position.y = 0.34;
const fPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 0.95, 12), matStoneRuin);
fPedestal.position.y = 0.62;
fPedestal.castShadow = true;
const fBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.35, 0.22, 14), matStoneRuin);
fBowl.position.set(0.04, 1.12, -0.03);
fBowl.rotation.z = 0.08;
// Mossy shrubs growing around the dilapidated basin
for (const [fx, fz, fs] of [[1.7, 1.2, 0.55], [-1.85, -0.95, 0.62], [0.4, -2.1, 0.48]]) {
  const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(fs, 0), matShrub);
  bush.position.set(fx, fs * 0.55, fz);
  fountainGroup.add(bush);
}
fountainGroup.add(fBase, fRimMain, fRimFallen, fWater, fPedestal, fBowl);
estateGroup.add(fountainGroup);

// =========================================================================
// 9. ATTACHED ORANGE-ROOFED ANNEXES / GÎTES (PARCEL 0183 — EXACT IGN FOOTPRINT)
// =========================================================================
const annexY = getElevation(-16, -12) - 0.6;
const annexH = 5.6;
const annexBody = createExtrudedPolygon(GEO_DATA.annexRing, annexH, annexY, matStone);
estateGroup.add(annexBody);

const annexRoofGroup = new THREE.Group();
annexRoofGroup.position.set(-16.9, annexY + annexH, -13.1);
annexRoofGroup.rotation.y = AXIS_ANGLE;
const annexRoofSW = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.26, 25.0), matTile);
annexRoofSW.position.set(-3.55, 1.55, 0);
annexRoofSW.rotation.z = 0.42;
annexRoofSW.castShadow = true;
annexRoofSW.receiveShadow = true;
const annexRoofNE = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.26, 25.0), matTile);
annexRoofNE.position.set(3.55, 1.55, 0);
annexRoofNE.rotation.z = -0.42;
annexRoofNE.castShadow = true;
annexRoofNE.receiveShadow = true;
const annexRidge = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 25.1, 8), matTile);
annexRidge.rotation.x = Math.PI / 2;
annexRidge.position.set(0, 3.12, 0);
const gableGeo = new THREE.BufferGeometry();
gableGeo.setAttribute('position', new THREE.Float32BufferAttribute([
  -7.2, 0, -12.3,  7.2, 0, -12.3,  0, 3.05, -12.3,
  7.2, 0, -12.3,  -7.2, 0, -12.3,  0, 3.05, -12.3
], 3));
gableGeo.computeVertexNormals();
const gableNW = new THREE.Mesh(gableGeo, matStone);
// TWO exact damaged roof zones on the gîtes roof (0183):
// 1) GPS 43°34'42.98"N 2°06'52.24"E ([-5.77, -9.71] -> NE-SE slope, local lx=+3.85, lz=+10.2)
// 2) GPS 43°34'43.14"N 2°06'51.22"E ([-28.62, -14.65] -> SW-NW slope, local lx=-4.8, lz=-9.8)
function createRoofDamagePatch(lx, lz, isNeSlope) {
  const grp = new THREE.Group();
  const slopeAngle = isNeSlope ? -0.42 : 0.42;
  const distFromRidge = Math.abs(lx);
  const yOnSlope = 3.05 - distFromRidge * Math.tan(0.42);
  grp.position.set(lx, yOnSlope, lz);
  grp.rotation.z = slopeAngle;
  const hole = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.30, 4.2),
    new THREE.MeshStandardMaterial({ color: '#3b332d', roughness: 0.96 })
  );
  hole.position.y = 0.06;
  grp.add(hole);
  for (let r = -2; r <= 2; r++) {
    const rafter = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.08, 0.13), matWood);
    rafter.position.set(0, 0.22, r * 0.85);
    grp.add(rafter);
  }
  return grp;
}
const roofDmg1 = createRoofDamagePatch(3.85, 9.6, true);
const roofDmg2 = createRoofDamagePatch(-4.4, -9.8, false);
annexRoofGroup.add(annexRoofSW, annexRoofNE, annexRidge, gableNW, roofDmg1, roofDmg2);
estateGroup.add(annexRoofGroup);

// =========================================================================
// 10. MAIN CHÂTEAU (0182 — SYMMETRICAL 5-BAY FRONT FACADE + LOWER NE ROUND TURRET)
// =========================================================================
const chateau = new THREE.Group();
chateau.position.set(CHATEAU_X, CHATEAU_Y - 0.15, CHATEAU_Z);
chateau.rotation.y = AXIS_ANGLE;
estateGroup.add(chateau);

const centralW = 14.28;
const centralD = 12.6;
const centralH = 6.5;

const chateauPlinth = new THREE.Mesh(new THREE.BoxGeometry(25.2, 1.4, centralD + 2.0), matStoneRuin);
chateauPlinth.position.set(0, -0.6, 0.4);
chateauPlinth.receiveShadow = true;
chateau.add(chateauPlinth);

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

const centralRoof = createHippedRoof(centralW + 0.4, centralD + 0.4, 5.4, 8.6, true, true);
centralRoof.position.set(0, centralH + 0.22, 0);
chateau.add(centralRoof);

// 5 symmetrical arched stone dormers ("chiens-assis") aligned with the 5 front bays
for (let i = -2; i <= 2; i++) {
  const dx = i * 2.6;
  const dormer = new THREE.Group();
  dormer.position.set(dx, centralH + 1.15, centralD / 2 - 0.55);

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

// SYMMETRICAL 5-BAY SE FRONT FACADE: 2 windows LEFT + centered entrance door + 2 windows RIGHT!
const bayXs = [-5.2, -2.6, 0, 2.6, 5.2];
bayXs.forEach((bx, idx) => {
  const w1Front = createFrenchWindow(1.02, 1.78, false);
  w1Front.position.set(bx, 4.85, centralD / 2 + 0.03);
  chateau.add(w1Front);

  if (idx === 2) {
    // Centered double wooden entrance door with stone lintel & balustrade perron
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.42, 2.45, 0.14), matWood);
    door.position.set(0, 1.38, centralD / 2 + 0.04);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.22, 0.36), matStoneTrim);
    lintel.position.set(0, 2.72, centralD / 2 + 0.16);
    const perron = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.45, 1.5), matStoneTrim);
    perron.position.set(0, 0.22, centralD / 2 + 0.78);
    // Symmetrical side stone balustrades framing the front entry steps
    for (const side of [-1, 1]) {
      const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 1.35), matStoneTrim);
      sideRail.position.set(side * 1.55, 0.92, centralD / 2 + 0.8);
      chateau.add(sideRail);
      for (let b = 0; b < 3; b++) {
        const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.55, 8), matStoneTrim);
        bal.position.set(side * 1.55, 0.62, centralD / 2 + 0.32 + b * 0.44);
        chateau.add(bal);
      }
    }
    chateau.add(door, lintel, perron);
  } else {
    const w0Front = createFrenchWindow(1.02, 1.82, false);
    w0Front.position.set(bx, 1.65, centralD / 2 + 0.03);
    chateau.add(w0Front);
  }
});

// Two 3-storey square towers (front face subtly proud ~0.70 m of central facade, matching facade-chateau.jpg)
function addThreeStoreyTower(x, w, d, leftSide = false) {
  const towerH = 9.75;
  const t = new THREE.Group();
  t.position.set(x, 0, centralD / 2 - d / 2 + 0.70);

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

    const ws = createFrenchWindow(1.10, 1.80, false);
    ws.position.set(sideSign * (w / 2 + 0.03), fy, 0);
    ws.rotation.y = sideSign * (Math.PI / 2);
    t.add(ws);
  });

  chateau.add(t);
}
addThreeStoreyTower(-9.62, 4.96, 6.2, true);
addThreeStoreyTower(9.65, 5.03, 6.2, false);

// MISSING SW-SIDE CHÂTEAU ANNEX AT EXACT GPS 43°34'42.45"N 2°06'52.10"E ([-8.91, 6.65])
// Directly behind the SW square tower, stone walls + pitched terracotta roof (visible on IGN orthophoto!)
const swAnnex = new THREE.Group();
swAnnex.position.set(-9.65, 0, -2.25);
const swAnnexBody = new THREE.Mesh(new THREE.BoxGeometry(5.1, 5.55, 8.2), matStone);
swAnnexBody.position.y = 2.775;
swAnnexBody.castShadow = true;
swAnnexBody.receiveShadow = true;
const swAnnexRoofL = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.22, 8.5), matTile);
swAnnexRoofL.position.set(-1.3, 6.18, 0);
swAnnexRoofL.rotation.z = 0.44;
swAnnexRoofL.castShadow = true;
const swAnnexRoofR = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.22, 8.5), matTile);
swAnnexRoofR.position.set(1.3, 6.18, 0);
swAnnexRoofR.rotation.z = -0.44;
swAnnexRoofR.castShadow = true;
const swAnnexWin1 = createFrenchWindow(1.0, 1.65, false);
swAnnexWin1.position.set(-2.58, 1.65, 0.5);
swAnnexWin1.rotation.y = -Math.PI / 2;
const swAnnexWin2 = createFrenchWindow(1.0, 1.65, false);
swAnnexWin2.position.set(-2.58, 4.35, 0.5);
swAnnexWin2.rotation.y = -Math.PI / 2;
swAnnex.add(swAnnexBody, swAnnexRoofL, swAnnexRoofR, swAnnexWin1, swAnnexWin2);

// 3 large hot-water heat pumps ("3 grosses pompes à chaleur") aligned along the NW wall of the small orange-roofed annex!
const hpPad = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 1.05), matStoneTrim);
hpPad.position.set(0, 0.09, -4.65);
swAnnex.add(hpPad);
const hpUnitMat = new THREE.MeshStandardMaterial({ color: '#eef0ee', roughness: 0.5, metalness: 0.18 });
const hpFanMat = new THREE.MeshStandardMaterial({ color: '#2b3033', roughness: 0.65 });
for (const ox of [-1.42, 0, 1.42]) {
  const unit = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.32, 0.68), hpUnitMat);
  unit.position.set(ox, 0.80, -4.65);
  unit.castShadow = true;
  const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 16), hpFanMat);
  fan.rotation.x = Math.PI / 2;
  fan.position.set(ox, 0.88, -5.01);
  swAnnex.add(unit, fan);
}
chateau.add(swAnnex);

// SYMMETRICAL PLANTED FLOWERBEDS ("PARTERRES", ~1.1 m WIDE) IN FRONT OF CHÂTEAU & ALONG TOWER SIDES
const bedFrontLeft = createFlowerbed(5.0, 1.15, 3);
bedFrontLeft.position.set(-4.4, 0, centralD / 2 + 0.62);
const bedFrontRight = createFlowerbed(5.0, 1.15, 1);
bedFrontRight.position.set(4.4, 0, centralD / 2 + 0.62);
chateau.add(bedFrontLeft, bedFrontRight);

const bedRightFront = createFlowerbed(5.4, 1.15, 5);
bedRightFront.position.set(9.65, 0, centralD / 2 + 1.30);
const bedRightSide = createFlowerbed(1.15, 6.8, 2);
bedRightSide.position.set(12.78, 0, centralD / 2 - 1.6);
chateau.add(bedRightFront, bedRightSide);

const bedLeftFront = createFlowerbed(5.4, 1.15, 4);
bedLeftFront.position.set(-9.62, 0, centralD / 2 + 1.30);
const bedLeftSide = createFlowerbed(1.15, 6.8, 6);
bedLeftSide.position.set(-12.72, 0, centralD / 2 - 1.6);
chateau.add(bedLeftFront, bedLeftSide);

// NE FLANK (RIGHT / KITCHEN SIDE, FACING POOL PARCEL 0180):
// 1) SMALL ROUND CORNER TURRET: LOWER ROOF (BELOW SQUARE TOWER EAVE) + GROUND-FLOOR DOOR!
const roundTurret = new THREE.Group();
roundTurret.position.set(centralW / 2 + 1.45, 0, 0.85);
const turretR = 1.65;
const turretH = 5.85; // Lower than square tower (9.75 m) so roof peak (8.65 m) sits cleanly below square tower roof!
const turretBody = new THREE.Mesh(new THREE.CylinderGeometry(turretR, turretR * 1.03, turretH, 24), matStone);
turretBody.position.y = turretH / 2;
turretBody.castShadow = true;
turretBody.receiveShadow = true;
const turretBelt = new THREE.Mesh(new THREE.CylinderGeometry(turretR + 0.08, turretR + 0.08, 0.16, 24), matStoneTrim);
turretBelt.position.y = 3.25;
const turretCornice = new THREE.Mesh(new THREE.CylinderGeometry(turretR + 0.22, turretR + 0.12, 0.24, 24), matStoneTrim);
turretCornice.position.y = turretH + 0.06;
const turretRoof = new THREE.Mesh(new THREE.ConeGeometry(turretR + 0.26, 2.75, 24), matSlate);
turretRoof.position.y = turretH + 0.18 + 1.375;
turretRoof.castShadow = true;
const turretFinial = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.55, 8), matZinc);
turretFinial.position.y = turretH + 3.15;

// Ground-floor wooden door on the round turret (instead of a window)
const tDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.25, 1.08), matStoneTrim);
tDoorFrame.position.set(turretR - 0.04, 1.12, 0);
const tDoorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.12, 0.90), matWood);
tDoorLeaf.position.set(turretR + 0.02, 1.06, 0);
const tDoorStep = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 1.2), matStoneTrim);
tDoorStep.position.set(turretR + 0.16, 0.07, 0);
// Upper-floor small turret window
const twFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.18, 0.70), matStoneTrim);
twFrame.position.set(turretR - 0.04, 4.45, 0);
const twGlass = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.08, 0.58), matGlass);
twGlass.position.set(turretR - 0.01, 4.45, 0);

roundTurret.add(turretBody, turretBelt, turretCornice, turretRoof, turretFinial, tDoorFrame, tDoorLeaf, tDoorStep, twFrame, twGlass);
chateau.add(roundTurret);

// 2) STRUCTURAL OVERHANG ("DÉBORDEMENT" — NO BALCONY!) WITH SHOWER & TOILET ABOVE + GLASS DOOR BELOW!
const neOverhang = new THREE.Group();
neOverhang.position.set(centralW / 2 + 1.55, 0, -2.9);
for (const pz of [-2.1, 2.1]) {
  const col = new THREE.Mesh(new THREE.BoxGeometry(0.36, 3.25, 0.36), matStoneTrim);
  col.position.set(1.35, 1.62, pz);
  col.castShadow = true;
  neOverhang.add(col);
}
const overhangSlab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.26, 4.9), matStoneTrim);
overhangSlab.position.set(0, 3.28, 0);
overhangSlab.castShadow = true;
const upperBathVolume = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.85, 4.7), matStone);
upperBathVolume.position.set(0, 4.82, 0);
upperBathVolume.castShadow = true;
upperBathVolume.receiveShadow = true;
const upperBathRoof = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.22, 5.0), matSlate);
upperBathRoof.position.set(0.08, 6.36, 0);
upperBathRoof.rotation.z = -0.18;
upperBathRoof.castShadow = true;
const bathWin = createFrenchWindow(0.85, 1.25, false);
bathWin.position.set(1.52, 4.9, 0);
bathWin.rotation.y = Math.PI / 2;
neOverhang.add(overhangSlab, upperBathVolume, upperBathRoof, bathWin);
chateau.add(neOverhang);

// Glass French door ("porte vitrée") underneath the shower/toilet overhang!
const overhangGlassDoor = createGlassDoor(1.45, 2.38);
overhangGlassDoor.position.set(centralW / 2 + 0.04, 0, -2.9);
overhangGlassDoor.rotation.y = Math.PI / 2;
chateau.add(overhangGlassDoor);

// =========================================================================
// 11. NEIGHBORING CONTEXT BUILDINGS (REAL IGN BD TOPO FOOTPRINTS — MUTED)
// =========================================================================
for (const nb of GEO_DATA.contextBuildings) {
  const cx = nb.ring.reduce((s, p) => s + p[0], 0) / nb.ring.length;
  const cz = nb.ring.reduce((s, p) => s + p[1], 0) / nb.ring.length;
  const baseY = getElevation(cx, cz) - 0.5;
  const walls = createExtrudedPolygon(nb.ring, nb.h, baseY, matContextWall);
  const roofCap = createExtrudedPolygon(nb.ring, 0.45, baseY + nb.h, matContextRoof);
  estateGroup.add(walls, roofCap);
}

// =========================================================================
// 12. SWIMMING POOL 12 x 6 m IN LONGER NE ENCLOSURE + EXACT NW CADASTRAL WALL + PUMP SHED & WELL
// =========================================================================
const poolGroup = new THREE.Group();
const poolY = getElevation(POOL_POS[0], POOL_POS[1]);
poolGroup.position.set(POOL_POS[0], poolY, POOL_POS[1]);
poolGroup.rotation.y = AXIS_ANGLE;
estateGroup.add(poolGroup);

const poolTerrace = new THREE.Mesh(new THREE.BoxGeometry(16.0, 1.2, 9.8), matStoneTrim);
poolTerrace.position.y = -0.45;
poolTerrace.receiveShadow = true;
poolGroup.add(poolTerrace);

const poolWater = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.16, 6.0), matPoolWater);
poolWater.position.y = 0.14;
poolGroup.add(poolWater);

const romanSteps = new THREE.Mesh(
  new THREE.CylinderGeometry(1.5, 1.5, 0.17, 20, 1, false, Math.PI, Math.PI),
  matPoolWater
);
romanSteps.position.set(-6.0, 0.14, 0);
poolGroup.add(romanSteps);

// Corrugated-metal pool pump shed ("cabanon en tôle avec la pompe") inside the enclosure
const pumpShed = createMetalShed(3.2, 2.5, 2.25);
pumpShed.position.set(11.5, 0.05, 6.8);
pumpShed.rotation.y = -Math.PI / 2;
poolGroup.add(pumpShed);

// Laurel bush/tree ("laurier") directly to the NW (-Z) of the pool pump shed
const laurelMat = new THREE.MeshStandardMaterial({ color: '#245232', roughness: 0.72 });
const laurelGroup = new THREE.Group();
laurelGroup.position.set(11.2, 0.05, 3.2);
for (const [lx, ly, lz, lr] of [[0, 1.3, 0, 1.35], [-0.7, 1.8, 0.4, 0.95], [0.65, 1.7, -0.35, 1.0], [0.1, 2.35, 0.1, 0.85]]) {
  const b = new THREE.Mesh(new THREE.DodecahedronGeometry(lr, 1), laurelMat);
  b.position.set(lx, ly, lz);
  b.castShadow = true;
  laurelGroup.add(b);
}
poolGroup.add(laurelGroup);

// Stone well ("puits") behind the pool pump shed on a CIRCULAR TERRACED PAD ("espace terrassé en forme de cercle")
const wellPad = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.8, 0.24, 28), matDirt);
wellPad.position.set(15.8, 0.06, 6.8);
wellPad.receiveShadow = true;
const wellPadRim = new THREE.Mesh(new THREE.TorusGeometry(2.68, 0.10, 8, 32), matStoneTrim);
wellPadRim.rotation.x = Math.PI / 2;
wellPadRim.position.set(15.8, 0.16, 6.8);
const poolWell = createStoneWell();
poolWell.position.set(15.8, 0.18, 6.8);
poolGroup.add(wellPad, wellPadRim, poolWell);

// EXACT NW CADASTRAL STONE WALL (coinciding with the white IGN outer cadastral boundary)
const nwCadastralWallPts = [
  [40.54, -96.6],
  [-12.07, -27.49],
  [-17.97, -32.79],
  [-22.32, -36.68],
  [-38.93, -22.34]
];
estateGroup.add(createDrapedStoneWall(nwCadastralWallPts, 2.15, 0.44));

// 3-sided iron pool fence connecting flush to the NW cadastral stone wall,
// with TWO SE entrances: a single iron door in the south corner + a 2 m double gate in front of the pump shed!
const poolFencePts = [
  [38.5, -93.9],   // seg 0: NE side
  [58.0, -79.0],   // seg 1: SE side (55.3 m long — contains both SE entrances!)
  [25.2, -34.5],   // seg 2: SW side
  [5.2, -50.2]     // Meets NW cadastral stone wall on SW side of pool
];
estateGroup.add(createDrapedFence(poolFencePts, [
  { segIdx: 1, tCenter: 0.65, width: 2.1, isDouble: true },   // Exact GPS grand portail piscine (43°34'44.31"N 2°06'54.12"E)
  { segIdx: 1, tCenter: 0.93, width: 1.15, isDouble: false }  // Single iron door in south corner (SE side)
]));

// =========================================================================
// 13. REAL IGN LiDAR HD VEGETATION (162 LASER-SCANNED TREES + EXACT CEDAR & 3 PRUNED LIMES)
// =========================================================================
// Great Cedar of Lebanon at exact user GPS pin (43.578938, 2.115650 — LiDAR measured 16.7 m!)
estateGroup.add(createCedarOfLebanon(CEDAR_POS[0], CEDAR_POS[1]));

// Monumental pale blue-green cedar visible on IGN 2016-2020 orthophoto along the SE river bank
const riverCedar = createCedarOfLebanon(129.0, 10.0);
riverCedar.scale.setScalar(1.12);
estateGroup.add(riverCedar);

const matTrunk = new THREE.MeshStandardMaterial({ color: '#563e2c', roughness: 0.9 });
const foliageColors = ['#305236', '#3d663f', '#27462e', '#4b7245'];
const foliageMats = foliageColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.88 }));

// Stylized tree scaled directly to its exact IGN LiDAR HD laser-measured height (m) & crown radius (m)!
function addLidarTree(x, z, heightM, crownR, colorIdx = 0) {
  const baseY = getElevation(x, z) - 0.25;
  const tree = new THREE.Group();
  tree.position.set(x, baseY, z);

  const trunkH = Math.max(2.0, heightM * 0.45);
  const trunkR = Math.max(0.16, crownR * 0.085);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(trunkR * 0.72, trunkR * 1.15, trunkH, 7), matTrunk);
  trunk.position.y = trunkH / 2;
  trunk.castShadow = true;

  const crownH = Math.max(2.4, heightM - trunkH * 0.72);
  const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(crownR, 1), foliageMats[colorIdx % foliageMats.length]);
  crown1.scale.set(1.0, (crownH * 0.55) / crownR, 1.0);
  crown1.position.set(0, trunkH + crownH * 0.34, 0);
  crown1.castShadow = true;

  const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(crownR * 0.68, 1), foliageMats[(colorIdx + 1) % foliageMats.length]);
  crown2.position.set(crownR * 0.32, trunkH + crownH * 0.58, crownR * 0.18);
  crown2.castShadow = true;

  tree.add(trunk, crown1, crown2);
  estateGroup.add(tree);
}

// 3 tall pruned lime trees ("trois grands tilleuls élagués") in front of the château
function addPrunedLime(x, z, colorIdx = 0) {
  const baseY = getElevation(x, z) - 0.15;
  const tree = new THREE.Group();
  tree.position.set(x, baseY, z);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 5.6, 8), matTrunk);
  trunk.position.y = 2.8;
  trunk.castShadow = true;
  const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.55, 1), foliageMats[colorIdx % foliageMats.length]);
  crown.scale.set(1.05, 0.9, 1.05);
  crown.position.set(0, 7.1, 0);
  crown.castShadow = true;
  const crownTop = new THREE.Mesh(new THREE.DodecahedronGeometry(1.7, 1), foliageMats[(colorIdx + 1) % foliageMats.length]);
  crownTop.position.set(0.4, 8.5, -0.3);
  crownTop.castShadow = true;
  tree.add(trunk, crown, crownTop);
  estateGroup.add(tree);
}
[[18.5, 22.0], [11.5, 25.0], [4.5, 26.0]].forEach(([x, z], i) => addPrunedLime(x, z, i));

// Place ALL real IGN LiDAR HD laser-scanned trees (automatically matching every real grove & open meadow!)
const lidarTrees = GEO_DATA.lidarTrees || [];
lidarTrees.forEach(([tx, tz, th, tr], idx) => {
  // Keep roads, driveways, pool deck, cabanons, lavoir, well, and iconic cedars clear
  if (Math.hypot(tx - CEDAR_POS[0], tz - CEDAR_POS[1]) < 11.5) return;
  if (Math.hypot(tx - 129.0, tz - 10.0) < 11.5) return;
  if (Math.hypot(tx - SHED_GATES_POS[0], tz - SHED_GATES_POS[1]) < 5.5) return;
  if (Math.hypot(tx - SHED_RIVER_POS[0], tz - SHED_RIVER_POS[1]) < 5.2) return;
  if (Math.hypot(tx - FOUNTAIN_POS[0], tz - FOUNTAIN_POS[1]) < 5.5) return;
  if (Math.hypot(tx - GITE_ENTRY_POS[0], tz - GITE_ENTRY_POS[1]) < 6.5) return;
  if (Math.hypot(tx - (-22.5), tz - 8.5) < 9.5) return; // Keep rectangular laurel hedge courtyard clear
  if (distToPolyline(tx, tz, agriTrackPts) < 4.5) return;
  if (Math.hypot(tx - ROUNDABOUT_POS[0], tz - ROUNDABOUT_POS[1]) < 10.5) return;
  if (Math.hypot(tx - POOL_POS[0], tz - POOL_POS[1]) < 13.5) return;
  if (Math.hypot(tx - LAVOIR_POS[0], tz - LAVOIR_POS[1]) < 5.5) return;
  if (Math.hypot(tx - WELL_POS[0], tz - WELL_POS[1]) < 4.8) return;
  if (Math.hypot(tx - GATES_POS[0], tz - GATES_POS[1]) < 5.2) return;
  if (distToPolyline(tx, tz, cheminPts) < 4.2) return;
  if (distToPolyline(tx, tz, servitudePts) < 3.6) return;
  if (distToPolyline(tx, tz, privateDrivePts) < 4.2) return;
  if (distToPolyline(tx, tz, streamTrackPts) < 3.6) return;
  if (distToPolyline(tx, tz, smallGardenPathPts) < 3.2) return;
  for (const r of GEO_DATA.roads) {
    if (distToPolyline(tx, tz, r.pts) < 5.5) return;
  }
  // If very tall cedar-like specimen (>23 m) in SE river valley, render as monumental layered cedar
  if (th > 23.0 && tx > 40 && tz > 10) {
    const c = createCedarOfLebanon(tx, tz);
    c.scale.setScalar(Math.min(1.3, th / 18.0));
    estateGroup.add(c);
    return;
  }
  addLidarTree(tx, tz, th, tr, idx);
});

// =========================================================================
// MODE 2 : PLAN 3D DU 1ER ÉTAGE (RECONSTRUIT FIDÈLEMENT D'APRÈS PLAN_DU_CHATEAU.PDF)
// Orientation identique au château extérieur :
//   -X = Sud-Ouest (tour gauche), +X = Nord-Est (tour droite + tourelle/débordement)
//   +Z = Sud-Est (façade avant 5 fenêtres), -Z = Nord-Ouest (mur arrière + escalier)
// =========================================================================
const floorGroup = new THREE.Group();
floorGroup.visible = false;
scene.add(floorGroup);

const WALL_H = 2.65;
const DOOR_H = 2.12;
const WIN_SILL = 0.85;
const WIN_H = 1.55;

const matDoorLeaf = new THREE.MeshStandardMaterial({ color: '#6b4226', roughness: 0.65 });
const matDoorSwing = new THREE.LineBasicMaterial({ color: '#7a5c3c', transparent: true, opacity: 0.55 });
const matWinFrame = new THREE.MeshStandardMaterial({ color: '#f7f5f0', roughness: 0.5 });
const matWinGlass = new THREE.MeshStandardMaterial({
  color: '#6ca0bc',
  transparent: true,
  opacity: 0.55,
  roughness: 0.15,
  metalness: 0.2
});
const matTileFloor = new THREE.MeshStandardMaterial({ color: '#d7e2e4', roughness: 0.55 });

// Exact base & parquet polygons matching PLAN_DU_CHATEAU.pdf + real exterior turret & NE overhang
function addFloorSlab(x0, x1, z0, z1, y, h, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, h, z1 - z0), mat);
  m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  m.receiveShadow = true;
  floorGroup.add(m);
}
// Stone plinth base under the real aligned footprint
addFloorSlab(-7.6, 7.6, -6.4, 6.35, -0.20, 0.36, matStoneTrim);
addFloorSlab(-12.6, -7.0, 0.0, 6.35, -0.20, 0.36, matStoneTrim);
addFloorSlab(7.0, 12.6, 0.0, 6.35, -0.20, 0.36, matStoneTrim);
addFloorSlab(7.0, 10.65, -5.85, 0.2, -0.20, 0.36, matStoneTrim); // NE overhang ("débordement") & round turret base
addFloorSlab(-7.3, -2.9, -8.9, -5.8, -0.20, 0.36, matStoneTrim); // Adjoining NW room with collapsed floor

// Parquet floors inside rooms
addFloorSlab(-7.14, 7.14, -5.65, 5.65, 0.03, 0.06, matParquet);
addFloorSlab(-11.82, -7.14, 0.72, 5.65, 0.03, 0.06, matParquet);
addFloorSlab(7.14, 11.88, 0.72, 5.65, 0.03, 0.06, matParquet);
addFloorSlab(7.14, 10.15, -5.35, 0.72, 0.03, 0.06, matParquet);

// Tiled bathroom floors: central Douche S1, T1 NE toilet closet, & open TR/S2 overhang bathroom
addFloorSlab(1.36, 3.60, -5.35, -2.54, 0.045, 0.04, matTileFloor);
addFloorSlab(-8.28, -7.15, 0.80, 1.96, 0.045, 0.04, matTileFloor);
addFloorSlab(7.15, 10.05, -5.25, 0.50, 0.045, 0.04, matTileFloor);

// Interior furniture & sanitary helpers
const matPorcelain = new THREE.MeshStandardMaterial({ color: '#f7f9fa', roughness: 0.22, metalness: 0.05 });
const matRadiator = new THREE.MeshStandardMaterial({ color: '#eceee9', roughness: 0.45, metalness: 0.2 });
const matLinen = new THREE.MeshStandardMaterial({ color: '#f3eee4', roughness: 0.9 });
const matVelvet = new THREE.MeshStandardMaterial({ color: '#7a2f3a', roughness: 0.85 });

function addToilet(x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0.06, z);
  g.rotation.y = rotY;
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.78, 0.20), matPorcelain);
  tank.position.set(0, 0.39, -0.22);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.15, 0.40, 14), matPorcelain);
  bowl.position.set(0, 0.20, 0.06);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.04, 14), matPorcelain);
  lid.position.set(0, 0.42, 0.06);
  g.add(tank, bowl, lid);
  floorGroup.add(g);
}

function addSink(x, z, rotY = 0, collapsed = false) {
  const g = new THREE.Group();
  g.position.set(x, 0.06, z);
  g.rotation.y = rotY;
  if (collapsed) {
    // Collapsed / fallen ceramic sink inside SW closet of C1
    const basin = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, 0.42), matPorcelain);
    basin.position.set(0, 0.16, 0.05);
    basin.rotation.set(0.55, 0.22, -0.45);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.48, 8), matZinc);
    pipe.position.set(-0.08, 0.38, -0.14);
    pipe.rotation.z = 0.3;
    g.add(basin, pipe);
  } else {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.78, 10), matPorcelain);
    ped.position.y = 0.39;
    const basin = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.42), matPorcelain);
    basin.position.set(0, 0.82, 0.04);
    const faucet = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 8), matZinc);
    faucet.position.set(0, 0.96, -0.12);
    g.add(ped, basin, faucet);
  }
  floorGroup.add(g);
}

function addBookcase(x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0.06, z);
  g.rotation.y = rotY;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.95, 2.15, 0.36), matWood);
  frame.position.y = 1.075;
  frame.castShadow = true;
  g.add(frame);
  const bookColors = ['#8c3232', '#2d5141', '#c79e4f', '#354d6e', '#6d4c3d'];
  for (let shelf = 0; shelf < 4; shelf++) {
    const sy = 0.38 + shelf * 0.44;
    for (let b = 0; b < 7; b++) {
      const bk = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.28 + ((b + shelf) % 2) * 0.05, 0.24),
        new THREE.MeshStandardMaterial({ color: bookColors[(b + shelf) % bookColors.length], roughness: 0.85 })
      );
      bk.position.set(-0.78 + b * 0.25, sy, 0.08);
      g.add(bk);
    }
  }
  floorGroup.add(g);
}

function addAntiqueDaybed(x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0.06, z);
  g.rotation.y = rotY;
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.38, 0.78), matWood);
  base.position.y = 0.22;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.18, 0.72), matVelvet);
  seat.position.y = 0.48;
  for (const sx of [-0.78, 0.78]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.76, 0.78), matWood);
    arm.position.set(sx, 0.42, 0);
    const bolster = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.68, 12), matVelvet);
    bolster.rotation.x = Math.PI / 2;
    bolster.position.set(sx * 0.82, 0.62, 0);
    g.add(arm, bolster);
  }
  g.add(base, seat);
  floorGroup.add(g);
}

function addElectricRadiator(x, z, rotY = 0) {
  const rad = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.62, 0.14), matRadiator);
  rad.position.set(x, 0.38, z);
  rad.rotation.y = rotY;
  rad.castShadow = true;
  floorGroup.add(rad);
}

// Distinct built-in wooden closet ("placard") so closets are never confused with room doors!
const matClosetWood = new THREE.MeshStandardMaterial({ color: '#8a623c', roughness: 0.72 });
const matClosetKnob = new THREE.MeshStandardMaterial({ color: '#d8b468', roughness: 0.35, metalness: 0.7 });
function addCloset(x, z, w, d, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, 2.25, d), matClosetWood);
  body.position.y = 1.125;
  body.castShadow = true;
  body.receiveShadow = true;
  // Center seam line + two brass knobs on +Z face so it unmistakably reads as a wardrobe/placard
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.03, 2.15, 0.04), matWood);
  seam.position.set(0, 1.12, d / 2 + 0.01);
  for (const sx of [-0.09, 0.09]) {
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), matClosetKnob);
    knob.position.set(sx, 1.05, d / 2 + 0.04);
    g.add(knob);
  }
  g.add(body, seam);
  floorGroup.add(g);
}

// Crisp floating room name badge for the 1st-floor cutaway
function createRoomLabel(code, subtitle) {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(24, 42, 34, 0.86)';
  ctx.strokeStyle = '#e3c486';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(6, 6, 308, 84, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f3c978';
  ctx.font = '700 28px Plus Jakarta Sans, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(code, 160, 34);
  ctx.fillStyle = '#fdfcf9';
  ctx.font = '600 21px Plus Jakarta Sans, Arial, sans-serif';
  ctx.fillText(subtitle, 160, 66);
  const tex = new THREE.CanvasTexture(c);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(3.2, 0.96, 1);
  return sp;
}

// Helper: solid wall box from (x0,z0) to (x1,z1) with thickness t
function addWallSeg(x0, z0, x1, z1, t = 0.40, mat = matWallCut, h = WALL_H, yBase = 0) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  if (len < 0.02) return;
  const m = new THREE.Mesh(new THREE.BoxGeometry(len, h, t), mat);
  m.position.set((x0 + x1) / 2, yBase + h / 2, (z0 + z1) / 2);
  m.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
  m.castShadow = true;
  m.receiveShadow = true;
  floorGroup.add(m);
}

// Helper: wall with clearly cut-out WINDOWS & DOORS (with frames, glass, ajar wooden leaves & swing arcs!)
// openings: [{ pos (m from start), width, type: 'door'|'window', swingDir?: 1|-1, hingeStart?: true|false }]
function addWallWithOpenings(x0, z0, x1, z1, t = 0.58, mat = matWallCut, openings = []) {
  const totalLen = Math.hypot(x1 - x0, z1 - z0);
  const ux = (x1 - x0) / totalLen;
  const uz = (z1 - z0) / totalLen;
  const angle = -Math.atan2(z1 - z0, x1 - x0);
  const sorted = [...openings].sort((a, b) => a.pos - b.pos);

  let cur = 0;
  for (const op of sorted) {
    const start = Math.max(cur, op.pos - op.width / 2);
    const end = Math.min(totalLen, op.pos + op.width / 2);
    if (start > cur + 0.02) {
      addWallSeg(x0 + ux * cur, z0 + uz * cur, x0 + ux * start, z0 + uz * start, t, mat, WALL_H, 0);
    }

    const ox0 = x0 + ux * start, oz0 = z0 + uz * start;
    const ox1 = x0 + ux * end, oz1 = z0 + uz * end;
    const mx = (ox0 + ox1) / 2, mz = (oz0 + oz1) / 2;
    const w = end - start;

    if (op.type === 'window') {
      // Lower wall sill below window + thin lintel above
      addWallSeg(ox0, oz0, ox1, oz1, t, mat, WIN_SILL, 0);
      addWallSeg(ox0, oz0, ox1, oz1, t, mat, Math.max(0.15, WALL_H - (WIN_SILL + WIN_H)), WIN_SILL + WIN_H);

      const winGrp = new THREE.Group();
      winGrp.position.set(mx, WIN_SILL, mz);
      winGrp.rotation.y = angle;
      const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.09, t + 0.14), matWinFrame);
      sill.position.y = 0.02;
      const glass = new THREE.Mesh(new THREE.BoxGeometry(w - 0.10, WIN_H - 0.08, 0.07), matWinGlass);
      glass.position.y = WIN_H / 2;
      const fL = new THREE.Mesh(new THREE.BoxGeometry(0.07, WIN_H, 0.14), matWinFrame);
      fL.position.set(-w / 2 + 0.035, WIN_H / 2, 0);
      const fR = new THREE.Mesh(new THREE.BoxGeometry(0.07, WIN_H, 0.14), matWinFrame);
      fR.position.set(w / 2 - 0.035, WIN_H / 2, 0);
      const fM = new THREE.Mesh(new THREE.BoxGeometry(0.05, WIN_H, 0.12), matWinFrame);
      fM.position.set(0, WIN_H / 2, 0);
      const fT = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, 0.14), matWinFrame);
      fT.position.set(0, WIN_H - 0.035, 0);
      winGrp.add(sill, glass, fL, fR, fM, fT);
      floorGroup.add(winGrp);
    } else if (op.type === 'door') {
      // Lintel above doorway
      addWallSeg(ox0, oz0, ox1, oz1, t, mat, Math.max(0.15, WALL_H - DOOR_H), DOOR_H);

      const dGrp = new THREE.Group();
      dGrp.position.set(mx, 0, mz);
      dGrp.rotation.y = angle;
      // Distinct wooden door jambs & threshold
      const jL = new THREE.Mesh(new THREE.BoxGeometry(0.07, DOOR_H, t + 0.06), matDoorLeaf);
      jL.position.set(-w / 2 + 0.035, DOOR_H / 2, 0);
      const jR = new THREE.Mesh(new THREE.BoxGeometry(0.07, DOOR_H, t + 0.06), matDoorLeaf);
      jR.position.set(w / 2 - 0.035, DOOR_H / 2, 0);
      const jT = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, t + 0.06), matDoorLeaf);
      jT.position.set(0, DOOR_H - 0.035, 0);
      dGrp.add(jL, jR, jT);

      // Slightly ajar wooden door leaf + architectural floor swing arc
      const swing = op.swingDir ?? 1;
      const hingeSide = op.hingeStart === false ? 1 : -1;
      const leafW = Math.max(0.55, w - 0.12);
      const leafPivot = new THREE.Group();
      leafPivot.position.set(hingeSide * (w / 2 - 0.05), 0, swing * (t / 2));
      leafPivot.rotation.y = -hingeSide * swing * 0.95; // open ~55° so doorway is unmistakably legible!
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(leafW, DOOR_H - 0.08, 0.055), matDoorLeaf);
      leaf.position.set(-hingeSide * (leafW / 2), (DOOR_H - 0.08) / 2 + 0.04, 0);
      leaf.castShadow = true;
      leafPivot.add(leaf);
      dGrp.add(leafPivot);

      // Quarter-circle swing arc on the parquet floor
      const arcPts = [];
      for (let k = 0; k <= 12; k++) {
        const a = (k / 12) * (Math.PI / 2);
        const ax = hingeSide * (w / 2 - 0.05) - hingeSide * Math.cos(a) * leafW;
        const az = swing * (t / 2) + swing * Math.sin(a) * leafW;
        arcPts.push(new THREE.Vector3(ax, 0.085, az));
      }
      dGrp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(arcPts), matDoorSwing));
      floorGroup.add(dGrp);
    }
    cur = end;
  }
  if (cur < totalLen - 0.02) {
    addWallSeg(x0 + ux * cur, z0 + uz * cur, x1, z1, t, mat, WALL_H, 0);
  }
}

// -------------------------------------------------------------------------
// 1. EXTERIOR STONE WALLS (58 cm) WITH EXACT WINDOWS FROM PLAN_DU_CHATEAU.PDF
// -------------------------------------------------------------------------
// Continuous FLUSH SE Front Wall (Z = +5.64, straight across SW tower + central body + NE tower = 23.7 m!)
// 7 front windows: SW tower (1) + SW front room (2) + central corridor (1) + NE front room (2) + NE tower (1)
addWallWithOpenings(-11.82, 5.64, 11.88, 5.64, 0.58, matWallCut, [
  { pos: 2.35, width: 0.96, type: 'window' },  // SW tower front window
  { pos: 6.17, width: 0.96, type: 'window' },  // SW front room window 1
  { pos: 8.59, width: 0.96, type: 'window' },  // SW front room window 2
  { pos: 11.82, width: 0.96, type: 'window' }, // Central corridor window
  { pos: 14.92, width: 0.96, type: 'window' }, // NE front room window 1
  { pos: 17.57, width: 0.96, type: 'window' }, // NE front room window 2
  { pos: 21.25, width: 0.99, type: 'window' }  // NE tower front window
]);

// Central NW Back Wall (Z = -5.64, X from -7.14 to +7.14)
addWallWithOpenings(-7.14, -5.64, 7.14, -5.64, 0.58, matWallCut, [
  { pos: 0.85, width: 0.90, type: 'door', swingDir: -1 } // Back-SW access toward annex/gîtes
]);

// SW Exterior Wall behind SW Tower (X = -6.85, Z from -5.64 to +0.72) — has 96 cm window into rear SW room!
addWallWithOpenings(-6.85, -5.64, -6.85, 0.72, 0.58, matWallCut, [
  { pos: 1.05, width: 0.96, type: 'window' }
]);

// SW Square Tower (4.38 x 4.33 m int, X in [-11.82 .. -6.85], Z in [+0.72 .. +5.64] — front wall aligned!)
addWallWithOpenings(-11.82, 0.72, -11.82, 5.64, 0.58, matWallCut, [
  { pos: 2.45, width: 0.96, type: 'window' } // SW tower side window
]);
addWallSeg(-11.82, 0.72, -6.85, 0.72, 0.58, matWallCut); // Back wall of SW tower

// NE Square Tower (4.45 x 4.33 m int, X in [+6.85 .. +11.88], Z in [+0.72 .. +5.64] — front wall aligned!)
addWallWithOpenings(11.88, 0.72, 11.88, 5.64, 0.58, matWallCut, [
  { pos: 2.45, width: 0.99, type: 'window' } // NE tower side window
]);

// NE Rear Overhang ("débordement / balcon" with NW Shower + Round Corner Turret with WC)
addWallWithOpenings(10.15, -5.35, 10.15, -1.55, 0.38, matWallCut, [
  { pos: 1.9, width: 0.88, type: 'window' } // Window on NE overhang wall
]);
addWallSeg(7.14, -5.35, 10.15, -5.35, 0.38, matWallCut);

// Adjoining NW annex room behind C2 (partial collapsed wooden floor!)
addWallSeg(-6.85, -8.65, -3.20, -8.65, 0.45, matWallCut);
addWallSeg(-6.85, -8.65, -6.85, -5.64, 0.45, matWallCut);
addWallSeg(-3.20, -8.65, -3.20, -5.64, 0.45, matWallCut);
// Dark void + broken floor joists/planks showing the partially collapsed floor!
addFloorSlab(-6.60, -3.42, -8.40, -5.92, -0.02, 0.04, new THREE.MeshStandardMaterial({ color: '#1f1b18', roughness: 0.96 }));
addFloorSlab(-6.60, -5.20, -7.10, -5.92, 0.03, 0.06, matParquet); // remaining intact floor edge
for (let j = 0; j < 5; j++) {
  const joist = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.10, 0.14), matWood);
  joist.position.set(-5.0, 0.01, -6.2 - j * 0.52);
  if (j === 2 || j === 3) joist.rotation.z = 0.12;
  floorGroup.add(joist);
}
const brokenPlank = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.55), matParquet);
brokenPlank.position.set(-4.3, -0.06, -7.4);
brokenPlank.rotation.set(0.28, 0.18, -0.22);
floorGroup.add(brokenPlank);

// -------------------------------------------------------------------------
// 2. INTERIOR LOAD-BEARING WALLS (40-58 cm) & EXACT DOORWAYS
// -------------------------------------------------------------------------
// Wall between Central Body & SW Tower T1 (X = -6.85, Z from +0.72 to +5.64) -> door into T1
addWallWithOpenings(-6.85, 0.72, -6.85, 5.64, 0.55, matWallCut, [
  { pos: 2.25, width: 0.88, type: 'door', swingDir: 1 }
]);

// Wall between Central Body & NE Wing (X = +6.85, Z from -5.64 to +5.64)
// Doors into: NE overhang/turret area (from C4a) + T2 NE Tower (from C3, clear of T2 SW corner closet!)
addWallWithOpenings(6.85, -5.64, 6.85, 5.64, 0.55, matWallCut, [
  { pos: 3.65, width: 0.86, type: 'door', swingDir: -1 }, // Door from C4a into NE overhang ("balcon") & turret
  { pos: 8.95, width: 0.88, type: 'door', swingDir: -1 }  // Door from C3 into T2 (Z ≈ +3.3)
]);

// CENTRAL CORRIDOR WALLS (2.31 m wide, running FRONT-TO-BACK from Z = +5.64 to Z = -5.64!)
// Left (SW) corridor wall at X = -1.36: 2 doors (87 cm each)
addWallWithOpenings(-1.36, 5.64, -1.36, -5.64, 0.40, matWallCut, [
  { pos: 2.84, width: 0.87, type: 'door', swingDir: 1 },  // Door to C1
  { pos: 6.61, width: 0.87, type: 'door', swingDir: 1 }   // Door to C2 (Lingerie)
]);
// Right (NE) corridor wall at X = +1.36: 2 doors (87 cm C3 + 86 cm S0)
addWallWithOpenings(1.36, 5.64, 1.36, -5.64, 0.40, matWallCut, [
  { pos: 2.40, width: 0.87, type: 'door', swingDir: -1 }, // Door to C3
  { pos: 6.61, width: 0.86, type: 'door', swingDir: -1 }  // Door to S0 (Sas)
]);

// Cross load-bearing wall dividing C1 & C2 — SOLID wall (no door! Closets sit on the C1 side)
addWallSeg(-6.85, 0.05, -1.36, 0.05, 0.40, matWallCut);

// Cross load-bearing wall dividing C3 & C4a / S0 (at Z = -0.45)
addWallWithOpenings(1.36, -0.45, 6.85, -0.45, 0.40, matWallCut, [
  { pos: 4.15, width: 0.85, type: 'door', swingDir: -1 } // Door between C3 & C4a
]);

// -------------------------------------------------------------------------
// 3. INTERIOR PARTITIONS (10 cm) — SHOWER ROOMS, C4 SPLIT, BUILT-IN CLOSETS & ROUND TURRET WC
// -------------------------------------------------------------------------
// Central Douche S1 (2.81 x 2.24 m) & Sas S0 (1.78 x 2.24 m) at X in [1.36 .. 3.60]
addWallWithOpenings(3.60, -5.64, 3.60, -0.45, 0.12, matPartition, [
  { pos: 3.95, width: 0.80, type: 'door', swingDir: -1 }
]);
addWallWithOpenings(1.36, -2.54, 3.60, -2.54, 0.12, matPartition, [
  { pos: 1.15, width: 0.72, type: 'door', swingDir: -1 } // Door into central Douche S1
]);

// C4 SPLIT INTO TWO ROOMS: C4a (front/SW half) & C4b (NE/North débarras with electric heaters!)
addWallWithOpenings(3.60, -2.95, 6.85, -2.95, 0.12, matPartition, [
  { pos: 1.60, width: 0.78, type: 'door', swingDir: -1 }
]);

// T1 (Tour SO): 2 walled closets with doors on the NW wall (Z = +0.72), leaving a 2.20 m central bay for the 2 twin beds!
//   - SW/West NW corner closet (X in [-11.53 .. -10.50], Z in [+0.72 .. +1.88])
addWallSeg(-10.50, 0.72, -10.50, 1.88, 0.12, matPartition);
addWallWithOpenings(-11.53, 1.88, -10.50, 1.88, 0.12, matPartition, [
  { pos: 0.52, width: 0.68, type: 'door', swingDir: 1 }
]);
//   - NE/North NW corner closet (WC + small sink, X in [-8.30 .. -7.13], Z in [+0.72 .. +1.98])
addWallSeg(-8.30, 0.72, -8.30, 1.98, 0.12, matPartition);
addWallWithOpenings(-8.30, 1.98, -7.13, 1.98, 0.12, matPartition, [
  { pos: 0.58, width: 0.68, type: 'door', swingDir: 1 }
]);
addToilet(-7.95, 1.22, 0);
addSink(-7.42, 1.50, -Math.PI / 2, false);

// C1 (Ch. SO Avant): 2 walled closets with doors in the NW corners (Z = +0.05), double bed between them!
//   - SW/West NW corner closet with COLLAPSED SINK inside (X in [-6.58 .. -5.45], Z in [+0.05 .. +1.22])
addWallSeg(-5.45, 0.05, -5.45, 1.22, 0.12, matPartition);
addWallWithOpenings(-6.58, 1.22, -5.45, 1.22, 0.12, matPartition, [
  { pos: 0.56, width: 0.70, type: 'door', swingDir: 1 }
]);
addSink(-6.05, 0.62, 0, true);
//   - NE/North NW corner closet (X in [-2.65 .. -1.56], Z in [+0.05 .. +1.22])
addWallSeg(-2.65, 0.05, -2.65, 1.22, 0.12, matPartition);
addWallWithOpenings(-2.65, 1.22, -1.56, 1.22, 0.12, matPartition, [
  { pos: 0.54, width: 0.70, type: 'door', swingDir: 1 }
]);

// C3 (Ch. NE Avant): sink in the WEST corner (-X, -Z) against the SW wall (X = +1.56)!
addSink(1.86, 0.25, Math.PI / 2, false);

// T2 (Tour NE): 2 walled closets with doors on the NW wall (Z = +0.72), leaving central bay for the 2 twin beds!
//   - West/SW-NW corner closet (X in [+7.13 .. +8.22], Z in [+0.72 .. +1.88])
addWallSeg(8.22, 0.72, 8.22, 1.88, 0.12, matPartition);
addWallWithOpenings(7.13, 1.88, 8.22, 1.88, 0.12, matPartition, [
  { pos: 0.54, width: 0.68, type: 'door', swingDir: 1 }
]);
//   - North/NE-NW corner closet (X in [+10.48 .. +11.59], Z in [+0.72 .. +1.88])
addWallSeg(10.48, 0.72, 10.48, 1.88, 0.12, matPartition);
addWallWithOpenings(10.48, 1.88, 11.59, 1.88, 0.12, matPartition, [
  { pos: 0.55, width: 0.68, type: 'door', swingDir: 1 }
]);

// NE Tower back wall + ROUND CORNER TURRET ("tour ronde" with WC) OPEN DIRECTLY INTO NE OVERHANG SHOWER S2 (NO PARTITION!)
addWallSeg(6.85, 0.72, 11.88, 0.72, 0.45, matWallCut);
// Exterior curved stone wall of the round corner turret (joins T2 back wall Z=+0.72 to NE overhang X=10.15, open internally toward NW shower S2!)
const turretSegs = 10;
for (let c = 0; c < turretSegs; c++) {
  const a0 = -Math.PI * 0.26 + (c / turretSegs) * (Math.PI * 0.50);
  const a1 = -Math.PI * 0.26 + ((c + 1) / turretSegs) * (Math.PI * 0.50);
  const rad = 1.60;
  addWallSeg(
    8.55 + Math.cos(a0) * rad, -0.45 - Math.sin(a0) * rad,
    8.55 + Math.cos(a1) * rad, -0.45 - Math.sin(a1) * rad,
    0.32, matWallCut
  );
}
// Toilet inside the round corner turret (same open room as NW overhang shower S2 — no partition between TR and S2!)
addToilet(8.95, -0.45, -Math.PI / 2);

// -------------------------------------------------------------------------
// 4. U-SHAPED 180° TURNING CENTRAL STAIRCASE (2.31 m wide x 3.66 m deep against NW back wall)
//    - SW half (x = -0.56): descends toward ground floor
//    - NE half (x = +0.56, côté nord-est): ascends toward 2nd floor
// -------------------------------------------------------------------------
const stairGroup = new THREE.Group();
stairGroup.position.set(0, 0, -3.55);
const stairWellPit = new THREE.Mesh(
  new THREE.BoxGeometry(1.12, 0.08, 3.65),
  new THREE.MeshStandardMaterial({ color: '#2b241e', roughness: 0.95 })
);
stairWellPit.position.set(-0.56, 0.05, 0);
stairGroup.add(stairWellPit);

// Back landing / winders against NW wall
const backLanding = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.18, 0.85), matWood);
backLanding.position.set(0, 0.09, -1.42);
stairGroup.add(backLanding);

// Descending flight on SW half (x = -0.56)
for (let s = 0; s < 10; s++) {
  const stepDown = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.16, 0.28), matWood);
  stepDown.position.set(-0.56, 0.02 - s * 0.18, 1.48 - s * 0.29);
  stepDown.castShadow = true;
  stairGroup.add(stepDown);
}
// Ascending flight on NE half (x = +0.56, côté nord-est)
for (let s = 0; s < 11; s++) {
  const stepUp = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.18, 0.27), matWood);
  stepUp.position.set(0.56, 0.12 + s * 0.18, 1.52 - s * 0.27);
  stepUp.castShadow = true;
  stairGroup.add(stepUp);
}
// Central wooden divider handrail
const centerRail = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.95, 2.95), matWood);
centerRail.position.set(0, 0.55, 0.30);
stairGroup.add(centerRail);
floorGroup.add(stairGroup);

// -------------------------------------------------------------------------
// 5. PERIOD FURNITURE, CORNER FIREPLACES & SHOWER TRAYS MATCHING PLAN_DU_CHATEAU.PDF
// -------------------------------------------------------------------------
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
  const tray = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.12, 1.05), matShower);
  tray.position.set(x, 0.10, z);
  floorGroup.add(tray);
}

// -------------------------------------------------------------------------
// 5. REAL ROOM FURNISHINGS MATCHING USER'S FIRSTHAND WALKTHROUGH
// -------------------------------------------------------------------------
// T1 (Tour SO): 2 single beds BETWEEN the 2 NW closets with headboards against the NW wall!
addBed(-9.94, 2.08, false, 0);
addBed(-8.86, 2.08, false, 0);

// C1 (Ch. SO Avant): double bed BETWEEN the 2 NW closets with headboard against NW wall
addBed(-4.05, 1.38, true, 0);

// C2 (Lingerie SO Arrière): double bed with headboard SE, covered with stacks of folded white linen/sheets!
addBed(-4.1, -1.55, true, Math.PI);
for (const [lx, lz, h] of [[-4.55, -1.25, 0.34], [-3.75, -1.45, 0.44], [-4.20, -2.05, 0.28], [-3.65, -2.10, 0.36]]) {
  const stack = new THREE.Mesh(new THREE.BoxGeometry(0.55, h, 0.48), matLinen);
  stack.position.set(lx, 0.60 + h / 2, lz);
  stack.castShadow = true;
  floorGroup.add(stack);
}

// C3 (Ch. NE Avant): double bed with headboard against NE wall (+X)
addBed(5.35, 2.75, true, -Math.PI / 2);

// T2 (Tour NE): 2 single beds BETWEEN the 2 NW closets with headboards against NW wall (-Z)
addBed(8.80, 2.08, false, 0);
addBed(9.90, 2.08, false, 0);

// Hall H: bookcase against NE wall (+X) + antique daybed/sofa in front of the centered SE front window!
addBookcase(0.96, 1.35, -Math.PI / 2);
addAntiqueDaybed(0.0, 4.78, Math.PI);

// C4b (NE/North storage room): stored electric wall heaters ("débarras chauffages électriques")
addElectricRadiator(4.25, -5.05, 0);
addElectricRadiator(5.35, -5.05, 0);
addElectricRadiator(6.25, -4.45, -Math.PI / 2);
addElectricRadiator(6.25, -3.55, -Math.PI / 2);

// Exact corner fireplaces
addFireplace(-11.0, 4.85, -Math.PI / 4);    // T1 front-SW corner
addFireplace(11.0, 4.85, Math.PI / 4);      // T2 front-NE corner
addFireplace(3.8, 0.05, 0);                 // C3 back wall

// Both shower trays: central S1 + NW side of the NE overhang ("balcon")
addShowerTray(2.5, -4.5);                   // Central Douche S1
addShowerTray(8.6, -4.55);                  // Shower at NW end of the NE overhang

// Named floating labels in every single 1st-floor room
const roomLabels = [
  ['T1', isEn ? 'SW Tower (Private)' : 'Tour SO (Privée)', -9.2, 3.2],
  ['C1', isEn ? 'SW Front (Family)' : 'Ch. SO (Familiale)', -4.1, 3.0],
  ['C2', isEn ? 'Linen Room (SW Rear)' : 'Lingerie (SO Arr.)', -4.1, -2.8],
  ['A', isEn ? 'Collapsed Floor' : 'Sol effondré', -5.0, -7.2],
  ['H', isEn ? 'Hall (Books & Daybed)' : 'Hall (Biblio & Divan)', 0.0, 2.3],
  ['S0', isEn ? 'Lobby' : 'Sas', 2.48, -1.5],
  ['S1', isEn ? 'Central Shower' : 'Douche centr.', 2.48, -4.1],
  ['C3', isEn ? 'NE Front (32 m²)' : 'Ch. NE Avant', 4.1, 2.8],
  ['C4a', isEn ? 'NE Rear Room' : 'Pièce NE Arr.', 5.2, -1.7],
  ['C4b', isEn ? 'Heater Storage' : 'Débarras rad.', 5.2, -4.2],
  ['T2', isEn ? 'NE Tower (2 twin)' : 'Tour NE (2 lits)', 9.4, 3.1],
  ['TR', isEn ? 'Round Turret (WC)' : 'Tour ronde (WC)', 8.7, -0.5],
  ['S2', isEn ? 'Overhang Shower' : 'Douche débord.', 8.6, -4.2]
];
for (const [code, sub, rx, rz] of roomLabels) {
  const lbl = createRoomLabel(code, sub);
  lbl.position.set(rx, 2.95, rz);
  floorGroup.add(lbl);
}

// 3D Cardinal markers (N / S / E / O) around the 1st-floor cutaway aligned with true geographic orientation!
const sinA = Math.sin(AXIS_ANGLE);
const cosA = Math.cos(AXIS_ANGLE);
const floorCardinals = [
  ['N', sinA * 15.5, -cosA * 15.5, true],
  ['S', -sinA * 15.5, cosA * 15.5, false],
  ['E', cosA * 15.5, sinA * 15.5, false],
  [westLabel, -cosA * 15.5, -sinA * 15.5, false]
];
for (const [ltr, cx, cz, isNorth] of floorCardinals) {
  const sp = createCardinalSprite(ltr, isNorth);
  sp.scale.set(2.4, 2.4, 1);
  sp.position.set(cx, 2.2, cz);
  floorGroup.add(sp);
}

// =========================================================================
// INTERACTIVE 3D MARKERS & UI CONTROLS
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
    const pin = new THREE.Mesh(new THREE.OctahedronGeometry(mode === 'estate' ? 0.95 : 0.45, 0), markerMat.clone());
    pin.position.set(poi.pos[0], poi.pos[1] + (mode === 'estate' ? 2.8 : 2.3), poi.pos[2]);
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
const btnPan = document.getElementById('toggle-pan');
const btnTheme = document.getElementById('toggle-night');
const btnReset = document.getElementById('reset-cam');
const poiListEl = document.getElementById('poi-list');
const infoTagEl = document.getElementById('poi-tag');
const infoTitleEl = document.getElementById('poi-title');
const infoDescEl = document.getElementById('poi-desc');

let currentMode = 'estate';
let isNight = false;
let isPanMode = false;

function setPanMode(pan) {
  isPanMode = pan;
  btnPan?.setAttribute('aria-pressed', String(pan));
  canvasContainer.classList.toggle('is-panning', pan);
  controls.mouseButtons.LEFT = pan ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
  controls.mouseButtons.RIGHT = pan ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN;
  controls.touches.ONE = pan ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
}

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
  compassHud.hidden = false; // Show live N/S/E/O compass in BOTH exterior and 1st-floor views!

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
    flyTo(DEFAULT_ESTATE_CAM, DEFAULT_ESTATE_TARGET);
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
    sunLight.intensity = 1.65;
    hemiLight.intensity = 0.9;
    matGlass.emissiveIntensity = 0;
    matPoolWater.emissiveIntensity = 0.18;
    starMat.opacity = 0;
  }
}

btnEstate?.addEventListener('click', () => setMode('estate'));
btnFloor1?.addEventListener('click', () => setMode('floor1'));
btnPan?.addEventListener('click', () => setPanMode(!isPanMode));
btnTheme?.addEventListener('click', () => setNightMode(!isNight));
btnReset?.addEventListener('click', () => {
  if (currentMode === 'estate') flyTo(DEFAULT_ESTATE_CAM, DEFAULT_ESTATE_TARGET);
  else flyTo([0, 21, 17], [0, 0.5, 0]);
});

// Ignore marker clicks if the user just dragged to orbit or pan
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downX = 0;
let downY = 0;
renderer.domElement.addEventListener('pointerdown', (event) => {
  downX = event.clientX;
  downY = event.clientY;
  camAnim = null;
});
renderer.domElement.addEventListener('pointerup', (event) => {
  if (Math.hypot(event.clientX - downX, event.clientY - downY) > 6) return;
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
setPanMode(false);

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

  if (compassDialEl) {
    const fx = controls.target.x - camera.position.x;
    const fz = controls.target.z - camera.position.z;
    let headingDeg = (Math.atan2(fx, -fz) * 180) / Math.PI;
    if (currentMode === 'floor1') {
      headingDeg -= (AXIS_ANGLE * 180) / Math.PI;
    }
    compassDialEl.setAttribute('transform', `rotate(${(-headingDeg).toFixed(1)} 50 50)`);
  }

  renderer.render(scene, camera);
}
animate();
