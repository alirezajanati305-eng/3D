import * as THREE from 'three';

/** Smoothstep helper */
function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Deterministic cheap 2D value noise for natural Alborz mountain silhouettes */
function hash2(ix: number, iz: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function noise2(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm(x: number, z: number, octaves = 4): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    val += amp * noise2(x * freq, z * freq);
    freq *= 2.04;
    amp *= 0.48;
  }
  return val;
}

/**
 * Shared deterministic ground height function so every tree, boulder, lamppost,
 * and structure sits squarely on the terrain with zero floating.
 *
 * Highway corridor runs strictly flat along Z ∈ [-5.2, +5.2] at y = -0.05
 * (road deck mesh sits at y = 0.0).
 * Rescue outpost bays occupy Z ∈ [-15.8, -5.2] across X ∈ [-20.5, 22.5] flat at y = -0.04.
 */
export function getTerrainHeight(x: number, z: number): number {
  // Mask for flat highway & paved outpost terrace
  const inRoad = 1 - smoothstep(5.4, 11.5, Math.abs(z));
  const inBays =
    (1 - smoothstep(18.5, 27.5, Math.abs(x - 0.5))) *
    smoothstep(-21.5, -15.5, z) *
    (1 - smoothstep(-3.0, 2.5, z));

  const flatMask = Math.min(1, Math.max(inRoad, inBays));

  // Subtle rolling alpine valley floor
  const baseRoll = (fbm(x * 0.028 + 3.1, z * 0.028 - 1.7, 3) - 0.45) * 3.8;

  // Dramatic Alborz foothills behind the highway (north, z < -18)
  const northFactor = smoothstep(-17.5, -62, z);
  const northRidge =
    northFactor *
    (7.5 +
      fbm(x * 0.036 + 7.2, z * 0.036 + 2.4, 4) * 19.0 +
      Math.abs(Math.sin(x * 0.045 + z * 0.02)) * 4.5);

  // Rocky cliff buttresses wrapping dramatically behind & over the two highway tunnel portals (|x| > 35.4)
  const sideDist = Math.abs(x) - 35.4;
  const sideCliff =
    smoothstep(0, 16, sideDist) *
    (13.5 + fbm(x * 0.075, z * 0.075 + 4.3, 4) * 14.5) *
    (1 - smoothstep(20, 56, Math.abs(z + 2)) * 0.35);

  // Far outer horizon hills enclosing the valley gently (keep foreground camera clear!)
  const southFactor = smoothstep(34, 95, z);
  const southHills = southFactor * (3.2 + fbm(x * 0.03, z * 0.03, 3) * 8.0);

  // Keep road flat through tunnel mouths; exempt flat mask only behind the portal wall (|x| > 35.6)
  const tunnelPortalFactor = smoothstep(35.6, 44.0, Math.abs(x));
  const effectiveFlat = flatMask * (1 - tunnelPortalFactor * 0.92);

  // Keep slight foreground drop right south of highway for clean road shoulder visibility
  const raw = baseRoll + northRidge + southHills;
  const h = -0.06 * effectiveFlat + raw * (1 - effectiveFlat) + sideCliff;

  return h;
}

export interface SkyController {
  mesh: THREE.Mesh;
  uniforms: {
    uNight: { value: number };
    uTime: { value: number };
    uSunDir: { value: THREE.Vector3 };
  };
}

/** Smooth custom-shader Alborz sky dome transitioning between crisp golden hour & starry alpine night */
export function buildSkyDome(): SkyController {
  const uniforms = {
    uNight: { value: 0 },
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.62, 0.32, -0.71).normalize() },
  };

  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uNight;
      uniform float uTime;
      uniform vec3 uSunDir;
      varying vec3 vWorldDir;

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y, 0.0, 1.0);

        // Golden-hour crisp Alborz mountain daylight palette
        vec3 dayZenith = vec3(0.14, 0.38, 0.68);
        vec3 dayMid    = vec3(0.42, 0.68, 0.89);
        vec3 dayHoriz  = vec3(0.95, 0.80, 0.65);

        vec3 dayCol = mix(dayHoriz, dayMid, smoothstep(0.0, 0.24, h));
        dayCol = mix(dayCol, dayZenith, smoothstep(0.22, 0.78, h));

        // Warm golden solar scattering glow
        float sunAmt = max(dot(d, uSunDir), 0.0);
        dayCol += vec3(1.0, 0.72, 0.42) * pow(sunAmt, 7.0) * 0.45;
        dayCol += vec3(1.0, 0.94, 0.80) * smoothstep(0.9965, 0.9994, sunAmt) * 1.15;

        // Crisp 24/7 alpine night palette (indigo-navy, never crushed black)
        vec3 nightZenith = vec3(0.025, 0.055, 0.13);
        vec3 nightMid    = vec3(0.06, 0.115, 0.23);
        vec3 nightHoriz  = vec3(0.14, 0.20, 0.31);
        vec3 nightCol = mix(nightHoriz, nightMid, smoothstep(0.0, 0.28, h));
        nightCol = mix(nightCol, nightZenith, smoothstep(0.25, 0.82, h));

        // Subtle moon glow
        vec3 moonDir = normalize(vec3(-0.48, 0.56, -0.67));
        float moonAmt = max(dot(d, moonDir), 0.0);
        nightCol += vec3(0.55, 0.72, 0.98) * pow(moonAmt, 14.0) * 0.25;
        nightCol += vec3(0.92, 0.96, 1.0) * smoothstep(0.9985, 0.9996, moonAmt) * 0.9;

        // Subtle twinkling stars visible at night above horizon
        if (uNight > 0.02 && h > 0.06) {
          vec3 grid = floor(d * 210.0);
          float s = hash31(grid);
          if (s > 0.9965) {
            float twinkle = 0.6 + 0.4 * sin(uTime * (2.0 + fract(s * 91.7) * 4.0) + s * 60.0);
            float starAlpha = smoothstep(0.06, 0.28, h) * uNight * twinkle * 0.9;
            nightCol += vec3(0.88, 0.93, 1.0) * starAlpha;
          }
        }

        vec3 col = mix(dayCol, nightCol, uNight);

        // Ground-below horizon blend
        if (d.y < 0.0) {
          vec3 belowDay = vec3(0.62, 0.52, 0.43);
          vec3 belowNight = vec3(0.06, 0.09, 0.15);
          col = mix(col, mix(belowDay, belowNight, uNight), smoothstep(0.0, -0.18, d.y));
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(220, 32, 24), mat);
  return { mesh, uniforms };
}

/**
 * Builds the continuous Alborz valley terrain AND the iconic snow-capped
 * Mount Damavand stratocone towering cleanly in the northern background.
 */
export function buildTerrainAndDamavand(bumpMap: THREE.Texture) {
  const group = new THREE.Group();

  // 1) Continuous Alborz Valley Terrain
  const size = 240;
  const segs = 132;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();

  const cGravel = new THREE.Color('#9c8b76');
  const cOchre = new THREE.Color('#b6926c');
  const cSage = new THREE.Color('#7f8360');
  const cRock = new THREE.Color('#6f6965');
  const cDarkRock = new THREE.Color('#4f4d4e');
  const cSnowDust = new THREE.Color('#dfe6ef');

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getTerrainHeight(x, z);
    pos.setY(i, y);

    const n = fbm(x * 0.08 + 11.4, z * 0.08 - 6.2, 3);
    const roadDist = Math.abs(z);

    c.copy(cOchre);
    if (roadDist < 9.5) {
      c.lerp(cGravel, 1 - smoothstep(5.0, 9.5, roadDist));
    } else if (n > 0.56 && y < 6.5) {
      c.lerp(cSage, smoothstep(0.56, 0.78, n) * 0.65);
    }

    // Rockier & cooler with elevation
    if (y > 4.5) {
      c.lerp(cRock, smoothstep(4.5, 14.0, y));
    }
    if (y > 13.0) {
      c.lerp(cDarkRock, smoothstep(13.0, 22.0, y) * 0.65);
    }
    // Delicate spring/alpine snow dusting on highest outer ridges
    if (y > 20.5 + (n - 0.5) * 4.5) {
      c.lerp(cSnowDust, smoothstep(20.5, 26.5, y + (n - 0.5) * 3.5) * 0.78);
    }

    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.02,
    bumpMap,
    bumpScale: 0.14,
  });

  const terrain = new THREE.Mesh(geo, terrainMat);
  terrain.receiveShadow = true;
  terrain.castShadow = false;
  group.add(terrain);

  // 2) Iconic Mount Damavand Stratocone (قله دماوند — unmistakable snow-capped peak!)
  const peakRadius = 68;
  const peakHeight = 46;
  const peakGeo = new THREE.ConeGeometry(peakRadius, peakHeight, 72, 28, true);
  peakGeo.translate(0, peakHeight / 2, 0);

  const pPos = peakGeo.attributes.position as THREE.BufferAttribute;
  const pCols = new Float32Array(pPos.count * 3);

  const cBase = new THREE.Color('#8e7b6b');
  const cBasalt = new THREE.Color('#5a5f6c');
  const cRidge = new THREE.Color('#464d5c');
  const cSnow = new THREE.Color('#f4f7fb');

  for (let i = 0; i < pPos.count; i++) {
    let x = pPos.getX(i);
    let y = pPos.getY(i);
    let z = pPos.getZ(i);

    const hNorm = Math.max(0, Math.min(1, y / peakHeight));
    const angle = Math.atan2(z, x);

    // Classic gentle volcanic concave-flank profile of Damavand
    const profileScale = Math.pow(1 - hNorm, 1.18) / Math.max(0.001, 1 - hNorm);
    const flare = hNorm < 0.98 ? profileScale : 1;

    // Slight authentic eastern/western shoulder asymmetry
    const asym = 1 + 0.12 * Math.cos(angle - 0.35) + 0.06 * Math.sin(angle * 2 + 1.1);

    // Radiating erosion gullies carved down Damavand's flanks
    const gully =
      Math.sin(angle * 13 + hNorm * 2.2) * 0.55 +
      Math.cos(angle * 21 - hNorm * 3.1) * 0.35 +
      (fbm(Math.cos(angle) * 2.8 + hNorm * 4.5, Math.sin(angle) * 2.8 - hNorm * 3.2, 3) - 0.5) * 1.4;

    const gullyStrength = Math.sin(hNorm * Math.PI) * 0.085;
    const radialMult = flare * asym * (1 + gully * gullyStrength);

    if (hNorm < 0.995) {
      x *= radialMult;
      z *= radialMult;
    } else {
      // Subtle volcanic crater-dome flattening right at the 5610m summit
      y -= 0.45;
    }

    // Subtle organic height warp on flanks
    y += gully * Math.sin(hNorm * Math.PI) * 0.9;

    pPos.setXYZ(i, x, y, z);

    // Vertex color: warm hazy foothills -> cool volcanic basalt -> snow fingers filling gullies!
    c.copy(cBase);
    c.lerp(cBasalt, smoothstep(0.1, 0.48, hNorm));
    c.lerp(cRidge, smoothstep(0.45, 0.72, hNorm) * 0.55);

    // Snow descends lower inside concave gullies (gully < 0) just like real Damavand
    const snowLine = 0.44 + gully * 0.14 + Math.cos(angle * 7) * 0.04;
    const snowMix = smoothstep(snowLine - 0.06, snowLine + 0.09, hNorm);
    c.lerp(cSnow, snowMix);

    pCols[i * 3] = c.r;
    pCols[i * 3 + 1] = c.g;
    pCols[i * 3 + 2] = c.b;
  }

  peakGeo.setAttribute('color', new THREE.BufferAttribute(pCols, 3));
  peakGeo.computeVertexNormals();

  const peakMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.0,
    flatShading: true,
  });

  const damavand = new THREE.Mesh(peakGeo, peakMat);
  damavand.position.set(11, -1.5, -102);
  damavand.rotation.y = 0.28;
  group.add(damavand);

  return group;
}

export interface FoliageController {
  group: THREE.Group;
  update: (elapsed: number) => void;
}

/** Authentic Damavand tall slender poplar trees (تبریزی), alpine pines, and faceted mountain boulders */
export function buildDamavandFoliage(): FoliageController {
  const group = new THREE.Group();
  const swayNodes: { obj: THREE.Object3D; phase: number; amp: number }[] = [];

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#7a7268', roughness: 0.94 });
  const pineTrunkMat = new THREE.MeshStandardMaterial({ color: '#5c4636', roughness: 0.95 });

  const poplarLeafMats = [
    new THREE.MeshStandardMaterial({ color: '#536b3b', roughness: 0.88, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#647c42', roughness: 0.88, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#7b8744', roughness: 0.88, flatShading: true }), // warm golden-olive Damavand hint
  ];
  const pineLeafMats = [
    new THREE.MeshStandardMaterial({ color: '#2d4c36', roughness: 0.9, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#385c40', roughness: 0.9, flatShading: true }),
  ];

  // Shared geometries
  const trunkGeo = new THREE.CylinderGeometry(0.11, 0.2, 2.2, 6);
  trunkGeo.translate(0, 1.1, 0);
  const popGeo1 = new THREE.ConeGeometry(0.95, 3.8, 7);
  popGeo1.translate(0, 3.6, 0);
  const popGeo2 = new THREE.ConeGeometry(0.82, 3.4, 7);
  popGeo2.translate(0, 5.4, 0);
  const popGeo3 = new THREE.ConeGeometry(0.55, 2.6, 7);
  popGeo3.translate(0, 6.9, 0);

  const pineGeo1 = new THREE.ConeGeometry(1.45, 2.3, 7);
  pineGeo1.translate(0, 2.4, 0);
  const pineGeo2 = new THREE.ConeGeometry(1.12, 2.0, 7);
  pineGeo2.translate(0, 3.7, 0);
  const pineGeo3 = new THREE.ConeGeometry(0.75, 1.7, 7);
  pineGeo3.translate(0, 4.9, 0);

  const addPoplar = (x: number, z: number, scale: number, matIdx: number, phase: number) => {
    const y = getTerrainHeight(x, z);
    const tree = new THREE.Group();
    tree.position.set(x, y - 0.1, z);
    tree.scale.setScalar(scale);

    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.castShadow = true;
    tree.add(trunk);

    const crown = new THREE.Group();
    const m = poplarLeafMats[matIdx % poplarLeafMats.length];
    [popGeo1, popGeo2, popGeo3].forEach((g, i) => {
      const part = new THREE.Mesh(g, m);
      part.rotation.y = i * 0.9 + phase;
      part.castShadow = true;
      part.receiveShadow = true;
      crown.add(part);
    });
    tree.add(crown);
    group.add(tree);
    swayNodes.push({ obj: crown, phase, amp: 0.018 + (matIdx % 2) * 0.008 });
  };

  const addPine = (x: number, z: number, scale: number, matIdx: number, phase: number) => {
    const y = getTerrainHeight(x, z);
    const tree = new THREE.Group();
    tree.position.set(x, y - 0.1, z);
    tree.scale.setScalar(scale);

    const trunk = new THREE.Mesh(trunkGeo, pineTrunkMat);
    trunk.castShadow = true;
    tree.add(trunk);

    const crown = new THREE.Group();
    const m = pineLeafMats[matIdx % pineLeafMats.length];
    [pineGeo1, pineGeo2, pineGeo3].forEach((g, i) => {
      const part = new THREE.Mesh(g, m);
      part.rotation.y = i * 0.7 + phase;
      part.castShadow = true;
      part.receiveShadow = true;
      crown.add(part);
    });
    tree.add(crown);
    group.add(tree);
    swayNodes.push({ obj: crown, phase, amp: 0.01 });
  };

  // Curated placements keeping the hero sightlines to Billboard, Vehicles & Mount Damavand wide open!
  const poplars: [number, number, number][] = [
    // Left flank orchard grove behind kiosk/billboard
    [-24.5, -13.5, 1.12],
    [-26.8, -15.8, 0.96],
    [-22.5, -18.2, 1.24],
    [-25.5, -20.5, 1.05],
    [-29.2, -12.0, 0.92],
    [-19.5, -19.5, 0.88],
    [-15.8, -20.8, 0.94],
    // Subtle break between billboard & crane bay (far back so sightline to Damavand stays clear)
    [-2.8, -20.5, 0.82],
    [-0.5, -22.2, 0.96],
    [1.6, -21.0, 0.78],
    // Right flank orchard grove framing the heavy machinery bay
    [23.5, -12.2, 1.15],
    [26.2, -14.8, 1.02],
    [24.8, -17.6, 1.25],
    [28.5, -11.5, 0.88],
    [27.8, -18.8, 1.08],
    [20.2, -19.2, 0.92],
    // Sparse roadside trees on far south edge (outside camera hero cone)
    [-24.0, 9.8, 0.86],
    [-27.5, 11.4, 1.02],
    [25.5, 10.2, 0.92],
    [29.0, 12.0, 1.05],
  ];
  poplars.forEach(([x, z, s], i) => addPoplar(x, z, s, i, i * 1.17));

  const pines: [number, number, number][] = [
    [-30.5, -17.5, 1.15],
    [-28.0, -23.0, 1.28],
    [-12.5, -23.5, 0.95],
    [18.2, -23.0, 1.05],
    [30.8, -16.5, 1.2],
    [31.5, -21.5, 1.3],
    [-31.2, 10.5, 1.05],
    [32.0, 9.8, 1.12],
    [-18.8, 13.5, 0.72],
  ];
  pines.forEach(([x, z, s], i) => addPine(x, z, s, i, i * 0.83));

  // Faceted Alborz boulders seated cleanly into slopes
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rockMat = new THREE.MeshStandardMaterial({
    color: '#7d7369',
    roughness: 0.95,
    flatShading: true,
  });
  const rocks: [number, number, number, number, number][] = [
    [-22.2, -7.8, 1.1, 0.7, 0.9],
    [-27.5, -8.5, 1.7, 1.1, 1.4],
    [23.8, -7.6, 1.2, 0.75, 1.0],
    [28.5, -8.2, 1.9, 1.2, 1.5],
    [-15.2, 8.8, 0.85, 0.55, 0.75],
    [-13.8, 9.4, 0.52, 0.36, 0.48],
    [16.5, 8.6, 0.95, 0.58, 0.82],
    [18.2, 9.3, 0.58, 0.38, 0.5],
    [3.5, 10.2, 0.65, 0.4, 0.55],
    [-5.8, -18.5, 1.35, 0.82, 1.1],
    [9.2, -19.0, 1.45, 0.88, 1.15],
    [-33.5, -9.8, 2.6, 1.8, 2.2],
    [34.2, -9.4, 2.8, 1.9, 2.3],
  ];
  rocks.forEach(([x, z, sx, sy, sz], i) => {
    const r = new THREE.Mesh(rockGeo, rockMat);
    r.position.set(x, getTerrainHeight(x, z) - sy * 0.25, z);
    r.scale.set(sx, sy, sz);
    r.rotation.set(i * 0.4, i * 1.1, i * 0.25);
    r.castShadow = true;
    r.receiveShadow = true;
    group.add(r);
  });

  // Low dry sage scrub tufts along rocky shoulders
  const scrubGeo = new THREE.DodecahedronGeometry(0.45, 0);
  const scrubMat = new THREE.MeshStandardMaterial({
    color: '#6d7850',
    roughness: 0.94,
    flatShading: true,
  });
  const scrubs: [number, number, number][] = [
    [-21.2, -9.5, 1.1],
    [-23.4, -10.8, 0.85],
    [22.4, -9.8, 1.0],
    [24.6, -10.6, 0.8],
    [-14.6, 8.4, 0.9],
    [17.4, 8.2, 0.85],
    [2.8, 9.6, 0.7],
    [-9.5, 9.4, 0.75],
    [9.8, 9.8, 0.8],
    [-20.8, 8.2, 1.0],
    [21.6, 8.4, 0.95],
  ];
  scrubs.forEach(([x, z, s], i) => {
    const b = new THREE.Mesh(scrubGeo, scrubMat);
    b.position.set(x, getTerrainHeight(x, z) + 0.14 * s, z);
    b.scale.set(s * 1.25, s * 0.65, s * 1.1);
    b.rotation.y = i * 0.9;
    group.add(b);
  });

  return {
    group,
    update: (elapsed: number) => {
      for (let i = 0; i < swayNodes.length; i++) {
        const n = swayNodes[i];
        n.obj.rotation.z = Math.sin(elapsed * 1.35 + n.phase) * n.amp;
      }
    },
  };
}

export interface CloudsController {
  group: THREE.Group;
  update: (dt: number, nightFactor: number) => void;
}

/** Soft drifting multi-puff alpine clouds gliding past Mount Damavand */
export function buildDriftingClouds(): CloudsController {
  const group = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({
    color: '#fff6ec',
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });

  const puffGeo = new THREE.IcosahedronGeometry(1, 1);
  const clouds: { mesh: THREE.Group; speed: number }[] = [];

  const specs: [number, number, number, number, number][] = [
    [-58, 34, -84, 5.2, 0.55],
    [-12, 41, -92, 4.4, 0.42],
    [46, 36, -86, 5.8, 0.48],
    [82, 31, -78, 4.1, 0.62],
    [-86, 29, -72, 4.8, 0.5],
    [18, 45, -112, 6.0, 0.35],
  ];

  specs.forEach(([x, y, z, scale, speed]) => {
    const cg = new THREE.Group();
    cg.position.set(x, y, z);
    const puffs: [number, number, number, number, number, number][] = [
      [-1.3, 0, 0, 1.3, 0.55, 0.85],
      [0, 0.32, 0.1, 1.65, 0.72, 1.0],
      [1.35, 0.05, -0.05, 1.35, 0.58, 0.88],
      [0.5, 0.45, -0.25, 1.1, 0.55, 0.8],
    ];
    puffs.forEach(([px, py, pz, sx, sy, sz]) => {
      const m = new THREE.Mesh(puffGeo, mat);
      m.position.set(px, py, pz);
      m.scale.set(sx, sy, sz);
      cg.add(m);
    });
    cg.scale.setScalar(scale);
    group.add(cg);
    clouds.push({ mesh: cg, speed });
  });

  const dayColor = new THREE.Color('#fff5ea');
  const nightColor = new THREE.Color('#273957');

  return {
    group,
    update: (dt: number, nightFactor: number) => {
      mat.color.copy(dayColor).lerp(nightColor, nightFactor);
      mat.opacity = 0.7 - nightFactor * 0.32;
      for (const c of clouds) {
        c.mesh.position.x += c.speed * dt;
        if (c.mesh.position.x > 118) c.mesh.position.x = -118;
      }
    },
  };
}
