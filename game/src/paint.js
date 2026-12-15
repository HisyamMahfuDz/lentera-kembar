// Lentera Kembar v1.2 — six hand-composed scenes, one painter per level.
// Each level owns its horizon, silhouette rhythm, palette and asset family;
// the only shared motif is a small lantern (the game's namesake). Difference
// widgets are drawn last at the exact panel coordinates in levels.js.
// Animation audit (v1.2): every moving element — swaying lanterns, bobbing
// boat/balloon, blinking beacons, laundry, fountain jet, drifting festival
// lanterns — is a pure function of the single clock `t` main.js passes in,
// and both panels receive the identical `t` and the identical seeded RNG
// sequence, so ambient motion can never masquerade as a difference.

import { DIFFS, PANEL_W, PANEL_H } from './levels.js?v=12';

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const TAU = Math.PI * 2;
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function circ(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } }
function tri(c, x1, y1, x2, y2, x3, y3, fill) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.closePath();
  c.fillStyle = fill; c.fill();
}
function seg(c, x1, y1, x2, y2, color, w = 3) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.stroke();
}
function sky(c, stops) {
  const g = c.createLinearGradient(0, 0, 0, PANEL_H);
  for (const [at, col] of stops) g.addColorStop(at, col);
  c.fillStyle = g; c.fillRect(0, 0, PANEL_W, PANEL_H);
}
function glow(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}
function stars(c, seed, n, ymax, alpha = 0.8) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    c.globalAlpha = alpha * (0.35 + r() * 0.65);
    circ(c, r() * PANEL_W, r() * ymax, 0.8 + r() * 1.6, '#fff7dd');
  }
  c.globalAlpha = 1;
}
// The one recurring motif: a small paper lantern, tinted per scene.
function lantern(c, x, y, s, body, t = 0) {
  const sway = Math.sin(t * 0.0016 + x * 0.05) * 2.2;
  seg(c, x, y - 26 * s, x + sway, y - 12 * s, 'rgba(20,14,40,0.55)', 2);
  glow(c, x + sway, y, 34 * s, 'rgba(255,190,90,0.35)');
  c.save(); c.translate(x + sway, y); c.scale(s, s);
  c.beginPath(); c.ellipse(0, 0, 13, 16, 0, 0, TAU); c.fillStyle = body; c.fill();
  c.strokeStyle = 'rgba(90,30,20,0.45)'; c.lineWidth = 1.4;
  for (const k of [-0.62, -0.3, 0, 0.3, 0.62]) {
    c.beginPath(); c.ellipse(0, 0, Math.max(2, 13 * Math.sqrt(1 - k * k)), 16, 0, 0, TAU); c.stroke();
  }
  c.fillStyle = '#7a3b2e'; c.fillRect(-6, -19, 12, 4); c.fillRect(-6, 15, 12, 4);
  seg(c, 0, 19, 0, 27, '#e8b34b', 2.4);
  c.restore();
}
function person(c, x, groundY, s, shirt, skin = '#e8b48c', hat = null) {
  seg(c, x, groundY - 34 * s, x - 9 * s, groundY, '#2c2a4a', 6 * s);
  seg(c, x, groundY - 34 * s, x + 9 * s, groundY, '#2c2a4a', 6 * s);
  rr(c, x - 11 * s, groundY - 62 * s, 22 * s, 32 * s, 8 * s); c.fillStyle = shirt; c.fill();
  seg(c, x - 10 * s, groundY - 56 * s, x - 19 * s, groundY - 34 * s, shirt, 6 * s);
  seg(c, x + 10 * s, groundY - 56 * s, x + 19 * s, groundY - 38 * s, shirt, 6 * s);
  circ(c, x, groundY - 72 * s, 10 * s, skin);
  if (hat) {
    c.beginPath(); c.ellipse(x, groundY - 79 * s, 15 * s, 4.5 * s, 0, 0, TAU);
    c.fillStyle = hat; c.fill(); circ(c, x, groundY - 82 * s, 8 * s, hat);
  }
}
function catShape(c, x, y, s, color = '#232038') {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.beginPath(); c.ellipse(0, 0, 17, 10, 0, 0, TAU); c.fillStyle = color; c.fill();
  circ(c, 15, -8, 8.5, color);
  tri(c, 9, -14, 12, -22, 15, -14, color); tri(c, 16, -15, 20, -22, 22, -13, color);
  c.beginPath(); c.moveTo(-16, -2); c.quadraticCurveTo(-30, -14, -24, -26);
  c.strokeStyle = color; c.lineWidth = 5; c.lineCap = 'round'; c.stroke();
  circ(c, 18, -9, 1.6, '#ffd166');
  c.restore();
}

// ---------- difference widgets (A = original, B = altered) ----------
function drawDiff(c, id, variant, t) {
  const d = DIFFS[id]; if (!d) return;
  const B = variant === 'B'; const { x, y } = d;
  c.save();
  switch (id) {
    case 'moon': {
      glow(c, x, y, 58, 'rgba(255,236,180,0.4)');
      circ(c, x, y, 27, '#ffe9b0');
      circ(c, x - 9, y - 6, 5, 'rgba(214,178,110,0.55)');
      circ(c, x + 8, y + 10, 4, 'rgba(214,178,110,0.5)');
      if (B) { // crescent bite — punch through to the scene behind via clip trick
        c.save(); c.beginPath(); c.arc(x, y, 27, 0, TAU); c.clip();
        c.globalCompositeOperation = 'destination-out';
        circ(c, x + 17, y - 7, 23, '#000');
        c.restore();
      }
      break;
    }
    case 'birds': {
      const offs = [[-34, 6], [0, -10], [36, 4]];
      for (let i = 0; i < (B ? 2 : 3); i++) {
        const bx = x + offs[i][0], by = y + offs[i][1] + Math.sin(t * 0.004 + i * 2) * 2;
        c.beginPath();
        c.moveTo(bx - 13, by); c.quadraticCurveTo(bx - 4, by - 9, bx, by);
        c.quadraticCurveTo(bx + 4, by - 9, bx + 13, by);
        c.strokeStyle = 'rgba(24,20,48,0.85)'; c.lineWidth = 3; c.lineCap = 'round'; c.stroke();
      }
      break;
    }
    case 'lantern': {
      // colour + size + a dark band on B, so it never reads as hue-only
      lantern(c, x, y, B ? 0.92 : 1.25, B ? '#2ec4b6' : '#ff5964', t);
      if (B) { c.fillStyle = 'rgba(16,60,58,0.85)'; c.fillRect(x - 12, y - 3, 24, 6); }
      break;
    }
    case 'clock': {
      circ(c, x, y, 30, '#fdf6e3');
      c.beginPath(); c.arc(x, y, 30, 0, TAU); c.strokeStyle = '#4a3566'; c.lineWidth = 5; c.stroke();
      for (let i = 0; i < 12; i++) {
        const a = i * TAU / 12;
        seg(c, x + Math.sin(a) * 23, y - Math.cos(a) * 23, x + Math.sin(a) * 27, y - Math.cos(a) * 27, '#4a3566', 2.4);
      }
      const hourA = (B ? 9.2 : 6.1) / 12 * TAU, minA = (B ? 0.68 : 0.08) * TAU;
      seg(c, x, y, x + Math.sin(hourA) * 15, y - Math.cos(hourA) * 15, '#33244d', 5);
      seg(c, x, y, x + Math.sin(minA) * 22, y - Math.cos(minA) * 22, '#c0392b', 3.4);
      circ(c, x, y, 3.6, '#33244d');
      break;
    }
    case 'window': {
      rr(c, x - 21, y - 27, 42, 54, 5); c.fillStyle = '#3a2c50'; c.fill();
      if (!B) glow(c, x, y, 52, 'rgba(255,205,110,0.5)');
      rr(c, x - 16, y - 22, 32, 44, 3); c.fillStyle = B ? '#241d3d' : '#ffd98a'; c.fill();
      seg(c, x, y - 22, x, y + 22, '#3a2c50', 3.4);
      seg(c, x - 16, y, x + 16, y, '#3a2c50', 3.4);
      break;
    }
    case 'balloon': {
      if (B) break;
      const bob = Math.sin(t * 0.0022) * 4;
      seg(c, x, y + 26 + bob, x - 4, y + 52, 'rgba(30,24,60,0.6)', 2);
      c.beginPath(); c.ellipse(x, y + bob, 21, 26, 0, 0, TAU); c.fillStyle = '#ff8fab'; c.fill();
      c.beginPath(); c.ellipse(x - 7, y - 9 + bob, 6, 10, -0.4, 0, TAU);
      c.fillStyle = 'rgba(255,255,255,0.55)'; c.fill();
      tri(c, x - 5, y + 24 + bob, x + 5, y + 24 + bob, x, y + 31 + bob, '#d94f70');
      break;
    }
    case 'sign': {
      seg(c, x, y - 34, x, y + 38, '#5b4232', 7);
      const dir = B ? -1 : 1;
      c.beginPath();
      c.moveTo(x - 30 * dir, y - 26); c.lineTo(x + 22 * dir, y - 26);
      c.lineTo(x + 38 * dir, y - 12); c.lineTo(x + 22 * dir, y + 2);
      c.lineTo(x - 30 * dir, y + 2); c.closePath();
      c.fillStyle = '#e8b34b'; c.fill(); c.strokeStyle = '#8a6420'; c.lineWidth = 2.4; c.stroke();
      circ(c, x - 18 * dir, y - 12, 3.4, '#8a6420');
      break;
    }
    case 'awning': {
      // B: half as many, twice-as-wide stripes — count change, not just hue
      const cols = B ? ['#7b5ea7', '#f4ead8'] : ['#ff7b54', '#fdf0d5'];
      const n = B ? 3 : 6, w = 108 / n;
      for (let i = 0; i < n; i++) {
        c.beginPath();
        c.moveTo(x - 54 + i * w, y - 20); c.lineTo(x - 54 + (i + 1) * w, y - 20);
        c.lineTo(x - 49 + (i + 1) * w, y + 12); c.lineTo(x - 59 + i * w, y + 12);
        c.closePath(); c.fillStyle = cols[i % 2]; c.fill();
        circ(c, x - 54 + (i + 0.5) * w, y + 13, w / 2, cols[i % 2]);
      }
      break;
    }
    case 'tree': {
      seg(c, x, y + 46, x, y - 6, '#5b4232', 11);
      circ(c, x, y - 34, 36, '#2e7d5b'); circ(c, x - 30, y - 12, 26, '#35916a');
      circ(c, x + 30, y - 12, 26, '#27704f'); circ(c, x, y - 8, 28, '#2f8a63');
      const fruit = B ? '#5ec8e6' : '#ff5964';
      // B: fewer, much bigger fruit — size/count change alongside colour
      const spots = B ? [[-18, -34], [20, -20], [2, -8]]
        : [[-22, -30], [14, -44], [26, -14], [-8, -12], [4, -26]];
      for (const [fx, fy] of spots) circ(c, x + fx, y + fy, B ? 9.5 : 5.5, fruit);
      break;
    }
    case 'hat': {
      person(c, x, y + 42, 1.05, '#3e7cb1', '#e8b48c', B ? null : '#e63946');
      if (B) { // tall pointed cap instead of a wide-brim hat: pure shape change
        tri(c, x - 13, y - 38, x + 13, y - 38, x + 3, y - 74, '#ffd166');
        circ(c, x + 3, y - 74, 5, '#e63946');
      }
      break;
    }
    case 'umbrella': {
      if (B) break;
      seg(c, x, y - 6, x, y + 40, '#4a3566', 4);
      c.beginPath(); c.arc(x, y - 4, 42, Math.PI, 0); c.closePath();
      c.fillStyle = '#ef476f'; c.fill();
      for (let i = 0; i < 4; i++) {
        c.beginPath(); c.arc(x - 31 + i * 21, y - 4, 10.5, 0, Math.PI); c.fillStyle = '#d63d63'; c.fill();
      }
      seg(c, x, y - 46, x, y - 56, '#4a3566', 4);
      break;
    }
    case 'flag': {
      seg(c, x - 16, y - 36, x - 16, y + 38, '#d8d2e8', 4.4);
      const wave = Math.sin(t * 0.006) * 3;
      c.beginPath();
      if (B) { // triangular pennant instead of a rectangular flag
        c.moveTo(x - 16, y - 38);
        c.quadraticCurveTo(x + 14, y - 34 + wave, x + 40, y - 26 + wave);
        c.quadraticCurveTo(x + 12, y - 20 + wave, x - 16, y - 14);
      } else {
        c.moveTo(x - 16, y - 36); c.quadraticCurveTo(x + 8, y - 40 + wave, x + 32, y - 32 + wave);
        c.quadraticCurveTo(x + 8, y - 24 + wave, x - 16, y - 18);
      }
      c.closePath();
      c.fillStyle = B ? '#4361ee' : '#e63946'; c.fill();
      circ(c, x - 16, y - 39, 4, '#ffd166');
      break;
    }
    case 'cat': if (!B) catShape(c, x, y + 8, 1.15); break;
    case 'flower': {
      seg(c, x, y + 24, x, y - 2, '#2e7d5b', 4);
      c.beginPath(); c.ellipse(x - 9, y + 12, 9, 4.5, -0.6, 0, TAU); c.fillStyle = '#35916a'; c.fill();
      const petal = B ? '#f8f4ff' : '#ff8fab';
      const petals = B ? 4 : 6; // petal count + size change, not hue alone
      for (let i = 0; i < petals; i++) {
        const a = i * TAU / petals;
        c.beginPath();
        c.ellipse(x + Math.cos(a) * 11, y - 12 + Math.sin(a) * 11, B ? 12 : 9, B ? 8 : 6, a, 0, TAU);
        c.fillStyle = petal; c.fill();
      }
      circ(c, x, y - 12, 7, '#ffd166');
      break;
    }
  }
  c.restore();
}

// ---------- Level 1 · Pasar Malam — frontal, dense, zig-zag tents ----------
function sceneMarket(c, level, t) {
  sky(c, [[0, '#2b1b4d'], [0.55, '#6d2a5e'], [0.82, '#c94f4f'], [1, '#e8845c']]);
  stars(c, level.seed, 46, 190);
  c.fillStyle = '#3a2560';
  for (const [rx, ry, rw] of [[0, 210, 120], [110, 182, 96], [196, 222, 130], [318, 190, 104], [414, 216, 118], [522, 186, 92]]) {
    c.fillRect(rx, ry, rw, 190); tri(c, rx - 6, ry, rx + rw / 2, ry - 34, rx + rw + 6, ry, '#2e1d4e');
  }
  const r = rng(level.seed + 7);
  for (let i = 0; i < 34; i++) { c.globalAlpha = 0.5 + r() * 0.5; c.fillStyle = '#ffd98a'; c.fillRect(14 + r() * 560, 215 + r() * 130, 9, 12); }
  c.globalAlpha = 1;
  c.fillStyle = '#4a2c4a'; c.fillRect(0, 398, PANEL_W, 142);
  c.fillStyle = 'rgba(255,170,90,0.14)'; c.fillRect(0, 398, PANEL_W, 10);
  const tentCols = ['#ff7b54', '#ffb84d', '#ef476f', '#f4845f', '#e85d75'];
  for (let i = 0; i < 5; i++) {
    const tx = 18 + i * 118, ty = 330 + (i % 2) * 16;
    c.fillStyle = '#5e3a52'; c.fillRect(tx, ty + 34, 104, 78);
    for (let s = 0; s < 6; s++) tri(c, tx - 6 + s * 19, ty + 36, tx + 4 + s * 19, ty - 6, tx + 14 + s * 19, ty + 36, s % 2 ? '#fdf0d5' : tentCols[i]);
    c.fillStyle = 'rgba(255,205,120,0.9)'; c.fillRect(tx + 12, ty + 52, 80, 34);
    for (let j = 0; j < 5; j++) circ(c, tx + 24 + j * 16, ty + 70, 6.5, ['#ff5964', '#ffd166', '#6bcbff', '#95e06c', '#ff8fab'][j]);
  }
  for (const [y0, sag] of [[96, 44], [150, 36]]) {
    c.beginPath(); c.moveTo(-10, y0); c.quadraticCurveTo(300, y0 + sag * 2, 610, y0 - 8);
    c.strokeStyle = 'rgba(20,14,40,0.6)'; c.lineWidth = 2.4; c.stroke();
    for (let i = 0; i <= 14; i++) {
      const u = i / 14, px = -10 + u * 620;
      const py = (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * (y0 + sag * 2) + u * u * (y0 - 8);
      circ(c, px, py + 7, 4.6, ['#ffd166', '#ff8fab', '#6bcbff', '#95e06c'][i % 4]);
    }
  }
  lantern(c, 92, 168, 0.9, '#ffb84d', t); lantern(c, 486, 150, 0.8, '#ff8fab', t);
  person(c, 128, 512, 0.95, '#7b5ea7'); person(c, 356, 520, 1.0, '#2a9d8f');
  person(c, 548, 514, 0.9, '#e76f51');
}

// ---------- Level 2 · Pelabuhan — low horizon, half water, cranes ----------
function sceneHarbor(c, level, t) {
  sky(c, [[0, '#16324a'], [0.42, '#1d5a6e'], [0.62, '#3f8e8a'], [0.72, '#e9a05b']]);
  stars(c, level.seed, 30, 150, 0.55);
  c.fillStyle = '#12303f';
  c.beginPath(); c.moveTo(0, 252);
  for (let x = 0; x <= 600; x += 60) c.lineTo(x, 238 + Math.sin(x * 0.021) * 12);
  c.lineTo(600, 268); c.lineTo(0, 268); c.closePath(); c.fill();
  const wg = c.createLinearGradient(0, 268, 0, PANEL_H);
  wg.addColorStop(0, '#1b6a7d'); wg.addColorStop(1, '#0d3a52');
  c.fillStyle = wg; c.fillRect(0, 268, PANEL_W, PANEL_H - 268);
  const r = rng(level.seed + 3);
  for (let i = 0; i < 70; i++) {
    const wy = 282 + r() * 240, wx = r() * 540, wl = 14 + r() * 46;
    c.globalAlpha = 0.12 + r() * 0.3;
    seg(c, wx, wy, wx + wl, wy, i % 5 ? '#bfe9ef' : '#ffcf8a', 2.4);
  }
  c.globalAlpha = 1;
  const cont = ['#c65d3b', '#2e6f8e', '#b3543f', '#3a7ca5', '#a34a32', '#27617d'];
  let ci = 0;
  for (const [cx, rows] of [[26, 3], [128, 2]]) {
    for (let row = 0; row < rows; row++) for (let col = 0; col < 2; col++) {
      const bx = cx + col * 86, by = 356 - row * 40;
      rr(c, bx, by, 82, 37, 3); c.fillStyle = cont[ci++ % cont.length]; c.fill();
      for (let v = 1; v < 6; v++) seg(c, bx + v * 13.5, by + 3, bx + v * 13.5, by + 34, 'rgba(10,24,36,0.35)', 2);
    }
  }
  c.fillStyle = '#22404f'; c.fillRect(0, 394, 300, 16);
  seg(c, 452, 398, 452, 168, '#d97742', 11); seg(c, 548, 398, 548, 168, '#d97742', 11);
  seg(c, 452, 398, 548, 168, 'rgba(217,119,66,0.65)', 5);
  seg(c, 548, 398, 452, 168, 'rgba(217,119,66,0.65)', 5);
  seg(c, 392, 160, 596, 160, '#e08a4e', 12);
  const hookX = 512 + Math.sin(t * 0.0007) * 14;
  seg(c, hookX, 160, hookX, 252, '#f2e6cf', 2.6);
  rr(c, hookX - 34, 252, 68, 30, 3); c.fillStyle = '#2e6f8e'; c.fill();
  const bob = Math.sin(t * 0.0018) * 3.5;
  c.save(); c.translate(330, 448 + bob);
  c.beginPath(); c.moveTo(-78, 0); c.lineTo(78, 0); c.lineTo(56, 30); c.lineTo(-52, 30); c.closePath();
  c.fillStyle = '#8a4b32'; c.fill();
  c.fillStyle = '#c65d3b'; c.fillRect(-78, -7, 156, 9);
  seg(c, 6, 0, 6, -74, '#5b4232', 5);
  tri(c, 10, -72, 10, -6, 52, -6, '#f4ead8');
  lantern(c, -52, -26, 0.75, '#ffd166', t);
  c.restore();
  for (let i = 0; i < 8; i++) {
    c.globalAlpha = 0.3 - i * 0.03;
    seg(c, 272 + (i % 3) * 22, 492 + i * 6, 388 - (i % 3) * 18, 492 + i * 6, '#ffcf8a', 3);
  }
  c.globalAlpha = 1;
  lantern(c, 66, 128, 0.8, '#ffb84d', t);
}

// ---------- Level 3 · Taman Pagi — high-key, organic curves, fountain ----------
function sceneGarden(c, level, t) {
  sky(c, [[0, '#bfe8f5'], [0.45, '#e8f7e3'], [1, '#fdf3d8']]);
  glow(c, 92, 78, 90, 'rgba(255,224,130,0.75)');
  circ(c, 92, 78, 34, '#ffdf7e');
  // soft clouds
  c.fillStyle = 'rgba(255,255,255,0.92)';
  for (const [cx, cy, s] of [[210, 70, 1], [420, 52, 0.8], [540, 104, 0.65]]) {
    circ(c, cx, cy, 24 * s, 'rgba(255,255,255,0.92)');
    circ(c, cx + 26 * s, cy + 5 * s, 18 * s, 'rgba(255,255,255,0.92)');
    circ(c, cx - 26 * s, cy + 6 * s, 17 * s, 'rgba(255,255,255,0.92)');
  }
  // rolling hills — curved horizon, nothing like the other levels
  c.fillStyle = '#8fd694';
  c.beginPath(); c.moveTo(0, 300);
  c.bezierCurveTo(150, 238, 300, 318, 450, 272); c.bezierCurveTo(530, 250, 580, 268, 600, 262);
  c.lineTo(600, 540); c.lineTo(0, 540); c.closePath(); c.fill();
  c.fillStyle = '#6cc47c';
  c.beginPath(); c.moveTo(0, 392);
  c.bezierCurveTo(180, 338, 380, 420, 600, 366);
  c.lineTo(600, 540); c.lineTo(0, 540); c.closePath(); c.fill();
  // winding path
  c.beginPath(); c.moveTo(268, 540); c.bezierCurveTo(292, 470, 262, 430, 300, 386);
  c.bezierCurveTo(322, 360, 316, 344, 300, 330); c.lineTo(336, 330);
  c.bezierCurveTo(348, 356, 340, 380, 330, 404); c.bezierCurveTo(312, 448, 338, 486, 352, 540);
  c.closePath(); c.fillStyle = '#f2dfae'; c.fill();
  // round-canopy trees (organic blobs, varied heights)
  for (const [tx, ty, s, col] of [[70, 330, 1.15, '#3f9e63'], [168, 292, 0.85, '#57b877'], [452, 300, 1.0, '#35916a'], [556, 348, 0.8, '#6cc47c']]) {
    seg(c, tx, ty + 66 * s, tx, ty, '#7a5238', 10 * s);
    circ(c, tx, ty - 26 * s, 38 * s, col);
    circ(c, tx - 30 * s, ty - 4 * s, 27 * s, col);
    circ(c, tx + 30 * s, ty - 4 * s, 27 * s, col);
  }
  // fountain centre-left with arcing jets
  const fx = 196, fy = 452;
  c.beginPath(); c.ellipse(fx, fy + 26, 74, 18, 0, 0, TAU); c.fillStyle = '#7fc8d8'; c.fill();
  c.beginPath(); c.ellipse(fx, fy + 20, 74, 16, 0, 0, TAU); c.fillStyle = '#a8e0ee'; c.fill();
  rr(c, fx - 7, fy - 34, 14, 58, 5); c.fillStyle = '#cbb9a0'; c.fill();
  c.beginPath(); c.ellipse(fx, fy - 36, 30, 9, 0, 0, TAU); c.fillStyle = '#d8c8ae'; c.fill();
  for (const dir of [-1, 1]) {
    c.beginPath(); c.moveTo(fx, fy - 44);
    c.quadraticCurveTo(fx + dir * 44, fy - 78, fx + dir * 62, fy + 16);
    c.strokeStyle = 'rgba(120,200,230,0.85)'; c.lineWidth = 4; c.stroke();
  }
  seg(c, fx, fy - 44, fx, fy - 72 - Math.sin(t * 0.005) * 4, 'rgba(120,200,230,0.9)', 4);
  // flower beds — dotted colour drifts
  const r = rng(level.seed + 11);
  const petalCols = ['#ff8fab', '#ffd166', '#c77dff', '#ff6b6b', '#ffffff'];
  for (const [bx, by] of [[56, 486], [420, 492], [512, 452]]) {
    c.beginPath(); c.ellipse(bx + 40, by + 16, 66, 20, 0, 0, TAU); c.fillStyle = '#4da866'; c.fill();
    for (let i = 0; i < 22; i++) circ(c, bx + r() * 86, by + r() * 26, 4 + r() * 3, petalCols[i % petalCols.length]);
  }
  // park bench + lamp posts with tiny lanterns
  c.fillStyle = '#8a5a3b'; c.fillRect(446, 414, 84, 9); c.fillRect(446, 394, 84, 8);
  c.fillRect(452, 423, 8, 22); c.fillRect(516, 423, 8, 22);
  for (const lx of [118, 398]) { seg(c, lx, 448, lx, 372, '#3d5a4a', 5); lantern(c, lx, 356, 0.7, '#ffe3a3', t); }
  person(c, 96, 528, 0.9, '#ef476f'); person(c, 540, 524, 0.95, '#4361ee');
}

// ---------- Level 4 · Atap Kota Senja — stepped diagonal roofs ----------
function sceneRooftop(c, level, t) {
  sky(c, [[0, '#2d1b4e'], [0.5, '#6a3a7d'], [0.8, '#d96a6a'], [1, '#f2a65a']]);
  stars(c, level.seed, 40, 170, 0.6);
  // far skyline, low contrast
  c.fillStyle = 'rgba(58,38,92,0.75)';
  for (const [bx, bh, bw] of [[0, 150, 80], [86, 196, 66], [158, 128, 92], [256, 178, 70], [332, 142, 88], [426, 200, 64], [496, 136, 104]]) {
    c.fillRect(bx, 300 - bh, bw, bh);
  }
  // stepped roof terraces descending left→right (signature diagonal)
  const steps = [[-10, 318, 210], [150, 366, 200], [320, 414, 200], [470, 462, 150]];
  const roofCols = ['#4a3268', '#54386e', '#5e3d72', '#684276'];
  steps.forEach(([sx, sy, sw], i) => {
    c.fillStyle = roofCols[i]; c.fillRect(sx, sy, sw, 540 - sy);
    c.fillStyle = 'rgba(255,180,110,0.35)'; c.fillRect(sx, sy, sw, 6);
    // lit windows grid on each terrace wall
    const r = rng(level.seed + i * 13);
    for (let wy = sy + 26; wy < 528; wy += 34) {
      for (let wx = sx + 16; wx < sx + sw - 18; wx += 34) {
        c.fillStyle = r() > 0.42 ? '#ffb85c' : 'rgba(30,20,56,0.8)';
        c.fillRect(wx, wy, 17, 21);
      }
    }
  });
  // water tank on the highest roof
  c.save(); c.translate(96, 318);
  seg(c, -34, 0, -26, -52, '#33244d', 7); seg(c, 34, 0, 26, -52, '#33244d', 7);
  rr(c, -42, -118, 84, 68, 8); c.fillStyle = '#7a4a56'; c.fill();
  tri(c, -48, -118, 0, -146, 48, -118, '#5e3644');
  seg(c, -42, -84, 42, -84, 'rgba(40,22,34,0.55)', 4);
  c.restore();
  // antennas with blinking beacons
  for (const [ax, ay, ah] of [[262, 366, 104], [428, 414, 88], [560, 462, 72]]) {
    seg(c, ax, ay, ax, ay - ah, '#241a40', 4.5);
    for (let k = 1; k <= 3; k++) seg(c, ax - 20 + k * 4, ay - ah + k * 18, ax + 20 - k * 4, ay - ah + k * 18, '#241a40', 3);
    if (Math.sin(t * 0.004 + ax) > 0.2) { glow(c, ax, ay - ah - 4, 20, 'rgba(255,80,80,0.55)'); circ(c, ax, ay - ah - 4, 4.5, '#ff5964'); }
  }
  // laundry line sagging between terraces
  c.beginPath(); c.moveTo(196, 352); c.quadraticCurveTo(300, 396, 408, 398);
  c.strokeStyle = 'rgba(240,230,255,0.7)'; c.lineWidth = 2.2; c.stroke();
  const cloth = ['#ffd166', '#6bcbff', '#ff8fab', '#95e06c', '#f4ead8'];
  for (let i = 0; i < 5; i++) {
    const u = 0.12 + i * 0.19, px = 196 + u * 212;
    const py = (1 - u) * (1 - u) * 352 + 2 * u * (1 - u) * 396 + u * u * 398;
    c.save(); c.translate(px, py); c.rotate(Math.sin(t * 0.002 + i) * 0.06);
    c.fillStyle = cloth[i]; c.fillRect(-14, 0, 28, 34);
    c.restore();
  }
  lantern(c, 356, 322, 0.85, '#ffb84d', t);
  catShape(c, 516, 452, 1.0, '#1d1736');
}

// ---------- Level 5 · Bengkel Lentera — interior, shelf grid, close-up ----------
function sceneWorkshop(c, level, t) {
  // warm interior wall, no sky at all (signature)
  sky(c, [[0, '#4a2e22'], [0.6, '#5e3a28'], [1, '#6e4630']]);
  const r = rng(level.seed + 5);
  c.globalAlpha = 0.16;
  for (let i = 0; i < 46; i++) seg(c, r() * 600, 0, r() * 600, 540, '#2e1c12', 2);
  c.globalAlpha = 1;
  // round window with night outside (top right)
  circ(c, 500, 96, 56, '#2b2a5e');
  c.beginPath(); c.arc(500, 96, 56, 0, TAU); c.strokeStyle = '#8a5a3b'; c.lineWidth = 10; c.stroke();
  seg(c, 500, 40, 500, 152, '#8a5a3b', 6); seg(c, 444, 96, 556, 96, '#8a5a3b', 6);
  stars(c, level.seed + 2, 14, 140, 0.9);
  // shelf grid covering the wall — rows of lanterns in many shapes
  const shelfCols = ['#ff5964', '#ffd166', '#2ec4b6', '#ff8fab', '#ffb84d', '#c77dff', '#95e06c'];
  for (let row = 0; row < 3; row++) {
    const sy = 196 + row * 104;
    c.fillStyle = '#7a4a2e'; c.fillRect(24, sy, 552, 13);
    c.fillStyle = 'rgba(255,210,150,0.25)'; c.fillRect(24, sy, 552, 3);
    for (let i = 0; i < 7; i++) {
      const lx = 66 + i * 78, kind = (i + row * 3) % 3;
      const col = shelfCols[(i + row * 2) % shelfCols.length];
      if (kind === 0) lantern(c, lx, sy - 34, 1.05, col, t);
      else if (kind === 1) { // star lantern
        glow(c, lx, sy - 36, 36, 'rgba(255,200,110,0.35)');
        c.save(); c.translate(lx, sy - 36); c.rotate(Math.sin(t * 0.0016 + lx) * 0.05);
        c.beginPath();
        for (let k = 0; k < 10; k++) {
          const a = k * TAU / 10 - Math.PI / 2, rad = k % 2 ? 13 : 27;
          c[k ? 'lineTo' : 'moveTo'](Math.cos(a) * rad, Math.sin(a) * rad);
        }
        c.closePath(); c.fillStyle = col; c.fill(); c.restore();
      } else { // jar / pot of paint
        rr(c, lx - 17, sy - 44, 34, 44, 6); c.fillStyle = '#d8c8ae'; c.fill();
        rr(c, lx - 17, sy - 44, 34, 13, 6); c.fillStyle = col; c.fill();
        seg(c, lx + 8, sy - 44, lx + 20, sy - 66, '#8a5a3b', 4);
      }
    }
  }
  // workbench along the bottom with tools + half-made lantern
  c.fillStyle = '#6e4028'; c.fillRect(0, 470, 600, 70);
  c.fillStyle = '#8a5a3b'; c.fillRect(0, 458, 600, 16);
  lantern(c, 300, 416, 1.5, '#ffd166', t);
  for (const [tx, col] of [[120, '#ff5964'], [176, '#2ec4b6'], [428, '#c77dff'], [486, '#95e06c']]) {
    rr(c, tx, 424, 26, 34, 5); c.fillStyle = '#e8dcc4'; c.fill();
    rr(c, tx, 424, 26, 11, 5); c.fillStyle = col; c.fill();
  }
  seg(c, 226, 452, 262, 430, '#c0c8d8', 4); // scissors-ish tool
  seg(c, 226, 430, 262, 452, '#c0c8d8', 4);
  // hanging bulb string across the top
  c.beginPath(); c.moveTo(0, 34); c.quadraticCurveTo(300, 84, 600, 26);
  c.strokeStyle = 'rgba(30,18,10,0.7)'; c.lineWidth = 2.6; c.stroke();
  for (let i = 0; i <= 10; i++) {
    const u = i / 10, px = u * 600;
    const py = (1 - u) * (1 - u) * 34 + 2 * u * (1 - u) * 84 + u * u * 26;
    glow(c, px, py + 12, 26, 'rgba(255,205,120,0.5)');
    circ(c, px, py + 12, 6, '#ffe3a3');
  }
}

// ---------- Level 6 · Festival Lentera Sungai — vertical, navy & gold ----------
function sceneFestival(c, level, t) {
  sky(c, [[0, '#0b1030'], [0.55, '#16204e'], [1, '#1d2a5e']]);
  stars(c, level.seed, 90, 330);
  // distant pagoda silhouette centre (vertical anchor)
  c.fillStyle = '#101736';
  c.fillRect(272, 210, 56, 190);
  for (let i = 0; i < 4; i++) {
    const wy = 218 + i * 46, ww = 118 - i * 16;
    tri(c, 300 - ww / 2, wy, 300, wy - 26, 300 + ww / 2, wy, '#0d1330');
    c.fillStyle = '#101736'; c.fillRect(300 - ww / 2 + 12, wy, ww - 24, 34);
    c.fillStyle = '#ffd98a';
    for (let wx = 300 - ww / 2 + 22; wx < 300 + ww / 2 - 16; wx += 20) c.fillRect(wx, wy + 10, 9, 13);
    c.fillStyle = '#101736';
  }
  seg(c, 300, 168, 300, 196, '#e8b34b', 4); circ(c, 300, 164, 6, '#ffd166');
  // river occupying the bottom, lantern reflections as vertical streaks
  const wg = c.createLinearGradient(0, 396, 0, PANEL_H);
  wg.addColorStop(0, '#1a2c66'); wg.addColorStop(1, '#0e1a44');
  c.fillStyle = wg; c.fillRect(0, 396, PANEL_W, 144);
  c.fillStyle = 'rgba(255,215,140,0.2)'; c.fillRect(0, 396, PANEL_W, 4);
  const r = rng(level.seed + 9);
  // floating lanterns on the water + their reflection columns
  for (let i = 0; i < 16; i++) {
    const lx = 30 + r() * 540, ly = 416 + r() * 104, s = 0.55 + r() * 0.7;
    const drift = Math.sin(t * 0.0009 + i * 1.7) * 5;
    glow(c, lx + drift, ly, 30 * s, 'rgba(255,190,90,0.4)');
    c.beginPath(); c.ellipse(lx + drift, ly, 15 * s, 9 * s, 0, 0, TAU);
    c.fillStyle = ['#ffb84d', '#ff8fab', '#ffd166', '#ff9e6b'][i % 4]; c.fill();
    c.globalAlpha = 0.4;
    seg(c, lx + drift, ly + 10 * s, lx + drift, ly + 30 * s, '#ffcf8a', 4 * s);
    c.globalAlpha = 1;
  }
  // rising sky lanterns, denser toward the top (vertical rhythm)
  for (let i = 0; i < 22; i++) {
    const lx = 24 + r() * 552, ly = 30 + r() * 320, s = 0.4 + r() * 0.85;
    const rise = ((t * 0.008 + i * 37) % 60) - 30;
    lantern(c, lx, ly + rise * 0.4, s, ['#ffb84d', '#ffd166', '#ff9e6b', '#ffe3a3'][i % 4], t);
  }
  // arched bridge silhouette crossing the river
  c.beginPath(); c.moveTo(0, 428); c.quadraticCurveTo(300, 372, 600, 428);
  c.lineTo(600, 446); c.quadraticCurveTo(300, 392, 0, 446); c.closePath();
  c.fillStyle = '#0d1330'; c.fill();
  for (let i = 0; i <= 12; i++) {
    const u = i / 12, px = u * 600;
    const py = (1 - u) * (1 - u) * 428 + 2 * u * (1 - u) * 372 + u * u * 428;
    seg(c, px, py, px, py - 16, '#0d1330', 4);
    if (i % 3 === 0) lantern(c, px, py - 30, 0.55, '#ffd166', t);
  }
}

const PAINTERS = {
  market: sceneMarket, harbor: sceneHarbor, garden: sceneGarden,
  rooftop: sceneRooftop, workshop: sceneWorkshop, festival: sceneFestival,
};

export function paintScene(c, ox, oy, level, variant, diffs, t) {
  c.save();
  c.translate(ox, oy);
  rr(c, 0, 0, PANEL_W, PANEL_H, 14); c.clip();
  (PAINTERS[level.theme] || sceneMarket)(c, level, t);
  for (const id of diffs) drawDiff(c, id, variant, t);
  // soft vignette so panels read as pictures, not flat fills
  const v = c.createRadialGradient(300, 270, 240, 300, 270, 470);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,6,28,0.28)');
  c.fillStyle = v; c.fillRect(0, 0, PANEL_W, PANEL_H);
  c.restore();
}
