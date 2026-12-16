import * as THREE from 'three';

export function tagHotspot(obj: THREE.Object3D, hotspotId: string) {
  obj.userData.hotspotId = hotspotId;
  obj.traverse((child) => {
    child.userData.hotspotId = hotspotId;
  });
}

// Shared reusable materials across vehicles for lower shader count & steady 60fps
function createVehiclePalette(chevronMap: THREE.Texture) {
  return {
    amberPaint: new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      roughness: 0.34,
      metalness: 0.28,
    }),
    amberBright: new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      roughness: 0.32,
      metalness: 0.25,
    }),
    nissanBlue: new THREE.MeshStandardMaterial({
      color: '#164d9c',
      roughness: 0.36,
      metalness: 0.3,
    }),
    tractorRed: new THREE.MeshStandardMaterial({
      color: '#c92a2a',
      roughness: 0.38,
      metalness: 0.22,
    }),
    whitePaint: new THREE.MeshStandardMaterial({
      color: '#f1f5f9',
      roughness: 0.32,
      metalness: 0.2,
    }),
    navyStripe: new THREE.MeshStandardMaterial({
      color: '#0f2747',
      roughness: 0.42,
      metalness: 0.18,
    }),
    genTeal: new THREE.MeshStandardMaterial({
      color: '#2b5b6c',
      roughness: 0.48,
      metalness: 0.42,
    }),
    chassisDark: new THREE.MeshStandardMaterial({
      color: '#1b1f26',
      roughness: 0.78,
      metalness: 0.38,
    }),
    gunmetal: new THREE.MeshStandardMaterial({
      color: '#38414e',
      roughness: 0.56,
      metalness: 0.58,
    }),
    chrome: new THREE.MeshStandardMaterial({
      color: '#dbe4ee',
      roughness: 0.16,
      metalness: 0.92,
    }),
    rubber: new THREE.MeshStandardMaterial({
      color: '#17191d',
      roughness: 0.92,
      metalness: 0.04,
    }),
    rimSilver: new THREE.MeshStandardMaterial({
      color: '#c3ccd6',
      roughness: 0.28,
      metalness: 0.82,
    }),
    glass: new THREE.MeshStandardMaterial({
      color: '#0d1b2a',
      roughness: 0.08,
      metalness: 0.75,
    }),
    chevron: new THREE.MeshStandardMaterial({
      map: chevronMap,
      roughness: 0.5,
      metalness: 0.12,
    }),
    strapYellow: new THREE.MeshStandardMaterial({
      color: '#facc15',
      roughness: 0.65,
      metalness: 0.05,
    }),
    hookRed: new THREE.MeshStandardMaterial({
      color: '#dc2626',
      roughness: 0.38,
      metalness: 0.42,
    }),
    wood: new THREE.MeshStandardMaterial({
      color: '#b08959',
      roughness: 0.88,
      metalness: 0.02,
    }),
    plateWhite: new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      roughness: 0.4,
      metalness: 0.1,
    }),
    plateBlue: new THREE.MeshStandardMaterial({
      color: '#1d4ed8',
      roughness: 0.4,
      metalness: 0.1,
    }),
    beamCone: new THREE.MeshBasicMaterial({
      color: '#fef3c7',
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  };
}

export type VehiclePalette = ReturnType<typeof createVehiclePalette>;
export { createVehiclePalette };

/** Multi-part beveled tire + recessed rim + hub + lug nuts. Center at (0,0,0), axis along Z. */
function buildWheel(
  radius: number,
  width: number,
  pal: VehiclePalette,
  options?: { isDually?: boolean; rimMat?: THREE.Material; lugs?: boolean }
): THREE.Group {
  const g = new THREE.Group();
  const isDually = options?.isDually ?? false;
  const rimMat = options?.rimMat ?? pal.rimSilver;
  const offsets = isDually ? [-width * 0.52, width * 0.52] : [0];

  const tireGeo = new THREE.CylinderGeometry(radius, radius, width * (isDually ? 0.92 : 1), 20);
  tireGeo.rotateX(Math.PI / 2);

  // Subtle rounded sidewall shoulders
  const shoulderGeo = new THREE.TorusGeometry(radius * 0.83, radius * 0.17, 8, 20);

  for (const oz of offsets) {
    const tire = new THREE.Mesh(tireGeo, pal.rubber);
    tire.position.z = oz;
    tire.castShadow = true;
    g.add(tire);

    const shL = new THREE.Mesh(shoulderGeo, pal.rubber);
    shL.position.z = oz + width * (isDually ? 0.28 : 0.3);
    shL.scale.set(1, 1, 0.55);
    g.add(shL);

    const shR = new THREE.Mesh(shoulderGeo, pal.rubber);
    shR.position.z = oz - width * (isDually ? 0.28 : 0.3);
    shR.scale.set(1, 1, 0.55);
    g.add(shR);
  }

  const totalW = isDually ? width * 1.98 : width * 1.02;
  const rimGeo = new THREE.CylinderGeometry(radius * 0.57, radius * 0.57, totalW, 14);
  rimGeo.rotateX(Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, rimMat);
  g.add(rim);

  const hubGeo = new THREE.CylinderGeometry(radius * 0.24, radius * 0.28, totalW + 0.06, 10);
  hubGeo.rotateX(Math.PI / 2);
  const hub = new THREE.Mesh(hubGeo, pal.chassisDark);
  g.add(hub);

  if (options?.lugs) {
    const lugGeo = new THREE.CylinderGeometry(radius * 0.055, radius * 0.055, totalW + 0.04, 6);
    lugGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const lug = new THREE.Mesh(lugGeo, pal.chrome);
      lug.position.set(Math.cos(a) * radius * 0.38, Math.sin(a) * radius * 0.38, 0);
      g.add(lug);
    }
  } else {
    // 5-spoke accent bar so rotation is crisp and visible
    const spokeGeo = new THREE.BoxGeometry(radius * 0.85, radius * 0.14, totalW + 0.03);
    const s1 = new THREE.Mesh(spokeGeo, pal.gunmetal);
    const s2 = new THREE.Mesh(spokeGeo, pal.gunmetal);
    s2.rotation.z = Math.PI / 2;
    g.add(s1, s2);
  }

  return g;
}

/** Multi-segment roof amber LED beacon lightbar */
function buildLightbar(lengthZ: number, pal: VehiclePalette) {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, lengthZ), pal.chassisDark);
  group.add(base);

  const matA = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    emissive: '#f59e0b',
    emissiveIntensity: 1.6,
    roughness: 0.2,
    metalness: 0.1,
  });
  const matB = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#f97316',
    emissiveIntensity: 0.4,
    roughness: 0.2,
    metalness: 0.1,
  });

  const segCount = 5;
  const segW = (lengthZ - 0.08) / segCount;
  for (let i = 0; i < segCount; i++) {
    const isCenter = i === 2;
    const mat = isCenter ? pal.plateWhite : i % 2 === 0 ? matA : matB;
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, segW - 0.02), mat);
    lens.position.set(0, 0.08, -lengthZ / 2 + 0.04 + segW * (i + 0.5));
    group.add(lens);
  }

  return { group, matA, matB };
}

/** Helper to add a tiny Iranian-style license plate (blue IR bar on left + crisp white plate) */
function buildIranPlate(pal: VehiclePalette, w = 0.46, h = 0.11): THREE.Group {
  const g = new THREE.Group();
  const bg = new THREE.Mesh(new THREE.BoxGeometry(0.02, h, w), pal.plateWhite);
  const ir = new THREE.Mesh(new THREE.BoxGeometry(0.024, h, w * 0.16), pal.plateBlue);
  ir.position.z = -w * 0.42;
  g.add(bg, ir);
  return g;
}

/** Sleek modern fastback sedan (used both strapped on the flatbed & passing on the opposite lane) */
export function buildSedan(
  bodyColor: string,
  pal: VehiclePalette
): {
  group: THREE.Group;
  wheels: THREE.Group[];
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
  hazardMat: THREE.MeshStandardMaterial;
  beamMesh: THREE.Mesh;
} {
  const group = new THREE.Group();
  const wheelR = 0.3;
  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: 0.26,
    metalness: 0.55,
  });

  // Sculpted lower body + sleek fastback profile with clean wheel-arch cutouts extruded across Z
  const shape = new THREE.Shape();
  shape.moveTo(-2.02, 0.28);
  shape.lineTo(-1.62, 0.28);
  shape.absarc(-1.24, 0.3, 0.38, Math.PI, 0, true);
  shape.lineTo(0.9, 0.28);
  shape.absarc(1.28, 0.3, 0.38, Math.PI, 0, true);
  shape.lineTo(2.05, 0.28);
  shape.quadraticCurveTo(2.16, 0.36, 2.12, 0.62);
  shape.lineTo(1.92, 0.78);
  shape.lineTo(0.95, 0.88);
  shape.lineTo(0.32, 1.32);
  shape.lineTo(-0.78, 1.32);
  shape.lineTo(-1.48, 0.88);
  shape.lineTo(-1.98, 0.82);
  shape.quadraticCurveTo(-2.12, 0.66, -2.02, 0.26);

  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.56,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  bodyGeo.translate(0, 0, -0.78);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Dark greenhouse window wrap
  const winShape = new THREE.Shape();
  winShape.moveTo(0.86, 0.9);
  winShape.lineTo(0.3, 1.26);
  winShape.lineTo(-0.75, 1.26);
  winShape.lineTo(-1.38, 0.9);
  winShape.closePath();
  const winGeo = new THREE.ExtrudeGeometry(winShape, {
    depth: 1.58,
    bevelEnabled: false,
  });
  winGeo.translate(0, 0, -0.79);
  const sideWin = new THREE.Mesh(winGeo, pal.glass);
  group.add(sideWin);

  // Angled front windshield & rear glass flush bands
  const windF = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.04, 1.34), pal.glass);
  windF.position.set(0.62, 1.12, 0);
  windF.rotation.z = -0.58;
  group.add(windF);

  const windR = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.04, 1.32), pal.glass);
  windR.position.set(-1.12, 1.12, 0);
  windR.rotation.z = 0.56;
  group.add(windR);

  // Dark grille & lower splitter
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.78), pal.chassisDark);
  grille.position.set(2.14, 0.52, 0);
  group.add(grille);

  const plateF = buildIranPlate(pal, 0.42, 0.09);
  plateF.position.set(2.19, 0.36, 0);
  group.add(plateF);
  const plateR = buildIranPlate(pal, 0.42, 0.09);
  plateR.position.set(-2.12, 0.48, 0);
  group.add(plateR);

  // Headlights, taillights & hazard indicators
  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#fef3c7',
    emissiveIntensity: 0.4,
    roughness: 0.15,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: '#991b1b',
    emissive: '#ef4444',
    emissiveIntensity: 0.4,
    roughness: 0.2,
  });
  const hazardMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    emissive: '#f59e0b',
    emissiveIntensity: 0.2,
    roughness: 0.2,
  });

  [-0.56, 0.56].forEach((z) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.13, 0.32), headlightMat);
    hl.position.set(2.12, 0.62, z);
    group.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.38), taillightMat);
    tl.position.set(-2.08, 0.68, z * 0.96);
    group.add(tl);

    const hzF = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.11), hazardMat);
    hzF.position.set(2.12, 0.55, z * 1.18);
    group.add(hzF);

    const hzR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.11), hazardMat);
    hzR.position.set(-2.09, 0.59, z * 1.18);
    group.add(hzR);

    // Side wing mirrors
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.18), bodyMat);
    mir.position.set(0.68, 0.94, z > 0 ? 0.9 : -0.9);
    group.add(mir);
  });

  // Soft additive headlight cone (faded in only at night for moving passing car)
  const beamGeo = new THREE.ConeGeometry(1.15, 5.5, 16, 1, true);
  beamGeo.rotateZ(Math.PI / 2);
  beamGeo.translate(2.75, 0, 0);
  const beamMesh = new THREE.Mesh(beamGeo, pal.beamCone);
  beamMesh.position.set(2.16, 0.56, 0);
  beamMesh.rotation.z = -0.06;
  beamMesh.visible = false;
  group.add(beamMesh);

  // 4 alloy wheels strictly seated at y = wheelR = 0.30
  const wheels: THREE.Group[] = [];
  const wheelPositions: [number, number][] = [
    [1.28, 0.8],
    [1.28, -0.8],
    [-1.24, 0.8],
    [-1.24, -0.8],
  ];
  for (const [wx, wz] of wheelPositions) {
    const w = buildWheel(wheelR, 0.22, pal);
    w.position.set(wx, wheelR, wz);
    group.add(w);
    wheels.push(w);
  }

  return { group, wheels, headlightMat, taillightMat, hazardMat, beamMesh };
}

export interface HeroFlatbedController {
  group: THREE.Group;
  bodyBounceGroup: THREE.Group;
  wheels: THREE.Group[];
  wheelRadius: number;
  beaconMatA: THREE.MeshStandardMaterial;
  beaconMatB: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
  sedanHazardMat: THREE.MeshStandardMaterial;
  beamMesh: THREE.Mesh;
  beaconPointLight: THREE.PointLight;
}

/**
 * Hero Yellow Hydraulic Rollback Flatbed Tow Truck (خودروبر کفی هیدرولیک)
 * carrying a gleaming strapped modern silver-blue sedan!
 */
export function buildFlatbedTowTruck(
  pal: VehiclePalette,
  diamondPlate: { map: THREE.Texture; bumpMap: THREE.Texture }
): HeroFlatbedController {
  const group = new THREE.Group();
  const bodyBounceGroup = new THREE.Group();
  group.add(bodyBounceGroup);

  const wheelRadius = 0.46;

  // Heavy steel twin chassis frame rails
  [-0.48, 0.48].forEach((z) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.26, 0.14), pal.chassisDark);
    rail.position.set(0.1, 0.64, z);
    rail.castShadow = true;
    bodyBounceGroup.add(rail);
  });

  // Underbody fuel tank, battery box & air-brake reservoirs
  const tank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.95, 14).rotateZ(Math.PI / 2),
    pal.gunmetal
  );
  tank.position.set(0.35, 0.58, 0.88);
  bodyBounceGroup.add(tank);

  const sideBox = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 0.42), pal.chassisDark);
  sideBox.position.set(0.35, 0.62, -0.88);
  sideBox.castShadow = true;
  bodyBounceGroup.add(sideBox);
  const sideBoxDoor = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.32, 0.04), pal.chrome);
  sideBoxDoor.position.set(0.35, 0.62, -1.08);
  bodyBounceGroup.add(sideBoxDoor);

  // Twin chrome hydraulic tilt cylinders tucked under flatbed
  [-0.32, 0.32].forEach((z) => {
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 1.5, 10).rotateZ(Math.PI / 2 - 0.18),
      pal.chrome
    );
    cyl.position.set(-0.25, 0.82, z);
    bodyBounceGroup.add(cyl);
  });

  // --- Sculpted Cab-Over-Engine Body with sculpted wheel-arch cutout (Isuzu/Hyundai HD styling) ---
  const cabShape = new THREE.Shape();
  cabShape.moveTo(1.55, 0.58);
  cabShape.lineTo(2.02, 0.58);
  cabShape.absarc(2.58, 0.48, 0.56, Math.PI - 0.16, 0.16, true);
  cabShape.lineTo(3.48, 0.58);
  cabShape.quadraticCurveTo(3.64, 0.64, 3.62, 1.15);
  cabShape.lineTo(3.52, 1.56);
  cabShape.lineTo(3.16, 2.52);
  cabShape.quadraticCurveTo(3.04, 2.7, 2.75, 2.7);
  cabShape.lineTo(1.72, 2.7);
  cabShape.quadraticCurveTo(1.55, 2.68, 1.55, 2.48);
  cabShape.closePath();

  const cabGeo = new THREE.ExtrudeGeometry(cabShape, {
    depth: 1.98,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.07,
    bevelSegments: 2,
  });
  cabGeo.translate(0, 0, -0.99);
  const cab = new THREE.Mesh(cabGeo, pal.amberPaint);
  cab.castShadow = true;
  cab.receiveShadow = true;
  bodyBounceGroup.add(cab);

  // Bold dark navy accent stripe along cab sides
  [-1.08, 1.08].forEach((z) => {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.16, 0.02), pal.navyStripe);
    stripe.position.set(2.58, 1.24, z);
    bodyBounceGroup.add(stripe);

    // Side cab window
    const sWinShape = new THREE.Shape();
    sWinShape.moveTo(1.78, 1.62);
    sWinShape.lineTo(3.26, 1.62);
    sWinShape.lineTo(2.96, 2.48);
    sWinShape.lineTo(1.78, 2.48);
    sWinShape.closePath();
    const sWin = new THREE.Mesh(new THREE.ShapeGeometry(sWinShape), pal.glass);
    sWin.position.z = z > 0 ? 1.085 : -1.085;
    if (z < 0) sWin.rotation.y = Math.PI;
    // Flip coordinates cleanly by mirroring scale.x when z < 0
    if (z < 0) {
      sWin.rotation.y = 0;
      sWin.material = pal.glass.clone();
      (sWin.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    }
    bodyBounceGroup.add(sWin);

    // Door handle
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.05), pal.chassisDark);
    handle.position.set(1.94, 1.38, z > 0 ? 1.09 : -1.09);
    bodyBounceGroup.add(handle);

    // Boarding step cutout bar tucked cleanly behind the front wheel arch
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.12), pal.chrome);
    step.position.set(1.82, 0.64, z > 0 ? 1.08 : -1.08);
    bodyBounceGroup.add(step);

    // Tall wing mirror assembly on tubular bracket
    const sign = z > 0 ? 1 : -1;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.36, 6).rotateX(Math.PI / 2), pal.chassisDark);
    arm.position.set(3.22, 2.08, sign * 1.18);
    bodyBounceGroup.add(arm);
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.18), pal.chassisDark);
    mir.position.set(3.24, 1.98, sign * 1.32);
    bodyBounceGroup.add(mir);
  });

  // Recessed panoramic front windshield
  const ws = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.94, 1.84), pal.glass);
  ws.position.set(3.38, 2.08, 0);
  ws.rotation.z = 0.35;
  bodyBounceGroup.add(ws);

  // Twin wiper blades
  [-0.36, 0.32].forEach((z) => {
    const wp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.42, 0.03), pal.chassisDark);
    wp.position.set(3.56, 1.72, z);
    wp.rotation.set(0.35, 0, 0.35);
    bodyBounceGroup.add(wp);
  });

  // Slatted front grille + chrome accent strip
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 1.56), pal.chassisDark);
  grille.position.set(3.64, 1.24, 0);
  bodyBounceGroup.add(grille);
  [-0.1, 0, 0.1].forEach((dy) => {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.035, 1.48), pal.gunmetal);
    slat.position.set(3.65, 1.24 + dy, 0);
    bodyBounceGroup.add(slat);
  });
  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.42), pal.chrome);
  badge.position.set(3.65, 1.44, 0);
  bodyBounceGroup.add(badge);

  // Heavy front bumper + plate
  const fBumper = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 2.18), pal.chassisDark);
  fBumper.position.set(3.62, 0.72, 0);
  fBumper.castShadow = true;
  bodyBounceGroup.add(fBumper);

  const fPlate = buildIranPlate(pal, 0.5, 0.11);
  fPlate.position.set(3.77, 0.66, 0);
  bodyBounceGroup.add(fPlate);

  // Headlights & amber turn signals
  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#fef3c7',
    emissiveIntensity: 0.7,
    roughness: 0.12,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: '#991b1b',
    emissive: '#ef4444',
    emissiveIntensity: 0.85,
    roughness: 0.18,
  });

  [-0.78, 0.78].forEach((z) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.19, 0.34), headlightMat);
    hl.position.set(3.73, 0.78, z);
    bodyBounceGroup.add(hl);
    const turn = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.16), pal.amberBright);
    turn.position.set(3.7, 0.98, z * 1.18);
    bodyBounceGroup.add(turn);
  });

  // Soft volumetric headlight cone (illuminates road dramatically at night)
  const beamGeo = new THREE.ConeGeometry(1.75, 8.8, 18, 1, true);
  beamGeo.rotateZ(Math.PI / 2);
  beamGeo.translate(4.4, 0, 0);
  const beamMat = pal.beamCone.clone();
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  beamMesh.position.set(3.76, 0.76, 0);
  beamMesh.rotation.z = -0.09;
  beamMesh.visible = false;
  bodyBounceGroup.add(beamMesh);

  // Roof aero visor + amber LED lightbar + dynamic local point light
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 1.94), pal.chassisDark);
  visor.position.set(3.16, 2.66, 0);
  visor.rotation.z = -0.18;
  bodyBounceGroup.add(visor);

  const lightbar = buildLightbar(1.38, pal);
  lightbar.group.position.set(2.38, 2.78, 0);
  bodyBounceGroup.add(lightbar.group);

  const beaconPointLight = new THREE.PointLight('#f59e0b', 0.0, 14, 1.6);
  beaconPointLight.position.set(2.38, 3.25, 0);
  bodyBounceGroup.add(beaconPointLight);

  // --- Hydraulic Rollback Flatbed Deck (bottom 0.96 clears rear dually top 0.92; top strictly 1.12) ---
  const deckMat = new THREE.MeshStandardMaterial({
    map: diamondPlate.map,
    bumpMap: diamondPlate.bumpMap,
    bumpScale: 0.03,
    roughness: 0.52,
    metalness: 0.62,
  });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.16, 2.22), deckMat);
  deck.position.set(-1.12, 1.04, 0); // bottom = 0.96, top = 1.12
  deck.castShadow = true;
  deck.receiveShadow = true;
  bodyBounceGroup.add(deck);

  // Yellow side rails with subtle black/amber chevron safety trim
  [-1.13, 1.13].forEach((z) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(5.16, 0.22, 0.08), pal.amberPaint);
    rail.position.set(-1.12, 1.1, z);
    rail.castShadow = true;
    bodyBounceGroup.add(rail);

    // Side amber marker LEDs along flatbed rail
    [-3.1, -1.6, 0.1, 1.1].forEach((mx) => {
      const mLed = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.02), pal.amberBright);
      mLed.position.set(mx, 1.06, z > 0 ? 1.18 : -1.18);
      bodyBounceGroup.add(mLed);
    });
  });

  // Angled beaver-tail loading ramp edge at rear of deck
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 2.22), pal.amberPaint);
  ramp.position.set(-3.92, 1.0, 0);
  ramp.rotation.z = 0.22;
  ramp.castShadow = true;
  bodyBounceGroup.add(ramp);

  // Rear chevron bumper bar + taillights + mudflaps + plate
  const rBumper = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 2.18), pal.chevron);
  rBumper.position.set(-3.72, 0.62, 0);
  bodyBounceGroup.add(rBumper);

  const rPlate = buildIranPlate(pal, 0.46, 0.11);
  rPlate.position.set(-3.81, 0.62, 0);
  bodyBounceGroup.add(rPlate);

  [-0.86, 0.86].forEach((z) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.34), taillightMat);
    tl.position.set(-3.81, 0.72, z);
    bodyBounceGroup.add(tl);

    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.56), pal.rubber);
    flap.position.set(-2.38, 0.34, z * 1.04);
    bodyBounceGroup.add(flap);
  });

  // Protective headache rack (pylon arch behind cab) + mounted electric winch & red hook
  [-0.88, 0.88].forEach((z) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.48, 0.14), pal.amberPaint);
    post.position.set(1.26, 1.78, z);
    post.castShadow = true;
    bodyBounceGroup.add(post);
  });
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 1.92), pal.amberPaint);
  topBar.position.set(1.26, 2.48, 0);
  topBar.castShadow = true;
  bodyBounceGroup.add(topBar);
  const midBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 1.76), pal.chassisDark);
  midBar.position.set(1.26, 1.72, 0);
  bodyBounceGroup.add(midBar);

  // Twin rear-facing work floodlights on headache rack
  [-0.64, 0.64].forEach((z) => {
    const wl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.16), pal.plateWhite);
    wl.position.set(1.16, 2.48, z);
    bodyBounceGroup.add(wl);
  });

  // Electric winch drum + taut steel tow cable running to carried sedan
  const winch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.52, 12).rotateX(Math.PI / 2),
    pal.gunmetal
  );
  winch.position.set(1.06, 1.26, 0);
  bodyBounceGroup.add(winch);
  const cable = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.65, 6).rotateZ(Math.PI / 2 + 0.12),
    pal.chrome
  );
  cable.position.set(0.76, 1.32, 0);
  bodyBounceGroup.add(cable);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.018, 6, 10, Math.PI * 1.4), pal.hookRed);
  hook.position.set(0.45, 1.36, 0);
  bodyBounceGroup.add(hook);

  // Chrome vertical exhaust stack tucked behind cab right side
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.85, 10), pal.chrome);
  exhaust.position.set(1.42, 1.72, -1.06);
  bodyBounceGroup.add(exhaust);

  // --- Carried Rescued Sedan (sleek silver-white pearl fastback resting strictly on y = 1.12) ---
  const cargoSedan = buildSedan('#dce4ec', pal);
  cargoSedan.group.position.set(-1.38, 1.12, 0);
  cargoSedan.group.scale.setScalar(0.95);
  bodyBounceGroup.add(cargoSedan.group);

  // Taut yellow ratchet wheel-straps anchoring the sedan to the flatbed deck
  const strapCoords: [number, number][] = [
    [-0.18, 0.88],
    [-0.18, -0.88],
    [-2.58, 0.88],
    [-2.58, -0.88],
  ];
  for (const [sx, sz] of strapCoords) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.34), pal.strapYellow);
    strap.position.set(sx, 1.23, sz);
    strap.rotation.z = sx > -1 ? -0.45 : 0.45;
    bodyBounceGroup.add(strap);
  }

  // --- 6 Detailed Truck Wheels (2 front steer + 2 dual-rear dually pairs) ---
  const wheels: THREE.Group[] = [];
  const fl = buildWheel(wheelRadius, 0.3, pal, { lugs: true });
  fl.position.set(2.58, wheelRadius, 0.99);
  const fr = buildWheel(wheelRadius, 0.3, pal, { lugs: true });
  fr.position.set(2.58, wheelRadius, -0.99);

  const rl = buildWheel(wheelRadius, 0.25, pal, { isDually: true, lugs: true });
  rl.position.set(-1.62, wheelRadius, 0.84);
  const rr = buildWheel(wheelRadius, 0.25, pal, { isDually: true, lugs: true });
  rr.position.set(-1.62, wheelRadius, -0.84);

  wheels.push(fl, fr, rl, rr);
  group.add(...wheels);

  tagHotspot(group, 'truck');

  return {
    group,
    bodyBounceGroup,
    wheels,
    wheelRadius,
    beaconMatA: lightbar.matA,
    beaconMatB: lightbar.matB,
    headlightMat,
    taillightMat,
    sedanHazardMat: cargoSedan.hazardMat,
    beamMesh,
    beaconPointLight,
  };
}

/**
 * Iconic Iranian Blue-and-Amber Nissan-style Crane / Wheel-Lift Tow Truck
 * (نیسان آبی جرثقیل‌دار و چرخگیر معروف ایران!)
 */
export function buildNissanCraneTruck(pal: VehiclePalette) {
  const group = new THREE.Group();
  const wheelR = 0.37;

  // Chassis rails
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.22, 1.32), pal.chassisDark);
  chassis.position.set(0.05, 0.48, 0);
  chassis.castShadow = true;
  group.add(chassis);

  // Classic boxy Nissan Zamyad-inspired deep blue cab + chunky hood (clears front tires cleanly)
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.56, 1.62), pal.nissanBlue);
  hood.position.set(1.58, 1.03, 0);
  hood.castShadow = true;
  hood.receiveShadow = true;
  group.add(hood);

  // Sloped nose hood top cap
  const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 1.54), pal.nissanBlue);
  hoodTop.position.set(1.56, 1.28, 0);
  hoodTop.rotation.z = -0.06;
  group.add(hoodTop);

  // Cab body
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.48, 1.66), pal.nissanBlue);
  cab.position.set(0.48, 1.32, 0);
  cab.castShadow = true;
  cab.receiveShadow = true;
  group.add(cab);

  // High-visibility amber rescue stripe across blue cab doors & hood
  [-0.84, 0.84].forEach((z) => {
    const st = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.14, 0.02), pal.amberBright);
    st.position.set(1.02, 1.0, z);
    group.add(st);

    // Side door glass
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.56, 0.04), pal.glass);
    sw.position.set(0.5, 1.62, z);
    group.add(sw);
  });

  // Angled front windshield
  const ws = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.58, 1.46), pal.glass);
  ws.position.set(1.1, 1.62, 0);
  ws.rotation.z = 0.16;
  group.add(ws);

  // Classic chrome-framed front grille + twin round headlights
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 1.1), pal.chrome);
  grille.position.set(2.18, 0.96, 0);
  group.add(grille);
  const grilleIn = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.26, 0.98), pal.chassisDark);
  grilleIn.position.set(2.19, 0.96, 0);
  group.add(grilleIn);

  const hlMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#fef3c7',
    emissiveIntensity: 0.35,
    roughness: 0.15,
  });
  [-0.64, 0.64].forEach((z) => {
    const hl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12).rotateZ(Math.PI / 2),
      hlMat
    );
    hl.position.set(2.18, 0.96, z);
    group.add(hl);
  });

  // Front steel bullbar bumper
  const fBump = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 1.78), pal.chassisDark);
  fBump.position.set(2.24, 0.56, 0);
  fBump.castShadow = true;
  group.add(fBump);

  // Roof amber beacon bar
  const lb = buildLightbar(1.12, pal);
  lb.group.position.set(0.46, 2.09, 0);
  group.add(lb.group);

  // Rear dark utility wrecker deck with side toolboxes (clears rear tires cleanly)
  const bed = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 1.72), pal.gunmetal);
  bed.position.set(-1.18, 0.88, 0);
  bed.castShadow = true;
  bed.receiveShadow = true;
  group.add(bed);

  [-0.76, 0.76].forEach((z) => {
    const locker = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.5, 0.24), pal.amberPaint);
    locker.position.set(-1.18, 1.2, z);
    locker.castShadow = true;
    group.add(locker);
  });

  // Rear chevron bumper + foldable hydraulic wheel-lift stinger T-bar
  const rBump = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 1.74), pal.chevron);
  rBump.position.set(-2.26, 0.6, 0);
  group.add(rBump);

  const stinger = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.18), pal.chassisDark);
  stinger.position.set(-2.55, 0.34, 0);
  group.add(stinger);
  const tBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 1.25), pal.amberBright);
  tBar.position.set(-2.9, 0.26, 0);
  group.add(tBar);

  // Stabilizing rear hydraulic outrigger legs touching ground cleanly at y = 0
  [-1.08, 1.08].forEach((z) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.76, 0.14), pal.amberPaint);
    leg.position.set(-0.56, 0.4, z);
    group.add(leg);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.32), pal.chassisDark);
    pad.position.set(-0.56, 0.03, z);
    group.add(pad);
  });

  // --- Articulated Yellow Hydraulic Crane Boom mounted on turret behind cab ---
  const turret = new THREE.Group();
  turret.position.set(-0.62, 0.99, 0);
  // Aim boom gently angled toward the adjacent industrial generator
  turret.rotation.y = 0.55;
  group.add(turret);

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.68, 12), pal.chassisDark);
  pedestal.position.y = 0.34;
  pedestal.castShadow = true;
  turret.add(pedestal);

  const mast = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.05, 0.34), pal.amberPaint);
  mast.position.set(0, 1.1, 0);
  mast.castShadow = true;
  turret.add(mast);

  // Main angled boom arm
  const boom1 = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.28, 0.24), pal.amberPaint);
  boom1.position.set(1.15, 2.28, 0);
  boom1.rotation.z = 0.62;
  boom1.castShadow = true;
  turret.add(boom1);

  // Chrome hydraulic lift piston supporting boom1
  const ram = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.55, 10), pal.chrome);
  ram.position.set(0.62, 1.52, 0);
  ram.rotation.z = -0.58;
  turret.add(ram);

  // Telescoping jib extension + pulley + hanging steel cable & hook block
  const jib = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.2, 0.18), pal.amberBright);
  jib.position.set(3.05, 3.05, 0);
  jib.rotation.z = 0.08;
  jib.castShadow = true;
  turret.add(jib);

  const pulley = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12).rotateX(Math.PI / 2),
    pal.chassisDark
  );
  pulley.position.set(4.1, 3.12, 0);
  turret.add(pulley);

  const cableGroup = new THREE.Group();
  cableGroup.position.set(4.1, 3.12, 0);
  turret.add(cableGroup);

  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.75, 6), pal.chrome);
  rope.position.y = -0.88;
  cableGroup.add(rope);

  const hookBlock = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.16), pal.chevron);
  hookBlock.position.y = -1.78;
  cableGroup.add(hookBlock);

  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.028, 6, 12, Math.PI * 1.45), pal.hookRed);
  hook.position.y = -1.98;
  hook.rotation.z = Math.PI * 0.85;
  cableGroup.add(hook);

  // 4 chunky wheels strictly on y = wheelR
  const wCoords: [number, number][] = [
    [1.46, 0.78],
    [1.46, -0.78],
    [-1.42, 0.78],
    [-1.42, -0.78],
  ];
  for (const [wx, wz] of wCoords) {
    const w = buildWheel(wheelR, 0.28, pal, { lugs: true, rimMat: pal.nissanBlue });
    w.position.set(wx, wheelR, wz);
    group.add(w);
  }

  tagHotspot(group, 'crane');

  return { group, beaconMatA: lb.matA, beaconMatB: lb.matB, cableGroup, headlightMat: hlMat };
}

/** Compact detailed red Agricultural Tractor (حمل تجهیزات کشاورزی) */
export function buildAgriculturalTractor(pal: VehiclePalette): THREE.Group {
  const group = new THREE.Group();
  const frontR = 0.36;
  const rearR = 0.64;

  // Lower cast-iron engine block & axle body
  const engine = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.48, 0.68), pal.chassisDark);
  engine.position.set(0.12, 0.62, 0);
  engine.castShadow = true;
  group.add(engine);

  // Sculpted iconic red tractor hood
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.62, 0.78), pal.tractorRed);
  hood.position.set(0.54, 1.14, 0);
  hood.castShadow = true;
  hood.receiveShadow = true;
  group.add(hood);

  // Front grille & twin round lamps
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.56), pal.chassisDark);
  grille.position.set(1.31, 1.1, 0);
  group.add(grille);
  [-0.44, 0.44].forEach((z) => {
    const lamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.075, 0.08, 10).rotateZ(Math.PI / 2),
      pal.plateWhite
    );
    lamp.position.set(1.24, 1.14, z);
    group.add(lamp);
  });

  // Tall vertical black exhaust stack
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.96, 8), pal.chassisDark);
  stack.position.set(0.76, 1.84, 0.32);
  stack.castShadow = true;
  group.add(stack);

  // Front ballast weights
  const weight = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.58), pal.gunmetal);
  weight.position.set(1.36, 0.68, 0);
  group.add(weight);

  // Curved rear fenders over oversized knobby wheels
  [-0.76, 0.76].forEach((z) => {
    const fTop = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 0.44), pal.tractorRed);
    fTop.position.set(-0.78, 1.38, z);
    fTop.castShadow = true;
    group.add(fTop);
    const fFront = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.44), pal.tractorRed);
    fFront.position.set(-0.34, 1.19, z);
    fFront.rotation.z = -0.25;
    group.add(fFront);
  });

  // Operator seat & steering wheel
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.14, 0.46), pal.chassisDark);
  seat.position.set(-0.76, 1.22, 0);
  group.add(seat);
  const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.46), pal.chassisDark);
  seatBack.position.set(-0.94, 1.44, 0);
  seatBack.rotation.z = -0.15;
  group.add(seatBack);

  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.58, 8), pal.chassisDark);
  col.position.set(-0.28, 1.36, 0);
  col.rotation.z = 0.52;
  group.add(col);
  const sw = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 14), pal.chassisDark);
  sw.position.set(-0.42, 1.62, 0);
  sw.rotation.order = 'ZYX';
  sw.rotation.set(Math.PI / 2, 0, 0.52);
  group.add(sw);

  // Sturdy ROPS roll bar arch
  [-0.48, 0.48].forEach((z) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.18, 0.09), pal.chassisDark);
    post.position.set(-1.05, 1.9, z);
    post.castShadow = true;
    group.add(post);
  });
  const ropsTop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 1.06), pal.chassisDark);
  ropsTop.position.set(-1.05, 2.48, 0);
  ropsTop.castShadow = true;
  group.add(ropsTop);

  // Front & oversized rear wheels strictly grounded at y = 0
  const fl = buildWheel(frontR, 0.24, pal, { lugs: true });
  fl.position.set(0.96, frontR, 0.64);
  const fr = buildWheel(frontR, 0.24, pal, { lugs: true });
  fr.position.set(0.96, frontR, -0.64);

  const rl = buildWheel(rearR, 0.38, pal, { lugs: true });
  rl.position.set(-0.78, rearR, 0.76);
  const rr = buildWheel(rearR, 0.38, pal, { lugs: true });
  rr.position.set(-0.78, rearR, -0.76);

  group.add(fl, fr, rl, rr);
  tagHotspot(group, 'crane');
  return group;
}

/** Industrial factory diesel generator skid + banded shipping crate (تجهیزات کارخانه‌ای) */
export function buildIndustrialMachinery(pal: VehiclePalette): THREE.Group {
  const group = new THREE.Group();

  // Heavy steel I-beam base skid on timber blocks
  const skid = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.22, 1.24), pal.chassisDark);
  skid.position.y = 0.11;
  skid.castShadow = true;
  skid.receiveShadow = true;
  group.add(skid);

  // Soundproof teal industrial generator canopy
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.26, 1.18, 1.12), pal.genTeal);
  canopy.position.y = 0.81;
  canopy.castShadow = true;
  canopy.receiveShadow = true;
  group.add(canopy);

  // Yellow safety stripe & recessed louver access panels
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.1, 1.14), pal.amberPaint);
  stripe.position.y = 1.32;
  group.add(stripe);

  [-0.57, 0.57].forEach((z) => {
    [-0.56, 0.16, 0.72].forEach((x) => {
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.03), pal.gunmetal);
      door.position.set(x, 0.76, z);
      group.add(door);
    });
  });

  // Glowing green status indicator LED on control panel
  const led = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.08, 0.04),
    new THREE.MeshBasicMaterial({ color: '#4ade80' })
  );
  led.position.set(0.72, 0.96, 0.59);
  group.add(led);

  // Top exhaust muffler & lifting eye-hook bracket
  const muf = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.55, 10).rotateZ(Math.PI / 2), pal.gunmetal);
  muf.position.set(-0.55, 1.5, 0);
  group.add(muf);
  const eye = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 6, 12), pal.amberBright);
  eye.position.set(0.08, 1.5, 0);
  group.add(eye);

  // Companion banded wooden factory shipping crate beside generator
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.92, 1.05), pal.wood);
  crate.position.set(0.35, 0.46, -1.62);
  crate.rotation.y = 0.14;
  crate.castShadow = true;
  crate.receiveShadow = true;
  group.add(crate);

  [-0.36, 0.36].forEach((ox) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.95, 1.08), pal.chassisDark);
    band.position.set(0.35 + ox, 0.46, -1.62);
    band.rotation.y = 0.14;
    group.add(band);
  });

  tagHotspot(group, 'crane');
  return group;
}

/** Compact white-and-amber Mobile Roadside & Battery Service Van (امداد سیار و باطری) */
export function buildMobileServiceVan(pal: VehiclePalette) {
  const group = new THREE.Group();
  const wheelR = 0.32;

  const shape = new THREE.Shape();
  shape.moveTo(-1.82, 0.3);
  shape.lineTo(-1.58, 0.3);
  shape.absarc(-1.18, 0.32, 0.4, Math.PI, 0, true);
  shape.lineTo(0.78, 0.3);
  shape.absarc(1.18, 0.32, 0.4, Math.PI, 0, true);
  shape.lineTo(1.78, 0.3);
  shape.quadraticCurveTo(1.92, 0.38, 1.88, 0.86);
  shape.lineTo(1.56, 0.96);
  shape.lineTo(1.06, 1.72);
  shape.quadraticCurveTo(0.92, 1.82, 0.65, 1.82);
  shape.lineTo(-1.68, 1.82);
  shape.quadraticCurveTo(-1.84, 1.78, -1.84, 1.56);
  shape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.52,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  bodyGeo.translate(0, 0, -0.76);
  const body = new THREE.Mesh(bodyGeo, pal.whitePaint);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Amber & navy rescue stripes along sides
  [-0.84, 0.84].forEach((z) => {
    const amber = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.22, 0.02), pal.amberPaint);
    amber.position.set(-0.08, 0.88, z);
    group.add(amber);
    const navy = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.09, 0.022), pal.navyStripe);
    navy.position.set(-0.08, 0.72, z);
    group.add(navy);

    // Front side cab window
    const cw = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.56, 0.03), pal.glass);
    cw.position.set(0.68, 1.38, z);
    group.add(cw);
  });

  // Windshield
  const ws = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.74, 1.38), pal.glass);
  ws.position.set(1.32, 1.38, 0);
  ws.rotation.z = 0.58;
  group.add(ws);

  // Grille & headlights
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.82), pal.chassisDark);
  grille.position.set(1.9, 0.66, 0);
  group.add(grille);

  const hlMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#fef3c7',
    emissiveIntensity: 0.4,
    roughness: 0.15,
  });
  [-0.58, 0.58].forEach((z) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.26), hlMat);
    hl.position.set(1.88, 0.68, z);
    group.add(hl);
  });

  // Roof utility rack with spare tire + compact amber beacon bar
  const rack = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.07, 1.24), pal.chassisDark);
  rack.position.set(-0.56, 1.92, 0);
  group.add(rack);
  const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 14), pal.rubber);
  spare.position.set(-0.92, 2.04, 0);
  group.add(spare);

  const lb = buildLightbar(0.96, pal);
  lb.group.position.set(0.68, 1.9, 0);
  group.add(lb.group);

  // 4 wheels seated strictly at y = wheelR
  [
    [1.18, 0.77],
    [1.18, -0.77],
    [-1.18, 0.77],
    [-1.18, -0.77],
  ].forEach(([wx, wz]) => {
    const w = buildWheel(wheelR, 0.22, pal);
    w.position.set(wx, wheelR, wz);
    group.add(w);
  });

  tagHotspot(group, 'battery');
  return { group, beaconMatA: lb.matA, beaconMatB: lb.matB, headlightMat: hlMat };
}
