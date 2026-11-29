# Accessibility

Proyek **ebook-ecommerce** (platform e-book dengan sistem rekomendasi berbasis **Simple Additive Weighting (SAW)**) bertujuan agar semua pembaca, pembeli, dan kontributor dapat menjelajahi katalog, membandingkan rekomendasi e-book, serta berkontribusi pada kode proyek dengan nyaman dan tanpa hambatan.

Dokumen ini menjelaskan hal yang kami utamakan pada pengalaman penggunaan, kebiasaan yang diharapkan dari kontributor, cara melaporkan kendala akses, serta pengelolaan pemeliharaan aksesibilitas di repositori ini.

## Priorities

Kami mengutamakan pengalaman penggunaan yang jelas, terbaca, dan dapat dioperasikan oleh berbagai pengguna:

- **Keterbacaan katalog & hasil rekomendasi SAW:** Judul buku, ringkasan, harga, serta skor atau peringkat rekomendasi SAW ditampilkan dengan struktur teks yang jelas dan kontras warna yang memadai (termasuk pada mode terang maupun gelap).
- **Navigasi dan kontrol utama:** Pengguna dapat menelusuri daftar e-book, mengatur bobot/kriteria SAW, melihat detail buku, dan melakukan alur pembelian/bantuan dengan alur interaksi yang konsisten.
- **Dukungan perangkat dan pembaca layar:** Kami berupaya menjaga label elemen interaktif, urutan fokus, dan teks alternatif agar ramah bagi pengguna *keyboard* maupun pembaca layar.

*Catatan target:* Keterpaduan penuh dengan panduan aksesibilitas (seperti WCAG) merupakan arah pengembangan bertahap dan belum diklaim sebagai sertifikasi atau evaluasi resmi yang telah terselesaikan.

## Contributor expectations

Setiap perubahan pada antarmuka web, aplikasi *mobile*, atau dokumentasi yang memengaruhi pengalaman pengguna diharapkan mengikuti langkah berikut:

- **Label & teks alternatif jelas:** Sertakan teks alternatif (*alt text*) yang bermakna pada sampul e-book, ikon penting, atau ilustrasi, serta label yang jelas pada tombol, input filter, dan kontrol kriteria SAW.
- **Kontras & tata letak responsif:** Pastikan teks tetap mudah dibaca pada ukuran layar berbeda dan tidak bergantung pada warna saja untuk menyampaikan status atau peringkat rekomendasi.
- **Pemeriksaan saat perubahan UI:** Sertakan catatan singkat atau bukti tampilan (*screenshot* / ringkasan pengecekan) pada *pull request* untuk perubahan tampilan atau alur interaksi pengguna.

## Reporting accessibility issues

Jika kamu menemukan bagian situs, aplikasi, atau dokumentasi yang sulit diakses, silakan laporkan melalui [Issues](https://github.com/Faiq-DataSci/ebook-ecommerce/issues) di repositori ini atau hubungi pengelola proyek secara langsung.

Saat melapor, sertakan informasi yang membantu sebisa mungkin:

- Tugas atau fitur yang sedang dilakukan (misalnya mencari e-book, menyesuaikan bobot SAW, atau membaca detail buku).
- Alamat halaman (URL) atau layar/fitur tempat kendala terjadi.
- Perilaku yang muncul dan hasil yang diharapkan.
- Perangkat, sistem operasi, browser, serta alat bantu (*screen reader*, *zoom*, atau navigasi *keyboard*) yang digunakan.

*Screenshot* atau rekaman layar bersifat opsional, dan pelapor tidak perlu mencantumkan informasi kondisi medis atau disabilitas pribadi.

### Severity

Pengelola proyek akan meninjau dan menetapkan tingkat prioritas laporan saat *triage*:

- **Tinggi:** Menghalangi pengguna menyelesaikan tugas utama (seperti membuka katalog, mengatur rekomendasi SAW, atau mengakses halaman utama/checkout) tanpa alternatif yang layak.
- **Sedang:** Menyulitkan atau memperlambat penggunaan fitur tertentu (seperti label kurang jelas atau urutan fokus kurang rapi), namun masih ada cara lain untuk melanjutkan.
- **Rendah:** Perbaikan tampilan kecil atau peningkatan kenyamanan yang tidak menghalangi fungsi utama.

### How we respond

- **Konfirmasi laporan:** Kami menargetkan respon awal atau konfirmasi penerimaan laporan melalui [Issues](https://github.com/Faiq-DataSci/ebook-ecommerce/issues) dalam beberapa hari kerja.
- **Pembaruan status:** Kami akan memberi kabar mengenai rencana perbaikan, *workaround* sementara (jika ada), atau status penanganan saat *issue* diperbarui.
- **Verifikasi:** Setelah perbaikan diterapkan, pelapor dipersilakan mengecek kembali dan memberi tahu apakah kendala sudah teratasi.

## Ownership and maintenance

Pemeliharaan dokumen `ACCESSIBILITY.md` serta peninjauan laporan kendala aksesibilitas dikelola oleh pengelola utama repositori (`Faiq-DataSci`) bersama tim pengembang proyek.

- **Kadaluwarsa / peninjauan berkala:** Dokumen dan daftar prioritas ditinjau secara berkala setiap kali ada penambahan fitur utama pada sistem e-book atau modul SAW.
- **Pengalihan tanggung jawab:** Jika terjadi perubahan peran atau pengelola utama proyek, tanggung jawab peninjauan *issue* aksesibilitas dan pembaruan dokumen ini diteruskan kepada pengelola pengganti yang ditunjuk di repositori.

## Supported environments

Target lingkungan pengembangan dan pengujian utama proyek meliputi:

- **Web:** Browser desktop dan *mobile* modern (seperti Google Chrome, Edge, dan Firefox) pada tampilan *light* dan *dark mode*.
- **Mobile:** Aplikasi *mobile* proyek pada perangkat Android (dan lingkungan pengujian yang digunakan tim).
- **Metode input:** Mouse/layar sentuh dan navigasi *keyboard* dasar.

*(Lingkungan dan kombinasi browser/perangkat/assistive technology akan diperbarui seiring proses pengujian fitur berjalan.)*
