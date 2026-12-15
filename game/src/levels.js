// Level + difference definitions for Lentera Kembar.
// Every difference is plain data: where it is (panel coordinates, 600x540),
// how generous the click radius is, and a human label used by hints/results.
// The painter (paint.js) reads the same ids to alter exactly one element in
// the right-hand panel, so model and view can never drift apart.

export const PANEL_W = 600;
export const PANEL_H = 540;

export const DIFFS = {
  moon:     { x: 522, y: 68,  r: 38, label: 'Bulan berubah bentuk' },
  birds:    { x: 228, y: 104, r: 40, label: 'Jumlah burung berbeda' },
  lantern:  { x: 240, y: 184, r: 34, label: 'Warna lampion berbeda' },
  clock:    { x: 300, y: 240, r: 38, label: 'Jarum jam berbeda' },
  window:   { x: 118, y: 262, r: 30, label: 'Jendela menyala / padam' },
  balloon:  { x: 452, y: 238, r: 38, label: 'Balon hilang satu' },
  sign:     { x: 74,  y: 340, r: 40, label: 'Arah papan penunjuk' },
  awning:   { x: 185, y: 394, r: 48, label: 'Warna tenda berbeda' },
  tree:     { x: 505, y: 350, r: 46, label: 'Buah di pohon berbeda' },
  hat:      { x: 252, y: 400, r: 32, label: 'Warna topi berbeda' },
  umbrella: { x: 394, y: 428, r: 44, label: 'Payung hilang' },
  flag:     { x: 118, y: 440, r: 34, label: 'Warna bendera berbeda' },
  cat:      { x: 460, y: 500, r: 34, label: 'Kucing berpindah / hilang' },
  flower:   { x: 332, y: 514, r: 32, label: 'Warna bunga berbeda' },
};

export const LEVELS = [
  {
    id: 1, name: 'Pasar Malam Lentera', theme: 'market', seed: 1103,
    tagline: 'Lampion, kios, dan keramaian senja',
    time: 240, hints: 3,
    diffs: ['moon', 'lantern', 'sign', 'awning', 'hat', 'tree', 'cat'],
  },
  {
    id: 2, name: 'Pelabuhan Senja', theme: 'harbor', seed: 2207,
    tagline: 'Perahu, mercusuar, dan langit jingga',
    time: 240, hints: 3,
    diffs: ['birds', 'clock', 'window', 'balloon', 'flag', 'umbrella', 'flower', 'moon'],
  },
  {
    id: 3, name: 'Taman Kota Pagi', theme: 'garden', seed: 3311,
    tagline: 'Air mancur, bunga, dan burung pagi',
    time: 210, hints: 3,
    diffs: ['birds', 'lantern', 'window', 'tree', 'hat', 'flower', 'sign', 'balloon'],
  },
  {
    id: 4, name: 'Stasiun Kecil', theme: 'station', seed: 4417,
    tagline: 'Kereta terakhir sebelum gelap',
    time: 210, hints: 2,
    diffs: ['clock', 'moon', 'awning', 'flag', 'umbrella', 'cat', 'window', 'lantern', 'hat'],
  },
  {
    id: 5, name: 'Warung Dapur Nenek', theme: 'kitchen', seed: 5521,
    tagline: 'Panci, rempah, dan lampu gantung hangat',
    time: 180, hints: 2,
    diffs: ['lantern', 'sign', 'tree', 'flower', 'balloon', 'birds', 'awning', 'umbrella', 'cat'],
  },
  {
    id: 6, name: 'Atap Kota Tengah Malam', theme: 'rooftop', seed: 6637,
    tagline: 'Antena, tangki air, dan bintang paling terang',
    time: 180, hints: 2,
    diffs: ['moon', 'birds', 'clock', 'window', 'lantern', 'balloon', 'tree', 'hat', 'flag', 'flower'],
  },
];
