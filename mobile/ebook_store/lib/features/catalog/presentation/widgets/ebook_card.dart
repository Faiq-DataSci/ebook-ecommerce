import 'package:flutter/material.dart';
import '../../../../core/widgets/storefront_ebook_card.dart';
import '../../domain/entities/catalog_ebook.dart';
import '../providers/catalog_provider.dart';

/// Kartu E-Book Katalog Neubrutalism (mode Grid 2-kolom & List 1-kolom) yang
/// menggunakan [StorefrontEbookCard] agar identik dengan `pengunjung-web`.
class EbookCard extends StatelessWidget {
  final CatalogEbook book;
  final CatalogViewMode mode;
  final bool isInCart;
  final bool isOwned;
  final VoidCallback onTap;
  final VoidCallback? onAddToCartTap;
  final VoidCallback? onBuyTap;
  final VoidCallback? onReadTap;

  const EbookCard({
    super.key,
    required this.book,
    this.mode = CatalogViewMode.grid,
    this.isInCart = false,
    this.isOwned = false,
    required this.onTap,
    this.onAddToCartTap,
    this.onBuyTap,
    this.onReadTap,
  });

  @override
  Widget build(BuildContext context) {
    final isList = mode == CatalogViewMode.list;
    return StorefrontEbookCard(
      id: book.id,
      title: book.title,
      author: book.author,
      price: book.price,
      categoryId: book.categoryId,
      categoryName: book.categoryName,
      coverUrl: book.coverUrl,
      ratingAvg: book.ratingAvg,
      salesCount: book.salesCount,
      publishedYear: book.publishedYear,
      isInCart: isInCart,
      isOwned: isOwned,
      mode: isList
          ? StorefrontEbookCardMode.list
          : StorefrontEbookCardMode.grid,
      onCardTap: onTap,
      onAddToCartTap: onAddToCartTap,
      onBuyTap: onBuyTap,
      onReadTap: onReadTap,
      detailKey: Key(
        isList ? 'ebook_card_list_${book.id}' : 'ebook_card_${book.id}',
      ),
      addToCartKey: Key(
        isList ? 'ebook_card_list_add_${book.id}' : 'ebook_card_add_${book.id}',
      ),
      buyKey: Key(
        isList ? 'ebook_card_list_buy_${book.id}' : 'ebook_card_buy_${book.id}',
      ),
      ownedBadgeKey: Key(
        isList
            ? 'ebook_card_list_owned_${book.id}'
            : 'ebook_card_owned_${book.id}',
      ),
      readKey: Key(
        isList
            ? 'ebook_card_list_read_${book.id}'
            : 'ebook_card_read_${book.id}',
      ),
    );
  }
}
