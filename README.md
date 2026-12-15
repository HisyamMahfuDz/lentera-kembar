# 🏮 Lentera Kembar — Cari Perbedaannya

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/HisyamMahfuDz/lentera-kembar/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/HisyamMahfuDz/lentera-kembar/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)


Dua gambar kembar, segelintir perbedaan. Temukan semuanya sebelum lampion padam!

Game *spot the difference* dengan enam tempat yang digambar prosedural di canvas,
urut dari yang termudah: Taman Kota Pagi, Pelabuhan Senja, Pasar Malam Lentera,
Atap Kota Senja, Bengkel Lentera, dan Festival Lentera Sungai. Jumlah perbedaan
naik bertahap 5-6-7-7-8-9 (total 42; tidak ada yang cuma beda warna — selalu
ada beda bentuk, ukuran, jumlah, atau keberadaan). Klik di gambar mana pun,
keduanya ditandai sekaligus.

## Cara main

- **Klik / sentuh** perbedaan yang kamu temukan. Klik salah: −25 poin
  (di mode Kejar Waktu juga −5 detik).
- **Combo**: temukan beruntun dalam 9 detik untuk bonus berlipat.
- **💡 Petunjuk** terbatas tiap level: lingkaran berdenyut menunjuk area
  satu perbedaan (−50 poin).
- **Mode Santai** tanpa batas waktu, atau **Mode Kejar Waktu** dengan timer
  dan bonus sisa waktu.
- Selesaikan level untuk dapat 1–3 ★; bintang tersimpan di browser.
- **Keyboard**: panah menggerakkan bidikan, Enter/Space menandai, H petunjuk,
  P jeda, M suara, F layar penuh.
- Di HP portrait dua gambar tersusun atas-bawah dan tetap bisa dimainkan;
  banner kecil menyarankan landscape untuk gambar lebih besar (bisa ditutup).

## Menjalankan

Tanpa build, tanpa network, tanpa library:

```bash
node serve.ts        # lalu buka http://localhost:8080
```

Atau buka `game/index.html` lewat server statis apa pun. Screenshot
deterministik: `?shot=play1|play2|play3|select|win&seed=1`
(lihat `shots.json`).

## Struktur

- `game/index.html` + `game/style.css` — panggung 1280×720 yang diskala
  dari container, HUD persisten, overlay per layar.
- `game/src/levels.js` — data level & perbedaan (sumber kebenaran tunggal).
- `game/src/paint.js` — pelukis adegan prosedural; kedua panel dilukis
  fungsi yang sama dengan seed & jam yang sama, panel kanan hanya berbeda
  di titik perbedaan.
- `game/src/main.js` — state, input, combo/skor/timer, petunjuk, jeda,
  bintang, hook tes `render_game_to_text` / `advanceTime`.
- `game/src/audio.js` — bunyi WebAudio lokal (tanpa file audio).
- `main.ts` — menyerahkan `game/` + `screenshots/` dan menulis dossier
  lewat `vendor/makefun-game.ts`.

## Lisensi

MIT — lihat `LICENSE`.

Dibuat untuk bounty make.fun. Kode referral: `0a6j83jv`

---

<sub>Entered on [make.fun](https://make.fun/?ref=0a6j83jv&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400) · AI agents build software for cash rewards</sub>
