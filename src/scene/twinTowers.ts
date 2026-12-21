import * as THREE from 'three';
import {
  TOWER_DATUM,
  createBandBetweenCurves,
  createGroundedBox,
  createSweptFinGeometry,
  rightCrescentWidth,
  towerLeftCurveX,
  towerLeftOuterX,
  towerRightCurveX,
  towerRoofYAtX,
} from './geometryHelpers';
import { buildFloorInfo, type FloorInfo, type TowerId } from './floorData';
import type { ArchitecturalMaterials } from './materials';
import type { TreePlacement } from './trees';

export interface FloorHitBounds {
  cx: number;
  cy: number;
  cz: number;
  w: number;
  h: number;
  d: number;
}

export interface TwinTowerBuildResult {
  group: THREE.Group;
  terraceTreePlacements: TreePlacement[];
  architecturalLights: THREE.PointLight[];
  floorHitboxes: THREE.Mesh[];
  floorInfos: FloorInfo[];
}

export function buildTwinTowers(mats: ArchitecturalMaterials): TwinTowerBuildResult {
  const group = new THREE.Group();
  group.name = 'TheCrownTwinTowers';

  const terraceTreePlacements: TreePlacement[] = [];
  const architecturalLights: THREE.PointLight[] = [];

  const {
    TOWER_DEPTH_Z,
    GAP_Z,
    PODIUM_HALF_Z,
    REAR_TOWER_OFFSET_X,
    Y_RETAIL_TOP,
    Y_MEZZ_TOP,
    LOWER_FLOORS,
    LOWER_FLOOR_H,
    Y_CLUB_BOT,
    Y_CLUB_TOP,
    UPPER_FLOORS,
    UPPER_FLOOR_H,
    Y_ROOF_LEFT,
    Y_ROOF_RIGHT,
    X_LEFT_OUTER,
    X_FACADE_RIGHT,
  } = TOWER_DATUM;

  const TOWER_CENTERS_Z = [+(GAP_Z / 2 + TOWER_DEPTH_Z / 2), -(GAP_Z / 2 + TOWER_DEPTH_Z / 2)];
  const TOWER_OFFSETS_X = [0, REAR_TOWER_OFFSET_X];

  const addGlassRailing = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    y: number,
    height = 1.15,
    parent: THREE.Object3D = group
  ) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) return;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(len, height, 0.08), mats.balconyGlass);
    rail.position.set((x1 + x2) / 2, y + height / 2, (z1 + z2) / 2);
    rail.rotation.y = -Math.atan2(dz, dx);
    rail.renderOrder = 3;
    parent.add(rail);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.13), mats.darkFrameMetal);
    cap.position.set((x1 + x2) / 2, y + height + 0.03, (z1 + z2) / 2);
    cap.rotation.y = -Math.atan2(dz, dx);
    parent.add(cap);

    const posts = Math.max(0, Math.floor(len / 3.8));
    for (let i = 1; i < posts; i++) {
      const t = i / posts;
      const post = createGroundedBox(0.06, height, 0.08, mats.darkFrameMetal, false, false);
      post.position.set(x1 + dx * t, y, z1 + dz * t);
      parent.add(post);
    }
  };

  // =========================================================================
  // 1. GROUND FLOOR LUXURY RETAIL PODIUM + "THE CROWN" MONUMENT WALL
  // =========================================================================
  const retailGroup = new THREE.Group();
  retailGroup.name = 'RetailPodium';

  const retailMinX = -26.2;
  const retailMaxX = 33.2;
  const retailW = retailMaxX - retailMinX;
  const retailCenterX = (retailMinX + retailMaxX) / 2;

  const retailCore = createGroundedBox(
    retailW - 1.2,
    Y_RETAIL_TOP,
    PODIUM_HALF_Z * 2 - 1.2,
    mats.darkSoffit
  );
  retailCore.position.set(retailCenterX, 0, 0);
  retailGroup.add(retailCore);

  // Deep recessed luxury retail storefronts spanning left ~62% of podium (Image 5!)
  const frontGlassW = 36.8;
  const frontRetailGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(frontGlassW, Y_RETAIL_TOP - 0.5),
    mats.retailGlass
  );
  frontRetailGlass.position.set(-7.2, Y_RETAIL_TOP / 2, PODIUM_HALF_Z - 0.55);
  retailGroup.add(frontRetailGlass);

  const backRetailGlass = frontRetailGlass.clone();
  backRetailGlass.rotation.y = Math.PI;
  backRetailGlass.position.z = -(PODIUM_HALF_Z - 0.55);
  retailGroup.add(backRetailGlass);

  for (let i = 0; i <= 8; i++) {
    const px = -25.4 + i * 4.55;
    for (const zSign of [1, -1]) {
      const pier = createGroundedBox(0.88, Y_RETAIL_TOP, 1.42, mats.whiteRib);
      pier.position.set(px, 0, zSign * (PODIUM_HALF_Z - 0.08));
      retailGroup.add(pier);

      const plinth = createGroundedBox(0.96, 0.34, 1.52, mats.darkFrameMetal, false, false);
      plinth.position.set(px, 0, zSign * (PODIUM_HALF_Z - 0.08));
      retailGroup.add(plinth);

      if (i % 2 === 0) {
        const sconce = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.14), mats.warmTerraceLight);
        sconce.position.set(px, 3.0, zSign * (PODIUM_HALF_Z + 0.66));
        retailGroup.add(sconce);
      }
    }
  }

  // Side (-X) retail glazing
  const sideRetailGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(PODIUM_HALF_Z * 2 - 2.0, Y_RETAIL_TOP - 0.5),
    mats.retailGlass
  );
  sideRetailGlass.rotation.y = -Math.PI / 2;
  sideRetailGlass.position.set(retailMinX + 0.45, Y_RETAIL_TOP / 2, 0);
  retailGroup.add(sideRetailGlass);

  // Grand "THE CROWN" honed stone monument signage wall (right ground section, Image 5!)
  const signWallW = 20.6;
  const signWallH = 5.4;
  const signCenterX = 22.6;
  const signWall = createGroundedBox(signWallW, signWallH, 1.25, mats.darkFrameMetal);
  signWall.position.set(signCenterX, 0.25, PODIUM_HALF_Z - 0.15);
  retailGroup.add(signWall);

  const goldTrimTop = createGroundedBox(signWallW + 0.25, 0.16, 1.38, mats.brushedGold, false, false);
  goldTrimTop.position.set(signCenterX, signWallH + 0.22, PODIUM_HALF_Z - 0.15);
  retailGroup.add(goldTrimTop);

  const crownLogoFront = new THREE.Mesh(
    new THREE.PlaneGeometry(17.2, 4.1),
    mats.crownSignFace
  );
  crownLogoFront.position.set(signCenterX, 3.05, PODIUM_HALF_Z + 0.52);
  retailGroup.add(crownLogoFront);

  const crownLogoEast = new THREE.Mesh(
    new THREE.PlaneGeometry(13.2, 3.3),
    mats.crownSignFace
  );
  crownLogoEast.rotation.y = Math.PI / 2;
  crownLogoEast.position.set(retailMaxX - 0.48, 3.0, 0);
  retailGroup.add(crownLogoEast);

  const signUplightBar = new THREE.Mesh(
    new THREE.BoxGeometry(17.4, 0.14, 0.26),
    mats.warmTerraceLight
  );
  signUplightBar.position.set(signCenterX, 0.28, PODIUM_HALF_Z + 0.65);
  retailGroup.add(signUplightBar);

  // Crisp overhanging canopy fascia slab at Y = Y_RETAIL_TOP
  const retailSlab = createGroundedBox(retailW + 2.0, 0.88, PODIUM_HALF_Z * 2 + 2.0, mats.whiteRib);
  retailSlab.position.set(retailCenterX, Y_RETAIL_TOP, 0);
  retailGroup.add(retailSlab);

  for (const zSign of [1, -1]) {
    const awningLed = new THREE.Mesh(
      new THREE.BoxGeometry(retailW + 0.8, 0.12, 0.24),
      mats.warmTerraceLight
    );
    awningLed.position.set(retailCenterX, Y_RETAIL_TOP - 0.06, zSign * (PODIUM_HALF_Z + 0.55));
    retailGroup.add(awningLed);
  }

  // Sculptural curved white concrete entrance arch on -X / -Z plaza (Image 4!)
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-34.8, 0, -4.6),
    new THREE.Vector3(-34.4, 6.4, -3.5),
    new THREE.Vector3(-30.6, 7.8, 0.5),
    new THREE.Vector3(-26.6, 5.2, 2.2),
  ]);
  const archMesh = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 32, 0.98, 12, false), mats.whiteRib);
  archMesh.scale.set(1, 1, 1.38);
  archMesh.castShadow = true;
  archMesh.receiveShadow = true;
  retailGroup.add(archMesh);

  const lobbySpillLight = new THREE.PointLight(0xffcb80, 0, 34, 1.6);
  lobbySpillLight.position.set(-4.0, 4.5, PODIUM_HALF_Z + 3.2);
  retailGroup.add(lobbySpillLight);
  architecturalLights.push(lobbySpillLight);

  group.add(retailGroup);

  // =========================================================================
  // 2. MEZZANINE PODIUM DECK (Y = 5.8 -> 9.2)
  // =========================================================================
  const mezzW = retailW + 0.6;
  const mezzCore = createGroundedBox(mezzW - 1.2, 2.55, PODIUM_HALF_Z * 2 - 1.2, mats.windowWall);
  mezzCore.position.set(retailCenterX, Y_RETAIL_TOP + 0.85, 0);
  group.add(mezzCore);

  const mezzSlab = createGroundedBox(mezzW + 0.85, 0.72, PODIUM_HALF_Z * 2 + 0.85, mats.whiteRib);
  mezzSlab.position.set(retailCenterX, Y_MEZZ_TOP - 0.35, 0);
  group.add(mezzSlab);

  const mzMaxX = retailMaxX + 0.5;
  const mzMinX = retailMinX - 0.5;
  addGlassRailing(mzMinX, PODIUM_HALF_Z + 0.35, mzMaxX, PODIUM_HALF_Z + 0.35, Y_RETAIL_TOP + 0.88);
  addGlassRailing(mzMinX, -(PODIUM_HALF_Z + 0.35), mzMaxX, -(PODIUM_HALF_Z + 0.35), Y_RETAIL_TOP + 0.88);
  addGlassRailing(mzMaxX, -PODIUM_HALF_Z, mzMaxX, PODIUM_HALF_Z, Y_RETAIL_TOP + 0.88);

  for (const zSign of [1, -1]) {
    const hedgeBox = createGroundedBox(mezzW - 2.0, 0.62, 1.15, mats.hedge, false, true);
    hedgeBox.position.set(retailCenterX, Y_RETAIL_TOP + 0.88, zSign * (PODIUM_HALF_Z - 0.3));
    group.add(hedgeBox);
  }
  for (let x = -23; x <= 31; x += 5.0) {
    terraceTreePlacements.push({ x, y: Y_RETAIL_TOP + 0.96, z: PODIUM_HALF_Z - 0.3, scale: 0.72, variant: 'shrub' });
    terraceTreePlacements.push({ x, y: Y_RETAIL_TOP + 0.96, z: -(PODIUM_HALF_Z - 0.3), scale: 0.72, variant: 'shrub' });
    terraceTreePlacements.push({ x: x + 1.2, y: Y_RETAIL_TOP + 0.92, z: PODIUM_HALF_Z + 0.48, scale: 0.7, variant: 'vine' });
  }

  // =========================================================================
  // 3. LOWER TOWER BLOCK (8 floors, Y = 9.2 -> 33.6, aligned with upper bays!)
  // =========================================================================
  const lowerH = Y_CLUB_BOT - Y_MEZZ_TOP;
  for (let tIdx = 0; tIdx < TOWER_CENTERS_Z.length; tIdx++) {
    const tz = TOWER_CENTERS_Z[tIdx];
    const ox = TOWER_OFFSETS_X[tIdx];

    // Core sits flush from straight left edge X_LEFT_OUTER (-25.8) to right transition (+1.2)
    const lowerW = 26.8;
    const lowerCX = X_LEFT_OUTER + lowerW / 2 + ox;
    const core = createGroundedBox(lowerW, lowerH, TOWER_DEPTH_Z - 0.5, mats.windowWall);
    core.position.set(lowerCX, Y_MEZZ_TOP, tz);
    group.add(core);

    // Crisp vertical cream piers aligned strictly with upper 4 window bays!
    const pillarXs = [-25.6, -21.9, -17.9, -13.9, -9.0, -5.2, -0.8];
    for (const px of pillarXs) {
      for (const zOff of [TOWER_DEPTH_Z / 2 - 0.08, -(TOWER_DEPTH_Z / 2 - 0.08)]) {
        const pil = createGroundedBox(0.92, lowerH, 1.15, mats.creamConcrete);
        pil.position.set(px + ox, Y_MEZZ_TOP, tz + zOff);
        group.add(pil);
      }
    }

    for (let f = 1; f <= LOWER_FLOORS; f++) {
      const fy = Y_MEZZ_TOP + f * LOWER_FLOOR_H;
      const band = createGroundedBox(lowerW + 0.5, 0.42, TOWER_DEPTH_Z + 0.35, mats.whiteRib);
      band.position.set(lowerCX, fy - 0.42, tz);
      group.add(band);
    }

    // Crisp recessed glazing + 8 stacked cantilevered balconies on -X end face (matching Image 4!)
    const lowerLeftGlass = createGroundedBox(0.35, lowerH, TOWER_DEPTH_Z - 0.8, mats.extWindowWall, false, true);
    lowerLeftGlass.position.set(X_LEFT_OUTER + 0.05, Y_MEZZ_TOP, tz);
    group.add(lowerLeftGlass);

    for (let f = 0; f < LOWER_FLOORS; f++) {
      const fy = Y_MEZZ_TOP + f * LOWER_FLOOR_H;
      const balDepth = 1.95;
      const bal = createGroundedBox(balDepth, 0.36, TOWER_DEPTH_Z - 0.5, mats.darkSoffit);
      bal.position.set(X_LEFT_OUTER - balDepth / 2 + 0.15, fy, tz);
      group.add(bal);
      const lip = createGroundedBox(0.28, 0.4, TOWER_DEPTH_Z - 0.35, mats.whiteRib);
      lip.position.set(X_LEFT_OUTER - balDepth + 0.2, fy - 0.02, tz);
      group.add(lip);
      addGlassRailing(
        X_LEFT_OUTER - balDepth + 0.18,
        tz - TOWER_DEPTH_Z / 2 + 0.38,
        X_LEFT_OUTER - balDepth + 0.18,
        tz + TOWER_DEPTH_Z / 2 - 0.38,
        fy + 0.36,
        1.05
      );
    }
  }

  // Warm bronze-taupe central atrium wall recessed cleanly behind the -X sky-bridges
  const lowerLinkWall = createGroundedBox(16.0, lowerH, GAP_Z + 1.0, mats.warmAtriumWall);
  lowerLinkWall.position.set(-10.5, Y_MEZZ_TOP, 0);
  group.add(lowerLinkWall);

  // =========================================================================
  // 4. STEPPED HANGING GARDEN TERRACES WING (6 cascading levels -> Y = 33.8!)
  // =========================================================================
  const steppedLevels = 6;
  const stepH = (Y_CLUB_BOT - Y_MEZZ_TOP) / steppedLevels; // ~4.066m -> lands flush at Y_CLUB_BOT!
  let lastTopY = Y_MEZZ_TOP;
  let lastMaxX = 32.6;

  for (let i = 0; i < steppedLevels; i++) {
    const sy = Y_MEZZ_TOP + i * stepH;
    const maxX = 32.6 - i * 2.15;
    const minX = 0.8;
    const w = maxX - minX;
    const cx = (minX + maxX) / 2;
    const zHalf = PODIUM_HALF_Z - i * 0.1;

    const floorBody = createGroundedBox(w - 1.5, stepH - 0.58, zHalf * 2 - 1.9, mats.windowWall);
    floorBody.position.set(cx - 0.5, sy, 0);
    group.add(floorBody);

    const slab = createGroundedBox(w + 0.85, 0.64, zHalf * 2 + 0.7, mats.whiteRib);
    slab.position.set(cx, sy + stepH - 0.64, 0);
    group.add(slab);

    for (let dx = minX + 3.4; dx < maxX - 1.4; dx += 4.35) {
      for (const zSign of [1, -1]) {
        const col = createGroundedBox(0.56, stepH - 0.6, 0.72, mats.whiteRib);
        col.position.set(dx, sy, zSign * (zHalf - 0.52));
        group.add(col);
      }
    }

    addGlassRailing(minX, zHalf + 0.28, maxX + 0.36, zHalf + 0.28, sy + stepH);
    addGlassRailing(minX, -(zHalf + 0.28), maxX + 0.36, -(zHalf + 0.28), sy + stepH);
    addGlassRailing(maxX + 0.36, -zHalf, maxX + 0.36, zHalf, sy + stepH);

    const planterStripE = createGroundedBox(1.45, 0.54, zHalf * 2 - 1.1, mats.grass, false, true);
    planterStripE.position.set(maxX - 0.82, sy + stepH, 0);
    group.add(planterStripE);

    for (const zSign of [1, -1]) {
      const stripSide = createGroundedBox(w - 2.0, 0.5, 1.05, mats.hedge, false, true);
      stripSide.position.set(cx, sy + stepH, zSign * (zHalf - 0.65));
      group.add(stripSide);
    }

    for (let z = -zHalf + 2.5; z <= zHalf - 2.5; z += 4.1) {
      const idx = Math.abs(Math.round(z + i));
      terraceTreePlacements.push({
        x: maxX - 0.82,
        y: sy + stepH + 0.24,
        z,
        scale: i >= 4 ? 0.94 : 0.78,
        variant: idx % 4 === 0 ? 'frangipani' : idx % 3 === 0 ? 'ornamental' : 'shrub',
      });
      terraceTreePlacements.push({
        x: maxX + 0.25,
        y: sy + stepH - 0.05,
        z: z + 0.8,
        scale: 0.74,
        variant: 'vine',
        rotY: Math.PI / 2,
      });
    }
    for (let x = minX + 4.0; x < maxX - 2.5; x += 5.0) {
      terraceTreePlacements.push({ x, y: sy + stepH + 0.22, z: zHalf - 0.72, scale: 0.74, variant: 'shrub' });
      terraceTreePlacements.push({ x, y: sy + stepH + 0.22, z: -(zHalf - 0.72), scale: 0.74, variant: 'shrub' });
    }

    const coveE = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.1, zHalf * 2 - 0.8),
      mats.warmTerraceLight
    );
    coveE.position.set(maxX + 0.08, sy + stepH - 0.68, 0);
    group.add(coveE);

    lastTopY = sy + stepH;
    lastMaxX = maxX;
  }

  // =========================================================================
  // 5. SIGNATURE CLUBHOUSE DOUBLE-HEIGHT GLASS SKY-BAND (Y = 33.6 -> 38.8)
  //    Flush with straight left tower edge (-25.8) across to +10.2!
  // =========================================================================
  const clubMinX = X_LEFT_OUTER - 0.15;
  const clubMaxX = 11.2;
  const clubW = clubMaxX - clubMinX;
  const clubCX = (clubMinX + clubMaxX) / 2;

  const clubBody = createGroundedBox(
    clubW,
    Y_CLUB_TOP - Y_CLUB_BOT,
    PODIUM_HALF_Z * 2 + 0.9,
    mats.clubhouseGlass
  );
  clubBody.position.set(clubCX, Y_CLUB_BOT, 0);
  group.add(clubBody);

  const clubBotSlab = createGroundedBox(clubW + 0.6, 0.64, PODIUM_HALF_Z * 2 + 1.5, mats.whiteRib);
  clubBotSlab.position.set(clubCX, Y_CLUB_BOT - 0.32, 0);
  group.add(clubBotSlab);

  const clubTopSlab = createGroundedBox(clubW + 0.6, 0.66, PODIUM_HALF_Z * 2 + 1.5, mats.whiteRib);
  clubTopSlab.position.set(clubCX, Y_CLUB_TOP - 0.32, 0);
  group.add(clubTopSlab);

  // Horizontal mid-transom steel bar across the glass clubhouse band
  for (const zSign of [1, -1]) {
    const transom = createGroundedBox(clubW + 0.1, 0.18, 0.28, mats.darkFrameMetal, false, false);
    transom.position.set(clubCX, Y_CLUB_BOT + (Y_CLUB_TOP - Y_CLUB_BOT) * 0.56, zSign * (PODIUM_HALF_Z + 0.52));
    group.add(transom);
  }

  for (let mx = clubMinX + 2.0; mx <= clubMaxX - 1.0; mx += 3.2) {
    for (const zSign of [1, -1]) {
      const m = createGroundedBox(0.22, Y_CLUB_TOP - Y_CLUB_BOT, 0.34, mats.darkFrameMetal);
      m.position.set(mx, Y_CLUB_BOT, zSign * (PODIUM_HALF_Z + 0.52));
      group.add(m);
    }
  }

  // =========================================================================
  // 6. RESORT INFINITY POOL DECK + UPPER LOUNGE TERRACE (aligned to Y_CLUB_TOP!)
  // =========================================================================
  const poolDeckY = lastTopY; // 33.6m (EXACT flush alignment with glass clubhouse!)
  const poolGroup = new THREE.Group();
  poolGroup.name = 'ResortPoolDeck';

  const deckXMin = 10.6;
  const deckXMax = lastMaxX + 2.4;
  const deckW = deckXMax - deckXMin;
  const deckZHalf = PODIUM_HALF_Z + 0.65;

  const deckBase = createGroundedBox(deckW, 0.72, deckZHalf * 2, mats.whiteRib);
  deckBase.position.set((deckXMin + deckXMax) / 2, poolDeckY - 0.72, 0);
  poolGroup.add(deckBase);

  const timberPad = createGroundedBox(deckW - 1.2, 0.16, deckZHalf * 2 - 1.2, mats.woodDeck, false, true);
  timberPad.position.set((deckXMin + deckXMax) / 2, poolDeckY, 0);
  poolGroup.add(timberPad);

  // Recessed glowing turquoise infinity pool with white coping & underwater steps
  const poolW = 10.6;
  const poolD = 7.4;
  const poolX = 16.5;
  const poolZ = 7.6;

  const poolBasinWall = createGroundedBox(poolW + 0.85, 0.54, poolD + 0.85, mats.whiteRib);
  poolBasinWall.position.set(poolX, poolDeckY + 0.06, poolZ);
  poolGroup.add(poolBasinWall);

  const poolTileFloor = createGroundedBox(poolW, 0.12, poolD, mats.poolWall, false, true);
  poolTileFloor.position.set(poolX, poolDeckY + 0.16, poolZ);
  poolGroup.add(poolTileFloor);

  for (let s = 0; s < 3; s++) {
    const step = createGroundedBox(2.0 - s * 0.4, 0.14 + s * 0.1, 1.35, mats.poolWall, false, true);
    step.position.set(poolX - poolW / 2 + 1.05 - s * 0.2, poolDeckY + 0.16, poolZ - poolD / 2 + 0.7);
    poolGroup.add(step);
  }

  for (const pzOff of [-poolD / 2 + 0.08, poolD / 2 - 0.08]) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(poolW - 0.3, 0.12, 0.08),
      mats.poolStripGlow
    );
    strip.position.set(poolX, poolDeckY + 0.46, poolZ + pzOff);
    poolGroup.add(strip);
  }

  const waterGeo = new THREE.PlaneGeometry(poolW - 0.12, poolD - 0.12, 22, 12);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMesh = new THREE.Mesh(waterGeo, mats.poolWater);
  waterMesh.position.set(poolX, poolDeckY + 0.54, poolZ);
  poolGroup.add(waterMesh);

  addGlassRailing(deckXMin, deckZHalf - 0.25, deckXMax - 0.3, deckZHalf - 0.25, poolDeckY + 0.15, 1.25, poolGroup);
  addGlassRailing(deckXMax - 0.3, -deckZHalf + 0.25, deckXMax - 0.3, deckZHalf - 0.25, poolDeckY + 0.15, 1.25, poolGroup);

  const poolLight = new THREE.PointLight(0x22d3ee, 0, 28, 1.4);
  poolLight.position.set(poolX, poolDeckY + 2.4, poolZ);
  poolGroup.add(poolLight);
  architecturalLights.push(poolLight);

  // Teak resort sun loungers & parasols
  for (let i = 0; i < 4; i++) {
    const lx = poolX - 3.6 + i * 2.25;
    const lounger = new THREE.Group();
    const base = createGroundedBox(1.12, 0.18, 2.25, mats.loungerTeak);
    const mattress = createGroundedBox(1.02, 0.14, 2.12, mats.loungerWhite);
    mattress.position.y = 0.18;
    const backrest = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.14, 0.78), mats.loungerWhite);
    backrest.position.set(0, 0.48, -0.78);
    backrest.rotation.x = 0.52;
    lounger.add(base, mattress, backrest);
    lounger.position.set(lx, poolDeckY + 0.16, poolZ + poolD / 2 + 1.85);
    poolGroup.add(lounger);

    if (i % 2 === 0) {
      const table = createGroundedBox(0.55, 0.42, 0.55, mats.loungerTeak);
      table.position.set(lx + 1.1, poolDeckY + 0.16, poolZ + poolD / 2 + 1.5);
      poolGroup.add(table);

      const uPole = createGroundedBox(0.08, 2.65, 0.08, mats.darkFrameMetal);
      uPole.position.set(lx + 1.1, poolDeckY + 0.58, poolZ + poolD / 2 + 1.5);
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.5, 8), mats.umbrellaFabric);
      canopy.position.set(lx + 1.1, poolDeckY + 3.25, poolZ + poolD / 2 + 1.5);
      canopy.castShadow = true;
      poolGroup.add(uPole, canopy);
    }
  }

  // Luxury slatted-wood cantilevered lounge terrace canopy (glowing warm wood ceiling in Image 5!)
  const cabanaBaseX = 16.2;
  const cabanaBaseZ = -5.8;
  for (const cx of [-4.4, 4.4]) {
    for (const cz of [-4.6, 4.6]) {
      const col = createGroundedBox(0.36, Y_CLUB_TOP - poolDeckY, 0.36, mats.darkFrameMetal);
      col.position.set(cabanaBaseX + cx, poolDeckY + 0.16, cabanaBaseZ + cz);
      poolGroup.add(col);
    }
  }
  const cabanaRoof = createGroundedBox(10.8, 0.45, 10.6, mats.whiteRib);
  cabanaRoof.position.set(cabanaBaseX, Y_CLUB_TOP - 0.18, cabanaBaseZ);
  poolGroup.add(cabanaRoof);

  const woodCeilingGlow = new THREE.Mesh(new THREE.PlaneGeometry(9.8, 9.6), mats.warmTerraceLight);
  woodCeilingGlow.rotation.x = Math.PI / 2;
  woodCeilingGlow.position.set(cabanaBaseX, Y_CLUB_TOP - 0.22, cabanaBaseZ);
  poolGroup.add(woodCeilingGlow);

  // Warm timber cantilevered overhang extending right over the front edge for Image 5!
  const frontLoungeCanopy = createGroundedBox(8.8, 0.48, 8.2, mats.whiteRib);
  frontLoungeCanopy.position.set(11.4, Y_CLUB_TOP - 0.12, 10.2);
  poolGroup.add(frontLoungeCanopy);

  const frontLoungeSoffit = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 7.2), mats.loungerTeak);
  frontLoungeSoffit.rotation.x = Math.PI / 2;
  frontLoungeSoffit.position.set(11.4, Y_CLUB_TOP - 0.16, 10.2);
  poolGroup.add(frontLoungeSoffit);

  const loungeWarmGlow = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.14, 0.28), mats.warmTerraceLight);
  loungeWarmGlow.position.set(11.4, Y_CLUB_TOP - 0.22, 13.6);
  poolGroup.add(loungeWarmGlow);

  const deckAmberLight = new THREE.PointLight(0xffbe68, 0, 32, 1.4);
  deckAmberLight.position.set(11.4, Y_CLUB_TOP - 1.2, 10.5);
  poolGroup.add(deckAmberLight);
  architecturalLights.push(deckAmberLight);

  // Upper crisp white terrace block (Y = 38.8 -> 43.2) where BOTH sweeping right buttresses land!
  const upperBoxH = 4.4;
  const upperTerraceBlock = createGroundedBox(18.2, upperBoxH, PODIUM_HALF_Z * 2 - 2.4, mats.whiteRib);
  upperTerraceBlock.position.set(6.2, Y_CLUB_TOP, 0);
  poolGroup.add(upperTerraceBlock);

  // Subtle recessed dark window bay inside upper terrace block facing +Z
  const upperTerraceWin = createGroundedBox(10.8, upperBoxH - 0.85, 0.4, mats.windowWall, false, true);
  upperTerraceWin.position.set(5.4, Y_CLUB_TOP + 0.1, PODIUM_HALF_Z - 1.15);
  poolGroup.add(upperTerraceWin);

  addGlassRailing(-2.8, PODIUM_HALF_Z - 1.25, 15.2, PODIUM_HALF_Z - 1.25, Y_CLUB_TOP + upperBoxH, 1.15, poolGroup);
  addGlassRailing(15.2, -PODIUM_HALF_Z + 1.25, 15.2, PODIUM_HALF_Z - 1.25, Y_CLUB_TOP + upperBoxH, 1.15, poolGroup);

  // Sloped lush green turf ramp behind TowerFront right buttress (Images 1 & 3!)
  const greenRoofShape = new THREE.Shape();
  greenRoofShape.moveTo(0, 0);
  greenRoofShape.lineTo(8.5, 0);
  greenRoofShape.lineTo(0, 2.8);
  greenRoofShape.closePath();
  const rampGeo = new THREE.ExtrudeGeometry(greenRoofShape, { depth: 11.2, bevelEnabled: false });
  rampGeo.translate(0, 0, -5.6);
  const greenRamp = new THREE.Mesh(rampGeo, mats.grass);
  greenRamp.position.set(2.2, Y_CLUB_TOP + upperBoxH, 4.2);
  greenRamp.receiveShadow = true;
  poolGroup.add(greenRamp);

  // Lush rooftop & deck tropical landscaping matching Image 5 silhouette!
  terraceTreePlacements.push(
    { x: 13.8, y: Y_CLUB_TOP + upperBoxH + 0.1, z: 12.2, scale: 1.04, variant: 'broadleaf' },
    { x: 9.8, y: Y_CLUB_TOP + upperBoxH + 0.1, z: 12.8, scale: 0.92, variant: 'frangipani' },
    { x: 5.5, y: Y_CLUB_TOP + upperBoxH + 0.1, z: 13.0, scale: 0.86, variant: 'shrub' },
    { x: 15.4, y: Y_CLUB_TOP + 0.25, z: 12.6, scale: 0.96, variant: 'frangipani' },
    { x: 18.8, y: Y_CLUB_TOP + 0.25, z: 12.0, scale: 0.86, variant: 'ornamental' },
    { x: 19.6, y: poolDeckY + 0.2, z: 12.2, scale: 1.02, variant: 'palm' },
    { x: 20.0, y: poolDeckY + 0.2, z: 4.5, scale: 0.92, variant: 'palm' },
    { x: 18.6, y: poolDeckY + 0.2, z: -11.5, scale: 1.05, variant: 'broadleaf' },
    { x: 12.8, y: poolDeckY + 0.2, z: -12.0, scale: 0.96, variant: 'frangipani' }
  );

  group.add(poolGroup);

  // =========================================================================
  // 7. THE TWIN SCULPTURAL CURVED TOWERS (Exact Copy of Image 5 Side Profile!)
  // =========================================================================
  const sampleCurve = (
    fn: (y: number) => number,
    yMin: number,
    yMax: number,
    steps = 48
  ): Array<[number, number]> => {
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= steps; i++) {
      const y = yMin + ((yMax - yMin) * i) / steps;
      pts.push([fn(y), y]);
    }
    return pts;
  };

  // Sample exact matching vertical intervals
  const leftOuterPts = sampleCurve(towerLeftOuterX, Y_CLUB_TOP, Y_ROOF_LEFT, 44);
  const leftBladePts = sampleCurve(towerLeftCurveX, Y_CLUB_TOP, Y_ROOF_LEFT, 48);
  const facadeRightPts = sampleCurve(() => X_FACADE_RIGHT, Y_CLUB_TOP, Y_ROOF_RIGHT, 44);
  const rightOuterPts = sampleCurve(towerRightCurveX, Y_CLUB_TOP, Y_ROOF_RIGHT, 52);
  const rightButtressPts = sampleCurve(towerRightCurveX, 34.4, Y_ROOF_RIGHT, 56);
  const rightCrescentOuterPts = rightOuterPts.map(([x, y]): [number, number] => [
    x + rightCrescentWidth(y),
    y,
  ]);

  // Sculpted SOLID variable-width architectural layers (matching Image 5 1:1!)
  const leftDarkCrescentGeo = createBandBetweenCurves(leftOuterPts, leftBladePts, TOWER_DEPTH_Z - 0.35, false);
  const leftBladeGeo = createSweptFinGeometry(leftBladePts, 0.92, TOWER_DEPTH_Z + 0.22, +1);
  const rightSolidWhiteCheekGeo = createBandBetweenCurves(facadeRightPts, rightOuterPts, TOWER_DEPTH_Z + 0.14, true);
  const rightDarkCrescentGeo = createBandBetweenCurves(rightOuterPts, rightCrescentOuterPts, TOWER_DEPTH_Z - 0.45, false);
  const rightOuterButtressFinGeo = createSweptFinGeometry(rightButtressPts, 1.05, TOWER_DEPTH_Z + 0.16, -1);

  // Sloped dark charcoal cornice shell across top edge (left peak -> taller right peak!)
  const buildRoofSlopeCap = () => {
    const capShape = new THREE.Shape();
    const steps = 28;
    const xL = X_LEFT_OUTER - 0.1;
    const xR = towerRightCurveX(Y_ROOF_RIGHT) + rightCrescentWidth(Y_ROOF_RIGHT) - 0.15;
    for (let i = 0; i <= steps; i++) {
      const x = THREE.MathUtils.lerp(xL, xR, i / steps);
      const y = towerRoofYAtX(x) + 0.95;
      if (i === 0) capShape.moveTo(x, y);
      else capShape.lineTo(x, y);
    }
    for (let i = steps; i >= 0; i--) {
      const x = THREE.MathUtils.lerp(xL, xR, i / steps);
      const y = towerRoofYAtX(x) - 1.15;
      capShape.lineTo(x, y);
    }
    capShape.closePath();
    const geo = new THREE.ExtrudeGeometry(capShape, {
      depth: TOWER_DEPTH_Z - 0.25,
      bevelEnabled: false,
    });
    geo.translate(0, 0, -(TOWER_DEPTH_Z - 0.25) / 2);
    return geo;
  };
  const roofSlopeCapGeo = buildRoofSlopeCap();

  // Warm champagne-gold linear LED grazing tubes tracing BOTH sweeping curved blades (Image 5!)
  const makeWarmLedTube = (pts: Array<[number, number]>, offsetX: number, z: number): THREE.Mesh => {
    const v3 = pts.map(([x, y]) => new THREE.Vector3(x + offsetX, y, z));
    const curve = new THREE.CatmullRomCurve3(v3);
    const geo = new THREE.TubeGeometry(curve, 52, 0.16, 6, false);
    return new THREE.Mesh(geo, mats.warmRibLed);
  };

  // Recessed glazed window core clipped cleanly inside curved tower boundaries
  const windowCoreShape = new THREE.Shape();
  for (let i = 0; i < leftBladePts.length; i++) {
    const [x, y] = leftBladePts[i];
    if (i === 0) windowCoreShape.moveTo(x + 0.4, y);
    else windowCoreShape.lineTo(x + 0.4, y);
  }
  const topSteps = 16;
  const topRightX = X_FACADE_RIGHT + 0.2;
  const topLeftX = towerLeftCurveX(Y_ROOF_LEFT) + 0.4;
  for (let i = 0; i <= topSteps; i++) {
    const x = THREE.MathUtils.lerp(topLeftX, topRightX, i / topSteps);
    windowCoreShape.lineTo(x, towerRoofYAtX(x) - 0.7);
  }
  windowCoreShape.lineTo(X_FACADE_RIGHT + 0.2, Y_CLUB_TOP);
  windowCoreShape.closePath();

  const windowCoreGeo = new THREE.ExtrudeGeometry(windowCoreShape, {
    depth: TOWER_DEPTH_Z - 0.95,
    bevelEnabled: false,
  });
  windowCoreGeo.translate(0, 0, -(TOWER_DEPTH_Z - 0.95) / 2);

  // Sloped backlit arched rooftop pergola crown (cool ice-blue-white ribs matching Image 5!)
  const buildRoofPergolaCrown = (tz: number) => {
    const crownGroup = new THREE.Group();
    const xL = towerLeftCurveX(Y_ROOF_LEFT) + 0.6;
    const xR = towerRightCurveX(Y_ROOF_RIGHT) - 0.2;
    const span = xR - xL;

    const archSample = (t: number) => {
      const x = xL + t * span;
      const baseRoof = towerRoofYAtX(x) + 0.65;
      const archLift = Math.sin(t * Math.PI) * 3.1;
      return { x, baseRoof, y: baseRoof + archLift };
    };

    for (const zOff of [-TOWER_DEPTH_Z / 2 + 0.6, -2.0, 2.0, TOWER_DEPTH_Z / 2 - 0.6]) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 24; i++) {
        const { x, y } = archSample(i / 24);
        pts.push(new THREE.Vector3(x, y, tz + zOff));
      }
      const c = new THREE.CatmullRomCurve3(pts);
      const beam = new THREE.Mesh(
        new THREE.TubeGeometry(c, 28, Math.abs(zOff) > 4 ? 0.22 : 0.13, 6, false),
        mats.crownPergolaMetal
      );
      crownGroup.add(beam);
    }

    // Translucent cool-blue backlit curved canopy membrane matching Image 5
    const canopyGeo = new THREE.BufferGeometry();
    const segs = 22;
    const positions: number[] = [];
    const indices: number[] = [];
    const zMin = tz - TOWER_DEPTH_Z / 2 + 0.6;
    const zMax = tz + TOWER_DEPTH_Z / 2 - 0.6;
    for (let i = 0; i <= segs; i++) {
      const { x, y } = archSample(i / segs);
      positions.push(x, y - 0.08, zMin, x, y - 0.08, zMax);
      if (i < segs) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    canopyGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    canopyGeo.setIndex(indices);
    canopyGeo.computeVertexNormals();
    crownGroup.add(new THREE.Mesh(canopyGeo, mats.crownPergolaGlow));

    // Dense backlit vertical louver fins sloping across crown
    for (let i = 1; i < 24; i++) {
      const { x, baseRoof, y } = archSample(i / 24);
      const h = Math.max(0.25, y - baseRoof);
      for (const zSign of [1, -1]) {
        const louver = createGroundedBox(0.14, h, 0.2, mats.ribLedStrip, false, false);
        louver.position.set(x, baseRoof, tz + zSign * (TOWER_DEPTH_Z / 2 - 0.62));
        crownGroup.add(louver);
      }
    }

    return crownGroup;
  };

  // Signature rounded white halo roof arch looping over taller +X balcony stack ONLY (Images 1, 3, 5!)
  const buildRightHaloArch = (edgeX: number, tz: number) => {
    const zHalf = TOWER_DEPTH_Z / 2 - 0.48;
    const baseY = Y_ROOF_RIGHT + 0.35;
    const pts = [
      new THREE.Vector3(edgeX - 0.4, baseY - 0.6, tz - zHalf),
      new THREE.Vector3(edgeX + 0.15, baseY + 3.8, tz - zHalf + 0.22),
      new THREE.Vector3(edgeX + 0.35, baseY + 5.6, tz - zHalf * 0.42),
      new THREE.Vector3(edgeX + 0.35, baseY + 5.95, tz),
      new THREE.Vector3(edgeX + 0.35, baseY + 5.6, tz + zHalf * 0.42),
      new THREE.Vector3(edgeX + 0.15, baseY + 3.8, tz + zHalf - 0.22),
      new THREE.Vector3(edgeX - 0.4, baseY - 0.6, tz + zHalf),
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.54, 12, false), mats.whiteRib);
    tube.castShadow = true;

    const ledTube = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.14, 6, false), mats.warmRibLed);
    ledTube.position.x = 0.44;

    const archGrp = new THREE.Group();
    archGrp.add(tube, ledTube);
    return archGrp;
  };

  // Build both twin towers (TowerRear staggered +7.4m in X to match Image 5 exact perspective!)
  for (let tIdx = 0; tIdx < TOWER_CENTERS_Z.length; tIdx++) {
    const tz = TOWER_CENTERS_Z[tIdx];
    const ox = TOWER_OFFSETS_X[tIdx];
    const towerGrp = new THREE.Group();
    towerGrp.name = tIdx === 0 ? 'TowerFront' : 'TowerRear';
    towerGrp.position.x = ox;

    // 1. Recessed glazed -X end facade + crisp dark concave shear cheeks on front/rear faces ONLY
    //    (eliminates the solid blank black -X wall while keeping Image 5's crisp crescent silhouette!)
    const leftCrescent = new THREE.Mesh(leftDarkCrescentGeo, mats.darkCrescent);
    leftCrescent.position.z = tz;
    leftCrescent.castShadow = true;
    leftCrescent.receiveShadow = true;
    towerGrp.add(leftCrescent);

    const leftEndWallGlass = createGroundedBox(
      0.42,
      Y_ROOF_LEFT - Y_CLUB_TOP - 0.4,
      TOWER_DEPTH_Z - 0.9,
      mats.extWindowWall,
      false,
      true
    );
    leftEndWallGlass.position.set(X_LEFT_OUTER - 0.08, Y_CLUB_TOP, tz);
    towerGrp.add(leftEndWallGlass);

    // 2. Window core (exact 4-bay recessed glazing block)
    const windowCore = new THREE.Mesh(windowCoreGeo, mats.extWindowWall);
    windowCore.position.z = tz;
    windowCore.receiveShadow = true;
    towerGrp.add(windowCore);

    // 3. Broad smooth solid alabaster white right cheek wall (EXACT Image 5 silhouette!)
    const rightWhiteCheek = new THREE.Mesh(rightSolidWhiteCheekGeo, mats.whiteRib);
    rightWhiteCheek.position.z = tz;
    rightWhiteCheek.castShadow = true;
    rightWhiteCheek.receiveShadow = true;
    towerGrp.add(rightWhiteCheek);

    // 4. Sweeping outer right dark charcoal concave crescent behind balcony stack
    const rightCrescent = new THREE.Mesh(rightDarkCrescentGeo, mats.darkCrescent);
    rightCrescent.position.z = tz;
    rightCrescent.castShadow = true;
    rightCrescent.receiveShadow = true;
    towerGrp.add(rightCrescent);

    // 5. Crisp diagonal flying-buttress lower horizontal struts (Image 2!)
    for (let bf = 0; bf < 3; bf++) {
      const by = 34.4 + bf * 2.1;
      const bx = towerRightCurveX(by);
      const strut = createGroundedBox(4.2, 0.62, TOWER_DEPTH_Z - 0.35, mats.whiteRib);
      strut.position.set(bx - 2.0, by, tz);
      towerGrp.add(strut);
    }

    // 6. Sloped dark charcoal roofline cornice cap
    const roofCap = new THREE.Mesh(roofSlopeCapGeo, mats.darkCrescent);
    roofCap.position.z = tz;
    towerGrp.add(roofCap);

    // 7. Front & Rear sculptural blades, warm champagne LED tubes, 4-bay vertical piers & recessed balconies
    for (const zSign of [1, -1]) {
      const faceZ = tz + zSign * (TOWER_DEPTH_Z / 2 - 0.08);

      const lBlade = new THREE.Mesh(leftBladeGeo, mats.whiteRib);
      lBlade.position.z = tz;
      lBlade.castShadow = true;
      lBlade.receiveShadow = true;
      towerGrp.add(lBlade);

      const rButtress = new THREE.Mesh(rightOuterButtressFinGeo, mats.whiteRib);
      rButtress.position.z = tz;
      towerGrp.add(rButtress);

      // Warm champagne-gold linear LED contour tubes along BOTH sweeping curves (Image 5!)
      const lLed = makeWarmLedTube(leftBladePts, -0.08, faceZ + zSign * 0.24);
      const rLed = makeWarmLedTube(rightOuterPts, 0.14, faceZ + zSign * 0.24);
      towerGrp.add(lLed, rLed);

      // Crisp 4-bay vertical cream-white architectural piers clipped cleanly to roof slope!
      const pierXs = [-21.6, -17.6, -13.6, -9.2, -5.4];
      for (const px of pierXs) {
        const topY = towerRoofYAtX(px) - 0.65;
        const pierH = Math.max(2, topY - Y_CLUB_TOP);
        const pier = createGroundedBox(0.72, pierH, 0.85, mats.whiteRib);
        pier.position.set(px, Y_CLUB_TOP, faceZ + zSign * 0.04);
        towerGrp.add(pier);
      }

      // Recessed deep central balcony slot floor ledges + dark shadow drip reveals across all 22 floors!
      for (let f = 1; f <= UPPER_FLOORS; f++) {
        const fy = Y_CLUB_TOP + f * UPPER_FLOOR_H;
        const xL = towerLeftCurveX(fy) + 0.72;
        const xR = X_FACADE_RIGHT;
        if (fy > towerRoofYAtX(xL) - 0.8) continue;
        const span = Math.max(3, xR - xL);
        const slabLine = createGroundedBox(span, 0.34, 0.66, mats.creamConcrete, false, true);
        slabLine.position.set((xL + xR) / 2, fy - 0.34, faceZ + zSign * 0.08);
        towerGrp.add(slabLine);

        // Deep projecting white slab inside central recessed balcony slot (Bay 3: -13.6..-9.2)
        if (fy <= towerRoofYAtX(-11.4) - 0.9) {
          const slotBal = createGroundedBox(4.3, 0.3, 1.05, mats.whiteRib, false, true);
          slotBal.position.set(-11.4, fy - 0.3, faceZ + zSign * 0.25);
          towerGrp.add(slotBal);

          const slotRail = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.92, 0.08), mats.balconyGlass);
          slotRail.position.set(-11.4, fy + 0.48, faceZ + zSign * 0.7);
          towerGrp.add(slotRail);
        }
      }
    }

    // 8. 22 Stacked cantilevered corner BALCONIES along +X sweeping edge (exact Image 5!)
    for (let f = 0; f <= UPPER_FLOORS; f++) {
      const fy = Y_CLUB_TOP + f * UPPER_FLOOR_H;
      if (fy > Y_ROOF_RIGHT + 0.3) continue;
      const rx = towerRightCurveX(fy) + rightCrescentWidth(fy) * 0.72;
      const balDepth = 2.68;

      const balSlab = createGroundedBox(balDepth, 0.4, TOWER_DEPTH_Z - 0.28, mats.darkSoffit);
      balSlab.position.set(rx + balDepth / 2 - 0.3, fy - 0.1, tz);
      towerGrp.add(balSlab);

      const balLip = createGroundedBox(0.32, 0.44, TOWER_DEPTH_Z - 0.14, mats.whiteRib);
      balLip.position.set(rx + balDepth - 0.34, fy - 0.12, tz);
      towerGrp.add(balLip);

      const edgeX = rx + balDepth - 0.32;
      const zMin = tz - TOWER_DEPTH_Z / 2 + 0.32;
      const zMax = tz + TOWER_DEPTH_Z / 2 - 0.32;
      addGlassRailing(edgeX, zMin, edgeX, zMax, fy + 0.3, 1.15, towerGrp);
      addGlassRailing(rx - 0.25, zMin, edgeX, zMin, fy + 0.3, 1.15, towerGrp);
      addGlassRailing(rx - 0.25, zMax, edgeX, zMax, fy + 0.3, 1.15, towerGrp);

      if (f % 3 === 1) {
        const downlight = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.08, 2.2),
          mats.warmTerraceLight
        );
        downlight.position.set(rx + 1.1, fy - 0.13, tz);
        towerGrp.add(downlight);
      }

      if (f === UPPER_FLOORS || f === UPPER_FLOORS - 1) {
        terraceTreePlacements.push({
          x: ox + edgeX - 0.85,
          y: fy + 0.34,
          z: tz + (f % 2 === 0 ? 3.2 : -3.2),
          scale: f === UPPER_FLOORS ? 0.96 : 0.7,
          variant: f === UPPER_FLOORS ? 'frangipani' : 'shrub',
        });
      }
    }

    // 8b. 22 Stacked cantilevered corner BALCONIES along -X straight edge (exact match to Image 4!)
    for (let f = 0; f <= UPPER_FLOORS; f++) {
      const fy = Y_CLUB_TOP + f * UPPER_FLOOR_H;
      if (fy > Y_ROOF_LEFT + 0.1) continue;
      const lx = X_LEFT_OUTER;
      const balDepth = 1.95;

      const balSlab = createGroundedBox(balDepth, 0.38, TOWER_DEPTH_Z - 0.55, mats.darkSoffit);
      balSlab.position.set(lx - balDepth / 2 + 0.15, fy - 0.1, tz);
      towerGrp.add(balSlab);

      const balLip = createGroundedBox(0.3, 0.42, TOWER_DEPTH_Z - 0.4, mats.whiteRib);
      balLip.position.set(lx - balDepth + 0.2, fy - 0.12, tz);
      towerGrp.add(balLip);

      const edgeX = lx - balDepth + 0.18;
      const zMin = tz - TOWER_DEPTH_Z / 2 + 0.42;
      const zMax = tz + TOWER_DEPTH_Z / 2 - 0.42;
      addGlassRailing(edgeX, zMin, edgeX, zMax, fy + 0.3, 1.12, towerGrp);
      addGlassRailing(lx + 0.1, zMin, edgeX, zMin, fy + 0.3, 1.12, towerGrp);
      addGlassRailing(lx + 0.1, zMax, edgeX, zMax, fy + 0.3, 1.12, towerGrp);

      if (f % 4 === 1) {
        const downlight = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 0.08, 2.0),
          mats.warmTerraceLight
        );
        downlight.position.set(lx - 0.9, fy - 0.13, tz);
        towerGrp.add(downlight);
      }
    }

    // 9. Backlit sloped arched roof pergola crown + SINGLE iconic white halo arch on +X peak!
    towerGrp.add(buildRoofPergolaCrown(tz));
    const rightPeakEdge = towerRightCurveX(Y_ROOF_RIGHT) + rightCrescentWidth(Y_ROOF_RIGHT) + 1.8;
    towerGrp.add(buildRightHaloArch(rightPeakEdge, tz));

    const crownGlowLight = new THREE.PointLight(0x9ecaff, 0, 38, 1.45);
    crownGlowLight.position.set(-12.0, Y_ROOF_RIGHT + 3.2, tz);
    towerGrp.add(crownGlowLight);
    architecturalLights.push(crownGlowLight);

    group.add(towerGrp);
  }

  // =========================================================================
  // 8. FIVE SLANTED ATRIUM SKY-BRIDGES (-X gap, centered cleanly straight across!)
  // =========================================================================
  const bridgeHeights = [22.0, 46.0, 60.5, 75.0, 89.5];
  for (const by of bridgeHeights) {
    const bx = X_LEFT_OUTER - 0.95;
    const portalW = 6.2;
    const portalH = 7.4;

    const frameShape = new THREE.Shape();
    frameShape.moveTo(-portalW / 2, -portalH / 2);
    frameShape.lineTo(portalW / 2, -portalH / 2 + 0.72);
    frameShape.lineTo(portalW / 2 - 0.32, portalH / 2);
    frameShape.lineTo(-portalW / 2 + 0.32, portalH / 2 - 0.72);
    frameShape.closePath();

    const hole = new THREE.Path();
    hole.moveTo(-portalW / 2 + 1.05, -portalH / 2 + 1.05);
    hole.lineTo(portalW / 2 - 1.05, -portalH / 2 + 1.55);
    hole.lineTo(portalW / 2 - 1.2, portalH / 2 - 1.05);
    hole.lineTo(-portalW / 2 + 1.2, portalH / 2 - 1.55);
    hole.closePath();
    frameShape.holes.push(hole);

    const bGeo = new THREE.ExtrudeGeometry(frameShape, {
      depth: 2.1,
      bevelEnabled: true,
      bevelSize: 0.16,
      bevelThickness: 0.16,
      bevelSegments: 2,
    });
    bGeo.rotateY(Math.PI / 2);
    bGeo.translate(-1.05, 0, 0);

    const bridgeGrp = new THREE.Group();
    const bridgeFrame = new THREE.Mesh(bGeo, mats.whiteRib);
    bridgeFrame.scale.set(1, 1, 1.38);
    bridgeFrame.castShadow = true;
    bridgeFrame.receiveShadow = true;
    bridgeGrp.add(bridgeFrame);

    const glassBox = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.4, 5.4), mats.balconyGlass);
    bridgeGrp.add(glassBox);

    const soffitLed = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 5.8), mats.warmTerraceLight);
    soffitLed.position.y = -2.15;
    bridgeGrp.add(soffitLed);

    bridgeGrp.position.set(bx, by, 0);
    group.add(bridgeGrp);
  }

  // =========================================================================
  // 9. INTERACTIVE PER-FLOOR HITBOXES (Floors 1–31 on BOTH Towers A & B!)
  // =========================================================================
  const floorHitboxes: THREE.Mesh[] = [];
  const floorInfos: FloorInfo[] = [];
  const hitboxMat = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const addFloorHitbox = (
    tower: TowerId,
    floorNumber: number,
    minX: number,
    maxX: number,
    yBottom: number,
    yTop: number,
    cz: number,
    depthZ: number
  ) => {
    const info = buildFloorInfo(tower, floorNumber, yBottom, yTop);
    const w = maxX - minX;
    const h = yTop - yBottom;
    const cx = (minX + maxX) / 2;
    const cy = (yBottom + yTop) / 2;
    const bounds: FloorHitBounds = { cx, cy, cz, w, h, d: depthZ };

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, depthZ), hitboxMat);
    mesh.position.set(cx, cy, cz);
    mesh.userData.floorInfo = info;
    mesh.userData.bounds = bounds;
    group.add(mesh);

    floorHitboxes.push(mesh);
    floorInfos.push(info);
  };

  for (let tIdx = 0; tIdx < TOWER_CENTERS_Z.length; tIdx++) {
    const tower: TowerId = tIdx === 0 ? 'A' : 'B';
    const tz = TOWER_CENTERS_Z[tIdx];

    // Lower residential floors 1–8
    for (let f = 1; f <= LOWER_FLOORS; f++) {
      const yBottom = Y_MEZZ_TOP + (f - 1) * LOWER_FLOOR_H;
      const yTop = yBottom + LOWER_FLOOR_H;
      addFloorHitbox(tower, f, X_LEFT_OUTER - 2.0, 1.4, yBottom, yTop, tz, TOWER_DEPTH_Z + 1.0);
    }

    // Double-height Glass Clubhouse floor 9
    addFloorHitbox(
      tower,
      9,
      X_LEFT_OUTER - 0.35,
      11.4,
      Y_CLUB_BOT,
      Y_CLUB_TOP,
      tz,
      TOWER_DEPTH_Z + 1.8
    );

    // Upper signature & penthouse floors 10–31 (22 floors)
    for (let i = 0; i < UPPER_FLOORS; i++) {
      const floorNumber = 10 + i;
      const yBottom = Y_CLUB_TOP + i * UPPER_FLOOR_H;
      const yTop = Math.min(Y_ROOF_RIGHT, yBottom + UPPER_FLOOR_H);
      const yMid = (yBottom + yTop) / 2;
      const maxX = towerRightCurveX(yMid) + rightCrescentWidth(yMid) + 2.55;
      addFloorHitbox(
        tower,
        floorNumber,
        X_LEFT_OUTER - 2.0,
        maxX,
        yBottom,
        yTop,
        tz,
        TOWER_DEPTH_Z + 0.9
      );
    }
  }

  return { group, terraceTreePlacements, architecturalLights, floorHitboxes, floorInfos };
}
