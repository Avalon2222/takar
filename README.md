# Takar

**Buy exactly enough. Waste nothing.**

Prediksi stok dan belanja harian untuk kafe dan warung. Takar membaca data kasir, memprediksi berapa porsi tiap menu yang terjual besok, lalu mengubahnya jadi daftar belanja per supplier yang sudah dikurangi stok yang masih segar. Bahan yang hampir basi ditandai lebih dulu, lengkap dengan ide menu untuk menghabiskannya.

**Live demo: [takar.adfastones.com](https://takar.adfastones.com)**

![Takar: rencana belanja besok untuk Dapur Sanggar](docs/screenshots/01-belanja-besok.png)

> **Concept project.** Takar dibuat oleh [ADFA STONES](https://adfastones.com) sebagai contoh layanan data dan otomasi. Dapur Sanggar, kafe dan dapur di Yogyakarta yang tampil di sini, bukan usaha sungguhan, dan seluruh angkanya fiktif.

## 🇬🇧 In English

Takar is a stock forecasting and daily ordering tool for cafés and small restaurants. Every night it forecasts how many of each dish will sell tomorrow, turns that into a shopping list per supplier (minus the stock that is still fresh), and sends it out on WhatsApp. Ingredients close to expiry are flagged with a dish idea to use them up.

It is a concept project by [ADFA STONES](https://adfastones.com). The business, Dapur Sanggar, is fictional and so is every number. A year of sales is generated in the browser from the calendar, so the demo always plans for the real "tomorrow". Switch languages with the `ENG | ID` toggle, or open [the English view](https://takar.adfastones.com/?lang=en) directly.

## Masalah yang dijawab

Pemilik kafe biasanya belanja "seperti biasanya": kira-kira dari minggu lalu, ditambah cadangan biar aman. Hasilnya ayam dan sayur sering basi di hari sepi, tapi menu malah habis di hari hujan atau libur panjang.

| Pertanyaan pemilik usaha | Jawaban di Takar |
| --- | --- |
| Besok harus belanja apa, berapa banyak? | Daftar belanja per supplier, sudah dibulatkan sesuai kemasan |
| Kenapa angkanya segitu? | Tangga penjelasan per menu: hari, gajian, libur, cuaca, tren |
| Bahan apa yang mau basi? | Umur simpan tiap kiriman, urut yang paling cepat basi (FEFO) |
| Kalau besok hujan atau rame? | Skenario cuaca dan keramaian, semua angka ikut berubah |
| Sebenarnya hemat berapa? | Simulasi 28 hari: belanja dengan Takar vs cara lama |

## Fitur

- **Rencana belanja besok** per supplier, dengan tombol kirim ke WhatsApp dan salin pesan. Supplier bahan kering yang hanya kirim Senin & Kamis dihitung sampai kiriman berikutnya.
- **Prediksi per menu** dengan rentang wajar 80%, bukan cuma satu angka, plus penjelasan faktor demi faktor.
- **Skenario "bagaimana kalau"**: ikuti prakiraan cuaca, paksa hujan atau cerah, dan atur keramaian dari sepi sampai rombongan.
- **Stok & umur simpan** dengan mode **hitung stok** (stok opname dari HP). Kalau sisa bahan menumpuk, Takar langsung mencari yang terancam basi dan menyarankan menu untuk menghabiskannya.
- **Hemat berapa?**: perbandingan bahan terbuang, total belanja, menu habis, dan akurasi prediksi.
- **Jadwal otomatis**: cek kiriman pagi, pantau penjualan siang, hitung ulang malam, kirim pesanan jam 21.00.
- **Dua bahasa** (ENG | ID), **tema terang dan gelap**, dan nyaman dipakai di HP.

| Prediksi menu | Stok & basi | Tampilan HP |
| --- | --- | --- |
| ![Prediksi per menu](docs/screenshots/02-prediksi-menu.png) | ![Stok dan umur simpan](docs/screenshots/03-stok-basi.png) | ![Tampilan HP](docs/screenshots/05-mobile.png) |

![Simulasi penghematan](docs/screenshots/04-hemat.png)

## Cara kerjanya

1. **Data penjualan.** Setahun penjualan per menu dibangkitkan dari tanggal dengan generator acak berbenih (seeded). Polanya meniru kafe di kota wisata: akhir pekan dan gajian lebih ramai, libur sekolah dan Natal–Tahun Baru melonjak, hujan sore menaikkan soto dan kopi panas tapi menurunkan es kopi dan jus.
2. **Model prediksi.** Tiap menu punya regresi log-linear dengan ridge: `log(porsi + 1) = hari + gajian + tanggal merah + libur sekolah + hujan + tren`. Hujan masuk sebagai peluang dari prakiraan cuaca, jadi prediksinya campuran dua kemungkinan (hujan atau cerah). Model dilatih ulang tiap minggu dan cukup cepat untuk jalan langsung di HP.
3. **Dari porsi ke bahan.** Resep mengubah porsi jadi kilo, ikat, dan butir. Target stok per bahan memakai rumus newsvendor: bahan yang cepat basi ditakar ketat, bahan awet boleh lebih longgar.
4. **Stok dan basi.** Simulasi dapur hari demi hari: barang datang pagi, dipakai mulai dari yang paling cepat basi, sisa yang lewat umur simpan dibuang malamnya.
5. **Pembanding.** Cara lama = rata-rata pemakaian dua minggu terakhir + cadangan 30%, tanpa memperhitungkan hari, cuaca, atau libur. Penjualannya sama persis, jadi selisihnya murni dari cara belanja.

Pada proyek nyata, data penjualan ditarik dari kasir (Moka, Majoo, Pawoon, atau spreadsheet) dan pesanan dikirim lewat WhatsApp API. Perhitungan dan tampilannya tetap sama.

## Menjalankan di komputer sendiri

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # tes model, simulasi stok, dan teks dua bahasa
npm run build
```

Parameter URL yang berguna: `?lang=en|id`, `?theme=dark|light`, `?intro=0` (lewati animasi pembuka), dan tab lewat hash: `#order`, `#forecast`, `#stock`, `#savings`, `#how`.

## Struktur

```
src/
  data/       katalog menu & bahan, kalender libur, cuaca, generator penjualan
  lib/        model prediksi, simulasi stok, rencana belanja, format, teks ENG|ID
  components/ grafik SVG, tab-tab halaman, komponen kecil
tests/        tes Vitest
```

## Lisensi

Hak cipta dilindungi, bukan open source. Lihat [LICENSE](LICENSE).
