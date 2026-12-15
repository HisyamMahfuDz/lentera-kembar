Original prompt: BUILD-ONLY bounty make.fun best-spot-the-difference-game-20261215-0400 — game spot-the-difference lengkap, 6 level, screenshot asli, test matriks responsif + gameplay, tanpa submit.

## TODO / catatan
- [x] Skill dibaca: router (+puzzle, game-feel, game-ui-ux, procedural-gen), develop-web-game, acceptance_test_before_delivery, gsap-core, taste-skill
- [x] Game: Lentera Kembar, canvas prosedural, HUD DOM persisten, overlay fade hanya ganti layar
- [x] Test headless Chrome: gameplay, keyboard, hint, pause, menang, console error, network
- [x] Matriks viewport: HP portrait/landscape, tablet, desktop sempit, ultrawide
- [x] Screenshot 1280x720 x4 dari ?shot= deterministik
- [ ] vendor/makefun-game.ts: TIDAK disalin di sesi ini (security notice pada hasil exec kit) — runner menyalin + verifikasi diff, lalu jalankan main.ts dossier

Hasil: 22/22 PASS (CDP Chrome headless), console error 0, network hanya 127.0.0.1, screenshot 4x 1280x720 <256KiB. main.ts gagal hanya karena vendor/makefun-game.ts belum ada (lihat blocker).

## v1.1 revisi (kritik user + Claude: aset tiap level sama)
- paint.js ditulis ulang: 6 painter scene sendiri (pasar zig-zag, pelabuhan separuh air+derek, taman pagi high-key, atap berundak diagonal, bengkel interior rak grid, festival sungai vertikal navy-emas); squint test thumbnail lolos
- Level 4-6 ganti nama/tema: Atap Kota Senja, Bengkel Lentera, Festival Lentera Sungai
- Toleransi tap min 46px panel, cooldown salah tap 650ms, favicon inline
- Test puppeteer-core+Chrome: 16/16 PASS (gameplay, toleransi, cooldown, hint, 6 level, win, portrait overlay, landscape, 0 console error, 0 network eksternal)
- Screenshot baru 4: pelabuhan, taman pagi, bengkel, festival sungai
