import * as THREE from 'three';
import type { ProceduralTextureSet } from './textures';

export interface ArchitecturalMaterials {
  whiteRib: THREE.MeshStandardMaterial;
  creamConcrete: THREE.MeshStandardMaterial;
  taupeCore: THREE.MeshStandardMaterial;
  darkCrescent: THREE.MeshStandardMaterial;
  warmAtriumWall: THREE.MeshStandardMaterial;
  darkSoffit: THREE.MeshStandardMaterial;
  windowWall: THREE.MeshStandardMaterial;
  extWindowWall: THREE.MeshStandardMaterial;
  clubhouseGlass: THREE.MeshPhysicalMaterial;
  balconyGlass: THREE.MeshPhysicalMaterial;
  darkFrameMetal: THREE.MeshStandardMaterial;
  brushedGold: THREE.MeshStandardMaterial;
  crownPergolaMetal: THREE.MeshStandardMaterial;
  crownPergolaGlow: THREE.MeshStandardMaterial;
  ribLedStrip: THREE.MeshStandardMaterial;
  warmRibLed: THREE.MeshStandardMaterial;
  warmTerraceLight: THREE.MeshStandardMaterial;
  retailGlass: THREE.MeshStandardMaterial;
  crownSignFace: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  sidewalk: THREE.MeshStandardMaterial;
  grass: THREE.MeshStandardMaterial;
  worldGrass: THREE.MeshStandardMaterial;
  woodDeck: THREE.MeshStandardMaterial;
  poolWater: THREE.MeshStandardMaterial;
  poolWall: THREE.MeshStandardMaterial;
  poolStripGlow: THREE.MeshStandardMaterial;
  loungerWhite: THREE.MeshStandardMaterial;
  loungerTeak: THREE.MeshStandardMaterial;
  umbrellaFabric: THREE.MeshStandardMaterial;
  streetLampGlow: THREE.MeshStandardMaterial;
  bark: THREE.MeshStandardMaterial;
  leafCluster: THREE.MeshStandardMaterial;
  blossomCluster: THREE.MeshStandardMaterial;
  palmFrond: THREE.MeshStandardMaterial;
  hedge: THREE.MeshStandardMaterial;
  cityTower: THREE.MeshStandardMaterial;
  cityTowerGlass: THREE.MeshStandardMaterial;
  cityTowerWarm: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  headlightBeam: THREE.MeshBasicMaterial;
  waterTimeUniform: { value: number };
  updateLighting: (nightFactor: number, lightsEnabled: boolean) => void;
  dispose: () => void;
}

export function createArchitecturalMaterials(
  tex: ProceduralTextureSet,
  isSoftwareGl: boolean
): ArchitecturalMaterials {
  const waterTimeUniform = { value: 0 };

  // Signature 3-tone architectural luxury palette matching all 5 reference photos
  const whiteRib = new THREE.MeshStandardMaterial({
    color: 0xf4f1ea, // gleaming warm alabaster platinum
    map: tex.concreteAlbedo,
    bumpMap: tex.concreteBump,
    bumpScale: 0.038,
    roughness: 0.54,
    metalness: 0.04,
  });

  const creamConcrete = new THREE.MeshStandardMaterial({
    color: 0xded9d0,
    map: tex.concreteAlbedo,
    bumpMap: tex.concreteBump,
    bumpScale: 0.045,
    roughness: 0.68,
    metalness: 0.03,
  });

  const taupeCore = new THREE.MeshStandardMaterial({
    color: 0x86817a, // architectural champagne-greige core
    map: tex.darkWallAlbedo,
    bumpMap: tex.concreteBump,
    bumpScale: 0.05,
    roughness: 0.78,
    metalness: 0.04,
  });

  // Deep charcoal-slate concave crescent shear-wall reveal (Image 5 sharp contrast!)
  const darkCrescent = new THREE.MeshStandardMaterial({
    color: 0x454952,
    map: tex.darkWallAlbedo,
    bumpMap: tex.concreteBump,
    bumpScale: 0.04,
    roughness: 0.76,
    metalness: 0.08,
  });

  // Warm bronze-taupe inner atrium wall catching low golden sunlight bounce (Image 3!)
  const warmAtriumWall = new THREE.MeshStandardMaterial({
    color: 0xb19b82,
    map: tex.darkWallAlbedo,
    bumpMap: tex.concreteBump,
    bumpScale: 0.04,
    roughness: 0.76,
    metalness: 0.05,
  });

  const darkSoffit = new THREE.MeshStandardMaterial({
    color: 0x353940,
    roughness: 0.84,
    metalness: 0.1,
  });

  const windowWall = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.windowFacadeDay,
    emissive: new THREE.Color(0xffdfa8),
    emissiveMap: tex.windowFacadeNight,
    emissiveIntensity: 0.55,
    roughness: 0.18,
    metalness: 0.58,
  });

  const extWindowWall = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.extWindowDay,
    emissive: new THREE.Color(0xffdfa8),
    emissiveMap: tex.extWindowNight,
    emissiveIntensity: 0.55,
    roughness: 0.18,
    metalness: 0.58,
  });

  const clubhouseGlass = new THREE.MeshPhysicalMaterial({
    color: 0x7cb2d8,
    map: tex.glassMullion,
    emissive: new THREE.Color(0xcde6ff),
    emissiveIntensity: 0.3,
    roughness: 0.06,
    metalness: 0.42,
    clearcoat: isSoftwareGl ? 0 : 1.0,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.55,
  });

  const balconyGlass = new THREE.MeshPhysicalMaterial({
    color: 0x6cb8e6,
    roughness: 0.05,
    metalness: 0.22,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
    side: THREE.DoubleSide,
    clearcoat: isSoftwareGl ? 0 : 1.0,
    envMapIntensity: 1.65,
  });

  const darkFrameMetal = new THREE.MeshStandardMaterial({
    color: 0x1f242c,
    roughness: 0.34,
    metalness: 0.78,
  });

  const brushedGold = new THREE.MeshStandardMaterial({
    color: 0xe2be70,
    roughness: 0.25,
    metalness: 0.9,
  });

  const crownPergolaMetal = new THREE.MeshStandardMaterial({
    color: 0xe0e8f2,
    roughness: 0.28,
    metalness: 0.82,
  });

  const crownPergolaGlow = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    emissive: new THREE.Color(0x9ec9ff),
    emissiveIntensity: 1.15,
    roughness: 0.22,
    metalness: 0.2,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });

  // High luminance emissives (>1.0) trigger subtle selective UnrealBloomPass halo!
  const ribLedStrip = new THREE.MeshStandardMaterial({
    color: 0xeff6ff,
    emissive: new THREE.Color(0xb8dbff),
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.1,
    toneMapped: false,
  });

  // Signature warm champagne-gold grazing light along BOTH sweeping curved outer ribs (Image 5!)
  const warmRibLed = new THREE.MeshStandardMaterial({
    color: 0xfff6e0,
    emissive: new THREE.Color(0xffd280),
    emissiveIntensity: 1.6,
    roughness: 0.22,
    metalness: 0.1,
    toneMapped: false,
  });

  const warmTerraceLight = new THREE.MeshStandardMaterial({
    color: 0xfff5db,
    emissive: new THREE.Color(0xffb857),
    emissiveIntensity: 1.5,
    roughness: 0.25,
    metalness: 0.1,
    toneMapped: false,
  });

  const retailGlass = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.retailStorefront,
    emissive: new THREE.Color(0xffd28d),
    emissiveMap: tex.retailEmissive,
    emissiveIntensity: 0.95,
    roughness: 0.2,
    metalness: 0.38,
  });

  const crownSignFace = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.crownSignColor,
    bumpMap: tex.crownSignBump,
    bumpScale: 0.12,
    emissive: new THREE.Color(0xffca68),
    emissiveMap: tex.crownSignEmissive,
    emissiveIntensity: 1.15,
    roughness: 0.28,
    metalness: 0.65,
  });

  const asphalt = new THREE.MeshStandardMaterial({
    color: 0x454b54,
    map: tex.asphaltAlbedo,
    roughnessMap: tex.asphaltRoughness,
    roughness: 0.88,
    metalness: 0.06,
  });

  const sidewalk = new THREE.MeshStandardMaterial({
    color: 0xc8c3ba,
    map: tex.sidewalkAlbedo,
    roughness: 0.84,
    metalness: 0.02,
  });

  const grass = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.grassAlbedo,
    bumpMap: tex.grassBump,
    bumpScale: 0.28,
    roughness: 0.88,
    metalness: 0.0,
  });

  const worldGrassAlbedo = tex.grassAlbedo.clone();
  worldGrassAlbedo.repeat.set(34, 34);
  worldGrassAlbedo.needsUpdate = true;
  const worldGrassBump = tex.grassBump.clone();
  worldGrassBump.repeat.set(34, 34);
  worldGrassBump.needsUpdate = true;

  const worldGrass = new THREE.MeshStandardMaterial({
    color: 0xe6f8dd,
    map: worldGrassAlbedo,
    bumpMap: worldGrassBump,
    bumpScale: 0.3,
    roughness: 0.9,
    metalness: 0.0,
  });

  const woodDeck = new THREE.MeshStandardMaterial({
    color: 0xb98c60,
    map: tex.woodDeckAlbedo,
    bumpMap: tex.woodDeckBump,
    bumpScale: 0.12,
    roughness: 0.72,
    metalness: 0.02,
  });

  const poolWater = new THREE.MeshStandardMaterial({
    color: 0x1ae2fa,
    map: tex.poolTileAlbedo,
    emissive: new THREE.Color(0x06b6d4),
    emissiveIntensity: 0.7,
    roughness: 0.06,
    metalness: 0.18,
    transparent: true,
    opacity: 0.9,
  });

  poolWater.onBeforeCompile = (shader) => {
    shader.uniforms.uWaterTime = waterTimeUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uWaterTime;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        transformed.y += sin(position.x * 1.6 + uWaterTime * 2.0) * 0.04 + cos(position.z * 2.1 + uWaterTime * 1.45) * 0.03;`
      );
  };

  const poolWall = new THREE.MeshStandardMaterial({
    color: 0x0c7896,
    map: tex.poolTileAlbedo,
    emissive: new THREE.Color(0x0891b2),
    emissiveIntensity: 0.42,
    roughness: 0.2,
    metalness: 0.05,
  });

  const poolStripGlow = new THREE.MeshStandardMaterial({
    color: 0xe0faff,
    emissive: new THREE.Color(0x22d3ee),
    emissiveIntensity: 1.8,
    toneMapped: false,
  });

  const loungerWhite = new THREE.MeshStandardMaterial({
    color: 0xf7f4ee,
    roughness: 0.62,
    metalness: 0.02,
  });

  const loungerTeak = new THREE.MeshStandardMaterial({
    color: 0x7c502c,
    roughness: 0.76,
    metalness: 0.04,
  });

  const umbrellaFabric = new THREE.MeshStandardMaterial({
    color: 0xf5f0e6,
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const streetLampGlow = new THREE.MeshStandardMaterial({
    color: 0xfff8e6,
    emissive: new THREE.Color(0xffc76e),
    emissiveIntensity: 1.8,
    roughness: 0.2,
    metalness: 0.1,
    toneMapped: false,
  });

  const bark = new THREE.MeshStandardMaterial({
    color: 0x6f5742,
    map: tex.barkAlbedo,
    bumpMap: tex.barkBump,
    bumpScale: 0.2,
    roughness: 0.95,
    metalness: 0.0,
  });

  const leafCluster = new THREE.MeshStandardMaterial({
    color: 0x80b25c,
    map: tex.leafClusterAlbedo,
    alphaTest: 0.36,
    roughness: 0.84,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const blossomCluster = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.blossomClusterAlbedo,
    alphaTest: 0.34,
    roughness: 0.82,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const palmFrond = new THREE.MeshStandardMaterial({
    color: 0x76aa56,
    map: tex.palmFrondAlbedo,
    alphaTest: 0.32,
    roughness: 0.7,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const hedge = new THREE.MeshStandardMaterial({
    color: 0x4c7e38,
    map: tex.grassAlbedo,
    bumpMap: tex.grassBump,
    bumpScale: 0.22,
    roughness: 0.92,
    metalness: 0.0,
  });

  const cityTower = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.cityBuildingFacade,
    emissive: new THREE.Color(0xffd28c),
    emissiveMap: tex.cityBuildingEmissive,
    emissiveIntensity: 0,
    roughness: 0.46,
    metalness: 0.24,
  });

  const cityTowerGlass = new THREE.MeshStandardMaterial({
    color: 0xf4f8fc,
    map: tex.cityGlassFacade,
    emissive: new THREE.Color(0xcce4ff),
    emissiveMap: tex.cityBuildingEmissive,
    emissiveIntensity: 0,
    roughness: 0.24,
    metalness: 0.56,
    envMapIntensity: 1.35,
  });

  const cityTowerWarm = new THREE.MeshStandardMaterial({
    color: 0xfaf4ea,
    map: tex.cityWarmFacade,
    emissive: new THREE.Color(0xffd28c),
    emissiveMap: tex.cityBuildingEmissive,
    emissiveIntensity: 0,
    roughness: 0.54,
    metalness: 0.16,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: tex.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.32,
  });

  const headlightBeam = new THREE.MeshBasicMaterial({
    color: 0xfff3c4,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const allMaterials: THREE.Material[] = [
    whiteRib,
    creamConcrete,
    taupeCore,
    darkCrescent,
    warmAtriumWall,
    darkSoffit,
    windowWall,
    extWindowWall,
    clubhouseGlass,
    balconyGlass,
    darkFrameMetal,
    brushedGold,
    crownPergolaMetal,
    crownPergolaGlow,
    ribLedStrip,
    warmRibLed,
    warmTerraceLight,
    retailGlass,
    crownSignFace,
    asphalt,
    sidewalk,
    grass,
    worldGrass,
    woodDeck,
    poolWater,
    poolWall,
    poolStripGlow,
    loungerWhite,
    loungerTeak,
    umbrellaFabric,
    streetLampGlow,
    bark,
    leafCluster,
    blossomCluster,
    palmFrond,
    hedge,
    cityTower,
    cityTowerGlass,
    cityTowerWarm,
    contactShadow,
    headlightBeam,
  ];

  const updateLighting = (nightFactor: number, lightsEnabled: boolean) => {
    const k = lightsEnabled ? Math.pow(Math.max(0, Math.min(1, nightFactor)), 0.85) : 0;
    const base = lightsEnabled ? 0.06 : 0;

    windowWall.emissiveIntensity = base + k * 1.55;
    extWindowWall.emissiveIntensity = base + k * 1.6;
    clubhouseGlass.emissiveIntensity = base * 0.8 + k * 0.92;
    retailGlass.emissiveIntensity = base * 1.2 + k * 1.65;
    crownSignFace.emissiveIntensity = base * 1.4 + k * 1.6;
    ribLedStrip.emissiveIntensity = lightsEnabled ? 0.12 + k * 2.0 : 0;
    warmRibLed.emissiveIntensity = lightsEnabled ? 0.1 + k * 2.15 : 0;
    crownPergolaGlow.emissiveIntensity = lightsEnabled ? 0.2 + k * 2.1 : 0;
    crownPergolaGlow.opacity = 0.36 + k * 0.46;
    warmTerraceLight.emissiveIntensity = lightsEnabled ? 0.15 + k * 2.0 : 0;
    poolWater.emissiveIntensity = lightsEnabled ? 0.25 + k * 1.35 : 0.08;
    poolWall.emissiveIntensity = lightsEnabled ? 0.15 + k * 0.85 : 0.04;
    poolStripGlow.emissiveIntensity = lightsEnabled ? 0.3 + k * 2.4 : 0;
    streetLampGlow.emissiveIntensity = lightsEnabled ? 0.12 + k * 2.6 : 0;
    cityTower.emissiveIntensity = base * 0.5 + k * 1.1;
    cityTowerGlass.emissiveIntensity = base * 0.5 + k * 1.05;
    cityTowerWarm.emissiveIntensity = base * 0.5 + k * 1.1;
    contactShadow.opacity = THREE.MathUtils.lerp(0.32, 0.14, nightFactor);
    headlightBeam.opacity = lightsEnabled ? k * 0.16 : 0;
  };

  return {
    whiteRib,
    creamConcrete,
    taupeCore,
    darkCrescent,
    warmAtriumWall,
    darkSoffit,
    windowWall,
    extWindowWall,
    clubhouseGlass,
    balconyGlass,
    darkFrameMetal,
    brushedGold,
    crownPergolaMetal,
    crownPergolaGlow,
    ribLedStrip,
    warmRibLed,
    warmTerraceLight,
    retailGlass,
    crownSignFace,
    asphalt,
    sidewalk,
    grass,
    worldGrass,
    woodDeck,
    poolWater,
    poolWall,
    poolStripGlow,
    loungerWhite,
    loungerTeak,
    umbrellaFabric,
    streetLampGlow,
    bark,
    leafCluster,
    blossomCluster,
    palmFrond,
    hedge,
    cityTower,
    cityTowerGlass,
    cityTowerWarm,
    contactShadow,
    headlightBeam,
    waterTimeUniform,
    updateLighting,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
      worldGrassAlbedo.dispose();
      worldGrassBump.dispose();
    },
  };
}
