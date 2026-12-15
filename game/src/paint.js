// Procedural scene painter for Lentera Kembar.
// One skeleton layout, six themed dresses. Both panels are painted by the
// same function with the same seed and the same clock; the right panel only
// differs where a difference id says so. That is the whole trick of the game,
// and it guarantees the two pictures are identical everywhere else.

import { PANEL_W, PANEL_H } from './levels.js';

// Small owned PRNG (mulberry32): same seed, same scene, on every machine.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const THEMES = {
  market:  { sky: ['#1b2350', '#3a2a63', '#7a3b5e'], far: '#2a2a55', near: '#3d3468', ground: '#4a3560', ground2: '#5b4370', accent: '#ffb84d', sign: 'PASAR', tower: 'clock' },
  harbor:  { sky: ['#2c3e70', '#b3543f', '#f2a65a'], far: '#4a3a5e', near: '#5e4460', ground: '#2e4a63', ground2: '#3a5f7a', accent: '#ffd166', sign: 'DERMAGA', tower: 'lighthouse' },
  garden:  { sky: ['#7ec8e3', '#bfe8d8', '#fdf3c9'], far: '#5e9e7a', near: '#47855f', ground: '#5da463', ground2: '#74bc7c', accent: '#ff8fab', sign: 'TAMAN', tower: 'clock' },
  station: { sky: ['#3a3a6e', '#9e5a7a', '#f7c59f'], far: '#453a63', near: '#574a75', ground: '#5a4a52', ground2: '#6e5c63', accent: '#ffd166', sign: 'STASIUN', tower: 'clock' },
  kitchen: { sky: ['#6e3b2a', '#96502f', '#c97b4a'], far: '#7a4530', near: '#8a5138', ground: '#7a4a33', ground2: '#8f5a3d', accent: '#ffd166', sign: 'WARUNG', tower: 'shelf' },
  rooftop: { sky: ['#0d1233', '#232a5e', '#4a3a7a'], far: '#1c2148', near: '#2a3060', ground: '#33305e', ground2: '#403d70', accent: '#8be9fd', sign: 'ATAP KOTA', tower: 'tank' },
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function tri(ctx, x1, y1, x2, y2, x3, y3, fill) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
}

// variant: 'A' (original) or 'B' (twin). diffs: Set of active difference ids.
export function paintScene(ctx, ox, oy, level, variant, diffs, t) {
  const th = THEMES[level.theme];
  const has = (id) => variant === 'B' && diffs.has(id);
  const rand = rng(level.seed);
  ctx.save();
  ctx.translate(ox, oy);
  ctx.beginPath(); ctx.rect(0, 0, PANEL_W, PANEL_H); ctx.clip();

  // --- sky ---
  const sky = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  sky.addColorStop(0, th.sky[0]); sky.addColorStop(0.55, th.sky[1]); sky.addColorStop(1, th.sky[2]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, PANEL_W, PANEL_H);

  const night = level.theme !== 'garden';
  // stars (twinkle, identical in both panels)
  if (night) {
    for (let i = 0; i < 70; i++) {
      const x = rand() * PANEL_W, y = rand() * 240, r = 0.8 + rand() * 1.6;
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 0.0016 + i * 1.7));
      ctx.globalAlpha = tw * 0.9;
      circle(ctx, x, y, r, '#fff7d6');
    }
    ctx.globalAlpha = 1;
  } else {
    rand(); // keep the stream aligned across themes
    for (let i = 0; i < 69; i++) rand();
  }

  // moon / sun — difference: crescent vs full
  if (level.theme === 'garden') {
    circle(ctx, 522, 68, 30, '#ffd93b');
    circle(ctx, 522, 68, 38, 'rgba(255,217,59,0.25)');
    if (has('moon')) { circle(ctx, 506, 56, 24, th.sky[0]); }
  } else {
    circle(ctx, 522, 68, 27, '#f7ead1');
    circle(ctx, 514, 60, 5, '#e3d3ae'); circle(ctx, 532, 78, 4, '#e3d3ae');
    if (!has('moon')) circle(ctx, 506, 56, 24, th.sky[0]); // crescent in A
    // B with moon diff: full moon stays
  }

  // clouds (slow identical drift)
  const drift = Math.sin(t * 0.00008) * 10;
  ctx.fillStyle = night ? 'rgba(240,235,255,0.20)' : 'rgba(255,255,255,0.85)';
  for (const [cx, cy, s] of [[118, 72, 1], [338, 52, 0.8], [452, 96, 0.65]]) {
    const x = cx + drift * s;
    ctx.beginPath();
    ctx.ellipse(x, cy, 44 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 28 * s, cy + 5 * s, 30 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 30 * s, cy + 5 * s, 32 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // birds — difference: 3 vs 2
  ctx.strokeStyle = night ? '#141433' : '#33526b';
  ctx.lineWidth = 3; ctx.lineCap = 'round';
  const birdCount = has('birds') ? 2 : 3;
  const flap = Math.sin(t * 0.012) * 4;
  [[196, 112], [228, 100], [258, 116]].slice(0, birdCount).forEach(([x, y]) => {
    ctx.beginPath();
    ctx.moveTo(x - 13, y + flap); ctx.quadraticCurveTo(x - 4, y - 7, x, y);
    ctx.quadraticCurveTo(x + 4, y - 7, x + 13, y + flap);
    ctx.stroke();
  });

  // --- distant silhouette, theme flavour ---
  ctx.fillStyle = th.far;
  if (level.theme === 'harbor') {
    // ship masts + hulls on the horizon
    for (const [x, s] of [[70, 1], [470, 0.8]]) {
      ctx.fillRect(x, 300 - 70 * s, 5, 80 * s);
      tri(ctx, x + 4, 300 - 68 * s, x + 4, 300 - 12 * s, x + 44 * s, 300 - 12 * s, th.far);
      ctx.beginPath(); ctx.moveTo(x - 34 * s, 302); ctx.lineTo(x + 58 * s, 302);
      ctx.lineTo(x + 44 * s, 318); ctx.lineTo(x - 20 * s, 318); ctx.closePath(); ctx.fill();
    }
  } else if (level.theme === 'station') {
    // train silhouette
    rr(ctx, 356, 268, 228, 44, 8); ctx.fill();
    rr(ctx, 540, 248, 48, 64, 6); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    for (let i = 0; i < 6; i++) ctx.fillRect(368 + i * 36, 280, 22, 16);
    ctx.fillStyle = th.far;
    circle(ctx, 396, 318, 13, th.far); circle(ctx, 470, 318, 13, th.far); circle(ctx, 556, 318, 15, th.far);
  } else if (level.theme === 'rooftop') {
    // antennas + water towers
    for (const x of [64, 150, 452, 548]) {
      ctx.fillRect(x, 196, 4, 116);
      ctx.fillRect(x - 20, 214, 44, 3); ctx.fillRect(x - 14, 236, 32, 3);
      circle(ctx, x + 2, 192, 4, '#ff5a5a');
    }
  } else if (level.theme === 'garden') {
    for (const [x, s] of [[60, 1], [150, 0.8], [470, 0.9], [552, 0.75]]) {
      ctx.fillRect(x - 4, 300 - 44 * s, 8, 48 * s);
      circle(ctx, x, 300 - 74 * s, 36 * s, th.far);
      circle(ctx, x - 26 * s, 300 - 52 * s, 24 * s, th.far);
      circle(ctx, x + 26 * s, 300 - 52 * s, 24 * s, th.far);
    }
  } else if (level.theme === 'kitchen') {
    // shelves with jars
    for (const y of [216, 272]) {
      ctx.fillRect(24, y + 34, 552, 7);
      for (let i = 0; i < 9; i++) {
        const x = 44 + i * 62 + rand() * 10;
        rr(ctx, x, y + 34 - 26 - rand() * 8, 26, 30, 5); ctx.fill();
      }
    }
  }

  // --- building row with lit windows ---
  const buildingXs = [0, 86, 168, 392, 474];
  const buildingWs = [86, 82, 74, 82, 126];
  buildingXs.forEach((bx, bi) => {
    const bh = 150 + ((bi * 47 + level.seed) % 70);
    const by = 356 - bh;
    ctx.fillStyle = bi % 2 ? th.near : th.far;
    ctx.fillRect(bx, by, buildingWs[bi], bh);
    tri(ctx, bx - 4, by, bx + buildingWs[bi] / 2, by - 26, bx + buildingWs[bi] + 4, by, th.far);
    for (let wy = by + 22; wy < 340; wy += 34) {
      for (let wx = bx + 12; wx < bx + buildingWs[bi] - 16; wx += 28) {
        const lit = rand() > 0.42;
        ctx.fillStyle = lit ? '#ffd98a' : 'rgba(20,20,45,0.55)';
        ctx.fillRect(wx, wy, 15, 20);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(wx + 6, wy, 2, 20);
      }
    }
  });
  // the one window that can differ (forced position 118,262)
  ctx.fillStyle = has('window') ? 'rgba(20,20,45,0.8)' : '#ffe9a8';
  ctx.fillRect(110, 252, 17, 22);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
  ctx.strokeRect(110, 252, 17, 22);
  ctx.beginPath(); ctx.moveTo(118, 252); ctx.lineTo(118, 274); ctx.stroke();

  // --- central tower (clock / lighthouse / shelf / tank) ---
  ctx.fillStyle = th.near;
  ctx.fillRect(268, 196, 64, 160);
  tri(ctx, 258, 198, 300, 158, 342, 198, th.far);
  if (th.tower === 'lighthouse') {
    ctx.fillStyle = '#e8e3d8'; ctx.fillRect(268, 226, 64, 18); ctx.fillRect(268, 272, 64, 18);
    ctx.fillStyle = '#c94f4f'; ctx.fillRect(268, 249, 64, 18);
  }
  if (th.tower === 'tank') {
    rr(ctx, 262, 168, 76, 44, 10); ctx.fillStyle = '#4a4478'; ctx.fill();
    ctx.fillStyle = '#37335e'; ctx.fillRect(262, 186, 76, 6);
  }
  // clock face — difference: hands move
  circle(ctx, 300, 240, 27, '#fdf6e3');
  ctx.strokeStyle = '#4a3560'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(300, 240, 27, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#4a3560';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    circle(ctx, 300 + Math.sin(a) * 21, 240 - Math.cos(a) * 21, 1.8, '#4a3560');
  }
  const hourA = has('clock') ? 2.6 : 5.2;   // ~5 o'clock vs ~8:30-ish
  const minA = has('clock') ? 0.4 : 3.6;
  ctx.strokeStyle = '#33304e'; ctx.lineCap = 'round';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(300, 240);
  ctx.lineTo(300 + Math.sin(hourA) * 14, 240 - Math.cos(hourA) * 14); ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(300, 240);
  ctx.lineTo(300 + Math.sin(minA) * 20, 240 - Math.cos(minA) * 20); ctx.stroke();
  circle(ctx, 300, 240, 3.5, '#c94f4f');
  // tower door + window
  rr(ctx, 286, 310, 28, 46, 12); ctx.fillStyle = '#2e2a4e'; ctx.fill();
  circle(ctx, 300, 292, 8, '#ffd98a');

  // --- lantern string ---
  const wireY = (x) => 128 + 30 * Math.sin((Math.PI * x) / PANEL_W);
  ctx.strokeStyle = 'rgba(20,16,40,0.7)'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 0; x <= PANEL_W; x += 12) {
    const y = wireY(x);
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  const lanternColors = ['#ff6b6b', '#ffd166', '#6bcbff', '#ff9f45', '#95e06c', '#ff8fab', '#ffd166', '#6bcbff', '#ff6b6b'];
  [60, 120, 180, 240, 300, 360, 420, 480, 540].forEach((x, i) => {
    const sway = Math.sin(t * 0.002 + i * 0.9) * 3;
    const y = wireY(x) + 26;
    ctx.strokeStyle = 'rgba(20,16,40,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, wireY(x)); ctx.lineTo(x + sway, y - 16); ctx.stroke();
    let color = lanternColors[i];
    if (i === 3 && has('lantern')) color = '#4dd0c4'; // orange -> teal
    ctx.globalAlpha = 0.28; circle(ctx, x + sway, y, 24, color); ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.ellipse(x + sway, y, 15, 18, 0, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.6;
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath(); ctx.ellipse(x + sway + dx * 0.4, y, 6, 17, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(x + sway - 6, y - 21, 12, 5);
    ctx.fillRect(x + sway - 6, y + 16, 12, 5);
    ctx.strokeStyle = '#c94f4f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + sway, y + 21); ctx.lineTo(x + sway, y + 30); ctx.stroke();
  });

  // --- ground ---
  ctx.fillStyle = th.ground; ctx.fillRect(0, 356, PANEL_W, PANEL_H - 356);
  ctx.fillStyle = th.ground2;
  ctx.beginPath(); ctx.ellipse(300, 560, 380, 90, 0, Math.PI, Math.PI * 2); ctx.fill();
  if (level.theme === 'harbor') {
    ctx.strokeStyle = 'rgba(255,230,180,0.5)'; ctx.lineWidth = 2.5;
    for (let i = 0; i < 8; i++) {
      const y = 392 + i * 18, off = Math.sin(t * 0.003 + i * 1.3) * 12;
      ctx.beginPath();
      ctx.moveTo(20 + off + (i % 3) * 60, y);
      ctx.lineTo(120 + off + (i % 3) * 60, y);
      ctx.moveTo(360 - off, y + 6); ctx.lineTo(470 - off, y + 6);
      ctx.stroke();
    }
  }
  if (level.theme === 'station') {
    ctx.fillStyle = '#3d3238'; ctx.fillRect(0, 428, PANEL_W, 10);
    ctx.fillStyle = '#8a7a6a';
    for (let x = 8; x < PANEL_W; x += 34) ctx.fillRect(x, 424, 18, 18);
  }
  // stepping stones / path
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.ellipse(70 + i * 92, 528 - (i % 2) * 8, 30, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- stall with awning (left-centre) ---
  ctx.fillStyle = '#6e4a33'; ctx.fillRect(118, 404, 134, 76);
  ctx.fillStyle = '#8a5f40'; ctx.fillRect(110, 396, 150, 14);
  // goods on the counter
  const goods = ['#ff6b6b', '#ffd166', '#95e06c', '#ff9f45', '#ff8fab', '#6bcbff'];
  goods.forEach((c, i) => {
    circle(ctx, 132 + i * 21, 388 - (i % 2) * 7, 10, c);
    circle(ctx, 128 + i * 21, 384 - (i % 2) * 7, 3.5, 'rgba(255,255,255,0.55)');
  });
  // awning — difference: stripe colour
  const stripeA = has('awning') ? '#4dd0c4' : '#e05252';
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i % 2 ? '#fdf6e3' : stripeA;
    ctx.beginPath();
    const x = 104 + i * 24;
    ctx.moveTo(x, 362); ctx.lineTo(x + 24, 362); ctx.lineTo(x + 19, 398); ctx.lineTo(x + 5, 398);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 12, 398, 10, 0, Math.PI); ctx.fill();
  }
  ctx.fillStyle = '#5a3d28';
  ctx.fillRect(108, 362, 6, 118); ctx.fillRect(258, 362, 6, 118);

  // crates + barrel right of stall
  ctx.fillStyle = '#9a6b42'; ctx.fillRect(286, 444, 40, 36);
  ctx.strokeStyle = '#6e4a2a'; ctx.lineWidth = 3; ctx.strokeRect(286, 444, 40, 36);
  ctx.beginPath(); ctx.moveTo(286, 444); ctx.lineTo(326, 480); ctx.moveTo(326, 444); ctx.lineTo(286, 480); ctx.stroke();
  ctx.fillStyle = '#7a5230';
  ctx.beginPath(); ctx.ellipse(348, 462, 17, 21, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#54381f'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(348, 452, 16, 6, 0, 0, Math.PI); ctx.stroke();

  // --- tree (right) with fruit — difference: fruit count/colour ---
  ctx.fillStyle = '#5a3d28';
  ctx.beginPath();
  ctx.moveTo(494, 486); ctx.quadraticCurveTo(500, 420, 496, 386);
  ctx.lineTo(514, 386); ctx.quadraticCurveTo(512, 430, 518, 486);
  ctx.closePath(); ctx.fill();
  const leaf = level.theme === 'garden' ? '#3f9e57' : '#2f6e4f';
  circle(ctx, 505, 332, 52, leaf);
  circle(ctx, 462, 360, 36, leaf);
  circle(ctx, 548, 360, 36, leaf);
  circle(ctx, 505, 306, 38, leaf);
  ctx.globalAlpha = 0.35; circle(ctx, 488, 318, 30, '#b8f0c0'); ctx.globalAlpha = 1;
  const fruitSpots = [[478, 322], [516, 306], [540, 344], [492, 362], [526, 372], [466, 352], [505, 338]];
  const fruitCount = has('tree') ? 3 : 7;
  fruitSpots.slice(0, fruitCount).forEach(([x, y]) => {
    circle(ctx, x, y, 8, has('tree') ? '#ffd166' : '#ff5a5a');
    circle(ctx, x - 2.5, y - 2.5, 2.6, 'rgba(255,255,255,0.7)');
  });

  // --- balloons — difference: one missing ---
  const balloonCols = ['#ff6b6b', '#6bcbff', '#ffd166'];
  const balloonN = has('balloon') ? 2 : 3;
  ctx.strokeStyle = 'rgba(30,25,55,0.6)'; ctx.lineWidth = 1.8;
  [[430, 238], [452, 222], [474, 240]].slice(0, balloonN).forEach(([x, y], i) => {
    const bob = Math.sin(t * 0.0024 + i * 1.4) * 4;
    ctx.beginPath(); ctx.moveTo(452, 330);
    ctx.quadraticCurveTo(x, y + 60, x, y + 26 + bob); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, y + bob, 17, 21, 0, 0, Math.PI * 2);
    ctx.fillStyle = balloonCols[i]; ctx.fill();
    ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.ellipse(x - 6, y - 7 + bob, 5, 8, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.globalAlpha = 1;
    tri(ctx, x - 4, y + 20 + bob, x + 4, y + 20 + bob, x, y + 27 + bob, balloonCols[i]);
  });

  // --- signpost — difference: arrow direction ---
  ctx.fillStyle = '#6e4a2a'; ctx.fillRect(70, 322, 8, 92);
  const dir = has('sign') ? -1 : 1;
  ctx.fillStyle = '#a9743f';
  ctx.beginPath();
  const sx = 74, sy = 330;
  ctx.moveTo(sx - 34 * dir, sy); ctx.lineTo(sx + 22 * dir, sy);
  ctx.lineTo(sx + 40 * dir, sy + 11); ctx.lineTo(sx + 22 * dir, sy + 22);
  ctx.lineTo(sx - 34 * dir, sy + 22);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6e4a2a'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#fdf6e3';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(th.sign, sx - 2 * dir, sy + 11);
  // small round sign below
  circle(ctx, 74, 374, 15, '#e05252');
  circle(ctx, 74, 374, 10, '#fdf6e3');
  ctx.fillStyle = '#e05252'; ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('!', 74, 375);

  // --- cart / boat with flag (bottom-left) — difference: flag colour ---
  ctx.fillStyle = level.theme === 'harbor' ? '#7a4a33' : '#8a5f40';
  ctx.beginPath();
  ctx.moveTo(52, 478); ctx.lineTo(158, 478); ctx.lineTo(142, 506); ctx.lineTo(68, 506);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6e4a2a'; ctx.fillRect(52, 470, 106, 10);
  circle(ctx, 78, 512, 12, '#4a3560'); circle(ctx, 132, 512, 12, '#4a3560');
  circle(ctx, 78, 512, 5, '#c9b8e8'); circle(ctx, 132, 512, 5, '#c9b8e8');
  // cargo
  circle(ctx, 84, 462, 13, '#ffb84d'); circle(ctx, 108, 458, 14, '#ff8fab'); circle(ctx, 130, 463, 12, '#95e06c');
  ctx.strokeStyle = '#54381f'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(104, 470); ctx.lineTo(104, 428); ctx.stroke();
  const wave = Math.sin(t * 0.006) * 3;
  ctx.fillStyle = has('flag') ? '#4dd0c4' : '#ff5a5a';
  ctx.beginPath();
  ctx.moveTo(104, 428); ctx.quadraticCurveTo(122, 424 + wave, 140, 432 + wave);
  ctx.quadraticCurveTo(122, 440 + wave, 104, 446);
  ctx.closePath(); ctx.fill();

  // --- characters ---
  drawPerson(ctx, 252, 486, t, 0, has('hat') ? '#4dd0c4' : '#ff5a5a', '#3a6ea5', '#ffd9b3');
  drawPerson(ctx, 394, 490, t, 2.1, '#ffd166', '#7a4a8a', '#c98a5e');
  // umbrella over second person — difference: missing
  if (!has('umbrella')) {
    ctx.strokeStyle = '#54381f'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(394, 486); ctx.lineTo(394, 414); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#fdf6e3' : '#e05252';
      ctx.beginPath();
      ctx.moveTo(394, 406);
      ctx.arc(394, 414, 52, Math.PI + (i * Math.PI) / 6, Math.PI + ((i + 1) * Math.PI) / 6);
      ctx.closePath(); ctx.fill();
    }
    circle(ctx, 394, 404, 4, '#ffd166');
  }

  // --- cat — difference: present vs gone ---
  if (!has('cat')) {
    const tail = Math.sin(t * 0.005) * 6;
    ctx.fillStyle = '#f2a65a';
    ctx.beginPath(); ctx.ellipse(460, 506, 20, 13, 0, 0, Math.PI * 2); ctx.fill();
    circle(ctx, 444, 496, 11, '#f2a65a');
    tri(ctx, 436, 490, 438, 478, 444, 487, '#f2a65a');
    tri(ctx, 446, 487, 452, 478, 454, 490, '#f2a65a');
    ctx.strokeStyle = '#f2a65a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(478, 502);
    ctx.quadraticCurveTo(494, 492, 490 + tail, 474); ctx.stroke();
    ctx.strokeStyle = '#c97b3a'; ctx.lineWidth = 3;
    for (const dx of [-6, 2, 10]) {
      ctx.beginPath(); ctx.moveTo(460 + dx, 496); ctx.lineTo(460 + dx, 512); ctx.stroke();
    }
    circle(ctx, 441, 495, 1.8, '#33304e'); circle(ctx, 448, 495, 1.8, '#33304e');
    ctx.strokeStyle = '#33304e'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(444, 500, 3, 0.2, Math.PI - 0.2); ctx.stroke();
  } else {
    // a small paw-print trail where the cat was
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (const [x, y] of [[446, 508], [462, 514], [478, 508]]) {
      ctx.beginPath(); ctx.ellipse(x, y, 6, 4.5, 0.4, 0, Math.PI * 2); ctx.fill();
    }
  }

  // --- flower bed — difference: colour ---
  const flowerCol = has('flower') ? '#6bcbff' : '#ff8fab';
  ctx.fillStyle = '#2f6e4f';
  ctx.beginPath(); ctx.ellipse(332, 522, 56, 14, 0, 0, Math.PI * 2); ctx.fill();
  [[296, 514], [318, 508], [340, 514], [362, 508], [306, 522], [352, 522]].forEach(([x, y]) => {
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      circle(ctx, x + Math.cos(a) * 6, y + Math.sin(a) * 6, 5.5, flowerCol);
    }
    circle(ctx, x, y, 4, '#ffd93b');
  });
  // extra small flowers scattered (identical both panels)
  for (let i = 0; i < 14; i++) {
    const x = 24 + rand() * 552, y = 492 + rand() * 40;
    circle(ctx, x, y, 3, ['#ffd166', '#ff8fab', '#c9b8e8'][i % 3]);
  }

  // soft vignette
  const vg = ctx.createRadialGradient(300, 260, 240, 300, 280, 460);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,8,30,0.28)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, PANEL_W, PANEL_H);

  ctx.restore();
}

function drawPerson(ctx, x, groundY, t, phase, hatColor, bodyColor, skin) {
  const bob = Math.abs(Math.sin(t * 0.004 + phase)) * 3;
  const y = groundY - bob;
  // legs + shoes
  ctx.fillStyle = '#33304e';
  ctx.fillRect(x - 13, y - 26, 10, 24); ctx.fillRect(x + 3, y - 26, 10, 24);
  ctx.fillStyle = '#22203c';
  ctx.beginPath(); ctx.ellipse(x - 9, y - 1, 9, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 9, y - 1, 9, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  // body (rounded tunic)
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.moveTo(x - 19, y - 24);
  ctx.quadraticCurveTo(x - 21, y - 62, x, y - 64);
  ctx.quadraticCurveTo(x + 21, y - 62, x + 19, y - 24);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(x - 19, y - 38, 38, 6);
  // arms (one waving)
  const waveA = Math.sin(t * 0.008 + phase) * 0.35;
  ctx.strokeStyle = bodyColor; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 16, y - 56); ctx.lineTo(x - 27, y - 34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 16, y - 56);
  ctx.lineTo(x + 16 + Math.sin(0.7 + waveA) * 24, y - 56 - Math.cos(0.7 + waveA) * 24);
  ctx.stroke();
  circle(ctx, x - 27, y - 32, 5.5, skin);
  circle(ctx, x + 16 + Math.sin(0.7 + waveA) * 26, y - 56 - Math.cos(0.7 + waveA) * 26, 5.5, skin);
  // head
  circle(ctx, x, y - 78, 17, skin);
  circle(ctx, x - 6, y - 80, 2.2, '#33304e');
  circle(ctx, x + 6, y - 80, 2.2, '#33304e');
  ctx.strokeStyle = '#33304e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y - 73, 6, 0.25, Math.PI - 0.25); ctx.stroke();
  ctx.globalAlpha = 0.55;
  circle(ctx, x - 11, y - 72, 4, '#ff9f9f'); circle(ctx, x + 11, y - 72, 4, '#ff9f9f');
  ctx.globalAlpha = 1;
  // hat: brim + dome (colour can differ)
  ctx.fillStyle = hatColor;
  ctx.beginPath(); ctx.ellipse(x, y - 90, 23, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y - 90, 15, Math.PI, 0); ctx.closePath(); ctx.fill();
  circle(ctx, x, y - 106, 5, '#fdf6e3');
}
