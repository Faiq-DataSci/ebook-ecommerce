import 'package:flutter/material.dart';
import '../../../../core/widgets/storefront_book_cover.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';
import '../../domain/entities/ebook_access_entity.dart';

/// Kartu e-book di rak perpustakaan digital (Neubrutalism).
class LibraryBookCard extends StatelessWidget {
  final EbookAccessEntity access;
  final VoidCallback onRead;
  final int index;

  const LibraryBookCard({
    super.key,
    required this.access,
    required this.onRead,
    this.index = 0,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      key: Key('library_book_card_${access.ebookId}'),
      padding: const EdgeInsets.all(14.0),
      decoration: BoxDecoration(
        color: AppColors.nbWhite,
        border: Border.all(
          color: AppColors.nbBlack,
          width: AppTheme.borderDefault,
        ),
        boxShadow: const [
          BoxShadow(
            color: AppColors.nbBlack,
            offset: Offset(4.0, 4.0),
            blurRadius: 0.0,
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Cover Sampul Buku Fisik 2:3 selaras Katalog & pengunjung-web
              _buildCoverThumbnail(),

              const SizedBox(width: 14.0),

              // Detail E-book & Status Akses
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Badge Status Akses Tipografis
                    _buildStatusBadge(),

                    const SizedBox(height: 8.0),

                    // Judul E-book (Space Grotesk 700)
                    Text(
                      access.title,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontFamily: AppTheme.fontHeadline,
                        fontSize: 14.0,
                        fontWeight: FontWeight.w700,
                        color: AppColors.nbBlack,
                        height: 1.25,
                      ),
                    ),

                    const SizedBox(height: 4.0),

                    // Penulis E-book (Inter 400)
                    Text(
                      access.author,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontFamily: AppTheme.fontBody,
                        fontSize: 11.5,
                        color: AppColors.nbTextMuted,
                      ),
                    ),

                    const SizedBox(height: 8.0),

                    // Meta: Format & Total Halaman (Space Mono 700)
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 6.0,
                        vertical: 2.0,
                      ),
                      decoration: BoxDecoration(
                        color: AppColors.nbPaper,
                        border: Border.all(
                          color: AppColors.nbBlack,
                          width: 1.0,
                        ),
                      ),
                      child: Text(
                        access.totalPages > 0
                            ? '${access.format} // ${access.totalPages} HALAMAN'
                            : '${access.format} // E-BOOK DIGITAL',
                        style: const TextStyle(
                          fontFamily: AppTheme.fontMono,
                          fontSize: 9.5,
                          fontWeight: FontWeight.w700,
                          color: AppColors.nbBlack,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),

          // Baris Progres Membaca (Hanya tampil jika Akses Aktif)
          if (access.isActive) ...[
            const SizedBox(height: 14.0),
            _buildReadingProgress(),
          ],

          // Pesan Penolakan jika Akses Dicabut (design.md §8.9)
          if (!access.isActive) ...[
            const SizedBox(height: 12.0),
            Container(
              padding: const EdgeInsets.symmetric(
                horizontal: 10.0,
                vertical: 8.0,
              ),
              decoration: BoxDecoration(
                color: AppColors.nbPink.withValues(alpha: 0.15),
                border: Border.all(color: AppColors.nbPink, width: 1.5),
              ),
              child: const Text(
                'Akses e-book ini dicabut oleh Administrator.',
                style: TextStyle(
                  fontFamily: AppTheme.fontBody,
                  fontSize: 11.0,
                  color: AppColors.nbBlack,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ],

          const SizedBox(height: 12.0),

          // Tombol Aksi BACA / AKSES DICABUT (Tinggi 44dp, tipografi tegas tanpa ikon)
          _buildActionButton(),
        ],
      ),
    );
  }

  /// Cover Thumbnail E-Book Rasio 2:3 menggunakan StorefrontBookCover
  /// agar gambar coverUrl dari backend/Supabase tampil penuh.
  Widget _buildCoverThumbnail() {
    return SizedBox(
      width: 78.0,
      height: 117.0, // Rasio 2:3
      child: StorefrontBookCover(
        bookId: access.ebookId,
        title: access.title,
        author: access.author,
        coverUrl: access.coverUrl,
        compact: true,
        showPdfTag: true,
        shadowOffset: 2.5,
      ),
    );
  }

  /// Badge Status Akses ("AKSES AKTIF" / "AKSES DICABUT") dengan Dot Indikator Kontras
  Widget _buildStatusBadge() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8.0, vertical: 3.0),
      decoration: BoxDecoration(
        color: access.isActive ? AppColors.nbGreen : AppColors.nbPink,
        border: Border.all(color: AppColors.nbBlack, width: 1.5),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 6.0,
            height: 6.0,
            decoration: const BoxDecoration(
              color: AppColors.nbBlack,
              shape: BoxShape.circle,
            ),
          ),
          const SizedBox(width: 5.0),
          Text(
            access.isActive ? 'AKSES AKTIF' : 'AKSES DICABUT',
            style: const TextStyle(
              fontFamily: AppTheme.fontMono,
              fontSize: 9.5,
              fontWeight: FontWeight.w800,
              color: AppColors.nbBlack,
              letterSpacing: 0.4,
            ),
          ),
        ],
      ),
    );
  }

  /// Bar Progres Membaca (Space Mono angka halaman & persentase aktif)
  Widget _buildReadingProgress() {
    final rawPercent = (access.progressPercent * 100).round().clamp(0, 100);
    final int percentInt = access.isCompleted
        ? 100
        : (access.currentPage > 0 && access.totalPages > 0 && rawPercent == 0)
        ? 1
        : rawPercent;
    final double barFactor = access.isCompleted
        ? 1.0
        : (access.currentPage > 0 && access.totalPages > 0)
        ? access.progressPercent.clamp(0.01, 1.0)
        : 0.0;

    final String progressText = access.currentPage <= 0
        ? 'Belum Dimulai'
        : access.totalPages <= 0
        ? 'Sedang Dibaca • Halaman ${access.currentPage}'
        : access.isCompleted
        ? '${access.totalPages} dari ${access.totalPages} Hal (Selesai)'
        : 'Halaman ${access.currentPage} dari ${access.totalPages}';

    final String percentText = access.isCompleted
        ? '100% SELESAI'
        : '$percentInt% DIBACA';

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Expanded(
              child: Text(
                progressText,
                style: const TextStyle(
                  fontFamily: AppTheme.fontMono,
                  fontSize: 10.5,
                  fontWeight: FontWeight.w700,
                  color: AppColors.nbBlack,
                ),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ),
            const SizedBox(width: 8.0),
            Container(
              key: Key('library_progress_percent_${access.ebookId}'),
              padding: const EdgeInsets.symmetric(horizontal: 6.0, vertical: 2.0),
              decoration: BoxDecoration(
                color: access.isCompleted
                    ? AppColors.nbGreen
                    : percentInt > 0
                    ? AppColors.nbYellow
                    : AppColors.nbPaper,
                border: Border.all(color: AppColors.nbBlack, width: 1.2),
              ),
              child: Text(
                percentText,
                style: const TextStyle(
                  fontFamily: AppTheme.fontMono,
                  fontSize: 10.0,
                  fontWeight: FontWeight.w800,
                  color: AppColors.nbBlack,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 6.0),
        Container(
          height: 10.0,
          decoration: BoxDecoration(
            color: AppColors.nbMuted,
            border: Border.all(color: AppColors.nbBlack, width: 1.5),
          ),
          child: barFactor > 0
              ? FractionallySizedBox(
                  alignment: Alignment.centerLeft,
                  widthFactor: barFactor,
                  child: Container(
                    decoration: BoxDecoration(
                      color: access.isCompleted
                          ? AppColors.nbGreen
                          : AppColors.nbYellow,
                      border: barFactor < 1.0
                          ? const Border(
                              right: BorderSide(
                                color: AppColors.nbBlack,
                                width: 1.5,
                              ),
                            )
                          : null,
                    ),
                  ),
                )
              : const SizedBox.shrink(),
        ),
      ],
    );
  }

  /// Tombol Aksi BACA / AKSES DICABUT (Tinggi 44dp, tipografi tegas tanpa ikon dekoratif)
  Widget _buildActionButton() {
    return Semantics(
      button: true,
      label: access.isActive
          ? 'Baca ${access.title}'
          : 'Akses ${access.title} dicabut',
      child: InkWell(
        key: Key('library_read_button_${access.ebookId}'),
        onTap: access.isActive ? onRead : null,
        child: Container(
          height: 44.0,
          padding: const EdgeInsets.symmetric(horizontal: 14.0),
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: access.isActive ? AppColors.nbYellow : AppColors.nbMuted,
            border: Border.all(
              color: AppColors.nbBlack,
              width: AppTheme.borderDefault,
            ),
            boxShadow: access.isActive
                ? const [
                    BoxShadow(
                      color: AppColors.nbBlack,
                      offset: Offset(2.5, 2.5),
                      blurRadius: 0.0,
                    ),
                  ]
                : const [],
          ),
          child: Text(
            access.isActive ? 'BACA' : 'AKSES DICABUT',
            style: TextStyle(
              fontFamily: AppTheme.fontHeadline,
              fontSize: 13.0,
              fontWeight: FontWeight.w800,
              color: access.isActive
                  ? AppColors.nbBlack
                  : AppColors.nbDisabledText,
              letterSpacing: 0.6,
            ),
          ),
        ),
      ),
    );
  }
}
