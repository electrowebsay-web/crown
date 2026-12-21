import * as THREE from 'three';

export interface ProceduralTextureSet {
  concreteAlbedo: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  darkWallAlbedo: THREE.CanvasTexture;
  windowFacadeDay: THREE.CanvasTexture;
  windowFacadeNight: THREE.CanvasTexture;
  extWindowDay: THREE.CanvasTexture;
  extWindowNight: THREE.CanvasTexture;
  glassMullion: THREE.CanvasTexture;
  retailStorefront: THREE.CanvasTexture;
  retailEmissive: THREE.CanvasTexture;
  crownSignColor: THREE.CanvasTexture;
  crownSignEmissive: THREE.CanvasTexture;
  crownSignBump: THREE.CanvasTexture;
  asphaltAlbedo: THREE.CanvasTexture;
  asphaltRoughness: THREE.CanvasTexture;
  sidewalkAlbedo: THREE.CanvasTexture;
  grassAlbedo: THREE.CanvasTexture;
  grassBump: THREE.CanvasTexture;
  woodDeckAlbedo: THREE.CanvasTexture;
  woodDeckBump: THREE.CanvasTexture;
  poolTileAlbedo: THREE.CanvasTexture;
  barkAlbedo: THREE.CanvasTexture;
  barkBump: THREE.CanvasTexture;
  leafClusterAlbedo: THREE.CanvasTexture;
  blossomClusterAlbedo: THREE.CanvasTexture;
  palmFrondAlbedo: THREE.CanvasTexture;
  cityBuildingFacade: THREE.CanvasTexture;
  cityBuildingEmissive: THREE.CanvasTexture;
  cityGlassFacade: THREE.CanvasTexture;
  cityWarmFacade: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(16, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

function createConcreteTexture(
  baseHex: string,
  grainDelta: number,
  panelLines: boolean,
  seed: number,
  size = 1024
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle multi-scale architectural stucco mottling & soft rain streaks
  for (let i = 0; i < 640; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 72;
    const v = rand() > 0.5 ? 255 : 18;
    ctx.fillStyle = `rgba(${v},${v},${v},${0.014 + rand() * 0.022})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle vertical weathering streaks for realism
  for (let i = 0; i < 42; i++) {
    const x = rand() * size;
    const w = 8 + rand() * 28;
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, 'rgba(20, 18, 15, 0.035)');
    g.addColorStop(0.5, 'rgba(20, 18, 15, 0.008)');
    g.addColorStop(1, 'rgba(20, 18, 15, 0.028)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, w, size);
  }

  // Crisp mineral micro-grain
  const img = ctx.getImageData(0, 0, size, size);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    const n = (rand() - 0.5) * grainDelta;
    data[i] = Math.max(0, Math.min(255, data[i] + n));
    data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + n));
    data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);

  if (panelLines) {
    const step = size / 4;
    ctx.strokeStyle = 'rgba(25,22,18,0.09)';
    ctx.lineWidth = 3;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(0, i * step);
      ctx.lineTo(size, i * step);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(i * step, 0);
      ctx.lineTo(i * step, size);
      ctx.stroke();
    }
    // Delicate chamfer highlight next to panel reveals
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.5;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(0, i * step + 3);
      ctx.lineTo(size, i * step + 3);
      ctx.stroke();
    }
  }
  return canvas;
}

function createWindowFacadeTextures(seed: number): {
  day: HTMLCanvasElement;
  night: HTMLCanvasElement;
} {
  const w = 1024;
  const h = 1024;
  const day = document.createElement('canvas');
  day.width = w;
  day.height = h;
  const dCtx = day.getContext('2d')!;

  const night = document.createElement('canvas');
  night.width = w;
  night.height = h;
  const nCtx = night.getContext('2d')!;

  const rand = seededRandom(seed);

  // Architectural champagne-taupe concrete spandrel surround
  dCtx.fillStyle = '#6f6962';
  dCtx.fillRect(0, 0, w, h);

  nCtx.fillStyle = '#000000';
  nCtx.fillRect(0, 0, w, h);

  const cols = 4;
  const rows = 4;
  const cellW = w / cols;
  const cellH = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cellW;
      const y = r * cellH;
      const padX = 22;
      const padY = 26;
      const pw = cellW - padX * 2;
      const ph = cellH - padY * 2;

      // Baked ambient occlusion recess shadow inside every window bay
      const aoGrad = dCtx.createLinearGradient(x, y, x, y + padY + 26);
      aoGrad.addColorStop(0, 'rgba(18, 16, 14, 0.55)');
      aoGrad.addColorStop(1, 'rgba(18, 16, 14, 0.0)');
      dCtx.fillStyle = aoGrad;
      dCtx.fillRect(x + padX - 8, y + padY - 12, pw + 16, 48);

      // Spandrel horizontal divider slab lip
      dCtx.fillStyle = '#aba49a';
      dCtx.fillRect(x, y, cellW, 14);
      dCtx.fillStyle = '#47433f';
      dCtx.fillRect(x, y + 14, cellW, 5);

      // Deep reflective blue-teal low-E glazing
      const gGrad = dCtx.createLinearGradient(x, y + padY, x + pw * 0.4, y + padY + ph);
      gGrad.addColorStop(0, '#6a8da8');
      gGrad.addColorStop(0.35, '#2f4961');
      gGrad.addColorStop(0.7, '#1d2f40');
      gGrad.addColorStop(1, '#121e29');
      dCtx.fillStyle = gGrad;
      dCtx.fillRect(x + padX, y + padY, pw, ph);

      // Subtle interior room ceiling & drapery/roller blind suggestion
      if (rand() > 0.25) {
        dCtx.fillStyle = 'rgba(218, 206, 190, 0.24)';
        const blindH = ph * (0.2 + rand() * 0.35);
        dCtx.fillRect(x + padX + 4, y + padY + 4, pw - 8, blindH);

        dCtx.fillStyle = 'rgba(195, 185, 170, 0.16)';
        const drapeW = pw * (0.14 + rand() * 0.18);
        dCtx.fillRect(x + padX + 4, y + padY + 4, drapeW, ph - 8);
        dCtx.fillRect(x + padX + pw - drapeW - 4, y + padY + 4, drapeW, ph - 8);
      }

      // Crisp diagonal sky reflection sheen across glass pane
      dCtx.fillStyle = 'rgba(195, 228, 255, 0.11)';
      dCtx.beginPath();
      dCtx.moveTo(x + padX + 8, y + padY + 6);
      dCtx.lineTo(x + padX + pw * 0.52, y + padY + 6);
      dCtx.lineTo(x + padX + pw * 0.24, y + padY + ph - 6);
      dCtx.lineTo(x + padX + 8, y + padY + ph * 0.72);
      dCtx.closePath();
      dCtx.fill();

      // Dark bronze-charcoal anodized aluminum frame + sliding mullions
      dCtx.strokeStyle = '#181c22';
      dCtx.lineWidth = 10;
      dCtx.strokeRect(x + padX, y + padY, pw, ph);

      dCtx.lineWidth = 6;
      dCtx.beginPath();
      dCtx.moveTo(x + padX + pw * 0.5, y + padY);
      dCtx.lineTo(x + padX + pw * 0.5, y + padY + ph);
      // Horizontal transom rail
      dCtx.moveTo(x + padX, y + padY + ph * 0.28);
      dCtx.lineTo(x + padX + pw, y + padY + ph * 0.28);
      dCtx.stroke();

      // Night interior glow map with realistic apartment room variation
      const litRoll = rand();
      if (litRoll > 0.3) {
        let color = '#ffca82';
        let floorTint = '#70411a';
        let brightness = 0.65 + rand() * 0.35;
        if (litRoll > 0.85) {
          color = '#dbeeff'; // cool modern lounge / TV glow
          floorTint = '#3c5f80';
          brightness = 0.62 + rand() * 0.32;
        } else if (litRoll > 0.6) {
          color = '#ffe7be'; // warm halogen soft white
          floorTint = '#825629';
        } else {
          color = '#ffaa4e'; // rich cozy amber
          floorTint = '#5c3112';
        }

        const nGrad = nCtx.createLinearGradient(x + padX, y + padY, x + padX, y + padY + ph);
        nGrad.addColorStop(0, color);
        nGrad.addColorStop(0.55, color);
        nGrad.addColorStop(1, floorTint);
        nCtx.globalAlpha = brightness;
        nCtx.fillStyle = nGrad;
        nCtx.fillRect(x + padX + 8, y + padY + 8, pw - 16, ph - 16);

        // Occasional partially lit window half (curtain / bedroom divider)
        if (rand() > 0.55) {
          nCtx.globalAlpha = brightness * 0.72;
          nCtx.fillStyle = '#09090d';
          nCtx.fillRect(x + padX + 8, y + padY + 8, (pw - 16) * (0.28 + rand() * 0.22), ph - 16);
        }

        // Subtle interior ceiling downlight hotspot dots
        nCtx.globalAlpha = 0.95;
        nCtx.fillStyle = '#fff9eb';
        nCtx.beginPath();
        nCtx.arc(x + padX + pw * 0.32, y + padY + 26, 8, 0, Math.PI * 2);
        nCtx.arc(x + padX + pw * 0.72, y + padY + 26, 8, 0, Math.PI * 2);
        nCtx.fill();
        nCtx.globalAlpha = 1;

        // Sharp dark mullion silhouettes over lit glass
        nCtx.strokeStyle = '#000000';
        nCtx.lineWidth = 10;
        nCtx.strokeRect(x + padX, y + padY, pw, ph);
        nCtx.lineWidth = 7;
        nCtx.beginPath();
        nCtx.moveTo(x + padX + pw * 0.5, y + padY);
        nCtx.lineTo(x + padX + pw * 0.5, y + padY + ph);
        nCtx.moveTo(x + padX, y + padY + ph * 0.28);
        nCtx.lineTo(x + padX + pw, y + padY + ph * 0.28);
        nCtx.stroke();
      }
    }
  }

  return { day, night };
}

function createGlassMullionCanvas(): HTMLCanvasElement {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#9fc7e4');
  grad.addColorStop(0.42, '#537b99');
  grad.addColorStop(0.8, '#284359');
  grad.addColorStop(1, '#1a2d3d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Interior clubhouse pendant lights, fitness/lounge silhouettes & wood ceiling
  ctx.fillStyle = 'rgba(130, 95, 62, 0.35)';
  ctx.fillRect(0, 0, w, 58);

  const rand = seededRandom(77);
  for (let i = 0; i < 12; i++) {
    const x = i * (w / 12);
    if (rand() > 0.25) {
      ctx.fillStyle = 'rgba(255, 232, 188, 0.22)';
      ctx.fillRect(x + 14, 24, w / 12 - 28, h * 0.68);
      // Warm pendant lamp ring glow
      ctx.fillStyle = 'rgba(255, 244, 214, 0.62)';
      ctx.fillRect(x + w / 24 - 16, 48, 32, 8);
    }
    ctx.strokeStyle = '#1b232e';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  ctx.strokeStyle = '#1b232e';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(0, 7);
  ctx.lineTo(w, 7);
  ctx.moveTo(0, h - 7);
  ctx.lineTo(w, h - 7);
  ctx.moveTo(0, h * 0.52);
  ctx.lineTo(w, h * 0.52);
  ctx.stroke();

  return canvas;
}

function createRetailStorefrontTextures(): {
  albedo: HTMLCanvasElement;
  emissive: HTMLCanvasElement;
} {
  const w = 1024;
  const h = 512;
  const albedo = document.createElement('canvas');
  albedo.width = w;
  albedo.height = h;
  const aCtx = albedo.getContext('2d')!;

  const emissive = document.createElement('canvas');
  emissive.width = w;
  emissive.height = h;
  const eCtx = emissive.getContext('2d')!;

  aCtx.fillStyle = '#1b1f25';
  aCtx.fillRect(0, 0, w, h);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  const bays = 6;
  const bayW = w / bays;
  const rand = seededRandom(123);

  const signColors = ['#e0b964', '#f1f5f9', '#d6b062', '#e2e8f0'];

  for (let i = 0; i < bays; i++) {
    const x = i * bayW;

    // Warm cream travertine retail structural pier
    const pGrad = aCtx.createLinearGradient(x, 0, x + 28, 0);
    pGrad.addColorStop(0, '#c6c1b8');
    pGrad.addColorStop(0.5, '#e8e4dc');
    pGrad.addColorStop(1, '#b8b2a8');
    aCtx.fillStyle = pGrad;
    aCtx.fillRect(x, 0, 26, h);

    // Richly lit luxury boutique / cafe interior backdrop
    const interiorGrad = aCtx.createLinearGradient(x, 96, x, h);
    interiorGrad.addColorStop(0, '#fff2d8');
    interiorGrad.addColorStop(0.45, '#cfa87a');
    interiorGrad.addColorStop(0.85, '#68503a');
    interiorGrad.addColorStop(1, '#2b241d');
    aCtx.fillStyle = interiorGrad;
    aCtx.fillRect(x + 32, 96, bayW - 44, h - 104);

    // Interior shelves, pendant lights & glass counter displays
    aCtx.fillStyle = 'rgba(255, 248, 224, 0.8)';
    for (let l = 0; l < 3; l++) {
      const lx = x + 52 + l * ((bayW - 88) / 2.2);
      aCtx.fillRect(lx, 128, 22, 7);
    }
    aCtx.fillStyle = 'rgba(30, 24, 18, 0.62)';
    for (let s = 0; s < 3; s++) {
      const sx = x + 46 + s * ((bayW - 82) / 3);
      aCtx.fillRect(sx, 260 + rand() * 55, 34, h - 265);
    }

    // Crisp dark bronze storefront glass mullions & double entrance door frame
    aCtx.strokeStyle = '#181c22';
    aCtx.lineWidth = 7;
    aCtx.strokeRect(x + 32, 96, bayW - 44, h - 104);
    aCtx.beginPath();
    aCtx.moveTo(x + 32, 180);
    aCtx.lineTo(x + bayW - 12, 180);
    const doorCX = x + 32 + (bayW - 44) / 2;
    aCtx.moveTo(doorCX, 180);
    aCtx.lineTo(doorCX, h - 8);
    aCtx.moveTo(doorCX - 28, 250);
    aCtx.lineTo(doorCX - 28, h - 8);
    aCtx.moveTo(doorCX + 28, 250);
    aCtx.lineTo(doorCX + 28, h - 8);
    aCtx.stroke();

    // Brushed metallic door handles
    aCtx.fillStyle = '#d4af63';
    aCtx.fillRect(doorCX - 6, 355, 4, 48);
    aCtx.fillRect(doorCX + 4, 355, 4, 48);

    // Fascia signboard panel above each boutique
    aCtx.fillStyle = '#20242b';
    aCtx.fillRect(x + 28, 20, bayW - 38, 64);
    aCtx.fillStyle = signColors[i % signColors.length];
    aCtx.fillRect(x + 56, 44, (bayW - 96) * (0.45 + rand() * 0.35), 14);

    // Emissive warm showroom glow (drives soft bloom at dusk/night)
    const eGrad = eCtx.createLinearGradient(x, 102, x, h);
    eGrad.addColorStop(0, '#fff2cf');
    eGrad.addColorStop(0.5, '#ffcf80');
    eGrad.addColorStop(1, '#8c5522');
    eCtx.fillStyle = eGrad;
    eCtx.fillRect(x + 38, 102, bayW - 56, h - 116);

    // Re-draw dark mullion silhouettes over emissive glow
    eCtx.strokeStyle = '#000000';
    eCtx.lineWidth = 7;
    eCtx.beginPath();
    eCtx.moveTo(x + 32, 180);
    eCtx.lineTo(x + bayW - 12, 180);
    eCtx.moveTo(doorCX, 180);
    eCtx.lineTo(doorCX, h - 8);
    eCtx.stroke();

    // Sign bar glow
    eCtx.fillStyle = i % 2 === 0 ? '#ffd984' : '#f1f5f9';
    eCtx.fillRect(x + 56, 44, (bayW - 96) * 0.65, 14);
  }

  return { albedo, emissive };
}

function createCrownSignTextures(): {
  albedo: HTMLCanvasElement;
  emissive: HTMLCanvasElement;
  bump: HTMLCanvasElement;
} {
  const w = 1024;
  const h = 256;
  const albedo = document.createElement('canvas');
  albedo.width = w;
  albedo.height = h;
  const aCtx = albedo.getContext('2d')!;

  const emissive = document.createElement('canvas');
  emissive.width = w;
  emissive.height = h;
  const eCtx = emissive.getContext('2d')!;

  const bump = document.createElement('canvas');
  bump.width = w;
  bump.height = h;
  const bCtx = bump.getContext('2d')!;

  // Dark honed slate architectural stone panels with subtle vertical joints
  const bg = aCtx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#2c3138');
  bg.addColorStop(0.5, '#1d2127');
  bg.addColorStop(1, '#121519');
  aCtx.fillStyle = bg;
  aCtx.fillRect(0, 0, w, h);

  // Stone reveal lines
  aCtx.strokeStyle = 'rgba(0,0,0,0.42)';
  aCtx.lineWidth = 2;
  for (let x = 128; x < w; x += 128) {
    aCtx.beginPath();
    aCtx.moveTo(x, 0);
    aCtx.lineTo(x, h);
    aCtx.stroke();
  }

  // Brushed gold border frame
  aCtx.strokeStyle = '#d9b568';
  aCtx.lineWidth = 5;
  aCtx.strokeRect(20, 20, w - 40, h - 40);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  bCtx.fillStyle = '#202020';
  bCtx.fillRect(0, 0, w, h);

  const drawLogo = (ctx: CanvasRenderingContext2D, color: string) => {
    // Refined regal crown emblem
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(148, 162);
    ctx.lineTo(130, 86);
    ctx.lineTo(176, 124);
    ctx.lineTo(204, 70);
    ctx.lineTo(232, 124);
    ctx.lineTo(278, 86);
    ctx.lineTo(260, 162);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(146, 170, 116, 13);

    // Subtle jewel tips
    for (const [cx, cy] of [
      [130, 82],
      [204, 65],
      [278, 82],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.font = '600 84px "Outfit", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('THE CROWN', 316, 128);

    ctx.font = '500 22px "DM Sans", sans-serif';
    ctx.fillText('TWIN RESIDENCES', 322, 186);
  };

  // Soft gold backlit halo on emissive map
  eCtx.shadowColor = '#ffb84d';
  eCtx.shadowBlur = 18;
  drawLogo(eCtx, '#ffcf70');
  eCtx.shadowBlur = 0;

  // Raised gold lettering in albedo & bump
  drawLogo(aCtx, '#e8c474');
  drawLogo(bCtx, '#ffffff');

  eCtx.strokeStyle = '#d4a34a';
  eCtx.lineWidth = 3;
  eCtx.strokeRect(20, 20, w - 40, h - 40);

  return { albedo, emissive, bump };
}

function createAsphaltTextures(): {
  albedo: HTMLCanvasElement;
  roughness: HTMLCanvasElement;
} {
  const size = 512;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const aCtx = albedo.getContext('2d')!;

  const roughness = document.createElement('canvas');
  roughness.width = size;
  roughness.height = size;
  const rCtx = roughness.getContext('2d')!;

  const rand = seededRandom(303);

  aCtx.fillStyle = '#333840';
  aCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#c4c4c4';
  rCtx.fillRect(0, 0, size, size);

  const aImg = aCtx.getImageData(0, 0, size, size);
  const rImg = rCtx.getImageData(0, 0, size, size);
  for (let i = 0; i < aImg.data.length; i += 4) {
    const n = (rand() - 0.5) * 28;
    aImg.data[i] = Math.max(20, Math.min(92, aImg.data[i] + n));
    aImg.data[i + 1] = Math.max(22, Math.min(96, aImg.data[i + 1] + n));
    aImg.data[i + 2] = Math.max(26, Math.min(102, aImg.data[i + 2] + n));

    const rn = 165 + (rand() - 0.5) * 65;
    rImg.data[i] = rn;
    rImg.data[i + 1] = rn;
    rImg.data[i + 2] = rn;
  }
  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  // Subtle polished tire wear lanes (lower roughness catches golden/night light sheen)
  aCtx.fillStyle = 'rgba(0,0,0,0.09)';
  aCtx.fillRect(size * 0.16, 0, size * 0.12, size);
  aCtx.fillRect(size * 0.72, 0, size * 0.12, size);
  rCtx.fillStyle = 'rgba(110,110,110,0.35)';
  rCtx.fillRect(size * 0.16, 0, size * 0.12, size);
  rCtx.fillRect(size * 0.72, 0, size * 0.12, size);

  return { albedo, roughness };
}

function createSidewalkCanvas(): HTMLCanvasElement {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(404);

  ctx.fillStyle = '#aba69e';
  ctx.fillRect(0, 0, size, size);

  const tiles = 8;
  const tSize = size / tiles;
  for (let y = 0; y < tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      const shade = 168 + Math.floor((rand() - 0.5) * 24);
      ctx.fillStyle = `rgb(${shade + 5}, ${shade + 2}, ${shade - 3})`;
      ctx.fillRect(x * tSize + 2, y * tSize + 2, tSize - 4, tSize - 4);
    }
  }
  return canvas;
}

function createGrassTextures(): {
  albedo: HTMLCanvasElement;
  bump: HTMLCanvasElement;
} {
  const size = 1024;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const aCtx = albedo.getContext('2d')!;

  const bump = document.createElement('canvas');
  bump.width = size;
  bump.height = size;
  const bCtx = bump.getContext('2d')!;
  const rand = seededRandom(505);

  // Rich vibrant lush emerald base lawn
  aCtx.fillStyle = '#2d7a2f';
  aCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#787878';
  bCtx.fillRect(0, 0, size, size);

  // Soft organic soil/turf patches for natural non-repeating meadow depth
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 24 + rand() * 88;
    const bright = rand() > 0.42;
    aCtx.fillStyle = bright
      ? `rgba(82, 168, 56, ${0.06 + rand() * 0.08})`
      : `rgba(22, 82, 26, ${0.07 + rand() * 0.08})`;
    aCtx.beginPath();
    aCtx.arc(x, y, r, 0, Math.PI * 2);
    aCtx.fill();
  }

  // Crisp manicured luxury golf-lawn mower stripes
  for (let i = 0; i < 8; i++) {
    if (i % 2 === 0) {
      aCtx.fillStyle = 'rgba(130, 214, 88, 0.09)';
      aCtx.fillRect(0, (i * size) / 8, size, size / 8);
    } else {
      aCtx.fillStyle = 'rgba(18, 66, 22, 0.07)';
      aCtx.fillRect(0, (i * size) / 8, size, size / 8);
    }
  }

  // Dense multi-tone individual grass blade strokes & lush sunlit highlights
  for (let i = 0; i < 26000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const g = 112 + Math.floor(rand() * 98);
    const r = Math.floor(g * (0.28 + rand() * 0.16));
    const b = Math.floor(g * (0.18 + rand() * 0.1));
    const lean = (rand() - 0.5) * 4;
    const len = 5 + rand() * 10;

    aCtx.strokeStyle = `rgb(${r},${g},${b})`;
    aCtx.lineWidth = 1.2 + rand() * 1.4;
    aCtx.beginPath();
    aCtx.moveTo(x, y);
    aCtx.lineTo(x + lean, y - len);
    aCtx.stroke();

    const bv = 70 + Math.floor(rand() * 175);
    bCtx.strokeStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.lineWidth = 1.5;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + lean, y - len * 0.7);
    bCtx.stroke();
  }

  // Tiny sunlit clover/tip flecks so close-ups look genuinely alive
  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    aCtx.fillStyle = rand() > 0.25 ? 'rgba(146, 226, 92, 0.65)' : 'rgba(62, 134, 48, 0.72)';
    aCtx.fillRect(x, y, 2.2, 2.2);
  }

  return { albedo, bump };
}

function createWoodDeckTextures(): {
  albedo: HTMLCanvasElement;
  bump: HTMLCanvasElement;
} {
  const size = 512;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;

  const bump = document.createElement('canvas');
  bump.width = size;
  bump.height = size;
  const bCtx = bump.getContext('2d')!;
  const rand = seededRandom(606);

  ctx.fillStyle = '#5c3c22';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#303030';
  bCtx.fillRect(0, 0, size, size);

  const planks = 12;
  const ph = size / planks;
  for (let i = 0; i < planks; i++) {
    const y = i * ph;
    const delta = (rand() - 0.5) * 26;
    ctx.fillStyle = `rgb(${144 + delta}, ${99 + delta * 0.72}, ${62 + delta * 0.48})`;
    ctx.fillRect(0, y + 2, size, ph - 4);
    bCtx.fillStyle = '#d0d0d0';
    bCtx.fillRect(0, y + 2, size, ph - 4);

    ctx.strokeStyle = 'rgba(42, 24, 10, 0.2)';
    ctx.lineWidth = 1.2;
    for (let g = 0; g < 7; g++) {
      ctx.beginPath();
      const gy = y + 5 + rand() * (ph - 10);
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(
        size * 0.3,
        gy + (rand() - 0.5) * 5,
        size * 0.7,
        gy + (rand() - 0.5) * 5,
        size,
        gy
      );
      ctx.stroke();
    }
  }
  return { albedo, bump };
}

function createPoolTileCanvas(): HTMLCanvasElement {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(707);

  ctx.fillStyle = '#0ea5c6';
  ctx.fillRect(0, 0, size, size);

  const cells = 24;
  const cw = size / cells;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const b = 205 + Math.floor(rand() * 48);
      const g = 175 + Math.floor(rand() * 52);
      const r = 8 + Math.floor(rand() * 42);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x * cw + 1, y * cw + 1, cw - 2, cw - 2);
    }
  }

  // Luminous underwater caustic lattice
  ctx.strokeStyle = 'rgba(218, 255, 255, 0.48)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 36; i++) {
    ctx.beginPath();
    const cx = rand() * size;
    const cy = rand() * size;
    ctx.ellipse(cx, cy, 18 + rand() * 34, 8 + rand() * 20, rand() * Math.PI, 0, Math.PI * 2);
    ctx.stroke();
  }
  return canvas;
}

function createBarkTextures(): {
  albedo: HTMLCanvasElement;
  bump: HTMLCanvasElement;
} {
  const size = 256;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const aCtx = albedo.getContext('2d')!;

  const bump = document.createElement('canvas');
  bump.width = size;
  bump.height = size;
  const bCtx = bump.getContext('2d')!;
  const rand = seededRandom(808);

  aCtx.fillStyle = '#503d2e';
  aCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#686868';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 180; i++) {
    const x = rand() * size;
    const w = 2 + rand() * 7;
    const shade = 50 + Math.floor(rand() * 46);
    aCtx.fillStyle = `rgb(${shade + 18}, ${shade + 5}, ${shade - 8})`;
    aCtx.fillRect(x, 0, w, size);

    const bv = 55 + Math.floor(rand() * 165);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, rand() * 20, w, size);
  }
  return { albedo, bump };
}

function createLeafClusterCanvas(withBlossoms: boolean, seed: number): HTMLCanvasElement {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(seed);

  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;
  // Dense organic broadleaf sprig silhouette with crisp alpha cutouts
  for (let i = 0; i < 210; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * (size * 0.43);
    const lx = cx + Math.cos(angle) * dist;
    const ly = cy + Math.sin(angle) * dist;
    const rx = 18 + rand() * 28;
    const ry = 10 + rand() * 14;
    const rot = angle + (rand() - 0.5) * 1.4;

    const shade = Math.floor(rand() * 74);
    const r = 48 + Math.floor(shade * 0.72);
    const g = 88 + shade;
    const b = 34 + Math.floor(shade * 0.36);

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.fillStyle = `rgba(${r},${g},${b},0.97)`;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(${r + 36},${g + 42},${b + 20},0.48)`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.72, 0);
    ctx.lineTo(rx * 0.72, 0);
    ctx.stroke();
    ctx.restore();
  }

  // Cream-white frangipani / plumeria blossom clusters (matches upward corner Image 2!)
  if (withBlossoms) {
    for (let i = 0; i < 18; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = rand() * (size * 0.36);
      const bx = cx + Math.cos(angle) * dist;
      const by = cy + Math.sin(angle) * dist;
      for (let p = 0; p < 5; p++) {
        const pa = (p * Math.PI * 2) / 5 + rand() * 0.3;
        ctx.save();
        ctx.translate(bx + Math.cos(pa) * 9, by + Math.sin(pa) * 9);
        ctx.rotate(pa);
        ctx.fillStyle = 'rgba(255, 251, 235, 0.96)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 8.5, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return canvas;
}

function createPalmFrondCanvas(): HTMLCanvasElement {
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = '#527532';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w / 2, h);
  ctx.lineTo(w / 2, 10);
  ctx.stroke();

  for (let i = 0; i < 18; i++) {
    const t = i / 18;
    const y = h - 18 - t * (h - 34);
    const span = Math.sin(t * Math.PI) * (w * 0.48) + 8;
    const g = 96 + Math.floor(t * 40);

    ctx.fillStyle = `rgb(56, ${g}, 42)`;
    ctx.beginPath();
    ctx.moveTo(w / 2, y);
    ctx.quadraticCurveTo(w / 2 - span * 0.5, y - 10, w / 2 - span, y - 22);
    ctx.quadraticCurveTo(w / 2 - span * 0.5, y + 2, w / 2, y + 4);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(w / 2, y);
    ctx.quadraticCurveTo(w / 2 + span * 0.5, y - 10, w / 2 + span, y - 22);
    ctx.quadraticCurveTo(w / 2 + span * 0.5, y + 2, w / 2, y + 4);
    ctx.closePath();
    ctx.fill();
  }
  return canvas;
}

function drawRealisticFacadeBase(
  seed: number,
  wallColor: string,
  slabColor: string,
  pilasterColor: string,
  glassTop: string,
  glassMid: string,
  glassBot: string,
  cols: number,
  rows: number,
  isCurtainWall: boolean
): { albedo: HTMLCanvasElement; emissive: HTMLCanvasElement } {
  const w = 1024;
  const h = 1024;
  const albedo = document.createElement('canvas');
  albedo.width = w;
  albedo.height = h;
  const aCtx = albedo.getContext('2d')!;

  const emissive = document.createElement('canvas');
  emissive.width = w;
  emissive.height = h;
  const eCtx = emissive.getContext('2d')!;

  const rand = seededRandom(seed);

  // Subtle architectural stone / concrete base
  aCtx.fillStyle = wallColor;
  aCtx.fillRect(0, 0, w, h);

  // Fine mineral grain so walls never look flat plastic
  for (let i = 0; i < 1200; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const s = 10 + rand() * 34;
    aCtx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.032)' : 'rgba(20,18,16,0.035)';
    aCtx.fillRect(x, y, s, s * 0.4);
  }

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  const cw = w / cols;
  const ch = h / rows;

  for (let r = 0; r < rows; r++) {
    const y0 = r * ch;

    // Crisp horizontal floor slab band + soft ambient shadow drip underneath
    aCtx.fillStyle = slabColor;
    aCtx.fillRect(0, y0, w, isCurtainWall ? 10 : 14);
    const dripGrad = aCtx.createLinearGradient(0, y0 + 10, 0, y0 + 30);
    dripGrad.addColorStop(0, 'rgba(15, 18, 22, 0.45)');
    dripGrad.addColorStop(1, 'rgba(15, 18, 22, 0)');
    aCtx.fillStyle = dripGrad;
    aCtx.fillRect(0, y0 + (isCurtainWall ? 10 : 14), w, 20);

    for (let c = 0; c < cols; c++) {
      const x0 = c * cw;
      const padX = isCurtainWall ? 4 : 14;
      const padTop = isCurtainWall ? 12 : 20;
      const padBot = isCurtainWall ? 6 : 12;
      const pw = cw - padX * 2;
      const ph = ch - padTop - padBot;

      // Vertical stone pilaster / aluminum mullion column
      aCtx.fillStyle = pilasterColor;
      aCtx.fillRect(x0, y0, isCurtainWall ? 4 : 10, ch);

      // Multi-stop sky-reflective low-E architectural glazing
      const gGrad = aCtx.createLinearGradient(x0 + padX, y0 + padTop, x0 + padX + pw * 0.65, y0 + padTop + ph);
      gGrad.addColorStop(0, glassTop);
      gGrad.addColorStop(0.45, glassMid);
      gGrad.addColorStop(1, glassBot);
      aCtx.fillStyle = gGrad;
      aCtx.fillRect(x0 + padX, y0 + padTop, pw, ph);

      // Subtle interior room ceiling & horizontal Venetian blinds / drapery suggestion
      if (rand() > 0.3) {
        aCtx.fillStyle = 'rgba(220, 214, 204, 0.2)';
        aCtx.fillRect(x0 + padX + 3, y0 + padTop + 3, pw - 6, ph * (0.18 + rand() * 0.28));
      }
      if (!isCurtainWall && rand() > 0.45) {
        aCtx.fillStyle = 'rgba(28, 32, 38, 0.25)';
        aCtx.fillRect(x0 + padX + 4, y0 + padTop + 4, pw * 0.2, ph - 8);
      }

      // Crisp diagonal sky reflection sheen
      aCtx.fillStyle = isCurtainWall
        ? 'rgba(215, 238, 255, 0.16)'
        : 'rgba(200, 228, 255, 0.1)';
      aCtx.beginPath();
      aCtx.moveTo(x0 + padX + 4, y0 + padTop + 2);
      aCtx.lineTo(x0 + padX + pw * 0.56, y0 + padTop + 2);
      aCtx.lineTo(x0 + padX + pw * 0.24, y0 + padTop + ph - 2);
      aCtx.lineTo(x0 + padX + 4, y0 + padTop + ph * 0.72);
      aCtx.closePath();
      aCtx.fill();

      // Anodized dark aluminum window frame + crisp center mullion + transom
      aCtx.strokeStyle = '#1d242c';
      aCtx.lineWidth = isCurtainWall ? 3 : 5;
      aCtx.strokeRect(x0 + padX, y0 + padTop, pw, ph);
      aCtx.lineWidth = isCurtainWall ? 2 : 3;
      aCtx.beginPath();
      aCtx.moveTo(x0 + padX + pw * 0.5, y0 + padTop);
      aCtx.lineTo(x0 + padX + pw * 0.5, y0 + padTop + ph);
      aCtx.moveTo(x0 + padX, y0 + padTop + ph * 0.34);
      aCtx.lineTo(x0 + padX + pw, y0 + padTop + ph * 0.34);
      aCtx.stroke();

      // Soft warm/cool apartment lighting map for twilight/night (off by default)
      if (rand() > 0.55) {
        eCtx.fillStyle = rand() > 0.24 ? '#ffd285' : '#cce5ff';
        eCtx.globalAlpha = 0.45 + rand() * 0.52;
        eCtx.fillRect(x0 + padX + 4, y0 + padTop + 4, pw - 8, ph - 8);
        eCtx.globalAlpha = 1;
      }
    }
  }

  // Ground-floor double-height retail/lobby band subtle darker plinth
  const baseGrad = aCtx.createLinearGradient(0, h - 80, 0, h);
  baseGrad.addColorStop(0, 'rgba(20, 22, 26, 0)');
  baseGrad.addColorStop(1, 'rgba(20, 22, 26, 0.28)');
  aCtx.fillStyle = baseGrad;
  aCtx.fillRect(0, h - 80, w, 80);

  return { albedo, emissive };
}

function createCityBuildingTextures(): {
  albedo: HTMLCanvasElement;
  emissive: HTMLCanvasElement;
  glassAlbedo: HTMLCanvasElement;
  warmAlbedo: HTMLCanvasElement;
} {
  // 1. Modern Limestone & Low-E Glass Mid-Rise Office
  const stone = drawRealisticFacadeBase(
    1111,
    '#c8c1b6',
    '#e4dfd6',
    '#dad3c8',
    '#7ca5c4',
    '#3c5a75',
    '#203244',
    6,
    8,
    false
  );
  // 2. Sleek Blue-Silver Architectural Curtain-Wall Tower
  const glass = drawRealisticFacadeBase(
    2222,
    '#52667a',
    '#b8c7d6',
    '#8ea2b5',
    '#9bc4e6',
    '#4c7499',
    '#243d57',
    8,
    10,
    true
  );
  // 3. Warm Sandstone & Cream Residential Apartment Block
  const warm = drawRealisticFacadeBase(
    3333,
    '#c9b59d',
    '#e6dfd4',
    '#d9c8b4',
    '#6d8fa8',
    '#354e63',
    '#1f2d3a',
    5,
    8,
    false
  );

  return {
    albedo: stone.albedo,
    emissive: stone.emissive,
    glassAlbedo: glass.albedo,
    warmAlbedo: warm.albedo,
  };
}

function createContactShadowCanvas(): HTMLCanvasElement {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.5
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.24)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const concCanvas = createConcreteTexture('#eae7e0', 14, true, 11, 1024);
  const concBumpCanvas = createConcreteTexture('#888888', 24, true, 12, 512);
  const darkWallCanvas = createConcreteTexture('#8b847b', 16, true, 22, 512);
  const winPair = createWindowFacadeTextures(33);
  const glassCanvas = createGlassMullionCanvas();
  const retailPair = createRetailStorefrontTextures();
  const crownPair = createCrownSignTextures();
  const asphaltPair = createAsphaltTextures();
  const sidewalkCanvas = createSidewalkCanvas();
  const grassPair = createGrassTextures();
  const woodPair = createWoodDeckTextures();
  const poolCanvas = createPoolTileCanvas();
  const barkPair = createBarkTextures();
  const leafCanvas = createLeafClusterCanvas(false, 909);
  const blossomCanvas = createLeafClusterCanvas(true, 1010);
  const palmCanvas = createPalmFrondCanvas();
  const cityPair = createCityBuildingTextures();
  const shadowCanvas = createContactShadowCanvas();

  const concreteAlbedo = configureTexture(concCanvas, true, maxAnisotropy, 0.08, 0.08);
  const concreteBump = configureTexture(concBumpCanvas, false, maxAnisotropy, 0.08, 0.08);
  const darkWallAlbedo = configureTexture(darkWallCanvas, true, maxAnisotropy, 0.08, 0.08);
  const windowFacadeDay = configureTexture(winPair.day, true, maxAnisotropy, 1, 1);
  const windowFacadeNight = configureTexture(winPair.night, true, maxAnisotropy, 1, 1);
  const extWindowDay = windowFacadeDay.clone();
  extWindowDay.repeat.set(1 / 16.4, 1 / 12.2);
  extWindowDay.needsUpdate = true;
  const extWindowNight = windowFacadeNight.clone();
  extWindowNight.repeat.set(1 / 16.4, 1 / 12.2);
  extWindowNight.needsUpdate = true;

  const glassMullion = configureTexture(glassCanvas, true, maxAnisotropy, 3, 1);
  const retailStorefront = configureTexture(retailPair.albedo, true, maxAnisotropy, 2, 1);
  const retailEmissive = configureTexture(retailPair.emissive, true, maxAnisotropy, 2, 1);
  const crownSignColor = configureTexture(crownPair.albedo, true, maxAnisotropy, 1, 1);
  const crownSignEmissive = configureTexture(crownPair.emissive, true, maxAnisotropy, 1, 1);
  const crownSignBump = configureTexture(crownPair.bump, false, maxAnisotropy, 1, 1);
  crownSignColor.wrapS = THREE.ClampToEdgeWrapping;
  crownSignColor.wrapT = THREE.ClampToEdgeWrapping;
  crownSignEmissive.wrapS = THREE.ClampToEdgeWrapping;
  crownSignEmissive.wrapT = THREE.ClampToEdgeWrapping;
  crownSignBump.wrapS = THREE.ClampToEdgeWrapping;
  crownSignBump.wrapT = THREE.ClampToEdgeWrapping;

  const asphaltAlbedo = configureTexture(asphaltPair.albedo, true, maxAnisotropy, 10, 10);
  const asphaltRoughness = configureTexture(asphaltPair.roughness, false, maxAnisotropy, 10, 10);
  const sidewalkAlbedo = configureTexture(sidewalkCanvas, true, maxAnisotropy, 12, 12);
  const grassAlbedo = configureTexture(grassPair.albedo, true, maxAnisotropy, 6, 6);
  const grassBump = configureTexture(grassPair.bump, false, maxAnisotropy, 6, 6);
  const woodDeckAlbedo = configureTexture(woodPair.albedo, true, maxAnisotropy, 4, 4);
  const woodDeckBump = configureTexture(woodPair.bump, false, maxAnisotropy, 4, 4);
  const poolTileAlbedo = configureTexture(poolCanvas, true, maxAnisotropy, 3, 2);
  const barkAlbedo = configureTexture(barkPair.albedo, true, maxAnisotropy, 1, 3);
  const barkBump = configureTexture(barkPair.bump, false, maxAnisotropy, 1, 3);

  const leafClusterAlbedo = configureTexture(leafCanvas, true, maxAnisotropy, 1, 1);
  leafClusterAlbedo.wrapS = THREE.ClampToEdgeWrapping;
  leafClusterAlbedo.wrapT = THREE.ClampToEdgeWrapping;

  const blossomClusterAlbedo = configureTexture(blossomCanvas, true, maxAnisotropy, 1, 1);
  blossomClusterAlbedo.wrapS = THREE.ClampToEdgeWrapping;
  blossomClusterAlbedo.wrapT = THREE.ClampToEdgeWrapping;

  const palmFrondAlbedo = configureTexture(palmCanvas, true, maxAnisotropy, 1, 1);
  palmFrondAlbedo.wrapS = THREE.ClampToEdgeWrapping;
  palmFrondAlbedo.wrapT = THREE.ClampToEdgeWrapping;

  const cityBuildingFacade = configureTexture(cityPair.albedo, true, maxAnisotropy, 1, 1);
  const cityBuildingEmissive = configureTexture(cityPair.emissive, true, maxAnisotropy, 1, 1);
  const cityGlassFacade = configureTexture(cityPair.glassAlbedo, true, maxAnisotropy, 1, 1);
  const cityWarmFacade = configureTexture(cityPair.warmAlbedo, true, maxAnisotropy, 1, 1);

  const contactShadow = configureTexture(shadowCanvas, true, maxAnisotropy, 1, 1);
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  const all = [
    concreteAlbedo,
    concreteBump,
    darkWallAlbedo,
    windowFacadeDay,
    windowFacadeNight,
    extWindowDay,
    extWindowNight,
    glassMullion,
    retailStorefront,
    retailEmissive,
    crownSignColor,
    crownSignEmissive,
    crownSignBump,
    asphaltAlbedo,
    asphaltRoughness,
    sidewalkAlbedo,
    grassAlbedo,
    grassBump,
    woodDeckAlbedo,
    woodDeckBump,
    poolTileAlbedo,
    barkAlbedo,
    barkBump,
    leafClusterAlbedo,
    blossomClusterAlbedo,
    palmFrondAlbedo,
    cityBuildingFacade,
    cityBuildingEmissive,
    cityGlassFacade,
    cityWarmFacade,
    contactShadow,
  ];

  return {
    concreteAlbedo,
    concreteBump,
    darkWallAlbedo,
    windowFacadeDay,
    windowFacadeNight,
    extWindowDay,
    extWindowNight,
    glassMullion,
    retailStorefront,
    retailEmissive,
    crownSignColor,
    crownSignEmissive,
    crownSignBump,
    asphaltAlbedo,
    asphaltRoughness,
    sidewalkAlbedo,
    grassAlbedo,
    grassBump,
    woodDeckAlbedo,
    woodDeckBump,
    poolTileAlbedo,
    barkAlbedo,
    barkBump,
    leafClusterAlbedo,
    blossomClusterAlbedo,
    palmFrondAlbedo,
    cityBuildingFacade,
    cityBuildingEmissive,
    cityGlassFacade,
    cityWarmFacade,
    contactShadow,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
