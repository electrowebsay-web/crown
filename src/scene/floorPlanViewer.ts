import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { FloorInfo } from './floorData';

export type FloorViewMode = 'iso' | 'top';

function makeRoomLabelSprite(text: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 64);

  ctx.fillStyle = 'rgba(12, 18, 32, 0.82)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(12, 10, 232, 44, 8);
  ctx.fill();
  ctx.stroke();

  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.55, 0.64, 1);
  sprite.renderOrder = 10;
  return sprite;
}

function addBox(
  parent: THREE.Group,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y + h / 2, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function buildFlatLayout(info: FloorInfo): {
  group: THREE.Group;
  disposables: Array<{ dispose: () => void }>;
} {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const mkMat = (params: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial(params);
    disposables.push(m);
    return m;
  };

  const wallMat = mkMat({ color: 0xf4f1ea, roughness: 0.78, metalness: 0.02 });
  const wallCapMat = mkMat({ color: 0x334155, roughness: 0.72, metalness: 0.08 });
  const slabMat = mkMat({ color: 0xdbd5c9, roughness: 0.85, metalness: 0.02 });
  const oakFloorMat = mkMat({ color: 0xc29e74, roughness: 0.66, metalness: 0.02 });
  const marbleFloorMat = mkMat({ color: 0xe8e4dc, roughness: 0.28, metalness: 0.05 });
  const tileFloorMat = mkMat({ color: 0xcbd5e1, roughness: 0.36, metalness: 0.06 });
  const deckWoodMat = mkMat({ color: 0x9c714a, roughness: 0.76, metalness: 0.02 });
  const glassMat = mkMat({
    color: 0x67b3e0,
    transparent: true,
    opacity: 0.34,
    roughness: 0.08,
    metalness: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const sofaMat = mkMat({ color: 0x475569, roughness: 0.9, metalness: 0.0 });
  const sofaLightMat = mkMat({ color: 0xd6d1c6, roughness: 0.88, metalness: 0.0 });
  const rugMat = mkMat({ color: 0xb7ab98, roughness: 0.96, metalness: 0.0 });
  const woodDarkMat = mkMat({ color: 0x5c4028, roughness: 0.6, metalness: 0.04 });
  const linenMat = mkMat({ color: 0xf8fafc, roughness: 0.88, metalness: 0.0 });
  const duvetBlueMat = mkMat({ color: 0x4b6b8a, roughness: 0.86, metalness: 0.0 });
  const duvetSageMat = mkMat({ color: 0x5e7d6c, roughness: 0.86, metalness: 0.0 });
  const duvetWarmMat = mkMat({ color: 0x8f6b56, roughness: 0.86, metalness: 0.0 });
  const kitchenMat = mkMat({ color: 0x2f3640, roughness: 0.42, metalness: 0.2 });
  const counterMat = mkMat({ color: 0xf8f6f2, roughness: 0.22, metalness: 0.08 });
  const metalMat = mkMat({ color: 0x1e293b, roughness: 0.35, metalness: 0.75 });
  const plantMat = mkMat({ color: 0x4d8242, roughness: 0.88, metalness: 0.0 });
  const accentGoldMat = mkMat({ color: 0xd1a858, roughness: 0.3, metalness: 0.8 });

  const isPenthouse = info.tier === 'penthouse';
  const isClub = info.tier === 'clubhouse';

  const W = isClub ? 22 : isPenthouse ? 19 : 16.5;
  const D = isClub ? 11.5 : isPenthouse ? 12.0 : 10.6;
  const H = 2.65; // Cutaway wall height
  const WT = 0.24;

  // Base structural floor slab
  addBox(group, W + 0.6, 0.38, D + 0.6, 0, -0.38, 0, slabMat);

  const addWall = (w: number, d: number, x: number, z: number, h = H) => {
    addBox(group, w, h, d, x, 0, z, wallMat);
    addBox(group, w + 0.01, 0.08, d + 0.01, x, h, z, wallCapMat);
  };

  const addLabel = (text: string, x: number, z: number, y = 2.2) => {
    const s = makeRoomLabelSprite(text);
    s.position.set(x, y, z);
    group.add(s);
    if (s.material.map) disposables.push(s.material.map);
    disposables.push(s.material);
  };

  const addBed = (
    cx: number,
    cz: number,
    rotY: number,
    duvetMat: THREE.Material,
    isMaster = false
  ) => {
    const g = new THREE.Group();
    const bw = isMaster ? 2.15 : 1.75;
    const bl = isMaster ? 2.25 : 2.05;
    addBox(g, bw + 0.14, 0.32, bl + 0.12, 0, 0, 0, woodDarkMat);
    addBox(g, bw, 0.22, bl, 0, 0.32, 0, linenMat);
    addBox(g, bw + 0.02, 0.08, bl * 0.64, 0, 0.54, bl * 0.17, duvetMat);
    // Pillows
    for (const px of [-bw * 0.24, bw * 0.24]) {
      addBox(g, bw * 0.36, 0.14, 0.42, px, 0.54, -bl * 0.33, linenMat);
    }
    // Headboard & nightstands
    addBox(g, bw + 0.28, 1.15, 0.14, 0, 0, -bl * 0.52, woodDarkMat);
    for (const nx of [-(bw * 0.5 + 0.38), bw * 0.5 + 0.38]) {
      addBox(g, 0.46, 0.48, 0.42, nx, 0, -bl * 0.32, woodDarkMat);
    }
    g.position.set(cx, 0, cz);
    g.rotation.y = rotY;
    group.add(g);
  };

  const addSofaSet = (cx: number, cz: number, sofaMaterial: THREE.Material) => {
    addBox(group, 4.4, 0.03, 3.0, cx, 0.02, cz, rugMat);
    // L-shaped sectional
    addBox(group, 3.3, 0.42, 0.92, cx, 0, cz - 0.9, sofaMaterial);
    addBox(group, 3.3, 0.82, 0.26, cx, 0, cz - 1.26, sofaMaterial);
    addBox(group, 0.95, 0.42, 2.05, cx - 1.2, 0, cz + 0.1, sofaMaterial);
    addBox(group, 0.24, 0.82, 2.05, cx - 1.56, 0, cz + 0.1, sofaMaterial);
    // Coffee table
    addBox(group, 1.45, 0.36, 0.82, cx + 0.45, 0, cz + 0.25, woodDarkMat);
    addBox(group, 1.2, 0.05, 0.6, cx + 0.45, 0.36, cz + 0.25, marbleFloorMat);
    // TV console across from sofa
    addBox(group, 2.6, 0.45, 0.42, cx + 0.2, 0, cz + 1.95, woodDarkMat);
    addBox(group, 1.95, 1.1, 0.08, cx + 0.2, 0.68, cz + 2.02, metalMat);
  };

  const addDiningTable = (cx: number, cz: number) => {
    addBox(group, 2.3, 0.08, 1.15, cx, 0.72, cz, marbleFloorMat);
    for (const lx of [-0.85, 0.85]) {
      addBox(group, 0.1, 0.72, 0.85, cx + lx, 0, cz, metalMat);
    }
    for (const ox of [-0.68, 0, 0.68]) {
      for (const oz of [-0.82, 0.82]) {
        addBox(group, 0.44, 0.44, 0.44, cx + ox, 0, cz + oz, woodDarkMat);
        addBox(group, 0.44, 0.46, 0.08, cx + ox, 0.44, cz + oz + (oz > 0 ? 0.18 : -0.18), sofaMat);
      }
    }
  };

  const addPlanterBox = (x: number, z: number, lenX: number, lenZ: number) => {
    addBox(group, lenX, 0.42, lenZ, x, 0, z, wallMat);
    addBox(group, lenX - 0.16, 0.38, lenZ - 0.16, x, 0.4, z, plantMat);
  };

  if (isClub) {
    // Double-height Sky Clubhouse Lounge layout
    addBox(group, W - 0.4, 0.04, D - 0.4, 0, 0, 0, marbleFloorMat);
    addBox(group, W * 0.34, 0.05, D - 2.0, -W * 0.3, 0.01, -0.4, oakFloorMat);

    // Cutaway rear & side walls, panoramic glass front & right
    addWall(W, WT, 0, -D / 2, H);
    addWall(WT, D, -W / 2, 0, H);
    addBox(group, W - 0.4, 1.15, 0.1, 0, 0, D / 2, glassMat);
    addBox(group, 0.1, 1.15, D - 0.4, W / 2, 0, 0, glassMat);

    // Lounge Zones
    addSofaSet(-4.8, -0.5, sofaMat);
    addSofaSet(1.6, -1.0, sofaLightMat);
    addDiningTable(6.8, 1.8);

    // Sky Bar Counter
    addBox(group, 5.4, 1.05, 0.85, 6.2, 0, -3.5, kitchenMat);
    addBox(group, 5.6, 0.1, 1.05, 6.2, 1.05, -3.5, accentGoldMat);
    for (let i = 0; i < 4; i++) {
      addBox(group, 0.36, 0.72, 0.36, 4.4 + i * 1.2, 0, -2.5, woodDarkMat);
    }

    // Fitness / Yoga Mat Zone
    addBox(group, 3.8, 0.05, 2.2, -7.8, 0.05, 2.8, duvetSageMat);
    addPlanterBox(-W / 2 + 0.9, D / 2 - 0.6, 4.2, 0.85);
    addPlanterBox(W / 2 - 2.6, D / 2 - 0.6, 4.2, 0.85);

    addLabel('Fitness Studio', -7.2, 2.8);
    addLabel('Main Sky Lounge', -4.2, -1.2);
    addLabel('Social Seating', 1.6, -1.2);
    addLabel('Sky Bar & Cafe', 6.2, -3.2);
    addLabel('Club Dining', 6.8, 1.8);
  } else {
    // Residential Flat Layout (3 BHK Garden / 3 BHK Signature / 4 BHK Penthouse)
    const balW = isPenthouse ? 3.2 : 2.35;
    const innerW = W - balW;
    const innerCenterX = -balW / 2;

    // Room Floor Finishes
    addBox(group, innerW, 0.04, D, innerCenterX, 0, 0, marbleFloorMat);
    // Warm timber bedroom wing floors
    addBox(group, innerW * 0.44, 0.05, D * 0.48, -W / 2 + innerW * 0.22, 0.01, -D * 0.25, oakFloorMat);
    addBox(group, innerW * 0.44, 0.05, D * 0.48, -W / 2 + innerW * 0.22, 0.01, D * 0.25, oakFloorMat);
    // Tiled kitchen & bath zones
    addBox(group, innerW * 0.26, 0.05, D * 0.36, innerCenterX + innerW * 0.14, 0.01, -D * 0.31, tileFloorMat);
    // Timber outdoor balcony deck
    addBox(group, balW, 0.06, D, W / 2 - balW / 2, 0, 0, deckWoodMat);

    // Exterior Cutaway Perimeter Walls (back + left solid, front & right glazed openings!)
    addWall(innerW, WT, innerCenterX, -D / 2, H);
    addWall(WT, D, -W / 2, 0, H);
    // Front wall low sill + glass slider window
    addBox(group, innerW, 0.65, WT, innerCenterX, 0, D / 2, wallMat);
    addBox(group, innerW, 1.85, 0.08, innerCenterX, 0.65, D / 2, glassMat);
    // Balcony dividing glass sliding wall
    addBox(group, 0.09, 2.2, D - 0.6, W / 2 - balW, 0, 0, glassMat);
    // Balcony glass balustrade perimeter
    addBox(group, 0.08, 1.15, D, W / 2, 0, 0, glassMat);
    addBox(group, balW, 1.15, 0.08, W / 2 - balW / 2, 0, D / 2, glassMat);
    addBox(group, balW, 1.15, 0.08, W / 2 - balW / 2, 0, -D / 2, glassMat);

    // Interior partition walls (clean cutaway height so every room is crystal clear!)
    const splitX = -W / 2 + innerW * 0.45;
    addWall(WT, D * 0.42, splitX, -D * 0.28, H * 0.86);
    addWall(WT, D * 0.42, splitX, D * 0.28, H * 0.86);
    // Divide master & bedroom 2
    addWall(innerW * 0.44, WT, -W / 2 + innerW * 0.22, 0, H * 0.86);
    // Kitchen privacy half-wall
    addWall(WT, D * 0.34, innerCenterX + innerW * 0.01, -D * 0.32, H * 0.8);
    // En-suite partition
    addWall(innerW * 0.17, WT, -W / 2 + innerW * 0.36, -D * 0.22, H * 0.78);

    // Living & Dining Area (Center-Right)
    const livingX = splitX + (W / 2 - balW - splitX) * 0.56;
    addSofaSet(livingX - 0.4, 1.55, sofaMat);
    addDiningTable(livingX + 0.1, -1.35);

    // Modular Kitchen (Rear Center)
    const kX = innerCenterX + innerW * 0.16;
    const kZ = -D / 2 + 0.7;
    addBox(group, 3.4, 0.88, 0.72, kX, 0, kZ, kitchenMat);
    addBox(group, 3.45, 0.08, 0.76, kX, 0.88, kZ, counterMat);
    addBox(group, 0.82, 1.95, 0.75, kX - 1.35, 0, kZ + 0.02, metalMat); // Fridge
    addBox(group, 2.2, 0.88, 0.72, kX + 0.2, 0, kZ + 1.65, kitchenMat); // Island bar
    addBox(group, 2.35, 0.08, 0.88, kX + 0.2, 0.88, kZ + 1.65, counterMat);

    // Master Bedroom (Rear Left)
    addBed(-W / 2 + 2.5, -D * 0.26, 0, duvetBlueMat, true);
    addBox(group, 0.55, 1.95, 2.0, -W / 2 + 0.45, 0, -D * 0.25, woodDarkMat); // Wardrobe

    // Bedroom 2 (Front Left)
    addBed(-W / 2 + 2.5, D * 0.25, Math.PI, duvetSageMat, false);
    addBox(group, 0.55, 1.95, 1.8, -W / 2 + 0.45, 0, D * 0.25, woodDarkMat);

    // En-suite Bathrooms
    for (const bz of [-D * 0.36, D * 0.34]) {
      const bx = -W / 2 + innerW * 0.38;
      addBox(group, 1.2, 0.8, 0.55, bx, 0, bz, counterMat); // Vanity
      addBox(group, 1.0, 2.0, 0.06, bx - 0.55, 0, bz + (bz > 0 ? -0.6 : 0.6), glassMat); // Shower glass
    }

    // Bedroom 3 (or Penthouse Suite 3 + Study/Bed 4)
    if (isPenthouse) {
      addWall(innerW * 0.3, WT, livingX - 0.6, 4.1, H * 0.82);
      addBed(livingX + 1.9, -D * 0.33, 0, duvetWarmMat, false);
      addBed(-W / 2 + 2.5, D * 0.03, Math.PI / 2, duvetWarmMat, false);
      addLabel('Suite 4', livingX + 1.9, -D * 0.33);
    }

    // Private Sky Balcony Furniture + Planters
    const balX = W / 2 - balW / 2;
    addBox(group, 0.95, 0.32, 1.85, balX, 0, 1.8, sofaLightMat);
    addBox(group, 0.95, 0.32, 1.85, balX, 0, -1.8, sofaLightMat);
    addBox(group, 0.58, 0.42, 0.58, balX, 0, 0, woodDarkMat);
    addPlanterBox(balX, D / 2 - 0.48, balW - 0.3, 0.68);
    addPlanterBox(balX, -D / 2 + 0.48, balW - 0.3, 0.68);

    // Floating readable room labels
    addLabel('Master Suite', -W / 2 + 2.6, -D * 0.25);
    addLabel('Bedroom 2', -W / 2 + 2.6, D * 0.25);
    addLabel('Kitchen', kX, kZ + 0.85);
    addLabel('Dining', livingX + 0.1, -1.35);
    addLabel('Living Lounge', livingX - 0.4, 1.65);
    addLabel(isPenthouse ? 'Sky Deck' : 'Balcony', balX, 0.2);
  }

  return { group, disposables };
}

export class FloorPlanViewer {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private resizeObserver: ResizeObserver;
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;

  private layoutGroup: THREE.Group | null = null;
  private layoutDisposables: Array<{ dispose: () => void }> = [];

  private transitioning = false;
  private desiredPos = new THREE.Vector3(14, 15, 16);
  private desiredTarget = new THREE.Vector3(0, 0.4, 0);

  constructor(container: HTMLElement, initialFloor: FloorInfo) {
    this.container = container;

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
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.renderer.setSize(w, h);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0f172a);
    this.scene.fog = null;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = envTarget.texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.2, 200);
    this.camera.position.copy(this.desiredPos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(this.desiredTarget);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.05;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 42;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.transitioning = false;
    });

    // Clean soft studio daylight rig (zero bloom, zero glare)
    const keyLight = new THREE.DirectionalLight(0xfff6e8, 2.2);
    keyLight.position.set(16, 26, 18);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.left = -16;
    keyLight.shadow.camera.right = 16;
    keyLight.shadow.camera.top = 16;
    keyLight.shadow.camera.bottom = -16;
    this.scene.add(keyLight);

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x475569, 0.95);
    this.scene.add(hemi);

    const fill = new THREE.DirectionalLight(0xbfdbfe, 0.7);
    fill.position.set(-14, 10, -12);
    this.scene.add(fill);

    // Subtle matte studio presentation base grid
    const grid = new THREE.GridHelper(36, 18, 0x334155, 0x1e293b);
    grid.position.y = -0.4;
    this.scene.add(grid);

    this.setFloor(initialFloor);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.lastTime = performance.now();
    this.tick();
  }

  public setFloor(info: FloorInfo): void {
    if (this.layoutGroup) {
      this.scene.remove(this.layoutGroup);
      this.layoutGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
      });
      this.layoutDisposables.forEach((d) => d.dispose());
      this.layoutDisposables = [];
      this.layoutGroup = null;
    }

    const built = buildFlatLayout(info);
    this.layoutGroup = built.group;
    this.layoutDisposables = built.disposables;
    this.scene.add(this.layoutGroup);
  }

  public setViewMode(mode: FloorViewMode): void {
    if (mode === 'top') {
      this.desiredPos.set(0, 26, 0.01);
      this.desiredTarget.set(0, 0, 0);
    } else {
      this.desiredPos.set(14, 15, 16);
      this.desiredTarget.set(0, 0.4, 0);
    }
    this.transitioning = true;
  }

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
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

    if (this.transitioning) {
      const lambda = 5.2;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.desiredPos.x, lambda, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.desiredPos.y, lambda, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.desiredPos.z, lambda, dt);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.desiredTarget.x, lambda, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.desiredTarget.y, lambda, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.desiredTarget.z, lambda, dt);

      if (
        this.camera.position.distanceTo(this.desiredPos) < 0.15 &&
        this.controls.target.distanceTo(this.desiredTarget) < 0.15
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
    this.resizeObserver.disconnect();
    this.controls.dispose();
    if (this.layoutGroup) {
      this.layoutGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
      });
      this.layoutDisposables.forEach((d) => d.dispose());
    }
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
