import * as THREE from 'three';
import { tagHotspot } from './vehicles';

export interface BillboardStructure {
  group: THREE.Group;
  screenMat: THREE.MeshStandardMaterial;
  strobeMat: THREE.MeshBasicMaterial;
  floodLightMat: THREE.MeshBasicMaterial;
  washLight: THREE.PointLight;
  trimMat: THREE.MeshStandardMaterial;
}

/**
 * Monumental 3D Highway Monopole LED Billboard (بیلبورد عظیم سه‌بعدی جاده‌ای)
 * Features concrete pedestal, bolted flange, tapered pylon, rear steel truss,
 * maintenance catwalk with handrail, access ladder, 4 overhanging gooseneck
 * floodlights, 3D glowing amber framing, corner safety strobes, live animated
 * front LED screen, and a crisp branded reverse panel for 360° orbit inspection.
 */
export function buildHighwayBillboard(
  ledTexture: THREE.Texture,
  backTexture: THREE.Texture,
  concreteMap: THREE.Texture
): BillboardStructure {
  const group = new THREE.Group();

  const steelDark = new THREE.MeshStandardMaterial({
    color: '#1e2530',
    roughness: 0.48,
    metalness: 0.72,
  });
  const steelGalv = new THREE.MeshStandardMaterial({
    color: '#647080',
    roughness: 0.42,
    metalness: 0.68,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    map: concreteMap,
    roughness: 0.9,
    metalness: 0.02,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    emissive: '#f59e0b',
    emissiveIntensity: 0.45,
    roughness: 0.28,
    metalness: 0.35,
  });

  // Heavy concrete octagonal pedestal seated slightly below ground for zero gap
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.38, 0.78, 8), concreteMat);
  ped.position.y = 0.22;
  ped.castShadow = true;
  ped.receiveShadow = true;
  group.add(ped);

  // Steel baseplate flange + 8 anchor bolts
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.1, 16), steelDark);
  flange.position.y = 0.64;
  group.add(flange);

  const boltGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.14, 6);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const b = new THREE.Mesh(boltGeo, steelGalv);
    b.position.set(Math.cos(a) * 0.7, 0.72, Math.sin(a) * 0.7);
    group.add(b);
  }

  // Tapered main steel monopole column
  const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 6.2, 16), steelGalv);
  pylon.position.y = 3.7;
  pylon.castShadow = true;
  pylon.receiveShadow = true;
  group.add(pylon);

  // Collar reinforcement rings on monopole
  [2.2, 4.1].forEach((y) => {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.12, 16), steelDark);
    ring.position.y = y;
    group.add(ring);
  });

  // Access ladder along right-rear flank of monopole
  const ladderX = 0.58;
  [-0.14, 0.14].forEach((z) => {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 4.4, 6), steelDark);
    rail.position.set(ladderX, 2.85, z);
    group.add(rail);
  });
  for (let y = 1.0; y <= 4.7; y += 0.38) {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 6).rotateX(Math.PI / 2), steelDark);
    rung.position.set(ladderX, y, 0);
    group.add(rung);
  }

  // --- Monumental Billboard Cabinet (center y = 7.45, screen 10.6 × 5.3 m) ---
  const cabW = 10.9;
  const cabH = 5.6;
  const cabD = 0.72;
  const cabY = 7.45;

  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(cabW, cabH, cabD), steelDark);
  cabinet.position.set(0, cabY, 0);
  cabinet.castShadow = true;
  cabinet.receiveShadow = true;
  group.add(cabinet);

  // Rear structural steel cross-truss & collar beams
  const beamH = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.28, 0.32), steelGalv);
  beamH.position.set(0, cabY - 1.2, -cabD / 2 - 0.18);
  group.add(beamH);
  const beamH2 = beamH.clone();
  beamH2.position.y = cabY + 1.2;
  group.add(beamH2);

  [-2.6, 2.6].forEach((bx) => {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.1, 0.22), steelGalv);
    strut.position.set(bx, 4.15, 0);
    strut.rotation.z = bx > 0 ? -0.92 : 0.92;
    strut.castShadow = true;
    group.add(strut);
  });

  // Glowing 3D amber architectural bevel trim around screen perimeter
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(cabW + 0.18, 0.2, cabD + 0.16), trimMat);
  topTrim.position.set(0, cabY + cabH / 2 + 0.04, 0.04);
  group.add(topTrim);
  const botTrim = topTrim.clone();
  botTrim.position.y = cabY - cabH / 2 - 0.04;
  group.add(botTrim);
  [-cabW / 2 - 0.04, cabW / 2 + 0.04].forEach((x) => {
    const sideTrim = new THREE.Mesh(new THREE.BoxGeometry(0.18, cabH + 0.24, cabD + 0.16), trimMat);
    sideTrim.position.set(x, cabY, 0.04);
    group.add(sideTrim);
  });

  // Live Animated Front LED Video Screen
  const screenMat = new THREE.MeshStandardMaterial({
    map: ledTexture,
    emissiveMap: ledTexture,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 0.78,
    roughness: 0.24,
    metalness: 0.08,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(10.45, 5.22), screenMat);
  screen.position.set(0, cabY, cabD / 2 + 0.02);
  group.add(screen);

  // Branded Reverse Panel (visible when orbiting behind the billboard)
  const backMat = new THREE.MeshStandardMaterial({
    map: backTexture,
    roughness: 0.62,
    metalness: 0.15,
  });
  const backPanel = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 5.05), backMat);
  backPanel.position.set(0, cabY, -cabD / 2 - 0.02);
  backPanel.rotation.y = Math.PI;
  group.add(backPanel);

  // Front steel maintenance catwalk with low-profile safety handrail (never obscures LED screen text)
  const catwalk = new THREE.Mesh(new THREE.BoxGeometry(cabW - 0.4, 0.08, 0.68), steelGalv);
  catwalk.position.set(0, cabY - cabH / 2 - 0.58, cabD / 2 + 0.42);
  group.add(catwalk);

  const railTop = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, cabW - 0.4, 6).rotateZ(Math.PI / 2), steelDark);
  railTop.position.set(0, cabY - cabH / 2 + 0.06, cabD / 2 + 0.72);
  group.add(railTop);

  for (let x = -4.8; x <= 4.81; x += 2.4) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.64, 6), steelDark);
    post.position.set(x, cabY - cabH / 2 - 0.26, cabD / 2 + 0.72);
    group.add(post);
  }

  // 4 overhanging gooseneck LED floodlight lamps across top edge
  const floodLightMat = new THREE.MeshBasicMaterial({ color: '#fef3c7' });
  [-3.8, -1.25, 1.25, 3.8].forEach((x) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.25), steelDark);
    arm.position.set(x, cabY + cabH / 2 + 0.22, cabD / 2 + 0.48);
    group.add(arm);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.24), steelDark);
    hood.position.set(x, cabY + cabH / 2 + 0.16, cabD / 2 + 1.08);
    hood.rotation.x = 0.45;
    group.add(hood);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.16), floodLightMat);
    bulb.position.set(x, cabY + cabH / 2 + 0.1, cabD / 2 + 1.04);
    bulb.rotation.x = 0.45;
    group.add(bulb);
  });

  // Twin top-corner safety strobe beacons
  const strobeMat = new THREE.MeshBasicMaterial({ color: '#fbbf24' });
  [-cabW / 2 + 0.1, cabW / 2 - 0.1].forEach((x) => {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.28, 6), steelDark);
    stem.position.set(x, cabY + cabH / 2 + 0.28, 0);
    group.add(stem);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), strobeMat);
    dome.position.set(x, cabY + cabH / 2 + 0.44, 0);
    group.add(dome);
  });

  // Soft warm ambient front wash light (brightens up at night to cast billboard glow onto truck & ground)
  const washLight = new THREE.PointLight('#fbbf24', 0, 22, 1.4);
  washLight.position.set(0, 6.2, 4.2);
  group.add(washLight);

  tagHotspot(group, 'billboard');
  return { group, screenMat, strobeMat, floodLightMat, washLight, trimMat };
}

export interface KioskStructure {
  group: THREE.Group;
  windowMat: THREE.MeshStandardMaterial;
  signMat: THREE.MeshStandardMaterial;
  kioskLight: THREE.PointLight;
}

/** Modern compact Roadside Battery & Mobile Rescue Kiosk with 12V battery rack, tool chest & safety cones */
export function buildRescueKiosk(signTexture: THREE.Texture, concreteMap: THREE.Texture): KioskStructure {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.56, metalness: 0.35 });
  const accentMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.38, metalness: 0.25 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.65, metalness: 0.4 });
  const concMat = new THREE.MeshStandardMaterial({ map: concreteMap, roughness: 0.9 });

  // Raised concrete base pad
  const pad = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.16, 4.4), concMat);
  pad.position.y = 0.04;
  pad.receiveShadow = true;
  group.add(pad);

  // Main kiosk cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.55, 2.7), bodyMat);
  cabin.position.set(-0.6, 1.38, -0.35);
  cabin.castShadow = true;
  cabin.receiveShadow = true;
  group.add(cabin);

  // Glowing cozy service booth window
  const windowMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    emissive: '#fbbf24',
    emissiveIntensity: 0.12,
    roughness: 0.14,
    metalness: 0.45,
  });
  const win = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.15, 0.06), windowMat);
  win.position.set(-0.1, 1.65, 1.0);
  group.add(win);

  // Service counter ledge
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.1, 0.36), accentMat);
  ledge.position.set(-0.1, 1.04, 1.14);
  group.add(ledge);

  // Side roller door / entry
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.98, 0.06), darkMat);
  door.position.set(-2.05, 1.12, 1.0);
  group.add(door);

  // Overhanging yellow canopy roof + glowing Persian sign fascia
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.22, 3.6), accentMat);
  canopy.position.set(0.05, 2.76, -0.05);
  canopy.castShadow = true;
  group.add(canopy);

  // Support column under extended right side of canopy (sheltering battery rack)
  const col = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.55, 0.16), darkMat);
  col.position.set(2.86, 1.38, 1.45);
  col.castShadow = true;
  group.add(col);
  const colBack = col.clone();
  colBack.position.z = -1.52;
  group.add(colBack);

  const signBox = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.15, 0.24), darkMat);
  signBox.position.set(0.05, 3.38, 1.56);
  signBox.castShadow = true;
  group.add(signBox);

  const signMat = new THREE.MeshStandardMaterial({
    map: signTexture,
    emissiveMap: signTexture,
    emissive: '#ffffff',
    emissiveIntensity: 0.35,
    roughness: 0.28,
  });
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(5.38, 1.02), signMat);
  signFace.position.set(0.05, 3.38, 1.69);
  group.add(signFace);

  // --- Outdoor 12V Automotive Battery Display Rack (باطری دماوند!) ---
  const rack = new THREE.Group();
  rack.position.set(2.15, 0.12, -0.2);
  group.add(rack);

  const shelfMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.5, metalness: 0.7 });
  [0.12, 0.76, 1.38].forEach((y) => {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.05, 0.62), shelfMat);
    sh.position.y = y;
    rack.add(sh);
  });
  [
    [-0.55, -0.27],
    [0.55, -0.27],
    [-0.55, 0.27],
    [0.55, 0.27],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.5, 0.045), shelfMat);
    post.position.set(px, 0.75, pz);
    rack.add(post);
  });

  const batBodyMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.55 });
  const batBlueCap = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.4 });
  const batYellowCap = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.4 });
  const redTerm = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.3 });
  const blkTerm = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.3 });

  const addBattery = (x: number, y: number, isYellow: boolean) => {
    const bg = new THREE.Group();
    bg.position.set(x, y, 0);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.26), batBodyMat);
    box.position.y = 0.14;
    bg.add(box);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.06, 0.27), isYellow ? batYellowCap : batBlueCap);
    cap.position.y = 0.3;
    bg.add(cap);
    const tp = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.05, 6), redTerm);
    tp.position.set(0.12, 0.35, 0.06);
    const tn = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.05, 6), blkTerm);
    tn.position.set(-0.12, 0.35, 0.06);
    bg.add(tp, tn);
    rack.add(bg);
  };
  addBattery(-0.28, 0.15, true);
  addBattery(0.28, 0.15, false);
  addBattery(-0.28, 0.79, false);
  addBattery(0.28, 0.79, true);
  addBattery(-0.28, 1.41, true);
  addBattery(0.28, 1.41, false);

  // Red rolling mechanic tool chest beside kiosk
  const toolRed = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.35, metalness: 0.45 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.2, metalness: 0.85 });
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.94, 0.52), toolRed);
  chest.position.set(2.15, 0.59, 0.92);
  chest.castShadow = true;
  group.add(chest);
  [0.34, 0.56, 0.78, 0.94].forEach((y) => {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.03, 0.04), chrome);
    h.position.set(2.15, y, 1.19);
    group.add(h);
  });

  // Bright orange reflective traffic cones around front apron
  const coneMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.48 });
  const bandMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#ffffff',
    emissiveIntensity: 0.15,
    roughness: 0.3,
  });
  const addCone = (x: number, z: number) => {
    const cg = new THREE.Group();
    cg.position.set(x, 0.12, z);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.36), coneMat);
    base.position.y = 0.025;
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.56, 10), coneMat);
    body.position.y = 0.3;
    body.castShadow = true;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.092, 0.12, 10), bandMat);
    band.position.y = 0.34;
    cg.add(base, body, band);
    group.add(cg);
  };
  addCone(-2.95, 1.85);
  addCone(3.15, 1.85);

  const kioskLight = new THREE.PointLight('#fbbf24', 0, 14, 1.6);
  kioskLight.position.set(0.4, 2.35, 1.8);
  group.add(kioskLight);

  tagHotspot(group, 'battery');
  return { group, windowMat, signMat, kioskLight };
}

/** Authentic Iranian green cantilevered highway overhead directional sign */
export function buildHighwayGantrySign(signTexture: THREE.Texture, concreteMap: THREE.Texture) {
  const group = new THREE.Group();
  const galv = new THREE.MeshStandardMaterial({ color: '#7b8794', roughness: 0.42, metalness: 0.72 });
  const conc = new THREE.MeshStandardMaterial({ map: concreteMap, roughness: 0.9 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 1.1), conc);
  base.position.y = 0.12;
  group.add(base);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 6.2, 12), galv);
  mast.position.y = 3.15;
  mast.castShadow = true;
  group.add(mast);

  // Cantilever arm extending along +X toward the right/highway lane center
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 5.2, 10).rotateZ(Math.PI / 2), galv);
  arm.position.set(2.4, 5.55, 0);
  arm.castShadow = true;
  group.add(arm);

  const arm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 5.0, 10).rotateZ(Math.PI / 2), galv);
  arm2.position.set(2.3, 4.95, 0);
  group.add(arm2);

  // Sign panel frame
  const board = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.45, 0.16), galv);
  board.position.set(2.75, 5.25, 0.16);
  board.castShadow = true;
  group.add(board);

  const signMat = new THREE.MeshStandardMaterial({
    map: signTexture,
    emissiveMap: signTexture,
    emissive: '#ffffff',
    emissiveIntensity: 0.16,
    roughness: 0.34,
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(5.48, 2.35), signMat);
  face.position.set(2.75, 5.25, 0.25);
  group.add(face);

  const backFace = new THREE.Mesh(new THREE.PlaneGeometry(5.48, 2.35), signMat);
  backFace.position.set(2.75, 5.25, 0.07);
  backFace.rotation.y = Math.PI;
  group.add(backFace);

  tagHotspot(group, 'coverage');
  return { group, signMat };
}

export interface HighwayInfra {
  group: THREE.Group;
  lampBulbMat: THREE.MeshBasicMaterial;
  lampConeMat: THREE.MeshBasicMaterial;
}

/**
 * Highway asphalt ribbon, paved concrete rescue turnout bays, W-beam guardrails,
 * red-white reflective guide posts, Iranian arched streetlamps with soft night glow
 * cones, and twin alpine highway tunnel portals framing the far left & right ends.
 */
export function buildHighwayInfrastructure(
  asphalt: { map: THREE.Texture; bumpMap: THREE.Texture },
  concreteMap: THREE.Texture,
  chevronMap: THREE.Texture
): HighwayInfra {
  const group = new THREE.Group();

  // 1) Main 2-lane asphalt highway corridor (length 82m, width 10.2m, top strictly at y = 0)
  const roadMat = new THREE.MeshStandardMaterial({
    map: asphalt.map,
    bumpMap: asphalt.bumpMap,
    bumpScale: 0.035,
    roughness: 0.86,
    metalness: 0.04,
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(84, 10.2), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.0;
  road.receiveShadow = true;
  group.add(road);

  // 2) Paved concrete/asphalt turnout bays connecting cleanly to north shoulder (z = -5.1)
  const bayMat = new THREE.MeshStandardMaterial({
    map: concreteMap,
    roughness: 0.88,
    metalness: 0.04,
    color: '#9b9a96',
  });
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(41, 10.6), bayMat);
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(0.5, -0.008, -10.35);
  apron.receiveShadow = true;
  group.add(apron);

  // Painted yellow bay striping separating Left Battery Zone, Center Billboard Zone & Right Crane Zone
  const paintMat = new THREE.MeshBasicMaterial({ color: '#eab308', transparent: true, opacity: 0.72 });
  [-11.8, -3.2, 6.8].forEach((x) => {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 9.2), paintMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(x, 0.006, -10.2);
    group.add(line);
  });

  // Curb edging along back & sides of turnout apron
  const curbMat = new THREE.MeshStandardMaterial({ map: chevronMap, roughness: 0.75 });
  const backCurb = new THREE.Mesh(new THREE.BoxGeometry(41.2, 0.22, 0.28), curbMat);
  backCurb.position.set(0.5, 0.08, -15.65);
  backCurb.receiveShadow = true;
  group.add(backCurb);

  // 3) Galvanized W-beam highway guardrails
  const railMat = new THREE.MeshStandardMaterial({ color: '#9ca6b2', roughness: 0.45, metalness: 0.68 });
  const postMat = new THREE.MeshStandardMaterial({ color: '#64707d', roughness: 0.6, metalness: 0.5 });
  const postGeo = new THREE.BoxGeometry(0.08, 0.76, 0.08);

  const addGuardrailSegment = (xStart: number, xEnd: number, z: number) => {
    const len = xEnd - xStart;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(len, 0.24, 0.07), railMat);
    beam.position.set((xStart + xEnd) / 2, 0.56, z);
    beam.castShadow = true;
    beam.receiveShadow = true;
    group.add(beam);

    for (let x = xStart + 0.8; x <= xEnd - 0.5; x += 2.6) {
      const p = new THREE.Mesh(postGeo, postMat);
      p.position.set(x, 0.34, z + (z > 0 ? 0.07 : -0.07));
      group.add(p);
    }
  };

  // Continuous guardrail along south edge (leave no gap)
  addGuardrailSegment(-33, 33, 5.25);
  // North edge guardrails flanking the wide open turnout apron
  addGuardrailSegment(-33, -20.2, -5.25);
  addGuardrailSegment(21.2, 33, -5.25);

  // Reflective red-white highway delineator posts along south shoulder
  const delWhite = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 });
  const delRed = new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 0.25 });
  for (let x = -30; x <= 30; x += 7.5) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.85, 0.04), delWhite);
    p.position.set(x, 0.42, 5.55);
    group.add(p);
    const ref = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.14, 0.045), delRed);
    ref.position.set(x, 0.68, 5.55);
    group.add(ref);
  }

  // 4) Iconic Iranian arched highway streetlamps + soft additive night volumetric glow cones
  const poleMat = new THREE.MeshStandardMaterial({ color: '#5b6572', roughness: 0.45, metalness: 0.72 });
  const lampBulbMat = new THREE.MeshBasicMaterial({ color: '#fde68a' });
  const lampConeMat = new THREE.MeshBasicMaterial({
    color: '#fde68a',
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const coneGeo = new THREE.ConeGeometry(2.6, 6.2, 14, 1, true);
  coneGeo.translate(0, -3.1, 0);

  const lampPositions: number[] = [-25.5, -1.6, 8.8, 24.5];
  for (const lx of lampPositions) {
    const lg = new THREE.Group();
    lg.position.set(lx, 0, -5.75);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 6.5, 10), poleMat);
    pole.position.y = 3.25;
    pole.castShadow = true;
    lg.add(pole);

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.9, 8).rotateX(Math.PI / 2 - 0.18), poleMat);
    arm.position.set(0, 6.55, 0.85);
    lg.add(arm);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.56), poleMat);
    head.position.set(0, 6.68, 1.78);
    lg.add(head);

    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.42), lampBulbMat);
    bulb.position.set(0, 6.6, 1.78);
    lg.add(bulb);

    const cone = new THREE.Mesh(coneGeo, lampConeMat);
    cone.position.set(0, 6.55, 1.78);
    lg.add(cone);

    group.add(lg);
  }

  // 5) Twin Authentic Alpine Stone/Concrete Highway Tunnel Portals (Haraz / Gadouk road vibe!)
  // Vehicles drive naturally into and out of these portals with zero sudden pop-in!
  const tunnelConc = new THREE.MeshStandardMaterial({
    map: concreteMap,
    color: '#7c7b77',
    roughness: 0.92,
  });
  const tunnelDark = new THREE.MeshBasicMaterial({ color: '#05070c' });
  const tunnelStripe = new THREE.MeshStandardMaterial({ map: chevronMap, roughness: 0.65 });

  [-33.5, 33.5].forEach((tx) => {
    const dir = tx > 0 ? -1 : 1; // face inward toward valley center
    const tg = new THREE.Group();
    tg.position.set(tx, 0, 0);
    if (dir < 0) tg.rotation.y = Math.PI;

    // Massive concrete portal headwall framing the arched opening (width 10.2, crown height 6.4)
    const wallShape = new THREE.Shape();
    wallShape.moveTo(-8.2, -0.5);
    wallShape.lineTo(8.2, -0.5);
    wallShape.lineTo(8.2, 8.6);
    wallShape.lineTo(-8.2, 8.6);
    wallShape.closePath();

    const hole = new THREE.Path();
    hole.moveTo(-5.1, -0.5);
    hole.lineTo(-5.1, 2.1);
    hole.absellipse(0, 2.1, 5.1, 4.1, Math.PI, 0, true, 0);
    hole.lineTo(5.1, -0.5);
    hole.closePath();
    wallShape.holes.push(hole);

    const wallGeo = new THREE.ExtrudeGeometry(wallShape, {
      depth: 2.2,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.12,
      bevelSegments: 2,
    });
    // Extrude is in XY with depth along +Z; rotate so hole faces +X (inward)
    wallGeo.rotateY(Math.PI / 2);
    wallGeo.translate(-2.2, 0, 0);
    const wall = new THREE.Mesh(wallGeo, tunnelConc);
    wall.castShadow = true;
    wall.receiveShadow = true;
    tg.add(wall);

    // Top cornice beam + chevron safety header strip
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.58, 17.2), tunnelConc);
    cornice.position.set(-1.1, 8.88, 0);
    tg.add(cornice);

    const warn = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.36, 7.4), tunnelStripe);
    warn.position.set(0.16, 7.35, 0);
    tg.add(warn);

    // Solid pitch-black tunnel recess directly behind the portal headwall
    const backVoid = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 7.2), tunnelDark);
    backVoid.rotation.y = Math.PI / 2;
    backVoid.position.set(-2.05, 3.2, 0);
    tg.add(backVoid);

    // Dark tunnel arch interior lining sleeve
    const sleeveMat = new THREE.MeshBasicMaterial({ color: '#05070c', side: THREE.BackSide });
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(2.1, 7.2, 11.4), sleeveMat);
    sleeve.position.set(-1.05, 3.2, 0);
    tg.add(sleeve);

    // Subtle interior amber portal warning LED strip
    const pLed = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 2.2), lampBulbMat);
    pLed.position.set(-0.35, 6.28, 0);
    tg.add(pLed);

    group.add(tg);
  });

  // Extra scattered safety cones around Heavy Cargo crane bay for authentic worksite realism
  const coneMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.48 });
  const bandMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 });
  [
    [8.2, -5.8],
    [12.6, -5.8],
    [19.2, -5.8],
  ].forEach(([cx, cz]) => {
    const cg = new THREE.Group();
    cg.position.set(cx, 0, cz);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.36), coneMat);
    b.position.y = 0.025;
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.56, 10), coneMat);
    c.position.y = 0.3;
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.092, 0.12, 10), bandMat);
    w.position.y = 0.34;
    cg.add(b, c, w);
    group.add(cg);
  });

  return { group, lampBulbMat, lampConeMat };
}
