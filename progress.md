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

## v1.2 revisi terbatas (kritik Claude putaran 2: UX HP 5,5)
- Skill dibaca: router (+game-feel, game-ui-ux), develop-web-game. Keputusan: satu scaling policy per orientasi, juice kecil per event (ring+vibrate), HUD event-driven tetap.
- Portrait HP: panel bertumpuk atas-bawah (canvas 620x1100, stage 680x1330), overlay putar dihapus, banner saran landscape bisa ditutup. DPR cap 2, loop pause saat tab nonaktif.
- Urutan level: Taman Pagi dulu, Pasar Malam ke tengah; kurva perbedaan 5,6,7,7,8,9 = 42.
- Audit animasi: semua gerak ambien fungsi murni satu clock t yang sama untuk dua panel + RNG seed sama — tidak bisa dikira perbedaan. Diff hue-only diperbaiki: lantern ukuran+band, awning jumlah garis, tree ukuran/jumlah buah, hat bentuk cap runcing, flag pennant segitiga, flower jumlah kelopak.
- Feedback: cincin emas melebar saat ketemu, vibrate tick/double-buzz.
- Cache-bust ?v=12 di CSS/JS/import, penanda v1.2, git tag v1.1 sebagai fallback.
- Test CDP Chrome headless 17/17 PASS (urutan/kurva, tap panel bawah portrait, banner, cooldown, hint, win, DPR, 0 console error, 0 network eksternal). Screenshot baru 4 entry + portrait.
