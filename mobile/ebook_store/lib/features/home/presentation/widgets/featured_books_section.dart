import 'package:flutter/material.dart';
import '../../../../core/constants/app_assets.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';
import '../../domain/models/ebook.dart';
import 'section_header.dart';

/// Section `Rekomendasi E-Book Terbaik` pada Beranda (Zona B).
/// Menampilkan e-book pilihan terbaik dari backend tanpa label SAW,
/// tingkat kecocokan, maupun skor.
class FeaturedBooksSection extends StatelessWidget {
  final Ebook book;
  final NbPalette palette;
  final VoidCallback onDetailTap;
  final VoidCallback onAddToCartTap;
  final VoidCallback onSeeAllTap;

  const FeaturedBooksSection({
    super.key,
    required this.book,
    required this.palette,
    required this.onDetailTap,
    required this.onAddToCartTap,
    required this.onSeeAllTap,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        SectionHeader(
          title: 'Rekomendasi E-Book Terbaik',
          palette: palette,
          actionLabel: 'Lihat Semua',
          onActionTap: onSeeAllTap,
        ),
        const SizedBox(height: 12),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(14),
          decoration: AppTheme.brutalBox(
            color: AppColors.nbWhite,
            borderColor: AppColors.nbBlack,
            borderWidth: AppTheme.borderDefault,
            shadowOffset: 4,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              // Top badge row
              Row(
                children: <Widget>[
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 3,
                    ),
                    decoration: AppTheme.brutalBox(
                      color: AppColors.nbYellow,
                      borderColor: AppColors.nbBlack,
                      borderWidth: AppTheme.borderThin,
                      shadowOffset: 2,
                    ),
                    child: Text(
                      'PILIHAN TERBAIK',
                      style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 10),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Flexible(
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 6,
                        vertical: 3,
                      ),
                      decoration: BoxDecoration(
                        color: AppColors.nbBlue,
                        border: Border.all(
                          color: AppColors.nbBlack,
                          width: AppTheme.borderThin,
                        ),
                      ),
                      child: Text(
                        book.badgeLabel,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: AppTheme.labelSm(
                          AppColors.nbBlack,
                          fontSize: 10,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              // Cover + Primary Metadata Row
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  InkWell(
                    onTap: onDetailTap,
                    child: Container(
                      width: 96,
                      height: 144,
                      decoration: AppTheme.brutalBox(
                        color: AppColors.surfaceContainer,
                        borderColor: AppColors.nbBlack,
                        borderWidth: AppTheme.borderDefault,
                        shadowOffset: 3,
                      ),
                      child: _buildCover(),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(minHeight: 144),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: <Widget>[
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: <Widget>[
                              Text(
                                book.title,
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: AppTheme.headlineSmMobile(
                                  AppColors.nbBlack,
                                ),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                book.author,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: AppTheme.bodySm(
                                  AppColors.nbTextMuted,
                                  fontSize: 13,
                                ),
                              ),
                              if (book.rating > 0) ...<Widget>[
                                const SizedBox(height: 8),
                                Row(
                                  children: <Widget>[
                                    const Icon(
                                      Icons.star,
                                      size: 16,
                                      color: AppColors.nbBlack,
                                    ),
                                    const SizedBox(width: 4),
                                    Text(
                                      book.rating.toStringAsFixed(1),
                                      style: AppTheme.dataMono(
                                        AppColors.nbBlack,
                                        fontSize: 12,
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ],
                          ),
                          const SizedBox(height: 10),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 4,
                            ),
                            decoration: AppTheme.brutalBox(
                              color: AppColors.nbPaper,
                              borderColor: AppColors.nbBlack,
                              borderWidth: AppTheme.borderThin,
                              shadowOffset: 2,
                            ),
                            child: Text(
                              book.formattedPrice,
                              style: AppTheme.dataMono(
                                AppColors.nbBlack,
                                fontSize: 14,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              // Action Buttons
              Row(
                children: <Widget>[
                  Expanded(
                    child: Semantics(
                      button: true,
                      label: 'Lihat Detail Buku ${book.title}',
                      child: InkWell(
                        key: const Key('featured_book_detail_button'),
                        onTap: onDetailTap,
                        child: Container(
                          height: 40,
                          alignment: Alignment.center,
                          decoration: AppTheme.brutalBox(
                            color: AppColors.nbWhite,
                            borderColor: AppColors.nbBlack,
                            borderWidth: AppTheme.borderDefault,
                            shadowOffset: 2,
                          ),
                          child: Text(
                            'LIHAT DETAIL BUKU',
                            style: AppTheme.labelSm(
                              AppColors.nbBlack,
                              fontSize: 12,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Semantics(
                    button: true,
                    label: 'Tambah ${book.title} ke Keranjang',
                    child: InkWell(
                      key: const Key('featured_book_add_cart_button'),
                      onTap: onAddToCartTap,
                      child: Container(
                        height: 40,
                        padding: const EdgeInsets.symmetric(horizontal: 14),
                        alignment: Alignment.center,
                        decoration: AppTheme.brutalBox(
                          color: AppColors.nbYellow,
                          borderColor: AppColors.nbBlack,
                          borderWidth: AppTheme.borderDefault,
                          shadowOffset: 2,
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: <Widget>[
                            const Icon(
                              Icons.add_shopping_cart,
                              size: 16,
                              color: AppColors.nbBlack,
                            ),
                            const SizedBox(width: 4),
                            Text(
                              '+ BELI',
                              style: AppTheme.labelSm(
                                AppColors.nbBlack,
                                fontSize: 12,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildCover() {
    if (book.coverAsset.startsWith('http://') ||
        book.coverAsset.startsWith('https://')) {
      return Image.network(
        book.coverAsset,
        fit: BoxFit.cover,
        errorBuilder: (_, _, _) =>
            StitchBookCover(assetKey: book.coverAssetKey, title: book.title),
      );
    }
    return StitchBookCover(assetKey: book.coverAssetKey, title: book.title);
  }
}
