import 'package:flutter/material.dart';
import '../../../../core/widgets/storefront_ebook_card.dart';
import '../../../../theme/app_colors.dart';
import '../../domain/models/ebook.dart';

/// Kartu E-Book 2-kolom (`Rilisan Terbaru` di Beranda) yang menggunakan
/// [StorefrontEbookCard] agar identik dengan `BookCard.tsx` pada `pengunjung-web`.
class BookCard extends StatelessWidget {
  final Ebook book;
  final NbPalette palette;
  final bool isInCart;
  final bool isOwned;
  final VoidCallback onCardTap;
  final VoidCallback onAddToCartTap;
  final VoidCallback? onBuyTap;
  final VoidCallback? onReadTap;

  const BookCard({
    super.key,
    required this.book,
    required this.palette,
    this.isInCart = false,
    this.isOwned = false,
    required this.onCardTap,
    required this.onAddToCartTap,
    this.onBuyTap,
    this.onReadTap,
  });

  @override
  Widget build(BuildContext context) {
    return StorefrontEbookCard(
      id: book.id,
      title: book.title,
      author: book.author,
      price: book.price,
      categoryId: book.categoryId,
      categoryName: book.category,
      coverUrl: book.coverAsset,
      ratingAvg: book.rating,
      salesCount: book.salesCount,
      publishedYear: book.publishedYear,
      isInCart: isInCart,
      isOwned: isOwned,
      mode: StorefrontEbookCardMode.grid,
      onCardTap: onCardTap,
      onAddToCartTap: onAddToCartTap,
      onBuyTap: onBuyTap,
      onReadTap: onReadTap,
      detailKey: Key('book_card_detail_${book.id}'),
      addToCartKey: Key('book_card_add_${book.id}'),
      buyKey: Key('book_card_buy_${book.id}'),
      ownedBadgeKey: Key('book_card_owned_${book.id}'),
      readKey: Key('book_card_read_${book.id}'),
    );
  }
}
