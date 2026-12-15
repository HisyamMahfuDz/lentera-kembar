// Lentera Kembar — spot-the-difference across six twin scenes.
// State lives in one plain object; the HUD is a persistent DOM layer updated
// by events (never rebuilt), the canvas repaints the two panels each frame
// with identical clocks, and overlays fade only when the screen changes.

import { LEVELS, DIFFS, PANEL_W, PANEL_H } from './levels.js?v=12';
import { paintScene } from './paint.js?v=12';
import { sfx, setMuted, isMuted } from './audio.js?v=12';

const $ = (id) => document.getElementById(id);
const cv = $('cv');
const ctx = cv.getContext('2d');
// Logical view geometry. Landscape: panels side by side in 1240x560.
// Portrait phones: panels STACKED top/bottom in 620x1100 so each picture
// stays big enough to tap — no rotate-wall, the game just plays.
const VIEW = {
  portrait: false,
  w: 1240, h: 560,
  panels: [{ x: 10, y: 10 }, { x: 630, y: 10 }],
  dpr: 1,
};
function setView(portrait) {
  VIEW.portrait = portrait;
  VIEW.w = portrait ? 620 : 1240;
  VIEW.h = portrait ? 1100 : 560;
  VIEW.panels = portrait
    ? [{ x: 10, y: 10 }, { x: 10, y: 560 }]
    : [{ x: 10, y: 10 }, { x: 630, y: 10 }];
  // Cap device pixel ratio at 2: crisp on phones, no 3x fill-rate tax.
  VIEW.dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(VIEW.w * VIEW.dpr);
  cv.height = Math.round(VIEW.h * VIEW.dpr);
}

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
if (SHOT) document.documentElement.classList.add('shot');
const SEED = parseInt(params.get('seed') || '1', 10) || 1;

// ---------- persistent progress (stars per level) ----------
const store = {
  load() {
    try { return JSON.parse(localStorage.getItem('lentera-kembar') || '{}'); }
    catch { return {}; }
  },
  save(v) { try { localStorage.setItem('lentera-kembar', JSON.stringify(v)); } catch { /* private mode */ } },
};
let progress = store.load(); // { [levelId]: stars }

// ---------- game state ----------
const G = {
  screen: 'title',          // title | select | play | pause | win | lose
  mode: 'relax',            // relax | timed
  levelIdx: 0,
  found: new Set(),
  score: 0,
  combo: 0,
  lastFindAt: -1e9,
  hintsLeft: 3,
  wrong: 0,
  hintsUsed: 0,
  timeLeft: 0,              // timed mode countdown (seconds, float)
  elapsed: 0,               // relax mode count-up
  hintFx: null,             // {id, until}
  marks: [],                // {id, at} pop animation starts
  wrongFx: [],              // {x, y, panel, at}
  floaters: [],             // {x, y, panel, text, at, color}
  confetti: [],
  cross: { x: 300, y: 270, visible: false },
  shakeUntil: 0,
  wrongCooldownUntil: 0,
  startedAt: 0,
  frozenT: null,            // shot mode: fixed clock for deterministic frames
};

const level = () => LEVELS[G.levelIdx];
const total = () => level().diffs.length;
const left = () => total() - G.found.size;
const now = () => (G.frozenT !== null ? G.frozenT : performance.now());

// ---------- responsive stage scaling ----------
// One scaling policy (game-ui-ux): a fixed logical stage per orientation,
// absolutely centred, scaled to fit. Portrait gets its own taller stage
// with the panels stacked; a dismissible banner merely SUGGESTS landscape
// for a bigger picture — it never blocks play.
const stage = $('stage');
let bannerDismissed = false;
function fit() {
  const w = window.innerWidth, h = window.innerHeight;
  const portrait = h > w * 1.08;
  if (portrait !== VIEW.portrait || cv.width === 0) setView(portrait);
  document.documentElement.classList.toggle('portrait', portrait);
  const stageW = portrait ? 680 : 1280;
  const stageH = portrait ? 1330 : 720;
  const scale = Math.min(w / stageW, h / stageH);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
  const showBanner = portrait && !bannerDismissed && !SHOT && w < 900;
  $('rotate-banner').classList.toggle('hidden', !showBanner);
}
new ResizeObserver(fit).observe(document.body);
window.addEventListener('resize', fit);
window.addEventListener('orientationchange', () => setTimeout(fit, 60));

// ---------- screens ----------
const OVERLAYS = { title: 'ov-title', select: 'ov-select', pause: 'ov-pause', win: 'ov-win', lose: 'ov-lose' };
function showScreen(name) {
  G.screen = name;
  for (const [key, id] of Object.entries(OVERLAYS)) {
    const el = $(id);
    const on = key === name;
    el.classList.toggle('hidden', !on);
    el.classList.remove('enter');
    if (on) { void el.offsetWidth; el.classList.add('enter'); } // fade once, on change only
  }
  if (name === 'select') buildLevelGrid();
  updateHud();
}

// ---------- HUD (event-driven, persistent nodes) ----------
function fmtTime(s) {
  s = Math.max(0, Math.ceil(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
function updateHud() {
  const lv = level();
  $('hud-level').textContent = `Level ${lv.id} · ${lv.name}`;
  $('found-count').textContent = `${G.found.size}/${total()}`;
  $('left-count').textContent = String(left());
  $('score-val').textContent = String(G.score);
  $('hint-count').textContent = String(G.hintsLeft);
  $('btn-hint').disabled = G.hintsLeft <= 0 || G.screen !== 'play';
  $('progress-bar').style.width = `${(G.found.size / total()) * 100}%`;
  $('foot-mode').textContent = G.mode === 'timed' ? 'Mode: Kejar Waktu ⏱' : 'Mode: Santai 🌙';
  const comboOn = G.combo >= 2 && G.screen === 'play';
  $('hud-combo').classList.toggle('hidden', !comboOn);
  if (comboOn) $('combo-val').textContent = String(G.combo);
  updateTimerHud();
}
function updateTimerHud() {
  const el = $('hud-timer');
  if (G.mode === 'timed') {
    $('timer-val').textContent = fmtTime(G.timeLeft);
    el.classList.toggle('low', G.timeLeft <= 30 && G.screen === 'play');
  } else {
    $('timer-val').textContent = fmtTime(G.elapsed);
    el.classList.remove('low');
  }
}
let toastTimer = 0;
function toast(text) {
  const el = $('toast');
  el.textContent = text;
  el.classList.remove('hidden', 'pop');
  void el.offsetWidth;
  el.classList.add('pop');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 1900);
}

// ---------- level flow ----------
function startLevel(idx) {
  G.levelIdx = idx;
  G.found = new Set();
  G.score = 0; G.combo = 0; G.wrong = 0; G.hintsUsed = 0;
  G.hintsLeft = level().hints;
  G.timeLeft = level().time;
  G.elapsed = 0;
  G.hintFx = null; G.marks = []; G.wrongFx = []; G.floaters = []; G.confetti = [];
  G.cross = { x: 300, y: 270, visible: false };
  G.lastFindAt = -1e9;
  showScreen('play');
  toast(`${level().name} — temukan ${total()} perbedaan!`);
}

function starsFor() {
  let s = 3;
  if (G.wrong >= 3 || G.hintsUsed >= 2) s = 2;
  if (G.wrong >= 6 || G.hintsUsed >= 3) s = 1;
  if (G.mode === 'timed' && G.timeLeft < level().time * 0.12 && s === 3) s = 2;
  return Math.max(1, s);
}

function winLevel() {
  const bonus = G.mode === 'timed' ? Math.round(G.timeLeft) * 2 : 0;
  G.score += bonus;
  const stars = starsFor();
  if ((progress[level().id] || 0) < stars) {
    progress[level().id] = stars;
    store.save(progress);
  }
  $('win-title').textContent = G.levelIdx === LEVELS.length - 1
    ? '🏆 Semua Tempat Selesai!' : '🎉 Semua Ketemu!';
  $('win-stars').innerHTML = [0, 1, 2]
    .map((i) => `<span class="${i < stars ? 'earned' : ''}" style="animation-delay:${0.25 + i * 0.35}s">★</span>`)
    .join('');
  $('win-stats').innerHTML =
    `${level().name} · Skor <b>${G.score}</b>` +
    (bonus ? ` (termasuk bonus waktu +${bonus})` : '') +
    `<br>Waktu ${fmtTime(G.mode === 'timed' ? level().time - G.timeLeft : G.elapsed)} · ` +
    `salah ${G.wrong}× · petunjuk ${G.hintsUsed}×`;
  $('win-list').innerHTML = level().diffs
    .map((id) => `<span>✓ ${DIFFS[id].label}</span>`).join('');
  $('btn-next').textContent = G.levelIdx === LEVELS.length - 1
    ? '↻ Main dari Awal' : 'Level Berikutnya →';
  spawnConfetti();
  showScreen('win');
  sfx.win();
  for (let i = 0; i < stars; i++) setTimeout(() => sfx.star(i), 300 + i * 350);
}

function loseLevel() {
  $('lose-stats').innerHTML =
    `Waktu habis di ${level().name}. Kamu menemukan <b>${G.found.size} dari ${total()}</b> perbedaan` +
    `<br>Skor ${G.score} · sisa ${left()} lagi. Coba lagi, matamu sudah hafal tempatnya!`;
  showScreen('lose');
  sfx.lose();
}

function spawnConfetti() {
  const colors = ['#ff6b6b', '#ffd166', '#6bcbff', '#95e06c', '#ff8fab', '#ffb84d'];
  G.confetti = Array.from({ length: 130 }, (_, i) => ({
    x: 40 + (i * 97) % Math.max(200, VIEW.w - 80), y: -30 - (i * 53) % 260,
    vx: Math.sin(i * 2.7) * 46, vy: 120 + (i * 37) % 130,
    rot: i * 0.7, vr: Math.sin(i) * 4, w: 7 + (i % 4) * 2.4,
    color: colors[i % colors.length],
  }));
}

// ---------- marking a difference ----------
function markAt(px, py) {
  if (G.screen !== 'play') return;
  const t = now();
  let best = null, bestD = 1e9;
  for (const id of level().diffs) {
    if (G.found.has(id)) continue;
    const d = DIFFS[id];
    const dist = Math.hypot(px - d.x, py - d.y);
    if (dist <= Math.max(46, d.r + 14) && dist < bestD) { best = id; bestD = dist; }
  }
  if (best) {
    G.found.add(best);
    G.marks.push({ id: best, at: t });
    G.combo = t - G.lastFindAt <= 9000 ? G.combo + 1 : 1;
    G.lastFindAt = t;
    const gain = 100 + (G.combo - 1) * 25;
    G.score += gain;
    const d = DIFFS[best];
    G.floaters.push({ x: d.x, y: d.y - 34, text: `+${gain}`, at: t, color: '#95e06c' });
    if (G.hintFx && G.hintFx.id === best) G.hintFx = null;
    sfx.found(G.combo);
    navigator.vibrate?.(18); // small tactile tick on a find
    updateHud();
    if (left() === 0) {
      setTimeout(winLevel, SHOT ? 0 : 650);
    } else if (G.combo >= 3) {
      toast(`🔥 Combo ×${G.combo}! Sisa ${left()} lagi`);
    } else {
      toast(`✓ ${DIFFS[best].label} — sisa ${left()}`);
    }
  } else {
    // already-found spot? be kind, no penalty
    const already = level().diffs.some((id) => G.found.has(id)
      && Math.hypot(px - DIFFS[id].x, py - DIFFS[id].y) <= Math.max(46, DIFFS[id].r + 14));
    if (already) { toast('Itu sudah ketemu ✓'); return; }
    if (t < G.wrongCooldownUntil) return; // brief grace after a miss
    G.wrongCooldownUntil = t + 650;
    G.wrong++;
    G.combo = 0;
    G.score = Math.max(0, G.score - 25);
    if (G.mode === 'timed') G.timeLeft = Math.max(0, G.timeLeft - 5);
    G.wrongFx.push({ x: px, y: py, at: t });
    G.floaters.push({ x: px, y: py - 26, text: G.mode === 'timed' ? '-25 · -5dtk' : '-25', at: t, color: '#ff8a8a' });
    G.shakeUntil = t + 220;
    sfx.wrong();
    navigator.vibrate?.([35, 40, 35]); // double-buzz on a miss
    toast('Bukan di situ… -25');
    updateHud();
    if (G.mode === 'timed' && G.timeLeft <= 0) loseLevel();
  }
}

function useHint() {
  if (G.screen !== 'play' || G.hintsLeft <= 0) return;
  const remaining = level().diffs.filter((id) => !G.found.has(id));
  if (!remaining.length) return;
  const id = remaining[(SEED + G.hintsUsed * 3) % remaining.length];
  G.hintsLeft--;
  G.hintsUsed++;
  G.score = Math.max(0, G.score - 50);
  G.hintFx = { id, until: now() + 2600 };
  sfx.hint();
  toast('💡 Lihat lingkaran berdenyutnya…');
  updateHud();
}

// ---------- pointer input ----------
function canvasPoint(ev) {
  const r = cv.getBoundingClientRect();
  const x = ((ev.clientX - r.left) / r.width) * VIEW.w;
  const y = ((ev.clientY - r.top) / r.height) * VIEW.h;
  return { x, y };
}
cv.addEventListener('pointerdown', (ev) => {
  if (G.screen !== 'play') return;
  const { x, y } = canvasPoint(ev);
  for (let p = 0; p < 2; p++) {
    const px = x - VIEW.panels[p].x, py = y - VIEW.panels[p].y;
    if (px >= 0 && px <= PANEL_W && py >= 0 && py <= PANEL_H) {
      G.cross = { x: px, y: py, visible: false };
      markAt(px, py);
      return;
    }
  }
});

// ---------- keyboard ----------
window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) ev.preventDefault();
  if (k === 'f') {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
    return;
  }
  if (k === 'm') { toggleMute(); return; }
  if (G.screen === 'title' && (k === 'enter' || k === ' ')) { startLevel(G.levelIdx); return; }
  if (G.screen === 'select' && k >= '1' && k <= '6') { startLevel(Number(k) - 1); return; }
  if (G.screen === 'win' && k === 'enter') { nextLevel(); return; }
  if (k === 'p' || k === 'escape') {
    if (G.screen === 'play') showScreen('pause');
    else if (G.screen === 'pause') showScreen('play');
    return;
  }
  if (G.screen !== 'play') return;
  const step = ev.shiftKey ? 6 : 22;
  if (k.startsWith('arrow')) {
    G.cross.visible = true;
    if (k === 'arrowleft') G.cross.x -= step;
    if (k === 'arrowright') G.cross.x += step;
    if (k === 'arrowup') G.cross.y -= step;
    if (k === 'arrowdown') G.cross.y += step;
    G.cross.x = Math.max(8, Math.min(PANEL_W - 8, G.cross.x));
    G.cross.y = Math.max(8, Math.min(PANEL_H - 8, G.cross.y));
  } else if (k === 'enter' || k === ' ') {
    G.cross.visible = true;
    markAt(G.cross.x, G.cross.y);
  } else if (k === 'h') useHint();
});

function nextLevel() {
  startLevel((G.levelIdx + 1) % LEVELS.length);
}
function toggleMute() {
  setMuted(!isMuted());
  $('btn-mute').textContent = isMuted() ? '🔇' : '🔊';
  if (!isMuted()) sfx.click();
}

// ---------- buttons ----------
const on = (id, fn) => $(id).addEventListener('click', () => { sfx.click(); fn(); });
on('btn-play', () => startLevel(G.levelIdx));
on('btn-levels', () => showScreen('select'));
on('btn-select-back', () => showScreen('title'));
on('btn-hint', useHint);
on('btn-pause', () => { if (G.screen === 'play') showScreen('pause'); });
on('btn-restart', () => { if (G.screen === 'play' || G.screen === 'pause') startLevel(G.levelIdx); });
on('btn-mute', toggleMute);
on('btn-menu', () => showScreen('select'));
on('btn-resume', () => showScreen('play'));
on('btn-pause-restart', () => startLevel(G.levelIdx));
on('btn-pause-menu', () => showScreen('select'));
on('btn-next', nextLevel);
on('btn-win-replay', () => startLevel(G.levelIdx));
on('btn-win-menu', () => showScreen('select'));
on('btn-lose-retry', () => startLevel(G.levelIdx));
on('btn-lose-menu', () => showScreen('select'));
on('btn-banner-close', () => { bannerDismissed = true; fit(); });
on('mode-relax', () => setMode('relax'));
on('mode-timed', () => setMode('timed'));
function setMode(m) {
  G.mode = m;
  $('mode-relax').classList.toggle('selected', m === 'relax');
  $('mode-timed').classList.toggle('selected', m === 'timed');
  updateHud();
}

const CARD_BG = {
  market: 'linear-gradient(150deg,#3a2a63,#7a3b5e)',
  harbor: 'linear-gradient(150deg,#2c3e70,#b3543f)',
  garden: 'linear-gradient(150deg,#3f8e6e,#7ec8a3)',
  rooftop: 'linear-gradient(150deg,#6a3a7d,#f2a65a)',
  workshop: 'linear-gradient(150deg,#5e3a28,#c97b4a)',
  festival: 'linear-gradient(150deg,#0b1030,#b8862e)',
};
function buildLevelGrid() {
  const totalStars = LEVELS.reduce((s, lv) => s + (progress[lv.id] || 0), 0);
  $('select-sub').textContent =
    `Enam tempat, makin malam makin jeli matamu harus bekerja. Bintang terkumpul: ${totalStars}/18 ★`;
  $('level-grid').innerHTML = LEVELS.map((lv, i) => {
    const st = progress[lv.id] || 0;
    const stars = '★★★'.slice(0, st) + '☆☆☆'.slice(0, 3 - st);
    return `<button class="level-card" data-level="${i}" style="background:${CARD_BG[lv.theme]}">
      <div class="lv-num">LEVEL ${lv.id} · ${lv.diffs.length} PERBEDAAN</div>
      <div class="lv-name">${lv.name}</div>
      <div class="lv-tag">${lv.tagline}</div>
      <div class="lv-meta"><span>⏱ ${fmtTime(lv.time)} · 💡 ${lv.hints}</span>
      <span class="lv-stars" style="color:${st ? '#ffd93b' : 'rgba(253,246,227,.45)'}">${stars}</span></div>
    </button>`;
  }).join('');
  document.querySelectorAll('.level-card').forEach((el) => {
    el.addEventListener('click', () => { sfx.click(); startLevel(Number(el.dataset.level)); });
  });
}

// ---------- rendering ----------
function easeOutBack(x) {
  const c = 1.9;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
}

function drawMarker(x, y, r, t, at) {
  const age = Math.min(1, (t - at) / 380);
  const scale = 0.4 + 0.6 * easeOutBack(age);
  const pulse = 1 + Math.sin(t * 0.005) * 0.045;
  const R = r * scale * pulse;
  ctx.save();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#7CFC9A';
  ctx.shadowColor = 'rgba(60,255,140,0.8)';
  ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath(); ctx.arc(x, y, R - 4.5, 0, Math.PI * 2); ctx.stroke();
  // check badge
  ctx.beginPath(); ctx.arc(x + R * 0.72, y - R * 0.72, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#2fae5f'; ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + R * 0.72 - 5, y - R * 0.72);
  ctx.lineTo(x + R * 0.72 - 1.5, y - R * 0.72 + 4);
  ctx.lineTo(x + R * 0.72 + 5.5, y - R * 0.72 - 4.5);
  ctx.stroke();
  ctx.restore();
}

function render(t) {
  ctx.setTransform(VIEW.dpr, 0, 0, VIEW.dpr, 0, 0);
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  // backdrop behind panels
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  bg.addColorStop(0, '#241d52'); bg.addColorStop(1, '#171233');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  const shake = t < G.shakeUntil ? Math.sin(t * 0.09) * 5 * ((G.shakeUntil - t) / 220) : 0;
  ctx.save();
  ctx.translate(shake, 0);

  const diffSet = new Set(level().diffs);
  for (let p = 0; p < 2; p++) {
    const { x: ox, y: oy } = VIEW.panels[p];
    // identical clock t for both panels: ambient animation stays in sync
    paintScene(ctx, ox, oy, level(), p === 0 ? 'A' : 'B', diffSet, t);
    // frame + label
    ctx.strokeStyle = p === 0 ? 'rgba(255,216,138,0.85)' : 'rgba(139,233,253,0.85)';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.roundRect(ox, oy, PANEL_W, PANEL_H, 14); ctx.stroke();
    ctx.fillStyle = 'rgba(13,10,36,0.78)';
    ctx.beginPath(); ctx.roundRect(ox + 12, oy + 12, 118, 34, 17); ctx.fill();
    ctx.fillStyle = '#fdf6e3';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(p === 0 ? '🖼 Asli' : '🖼 Kembaran', ox + 71, oy + 30);
  }

  // found markers on BOTH panels, plus one expanding celebration ring
  for (const id of G.found) {
    const d = DIFFS[id];
    const mark = G.marks.find((m) => m.id === id);
    const at = mark ? mark.at : t - 1000;
    for (let p = 0; p < 2; p++) {
      const mx = VIEW.panels[p].x + d.x, my = VIEW.panels[p].y + d.y;
      drawMarker(mx, my, Math.max(26, d.r - 2), t, at);
      const ringAge = (t - at) / 620;
      if (ringAge >= 0 && ringAge < 1) {
        ctx.save();
        ctx.globalAlpha = (1 - ringAge) * 0.9;
        ctx.strokeStyle = '#ffd93b';
        ctx.lineWidth = 5 - ringAge * 3;
        ctx.beginPath();
        ctx.arc(mx, my, 24 + ringAge * 74, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // hint pulse on both panels
  if (G.hintFx && t < G.hintFx.until) {
    const d = DIFFS[G.hintFx.id];
    const phase = ((t % 900) / 900);
    for (let p = 0; p < 2; p++) {
      const x = VIEW.panels[p].x + d.x, y = VIEW.panels[p].y + d.y;
      ctx.save();
      ctx.strokeStyle = `rgba(255,217,59,${1 - phase})`;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x, y, 18 + phase * 52, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,217,59,0.95)';
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = -t * 0.03;
      ctx.beginPath(); ctx.arc(x, y, 34, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }

  // wrong-click X
  G.wrongFx = G.wrongFx.filter((f) => t - f.at < 650);
  for (const f of G.wrongFx) {
    const a = 1 - (t - f.at) / 650;
    for (let p = 0; p < 2; p++) {
      const x = VIEW.panels[p].x + f.x, y = VIEW.panels[p].y + f.y;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 14, y - 14); ctx.lineTo(x + 14, y + 14);
      ctx.moveTo(x + 14, y - 14); ctx.lineTo(x - 14, y + 14);
      ctx.stroke();
      ctx.restore();
    }
  }

  // floating score text
  G.floaters = G.floaters.filter((f) => t - f.at < 1150);
  for (const f of G.floaters) {
    const age = (t - f.at) / 1150;
    for (let p = 0; p < 2; p++) {
      ctx.save();
      ctx.globalAlpha = 1 - age * age;
      ctx.font = '900 27px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(13,10,36,0.85)';
      const x = VIEW.panels[p].x + f.x, y = VIEW.panels[p].y + f.y - age * 46;
      ctx.strokeText(f.text, x, y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, x, y);
      ctx.restore();
    }
  }

  // keyboard crosshair on both panels
  if (G.cross.visible && G.screen === 'play') {
    for (let p = 0; p < 2; p++) {
      const x = VIEW.panels[p].x + G.cross.x, y = VIEW.panels[p].y + G.cross.y;
      ctx.save();
      ctx.strokeStyle = '#ffd93b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, 19, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 27, y); ctx.lineTo(x - 10, y);
      ctx.moveTo(x + 10, y); ctx.lineTo(x + 27, y);
      ctx.moveTo(x, y - 27); ctx.lineTo(x, y - 10);
      ctx.moveTo(x, y + 10); ctx.lineTo(x, y + 27);
      ctx.stroke();
      circleDot(x, y);
      ctx.restore();
    }
  }
  ctx.restore();

  // pause: hide the scene (fair play)
  if (G.screen === 'pause') {
    ctx.fillStyle = 'rgba(23,18,51,0.94)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '900 54px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🏮 Jeda 🏮', VIEW.w / 2, VIEW.h / 2 - 16);
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(253,246,227,0.8)';
    ctx.fillText('Gambar disembunyikan selama jeda', VIEW.w / 2, VIEW.h / 2 + 34);
  }

  // confetti (win)
  if (G.confetti.length && (G.screen === 'win' || G.screen === 'play')) {
    for (const c of G.confetti) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w / 2, -c.w / 4, c.w, c.w / 2);
      ctx.restore();
    }
  }
}
function circleDot(x, y) {
  ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd93b'; ctx.fill();
}

// ---------- main loop ----------
let lastT = performance.now();
function frame(tRaw) {
  if (document.hidden) { // tab inactive: freeze timers + painting entirely
    lastT = tRaw;
    requestAnimationFrame(frame);
    return;
  }
  const t = G.frozenT !== null ? G.frozenT : tRaw;
  const dt = Math.min(0.05, (tRaw - lastT) / 1000);
  lastT = tRaw;
  if (G.screen === 'play' && G.frozenT === null) {
    if (G.mode === 'timed') {
      G.timeLeft -= dt;
      if (G.timeLeft <= 0) { G.timeLeft = 0; updateTimerHud(); loseLevel(); }
    } else {
      G.elapsed += dt;
    }
    if (G.combo >= 2 && t - G.lastFindAt > 9000) { G.combo = 0; updateHud(); }
    updateTimerHud();
  }
  if (G.confetti.length && G.frozenT === null) {
    for (const c of G.confetti) {
      c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt;
      if (c.y > VIEW.h + 30) { c.y = -30; }
    }
  }
  render(t);
  requestAnimationFrame(frame);
}

// ---------- deterministic shot states (screenshots / tests) ----------
function applyShot(name) {
  G.frozenT = 42000; // fixed clock: identical frame every run
  const preset = (idx, foundIds, score, combo, extra = {}) => {
    G.levelIdx = idx;
    G.found = new Set(foundIds);
    G.marks = foundIds.map((id) => ({ id, at: G.frozenT - 900 }));
    G.score = score; G.combo = combo;
    G.lastFindAt = G.frozenT - 1200;
    G.hintsLeft = level().hints - (extra.hintsUsed || 0);
    G.hintsUsed = extra.hintsUsed || 0;
    G.wrong = extra.wrong || 0;
    G.elapsed = extra.elapsed ?? 74;
    G.timeLeft = extra.timeLeft ?? level().time - 74;
    if (extra.hintId) G.hintFx = { id: extra.hintId, until: G.frozenT + 2000 };
    if (extra.cross) G.cross = { ...extra.cross, visible: true };
    showScreen(extra.screen || 'play');
    toast(extra.toast || `✓ ${DIFFS[foundIds[foundIds.length - 1]].label} — sisa ${left()}`);
    updateHud();
  };
  if (name === 'play1') { // garden opener: 3 of 5 found, combo running
    setMode('relax');
    preset(0, ['birds', 'tree', 'sign'], 350, 3, { elapsed: 48, cross: { x: 452, y: 238 } });
  } else if (name === 'play2') { // harbor with a hint pulse live
    setMode('timed');
    preset(1, ['birds', 'window', 'flag'], 425, 3,
      { timeLeft: 132, hintsUsed: 1, hintId: 'balloon', toast: '💡 Lihat lingkaran berdenyutnya…' });
  } else if (name === 'play3') { // festival finale
    setMode('timed');
    preset(5, ['moon', 'lantern', 'tree', 'flag'], 550, 3, { timeLeft: 96, wrong: 1 });
  } else if (name === 'play4') { // rooftop
    setMode('timed');
    preset(3, ['moon', 'lantern', 'flag'], 400, 3, { timeLeft: 140 });
  } else if (name === 'play5') { // workshop interior
    setMode('relax');
    preset(4, ['lantern', 'clock', 'awning'], 375, 3, { elapsed: 88 });
  } else if (name === 'play6') { // market, mid-game
    setMode('timed');
    preset(2, ['moon', 'lantern', 'awning'], 350, 3, { timeLeft: 150, cross: { x: 505, y: 350 } });
  } else if (name === 'select') {
    progress = { 1: 3, 2: 3, 3: 2, 4: 2, 5: 1 };
    G.levelIdx = 0;
    G.found = new Set(['birds', 'tree', 'sign']);
    G.score = 350; G.elapsed = 74;
    showScreen('select');
    $('toast').classList.add('hidden');
  } else if (name === 'win') {
    setMode('timed');
    G.levelIdx = 0;
    G.found = new Set(level().diffs);
    G.marks = level().diffs.map((id) => ({ id, at: G.frozenT - 900 }));
    G.score = 940; G.timeLeft = 118; G.wrong = 1; G.hintsUsed = 1;
    winLevel();
    $('toast').classList.add('hidden');
  } else if (name === 'title') {
    showScreen('title');
  }
  render(G.frozenT);
}

// ---------- test hooks (develop-web-game skill) ----------
window.render_game_to_text = () => JSON.stringify({
  game: 'Lentera Kembar',
  coords: 'panel space 600x540, origin top-left of each panel; landscape canvas 1240x560 panels side by side, portrait canvas 620x1100 panels stacked',
  portrait: VIEW.portrait, view: { w: VIEW.w, h: VIEW.h, dpr: VIEW.dpr },
  screen: G.screen, mode: G.mode,
  level: level().id, levelName: level().name,
  found: [...G.found], foundCount: G.found.size, total: total(), left: left(),
  score: G.score, combo: G.combo, wrong: G.wrong,
  hintsLeft: G.hintsLeft, hintsUsed: G.hintsUsed,
  timeLeft: Math.round(G.timeLeft), elapsed: Math.round(G.elapsed),
  cross: G.cross,
  diffs: level().diffs.map((id) => ({ id, ...DIFFS[id], found: G.found.has(id) })),
});
window.advanceTime = (ms) => {
  // deterministic step for tests: advance timers/confetti, then repaint
  const steps = Math.max(1, Math.round(ms / (1000 / 60)));
  for (let i = 0; i < steps; i++) {
    if (G.screen === 'play') {
      if (G.mode === 'timed') G.timeLeft = Math.max(0, G.timeLeft - 1 / 60);
      else G.elapsed += 1 / 60;
    }
  }
  updateTimerHud();
  render(now());
};
window.__lentera = { G, startLevel, markAt, useHint, showScreen, LEVELS, DIFFS };

// ---------- boot ----------
fit();
if (SHOT) applyShot(SHOT);
else { showScreen('title'); render(performance.now()); }
requestAnimationFrame(frame);
