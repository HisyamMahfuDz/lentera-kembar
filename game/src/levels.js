// Level + difference definitions for Lentera Kembar (v1.2).
// Difficulty curve is deliberate: the bright, sparse garden opens the game
// with only five big, high-contrast differences so a first-time player wins
// something inside the first 30 seconds; counts then climb 5-6-7-7-8-9
// (42 total) while scenes get denser and darker toward the festival finale.
// Every difference is plain data: where it is (panel coordinates, 600x540),
// how generous the click radius is, and a human label used by hints/results.
// The painter (paint.js) reads the same ids to alter exactly one element in
// the right-hand panel, so model and view can never drift apart. No
// difference relies on hue alone — colour changes always ride along with a
// shape, size, count or presence change (colour-blind safe).

export const PANEL_W = 600;
export const PANEL_H = 540;

export const DIFFS = {
  moon:     { x: 522, y: 68,  r: 38, label: 'Bulan berubah bentuk' },
  birds:    { x: 228, y: 104, r: 40, label: 'Jumlah burung berbeda' },
  lantern:  { x: 240, y: 184, r: 34, label: 'Lampion lebih kecil dan beda warna' },
  clock:    { x: 300, y: 240, r: 38, label: 'Jarum jam berbeda' },
  window:   { x: 118, y: 262, r: 30, label: 'Jendela menyala / padam' },
  balloon:  { x: 452, y: 238, r: 38, label: 'Balon hilang satu' },
  sign:     { x: 74,  y: 340, r: 40, label: 'Arah papan penunjuk' },
  awning:   { x: 185, y: 394, r: 48, label: 'Garis tenda lebih lebar dan beda warna' },
  tree:     { x: 505, y: 350, r: 46, label: 'Buah pohon lebih besar dan beda warna' },
  hat:      { x: 252, y: 400, r: 32, label: 'Bentuk topi berbeda' },
  umbrella: { x: 394, y: 428, r: 44, label: 'Payung hilang' },
  flag:     { x: 118, y: 440, r: 34, label: 'Bentuk bendera berbeda' },
  cat:      { x: 460, y: 500, r: 34, label: 'Kucing berpindah / hilang' },
  flower:   { x: 332, y: 514, r: 32, label: 'Kelopak bunga berbeda' },
};

export const LEVELS = [
  {
    id: 1, name: 'Taman Kota Pagi', theme: 'garden', seed: 3311,
    tagline: 'Air mancur, bunga, dan burung pagi — pemanasan',
    time: 240, hints: 3,
    diffs: ['birds', 'tree', 'sign', 'balloon', 'flower'],
  },
  {
    id: 2, name: 'Pelabuhan Senja', theme: 'harbor', seed: 2207,
    tagline: 'Perahu, derek, dan langit jingga',
    time: 240, hints: 3,
    diffs: ['birds', 'window', 'balloon', 'flag', 'umbrella', 'moon'],
  },
  {
    id: 3, name: 'Pasar Malam Lentera', theme: 'market', seed: 1103,
    tagline: 'Lampion, kios, dan keramaian senja',
    time: 240, hints: 3,
    diffs: ['moon', 'lantern', 'sign', 'awning', 'hat', 'tree', 'cat'],
  },
  {
    id: 4, name: 'Atap Kota Senja', theme: 'rooftop', seed: 4417,
    tagline: 'Tangki air, antena, dan jemuran senja',
    time: 210, hints: 2,
    diffs: ['moon', 'birds', 'window', 'lantern', 'balloon', 'flag', 'cat'],
  },
  {
    id: 5, name: 'Bengkel Lentera', theme: 'workshop', seed: 5521,
    tagline: 'Rak lentera, cat, dan lampu gantung hangat',
    time: 180, hints: 2,
    diffs: ['lantern', 'clock', 'window', 'sign', 'awning', 'hat', 'flower', 'flag'],
  },
  {
    id: 6, name: 'Festival Lentera Sungai', theme: 'festival', seed: 6637,
    tagline: 'Seribu lentera naik dan mengapung di sungai',
    time: 180, hints: 2,
    diffs: ['moon', 'birds', 'lantern', 'balloon', 'tree', 'flag', 'flower', 'cat', 'umbrella'],
  },
];
