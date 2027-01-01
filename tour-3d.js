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
const LAVOIR_POS = [-42.31, -25.16];      // Exact GPS: 43°34'43.48"N 2°06'50.61"E (Lavoir effondré devant le muret)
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
      photos: [
        { file: 'facade-chateau.jpg', caption: isEn ? 'Real SE front facade, symmetrical 5 bays & 3-storey square towers' : 'Photo réelle de la façade SE symétrique et des deux tours carrées' },
        { file: 'facade-soleil-dore.jpg', caption: isEn ? 'SE front facade & lawn in warm low golden light' : 'Façade SE et pelouse en lumière dorée rasante' },
        { file: 'rond-point-chateau.jpg', caption: isEn ? 'SW side of the planted roundabout with stone column in front of the château' : 'Partie sud-ouest du rond-point planté et sa colonne devant le château' },
        { file: 'toiture-ardoises.jpg', caption: isEn ? 'Traditional Dourgne slate roof & curved bellcast eaves flare' : 'Ardoises de Dourgne et bas de toiture arrondi (coyau) des tours' }
      ],
      pos: [1.5, CHATEAU_Y + 7.5, 3.0],
      cam: [28, CHATEAU_Y + 12.0, 20],
      target: [-1, CHATEAU_Y + 4.5, 0]
    },
    {
      id: 'chemin',
      label: isEn ? 'Gates, Laurel Hedge, Garage & Heat Pumps' : 'Portail, haie laurier, cabanon & gîtes',
      tag: isEn ? 'GPS calibrated · SW annex · 3 heat pumps' : 'Calé GPS · Annexe SO · Garage & 3 PAC',
      desc: isEn
        ? 'Chemin de Fontguitard runs straight from Route de Sémalens along the stream to the cleared château gate (tall cylindrical stone pillars with moulded capitals, off-white wrought-iron panelled double gates with spearhead finials, and flanking railings set on low stone dwarf walls), backed by the closed rectangular laurel hedge and metal shed. Behind sit the SW annex (3 hot-water heat pumps along its NW wall), garage, gîte entrance door (interior stairs), rear gîte garden hedges, and 2 exact roof-damage zones.'
        : 'Le Chemin de Fontguitard descend en ligne droite jusqu\'au portail du château (entrée dégagée, hauts piliers cylindriques en pierre à chapiteaux moulurés, double vantail en fer forgé blanc cassé à soubassement plein, rosaces et fers de lance, grilles latérales sur muret en pierre), prolongé par la haie de laurier fermée et le cabanon. En retrait : annexe SO (3 PAC), garage, porte du gîte (escalier intérieur), haies arrière et 2 zones endommagées en toiture.',
      photos: [
        { file: 'portail-chateau.jpg', caption: isEn ? 'Real entrance gate: cylindrical stone pillars & off-white wrought-iron leaves (brush cleared since)' : 'Portail réel : piliers cylindriques en pierre et vantaux en fer forgé (entrée dégagée depuis)' },
        { file: 'cabanon-grilles.jpg', caption: isEn ? 'Corrugated-metal shed in front of the château gates' : 'Cabanon en tôle devant les grilles du château' },
        { file: 'gites-facade-so.jpg', caption: isEn ? 'Real SW annex facade: Gîte 1 door, garage opening & arched shuttered windows' : 'Façade SO réelle de l\'annexe : porte du gîte 1, garage et fenêtres cintrées à volets' },
        { file: 'gite-2-porte-rouge.jpg', caption: isEn ? 'Real Gîte 2 facade: crimson-red door, flanking dark-wood windows & chimney' : 'Façade réelle du gîte 2 : porte rouge, fenêtres bois et cheminée' },
        { file: 'annexe-piliers-beton.jpg', caption: isEn ? 'Interior concrete block pillars built to shore up the damaged SE annex roof beams' : 'Piliers en béton construits à l\'intérieur pour soutenir les poutres du toit endommagé de l\'annexe SE' },
        { file: 'annexe-piliers-detail.jpg', caption: isEn ? 'Reinforcement concrete pillar supporting timber trusses beneath the damaged annex roof' : 'Pilier de renfort soutenant la charpente sous la toiture endommagée de l\'annexe' }
      ],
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
      photos: [
        { file: 'puits-fontguitard.jpg', caption: isEn ? 'Traditional stone well on the NE side of Chemin de Fontguitard (cropped view)' : 'Puits en pierre côté NE du Chemin de Fontguitard (vue recadrée)' }
      ],
      pos: [WELL_POS[0], getElevation(WELL_POS[0], WELL_POS[1]) + 1.5, WELL_POS[1]],
      cam: [-68, getElevation(-68, -2) + 18, -2],
      target: [-43, getElevation(-43, -18) + 0.8, -18]
    },
    {
      id: 'pool',
      label: isEn ? 'NE Turret, Overhang, Kitchen Door & Pool' : 'Tour ronde, débordement, cuisine & piscine',
      tag: isEn ? 'Zinc lean-to roof · Kitchen door · Pool' : 'Toit zinc · Porte cuisine · Piscine',
      desc: isEn
        ? 'On the NE flank: the round corner turret (outdoor-access toilet door at ground floor, narrow WC window above) and cantilevered timber-framed overhang (diamond-lattice shower window) share a continuous zinc lean-to roof beneath the NE roof dormer. Underneath sit the glass kitchen door with blue-grey shutters and, to its right (NW), the ground-floor toilet window beneath a 1st-floor French window. Beyond lie the weathered circular fountain and the extended NE pool enclosure.'
        : 'Sur la face NE : la petite tour ronde (porte blanche des toilettes extérieures au RDC, fenêtre étroite au 1er) et le débordement en encorbellement à pans de bois (fenêtre à losanges) partagent un toit appentis continu en zinc sous la lucarne NE. En dessous : la porte vitrée de la cuisine à volets gris-bleu et, à sa droite (NO), la fenêtre des toilettes du RDC sous une fenêtre du 1er étage. Plus loin : fontaine circulaire et enclos piscine.',
      photos: [
        { file: 'piscine-soleil.jpg', caption: isEn ? 'Sunlit 12 × 6 m turquoise swimming pool, light limestone coping & Roman steps' : 'Piscine 12 × 6 m au soleil, margelles claires et escalier roman' },
        { file: 'piscine-parc.jpg', caption: isEn ? 'Real 12 × 6 m swimming pool & limestone coping surrounded by lawn in the wooded park' : 'Piscine 12 × 6 m réelle, margelles claires et pelouse dans le parc arboré' },
        { file: 'piscine-cloture.jpg', caption: isEn ? 'SW pool fence, open small iron gate, trampoline & swing set in the park' : 'Clôture SO de la piscine, petit portillon ouvert, trampoline et balançoire' },
        { file: 'piscine-gites-ne.jpg', caption: isEn ? 'View across the pool lawn toward the NE facade of the gîtes (annex 0183)' : 'Vue depuis la pelouse de la piscine vers la façade NE des gîtes (annexe 0183)' },
        { file: 'facade-nord-est.jpg', caption: isEn ? 'Real NE flank: round turret, zinc roof, cantilevered overhang, kitchen door & BBQ (roof chimneys demolished since)' : 'Façade NE réelle : tour ronde, toit zinc, débordement, porte cuisine & barbecue (cheminées démolies depuis)' }
      ],
      pos: [POOL_POS[0], getElevation(POOL_POS[0], POOL_POS[1]) + 1.8, POOL_POS[1]],
      cam: [68, getElevation(68, -68) + 27, -68],
      target: [15, CHATEAU_Y + 1.5, -34]
    },
    {
      id: 'cedar',
      label: isEn ? 'Great Atlas Cedar & Meadow (NE)' : 'Grand Cèdre de l\'Atlas & clairière (NE)',
      tag: isEn ? 'GPS 43.57894, 2.11565 · 3 Atlas cedars · LiDAR 16.7 m' : 'GPS 43.57894, 2.11565 · 3 cèdres de l\'Atlas · 16,7 m',
      desc: isEn
        ? 'Located at your exact GPS pin north-east of the meadow (16.7 m tall in the IGN LiDAR HD laser scan), this majestic Atlas cedar (one of three Atlas cedars on the estate) overlooks the wide open sunlit meadow stretching to its south-west, surrounded by real IGN LiDAR HD park trees.'
        : 'Positionné sur votre repère GPS exact au nord-est de la clairière (16,7 m de haut mesurés par LiDAR HD IGN), ce majestueux cèdre de l\'Atlas (l\'un des trois cèdres de l\'Atlas du domaine) domine la vaste prairie dégagée au sud-ouest, au milieu des arbres réels issus du scan LiDAR HD.',
      photos: [
        { file: 'cedre-atlas.jpg', caption: isEn ? 'Real monumental Atlas cedar overlooking the sunlit park meadow' : 'Photo réelle du grand cèdre de l\'Atlas dominant la clairière du parc' }
      ],
      pos: [CEDAR_POS[0], getElevation(CEDAR_POS[0], CEDAR_POS[1]) + 21.5, CEDAR_POS[1]],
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
  floor0: [
    {
      id: 'f0-hall',
      label: isEn ? 'Main Entrance & Central Corridor' : 'Entrée principale & couloir central',
      tag: isEn ? 'Ground floor · Main entrance & stairs' : 'Rez-de-chaussée · Entrée & escalier',
      desc: isEn
        ? 'Central ground-floor corridor directly beneath Hall H, entered through the front SE double door and leading to the main wooden staircase, the dining room, the kitchen, and the private SW apartment.'
        : 'Couloir central du rez-de-chaussée superposé au hall H, accessible par la porte d\'entrée principale côté SE et desservant l\'escalier central, la salle à manger, la cuisine et l\'appartement privé SO.',
      photos: [
        { file: 'hall-rdc.jpg', caption: isEn ? 'Real ground-floor entrance hall H0: black-and-white checkerboard tiles & glazed front double door' : 'Hall d\'entrée H0 réel : carrelage en damier noir et blanc et double porte d\'entrée vitrée' }
      ],
      pos: [0, 1.2, 1.0],
      cam: [0, 20, 18],
      target: [0, 0.5, 0.5]
    },
    {
      id: 'f0-dining-room',
      label: isEn ? 'Dining Room & Pellet-Stove Bedroom (NE)' : 'Salle à manger & chambre poêle à pellets',
      tag: isEn ? 'Narrow double door · Beneath C3 & T2' : 'Double porte étroite · Sous C3 & T2',
      desc: isEn
        ? 'The dining room (same width as the NE tower room) opens via a narrow double door into the ground-floor bedroom beneath T2, equipped with a bed and a pellet stove.'
        : 'La salle à manger (dans le prolongement et de même largeur que la tour NE) communique par une double porte étroite avec la chambre du rez-de-chaussée sous T2, équipée d\'un lit et d\'un poêle à pellets.',
      photos: [
        { file: 'salle-a-manger.jpg', caption: isEn ? 'Real dining room SAM: white marble fireplace, Persian rug & double door to CH0' : 'Salle à manger SAM réelle : cheminée en marbre blanc, tapis persan et double porte vers CH0' },
        { file: 'chambre-rdc-ch0.jpg', caption: isEn ? 'Real ground-floor room CH0: geometric cabochon tile floor & corner marble fireplace' : 'Chambre RDC CH0 réelle : carrelage géométrique à cabochons et cheminée d\'angle' }
      ],
      pos: [6.8, 1.2, 3.0],
      cam: [15, 13, 15],
      target: [6.5, 0.6, 2.8]
    },
    {
      id: 'f0-kitchen',
      label: isEn ? 'Kitchen, Shower, WC & Rear Corridor' : 'Cuisine, douche, toilette & petit couloir',
      tag: isEn ? 'Gas stove (East corner) · Glass garden door' : 'Cuisinière gaz (coin E) · Porte vitrée NE',
      desc: isEn
        ? 'Kitchen with its glass door opening onto the NE garden under the overhang and a gas stove in the east corner (beneath C4a). A small corridor leads directly off the kitchen to the shower room (beneath S1) and toilet (beneath C4b, with its NE window).'
        : 'Cuisine ouverte sur le jardin NE par la porte vitrée sous le débordement, avec la cuisinière à gaz dans le coin est (sous C4a). Un petit couloir communiquant directement avec la cuisine dessert les portes de la douche (sous S1) et de la toilette (sous C4b, avec fenêtre NE).',
      photos: [
        { file: 'cuisine-rdc.jpg', caption: isEn ? 'Real kitchen CUI: blue & ochre checkerboard tiles, washing machine & outward glass garden door' : 'Cuisine CUI réelle : damier bleu et jaune ocre, lave-linge et porte vitrée vers le jardin' },
        { file: 'douche-rdc.jpg', caption: isEn ? 'Real ground-floor shower SDB0: raised full-width white tiled shower & terracotta floor' : 'Douche RDC SDB0 réelle : receveur surélevé pleine largeur et sol en tomettes' },
        { file: 'wc-rdc.jpg', caption: isEn ? 'Real ground-floor toilet WC0: toilet, pedestal sink & NE frosted window' : 'Toilettes RDC WC0 réelles : WC, lavabo sur colonne et fenêtre NE' }
      ],
      pos: [4.2, 1.2, -2.5],
      cam: [13, 13, -10],
      target: [4.2, 0.6, -2.5]
    },
    {
      id: 'f0-apt',
      label: isEn ? 'Private SW Apartment (Merged C1+C2 & T1)' : 'Appartement privé SO (C1+C2 fusionnés & T1)',
      tag: isEn ? 'Ground floor · Private occupied wing' : 'Rez-de-chaussée · Aile privée occupée',
      desc: isEn
        ? 'Private ground-floor apartment occupying the SW tower volume (beneath T1) and the merged volume beneath C1 and C2.'
        : 'Appartement privé du rez-de-chaussée occupant la tour SO (sous T1) et le grand volume fusionné correspondant à C1 et C2.',
      pos: [-5.5, 1.2, 0.5],
      cam: [-15, 14, 15],
      target: [-5.5, 0.6, 0.5]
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
      photos: [
        { file: 'hall-1er-bibliotheque.jpg', caption: isEn ? 'Real 1st-floor Hall H: tall antique wooden bookcase, daybed, armchair & crystal chandelier' : 'Hall H du 1er étage réel : grande bibliothèque en bois, divan, fauteuil vert et lustre' },
        { file: 'hall-bibliotheque.jpg', caption: isEn ? 'Full front view of the antique wooden bookcase in Hall H' : 'Vue de face de la grande bibliothèque en bois du hall H' },
        { file: 'escalier-central.jpg', caption: isEn ? 'Central turning wooden staircase (descending 1st → ground floor on the left)' : 'Escalier tournant central en bois (descente 1er → RDC à gauche)' }
      ],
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
      photos: [
        { file: 'chambre-double.jpg', caption: isEn ? 'Bedroom C1 ("Romance"): antique marquetry double bed & symmetrical concave curved closets' : 'Chambre C1 (« Romance ») : lit double en marqueterie et placards courbes concaves symétriques' },
        { file: 'lingerie-c2.jpg', caption: isEn ? 'Linen room C2: white arched door to collapsed-floor room A & dark-grey marble fireplace' : 'Lingerie C2 : porte cintrée blanche vers la pièce A et cheminée en marbre gris' }
      ],
      pos: [-4.1, 1.2, 1.0],
      cam: [-10, 13, 15],
      target: [-4.1, 0.6, 0.5]
    },
    {
      id: 'tower-north',
      label: isEn ? 'SW Tower T1 (Owner\'s Room · Private)' : 'Tour SO T1 (Chambre privée)',
      tag: isEn ? '4.38 × 4.33 m · Not rented · Decorative fireplace' : '4,38 × 4,33 m · Non louée · Cheminée décorative',
      desc: isEn
        ? 'Owner\'s private twin bedroom (not normally rented out), aligned with the front facade, featuring a decorative dark-marble corner fireplace in the south corner, 2 single beds, NW closet and NE closet fitted with WC and small sink.'
        : 'Chambre privée du propriétaire (non louée habituellement), mur avant aligné avec la façade, cheminée d\'angle décorative en marbre sombre dans le coin sud, 2 lits simples, placard NO et placard NE équipé d\'un WC et d\'un petit lavabo.',
      photos: [
        { file: 'chambre-twin-romance.jpg', caption: isEn ? 'SW Tower T1: 2 single beds between rectangular NW closets' : 'Tour SO T1 : 2 lits simples entre les placards rectangulaires NO' },
        { file: 'cheminee-t1.jpg', caption: isEn ? 'Decorative dark-marble corner fireplace in the south corner of T1' : 'Cheminée d\'angle décorative en marbre sombre dans le coin sud de T1' },
        { file: 'wc-placard-t1.jpg', caption: isEn ? 'WC & small corner basin inside T1\'s NE closet beneath the narrow vertical window' : 'WC et petit lavabo dans le placard NE de T1 sous la fenêtre verticale haute' }
      ],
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
      photos: [
        { file: 'chambre-c3.jpg', caption: isEn ? 'Bedroom C3 (32 m²): canopy bed, mustard sofa & SE-corner doorway into T2' : 'Chambre C3 (32 m²) : lit à baldaquin, canapé doré et porte vers T2 au coin SE' }
      ],
      pos: [4.2, 1.2, 1.0],
      cam: [11, 13, 15],
      target: [4.2, 0.6, 0.5]
    },
    {
      id: 'tower-south',
      label: isEn ? 'NE Tower T2 (Pool View), Turret WC & Overhang' : 'Tour NE T2 (Vue piscine), tour ronde & débord.',
      tag: isEn ? '4.45 × 4.33 m · Pool view · Rounded closets' : '4,45 × 4,33 m · Vue piscine · Placards arrondis',
      desc: isEn
        ? 'NE tower bedroom T2 enjoying a lovely view over the swimming pool through its NE window (2 twin beds against NW wall flanked by two convex rounded-corner closets), backed by the round corner turret WC and the NE overhang shower.'
        : 'Chambre de la tour nord-est T2 offrant une belle vue sur la piscine depuis sa fenêtre NE (2 lits simples tête au NO encadrés de deux placards aux angles arrondis convexes), prolongée par la tour ronde (WC) et la douche du débordement.',
      photos: [
        { file: 't2-vue-piscine.jpg', caption: isEn ? 'Sunlit view over the swimming pool & park directly from NE Tower T2\'s window' : 'Belle vue lumineuse sur la piscine et le parc depuis la fenêtre de la tour NE T2' },
        { file: 'chambre-t2-piscine.jpg', caption: isEn ? 'NE Tower T2: convex rounded-corner closets & view over the swimming pool' : 'Tour NE T2 : placards aux angles arrondis convexes et vue sur la piscine' },
        { file: 'wc-tour-ronde-tr.jpg', caption: isEn ? 'Round turret WC (TR) on the 1st floor: toilet & small wall-hung washbasin' : 'Toilettes TR dans la tour ronde au 1er étage : WC et petit lave-mains' }
      ],
      pos: [9.5, 1.2, 2.2],
      cam: [18, 12, 14],
      target: [9.4, 0.8, 1.5]
    }
  ],
  floor2: [
    {
      id: 'f2-central',
      label: isEn ? 'Central 3-Dormer Mansard Bedroom' : 'Grande chambre centrale (3 mansardes)',
      tag: isEn ? '2nd floor · 3 central SE dormers' : '2e étage · 3 fenêtres mansardées centrales',
      desc: isEn
        ? 'Large central mansard bedroom lit by the 3 central SE arched dormers, with two lace-skirted wooden dressing tables tucked between the dormers, antique carved double bed against the NE wall, prie-Dieu and mirrored wooden dresser.'
        : 'Grande chambre mansardée centrale éclairée par les 3 fenêtres mansardées centrales côté SE, avec deux consoles en bois nappées de dentelle entre les lucarnes, lit double sculpté côté NE, prie-Dieu et commode à miroir.',
      photos: [
        { file: 'm2-mansardes-soleil.jpg', caption: isEn ? 'Sunlit central 2nd-floor bedroom M2: 3 arched dormers & mirrored dresser' : 'Grande chambre centrale M2 au soleil : 3 mansardes et commode à miroir' },
        { file: 'm2-lit-baldaquin.jpg', caption: isEn ? 'Canopy double bed with dusty-pink spread in M2' : 'Lit double à baldaquin et couvre-lit rose ancien dans M2' },
        { file: 'chambre-mansarde-m2.jpg', caption: isEn ? 'Central 2nd-floor bedroom M2: 3 arched dormers & 2 lace-skirted consoles' : 'Grande chambre centrale M2 : 3 fenêtres mansardées et 2 consoles nappées' },
        { file: 'chambre-double-celeste.jpg', caption: isEn ? 'Carved wooden double bed & antique mirrored dresser in M2' : 'Lit double sculpté et commode à miroir dans la chambre M2' }
      ],
      pos: [0, 1.2, 3.0],
      cam: [0, 16, 15],
      target: [0, 0.6, 2.6]
    },
    {
      id: 'f2-sw-wing',
      label: isEn ? 'SW Wing: Corridor, Bathroom, Storage & 2 Rooms' : 'Aile SO : couloir, SDB, débarras & 2 chambres',
      tag: isEn ? 'Above C2 & T1 · SE communicating door' : 'Au-dessus de C2 & T1 · Porte SE communicante',
      desc: isEn
        ? 'The volume above C2 is split into a corridor, a bathroom (shower in the West corner, WC in the North corner) and a small storage room with the rear SW dormer. Opposite the front SW dormer sits a small bedroom communicating via a SE-side door with the larger bedroom above T1.'
        : 'Le volume au-dessus de C2 est divisé en 3 pièces : couloir, salle de bain (douche coin ouest, WC coin nord) et petite chambre débarras avec la lucarne arrière SO. Face à la mansarde avant SO, une petite chambre communique par une porte côté SE avec la grande chambre au-dessus de T1.',
      photos: [
        { file: 'sdb2-2e-etage.jpg', caption: isEn ? '2nd-floor shower room SDB2: walk-in shower, washbasin & checkerboard tiled floor' : 'Salle de douche SDB2 au 2e étage : douche, lavabo et carrelage en damier' },
        { file: 'p2-chambre-rose.jpg', caption: isEn ? 'Small SW front mansard bedroom P2 with pink lower walls & SW dormer window' : 'Petite chambre mansardée P2 côté SO : murs roses et lucarne avant SO' }
      ],
      pos: [-6.0, 1.2, 0.5],
      cam: [-15, 14, 14],
      target: [-6.2, 0.6, 0.4]
    },
    {
      id: 'f2-stairs',
      label: isEn ? 'Stairwell & High Rear Middle Dormer' : 'Escalier & mansarde milieu arrière (haute)',
      tag: isEn ? 'Central landing · High fixed dormer' : 'Palier central · Lucarne fixe en hauteur',
      desc: isEn
        ? 'Top landing of the central turning staircase, lit from high up on the NW wall by the fixed middle rear arched dormer.'
        : 'Arrivée de l\'escalier tournant central, éclairée bien en hauteur sur le mur NO par la fenêtre mansardée milieu arrière (remplacée par un châssis fixe).',
      photos: [
        { file: 'escalier-e2.jpg', caption: isEn ? '2nd-floor stairwell landing E2 (red-and-black tiles & fixed high dormer — to be restored)' : 'Palier escalier E2 au 2e étage (carreaux rouge et noir & lucarne fixe haute — à restaurer)' }
      ],
      pos: [0, 1.4, -3.2],
      cam: [4, 12, 8],
      target: [0, 1.0, -3.8]
    },
    {
      id: 'f2-apt',
      label: isEn ? 'NE Apartment Under Renovation' : 'Appartement NE en cours d\'aménagement',
      tag: isEn ? '2 NE windows + NE tower · Renovation' : '2 fenêtres NE + tour NE · En aménagement',
      desc: isEn
        ? 'The north-east wing of the 2nd floor — including both north-east windows and the 3rd-storey NE tower volume — is being converted into an independent apartment.'
        : 'Toute la partie nord-est du 2e étage — intégrant les deux fenêtres au nord-est et le niveau supérieur de la tour NE — fait partie de l\'appartement en cours d\'aménagement.',
      photos: [
        { file: 'apt-2e-travaux-charpente.jpg', caption: isEn ? '2nd-floor NE apartment under renovation: exposed oak roof framing, new PVC mansard window & open floorboards' : 'Appartement NE au 2e étage en travaux : charpente et voligeage apparents, nouvelle lucarne mansardée PVC et plancher ouvert' },
        { file: 'apt-2e-travaux-isolation.jpg', caption: isEn ? '2nd-floor NE apartment under renovation: metal stud framing, acoustic/thermal wool insulation, electrical conduits & plumbing/HVAC lines' : 'Appartement NE au 2e étage en travaux : ossature métallique, isolation en laine acoustique/thermique, gaines électriques et réseaux fluides' }
      ],
      pos: [7.2, 1.2, 0.8],
      cam: [18, 14, 14],
      target: [6.8, 0.6, 0.6]
    }
  ],
  floor3: [
    {
      id: 'f3-central',
      label: isEn ? 'Central Roof Framing & Hipped Ends' : 'Charpente centrale & croupes',
      tag: isEn ? '19th-century oak trusses · New double timber beam' : 'Fermes en chêne XIXe · Renfort double madrier',
      desc: isEn
        ? 'Traditional 19th-century oak king-post trusses spanning the central château roof above the 2nd floor, with hipped ends (croupes) reinforced with new doubled timber tie-beams and rafters where moisture had weakened the historic wood.'
        : 'Charpente traditionnelle en chêne du XIXe siècle couvrant le corps central au-dessus du 2e étage, avec fermes à poinçon, pannes, chevrons et croupes renforcées par un double madrier neuf sous l\'entrait.',
      photos: [
        { file: 'charpente-centrale-croupe.jpg', caption: isEn ? 'Central roof hipped truss (croupe) with new doubled timber reinforcement beam beneath the tie-beam' : 'Croupe de la charpente centrale avec double madrier neuf de renfort sous l\'entrait' },
        { file: 'charpente-renfort.jpg', caption: isEn ? 'Close-up of weathered king-post & struts reinforced with new timber rafters & doubled beam' : 'Gros plan sur le poinçon et les contrefiches fragilisés, consolidés par des bois neufs' }
      ],
      pos: [0, 3.2, 0.0],
      cam: [0, 18, 22],
      target: [0, 2.2, 0.5]
    },
    {
      id: 'f3-tower-ne',
      label: isEn ? 'NE Tower Timber Spire (Vent Ports)' : 'Charpente Tour NE (aérations)',
      tag: isEn ? '4-sided pyramidal king-post · 3 round roof vents' : 'Pavillon 4 pentes · 3 sorties rondes en toiture',
      desc: isEn
        ? 'Pyramidal 4-sided oak roof framing above the NE square tower (T2), featuring a central king-post with 4 diagonal struts, floor access hatch, and a new yellow-wood sheathing strip pierced with 3 round zinc ventilation/AC roof ports.'
        : 'Charpente en pavillon à 4 pentes au-dessus de la tour carrée NE (T2) : poinçon central à 4 contrefiches diagonales, trappe d\'accès au sol et bande de voliges neuves jaunes percée de 3 sorties rondes d\'aération/clim.',
      photos: [
        { file: 'charpente-tour-ne.jpg', caption: isEn ? 'NE Tower framing: central king-post, 4 diagonal struts, floor hatch & 3 round roof vent ports' : 'Charpente tour NE : poinçon central, 4 contrefiches, trappe au sol et 3 sorties rondes en toiture' },
        { file: 'charpente-tour-ne-cheminee.jpg', caption: isEn ? 'NE Tower facade corner framing rebuilt with new timber sheathing after removing the corner chimney' : 'Charpente d\'angle en façade de la tour NE refaite à neuf après démolition de la cheminée d\'angle' }
      ],
      pos: [9.4, 3.4, 3.2],
      cam: [18, 12, 14],
      target: [9.4, 2.4, 3.2]
    },
    {
      id: 'f3-tower-so',
      label: isEn ? 'SW Tower Timber Spire (T1)' : 'Charpente Tour SO (T1)',
      tag: isEn ? '4-sided pyramidal king-post · Horizontal brace' : 'Pavillon 4 pentes · Planche de renfort',
      desc: isEn
        ? 'Pyramidal 4-sided oak roof framing above the SW square tower (T1), built with a central king-post anchored by an iron strap, 4 diagonal struts, and a horizontal timber brace nailed across the lower post.'
        : 'Charpente en pavillon à 4 pentes au-dessus de la tour carrée SO (T1), assemblée autour d\'un poinçon central ferré à 4 contrefiches diagonales et d\'une planche horizontale de renfort.',
      photos: [
        { file: 'charpente-tour-so.jpg', caption: isEn ? 'SW Tower framing: pyramidal king-post, iron strap, 4 struts & horizontal brace plank' : 'Charpente tour SO : poinçon central ferré, 4 contrefiches et planche horizontale de renfort' }
      ],
      pos: [-9.4, 3.4, 3.2],
      cam: [-18, 12, 14],
      target: [-9.4, 2.4, 3.2]
    },
    {
      id: 'f3-annex-se',
      label: isEn ? 'SE Annex Roof & 3 Concrete Pillars' : 'Charpente Annexe SE & 3 piliers béton',
      tag: isEn ? 'Emergency structural shoring · 3 reinforced pillars' : 'Étayage structurel · 3 piliers béton armé',
      desc: isEn
        ? 'Low-pitched annex roof above the SE gîte (building 0183): the ridge stops early in a Y-shaped hip (croupe) shored up by 3 reinforced concrete-block pillars — 1 large central pillar beneath the Y-junction and 2 smaller lateral pillars closer to the château wall supporting the two V-branches and cross-beam, relieving the rotten/defective original beams.'
        : 'Charpente basse au-dessus du gîte sud-est (annexe 0183) : la faîtière s\'arrête en retrait du château en formant un Y (croupe), étayée par 3 piliers en béton armé — 1 gros pilier central sous la pointe du Y et 2 piliers latéraux plus proches du mur du château soutenant les deux branches en V et leur traverse, pour soulager les poutres d\'origine pourries/défectueuses.',
      photos: [
        { file: 'annexe-piliers-beton.jpg', caption: isEn ? 'Reinforced concrete-block pillars supporting the damaged SE annex roof trusses' : 'Piliers en béton armé soutenant la charpente sous le toit endommagé de l\'annexe SE' },
        { file: 'annexe-piliers-detail.jpg', caption: isEn ? 'Close-up of a concrete pillar shoring up the sagging annex roof beams' : 'Gros plan sur un pilier en béton étayant les poutres de l\'annexe' }
      ],
      pos: [1.8, 1.4, -11.4],
      cam: [16, 11, -22],
      target: [0.5, 0.2, -11.4]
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

// =========================================================================
// ON-SCREEN 3D NAVIGATION & ZOOM CONTROLS (CLICK OR HOLD)
// =========================================================================
const navHud = document.createElement('div');
navHud.className = 'nav-hud';
navHud.setAttribute('role', 'group');
navHud.setAttribute('aria-label', isEn ? '3D navigation and zoom controls' : 'Boutons de navigation et de zoom 3D');
navHud.innerHTML = `
  <div class="nav-dpad">
    <button type="button" class="nav-hud-btn nav-subtle" data-nav="rotL" aria-label="${isEn ? 'Rotate left' : 'Pivoter à gauche'}" title="${isEn ? 'Rotate left' : 'Pivoter à gauche'}">⟲</button>
    <button type="button" class="nav-hud-btn" data-nav="up" aria-label="${isEn ? 'Move forward' : 'Avancer'}" title="${isEn ? 'Move forward' : 'Avancer'}">▲</button>
    <button type="button" class="nav-hud-btn nav-subtle" data-nav="rotR" aria-label="${isEn ? 'Rotate right' : 'Pivoter à droite'}" title="${isEn ? 'Rotate right' : 'Pivoter à droite'}">⟳</button>
    <button type="button" class="nav-hud-btn" data-nav="left" aria-label="${isEn ? 'Move left' : 'Déplacer à gauche'}" title="${isEn ? 'Move left' : 'Déplacer à gauche'}">◀</button>
    <button type="button" class="nav-hud-btn nav-center" data-nav="reset" aria-label="${isEn ? 'Reset camera view' : 'Recadrer la vue'}" title="${isEn ? 'Reset view' : 'Recadrer'}">↺</button>
    <button type="button" class="nav-hud-btn" data-nav="right" aria-label="${isEn ? 'Move right' : 'Déplacer à droite'}" title="${isEn ? 'Move right' : 'Déplacer à droite'}">▶</button>
    <span aria-hidden="true"></span>
    <button type="button" class="nav-hud-btn" data-nav="down" aria-label="${isEn ? 'Move backward' : 'Reculer'}" title="${isEn ? 'Move backward' : 'Reculer'}">▼</button>
    <span aria-hidden="true"></span>
  </div>
  <div class="nav-zoom">
    <button type="button" class="nav-hud-btn nav-zoom-btn" data-nav="zoomIn" aria-label="${isEn ? 'Zoom in' : 'Zoomer'}" title="${isEn ? 'Zoom in' : 'Zoomer'}">+</button>
    <button type="button" class="nav-hud-btn nav-zoom-btn" data-nav="zoomOut" aria-label="${isEn ? 'Zoom out' : 'Dézoomer'}" title="${isEn ? 'Zoom out' : 'Dézoomer'}">−</button>
  </div>
`;
canvasContainer.appendChild(navHud);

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

// =========================================================================
// LIGHTWEIGHT PROCEDURAL CANVAS TEXTURES (0 KB EXTRA DOWNLOADS!)
// =========================================================================
function makeProceduralTex(size, drawFn, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  drawFn(c.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// 1. Dourgne fish-scale slates ("ardoises de Dourgne en écailles arrondies")
const texSlate = makeProceduralTex(256, (ctx, s) => {
  ctx.fillStyle = '#4e545b';
  ctx.fillRect(0, 0, s, s);
  const rows = 8;
  const cols = 8;
  const rw = s / cols;
  const rh = s / rows;
  const shades = ['#5a6067', '#666d74', '#525860', '#6d737a', '#575e65'];
  for (let r = -1; r <= rows; r++) {
    const offset = (r % 2) * (rw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const cx = c * rw + offset + rw * 0.5;
      const cy = r * rh + rh * 0.55;
      const rad = rw * 0.52;
      ctx.fillStyle = shades[Math.abs(r * 7 + c * 13) % shades.length];
      ctx.beginPath();
      ctx.rect(cx - rad, r * rh - 2, rad * 2, rh * 0.6);
      ctx.arc(cx, cy, rad, 0, Math.PI, false);
      ctx.fill();
      ctx.strokeStyle = 'rgba(26, 30, 34, 0.42)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0.08 * Math.PI, 0.92 * Math.PI, false);
      ctx.stroke();
      // Subtle weathered highlight / pale lichen fleck
      if ((r * 11 + c * 5) % 9 === 0) {
        ctx.fillStyle = 'rgba(205, 210, 198, 0.16)';
        ctx.beginPath();
        ctx.arc(cx - 2, cy - 3, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}, 1, 1);

// 2. Occitanie canal tiles ("tuiles canal en terre cuite")
const texCanalTile = makeProceduralTex(256, (ctx, s) => {
  ctx.fillStyle = '#a85432';
  ctx.fillRect(0, 0, s, s);
  const cols = 10;
  const cw = s / cols;
  const shades = ['#b8603c', '#c56b45', '#a65130', '#bd643f', '#9c4c2c'];
  for (let c = 0; c < cols; c++) {
    const x = c * cw;
    const g = ctx.createLinearGradient(x, 0, x + cw, 0);
    g.addColorStop(0, '#7c381f');
    g.addColorStop(0.28, shades[c % shades.length]);
    g.addColorStop(0.55, '#cf764f');
    g.addColorStop(0.85, shades[(c + 2) % shades.length]);
    g.addColorStop(1, '#75341c');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, cw, s);
  }
  // Horizontal tile course overlaps
  for (let y = 0; y < s; y += 32) {
    ctx.fillStyle = 'rgba(58, 22, 10, 0.24)';
    ctx.fillRect(0, y, s, 2.2);
  }
}, 5, 10);

// 3. Weathered Tarn limestone plaster ("pierre patinée / enduit calcaire")
const texStonePlaster = makeProceduralTex(256, (ctx, s) => {
  ctx.fillStyle = '#d9ceb7';
  ctx.fillRect(0, 0, s, s);
  let seed = 42;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 420; i++) {
    const x = rand() * s, y = rand() * s, r = 4 + rand() * 22;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(246, 240, 226, 0.14)' : 'rgba(148, 136, 114, 0.11)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Subtle masonry course patina
  for (let y = 0; y < s; y += 64) {
    ctx.fillStyle = 'rgba(128, 118, 98, 0.08)';
    ctx.fillRect(0, y, s, 1.5);
  }
}, 2, 2);

// 4. Aged oak parquet floorboards ("parquet bois ancien")
const texParquet = makeProceduralTex(256, (ctx, s) => {
  ctx.fillStyle = '#b48756';
  ctx.fillRect(0, 0, s, s);
  const planks = 8;
  const pw = s / planks;
  const tones = ['#b88a58', '#aa7c4b', '#be9260', '#a37545', '#b48654'];
  for (let p = 0; p < planks; p++) {
    ctx.fillStyle = tones[p % tones.length];
    ctx.fillRect(p * pw, 0, pw, s);
    // Subtle woodgrain lines
    ctx.strokeStyle = 'rgba(84, 54, 28, 0.14)';
    ctx.lineWidth = 1;
    for (let g = 0; g < 4; g++) {
      const gx = p * pw + 4 + g * (pw / 4.2);
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx + ((p + g) % 2 ? 1.5 : -1.5), s);
      ctx.stroke();
    }
    // Plank vertical seam & staggered butt joint
    ctx.fillStyle = 'rgba(66, 42, 22, 0.32)';
    ctx.fillRect(p * pw, 0, 1.4, s);
    const jy = ((p * 83) % (s - 32)) + 16;
    ctx.fillRect(p * pw, jy, pw, 1.4);
  }
}, 3, 3);

// 5. Shimmering water caustics (Pool & Le Sor River)
function makeWaterTex(baseHex, rippleRgba, highlightRgba, rx, ry) {
  return makeProceduralTex(256, (ctx, s) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 18; i++) {
      const y = (i / 18) * s;
      ctx.strokeStyle = i % 3 === 0 ? highlightRgba : rippleRgba;
      ctx.lineWidth = i % 3 === 0 ? 2.2 : 1.5;
      ctx.beginPath();
      for (let x = 0; x <= s; x += 8) {
        const wy = y + Math.sin((x / s) * Math.PI * 4 + i * 1.1) * 5.5;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
  }, rx, ry);
}
const texPoolWater = makeWaterTex('#21a5b5', 'rgba(128, 232, 240, 0.28)', 'rgba(235, 252, 255, 0.42)', 2.5, 1.5);
const texRiverWater = makeWaterTex('#1b5572', 'rgba(88, 165, 198, 0.26)', 'rgba(205, 236, 248, 0.32)', 1, 1);

// Materials matched to facade-chateau.jpg & IGN orthophotos
const matStone = new THREE.MeshStandardMaterial({ color: '#ece6da', map: texStonePlaster, roughness: 0.88 });
const matStoneRuin = new THREE.MeshStandardMaterial({ color: '#9e9585', roughness: 0.95 });
const matStoneTrim = new THREE.MeshStandardMaterial({ color: '#e6dfd0', roughness: 0.78 });
const matBoundaryWall = new THREE.MeshStandardMaterial({ color: '#c4b8a1', roughness: 0.92 });
const matContextWall = new THREE.MeshStandardMaterial({ color: '#cbc4b6', roughness: 0.9 });
const matContextRoof = new THREE.MeshStandardMaterial({ color: '#b47b5c', roughness: 0.88 });
const matSlate = new THREE.MeshStandardMaterial({ color: '#d0d5da', map: texSlate, roughness: 0.68, metalness: 0.08 });
const matZinc = new THREE.MeshStandardMaterial({ color: '#cfd4d8', roughness: 0.45, metalness: 0.4 });
const matSheetMetal = new THREE.MeshStandardMaterial({ color: '#8a9196', roughness: 0.48, metalness: 0.58 });
const matSheetRoof = new THREE.MeshStandardMaterial({ color: '#757c82', roughness: 0.42, metalness: 0.65 });
const matTile = new THREE.MeshStandardMaterial({ color: '#e8d7cc', map: texCanalTile, roughness: 0.82 });
const matShutter = new THREE.MeshStandardMaterial({ color: '#f3f1ec', roughness: 0.62 });
const matWood = new THREE.MeshStandardMaterial({ color: '#4d3320', roughness: 0.78 });
const matSoil = new THREE.MeshStandardMaterial({ color: '#5a4635', roughness: 0.96 });
const matParquet = new THREE.MeshStandardMaterial({ color: '#e5d4be', map: texParquet, roughness: 0.72 });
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
  color: '#d8f6fa',
  map: texPoolWater,
  emissive: '#0c4e59',
  emissiveIntensity: 0.18,
  roughness: 0.16,
  metalness: 0.18
});
const matStream = new THREE.MeshStandardMaterial({
  color: '#5b8f99',
  roughness: 0.28,
  metalness: 0.08,
  polygonOffset: true,
  polygonOffsetFactor: -1
});
const matStreamBank = new THREE.MeshStandardMaterial({
  color: '#4e5b44',
  roughness: 0.95
});
const matRiverSor = new THREE.MeshStandardMaterial({
  color: '#cce6f2',
  map: texRiverWater,
  roughness: 0.15,
  metalness: 0.22,
  polygonOffset: true,
  polygonOffsetFactor: -2
});
const matRiverBank = new THREE.MeshStandardMaterial({
  color: '#9c927d',
  roughness: 0.92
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
const matCedarDark = new THREE.MeshStandardMaterial({ color: '#2b5350', roughness: 0.86 }); // Glaucous blue-green Atlas cedar
const matCedarMid = new THREE.MeshStandardMaterial({ color: '#3f6e69', roughness: 0.86 });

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

// Create a terrain-draped flat ribbon following an array of [x, z] waypoints
// When levelWater=true, keeps each cross-section horizontally level above terrain bumps so water never clips!
function createDrapedRibbon(points, width, yOffset, material, subdivideLen = 3.0, levelWater = false) {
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
  const uvs = [];
  const indices = [];
  const hw = width / 2;
  let alongDist = 0;

  for (let i = 0; i < dense.length; i++) {
    const [x, z] = dense[i];
    if (i > 0) alongDist += Math.hypot(x - dense[i - 1][0], z - dense[i - 1][1]);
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

    let ly = getElevation(lx, lz) + yOffset;
    let ry = getElevation(rx, rz) + yOffset;
    if (levelWater) {
      const cy = getElevation(x, z) + yOffset;
      const topY = Math.max(ly, ry, cy);
      ly = topY;
      ry = topY;
    }
    positions.push(lx, ly, lz, rx, ry, rz);
    const vCoord = alongDist * 0.12;
    uvs.push(0, vCoord, 1.4, vCoord);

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
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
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

// Monumental Atlas Cedar ("Cèdre de l'Atlas" — Cedrus atlantica) with glaucous blue-green tiered boughs
function createAtlasCedar(x, z) {
  const g = new THREE.Group();
  const baseY = getElevation(x, z) - 0.25;
  g.position.set(x, baseY, z);

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d3a2c', roughness: 0.95 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.95, 9.8, 10), trunkMat);
  trunk.position.y = 4.9;
  trunk.castShadow = true;
  g.add(trunk);

  // Ascending tiered blue-green foliage pads characteristic of Atlas cedar
  const tiers = [
    [6.8, 6.1, 1.45, 0, 0, matCedarDark],
    [9.4, 5.2, 1.35, 1.1, -0.7, matCedarMid],
    [9.8, 4.7, 1.25, -1.5, 1.0, matCedarDark],
    [12.2, 4.3, 1.2, 0.4, 0.5, matCedarMid],
    [14.6, 3.4, 1.05, -0.5, -0.3, matCedarDark],
    [16.8, 2.2, 1.05, 0.1, 0.1, matCedarMid]
  ];
  for (const [ty, rad, thick, ox, oz, mat] of tiers) {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.82, rad, thick, 11), mat);
    pad.position.set(ox, ty, oz);
    pad.castShadow = true;
    pad.receiveShadow = true;
    g.add(pad);
  }
  return g;
}

// Planted flowerbed ("parterre", ~1.1 m wide) with stone curb & shrubs/flowers
// Stone curb extends 0.35 m downward as a foundation skirt so it never floats on sloped terrain.
function createFlowerbed(lenX, lenZ, seedStart = 1) {
  const g = new THREE.Group();
  const curb = new THREE.Mesh(new THREE.BoxGeometry(lenX, 0.55, lenZ), matStoneTrim);
  curb.position.y = -0.075; // top at +0.20 m, foundation skirt down to -0.35 m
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

function createHippedRoof(width, depth, height, ridgeLen, ridgeAlongX = true, hasCresting = true, bellcast = 0) {
  const group = new THREE.Group();
  const hwOuter = width / 2;
  const hdOuter = depth / 2;
  const hr = ridgeLen / 2;
  const hrX = ridgeAlongX ? hr : 0;
  const hrZ = ridgeAlongX ? 0 : hr;

  // Inner linear base sits slightly inside so the lower bellcast ("coyau") flares smoothly outward
  const hwInner = hwOuter - bellcast * 0.50;
  const hdInner = hdOuter - bellcast * 0.50;
  const steps = bellcast > 0 ? 8 : 1;
  const exp = 4.2;

  function ringCorners(t) {
    const y = t * height;
    const flare = bellcast > 0 ? bellcast * Math.pow(1 - t, exp) : 0;
    const rx = hwInner * (1 - t) + hrX * t + flare;
    const rz = hdInner * (1 - t) + hrZ * t + flare;
    return [
      [-rx, y,  rz], // p0 front-left
      [ rx, y,  rz], // p1 front-right
      [ rx, y, -rz], // p2 back-right
      [-rx, y, -rz]  // p3 back-left
    ];
  }

  const rings = [];
  for (let s = 0; s <= steps; s++) {
    rings.push(ringCorners(s / steps));
  }

  const verts = [];
  const uvs = [];
  const slateScale = 0.42; // World-meter scale so Dourgne fish-scale slates tile cleanly!
  function pushQuad(a, b, c, d, useZAsU = false) {
    const ua = (useZAsU ? a[2] : a[0]) * slateScale, va = a[1] * slateScale;
    const ub = (useZAsU ? b[2] : b[0]) * slateScale, vb = b[1] * slateScale;
    const uc = (useZAsU ? c[2] : c[0]) * slateScale, vc = c[1] * slateScale;
    const ud = (useZAsU ? d[2] : d[0]) * slateScale, vd = d[1] * slateScale;
    verts.push(...a, ...b, ...c);
    uvs.push(ua, va, ub, vb, uc, vc);
    if (Math.hypot(c[0] - d[0], c[1] - d[1], c[2] - d[2]) > 1e-4) {
      verts.push(...a, ...c, ...d);
      uvs.push(ua, va, uc, vc, ud, vd);
    }
  }
  for (let s = 0; s < steps; s++) {
    const lo = rings[s];
    const hi = rings[s + 1];
    // Front (+Z), Back (-Z), Right (+X), Left (-X)
    pushQuad(lo[0], lo[1], hi[1], hi[0], false);
    pushQuad(lo[2], lo[3], hi[3], hi[2], false);
    pushQuad(lo[1], lo[2], hi[2], hi[1], true);
    pushQuad(lo[3], lo[0], hi[0], hi[3], true);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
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

  // Curved zinc hip ribs following the bellcast profile along all 4 corners
  for (let c = 0; c < 4; c++) {
    for (let s = 0; s < steps; s++) {
      const va = new THREE.Vector3(...rings[s][c]);
      const vb = new THREE.Vector3(...rings[s + 1][c]);
      const dir = new THREE.Vector3().subVectors(vb, va);
      const len = dir.length();
      if (len < 0.01) continue;
      const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, len + 0.03, 6), matZinc);
      hip.position.copy(va).addScaledVector(dir, 0.5);
      hip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      group.add(hip);
    }
  }

  // Subtle zinc eaves gutter framing the flared bottom edge when bellcast is active
  if (bellcast > 0) {
    const e0 = rings[0];
    const gutterPairs = [[e0[0], e0[1]], [e0[1], e0[2]], [e0[2], e0[3]], [e0[3], e0[0]]];
    for (const [a, b] of gutterPairs) {
      const va = new THREE.Vector3(...a);
      const vb = new THREE.Vector3(...b);
      const dir = new THREE.Vector3().subVectors(vb, va);
      const len = dir.length();
      const gut = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, len + 0.06, 6), matZinc);
      gut.position.copy(va).addScaledVector(dir, 0.5).add(new THREE.Vector3(0, -0.02, 0));
      gut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      group.add(gut);
    }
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

// 3. REAL IGN PUBLIC ROADS (elevated cleanly above Ruisseau so the stream passes UNDER Route de Sémalens!)
for (const road of GEO_DATA.roads) {
  const isTrack = road.name === 'Chemin';
  estateGroup.add(createDrapedRibbon(road.pts, isTrack ? 3.2 : 6.2, isTrack ? 0.14 : 0.28, isTrack ? matLane : matRoad, 3.5));
}

// 4. CLEARLY DIFFERENTIATED STREAM ("RUISSEAU") & RIVER ("LE SOR") WITH CONFLUENCE AT EXACT GPS [103.77, 27.64]
// A) Narrow tributary stream ("Ruisseau", 1.5 m wide, light blue-grey + dark mossy ditch bank)
//    Runs straight ~7-8 m SW of Chemin de Fontguitard, skirts the lower front slope & joins Le Sor at [103.77, 27.64]!
const ruisseauPts = [
  [-105.0, -39.5],
  [-95.0, -35.5],
  [-77.0, -23.5],
  [-61.0, -4.5],
  [-48.0, 8.0],
  [-36.5, 19.5],
  [-28.0, 26.5],
  [-16.0, 31.0],
  [-8.9, 44.7],
  [4.6, 58.4],
  [20.2, 65.5],
  [40.0, 66.0],
  [62.0, 56.0],
  [82.0, 42.0],
  [95.0, 33.5],
  [103.77, 27.64] // Exact GPS confluence: 43°34'41.77"N 2°06'57.13"E
];
estateGroup.add(createDrapedRibbon(ruisseauPts, 1.6, 0.15, matStream, 2.5, true));

// B) Wide deep-blue river "Le Sor" (9.5 m wide level water ribbon — 100% pure river blue, zero terrain/dirt bleed!)
const leSorPts = [
  [117.5, 108.9],
  [111.7, 90.5],
  [108.2, 82.4],
  [104.1, 73.6],
  [102.7, 69.1],
  [103.4, 63.5],
  [103.2, 58.0],
  [101.2, 36.4],
  [103.77, 27.64], // Confluence with Ruisseau
  [110.4, 29.8],
  [119.1, 28.2],
  [138.1, 27.8],
  [149.9, 28.9],
  [164.7, 34.7],
  [191.0, 46.8]
];
estateGroup.add(createDrapedRibbon(leSorPts, 9.5, 0.35, matRiverSor, 2.5, true));

// Subtle water labels to clearly distinguish "Ruisseau" vs "Le Sor"
function createWaterLabel(text, bgColor) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 68;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgColor;
  ctx.strokeStyle = '#d7eef5';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(6, 6, 244, 56, 28);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 26px Plus Jakarta Sans, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 35);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
  sp.scale.set(13.5, 3.6, 1);
  return sp;
}
const lblRuisseau = createWaterLabel(isEn ? 'Stream' : 'Ruisseau', 'rgba(72, 118, 128, 0.86)');
lblRuisseau.position.set(42, getElevation(42, 65) + 4.5, 65);
const lblSor = createWaterLabel(isEn ? 'Le Sor River' : 'Rivière Le Sor', 'rgba(24, 76, 104, 0.90)');
lblSor.position.set(118, getElevation(118, 31) + 6.0, 31);
estateGroup.add(lblRuisseau, lblSor);

// 5. CHEMIN DE FONTGUITARD (CONNECTED FLUSH TO ROUTE DE SÉMALENS AT [-97.5, -45.8] -> PORTAIL!)
const cheminPts = [
  [-97.5, -45.8],
  [-91.57, -42.43],
  [-72.53, -30.08],
  [-55.08, -9.73],
  [-42.06, 2.64],
  [-31.31, 13.44],
  GATES_POS
];
estateGroup.add(createDrapedRibbon(cheminPts, 3.8, 0.12, matLane, 2.5));

// Straight fence lined with laurel vegetation along the NE side of Chemin de Fontguitard:
// Starts directly at the stone wall ("muret") 43°34'43.57"N 2°06'50.77"E ([-38.73, -27.94])
// and runs in a STRAIGHT LINE to Route de Sémalens 43°34'44.15"N 2°06'48.47"E ([-90.25, -45.84]).
const cheminNeFencePts = [
  [-38.73, -27.94],
  [-90.25, -45.84]
];
estateGroup.add(createDrapedFence(cheminNeFencePts));
estateGroup.add(createDrapedHedge([
  [-38.2, -28.9],
  [-89.5, -46.7]
], 2.35, 1.35));

// Neighbor easement driveway ("servitude de passage") passing OVER the Ruisseau culvert (yOffset = 0.27 > 0.15)!
const servitudePts = [
  [-55.08, -9.73],
  [-65.5, -5.2],
  [-76.5, 4.5]
];
estateGroup.add(createDrapedRibbon(servitudePts, 3.0, 0.27, matLane, 2.0));

// Agricultural track joining the northern edge of the château park (43°34'46.07"N 2°06'54.21"E)
const agriTrackPts = [
  [34.91, -104.7],
  [38.36, -105.1],
  [44.5, -96.5],
  [50.5, -87.0]
];
estateGroup.add(createDrapedRibbon(agriTrackPts, 3.0, 0.11, matTrack, 2.5));

// 6. CHÂTEAU PORTAIL (2014 GPS: [-26.16, 18.69]) — CYLINDRICAL STONE PILLARS, OFF-WHITE PANELLED GATES & MURET RAILINGS
const gatesGroup = new THREE.Group();
const gatesY = getElevation(GATES_POS[0], GATES_POS[1]);
gatesGroup.position.set(GATES_POS[0], gatesY, GATES_POS[1]);
// Align portail pillars strictly along the same axis as the fixed railing along the laurel hedge ([-15.73, 5.21] -> [-23.80, 16.32])
const hedgeAxisAngle = Math.atan2(-23.80 - (-15.73), 16.32 - 5.21); // SW direction along fence
const driveAngleSE = hedgeAxisAngle + Math.PI / 2; // Perpendicular to fence line (facing SE through portail)
gatesGroup.rotation.y = driveAngleSE;

const matGateIron = new THREE.MeshStandardMaterial({ color: '#dddcd2', roughness: 0.65, metalness: 0.25 });
const matGateDark = new THREE.MeshStandardMaterial({ color: '#393d37', roughness: 0.72, metalness: 0.35 });
const matPillarStone = new THREE.MeshStandardMaterial({ color: '#b5afa0', roughness: 0.90 });

// Two tall weathered CYLINDRICAL stone pillars with stepped circular moulded capitals (matching gate photo!)
for (const px of [-2.45, 2.45]) {
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.52, 0.35, 18), matPillarStone);
  plinth.position.set(px, 0.17, 0);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 2.55, 18), matPillarStone);
  shaft.position.set(px, 1.58, 0);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.45, 0.16, 18), matPillarStone);
  neck.position.set(px, 2.92, 0);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.52, 0.22, 18), matPillarStone);
  cap.position.set(px, 3.10, 0);
  cap.castShadow = true;
  gatesGroup.add(plinth, shaft, neck, cap);
}

// Two wide-open off-white wrought-iron gate leaves: solid lower kick panel + central rosette + spearhead pickets
for (const side of [-1, 1]) {
  const leaf = new THREE.Group();
  leaf.position.set(side * 2.02, 0, 0);
  leaf.rotation.y = side * 1.42; // Swung wide open (~81° inward) along cleared entrance
  const leafW = 1.92;
  // Outer vertical frame stiles
  for (const fx of [0, -side * leafW]) {
    const stile = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.38, 0.06), matGateIron);
    stile.position.set(fx, 1.24, 0);
    leaf.add(stile);
  }
  // Solid sheet-iron lower kick panel ("soubassement plein") with dark trim & central cast-iron rosette
  const kickPanel = new THREE.Mesh(new THREE.BoxGeometry(leafW - 0.04, 0.96, 0.04), matGateIron);
  kickPanel.position.set(-side * (leafW / 2), 0.56, 0);
  kickPanel.castShadow = true;
  const kickTrim = new THREE.Mesh(new THREE.BoxGeometry(leafW - 0.22, 0.78, 0.052), matGateDark);
  kickTrim.position.set(-side * (leafW / 2), 0.56, 0);
  const kickInner = new THREE.Mesh(new THREE.BoxGeometry(leafW - 0.30, 0.70, 0.058), matGateIron);
  kickInner.position.set(-side * (leafW / 2), 0.56, 0);
  const rosette = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 10), matGateDark);
  rosette.rotation.x = Math.PI / 2;
  rosette.position.set(-side * (leafW / 2), 0.56, 0);
  leaf.add(kickPanel, kickTrim, kickInner, rosette);

  // Horizontal mid & top rails
  for (const ry of [1.06, 2.16]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.06, 0.055), matGateIron);
    rail.position.set(-side * (leafW / 2), ry, 0);
    leaf.add(rail);
  }
  // Vertical wrought-iron pickets topped with pointed spearhead finials ("fers de lance")
  const picketCount = 8;
  for (let b = 0; b < picketCount; b++) {
    const bx = -side * (0.16 + (b * (leafW - 0.32)) / (picketCount - 1));
    const picket = new THREE.Mesh(new THREE.BoxGeometry(0.036, 1.30, 0.036), matGateIron);
    picket.position.set(bx, 1.71, 0);
    const spear = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.15, 4), matGateIron);
    spear.position.set(bx, 2.43, 0);
    leaf.add(picket, spear);
  }
  gatesGroup.add(leaf);
}
estateGroup.add(gatesGroup);

// Low weathered stone dwarf wall ("muret") topped with vertical wrought-iron railings flanking both sides of the portail!
function createMuretRailing(points) {
  const g = new THREE.Group();
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, z0] = points[i];
    const [x1, z1] = points[i + 1];
    const dist = Math.hypot(x1 - x0, z1 - z0);
    const angle = Math.atan2(x1 - x0, z1 - z0);
    const segs = Math.max(1, Math.ceil(dist / 3.0));
    for (let s = 0; s < segs; s++) {
      const t0 = s / segs, t1 = (s + 1) / segs;
      const ax = x0 + (x1 - x0) * t0, az = z0 + (z1 - z0) * t0;
      const bx = x0 + (x1 - x0) * t1, bz = z0 + (z1 - z0) * t1;
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      const my = getElevation(mx, mz);
      const len = Math.hypot(bx - ax, bz - az);

      // Low stone dwarf wall + coping (~0.92 m high)
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.92, len + 0.05), matPillarStone);
      wall.position.set(mx, my + 0.44, mz);
      wall.rotation.y = angle;
      wall.castShadow = true;
      wall.receiveShadow = true;
      const coping = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.09, len + 0.08), matStoneTrim);
      coping.position.set(mx, my + 0.93, mz);
      coping.rotation.y = angle;
      g.add(wall, coping);

      // Wrought-iron railing rails & vertical pickets on top of the muret (from +0.97 m to +2.22 m)
      const railGrp = new THREE.Group();
      railGrp.position.set(mx, my + 0.97, mz);
      railGrp.rotation.y = angle;
      for (const ry of [0.12, 1.12]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, len), matGateDark);
        rail.position.set(0, ry, 0);
        railGrp.add(rail);
      }
      const pCount = Math.max(3, Math.floor(len / 0.24));
      for (let p = 0; p < pCount; p++) {
        const pz = -len / 2 + ((p + 0.5) * len) / pCount;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 1.24, 0.032), matGateDark);
        bar.position.set(0, 0.62, pz);
        railGrp.add(bar);
      }
      g.add(railGrp);
    }
  }
  return g;
}

// Fixed wrought-iron railings on low stone murets on BOTH sides of the portail, strictly on the SAME straight line:
// NE railing glued flush along the SE face of the rectangular laurel hedge [-15.73, 5.21] -> [-23.80, 16.32] -> NE pillar
// SW railing continues the exact same straight axis from SW pillar toward the stream and stops cleanly BEFORE the stream!
const fixedFenceNEPts = [
  [-24.72, 16.71],
  [-23.80, 16.32],
  [-15.73, 5.21]
];
const fixedFenceSWPts = [
  [-27.60, 20.67],
  [-29.35, 23.08]
];
estateGroup.add(createMuretRailing(fixedFenceNEPts));
estateGroup.add(createMuretRailing(fixedFenceSWPts));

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
// Rectangular laurel hedge #1 in front of the gates — exact GPS rectangle (7.7 m x 13.6 m):
// [-22.35, 0.17] -> [-16.30, 4.80] -> [-24.37, 15.91] -> [-30.42, 10.97]
estateGroup.add(createDrapedHedge([
  [-22.35, 0.17],
  [-16.30, 4.80],
  [-24.37, 15.91],
  [-30.42, 10.97],
  [-22.35, 0.17]
], 2.2, 1.15));

// Interior laurel hedge inside the drying-yard enclosure (43°34'42.34"N 2°06'51.37"E -> 43°34'42.47"N 2°06'51.50"E):
estateGroup.add(createDrapedHedge([
  [-25.26, 10.05],
  [-22.35, 6.03]
], 2.0, 0.95));

// Two umbrella-style rotary clotheslines ("étendoirs à linge type parapluie"):
// #1 at exact GPS 43°34'42.40"N 2°06'51.59"E ([-20.33, 8.20]) + #2 to its NE ([-18.85, 5.55])
const matDryerMetal = new THREE.MeshStandardMaterial({ color: '#b7bec2', roughness: 0.35, metalness: 0.72 });
const matDryerLine = new THREE.LineBasicMaterial({ color: '#f3f1ec' });
function createRotaryClothesline(x, z) {
  const g = new THREE.Group();
  g.position.set(x, getElevation(x, z), z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 2.08, 8), matDryerMetal);
  pole.position.y = 1.04;
  pole.castShadow = true;
  g.add(pole);
  const armR = 1.32;
  const hubY = 1.46;
  const tipY = 1.98;
  const armLen = Math.hypot(armR, tipY - hubY);
  const armTilt = Math.atan2(armR, tipY - hubY);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const armGrp = new THREE.Group();
    armGrp.rotation.y = a;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, armLen, 6), matDryerMetal);
    arm.position.set(armR / 2, (hubY + tipY) / 2, 0);
    arm.rotation.z = -armTilt;
    arm.castShadow = true;
    // Lower diagonal support strut
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.62, 6), matDryerMetal);
    strut.position.set(0.28, 1.36, 0);
    strut.rotation.z = -0.82;
    armGrp.add(arm, strut);
    g.add(armGrp);
  }
  // 4 concentric square washing-line loops stretched between the 4 umbrella arms
  for (const frac of [0.42, 0.62, 0.81, 0.98]) {
    const r = armR * frac;
    const ly = hubY + (tipY - hubY) * frac;
    const pts = [];
    for (let i = 0; i <= 4; i++) {
      const a = ((i % 4) * Math.PI) / 2 + Math.PI / 4;
      pts.push(new THREE.Vector3(Math.cos(a) * r, ly, Math.sin(a) * r));
    }
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), matDryerLine));
  }
  return g;
}
estateGroup.add(createRotaryClothesline(-20.33, 8.20));
estateGroup.add(createRotaryClothesline(-18.85, 5.55));

// Second enclosed hedge (laurel?) NW of the annexes / near Chemin de Fontguitard — exact 5 GPS corners:
// [-34.00, -18.35] -> [-36.46, -19.90] -> [-42.06, -13.72] -> [-33.55, -7.55] -> [-29.97, -12.49]
estateGroup.add(createDrapedHedge([
  [-34.00, -18.35],
  [-36.46, -19.90],
  [-42.06, -13.72],
  [-33.55, -7.55],
  [-29.97, -12.49],
  [-34.00, -18.35]
], 2.1, 1.1));

// Two rear hedges behind the gîtes (NE side) separating the gardens of the two gîtes!
estateGroup.add(createDrapedHedge([[-10.03, -20.21], [-6.67, -24.22]], 1.75, 0.85));
estateGroup.add(createDrapedHedge([[-5.33, -17.43], [-1.74, -22.67]], 1.75, 0.85));

// Laurel hedge on the NE kitchen-side lawn, starting cleanly between the kitchen glass door (lz=-2.70) and WC0 window (lz=-4.85) and running outward toward NE
estateGroup.add(createDrapedHedge([[-0.79, -9.19], [2.91, -14.22]], 1.65, 0.85));

// Hedge on the NE side of the roundabout (43°34'42.62"N 2°06'52.96"E -> 43°34'42.51"N 2°06'53.45"E)
estateGroup.add(createDrapedHedge([[10.35, 1.4], [21.33, 4.8]], 1.85, 1.0));

// Small garden path bordered on BOTH sides (East/SE & West/NW) by hedges (43°34'42.59"N 2°06'53.52"E -> 43°34'42.98"N 2°06'54.01"E)
const smallGardenPathPts = [
  [22.9, 2.33],
  [33.88, -9.71]
];
estateGroup.add(createDrapedRibbon(smallGardenPathPts, 1.8, 0.12, matDirt, 2.0));
estateGroup.add(createDrapedHedge([[24.1, 3.4], [35.1, -8.6]], 1.7, 0.85));     // East / SE side hedge
estateGroup.add(createDrapedHedge([[21.7, 1.23], [32.68, -10.81]], 1.7, 0.85)); // West / NW side hedge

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
  [-1.05, 0.72, 0.62, true], [1.0, 0.78, 0.70, false],
  [0.88, -0.88, 0.60, true], [-0.92, -0.82, 0.68, false], [0.1, 1.3, 0.50, true], [0, -1.15, 0.55, false]
];
for (const [px, pz, s, isFlower] of islandPlants) {
  const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 1), isFlower ? matFlower : matShrub);
  bush.scale.set(1.1, 0.85, 1.1);
  bush.position.set(ROUNDABOUT_POS[0] + px, rbY + 0.30 + s * 0.5, ROUNDABOUT_POS[1] + pz);
  bush.castShadow = true;
  estateGroup.add(bush);
}

// Two concrete columns standing inside the central planted flowerbed of the roundabout
const rbColsGrp = new THREE.Group();
rbColsGrp.position.set(ROUNDABOUT_POS[0], rbY + 0.32, ROUNDABOUT_POS[1]);
rbColsGrp.rotation.y = AXIS_ANGLE;
const matConcreteCol = new THREE.MeshStandardMaterial({ color: '#b4b2ac', roughness: 0.88 });
for (const cx of [-0.85, 0.85]) {
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.46), matConcreteCol);
  base.position.set(cx, 0.08, 0);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 1.85, 14), matConcreteCol);
  shaft.position.set(cx, 1.06, 0);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.42), matConcreteCol);
  cap.position.set(cx, 2.04, 0);
  cap.castShadow = true;
  // Classic stone garden urn ("vasque en pierre") topping each roundabout column (matching videos V04/V05!)
  const urnFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 0.16, 12), matStoneTrim);
  urnFoot.position.set(cx, 2.19, 0);
  const urnBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.11, 0.24, 14), matStoneTrim);
  urnBowl.position.set(cx, 2.38, 0);
  urnBowl.castShadow = true;
  rbColsGrp.add(base, shaft, cap, urnFoot, urnBowl);
}
estateGroup.add(rbColsGrp);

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
// (Garage double door is placed flush on the exact SW facade of annex 0183 in section 9 below, shifted SE toward the château & lowered below the 1st-floor windows!)

// (Ground-floor gîte entrance door is included cleanly among the 3 flush doors left of the garage on the SW annex facade below)

// Sunken ground-level circular stone basin ("bassin circulaire enfoncé dans le sol", no raised wall!) at GPS [21.11, -9.71]
const fountainGroup = new THREE.Group();
fountainGroup.position.set(FOUNTAIN_POS[0], getElevation(FOUNTAIN_POS[0], FOUNTAIN_POS[1]), FOUNTAIN_POS[1]);
// Flat stone coping ring flush with the lawn (no wall rising above ground)
const fFlushRim = new THREE.Mesh(new THREE.RingGeometry(1.72, 2.08, 28), matStoneRuin);
fFlushRim.rotation.x = -Math.PI / 2;
fFlushRim.position.y = 0.08;
fFlushRim.receiveShadow = true;
// Dark recessed inner vertical shadow ring + mossy sunken basin interior
const fShadowBand = new THREE.Mesh(
  new THREE.RingGeometry(1.48, 1.73, 28),
  new THREE.MeshStandardMaterial({ color: '#3b3c35', roughness: 0.95 })
);
fShadowBand.rotation.x = -Math.PI / 2;
fShadowBand.position.y = 0.075;
const fBasinFloor = new THREE.Mesh(
  new THREE.CircleGeometry(1.50, 26),
  new THREE.MeshStandardMaterial({ color: '#45584a', roughness: 0.52 })
);
fBasinFloor.rotation.x = -Math.PI / 2;
fBasinFloor.position.y = 0.07;
fountainGroup.add(fFlushRim, fShadowBand, fBasinFloor);
estateGroup.add(fountainGroup);

// =========================================================================
// 9. ATTACHED ORANGE-ROOFED ANNEXES / GÎTES (PARCEL 0183 — LOWER & FLATTER TARN CANAL-TILE ROOF)
//    Ridge sits cleanly below the 3 rear arched dormers of the château!
// =========================================================================
const annexY = getElevation(-16, -12) - 0.6;
// Raise annex eaves cleanly up to meet the château's rear roof slope right beneath the 3 rear mansard dormers (centralH = 6.50)!
const annexH = ((CHATEAU_Y - 0.15) + 6.25) - annexY;
const annexPitch = 0.22; // Gentle Occitanie canal-tile pitch (~12.6°), ridge +1.62 m above eaves
// Align the IGN annex flush against BOTH the château's NW rear wall (zero gap!) and its NE wall (coplanar, never obscuring NE windows!)
const seDirX = Math.sin(AXIS_ANGLE);
const seDirZ = Math.cos(AXIS_ANGLE);
const neDirX = Math.cos(AXIS_ANGLE);
const neDirZ = -Math.sin(AXIS_ANGLE);
const annexRingFlush = GEO_DATA.annexRing.map(([x, z], idx) => {
  let nx = x, nz = z;
  if (idx === 3 || idx === 4) { nx += seDirX * 0.95; nz += seDirZ * 0.95; } // Join flush against NW wall
  if (idx === 0 || idx === 1 || idx === 4 || idx === 5) { nx -= neDirX * 1.40; nz -= neDirZ * 1.40; } // Flush with NE wall
  return [nx, nz];
});
const annexBody = createExtrudedPolygon(annexRingFlush, annexH, annexY, matStone);
estateGroup.add(annexBody);

// Helper: place flush ground-floor doors & 1st-floor shuttered windows along an annex facade segment p0 -> p1
function addAnnexFacadeOpenings(p0, p1, doorTs, winTs) {
  const [x0, z0] = p0;
  const [x1, z1] = p1;
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  // Outward normal for clockwise annexRingFlush vertices: (-dz/len, +dx/len)
  const nx = -dz / len;
  const nz = dx / len;
  const rotY = Math.atan2(nx, nz);

  for (const t of doorTs) {
    const px = x0 + dx * t + nx * 0.04;
    const pz = z0 + dz * t + nz * 0.04;
    const py = getElevation(px, pz);
    const dGrp = new THREE.Group();
    dGrp.position.set(px, py, pz);
    dGrp.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.22, 0.16), matStoneTrim);
    frame.position.y = 1.11;
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.08, 0.20), matWood);
    leaf.position.set(0, 1.04, 0.02);
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.14, 0.44), matStoneTrim);
    step.position.set(0, 0.07, 0.18);
    dGrp.add(frame, leaf, step);
    estateGroup.add(dGrp);
  }

  for (const t of winTs) {
    const px = x0 + dx * t + nx * 0.05;
    const pz = z0 + dz * t + nz * 0.05;
    const win = createFrenchWindow(0.94, 1.38, false);
    win.position.set(px, annexY + annexH - 1.50, pz);
    win.rotation.y = rotY;
    estateGroup.add(win);
  }
}

// SW ("face sud") annex facade modeled directly from real photos (WhatsApp 16.25.04 & 16.25.04 b):
// Reading left (NW, t=0) -> right (SE toward château, t=1):
//   - Far-NW bay (t=0.14): 3rd ground-floor door + 1st-floor brown-wood window
//   - Gîte 2 (left of Gîte 1, centered t=0.42): crimson-red door flanked by 2 low dark-wood multi-pane windows,
//     2 matching brown-wood 1st-floor windows (no shutters) directly above, small square attic vent, zinc downspout at t=0.56
//   - Gîte 1 (above garage, t=0.66..0.90): narrow dark entrance door (t=0.66) + tiny window (t=0.705) + white-framed 1st-floor window (t=0.68),
//     stone-lintel garage opening (t=0.80), and TWO arched 1st-floor windows with brown louvered shutters (t=0.80 & t=0.90)!
{
  const [x0, z0] = annexRingFlush[2];
  const [x1, z1] = annexRingFlush[3];
  const dx = x1 - x0, dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  const nx = -dz / len, nz = dx / len;
  const rotY = Math.atan2(nx, nz);

  const matRedDoor = new THREE.MeshStandardMaterial({ color: '#9c1b24', roughness: 0.58 });
  const matDarkWood = new THREE.MeshStandardMaterial({ color: '#4a3222', roughness: 0.72 });
  const matBrownShutter = new THREE.MeshStandardMaterial({ color: '#5c3d2e', roughness: 0.78 });
  const matDarkRecess = new THREE.MeshStandardMaterial({ color: '#1b1d1c', roughness: 0.95 });

  function placeOnSwWall(t, yWorld, outOffset = 0.04) {
    const px = x0 + dx * t + nx * outOffset;
    const pz = z0 + dz * t + nz * outOffset;
    const g = new THREE.Group();
    g.position.set(px, yWorld, pz);
    g.rotation.y = rotY;
    estateGroup.add(g);
    return g;
  }

  function swGroundY(t) {
    return getElevation(x0 + dx * t, z0 + dz * t);
  }

  // Helper: brown-wood casement window (no shutters), as seen on Gîte 2
  function addBrownWoodWindow(t, yCenter, w, h) {
    const g = placeOnSwWall(t, yCenter, 0.05);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, h + 0.12, 0.12), matDarkWood);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w - 0.06, h - 0.08, 0.14), matGlass);
    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.05, h - 0.04, 0.16), matDarkWood);
    const mullionH = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, 0.05, 0.16), matDarkWood);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, 0.08, 0.22), matStoneTrim);
    sill.position.set(0, -h / 2 - 0.06, 0.05);
    g.add(frame, glass, mullionV, mullionH, sill);
  }

  // Helper: small arched 1st-floor window with rounded semicircular top & brown wooden shutter (flush on wall!)
  function addArchedShutteredWindow(t, yCenter) {
    const g = placeOnSwWall(t, yCenter, 0.02);
    const w = 0.68, h = 0.76, r = w / 2;
    function makeArchMesh(hw, hh, depth, mat, zOff) {
      const sh = new THREE.Shape();
      sh.moveTo(-hw, -hh / 2);
      sh.lineTo(hw, -hh / 2);
      sh.lineTo(hw, hh / 2);
      sh.absarc(0, hh / 2, hw, 0, Math.PI, false);
      sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 16 });
      const m = new THREE.Mesh(geo, mat);
      m.position.z = zOff;
      return m;
    }
    const trimArch = makeArchMesh(r + 0.09, h, 0.09, matStoneTrim, 0.0);
    const paneArch = makeArchMesh(r - 0.04, h - 0.04, 0.11, matGlass, 0.01);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.28, 0.09, 0.20), matStoneTrim);
    sill.position.set(0, -h / 2 - 0.05, 0.06);
    // Open brown louvered wooden shutter beside the arched window
    const shL = new THREE.Mesh(new THREE.BoxGeometry(0.38, h + r * 0.75, 0.05), matBrownShutter);
    shL.position.set(-(w / 2 + 0.26), r * 0.32, 0.07);
    g.add(trimArch, paneArch, sill, shL);
  }

  // 1) Far-NW bay (t = 0.14): 3rd door + 1st-floor window
  {
    const d = placeOnSwWall(0.14, swGroundY(0.14), 0.04);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(1.16, 2.15, 0.16), matStoneTrim);
    fr.position.y = 1.075;
    const lf = new THREE.Mesh(new THREE.BoxGeometry(0.94, 2.02, 0.20), matWood);
    lf.position.set(0, 1.01, 0.02);
    d.add(fr, lf);
    addBrownWoodWindow(0.14, annexY + annexH - 1.55, 0.92, 1.28);
  }

  // 2) Gîte 2 (left of Gîte 1, centered t = 0.42): crimson-red door + 2 flanking low ground-floor windows + 2 1st-floor windows + attic vent
  {
    const py = swGroundY(0.42);
    const d = placeOnSwWall(0.42, py, 0.04);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.24, 0.20), matStoneTrim);
    lintel.position.set(0, 2.16, 0.02);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.12, 0.16), matStoneTrim);
    fr.position.y = 1.06;
    const redLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.98, 2.04, 0.20), matRedDoor);
    redLeaf.position.set(0, 1.02, 0.02);
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.10, 0.42), matStoneTrim);
    step.position.set(0, 0.05, 0.18);
    d.add(lintel, fr, redLeaf, step);

    // Two wide low dark-wood ground-floor windows flanking the red door
    addBrownWoodWindow(0.34, py + 1.48, 1.22, 1.02);
    addBrownWoodWindow(0.50, py + 1.48, 1.22, 1.02);

    // Two tall brown-wood 1st-floor windows directly above (matching WhatsApp 16.25.04 b proportions under eaves)
    addBrownWoodWindow(0.34, annexY + annexH - 1.55, 0.94, 1.32);
    addBrownWoodWindow(0.50, annexY + annexH - 1.55, 0.94, 1.32);

    // Small square attic vent centered directly under the eaves above the red door
    const vent = placeOnSwWall(0.42, annexY + annexH - 0.48, 0.04);
    vent.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.12), matDarkRecess));
  }

  // Vertical zinc rainwater downspout between Gîte 2 and Gîte 1 (t = 0.56)
  {
    const ds = placeOnSwWall(0.56, annexY + annexH / 2, 0.09);
    ds.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, annexH, 8), matZinc));
  }

  // 3) Gîte 1 (above garage, t = 0.66 .. 0.90):
  //   - Narrow dark gîte entrance door (t = 0.66) + tiny stone-framed window beside it (t = 0.705)
  {
    const py = swGroundY(0.66);
    const d = placeOnSwWall(0.66, py, 0.04);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(1.10, 2.08, 0.16), matStoneTrim);
    fr.position.y = 1.04;
    const opening = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.98, 0.20), matDarkRecess);
    opening.position.set(0, 0.99, 0.02);
    d.add(fr, opening);

    const tinyWin = placeOnSwWall(0.705, py + 1.55, 0.05);
    tinyWin.add(
      new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.12), matStoneTrim),
      new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.15), matDarkRecess)
    );
  }

  //   - 1st-floor white-framed multi-pane window with stone surround (t = 0.68, no shutters)
  {
    const wGrp = placeOnSwWall(0.68, annexY + annexH - 1.48, 0.05);
    const surround = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.28, 0.12), matStoneTrim);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.02, 0.14), matGlass);
    const mv = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.02, 0.16), matShutter);
    const mh = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.05, 0.16), matShutter);
    wGrp.add(surround, glass, mv, mh);
  }

  //   - Wide stone-lintel garage opening (t = 0.80, cleanly below the arched windows!)
  {
    const py = swGroundY(0.80);
    const gGrp = placeOnSwWall(0.80, py, 0.04);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.28, 0.20), matStoneTrim);
    lintel.position.set(0, 2.18, 0.02);
    const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.08, 0.18), matStoneTrim);
    jambL.position.set(-1.32, 1.04, 0.02);
    const jambR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.08, 0.18), matStoneTrim);
    jambR.position.set(1.32, 1.04, 0.02);
    const garBay = new THREE.Mesh(new THREE.BoxGeometry(2.44, 2.06, 0.18), matDarkRecess);
    garBay.position.set(0, 1.03, 0.01);
    gGrp.add(lintel, jambL, jambR, garBay);
  }

  //   - TWO small arched 1st-floor windows with brown louvered wooden shutters (t = 0.80 above garage & t = 0.90 near château)
  addArchedShutteredWindow(0.80, annexY + annexH - 1.72);
  addArchedShutteredWindow(0.90, annexY + annexH - 1.72);
}

// NE ("face nord-est") annex facade (continuous straight wall from SE [-2.93,-9.89] -> NW [-24.43,-24.71]):
//   - 3 ground-floor doors + 6 first-floor shuttered windows evenly distributed along the NE facade
addAnnexFacadeOpenings(
  annexRingFlush[4],
  annexRingFlush[1],
  [0.22, 0.50, 0.78],
  [0.12, 0.27, 0.42, 0.58, 0.73, 0.88]
);

// Derive roof center, orientation, width & length directly from the 4 corners of annexRingFlush so walls & roof align to the centimeter!
const annexCorners = [annexRingFlush[1], annexRingFlush[2], annexRingFlush[3], annexRingFlush[4]];
const annexCx = annexCorners.reduce((s, p) => s + p[0], 0) / 4;
const annexCz = annexCorners.reduce((s, p) => s + p[1], 0) / 4;
const annexSwAng = Math.atan2(annexRingFlush[3][0] - annexRingFlush[2][0], annexRingFlush[3][1] - annexRingFlush[2][1]);
const annexNeAng = Math.atan2(annexRingFlush[4][0] - annexRingFlush[1][0], annexRingFlush[4][1] - annexRingFlush[1][1]);
const annexAngle = (annexSwAng + annexNeAng) / 2;
const annexHalfW = 6.73; // exact half-width of annexRingFlush in its own axis
const annexEaveRun = annexHalfW + 0.38; // 7.11 m horizontal run per slope (38 cm eaves overhang on SW & NE)
const annexSlopeLen = annexEaveRun / Math.cos(annexPitch);
const annexRidgeH = annexHalfW * Math.tan(annexPitch); // ~1.51 m above eaves
const annexRoofLen = 26.55; // covers full 26.38 m length + 36 cm NW gable overhang & stops flush at château NW wall (clear of neFirstWin!)
const annexRoofZOff = -0.32;

const annexRoofGroup = new THREE.Group();
annexRoofGroup.position.set(annexCx, annexY + annexH, annexCz);
annexRoofGroup.rotation.y = annexAngle;
const zMin = annexRoofZOff - annexRoofLen / 2; // -13.595 (NW croupe overhang)
const zMax = annexRoofZOff + annexRoofLen / 2; // +12.955 (SE edge flush at château NW wall)
const zY = zMax - 5.20;                        // +7.755 (SE Y-junction where ridge stops above large central pillar!)
const zYNW = zMin + 5.20;                      // -8.395 (Symmetrical NW Y-junction!)
const eaveDrop = annexRidgeH - annexEaveRun * Math.tan(annexPitch); // ~-0.085 m at eaves overhang

// Helper: solid thick terracotta roof face (works for 4-vertex trapezoids & 3-vertex croupe triangles)
function makeAnnexRoofFace(pts, thick = 0.24) {
  const vs = pts.map((p) => new THREE.Vector3(...p));
  const e1 = new THREE.Vector3().subVectors(vs[1], vs[0]);
  const e2 = new THREE.Vector3().subVectors(vs[vs.length - 1], vs[0]);
  const n = new THREE.Vector3().crossVectors(e1, e2).normalize();
  if (n.y < 0) n.negate();
  const top = vs.map((v) => v.clone().addScaledVector(n, thick));
  const bot = vs.map((v) => v.clone());
  const pos = [];
  const pushTri = (a, b, c) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  for (let i = 1; i < vs.length - 1; i++) {
    pushTri(top[0], top[i], top[i + 1]);
    pushTri(bot[0], bot[i + 1], bot[i]);
  }
  for (let i = 0; i < vs.length; i++) {
    const j = (i + 1) % vs.length;
    pushTri(top[i], bot[i], bot[j]);
    pushTri(top[i], bot[j], top[j]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, matTile);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// 4-slope double-hipped terracotta roof:
//   - Intact SE croupe + central SW & NE slopes down to zCollapse = -7.80
//   - Entire NW end (z in [zMin .. zCollapse]) COLLAPSED across the full width: dark open-sky interior, snapped rafters & debris!
const zCollapse = -7.80;
const annexRoofSW = makeAnnexRoofFace([
  [-annexEaveRun, eaveDrop, zCollapse],
  [-annexEaveRun, eaveDrop, zMax],
  [0, annexRidgeH, zY],
  [0, annexRidgeH, zCollapse]
]);
const annexRoofNE = makeAnnexRoofFace([
  [0, annexRidgeH, zCollapse],
  [0, annexRidgeH, zY],
  [annexEaveRun, eaveDrop, zMax],
  [annexEaveRun, eaveDrop, zCollapse]
]);
const annexRoofCroupeSE = makeAnnexRoofFace([
  [-annexEaveRun, eaveDrop, zMax],
  [annexEaveRun, eaveDrop, zMax],
  [0, annexRidgeH, zY]
]);
annexRoofGroup.add(annexRoofCroupeSE);

// Full-width collapsed NW end (z in [zMin .. zCollapse]): dark open attic void + broken sagging rafters & hip beams + fallen tile rubble
{
  const cLen = zCollapse - (zMin + 0.38);
  const cMidZ = (zCollapse + zMin + 0.38) / 2;
  const matCollapseVoid = new THREE.MeshStandardMaterial({ color: '#24201c', roughness: 0.98 });
  const matBrokenTimber = new THREE.MeshStandardMaterial({ color: '#5c4632', roughness: 0.92 });
  const matRubbleTile = new THREE.MeshStandardMaterial({ color: '#8f472a', roughness: 0.95 });

  // Dark collapsed interior void sitting cleanly ABOVE annexBody's flat top face (y = 0)
  const voidFloor = new THREE.Mesh(new THREE.BoxGeometry(annexHalfW * 2 - 0.72, 0.08, cLen - 0.20), matCollapseVoid);
  voidFloor.position.set(0, 0.04, cMidZ);
  annexRoofGroup.add(voidFloor);

  // Stone wall-top parapet rim framing the open collapsed NW end (SW, NE, NW walls)
  const rimH = 0.28;
  const rimSW = new THREE.Mesh(new THREE.BoxGeometry(0.42, rimH, cLen + 0.10), matStone);
  rimSW.position.set(-annexHalfW + 0.21, rimH / 2, cMidZ);
  const rimNE = new THREE.Mesh(new THREE.BoxGeometry(0.42, rimH, cLen + 0.10), matStone);
  rimNE.position.set(annexHalfW - 0.21, rimH / 2, cMidZ);
  const rimNW = new THREE.Mesh(new THREE.BoxGeometry(annexHalfW * 2, rimH, 0.42), matStone);
  rimNW.position.set(0, rimH / 2, zMin + 0.56);
  annexRoofGroup.add(rimSW, rimNE, rimNW);

  // Remaining snapped ridge stub + 2 broken sagging NW hip beams (showing original symmetrical Y-hip geometry!)
  const addBrokenBeam = (p0, p1, r = 0.09) => {
    const v0 = new THREE.Vector3(...p0), v1 = new THREE.Vector3(...p1);
    const d = new THREE.Vector3().subVectors(v1, v0);
    const m = new THREE.Mesh(new THREE.BoxGeometry(r * 2, r * 2, d.length()), matBrokenTimber);
    m.position.copy(v0).addScaledVector(d, 0.5);
    m.lookAt(v1);
    m.castShadow = true;
    annexRoofGroup.add(m);
  };
  // Broken ridge sagging into the collapse from zCollapse toward zYNW
  addBrokenBeam([0, annexRidgeH + 0.05, zCollapse], [0, 0.42, zYNW - 0.9], 0.10);
  // Broken NW diagonal hip rafters (arêtiers en V effondrés) from NW wall corners sagging inward
  addBrokenBeam([-annexHalfW + 0.25, 0.28, zMin + 0.55], [-1.1, 0.34, zYNW - 0.4], 0.09);
  addBrokenBeam([annexHalfW - 0.25, 0.28, zMin + 0.55], [1.3, 0.38, zYNW - 0.2], 0.09);
  // Snapped cross-rafters / purlins fallen across the full width
  for (const [bx0, by0, bz0, bx1, by1, bz1] of [
    [-annexHalfW + 0.3, 0.26, -9.2, -0.7, 0.44, -8.8],
    [annexHalfW - 0.3, 0.26, -9.4, 0.9, 0.40, -8.9],
    [-annexHalfW + 0.3, 0.24, -10.8, -1.4, 0.18, -10.5],
    [annexHalfW - 0.3, 0.24, -11.0, 1.6, 0.20, -10.6],
    [-3.2, 0.18, -12.0, 3.0, 0.22, -11.4]
  ]) {
    addBrokenBeam([bx0, by0, bz0], [bx1, by1, bz1], 0.065);
  }
  // Scattered fallen terracotta tile rubble inside the collapsed bay
  for (const [rx, rz, rw, rd, rot] of [
    [-3.6, -9.6, 2.6, 1.8, 0.18],
    [2.8, -10.2, 2.8, 2.1, -0.22],
    [-0.6, -11.4, 3.4, 1.6, 0.08],
    [4.1, -12.1, 2.0, 1.4, 0.35],
    [-4.2, -11.9, 2.2, 1.5, -0.15]
  ]) {
    const deb = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.14, rd), matRubbleTile);
    deb.position.set(rx, 0.14, rz);
    deb.rotation.y = rot;
    annexRoofGroup.add(deb);
  }
}

// Main intact ridge tile between zCollapse & zY + 2 intact SE hip ridge tiles (arêtiers en V côté château!)
const ridgeLen = zY - zCollapse;
const annexRidge = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, ridgeLen + 0.10, 8), matTile);
annexRidge.rotation.x = Math.PI / 2;
annexRidge.position.set(0, annexRidgeH + 0.18, (zCollapse + zY) / 2);
for (const side of [-1, 1]) {
  const pA = new THREE.Vector3(0, annexRidgeH + 0.18, zY);
  const pB = new THREE.Vector3(side * annexEaveRun, eaveDrop + 0.18, zMax);
  const dir = new THREE.Vector3().subVectors(pB, pA);
  const hipTile = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, dir.length(), 8), matTile);
  hipTile.position.copy(pA).addScaledVector(dir, 0.5);
  hipTile.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  annexRoofGroup.add(hipTile);
}
// Damaged roof zone on the SE-NE slope near the château (0183):
function createRoofDamagePatch(lx, lz, isNeSlope) {
  const grp = new THREE.Group();
  const slopeAngle = isNeSlope ? -annexPitch : annexPitch;
  const distFromRidge = Math.abs(lx);
  const yOnSlope = annexRidgeH + 0.11 - distFromRidge * Math.tan(annexPitch);
  grp.position.set(lx, yOnSlope, lz);
  grp.rotation.z = slopeAngle;
  const hole = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.28, 4.2),
    new THREE.MeshStandardMaterial({ color: '#3b332d', roughness: 0.96 })
  );
  hole.position.y = 0.06;
  grp.add(hole);
  for (let r = -2; r <= 2; r++) {
    const rafter = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.08, 0.13), matWood);
    rafter.position.set(0, 0.21, r * 0.85);
    grp.add(rafter);
  }
  return grp;
}
const roofDmg1 = createRoofDamagePatch(4.2, 7.2, true);
// Stone/brick chimney stack visible on photo 2 above the zinc downspout (between Gîte 2 and Gîte 1, t ≈ 0.56)
const annexChimney = new THREE.Group();
annexChimney.position.set(-2.35, annexRidgeH - 2.35 * Math.tan(annexPitch) + 0.55, 1.65);
const chimBody = new THREE.Mesh(new THREE.BoxGeometry(0.74, 1.25, 0.58), matStoneRuin);
chimBody.castShadow = true;
const chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.13, 0.72), matStoneTrim);
chimCap.position.y = 0.66;
chimCap.castShadow = true;
annexChimney.add(chimBody, chimCap);
annexRoofGroup.add(annexRoofSW, annexRoofNE, annexRidge, roofDmg1, annexChimney);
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

// Helper: arched stone dormer ("fenêtre mansardée / chien-assis")
function createArchedDormer(isFixedModern = false) {
  const dormer = new THREE.Group();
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
  dormer.add(dBox, dArch, dSlateCap, dGlass);

  if (isFixedModern) {
    // Replaced fixed modern white PVC outer frame (single fixed pane, no opening mullions)
    const pvcFrameT = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.07, 0.12), matShutter);
    pvcFrameT.position.set(0, 0.68, 0.67);
    const pvcFrameB = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.07, 0.12), matShutter);
    pvcFrameB.position.set(0, -0.58, 0.67);
    const pvcFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.30, 0.12), matShutter);
    pvcFrameL.position.set(-0.39, 0.05, 0.67);
    const pvcFrameR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.30, 0.12), matShutter);
    pvcFrameR.position.set(0.39, 0.05, 0.67);
    dormer.add(pvcFrameT, pvcFrameB, pvcFrameL, pvcFrameR);
  } else {
    const dFrameV = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.25, 0.12), matShutter);
    dFrameV.position.set(0, 0.05, 0.67);
    const dFrameH1 = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.035, 0.12), matShutter);
    dFrameH1.position.set(0, 0.25, 0.67);
    const dFrameH2 = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.035, 0.12), matShutter);
    dFrameH2.position.set(0, -0.18, 0.67);
    dormer.add(dFrameV, dFrameH1, dFrameH2);
  }
  return dormer;
}

// 5 symmetrical arched stone dormers on SE front roof slope
for (let i = -2; i <= 2; i++) {
  const dormer = createArchedDormer(false);
  dormer.position.set(i * 2.6, centralH + 1.15, centralD / 2 - 0.55);
  chateau.add(dormer);
}

// 3 arched stone dormers on NW rear roof slope overlooking the orange-roofed annex (0183):
// - SW dormer (i=-1): gives roof access onto the annex roof
// - Center dormer (i=0): replaced fixed modern window (does not open)
// - NE dormer (i=+1): classic mullioned dormer
for (let i = -1; i <= 1; i++) {
  const rearDormer = createArchedDormer(i === 0);
  rearDormer.position.set(i * 4.2, centralH + 1.15, -(centralD / 2 - 0.55));
  rearDormer.rotation.y = Math.PI;
  chateau.add(rearDormer);
}

// 1 arched stone dormer on the NE hipped roof slope (above the cantilevered overhang & round turret, matching NE facade photo!)
const neRoofDormer = createArchedDormer(false);
neRoofDormer.position.set(centralW / 2 - 0.55, centralH + 1.15, -2.15);
neRoofDormer.rotation.y = Math.PI / 2;
chateau.add(neRoofDormer);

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

  // Dressed limestone corner quoins ("chaînes d'angle en pierre de taille" — alternating long & short blocks!)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      for (let q = 0; q < 18; q++) {
        const qy = 0.34 + q * 0.52;
        if (Math.abs(qy - 3.25) < 0.24 || Math.abs(qy - 6.50) < 0.24 || qy > towerH - 0.30) continue;
        const longAlongX = q % 2 === 0;
        const qw = longAlongX ? 0.44 : 0.26;
        const qd = longAlongX ? 0.26 : 0.44;
        const quoin = new THREE.Mesh(new THREE.BoxGeometry(qw, 0.38, qd), matStoneTrim);
        quoin.position.set(sx * (w / 2 - qw / 2 + 0.045), qy, sz * (d / 2 - qd / 2 + 0.045));
        t.add(quoin);
      }
    }
  }

  // Vertical zinc rainwater downspout ("descente d'eau pluviale en zinc") on outer rear corner of each tower
  const dsX = (leftSide ? -1 : 1) * (w / 2 + 0.07);
  const dsZ = -d / 2 + 0.14;
  const dsPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, towerH + 0.10, 8), matZinc);
  dsPipe.position.set(dsX, towerH / 2, dsZ);
  const dsElbow = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.42, 8), matZinc);
  dsElbow.rotation.z = leftSide ? -0.75 : 0.75;
  dsElbow.position.set(dsX + (leftSide ? -0.14 : 0.14), towerH + 0.18, dsZ);
  t.add(dsPipe, dsElbow);

  for (const by of [3.25, 6.50]) {
    const belt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.16, d + 0.16), matStoneTrim);
    belt.position.y = by;
    t.add(belt);
  }
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.45, 0.30, d + 0.45), matStoneTrim);
  cornice.position.y = towerH + 0.08;
  t.add(cornice);

  const tRoof = createHippedRoof(w + 0.48, d + 0.48, 4.9, 1.9, true, !leftSide, 0.72);
  tRoof.position.y = towerH + 0.22;
  t.add(tRoof);

  const floorYs = [1.65, 4.85, 8.10];
  const sideSign = leftSide ? -1 : 1;

  floorYs.forEach((fy, level) => {
    const isGroundRight = !leftSide && level === 0;
    const isGroundLeft = leftSide && level === 0;
    const isTopLeft = leftSide && level === 2;

    if (isGroundLeft || isGroundRight) {
      // Both SW & NE towers: SE ground-floor French door ("porte-fenêtre") down to ground + stone step + open shutters
      const fd = createFrenchWindow(isGroundRight ? 1.25 : 1.16, 2.30, false, false);
      fd.position.set(0, 1.18, d / 2 + 0.03);
      const fdStep = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.14, 0.48), matStoneTrim);
      fdStep.position.set(0, 0.07, d / 2 + 0.24);
      fdStep.castShadow = true;
      fdStep.receiveShadow = true;
      t.add(fd, fdStep);
    } else {
      const wf = createFrenchWindow(1.12, 1.80, isTopLeft, !leftSide && level === 2);
      wf.position.set(0, fy, d / 2 + 0.03);
      t.add(wf);
    }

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

  // High narrow vertical closet window on the NW rear wall (1st floor, NE side of both T1 & T2!)
  const cwX = w / 2 - 1.05;
  const closetWin = new THREE.Group();
  closetWin.position.set(cwX, 5.45, -d / 2 - 0.04);
  closetWin.rotation.y = Math.PI;
  const cwFrame = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.08, 0.10), matShutter);
  const cwGlass = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.94, 0.12), matGlass);
  const cwSill = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.08, 0.16), matStoneTrim);
  cwSill.position.y = -0.54;
  closetWin.add(cwFrame, cwGlass, cwSill);
  t.add(closetWin);

  // On T2 (right/NE tower): wall-mounted heat pump aligned horizontally with the small NW closet window (cwX),
  // mounted above the zinc roof (y = 6.65) with its 2 pipes dropping straight into the small NW closet window (y = 5.45)!
  if (!leftSide) {
    const hpWallGrp = new THREE.Group();
    hpWallGrp.position.set(cwX, 6.65, -d / 2 - 0.24);
    const hpMat = new THREE.MeshStandardMaterial({ color: '#eef0ee', roughness: 0.5, metalness: 0.18 });
    const fanMat = new THREE.MeshStandardMaterial({ color: '#2b3033', roughness: 0.65 });
    const pipeMat = new THREE.MeshStandardMaterial({ color: '#33383b', roughness: 0.6, metalness: 0.35 });
    const unit = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.72, 0.42), hpMat);
    unit.castShadow = true;
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 16), fanMat);
    fan.rotation.x = Math.PI / 2;
    fan.position.set(-0.14, 0, -0.21);
    for (const bx of [-0.34, 0.34]) {
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.48), matIron);
      br.position.set(bx, -0.39, 0.02);
      hpWallGrp.add(br);
    }
    // Two insulated pipes dropping cleanly from the heat pump into the small NW closet window directly beneath it
    for (const px of [-0.07, 0.07]) {
      const vPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.92, 8), pipeMat);
      vPipe.position.set(px, -0.78, 0.06);
      const winElbow = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.22, 8), pipeMat);
      winElbow.rotation.x = Math.PI / 2;
      winElbow.position.set(px, -1.22, 0.15);
      hpWallGrp.add(vPipe, winElbow);
    }
    hpWallGrp.add(unit, fan);
    t.add(hpWallGrp);
  }

  chateau.add(t);
}
addThreeStoreyTower(-9.62, 4.96, 6.2, true);
addThreeStoreyTower(9.65, 5.03, 6.2, false);

// SW-SIDE CHÂTEAU ANNEX AT EXACT GPS 43°34'42.45"N 2°06'52.10"E ([-8.91, 6.65])
// Two-slope gabled terracotta roof ("toit à 2 pans") confirmed on satellite imagery!
const swAnnex = new THREE.Group();
swAnnex.position.set(-9.65, 0, -2.55);
const swAnnexBody = new THREE.Mesh(new THREE.BoxGeometry(5.1, 3.85, 7.6), matStone);
swAnnexBody.position.y = 1.925;
swAnnexBody.castShadow = true;
swAnnexBody.receiveShadow = true;
// Symmetric triangular gable walls at NW (z = -3.8) & SE (z = +3.8)
const swRidgeH = 1.15;
const swGableGeo = new THREE.BufferGeometry();
swGableGeo.setAttribute('position', new THREE.Float32BufferAttribute([
  // NW gable (z = -3.8)
  -2.55, 3.85, -3.8,   2.55, 3.85, -3.8,   0, 3.85 + swRidgeH, -3.8,
   2.55, 3.85, -3.8,  -2.55, 3.85, -3.8,   0, 3.85 + swRidgeH, -3.8,
  // SE gable (z = +3.8)
  -2.55, 3.85,  3.8,   2.55, 3.85,  3.8,   0, 3.85 + swRidgeH,  3.8,
   2.55, 3.85,  3.8,  -2.55, 3.85,  3.8,   0, 3.85 + swRidgeH,  3.8
], 3));
swGableGeo.computeVertexNormals();
const swGableMesh = new THREE.Mesh(swGableGeo, matStone);
const swPitch = Math.atan2(swRidgeH, 2.55);
const swSlopeRun = 2.85; // 30 cm eaves overhang on each side
const swSlopeLen = swSlopeRun / Math.cos(swPitch);
const swSlopeMidY = 3.85 + swRidgeH - (swSlopeRun / 2) * Math.tan(swPitch) + 0.08;
const swAnnexRoof = new THREE.Group();
const swRoofL = new THREE.Mesh(new THREE.BoxGeometry(swSlopeLen, 0.20, 8.05), matTile);
swRoofL.position.set(-swSlopeRun / 2, swSlopeMidY, 0);
swRoofL.rotation.z = swPitch;
swRoofL.castShadow = true;
swRoofL.receiveShadow = true;
const swRoofR = new THREE.Mesh(new THREE.BoxGeometry(swSlopeLen, 0.20, 8.05), matTile);
swRoofR.position.set(swSlopeRun / 2, swSlopeMidY, 0);
swRoofR.rotation.z = -swPitch;
swRoofR.castShadow = true;
swRoofR.receiveShadow = true;
const swRidgeTile = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 8.10, 8), matTile);
swRidgeTile.rotation.x = Math.PI / 2;
swRidgeTile.position.set(0, 3.85 + swRidgeH + 0.09, 0);
swAnnexRoof.add(swRoofL, swRoofR, swRidgeTile);
const swAnnexWin1 = createFrenchWindow(1.0, 1.65, false);
swAnnexWin1.position.set(-2.58, 1.65, 0.5);
swAnnexWin1.rotation.y = -Math.PI / 2;
swAnnex.add(swAnnexBody, swGableMesh, swAnnexRoof, swAnnexWin1);

// 3 large hot-water heat pumps ("3 grosses pompes à chaleur") aligned along the NW wall of the small orange-roofed annex!
const hpPad = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 1.05), matStoneTrim);
hpPad.position.set(0, 0.09, -4.35);
swAnnex.add(hpPad);
const hpUnitMat = new THREE.MeshStandardMaterial({ color: '#eef0ee', roughness: 0.5, metalness: 0.18 });
const hpFanMat = new THREE.MeshStandardMaterial({ color: '#2b3033', roughness: 0.65 });
for (const ox of [-1.42, 0, 1.42]) {
  const unit = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.32, 0.68), hpUnitMat);
  unit.position.set(ox, 0.80, -4.35);
  unit.castShadow = true;
  const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 16), hpFanMat);
  fan.rotation.x = Math.PI / 2;
  fan.position.set(ox, 0.88, -4.71);
  swAnnex.add(unit, fan);
}
chateau.add(swAnnex);

// SYMMETRICAL PLANTED FLOWERBEDS ("PARTERRES", ~1.1 m WIDE) IN FRONT OF CHÂTEAU & ALONG TOWER SIDES
// Sample local LiDAR ground elevation along each bed so uphill beds (especially NE tower) never sink below the terrain!
function placeChateauFlowerbed(lenX, lenZ, seedStart, lx, lz) {
  const bed = createFlowerbed(lenX, lenZ, seedStart);
  const cosA = Math.cos(AXIS_ANGLE), sinA = Math.sin(AXIS_ANGLE);
  const samples = [
    [lx, lz],
    [lx - lenX * 0.45, lz],
    [lx + lenX * 0.45, lz],
    [lx, lz - lenZ * 0.45],
    [lx, lz + lenZ * 0.45]
  ];
  let maxGroundY = CHATEAU_Y;
  for (const [sx, sz] of samples) {
    const wx = CHATEAU_X + sx * cosA + sz * sinA;
    const wz = CHATEAU_Z - sx * sinA + sz * cosA;
    maxGroundY = Math.max(maxGroundY, getElevation(wx, wz));
  }
  const localY = maxGroundY - (CHATEAU_Y - 0.15) + 0.04;
  bed.position.set(lx, localY, lz);
  chateau.add(bed);
  return bed;
}
placeChateauFlowerbed(5.0, 1.15, 3, -4.4, centralD / 2 + 0.62);
placeChateauFlowerbed(5.0, 1.15, 1, 4.4, centralD / 2 + 0.62);

// Split NE tower SE flowerbed on either side of the ground-floor French door walkway!
placeChateauFlowerbed(1.85, 1.15, 5, 7.90, centralD / 2 + 1.30);
placeChateauFlowerbed(1.85, 1.15, 8, 11.40, centralD / 2 + 1.30);
placeChateauFlowerbed(1.15, 6.8, 2, 12.78, centralD / 2 - 1.6);

// Split SW tower SE flowerbed on either side of the ground-floor French door walkway!
placeChateauFlowerbed(1.85, 1.15, 4, -11.38, centralD / 2 + 1.30);
placeChateauFlowerbed(1.85, 1.15, 7, -7.88, centralD / 2 + 1.30);
placeChateauFlowerbed(1.15, 6.8, 6, -12.72, centralD / 2 - 1.6);

// NE FLANK (RIGHT / KITCHEN SIDE, FACING POOL PARCEL 0180 — MATCHING 20250625_215236.jpg!):
// 1) SMALL ROUND CORNER TURRET (NO conical roof! Shares continuous zinc lean-to roof with overhang!)
const roundTurret = new THREE.Group();
roundTurret.position.set(centralW / 2 + 0.55, 0, -0.15);
const turretR = 1.22;
const turretH = 6.02; // Stops right beneath the shared zinc lean-to roof below the main château cornice
const turretBody = new THREE.Mesh(new THREE.CylinderGeometry(turretR, turretR * 1.02, turretH, 24), matStone);
turretBody.position.y = turretH / 2;
turretBody.castShadow = true;
turretBody.receiveShadow = true;

// Ground-floor white wooden door for outdoor-access toilets ("toilettes extérieures") centered on the middle of the curved NE surface
const tDoorGrp = new THREE.Group();
tDoorGrp.rotation.y = 0.38; // Centered on the exposed curved NE surface of the round turret
const tDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.05, 0.96), matStoneTrim);
tDoorFrame.position.set(turretR - 0.04, 1.02, 0);
const tDoorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.92, 0.80), matShutter);
tDoorLeaf.position.set(turretR + 0.02, 0.98, 0);
tDoorGrp.add(tDoorFrame, tDoorLeaf);
// 1st-floor narrow vertical WC window on the round turret
const twFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.92, 0.44), matStoneTrim);
twFrame.position.set(turretR - 0.04, 4.90, -0.15);
const twGlass = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.80, 0.32), matGlass);
twGlass.position.set(turretR, 4.90, -0.15);
roundTurret.add(turretBody, tDoorGrp, twFrame, twGlass);
chateau.add(roundTurret);

// Masonry outdoor barbecue ("barbecue en pierre/brique") at the North corner of the NE square tower (T2), keeping its wall-backed orientation!
const bbqGrp = new THREE.Group();
bbqGrp.position.set(11.55, 0, -0.35);
const matBbqDark = new THREE.MeshStandardMaterial({ color: '#3b3733', roughness: 0.92 });
// Two side masonry legs + horizontal stone worktable slab
for (const lz of [-0.46, 0.46]) {
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.86, 0.14), matStoneRuin);
  leg.position.set(0, 0.43, lz);
  leg.castShadow = true;
  bbqGrp.add(leg);
}
const bbqTable = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.11, 1.18), matStoneTrim);
bbqTable.position.set(0, 0.89, 0);
bbqTable.castShadow = true;
// Firebox walls & dark hearth opening facing NE (+X)
const bbqFirebox = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.72), matStoneRuin);
bbqFirebox.position.set(-0.04, 1.25, 0);
bbqFirebox.castShadow = true;
const bbqOpening = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 0.48), matBbqDark);
bbqOpening.position.set(0.22, 1.22, 0);
// Tapered masonry hood + flue stack
const bbqHood = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.42, 0.62, 4), matBbqDark);
bbqHood.rotation.y = Math.PI / 4;
bbqHood.position.set(-0.04, 1.86, 0);
bbqHood.castShadow = true;
const bbqFlue = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.24), matBbqDark);
bbqFlue.position.set(-0.04, 2.34, 0);
bbqGrp.add(bbqTable, bbqFirebox, bbqOpening, bbqHood, bbqFlue);
chateau.add(bbqGrp);

// 2) CANTILEVERED TIMBER-FRAMED 1ST-FLOOR OVERHANG ("DÉBORDEMENT" — NO PILLARS!) + CONTINUOUS ZINC LEAN-TO ROOF!
const neOverhang = new THREE.Group();
neOverhang.position.set(centralW / 2 + 0.88, 0, -2.55);
const matTimberTrim = new THREE.MeshStandardMaterial({ color: '#9c9282', roughness: 0.86 });
const matZincRoof = new THREE.MeshStandardMaterial({ color: '#8f989e', roughness: 0.46, metalness: 0.42 });

// Cantilevered base slab + wooden corbel dentils ("corbeaux") underneath (no support posts!)
const overhangSlab = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.22, 3.05), matStoneTrim);
overhangSlab.position.set(0, 3.22, 0);
overhangSlab.castShadow = true;
for (let k = -4; k <= 4; k++) {
  const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.12), matTimberTrim);
  corbel.position.set(0.82, 3.02, k * 0.34);
  neOverhang.add(corbel);
}
// Timber-framed plastered 1st-floor shower/WC overhang box
const upperBathVolume = new THREE.Mesh(new THREE.BoxGeometry(1.80, 2.75, 2.95), matStone);
upperBathVolume.position.set(0, 4.68, 0);
upperBathVolume.castShadow = true;
upperBathVolume.receiveShadow = true;
// Vertical & horizontal half-timbering bands on the NE face
for (const tz of [-1.42, -0.58, 0.58, 1.42]) {
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.75, 0.11), matTimberTrim);
  post.position.set(0.90, 4.68, tz);
  neOverhang.add(post);
}
const sillBeam = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 2.98), matTimberTrim);
sillBeam.position.set(0.90, 3.92, 0);
neOverhang.add(sillBeam);

// Diamond-lattice double window ("fenêtre à croisillons losangés") centered on the overhang NE face
const ovWinGrp = new THREE.Group();
ovWinGrp.position.set(0.93, 4.82, 0);
const ovGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.28, 1.04), matGlass);
const ovFrameT = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 1.12), matShutter);
ovFrameT.position.y = 0.64;
const ovFrameB = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 1.12), matShutter);
ovFrameB.position.y = -0.64;
const ovFrameM = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.28, 0.05), matShutter);
ovWinGrp.add(ovGlass, ovFrameT, ovFrameB, ovFrameM);
for (const rotX of [0.68, -0.68]) {
  for (const dz of [-0.26, 0.26]) {
    const diag = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.18, 0.03), matShutter);
    diag.position.set(0.01, 0, dz);
    diag.rotation.x = rotX;
    ovWinGrp.add(diag);
  }
}
neOverhang.add(overhangSlab, upperBathVolume, ovWinGrp);
chateau.add(neOverhang);

// Continuous gently-sloping zinc lean-to roof ("appentis en zinc") covering BOTH round turret AND cantilevered overhang!
const sharedZincRoof = new THREE.Group();
sharedZincRoof.position.set(centralW / 2 + 0.96, 6.18, -1.62);
const zincSlope = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.14, 5.10), matZincRoof);
zincSlope.rotation.z = -0.17;
zincSlope.castShadow = true;
zincSlope.receiveShadow = true;
// Standing zinc ribs & decorative eaves bargeboard
for (let r = -3; r <= 3; r++) {
  const rib = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.05, 0.04), matZinc);
  rib.position.set(0, 0.08, r * 0.78);
  rib.rotation.z = -0.17;
  sharedZincRoof.add(rib);
}
const eavesTrim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 5.12), matTimberTrim);
eavesTrim.position.set(1.14, -0.22, 0);
sharedZincRoof.add(zincSlope, eavesTrim);
chateau.add(sharedZincRoof);

// 3) GROUND-FLOOR KITCHEN GLASS DOOR ("PORTE VITRÉE DE LA CUISINE") WITH BLUE-GREY SHUTTERS UNDERNEATH OVERHANG!
const kitchenDoorGrp = new THREE.Group();
kitchenDoorGrp.position.set(centralW / 2 + 0.04, 0, -2.70);
kitchenDoorGrp.rotation.y = Math.PI / 2;
const kitchenDoor = createGlassDoor(1.18, 2.25);
const matBlueShutter = new THREE.MeshStandardMaterial({ color: '#7a8ea3', roughness: 0.75 });
for (const side of [-1, 1]) {
  const ks = new THREE.Mesh(new THREE.BoxGeometry(0.54, 2.22, 0.06), matBlueShutter);
  ks.position.set(side * 0.90, 1.12, 0.06);
  kitchenDoorGrp.add(ks);
}
// Subtle warm interior kitchen glow behind the glass door
const kitchenGlow = new THREE.Mesh(
  new THREE.BoxGeometry(1.06, 2.12, 0.05),
  new THREE.MeshStandardMaterial({ color: '#e6b86a', emissive: '#c9882c', emissiveIntensity: 0.35, roughness: 0.4 })
);
kitchenGlow.position.set(0, 1.12, -0.02);
kitchenDoorGrp.add(kitchenDoor, kitchenGlow);
chateau.add(kitchenDoorGrp);

// 4) TO THE RIGHT (NW) OF THE KITCHEN DOOR & OVERHANG (FLUSH ON MAIN CHÂTEAU NE WALL):
//   - Ground-floor toilet window ("fenêtre des toilettes") peeking above low garden bush
const wcGroundWin = createFrenchWindow(0.72, 1.05, false);
wcGroundWin.position.set(centralW / 2 + 0.04, 1.65, -4.85);
wcGroundWin.rotation.y = Math.PI / 2;
chateau.add(wcGroundWin);

//   - 1st-floor French window with white shutter right (NW) of the overhang, cleanly clear of the annex roof seam
const neFirstWin = createFrenchWindow(1.02, 1.72, false);
neFirstWin.position.set(centralW / 2 + 0.04, 4.85, -4.78);
neFirstWin.rotation.y = Math.PI / 2;
chateau.add(neFirstWin);

// Vertical zinc rainwater downspout right along the NE château / annex seam (matching 20250625_215236.jpg!)
const neSeamDownspout = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, centralH + 0.20, 8), matZinc);
neSeamDownspout.position.set(centralW / 2 + 0.09, centralH / 2, -centralD / 2 + 0.10);
const neSeamElbow = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.36, 8), matZinc);
neSeamElbow.rotation.z = 0.75;
neSeamElbow.position.set(centralW / 2 + 0.22, centralH + 0.18, -centralD / 2 + 0.10);
chateau.add(neSeamDownspout, neSeamElbow);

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

// Snug foundation skirt directly beneath the coping only (NO wide stone terrace — lawn comes right up to the margelles!)
const poolBasinSkirt = new THREE.Mesh(new THREE.BoxGeometry(12.76, 1.0, 6.80), matStoneTrim);
poolBasinSkirt.position.y = -0.34;
poolBasinSkirt.receiveShadow = true;
const romanSkirt = new THREE.Mesh(
  new THREE.CylinderGeometry(1.78, 1.78, 1.0, 20, 1, false, Math.PI, Math.PI),
  matStoneTrim
);
romanSkirt.position.set(-6.0, -0.34, 0);
poolGroup.add(poolBasinSkirt, romanSkirt);

const poolWater = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.16, 6.0), matPoolWater);
poolWater.position.y = 0.14;
poolGroup.add(poolWater);

const romanSteps = new THREE.Mesh(
  new THREE.CylinderGeometry(1.5, 1.5, 0.17, 20, 1, false, Math.PI, Math.PI),
  matPoolWater
);
romanSteps.position.set(-6.0, 0.14, 0);
poolGroup.add(romanSteps);

// Light limestone coping slabs ("margelles claires") framing the 12 x 6 m pool (no ladder!)
const matCoping = new THREE.MeshStandardMaterial({ color: '#f2ece0', roughness: 0.65 });
const copingN = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.08, 0.42), matCoping);
copingN.position.set(0, 0.20, -3.21);
const copingS = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.08, 0.42), matCoping);
copingS.position.set(0, 0.20, 3.21);
const copingE = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 6.84), matCoping);
copingE.position.set(6.21, 0.20, 0);
const copingWTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 1.92), matCoping);
copingWTop.position.set(-6.21, 0.20, -2.46);
const copingWBot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 1.92), matCoping);
copingWBot.position.set(-6.21, 0.20, 2.46);
const copingStepsRim = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.16, 6, 20, Math.PI), matCoping);
copingStepsRim.rotation.x = Math.PI / 2;
copingStepsRim.rotation.z = Math.PI / 2;
copingStepsRim.position.set(-6.0, 0.20, 0);
poolGroup.add(copingN, copingS, copingE, copingWTop, copingWBot, copingStepsRim);

// Helper: local Y on the grass lawn inside poolGroup
function poolLawnLocalY(lx, lz) {
  const cosA = Math.cos(AXIS_ANGLE), sinA = Math.sin(AXIS_ANGLE);
  const wx = POOL_POS[0] + lx * cosA + lz * sinA;
  const wz = POOL_POS[1] - lx * sinA + lz * cosA;
  return getElevation(wx, wz) - poolY;
}

// Poolside lawn furniture: 4 sun loungers ("transats") on the grass + cream garden parasol & round outdoor table/chairs
const matLoungerWood = new THREE.MeshStandardMaterial({ color: '#8f663f', roughness: 0.78 });
const matCushion = new THREE.MeshStandardMaterial({ color: '#f5efe2', roughness: 0.85 });
function createSunLounger(x, z, rotY) {
  const lg = new THREE.Group();
  lg.position.set(x, poolLawnLocalY(x, z), z);
  lg.rotation.y = rotY;
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.24, 1.85), matLoungerWood);
  base.position.y = 0.14;
  base.castShadow = true;
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.08, 1.25), matCushion);
  pad.position.set(0, 0.28, 0.26);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.08, 0.68), matCushion);
  back.position.set(0, 0.46, -0.58);
  back.rotation.x = 0.52;
  back.castShadow = true;
  lg.add(base, pad, back);
  return lg;
}
poolGroup.add(
  createSunLounger(-2.4, -5.15, 0),
  createSunLounger(-0.8, -5.15, 0),
  createSunLounger(1.2, -5.15, 0),
  createSunLounger(2.8, -5.15, 0)
);

// Round outdoor patio table + 4 chairs + cream parasol on the sunny SE lawn beside the pool
const patioGrp = new THREE.Group();
patioGrp.position.set(5.2, poolLawnLocalY(5.2, 5.2), 5.2);
const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.06, 18), matLoungerWood);
tableTop.position.y = 0.74;
tableTop.castShadow = true;
const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.74, 10), matIron);
tableLeg.position.y = 0.37;
const parasolPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.55, 8), matLoungerWood);
parasolPole.position.y = 1.28;
const parasolCanopy = new THREE.Mesh(new THREE.ConeGeometry(1.75, 0.52, 12), matCushion);
parasolCanopy.position.y = 2.55;
parasolCanopy.castShadow = true;
patioGrp.add(tableTop, tableLeg, parasolPole, parasolCanopy);
for (let c = 0; c < 4; c++) {
  const a = (c / 4) * Math.PI * 2 + 0.4;
  const ch = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.46, 0.44), matLoungerWood);
  ch.position.set(Math.cos(a) * 1.05, 0.24, Math.sin(a) * 1.05);
  ch.rotation.y = -a;
  patioGrp.add(ch);
}
poolGroup.add(patioGrp);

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

// NW CADASTRAL STONE WALL (coinciding with the IGN outer cadastral boundary and ending cleanly at the Fontguitard fence corner [-38.73, -27.94])
const nwCadastralWallPts = [
  [40.54, -96.6],
  [-12.07, -27.49],
  [-17.97, -32.79],
  [-22.32, -36.68],
  [-38.73, -27.94]
];
estateGroup.add(createDrapedStoneWall(nwCadastralWallPts, 2.15, 0.44));

// 3-sided iron pool fence connecting flush to the NW cadastral stone wall,
// with TWO SE entrances: 2 m double gate (grand portail) + open small iron gate in the south corner on SE side!
const poolFencePts = [
  [38.5, -93.9],   // seg 0: NE side
  [58.0, -79.0],   // seg 1: SE side (55.3 m long — contains both SE entrances!)
  [25.2, -34.5],   // seg 2: SW side (lined with low trimmed hedge in front of pool)
  [5.2, -50.2]     // Meets NW cadastral stone wall on SW side of pool
];
estateGroup.add(createDrapedFence(poolFencePts, [
  { segIdx: 1, tCenter: 0.65, width: 2.1, isDouble: true },   // Exact GPS grand portail piscine (43°34'44.31"N 2°06'54.12"E)
  { segIdx: 1, tCenter: 0.93, width: 1.15, isDouble: false }  // Small iron door in south corner (SE side)
]));

// Low trimmed green hedge along the NW half of the SW pool fence (visible in front of the pool on 20260614_084626.jpg)
estateGroup.add(createDrapedHedge([[13.5, -43.7], [6.2, -49.4]], 1.05, 0.75));

// Round garden trampoline with vertical safety net just SE of the SW pool gate + A-frame swing set ("balançoire") behind it!
const TRAMPOLINE_POS = [29.2, -31.8];
const SWING_POS = [34.2, -35.8];

function createTrampoline() {
  const g = new THREE.Group();
  const r = 1.85;
  const matMat = new THREE.MeshStandardMaterial({ color: '#1f2326', roughness: 0.85 });
  const matPad = new THREE.MeshStandardMaterial({ color: '#2b4738', roughness: 0.75 });
  const matNet = new THREE.MeshStandardMaterial({ color: '#2b3033', transparent: true, opacity: 0.34, side: THREE.DoubleSide, roughness: 0.9 });
  const matSteel = new THREE.MeshStandardMaterial({ color: '#b5bec4', roughness: 0.4, metalness: 0.65 });

  // Jumping mat & perimeter pad
  const bed = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.18, r - 0.18, 0.06, 24), matMat);
  bed.position.y = 0.84;
  bed.castShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r - 0.08, 0.12, 8, 28), matPad);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.86;
  // Steel frame legs & 6 safety-net poles
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.86, 6), matSteel);
    leg.position.set(Math.cos(a) * (r - 0.08), 0.43, Math.sin(a) * (r - 0.08));
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.85, 6), matIron);
    pole.position.set(Math.cos(a) * r, 1.76, Math.sin(a) * r);
    g.add(leg, pole);
  }
  // Translucent safety enclosure net & top ring
  const net = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1.75, 24, 1, true), matNet);
  net.position.y = 1.74;
  const topRing = new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 6, 28), matIron);
  topRing.rotation.x = Math.PI / 2;
  topRing.position.y = 2.62;
  g.add(bed, rim, net, topRing);
  return g;
}

function createSwingSet() {
  const g = new THREE.Group();
  const matFrame = new THREE.MeshStandardMaterial({ color: '#6b4d32', roughness: 0.82 });
  const matSeat = new THREE.MeshStandardMaterial({ color: '#c4523b', roughness: 0.7 });
  const topY = 2.35;
  const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 8), matFrame);
  topBar.rotation.z = Math.PI / 2;
  topBar.position.y = topY;
  topBar.castShadow = true;
  g.add(topBar);
  // Left & right A-frame legs
  for (const sx of [-1.45, 1.45]) {
    for (const sz of [-0.75, 0.75]) {
      const len = Math.hypot(topY, Math.abs(sz));
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, len, 8), matFrame);
      leg.position.set(sx, topY / 2, sz / 2);
      leg.rotation.x = sz > 0 ? -Math.atan2(0.75, topY) : Math.atan2(0.75, topY);
      leg.castShadow = true;
      g.add(leg);
    }
  }
  // Two suspended swings (ropes + seats)
  for (const cx of [-0.58, 0.58]) {
    for (const rx of [-0.20, 0.20]) {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.75, 6), matStoneTrim);
      rope.position.set(cx + rx, topY - 0.88, 0);
      g.add(rope);
    }
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.22), matSeat);
    seat.position.set(cx, topY - 1.76, 0);
    g.add(seat);
  }
  return g;
}

const trampolineMesh = createTrampoline();
trampolineMesh.position.set(TRAMPOLINE_POS[0], getElevation(TRAMPOLINE_POS[0], TRAMPOLINE_POS[1]) - 0.05, TRAMPOLINE_POS[1]);
estateGroup.add(trampolineMesh);

const swingMesh = createSwingSet();
swingMesh.position.set(SWING_POS[0], getElevation(SWING_POS[0], SWING_POS[1]) - 0.05, SWING_POS[1]);
swingMesh.rotation.y = AXIS_ANGLE + Math.PI / 2;
estateGroup.add(swingMesh);

// =========================================================================
// 13. REAL IGN LiDAR HD VEGETATION (162 LASER-SCANNED TREES + 3 ATLAS CEDARS & 3 PRUNED LIMES)
// =========================================================================
// Atlas Cedar #1 at exact user GPS pin (43.578938, 2.115650 — LiDAR measured 16.7 m!)
estateGroup.add(createAtlasCedar(CEDAR_POS[0], CEDAR_POS[1]));

// Atlas Cedar #2 visible on IGN orthophoto along the SE river bank
const riverCedar = createAtlasCedar(129.0, 10.0);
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
  if (Math.hypot(tx - (-23.4), tz - 8.0) < 9.5) return; // Keep rectangular laurel hedge #1 clear
  if (Math.hypot(tx - (-35.2), tz - (-14.4)) < 7.5) return; // Keep hedge #2 clear
  if (distToPolyline(tx, tz, leSorPts) < 7.5) return; // Keep Le Sor riverbed open and clearly visible!
  if (distToPolyline(tx, tz, agriTrackPts) < 4.5) return;
  if (Math.hypot(tx - ROUNDABOUT_POS[0], tz - ROUNDABOUT_POS[1]) < 10.5) return;
  if (Math.hypot(tx - POOL_POS[0], tz - POOL_POS[1]) < 13.5) return;
  if (Math.hypot(tx - TRAMPOLINE_POS[0], tz - TRAMPOLINE_POS[1]) < 4.5) return;
  if (Math.hypot(tx - SWING_POS[0], tz - SWING_POS[1]) < 4.2) return;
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
  // If very tall cedar-like specimen (>23 m) in SE river valley, render as monumental Atlas cedar
  if (th > 23.0 && tx > 40 && tz > 10) {
    const c = createAtlasCedar(tx, tz);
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
const floor0Group = new THREE.Group();
floor0Group.visible = false;
scene.add(floor0Group);

const floorGroup = new THREE.Group();
floorGroup.visible = false;
scene.add(floorGroup);

const floor2Group = new THREE.Group();
floor2Group.visible = false;
scene.add(floor2Group);

const floor3Group = new THREE.Group();
floor3Group.visible = false;
scene.add(floor3Group);

let activeFloorTarget = floorGroup;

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
  activeFloorTarget.add(m);
}
// Stone plinth base under the real aligned footprint
addFloorSlab(-7.6, 7.6, -6.4, 6.35, -0.20, 0.36, matStoneTrim);
addFloorSlab(-12.6, -7.0, 0.0, 6.35, -0.20, 0.36, matStoneTrim);
addFloorSlab(7.0, 12.6, 0.0, 6.35, -0.20, 0.36, matStoneTrim);
addFloorSlab(7.0, 9.25, -3.20, 0.2, -0.20, 0.36, matStoneTrim); // NE overhang ("débordement") & round turret base (matches 8.85 x -2.85)
addFloorSlab(-7.3, -1.1, -12.6, -5.8, -0.20, 0.36, matStoneTrim); // Larger adjoining NW room A with collapsed floor

// Parquet floors inside rooms
addFloorSlab(-7.14, 7.14, -5.65, 5.65, 0.03, 0.06, matParquet);
addFloorSlab(-11.82, -7.14, 0.72, 5.65, 0.03, 0.06, matParquet);
addFloorSlab(7.14, 11.88, 0.72, 5.65, 0.03, 0.06, matParquet);
addFloorSlab(7.14, 8.85, -2.85, 0.72, 0.03, 0.06, matParquet);

// Tiled bathroom floors: central Douche S1, T1 NE toilet closet, & narrower TR/S2 overhang bathroom (matching PLAN_DU_CHATEAU.pdf: 2.00 m wide, stops at Z=-2.85 before C4b window!)
addFloorSlab(1.36, 3.60, -5.35, -2.54, 0.045, 0.04, matTileFloor);
addFloorSlab(-8.28, -7.15, 0.80, 1.96, 0.045, 0.04, matTileFloor);
addFloorSlab(7.15, 8.76, -2.76, 0.50, 0.045, 0.04, matTileFloor);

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
  activeFloorTarget.add(g);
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
  activeFloorTarget.add(g);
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

// Crisp floating room name badge for the floor cutaways
const roomLabelSprites = [];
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
  roomLabelSprites.push(sp);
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
  activeFloorTarget.add(m);
}

// Helper: wall with clearly cut-out WINDOWS & DOORS (with frames, glass, ajar wooden leaves & swing arcs!)
// openings: [{ pos (m from start), width, type: 'door'|'window', swingDir?: 1|-1, hingeStart?: true|false }]
function addWallWithOpenings(x0, z0, x1, z1, t = 0.58, mat = matWallCut, openings = [], wallH = WALL_H) {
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
      addWallSeg(x0 + ux * cur, z0 + uz * cur, x0 + ux * start, z0 + uz * start, t, mat, wallH, 0);
    }

    const ox0 = x0 + ux * start, oz0 = z0 + uz * start;
    const ox1 = x0 + ux * end, oz1 = z0 + uz * end;
    const mx = (ox0 + ox1) / 2, mz = (oz0 + oz1) / 2;
    const w = end - start;

    if (op.type === 'window') {
      const sillH = op.sill ?? WIN_SILL;
      const winH = op.height ?? WIN_H;
      // Lower wall sill below window + thin lintel above
      addWallSeg(ox0, oz0, ox1, oz1, t, mat, sillH, 0);
      addWallSeg(ox0, oz0, ox1, oz1, t, mat, Math.max(0.15, WALL_H - (sillH + winH)), sillH + winH);
      // If wall is reduced to mansard kneewall height, add narrow dormer side piers around the window
      if (wallH < WALL_H - 0.1) {
        const pierW = 0.14;
        const pH = WALL_H - wallH;
        addWallSeg(ox0 - ux * pierW, oz0 - uz * pierW, ox0, oz0, t, mat, pH, wallH);
        addWallSeg(ox1, oz1, ox1 + ux * pierW, oz1 + uz * pierW, t, mat, pH, wallH);
      }

      const winGrp = new THREE.Group();
      winGrp.position.set(mx, sillH, mz);
      winGrp.rotation.y = angle;
      const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.09, t + 0.14), matWinFrame);
      sill.position.y = 0.02;
      const glass = new THREE.Mesh(new THREE.BoxGeometry(w - 0.10, winH - 0.08, 0.07), matWinGlass);
      glass.position.y = winH / 2;
      const fL = new THREE.Mesh(new THREE.BoxGeometry(0.07, winH, 0.14), matWinFrame);
      fL.position.set(-w / 2 + 0.035, winH / 2, 0);
      const fR = new THREE.Mesh(new THREE.BoxGeometry(0.07, winH, 0.14), matWinFrame);
      fR.position.set(w / 2 - 0.035, winH / 2, 0);
      const fT = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, 0.14), matWinFrame);
      fT.position.set(0, winH - 0.035, 0);
      winGrp.add(sill, glass, fL, fR, fT);
      if (w >= 0.60) {
        const fM = new THREE.Mesh(new THREE.BoxGeometry(0.05, winH, 0.12), matWinFrame);
        fM.position.set(0, winH / 2, 0);
        winGrp.add(fM);
      }
      // Exterior white louvered shutters ("volets blancs") on facade/tower windows when op.shutters (+1 or -1) is set
      if (op.shutters) {
        const sSide = op.shutters;
        const sw = w * 0.48;
        const sz = sSide * (t / 2 + 0.055);
        for (const lr of [-1, 1]) {
          const shutter = new THREE.Mesh(new THREE.BoxGeometry(sw, winH, 0.055), matShutter);
          shutter.position.set(
            op.shuttersClosed ? lr * (sw / 2 + 0.01) : lr * (w / 2 + sw / 2 + 0.05),
            winH / 2,
            sz
          );
          shutter.castShadow = true;
          shutter.receiveShadow = true;
          winGrp.add(shutter);
        }
      }
      activeFloorTarget.add(winGrp);
    } else if (op.type === 'door' || op.type === 'double-door' || op.type === 'french-door') {
      // Lintel above doorway
      addWallSeg(ox0, oz0, ox1, oz1, t, mat, Math.max(0.15, WALL_H - DOOR_H), DOOR_H);

      const dGrp = new THREE.Group();
      dGrp.position.set(mx, 0, mz);
      dGrp.rotation.y = angle;
      const isFrench = op.type === 'french-door';
      const frameMat = isFrench ? matWinFrame : matDoorLeaf;
      // Distinct door jambs & threshold
      const jL = new THREE.Mesh(new THREE.BoxGeometry(0.07, DOOR_H, t + 0.06), frameMat);
      jL.position.set(-w / 2 + 0.035, DOOR_H / 2, 0);
      const jR = new THREE.Mesh(new THREE.BoxGeometry(0.07, DOOR_H, t + 0.06), frameMat);
      jR.position.set(w / 2 - 0.035, DOOR_H / 2, 0);
      const jT = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, t + 0.06), frameMat);
      jT.position.set(0, DOOR_H - 0.035, 0);
      dGrp.add(jL, jR, jT);
      if (isFrench) {
        const thresh = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.07, t + 0.18), matStoneTrim);
        thresh.position.y = 0.035;
        dGrp.add(thresh);
        if (op.shutters) {
          const sSide = op.shutters;
          const sw = w * 0.48;
          const sz = sSide * (t / 2 + 0.055);
          for (const lr of [-1, 1]) {
            const shutter = new THREE.Mesh(new THREE.BoxGeometry(sw, DOOR_H - 0.08, 0.055), matShutter);
            shutter.position.set(lr * (w / 2 + sw / 2 + 0.05), (DOOR_H - 0.08) / 2 + 0.04, sz);
            shutter.castShadow = true;
            shutter.receiveShadow = true;
            dGrp.add(shutter);
          }
        }
      }

      const swing = op.swingDir ?? 1;
      if (op.type === 'double-door' || isFrench) {
        // Symmetrical double door / French door (2 leaves + 2 quarter-circle floor swing arcs)
        const leafW = Math.max(0.38, (w - 0.14) / 2);
        const leafH = DOOR_H - 0.08;
        for (const hingeSide of [-1, 1]) {
          const leafPivot = new THREE.Group();
          leafPivot.position.set(hingeSide * (w / 2 - 0.05), 0, swing * (t / 2));
          leafPivot.rotation.y = hingeSide * swing * 0.90;
          if (isFrench) {
            const fOuter = new THREE.Mesh(new THREE.BoxGeometry(leafW, leafH, 0.045), matWinFrame);
            fOuter.position.set(-hingeSide * (leafW / 2), leafH / 2 + 0.04, 0);
            const fGlass = new THREE.Mesh(new THREE.BoxGeometry(leafW - 0.10, leafH - 0.24, 0.052), matWinGlass);
            fGlass.position.set(-hingeSide * (leafW / 2), leafH / 2 + 0.08, 0);
            leafPivot.add(fOuter, fGlass);
          } else {
            const leaf = new THREE.Mesh(new THREE.BoxGeometry(leafW, leafH, 0.05), matDoorLeaf);
            leaf.position.set(-hingeSide * (leafW / 2), leafH / 2 + 0.04, 0);
            leaf.castShadow = true;
            leafPivot.add(leaf);
          }
          dGrp.add(leafPivot);

          const arcPts = [];
          for (let k = 0; k <= 10; k++) {
            const a = (k / 10) * (Math.PI / 2);
            const ax = hingeSide * (w / 2 - 0.05) - hingeSide * Math.cos(a) * leafW;
            const az = swing * (t / 2) + swing * Math.sin(a) * leafW;
            arcPts.push(new THREE.Vector3(ax, 0.085, az));
          }
          dGrp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(arcPts), matDoorSwing));
        }
      } else {
        // Slightly ajar single wooden door leaf + architectural floor swing arc
        const hingeSide = op.hingeStart === false ? 1 : -1;
        const leafW = Math.max(0.55, w - 0.12);
        const leafPivot = new THREE.Group();
        leafPivot.position.set(hingeSide * (w / 2 - 0.05), 0, swing * (t / 2));
        leafPivot.rotation.y = hingeSide * swing * 0.95; // open ~55° matching floor swing arc!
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
      }
      activeFloorTarget.add(dGrp);
    }
    cur = end;
  }
  if (cur < totalLen - 0.02) {
    addWallSeg(x0 + ux * cur, z0 + uz * cur, x1, z1, t, mat, wallH, 0);
  }
}

// -------------------------------------------------------------------------
// 1. EXTERIOR STONE WALLS (58 cm) WITH EXACT WINDOWS FROM PLAN_DU_CHATEAU.PDF
// -------------------------------------------------------------------------
// Continuous FLUSH SE Front Wall (Z = +5.64, straight across SW tower + central body + NE tower = 23.7 m!)
// 7 front windows: SW tower (1) + SW front room (2) + central corridor (1) + NE front room (2) + NE tower (1)
addWallWithOpenings(-11.82, 5.64, 11.88, 5.64, 0.58, matWallCut, [
  { pos: 2.35, width: 0.96, type: 'window', shutters: 1 },  // SW tower front window
  { pos: 6.62, width: 0.96, type: 'window', shutters: 1 },  // SW front room window 1 (X = -5.20)
  { pos: 9.22, width: 0.96, type: 'window', shutters: 1 },  // SW front room window 2 (X = -2.60)
  { pos: 11.82, width: 0.96, type: 'window', shutters: 1 }, // Central corridor window (X = 0.00)
  { pos: 14.42, width: 0.96, type: 'window', shutters: 1 }, // NE front room window 1 (X = +2.60)
  { pos: 17.02, width: 0.96, type: 'window', shutters: 1 }, // NE front room window 2 (X = +5.20)
  { pos: 21.25, width: 0.99, type: 'window', shutters: 1 }  // NE tower front window
]);

// Central NW Back Wall (Z = -5.64, X from -7.14 to +7.14)
addWallWithOpenings(-7.14, -5.64, 7.14, -5.64, 0.58, matWallCut, [
  { pos: 0.85, width: 0.90, type: 'door', swingDir: -1 } // Back-SW access toward annex/gîtes
]);

// SW Exterior Wall behind SW Tower (X = -6.85, Z from -5.64 to +0.72) — has 96 cm window into rear SW room!
addWallWithOpenings(-6.85, -5.64, -6.85, 0.72, 0.58, matWallCut, [
  { pos: 1.05, width: 0.96, type: 'window', shutters: 1 }
]);

// SW Square Tower (4.38 x 4.33 m int, X in [-11.82 .. -6.85], Z in [+0.72 .. +5.64] — front wall aligned!)
addWallWithOpenings(-11.82, 0.72, -11.82, 5.64, 0.58, matWallCut, [
  { pos: 2.45, width: 0.96, type: 'window', shutters: 1 } // SW tower side window
]);
// Back NW wall of T1 with high narrow vertical window in the NE WC closet!
addWallWithOpenings(-11.82, 0.72, -6.85, 0.72, 0.58, matWallCut, [
  { pos: 4.10, width: 0.44, sill: 1.42, height: 0.98, type: 'window' }
]);

// NE Square Tower (4.45 x 4.33 m int, X in [+6.85 .. +11.88], Z in [+0.72 .. +5.64] — front wall aligned!)
addWallWithOpenings(11.88, 0.72, 11.88, 5.64, 0.58, matWallCut, [
  { pos: 2.45, width: 0.99, type: 'window', shutters: -1 } // NE tower side window
]);

// NE Rear Overhang ("débordement / balcon" with NW Shower S2 + Round Corner Turret TR):
// Exact PLAN_DU_CHATEAU.pdf dimensions: 2.00 m wide (X = 6.85 -> 8.85) & stops at Z = -2.85, cleanly BEFORE C4b's NE window!
addWallWithOpenings(8.85, -2.85, 8.85, -0.75, 0.34, matWallCut, [
  { pos: 1.05, width: 0.86, type: 'window' } // Diamond-lattice window on NE overhang wall
]);
addWallSeg(7.14, -2.85, 8.85, -2.85, 0.34, matWallCut);

// Adjoining NW annex room A behind C2 (same full width as C2: X in [-6.85 .. -1.36], extending NW to Z = -12.20!)
addWallSeg(-6.85, -12.20, -1.36, -12.20, 0.45, matWallCut);
addWallSeg(-6.85, -12.20, -6.85, -5.64, 0.45, matWallCut);
addWallSeg(-1.36, -12.20, -1.36, -5.64, 0.45, matWallCut);
// Dark void + broken floor joists/planks showing the partially collapsed floor!
addFloorSlab(-6.60, -1.58, -11.95, -5.92, -0.02, 0.04, new THREE.MeshStandardMaterial({ color: '#1f1b18', roughness: 0.96 }));
addFloorSlab(-6.60, -4.40, -7.45, -5.92, 0.03, 0.06, matParquet); // remaining intact floor edge near C2 doorway
for (let j = 0; j < 10; j++) {
  const joist = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.10, 0.14), matWood);
  joist.position.set(-4.10, 0.01, -6.25 - j * 0.58);
  if (j === 3 || j === 4 || j === 7) joist.rotation.z = j === 7 ? -0.11 : 0.12;
  floorGroup.add(joist);
}
for (const [px, pz, rx, ry, rz] of [[-4.2, -8.1, 0.28, 0.18, -0.22], [-2.9, -10.3, -0.22, -0.15, 0.19]]) {
  const brokenPlank = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.05, 0.62), matParquet);
  brokenPlank.position.set(px, -0.06, pz);
  brokenPlank.rotation.set(rx, ry, rz);
  floorGroup.add(brokenPlank);
}

// -------------------------------------------------------------------------
// 2. INTERIOR LOAD-BEARING WALLS (40-58 cm) & EXACT DOORWAYS
// -------------------------------------------------------------------------
// Wall between Central Body & SW Tower T1 (X = -6.85, Z from +0.72 to +5.64) -> door into T1
addWallWithOpenings(-6.85, 0.72, -6.85, 5.64, 0.55, matWallCut, [
  { pos: 2.25, width: 0.88, type: 'door', swingDir: 1 }
]);

// Wall between Central Body & NE Wing (X = +6.85, Z from -5.64 to +5.64)
// Openings: C4b NE window (neFirstWin at Z = -4.59, cleanly NW of overhang!), door from C4a into TR/S2, & door from C3 into T2!
addWallWithOpenings(6.85, -5.64, 6.85, 5.64, 0.55, matWallCut, [
  { pos: 1.05, width: 0.96, type: 'window', shutters: -1 },                  // C4b NE exterior window (neFirstWin, Z ≈ -4.59)
  { pos: 4.55, width: 0.86, type: 'door', swingDir: -1 },                    // Door from C4a into TR/S2 (further SE at Z ≈ -1.09, leaving NW wall->door for shower S2!)
  { pos: 9.86, width: 0.88, type: 'door', swingDir: -1, hingeStart: false }  // Door from C3 into T2 near SE front corner (Z ≈ +4.22)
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
// Central Douche S1 (2.81 x 2.24 m) & Sas S0 (1.78 x 2.24 m) at X in [1.36 .. 3.60] — solid partition between S0/S1 & C4a/C4b (no door!)
addWallSeg(3.60, -5.64, 3.60, -0.45, 0.12, matPartition);
addWallWithOpenings(1.36, -2.54, 3.60, -2.54, 0.12, matPartition, [
  { pos: 1.15, width: 0.72, type: 'door', swingDir: -1 } // Door into central Douche S1
]);

// C4 SPLIT INTO TWO ROOMS: C4a (front/SW half) & C4b (NE/North débarras with electric heaters!)
addWallWithOpenings(3.60, -2.95, 6.85, -2.95, 0.12, matPartition, [
  { pos: 1.60, width: 0.78, type: 'door', swingDir: -1 }
]);

// T1 (Tour SO): 2 rectangular (90°) walled closets on the NW wall (Z = +0.72), matching photo & PLAN_DU_CHATEAU.pdf!
//   - SW/West NW corner closet (hinged SW, X in [-11.53 .. -10.50], Z in [+0.72 .. +1.88])
addWallSeg(-10.50, 0.72, -10.50, 1.88, 0.12, matPartition);
addWallWithOpenings(-11.53, 1.88, -10.50, 1.88, 0.12, matPartition, [
  { pos: 0.52, width: 0.68, type: 'door', swingDir: 1, hingeStart: true }
]);
//   - NE/North NW corner closet (WC + small sink, hinged NE, X in [-8.30 .. -7.13], Z in [+0.72 .. +1.98])
addWallSeg(-8.30, 0.72, -8.30, 1.98, 0.12, matPartition);
addWallWithOpenings(-8.30, 1.98, -7.13, 1.98, 0.12, matPartition, [
  { pos: 0.58, width: 0.68, type: 'door', swingDir: 1, hingeStart: false }
]);
addToilet(-7.95, 1.22, 0);
addSink(-7.42, 1.50, -Math.PI / 2, false);

// C1 (Ch. SO Avant — "Romance" double bedroom): symmetrical 19th-c. alcove with CONCAVE quarter-circle curved corner closets!
//   Matches images/chambre-double.jpg & PLAN_DU_CHATEAU.pdf:
//   - Central bed alcove X in [-5.15 .. -2.99], straight side walls Z in [+0.05 .. +0.95]
//   - Concave quarter-circle curves (R = 0.56 m) sweeping forward to flat closet door faces at Z = +1.51
const c1CurveSegs = 12;
const c1CurveR = 0.56;
//   - SW/West NW corner closet with COLLAPSED SINK inside (front door hinged SW, X in [-6.58 .. -5.71])
addWallSeg(-5.15, 0.05, -5.15, 0.95, 0.12, matPartition);
for (let c = 0; c < c1CurveSegs; c++) {
  const a0 = -Math.PI / 2 - (c / c1CurveSegs) * (Math.PI / 2);
  const a1 = -Math.PI / 2 - ((c + 1) / c1CurveSegs) * (Math.PI / 2);
  addWallSeg(
    -5.15 + Math.cos(a0) * c1CurveR, 1.51 + Math.sin(a0) * c1CurveR,
    -5.15 + Math.cos(a1) * c1CurveR, 1.51 + Math.sin(a1) * c1CurveR,
    0.12, matPartition
  );
}
addWallWithOpenings(-6.58, 1.51, -5.71, 1.51, 0.12, matPartition, [
  { pos: 0.44, width: 0.70, type: 'door', swingDir: 1, hingeStart: true }
]);
addSink(-6.12, 0.78, 0, true);

//   - NE/North NW corner closet (mirror concave curve; front door hinged NE, X in [-2.43 .. -1.56])
addWallSeg(-2.99, 0.05, -2.99, 0.95, 0.12, matPartition);
for (let c = 0; c < c1CurveSegs; c++) {
  const a0 = -Math.PI / 2 + (c / c1CurveSegs) * (Math.PI / 2);
  const a1 = -Math.PI / 2 + ((c + 1) / c1CurveSegs) * (Math.PI / 2);
  addWallSeg(
    -2.99 + Math.cos(a0) * c1CurveR, 1.51 + Math.sin(a0) * c1CurveR,
    -2.99 + Math.cos(a1) * c1CurveR, 1.51 + Math.sin(a1) * c1CurveR,
    0.12, matPartition
  );
}
addWallWithOpenings(-2.43, 1.51, -1.56, 1.51, 0.12, matPartition, [
  { pos: 0.44, width: 0.70, type: 'door', swingDir: 1, hingeStart: false }
]);

//   - Two small corner bedside shelves tucked inside the bed alcove (matching chambre-double.jpg)
const matShelfVelvet = new THREE.MeshStandardMaterial({ color: '#7d242c', roughness: 0.85 });
for (const [sx, sz, sRot] of [[-5.02, 0.32, 0], [-3.12, 0.32, -Math.PI / 2]]) {
  const shelf = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.06, 10, 1, false, 0, Math.PI / 2),
    matShelfVelvet
  );
  shelf.position.set(sx, 0.72, sz);
  shelf.rotation.y = sRot;
  floorGroup.add(shelf);
}

// C3 (Ch. NE Avant): sink in the WEST corner (-X, -Z) against the SW wall (X = +1.56)!
addSink(1.86, 0.25, Math.PI / 2, false);

// T2 (Tour NE): 2 symmetrical CONVEX rounded-corner closets on NW wall (Z = +0.72), matching photo & PLAN_DU_CHATEAU.pdf!
//   - Bed-side straight walls come forward from Z = +0.72 to Z = +1.37, then curve CONVEXLY (R = 0.52 m)
//     around to narrow flush white doors against the side walls at Z = +1.89!
const t2CurveSegs = 12;
const t2CurveR = 0.52;
//   - West / SW-NW rounded closet (X in [+7.13 .. +8.31], center inside closet at (7.79, 1.37))
addWallSeg(8.31, 0.72, 8.31, 1.37, 0.12, matPartition);
for (let c = 0; c < t2CurveSegs; c++) {
  const a0 = (c / t2CurveSegs) * (Math.PI / 2);
  const a1 = ((c + 1) / t2CurveSegs) * (Math.PI / 2);
  addWallSeg(
    7.79 + Math.cos(a0) * t2CurveR, 1.37 + Math.sin(a0) * t2CurveR,
    7.79 + Math.cos(a1) * t2CurveR, 1.37 + Math.sin(a1) * t2CurveR,
    0.12, matPartition
  );
}
addWallWithOpenings(7.13, 1.89, 7.79, 1.89, 0.12, matPartition, [
  { pos: 0.33, width: 0.58, type: 'door', swingDir: 1, hingeStart: true }
]);
//   - North / NE-NW rounded closet beside NE pool-view window (X in [+10.41 .. +11.59], center inside closet at (10.93, 1.37))
addWallSeg(10.41, 0.72, 10.41, 1.37, 0.12, matPartition);
for (let c = 0; c < t2CurveSegs; c++) {
  const a0 = Math.PI - (c / t2CurveSegs) * (Math.PI / 2);
  const a1 = Math.PI - ((c + 1) / t2CurveSegs) * (Math.PI / 2);
  addWallSeg(
    10.93 + Math.cos(a0) * t2CurveR, 1.37 + Math.sin(a0) * t2CurveR,
    10.93 + Math.cos(a1) * t2CurveR, 1.37 + Math.sin(a1) * t2CurveR,
    0.12, matPartition
  );
}
addWallWithOpenings(10.93, 1.89, 11.59, 1.89, 0.12, matPartition, [
  { pos: 0.33, width: 0.58, type: 'door', swingDir: 1, hingeStart: false }
]);

// NE Tower back NW wall with high narrow vertical window in T2's NE closet!
addWallWithOpenings(6.85, 0.72, 11.88, 0.72, 0.45, matWallCut, [
  { pos: 4.18, width: 0.44, sill: 1.42, height: 0.98, type: 'window' }
]);
// Exterior curved stone wall of the round corner turret (joins T2 back wall Z=+0.72 cleanly to narrower NE overhang X=8.85, open internally toward S2!)
// Includes the narrow vertical NE WC window visible on facade-nord-est.jpg & 16.25.38 c.jpeg!
const turretSegs = 10;
for (let c = 0; c < turretSegs; c++) {
  const a0 = -Math.PI * 0.28 + (c / turretSegs) * (Math.PI * 0.52);
  const a1 = -Math.PI * 0.28 + ((c + 1) / turretSegs) * (Math.PI * 0.52);
  const rad = 1.12;
  const x0 = 7.78 + Math.cos(a0) * rad, z0 = -0.05 - Math.sin(a0) * rad;
  const x1 = 7.78 + Math.cos(a1) * rad, z1 = -0.05 - Math.sin(a1) * rad;
  if (c === 5 || c === 6) {
    // Narrow vertical WC window bay on NE curved turret face: sill + glass + lintel
    addWallSeg(x0, z0, x1, z1, 0.30, matWallCut, 1.05, 0);
    addWallSeg(x0, z0, x1, z1, 0.30, matWallCut, WALL_H - 2.15, 2.15);
    addWallSeg(x0, z0, x1, z1, 0.08, matWinGlass, 1.10, 1.05);
  } else {
    addWallSeg(x0, z0, x1, z1, 0.30, matWallCut);
  }
}
// Toilet inside the round corner turret backed against the SE wall (Z = +0.72, facing NW toward S2!)
addToilet(7.88, 0.22, Math.PI);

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
  activeFloorTarget.add(b);
}

function addFireplace(x, z, rotY = 0, decorativeDarkMarble = false) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const matMantel = decorativeDarkMarble
    ? new THREE.MeshStandardMaterial({ color: '#3b4045', roughness: 0.38, metalness: 0.12 })
    : matStoneTrim;
  // Hearth slab on the parquet floor
  const hearth = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.06, 0.68),
    new THREE.MeshStandardMaterial({ color: decorativeDarkMarble ? '#596168' : '#cfc8ba', roughness: 0.48 })
  );
  hearth.position.set(0, 0.06, -0.18);
  // Side jambs & mantelpiece shelf
  const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 0.34), matMantel);
  jambL.position.set(-0.56, 0.55, 0);
  const jambR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 0.34), matMantel);
  jambR.position.set(0.56, 0.55, 0);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.18, 0.40), matMantel);
  lintel.position.set(0, 1.06, -0.02);
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.02, 0.12), matPartition);
  backWall.position.set(0, 0.54, 0.12);
  g.add(hearth, jambL, jambR, lintel, backWall);

  if (decorativeDarkMarble) {
    // Decorative cast-iron fireback plaque ("plaque de cheminée") & gilt mirror above (T1 south corner)
    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.72, 0.06),
      new THREE.MeshStandardMaterial({ color: '#4a3022', roughness: 0.72, metalness: 0.35 })
    );
    plaque.position.set(0, 0.42, 0.03);
    const mirrorFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.86, 0.05),
      new THREE.MeshStandardMaterial({ color: '#8f6b32', roughness: 0.42, metalness: 0.55 })
    );
    mirrorFrame.position.set(0, 1.78, 0.12);
    const mirrorGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.72, 0.06),
      new THREE.MeshStandardMaterial({ color: '#dce6ea', roughness: 0.12, metalness: 0.75 })
    );
    mirrorGlass.position.set(0, 1.78, 0.11);
    g.add(plaque, mirrorFrame, mirrorGlass);
  }
  floorGroup.add(g);
}

function addShowerTray(x, z) {
  const tray = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.12, 1.05), matShower);
  tray.position.set(x, 0.10, z);
  activeFloorTarget.add(tray);
}

// -------------------------------------------------------------------------
// 5. REAL ROOM FURNISHINGS MATCHING USER'S FIRSTHAND WALKTHROUGH
// -------------------------------------------------------------------------
// T1 (Tour SO): 2 single beds BETWEEN the 2 NW closets with headboards against the NW wall!
addBed(-9.94, 2.08, false, 0);
addBed(-8.86, 2.08, false, 0);

// C1 (Ch. SO Avant — "Romance"): double bed centered in the curved NW alcove
addBed(-4.07, 1.38, true, 0);

// C2 (Lingerie SO Arrière): double bed with headboard SE, covered with stacks of folded linen/blankets,
// plus NW dark-grey marble fireplace & gilt mirror right beside the arched door into A, corner radiator & nightstand (photo 16.43.13 g)!
addBed(-4.1, -1.55, true, Math.PI);
for (const [lx, lz, h] of [[-4.55, -1.25, 0.34], [-3.75, -1.45, 0.44], [-4.20, -2.05, 0.28], [-3.65, -2.10, 0.36]]) {
  const stack = new THREE.Mesh(new THREE.BoxGeometry(0.55, h, 0.48), matLinen);
  stack.position.set(lx, 0.60 + h / 2, lz);
  stack.castShadow = true;
  floorGroup.add(stack);
}
addFireplace(-3.95, -5.18, 0, true); // NW wall dark-grey marble fireplace + tall mirror right beside arched door to A
const c2Rad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.74, 0.76), matRadiator);
c2Rad.position.set(-6.34, 0.42, -4.92);
const c2Stand = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.38), matClosetWood);
c2Stand.position.set(-6.30, 0.35, -3.95);
floorGroup.add(c2Rad, c2Stand);

// C3 (Ch. NE Avant): canopy double bed with headboard against NE wall (+X), gold sofa between SE windows & corner radiator beside T2 door
addBed(5.35, 2.15, true, -Math.PI / 2);
const c3Sofa = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.62, 0.68), new THREE.MeshStandardMaterial({ color: '#9e7f34', roughness: 0.82 }));
c3Sofa.position.set(4.10, 0.34, 4.92);
c3Sofa.castShadow = true;
const c3Rad = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.68), matRadiator);
c3Rad.position.set(6.38, 0.42, 5.02);
floorGroup.add(c3Sofa, c3Rad);

// T2 (Tour NE): 2 dark-wood single beds BETWEEN the 2 convex rounded NW closets + small white desk near NE pool-view window
addBed(8.85, 2.04, false, 0);
addBed(9.87, 2.04, false, 0);
const t2Desk = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.76, 1.05), matShutter);
t2Desk.position.set(11.18, 0.40, 3.85);
t2Desk.castShadow = true;
floorGroup.add(t2Desk);

// Hall H (photo 16.43.10 g): tall wooden bookcase on NE wall, white-draped antique daybed along NE wall by SE window,
// burgundy-draped sofa on SW wall, tufted sage-green armchair + radiator in SW front corner & small Persian rug!
addBookcase(0.96, 1.35, -Math.PI / 2);
addAntiqueDaybed(0.72, 4.18, -Math.PI / 2);
const hSofa = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.68, 1.75), new THREE.MeshStandardMaterial({ color: '#6b2342', roughness: 0.85 }));
hSofa.position.set(-0.82, 0.38, 1.55);
hSofa.castShadow = true;
const hArmchair = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.78, 0.76), new THREE.MeshStandardMaterial({ color: '#8da176', roughness: 0.84 }));
hArmchair.position.set(-0.62, 0.42, 4.65);
hArmchair.castShadow = true;
const hRug = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.02, 1.25), new THREE.MeshStandardMaterial({ color: '#8c2838', roughness: 0.92 }));
hRug.position.set(0.10, 0.07, 3.85);
floorGroup.add(hSofa, hArmchair, hRug);

// C4b (NE/North storage room): stored electric wall heaters ("débarras chauffages électriques")
addElectricRadiator(4.25, -5.05, 0);
addElectricRadiator(5.35, -5.05, 0);
addElectricRadiator(6.25, -4.45, -Math.PI / 2);
addElectricRadiator(6.25, -3.55, -Math.PI / 2);

// Exact corner fireplaces (T1 south corner is decorative dark veined marble with cast-iron plaque & gilt mirror!)
addFireplace(-11.0, 4.85, -Math.PI / 4, true); // T1 south corner (decorative)
addFireplace(11.0, 4.85, Math.PI / 4, false);  // T2 front-NE corner
addFireplace(3.8, -0.12, Math.PI, false);      // C3 back wall

// Both shower trays: central S1 + NW side of the narrower NE overhang ("balcon")
addShowerTray(2.5, -4.5);                   // Central Douche S1
addShowerTray(7.92, -2.25);                 // Shower at NW end of the NE overhang (Z in [-2.85 .. -0.75])

// Named floating labels in every single 1st-floor room
const roomLabels = [
  ['T1', isEn ? 'SW Tower (Private)' : 'Tour SO (Privée)', -9.2, 3.2],
  ['C1', isEn ? 'SW Front (Family)' : 'Ch. SO (Familiale)', -4.1, 3.0],
  ['C2', isEn ? 'Linen Room (SW Rear)' : 'Lingerie (SO Arr.)', -4.1, -2.8],
  ['A', isEn ? 'Collapsed Floor' : 'Sol effondré', -4.1, -8.9],
  ['H', isEn ? 'Hall (Books & Daybed)' : 'Hall (Biblio & Divan)', 0.0, 2.3],
  ['S0', isEn ? 'Lobby' : 'Sas', 2.48, -1.5],
  ['S1', isEn ? 'Central Shower' : 'Douche centr.', 2.48, -4.1],
  ['C3', isEn ? 'NE Front (32 m²)' : 'Ch. NE Avant', 4.1, 2.8],
  ['C4a', isEn ? 'NE Rear Room' : 'Pièce NE Arr.', 5.2, -1.7],
  ['C4b', isEn ? 'Heater Storage' : 'Débarras rad.', 5.2, -4.2],
  ['T2', isEn ? 'NE Tower · Pool View' : 'Tour NE · Vue piscine', 9.4, 3.1],
  ['TR', isEn ? 'Round Turret (WC)' : 'Tour ronde (WC)', 8.15, -0.10],
  ['S2', isEn ? 'Overhang Shower' : 'Douche débord.', 8.0, -2.15]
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
// MODE 3 : PLAN 3D DU 2E ÉTAGE (MANSARDES, AILE SO & APPARTEMENT NE EN TRAVAUX)
// =========================================================================
activeFloorTarget = floor2Group;

const matFloorLightOak = new THREE.MeshStandardMaterial({ color: '#c4bfb7', roughness: 0.68 });
const matFloorReno = new THREE.MeshStandardMaterial({ color: '#b7b3ab', roughness: 0.92 });
const matLaceSkirt = new THREE.MeshStandardMaterial({ color: '#ece9e1', roughness: 0.85 });
const matPinkSpread = new THREE.MeshStandardMaterial({ color: '#b86a76', roughness: 0.85 });

// Plinth & floor slabs (central attic + both 3rd-storey square towers; no lower NE overhang!)
addFloorSlab(-7.6, 7.6, -6.4, 6.35, -0.20, 0.36, matStoneTrim);
addFloorSlab(-12.6, -7.0, 0.0, 6.35, -0.20, 0.36, matStoneTrim);
addFloorSlab(7.0, 12.6, 0.0, 6.35, -0.20, 0.36, matStoneTrim);

// Base parquet across SW wing, landing & towers
addFloorSlab(-7.14, 7.14, -5.65, 5.65, 0.03, 0.06, matParquet);
addFloorSlab(-11.82, -7.14, 0.72, 5.65, 0.03, 0.06, matParquet);
addFloorSlab(7.14, 11.88, 0.72, 5.65, 0.03, 0.06, matParquet);

// Pale grey-oak floor in central 3-dormer bedroom (matching photos!)
addFloorSlab(-3.90, 3.90, 0.35, 5.38, 0.045, 0.04, matFloorLightOak);
// Tiled bathroom floor in SDB2 (NE / staircase side of C2 volume!)
addFloorSlab(-3.45, -1.56, -5.35, -1.65, 0.045, 0.04, matTileFloor);
// Renovation subfloor across NE apartment (APT)
addFloorSlab(1.45, 6.85, -5.35, 0.35, 0.045, 0.04, matFloorReno);
addFloorSlab(3.90, 6.85, 0.35, 5.35, 0.045, 0.04, matFloorReno);
addFloorSlab(7.12, 11.60, 1.00, 5.35, 0.045, 0.04, matFloorReno);

// 1. EXTERIOR WALLS & EXACT 2ND-FLOOR WINDOWS / MANSARD DORMERS
// Front SE wall (Z = +5.64):
//   - SW tower (full height WALL_H, closed shutters)
//   - Central mansard attic X in [-6.85 .. +6.85] (reduced to kneewall height 1.08 m between the 5 mansard dormers!)
//   - NE tower (full height WALL_H, open shutters)
const MANSARD_KNEE_H = 1.08;
addWallWithOpenings(-11.82, 5.64, -6.85, 5.64, 0.58, matWallCut, [
  { pos: 2.35, width: 0.96, type: 'window', shutters: 1, shuttersClosed: true } // G2 (above T1) closed shutters
]);
addWallWithOpenings(-6.85, 5.64, 6.85, 5.64, 0.58, matWallCut, [
  { pos: 1.65, width: 0.96, type: 'window' },  // Front SW dormer #1 (X = -5.20, P2 small bedroom)
  { pos: 4.25, width: 0.96, type: 'window' },  // Central dormer #2 (X = -2.60, C2-Centre)
  { pos: 6.85, width: 0.96, type: 'window' },  // Central dormer #3 (X =  0.00, C2-Centre)
  { pos: 9.45, width: 0.96, type: 'window' },  // Central dormer #4 (X = +2.60, C2-Centre)
  { pos: 12.05, width: 0.96, type: 'window' }  // Front NE dormer #5 (X = +5.20, APT renovation)
], MANSARD_KNEE_H);
addWallWithOpenings(6.85, 5.64, 11.88, 5.64, 0.58, matWallCut, [
  { pos: 2.58, width: 0.99, type: 'window', shutters: 1 } // NE tower front window (X = +9.43, APT renovation)
]);

// Rear NW wall (Z = -5.64): 3 identical rear mansard dormers at X = -4.20, 0.00, +4.20 (all same height & size, on 1.08 m kneewall!)
addWallWithOpenings(-7.14, -5.64, 7.14, -5.64, 0.58, matWallCut, [
  { pos: 2.94, width: 0.96, type: 'window' }, // Rear SW dormer (X = -4.20, inside D2)
  { pos: 7.14, width: 0.96, type: 'window' }, // Rear MIDDLE dormer (X = 0.00, over E2 stairs — same height & size!)
  { pos: 11.34, width: 0.96, type: 'window' } // Rear NE dormer (X = +4.20, inside APT)
], MANSARD_KNEE_H);

// SW Tower 3rd storey (G2 above T1) & SW rear hipped-roof (croupe) kneewall
addWallWithOpenings(-11.82, 0.72, -11.82, 5.64, 0.58, matWallCut, [
  { pos: 2.45, width: 0.96, type: 'window', shutters: 1 }
]);
addWallSeg(-11.82, 0.72, -6.85, 0.72, 0.58, matWallCut);
addWallSeg(-6.85, -5.64, -6.85, 0.72, 0.58, matWallCut, MANSARD_KNEE_H, 0);

// NE Tower 3rd storey (APT) & NE rear hipped-roof (croupe) kneewall (with the NE roof dormer rising above!)
addWallWithOpenings(11.88, 0.72, 11.88, 5.64, 0.58, matWallCut, [
  { pos: 2.45, width: 0.99, type: 'window', shutters: -1 }
]);
addWallSeg(6.85, 0.72, 11.88, 0.72, 0.58, matWallCut);
addWallWithOpenings(6.85, -5.64, 6.85, 0.72, 0.58, matWallCut, [
  { pos: 3.50, width: 0.96, type: 'window' } // NE roof dormer above overhang/turret (matching NE facade photo!)
], MANSARD_KNEE_H);

// 2. INTERIOR PARTITIONS & EXACT DOORWAYS ON 2ND FLOOR
// Wall between G2 (above T1) and P2 (small SW front room): COMMUNICATING DOOR ON THE SE SIDE!
addWallWithOpenings(-6.85, 0.72, -6.85, 5.64, 0.52, matWallCut, [
  { pos: 3.65, width: 0.86, type: 'door', swingDir: 1 } // SE-side door (Z ≈ +4.37)
]);

// Wall between NE apartment central bay & NE tower (X = 6.85, thickness 0.58 m -> X in [6.56..7.14]):
// Full-height load-bearing tower wall closing all 4 corners of the 3rd-storey NE tower cleanly (Z in [0.43..5.93]),
// with open doorway (Z in [2.72..3.62], height 2.05 m) framed on the central-bay face by the sloped oak rafters
// of photo 055_apt-2e-travaux.jpg (SE mansard slope & NW roof valley)!
{
  const aptWallShape = new THREE.Shape();
  aptWallShape.moveTo(0.43, 0);
  aptWallShape.lineTo(2.72, 0);
  aptWallShape.lineTo(2.72, 2.05);
  aptWallShape.lineTo(3.62, 2.05);
  aptWallShape.lineTo(3.62, 0);
  aptWallShape.lineTo(5.93, 0);
  aptWallShape.lineTo(5.93, WALL_H);
  aptWallShape.lineTo(0.43, WALL_H);
  aptWallShape.closePath();
  const aptWallGeo = new THREE.ExtrudeGeometry(aptWallShape, { depth: 0.58, bevelEnabled: false });
  const aptWallMesh = new THREE.Mesh(aptWallGeo, matWallCut);
  // rotation.y = -PI/2 maps local (x, y, z) -> world (-z, y, +x), so z_local in [0..0.58] spans X in [6.56..7.14]
  aptWallMesh.rotation.y = -Math.PI / 2;
  aptWallMesh.position.set(7.14, 0, 0);
  aptWallMesh.castShadow = true;
  aptWallMesh.receiveShadow = true;
  floor2Group.add(aptWallMesh);

  // Exposed oak rafters & timber lintel framing the sloped roof junction on the central-bay face (X ≈ 6.50)
  const matAptRafter = new THREE.MeshStandardMaterial({ color: '#7d5634', roughness: 0.88 });
  const addAptSlopedRafter = (z0, y0, z1, y1, xPos = 6.50, thick = 0.14) => {
    const len = Math.hypot(z1 - z0, y1 - y0);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(thick, 0.14, len), matAptRafter);
    beam.position.set(xPos, (y0 + y1) / 2 + 0.03, (z0 + z1) / 2);
    // rotation.x: y' = -z*sin(a), z' = z*cos(a) -> for slope dy/dz, angle = -atan2(dy, dz)
    beam.rotation.x = -Math.atan2(y1 - y0, z1 - z0);
    beam.castShadow = true;
    floor2Group.add(beam);
  };
  // Steep SE roof rafter descending from above doorway to SE kneewall (1.08 m)
  addAptSlopedRafter(3.02, 2.60, 5.32, MANSARD_KNEE_H, 6.50, 0.14);
  // Parallel secondary timber beam on SE slope (doubled rafter visible in photo 055)
  addAptSlopedRafter(3.15, 2.52, 5.18, 1.18, 6.36, 0.11);
  // Opposing NW valley rafter descending on the left of the doorway
  addAptSlopedRafter(1.01, MANSARD_KNEE_H, 2.88, 2.60, 6.50, 0.14);
  // Timber lintel across doorway soffit
  const aptLintel = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.10, 0.94), matAptRafter);
  aptLintel.position.set(6.85, 2.08, 3.17);
  floor2Group.add(aptLintel);
}

// Helper for interior partitions running perpendicular to a mansard outer wall:
// full height WALL_H inside, sloping cleanly down to MANSARD_KNEE_H (1.08 m) over the outer 1.05 m run!
function addMansardPartition(x, zInner, zOuter, t, mat) {
  const dir = Math.sign(zOuter - zInner);
  const zSlopeStart = zOuter - dir * 1.05;
  const s = new THREE.Shape();
  s.moveTo(zInner, 0);
  s.lineTo(zOuter, 0);
  s.lineTo(zOuter, MANSARD_KNEE_H);
  s.lineTo(zSlopeStart, WALL_H);
  s.lineTo(zInner, WALL_H);
  s.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }), mat);
  m.rotation.y = -Math.PI / 2;
  m.position.set(x + t / 2, 0, 0);
  m.castShadow = true;
  m.receiveShadow = true;
  floor2Group.add(m);
}

// Wall dividing P2 (small SW front room) & C2-Centre (3-dormer central bedroom) at X = -3.90
addMansardPartition(-3.90, 0.35, 5.35, 0.14, matPartition);

// Wall dividing C2-Centre (3-dormer central bedroom) & NE Apartment (APT) at X = +3.90
addMansardPartition(3.90, 0.35, 5.35, 0.18, matPartition);

// Wall between central staircase landing E2 (X = +1.36) & NE Apartment (APT) on NW half (sloped outer mansard end!)
addMansardPartition(1.36, -4.30, -5.35, 0.24, matWallCut);
addWallWithOpenings(1.36, -4.30, 1.36, 0.35, 0.24, matWallCut, [
  { pos: 3.56, width: 0.86, type: 'door', swingDir: -1 } // Entry door into NE apartment (Z = -0.74)
]);

// Helper for short sloped wall wing meeting the SW croupe slope (X in [-6.56 .. xJoin] at fixed z)
function addSwCroupeWallWing(zPos, xJoin, t, mat) {
  const yJoin = Math.min(WALL_H, MANSARD_KNEE_H + ((xJoin - (-6.56)) / 1.05) * (WALL_H - MANSARD_KNEE_H));
  const s = new THREE.Shape();
  s.moveTo(-6.56, 0);
  s.lineTo(xJoin, 0);
  s.lineTo(xJoin, yJoin);
  s.lineTo(-6.56, MANSARD_KNEE_H);
  s.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }), mat);
  m.position.set(0, 0, zPos - t / 2);
  m.castShadow = true;
  m.receiveShadow = true;
  floor2Group.add(m);
}

// Wall along SE edge of landing/corridor (Z = +0.35): doors into P2 & C2-Centre
addSwCroupeWallWing(0.35, -5.76, 0.14, matPartition);
addWallWithOpenings(-5.76, 0.35, -3.90, 0.35, 0.14, matPartition, [
  { pos: 0.41, width: 0.82, type: 'door', swingDir: 1 } // Door from corridor H2 into P2 (X = -5.35)
]);
addWallWithOpenings(-3.90, 0.35, 3.90, 0.35, 0.14, matPartition, [
  { pos: 3.90, width: 0.88, type: 'door', swingDir: 1 } // Centered door from landing E2 into C2-Centre
]);

// Volume above C2 (X in [-6.85 .. -1.36], Z in [-5.64 .. +0.35]) split into 3 rooms:
//   - H2 corridor along Z in [-1.65 .. +0.35], separated from stairwell E2 by a wall + door at X = -1.36!
//   - D2 small storage bedroom on SW side (X in [-6.58 .. -3.45], Z in [-5.35 .. -1.65]) with rear SW dormer!
//   - SDB2 shower room on NE / staircase side (X in [-3.45 .. -1.56], Z in [-5.35 .. -1.65]): shower West corner, WC North corner!
addMansardPartition(-1.36, -4.30, -5.35, 0.24, matWallCut);
addWallWithOpenings(-1.36, -4.30, -1.36, 0.35, 0.24, matWallCut, [
  { pos: 3.65, width: 0.86, type: 'door', swingDir: 1 } // Door between stairwell E2 & corridor H2 (Z = -0.65)
]);
addMansardPartition(-3.45, -1.65, -5.35, 0.12, matPartition); // Divider between D2 (SW) & SDB2 (staircase side)
addSwCroupeWallWing(-1.65, -5.50, 0.12, matPartition);
addWallWithOpenings(-5.50, -1.65, -1.36, -1.65, 0.12, matPartition, [
  { pos: 0.40, width: 0.80, type: 'door', swingDir: -1 }, // Door into D2 small storage room (X = -5.10)
  { pos: 3.00, width: 0.78, type: 'door', swingDir: -1 }  // Door into SDB2 shower room (X = -2.50)
]);

// 3. CENTRAL STAIRWELL ARRIVAL (E2): arrives on SW side (-0.56), guardrail closes off NE side (+0.56)!
const stair2Grp = new THREE.Group();
stair2Grp.position.set(0, 0, -3.55);
const wellVoid2 = new THREE.Mesh(
  new THREE.BoxGeometry(2.24, 0.08, 3.35),
  new THREE.MeshStandardMaterial({ color: '#241e19', roughness: 0.96 })
);
wellVoid2.position.set(0, 0.05, -0.15);
stair2Grp.add(wellVoid2);
for (let s = 0; s < 10; s++) {
  const step = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.16, 0.28), matWood);
  step.position.set(-0.56, 0.04 - s * 0.17, 1.38 - s * 0.28);
  stair2Grp.add(step);
}
// Wooden guardrail closing off the NE half (+0.56) of the open stairwell
const railFront = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.92, 0.08), matWood);
railFront.position.set(0.56, 0.52, 1.52);
const railMid = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, 3.05), matWood);
railMid.position.set(0, 0.52, 0);
stair2Grp.add(railFront, railMid);
floor2Group.add(stair2Grp);

// 4. SLOPED WHITE MANSARD CEILING RAMPS ("RAMPANTS MANSARDÉS") BETWEEN THE DORMERS IN M2, P2 & D2!
//    Slopes inward from kneewall height (y = 1.08 m) at the outer wall up to y = WALL_H (2.65 m) ~1.10 m inside,
//    leaving every dormer bay cut cleanly open just like floor2-central-1.jpg & floor2-central-2.jpg!
const matMansardSlope = new THREE.MeshStandardMaterial({ color: '#f5f2eb', roughness: 0.86, side: THREE.DoubleSide });
const matMansardTimber = new THREE.MeshStandardMaterial({ color: '#9c7852', roughness: 0.90, side: THREE.DoubleSide });
function addMansardSlope(x0, x1, zWall, inwardSign, mat = matMansardSlope) {
  const w = x1 - x0;
  if (w < 0.15) return;
  const run = 1.05;
  const rise = WALL_H - MANSARD_KNEE_H; // 1.57 m rise over 1.05 m horizontal run (~56° attic slope)
  const slopeLen = Math.hypot(run, rise);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, slopeLen), mat);
  // Start flush on the inner face of the kneewall (zWall = ±5.35) so there is zero gap with the vertical wall!
  slab.position.set((x0 + x1) / 2, MANSARD_KNEE_H + rise / 2, zWall + inwardSign * (run / 2));
  // Right-hand rule around +X: y' = -z*sin(theta).
  // For inwardSign = -1 (SE wall, inward is -Z), theta > 0 lifts -Z up and drops +Z down at the outer wall.
  // For inwardSign = +1 (NW wall, inward is +Z), theta < 0 lifts +Z up and drops -Z down at the outer wall.
  slab.rotation.x = -inwardSign * Math.atan2(rise, run);
  slab.castShadow = true;
  slab.receiveShadow = true;
  floor2Group.add(slab);
}
// Front SE wall (Z = +5.35, sloping inward toward -Z):
//   - P2 (left & right of front SW dormer at X = -5.20, width 0.96 -> [-5.68 .. -4.72])
addMansardSlope(-6.59, -5.66, 5.35, -1);
addMansardSlope(-4.74, -3.90, 5.35, -1);
//   - M2 Central 3-dormer bedroom (between dormers at -2.60, 0.00, +2.60 — right above the 2 lace-skirted consoles!)
addMansardSlope(-3.90, -3.06, 5.35, -1);
addMansardSlope(-2.14, -0.46, 5.35, -1); // Left sloped ramp above left lace console
addMansardSlope(0.46, 2.14, 5.35, -1);   // Right sloped ramp above right lace console
addMansardSlope(3.06, 3.90, 5.35, -1);
//   - APT NE apartment SE wall (exposed timber planking around front NE dormer at X = +5.20 -> [4.72 .. 5.68], flush with NE tower wall X = 6.56!)
addMansardSlope(3.90, 4.74, 5.35, -1, matMansardTimber);
addMansardSlope(5.66, 6.58, 5.35, -1, matMansardTimber);
// Rear NW wall (Z = -5.35, sloping inward toward +Z):
//   - D2 small storage room (right of rear SW dormer at X = -4.20 -> [-4.68 .. -3.72]; left side mitered below at West hip ridge!)
addMansardSlope(-3.74, -3.45, -5.35, 1);
//   - SDB2 shower room (between X = -3.45 partition and X = -1.36 stairwell wall)
addMansardSlope(-3.45, -1.36, -5.35, 1);
//   - E2 central stairwell (left & right of rear middle dormer at X = 0.00 -> [-0.48 .. +0.48])
addMansardSlope(-1.36, -0.46, -5.35, 1);
addMansardSlope(0.46, 1.36, -5.35, 1);
//   - APT NE apartment NW wall (exposed timber planking around rear NE dormer at X = +4.20 -> [3.72 .. 4.68])
addMansardSlope(1.36, 3.74, -5.35, 1, matMansardTimber);

// Cleanly mitered 3D trapezoid roof slab (4 exact coplanar corners b0, b1, t1, t0 extruded by thick)
// so intersecting hip slopes in the North & West corners meet edge-to-edge along the 45° arêtier with zero overlap!
function addMansardTrapezoid(b0, b1, t1, t0, mat, thick = 0.08) {
  const v0 = new THREE.Vector3(...b0), v1 = new THREE.Vector3(...b1);
  const v2 = new THREE.Vector3(...t1), v3 = new THREE.Vector3(...t0);
  const e1 = new THREE.Vector3().subVectors(v1, v0);
  const e2 = new THREE.Vector3().subVectors(v3, v0);
  const n = new THREE.Vector3().crossVectors(e1, e2).normalize();
  if (n.y < 0) n.negate();
  const half = n.clone().multiplyScalar(thick / 2);
  const p = [v0, v1, v2, v3].map(v => v.clone().add(half));       // top face 0..3
  const q = [v0, v1, v2, v3].map(v => v.clone().sub(half));       // bottom face 4..7
  const pts = [...p, ...q];
  const pos = [];
  const pushTri = (a, b, c) => {
    pos.push(pts[a].x, pts[a].y, pts[a].z, pts[b].x, pts[b].y, pts[b].z, pts[c].x, pts[c].y, pts[c].z);
  };
  // Top face & bottom face
  pushTri(0, 1, 2); pushTri(0, 2, 3);
  pushTri(4, 6, 5); pushTri(4, 7, 6);
  // 4 side edges
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    pushTri(i, i + 4, j + 4);
    pushTri(i, j + 4, j);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  floor2Group.add(mesh);
}

// West corner of D2: NW slope & SW croupe slope (D2 + H2) flush on kneewalls (-6.56, -5.35), mitered cleanly along 45° West hip ridge!
addMansardTrapezoid(
  [-6.56, MANSARD_KNEE_H, -5.35],
  [-4.68, MANSARD_KNEE_H, -5.35],
  [-4.68, WALL_H, -4.30],
  [-5.51, WALL_H, -4.30],
  matMansardSlope
);
addMansardTrapezoid(
  [-6.56, MANSARD_KNEE_H, 0.72],
  [-6.56, MANSARD_KNEE_H, -5.35],
  [-5.51, WALL_H, -4.30],
  [-5.51, WALL_H, 0.72],
  matMansardSlope
);

// North corner of APT: NW slope & NE croupe slope flush on kneewalls (6.56, -5.35), mitered cleanly along 45° North hip ridge!
addMansardTrapezoid(
  [4.68, MANSARD_KNEE_H, -5.35],
  [6.56, MANSARD_KNEE_H, -5.35],
  [5.51, WALL_H, -4.30],
  [4.68, WALL_H, -4.30],
  matMansardTimber
);

// Close triangular dormer cheeks ("joues de lucarne") & top soffit/roof cap between every mansard window and the roof slope!
function addDormerEnclosureZ(dx, zWall, inwardSign, winW = 0.96) {
  const halfW = winW / 2;
  const cheekT = 0.14;
  const zFace = zWall; // centerline ±5.64 (flush inside the 0.58 m dormer piers without poking outside!)
  const zSlopeBot = zWall + inwardSign * 0.29;      // flush on inner kneewall face (±5.35), matching addMansardSlope!
  const zSlopeTop = zSlopeBot + inwardSign * 1.05;  // where mansard slope reaches WALL_H (±4.30)
  // 4-point cheek polygon in (Z, Y) sealing exact space between dormer pier & mansard roof slope
  const cheekShape = new THREE.Shape();
  cheekShape.moveTo(zFace, MANSARD_KNEE_H);
  cheekShape.lineTo(zFace, WALL_H);
  cheekShape.lineTo(zSlopeTop, WALL_H);
  cheekShape.lineTo(zSlopeBot, MANSARD_KNEE_H);
  cheekShape.closePath();
  const cheekGeo = new THREE.ExtrudeGeometry(cheekShape, { depth: cheekT, bevelEnabled: false });
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(cheekGeo, matWallCut);
    // rotation.y = -PI/2 maps local (x, y, z) -> world (-z, y, +x); z_local in [0..cheekT] spans [xPos - cheekT .. xPos]
    cheek.rotation.y = -Math.PI / 2;
    const xOuterEdge = side > 0 ? (dx + halfW + cheekT) : (dx - halfW);
    cheek.position.set(xOuterEdge, 0, 0);
    cheek.castShadow = true;
    cheek.receiveShadow = true;
    floor2Group.add(cheek);
  }
  // Flat dormer roof/ceiling cap connecting dormer lintel inward to mansard slope top
  const capDepth = Math.abs(zFace - zSlopeTop);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(winW + cheekT * 2, 0.08, capDepth), matWallCut);
  cap.position.set(dx, WALL_H - 0.04, (zFace + zSlopeTop) / 2);
  cap.castShadow = true;
  cap.receiveShadow = true;
  floor2Group.add(cap);
}
for (const dx of [-5.20, -2.60, 0.00, 2.60, 5.20]) {
  addDormerEnclosureZ(dx, 5.64, -1, 0.96);
}
for (const dx of [-4.20, 0.00, 4.20]) {
  addDormerEnclosureZ(dx, -5.64, 1, 0.96);
}

// NE croupe (hipped roof slope) along X = +6.56 sloping inward toward -X around the NE dormer (Z = -2.14)
function addMansardSlopeX(z0, z1, xInnerFace, inwardSign, mat = matMansardTimber) {
  const w = z1 - z0;
  if (w < 0.15) return;
  const run = 1.05;
  const rise = WALL_H - MANSARD_KNEE_H;
  const slopeLen = Math.hypot(run, rise);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.08, w), mat);
  const xStart = xInnerFace + inwardSign * 0.14;
  slab.position.set(xStart + inwardSign * (run / 2), MANSARD_KNEE_H + rise / 2, (z0 + z1) / 2);
  // Right-hand rule around +Z: y' = +x*sin(theta). For inwardSign = -1 (-X goes up), theta < 0.
  slab.rotation.z = inwardSign * Math.atan2(rise, run);
  slab.castShadow = true;
  slab.receiveShadow = true;
  floor2Group.add(slab);
}
// NE croupe slope (flush at xBot = 6.56 against inner face of X = 6.85 wall):
//   - NW side mitered cleanly at the 45° North hip ridge (arêtier)
//   - SE side runs flush to the NE tower corner (Z = +1.01) and connects seamlessly via the NW roof valley (noue) to aptWallMesh!
addMansardTrapezoid(
  [6.56, MANSARD_KNEE_H, -5.35],
  [6.56, MANSARD_KNEE_H, -2.62],
  [5.51, WALL_H, -2.62],
  [5.51, WALL_H, -4.30],
  matMansardTimber
);
addMansardTrapezoid(
  [6.56, MANSARD_KNEE_H, -1.66],
  [6.56, MANSARD_KNEE_H, 1.01],
  [5.51, WALL_H, 1.01],
  [5.51, WALL_H, -1.66],
  matMansardTimber
);
// Triangular roof valley (noue) sealing the NE croupe slope cleanly into the NE tower corner & NW doorway rafter!
addMansardTrapezoid(
  [6.56, MANSARD_KNEE_H, 1.01],
  [6.56, MANSARD_KNEE_H, 1.02],
  [6.56, 2.62, 2.85],
  [5.51, WALL_H, 1.01],
  matMansardTimber
);
// Close NE croupe dormer cheeks & top cap (Z = -2.14, width 0.96)
{
  const dz = -2.14, halfW = 0.48, cheekT = 0.14;
  const xFace = 6.85;
  const xSlopeBot = 6.56;
  const xSlopeTop = xSlopeBot - 1.05; // 5.51
  const cShape = new THREE.Shape();
  cShape.moveTo(xFace, MANSARD_KNEE_H);
  cShape.lineTo(xFace, WALL_H);
  cShape.lineTo(xSlopeTop, WALL_H);
  cShape.lineTo(xSlopeBot, MANSARD_KNEE_H);
  cShape.closePath();
  const cGeo = new THREE.ExtrudeGeometry(cShape, { depth: cheekT, bevelEnabled: false });
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(cGeo, matWallCut);
    const zStart = side > 0 ? (dz + halfW) : (dz - halfW - cheekT);
    cheek.position.set(0, 0, zStart);
    cheek.castShadow = true;
    cheek.receiveShadow = true;
    floor2Group.add(cheek);
  }
  const cap = new THREE.Mesh(new THREE.BoxGeometry(xFace - xSlopeTop, 0.08, 0.96 + cheekT * 2), matWallCut);
  cap.position.set((xFace + xSlopeTop) / 2, WALL_H - 0.04, dz);
  cap.castShadow = true;
  cap.receiveShadow = true;
  floor2Group.add(cap);
}

// 5. FURNISHINGS MATCHING PHOTOS & DESCRIPTION
// Central 3-dormer bedroom (C2-Centre):
//   - Two lace-skirted wooden dressing tables tucked between the 3 front dormers!
for (const tx of [-1.30, 1.30]) {
  const tbl = new THREE.Group();
  tbl.position.set(tx, 0.06, 4.92);
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.78, 0.78), matLaceSkirt);
  skirt.position.y = 0.39;
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.60, 0.06, 0.82), matClosetWood);
  top.position.y = 0.80;
  tbl.add(skirt, top);
  floor2Group.add(tbl);
}
//   - Antique carved wooden double bed with dusty-pink bedspread (headboard NE at X = +3.90!)
const c2Bed = new THREE.Group();
c2Bed.position.set(2.35, 0, 2.55);
c2Bed.rotation.y = -Math.PI / 2;
const c2Frame = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.38, 2.08), matWood);
c2Frame.position.y = 0.22;
const c2Matt = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.22, 1.96), matBed);
c2Matt.position.y = 0.46;
const c2Spread = new THREE.Mesh(new THREE.BoxGeometry(1.60, 0.14, 1.48), matPinkSpread);
c2Spread.position.set(0, 0.56, 0.24);
const c2Head = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.25, 0.12), matWood);
c2Head.position.set(0, 0.65, -1.02);
const c2Foot = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.92, 0.10), matWood);
c2Foot.position.set(0, 0.48, 1.02);
c2Bed.add(c2Frame, c2Matt, c2Spread, c2Head, c2Foot);
floor2Group.add(c2Bed);

//   - Antique wooden dresser with mirror against SW wall (X = -3.50) + red prie-Dieu by NE dormer
const c2Dresser = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.96, 1.35), matWood);
c2Dresser.position.set(-3.52, 0.52, 2.65);
const c2Mirror = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.65, 0.92), matWinGlass);
c2Mirror.position.set(-3.68, 1.34, 2.65);
const prieDieu = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.82, 0.52), matVelvet);
prieDieu.position.set(3.42, 0.44, 4.65);
floor2Group.add(c2Dresser, c2Mirror, prieDieu);

// SDB2 shower room (staircase side): clearly visible glass-enclosed shower in West corner (-2.88, -4.75), WC in North corner (-1.88, -4.92), sink
addShowerTray(-2.88, -4.75);
const sdb2GlassFront = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.76, 0.05), matWinGlass);
sdb2GlassFront.position.set(-2.88, 0.95, -4.22);
const sdb2GlassSide = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.76, 1.06), matWinGlass);
sdb2GlassSide.position.set(-2.35, 0.95, -4.75);
const sdb2ShowerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.65, 8), matZinc);
sdb2ShowerCol.position.set(-3.32, 1.15, -4.75);
floor2Group.add(sdb2GlassFront, sdb2GlassSide, sdb2ShowerCol);
addToilet(-1.88, -4.92, 0);
addSink(-1.82, -2.95, -Math.PI / 2, false);

// D2 small storage room ("débarras" on SW side with rear SW dormer): stacked boxes & stored furniture
for (const [bx, bz, bw, bh, bd] of [
  [-5.95, -2.65, 0.78, 0.65, 0.65],
  [-5.85, -4.55, 0.95, 0.82, 0.72],
  [-4.15, -3.15, 0.68, 0.55, 0.62],
  [-5.95, -3.55, 0.62, 0.92, 0.55]
]) {
  const box = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), matClosetWood);
  box.position.set(bx, 0.06 + bh / 2, bz);
  box.castShadow = true;
  floor2Group.add(box);
}

// P2 small SW front bedroom (single bed) & G2 larger bedroom above T1 (double bed + wardrobe)
addBed(-5.25, 2.35, false, 0);
addBed(-9.40, 2.25, true, 0);

// APT (NE apartment under renovation): stacked plasterboard & timber planks so renovation status is clear
const matDrywall = new THREE.MeshStandardMaterial({ color: '#e6e4dc', roughness: 0.9 });
const drywallStack = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.32, 2.45), matDrywall);
drywallStack.position.set(5.35, 0.22, -2.65);
const lumberStack = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.28, 0.75), matClosetWood);
lumberStack.position.set(9.45, 0.20, 2.65);
floor2Group.add(drywallStack, lumberStack);

// Floating room labels for 2nd floor
const floor2Labels = [
  ['G2', isEn ? 'SW Tower Room (above T1)' : 'Grande ch. SO (sur T1)', -9.3, 3.2],
  ['P2', isEn ? 'Small SW Bedroom' : 'Petite ch. SO', -5.2, 3.4],
  ['D2', isEn ? 'Storage Room (SW Dormer)' : 'Débarras (Lucarne SO)', -5.0, -3.5],
  ['SDB2', isEn ? 'Shower Room (W shower · N WC)' : 'SDB (Douche O · WC N)', -2.5, -2.4],
  ['H2', isEn ? 'SW Corridor' : 'Couloir SO', -4.0, -0.6],
  ['E2', isEn ? 'Stairs · High Dormer' : 'Escalier · Lucarne haute', 0.0, -2.6],
  ['M2', isEn ? 'Central 3-Dormer Room' : 'Ch. centrale (3 mansardes)', 0.0, 3.0],
  ['APT', isEn ? 'NE Apartment (Renovation)' : 'Appartement NE (Travaux)', 7.2, 1.8]
];
for (const [code, sub, rx, rz] of floor2Labels) {
  const lbl = createRoomLabel(code, sub);
  lbl.position.set(rx, 2.95, rz);
  floor2Group.add(lbl);
}
for (const [ltr, cx, cz, isNorth] of floorCardinals) {
  const sp = createCardinalSprite(ltr, isNorth);
  sp.scale.set(2.4, 2.4, 1);
  sp.position.set(cx, 2.2, cz);
  floor2Group.add(sp);
}

// =========================================================================
// MODE 4 : PLAN 3D DU REZ-DE-CHAUSSÉE (RDC — SUPERPOSÉ AU 1ER ÉTAGE)
// =========================================================================
activeFloorTarget = floor0Group;

const matStoneFloor = new THREE.MeshStandardMaterial({ color: '#cec6b4', roughness: 0.78 });
const matKitchenFloor = new THREE.MeshStandardMaterial({ color: '#d8d2c5', roughness: 0.65 });
const matPlasterWhite = new THREE.MeshStandardMaterial({ color: '#f3f2ee', roughness: 0.92 });

// Plinth & floor slabs (same footprint as 1st floor)
addFloorSlab(-7.6, 7.6, -6.4, 6.35, -0.20, 0.36, matStoneTrim);
addFloorSlab(-12.6, -7.0, 0.0, 6.35, -0.20, 0.36, matStoneTrim);
addFloorSlab(7.0, 12.6, 0.0, 6.35, -0.20, 0.36, matStoneTrim);

// Floors: iconic black-and-white checkerboard in H0, blue/ochre checkerboard in CUI, geometric cabochon tile in CH0, terracotta in SDB0/C0/WC0!
function makeCheckerMat(c1, c2, repX, repY, cabochons = false) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const n = 4, sz = 256 / n;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? c1 : c2;
      ctx.fillRect(x * sz, y * sz, sz, sz);
    }
  }
  if (cabochons) {
    for (let y = 1; y < n; y++) {
      for (let x = 1; x < n; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#a82c2c' : '#7ea844';
        ctx.fillRect(x * sz - 6, y * sz - 6, 12, 12);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.48 });
}
const matCheckerFloor = makeCheckerMat('#ebe7de', '#26292d', 2.2, 9.2);           // H0 black & white checkerboard
const matKitchenChecker = makeCheckerMat('#436694', '#cf9c4a', 3.4, 2.2);         // CUI blue & ochre-yellow checkerboard (photo 16.38.48)
const matCh0Floor = makeCheckerMat('#dfd8c8', '#33363a', 2.6, 2.8, true);         // CH0 geometric black/cream with red/green cabochons (photo 16.38.35)
const matTerracottaFloor = new THREE.MeshStandardMaterial({ color: '#8a4c36', roughness: 0.72 }); // SDB0 + C0 + WC0 terracotta tiles

addFloorSlab(-7.14, 7.14, -5.65, 5.65, 0.03, 0.06, matParquet);
addFloorSlab(-11.82, -7.14, 0.72, 5.65, 0.03, 0.06, matParquet);
addFloorSlab(7.14, 11.88, 0.72, 5.65, 0.045, 0.04, matCh0Floor);          // CH0 geometric cabochon tile
addFloorSlab(-1.36, 1.36, -5.65, 5.65, 0.045, 0.04, matCheckerFloor);     // Central hall H0 (damier noir & blanc)
addFloorSlab(1.36, 6.85, -2.75, 0.72, 0.045, 0.04, matKitchenChecker);    // Kitchen CUI (damier bleu & jaune ocre)
addFloorSlab(1.36, 6.85, -5.35, -2.75, 0.045, 0.04, matTerracottaFloor);  // SDB0 + C0 + WC0 (tomettes terre cuite)

// 1. EXTERIOR STONE WALLS & GROUND-FLOOR DOORS / WINDOWS
// Front SE wall (Z = +5.64): evenly distributed 5 central bays (-5.2, -2.6, 0, +2.6, +5.2) with exterior shutters!
addWallWithOpenings(-11.82, 5.64, 11.88, 5.64, 0.58, matWallCut, [
  { pos: 2.35, width: 1.12, type: 'french-door', swingDir: -1, shutters: 1 }, // SW tower (APT0) SE French door ("porte-fenêtre")
  { pos: 6.62, width: 0.96, type: 'window', shutters: 1 },            // Merged C1+C2 front window 1 (X = -5.20)
  { pos: 9.22, width: 0.96, type: 'window', shutters: 1 },            // Merged C1+C2 front window 2 (X = -2.60)
  { pos: 11.82, width: 1.32, type: 'door', swingDir: -1 },            // Main SE entrance door into H0 (X = 0.00)
  { pos: 14.42, width: 0.96, type: 'window', shutters: 1 },           // Dining room SAM front window 1 (X = +2.60)
  { pos: 17.02, width: 0.96, type: 'window', shutters: 1 },           // Dining room SAM front window 2 (X = +5.20)
  { pos: 21.25, width: 1.12, type: 'french-door', swingDir: -1, shutters: 1 } // NE tower (CH0) SE French door ("porte-fenêtre")
]);

// Rear NW back wall (Z = -5.64)
addWallSeg(-7.14, -5.64, 7.14, -5.64, 0.58, matWallCut);

// SW Tower (APT0) & SW rear wall
addWallWithOpenings(-11.82, 0.72, -11.82, 5.64, 0.58, matWallCut, [
  { pos: 2.45, width: 0.96, type: 'window', shutters: 1 }
]);
addWallSeg(-11.82, 0.72, -6.85, 0.72, 0.58, matWallCut);
addWallWithOpenings(-6.85, -5.64, -6.85, 0.72, 0.58, matWallCut, [
  { pos: 1.45, width: 0.96, type: 'window', shutters: 1 }
]);

// NE Tower (CH0 — pellet stove bedroom): white plaster interior walls + NE side window with shutters
addWallWithOpenings(11.88, 0.72, 11.88, 5.64, 0.58, matPlasterWhite, [
  { pos: 2.45, width: 0.99, type: 'window', shutters: -1 }
]);
addWallSeg(6.85, 0.72, 11.88, 0.72, 0.58, matPlasterWhite);

// NE exterior wall behind NE tower (X = +6.85, Z from -5.64 to +0.72, len 6.36 m):
//   - Ground-floor toilet window in WC0 (Z ≈ -4.55 -> pos = 1.09)
//   - Glass kitchen door under the overhang (Z ≈ -1.72 -> pos = 3.92), cleanly NW of the round turret TR0 and between sink & stove!
addWallWithOpenings(6.85, -5.64, 6.85, 0.72, 0.55, matWallCut, [
  { pos: 1.09, width: 0.72, type: 'window' },                                 // WC0 NE ground-floor toilet window
  { pos: 3.92, width: 1.12, type: 'door', swingDir: -1, hingeStart: false }   // Glass kitchen door opening OUTWARD (+X), hinged SE
]);

// 2. INTERIOR WALLS & EXACT GROUND-FLOOR DOORWAYS
// Central corridor H0 walls (superposed to H at X = -1.36 & X = +1.36)
addWallWithOpenings(-1.36, 5.64, -1.36, -5.64, 0.40, matWallCut, [
  { pos: 2.84, width: 0.88, type: 'door', swingDir: 1 }               // Door into private SW apartment (merged C1+C2)
]);
// Condemned / sealed door directly opposite the kitchen door (X = -1.36, Z = -1.11) — closed leaf, no open swing!
const sealedDoorGrp = new THREE.Group();
sealedDoorGrp.position.set(-1.36, 0, -1.11);
const sealedFrame = new THREE.Mesh(new THREE.BoxGeometry(0.46, DOOR_H, 0.96), matDoorLeaf);
sealedFrame.position.y = DOOR_H / 2;
const sealedLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.48, DOOR_H - 0.10, 0.82), new THREE.MeshStandardMaterial({ color: '#5c4b3c', roughness: 0.85 }));
sealedLeaf.position.y = (DOOR_H - 0.10) / 2 + 0.04;
sealedDoorGrp.add(sealedFrame, sealedLeaf);
floor0Group.add(sealedDoorGrp);

addWallWithOpenings(1.36, 5.64, 1.36, -5.64, 0.40, matWallCut, [
  { pos: 2.80, width: 1.12, type: 'double-door', swingDir: -1 },      // Narrow double door into Dining Room (SAM)
  { pos: 6.75, width: 1.12, type: 'double-door', swingDir: -1 }       // Narrow double door into Kitchen (CUI)
]);

// SW private apartment: wall between T1 volume & merged C1+C2 volume (NO cross-wall between C1 and C2!)
addWallWithOpenings(-6.85, 0.72, -6.85, 5.64, 0.52, matWallCut, [
  { pos: 2.25, width: 0.88, type: 'door', swingDir: 1 }
]);

// Dividing wall between Dining Room (SAM) & Pellet-Stove Bedroom (CH0) at X = +6.85 (Z in [+0.72 .. +5.64]):
//   Communicating NARROW DOUBLE DOOR ("double porte étroite") centered around Z = +3.15!
addWallSeg(6.85, 0.72, 6.85, 2.55, 0.52, matWallCut);
addWallSeg(6.85, 3.75, 6.85, 5.64, 0.52, matWallCut);
addWallSeg(6.85, 2.55, 6.85, 3.75, 0.52, matWallCut, WALL_H - DOOR_H, DOOR_H); // Lintel over narrow double door
// Two narrow wooden leaves (~0.54 m each) slightly ajar into CH0
for (const [zHinge, rotSign] of [[2.60, -1], [3.70, 1]]) {
  const leafPivot = new THREE.Group();
  leafPivot.position.set(7.10, 0, zHinge);
  leafPivot.rotation.y = rotSign * 0.75;
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.05, DOOR_H - 0.08, 0.54), matDoorLeaf);
  leaf.position.set(0, (DOOR_H - 0.08) / 2 + 0.04, -rotSign * 0.27);
  leaf.castShadow = true;
  leafPivot.add(leaf);
  floor0Group.add(leafPivot);
}

// Solid wall dividing Dining Room (SAM, Z > +0.72) & Kitchen (CUI, Z < +0.72) — NO door between SAM & CUI!
addWallSeg(1.36, 0.72, 6.85, 0.72, 0.40, matWallCut);

// Rear NE wet block (Z in [-5.64 .. -2.75], X in [+1.36 .. +6.85]):
//   - SDB0 Shower (superposed to S1: X in [1.36 .. 3.40])
//   - C0 Small corridor directly open to Kitchen (X in [3.40 .. 4.65]) giving access to SDB0 & WC0 doors!
//   - WC0 Toilet (superposed to C4b: X in [4.65 .. 6.85])
addWallSeg(1.36, -2.75, 3.40, -2.75, 0.14, matPartition);             // Kitchen/SDB0 wall
addWallSeg(4.65, -2.75, 6.85, -2.75, 0.14, matPartition);             // Kitchen/WC0 wall (center X in [3.40..4.65] open to C0!)
addWallWithOpenings(3.40, -5.64, 3.40, -2.75, 0.12, matPartition, [
  { pos: 1.55, width: 0.74, type: 'door', swingDir: 1 }               // Door from C0 corridor into SDB0 shower
]);
addWallWithOpenings(4.65, -5.64, 4.65, -2.75, 0.12, matPartition, [
  { pos: 1.55, width: 0.74, type: 'door', swingDir: -1 }              // Door from C0 corridor into WC0 toilet
]);

// 3. GROUND-FLOOR STAIRCASE ASCENDING AGAINST THE NE WALL (X = +0.56, turns opposite way!)
const stair0Grp = new THREE.Group();
stair0Grp.position.set(0, 0, -3.55);
for (let s = 0; s < 12; s++) {
  const stepUp = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.18, 0.27), matWood);
  stepUp.position.set(0.56, 0.10 + s * 0.18, 1.52 - s * 0.27);
  stepUp.castShadow = true;
  stair0Grp.add(stepUp);
}
const rail0 = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.95, 3.0), matWood);
rail0.position.set(0, 0.65, 0.25);
stair0Grp.add(rail0);
floor0Group.add(stair0Grp);

// 4. GROUND-FLOOR FURNISHINGS
// H0 (Entrance Hall — photo 16.43.10 f): dark sofa/clic-clac on SW wall + cast-iron radiator on NE wall by front door
const h0Sofa = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.72, 1.85), new THREE.MeshStandardMaterial({ color: '#2b2f36', roughness: 0.86 }));
h0Sofa.position.set(-0.80, 0.40, 1.85);
h0Sofa.castShadow = true;
const h0Rad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.76, 0.65), matRadiator);
h0Rad.position.set(1.06, 0.42, 4.65);
floor0Group.add(h0Sofa, h0Rad);

// CH0 (Pellet-stove bedroom under T2 — photo 16.38.35): SINGLE bed + dark pellet stove in NORTH corner + East-corner marble fireplace + cream sofa!
addBed(8.95, 2.15, false, 0);
const ch0Fp = new THREE.Group();
ch0Fp.position.set(10.95, 0.06, 4.78);
ch0Fp.rotation.y = Math.PI / 4;
const ch0FpMantel = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.05, 0.42), new THREE.MeshStandardMaterial({ color: '#4c5052', roughness: 0.45 }));
ch0FpMantel.position.y = 0.525;
ch0Fp.add(ch0FpMantel);
floor0Group.add(ch0Fp);
const stoveGrp = new THREE.Group();
stoveGrp.position.set(11.05, 0.06, 1.42);
stoveGrp.rotation.y = -Math.PI / 4;
const matStove = new THREE.MeshStandardMaterial({ color: '#26292c', roughness: 0.55, metalness: 0.45 });
const stoveBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.02, 0.52), matStove);
stoveBody.position.y = 0.51;
stoveBody.castShadow = true;
const stoveFire = new THREE.Mesh(
  new THREE.BoxGeometry(0.28, 0.30, 0.05),
  new THREE.MeshStandardMaterial({ color: '#ff8a2b', emissive: '#e85d12', emissiveIntensity: 0.85 })
);
stoveFire.position.set(0, 0.52, 0.25);
const stoveFlue = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.45, 10), matStove);
stoveFlue.position.set(0, 1.72, -0.10);
stoveGrp.add(stoveBody, stoveFire, stoveFlue);
floor0Group.add(stoveGrp);

// SAM (Dining Room — photos 16.38.34 & 16.38.52): large burgundy Persian rug, plum-draped dining table,
// NW white-marble fireplace + gilt mirror, and espresso machine on small table in the North corner!
const samRug = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.02, 2.75), new THREE.MeshStandardMaterial({ color: '#8a2234', roughness: 0.92 }));
samRug.position.set(4.10, 0.07, 3.15);
const dinTable = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.76, 1.05), new THREE.MeshStandardMaterial({ color: '#6b4770', roughness: 0.84 }));
dinTable.position.set(4.10, 0.42, 3.15);
dinTable.castShadow = true;
// NW wall white-marble fireplace + gilt mirror (backing kitchen CUI at Z = +0.72)
const samFp = new THREE.Group();
samFp.position.set(4.10, 0.06, 1.04);
const samFpBody = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.12, 0.38), matStoneTrim);
samFpBody.position.y = 0.56;
const samFpHearth = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.76, 0.40), matStove);
samFpHearth.position.set(0, 0.38, 0.02);
const samMirror = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.25, 0.06), new THREE.MeshStandardMaterial({ color: '#c8d4dc', roughness: 0.15, metalness: 0.75 }));
samMirror.position.set(0, 1.78, -0.10);
samFp.add(samFpBody, samFpHearth, samMirror);
// Espresso machine on small wooden table in North corner (just NW of CH0 double door)
const espTable = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.76, 0.55), matWood);
espTable.position.set(6.25, 0.42, 1.25);
const espMachine = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.44, 0.42), new THREE.MeshStandardMaterial({ color: '#cfd4d8', roughness: 0.3, metalness: 0.7 }));
espMachine.position.set(6.25, 1.02, 1.25);
floor0Group.add(samRug, dinTable, samFp, espTable, espMachine);

// CUI (Kitchen):
//   - GAS STOVE ("cuisinière à gaz") on SE wall (X = 5.20, Z = +0.16) flanked on BOTH left & right by worktops!
//   - SINK in the NORTH corner (X ≈ +6.08, Z ≈ -2.35) + WASHING MACHINE to its left/SW (X ≈ +5.18, Z ≈ -2.35)
//   - NO central island: cupboards & worktops in WEST corner stopping cleanly BEFORE the SW door (Z < -1.60)!
//   - FRIDGE & FREEZER in the SOUTH corner against the SE wall (X ≈ +2.02 & +2.78, Z ≈ +0.16)
const gasStoveGrp = new THREE.Group();
gasStoveGrp.position.set(5.20, 0.06, 0.16);
const matSteelAppliance = new THREE.MeshStandardMaterial({ color: '#d9dde0', roughness: 0.35, metalness: 0.55 });
const stoveRange = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.88, 0.68), matSteelAppliance);
stoveRange.position.y = 0.44;
stoveRange.castShadow = true;
const ovenDoor = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.48, 0.05), matStove);
ovenDoor.position.set(0, 0.36, -0.33);
gasStoveGrp.add(stoveRange, ovenDoor);
for (const [bx, bz] of [[-0.22, -0.14], [0.22, -0.14], [-0.22, 0.14], [0.22, 0.14]]) {
  const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 12), matStove);
  burner.position.set(bx, 0.89, bz);
  gasStoveGrp.add(burner);
}
floor0Group.add(gasStoveGrp);
// Worktops immediately to the LEFT (SW) and RIGHT (NE / East corner) of the gas stove!
for (const [wx, ww] of [[4.12, 1.18], [6.14, 0.88]]) {
  const base = new THREE.Mesh(new THREE.BoxGeometry(ww, 0.86, 0.64), matClosetWood);
  base.position.set(wx, 0.46, 0.16);
  const top = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.04, 0.05, 0.68), matStoneTrim);
  top.position.set(wx, 0.91, 0.16);
  floor0Group.add(base, top);
}

// Sink in North corner (X = 6.08, Z = -2.35) + Washing Machine immediately to its left/SW (X = 5.18, Z = -2.35)
const kitSinkUnit = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.86, 0.62), matShutter);
kitSinkUnit.position.set(6.08, 0.46, -2.35);
const kitSinkBasin = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.42), matSteelAppliance);
kitSinkBasin.position.set(6.08, 0.90, -2.35);
const washer = new THREE.Group();
washer.position.set(5.18, 0.06, -2.35);
const washerBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.85, 0.60), matPorcelain);
washerBody.position.y = 0.425;
const washerDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 16), matStove);
washerDrum.rotation.x = Math.PI / 2;
washerDrum.position.set(0, 0.42, 0.30);
washer.add(washerBody, washerDrum);
floor0Group.add(kitSinkUnit, kitSinkBasin, washer);

// Cupboards & worktops in the WEST corner — stops cleanly BEFORE the SW kitchen door (door is at Z in [-1.55 .. -0.67])!
const westCounterN = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.88, 0.64), matClosetWood);
westCounterN.position.set(2.45, 0.47, -2.35);
const westTopN = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.05, 0.68), matStoneTrim);
westTopN.position.set(2.45, 0.93, -2.35);
const westCounterW = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.88, 0.82), matClosetWood);
westCounterW.position.set(1.90, 0.47, -2.06);
const westTopW = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.86), matStoneTrim);
westTopW.position.set(1.90, 0.93, -2.06);
floor0Group.add(westCounterN, westTopN, westCounterW, westTopW);

// Fridge & Freezer in the SOUTH corner against the SE wall (Z = +0.16)
const fridge = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.88, 0.66), matPorcelain);
fridge.position.set(2.02, 0.98, 0.16);
fridge.castShadow = true;
const freezer = new THREE.Mesh(new THREE.BoxGeometry(0.66, 1.52, 0.66), matPorcelain);
freezer.position.set(2.78, 0.80, 0.16);
freezer.castShadow = true;
floor0Group.add(fridge, freezer);

// SDB0 (under S1): full-width shower along the back SW wall (X = +1.56) + sink on NW wall on NE side near the door!
const sdb0ShowerTray = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 2.48), matShower);
sdb0ShowerTray.position.set(2.04, 0.10, -4.08);
const sdb0ShowerGlass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.95, 1.65), matWinGlass);
sdb0ShowerGlass.position.set(2.50, 1.04, -3.65);
floor0Group.add(sdb0ShowerTray, sdb0ShowerGlass);
addSink(2.96, -5.06, 0, false); // NW wall, NE side near the door

// WC0 (under C4b): toilet against the NE wall (+X) + sink immediately to its right (SE side along NE wall)!
addToilet(6.18, -4.75, -Math.PI / 2);
addSink(6.22, -3.72, -Math.PI / 2, false);

// TR0 (Ground-floor round corner turret — "toilettes extérieures" tucked tightly into the CH0/CUI corner, cleanly SE of the glass kitchen door!)
{
  const tr0X = 7.82, tr0Z = 0.02, tr0R = 0.96;
  const tr0Floor = new THREE.Mesh(new THREE.CylinderGeometry(tr0R, tr0R, 0.06, 20), matStoneFloor);
  tr0Floor.position.set(tr0X, 0.045, tr0Z);
  tr0Floor.receiveShadow = true;
  floor0Group.add(tr0Floor);
  // Curved turret wall wrapping from CH0's NW wall (Z=+0.72) around to CUI's NE wall (X=+6.85),
  // with outdoor doorway centered right in the middle of the exposed round surface facing NE!
  const segs = 14;
  for (let c = 0; c < segs; c++) {
    const a0 = -Math.PI * 0.35 + (c / segs) * (Math.PI * 1.15);
    const a1 = -Math.PI * 0.35 + ((c + 1) / segs) * (Math.PI * 1.15);
    const aMid = (a0 + a1) / 2;
    if (aMid > 0.30 && aMid < 1.02) continue; // Centered NE outdoor door opening on the middle of the curved surface!
    addWallSeg(
      tr0X + Math.cos(a0) * tr0R, tr0Z - Math.sin(a0) * tr0R,
      tr0X + Math.cos(a1) * tr0R, tr0Z - Math.sin(a1) * tr0R,
      0.26, matWallCut
    );
  }
  // White outdoor toilet door hinged cleanly on the SE jamb (a0=0.30) and swung outward ~55° toward NE garden
  const aHinge = 0.30, aLatch = 1.02;
  const hx = tr0X + Math.cos(aHinge) * tr0R;
  const hz = tr0Z - Math.sin(aHinge) * tr0R;
  const lx = tr0X + Math.cos(aLatch) * tr0R;
  const lz = tr0Z - Math.sin(aLatch) * tr0R;
  const doorW = Math.hypot(lx - hx, lz - hz);
  const closedAng = Math.atan2(-(lz - hz), lx - hx); // Three.js rotation.y maps local +X to (cos ry, -sin ry)
  const tr0DoorPivot = new THREE.Group();
  tr0DoorPivot.position.set(hx, 0, hz);
  tr0DoorPivot.rotation.y = closedAng - 0.95; // Swung outward ~55° toward NE garden
  const tr0DoorLeaf = new THREE.Mesh(new THREE.BoxGeometry(doorW, DOOR_H, 0.06), matShutter);
  tr0DoorLeaf.position.set(doorW / 2, DOOR_H / 2, 0);
  tr0DoorLeaf.castShadow = true;
  tr0DoorPivot.add(tr0DoorLeaf);
  floor0Group.add(tr0DoorPivot);
  // Toilet fixture inside TR0
  addToilet(tr0X - 0.20, tr0Z + 0.18, Math.PI / 4);
}

// APT0 (Private SW apartment: NO furniture shown — private!)

// Floating room labels for Ground Floor (RDC)
const floor0Labels = [
  ['APT0', isEn ? 'Private Apt. (SW · C1+C2 merged)' : 'Appart. privé SO (C1+C2 fusionnés)', -5.2, 0.2],
  ['H0', isEn ? 'Main Hall & Stairs' : 'Couloir central & escalier', 0.0, 2.2],
  ['SAM', isEn ? 'Dining Room' : 'Salle à manger', 4.1, 3.2],
  ['CH0', isEn ? 'Ground Bedroom (Pellet Stove)' : 'Ch. RDC (Poêle à pellets)', 9.4, 3.2],
  ['CUI', isEn ? 'Kitchen (Gas Stove E)' : 'Cuisine (Cuisinière gaz E)', 4.2, -1.1],
  ['TR0', isEn ? 'Outdoor WC (Turret)' : 'WC ext. (Tour ronde)', 8.2, 0.05],
  ['SDB0', isEn ? 'Shower (under S1)' : 'Douche (sous S1)', 2.4, -4.2],
  ['C0', isEn ? 'Corridor' : 'Couloir', 4.0, -4.1],
  ['WC0', isEn ? 'Toilet (under C4b)' : 'Toilette (sous C4b)', 5.8, -4.2]
];
for (const [code, sub, rx, rz] of floor0Labels) {
  const lbl = createRoomLabel(code, sub);
  lbl.position.set(rx, 2.95, rz);
  floor0Group.add(lbl);
}
for (const [ltr, cx, cz, isNorth] of floorCardinals) {
  const sp = createCardinalSprite(ltr, isNorth);
  sp.scale.set(2.4, 2.4, 1);
  sp.position.set(cx, 2.2, cz);
  floor0Group.add(sp);
}

// =========================================================================
// 13c. ROOF TIMBER FRAMING ("CHARPENTE — COMBLES", ABOVE 2ND FLOOR)
//      Models the 19th-century oak trusses of the central roof & both square towers
//      matching photos 087 (SW tower), 088 (NE tower with 3 round vents), 090 & 091 (central croupe)!
// =========================================================================
activeFloorTarget = floor3Group;
// Distinct color-coded timber materials matching #charp-legend so every beam family is immediately identifiable!
const matPoincon = new THREE.MeshStandardMaterial({ color: '#4d311f', roughness: 0.90 });      // Poinçon (vertical king-post)
const matOldOak = new THREE.MeshStandardMaterial({ color: '#7a5e44', roughness: 0.90 });       // Entrait & sablières
const matPrincipal = new THREE.MeshStandardMaterial({ color: '#9c754d', roughness: 0.88 });    // Arêtiers & arbalétriers
const matContrefiche = new THREE.MeshStandardMaterial({ color: '#c97b32', roughness: 0.82 });  // Contrefiches (basses & hautes)
const matPanne = new THREE.MeshStandardMaterial({ color: '#6b8772', roughness: 0.86 });        // Pannes & faux-entraits
const matChevron = new THREE.MeshStandardMaterial({ color: '#b5a792', roughness: 0.88 });      // Chevrons & empannons
const matWeatheredOak = new THREE.MeshStandardMaterial({ color: '#5c5246', roughness: 0.95 }); // Bois fragilisé (annexe)
const matNewWood = new THREE.MeshStandardMaterial({ color: '#e0b84c', roughness: 0.75 });      // Renforts bois neufs
const matRoofGhost = new THREE.MeshStandardMaterial({
  color: '#3f4954',
  transparent: true,
  opacity: 0.14,
  roughness: 0.8,
  side: THREE.DoubleSide,
  depthWrite: false
});

function addTimberBeam(p0, p1, w, h, mat = matOldOak) {
  const v0 = new THREE.Vector3(...p0);
  const v1 = new THREE.Vector3(...p1);
  const dir = new THREE.Vector3().subVectors(v1, v0);
  const len = dir.length();
  if (len < 0.05) return;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, len), mat);
  mesh.position.copy(v0).addScaledVector(dir, 0.5);
  mesh.lookAt(v1);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  floor3Group.add(mesh);
}

// Attic floor deck & low stone parapet wall-plates (sablières)
addFloorSlab(-7.14, 7.14, -5.64, 5.64, -0.05, 0.16, matStoneTrim);
addFloorSlab(-11.82, -6.85, 0.72, 5.64, -0.05, 0.16, matStoneTrim);
addFloorSlab(6.85, 11.88, 0.72, 5.64, -0.05, 0.16, matStoneTrim);
addFloorSlab(-6.85, 6.85, -5.35, 5.35, 0.05, 0.06, new THREE.MeshStandardMaterial({ color: '#584c3f', roughness: 0.96 }));
addFloorSlab(-11.55, -7.12, 1.00, 5.35, 0.05, 0.06, new THREE.MeshStandardMaterial({ color: '#584c3f', roughness: 0.96 }));
addFloorSlab(7.12, 11.60, 1.00, 5.35, 0.05, 0.06, new THREE.MeshStandardMaterial({ color: '#584c3f', roughness: 0.96 }));

// 1) CENTRAL BODY OAK KING-POST TRUSSES & DETAILED HIPPED ENDS ("CROUPES", matching photos 086, 090 & 091!)
const cRidgeY = 4.65;
const cEaveY = 0.25;
const cMidY = 2.45;
addTimberBeam([-6.95, cEaveY, 5.45], [6.95, cEaveY, 5.45], 0.22, 0.22, matOldOak);
addTimberBeam([-6.95, cEaveY, -5.45], [6.95, cEaveY, -5.45], 0.22, 0.22, matOldOak);
addTimberBeam([-6.95, cEaveY, -5.45], [-6.95, cEaveY, 5.45], 0.22, 0.22, matOldOak);
addTimberBeam([6.95, cEaveY, -5.45], [6.95, cEaveY, 5.45], 0.22, 0.22, matOldOak);
addTimberBeam([-5.15, cRidgeY, 0], [5.15, cRidgeY, 0], 0.20, 0.24, matPanne); // Faîtière
for (const side of [-1, 1]) {
  addTimberBeam([-6.10, cMidY, side * 2.75], [6.10, cMidY, side * 2.75], 0.18, 0.20, matPanne); // Pannes
}
// 3 Interior central trusses (fermes courantes): OPEN below faux-entrait (no lower king-post!),
// upper king-post ABOVE faux-entrait (cMidY -> cRidgeY), and contre-jambes from mid-lower arbalétriers to faux-entrait!
for (const tx of [-2.58, 0.0, 2.58]) {
  addTimberBeam([tx, cEaveY, -5.45], [tx, cEaveY, 5.45], 0.22, 0.26, matOldOak);       // Entrait bas
  addTimberBeam([tx, cEaveY, -5.45], [tx, cRidgeY, 0], 0.20, 0.22, matPrincipal);      // Arbalétrier NW
  addTimberBeam([tx, cEaveY, 5.45], [tx, cRidgeY, 0], 0.20, 0.22, matPrincipal);       // Arbalétrier SE
  addTimberBeam([tx, cMidY, -2.75], [tx, cMidY, 2.75], 0.18, 0.20, matPanne);          // Faux-entrait
  // Contre-jambes starting from mid-lower arbalétriers (y=1.35, z=±4.08) up to underside of faux-entrait (y=2.45, z=±2.15)
  addTimberBeam([tx, 1.35, -4.08], [tx, cMidY - 0.05, -2.15], 0.16, 0.18, matContrefiche);
  addTimberBeam([tx, 1.35, 4.08], [tx, cMidY - 0.05, 2.15], 0.16, 0.18, matContrefiche);
  // Upper king-post ONLY above the faux-entrait + upper diagonal struts
  addTimberBeam([tx, cMidY, 0], [tx, cRidgeY, 0], 0.22, 0.22, matPoincon);
  addTimberBeam([tx, cMidY, 0], [tx, 3.55, -1.15], 0.14, 0.14, matContrefiche);
  addTimberBeam([tx, cMidY, 0], [tx, 3.55, 1.15], 0.14, 0.14, matContrefiche);
}
// BOTH HIPPED ENDS ("CROUPES" at SW/West X=-5.15..-6.95 & NE/East X=+5.15..+6.95) modeled directly from photos 090 & 091:
for (const endSign of [-1, 1]) {
  const xTip = endSign * 5.15;
  const xWall = endSign * 6.95;
  addTimberBeam([xTip, cEaveY, -5.45], [xTip, cEaveY, 5.45], 0.22, 0.24, matOldOak);   // Entrait bas
  addTimberBeam([xTip, cMidY, -2.85], [xTip, cMidY, 2.85], 0.22, 0.24, matPanne);      // Faux-entrait retroussé
  // Contre-jambes starting from mid-lower arbalétriers & arêtiers (y=1.35) up to support the faux-entrait (photo 090!)
  addTimberBeam([xTip, 1.35, -4.08], [xTip, cMidY - 0.06, -2.15], 0.16, 0.18, matContrefiche);
  addTimberBeam([xTip, 1.35, 4.08], [xTip, cMidY - 0.06, 2.15], 0.16, 0.18, matContrefiche);
  addTimberBeam([xTip + endSign * 1.35, 1.35, -4.08], [xTip, cMidY - 0.06, -2.35], 0.15, 0.17, matContrefiche);
  addTimberBeam([xTip + endSign * 1.35, 1.35, 4.08], [xTip, cMidY - 0.06, 2.35], 0.15, 0.17, matContrefiche);
  addTimberBeam([xTip, cMidY, -2.85], [xWall, cEaveY, -5.45], 0.20, 0.22, matPrincipal);
  addTimberBeam([xTip, cMidY, 2.85], [xWall, cEaveY, 5.45], 0.20, 0.22, matPrincipal);
  addTimberBeam([xWall, cEaveY, -5.45], [xTip, cRidgeY, 0], 0.20, 0.22, matPrincipal); // Arêtiers de croupe
  addTimberBeam([xWall, cEaveY, 5.45], [xTip, cRidgeY, 0], 0.20, 0.22, matPrincipal);
  addTimberBeam([xTip, cEaveY, -5.45], [xTip, cRidgeY, 0], 0.20, 0.22, matPrincipal);
  addTimberBeam([xTip, cEaveY, 5.45], [xTip, cRidgeY, 0], 0.20, 0.22, matPrincipal);
  for (const [zTop, zBot] of [[-1.65, -3.55], [-0.82, -1.85], [0, 0], [0.82, 1.85], [1.65, 3.55]]) {
    addTimberBeam([xTip + endSign * 0.45, cMidY - 0.08, zTop], [xWall, cEaveY, zBot], 0.13, 0.15, matChevron); // Empannons de croupe
  }
  addTimberBeam([xTip, cMidY, 0], [xTip, cRidgeY, 0], 0.24, 0.24, matPoincon);         // Poinçon supérieur
  // 6 upper croupe struts fanning out around each end king-post (strictly inside roof planes):
  //   2 toward SE/NW principal rafters + 2 diagonal toward corner hip rafters (arêtiers) + 1 toward ridge + 1 toward croupe center
  addTimberBeam([xTip, cMidY + 0.18, 0], [xTip, 3.42, -1.35], 0.15, 0.15, matContrefiche);
  addTimberBeam([xTip, cMidY + 0.18, 0], [xTip, 3.42, 1.35], 0.15, 0.15, matContrefiche);
  addTimberBeam([xTip, cMidY + 0.18, 0], [xTip + endSign * 0.46, 3.38, -1.10], 0.14, 0.14, matContrefiche);
  addTimberBeam([xTip, cMidY + 0.18, 0], [xTip + endSign * 0.46, 3.38, 1.10], 0.14, 0.14, matContrefiche);
  addTimberBeam([xTip, cMidY + 0.18, 0], [xTip - endSign * 1.15, 4.50, 0], 0.15, 0.15, matContrefiche);
  addTimberBeam([xTip, cMidY + 0.18, 0], [xTip + endSign * 0.48, 3.35, 0], 0.14, 0.14, matContrefiche);
  if (endSign < 0) {
    addTimberBeam([xTip - 0.11, cMidY - 0.20, -1.95], [xTip - 0.11, cMidY - 0.20, 1.95], 0.14, 0.20, matNewWood);
    addTimberBeam([xTip + 0.11, cMidY - 0.20, -1.95], [xTip + 0.11, cMidY - 0.20, 1.95], 0.14, 0.20, matNewWood);
    addTimberBeam([xTip + 0.18, 3.15, -0.95], [xTip + 0.18, 4.45, 0.20], 0.11, 0.14, matNewWood);
  }
}
for (let rx = -4.5; rx <= 4.5; rx += 1.05) {
  addTimberBeam([rx, cEaveY, 5.45], [rx, cRidgeY, 0], 0.08, 0.10, matChevron);
  addTimberBeam([rx, cEaveY, -5.45], [rx, cRidgeY, 0], 0.08, 0.10, matChevron);
}

// 2) BOTH 4-SIDED PYRAMIDAL TOWER SPIRES (SW Tower T1 & NE Tower T2 — matching photos 087 & 088!)
function addTowerCharpente(cx, cz, hw, hd, isNeTower) {
  const peakY = 5.25;
  const baseY = 0.25;
  // Square perimeter wall plates (sablières)
  addTimberBeam([cx - hw, baseY, cz - hd], [cx + hw, baseY, cz - hd], 0.22, 0.22, matOldOak);
  addTimberBeam([cx + hw, baseY, cz - hd], [cx + hw, baseY, cz + hd], 0.22, 0.22, matOldOak);
  addTimberBeam([cx + hw, baseY, cz + hd], [cx - hw, baseY, cz + hd], 0.22, 0.22, matOldOak);
  addTimberBeam([cx - hw, baseY, cz + hd], [cx - hw, baseY, cz - hd], 0.22, 0.22, matOldOak);
  // Cross tie-beams (entraits croisés) & central vertical king-post (poinçon)
  addTimberBeam([cx - hw, baseY, cz], [cx + hw, baseY, cz], 0.22, 0.24, matOldOak);
  addTimberBeam([cx, baseY, cz - hd], [cx, baseY, cz + hd], 0.22, 0.24, matOldOak);
  addTimberBeam([cx, baseY, cz], [cx, peakY, cz], 0.24, 0.24, matPoincon);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, 0.28), matIron);
  strap.position.set(cx, baseY + 0.55, cz);
  floor3Group.add(strap);

  // 4 Corner hip rafters (arêtiers) + mid-height purlin ring (ceinture de pannes à mi-hauteur)
  const midFrac = 0.46;
  const midY = baseY + midFrac * (peakY - baseY);
  const mhw = hw * (1 - midFrac), mhd = hd * (1 - midFrac);
  addTimberBeam([cx - mhw, midY, cz - mhd], [cx + mhw, midY, cz - mhd], 0.14, 0.16, matPanne);
  addTimberBeam([cx + mhw, midY, cz - mhd], [cx + mhw, midY, cz + mhd], 0.14, 0.16, matPanne);
  addTimberBeam([cx + mhw, midY, cz + mhd], [cx - mhw, midY, cz + mhd], 0.14, 0.16, matPanne);
  addTimberBeam([cx - mhw, midY, cz + mhd], [cx - mhw, midY, cz - mhd], 0.14, 0.16, matPanne);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addTimberBeam([cx + sx * hw, baseY, cz + sz * hd], [cx, peakY, cz], 0.19, 0.21, matPrincipal);
    }
  }

  // Exact asymmetric strut layout from photos 087 & 088:
  //   - 5 LOWER struts: 2 to corner hip rafters (arêtiers) + 3 to face principal rafters (arbalétriers)
  //   - 1 SINGLE UPPER strut on the 4th face (the side without a lower face strut, facing inward toward central roof!)
  const inwardX = isNeTower ? -1 : 1; // Side facing the central château roof
  // 2 Lower struts to the 2 outer corner hip rafters (arêtiers)
  for (const sz of [-1, 1]) {
    const outerX = -inwardX;
    addTimberBeam(
      [cx, baseY + 0.42, cz],
      [cx + outerX * hw * (1 - midFrac), midY, cz + sz * hd * (1 - midFrac)],
      0.16, 0.17, matContrefiche
    );
  }

  // 4 Axial face rafters (arbalétriers) + jack rafters (empannons) + 3 lower face struts + 1 single upper strut on the 4th face!
  for (const [ox, oz] of [[hw, 0], [-hw, 0], [0, hd], [0, -hd]]) {
    addTimberBeam([cx + ox, baseY, cz + oz], [cx, peakY, cz], 0.14, 0.16, matPrincipal);
    const isFourthFace = (ox !== 0 && Math.sign(ox) === inwardX);
    if (isFourthFace) {
      // 1 SINGLE UPPER strut on the 4th face (no lower strut on this face!)
      const uf = 0.74;
      addTimberBeam([cx, baseY + 0.56 * (peakY - baseY), cz], [cx + ox * (1 - uf), baseY + uf * (peakY - baseY), cz], 0.14, 0.15, matContrefiche);
    } else {
      // 3 LOWER struts meeting the middle of the other 3 faces
      addTimberBeam([cx, baseY + 0.42, cz], [cx + ox * (1 - midFrac), midY, cz + oz * (1 - midFrac)], 0.16, 0.17, matContrefiche);
    }
    for (const f of [0.34, 0.66]) {
      for (const s of [-1, 1]) {
        const topF = 1 - f;
        const ty = baseY + topF * (peakY - baseY);
        if (ox !== 0) {
          addTimberBeam([cx + ox, baseY, cz + s * f * hd], [cx + ox * (1 - topF), ty, cz + s * f * hd], 0.09, 0.11, matChevron);
        } else {
          addTimberBeam([cx + s * f * hw, baseY, cz + oz], [cx + s * f * hw, ty, cz + oz * (1 - topF)], 0.09, 0.11, matChevron);
        }
      }
    }
  }
  if (isNeTower) {
    const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.14, 0.72), matWeatheredOak);
    hatch.position.set(cx - 0.95, 0.10, cz - 0.85);
    floor3Group.add(hatch);
    const slopeAng = Math.atan2(peakY - baseY, hd);
    const yellowStrip = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.05, 2.75), new THREE.MeshStandardMaterial({ color: '#d9c64a', roughness: 0.75 }));
    // Flush on the inner face of the NW roof slope (rising from eaves z = cz - hd up toward peak z = cz):
    // rotateX(-slopeAng) lifts +z upward (y' = -z * sin(-slopeAng) = +z * sin(slopeAng))!
    yellowStrip.position.set(cx + 0.45, baseY + 0.45 * (peakY - baseY) - 0.06, cz - 0.55 * hd);
    yellowStrip.rotation.x = -slopeAng;
    floor3Group.add(yellowStrip);
    for (const frac of [0.24, 0.44, 0.64]) {
      const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.20, 14), matZinc);
      vent.rotation.x = -slopeAng;
      vent.position.set(cx + 0.45, baseY + frac * (peakY - baseY) - 0.02, cz - (1 - frac) * hd);
      floor3Group.add(vent);
    }
  } else {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.28, 0.06), matNewWood);
    brace.position.set(cx, baseY + 1.25, cz + 0.22);
    floor3Group.add(brace);
  }
  const ghostCone = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(hw, hd), peakY - baseY, 4), matRoofGhost);
  ghostCone.position.set(cx, baseY + (peakY - baseY) / 2, cz);
  ghostCone.rotation.y = Math.PI / 4;
  floor3Group.add(ghostCone);
}
addTowerCharpente(-9.35, 3.18, 2.38, 2.38, false);
addTowerCharpente(9.36, 3.18, 2.42, 2.38, true);

// 3) ADJOINING SE ANNEX / GÎTE ROOF FRAMING (Z in [-17.64 .. -5.64], X in [-6.85 .. +6.85]) + 3 REINFORCED CONCRETE PILLARS!
//    Exact Y-shaped ridge + V-hip geometry from structural sketches:
//    - Ridge (faîtière) runs from NW (Z = -17.64) and stops early at Z = -10.8 above the LARGE central pillar.
//    - Two diagonal V-hip branches fan out toward the château junction wall (Z = -5.64, X = ±5.50),
//      supported mid-way (Z = -8.22, X = ±2.75) by 2 smaller lateral pillars linked by a horizontal cross-beam.
//    - Rotten/defective original beams (SW longitudinal beam, SW tie-beam to central pillar, upper NE V-branch) highlighted in red-brown!
{
  const axMin = -6.85, axMax = 6.85;
  const azFront = -5.64, azBack = -17.64;
  const zY = -10.80;      // Y-junction where ridge stops (above large central pillar)
  const zLat = -8.22;     // Mid-point of V-branches (above the 2 lateral pillars, closer to château wall)
  const xLat = 2.75;      // Lateral pillar offset (SW = -2.75, NE = +2.75)
  const xCorner = 5.50;   // V-branch landing near château wall corners
  const aFloorY = -1.95;  // Lower annex attic floor beneath the château's 2nd-floor eaves
  const aEaveY = -0.10;
  const aRidgeY = 1.45;
  const aMidY = (aRidgeY + aEaveY) / 2; // 0.675 m height at lateral pillars
  const matDamagedBeam = new THREE.MeshStandardMaterial({ color: '#b84032', roughness: 0.88 });
  const matAnnexGhost = new THREE.MeshStandardMaterial({
    color: '#b85c38',
    transparent: true,
    opacity: 0.13,
    roughness: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  // Annex attic floor & low perimeter stone walls
  addFloorSlab(axMin, axMax, azBack, azFront, aFloorY, 0.18, matStoneTrim);
  addWallSeg(axMin, azBack, axMin, azFront, 0.36, matWallCut, aEaveY - aFloorY, aFloorY);
  addWallSeg(axMax, azBack, axMax, azFront, 0.36, matWallCut, aEaveY - aFloorY, aFloorY);

  // Wall plates (sablières) along SW & NE walls
  addTimberBeam([axMin + 0.15, aEaveY, azBack], [axMin + 0.15, aEaveY, azFront], 0.20, 0.20, matOldOak);
  addTimberBeam([axMax - 0.15, aEaveY, azBack], [axMax - 0.15, aEaveY, azFront], 0.20, 0.20, matOldOak);

  // Y-SHAPED RIDGE (faîtière stopping early at Z = zY = -10.80 above the large central pillar!)
  addTimberBeam([0, aRidgeY, azBack], [0, aRidgeY, zY], 0.24, 0.28, matPanne);

  // TWO DIAGONAL V-BRANCHES (arêtiers en V) from Y-junction [0, aRidgeY, zY] to château wall corners [±xCorner, aEaveY, azFront]
  //   - SW branch (left on sketch): sound oak
  addTimberBeam([0, aRidgeY, zY], [-xCorner, aEaveY, azFront], 0.22, 0.24, matPrincipal);
  //   - NE branch (right on sketch): sound from Y-junction to NE pillar, DEFECTIVE (dashed on sketch) from NE pillar to NE corner!
  addTimberBeam([0, aRidgeY, zY], [xLat, aMidY, zLat], 0.22, 0.24, matPrincipal);
  addTimberBeam([xLat, aMidY, zLat], [xCorner, aEaveY, azFront], 0.22, 0.24, matDamagedBeam);

  // Horizontal cross-beam (traverse) connecting the two lateral pillars (Z = zLat, X in [-xLat .. +xLat])
  addTimberBeam([-xLat, aMidY - 0.10, zLat], [xLat, aMidY - 0.10, zLat], 0.22, 0.24, matOldOak);

  // DEFECTIVE / ROTTEN BEAMS marked in dashed lines on father's sketches:
  //   1) SW longitudinal beam ("pourrie / défectueuse") from château wall corner (-5.50, -5.64) through SW bedroom to Z = -14.5
  const swPurlinY = aRidgeY - (xCorner / 6.85) * (aRidgeY - aEaveY);
  addTimberBeam([-xCorner, swPurlinY, azFront], [-xCorner, swPurlinY, -14.6], 0.20, 0.22, matDamagedBeam);
  //   2) SW transverse beam ("défectueuse") from SW wall to large central pillar at Z = zY
  addTimberBeam([axMin + 0.15, aEaveY, zY], [0, aEaveY, zY], 0.22, 0.24, matDamagedBeam);

  // Sound purlins (pannes) further NW behind the Y-junction
  for (const px of [-3.4, 3.4]) {
    const py = aRidgeY - (Math.abs(px) / 6.85) * (aRidgeY - aEaveY);
    addTimberBeam([px, py, azBack], [px, py, zY], 0.18, 0.20, matPanne);
  }
  // Load-bearing transverse wall / trusses further NW (Z = -13.8 & Z = -16.8)
  for (const zPos of [-13.8, -16.8]) {
    addTimberBeam([axMin + 0.15, aEaveY, zPos], [axMax - 0.15, aEaveY, zPos], 0.24, 0.26, matOldOak);
    addTimberBeam([axMin + 0.15, aEaveY, zPos], [0, aRidgeY, zPos], 0.18, 0.20, matPrincipal);
    addTimberBeam([axMax - 0.15, aEaveY, zPos], [0, aRidgeY, zPos], 0.18, 0.20, matPrincipal);
    addTimberBeam([0, aEaveY, zPos], [0, aRidgeY, zPos], 0.18, 0.18, matPoincon);
  }
  // Common rafters NW of Y-junction + jack rafters (empannons) meeting the V-branches on SE croupe side
  for (let rz = azBack + 0.8; rz <= zY + 0.05; rz += 1.45) {
    addTimberBeam([axMin + 0.15, aEaveY, rz], [0, aRidgeY, rz], 0.08, 0.10, matChevron);
    addTimberBeam([axMax - 0.15, aEaveY, rz], [0, aRidgeY, rz], 0.08, 0.10, matChevron);
  }
  for (const frac of [0.28, 0.56, 0.82]) {
    const rz = zY + frac * (azFront - zY);
    const rx = frac * xCorner;
    const ry = aRidgeY + frac * (aEaveY - aRidgeY);
    addTimberBeam([axMin + 0.15, aEaveY, rz], [-rx, ry, rz], 0.08, 0.10, matChevron);
    addTimberBeam([axMax - 0.15, aEaveY, rz], [rx, ry, rz], 0.08, 0.10, matChevron);
  }

  // 3 REINFORCED CONCRETE-BLOCK PILLARS ("3 piliers en béton armé") in exact triangle / V layout:
  //   - 1 LARGE central pillar (0.68 m) further NW at the Y-junction (X = 0, Z = -10.80)
  //   - 2 smaller lateral pillars (0.42 m) closer to the château wall under the V-branches (X = ±2.75, Z = -8.22)
  const matPillarBlock = new THREE.MeshStandardMaterial({ color: '#9fa3a6', roughness: 0.90 });
  const matFooting = new THREE.MeshStandardMaterial({ color: '#7e8386', roughness: 0.94 });
  const pillarSpecs = [
    [0.0,   zY,   aRidgeY - 0.14, 0.68, 1.02], // Large central pillar under Y-junction
    [-xLat, zLat, aMidY - 0.18,   0.42, 0.72], // SW lateral pillar closer to château wall
    [xLat,  zLat, aMidY - 0.18,   0.42, 0.72]  // NE lateral pillar closer to château wall
  ];
  for (const [px, pz, topY, pW, fW] of pillarSpecs) {
    const h = topY - aFloorY;
    const footing = new THREE.Mesh(new THREE.BoxGeometry(fW, 0.22, fW), matFooting);
    footing.position.set(px, aFloorY + 0.15, pz);
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(pW, h, pW), matPillarBlock);
    pillar.position.set(px, aFloorY + h / 2, pz);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    // Timber shim cap directly beneath the supported junction/beam
    const shim = new THREE.Mesh(new THREE.BoxGeometry(pW + 0.08, 0.10, pW + 0.08), matNewWood);
    shim.position.set(px, topY - 0.04, pz);
    floor3Group.add(footing, pillar, shim);
  }
  // Subtle terracotta roof ghost planes
  const aLen = azFront - azBack;
  const aRun = 6.85;
  const aPitch = Math.atan2(aRidgeY - aEaveY, aRun);
  const aSlopeLen = Math.hypot(aRun, aRidgeY - aEaveY);
  for (const side of [-1, 1]) {
    const sMesh = new THREE.Mesh(new THREE.PlaneGeometry(aSlopeLen, aLen), matAnnexGhost);
    sMesh.position.set(side * (aRun / 2), (aEaveY + aRidgeY) / 2 + 0.12, (azFront + azBack) / 2);
    sMesh.rotation.x = -Math.PI / 2;
    sMesh.rotation.y = side * aPitch;
    floor3Group.add(sMesh);
  }
}

for (const [code, sub, rx, rz, ry] of [
  ['T1', isEn ? 'SW Tower Framing' : 'Charpente Tour SO', -9.35, 3.18, 5.85],
  ['CENTRE', isEn ? 'Central Oak Trusses & Croupes' : 'Charpente centrale & croupes', 0.0, 0.0, 5.85],
  ['T2', isEn ? 'NE Tower Framing (3 Vents)' : 'Charpente Tour NE (3 aérations)', 9.36, 3.18, 5.85],
  ['ANNEXE SE', isEn ? 'Damaged Roof & 3 Concrete Pillars' : 'Toit endommagé & 3 piliers béton', 1.8, -11.4, 2.45]
]) {
  const lbl = createRoomLabel(code, sub);
  lbl.position.set(rx, ry, rz);
  floor3Group.add(lbl);
}
for (const [ltr, cx, cz, isNorth] of floorCardinals) {
  const sp = createCardinalSprite(ltr, isNorth);
  sp.scale.set(2.4, 2.4, 1);
  sp.position.set(cx, 2.4, cz);
  floor3Group.add(sp);
}

activeFloorTarget = floorGroup;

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
const btnFloor0 = document.getElementById('mode-floor0');
const btnFloor1 = document.getElementById('mode-floor1');
const btnFloor2 = document.getElementById('mode-floor2');
const btnFloor3 = document.getElementById('mode-floor3');
const btnFloorDown = document.getElementById('floor-down');
const btnFloorUp = document.getElementById('floor-up');
const FLOOR_ORDER = ['floor0', 'floor1', 'floor2', 'floor3'];
const btnLabels = document.getElementById('toggle-labels');
const btnPan = document.getElementById('toggle-pan');
const btnTheme = document.getElementById('toggle-night');
const btnReset = document.getElementById('reset-cam');
const btnFullscreen = document.getElementById('toggle-fullscreen');
const stageCardEl = canvasContainer.closest('.tour-stage-card') || canvasContainer;
const sunHourEl = document.getElementById('sun-hour');
const sunReadoutEl = document.getElementById('sun-readout');
const sunPlayEl = document.getElementById('sun-play');
const sunSeasonBtns = document.querySelectorAll('.sun-season-btn');
const poiListEl = document.getElementById('poi-list');
const infoTagEl = document.getElementById('poi-tag');
const infoTitleEl = document.getElementById('poi-title');
const infoDescEl = document.getElementById('poi-desc');
const photoWrapEl = document.getElementById('poi-photo-wrap');
const photoBtnEl = document.getElementById('poi-photo-btn');
const photoImgEl = document.getElementById('poi-photo-img');
const photoCaptionEl = document.getElementById('poi-photo-caption');
const photoThumbsEl = document.getElementById('poi-photo-thumbs');
const photoPrevEl = document.getElementById('poi-photo-prev');
const photoNextEl = document.getElementById('poi-photo-next');
const photoCounterEl = document.getElementById('poi-photo-counter');
const stagePhotoBtnEl = document.getElementById('btn-stage-photo');
const stagePhotoThumbEl = document.getElementById('stage-photo-thumb');
const stagePhotoLabelEl = document.getElementById('stage-photo-label');
const charpLegendEl = document.getElementById('charp-legend');
const lightboxEl = document.getElementById('poi-lightbox');
const lightboxImgEl = document.getElementById('poi-lightbox-img');
const lightboxCaptionEl = document.getElementById('poi-lightbox-caption');
const lightboxCounterEl = document.getElementById('poi-lightbox-counter');
const lightboxPrevEl = document.getElementById('poi-lightbox-prev');
const lightboxNextEl = document.getElementById('poi-lightbox-next');
const lightboxCloseEl = document.getElementById('poi-lightbox-close');
const imgBase = isEn ? '../images/' : 'images/';
let currentPhotoSrc = '';
let currentPhotoCaption = '';
let activePoi = null;
let activePhotoIndex = 0;

function getModePhotoPlaylist() {
  const list = [];
  for (const poi of POI_DATA[currentMode] || []) {
    (poi.photos || []).forEach((photo, idx) => {
      list.push({ poi, photo, idx });
    });
  }
  return list;
}

function updatePhotoCounters() {
  const playlist = getModePhotoPlaylist();
  const total = playlist.length;
  const globalIdx = playlist.findIndex((item) => item.poi === activePoi && item.idx === activePhotoIndex);
  const label = total > 0 && globalIdx >= 0 ? `${globalIdx + 1} / ${total}` : '';
  if (photoCounterEl) photoCounterEl.textContent = label;
  if (lightboxCounterEl) lightboxCounterEl.textContent = label;
}

function syncLightboxContent() {
  if (lightboxImgEl) {
    lightboxImgEl.src = currentPhotoSrc;
    lightboxImgEl.alt = currentPhotoCaption;
  }
  if (lightboxCaptionEl) lightboxCaptionEl.textContent = currentPhotoCaption;
  updatePhotoCounters();
}

function openPhotoLightbox() {
  if (!lightboxEl || !currentPhotoSrc) return;
  syncLightboxContent();
  if (!lightboxEl.open) lightboxEl.showModal();
}

function showPoiPhoto(photo, photoIdx = 0) {
  if (!photo || !photoImgEl) return;
  activePhotoIndex = photoIdx;
  currentPhotoSrc = imgBase + photo.file;
  currentPhotoCaption = photo.caption || '';
  photoImgEl.src = currentPhotoSrc;
  photoImgEl.alt = currentPhotoCaption;
  if (stagePhotoThumbEl) stagePhotoThumbEl.src = currentPhotoSrc;
  if (photoCaptionEl) photoCaptionEl.textContent = currentPhotoCaption;
  photoThumbsEl?.querySelectorAll('button').forEach((b, i) => {
    b.setAttribute('aria-pressed', String(i === photoIdx));
  });
  if (lightboxEl?.open) syncLightboxContent();
  else updatePhotoCounters();
}

function renderPoiPhotos(poi, startIdx = 0) {
  activePoi = poi;
  if (!photoWrapEl) return;
  const photos = poi?.photos || [];
  if (photos.length === 0) {
    photoWrapEl.hidden = true;
    if (stagePhotoBtnEl) stagePhotoBtnEl.hidden = true;
    return;
  }
  photoWrapEl.hidden = false;
  if (stagePhotoBtnEl) {
    stagePhotoBtnEl.hidden = false;
    if (stagePhotoLabelEl) {
      const base = isEn ? 'Real photo' : 'Photo réelle';
      stagePhotoLabelEl.textContent = photos.length > 1 ? `📷 ${base} (${photos.length})` : `📷 ${base}`;
    }
  }

  if (photoThumbsEl) {
    photoThumbsEl.innerHTML = '';
    if (photos.length > 1) {
      photoThumbsEl.hidden = false;
      photos.forEach((ph, idx) => {
        const tb = document.createElement('button');
        tb.type = 'button';
        tb.className = 'poi-thumb-btn';
        tb.setAttribute('aria-pressed', idx === startIdx ? 'true' : 'false');
        tb.setAttribute('aria-label', ph.caption || `Photo ${idx + 1}`);
        const ti = document.createElement('img');
        ti.src = imgBase + ph.file;
        ti.alt = '';
        ti.loading = 'lazy';
        tb.appendChild(ti);
        tb.addEventListener('click', () => showPoiPhoto(ph, idx));
        photoThumbsEl.appendChild(tb);
      });
    } else {
      photoThumbsEl.hidden = true;
    }
  }
  showPoiPhoto(photos[startIdx] || photos[0], startIdx);
}

function stepModePhoto(delta) {
  const playlist = getModePhotoPlaylist();
  if (playlist.length === 0) return;
  const cur = playlist.findIndex((item) => item.poi === activePoi && item.idx === activePhotoIndex);
  const next = ((cur >= 0 ? cur : 0) + delta + playlist.length) % playlist.length;
  const target = playlist[next];
  if (target.poi !== activePoi) {
    selectPoi(target.poi, target.idx);
  } else {
    showPoiPhoto(target.photo, target.idx);
  }
}

photoBtnEl?.addEventListener('click', openPhotoLightbox);
photoPrevEl?.addEventListener('click', () => stepModePhoto(-1));
photoNextEl?.addEventListener('click', () => stepModePhoto(1));
lightboxPrevEl?.addEventListener('click', () => stepModePhoto(-1));
lightboxNextEl?.addEventListener('click', () => stepModePhoto(1));
window.addEventListener('keydown', (e) => {
  if (!lightboxEl?.open) return;
  if (e.key === 'ArrowLeft') { e.preventDefault(); stepModePhoto(-1); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); stepModePhoto(1); }
});
stagePhotoBtnEl?.addEventListener('pointerdown', (e) => e.stopPropagation());
stagePhotoBtnEl?.addEventListener('click', (e) => {
  e.stopPropagation();
  openPhotoLightbox();
});
lightboxCloseEl?.addEventListener('click', () => lightboxEl?.close());
lightboxEl?.addEventListener('click', (e) => {
  if (e.target === lightboxEl) lightboxEl.close();
});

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

function selectPoi(poi, photoStartIdx = 0) {
  if (infoTagEl) infoTagEl.textContent = poi.tag;
  if (infoTitleEl) infoTitleEl.textContent = poi.label;
  if (infoDescEl) infoDescEl.textContent = poi.desc;
  renderPoiPhotos(poi, photoStartIdx);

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
    btn.textContent = poi.photos?.length ? `${poi.label} 📷` : poi.label;
    btn.addEventListener('click', () => selectPoi(poi));
    poiListEl.append(btn);
  });
}

function setMode(mode, keepFloorCamera = false) {
  const prevWasFloor = currentMode !== 'estate';
  currentMode = mode;
  estateGroup.visible = mode === 'estate';
  floor0Group.visible = mode === 'floor0';
  floorGroup.visible = mode === 'floor1';
  floor2Group.visible = mode === 'floor2';
  floor3Group.visible = mode === 'floor3';
  if (charpLegendEl) charpLegendEl.hidden = mode !== 'floor3';
  if (btnLabels) btnLabels.hidden = mode === 'estate';
  compassHud.hidden = false; // Show live N/S/E/O compass in exterior and all 4 interior/roof cutaways!

  btnEstate?.setAttribute('aria-pressed', String(mode === 'estate'));
  btnFloor0?.setAttribute('aria-pressed', String(mode === 'floor0'));
  btnFloor1?.setAttribute('aria-pressed', String(mode === 'floor1'));
  btnFloor2?.setAttribute('aria-pressed', String(mode === 'floor2'));
  btnFloor3?.setAttribute('aria-pressed', String(mode === 'floor3'));

  const floorIdx = FLOOR_ORDER.indexOf(mode);
  if (btnFloorDown) btnFloorDown.disabled = floorIdx === 0;
  if (btnFloorUp) btnFloorUp.disabled = floorIdx === FLOOR_ORDER.length - 1;

  rebuildMarkers(mode);
  renderPoiButtons(mode);

  const first = POI_DATA[mode][0];
  if (first) {
    if (infoTagEl) infoTagEl.textContent = first.tag;
    if (infoTitleEl) infoTitleEl.textContent = first.label;
    if (infoDescEl) infoDescEl.textContent = first.desc;
    renderPoiPhotos(first);
  }

  if (mode === 'estate') {
    flyTo(DEFAULT_ESTATE_CAM, DEFAULT_ESTATE_TARGET);
  } else if (!(keepFloorCamera && prevWasFloor)) {
    flyTo([0, 21, 17], [0, 0.5, 0]);
  }
  updateSunPosition();
}

// =========================================================================
// REAL ASTRONOMICAL SUN SIMULATOR — CAMBOUNET-SUR-LE-SOR (43.5785° N, 2.1145° E)
// =========================================================================
const LAT_RAD = (43.5785 * Math.PI) / 180;
const LON_DEG = 2.1145;
const SEASONS = {
  summer:  { declDeg:  23.44, tz: 2 }, // June 21 (CEST, UTC+2)
  equinox: { declDeg:   0.00, tz: 2 }, // Spring / Autumn equinox
  winter:  { declDeg: -23.44, tz: 1 }  // Dec 21 (CET, UTC+1)
};
let currentSeason = 'summer';
let currentSunHour = 14.5;
let isSunPlaying = false;

const goldenSkyColor = new THREE.Color('#e8c2a0');
const twilightSkyColor = new THREE.Color('#20314a');
const _tmpSky = new THREE.Color();
const _tmpSunCol = new THREE.Color();

function formatSunHour(h) {
  const hh = Math.floor(h) % 24;
  const mm = Math.round((h - Math.floor(h)) * 60);
  const mmStr = String(mm).padStart(2, '0');
  return isEn ? `${String(hh).padStart(2, '0')}:${mmStr}` : `${hh}h${mmStr}`;
}

function updateSunPosition() {
  const { declDeg, tz } = SEASONS[currentSeason] || SEASONS.summer;
  const decl = (declDeg * Math.PI) / 180;
  // Local solar time in France (UTC+2 summer, UTC+1 winter)
  const solarTime = currentSunHour - tz + LON_DEG / 15;
  const hourAngle = ((solarTime - 12) * 15 * Math.PI) / 180;

  const sinAlt = Math.sin(LAT_RAD) * Math.sin(decl) + Math.cos(LAT_RAD) * Math.cos(decl) * Math.cos(hourAngle);
  const alt = Math.asin(THREE.MathUtils.clamp(sinAlt, -1, 1));
  const altDeg = (alt * 180) / Math.PI;

  // Azimuth clockwise from true North (0 = N, PI/2 = E, PI = S, 3PI/2 = W)
  const az = Math.atan2(
    -Math.sin(hourAngle),
    Math.tan(decl) * Math.cos(LAT_RAD) - Math.sin(LAT_RAD) * Math.cos(hourAngle)
  );

  // World direction (+X = East, -Z = North, +Z = South, +Y = Up)
  const r = 95;
  let sx = r * Math.cos(alt) * Math.sin(az);
  let sy = Math.max(8, r * Math.sin(alt));
  let sz = -r * Math.cos(alt) * Math.cos(az);

  // In interior floor cutaways (which are rotated by -AXIS_ANGLE relative to true North), rotate sun to match true compass!
  if (currentMode !== 'estate') {
    const ca = Math.cos(-AXIS_ANGLE);
    const sa = Math.sin(-AXIS_ANGLE);
    const rx = sx * ca + sz * sa;
    const rz = -sx * sa + sz * ca;
    sx = rx;
    sz = rz;
  }
  sunLight.position.set(sx, sy, sz);

  // Update lighting, sky, shadows, glowing windows & stars smoothly from sun altitude
  const nightNow = altDeg <= -5;
  isNight = nightNow;
  btnTheme?.setAttribute('aria-pressed', String(nightNow));
  if (btnTheme) {
    btnTheme.textContent = nightNow
      ? (isEn ? '☀ Day view' : '☀ Vue Jour')
      : (isEn ? '✦ Starry night' : '✦ Nuit étoilée');
  }

  if (altDeg >= 16) {
    _tmpSky.copy(daySkyColor);
    _tmpSunCol.set('#fff5e0');
    sunLight.intensity = 1.45 + Math.min(0.32, (altDeg - 16) * 0.006);
    hemiLight.intensity = 0.88;
    matGlass.emissiveIntensity = 0;
    matPoolWater.emissiveIntensity = 0.18;
    starMat.opacity = 0;
  } else if (altDeg > 0) {
    const t = altDeg / 16; // 0 at horizon -> 1 at 16°
    _tmpSky.lerpColors(goldenSkyColor, daySkyColor, t);
    _tmpSunCol.lerpColors(new THREE.Color('#ff9d52'), new THREE.Color('#fff5e0'), t);
    sunLight.intensity = 0.65 + t * 0.80;
    hemiLight.intensity = 0.55 + t * 0.33;
    matGlass.emissiveIntensity = (1 - t) * 0.35;
    matPoolWater.emissiveIntensity = 0.22 + (1 - t) * 0.12;
    starMat.opacity = 0;
  } else if (altDeg > -6) {
    const t = (altDeg + 6) / 6; // 0 at -6° -> 1 at horizon
    _tmpSky.lerpColors(twilightSkyColor, goldenSkyColor, t);
    _tmpSunCol.lerpColors(new THREE.Color('#7fa6d6'), new THREE.Color('#ff8e47'), t);
    sunLight.intensity = 0.42 + t * 0.23;
    hemiLight.intensity = 0.32 + t * 0.23;
    matGlass.emissiveIntensity = 0.35 + (1 - t) * 0.55;
    matPoolWater.emissiveIntensity = 0.35 + (1 - t) * 0.20;
    starMat.opacity = (1 - t) * 0.75;
  } else {
    _tmpSky.copy(nightSkyColor);
    _tmpSunCol.set('#7fa6d6');
    sunLight.intensity = 0.45;
    hemiLight.intensity = 0.28;
    matGlass.emissiveIntensity = 0.9;
    matPoolWater.emissiveIntensity = 0.55;
    starMat.opacity = 0.95;
  }

  scene.background = _tmpSky.clone();
  scene.fog.color.copy(_tmpSky);
  sunLight.color.copy(_tmpSunCol);

  if (sunReadoutEl) {
    const altText = altDeg > 0 ? `${Math.round(altDeg)}°` : (isEn ? 'Night' : 'Nuit');
    sunReadoutEl.textContent = `${formatSunHour(currentSunHour)} · ${altText}`;
  }
}

function setNightMode(night) {
  isSunPlaying = false;
  sunPlayEl?.setAttribute('aria-pressed', 'false');
  if (sunPlayEl) sunPlayEl.textContent = '▶';
  currentSunHour = night ? 22.5 : 14.5;
  if (sunHourEl) sunHourEl.value = String(currentSunHour);
  updateSunPosition();
}

sunHourEl?.addEventListener('input', () => {
  isSunPlaying = false;
  sunPlayEl?.setAttribute('aria-pressed', 'false');
  if (sunPlayEl) sunPlayEl.textContent = '▶';
  currentSunHour = parseFloat(sunHourEl.value);
  updateSunPosition();
});

sunSeasonBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    currentSeason = btn.dataset.season || 'summer';
    sunSeasonBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    updateSunPosition();
  });
});

sunPlayEl?.addEventListener('click', () => {
  isSunPlaying = !isSunPlaying;
  sunPlayEl.setAttribute('aria-pressed', String(isSunPlaying));
  sunPlayEl.textContent = isSunPlaying ? '⏸' : '▶';
});

let showRoomLabels = true;
btnLabels?.addEventListener('click', () => {
  showRoomLabels = !showRoomLabels;
  btnLabels.setAttribute('aria-pressed', String(showRoomLabels));
  for (const sp of roomLabelSprites) sp.visible = showRoomLabels;
});

btnEstate?.addEventListener('click', () => setMode('estate'));
btnFloor0?.addEventListener('click', () => setMode('floor0', true));
btnFloor1?.addEventListener('click', () => setMode('floor1', true));
btnFloor2?.addEventListener('click', () => setMode('floor2', true));
btnFloor3?.addEventListener('click', () => setMode('floor3', true));
btnFloorDown?.addEventListener('click', () => {
  const idx = FLOOR_ORDER.indexOf(currentMode);
  if (idx === -1) setMode('floor0');
  else if (idx > 0) setMode(FLOOR_ORDER[idx - 1], true);
});
btnFloorUp?.addEventListener('click', () => {
  const idx = FLOOR_ORDER.indexOf(currentMode);
  if (idx === -1) setMode('floor0');
  else if (idx < FLOOR_ORDER.length - 1) setMode(FLOOR_ORDER[idx + 1], true);
});
btnPan?.addEventListener('click', () => setPanMode(!isPanMode));
btnTheme?.addEventListener('click', () => setNightMode(!isNight));
btnReset?.addEventListener('click', () => {
  if (currentMode === 'estate') flyTo(DEFAULT_ESTATE_CAM, DEFAULT_ESTATE_TARGET);
  else flyTo([0, 21, 17], [0, 0.5, 0]);
});

function syncFullscreenUi() {
  const isFs = document.fullscreenElement === stageCardEl || stageCardEl.classList.contains('is-fullscreen');
  btnFullscreen?.setAttribute('aria-pressed', String(isFs));
  document.body.style.overflow = stageCardEl.classList.contains('is-fullscreen') ? 'hidden' : '';
  if (btnFullscreen) {
    btnFullscreen.textContent = isFs
      ? (isEn ? '✕ Exit fullscreen' : '✕ Quitter plein écran')
      : (isEn ? '⤢ Fullscreen' : '⤢ Plein écran');
  }
  handleResize();
}

btnFullscreen?.addEventListener('click', async () => {
  const isNativeFs = document.fullscreenElement === stageCardEl;
  const isCssFs = stageCardEl.classList.contains('is-fullscreen');
  if (isNativeFs) {
    await document.exitFullscreen?.();
    return;
  }
  if (isCssFs) {
    stageCardEl.classList.remove('is-fullscreen');
    syncFullscreenUi();
    return;
  }
  if (document.fullscreenEnabled && stageCardEl.requestFullscreen) {
    try {
      await Promise.race([
        stageCardEl.requestFullscreen(),
        new Promise((r) => setTimeout(r, 200))
      ]);
    } catch {
      // Fallback to CSS viewport fullscreen below
    }
  }
  if (document.fullscreenElement !== stageCardEl) {
    stageCardEl.classList.add('is-fullscreen');
    syncFullscreenUi();
  }
});
document.addEventListener('fullscreenchange', syncFullscreenUi);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && stageCardEl.classList.contains('is-fullscreen')) {
    stageCardEl.classList.remove('is-fullscreen');
    syncFullscreenUi();
  }
});

// On-screen 3D navigation & zoom buttons (supports single clicks and press-and-hold!)
const activeNavActions = new Set();
const _navForward = new THREE.Vector3();
const _navRight = new THREE.Vector3();
const _navOffset = new THREE.Vector3();

function applyNavStep(action, stepSec) {
  const dist = camera.position.distanceTo(controls.target);
  const panDist = Math.max(2.5, dist * 0.65) * stepSec;
  if (action === 'up' || action === 'down' || action === 'left' || action === 'right') {
    // Derive horizontal screen-right & screen-up directly from camera matrixWorld column 0
    // (100% singularity-free even in pure top-down view — never drifts diagonally!)
    camera.updateMatrixWorld();
    _navRight.setFromMatrixColumn(camera.matrixWorld, 0);
    _navRight.y = 0;
    if (_navRight.lengthSq() < 1e-6) _navRight.set(1, 0, 0);
    _navRight.normalize();
    _navForward.crossVectors(camera.up, _navRight).normalize();
    _navOffset.set(0, 0, 0);
    if (action === 'up') _navOffset.addScaledVector(_navForward, panDist);
    if (action === 'down') _navOffset.addScaledVector(_navForward, -panDist);
    if (action === 'right') _navOffset.addScaledVector(_navRight, panDist);
    if (action === 'left') _navOffset.addScaledVector(_navRight, -panDist);
    camera.position.add(_navOffset);
    controls.target.add(_navOffset);
  } else if (action === 'rotL' || action === 'rotR') {
    const angle = (action === 'rotL' ? 1 : -1) * 1.15 * stepSec;
    _navOffset.subVectors(camera.position, controls.target);
    _navOffset.applyAxisAngle(camera.up, angle);
    camera.position.copy(controls.target).add(_navOffset);
  } else if (action === 'zoomIn' || action === 'zoomOut') {
    const factor = Math.pow(action === 'zoomIn' ? 0.45 : 2.2, stepSec);
    _navOffset.subVectors(camera.position, controls.target);
    const nextDist = THREE.MathUtils.clamp(_navOffset.length() * factor, controls.minDistance, controls.maxDistance);
    _navOffset.setLength(nextDist);
    camera.position.copy(controls.target).add(_navOffset);
  }
}

navHud.querySelectorAll('button[data-nav]').forEach((btn) => {
  const action = btn.dataset.nav;
  if (action === 'reset') {
    btn.addEventListener('click', () => {
      if (currentMode === 'estate') flyTo(DEFAULT_ESTATE_CAM, DEFAULT_ESTATE_TARGET);
      else flyTo([0, 21, 17], [0, 0.5, 0]);
    });
    return;
  }
  const stopAction = () => activeNavActions.delete(action);
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    camAnim = null;
    applyNavStep(action, 0.14); // Immediate crisp nudge on single tap/click
    activeNavActions.add(action);
  });
  btn.addEventListener('pointerup', stopAction);
  btn.addEventListener('pointerleave', stopAction);
  btn.addEventListener('pointercancel', stopAction);
  btn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      camAnim = null;
      applyNavStep(action, 0.22);
    }
  });
});
window.addEventListener('pointerup', () => activeNavActions.clear());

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
    // Subtle animated water shimmer on the swimming pool & Le Sor river
    texPoolWater.offset.x = (elapsed * 0.032) % 1;
    texPoolWater.offset.y = Math.sin(elapsed * 0.45) * 0.08;
    texRiverWater.offset.y = (-elapsed * 0.14) % 1;
    texRiverWater.offset.x = Math.sin(elapsed * 0.6) * 0.04;
  }

  if (camAnim) {
    camAnim.t = Math.min(1, camAnim.t + dt * 1.8);
    const ease = 1 - Math.pow(1 - camAnim.t, 3);
    camera.position.lerpVectors(camAnim.startCam, camAnim.endCam, ease);
    controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, ease);
    if (camAnim.t >= 1) camAnim = null;
  }

  if (isSunPlaying) {
    currentSunHour += dt * 1.4;
    if (currentSunHour > 22.5) currentSunHour = 5.0;
    if (sunHourEl) sunHourEl.value = currentSunHour.toFixed(2);
    updateSunPosition();
  }

  if (activeNavActions.size > 0) {
    for (const action of activeNavActions) {
      applyNavStep(action, dt);
    }
  }

  controls.update();

  if (compassDialEl) {
    const fx = controls.target.x - camera.position.x;
    const fz = controls.target.z - camera.position.z;
    let headingDeg = (Math.atan2(fx, -fz) * 180) / Math.PI;
    if (currentMode !== 'estate') {
      headingDeg -= (AXIS_ANGLE * 180) / Math.PI;
    }
    compassDialEl.setAttribute('transform', `rotate(${(-headingDeg).toFixed(1)} 50 50)`);
  }

  renderer.render(scene, camera);
}
animate();
