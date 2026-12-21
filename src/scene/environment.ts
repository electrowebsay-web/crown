import * as THREE from 'three';
import { createGroundedBox } from './geometryHelpers';
import type { ArchitecturalMaterials } from './materials';
import type { TreePlacement } from './trees';

export interface MovingVehicle {
  group: THREE.Group;
  axis: 'x' | 'z';
  direction: 1 | -1;
  speed: number;
  boundMin: number;
  boundMax: number;
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
}

export interface EnvironmentBuildResult {
  group: THREE.Group;
  groundTreePlacements: TreePlacement[];
  vehicles: MovingVehicle[];
  skyMaterial: THREE.ShaderMaterial;
  stars: THREE.Points;
  streetLights: THREE.PointLight[];
  dispose: () => void;
}

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createCar(
  colorHex: number,
  mats: ArchitecturalMaterials,
  isSuv: boolean,
  withBeams = true
): {
  group: THREE.Group;
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
} {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.24,
    metalness: 0.68,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x181a1f,
    roughness: 0.88,
    metalness: 0.05,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xd4dde8,
    roughness: 0.2,
    metalness: 0.88,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: new THREE.Color(0xfff0be),
    emissiveIntensity: 0.2,
    toneMapped: false,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: new THREE.Color(0xef4444),
    emissiveIntensity: 0.2,
    toneMapped: false,
  });

  const len = isSuv ? 4.7 : 4.35;
  const wid = isSuv ? 2.02 : 1.9;
  const chassisH = isSuv ? 0.74 : 0.58;
  const cabinH = isSuv ? 0.78 : 0.58;
  const cabinL = isSuv ? 2.75 : 2.18;

  const chassis = createGroundedBox(len, chassisH, wid, bodyMat);
  chassis.position.y = 0.34;
  g.add(chassis);

  const cabin = createGroundedBox(cabinL, cabinH, wid - 0.16, bodyMat);
  cabin.position.set(isSuv ? -0.35 : -0.15, 0.34 + chassisH, 0);
  g.add(cabin);

  const glass = createGroundedBox(
    cabinL + 0.04,
    cabinH - 0.16,
    wid - 0.08,
    mats.darkFrameMetal,
    false,
    false
  );
  glass.position.set(isSuv ? -0.35 : -0.15, 0.34 + chassisH + 0.04, 0);
  g.add(glass);

  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 12);
  wheelGeo.rotateX(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.28, 8);
  rimGeo.rotateX(Math.PI / 2);

  for (const wx of [-len * 0.32, len * 0.32]) {
    for (const wz of [-wid * 0.48, wid * 0.48]) {
      const tire = new THREE.Mesh(wheelGeo, tireMat);
      tire.position.set(wx, 0.36, wz);
      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.position.set(wx, 0.36, wz);
      g.add(tire, rim);
    }
  }

  for (const lz of [-wid * 0.34, wid * 0.34]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.38), headlightMat);
    hl.position.set(len / 2 + 0.02, 0.68, lz);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.44), taillightMat);
    tl.position.set(-len / 2 - 0.02, 0.72, lz);
    g.add(hl, tl);
  }

  // Subtle additive ground headlight projection beam at dusk/night
  if (withBeams) {
    const beamGeo = new THREE.PlaneGeometry(7.2, 2.8);
    beamGeo.rotateX(-Math.PI / 2);
    const beam = new THREE.Mesh(beamGeo, mats.headlightBeam);
    beam.position.set(len / 2 + 3.6, 0.09, 0);
    g.add(beam);
  }

  return { group: g, headlightMat, taillightMat };
}

export function buildEnvironment(mats: ArchitecturalMaterials): EnvironmentBuildResult {
  const group = new THREE.Group();
  group.name = 'UrbanEnvironment';

  const groundTreePlacements: TreePlacement[] = [];
  const vehicles: MovingVehicle[] = [];
  const streetLights: THREE.PointLight[] = [];
  const extraMaterials: THREE.Material[] = [];
  const rand = seeded(9900);

  // =========================================================================
  // 1. VAST NATURAL GROUND PLANE & LANDSCAPED SITE PLAZA
  // =========================================================================
  const worldGroundGeo = new THREE.PlaneGeometry(960, 960);
  worldGroundGeo.rotateX(-Math.PI / 2);
  const worldGround = new THREE.Mesh(worldGroundGeo, mats.worldGrass);
  worldGround.position.y = -0.18;
  worldGround.receiveShadow = true;
  group.add(worldGround);

  const plazaSlab = createGroundedBox(74, 0.22, 46, mats.sidewalk, false, true);
  plazaSlab.position.set(2.0, -0.14, 0);
  group.add(plazaSlab);

  const shadowGeo = new THREE.PlaneGeometry(96, 64);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMesh = new THREE.Mesh(shadowGeo, mats.contactShadow);
  shadowMesh.position.set(2.5, 0.09, 0);
  group.add(shadowMesh);

  // Lush manicured lawns directly framing and cradling the twin towers (trimmed cleanly to road curbs)
  const westPark = createGroundedBox(46, 0.16, 48, mats.grass, false, true);
  westPark.position.set(-59, -0.11, -3);
  group.add(westPark);

  const northPark = createGroundedBox(90, 0.16, 43, mats.grass, false, true);
  northPark.position.set(-6, -0.11, -43.5);
  group.add(northPark);

  const northApronLawn = createGroundedBox(74, 0.08, 6.2, mats.grass, false, true);
  northApronLawn.position.set(2.0, 0.05, -20.2);
  group.add(northApronLawn);

  const westApronLawn = createGroundedBox(4.0, 0.08, 42, mats.grass, false, true);
  westApronLawn.position.set(-34.6, 0.05, -1);
  group.add(westApronLawn);

  const eastApronLawn = createGroundedBox(3.8, 0.08, 42, mats.grass, false, true);
  eastApronLawn.position.set(37.9, 0.05, -1);
  group.add(eastApronLawn);

  // Front verge & shrub-bed emerald lawn strips (keeping retail driveway & THE CROWN sign clear)
  const frontShrubLawn = createGroundedBox(62, 0.08, 2.2, mats.grass, false, true);
  frontShrubLawn.position.set(3, 0.05, 17.5);
  group.add(frontShrubLawn);

  const frontCurbLawn = createGroundedBox(70, 0.08, 2.0, mats.grass, false, true);
  frontCurbLawn.position.set(2, 0.05, 22.0);
  group.add(frontCurbLawn);

  const eastParkLawn = createGroundedBox(58, 0.14, 86, mats.grass, false, true);
  eastParkLawn.position.set(102, -0.1, -22);
  group.add(eastParkLawn);

  const eastNorthLawn = createGroundedBox(58, 0.14, 38, mats.grass, false, true);
  eastNorthLawn.position.set(102, -0.1, -98);
  group.add(eastNorthLawn);

  const southParkLawn = createGroundedBox(190, 0.14, 24, mats.grass, false, true);
  southParkLawn.position.set(-56, -0.1, 57.5);
  group.add(southParkLawn);

  // =========================================================================
  // 2. CROSSROADS AVENUES + HIGHWAY MEDIAN BARRIERS (Image 3 exact layout!)
  // =========================================================================
  const mainRoad = createGroundedBox(560, 0.08, 15.8, mats.asphalt, false, true);
  mainRoad.position.set(0, -0.06, 31.8);
  group.add(mainRoad);

  const crossRoad = createGroundedBox(17.5, 0.08, 560, mats.asphalt, false, true);
  crossRoad.position.set(49.2, -0.06, 0);
  group.add(crossRoad);

  const eastHighway = createGroundedBox(11.0, 0.16, 560, mats.asphalt, false, true);
  eastHighway.position.set(66.5, 0.0, 0);
  group.add(eastHighway);

  const rearRoad = createGroundedBox(480, 0.08, 11.2, mats.asphalt, false, true);
  rearRoad.position.set(0, -0.06, -72);
  group.add(rearRoad);

  const lanePaintMat = new THREE.MeshStandardMaterial({
    color: 0xe8ecf0,
    roughness: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  extraMaterials.push(lanePaintMat);

  const medianMat = new THREE.MeshStandardMaterial({
    color: 0xa2a09a,
    roughness: 0.84,
  });
  extraMaterials.push(medianMat);

  const barrierMat = new THREE.MeshStandardMaterial({
    color: 0xd6a674,
    roughness: 0.75,
    metalness: 0.08,
  });
  extraMaterials.push(barrierMat);

  for (let x = -190; x <= 190; x += 8) {
    if (x > 36 && x < 74) continue;
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.24), lanePaintMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, 0.04, 31.8);
    group.add(dash);
  }
  for (let z = -190; z <= 190; z += 8) {
    if (z > 20 && z < 44) continue;
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 3.8), lanePaintMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(49.2, 0.04, z);
    group.add(dash);

    const hDash = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 3.8), lanePaintMat);
    hDash.rotation.x = -Math.PI / 2;
    hDash.position.set(66.5, 0.17, z);
    group.add(hDash);
  }

  // Highway concrete jersey barrier dividing local cross road & expressway (Image 3!)
  const medianBarrier = createGroundedBox(1.1, 1.05, 520, barrierMat, true, true);
  medianBarrier.position.set(59.6, 0.0, 0);
  group.add(medianBarrier);

  // Zebra crosswalk at main intersection
  for (let i = 0; i < 6; i++) {
    const zStripe = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.92), lanePaintMat);
    zStripe.rotation.x = -Math.PI / 2;
    zStripe.position.set(37.6, 0.04, 26.8 + i * 2.0);
    group.add(zStripe);
  }

  const curbNorth = createGroundedBox(72, 0.22, 1.1, medianMat, false, true);
  curbNorth.position.set(3, -0.02, 23.6);
  group.add(curbNorth);

  const curbEast = createGroundedBox(1.1, 0.22, 46, medianMat, false, true);
  curbEast.position.set(40.1, -0.02, 0);
  group.add(curbEast);

  const southSidewalk = createGroundedBox(360, 0.22, 6.2, mats.sidewalk, false, true);
  southSidewalk.position.set(0, -0.1, 42.6);
  group.add(southSidewalk);

  // =========================================================================
  // 3. ARCHITECTURAL STREET LAMPS
  // =========================================================================
  const addStreetLamp = (
    x: number,
    z: number,
    armDirX: number,
    armDirZ: number,
    withLight: boolean
  ) => {
    const lg = new THREE.Group();
    const pole = createGroundedBox(0.18, 7.0, 0.18, mats.darkFrameMetal, true, false);
    lg.add(pole);

    const arm = createGroundedBox(
      Math.abs(armDirX) * 2.0 + 0.2,
      0.16,
      Math.abs(armDirZ) * 2.0 + 0.2,
      mats.darkFrameMetal,
      false,
      false
    );
    arm.position.set(armDirX * 0.95, 6.85, armDirZ * 0.95);
    lg.add(arm);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 0.42), mats.streetLampGlow);
    head.position.set(armDirX * 1.85, 6.76, armDirZ * 1.85);
    lg.add(head);

    lg.position.set(x, 0.04, z);
    group.add(lg);

    if (withLight) {
      const pt = new THREE.PointLight(0xffb866, 0, 28, 1.5);
      pt.position.set(x + armDirX * 1.85, 6.2, z + armDirZ * 1.85);
      group.add(pt);
      streetLights.push(pt);
    }
  };

  for (let x = -48; x <= 32; x += 20) {
    addStreetLamp(x, 22.8, 0, 1, x === -28 || x === 12);
    addStreetLamp(x + 10, 40.8, 0, -1, false);
  }
  for (let z = -36; z <= 14; z += 22) {
    addStreetLamp(39.4, z, 1, 0, z === -14);
    addStreetLamp(59.6, z + 10, -1, 0, false);
  }

  // =========================================================================
  // 4. DENSE TEXTURED TREES & URBAN GREEN BELT
  // =========================================================================
  for (let x = -32; x <= 34; x += 13) {
    if (x > 14 && x < 29) continue; // Keep "THE CROWN" signage crystal clear!
    groundTreePlacements.push({
      x,
      y: 0.05,
      z: 20.6,
      scale: 0.96 + rand() * 0.24,
      variant: 'broadleaf',
    });
  }
  for (let x = -78; x <= 84; x += 13) {
    if (x > 38 && x < 74) continue;
    groundTreePlacements.push({
      x,
      y: 0.05,
      z: 45.2,
      scale: 1.18 + rand() * 0.36,
      variant: x % 3 === 0 ? 'frangipani' : 'broadleaf',
    });
  }
  for (let z = -46; z <= 20; z += 11) {
    groundTreePlacements.push({
      x: 37.8,
      y: 0.05,
      z,
      scale: 0.92 + rand() * 0.28,
      variant: z > -10 ? 'palm' : 'broadleaf',
    });
    groundTreePlacements.push({
      x: 75.5,
      y: 0.05,
      z: z + 4,
      scale: 1.2 + rand() * 0.34,
      variant: 'broadleaf',
    });
  }
  // Lush west grove & courtyard accent frangipani trees (Image 4!)
  for (let i = 0; i < 24; i++) {
    groundTreePlacements.push({
      x: -36 - rand() * 38,
      y: 0.0,
      z: -26 + rand() * 48,
      scale: 1.12 + rand() * 0.48,
      variant: i % 6 === 0 ? 'palm' : i % 5 === 0 ? 'frangipani' : 'broadleaf',
    });
  }
  // Dense rear canopy park (Image 3 green neighborhood backdrop!)
  for (let i = 0; i < 42; i++) {
    groundTreePlacements.push({
      x: -62 + rand() * 102,
      y: 0.0,
      z: -24 - rand() * 42,
      scale: 1.22 + rand() * 0.58,
      variant: 'broadleaf',
    });
  }
  // Outer neighborhood foliage belt
  for (let i = 0; i < 52; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 78 + rand() * 78;
    const tx = Math.cos(angle) * dist;
    const tz = Math.sin(angle) * dist;
    if (tz > 22 && tz < 44) continue;
    if (tx > 37 && tx < 74) continue;
    groundTreePlacements.push({
      x: tx,
      y: 0,
      z: tz,
      scale: 1.38 + rand() * 0.68,
      variant: 'broadleaf',
    });
  }
  for (let x = -24; x <= 32; x += 5.5) {
    groundTreePlacements.push({ x, y: 0.08, z: 17.6, scale: 0.75, variant: 'shrub' });
  }

  // =========================================================================
  // 5. LUXURY PARKED & MOVING VEHICLES (with headlight beams!)
  // =========================================================================
  const carColors = [0xf8fafc, 0x1e293b, 0x94a3b8, 0xd8d8dc, 0x475569, 0x7c2d12, 0x0f172a];

  const parkedSpots: Array<[number, number, number, number, boolean]> = [
    [-21, 19.6, 0, 0xf8fafc, true],
    [-12, 19.6, 0, 0xd4d4d8, false],
    [16, 19.6, 0, 0x1e293b, true],
    [-31, 6, Math.PI / 2, 0xf1f5f9, true],
  ];
  for (const [px, pz, rot, col, suv] of parkedSpots) {
    const c = createCar(col, mats, suv, false);
    c.group.position.set(px, 0.08, pz);
    c.group.rotation.y = rot;
    c.headlightMat.emissiveIntensity = 0.06;
    group.add(c.group);
  }

  const roadTraffic: Array<{
    axis: 'x' | 'z';
    lanePos: number;
    startPos: number;
    dir: 1 | -1;
    speed: number;
    color: number;
    suv: boolean;
  }> = [
    { axis: 'x', lanePos: 28.4, startPos: -45, dir: 1, speed: 9.8, color: carColors[0], suv: false },
    { axis: 'x', lanePos: 28.4, startPos: 12, dir: 1, speed: 8.4, color: carColors[2], suv: true },
    { axis: 'x', lanePos: 35.2, startPos: 58, dir: -1, speed: 10.6, color: carColors[1], suv: false },
    { axis: 'x', lanePos: 35.2, startPos: -14, dir: -1, speed: 9.2, color: carColors[3], suv: true },
    { axis: 'z', lanePos: 45.6, startPos: -68, dir: 1, speed: 11.4, color: carColors[4], suv: false },
    { axis: 'z', lanePos: 52.8, startPos: 48, dir: -1, speed: 10.2, color: carColors[0], suv: true },
    { axis: 'z', lanePos: 64.2, startPos: -32, dir: 1, speed: 15.5, color: carColors[6], suv: false },
    { axis: 'z', lanePos: 69.2, startPos: 74, dir: -1, speed: 14.5, color: carColors[0], suv: true },
  ];

  for (const v of roadTraffic) {
    const c = createCar(v.color, mats, v.suv, true);
    const yBase = v.lanePos > 60 ? 0.16 : 0.04;
    if (v.axis === 'x') {
      c.group.position.set(v.startPos, yBase, v.lanePos);
      c.group.rotation.y = v.dir === 1 ? 0 : Math.PI;
    } else {
      c.group.position.set(v.lanePos, yBase, v.startPos);
      c.group.rotation.y = v.dir === 1 ? -Math.PI / 2 : Math.PI / 2;
    }
    group.add(c.group);
    vehicles.push({
      group: c.group,
      axis: v.axis,
      direction: v.dir,
      speed: v.speed,
      boundMin: -120,
      boundMax: 120,
      headlightMat: c.headlightMat,
      taillightMat: c.taillightMat,
    });
  }

  // =========================================================================
  // 6. SURROUNDING NEIGHBORHOOD & SKYLINE WITH ROOFTOP PARAPETS/HVAC
  // =========================================================================
  const cityGroup = new THREE.Group();
  cityGroup.name = 'NeighborhoodSkyline';

  const scaleBoxUVs = (
    geo: THREE.BoxGeometry,
    bw: number,
    bh: number,
    bd: number,
    tileW: number,
    tileH: number
  ) => {
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    const faces: Array<[number, number]> = [
      [bd, bh], // +X
      [bd, bh], // -X
      [bw, bd], // +Y
      [bw, bd], // -Y
      [bw, bh], // +Z
      [bw, bh], // -Z
    ];
    for (let f = 0; f < 6; f++) {
      const rx = Math.max(0.5, faces[f][0] / tileW);
      const ry = Math.max(0.5, faces[f][1] / tileH);
      for (let v = 0; v < 4; v++) {
        const idx = f * 4 + v;
        uv.setXY(idx, uv.getX(idx) * rx, uv.getY(idx) * ry);
      }
    }
    uv.needsUpdate = true;
  };

  const facadeStyles = [
    { mat: mats.cityTower, trim: mats.creamConcrete, plinth: mats.taupeCore, tileW: 22, tileH: 26 },
    { mat: mats.cityTowerGlass, trim: mats.darkFrameMetal, plinth: mats.darkCrescent, tileW: 24, tileH: 30 },
    { mat: mats.cityTowerWarm, trim: mats.creamConcrete, plinth: mats.warmAtriumWall, tileW: 19, tileH: 24 },
  ];

  const addDetailedCityBlock = (
    bx: number,
    bz: number,
    bw: number,
    bh: number,
    bd: number,
    rot = 0,
    styleIdx = 0
  ) => {
    const style = facadeStyles[styleIdx % facadeStyles.length];
    const blk = new THREE.Group();

    // Ground-floor architectural lobby podium & cornice
    const podiumH = Math.min(4.2, bh * 0.24);
    const podium = createGroundedBox(bw + 1.1, podiumH, bd + 1.1, style.plinth, false, true);
    blk.add(podium);
    const podiumBand = createGroundedBox(bw + 1.5, 0.45, bd + 1.5, style.trim, false, true);
    podiumBand.position.y = podiumH;
    blk.add(podiumBand);

    // UV-scaled main tower body so windows stay crisp & true-to-scale
    const bodyH = Math.max(4, bh - podiumH);
    const bodyGeo = new THREE.BoxGeometry(bw, bodyH, bd);
    scaleBoxUVs(bodyGeo, bw, bodyH, bd, style.tileW, style.tileH);
    const body = new THREE.Mesh(bodyGeo, style.mat);
    body.position.y = podiumH + bodyH / 2;
    body.receiveShadow = true;
    blk.add(body);

    // Architectural corner pilasters / vertical edge fins
    const finSize = Math.max(0.55, Math.min(1.05, Math.min(bw, bd) * 0.045));
    const finGeo = new THREE.BoxGeometry(finSize, bodyH + 0.4, finSize);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const fin = new THREE.Mesh(finGeo, style.trim);
        fin.position.set(sx * (bw / 2 + finSize * 0.08), podiumH + bodyH / 2, sz * (bd / 2 + finSize * 0.08));
        blk.add(fin);
      }
    }

    // Subtle mid-height cornice ledge on taller towers
    if (bh >= 24) {
      const midBand = createGroundedBox(bw + 0.65, 0.42, bd + 0.65, style.trim, false, true);
      midBand.position.y = podiumH + bodyH * 0.52;
      blk.add(midBand);
    }

    // Recessed dark rooftop deck + crisp 4-sided parapet wall
    const roofDeck = createGroundedBox(bw, 0.25, bd, mats.darkSoffit, false, true);
    roofDeck.position.y = bh;
    blk.add(roofDeck);

    const pH = 1.05;
    const pT = 0.55;
    const pN = createGroundedBox(bw + 0.4, pH, pT, style.trim, false, true);
    pN.position.set(0, bh, -bd / 2);
    const pS = createGroundedBox(bw + 0.4, pH, pT, style.trim, false, true);
    pS.position.set(0, bh, bd / 2);
    const pW = createGroundedBox(pT, pH, bd, style.trim, false, true);
    pW.position.set(-bw / 2, bh, 0);
    const pE = createGroundedBox(pT, pH, bd, style.trim, false, true);
    pE.position.set(bw / 2, bh, 0);
    blk.add(pN, pS, pW, pE);

    // Stepped upper setback pavilion on taller blocks
    let topY = bh + 0.25;
    if (bh >= 17) {
      const sbW = bw * 0.74;
      const sbD = bd * 0.74;
      const sbH = Math.min(5.0, Math.max(3.4, bh * 0.14));
      const sbGeo = new THREE.BoxGeometry(sbW, sbH, sbD);
      scaleBoxUVs(sbGeo, sbW, sbH, sbD, style.tileW, style.tileH);
      const sbMesh = new THREE.Mesh(sbGeo, style.mat);
      sbMesh.position.y = topY + sbH / 2;
      blk.add(sbMesh);
      const sbCap = createGroundedBox(sbW + 0.6, 0.48, sbD + 0.6, style.trim, false, true);
      sbCap.position.y = topY + sbH;
      blk.add(sbCap);
      topY += sbH + 0.48;
    }

    // Rooftop mechanical penthouse + secondary cooling unit
    const hvac = createGroundedBox(bw * 0.28, 2.6, bd * 0.26, mats.darkSoffit, false, false);
    hvac.position.set(-bw * 0.1, topY, -bd * 0.08);
    blk.add(hvac);
    const coolingUnit = createGroundedBox(bw * 0.16, 1.5, bd * 0.18, mats.taupeCore, false, false);
    coolingUnit.position.set(bw * 0.16, topY, bd * 0.12);
    blk.add(coolingUnit);

    blk.position.set(bx, 0, bz);
    blk.rotation.y = rot;
    cityGroup.add(blk);
  };

  // Prominent neighboring mid-rise & curtain-wall buildings flanking The Crown
  addDetailedCityBlock(94, -30, 26, 21, 36, 0, 1);
  addDetailedCityBlock(96, -82, 22, 16, 24, 0.04, 2);
  addDetailedCityBlock(98, 12, 20, 15, 22, -0.02, 0);
  addDetailedCityBlock(-92, -32, 24, 24, 30, 0.03, 0);
  addDetailedCityBlock(-96, -86, 26, 19, 28, -0.04, 2);
  addDetailedCityBlock(-36, -102, 30, 22, 22, 0, 1);
  addDetailedCityBlock(18, -106, 24, 18, 20, 0.05, 0);

  const ringCount = 52;
  for (let i = 0; i < ringCount; i++) {
    const angle = (i / ringCount) * Math.PI * 2 + (rand() - 0.5) * 0.1;
    const dist = 122 + rand() * 148;
    const bx = Math.cos(angle) * dist;
    const bz = Math.sin(angle) * dist;

    if (bz > 18 && bz < 48) continue;
    if (bx > 36 && bx < 76) continue;

    const bw = 14 + rand() * 18;
    const bd = 14 + rand() * 18;
    const bh = dist > 168 ? 24 + rand() * 44 : 13 + rand() * 20;
    addDetailedCityBlock(bx, bz, bw, bh, bd, (rand() - 0.5) * 0.28, i % 3);
  }
  group.add(cityGroup);

  // =========================================================================
  // 7. ENHANCED SKY DOME SHADER WITH DRIFTING WISPY CLOUDS
  // =========================================================================
  const skyGeo = new THREE.SphereGeometry(490, 36, 24);
  const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenithColor: { value: new THREE.Color(0x2462a6) },
      uMidColor: { value: new THREE.Color(0x6e9ec9) },
      uHorizonColor: { value: new THREE.Color(0xf2bfa0) },
      uSunDir: { value: new THREE.Vector3(0.6, 0.25, 0.7).normalize() },
      uSunGlowColor: { value: new THREE.Color(0xffb56b) },
      uSunGlowStrength: { value: 0.7 },
      uTime: { value: 0.0 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uZenithColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunGlowColor;
      uniform float uSunGlowStrength;
      uniform float uTime;
      varying vec3 vWorldPos;

      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.3, h));
        col = mix(col, uZenithColor, smoothstep(0.24, 0.88, h));

        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        col += uSunGlowColor * pow(sunDot, 7.0) * uSunGlowStrength * 0.58;
        col += uSunGlowColor * pow(sunDot, 140.0) * uSunGlowStrength * 1.5;

        // Soft drifting multi-octave cirrus cloud ribbons
        float drift = uTime * 0.008;
        float c1 = sin((dir.x + drift) * 8.0 + dir.z * 5.0) * cos(dir.z * 7.0 - (dir.x + drift) * 4.0);
        float c2 = sin((dir.x - drift * 0.5) * 16.0 - dir.z * 11.0) * 0.5;
        float cloud = clamp((c1 + c2) * 0.5 + 0.14, 0.0, 1.0);
        float cloudMask = smoothstep(0.03, 0.18, h) * (1.0 - smoothstep(0.32, 0.68, h));
        vec3 cloudCol = mix(uHorizonColor * 1.12, uSunGlowColor * 1.08, pow(sunDot, 2.0) * 0.6);
        col = mix(col, cloudCol, cloud * cloudMask * 0.24);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMaterial);
  group.add(skyDome);

  // Subtle starfield visible during Twilight & Night
  const starCount = 520;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = 0.08 + Math.acos(rand() * 0.92);
    const r = 430;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r + 35;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xe8eef8,
    size: 1.9,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  group.add(stars);

  return {
    group,
    groundTreePlacements,
    vehicles,
    skyMaterial,
    stars,
    streetLights,
    dispose: () => {
      extraMaterials.forEach((m) => m.dispose());
      starGeo.dispose();
      starMat.dispose();
      skyMaterial.dispose();
    },
  };
}
