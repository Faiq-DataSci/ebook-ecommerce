import 'package:flutter/material.dart';
import '../../theme/app_colors.dart';
import '../../theme/app_theme.dart';
import '../utils/rupiah_formatter.dart';
import 'storefront_book_cover.dart';
import 'storefront_category_badge.dart';

enum StorefrontEbookCardMode { grid, list }

/// Kartu E-Book terpadu Neubrutalism untuk Beranda dan Katalog mobile yang
/// menyamai tampilan `BookCard.tsx` (mode Grid) dan `BookCardHorizontal.tsx`
/// (mode List) pada `web/pengunjung-web`.
class StorefrontEbookCard extends StatelessWidget {
  final String id;
  final String title;
  final String author;
  final int price;
  final String? categoryId;
  final String? categoryName;
  final String? coverUrl;
  final double ratingAvg;
  final int salesCount;
  final int? publishedYear;
  final int? rank;
  final bool isInCart;
  final bool isOwned;
  final StorefrontEbookCardMode mode;
  final VoidCallback onCardTap;
  final VoidCallback? onAddToCartTap;
  final VoidCallback? onBuyTap;
  final VoidCallback? onReadTap;
  final Key? detailKey;
  final Key? addToCartKey;
  final Key? buyKey;
  final Key? ownedBadgeKey;
  final Key? readKey;

  const StorefrontEbookCard({
    super.key,
    required this.id,
    required this.title,
    required this.author,
    required this.price,
    this.categoryId,
    this.categoryName,
    this.coverUrl,
    this.ratingAvg = 0,
    this.salesCount = 0,
    this.publishedYear,
    this.rank,
    this.isInCart = false,
    this.isOwned = false,
    this.mode = StorefrontEbookCardMode.grid,
    required this.onCardTap,
    this.onAddToCartTap,
    this.onBuyTap,
    this.onReadTap,
    this.detailKey,
    this.addToCartKey,
    this.buyKey,
    this.ownedBadgeKey,
    this.readKey,
  });

  bool get _hasRating => ratingAvg > 0;

  @override
  Widget build(BuildContext context) {
    if (mode == StorefrontEbookCardMode.list) {
      return _buildListCard();
    }
    return _buildGridCard();
  }

  Color _resolveRankColor(int value) {
    switch (value) {
      case 1:
        return AppColors.nbYellow;
      case 2:
        return AppColors.nbBlue;
      case 3:
        return AppColors.nbOrange;
      default:
        return AppColors.nbPaper;
    }
  }

  Widget _buildRatingPill({bool showSalesCount = false}) {
    if (!_hasRating) {
      return Container(
        padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1.5),
        decoration: BoxDecoration(
          color: AppColors.nbPaper,
          border: Border.all(color: AppColors.nbBlack, width: 1.2),
        ),
        child: Text(
          'Belum ada rating',
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: AppTheme.bodySm(AppColors.nbDisabledText, fontSize: 9.5),
        ),
      );
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1.5),
      decoration: BoxDecoration(
        color: AppColors.nbWhite,
        border: Border.all(color: AppColors.nbBlack, width: 1.5),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          const Icon(Icons.star, size: 11.5, color: AppColors.nbOrange),
          const SizedBox(width: 2.5),
          Text(
            formatRating(ratingAvg),
            style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 10.5),
          ),
          if (showSalesCount && salesCount > 0) ...<Widget>[
            const SizedBox(width: 3),
            Text(
              '($salesCount)',
              style: AppTheme.dataMono(AppColors.nbTextMuted, fontSize: 9.5),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildOwnedBadge({bool compact = false}) {
    return Container(
      key: ownedBadgeKey,
      padding: EdgeInsets.symmetric(
        horizontal: compact ? 5 : 6,
        vertical: compact ? 2 : 2.5,
      ),
      decoration: AppTheme.brutalBox(
        color: AppColors.nbGreen,
        borderColor: AppColors.nbBlack,
        borderWidth: 1.5,
        shadowOffset: compact ? 1.5 : 2,
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          Icon(
            Icons.check_circle,
            size: compact ? 10.5 : 11.5,
            color: AppColors.nbBlack,
          ),
          const SizedBox(width: 3),
          Text(
            'SUDAH DIBELI',
            style: AppTheme.dataMono(
              AppColors.nbBlack,
              fontSize: compact ? 9 : 9.5,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPriceStamp({double fontSize = 12.5}) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2.5),
      decoration: AppTheme.brutalBox(
        color: AppColors.nbYellow,
        borderColor: AppColors.nbBlack,
        borderWidth: AppTheme.borderDefault,
        shadowOffset: 2,
      ),
      child: FittedBox(
        fit: BoxFit.scaleDown,
        alignment: Alignment.centerLeft,
        child: Text(
          formatRupiah(price),
          style: AppTheme.dataMono(AppColors.nbBlack, fontSize: fontSize),
        ),
      ),
    );
  }

  Widget _buildGridCard() {
    final effectiveBuyTap = onBuyTap ?? onAddToCartTap;

    return Container(
      padding: const EdgeInsets.all(8),
      decoration: AppTheme.brutalBox(
        color: AppColors.nbWhite,
        borderColor: AppColors.nbBlack,
        borderWidth: AppTheme.borderDefault,
        shadowOffset: 3,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          Semantics(
            button: true,
            label:
                'E-book: $title, penulis $author, harga ${formatRupiah(price)}',
            child: InkWell(
              key: detailKey,
              onTap: onCardTap,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  // 1. Top Badges Row (Rank opsional + Rating pill)
                  SizedBox(
                    height: 22,
                    child: Row(
                      mainAxisAlignment: rank != null
                          ? MainAxisAlignment.spaceBetween
                          : MainAxisAlignment.end,
                      children: <Widget>[
                        if (rank != null) ...<Widget>[
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 5,
                              vertical: 1.5,
                            ),
                            decoration: AppTheme.brutalBox(
                              color: _resolveRankColor(rank!),
                              borderColor: AppColors.nbBlack,
                              borderWidth: 1.5,
                              shadowOffset: 1.5,
                            ),
                            child: Text(
                              'TOP #$rank',
                              style: AppTheme.dataMono(
                                AppColors.nbBlack,
                                fontSize: 9.5,
                              ),
                            ),
                          ),
                          const SizedBox(width: 4),
                        ],
                        Flexible(
                          child: FittedBox(
                            fit: BoxFit.scaleDown,
                            alignment: Alignment.centerRight,
                            child: _buildRatingPill(),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 6),

                  // 2. Cover (3:4 compact grid, sama seperti pengunjung-web mobile)
                  AspectRatio(
                    aspectRatio: 3 / 4,
                    child: Stack(
                      fit: StackFit.expand,
                      children: <Widget>[
                        StorefrontBookCover(
                          bookId: id,
                          title: title,
                          author: author,
                          coverUrl: coverUrl,
                          compact: true,
                          shadowOffset: 2,
                        ),
                        if (isOwned)
                          Positioned(
                            top: 6,
                            left: 6,
                            right: 6,
                            child: Align(
                              alignment: Alignment.topLeft,
                              child: FittedBox(
                                fit: BoxFit.scaleDown,
                                alignment: Alignment.topLeft,
                                child: _buildOwnedBadge(compact: true),
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 7),

                  // 3. Category Badge (ikon + warna kategori pengunjung-web)
                  Row(
                    children: <Widget>[
                      Flexible(
                        child: StorefrontCategoryBadge(
                          categoryId: categoryId,
                          categoryName: categoryName,
                          compact: true,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),

                  // 4. Judul E-Book (2 baris selaras tinggi antar kolom)
                  SizedBox(
                    height: 33,
                    child: Text(
                      title,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: AppTheme.labelSm(
                        AppColors.nbBlack,
                        fontSize: 12.5,
                      ).copyWith(height: 1.24),
                    ),
                  ),
                  const SizedBox(height: 2),

                  // 5. Penulis ("Oleh <author>" selaras pengunjung-web)
                  Text(
                    'Oleh $author',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: AppTheme.bodySm(
                      AppColors.nbTextMuted,
                      fontSize: 11.5,
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 8),

          // 6. Footer Harga + Aksi Troli & Beli (44px tap targets)
          Container(
            padding: const EdgeInsets.only(top: 8),
            decoration: const BoxDecoration(
              border: Border(
                top: BorderSide(color: AppColors.nbBlack, width: 1.5),
              ),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                _buildPriceStamp(fontSize: 12.5),
                if (isOwned) ...<Widget>[
                  const SizedBox(height: 8),
                  Semantics(
                    button: true,
                    label: 'Baca $title',
                    child: InkWell(
                      key: readKey,
                      onTap: onReadTap ?? onCardTap,
                      child: Container(
                        width: double.infinity,
                        height: 44,
                        padding: const EdgeInsets.symmetric(horizontal: 8),
                        alignment: Alignment.center,
                        decoration: AppTheme.brutalBox(
                          color: AppColors.nbGreen,
                          borderColor: AppColors.nbBlack,
                          borderWidth: AppTheme.borderDefault,
                          shadowOffset: 2,
                        ),
                        child: FittedBox(
                          fit: BoxFit.scaleDown,
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.center,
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
                    ),
                  ),
                ] else if (onAddToCartTap != null ||
                    effectiveBuyTap != null) ...<Widget>[
                  const SizedBox(height: 8),
                  Row(
                    children: <Widget>[
                      if (onAddToCartTap != null)
                        Semantics(
                          button: true,
                          label: isInCart
                              ? '$title sudah di keranjang'
                              : 'Tambah $title ke keranjang',
                          child: InkWell(
                            key: addToCartKey,
                            onTap: onAddToCartTap,
                            child: Container(
                              width: 44,
                              height: 44,
                              alignment: Alignment.center,
                              decoration: AppTheme.brutalBox(
                                color: isInCart
                                    ? AppColors.nbGreen
                                    : AppColors.nbWhite,
                                borderColor: AppColors.nbBlack,
                                borderWidth: AppTheme.borderDefault,
                                shadowOffset: 2,
                              ),
                              child: Icon(
                                isInCart
                                    ? Icons.check
                                    : Icons.add_shopping_cart,
                                size: 18,
                                color: AppColors.nbBlack,
                              ),
                            ),
                          ),
                        ),
                      if (onAddToCartTap != null && effectiveBuyTap != null)
                        const SizedBox(width: 6),
                      if (effectiveBuyTap != null)
                        Expanded(
                          child: Semantics(
                            button: true,
                            label: 'Beli $title sekarang',
                            child: InkWell(
                              key: buyKey,
                              onTap: effectiveBuyTap,
                              child: Container(
                                height: 44,
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 6,
                                ),
                                alignment: Alignment.center,
                                decoration: AppTheme.brutalBox(
                                  color: AppColors.nbYellow,
                                  borderColor: AppColors.nbBlack,
                                  borderWidth: AppTheme.borderDefault,
                                  shadowOffset: 2,
                                ),
                                child: FittedBox(
                                  fit: BoxFit.scaleDown,
                                  child: Text(
                                    'BELI',
                                    style: AppTheme.labelSm(
                                      AppColors.nbBlack,
                                      fontSize: 12,
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildListCard() {
    final effectiveBuyTap = onBuyTap ?? onAddToCartTap;
    final hasEdition = publishedYear != null && publishedYear! > 0;

    return Container(
      padding: const EdgeInsets.all(10),
      decoration: AppTheme.brutalBox(
        color: AppColors.nbWhite,
        borderColor: AppColors.nbBlack,
        borderWidth: AppTheme.borderDefault,
        shadowOffset: 3,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          Semantics(
            button: true,
            label:
                'E-book: $title, penulis $author, harga ${formatRupiah(price)}',
            child: InkWell(
              key: detailKey,
              onTap: onCardTap,
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  // Cover 2:3
                  SizedBox(
                    width: 82,
                    child: AspectRatio(
                      aspectRatio: 2 / 3,
                      child: StorefrontBookCover(
                        bookId: id,
                        title: title,
                        author: author,
                        coverUrl: coverUrl,
                        compact: true,
                        shadowOffset: 2,
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  // Metadata
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Wrap(
                          spacing: 6,
                          runSpacing: 4,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          children: <Widget>[
                            StorefrontCategoryBadge(
                              categoryId: categoryId,
                              categoryName: categoryName,
                              compact: true,
                            ),
                            _buildRatingPill(showSalesCount: true),
                            if (isOwned) _buildOwnedBadge(),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Text(
                          title,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: AppTheme.labelMd(AppColors.nbBlack),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          hasEdition
                              ? 'Oleh $author | Edisi $publishedYear'
                              : 'Oleh $author',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: AppTheme.bodySm(
                            AppColors.nbTextMuted,
                            fontSize: 12,
                          ),
                        ),
                        const SizedBox(height: 8),
                        _buildPriceStamp(fontSize: 13),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 10),
          // Footer 3 Tombol sejajar (Detail | + Troli | Beli)
          Container(
            padding: const EdgeInsets.only(top: 8),
            decoration: const BoxDecoration(
              border: Border(
                top: BorderSide(color: AppColors.nbBlack, width: 1.5),
              ),
            ),
            child: Row(
              children: <Widget>[
                Semantics(
                  button: true,
                  label: 'Lihat detail $title',
                  child: InkWell(
                    onTap: onCardTap,
                    child: Container(
                      height: 44,
                      padding: const EdgeInsets.symmetric(horizontal: 10),
                      alignment: Alignment.center,
                      decoration: AppTheme.brutalBox(
                        color: AppColors.nbPaper,
                        borderColor: AppColors.nbBlack,
                        borderWidth: AppTheme.borderDefault,
                        shadowOffset: 2,
                      ),
                      child: Text(
                        'DETAIL',
                        style: AppTheme.labelSm(
                          AppColors.nbBlack,
                          fontSize: 11,
                        ),
                      ),
                    ),
                  ),
                ),
                if (isOwned) ...<Widget>[
                  const SizedBox(width: 6),
                  Expanded(
                    child: Semantics(
                      button: true,
                      label: 'Baca $title',
                      child: InkWell(
                        key: readKey,
                        onTap: onReadTap ?? onCardTap,
                        child: Container(
                          height: 44,
                          padding: const EdgeInsets.symmetric(horizontal: 10),
                          alignment: Alignment.center,
                          decoration: AppTheme.brutalBox(
                            color: AppColors.nbGreen,
                            borderColor: AppColors.nbBlack,
                            borderWidth: AppTheme.borderDefault,
                            shadowOffset: 2,
                          ),
                          child: FittedBox(
                            fit: BoxFit.scaleDown,
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: <Widget>[
                                const Icon(
                                  Icons.auto_stories_outlined,
                                  size: 16,
                                  color: AppColors.nbBlack,
                                ),
                                const SizedBox(width: 6),
                                Text(
                                  'BACA E-BOOK',
                                  style: AppTheme.labelSm(
                                    AppColors.nbBlack,
                                    fontSize: 11.5,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ] else ...<Widget>[
                  if (onAddToCartTap != null) ...<Widget>[
                    const SizedBox(width: 6),
                    Expanded(
                      child: Semantics(
                        button: true,
                        label: isInCart
                            ? '$title sudah di keranjang'
                            : 'Tambah $title ke keranjang',
                        child: InkWell(
                          key: addToCartKey,
                          onTap: onAddToCartTap,
                          child: Container(
                            height: 44,
                            padding: const EdgeInsets.symmetric(horizontal: 8),
                            alignment: Alignment.center,
                            decoration: AppTheme.brutalBox(
                              color: isInCart
                                  ? AppColors.nbGreen
                                  : AppColors.nbWhite,
                              borderColor: AppColors.nbBlack,
                              borderWidth: AppTheme.borderDefault,
                              shadowOffset: 2,
                            ),
                            child: FittedBox(
                              fit: BoxFit.scaleDown,
                              child: Row(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: <Widget>[
                                  Icon(
                                    isInCart
                                        ? Icons.check
                                        : Icons.add_shopping_cart,
                                    size: 15,
                                    color: AppColors.nbBlack,
                                  ),
                                  const SizedBox(width: 4),
                                  Text(
                                    isInCart ? 'DI TROLI' : '+ TROLI',
                                    style: AppTheme.labelSm(
                                      AppColors.nbBlack,
                                      fontSize: 11,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                  if (effectiveBuyTap != null) ...<Widget>[
                    const SizedBox(width: 6),
                    Expanded(
                      child: Semantics(
                        button: true,
                        label: 'Beli $title sekarang',
                        child: InkWell(
                          key: buyKey,
                          onTap: effectiveBuyTap,
                          child: Container(
                            height: 44,
                            padding: const EdgeInsets.symmetric(horizontal: 8),
                            alignment: Alignment.center,
                            decoration: AppTheme.brutalBox(
                              color: AppColors.nbYellow,
                              borderColor: AppColors.nbBlack,
                              borderWidth: AppTheme.borderDefault,
                              shadowOffset: 2,
                            ),
                            child: FittedBox(
                              fit: BoxFit.scaleDown,
                              child: Text(
                                'BELI',
                                style: AppTheme.labelSm(
                                  AppColors.nbBlack,
                                  fontSize: 11.5,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}
