# Product Requirements Document (PRD)

## Website & Sistem Informasi Terpadu SMPN 8 Bantan

| Atribut Dokumen | Keterangan | 
| ----- | ----- | 
| **Nama Produk** | Portal Web & Sistem Informasi Terpadu SMPN 8 Bantan | 
| **Institusi** | SMPN 8 Bantan (NPSN: 10496657) | 
| **Alamat** | Jl. Parit Tengah, Desa Muntai, Kec. Bantan, Kab. Bengkalis, Prov. Riau 28763 | 
| **Versi Dokumen** | v2.2 (Keamanan Ramah Orang Tua + Blueprint Eksekusi Bertahap) | 
| **Tanggal** | 6 Desember 2026 | 
| **Target Perangkat** | Desktop, Tablet, dan Ponsel (*Mobile-First* & PWA Ready) | 
| **Strategi Rilis** | Pengembangan Bertahap (4 Fase / 14 Langkah Kerja Terukur) | 

## 1. Ringkasan Eksekutif & Konteks Sekolah

### 1.1. Latar Belakang

Portal Web SMPN 8 Bantan dibangun sebagai wajah digital resmi sekolah sekaligus ekosistem manajemen administrasi, akademik, kesiswaan, dan transparansi keuangan dalam **satu Dashboard Admin terpusat**. Sistem ini menggabungkan informasi publik (Landing Page, Profil Guru, SPMB, Mading OSIS, Laporan Keuangan Publik) dengan layanan internal (SIAKAD, Poin Pelanggaran, Moderasi Mading, dan Pembukuan Internal) yang dirancang **sangat mudah digunakan oleh orang tua siswa**.

### 1.2. Data Profil Riil Sekolah (Baseline Konten & Skala Sistem)

Berdasarkan data Kemendikdasmen dan portal Disdik Kabupaten Bengkalis:

* **Status & Akreditasi:** Negeri — Akreditasi **B** (Berdiri 12 April 2010).
* **Skala Populasi Aktif:** **83 siswa** (38 laki-laki, 45 perempuan), **12 guru & tenaga kependidikan**, dan **4 rombongan belajar (rombel)** dengan penyelenggaraan 6 hari sekolah (pagi).
* **Kontak Resmi:** Telepon/WhatsApp `08127695890` · Email `smpn8bantan@gmail.com`.
* **Kepala Sekolah:** M. Tabri, M.Pd *(catatan: dapat diperbarui sewaktu-waktu melalui CMS Admin)*.
* **Ekosistem Digital Eksisting:** Terhubung dengan portal [SPMB Disdik Bengkalis](https://spmb.bengkaliskab.go.id/ppdb_disdik/kelulusan_ppdb) dan aplikasi perpustakaan digital **SMPN 8 BANTAN (Kubuku)** di Google Play.

### 1.3. Tujuan & Metrik Keberhasilan (KPI)

| Area | Indikator Keberhasilan (KPI) | Target | 
| ----- | ----- | ----- | 
| **Performa Akses** | Waktu muat halaman utama (*Largest Contentful Paint*) pada jaringan seluler 4G di area Bantan | $< 2,5\text{ detik}$ | 
| **Kemudahan Pengelolaan** | Waktu yang dibutuhkan admin untuk memperbarui berita, banner, atau pengumuman via CMS | $< 3\text{ menit}$ | 
| **Kemudahan Orang Tua** | Orang tua dapat mengecek nilai/kehadiran anak tanpa registrasi akun atau lupa kata sandi | $< 15\text{ detik}$ | 
| **Jangkauan Informasi** | Persentase orang tua dan siswa yang mengaktifkan notifikasi *push* pada semester pertama | $\ge 70\%$ | 
| **Tata Kelola Mading** | Persentase artikel OSIS yang melewati *approval gate* admin guru sebelum tayang | $100\%$ | 
| **Transparansi Keuangan** | Publikasi rekapitulasi realisasi anggaran (BOS/Kas) per triwulan secara tepat waktu | 4 kali / tahun | 

## 2. Peran Pengguna & Hak Akses (RBAC Multi-Peran)

Mengingat SMPN 8 Bantan memiliki 12 guru dan staf, sistem wajib mendukung **multi-role assignment** (satu akun guru dapat merangkap beberapa peran sekaligus, misalnya sebagai *Guru Mapel*, *Wali Kelas*, sekaligus *Pembina OSIS/Gate Mading*) tanpa perlu berpindah akun.

| Peran (Role) | Metode Masuk | Hak Akses Utama | 
| ----- | ----- | ----- | 
| **Super Admin (Operator Sekolah)** | Username + Password standar | Akses penuh seluruh modul, kustomisasi tema/layout Landing Page, manajemen pengguna, backup, dan *broadcast* notifikasi push. | 
| **Kepala Sekolah & Bendahara** | Username + Password standar | Input, edit, validasi, dan publikasi laporan keuangan; melihat seluruh analitik ringkasan sekolah (*read-all*). | 
| **Admin Guru / Pembina OSIS** | Username + Password standar | Meninjau, menyetujui (*approve*), atau meminta revisi (*reject with note*) draf konten mading OSIS sebelum tayang publik. | 
| **Guru Mapel / Wali Kelas / BK** | Username + Password standar | Input nilai, jadwal, presensi harian, serta mencatat poin pelanggaran & tindak lanjut pembinaan siswa. | 
| **Pengurus OSIS** | Username + Password sederhana | Membuat, menyunting, dan mengajukan draf artikel/poster mading (diblokir dari izin *publish* langsung). | 
| **Siswa & Orang Tua / Wali** | **Tanpa Password:** Cukup **NISN + Tanggal Lahir Anak** | Melihat jadwal, presensi, nilai, catatan poin pelanggaran anak secara privat, akses Kubuku, dan menerima notifikasi push. | 
| **Pengunjung Publik** | Tanpa Login | Akses Landing Page, Visi-Misi, Profil Guru, Galeri, Mading Publik, Rekap Keuangan Publik, dan informasi/formulir SPMB. | 

## 3. Identitas Visual & Standar Desain (Design System)

Seluruh antarmuka publik dan dashboard admin mengacu pada identitas visual logo resmi SMPN 8 Bantan (perisai biru, mercusuar merah, perahu layar emas, ombak maritim, buku terbuka, padi dan kapas) serta hasil audit desain UI/UX.

### 3.1. Palet Warna Resmi

| Token Warna | Nama | Kode HEX | Fungsi Penggunaan | 
| ----- | ----- | ----- | ----- | 
| `--color-ocean` | **Deep Ocean Navy** | `#0B2559` | Teks judul utama, footer, *scrim* hero, sidebar dashboard admin. | 
| `--color-bantan` | **Biru Bantan** | `#165BD8` | Warna primer identitas, tautan aktif, tombol utama, badge kategori. | 
| `--color-gold` | **Kuning Layar** | `#EAB308` | Tombol CTA utama (SPMB), aksen garis editorial, sorotan prestasi. | 
| `--color-crimson` | **Merah Mercusuar** | `#DC2626` | Lencana notifikasi push baru, penanda poin pelanggaran berat, peringatan. | 
| `--color-leaf` | **Hijau Daun** | `#15803D` | Status "Disetujui" gate mading, status lolos SPMB, pemasukan kas. | 
| `--color-surface` | **Putih & Slate Halus** | `#FFFFFF` / `#F8FAFC` | Latar belakang bersih untuk memaksimalkan ruang putih (*whitespace*). | 

### 3.2. Tipografi & Aksesibilitas

* **Heading:** `Plus Jakarta Sans` (Bold/ExtraBold) untuk kesan modern, tegas, dan berwibawa.
* **Body & Data Tabel:** `Inter` (Regular/Medium/SemiBold) agar angka keuangan, jadwal, dan nilai sangat jelas dibaca di layar ponsel.
* **Editorial / Kutipan:** `Playfair Display` (Italic) khusus untuk kutipan sambutan Kepala Sekolah dan Visi Sekolah.
* **Standar Keterbacaan Lintas Usia:**
  * Ukuran font minimum untuk teks informasi/label adalah `12px–14px` (menghindari teks terlalu kecil bagi orang tua).
  * Rasio kontras warna teks minimal **4.5:1** (WCAG AA), dengan *scrim overlay* gelap berlapis pada teks putih di atas foto Hero.

### 3.3. Prinsip UX & Identitas Lokal

* **Ritme Visual Seimbang:** Mengombinasikan seksi foto (Hero, Kepala Sekolah, Bento Keunggulan, Galeri) dengan seksi tipografi bersih (*Visi, Misi & Nilai Inti*) agar tidak memicu kelelahan mata.
* **Ornamen Lokal Halus:** Menggunakan *micro-pattern* geometris Melayu/maritim beropasitas rendah ($3\%–5\%$) dan siluet ombak pada seksi tertentu.
* **Trust Signals Orang Tua:** Wajib menyediakan **Bar Pengumuman Penting** di bagian atas halaman, tombol cepat **Cek Nilai & Kehadiran Anak**, tombol **WhatsApp Sekolah** (mengambang & di seksi SPMB), serta tautan langsung **Buka di Google Maps** pada alamat sekolah.
* **Anti Scroll-Fatigue & Anti Dead-End UI:** Direktori guru di Landing Page menampilkan 4 kartu unggulan terlebih dahulu dengan tombol *"Lihat Semua"*; seluruh kartu berita/mading dan foto galeri wajib dapat diklik untuk membuka modal baca atau *lightbox*.

## 4. Peta Jalan Pengembangan Bertahap (Phased Roadmap)

Pengembangan dibagi menjadi **4 fase besar** (rincian langkah teknis dan checklist eksekusi tersedia pada **Bagian 11**) agar website dapat segera dimanfaatkan sekolah sejak bulan pertama tanpa membebani proses pengerjaan.

| Fase | Nama Fase | Modul Utama | Estimasi | Kriteria Selesai (*Definition of Done*) | 
| ----- | ----- | ----- | ----- | ----- | 
| **Fase 1** | **Fondasi & Publikasi** | Landing Page, CMS Kustomisasi Cepat, Galeri Lightbox, Notifikasi Push Dasar | 3–4 Minggu | Website live di domain resmi, admin dapat mengganti konten/warna tanpa kode, dan Web Push terkirim ke perangkat uji. | 
| **Fase 2** | **Penerimaan & SDM** | SPMB Online (Dual-Mode) & Direktori Profil Guru/Staf | 3–4 Minggu | Formulir pra-pendaftaran SPMB, unggah berkas, cek status, ekspor Excel, dan 12 profil guru/staf tampil dinamis. | 
| **Fase 3** | **Kesiswaan & Kreativitas** | Mading Digital OSIS (*Gate* Admin Guru) & Catatan Poin Pelanggaran | 4 Minggu | Alur draf OSIS $\rightarrow$ kurasi guru $\rightarrow$ tayang berjalan 100%; orang tua bisa cek poin anak via NISN + Tanggal Lahir & terima push notification. | 
| **Fase 4** | **Akademik, Keuangan & Integrasi Penuh** | SIAKAD Bertahap, Transparansi Laporan Keuangan, Dashboard Admin Terpadu | 5–6 Minggu | Impor/tampil nilai & presensi aktif, grafik & tabel keuangan publik/internal siap cetak, seluruh widget terintegrasi di 1 Dashboard Admin. | 

## 5. Spesifikasi Fitur Fungsional Mendalam

### 5.1. Modul Landing Page & CMS Kustomisasi Cepat (Fase 1)

* **Struktur Halaman Publik:**
  1. *Navbar Sticky:* Transparan di atas Hero dan otomatis berubah putih solid saat digulir.
  2. *Hero Full-Bleed & Floating Stats:* Foto sekolah dengan *scrim* gelap, badge akreditasi/NPSN, tombol CTA (SPMB & Cek Nilai Anak), serta statistik dinamis (Siswa, Guru, Rombel, Tahun Berdiri) yang otomatis tersinkronisasi dari database.
  3. *Bar Pengumuman Penting:* Banner ringkas di bawah statistik untuk info mendesak (jadwal ujian, libur, SPMB).
  4. *Sambutan Kepala Sekolah:* Tata letak editorial dengan foto, kutipan, dan tanda tangan.
  5. *Visi, Misi & Nilai Inti:* Seksi tipografi bersih berpola Melayu/maritim.
  6. *Bento Grid Keunggulan & Perpustakaan Kubuku:* Sorotan fasilitas termasuk tautan langsung ke aplikasi perpustakaan digital Kubuku.
  7. *Galeri Foto & Lightbox:* Dokumentasi kegiatan sekolah dengan tampilan *zoom* layar penuh.
  8. *Kontak Cepat:* Tombol mengambang WhatsApp Sekolah & tautan Google Maps di Footer.
* **Fungsi Kustomisasi Dashboard CMS:**
  * *Theme & Branding Manager:* Ubah logo, foto hero, teks sambutan, nomor WhatsApp, dan variasi warna aksen.
  * *Section Manager:* Mengaktifkan/menonaktifkan (*toggle*) seksi tertentu (misalnya menyembunyikan banner SPMB di luar musim pendaftaran).
  * *Fast Content Editor:* Editor WYSIWYG untuk berita/pengumuman dengan kompresi gambar otomatis ke format `WebP` saat unggah.

### 5.2. Modul SPMB Online — Dual-Mode (Fase 2)

Karena penerimaan resmi daerah menggunakan portal Disdik Bengkalis, modul SPMB dirancang fleksibel dengan **dua mode**:

1. **Mode Integrasi & Panduan Daerah:** Menampilkan jadwal resmi, persyaratan jalur (Zonasi, Afirmasi, Prestasi, Perpindahan Orang Tua), panduan alur, tombol pintasan ke `spmb.bengkaliskab.go.id`, serta tombol konsultasi WhatsApp panitia.
2. **Mode Pra-Pendaftaran / Pendataan Mandiri Sekolah:**
   * Formulir input biodata calon siswa, asal SD/MI, dan data orang tua.
   * Unggah berkas (KK, Akta Kelahiran, Ijazah/SKL/Rapor) dengan validasi format (PDF/JPG/PNG) dan batas ukuran maksimal 2 MB/file.
   * Generasi nomor registrasi otomatis, halaman **Cek Status Verifikasi**, dan unduh **Kartu Bukti Pendaftaran (PDF)**.
   * Panel verifikasi admin: filter per jalur, tombol *Setujui / Minta Revisi Berkas*, dan ekspor rekap pendaftar ke Excel/CSV.

### 5.3. Modul Profil Guru & Tenaga Kependidikan (Fase 2)

* **Tampilan Publik:** Kartu potret proporsional (`3:4`, `object-top`), filter kategori (*Semua, Guru Mapel, Wali Kelas, Staf & Pembina*), dan fitur pencarian nama/mata pelajaran.
* **Pengaturan Privasi:** Admin dapat mengatur apakah NIP/NUPTK ditampilkan ke publik atau hanya disimpan di database internal.
* **Sinkronisasi Database:** Data guru yang ditambah/diubah langsung menjadi referensi bagi penugasan wali kelas, jadwal pelajaran, dan *gate* mading di SIAKAD.

### 5.4. Modul Mading Digital OSIS dengan *Approval Gate* Guru (Fase 3)

* **Kategori Konten:** Artikel Opini, Karya Sastra (Puisi/Cerpen), Poster Digital, Liputan Kegiatan, dan Ekstrakurikuler.
* **Alur Status (*Approval Workflow*):**
  1. `DRAFT`: Pengurus OSIS menulis artikel, menyisipkan foto/poster, dan mencantumkan nama penulis siswa.
  2. `PENDING_REVIEW`: OSIS menekan tombol *"Ajukan ke Guru"*. Sistem mengirim notifikasi ke Admin Guru / Pembina OSIS.
  3. `REVISION_NEEDED`: Jika ada kesalahan bahasa/etika, Guru mengembalikan draf beserta catatan revisi spesifik. OSIS memperbaiki lalu mengajukan ulang.
  4. `PUBLISHED`: Guru menyetujui (*Approve & Publish*). Konten otomatis tayang di halaman Mading Publik dengan lencana **"Terverifikasi Guru"**.
  5. `ARCHIVED`: Admin/Guru dapat menarik kembali artikel dari publikasi kapan saja.

### 5.5. Modul Catatan Poin Pelanggaran & Pembinaan Siswa (Fase 3)

* **Master Tata Tertib:** Admin dapat mengonfigurasi daftar jenis pelanggaran (Ringan, Sedang, Berat), bobot poin (misal: 5, 15, 30, 50), serta ambang batas tindakan pembinaan (misal: $25\text{ poin}$ = teguran wali kelas; $50\text{ poin}$ = panggilan orang tua).
* **Input Cepat oleh Guru/BK:** Pencarian instan siswa berdasarkan Nama/NISN, pilih kategori pelanggaran, isi kronologi singkat, tanggal kejadian, dan unggah foto bukti (opsional).
* **Pencatatan Pembinaan / Pengurangan Poin (Opsional):** Guru BK dapat mencatat tindak lanjut pembinaan atau poin prestasi/perbaikan perilaku.
* **Akses Orang Tua & Notifikasi:** Data poin **tidak pernah tampil di halaman publik**. Orang tua cukup memasukkan **NISN + Tanggal Lahir Anak** di halaman portal untuk melihat riwayat poin, dan sistem otomatis mengirim notifikasi push saat poin baru dicatat.

### 5.6. Modul Sistem Informasi Akademik Siswa — SIAKAD Bertahap (Fase 4)

* **Data Induk Akademik:** Pengelolaan Tahun Ajaran, Semester aktif, 4 Rombel (Kelas VII, VIII, IX), penempatan siswa (NISN, Nama, Tanggal Lahir, No. WA Orang Tua), dan wali kelas.
* **Jadwal Pelajaran:** Tampilan jadwal mingguan per kelas yang mudah dibaca di ponsel siswa dan orang tua.
* **Presensi Harian:** Form absensi cepat per kelas oleh guru/wali kelas (Hadir, Sakit, Izin, Alfa) dengan rekap persentase kehadiran bulanan/semester.
* **Nilai & Rapor Ringkas:** Input nilai formatif/sumatif per mata pelajaran. **Wajib mendukung impor massal via template Excel** agar tidak membebani guru. Orang tua dan siswa melihat ringkasan nilai dalam kartu besar yang mudah dibaca.

### 5.7. Modul Laporan Keuangan Sekolah Transparan (Fase 4)

* **Pembukuan Internal (Bendahara & Kepala Sekolah):**
  * Pencatatan transaksi pemasukan dan pengeluaran berdasarkan pos anggaran (Dana BOS Reguler, Sarana Prasarana, Kegiatan Kesiswaan, Operasional, dll.).
  * Lampiran bukti transaksi/kuitansi digital (hanya dapat dilihat internal untuk keperluan audit).
  * *Audit Trail:* Mencatat siapa yang membuat, mengubah, atau menghapus entri beserta waktu (*timestamp*).
  * Ekspor laporan buku kas bulanan/triwulanan/tahunan ke format **PDF** dan **Excel**.
* **Portal Transparansi Publik:**
  * Menampilkan grafik visual ringkasan realisasi anggaran per triwulan/semester (Pemasukan vs. Pengeluaran per kategori pos anggaran).
  * Tabel rekapitulasi yang bersih dan mudah dipahami masyarakat serta komite sekolah tanpa mengekspos data sensitif rekening/identitas pribadi penerima.

### 5.8. Modul Notifikasi Push (Terintegrasi di Semua Fase)

* **Teknologi:** Web Push API / PWA (berfungsi di Chrome, Edge, Android, dan Safari iOS/macOS *Add to Home Screen* tanpa biaya publikasi Play Store/App Store).
* **Segmentasi Penerima:**
  * *Publik / Broadcast:* Seluruh pelanggan notifikasi (pengumuman libur, jadwal SPMB).
  * *Berbasis Peran/Kelas:* Khusus Orang Tua Kelas IX, khusus seluruh Guru, atau khusus Pengurus OSIS.
  * *Personal / Otomatis:* Dipicu oleh sistem saat ada poin pelanggaran baru, ketidakhadiran (Alfa), perubahan status berkas SPMB, atau antrean moderasi mading.
* **Riwayat & Penjadwalan:** Admin dapat menjadwalkan waktu pengiriman dan melihat log keterbacaan/pengiriman.

### 5.9. Dashboard Admin Terpadu (*Single Source of Truth*)

Seluruh data dari 8 modul di atas terhubung ke satu panel admin responsif dengan komponen utama:

* **Kartu Statistik Real-Time:** Total Siswa Aktif, Kehadiran Hari Ini (%), Pendaftar SPMB Baru, Antrean Moderasi Mading (dengan *badge* merah jika $> 0$), dan Ringkasan Saldo Kas Terkini.
* **Grafik Ringkas:** Tren kehadiran mingguan, realisasi anggaran triwulan, dan grafik pelanggaran per bulan.
* **Pintasan Cepat (*Quick Actions*):** Tombol satu klik untuk *Kirim Notifikasi Push*, *Tulis Berita*, *Catat Poin Siswa*, dan *Input Transaksi Keuangan*.
* **Navigasi Berbasis Hak Akses:** Menu sidebar otomatis menyesuaikan peran akun yang sedang login agar antarmuka tetap bersih dan tidak membingungkan.

## 6. Ringkasan Arsitektur Data (Entitas Database Utama)

Struktur database dibuat ramping (tidak perlu tabel akun registrasi orang tua terpisah karena akses orang tua langsung memverifikasi `nisn` dan `birth_date` pada tabel `students`):

| Kelompok Modul | Tabel / Entitas Utama | Relasi Kunci | 
| ----- | ----- | ----- | 
| **Pengguna & Akses** | `users`, `roles`, `user_roles`, `push_subscriptions`, `audit_logs` | `users` $\leftrightarrow$ `roles` (Many-to-Many untuk dukungan rangkap peran guru/admin). | 
| **CMS & Publik** | `site_settings`, `announcements`, `articles`, `gallery_items` | `articles.author_id` $\rightarrow$ `users.id`; `articles.approved_by` $\rightarrow$ `users.id`. | 
| **SDM & Akademik** | `teachers`, `students` *(termasuk `nisn`, `birth_date`, `parent_phone`)*, `academic_years`, `classrooms`, `schedules`, `attendances`, `grades` | `classrooms.homeroom_teacher_id` $\rightarrow$ `teachers.id`; `push_subscriptions.student_id` $\rightarrow$ `students.id`. | 
| **SPMB** | `spmb_periods`, `spmb_registrations`, `spmb_documents` | `spmb_documents.registration_id` $\rightarrow$ `spmb_registrations.id`. | 
| **Kesiswaan** | `violation_types`, `student_violations`, `mading_reviews` | `student_violations.student_id` $\rightarrow$ `students.id`; `mading_reviews.article_id` $\rightarrow$ `articles.id`. | 
| **Keuangan** | `finance_categories`, `finance_transactions`, `finance_reports` | `finance_transactions.created_by` $\rightarrow$ `users.id` (tercatat di `audit_logs`). | 

## 7. Persyaratan Non-Fungsional & Keamanan Ramah Pengguna (NFR)

### 7.1. Prinsip Keamanan: "Sangat Mudah di Depan, Tetap Aman di Belakang"

Karena target pengguna portal akademik adalah orang tua siswa yang sebagian besar awam teknologi, sistem **tidak boleh** menggunakan alur login yang rumit (registrasi email, verifikasi OTP, atau CAPTCHA teka-teki gambar).

* **Akses Orang Tua & Siswa (Tanpa Password):**
  * Cukup memasukkan **NISN** dan memilih **Tanggal Lahir Anak** (dropdown Tanggal–Bulan–Tahun).
  * Sesi otomatis tersimpan di ponsel (*Remember Me* 60–90 hari) sehingga kunjungan berikutnya langsung terbuka tanpa input ulang.
  * Tersedia tombol besar **"Cek Nilai & Kehadiran Anak"** di halaman depan serta tautan bantuan *"Lupa NISN? Hubungi Wali Kelas / TU via WhatsApp"*.
* **Akses Guru, Admin & OSIS:**
  * Login menggunakan Username/Email + Password standar bawaan framework tanpa 2FA/OTP agar tidak menghambat pekerjaan harian.
* **Keamanan Dasar Otomatis di Belakang Layar:**
  * **HTTPS (SSL/TLS):** Wajib aktif otomatis di seluruh halaman agar browser HP tidak menampilkan peringatan *"Not Secure"*.
  * **Enkripsi Password Standar:** Password admin, guru, dan OSIS di-*hash* otomatis menggunakan Bcrypt/Argon2 bawaan framework.
  * **Proteksi Privasi dari Mesin Pencari:** Halaman portal nilai, presensi, dan poin pelanggaran diberi tag `noindex` agar tidak muncul di hasil pencarian Google.
  * **Rate Limiting Ringan:** Mencegah bot mencoba-coba NISN secara massal tanpa mengganggu orang tua yang salah ketik 2–3 kali.

### 7.2. Responsivitas, Performa & Keandalan

1. **Responsivitas Penuh (Mobile-First):** Seluruh halaman publik, portal orang tua, dan Dashboard Admin wajib berjalan mulus pada layar $360\text{px}$ (ponsel), $768\text{px}$ (tablet), hingga $1440\text{px}+$ (desktop). Status akademik anak ditampilkan dalam bentuk **kartu besar ramah mata**, bukan tabel padat.
2. **Optimasi Jaringan Daerah:** Penerapan *lazy loading* gambar, konversi otomatis ke `WebP`, *minification* aset, dan *caching* agar tetap lancar di koneksi 3G/4G fluktuatif.
3. **Cadangan Data (*Backup*):** Target *uptime* $\ge 99,5\%$ dengan *automated backup* database rutin (harian/mingguan) dari panel hosting.

## 8. Rekomendasi Arsitektur & Teknologi (Efisien Biaya)

Dengan skala populasi aktif di bawah 200 pengguna (guru, siswa, orang tua), stack berikut menawarkan performa tinggi, biaya operasional rendah, dan kemudahan pemeliharaan jangka panjang:

| Komponen | Rekomendasi Utama | Keunggulan untuk Skala SMPN 8 Bantan | 
| ----- | ----- | ----- | 
| **Framework Full-Stack** | **Laravel 11/12 + Livewire / Filament Admin** *(atau Next.js + Prisma)* | Pengembangan Dashboard Admin terpadu sangat cepat, dukungan RBAC matang, dan mudah dirawat oleh developer lokal Indonesia. | 
| **Styling UI** | **Tailwind CSS** | Konsisten dengan *Design System* dan mockup yang sudah disetujui; sangat ringan dan responsif. | 
| **Database** | **PostgreSQL** atau **MySQL 8** | Andal untuk relasi akademik (SIAKAD) dan integritas transaksi keuangan (*ACID compliant*). | 
| **Notifikasi Push** | **OneSignal** atau **Firebase Cloud Messaging (FCM)** | Gratis (*Free Tier* sangat cukup untuk ribuan pelanggan), mendukung segmentasi kelas/peran dan Web Push PWA. | 
| **Penyimpanan Berkas** | **Cloudflare R2** atau Local Storage + Backup Cloud | Hemat biaya untuk menampung unggahan dokumen SPMB, foto galeri, dan bukti transaksi keuangan. | 
| **Hosting** | VPS 2 vCPU / 4 GB RAM (Region Jakarta/Singapura) + Cloudflare CDN | Biaya terjangkau (± Rp150–300 rb/bulan), sangat cepat diakses dari Riau/Bengkalis, dan aman dari lonjakan trafik SPMB. | 

## 9. User Stories & Acceptance Criteria Utama

### Fase 1: Landing Page, CMS & Push Notification

* **US-01 (Admin):** *Sebagai Super Admin, saya ingin mengubah judul Hero, foto gedung, atau pengumuman penting dari dashboard tanpa menulis kode, agar informasi sekolah selalu mutakhir.*
  * **AC:** Perubahan yang disimpan di CMS langsung tampil di Landing Page dalam $< 5\text{ detik}$; gambar yang diunggah otomatis terkompresi.
* **US-02 (Orang Tua):** *Sebagai Orang Tua, saya ingin mengaktifkan notifikasi di browser ponsel saya, agar langsung menerima pemberitahuan penting dari sekolah.*
  * **AC:** Muncul ajakan izin notifikasi yang sopan (*soft prompt*); setelah diizinkan, pesan uji dari Admin diterima dalam $< 30\text{ detik}$.

### Fase 2: SPMB & Profil Guru

* **US-03 (Calon Siswa/Ortu):** *Sebagai Calon Wali Murid, saya ingin mendaftar SPMB dan mengunggah KK/Akta secara online lalu memantau status verifikasinya.*
  * **AC:** Sistem menolak file $> 2\text{ MB}$ atau format tidak valid dengan pesan bahasa Indonesia yang jelas; pendaftar mendapat nomor registrasi dan bukti PDF.

### Fase 3: Mading OSIS & Poin Pelanggaran

* **US-04 (OSIS & Guru):** *Sebagai Pengurus OSIS, saya ingin menulis artikel mading, namun artikel hanya boleh tayang setelah disetujui Pembina OSIS.*
  * **AC:** Akun OSIS tidak melihat tombol *Publish*; setelah diklik *Ajukan*, status menjadi `PENDING_REVIEW` dan tampil di antrean moderasi Admin Guru.
* **US-05 (Guru BK & Ortu):** *Sebagai Orang Tua, saya ingin mengecek catatan kedisiplinan anak saya cukup dengan NISN dan tanggal lahir tanpa ribet membuat kata sandi.*
  * **AC:** Data poin tidak muncul di publik; setelah memasukkan NISN + Tanggal Lahir yang cocok, orang tua langsung melihat riwayat poin anaknya dan menerima notifikasi push bila ada catatan baru.

### Fase 4: SIAKAD & Transparansi Keuangan

* **US-06 (Guru):** *Sebagai Guru Mapel, saya ingin mengimpor nilai satu kelas sekaligus melalui file Excel.*
  * **AC:** Tersedia tombol unduh template Excel; sistem memvalidasi NISN dan rentang nilai ($0–100$) sebelum menyimpan.
* **US-07 (Bendahara & Publik):** *Sebagai Bendahara, saya ingin mencatat transaksi BOS lengkap dengan kuitansi internal, sementara masyarakat hanya melihat ringkasan grafiknya secara transparan.*
  * **AC:** Halaman publik hanya menampilkan rekap kategori & grafik realisasi tanpa tautan kuitansi internal; laporan internal dapat diekspor ke PDF/Excel.

## 10. Manajemen Risiko & Mitigasi

| Risiko | Tingkat | Strategi Mitigasi | 
| ----- | ----- | ----- | 
| **Orang tua kesulitan masuk ke portal akademik** | Tinggi | Gunakan akses tanpa password (**NISN + Tanggal Lahir**), simpan sesi otomatis 60–90 hari, dan sediakan tombol bantuan WhatsApp Wali Kelas/TU. | 
| **Beban kerja admin/guru saat transisi digital** | Tinggi | Sediakan fitur impor Excel untuk data siswa/nilai, pelatihan singkat per fase rilis, dan antarmuka dashboard yang ringkas. | 
| **Konten mading OSIS kurang sesuai etika sekolah** | Sedang | Terapkan *approval gate* wajib di level backend (bukan hanya menyembunyikan tombol di UI) serta simpan riwayat revisi. | 
| **Koneksi internet lambat di sebagian wilayah Bantan** | Sedang | Terapkan kompresi gambar agresif (`WebP`), *lazy loading*, *caching* Cloudflare, dan ukuran halaman yang ringan. | 

## 11. Blueprint & Checklist Eksekusi Bertahap (Panduan Kerja Developer / AI Dev)

Bagian ini dirancang khusus agar pengerjaan dilakukan **satu langkah kecil demi satu langkah kecil**. Setiap langkah memiliki batasan ruang lingkup (*scope*) yang tegas agar kode tetap bersih, mudah diuji, dan tidak membuat developer atau AI kewalahan.

> **Aturan Main Eksekusi:**
>
> 1. Selesaikan dan uji **Checkpoint** pada satu langkah sebelum mulai menulis kode untuk langkah berikutnya.
> 2. **Patuhi daftar "Ditunda Dulu"** pada setiap fase—jangan membangun fitur fase berikutnya sebelum fondasi fase aktif stabil.
> 3. **Tidak perlu membangun** sistem registrasi akun orang tua, *Forgot Password* email SMTP, atau CAPTCHA rumit.

### FASE 1: Fondasi, Landing Page, CMS & Push Notification Dasar

*Fokus: Website publik tampil profesional sesuai mockup dan bisa dikelola sendiri oleh admin.*

* **Langkah 1.1 — Setup Proyek, Design System & Autentikasi Admin**
  * [ ] Inisialisasi proyek (Laravel/Next.js) + Tailwind CSS dengan token warna resmi (`ocean`, `bantan`, `gold`, `crimson`) dan font (`Plus Jakarta Sans`, `Inter`, `Playfair Display`).
  * [ ] Buat tabel `users`, `roles`, `user_roles` (dukungan multi-peran) dan *seeder* akun Super Admin.
  * [ ] Buat halaman Login Admin (`/admin/login`) sederhana (Username + Password standar) dan kerangka layout Dashboard Admin responsif.
  * *Checkpoint:* Super Admin bisa login, melihat halaman dashboard kosong, dan logout dengan aman di desktop & mobile.

* **Langkah 1.2 — Implementasi Landing Page Publik Dinamis**
  * [ ] Konversi seluruh seksi dari mockup `index.html` menjadi halaman dinamis: Navbar sticky, Hero full-bleed + scrim, Floating Stats, Bar Pengumuman Penting, Sambutan Kepala Sekolah, Visi-Misi berpola Melayu, Bento Keunggulan & Kubuku, Galeri Lightbox, Berita/Artikel Modal, Banner SPMB, Footer + Google Maps + tombol mengambang WhatsApp.
  * *Checkpoint:* Seluruh halaman utama tampil identik dengan mockup dan responsif di layar $360\text{px}$ hingga desktop.

* **Langkah 1.3 — CMS Kustomisasi & Manajemen Konten Cepat**
  * [ ] Buat tabel `site_settings`, `announcements`, `articles`, `gallery_items`.
  * [ ] Buat menu **Pengaturan Tampilan & Identitas** di Dashboard Admin: ganti logo, foto hero, teks judul/sambutan, nomor WhatsApp, dan *toggle* tampil/sembunyi seksi (misal: banner SPMB).
  * [ ] Buat CRUD **Pengumuman Penting**, **Berita Sekolah** (editor WYSIWYG), dan **Galeri Foto** dengan kompresi otomatis ke format `WebP`.
  * *Checkpoint:* Admin mengubah judul Hero, menambah 1 berita, dan mengunggah 1 foto galeri $\rightarrow$ langsung tampil di Landing Page tanpa edit kode.

* **Langkah 1.4 — Integrasi Notifikasi Push Dasar (Web Push)**
  * [ ] Buat tabel `push_subscriptions` dan integrasikan OneSignal / Firebase Cloud Messaging (Web Push + manifest PWA).
  * [ ] Tambahkan tombol/ajakan izin notifikasi (*soft prompt*) di Landing Page.
  * [ ] Buat menu **Kirim Pengumuman Push** di Dashboard Admin untuk *broadcast* pesan ke seluruh pelanggan.
  * *Checkpoint:* Pesan uji dari Dashboard Admin masuk ke notifikasi browser HP Android/Desktop dalam $< 30\text{ detik}$.

* *Yang Sengaja Ditunda di Fase 1:* Formulir pendaftaran SPMB, halaman cek nilai orang tua, Mading OSIS, Poin Pelanggaran, SIAKAD, dan Laporan Keuangan.

### FASE 2: SPMB Online (Dual-Mode) & Direktori Guru

*Fokus: Memudahkan penerimaan murid baru dan menampilkan profil 12 guru/staf secara profesional.*

* **Langkah 2.1 — Modul Direktori Guru & Tenaga Kependidikan**
  * [ ] Buat tabel `teachers` (nama, gelar, foto, mata pelajaran, jabatan, kategori, NIP/NUPTK, opsi tampilkan NIP).
  * [ ] Buat CRUD Manajemen Guru di Dashboard Admin.
  * [ ] Hubungkan data database ke seksi **Direktori Guru** di Landing Page (tampil 4 kartu awal + tombol *"Lihat Semua"* + filter kategori).
  * *Checkpoint:* Admin menginput 12 data guru/staf, dan filter kategori di halaman publik bekerja akurat.

* **Langkah 2.2 — Modul SPMB Publik (Dual-Mode & Unggah Berkas)**
  * [ ] Buat tabel `spmb_periods`, `spmb_registrations`, `spmb_documents`.
  * [ ] Buat halaman khusus `/spmb` dengan pengaturan mode dari admin: informasi jadwal/jalur, tautan ke portal `spmb.bengkaliskab.go.id`, serta formulir pra-pendaftaran mandiri (validasi berkas KK/Akta/SKL maks. 2 MB).
  * [ ] Buat halaman **Cek Status Pendaftaran** berdasarkan nomor registrasi + tombol unduh **Kartu Bukti Pendaftaran (PDF)**.
  * *Checkpoint:* Calon siswa mengisi formulir, mengunggah berkas, mendapat nomor registrasi, dan berhasil mengunduh bukti PDF.

* **Langkah 2.3 — Panel Verifikasi SPMB Admin & Ekspor Excel**
  * [ ] Buat tabel pendaftar di Dashboard Admin dengan filter jalur & status verifikasi.
  * [ ] Tambahkan fitur pratinjau berkas unggahan, tombol **Setujui / Minta Revisi Berkas** (dengan kolom catatan), dan tombol **Ekspor ke Excel/CSV**.
  * *Checkpoint:* Admin mengubah status pendaftar menjadi *"Disetujui"* $\rightarrow$ status di halaman Cek Status publik langsung berubah.

* *Yang Sengaja Ditunda di Fase 2:* Akun OSIS, Poin Pelanggaran, Nilai/Presensi SIAKAD, dan Pembukuan Keuangan.

### FASE 3: Mading Digital OSIS (*Gate* Guru) & Catatan Poin Pelanggaran

*Fokus: Aktivasi ruang kreativitas siswa yang terkontrol dan akses mudah bagi orang tua untuk memantau kedisiplinan anak.*

* **Langkah 3.1 — Modul Mading Digital OSIS & *Approval Gate* Admin Guru**
  * [ ] Buat tabel `mading_reviews` dan tambahkan peran `OSIS` serta `Admin Guru / Pembina OSIS`.
  * [ ] Buat portal tulis draf khusus akun OSIS (hanya memiliki tombol *Simpan Draf* dan *Ajukan ke Guru*; tombol *Publish* dikunci di backend).
  * [ ] Buat menu **Antrean Moderasi Mading** bagi Admin Guru dengan aksi **Setujui & Tayangkan** atau **Kembalikan untuk Revisi** beserta catatan.
  * [ ] Tampilkan artikel berstatus `PUBLISHED` di halaman Mading Publik dengan lencana *"Terverifikasi Guru"*.
  * *Checkpoint:* OSIS mengajukan artikel $\rightarrow$ tidak tayang sebelum disetujui $\rightarrow$ Guru menyetujui $\rightarrow$ langsung tampil di halaman publik.

* **Langkah 3.2 — Data Induk Siswa & Master Tata Tertib**
  * [ ] Buat tabel `students` (kolom utama: `nisn`, `name`, `birth_date`, `parent_phone`), `violation_types`, `student_violations`.
  * [ ] Buat CRUD data 83 siswa (dilengkapi fitur **Impor Excel** agar operator tidak menginput satu per satu).
  * [ ] Buat pengaturan **Master Tata Tertib** (daftar pelanggaran Ringan/Sedang/Berat, bobot poin, dan ambang batas peringatan).
  * *Checkpoint:* Operator berhasil mengimpor daftar siswa beserta NISN & tanggal lahirnya, lalu mengatur daftar bobot poin pelanggaran.

* **Langkah 3.3 — Input Poin Pelanggaran, Portal Orang Tua (NISN + Tgl Lahir) & Push Otomatis**
  * [ ] Buat form **Input Cepat Poin Pelanggaran** untuk Guru/BK (cari siswa via nama/NISN, pilih pelanggaran, kronologi, foto bukti opsional).
  * [ ] Buat halaman **Cek Status Anak** (`/cek-siswa`) yang ramah orang tua: masuk cukup dengan **NISN + Tanggal Lahir Anak** (sesi tersimpan 60–90 hari, tanpa password, ada tombol *"Lupa NISN? Hubungi WA TU"*).
  * [ ] Tambahkan tag `noindex` pada `/cek-siswa` dan hubungkan pemicu notifikasi push otomatis saat poin pelanggaran baru dicatat.
  * *Checkpoint:* Guru BK mencatat pelanggaran 1 siswa uji $\rightarrow$ orang tua masuk lewat NISN + Tanggal Lahir di HP dalam $< 15\text{ detik}$, melihat riwayat poin dalam kartu besar, dan menerima notifikasi push.

* *Yang Sengaja Ditunda di Fase 3:* Jadwal pelajaran, presensi harian, rapor nilai, dan laporan keuangan.

### FASE 4: SIAKAD Bertahap, Transparansi Keuangan & Integrasi Dashboard Penuh

*Fokus: Melengkapi ekosistem akademik, transparansi anggaran sekolah, dan menyatukan seluruh data ke 1 Dashboard Admin.*

* **Langkah 4.1 — Modul Akademik Dasar (Rombel, Jadwal & Presensi Harian)**
  * [ ] Buat tabel `academic_years`, `classrooms` (4 rombel), `schedules`, `attendances`.
  * [ ] Buat pengaturan rombel & wali kelas serta input jadwal pelajaran.
  * [ ] Buat form **Presensi Harian** yang cepat dioperasikan guru lewat ponsel (Hadir/Sakit/Izin/Alfa) + notifikasi push opsional bila siswa berstatus *Alfa*.
  * *Checkpoint:* Guru mengisi absensi 1 kelas dalam $< 1\text{ menit}$, dan orang tua langsung melihat rekap kehadiran anaknya di `/cek-siswa`.

* **Langkah 4.2 — Modul Nilai & Rapor Ringkas (Impor Excel)**
  * [ ] Buat tabel `grades`.
  * [ ] Buat fitur unduh template Excel per kelas/mapel dan **Impor Nilai Massal** beserta validasi otomatis (NISN & rentang nilai $0–100$).
  * [ ] Tampilkan ringkasan nilai siswa di halaman `/cek-siswa` dengan tampilan kartu besar yang mudah dibaca orang tua.
  * *Checkpoint:* Guru mengunggah file Excel nilai 1 rombel tanpa error dan nilai tampil rapi di ponsel orang tua.

* **Langkah 4.3 — Modul Laporan Keuangan Sekolah (Internal & Transparansi Publik)**
  * [ ] Buat tabel `finance_categories`, `finance_transactions`, `audit_logs`.
  * [ ] Buat panel pembukuan khusus **Bendahara & Kepala Sekolah**: input pemasukan/pengeluaran, unggah foto kuitansi internal, pencatatan *audit trail* otomatis, dan ekspor laporan kas bulanan/triwulanan ke **PDF & Excel**.
  * [ ] Buat halaman publik `/transparansi-keuangan` yang menampilkan grafik serapan anggaran dan tabel rekapitulasi per pos anggaran (tanpa mengekspos kuitansi/data sensitif internal).
  * *Checkpoint:* Bendahara mencatat transaksi $\rightarrow$ tercatat di audit log, laporan PDF tercetak rapi, dan grafik transparansi publik otomatis terbarui.

* **Langkah 4.4 — Integrasi Dashboard Admin Terpadu & Uji Akhir (Go-Live)**
  * [ ] Satukan seluruh widget ringkasan ke halaman utama Dashboard Admin: total siswa, kehadiran hari ini, pendaftar SPMB aktif, *badge* antrean moderasi Mading OSIS, tren poin pelanggaran, dan saldo kas terkini.
  * [ ] Tambahkan tombol **Quick Actions** sesuai hak akses peran pengguna yang login.
  * [ ] Lakukan pengujian responsivitas penuh di ponsel & desktop, cek HTTPS & `noindex`, serta aktifkan *automated backup* database.
  * *Checkpoint:* Seluruh 4 fase berjalan mulus dalam satu sistem terpadu dan siap digunakan operasional penuh oleh SMPN 8 Bantan.