import * as THREE from 'three';
import type { ArchitecturalMaterials } from './materials';

export interface TreePlacement {
  x: number;
  y: number;
  z: number;
  scale?: number;
  variant?: 'broadleaf' | 'ornamental' | 'frangipani' | 'palm' | 'shrub' | 'vine';
  rotY?: number;
}

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * High-detail instanced botanical landscaping system:
 * - Multi-branching broadleaf canopy trees with root flare + 18 textured leaf cards
 * - Flowering frangipani/plumeria hero terrace trees with cream blossoms (Image 2!)
 * - Tropical curved palms with arched cutout fronds
 * - Terrace shrubs & trailing cascading slab-edge vines
 */
export function buildTexturedTrees(
  placements: TreePlacement[],
  mats: ArchitecturalMaterials
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'TexturedTreesAndFoliage';

  const rand = seeded(4242);

  const broadleaf = placements.filter((p) => (p.variant ?? 'broadleaf') === 'broadleaf');
  const ornamental = placements.filter((p) => p.variant === 'ornamental');
  const frangipani = placements.filter((p) => p.variant === 'frangipani');
  const palms = placements.filter((p) => p.variant === 'palm');
  const shrubs = placements.filter((p) => p.variant === 'shrub');
  const vines = placements.filter((p) => p.variant === 'vine');

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  // Golden/twilight natural botanical palette (zero neon plastic green)
  const leafPalette = [
    new THREE.Color(0x88b860),
    new THREE.Color(0x6c9d4c),
    new THREE.Color(0x9bc46a),
    new THREE.Color(0x58863e),
    new THREE.Color(0x7ca64e),
    new THREE.Color(0xb8bd68), // golden sunlit autumn-olive tip
  ];

  const createCardGeo = (w: number, h: number): THREE.BufferGeometry => {
    const geo = new THREE.PlaneGeometry(w, h, 2, 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      pos.setZ(i, -(x * x + y * y) * 0.14);
    }
    geo.computeVertexNormals();
    return geo;
  };

  // --- 1. Broadleaf, Ornamental & Flowering Frangipani Trees ---
  const buildCanopyGroup = (
    list: Array<TreePlacement & { isOrn: boolean; isBlossom: boolean }>,
    cardMat: THREE.Material
  ) => {
    if (list.length === 0) return;

    // Flared organic trunk base + tapered column
    const trunkGeo = new THREE.CylinderGeometry(0.14, 0.38, 3.8, 8, 2);
    trunkGeo.translate(0, 1.9, 0);
    const trunkInst = new THREE.InstancedMesh(trunkGeo, mats.bark, list.length);
    trunkInst.castShadow = true;
    trunkInst.receiveShadow = true;

    // 4 diverging organic secondary limbs
    const limbGeo = new THREE.CylinderGeometry(0.055, 0.14, 2.5, 6, 1);
    limbGeo.translate(0, 1.25, 0);
    const limbInst = new THREE.InstancedMesh(limbGeo, mats.bark, list.length * 4);
    limbInst.castShadow = false;
    limbInst.receiveShadow = true;

    // Dense layered curved leaf-cluster cards (18 per broadleaf, 12 per ornamental/frangipani)
    const cardsPerTree = 18;
    const cardGeo = createCardGeo(2.95, 2.85);
    const cardInst = new THREE.InstancedMesh(cardGeo, cardMat, list.length * cardsPerTree);
    cardInst.castShadow = true;
    cardInst.receiveShadow = true;

    let limbIdx = 0;
    let cardIdx = 0;

    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const baseScale = p.scale ?? 1;
      const heightFactor = p.isOrn || p.isBlossom ? 0.68 : 1.0 + (rand() - 0.5) * 0.24;
      const spreadFactor = p.isOrn || p.isBlossom ? 0.92 : 1.08 + (rand() - 0.5) * 0.24;
      const rotY = p.rotY ?? rand() * Math.PI * 2;

      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set((rand() - 0.5) * 0.06, rotY, (rand() - 0.5) * 0.06);
      dummy.scale.set(
        baseScale * (0.9 + rand() * 0.18),
        baseScale * heightFactor,
        baseScale * (0.9 + rand() * 0.18)
      );
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      for (let b = 0; b < 4; b++) {
        const bAngle = rotY + (b * Math.PI * 2) / 4 + (rand() - 0.5) * 0.38;
        const tilt = 0.5 + rand() * 0.32;
        dummy.position.set(
          p.x + Math.cos(bAngle) * 0.1 * baseScale,
          p.y + 2.4 * baseScale * heightFactor,
          p.z + Math.sin(bAngle) * 0.1 * baseScale
        );
        dummy.rotation.set(Math.sin(bAngle) * tilt, bAngle, -Math.cos(bAngle) * tilt);
        dummy.scale.setScalar(baseScale * (0.72 + rand() * 0.24));
        dummy.updateMatrix();
        limbInst.setMatrixAt(limbIdx++, dummy.matrix);
      }

      const crownCenterY = p.y + (p.isOrn || p.isBlossom ? 2.65 : 4.15) * baseScale * heightFactor;
      const crownRadius = (p.isOrn || p.isBlossom ? 1.25 : 2.05) * baseScale * spreadFactor;
      const activeCards = p.isOrn || p.isBlossom ? 13 : cardsPerTree;

      for (let c = 0; c < cardsPerTree; c++) {
        if (c >= activeCards) {
          dummy.position.set(0, -500, 0);
          dummy.scale.setScalar(0.001);
          dummy.updateMatrix();
          cardInst.setMatrixAt(cardIdx, dummy.matrix);
          cardInst.setColorAt(cardIdx, leafPalette[0]);
          cardIdx++;
          continue;
        }
        const phi = rand() * Math.PI * 2;
        const elev = (rand() - 0.25) * 1.18;
        const rad = crownRadius * (0.24 + Math.sqrt(rand()) * 0.72);
        dummy.position.set(
          p.x + Math.cos(phi) * Math.cos(elev) * rad,
          crownCenterY + Math.sin(elev) * crownRadius * 0.62,
          p.z + Math.sin(phi) * Math.cos(elev) * rad
        );
        dummy.rotation.set(
          (rand() - 0.5) * 1.6,
          rand() * Math.PI * 2,
          (rand() - 0.5) * 1.6
        );
        const s = baseScale * (p.isOrn || p.isBlossom ? 0.72 : 0.98) * (0.76 + rand() * 0.52);
        dummy.scale.set(s, s * (0.85 + rand() * 0.28), s);
        dummy.updateMatrix();
        cardInst.setMatrixAt(cardIdx, dummy.matrix);

        if (p.isBlossom) {
          color.setRGB(0.95 + rand() * 0.05, 0.95 + rand() * 0.05, 0.9 + rand() * 0.08);
          if (elev < -0.1) color.multiplyScalar(0.78);
        } else {
          color.copy(leafPalette[Math.floor(rand() * leafPalette.length)]);
          color.multiplyScalar(elev > 0.2 ? 1.14 : elev < -0.15 ? 0.7 : 0.95);
        }
        cardInst.setColorAt(cardIdx, color);
        cardIdx++;
      }
    }

    trunkInst.instanceMatrix.needsUpdate = true;
    limbInst.instanceMatrix.needsUpdate = true;
    cardInst.instanceMatrix.needsUpdate = true;
    if (cardInst.instanceColor) cardInst.instanceColor.needsUpdate = true;
    trunkInst.computeBoundingSphere();
    limbInst.computeBoundingSphere();
    cardInst.computeBoundingSphere();

    group.add(trunkInst, limbInst, cardInst);
  };

  buildCanopyGroup(
    [
      ...broadleaf.map((p) => ({ ...p, isOrn: false, isBlossom: false })),
      ...ornamental.map((p) => ({ ...p, isOrn: true, isBlossom: false })),
    ],
    mats.leafCluster
  );
  buildCanopyGroup(
    frangipani.map((p) => ({ ...p, isOrn: true, isBlossom: true })),
    mats.blossomCluster
  );

  // --- 2. Tropical Palms (poolside & corner avenues) ---
  if (palms.length > 0) {
    const pTrunkGeo = new THREE.CylinderGeometry(0.11, 0.26, 5.6, 8, 5);
    const ptPos = pTrunkGeo.attributes.position;
    for (let i = 0; i < ptPos.count; i++) {
      const y = ptPos.getY(i) + 2.8;
      const t = THREE.MathUtils.clamp(y / 5.6, 0, 1);
      ptPos.setX(i, ptPos.getX(i) + t * t * 0.62);
      ptPos.setY(i, y);
    }
    pTrunkGeo.computeVertexNormals();

    const pTrunkInst = new THREE.InstancedMesh(pTrunkGeo, mats.bark, palms.length);
    pTrunkInst.castShadow = true;
    pTrunkInst.receiveShadow = true;

    const frondsPerPalm = 12;
    const frondGeo = new THREE.PlaneGeometry(1.18, 2.9, 1, 5);
    frondGeo.translate(0, 1.45, 0);
    const fp = frondGeo.attributes.position;
    for (let i = 0; i < fp.count; i++) {
      const y = fp.getY(i);
      const t = THREE.MathUtils.clamp(y / 2.9, 0, 1);
      fp.setZ(i, Math.pow(t, 1.72) * 1.22);
      fp.setY(i, y - Math.pow(t, 2.2) * 0.98);
    }
    frondGeo.computeVertexNormals();

    const frondInst = new THREE.InstancedMesh(
      frondGeo,
      mats.palmFrond,
      palms.length * frondsPerPalm
    );
    frondInst.castShadow = true;
    frondInst.receiveShadow = true;

    let fIdx = 0;
    for (let i = 0; i < palms.length; i++) {
      const p = palms[i];
      const s = p.scale ?? 1;
      const rotY = p.rotY ?? rand() * Math.PI * 2;
      const lean = 0.62 * s;

      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, rotY, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      pTrunkInst.setMatrixAt(i, dummy.matrix);

      const topX = p.x + Math.cos(rotY) * lean;
      const topZ = p.z - Math.sin(rotY) * lean;
      const topY = p.y + 5.45 * s;

      for (let f = 0; f < frondsPerPalm; f++) {
        const angle = (f * Math.PI * 2) / frondsPerPalm + (rand() - 0.5) * 0.22;
        const droop = f % 2 === 0 ? 0.54 : 0.94;
        dummy.position.set(topX, topY, topZ);
        dummy.rotation.order = 'YXZ';
        dummy.rotation.set(droop, angle, (rand() - 0.5) * 0.14);
        dummy.scale.setScalar(s * (0.86 + rand() * 0.28));
        dummy.updateMatrix();
        frondInst.setMatrixAt(fIdx, dummy.matrix);
        color.copy(leafPalette[Math.floor(rand() * 4)]);
        color.multiplyScalar(f % 2 === 0 ? 1.1 : 0.85);
        frondInst.setColorAt(fIdx, color);
        fIdx++;
      }
      dummy.rotation.order = 'XYZ';
    }

    pTrunkInst.instanceMatrix.needsUpdate = true;
    frondInst.instanceMatrix.needsUpdate = true;
    if (frondInst.instanceColor) frondInst.instanceColor.needsUpdate = true;
    pTrunkInst.computeBoundingSphere();
    frondInst.computeBoundingSphere();
    group.add(pTrunkInst, frondInst);
  }

  // --- 3. Manicured Shrubs & Cascading Hanging Terrace Vines ---
  const buildCardSprigs = (list: TreePlacement[], w: number, h: number, yShift: number, cards: number) => {
    if (list.length === 0) return;
    const sCardGeo = createCardGeo(w, h);
    sCardGeo.translate(0, yShift, 0);
    const sInst = new THREE.InstancedMesh(sCardGeo, mats.leafCluster, list.length * cards);
    sInst.castShadow = false;
    sInst.receiveShadow = true;

    let idx = 0;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const s = p.scale ?? 1;
      for (let c = 0; c < cards; c++) {
        dummy.position.set(
          p.x + (rand() - 0.5) * 0.45 * s,
          p.y,
          p.z + (rand() - 0.5) * 0.45 * s
        );
        dummy.rotation.set(
          (rand() - 0.5) * 0.42,
          (p.rotY ?? 0) + (c * Math.PI) / cards + rand() * 0.35,
          (rand() - 0.5) * 0.35
        );
        dummy.scale.set(
          s * (0.85 + rand() * 0.32),
          s * (0.76 + rand() * 0.36),
          s * (0.85 + rand() * 0.32)
        );
        dummy.updateMatrix();
        sInst.setMatrixAt(idx, dummy.matrix);
        color.copy(leafPalette[Math.floor(rand() * leafPalette.length)]);
        color.multiplyScalar(0.84 + rand() * 0.28);
        sInst.setColorAt(idx, color);
        idx++;
      }
    }
    sInst.instanceMatrix.needsUpdate = true;
    if (sInst.instanceColor) sInst.instanceColor.needsUpdate = true;
    sInst.computeBoundingSphere();
    group.add(sInst);
  };

  buildCardSprigs(shrubs, 1.5, 1.2, 0.46, 4);
  buildCardSprigs(vines, 1.35, 1.85, -0.75, 2);

  return group;
}
