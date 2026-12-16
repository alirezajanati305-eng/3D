import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { CameraPresetId } from '../data/businessData';
import {
  createAsphaltTextures,
  createBillboardAnimator,
  createBillboardBackTexture,
  createChevronTexture,
  createConcreteTexture,
  createDiamondPlateTexture,
  createHighwaySignTexture,
  createKioskSignTexture,
  createTerrainBumpTexture,
  type BillboardAnimator,
} from './textures';
import {
  buildDamavandFoliage,
  buildDriftingClouds,
  buildSkyDome,
  buildTerrainAndDamavand,
} from './environment';
import {
  buildAgriculturalTractor,
  buildFlatbedTowTruck,
  buildIndustrialMachinery,
  buildMobileServiceVan,
  buildNissanCraneTruck,
  buildSedan,
  createVehiclePalette,
  type HeroFlatbedController,
} from './vehicles';
import {
  buildHighwayBillboard,
  buildHighwayGantrySign,
  buildHighwayInfrastructure,
  buildRescueKiosk,
} from './structures';

export type HotspotId = Exclude<CameraPresetId, 'overview'>;

export interface DamavandSceneCallbacks {
  onSelectHotspot: (id: HotspotId) => void;
  onUserInteract: () => void;
  onReady?: () => void;
}

const TUNNEL_CLIP_X = 35.1;

function applyTunnelClipping(root: THREE.Object3D, planes: THREE.Plane[]) {
  const cloned = new Map<string, THREE.Material>();
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const cloneMat = (m: THREE.Material) => {
      let c = cloned.get(m.uuid);
      if (!c) {
        c = m.clone();
        c.clippingPlanes = planes;
        c.clipShadows = true;
        cloned.set(m.uuid, c);
      }
      return c;
    };
    if (Array.isArray(obj.material)) {
      obj.material = obj.material.map(cloneMat);
    } else if (obj.material) {
      obj.material = cloneMat(obj.material);
    }
  });
  return cloned;
}

export class DamavandScene {
  private container: HTMLElement;
  private callbacks: DamavandSceneCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;

  private billboardAnim: BillboardAnimator;
  private heroTruck: HeroFlatbedController;
  private heroTruckX = -1.6;
  private passingCar: ReturnType<typeof buildSedan>;
  private passingCarX = 21.5;

  private nissanCrane: ReturnType<typeof buildNissanCraneTruck>;
  private mobileVan: ReturnType<typeof buildMobileServiceVan>;
  private billboardStruct: ReturnType<typeof buildHighwayBillboard>;
  private kioskStruct: ReturnType<typeof buildRescueKiosk>;
  private gantrySign: ReturnType<typeof buildHighwayGantrySign>;
  private infra: ReturnType<typeof buildHighwayInfrastructure>;
  private sky: ReturnType<typeof buildSkyDome>;
  private foliage: ReturnType<typeof buildDamavandFoliage>;
  private clouds: ReturnType<typeof buildDriftingClouds>;
  private motes: THREE.Points;

  private sunLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private craneSpotLight: THREE.PointLight;
  private fog: THREE.FogExp2;

  private targetNight = 0;
  private currentNight = 0;
  private isPlaying = true;
  private elapsed = 0;
  private lastTime = 0;
  private rafId: number | null = null;
  private disposed = false;

  // Smooth camera transition & follow-truck state
  private transitionGoalPos: THREE.Vector3 | null = null;
  private transitionGoalTarget: THREE.Vector3 | null = null;
  private followTruck = false;
  private activePreset: CameraPresetId = 'overview';

  // Hotspot projection (direct DOM mutation — zero React re-renders per frame!)
  private hotspotElements = new Map<HotspotId, HTMLElement>();
  private hotspotWorldPos: Record<HotspotId, THREE.Vector3>;
  private projVec = new THREE.Vector3();

  // Pointer click vs drag tracking for raycasting
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private pointerDownX = 0;
  private pointerDownY = 0;
  private interactiveRoots: THREE.Object3D[] = [];
  private hasInteracted = false;

  // Reusable colors for smooth day <-> night interpolation
  private readonly daySunColor = new THREE.Color('#ffeed4');
  private readonly nightSunColor = new THREE.Color('#6b8ec9');
  private readonly dayHemiSky = new THREE.Color('#8ec5f0');
  private readonly nightHemiSky = new THREE.Color('#1d355e');
  private readonly dayHemiGround = new THREE.Color('#9e8264');
  private readonly nightHemiGround = new THREE.Color('#121826');
  private readonly dayFogColor = new THREE.Color('#d9c8b4');
  private readonly nightFogColor = new THREE.Color('#0c172b');

  private readonly tunnelClipPlanes = [
    new THREE.Plane(new THREE.Vector3(1, 0, 0), TUNNEL_CLIP_X),
    new THREE.Plane(new THREE.Vector3(-1, 0, 0), TUNNEL_CLIP_X),
  ];

  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, callbacks: DamavandSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const aspect = width / height;

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.localClippingEnabled = true;
    container.appendChild(this.renderer.domElement);

    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    // Scene & gentle alpine distance fog
    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2('#d9c8b4', 0.0046);
    this.scene.fog = this.fog;

    // Camera
    const isPortrait = aspect < 0.85;
    this.camera = new THREE.PerspectiveCamera(isPortrait ? 52 : 44, aspect, 0.25, 360);
    const initView = this.getPresetPose('overview', aspect);
    this.camera.position.copy(initView.pos);

    // OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(initView.target);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 6.2;
    this.controls.maxDistance = 54;
    this.controls.maxPolarAngle = Math.PI * 0.468;
    this.controls.minPolarAngle = 0.2;
    this.controls.rotateSpeed = 0.72;
    this.controls.zoomSpeed = 0.9;
    this.controls.update();

    this.controls.addEventListener('start', this.handleControlsStart);

    // --- Soft Dynamic Lighting Rig ---
    this.hemiLight = new THREE.HemisphereLight('#8ec5f0', '#9e8264', 0.88);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#ffeed4', 2.45);
    this.sunLight.position.set(28, 32, 18);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 6;
    this.sunLight.shadow.camera.far = 95;
    const d = 31;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d * 0.75;
    this.sunLight.shadow.camera.bottom = -d * 0.75;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.035;
    this.scene.add(this.sunLight);

    // Subtle cool back/rim light separating vehicle silhouettes cleanly against the valley
    this.rimLight = new THREE.DirectionalLight('#9bc4f2', 0.65);
    this.rimLight.position.set(-22, 18, -26);
    this.scene.add(this.rimLight);

    // Local warm spotlight illuminating the heavy machinery & crane bay at night
    this.craneSpotLight = new THREE.PointLight('#fde68a', 0, 20, 1.5);
    this.craneSpotLight.position.set(14.5, 6.2, -9.2);
    this.scene.add(this.craneSpotLight);

    // --- Procedural Textures ---
    const asphalt = createAsphaltTextures(maxAniso);
    const diamondPlate = createDiamondPlateTexture(maxAniso);
    const chevron = createChevronTexture(4);
    const concrete = createConcreteTexture(5, 2, maxAniso);
    const terrainBump = createTerrainBumpTexture();
    const highwaySignTex = createHighwaySignTexture(maxAniso);
    const kioskSignTex = createKioskSignTexture(maxAniso);
    const billboardBackTex = createBillboardBackTexture(maxAniso);
    this.billboardAnim = createBillboardAnimator(maxAniso);

    // Redraw crisp Persian Vazirmatn textures once Google Fonts finishes loading
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (this.disposed) return;
        highwaySignTex.redraw();
        kioskSignTex.redraw();
        billboardBackTex.redraw();
        this.billboardAnim.update(this.elapsed, this.currentNight, true);
      });
    }

    // --- Environment ---
    this.sky = buildSkyDome();
    this.scene.add(this.sky.mesh);

    const terrainGroup = buildTerrainAndDamavand(terrainBump);
    this.scene.add(terrainGroup);

    this.foliage = buildDamavandFoliage();
    this.scene.add(this.foliage.group);

    this.clouds = buildDriftingClouds();
    this.scene.add(this.clouds.group);

    this.motes = this.buildAmbientMotes();
    this.scene.add(this.motes);

    // --- Highway & Turnout Infrastructure ---
    this.infra = buildHighwayInfrastructure(asphalt, concrete, chevron);
    this.scene.add(this.infra.group);

    // --- Monumental 3D Animated LED Billboard ---
    this.billboardStruct = buildHighwayBillboard(
      this.billboardAnim.texture,
      billboardBackTex.texture,
      concrete
    );
    this.billboardStruct.group.position.set(-7.6, 0, -11.2);
    this.billboardStruct.group.rotation.y = 0.16;
    this.scene.add(this.billboardStruct.group);

    // --- Rescue Kiosk & Battery Bay (West Turnout) ---
    this.kioskStruct = buildRescueKiosk(kioskSignTex.texture, concrete);
    this.kioskStruct.group.position.set(-16.2, 0, -11.6);
    this.kioskStruct.group.rotation.y = 0.12;
    this.scene.add(this.kioskStruct.group);

    // --- Iranian Green Overhead Highway Gantry Sign ---
    this.gantrySign = buildHighwayGantrySign(highwaySignTex.texture, concrete);
    this.gantrySign.group.position.set(0.2, 0, -5.8);
    this.scene.add(this.gantrySign.group);

    // --- Vehicles & Heavy Machinery ---
    const pal = createVehiclePalette(chevron);

    // 1) Hero Moving Yellow Hydraulic Flatbed Tow Truck carrying gleaming sedan
    this.heroTruck = buildFlatbedTowTruck(pal, diamondPlate);
    this.heroTruck.group.position.set(this.heroTruckX, 0, 2.45);
    const heroMatMap = applyTunnelClipping(this.heroTruck.group, this.tunnelClipPlanes);
    const remap = <T extends THREE.Material>(map: Map<string, THREE.Material>, m: T): T =>
      (map.get(m.uuid) as T | undefined) ?? m;
    this.heroTruck.beaconMatA = remap(heroMatMap, this.heroTruck.beaconMatA);
    this.heroTruck.beaconMatB = remap(heroMatMap, this.heroTruck.beaconMatB);
    this.heroTruck.headlightMat = remap(heroMatMap, this.heroTruck.headlightMat);
    this.heroTruck.taillightMat = remap(heroMatMap, this.heroTruck.taillightMat);
    this.heroTruck.sedanHazardMat = remap(heroMatMap, this.heroTruck.sedanHazardMat);
    this.scene.add(this.heroTruck.group);

    // 2) Opposite-lane passing civilian sedan (gentle alive traffic)
    this.passingCar = buildSedan('#3d4b5c', pal);
    this.passingCar.group.position.set(this.passingCarX, 0, -2.45);
    this.passingCar.group.rotation.y = Math.PI;
    const carMatMap = applyTunnelClipping(this.passingCar.group, this.tunnelClipPlanes);
    this.passingCar.headlightMat = remap(carMatMap, this.passingCar.headlightMat);
    this.passingCar.taillightMat = remap(carMatMap, this.passingCar.taillightMat);
    this.scene.add(this.passingCar.group);

    // 3) Iconic Blue-and-Amber Nissan Crane Tow Truck (East Heavy Cargo Bay)
    this.nissanCrane = buildNissanCraneTruck(pal);
    this.nissanCrane.group.position.set(11.4, 0, -10.2);
    this.nissanCrane.group.rotation.y = 0.28;
    this.scene.add(this.nissanCrane.group);

    // 4) Industrial Factory Diesel Generator Skid & Crate centered directly beneath crane hook
    const machinery = buildIndustrialMachinery(pal);
    machinery.position.set(13.6, 0, -13.0);
    machinery.rotation.y = -0.22;
    this.scene.add(machinery);

    // 5) Compact Red Agricultural Tractor staged heroically in East Bay
    const tractor = buildAgriculturalTractor(pal);
    tractor.position.set(17.5, 0, -8.5);
    tractor.rotation.y = -2.32;
    this.scene.add(tractor);

    // 6) Mobile Roadside & Battery Service Van beside Kiosk
    this.mobileVan = buildMobileServiceVan(pal);
    this.mobileVan.group.position.set(-15.0, 0, -7.8);
    this.mobileVan.group.rotation.y = -0.35;
    this.scene.add(this.mobileVan.group);

    // Clickable interactive roots for raycasting
    this.interactiveRoots = [
      this.heroTruck.group,
      this.billboardStruct.group,
      this.nissanCrane.group,
      machinery,
      tractor,
      this.kioskStruct.group,
      this.mobileVan.group,
      this.gantrySign.group,
    ];

    // 3D anchor positions for floating interactive hotspot pins
    this.hotspotWorldPos = {
      truck: new THREE.Vector3(this.heroTruckX, 3.35, 2.45),
      billboard: new THREE.Vector3(-7.6, 10.65, -10.8),
      crane: new THREE.Vector3(14.2, 4.15, -9.8),
      battery: new THREE.Vector3(-15.8, 4.35, -10.2),
      coverage: new THREE.Vector3(2.95, 6.85, -5.6),
    };

    // Listeners
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointerup', this.handlePointerUp);
    document.addEventListener('visibilitychange', this.handleVisibility);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    // Render first frame synchronously & start smooth 60fps loop
    this.applyLighting(0);
    this.updateHotspotPins();
    this.renderer.render(this.scene, this.camera);
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.animate);
    this.callbacks.onReady?.();
  }



  /** Delicate warm golden floating alpine dust/sunlight motes */
  private buildAmbientMotes(): THREE.Points {
    const count = 90;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 48;
      positions[i * 3 + 1] = 1.2 + Math.random() * 14;
      positions[i * 3 + 2] = -18 + Math.random() * 34;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: '#fef3c7',
      size: 0.14,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    return new THREE.Points(geo, mat);
  }

  private getPresetPose(preset: CameraPresetId, aspect: number) {
    const portrait = aspect < 0.85;
    const compact = aspect < 1.15;
    switch (preset) {
      case 'overview':
        if (portrait) {
          return {
            pos: new THREE.Vector3(1.5, 11.8, 38.5),
            target: new THREE.Vector3(-0.8, 3.8, -5.0),
          };
        }
        return {
          pos: new THREE.Vector3(compact ? 2.4 : 2.2, compact ? 10.2 : 9.4, compact ? 31.0 : 27.2),
          target: new THREE.Vector3(-0.4, 3.6, -4.8),
        };
      case 'billboard':
        return {
          pos: new THREE.Vector3(portrait ? -3.4 : -4.8, 7.5, portrait ? 14.5 : 4.6),
          target: new THREE.Vector3(-7.6, 7.3, -11.0),
        };
      case 'crane':
        return {
          pos: new THREE.Vector3(portrait ? 13.5 : 10.6, 5.4, portrait ? 2.8 : 0.6),
          target: new THREE.Vector3(14.3, 1.8, -10.2),
        };
      case 'battery':
        return {
          pos: new THREE.Vector3(portrait ? -11.5 : -11.2, 4.6, portrait ? 3.5 : 0.8),
          target: new THREE.Vector3(-15.8, 1.7, -9.8),
        };
      case 'coverage':
        return {
          pos: new THREE.Vector3(3.2, 6.2, portrait ? 10.5 : 7.2),
          target: new THREE.Vector3(2.9, 5.1, -5.8),
        };
      case 'truck': {
        const clampedX = Math.max(-24, Math.min(24, this.heroTruckX));
        return {
          pos: new THREE.Vector3(clampedX + (portrait ? 7.4 : 6.6), portrait ? 4.4 : 3.5, portrait ? 11.8 : 9.2),
          target: new THREE.Vector3(clampedX - 0.1, 1.55, 2.45),
        };
      }
    }
  }

  public registerHotspotElement(id: HotspotId, el: HTMLElement | null) {
    if (el) {
      this.hotspotElements.set(id, el);
    } else {
      this.hotspotElements.delete(id);
    }
  }

  public setNightMode(isNight: boolean) {
    this.targetNight = isNight ? 1 : 0;
  }

  public setPlaying(playing: boolean) {
    this.isPlaying = playing;
  }

  public focusPreset(preset: CameraPresetId) {
    this.activePreset = preset;
    this.followTruck = preset === 'truck';
    if (preset === 'truck' && Math.abs(this.heroTruckX) > 25) {
      // Smoothly bring hero truck back into the scenic center stretch when user clicks Follow Truck
      this.heroTruckX = -4.0;
      this.heroTruck.group.position.x = this.heroTruckX;
    }
    const aspect = Math.max(1, this.container.clientWidth) / Math.max(1, this.container.clientHeight);
    const pose = this.getPresetPose(preset, aspect);
    this.transitionGoalPos = pose.pos.clone();
    this.transitionGoalTarget = pose.target.clone();
  }

  private handleControlsStart = () => {
    // Always yield cleanly to direct user touch/mouse orbit
    this.transitionGoalPos = null;
    this.transitionGoalTarget = null;
    this.followTruck = false;
    if (!this.hasInteracted) {
      this.hasInteracted = true;
      this.callbacks.onUserInteract();
    }
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownX = e.clientX;
    this.pointerDownY = e.clientY;
  };

  private handlePointerUp = (e: PointerEvent) => {
    const dist = Math.hypot(e.clientX - this.pointerDownX, e.clientY - this.pointerDownY);
    if (dist > 7) return; // Ignore orbit drags

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactiveRoots, true);
    for (const hit of hits) {
      const id = hit.object.userData.hotspotId as HotspotId | undefined;
      if (id) {
        this.callbacks.onSelectHotspot(id);
        return;
      }
    }
  };

  private handleVisibility = () => {
    if (!document.hidden) {
      this.lastTime = performance.now();
    }
  };

  private handleResize() {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    const aspect = w / h;
    this.camera.fov = aspect < 0.85 ? 52 : 44;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.activePreset === 'overview' && !this.hasInteracted) {
      const pose = this.getPresetPose('overview', aspect);
      this.camera.position.copy(pose.pos);
      this.controls.target.copy(pose.target);
    }
  }

  private applyLighting(n: number) {
    this.sky.uniforms.uNight.value = n;

    this.sunLight.color.copy(this.daySunColor).lerp(this.nightSunColor, n);
    this.sunLight.intensity = THREE.MathUtils.lerp(2.45, 0.55, n);
    this.sunLight.position.set(
      THREE.MathUtils.lerp(28, -22, n),
      THREE.MathUtils.lerp(32, 36, n),
      THREE.MathUtils.lerp(18, -14, n)
    );

    this.hemiLight.color.copy(this.dayHemiSky).lerp(this.nightHemiSky, n);
    this.hemiLight.groundColor.copy(this.dayHemiGround).lerp(this.nightHemiGround, n);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.88, 0.42, n);

    this.rimLight.intensity = THREE.MathUtils.lerp(0.62, 0.48, n);

    this.fog.color.copy(this.dayFogColor).lerp(this.nightFogColor, n);
    this.fog.density = THREE.MathUtils.lerp(0.0046, 0.0062, n);

    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(1.12, 1.0, n);

    // Billboard LED luminance & warm night wash
    this.billboardStruct.screenMat.emissiveIntensity = THREE.MathUtils.lerp(0.74, 1.25, n);
    this.billboardStruct.trimMat.emissiveIntensity = THREE.MathUtils.lerp(0.42, 1.45, n);
    this.billboardStruct.washLight.intensity = n * 18;
    this.billboardStruct.floodLightMat.color.setHex(n > 0.35 ? 0xfffbeb : 0x94a3b8);

    // Streetlamps & soft volumetric cones
    this.infra.lampBulbMat.color.setHex(n > 0.25 ? 0xfef3c7 : 0x9ca3af);
    this.infra.lampConeMat.opacity = n * 0.14;

    // Kiosk cozy window, fascia sign & crane bay spotlight
    this.kioskStruct.windowMat.emissiveIntensity = THREE.MathUtils.lerp(0.12, 1.35, n);
    this.kioskStruct.signMat.emissiveIntensity = THREE.MathUtils.lerp(0.32, 1.05, n);
    this.kioskStruct.kioskLight.intensity = n * 12;
    this.gantrySign.signMat.emissiveIntensity = THREE.MathUtils.lerp(0.16, 0.65, n);
    this.craneSpotLight.intensity = n * 14;

    // Vehicle headlights, taillights & soft night headlight beams
    this.heroTruck.headlightMat.emissiveIntensity = THREE.MathUtils.lerp(0.65, 2.8, n);
    this.heroTruck.taillightMat.emissiveIntensity = THREE.MathUtils.lerp(0.75, 2.2, n);
    this.heroTruck.beamMesh.visible = n > 0.08;
    (this.heroTruck.beamMesh.material as THREE.MeshBasicMaterial).opacity = n * 0.2;

    this.passingCar.headlightMat.emissiveIntensity = THREE.MathUtils.lerp(0.45, 2.4, n);
    this.passingCar.taillightMat.emissiveIntensity = THREE.MathUtils.lerp(0.55, 2.0, n);
    this.passingCar.beamMesh.visible = n > 0.08;
    (this.passingCar.beamMesh.material as THREE.MeshBasicMaterial).opacity = n * 0.15;

    this.nissanCrane.headlightMat.emissiveIntensity = THREE.MathUtils.lerp(0.3, 1.9, n);
    this.mobileVan.headlightMat.emissiveIntensity = THREE.MathUtils.lerp(0.35, 1.9, n);

    const moteMat = this.motes.material as THREE.PointsMaterial;
    moteMat.opacity = THREE.MathUtils.lerp(0.4, 0.16, n);
  }

  private updateHotspotPins() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.hotspotWorldPos.truck.set(this.heroTruckX, 3.35, 2.45);

    for (const [id, el] of this.hotspotElements.entries()) {
      const world = this.hotspotWorldPos[id];
      this.projVec.copy(world).project(this.camera);

      // Hide pin if behind camera or if truck is tucked inside tunnel
      const inFront = this.projVec.z < 1 && this.projVec.z > -1;
      const inBounds = Math.abs(this.projVec.x) < 1.04 && Math.abs(this.projVec.y) < 1.04;
      const truckVisible = id !== 'truck' || Math.abs(this.heroTruckX) < 31.5;

      if (!inFront || !inBounds || !truckVisible) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        continue;
      }

      const sx = (this.projVec.x * 0.5 + 0.5) * w;
      const sy = (-this.projVec.y * 0.5 + 0.5) * h;
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      el.style.opacity = '1';
      el.style.pointerEvents = 'auto';
    }
  }

  private animate = (now: number) => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.animate);

    if (document.hidden) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    // 1) Smooth day/night lighting interpolation
    if (Math.abs(this.targetNight - this.currentNight) > 0.001) {
      this.currentNight += (this.targetNight - this.currentNight) * Math.min(1, dt * 3.2);
      this.applyLighting(this.currentNight);
    }
    this.sky.uniforms.uTime.value = this.elapsed;

    // 2) Live animated 3D LED billboard video canvas (~24fps throttled internally)
    this.billboardAnim.update(this.elapsed, this.currentNight);

    // 3) Vehicle cruising & wheel rotation
    if (this.isPlaying) {
      const heroSpeed = 3.6;
      const dxHero = heroSpeed * dt;
      this.heroTruckX += dxHero;
      if (this.heroTruckX > 39.2) {
        this.heroTruckX = -39.2;
        if (this.followTruck) {
          this.controls.target.x = -30;
          this.camera.position.x = -23;
        }
      }
      this.heroTruck.group.position.x = this.heroTruckX;
      const dRot = dxHero / this.heroTruck.wheelRadius;
      for (const w of this.heroTruck.wheels) w.rotation.z -= dRot;
      // Gentle lifelike road suspension micro-bounce
      this.heroTruck.bodyBounceGroup.position.y = Math.sin(this.elapsed * 11.5) * 0.018;

      // Opposite-lane passing sedan
      const carSpeed = 6.4;
      const dxCar = carSpeed * dt;
      this.passingCarX -= dxCar;
      if (this.passingCarX < -39.5) this.passingCarX = 39.5;
      this.passingCar.group.position.x = this.passingCarX;
      for (const w of this.passingCar.wheels) w.rotation.z -= dxCar / 0.3;
    } else {
      // Subtle warm engine-idle vibration when paused for inspection
      this.heroTruck.bodyBounceGroup.position.y = Math.sin(this.elapsed * 22) * 0.005;
    }

    // 4) Alternating high-visibility amber LED beacon strobes & hazard blinkers
    const strobe = Math.sin(this.elapsed * 15) > 0;
    const strobeAlt = Math.sin(this.elapsed * 15 + 1.8) > 0;
    const beaconHi = THREE.MathUtils.lerp(2.2, 4.2, this.currentNight);
    const beaconLo = 0.25;

    this.heroTruck.beaconMatA.emissiveIntensity = strobe ? beaconHi : beaconLo;
    this.heroTruck.beaconMatB.emissiveIntensity = strobe ? beaconLo : beaconHi;
    this.heroTruck.beaconPointLight.intensity =
      (strobe ? 1.0 : 0.35) * THREE.MathUtils.lerp(0.6, 11.5, this.currentNight);
    this.heroTruck.sedanHazardMat.emissiveIntensity = Math.sin(this.elapsed * 6.5) > 0 ? 2.2 : 0.1;

    this.nissanCrane.beaconMatA.emissiveIntensity = strobeAlt ? beaconHi * 0.85 : beaconLo;
    this.nissanCrane.beaconMatB.emissiveIntensity = strobeAlt ? beaconLo : beaconHi * 0.85;
    // Gentle realistic pendulum sway on crane cable hook
    this.nissanCrane.cableGroup.rotation.z = Math.sin(this.elapsed * 1.6) * 0.032;

    this.mobileVan.beaconMatA.emissiveIntensity = !strobeAlt ? beaconHi * 0.75 : beaconLo;
    this.mobileVan.beaconMatB.emissiveIntensity = !strobeAlt ? beaconLo : beaconHi * 0.75;

    // Billboard top corner aviation/safety strobes
    this.billboardStruct.strobeMat.color.setHex(Math.sin(this.elapsed * 4.5) > 0.35 ? 0xfef08a : 0x92400e);

    // 5) Gentle ambient wind sway, drifting alpine clouds & subtle sunlight motes
    this.foliage.update(this.elapsed);
    this.clouds.update(dt, this.currentNight);
    this.motes.rotation.y = Math.sin(this.elapsed * 0.06) * 0.08;
    this.motes.position.y = Math.sin(this.elapsed * 0.45) * 0.25;

    // 6) Smooth camera preset transition or Follow-Truck tracking
    if (this.followTruck) {
      const aspect = Math.max(1, this.container.clientWidth) / Math.max(1, this.container.clientHeight);
      const pose = this.getPresetPose('truck', aspect);
      const k = 1 - Math.exp(-dt * 4.2);
      this.camera.position.lerp(pose.pos, k);
      this.controls.target.lerp(pose.target, k);
    } else if (this.transitionGoalPos && this.transitionGoalTarget) {
      const k = 1 - Math.exp(-dt * 5.2);
      this.camera.position.lerp(this.transitionGoalPos, k);
      this.controls.target.lerp(this.transitionGoalTarget, k);
      if (
        this.camera.position.distanceToSquared(this.transitionGoalPos) < 0.01 &&
        this.controls.target.distanceToSquared(this.transitionGoalTarget) < 0.01
      ) {
        this.camera.position.copy(this.transitionGoalPos);
        this.controls.target.copy(this.transitionGoalTarget);
        this.transitionGoalPos = null;
        this.transitionGoalTarget = null;
      }
    }

    this.controls.update();
    this.updateHotspotPins();
    this.renderer.render(this.scene, this.camera);
  };

  public dispose() {
    this.disposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.controls.removeEventListener('start', this.handleControlsStart);
    this.controls.dispose();
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    document.removeEventListener('visibilitychange', this.handleVisibility);

    this.billboardAnim.dispose();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (!m) return;
          const std = m as THREE.MeshStandardMaterial;
          std.map?.dispose();
          std.bumpMap?.dispose();
          std.emissiveMap?.dispose();
          m.dispose();
        });
      }
    });
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
