# Panduan Endpoint API untuk CMS CAKFEST

Dokumen ini merangkum dua API yang tersedia untuk project CAKFEST dan menerjemahkan endpoint-nya menjadi fungsi serta kebutuhan tampilan CMS. Ringkasan dibuat dari spesifikasi OpenAPI yang dipublikasikan di:

- Auth API: <https://superapp.sga-cakrawala.org/auth/v1/docs>
- Cakfest API: <https://superapp.sga-cakrawala.org/cakfest/v1/docs>

## Gambaran singkat

| API | Base URL | Kegunaan utama |
|---|---|---|
| Auth | `https://superapp.sga-cakrawala.org/auth/v1` | Login, akun admin, role, dan aturan permission |
| Cakfest | `https://superapp.sga-cakrawala.org/cakfest/v1` | Data festival: lomba, jadwal, pertandingan, peserta, tim, skor, dan gambar |

Format `{id}`, `{userId}`, dan sejenisnya adalah parameter path yang harus diganti dengan ID data. Mayoritas ID di skema berupa UUID.

## Autentikasi dan akses

- Login melalui `POST /access/sign-in` pada Auth API, lalu kirim token sebagai `Authorization: Bearer <token>` untuk endpoint yang memerlukannya.
- Di Auth API, sign-in tidak memerlukan token. Endpoint access lainnya serta endpoint akun dan permission memerlukan Bearer token.
- Cakfest API menetapkan Bearer token secara global, tetapi beberapa endpoint secara eksplisit bersifat publik: GET untuk data kategori, kompetisi, timeline, pertandingan, event pertandingan, stage, tim, anggota tim, kontestan, event penilaian, serta `GET /landing`; `POST /storage/public-url` juga publik menurut spesifikasi.
- Endpoint Cakfest yang tidak disebut sebagai publik—termasuk semua operasi tulis dan system logs—memerlukan Bearer token.
- Dashboard CMS mengambil statistik kompetisi dan timeline dari `GET /landing`, serta total pertandingan dari `GET /matches?page=1&limit=100`. Jumlah tim per kompetisi dihitung dari seluruh halaman `GET /teams?page=&limit=100`, sedangkan lima pertandingan terdekat diambil dari seluruh halaman `GET /matches?status=scheduled&page=&limit=100` lalu diurutkan berdasarkan waktu mulai yang akan datang. Data diperbarui saat halaman dibuka atau tombol muat ulang ditekan, bukan secara realtime.
- Saat development, Vite meneruskan request Cakfest melalui `/api/cakfest`. Untuk production, host frontend perlu diizinkan oleh CORS Cakfest API atau diarahkan ke reverse proxy same-origin; base URL dapat dikonfigurasi lewat `VITE_CAKFEST_API_URL`.
- Spesifikasi Auth API tidak mendefinisikan schema respons. Integrasi CMS menerima token bila response mengandung `token`/`accessToken` (termasuk pada `data` atau `session`), lalu memvalidasi `GET /access/session`; cookie sesi juga dikirim lewat `credentials: include`. Jika server mengembalikan bentuk token lain, sesuaikan parser setelah memeriksa respons aktual. Ada ketidaksesuaian teks: deskripsi skema token menyebut `POST /auth/sign-in`, sedangkan path operasi yang tercantum adalah `/access/sign-in`.
- Saat development, Vite meneruskan request Auth melalui `/api/auth` untuk menghindari CORS browser. Untuk production, host frontend perlu diizinkan oleh CORS Auth API atau diarahkan ke reverse proxy same-origin. Access token hanya disimpan di memori aplikasi; kelangsungan sesi setelah reload bergantung pada cookie sesi dari server.

## 1. Auth API

### Akses dan sesi

| Method dan endpoint | Fungsi | Data yang diperlukan |
|---|---|---|
| `POST /access/sign-in` | Login admin | Body: `email`, `password` |
| `POST /access/sign-out` | Keluar dan membatalkan sesi aktif | Bearer token |
| `GET /access/session` | Memeriksa user dan sesi yang sedang login | Bearer token |

**Tampilan yang disarankan:** halaman login; menu profil/logout; pemeriksaan sesi saat membuka CMS.

### Akun pengguna

| Method dan endpoint | Fungsi | Data / filter |
|---|---|---|
| `GET /accounts` | Daftar user | Query: `search`, `sortBy` (`createdAt`/`updatedAt`), `sortDirection` (`asc`/`desc`), `page`, `limit` |
| `POST /accounts` | Membuat user | Body wajib: `name`, `email`, `password` |
| `GET /accounts/{userId}` | Detail user | Path: `userId` |
| `PUT /accounts/{userId}` | Mengubah user | Body wajib: `name`, `email` |
| `DELETE /accounts/{userId}` | Menghapus user | Path: `userId` |
| `POST /accounts/ban/{userId}` | Memblokir user | Body wajib: `banReason`; opsional: `banExpiresIn` |
| `POST /accounts/unban/{userId}` | Membuka blokir user | Path: `userId` |
| `POST /accounts/revoke-session/{token}` | Mencabut satu sesi | Path: `token` |
| `POST /accounts/revoke-all-sessions/{userId}` | Mencabut semua sesi user | Path: `userId` |

**Tampilan yang disarankan:** tabel user, form tambah/edit, halaman detail, dan aksi blokir/buka blokir/cabut sesi dengan dialog konfirmasi.

### Penempatan role kepada user

| Method dan endpoint | Fungsi | Data / filter |
|---|---|---|
| `GET /accounts/user-roles` | Daftar penempatan role | Query: `role_id`, `sort_by`, `sort_order`, `page`, `limit` |
| `POST /accounts/user-roles` | Memberikan role ke user | Body wajib: `userId`, `roleId` |
| `GET /accounts/user-roles/{userId}` | Melihat role milik user | Path `userId`; query pagination/sort |
| `GET /accounts/user-roles/{userId}/{roleId}` | Detail satu penempatan role | Path: `userId`, `roleId` |
| `PUT /accounts/user-roles/{userId}/{roleId}` | Mengganti role pada penempatan | Body wajib: `roleId` |
| `DELETE /accounts/user-roles/{userId}/{roleId}` | Menghapus role dari user | Path: `userId`, `roleId` |

**Tampilan yang disarankan:** daftar role per user dan form assign/reassign role. Pilihan user dan role perlu diambil dari endpoint akun dan daftar role.

### Konfigurasi permission

Bagian ini mengatur model akses, bukan konten festival secara langsung. Polanya adalah **Service → Resource → Action**, lalu kombinasi tersebut diberikan kepada **Role** dan role ditempelkan ke user.

| Kelompok | Endpoint | Fungsi dan field utama |
|---|---|---|
| Service | `/permissions/services` (GET, POST), `/permissions/services/{id}` (GET, PUT, DELETE) | Daftar/buat/ubah/hapus service. Field: `name`, `description`; saat membuat, `id` boleh dikirim. |
| Resource | `/permissions/resources` (GET, POST), `/permissions/resources/{id}` (GET, PUT, DELETE), `/permissions/services/{serviceId}/resources` (GET) | Resource milik service. Field: `name`, `serviceId`, `description`; saat membuat, `id` boleh dikirim. |
| Action | `/permissions/actions` (GET, POST), `/permissions/actions/{id}` (GET, PUT, DELETE) | Daftar aksi seperti read/write/delete. Field: `name`, `description`; saat membuat, `id` boleh dikirim. |
| Role | `/permissions/roles` (GET, POST), `/permissions/roles/{id}` (GET, PUT, DELETE) | Daftar role. Field: `name`, `description`; saat membuat, `id` boleh dikirim. |
| Role permission | `/permissions/role-permissions` (GET, POST), `/permissions/role-permissions/{id}` (GET, PUT, DELETE) | Hubungkan role ke service/resource/action. Field wajib: `roleId`, `serviceId`, `resourceId`, `actionId`; saat membuat, `id` boleh dikirim. |

Endpoint daftar permission mendukung pagination (`page`, `limit`), pencarian/sort pada sebagian besar kelompok, dan filter seperti `service_id`, `role_id`, `resource_id`, atau `action_id` sesuai endpoint. Nama query harus mengikuti ejaan pada URL/API (beberapa memakai snake_case).

**Tampilan yang disarankan:** halaman Role, katalog Service/Resource/Action, dan editor permission berbentuk tabel matriks atau form bertingkat. Ini dapat dijadikan tahap lanjutan setelah CMS konten dasar.

## 2. Cakfest API

### Format data dan pagination

Respons sukses yang didokumentasikan umumnya memakai bentuk:

```json
{
  "success": true,
  "message": "...",
  "statusCode": 200,
  "data": {}
}
```

Endpoint daftar biasanya mengisi `data` dengan daftar bernama (contoh `competitions`, `teams`) dan `pagination` berisi `page`, `limit`, `total`, `totalPages`. Default pagination umumnya `page=1`, `limit=10`; batas `limit` pada schema adalah 100.

### Kategori lomba

| Endpoint | Fungsi |
|---|---|
| `GET /categories` | Daftar kategori |
| `POST /categories` | Membuat kategori; body wajib `name`, `id` opsional |
| `GET /categories/{id}` | Detail kategori |
| `PUT /categories/{id}` | Mengubah `name` |
| `DELETE /categories/{id}` | Menghapus kategori |

Data kategori: `id`, `name`. Cocok untuk halaman tabel kategori sederhana dan pilihan kategori pada form lomba.

### Form tambah Data Lomba yang tersedia di CMS

Route `/cms/data` menyediakan form POST untuk kategori, kompetisi, stage, tim, anggota tim, dan pertandingan. Form relasi memuat pilihan kategori, kompetisi, stage, dan tim yang tersedia dari API. Pertandingan hanya dapat dibuat untuk kompetisi `head2head`; tim harus berbeda, dan waktu selesai harus setelah waktu mulai.

Form mengirim Bearer token sesi CMS. Endpoint kategori, kompetisi, stage, tim, anggota tim, dan pertandingan masing-masing menggunakan `POST /categories`, `/competitions`, `/stages`, `/teams`, `/team-members`, dan `/matches`. Status dan skor awal pertandingan dibiarkan mengikuti default API jika tidak diisi. Form ini belum menyediakan edit atau hapus; pastikan akun yang login memiliki permission tulis di backend.

### Kompetisi / lomba

| Endpoint | Fungsi |
|---|---|
| `GET /competitions?page=&limit=` | Daftar lomba dengan pagination |
| `POST /competitions` | Membuat lomba |
| `GET /competitions/{id}` | Detail lomba |
| `PUT /competitions/{id}` | Mengubah lomba |
| `DELETE /competitions/{id}` | Menghapus lomba |

Field lomba: `title`, `subtitle`, `description`, `totalPrize`, `registrationPrice`, `registrationUrl`, `guideUrl`, `coverUrl`, `categoryId`, `scoringType`, `maxQuota`; saat membuat, `id` opsional. Field wajib saat membuat: `title`, `description`, `totalPrize`, `registrationPrice`, `coverUrl`, `categoryId`, `scoringType`. Saat update, field wajib: semua field tersebut kecuali `scoringType`. `scoringType` bernilai `head2head` atau `judged`; `maxQuota` dapat bernilai null.

Data hasil juga memuat `category` (id dan nama). `totalPrize` dan `registrationPrice` berupa angka; URL pendaftaran/panduan dapat kosong/null menurut schema.

**Tampilan yang disarankan:** daftar lomba dengan kategori, tipe penilaian, hadiah, biaya, kuota; form tambah/edit dengan upload cover dan pilihan kategori; halaman detail.

### Timeline festival

| Endpoint | Fungsi |
|---|---|
| `GET /timelines?page=&limit=` | Daftar timeline |
| `POST /timelines` | Membuat agenda timeline |
| `GET /timelines/{id}` | Detail timeline |
| `PUT /timelines/{id}` | Mengubah agenda |
| `DELETE /timelines/{id}` | Menghapus agenda |

Field: `title`, `description`, `startDate`, `endDate`, `location`; saat membuat `title`, `startDate`, dan `endDate` wajib. Tanggal memakai format date-time.

**Catatan untuk desain kalender:** API ini menyediakan item agenda per timeline; schema tidak menyediakan struktur `months`, `rundown`, `tag`, `venue`, dan tipe event seperti contoh pada `settings_api_and_flow.md`. Jika UI kalender membutuhkan struktur tersebut, perlu pemetaan/transformasi di frontend atau penambahan kontrak endpoint dari backend.

### Stage dan pertandingan

| Kelompok | Endpoint | Fungsi dan field |
|---|---|---|
| Stage | `/stages` (GET, POST), `/stages/{id}` (GET, PUT, DELETE) | Babak/urutan kompetisi. Buat dengan `competitionId`, `name`, `order`; update dengan `name`, `order`. Daftar dapat difilter `competitionId`. |
| Match | `/matches` (GET, POST), `/matches/{id}` (GET, PUT, DELETE) | Pertandingan head-to-head. Data: `competitionId`, `stageId`, `leftTeamId`, `rightTeamId`, `startTime`, `endTime`, `location`, `status`, `result`, `winnerTeamId`, `leftScore`, `rightScore`. Buat wajib semua ID tim/kompetisi/stage, waktu, lokasi; update juga wajib `status`, `leftScore`, `rightScore`. Status: `scheduled`, `ongoing`, `finished`, `cancelled`. Filter daftar: `competitionId`, `status`. |
| Match event | `/match-events` (GET, POST), `/match-events/{id}` (GET, PUT, DELETE) | Catatan/peristiwa dalam pertandingan. Field: `matchId`, `minute`, `teamContext`, `detail`; buat wajib `matchId`, `minute`, `teamContext`. `teamContext`: `left` atau `right`. Daftar dapat difilter `matchId`. |

Detail match menyertakan relasi `competition`, `stage`, `leftTeam`, `rightTeam`, `winnerTeam`, dan `matchEvents`.

**Tampilan yang disarankan:** pengelolaan stage, jadwal/daftar pertandingan dengan filter, halaman detail pertandingan untuk skor/status/event. Form pertandingan perlu pilihan kompetisi, stage, dan tim yang sesuai.

### Tim dan anggota

| Kelompok | Endpoint | Fungsi dan field |
|---|---|---|
| Tim | `/teams` (GET, POST), `/teams/{id}` (GET, PUT, DELETE) | Daftar dan pengelolaan tim. Field: `competitionId`, `teamName`, `institutionName`, `leaderPhone`, `leaderEmail`, `logoUrl`; buat wajib `competitionId`, `teamName`, `leaderPhone`, `leaderEmail`. Filter: `competitionId`, `includeDeleted`. DELETE melakukan soft delete; GET menyembunyikan tim terhapus secara default. |
| Anggota tim | `/team-members` (GET, POST), `/team-members/{id}` (GET, PUT, DELETE) | Anggota sebuah tim. Field: `teamId`, `memberName`, `studentIdNumber`, `idCardProofUrl`, `role`; buat wajib `teamId`, `memberName`, `role`. Role: `leader`, `core`, `substitute`. Hanya satu leader diperbolehkan per tim. Filter daftar: `teamId`. |

**Tampilan yang disarankan:** daftar tim per lomba, detail tim, daftar/form anggota, tautan logo dan bukti kartu identitas. Data telepon, email, nomor mahasiswa, serta bukti identitas adalah data personal; batasi akses dan jangan tampilkan di halaman publik tanpa kebutuhan yang jelas.

### Kontestan dan penilaian (lomba judged)

| Kelompok | Endpoint | Fungsi dan field |
|---|---|---|
| Kontestan | `/contestants` (GET, POST), `/contestants/{id}` (GET, PUT, DELETE) | Peserta untuk kompetisi judged. Field: `competitionId`, `stageId`, `fullname`, `phone`, `email`, `studentIdNumber`, `idCardProofUrl`, `status`; buat wajib competition, stage, nama, telepon, email. Status: `qualified`, `eliminated`, `disqualified`. Filter: kompetisi, stage, status. |
| Event penilaian | `/contestant-events` (GET, POST), `/contestant-events/{id}` (GET, PUT, DELETE) | Catatan nilai juri. Field: `contestantId`, `value`, `type`, `detail`; buat wajib `contestantId`, `value`, `type`. Tipe: `plus` atau `minus`; stage dan judge user diambil server dari kontestan dan user yang login. Filter daftar: `contestantId`. |

Data kontestan mengandung `totalScore` dan `finalRank`; event penilaian mengandung `stageId` dan `judgeUserId` pada respons. Perubahan stage kontestan dapat mereset skor total dan ranking; perubahan/penghapusan event skor menghitung ulang total skor.

**Tampilan yang disarankan:** daftar kontestan per kompetisi/stage, detail profil, pencatatan skor, riwayat event skor, dan ranking. Endpoint ini didokumentasikan untuk kompetisi bertipe `judged`.

### Upload gambar

| Endpoint | Fungsi | Data |
|---|---|---|
| `POST /storage/presigned-url/{id}` | Meminta presigned URL untuk upload ke Cloudflare R2 | Body: `folder`, `contentType`, `fileSizeBytes`. Folder yang didukung: `competitions/covers`, `matches/left_teams`, `matches/right_teams`, `teams/logos`. Tipe konten yang tercantum: `image/webp`, `image/avif`. |
| `POST /storage/public-url` | Mengubah S3 key menjadi URL gambar publik | Body: `key`; respons berisi `publicUrl`. Endpoint ini publik menurut spesifikasi. |

Untuk upload, frontend biasanya meminta presigned URL, mengunggah file ke URL tersebut, lalu menyimpan `publicUrl` atau key yang sesuai di record lomba/tim. Ikuti format respons aktual dari server dan jangan kirim file melalui endpoint JSON biasa.

### Landing page dan audit

| Endpoint | Fungsi | Catatan |
|---|---|---|
| `GET /landing` | Mengambil `competitions`, `timelines`, dan `metadata` dalam satu request untuk landing page | Publik menurut spesifikasi; tidak ada operasi tulis untuk landing di API ini. |
| `GET /system-logs?page=&limit=&actorUserId=` | Daftar audit log | Bearer token; data daftar bernama `systemLogs` dan pagination. |
| `GET /system-logs/{id}` | Detail audit log | Field utama: `id`, `eventDetail`, `actorUserId`, `createdAt`. |

**Tampilan yang disarankan:** landing page dapat memakai endpoint agregat `/landing`; log sistem cocok untuk halaman audit read-only yang dibatasi ke admin berwenang.

## Rekomendasi menu CMS awal

Urutan implementasi yang praktis:

1. **Login & sesi** — sign-in, session check, logout.
2. **Dashboard** — ringkasan dari kompetisi/timeline; endpoint tidak menyediakan endpoint statistik khusus.
3. **Data Lomba** — form tambah kategori, kompetisi, stage, tim, anggota tim, dan pertandingan tersedia di `/cms/data`; pengelolaan edit/hapus dan upload cover belum termasuk.
4. **Timeline** — agenda festival.
5. **Bagan & Live Score** — halaman CMS terpisah; baca stage, tim, jadwal, skor, pemenang, dan status dari Cakfest API. Data yang belum tersedia di API ditampilkan sebagai empty state, bukan data contoh.
6. **Tim & anggota** — administrasi pendaftar tim.
7. **Kontestan & penilaian** — untuk kompetisi judged.
8. **User & role** — pengelolaan akun admin.
9. **Permission & audit log** — pengaturan akses lanjutan dan jejak perubahan.

## Batasan dan hal yang perlu dikonfirmasi

- API Cakfest memiliki operasi tulis untuk tim/kontestan, tetapi dokumentasinya tidak menyatakan apakah ini alur pendaftaran publik atau hanya administrasi. Endpoint tersebut memerlukan token berdasarkan skema global.
- Tidak ada endpoint untuk mengelola isi bebas landing page, empat pilar, FAQ, atau rundown kalender dalam struktur kaya; `GET /landing` hanya membaca gabungan data yang disebutkan di atas.
- Schema Auth API tidak mendeskripsikan format response, dan sebagian endpoint Cakfest hanya mendeskripsikan schema sukses/error tertentu. Gunakan dokumentasi ini sebagai peta fitur, lalu verifikasi payload aktual dengan backend sebelum finalisasi tipe frontend.
- Operasi delete menghapus atau menandai data sesuai entity. Tim secara eksplisit menggunakan soft delete; jangan mengasumsikan semua operasi delete bisa dipulihkan.
- Skema mendokumentasikan status HTTP seperti 400, 404, 409, 401, dan 403 pada beberapa operasi. Frontend sebaiknya menampilkan error validasi, konflik, dan hak akses secara terpisah, bukan menganggap setiap request sukses.
