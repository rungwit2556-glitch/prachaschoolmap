import * as THREE from 'three';

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createGrassTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#6ec649';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle mowed checkerboard patches
  const patch = 64;
  for (let y = 0; y < 512; y += patch) {
    for (let x = 0; x < 512; x += patch) {
      const even = ((x / patch) + (y / patch)) % 2 === 0;
      ctx.fillStyle = even ? 'rgba(255,255,255,0.045)' : 'rgba(20,83,45,0.045)';
      ctx.fillRect(x, y, patch, patch);
    }
  }

  // Soft clover / grass speckles
  for (let i = 0; i < 650; i++) {
    const rx = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const ry = (Math.sin(i * 78.233) * 19341.123) % 1;
    const px = Math.abs(rx) * 512;
    const py = Math.abs(ry) * 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(190, 242, 100, 0.25)' : 'rgba(22, 163, 74, 0.2)';
    ctx.beginPath();
    ctx.arc(px, py, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeColorTexture(canvas, anisotropy, 12, 12);
}

export function createFootballPitchTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 680;
  const ctx = canvas.getContext('2d')!;

  // Mowed turf stripes
  const stripes = 12;
  const stripeW = canvas.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#32b838' : '#28a42e';
    ctx.fillRect(i * stripeW, 0, stripeW + 1, canvas.height);
  }

  // Crisp white lines
  const pad = 42;
  const fw = canvas.width - pad * 2;
  const fh = canvas.height - pad * 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.lineWidth = 6;

  // Outer touchline & goal lines
  ctx.strokeRect(pad, pad, fw, fh);

  // Halfway line
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  ctx.beginPath();
  ctx.moveTo(cx, pad);
  ctx.lineTo(cx, canvas.height - pad);
  ctx.stroke();

  // Center circle & spot
  ctx.beginPath();
  ctx.arc(cx, cy, 82, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 8, 0, Math.PI * 2);
  ctx.fill();

  // Left & Right penalty areas
  const penW = 135;
  const penH = 310;
  const goalW = 52;
  const goalH = 150;

  ctx.strokeRect(pad, cy - penH / 2, penW, penH);
  ctx.strokeRect(pad, cy - goalH / 2, goalW, goalH);

  ctx.strokeRect(canvas.width - pad - penW, cy - penH / 2, penW, penH);
  ctx.strokeRect(canvas.width - pad - goalW, cy - goalH / 2, goalW, goalH);

  // Penalty arcs
  ctx.beginPath();
  ctx.arc(pad + 95, cy, 66, -0.68, 0.68);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(canvas.width - pad - 95, cy, 66, Math.PI - 0.68, Math.PI + 0.68);
  ctx.stroke();

  // Corner arcs
  const cornerR = 22;
  ctx.beginPath();
  ctx.arc(pad, pad, cornerR, 0, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(canvas.width - pad, pad, cornerR, Math.PI / 2, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(canvas.width - pad, canvas.height - pad, cornerR, Math.PI, Math.PI * 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(pad, canvas.height - pad, cornerR, Math.PI * 1.5, Math.PI * 2);
  ctx.stroke();

  return finalizeColorTexture(canvas, anisotropy);
}

export function createCourtTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e7dfd1';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle concrete grid slabs
  ctx.strokeStyle = 'rgba(120, 113, 108, 0.2)';
  ctx.lineWidth = 2;
  for (let i = 64; i < 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Painted multi-sport court markings
  ctx.fillStyle = 'rgba(59, 130, 246, 0.16)';
  ctx.fillRect(56, 72, 400, 368);

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.strokeRect(56, 72, 400, 368);

  ctx.beginPath();
  ctx.moveTo(56, 256);
  ctx.lineTo(456, 256);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(256, 256, 56, 0, Math.PI * 2);
  ctx.stroke();

  return finalizeColorTexture(canvas, anisotropy);
}

export function createRoadTexture(
  anisotropy: number,
  orientation: 'horizontal' | 'vertical'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle asphalt grain
  for (let i = 0; i < 420; i++) {
    const x = Math.abs(Math.sin(i * 45.123) * 256) % 256;
    const y = Math.abs(Math.cos(i * 91.771) * 256) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.08)';
    ctx.fillRect(x, y, 3, 3);
  }

  ctx.fillStyle = '#f8fafc';
  if (orientation === 'horizontal') {
    ctx.fillRect(0, 12, 256, 8);
    ctx.fillRect(0, 236, 256, 8);
    for (let x = 16; x < 256; x += 64) {
      ctx.fillRect(x, 124, 34, 8);
    }
  } else {
    ctx.fillRect(12, 0, 8, 256);
    ctx.fillRect(236, 0, 8, 256);
    for (let y = 16; y < 256; y += 64) {
      ctx.fillRect(124, y, 8, 34);
    }
  }

  return finalizeColorTexture(
    canvas,
    anisotropy,
    orientation === 'horizontal' ? 8 : 1,
    orientation === 'vertical' ? 4 : 1
  );
}

export function createSchoolSignTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 360;
  const ctx = canvas.getContext('2d')!;

  // Royal blue signboard background with gold border
  const grad = ctx.createLinearGradient(0, 0, 0, 360);
  grad.addColorStop(0, '#1d4ed8');
  grad.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 360);

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 18;
  ctx.strokeRect(18, 18, 988, 324);

  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, 952, 288);

  // Thai school title
  ctx.fillStyle = '#fde047';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 76px "Prompt", "Sarabun", sans-serif';
  ctx.fillText('โรงเรียนเทศบาล', 512, 128);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 84px "Prompt", "Sarabun", sans-serif';
  ctx.fillText('ท่าเรือประชานุกูล', 512, 232);

  return finalizeColorTexture(canvas, anisotropy);
}

export function createThaiFlagTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 170;
  const ctx = canvas.getContext('2d')!;

  const h = canvas.height;
  // Standard Thai flag proportions 1:1:2:1:1
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 256, h / 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, h / 6, 256, h / 6);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(0, (h * 2) / 6, 256, (h * 2) / 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, (h * 4) / 6, 256, h / 6);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, (h * 5) / 6, 256, h / 6);

  return finalizeColorTexture(canvas, anisotropy);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 12, 64, 64, 62);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.36)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.14)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
