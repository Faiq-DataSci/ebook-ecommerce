import 'package:flutter/material.dart';
import '../../../../core/widgets/storefront_book_cover.dart';
import '../../../../core/widgets/storefront_category_badge.dart';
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
  final bool isOwned;
  final VoidCallback onDetailTap;
  final VoidCallback onAddToCartTap;
  final VoidCallback? onReadTap;
  final VoidCallback onSeeAllTap;

  const FeaturedBooksSection({
    super.key,
    required this.book,
    required this.palette,
    this.isOwned = false,
    required this.onDetailTap,
    required this.onAddToCartTap,
    this.onReadTap,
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
              Wrap(
                spacing: 8,
                runSpacing: 6,
                crossAxisAlignment: WrapCrossAlignment.center,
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
                  StorefrontCategoryBadge(
                    categoryId: book.categoryId,
                    categoryName: book.category,
                    compact: true,
                  ),
                  if (isOwned)
                    Container(
                      key: const Key('featured_book_owned_badge'),
                      padding: const EdgeInsets.symmetric(
                        horizontal: 7,
                        vertical: 3,
                      ),
                      decoration: AppTheme.brutalBox(
                        color: AppColors.nbGreen,
                        borderColor: AppColors.nbBlack,
                        borderWidth: 1.5,
                        shadowOffset: 2,
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: <Widget>[
                          const Icon(
                            Icons.check_circle,
                            size: 11.5,
                            color: AppColors.nbBlack,
                          ),
                          const SizedBox(width: 4),
                          Text(
                            'SUDAH DIBELI',
                            style: AppTheme.dataMono(
                              AppColors.nbBlack,
                              fontSize: 9.5,
                            ),
                          ),
                        ],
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
                    child: SizedBox(
                      width: 96,
                      height: 144,
                      child: StorefrontBookCover(
                        bookId: book.id,
                        title: book.title,
                        author: book.author,
                        coverUrl: book.coverAsset,
                        compact: true,
                        shadowOffset: 3,
                      ),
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
                          height: 44,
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
                  if (isOwned)
                    Semantics(
                      button: true,
                      label: 'Baca ${book.title}',
                      child: InkWell(
                        key: const Key('featured_book_read_button'),
                        onTap: onReadTap ?? onDetailTap,
                        child: Container(
                          height: 44,
                          padding: const EdgeInsets.symmetric(horizontal: 14),
                          alignment: Alignment.center,
                          decoration: AppTheme.brutalBox(
                            color: AppColors.nbGreen,
                            borderColor: AppColors.nbBlack,
                            borderWidth: AppTheme.borderDefault,
                            shadowOffset: 2,
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: <Widget>[
                              const Icon(
                                Icons.auto_stories_outlined,
                                size: 16,
                                color: AppColors.nbBlack,
                              ),
                              const SizedBox(width: 5),
                              Text(
                                'BACA',
                                style: AppTheme.labelSm(
                                  AppColors.nbBlack,
                                  fontSize: 12,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    )
                  else
                    Semantics(
                      button: true,
                      label: 'Tambah ${book.title} ke Keranjang',
                      child: InkWell(
                        key: const Key('featured_book_add_cart_button'),
                        onTap: onAddToCartTap,
                        child: Container(
                          height: 44,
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
}
