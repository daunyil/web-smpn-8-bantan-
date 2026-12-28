---
name: ui-root-cause-discipline
description: Disiplin anti-waste-turn untuk perubahan UI, layout, dan debugging tampilan di proyek ini. Gunakan sebelum membuat komponen layout baru, memperbaiki laporan tampilan terpotong/miring/tidak berubah, atau melakukan verifikasi visual di browser.
---

# Disiplin Anti-Waste-Turn: UI & Root-Cause First

Kumpulan aturan wajib yang dirangkum dari kesalahan nyata pada sesi sebelumnya agar tidak mengulang tambal sulam dan membuang turn.

## 1. Cari Akar Geometri Sebelum Mengutak-atik CSS Dalam
- **Kesalahan lalu:** 3x mengubah `justify-between`, `gap`, divider, dan label di dalam `SchoolPulseStrip.tsx`, padahal akar masalahnya adalah selisih lebar kontainer (`max-w-6xl` vs `max-w-7xl` — 128px lebih sempit dari `header`, `HeroSection`, dan seluruh section lain).
- **Wajib dilakukan sebelum edit layout:**
  1. Jalankan `grep -rnIE 'max-w-(6xl|7xl)' src/components/` untuk memastikan lebar kontainer seragam dengan section saudara.
  2. Ukur koordinat nyata di browser (`left`, `right`, `width` via `getBoundingClientRect()`) untuk `header`, section di atas, elemen target, dan section di bawah.
  3. Selaraskan struktur kontainer & grid terlebih dahulu; jangan menambal spacing internal di atas wadah yang salah.

## 2. Hindari `max-w-*` Kaku + `truncate` di Bar Horizontal
- **Kesalahan lalu:** `max-w-md truncate` memotong judul mading menjadi `...Kecamat...` padahal di sebelah kanan masih ada sisa ruang kosong putih.
- **Aturan:**
  - Untuk teks fleksibel pada bar horizontal desktop, pakai `flex-1 min-w-0` agar memakai seluruh ruang yang tersedia secara dinamis.
  - Gunakan `truncate` hanya ketika teks memang sudah menyentuh batas ruang nyata, bukan batas piksel kaku.

## 3. Utamakan Fungsi Utama, Ringkaskan Kontrol Pilihan
- **Kesalahan lalu:** Modal Template Surat awalnya menampilkan grid besar 6 kartu sehingga pratinjau surat resmi terdorong ke bawah viewport `1536×720`. Formulir SPMB juga terlalu lebar dengan campuran kolom 3–4 yang tidak rata.
- **Aturan:**
  - Pemilih opsi/template cukup 1 baris ringkas (`<select>` atau compact tabs ~40–44px); beri porsi layar terbesar untuk hasil utama (pratinjau dokumen atau lembar form).
  - Untuk formulir fokus (seperti SPMB), kunci lebar ke `max-w-2xl mx-auto` dengan grid konsisten `sm:grid-cols-2` (`sm:col-span-2` hanya untuk field teks panjang).

## 4. Saat User Bilang "Masih Gak Berubah", Cek Cache Sebelum Edit Ulang
- **Kesalahan lalu:** `vite-plugin-pwa` dengan `devOptions: { enabled: true }` meninggalkan `dev-dist/sw.js` yang menahan HTML/CSS/JS lama pada URL dev (`ais-dev`), sehingga kode baru tidak muncul dan memicu patch berulang yang sia-sia.
- **Aturan:**
  1. Sebelum menyentuh kode komponen lagi, periksa apakah ada Service Worker / cache (`vite.config.ts` `devOptions`, `dev-dist/`, `caches.keys()`).
  2. Pastikan URL yang dilihat user (`ais-dev` vs `ais-pre`) sesuai dengan server tempat perubahan dijalankan.

## 5. Pola CSS Aman untuk Section, Modal Gambar & Screenshot
- **Reveal / Scroll animation:** Jangan biarkan section konten default `opacity-0` tanpa jaminan fallback — pakai `threshold: 0.01`, `rootMargin` lega (mis. `'250px 0px 250px 0px'`), fallback pengecekan bounding rect saat mount/scroll/hash, dan `print:opacity-100 print:translate-y-0`.
- **Overlay tombol di atas foto:** Gunakan `relative overflow-hidden` + `absolute top-* right-*` (jangan memakai `float-right` + margin negatif `-mt-*` yang memicu strip putih di tepi gambar). Pastikan `SafeImage` meneruskan `w-full` dan `object-cover block`.
- **Playwright screenshot:** Gunakan `animations: 'disabled'` jika ada animasi CSS (`animate-ping`, transisi) agar screenshot tidak timeout.

## 6. Aturan Stop-Loss (Cegah Loop 3x Gagal)
- **Maksimal 1 putaran patch:** Jika setelah 1 perbaikan user masih berkata *"aneh"*, *"terpotong"*, atau *"masih gak berubah"*, **berhenti menebak**. Inspeksi screenshot user + DOM live secara berdampingan, lalu klarifikasi tepat elemen mana yang dimaksud sebelum mengubah kode lagi.
- **Jangan pernah coding saat mode analisa:** Jika user menulis *"cek dulu"*, *"analisa aja"*, atau *"jangan coding dulu"*, lakukan 0 edit file dan laporkan fakta terverifikasi saja.
- **Checklist wajib 1x verifikasi UI:**
  - Cek desktop (`1536×720`) dan mobile (`390×844`).
  - Cek `scrollWidth <= innerWidth` (0 horizontal overflow).
  - Cek keselarasan tepi kiri–kanan (`left`/`right`) terhadap `header` dan section tetangga.
  - Cek 0 console/network error.
  - Periksa screenshot aktual secara visual, bukan hanya hasil assert DOM.
  - Pastikan lolos `npm run lint` (`tsc --noEmit`), `npm run build`, dan unit test terkait.
