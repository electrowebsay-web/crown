import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildEnvironment, type MovingVehicle } from './environment';
import type { FloorInfo, TowerId } from './floorData';
import { createArchitecturalMaterials, type ArchitecturalMaterials } from './materials';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import { buildTexturedTrees } from './trees';
import { buildTwinTowers, type FloorHitBounds } from './twinTowers';

export interface EngineCallbacks {
  onContextLost?: (lost: boolean) => void;
  onFloorHover?: (floor: FloorInfo | null, screenX: number, screenY: number) => void;
  onFloorSelect?: (floor: FloorInfo) => void;
}

export type CameraPresetId = 'aerial' | 'hero' | 'low' | 'pool' | 'bridges';
export type LightingPresetId = 'day' | 'golden' | 'twilight' | 'night';

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: THREE.Vector3;
  target: THREE.Vector3;
}

export const CAMERA_PRESETS: Record<CameraPresetId, CameraPreset> = {
  aerial: {
    id: 'aerial',
    label: 'Aerial',
    position: new THREE.Vector3(88, 96, 146),
    target: new THREE.Vector3(6, 40, 0),
  },
  hero: {
    id: 'hero',
    label: 'Elevation',
    position: new THREE.Vector3(18, 44, 174),
    target: new THREE.Vector3(3, 52, 0),
  },
  low: {
    id: 'low',
    label: 'Low Corner',
    position: new THREE.Vector3(26, 22, 46),
    target: new THREE.Vector3(-4, 64, 4),
  },
  pool: {
    id: 'pool',
    label: 'Pool Deck',
    position: new THREE.Vector3(48, 50, 56),
    target: new THREE.Vector3(6, 50, 2),
  },
  bridges: {
    id: 'bridges',
    label: 'Sky Bridges',
    position: new THREE.Vector3(-94, 50, 96),
    target: new THREE.Vector3(-12, 50, 0),
  },
};

export const LIGHTING_TIME_VALUES: Record<LightingPresetId, number> = {
  day: 0.45,
  golden: 0.22,
  twilight: 0.74,
  night: 0.94,
};

interface SkyKeyframe {
  t: number;
  zenith: THREE.Color;
  mid: THREE.Color;
  horizon: THREE.Color;
  fog: THREE.Color;
  sunColor: THREE.Color;
  sunIntensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  rimColor: THREE.Color;
  rimIntensity: number;
  atriumBounce: number;
  exposure: number;
  nightFactor: number;
  sunElev: number;
  sunAzim: number;
  sunGlowStrength: number;
  sunGlowColor: THREE.Color;
  starOpacity: number;
  bloomStrength: number;
  bloomThreshold: number;
}

const KEYFRAMES: SkyKeyframe[] = [
  {
    t: 0.0,
    zenith: new THREE.Color(0x030712),
    mid: new THREE.Color(0x09132b),
    horizon: new THREE.Color(0x132242),
    fog: new THREE.Color(0x111e3a),
    sunColor: new THREE.Color(0x9bb8e8),
    sunIntensity: 0.62,
    hemiSky: new THREE.Color(0x284170),
    hemiGround: new THREE.Color(0x161922),
    hemiIntensity: 0.48,
    rimColor: new THREE.Color(0x60a5fa),
    rimIntensity: 0.48,
    atriumBounce: 0.25,
    exposure: 1.08,
    nightFactor: 1.0,
    sunElev: 0.52,
    sunAzim: -0.9,
    sunGlowStrength: 0.14,
    sunGlowColor: new THREE.Color(0x7aa2f7),
    starOpacity: 0.92,
    bloomStrength: 0.68,
    bloomThreshold: 0.85,
  },
  {
    // Golden Hour Sunset (DEFAULT — exact match to Image 3!)
    t: 0.22,
    zenith: new THREE.Color(0x2162a6),
    mid: new THREE.Color(0x689bc8),
    horizon: new THREE.Color(0xf2bfa0),
    fog: new THREE.Color(0xdab8a6),
    sunColor: new THREE.Color(0xffcba0),
    sunIntensity: 2.45,
    hemiSky: new THREE.Color(0x9ec6eb),
    hemiGround: new THREE.Color(0x725940),
    hemiIntensity: 0.96,
    rimColor: new THREE.Color(0xffe0b2),
    rimIntensity: 0.65,
    atriumBounce: 1.4,
    exposure: 1.04,
    nightFactor: 0.16,
    sunElev: 0.26,
    sunAzim: 1.05,
    sunGlowStrength: 0.78,
    sunGlowColor: new THREE.Color(0xffb56b),
    starOpacity: 0.0,
    bloomStrength: 0.26,
    bloomThreshold: 0.94,
  },
  {
    // Crisp Bright Daylight (Image 2!)
    t: 0.45,
    zenith: new THREE.Color(0x0958bd),
    mid: new THREE.Color(0x3690e6),
    horizon: new THREE.Color(0xb8dcf7),
    fog: new THREE.Color(0xb6d6ee),
    sunColor: new THREE.Color(0xfff5e0),
    sunIntensity: 2.8,
    hemiSky: new THREE.Color(0xbde0ff),
    hemiGround: new THREE.Color(0x726d64),
    hemiIntensity: 1.08,
    rimColor: new THREE.Color(0xe0f2fe),
    rimIntensity: 0.56,
    atriumBounce: 0.65,
    exposure: 1.02,
    nightFactor: 0.0,
    sunElev: 0.95,
    sunAzim: 0.62,
    sunGlowStrength: 0.35,
    sunGlowColor: new THREE.Color(0xfff3d4),
    starOpacity: 0.0,
    bloomStrength: 0.14,
    bloomThreshold: 0.98,
  },
  {
    // Electric Cobalt Twilight / Blue Hour (exact color match to Images 1 & 5!)
    t: 0.74,
    zenith: new THREE.Color(0x0444b3),
    mid: new THREE.Color(0x1668d4),
    horizon: new THREE.Color(0x769ec9),
    fog: new THREE.Color(0x4b74a8),
    sunColor: new THREE.Color(0xd2e4ff),
    sunIntensity: 1.28,
    hemiSky: new THREE.Color(0x5b92db),
    hemiGround: new THREE.Color(0x282d38),
    hemiIntensity: 0.84,
    rimColor: new THREE.Color(0x9dc9ff),
    rimIntensity: 0.86,
    atriumBounce: 0.42,
    exposure: 1.1,
    nightFactor: 0.86,
    sunElev: 0.19,
    sunAzim: -1.1,
    sunGlowStrength: 0.34,
    sunGlowColor: new THREE.Color(0x9dc2fa),
    starOpacity: 0.18,
    bloomStrength: 0.56,
    bloomThreshold: 0.86,
  },
  {
    t: 0.94,
    zenith: new THREE.Color(0x030712),
    mid: new THREE.Color(0x09132b),
    horizon: new THREE.Color(0x132242),
    fog: new THREE.Color(0x111e3a),
    sunColor: new THREE.Color(0x9bb8e8),
    sunIntensity: 0.62,
    hemiSky: new THREE.Color(0x284170),
    hemiGround: new THREE.Color(0x161922),
    hemiIntensity: 0.48,
    rimColor: new THREE.Color(0x60a5fa),
    rimIntensity: 0.48,
    atriumBounce: 0.25,
    exposure: 1.08,
    nightFactor: 1.0,
    sunElev: 0.52,
    sunAzim: -0.9,
    sunGlowStrength: 0.14,
    sunGlowColor: new THREE.Color(0x7aa2f7),
    starOpacity: 0.92,
    bloomStrength: 0.68,
    bloomThreshold: 0.85,
  },
  {
    t: 1.0,
    zenith: new THREE.Color(0x030712),
    mid: new THREE.Color(0x09132b),
    horizon: new THREE.Color(0x132242),
    fog: new THREE.Color(0x111e3a),
    sunColor: new THREE.Color(0x9bb8e8),
    sunIntensity: 0.62,
    hemiSky: new THREE.Color(0x284170),
    hemiGround: new THREE.Color(0x161922),
    hemiIntensity: 0.48,
    rimColor: new THREE.Color(0x60a5fa),
    rimIntensity: 0.48,
    atriumBounce: 0.25,
    exposure: 1.08,
    nightFactor: 1.0,
    sunElev: 0.52,
    sunAzim: -0.9,
    sunGlowStrength: 0.14,
    sunGlowColor: new THREE.Color(0x7aa2f7),
    starOpacity: 0.92,
    bloomStrength: 0.68,
    bloomThreshold: 0.85,
  },
];

const _c1 = new THREE.Color();
const _c2 = new THREE.Color();
const _c3 = new THREE.Color();

export class TwinTowersEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;

  private textures: ProceduralTextureSet;
  private mats: ArchitecturalMaterials;
  private treesGroup: THREE.Group;
  private vehicles: MovingVehicle[];
  private architecturalLights: THREE.PointLight[];
  private streetLights: THREE.PointLight[];
  private atriumBounceLight: THREE.PointLight;
  private skyMaterial: THREE.ShaderMaterial;
  private stars: THREE.Points;
  private bgColor = new THREE.Color(0xdab8a6);

  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private resizeObserver: ResizeObserver;

  private timeOfDay = LIGHTING_TIME_VALUES.golden;
  private trafficEnabled = true;

  private transitioning = false;
  private desiredPos = CAMERA_PRESETS.hero.position.clone();
  private desiredTarget = CAMERA_PRESETS.hero.target.clone();

  private disposeEnvFn: () => void;

  private callbacks: EngineCallbacks;
  private floorHitboxes: THREE.Mesh[] = [];
  private floorInfos: FloorInfo[] = [];
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private hoverHighlightBox: THREE.Mesh;
  private hoverHighlightOutline: THREE.LineSegments;
  private hoveredFloor: FloorInfo | null = null;
  private pointerDownPos = { x: 0, y: 0 };
  private floorListenersCleanup: () => void = () => {};

  constructor(container: HTMLElement, callbacks: EngineCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.renderer.setSize(w, h);
    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.callbacks.onContextLost?.(true);
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      this.callbacks.onContextLost?.(false);
    });

    this.scene = new THREE.Scene();
    this.scene.fog = null;
    this.scene.background = this.bgColor;

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Launch directly on the Elevation twilight side profile matching Image 5!
    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.5, 950);
    this.camera.position.copy(CAMERA_PRESETS.hero.position);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(CAMERA_PRESETS.hero.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.02;
    this.controls.minDistance = 18;
    this.controls.maxDistance = 270;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.transitioning = false;
    });

    // Warm/cool 3-point outdoor rig + warm bronze atrium bounce fill
    this.keyLight = new THREE.DirectionalLight(0xffcba0, 2.45);
    this.keyLight.position.set(80, 50, 120);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    this.keyLight.shadow.camera.left = -95;
    this.keyLight.shadow.camera.right = 95;
    this.keyLight.shadow.camera.top = 125;
    this.keyLight.shadow.camera.bottom = -45;
    this.keyLight.shadow.camera.near = 10;
    this.keyLight.shadow.camera.far = 390;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.04;
    this.scene.add(this.keyLight);

    this.hemiLight = new THREE.HemisphereLight(0x9ec6eb, 0x725940, 0.96);
    this.scene.add(this.hemiLight);

    this.rimLight = new THREE.DirectionalLight(0xffe0b2, 0.65);
    this.rimLight.position.set(-85, 70, -75);
    this.scene.add(this.rimLight);

    // Subtle warm sunlight bounce tucked inside the twin-tower atrium gap (Image 3!)
    this.atriumBounceLight = new THREE.PointLight(0xffb574, 1.4, 58, 1.2);
    this.atriumBounceLight.position.set(-6, 62, 0);
    this.scene.add(this.atriumBounceLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.mats = createArchitecturalMaterials(this.textures, this.isSoftwareGl);

    const towerResult = buildTwinTowers(this.mats);
    this.scene.add(towerResult.group);
    this.architecturalLights = towerResult.architecturalLights;
    this.floorHitboxes = towerResult.floorHitboxes;
    this.floorInfos = towerResult.floorInfos;

    // Reusable translucent crimson-red floor hover highlight + crisp outline ring
    const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    const redOverlayMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.hoverHighlightBox = new THREE.Mesh(unitBoxGeo, redOverlayMat);
    this.hoverHighlightBox.visible = false;
    this.hoverHighlightBox.renderOrder = 20;
    this.scene.add(this.hoverHighlightBox);

    const edgesGeo = new THREE.EdgesGeometry(unitBoxGeo);
    const edgesMat = new THREE.LineBasicMaterial({ color: 0xff5a5a });
    this.hoverHighlightOutline = new THREE.LineSegments(edgesGeo, edgesMat);
    this.hoverHighlightOutline.visible = false;
    this.hoverHighlightOutline.renderOrder = 21;
    this.scene.add(this.hoverHighlightOutline);

    const envResult = buildEnvironment(this.mats);
    this.scene.add(envResult.group);
    this.vehicles = envResult.vehicles;
    this.skyMaterial = envResult.skyMaterial;
    this.stars = envResult.stars;
    this.streetLights = envResult.streetLights;
    this.disposeEnvFn = envResult.dispose;

    this.treesGroup = buildTexturedTrees(
      [...towerResult.terraceTreePlacements, ...envResult.groundTreePlacements],
      this.mats
    );
    this.scene.add(this.treesGroup);

    this.applyTimeOfDay();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind floor hover & click raycasting listeners (drag-safe!)
    const dom = this.renderer.domElement;
    const pickFloor = (clientX: number, clientY: number): THREE.Mesh | null => {
      const rect = dom.getBoundingClientRect();
      this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);
      const hits = this.raycaster.intersectObjects(this.floorHitboxes, false);
      return hits.length > 0 ? (hits[0].object as THREE.Mesh) : null;
    };

    const onPointerMove = (e: PointerEvent) => {
      const hit = pickFloor(e.clientX, e.clientY);
      if (hit) {
        const info = hit.userData.floorInfo as FloorInfo;
        const bounds = hit.userData.bounds as FloorHitBounds;
        this.applyHighlightBounds(bounds);
        this.hoveredFloor = info;
        dom.style.cursor = 'pointer';
        this.callbacks.onFloorHover?.(info, e.clientX, e.clientY);
      } else if (this.hoveredFloor !== null) {
        this.clearHighlight();
        this.hoveredFloor = null;
        dom.style.cursor = 'grab';
        this.callbacks.onFloorHover?.(null, e.clientX, e.clientY);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      this.pointerDownPos.x = e.clientX;
      this.pointerDownPos.y = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(
        e.clientX - this.pointerDownPos.x,
        e.clientY - this.pointerDownPos.y
      );
      if (moved > 6) return; // Ignore camera orbit drags
      const hit = pickFloor(e.clientX, e.clientY);
      if (hit) {
        const info = hit.userData.floorInfo as FloorInfo;
        const bounds = hit.userData.bounds as FloorHitBounds;
        this.applyHighlightBounds(bounds);
        this.callbacks.onFloorSelect?.(info);
      }
    };

    const onPointerLeave = () => {
      this.clearHighlight();
      this.hoveredFloor = null;
      dom.style.cursor = 'grab';
      this.callbacks.onFloorHover?.(null, 0, 0);
    };

    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointerleave', onPointerLeave);
    this.floorListenersCleanup = () => {
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointerleave', onPointerLeave);
    };

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.lastTime = performance.now();
    this.tick();
  }

  private applyHighlightBounds(bounds: FloorHitBounds): void {
    this.hoverHighlightBox.position.set(bounds.cx, bounds.cy, bounds.cz);
    this.hoverHighlightBox.scale.set(bounds.w + 0.36, bounds.h + 0.08, bounds.d + 0.36);
    this.hoverHighlightBox.visible = true;

    this.hoverHighlightOutline.position.set(bounds.cx, bounds.cy, bounds.cz);
    this.hoverHighlightOutline.scale.set(bounds.w + 0.42, bounds.h + 0.12, bounds.d + 0.42);
    this.hoverHighlightOutline.visible = true;
  }

  private clearHighlight(): void {
    this.hoverHighlightBox.visible = false;
    this.hoverHighlightOutline.visible = false;
  }

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private applyTimeOfDay(): void {
    const t = THREE.MathUtils.clamp(this.timeOfDay, 0, 1);
    let k0 = KEYFRAMES[0];
    let k1 = KEYFRAMES[KEYFRAMES.length - 1];
    for (let i = 0; i < KEYFRAMES.length - 1; i++) {
      if (t >= KEYFRAMES[i].t && t <= KEYFRAMES[i + 1].t) {
        k0 = KEYFRAMES[i];
        k1 = KEYFRAMES[i + 1];
        break;
      }
    }
    const a = THREE.MathUtils.smoothstep(t, k0.t, k1.t);
    const mix = THREE.MathUtils.lerp;

    _c1.copy(k0.zenith).lerp(k1.zenith, a);
    _c2.copy(k0.mid).lerp(k1.mid, a);
    _c3.copy(k0.horizon).lerp(k1.horizon, a);
    this.skyMaterial.uniforms.uZenithColor.value.copy(_c1);
    this.skyMaterial.uniforms.uMidColor.value.copy(_c2);
    this.skyMaterial.uniforms.uHorizonColor.value.copy(_c3);

    this.bgColor.copy(k0.fog).lerp(k1.fog, a);
    this.scene.background = this.bgColor;

    const elev = mix(k0.sunElev, k1.sunElev, a);
    const azim = mix(k0.sunAzim, k1.sunAzim, a);
    const r = 175;
    this.keyLight.position.set(
      Math.cos(azim) * Math.cos(elev) * r,
      Math.sin(elev) * r,
      Math.sin(azim) * Math.cos(elev) * r
    );
    this.skyMaterial.uniforms.uSunDir.value.copy(this.keyLight.position).normalize();
    this.skyMaterial.uniforms.uSunGlowColor.value.copy(k0.sunGlowColor).lerp(k1.sunGlowColor, a);
    this.skyMaterial.uniforms.uSunGlowStrength.value = mix(
      k0.sunGlowStrength,
      k1.sunGlowStrength,
      a
    );

    this.keyLight.color.copy(k0.sunColor).lerp(k1.sunColor, a);
    this.keyLight.intensity = mix(k0.sunIntensity, k1.sunIntensity, a);
    this.hemiLight.color.copy(k0.hemiSky).lerp(k1.hemiSky, a);
    this.hemiLight.groundColor.copy(k0.hemiGround).lerp(k1.hemiGround, a);
    this.hemiLight.intensity = mix(k0.hemiIntensity, k1.hemiIntensity, a);
    this.rimLight.color.copy(k0.rimColor).lerp(k1.rimColor, a);
    this.rimLight.intensity = mix(k0.rimIntensity, k1.rimIntensity, a);
    this.atriumBounceLight.intensity = 0;
    this.renderer.toneMappingExposure = mix(k0.exposure, k1.exposure, a);

    const nightFactor = mix(k0.nightFactor, k1.nightFactor, a);
    this.mats.updateLighting(nightFactor, false);

    this.architecturalLights.forEach((pt) => {
      pt.intensity = 0;
    });
    this.streetLights.forEach((pt) => {
      pt.intensity = 0;
    });

    for (const v of this.vehicles) {
      v.headlightMat.emissiveIntensity = 0;
      v.taillightMat.emissiveIntensity = 0;
    }

    const starMat = this.stars.material as THREE.PointsMaterial;
    starMat.opacity = mix(k0.starOpacity, k1.starOpacity, a);
    this.stars.visible = starMat.opacity > 0.02;
  }

  public setTimeOfDay(val: number): void {
    this.timeOfDay = THREE.MathUtils.clamp(val, 0, 1);
    this.applyTimeOfDay();
  }

  public setTreesVisible(visible: boolean): void {
    this.treesGroup.visible = visible;
  }

  public setTrafficEnabled(enabled: boolean): void {
    this.trafficEnabled = enabled;
  }

  public getFloorInfo(tower: TowerId, floorNumber: number): FloorInfo | undefined {
    return this.floorInfos.find((f) => f.tower === tower && f.floorNumber === floorNumber);
  }

  public highlightFloor(tower: TowerId, floorNumber: number | null): void {
    if (floorNumber === null) {
      this.clearHighlight();
      return;
    }
    const mesh = this.floorHitboxes.find((m) => {
      const info = m.userData.floorInfo as FloorInfo;
      return info.tower === tower && info.floorNumber === floorNumber;
    });
    if (mesh) {
      this.applyHighlightBounds(mesh.userData.bounds as FloorHitBounds);
    }
  }

  public goToPreset(id: CameraPresetId): void {
    const preset = CAMERA_PRESETS[id];
    if (!preset) return;
    this.desiredPos.copy(preset.position);
    this.desiredTarget.copy(preset.target);
    this.transitioning = true;
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    this.mats.waterTimeUniform.value += dt;
    this.skyMaterial.uniforms.uTime.value += dt;

    if (this.trafficEnabled) {
      for (const v of this.vehicles) {
        const delta = v.speed * v.direction * dt;
        if (v.axis === 'x') {
          v.group.position.x += delta;
          if (v.group.position.x > v.boundMax) v.group.position.x = v.boundMin;
          if (v.group.position.x < v.boundMin) v.group.position.x = v.boundMax;
        } else {
          v.group.position.z += delta;
          if (v.group.position.z > v.boundMax) v.group.position.z = v.boundMin;
          if (v.group.position.z < v.boundMin) v.group.position.z = v.boundMax;
        }
      }
    }

    if (this.transitioning) {
      const lambda = 4.6;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.desiredPos.x, lambda, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.desiredPos.y, lambda, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.desiredPos.z, lambda, dt);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.desiredTarget.x, lambda, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.desiredTarget.y, lambda, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.desiredTarget.z, lambda, dt);

      if (
        this.camera.position.distanceTo(this.desiredPos) < 0.25 &&
        this.controls.target.distanceTo(this.desiredTarget) < 0.25
      ) {
        this.camera.position.copy(this.desiredPos);
        this.controls.target.copy(this.desiredTarget);
        this.transitioning = false;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.floorListenersCleanup();
    this.hoverHighlightBox.geometry.dispose();
    (this.hoverHighlightBox.material as THREE.Material).dispose();
    this.hoverHighlightOutline.geometry.dispose();
    (this.hoverHighlightOutline.material as THREE.Material).dispose();
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.textures.dispose();
    this.mats.dispose();
    this.disposeEnvFn();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
