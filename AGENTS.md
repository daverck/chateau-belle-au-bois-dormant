# Consignes du projet — Château Belle au Bois Dormant

## Git
- **Ne jamais exécuter `git push` automatiquement.** Ne pousser sur GitHub qu'après une demande explicite de l'utilisateur.

## Conventions du site
- **Stack statique pure** : HTML / CSS / JavaScript natif (aucun bundler, ni `npm`/`pnpm` dans le dépôt).
- **Bilingue FR / EN** : toute modification de contenu dans les pages françaises (`index.html`, `chambre-double.html`, `chambre-twin.html`, `renaissance.html`, `visite-3d.html`) doit être répercutée sur leur équivalent anglais dans `en/`.
- **Transparence & photos** : n'afficher que des photos de pièces réellement louables (pas de chambres démolies ou d'anciennes chambres d'hôtes fermées) et rester honnête sur l'avancement des travaux.

## First-Floor Room Notes (Internal Reference)
- `T1` (Tour SO): Owner's private bedroom (2 single beds between 2 **rectangular 90°** NW closets — left hinged SW, right WC/sink closet hinged NE — plus decorative dark-veined marble corner fireplace with cast-iron fireback plaque & gilt mirror in the south corner) — holds personal belongings, normally NOT rented out.
- Electrical inventory (internal ongoing log from photos): `docs/inventaire-electricite.md` (track all spotted outlets, switches & light points room by room for a future electrical plan).
- `C1` (Ch. SO Avant — photo `images/chambre-double.jpg`, "Romance"): Family bedroom (Victoria's room when visiting; antique marquetry double bed set in a recessed NW alcove with corner bedside shelves flanked by two symmetrical concave quarter-circle curved corner closets; collapsed sink in SW closet).
- `C2` (Ch. SO Arrière): Linen storage room (double bed SE covered with sheet stacks; NW door leads to rear room with partially collapsed floor).
- `C3` (Ch. NE Avant): 32 m² bedroom with canopy double bed against NE wall (`Z ≈ +2.15`), mustard-gold sofa between the 2 SE front windows, sink in West corner, white cast-iron radiator in the SE corner, and **doorway into `T2` located near the SE front corner** (`Z ≈ +4.22`, hinged SE, opening into `T2`).
- `C4` (`C4a` + `C4b`): Two unbedded rear rooms (`C4b` NE used for electric heater storage).
- `TR` & NE Flank (photo `20250625_215236.jpg`): Round corner turret (`TR`, white ground-floor door for outdoor-access toilets + narrow 1st-floor WC window, small masonry barbecue tucked beside the NE square tower) and cantilevered timber-framed 1st-floor overhang (`S2`, no support pillars, diamond-lattice double window) share a **continuous gently-sloping zinc lean-to roof** (no conical turret spire) beneath a **NE arched stone roof dormer**. Underneath the overhang sits the **glass kitchen door** (*porte vitrée de la cuisine*, blue-grey shutters) with the **ground-floor toilet window** immediately to its right (NW), below a standard 1st-floor shuttered window on the main NE wall. All roof chimneys visible in the June 2025 photo have since been demolished.
- `T2` (Tour NE): Lovely view over the swimming pool through its NE window; 2 dark-wood twin beds against the NW wall flanked by two symmetrical **convex rounded-corner closets** with narrow flush white doors against the side walls; high narrow vertical window on NW back wall of NE closet, with pipes descending outside to a wall-mounted heat pump at 1st-floor level directly below it.
- Attic / 2nd Floor (*2e étage*):
  - 5 arched dormers on the SE front roof slope + 3 arched dormers on the NW rear roof slope overlooking the orange-roofed annex (`0183`); the south-west rear dormer gives access onto the annex roof, and the middle rear dormer was replaced with a fixed non-opening window set **high up in the central staircase stairwell (`E2`)**.
  - **Central 3-dormer mansard bedroom (`M2`)**: occupies the 3 central SE front dormers (carved wooden double bed against NE wall, two lace-skirted wooden dressing tables between the dormers, red prie-Dieu, mirrored wooden dresser).
  - **NE wing (`APT`)**: the 2 NE windows + 3rd-storey NE tower volume form an **apartment currently under renovation**.
  - **Volume above `C2`** split into 3 spaces: **corridor (`H2`, separated from stairwell `E2` by a door)**, **small storage bedroom (`D2`, SW side)** with the rear SW dormer, and **shower room (`SDB2`, staircase/NE side — shower in West corner, WC in North corner)**.
  - **SW front small bedroom (`P2`)**: opposite the front SW dormer, communicating via a **SE-side door** with the **larger bedroom (`G2`) above `T1`**.
- Entrance Gate (*Portail*): Two tall weathered cylindrical stone pillars with stepped circular moulded capitals, off-white wrought-iron double gates with solid lower kick panels, central cast-iron rosettes and spearhead finials, flanked by vertical wrought-iron railings set atop low stone dwarf walls (*murets*). The entrance has since been cleared back from overhanging brush.
- NE Side of Chemin de Fontguitard: Cadastral boundary fence (`[-91.99,-41.23]` → `[-45.02,-22.46]` → `[-43.01,-24.87]` → `[-38.93,-22.34]`) lined with dense laurel vegetation.
- Park Cedars: The iconic specimen at GPS `43.578938, 2.115650` is an **Atlas cedar (*Cèdre de l'Atlas*)**, and there are **two other Atlas cedars** on the estate (3 total).
- Pool SW Fence & Play Area (photo `20260614_084626.jpg`): Low trimmed hedge along the NW half of the SW pool fence in front of the pool; the small single iron gate sits in the south corner on the **SE fence** (alongside the 2 m double gate further NE); just outside to the SE sit a round safety-net trampoline and, slightly behind it, an A-frame garden swing set (*balançoire*).
- Front Roundabout: Planted central island directly in front of the SE entrance door containing **two concrete columns** (*colonnes en béton*).
- NE Sunken Basin: Circular stone basin recessed flush into the ground (no protruding rim/wall or fountain pedestal) at GPS `43°34'42.98"N 2°06'53.44"E`.
- Large Orange-Roofed Annex (`0183`): Attached flush to the château's NW rear wall (coplanar along the NE facade); **SW ("south") facade** has the garage door + **3 doors to its left (NW)** and **6 first-floor windows**; **NE facade** has **3 ground-floor doors** and **6 first-floor windows**.
- Ground Floor (*Rez-de-chaussée* — `Plan 3D · RDC`):
  - `H0` (Central corridor): Superposed to `H`, main SE entrance door + staircase ascending against the **NE wall** (turning opposite way).
  - `CH0` (Pellet-stove bedroom, superposed to `T2`): **Single bed** + pellet stove; walls are white plaster with inscriptions (needs repainting); communicates with `SAM` via a **narrow double door**.
  - `SAM` (Dining room): Directly extends `CH0` with the same width (`Z ∈ [+0.72 .. +5.64]`); **NO door between `SAM` and `CUI`**.
  - `CUI` + `SDB0` + `C0` + `WC0` (superposed to `S0`, `S1`, `C4a`, `C4b`): Kitchen (glass garden door NE, **gas stove in East corner**, **sink in North corner** with **washing machine to its SW left**, **cupboards & worktops in West corner** with NO central island, **fridge & freezer in South corner against SE wall**); small corridor `C0` communicating directly with kitchen and serving `SDB0` (under `S1`: **full-width shower along back SW wall**, **sink on NW wall NE side near door**) and `WC0` (under `C4b`: **toilet against NE wall**, **sink to its right**, NE window).
  - `APT0` (Private SW apartment, superposed to `T1` + merged `C1+C2`): Currently occupied by former owner Mr Berti (will eventually move into one of the guest rooms/gîtes); **show NO furniture inside `APT0`** (private); sealed/condemned door opposite the kitchen door in `H0`.
