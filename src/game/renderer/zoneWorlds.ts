// Bespoke architectural & atmospheric parallax worlds for zones 6..9
// (Solar Cathedral, Bio-Abyss, Neon Overpass, Astral Ruins)
// plus world-anchored volumetric light beams and neon/shadow fixtures.
// Pure Canvas 2D renderer module; zero simulation mutation.

import type { ZoneId, ZoneTheme } from '../types';

function seededRand(seed: number): () => number {
  let s = Math.max(1, seed | 0);
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

export interface BakedZoneLayers {
  far: HTMLCanvasElement;
  mid: HTMLCanvasElement;
  near: HTMLCanvasElement;
}

export function buildBespokeZoneBackdrop(zoneId: ZoneId, theme: ZoneTheme): BakedZoneLayers | null {
  if (zoneId < 6) return null;
  const far = document.createElement('canvas');
  const mid = document.createElement('canvas');
  const near = document.createElement('canvas');
  far.width = mid.width = near.width = 1600;
  far.height = mid.height = near.height = 900;

  const fg = far.getContext('2d')!;
  const mg = mid.getContext('2d')!;
  const ng = near.getContext('2d')!;

  if (zoneId === 8) paintSolarCathedral(fg, mg, ng, theme);
  else if (zoneId === 9) paintBioAbyss(fg, mg, ng, theme);
  else if (zoneId === 10) paintNeonOverpass(fg, mg, ng, theme);
  else if (zoneId === 11) paintAstralRuins(fg, mg, ng, theme);

  return { far, mid, near };
}

/* ============================================================================
   ZONE 6: SOLAR CATHEDRAL — Rose Window, Flying Buttresses & Stained Glass
   ============================================================================ */
function paintSolarCathedral(
  fg: CanvasRenderingContext2D,
  mg: CanvasRenderingContext2D,
  ng: CanvasRenderingContext2D,
  theme: ZoneTheme
): void {
  const rnd = seededRand(6061);

  // FAR: Deep plum-obsidian vaulted hall with warm amber horizon haze
  const sky = fg.createLinearGradient(0, 0, 0, 900);
  sky.addColorStop(0, '#090410');
  sky.addColorStop(0.45, '#190c1b');
  sky.addColorStop(0.82, '#2d1812');
  sky.addColorStop(1, '#3d2211');
  fg.fillStyle = sky;
  fg.fillRect(0, 0, 1600, 900);

  // Soft golden aura radiating behind the monumental rose window
  const rx = 800;
  const ry = 290;
  const roseGlow = fg.createRadialGradient(rx, ry, 24, rx, ry, 420);
  roseGlow.addColorStop(0, 'rgba(255, 226, 138, 0.42)');
  roseGlow.addColorStop(0.32, 'rgba(245, 158, 11, 0.18)');
  roseGlow.addColorStop(0.7, 'rgba(180, 83, 9, 0.06)');
  roseGlow.addColorStop(1, 'rgba(0,0,0,0)');
  fg.fillStyle = roseGlow;
  fg.fillRect(rx - 420, ry - 420, 840, 840);

  // Tall Gothic pointed lancet stained-glass windows flanking the rose window
  const lancets = [160, 340, 1260, 1440];
  for (const lx of lancets) {
    const lw = 74;
    const topY = 175 + (lx === 160 || lx === 1440 ? 45 : 0);
    fg.save();
    fg.beginPath();
    fg.moveTo(lx - lw / 2, 720);
    fg.lineTo(lx - lw / 2, topY + 60);
    fg.quadraticCurveTo(lx - lw / 2, topY, lx, topY - 40);
    fg.quadraticCurveTo(lx + lw / 2, topY, lx + lw / 2, topY + 60);
    fg.lineTo(lx + lw / 2, 720);
    fg.closePath();
    const lg = fg.createLinearGradient(lx, topY - 40, lx, 720);
    lg.addColorStop(0, '#ffe49e');
    lg.addColorStop(0.3, '#f59e0b');
    lg.addColorStop(0.68, '#b45309');
    lg.addColorStop(1, '#3b1520');
    fg.globalAlpha = 0.34;
    fg.fillStyle = lg;
    fg.fill();
    fg.globalAlpha = 0.55;
    fg.strokeStyle = '#180b18';
    fg.lineWidth = 4;
    fg.stroke();
    // Delicate leaded mullions
    fg.lineWidth = 2;
    fg.beginPath();
    fg.moveTo(lx, topY - 36);
    fg.lineTo(lx, 720);
    for (let y = topY + 90; y < 720; y += 84) {
      fg.moveTo(lx - lw / 2, y);
      fg.lineTo(lx + lw / 2, y);
    }
    fg.stroke();
    fg.restore();
  }

  // Monumental Gothic Rose Window
  fg.save();
  fg.translate(rx, ry);
  fg.globalAlpha = 0.55;
  const rInner = fg.createRadialGradient(0, 0, 10, 0, 0, 185);
  rInner.addColorStop(0, '#fff7d6');
  rInner.addColorStop(0.36, '#fbbf24');
  rInner.addColorStop(0.68, '#e11d48');
  rInner.addColorStop(0.88, '#7e22ce');
  rInner.addColorStop(1, '#120618');
  fg.fillStyle = rInner;
  fg.beginPath();
  fg.arc(0, 0, 184, 0, Math.PI * 2);
  fg.fill();
  fg.globalAlpha = 0.92;
  fg.strokeStyle = '#120616';
  fg.lineWidth = 8;
  fg.stroke();
  fg.lineWidth = 3.5;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    fg.beginPath();
    fg.moveTo(Math.cos(a) * 28, Math.sin(a) * 28);
    fg.lineTo(Math.cos(a) * 184, Math.sin(a) * 184);
    fg.stroke();
    const px = Math.cos(a + Math.PI / 12) * 134;
    const py = Math.sin(a + Math.PI / 12) * 134;
    fg.beginPath();
    fg.arc(px, py, 21, 0, Math.PI * 2);
    fg.stroke();
  }
  fg.beginPath();
  fg.arc(0, 0, 82, 0, Math.PI * 2);
  fg.stroke();
  fg.beginPath();
  fg.arc(0, 0, 28, 0, Math.PI * 2);
  fg.stroke();
  fg.restore();

  // Soft distant vaulted ceiling ribs & warm drifting dust haze
  fg.save();
  fg.strokeStyle = '#5c3c2e';
  fg.globalAlpha = 0.25;
  fg.lineWidth = 6;
  for (let x = 0; x <= 1600; x += 400) {
    fg.beginPath();
    fg.moveTo(x, 0);
    fg.quadraticCurveTo(x + 200, 180, x + 400, 0);
    fg.stroke();
  }
  for (let i = 0; i < 90; i++) {
    fg.fillStyle = i % 3 === 0 ? '#ffe49e' : '#f59e0b';
    fg.globalAlpha = 0.14 + rnd() * 0.26;
    fg.beginPath();
    fg.arc(rnd() * 1600, rnd() * 900, 0.8 + rnd() * 1.8, 0, Math.PI * 2);
    fg.fill();
  }
  fg.restore();

  // MID: Soaring fluted stone cathedral columns, pointed vaults & hanging brass chandeliers
  mg.clearRect(0, 0, 1600, 900);
  for (let i = 0; i < 4; i++) {
    const cx = i * 400 + 200;
    // Deep recessed column body
    mg.fillStyle = '#180d17';
    mg.fillRect(cx - 34, 0, 68, 900);
    // Warm sunlit golden rim highlight on side facing the rose light
    const rimGrad = mg.createLinearGradient(cx - 34, 0, cx + 34, 0);
    rimGrad.addColorStop(0, 'rgba(255, 210, 102, 0.26)');
    rimGrad.addColorStop(0.28, 'rgba(200, 146, 82, 0.08)');
    rimGrad.addColorStop(0.75, 'rgba(0,0,0,0)');
    rimGrad.addColorStop(1, 'rgba(255, 200, 120, 0.22)');
    mg.fillStyle = rimGrad;
    mg.fillRect(cx - 34, 0, 68, 900);

    // Fluted rib lines
    mg.strokeStyle = '#3d2521';
    mg.lineWidth = 2;
    for (let dx = -22; dx <= 22; dx += 11) {
      mg.beginPath();
      mg.moveTo(cx + dx, 0);
      mg.lineTo(cx + dx, 900);
      mg.stroke();
    }

    // Gothic pointed arch spanning between columns
    mg.strokeStyle = '#2a181c';
    mg.lineWidth = 20;
    mg.beginPath();
    mg.moveTo(cx, 320);
    mg.quadraticCurveTo(cx + 120, 90, cx + 200, 40);
    mg.quadraticCurveTo(cx + 280, 90, cx + 400, 320);
    mg.stroke();

    mg.strokeStyle = theme.wallEdge;
    mg.globalAlpha = 0.26;
    mg.lineWidth = 2.5;
    mg.stroke();
    mg.globalAlpha = 1;

    // Hanging gilded brass chandelier ring between columns
    const lx = cx + 200;
    const ly = 270 + (i % 2) * 55;
    mg.strokeStyle = '#6b4d32';
    mg.lineWidth = 2.5;
    mg.beginPath();
    mg.moveTo(lx, 0);
    mg.lineTo(lx, ly);
    mg.stroke();
    const glow = mg.createRadialGradient(lx, ly + 8, 4, lx, ly + 8, 76);
    glow.addColorStop(0, 'rgba(255, 226, 130, 0.45)');
    glow.addColorStop(0.5, 'rgba(245, 158, 11, 0.14)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    mg.fillStyle = glow;
    mg.fillRect(lx - 76, ly - 68, 152, 152);
    mg.strokeStyle = '#c89252';
    mg.lineWidth = 4;
    mg.beginPath();
    mg.ellipse(lx, ly + 6, 34, 8, 0, 0, Math.PI * 2);
    mg.stroke();
    for (let c = -2; c <= 2; c++) {
      mg.fillStyle = '#fff3c4';
      mg.beginPath();
      mg.arc(lx + c * 14, ly - 2, 2.5, 0, Math.PI * 2);
      mg.fill();
    }
  }

  // NEAR: Foreground flying buttress silhouettes framing deep dark shadows
  ng.clearRect(0, 0, 1600, 900);
  for (let i = 0; i < 4; i++) {
    const bx = i * 400;
    ng.fillStyle = 'rgba(11, 5, 15, 0.72)';
    ng.fillRect(bx, 0, 28, 900);
    ng.beginPath();
    ng.moveTo(bx + 28, 0);
    ng.lineTo(bx + 150, 0);
    ng.quadraticCurveTo(bx + 62, 130, bx + 28, 300);
    ng.closePath();
    ng.fill();
    ng.beginPath();
    ng.moveTo(bx + 400, 0);
    ng.lineTo(bx + 278, 0);
    ng.quadraticCurveTo(bx + 366, 130, bx + 400, 300);
    ng.closePath();
    ng.fill();

    ng.strokeStyle = 'rgba(246, 201, 120, 0.22)';
    ng.lineWidth = 2;
    ng.beginPath();
    ng.moveTo(bx + 28, 300);
    ng.quadraticCurveTo(bx + 62, 130, bx + 150, 0);
    ng.stroke();
  }
}

/* ============================================================================
   ZONE 7: BIO-ABYSS — Deep Coral Trench, Jellyfish & Glowing Flora
   ============================================================================ */
function paintBioAbyss(
  fg: CanvasRenderingContext2D,
  mg: CanvasRenderingContext2D,
  ng: CanvasRenderingContext2D,
  _theme: ZoneTheme
): void {
  const rnd = seededRand(7079);

  // FAR: Deep abyssal ocean trench gradient (bright cyan twilight surface -> pitch-teal floor)
  const sky = fg.createLinearGradient(0, 0, 0, 900);
  sky.addColorStop(0, '#0a3a4a');
  sky.addColorStop(0.26, '#052230');
  sky.addColorStop(0.65, '#03131c');
  sky.addColorStop(1, '#01080d');
  fg.fillStyle = sky;
  fg.fillRect(0, 0, 1600, 900);

  // Distant undulating canyon ridge silhouettes
  for (let layer = 0; layer < 2; layer++) {
    fg.beginPath();
    fg.moveTo(0, 900);
    for (let x = 0; x <= 1600; x += 64) {
      const h =
        (layer === 0 ? 520 : 650) +
        Math.sin(x * 0.008 + layer * 1.9) * 85 +
        Math.cos(x * 0.019 + layer) * 36;
      fg.lineTo(x, h);
    }
    fg.lineTo(1600, 900);
    fg.closePath();
    fg.fillStyle = layer === 0 ? 'rgba(6, 36, 48, 0.72)' : 'rgba(4, 22, 32, 0.85)';
    fg.fill();
  }

  // Translucent glowing jellyfish silhouettes drifting in the abyss
  const jellies = [
    { x: 260, y: 260, s: 1.15, col: '#2ef2d6' },
    { x: 760, y: 195, s: 0.82, col: '#ff4fa3' },
    { x: 1180, y: 310, s: 1.35, col: '#2ef2d6' },
    { x: 1450, y: 220, s: 0.7, col: '#a3ff6b' },
  ];
  for (const j of jellies) {
    fg.save();
    fg.translate(j.x, j.y);
    fg.scale(j.s, j.s);
    const halo = fg.createRadialGradient(0, 0, 8, 0, 10, 92);
    halo.addColorStop(0, `${j.col}55`);
    halo.addColorStop(0.55, `${j.col}16`);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    fg.fillStyle = halo;
    fg.beginPath();
    fg.arc(0, 10, 92, 0, Math.PI * 2);
    fg.fill();
    // Tentacles
    fg.strokeStyle = j.col;
    fg.lineWidth = 1.6;
    fg.globalAlpha = 0.28;
    for (let t = -3; t <= 3; t++) {
      fg.beginPath();
      fg.moveTo(t * 7, 14);
      fg.bezierCurveTo(t * 9 + 12, 58, t * 7 - 10, 96, t * 8, 134 + Math.abs(t) * 8);
      fg.stroke();
    }
    // Bell dome
    fg.globalAlpha = 0.42;
    fg.fillStyle = j.col;
    fg.beginPath();
    fg.arc(0, 12, 34, Math.PI, 0, false);
    fg.quadraticCurveTo(0, 22, -34, 12);
    fg.fill();
    fg.globalAlpha = 0.7;
    fg.fillStyle = '#e6fffb';
    fg.beginPath();
    fg.ellipse(0, 2, 16, 8, 0, Math.PI, 0, false);
    fg.fill();
    fg.restore();
  }

  // Soft distant plankton sparkles
  for (let i = 0; i < 120; i++) {
    fg.fillStyle = i % 5 === 0 ? '#ff4fa3' : i % 3 === 0 ? '#a3ff6b' : '#2ef2d6';
    fg.globalAlpha = 0.14 + rnd() * 0.34;
    fg.beginPath();
    fg.arc(rnd() * 1600, rnd() * 900, 0.8 + rnd() * 2.0, 0, Math.PI * 2);
    fg.fill();
  }
  fg.globalAlpha = 1;

  // MID: Sweeping curved coral arches & bioluminescent giant kelp stalks
  mg.clearRect(0, 0, 1600, 900);
  for (let i = 0; i < 4; i++) {
    const ax = i * 400 + 200;
    // Natural curved organic coral arch
    mg.save();
    mg.fillStyle = '#082029';
    mg.beginPath();
    mg.moveTo(ax - 190, 900);
    mg.quadraticCurveTo(ax - 180, 420, ax, 360 + (i % 2) * 80);
    mg.quadraticCurveTo(ax + 180, 420, ax + 190, 900);
    mg.lineTo(ax + 135, 900);
    mg.quadraticCurveTo(ax + 120, 500, ax, 440 + (i % 2) * 80);
    mg.quadraticCurveTo(ax - 120, 500, ax - 135, 900);
    mg.closePath();
    mg.fill();
    // Bioluminescent inner arch rim
    mg.strokeStyle = i % 2 === 0 ? 'rgba(46, 242, 214, 0.42)' : 'rgba(255, 79, 163, 0.34)';
    mg.lineWidth = 3;
    mg.beginPath();
    mg.moveTo(ax - 135, 900);
    mg.quadraticCurveTo(ax - 120, 500, ax, 440 + (i % 2) * 80);
    mg.quadraticCurveTo(ax + 120, 500, ax + 135, 900);
    mg.stroke();
    mg.restore();

    // Glowing coral pods anchored to each arch
    const podCount = 5;
    for (let p = 0; p < podCount; p++) {
      const px = ax - 110 + p * 55;
      const py = 540 + (i % 2) * 65 + Math.abs(p - 2) * 32;
      const pCol = p % 2 === 0 ? '#2ef2d6' : '#ff4fa3';
      const pg = mg.createRadialGradient(px, py, 2, px, py, 56);
      pg.addColorStop(0, `${pCol}99`);
      pg.addColorStop(0.45, `${pCol}33`);
      pg.addColorStop(1, 'rgba(0,0,0,0)');
      mg.fillStyle = pg;
      mg.fillRect(px - 56, py - 56, 112, 112);
      mg.fillStyle = '#e6fffb';
      mg.beginPath();
      mg.arc(px, py, 5.5, 0, Math.PI * 2);
      mg.fill();
    }
  }

  // NEAR: Swaying giant kelp silhouettes framing the foreground
  ng.clearRect(0, 0, 1600, 900);
  const kelps = [80, 310, 620, 910, 1210, 1480];
  for (let i = 0; i < kelps.length; i++) {
    const kx = kelps[i];
    const h = 420 + (i % 3) * 140;
    ng.strokeStyle = 'rgba(3, 18, 26, 0.8)';
    ng.lineWidth = 10;
    ng.lineCap = 'round';
    ng.beginPath();
    ng.moveTo(kx, 900);
    ng.bezierCurveTo(kx + 45, 900 - h * 0.35, kx - 55, 900 - h * 0.72, kx + 18, 900 - h);
    ng.stroke();
    // Leaf blades with subtle bioluminescent tip glow
    for (let k = 0.25; k <= 0.95; k += 0.22) {
      const ly = 900 - h * k;
      const lx = kx + Math.sin(k * 6 + i) * 26;
      const tipCol = i % 2 === 0 ? '#2ef2d6' : '#a3ff6b';
      ng.fillStyle = 'rgba(6, 36, 46, 0.75)';
      ng.beginPath();
      ng.ellipse(lx + (i % 2 === 0 ? 22 : -22), ly, 24, 7, i % 2 === 0 ? -0.35 : 0.35, 0, Math.PI * 2);
      ng.fill();
      ng.fillStyle = `${tipCol}88`;
      ng.beginPath();
      ng.arc(lx + (i % 2 === 0 ? 40 : -40), ly - 6, 3.2, 0, Math.PI * 2);
      ng.fill();
    }
  }
}

/* ============================================================================
   ZONE 8: NEON OVERPASS — Rain-Drenched Megacity, Suspension Bridge & Neon
   ============================================================================ */
function paintNeonOverpass(
  fg: CanvasRenderingContext2D,
  mg: CanvasRenderingContext2D,
  ng: CanvasRenderingContext2D,
  _theme: ZoneTheme
): void {
  const rnd = seededRand(8087);

  // FAR: Midnight violet-indigo sky with city bounce light on horizon
  const sky = fg.createLinearGradient(0, 0, 0, 900);
  sky.addColorStop(0, '#05040f');
  sky.addColorStop(0.5, '#120b2a');
  sky.addColorStop(0.84, '#2a133d');
  sky.addColorStop(1, '#3d1646');
  fg.fillStyle = sky;
  fg.fillRect(0, 0, 1600, 900);

  // Diffuse magenta + cyan skyline haze pools
  const pools = [
    { x: 340, y: 740, r: 420, c: 'rgba(255, 59, 154, 0.22)' },
    { x: 1080, y: 760, r: 460, c: 'rgba(56, 249, 255, 0.20)' },
    { x: 1460, y: 720, r: 320, c: 'rgba(255, 184, 77, 0.14)' },
  ];
  for (const p of pools) {
    const g = fg.createRadialGradient(p.x, p.y, 10, p.x, p.y, p.r);
    g.addColorStop(0, p.c);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    fg.fillStyle = g;
    fg.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
  }

  // Dense multi-tiered futuristic megacity towers with crisp lit window grids
  for (let pass = 0; pass < 2; pass++) {
    let bx = pass === 0 ? 0 : 28;
    while (bx < 1600) {
      const bw = (pass === 0 ? 74 : 96) + Math.floor(rnd() * 68);
      const bh = (pass === 0 ? 340 : 220) + Math.floor(rnd() * (pass === 0 ? 340 : 260));
      const topY = 900 - bh;
      fg.fillStyle = pass === 0 ? '#0d0920' : '#080618';
      fg.fillRect(bx, topY, bw, bh);

      // Rooftop stepped crown & glowing beacon
      if (rnd() > 0.35) {
        fg.fillRect(bx + bw * 0.2, topY - 26, bw * 0.6, 26);
        if (rnd() > 0.45) {
          fg.strokeStyle = rnd() > 0.5 ? '#ff3b9a' : '#38f9ff';
          fg.lineWidth = 2;
          fg.beginPath();
          fg.moveTo(bx + bw * 0.5, topY - 26);
          fg.lineTo(bx + bw * 0.5, topY - 68);
          fg.stroke();
          fg.fillStyle = '#ff3b9a';
          fg.beginPath();
          fg.arc(bx + bw * 0.5, topY - 70, 3, 0, Math.PI * 2);
          fg.fill();
        }
      }

      // Crisp micro-lit windows (warm amber, cyan, soft magenta)
      for (let wy = topY + 18; wy < 880; wy += 16) {
        for (let wx = bx + 10; wx < bx + bw - 12; wx += 14) {
          if (rnd() > 0.56) continue;
          const pick = rnd();
          fg.fillStyle = pick > 0.68 ? '#38f9ff' : pick > 0.34 ? '#ffb84d' : '#ff3b9a';
          fg.globalAlpha = (pass === 0 ? 0.22 : 0.42) + rnd() * 0.28;
          fg.fillRect(wx, wy, 6, 4);
        }
      }
      fg.globalAlpha = 1;
      bx += bw + 12 + Math.floor(rnd() * 18);
    }
  }

  // MID: Colossal suspension bridge pylon towers, sweeping harp cables & neon signs
  mg.clearRect(0, 0, 1600, 900);
  for (let i = 0; i < 2; i++) {
    const px = i * 800 + 260;
    // Twin pylon legs
    mg.fillStyle = '#110e24';
    mg.fillRect(px - 22, 120, 26, 780);
    mg.fillRect(px + 68, 120, 26, 780);
    mg.fillRect(px - 22, 160, 116, 22);
    mg.fillRect(px - 22, 420, 116, 20);
    // Cyan/magenta rim edge on pylon
    mg.fillStyle = 'rgba(56, 249, 255, 0.38)';
    mg.fillRect(px + 2, 120, 2.5, 780);
    mg.fillStyle = 'rgba(255, 59, 154, 0.34)';
    mg.fillRect(px + 91, 120, 2.5, 780);

    // Sweeping parabolic suspension cable + vertical suspender rods
    mg.strokeStyle = 'rgba(144, 241, 255, 0.28)';
    mg.lineWidth = 3;
    mg.beginPath();
    mg.moveTo(px + 36, 130);
    mg.quadraticCurveTo(px + 436, 610, px + 836, 130);
    mg.stroke();

    mg.lineWidth = 1.2;
    mg.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    for (let sx = 80; sx < 760; sx += 56) {
      const t = sx / 800;
      const cy = 130 + 4 * t * (1 - t) * 240;
      mg.beginPath();
      mg.moveTo(px + 36 + sx, cy);
      mg.lineTo(px + 36 + sx, 680);
      mg.stroke();
    }

    // Glowing vertical abstract neon billboards mounted on pylons
    const signX = px + 185;
    const signY = 230 + i * 70;
    const signCol = i === 0 ? '#ff3b9a' : '#38f9ff';
    const altCol = i === 0 ? '#ffb84d' : '#ff3b9a';
    const sg = mg.createRadialGradient(signX + 18, signY + 95, 8, signX + 18, signY + 95, 165);
    sg.addColorStop(0, `${signCol}88`);
    sg.addColorStop(0.45, `${signCol}2a`);
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    mg.fillStyle = sg;
    mg.fillRect(signX - 147, signY - 70, 330, 330);
    mg.fillStyle = '#090716';
    mg.fillRect(signX, signY, 36, 190);
    mg.strokeStyle = signCol;
    mg.lineWidth = 3.5;
    mg.strokeRect(signX, signY, 36, 190);
    // Abstract glowing cyber glyph bars inside billboard
    mg.fillStyle = signCol;
    for (let gy = 20; gy < 170; gy += 28) {
      mg.fillRect(signX + 8, signY + gy, 20, 4);
      mg.fillStyle = gy % 56 === 20 ? altCol : signCol;
      mg.fillRect(signX + 8, signY + gy + 9, 12 + (gy % 8), 3);
    }
  }

  // Elevated skybridge viaduct deck across lower mid-ground
  mg.fillStyle = '#0e0b22';
  mg.fillRect(0, 676, 1600, 28);
  mg.fillStyle = 'rgba(56, 249, 255, 0.55)';
  mg.fillRect(0, 676, 1600, 3);
  mg.fillStyle = 'rgba(255, 59, 154, 0.48)';
  mg.fillRect(0, 701, 1600, 3);

  // NEAR: Rain-slicked gantry beams & glowing horizontal neon tubes
  ng.clearRect(0, 0, 1600, 900);
  for (let i = 0; i < 4; i++) {
    const gx = i * 400 + 60;
    ng.fillStyle = 'rgba(5, 4, 14, 0.78)';
    ng.fillRect(gx, 0, 22, 900);
    // Glowing overhead street-lamp fixture arm
    const lampCol = i % 2 === 0 ? '#38f9ff' : '#ff3b9a';
    ng.fillStyle = 'rgba(12, 10, 28, 0.9)';
    ng.fillRect(gx + 22, 118, 92, 10);
    ng.fillStyle = lampCol;
    ng.fillRect(gx + 76, 126, 36, 4);
    const lg = ng.createRadialGradient(gx + 94, 128, 2, gx + 94, 128, 60);
    lg.addColorStop(0, `${lampCol}66`);
    lg.addColorStop(1, 'rgba(0,0,0,0)');
    ng.fillStyle = lg;
    ng.fillRect(gx + 34, 68, 120, 120);
  }
}

/* ============================================================================
   ZONE 9: ASTRAL RUINS — Total Solar Eclipse, Floating Monoliths & Rings
   ============================================================================ */
function paintAstralRuins(
  fg: CanvasRenderingContext2D,
  mg: CanvasRenderingContext2D,
  ng: CanvasRenderingContext2D,
  _theme: ZoneTheme
): void {
  const rnd = seededRand(9091);

  // FAR: Velvet obsidian-violet sky
  const sky = fg.createLinearGradient(0, 0, 0, 900);
  sky.addColorStop(0, '#04030b');
  sky.addColorStop(0.5, '#100c24');
  sky.addColorStop(1, '#23193b');
  fg.fillStyle = sky;
  fg.fillRect(0, 0, 1600, 900);

  // Crisp starfield
  for (let i = 0; i < 220; i++) {
    fg.fillStyle = i % 9 === 0 ? '#99f6e4' : i % 6 === 0 ? '#f0abfc' : '#f5e6ff';
    fg.globalAlpha = 0.25 + rnd() * 0.65;
    fg.beginPath();
    fg.arc(rnd() * 1600, rnd() * 900, 0.5 + rnd() * 1.4, 0, Math.PI * 2);
    fg.fill();
  }
  fg.globalAlpha = 1;

  // Monumental Total Solar Eclipse with golden-white corona
  const ex = 800;
  const ey = 285;
  const corona = fg.createRadialGradient(ex, ey, 94, ex, ey, 380);
  corona.addColorStop(0, 'rgba(255, 252, 240, 0.85)');
  corona.addColorStop(0.14, 'rgba(233, 213, 255, 0.42)');
  corona.addColorStop(0.38, 'rgba(153, 246, 228, 0.16)');
  corona.addColorStop(0.7, 'rgba(167, 139, 250, 0.05)');
  corona.addColorStop(1, 'rgba(0,0,0,0)');
  fg.fillStyle = corona;
  fg.beginPath();
  fg.arc(ex, ey, 380, 0, Math.PI * 2);
  fg.fill();

  // Concentric broken golden astrolabe rings orbiting the eclipse
  fg.save();
  fg.translate(ex, ey);
  fg.rotate(-0.2);
  fg.strokeStyle = 'rgba(242, 232, 255, 0.34)';
  fg.lineWidth = 3;
  fg.beginPath();
  fg.ellipse(0, 0, 290, 62, 0, 0, Math.PI * 1.6);
  fg.stroke();
  fg.strokeStyle = 'rgba(153, 246, 228, 0.38)';
  fg.lineWidth = 2;
  fg.beginPath();
  fg.ellipse(0, 0, 215, 195, 0.4, 0.4, Math.PI * 1.85);
  fg.stroke();
  fg.restore();

  // Eclipse dark moon disc + crisp pearlescent rim
  fg.fillStyle = '#05030b';
  fg.beginPath();
  fg.arc(ex, ey, 96, 0, Math.PI * 2);
  fg.fill();
  fg.strokeStyle = '#fef3c7';
  fg.lineWidth = 3;
  fg.stroke();
  // Diamond-ring glint on upper right limb
  const glint = fg.createRadialGradient(ex + 68, ey - 68, 2, ex + 68, ey - 68, 52);
  glint.addColorStop(0, 'rgba(255,255,255,0.95)');
  glint.addColorStop(0.3, 'rgba(253,230,138,0.45)');
  glint.addColorStop(1, 'rgba(0,0,0,0)');
  fg.fillStyle = glint;
  fg.fillRect(ex + 16, ey - 120, 104, 104);

  // MID: Floating shattered stone obelisks & inverted pyramids
  mg.clearRect(0, 0, 1600, 900);
  const pyramids = [
    { x: 260, y: 310, w: 112, h: 160 },
    { x: 820, y: 470, w: 96, h: 138 },
    { x: 1320, y: 290, w: 120, h: 172 },
  ];
  for (const py of pyramids) {
    // Inverted floating pyramid silhouette
    mg.fillStyle = '#19132e';
    mg.beginPath();
    mg.moveTo(py.x - py.w / 2, py.y);
    mg.lineTo(py.x + py.w / 2, py.y);
    mg.lineTo(py.x, py.y + py.h);
    mg.closePath();
    mg.fill();
    // Crisp lit side catching the eclipse
    mg.fillStyle = '#322854';
    mg.beginPath();
    mg.moveTo(py.x, py.y);
    mg.lineTo(py.x + py.w / 2, py.y);
    mg.lineTo(py.x, py.y + py.h);
    mg.closePath();
    mg.fill();
    mg.strokeStyle = 'rgba(233, 213, 255, 0.44)';
    mg.lineWidth = 2;
    mg.stroke();
    // Glowing jade-gold rune band
    mg.strokeStyle = 'rgba(153, 246, 228, 0.65)';
    mg.lineWidth = 3;
    mg.beginPath();
    mg.moveTo(py.x - py.w * 0.34, py.y + py.h * 0.32);
    mg.lineTo(py.x + py.w * 0.34, py.y + py.h * 0.32);
    mg.stroke();
    // Soft upward levitation halo under tip
    const lh = mg.createRadialGradient(py.x, py.y + py.h + 12, 3, py.x, py.y + py.h + 12, 68);
    lh.addColorStop(0, 'rgba(153, 246, 228, 0.32)');
    lh.addColorStop(1, 'rgba(0,0,0,0)');
    mg.fillStyle = lh;
    mg.fillRect(py.x - 68, py.y + py.h - 56, 136, 136);
  }

  // Tall shattered floating temple monoliths
  const monoXs = [90, 520, 1080, 1510];
  for (let i = 0; i < monoXs.length; i++) {
    const mx = monoXs[i];
    const my = 460 + (i % 2) * 70;
    mg.fillStyle = '#151029';
    mg.fillRect(mx - 26, my, 52, 460);
    mg.strokeStyle = 'rgba(242, 232, 255, 0.28)';
    mg.lineWidth = 2;
    mg.strokeRect(mx - 26, my, 52, 460);
    // Floating capstone hovering above
    mg.fillRect(mx - 26, my - 58, 52, 32);
    mg.strokeRect(mx - 26, my - 58, 52, 32);
    mg.fillStyle = 'rgba(240, 171, 252, 0.55)';
    mg.fillRect(mx - 12, my - 14, 24, 3);
  }

  // NEAR: Floating fractured stone shards framing the foreground
  ng.clearRect(0, 0, 1600, 900);
  const shards = [
    { x: 140, y: 170, w: 34, h: 90 },
    { x: 480, y: 690, w: 46, h: 120 },
    { x: 1020, y: 140, w: 38, h: 100 },
    { x: 1380, y: 650, w: 50, h: 130 },
  ];
  for (const sh of shards) {
    ng.fillStyle = 'rgba(8, 6, 18, 0.78)';
    ng.beginPath();
    ng.moveTo(sh.x, sh.y);
    ng.lineTo(sh.x + sh.w, sh.y + sh.h * 0.25);
    ng.lineTo(sh.x + sh.w * 0.72, sh.y + sh.h);
    ng.lineTo(sh.x - sh.w * 0.2, sh.y + sh.h * 0.7);
    ng.closePath();
    ng.fill();
    ng.strokeStyle = 'rgba(233, 213, 255, 0.34)';
    ng.lineWidth = 2;
    ng.stroke();
  }
}

/**
 * Draws genuine world-anchored volumetric light shafts, caustic ocean curtains,
 * angled street-lamp neon cones, and eclipse levitation beams behind the playfield.
 * Every beam scrolls naturally in world space (NOT glued to the screen!).
 */
export function drawZoneWorldLightBeams(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  viewH: number,
  theme: ZoneTheme,
  timeSec: number
): void {
  const style = theme.overlayStyle;
  if (
    style !== 'godRays' &&
    style !== 'bioPulse' &&
    style !== 'neonReflections' &&
    style !== 'eclipseHalo'
  ) {
    return;
  }

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  if (style === 'godRays') {
    // Angled golden stained-glass sunbeams pouring through cathedral arches
    const spacing = 420;
    const parallax = 0.42;
    const start = Math.floor((camX * parallax - 300) / spacing);
    const end = Math.ceil((camX * parallax + viewW + 300) / spacing);
    for (let i = start; i <= end; i++) {
      const bx = i * spacing - camX * parallax + 160;
      const sway = Math.sin(timeSec * 0.35 + i * 1.4) * 18;
      const breath = 0.72 + 0.28 * Math.sin(timeSec * 0.7 + i * 2.1);
      const topW = 68 + (Math.abs(i) % 2) * 28;
      const botW = topW * 3.1;
      const grad = ctx.createLinearGradient(bx, 0, bx + 190, viewH);
      grad.addColorStop(0, i % 3 === 0 ? '#fff1b8' : '#fbbf24');
      grad.addColorStop(0.5, i % 3 === 0 ? 'rgba(251, 191, 36, 0.28)' : 'rgba(245, 158, 11, 0.22)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.14 * breath;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + topW, 0);
      ctx.lineTo(bx + topW + botW + sway, viewH);
      ctx.lineTo(bx + botW * 0.45 + sway, viewH);
      ctx.closePath();
      ctx.fill();
    }
  } else if (style === 'bioPulse') {
    // Rippling underwater caustic light curtains descending from surface
    const spacing = 310;
    const parallax = 0.36;
    const start = Math.floor((camX * parallax - 240) / spacing);
    const end = Math.ceil((camX * parallax + viewW + 240) / spacing);
    for (let i = start; i <= end; i++) {
      const bx = i * spacing - camX * parallax + 90 + Math.sin(timeSec * 0.65 + i * 1.7) * 32;
      const wave = Math.sin(timeSec * 0.9 + i * 2.3) * 44;
      const pulse = 0.65 + 0.35 * Math.sin(timeSec * 1.15 + i * 1.9);
      const grad = ctx.createLinearGradient(bx, 0, bx + wave, viewH * 0.92);
      grad.addColorStop(0, i % 3 === 0 ? '#a3ff6b' : '#2ef2d6');
      grad.addColorStop(0.45, 'rgba(46, 242, 214, 0.18)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.11 * pulse;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(bx - 18, 0);
      ctx.lineTo(bx + 54, 0);
      ctx.lineTo(bx + 150 + wave, viewH * 0.92);
      ctx.lineTo(bx - 42 + wave, viewH * 0.92);
      ctx.closePath();
      ctx.fill();
    }
  } else if (style === 'neonReflections') {
    // World-anchored neon streetlamp & billboard cones cutting through the rain
    const spacing = 400;
    const parallax = 0.65;
    const start = Math.floor((camX * parallax - 220) / spacing);
    const end = Math.ceil((camX * parallax + viewW + 220) / spacing);
    for (let i = start; i <= end; i++) {
      const lx = i * spacing - camX * parallax + 154;
      const isCyan = Math.abs(i) % 2 === 0;
      const col = isCyan ? '#38f9ff' : '#ff3b9a';
      const flicker = 0.85 + 0.15 * Math.sin(timeSec * (isCyan ? 2.4 : 4.2) + i * 3.1);
      const grad = ctx.createLinearGradient(lx, 128, lx, viewH);
      grad.addColorStop(0, col);
      grad.addColorStop(0.42, isCyan ? 'rgba(56, 249, 255, 0.34)' : 'rgba(255, 59, 154, 0.34)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.2 * flicker;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(lx - 18, 128);
      ctx.lineTo(lx + 18, 128);
      ctx.lineTo(lx + 185, viewH);
      ctx.lineTo(lx - 185, viewH);
      ctx.closePath();
      ctx.fill();
    }
  } else if (style === 'eclipseHalo') {
    // Vertical pearlescent & jade-gold levitation pillars anchored beneath monoliths
    const spacing = 460;
    const parallax = 0.35;
    const start = Math.floor((camX * parallax - 260) / spacing);
    const end = Math.ceil((camX * parallax + viewW + 260) / spacing);
    for (let i = start; i <= end; i++) {
      const bx = i * spacing - camX * parallax + 220;
      const isJade = Math.abs(i) % 2 === 0;
      const pulse = 0.7 + 0.3 * Math.sin(timeSec * 0.8 + i * 2.5);
      const grad = ctx.createLinearGradient(bx, 0, bx, viewH);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.28, isJade ? 'rgba(153, 246, 228, 0.24)' : 'rgba(233, 213, 255, 0.24)');
      grad.addColorStop(0.75, isJade ? 'rgba(153, 246, 228, 0.12)' : 'rgba(240, 171, 252, 0.12)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.13 * pulse;
      ctx.fillStyle = grad;
      ctx.fillRect(bx - 52, 0, 104, viewH);
      ctx.globalAlpha = 0.08 * pulse;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx - 6, 0, 12, viewH);
    }
  }

  ctx.restore();
}
