# Nexa AI V2 — Backend starter

Paket ini berisi website Nexa AI V1 + backend Node.js yang menjadi penghubung ke Gemini API.

## Yang tersedia
- `/api/chat`: chat AI teks dan analisis gambar yang diunggah.
- `/api/image`: permintaan pembuatan gambar.
- `/api/health`: memeriksa status server.
- API key hanya dibaca dari environment variable server, bukan dari HTML.

## Yang diperlukan
- Node.js 20 atau lebih baru pada komputer/server hosting.
- Gemini API key dari Google AI Studio.
- Akses model yang dipakai pada project Gemini kamu. Ketersediaan model/kuota dapat berbeda menurut akun dan wilayah.

## Menjalankan di server
1. Ekstrak ZIP ini.
2. Buat environment variable `GEMINI_API_KEY` di panel hosting. Isi dengan API key milikmu. Jangan kirim key ke chat, jangan taruh di `public/index.html`, dan jangan unggah `.env` ke repositori publik.
3. (Opsional) Atur `GEMINI_CHAT_MODEL` dan `GEMINI_IMAGE_MODEL`.
4. Jalankan `npm install`.
5. Jalankan `npm start`.
6. Buka alamat HTTPS dari hosting. Website otomatis memakai `/api/chat` dan `/api/image` pada domain yang sama.
7. Periksa `https://DOMAIN-KAMU/api/health`. Hasil `configured: true` berarti server melihat API key (belum menjamin model punya kuota/akses).

## Jika menguji secara lokal
Buat file `.env` dari `.env.example`, isi API key di file `.env` pada server lokal, lalu:
```
npm install
npm start
```
Buka `http://localhost:3000`.

## Penting
- File HTML yang dibuka langsung sebagai `file://` tidak menjalankan backend. Website dan API harus di-host bersama, atau endpoint harus diarahkan ke server HTTPS yang benar.
- Jangan membagikan API key. Jika pernah terlanjur terunggah, cabut/revoke key tersebut dan buat yang baru.
- Panggilan AI dapat memakai kuota atau menimbulkan biaya sesuai ketentuan akun Google. Atur batas penggunaan dan pantau pemakaian.
- Ini starter backend, bukan layanan hosting. Backend tetap harus dipasang pada server yang mendukung Node.js.
- Batasi penggunaan dan lindungi endpoint lebih lanjut sebelum membuka website ke publik (misalnya autentikasi, batas harian per pengguna, logging aman, dan proteksi penyalahgunaan).

## Dokumentasi
- Model Gemini: https://ai.google.dev/gemini-api/docs/models
- Pembuatan gambar: https://ai.google.dev/gemini-api/docs/image-generation
