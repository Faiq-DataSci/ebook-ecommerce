import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/utils/rupiah_formatter.dart';
import '../../../../core/widgets/storefront_book_cover.dart';
import '../../../../core/widgets/storefront_category_badge.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';
import '../../../auth/presentation/providers/auth_provider.dart';
import '../../../auth/presentation/widgets/guest_auth_guard.dart';
import '../../../cart/presentation/providers/cart_provider.dart';
import '../../../home/presentation/providers/home_provider.dart';
import '../../../library/presentation/pages/library_screen.dart';
import '../../../library/presentation/providers/library_provider.dart';
import '../../../reviews/presentation/providers/review_provider.dart';
import '../../../reviews/presentation/widgets/ebook_reviews_section.dart';
import '../../domain/entities/catalog_ebook.dart';
import '../providers/catalog_provider.dart';
import '../providers/wishlist_provider.dart';

/// Halaman Detail E-Book (Google Stitch Zona B + design.md §8.5 & FR-C05).
/// Memuat data e-book secara aman berbasis ID dari repository/API,
/// serta menyediakan bottom action bar untuk memasukkan ke keranjang belanja.
class EbookDetailScreen extends ConsumerWidget {
  final String ebookId;

  const EbookDetailScreen({super.key, required this.ebookId});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final detailAsync = ref.watch(ebookDetailProvider(ebookId));
    final authState = ref.watch(authNotifierProvider);
    final isAuthenticated = authState.isAuthenticated && authState.user != null;
    final ownershipAsync = ref.watch(userOwnershipProvider(ebookId));
    final isAlreadyOwned = isAuthenticated && (ownershipAsync.value ?? false);
    final wishlist = ref.watch(wishlistProvider);
    final isWishlisted = wishlist.contains(ebookId);

    return Scaffold(
      backgroundColor: AppColors.nbPaper,
      body: SafeArea(
        child: Column(
          children: <Widget>[
            // App Bar (design.md §5.5: tinggi 56, border bawah, tombol kembali)
            Container(
              height: 56,
              padding: const EdgeInsets.symmetric(
                horizontal: AppTheme.marginMobile,
              ),
              decoration: const BoxDecoration(
                color: AppColors.nbPaper,
                border: Border(
                  bottom: BorderSide(
                    color: AppColors.nbBlack,
                    width: AppTheme.borderDefault,
                  ),
                ),
              ),
              child: Row(
                children: <Widget>[
                  Semantics(
                    button: true,
                    label: 'Kembali',
                    child: InkWell(
                      key: const Key('detail_back_button'),
                      onTap: () => Navigator.of(context).maybePop(),
                      child: Container(
                        width: 38,
                        height: 38,
                        alignment: Alignment.center,
                        decoration: AppTheme.brutalBox(
                          color: AppColors.nbWhite,
                          borderColor: AppColors.nbBlack,
                          borderWidth: AppTheme.borderDefault,
                          shadowOffset: 2,
                        ),
                        child: const Icon(
                          Icons.arrow_back,
                          size: 20,
                          color: AppColors.nbBlack,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Text(
                    'Detail E-Book',
                    style: AppTheme.headlineSmMobile(AppColors.nbBlack),
                  ),
                  const Spacer(),
                  Semantics(
                    button: true,
                    label: isWishlisted
                        ? 'Hapus dari Wishlist'
                        : 'Tambah ke Wishlist',
                    child: InkWell(
                      key: const Key('ebook_detail_wishlist_button'),
                      onTap: () {
                        final isAdded = ref
                            .read(wishlistProvider.notifier)
                            .toggleWishlist(ebookId);
                        ScaffoldMessenger.of(context).hideCurrentSnackBar();
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            backgroundColor: isAdded
                                ? AppColors.nbYellow
                                : AppColors.nbPink,
                            content: Text(
                              isAdded
                                  ? 'E-book ditambahkan ke Wishlist!'
                                  : 'E-book dihapus dari Wishlist.',
                              style: const TextStyle(
                                color: AppColors.nbBlack,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ),
                        );
                      },
                      child: Container(
                        width: 38,
                        height: 38,
                        alignment: Alignment.center,
                        decoration: AppTheme.brutalBox(
                          color: isWishlisted
                              ? AppColors.nbYellow
                              : AppColors.nbWhite,
                          borderColor: AppColors.nbBlack,
                          borderWidth: AppTheme.borderDefault,
                          shadowOffset: 2,
                        ),
                        child: Icon(
                          isWishlisted ? Icons.bookmark : Icons.bookmark_border,
                          size: 20,
                          color: AppColors.nbBlack,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),

            // Content Area
            Expanded(
              child: detailAsync.when(
                loading: () => const Center(
                  child: CircularProgressIndicator(
                    strokeWidth: 3,
                    color: AppColors.nbBlack,
                  ),
                ),
                error: (error, _) => Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Container(
                      padding: const EdgeInsets.all(16),
                      decoration: AppTheme.brutalBox(
                        color: AppColors.nbWhite,
                        borderColor: AppColors.nbBlack,
                        borderWidth: AppTheme.borderDefault,
                        shadowOffset: 4,
                      ),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: <Widget>[
                          const Icon(
                            Icons.error_outline,
                            size: 44,
                            color: AppColors.nbPink,
                          ),
                          const SizedBox(height: 12),
                          Text(
                            'Gagal Memuat Detail E-Book',
                            style: AppTheme.labelMd(AppColors.nbBlack),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            '$error',
                            textAlign: TextAlign.center,
                            style: AppTheme.bodySm(AppColors.nbTextMuted),
                          ),
                          const SizedBox(height: 14),
                          InkWell(
                            onTap: () =>
                                ref.refresh(ebookDetailProvider(ebookId)),
                            child: Container(
                              height: 40,
                              padding: const EdgeInsets.symmetric(
                                horizontal: 16,
                              ),
                              alignment: Alignment.center,
                              decoration: AppTheme.brutalBox(
                                color: AppColors.nbYellow,
                                borderColor: AppColors.nbBlack,
                                borderWidth: AppTheme.borderDefault,
                                shadowOffset: 2,
                              ),
                              child: Text(
                                'COBA LAGI',
                                style: AppTheme.labelSm(AppColors.nbBlack),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
                data: (book) => _buildDetailContent(
                  context,
                  ref,
                  book,
                  isAlreadyOwned: isAlreadyOwned,
                ),
              ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: detailAsync.valueOrNull != null
          ? _buildBottomActionBar(
              context,
              ref,
              detailAsync.valueOrNull!,
              isAuthenticated: isAuthenticated,
              isAlreadyOwned: isAlreadyOwned,
            )
          : null,
    );
  }

  void _addBookAndShowSnackBar(
    BuildContext context,
    WidgetRef ref,
    CatalogEbook book,
  ) {
    ref.read(cartProvider.notifier).addCatalogEbook(book);
    final messenger = ScaffoldMessenger.maybeOf(context);
    if (messenger != null) {
      messenger.hideCurrentSnackBar();
      messenger.showSnackBar(
        SnackBar(
          backgroundColor: Colors.transparent,
          elevation: 0,
          behavior: SnackBarBehavior.floating,
          content: Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            decoration: AppTheme.brutalBox(
              color: AppColors.nbGreen,
              borderColor: AppColors.nbBlack,
              borderWidth: AppTheme.borderDefault,
              shadowOffset: 3,
            ),
            child: Row(
              children: <Widget>[
                const Icon(
                  Icons.check_circle,
                  size: 18,
                  color: AppColors.nbBlack,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    '"${book.title}" berhasil dimasukkan ke keranjang!',
                    style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 11),
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    }
  }

  Widget _buildBottomActionBar(
    BuildContext context,
    WidgetRef ref,
    CatalogEbook book, {
    required bool isAuthenticated,
    bool isAlreadyOwned = false,
  }) {
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: AppTheme.marginMobile,
        vertical: 12,
      ),
      decoration: const BoxDecoration(
        color: AppColors.nbWhite,
        border: Border(
          top: BorderSide(
            color: AppColors.nbBlack,
            width: AppTheme.borderDefault,
          ),
        ),
      ),
      child: SafeArea(
        top: false,
        child: Row(
          children: <Widget>[
            // Price Tag
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: <Widget>[
                Text(
                  'HARGA TOTAL',
                  style: AppTheme.labelSm(AppColors.nbTextMuted, fontSize: 10),
                ),
                Text(
                  book.formattedPrice,
                  style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 15),
                ),
              ],
            ),
            const SizedBox(width: 16),
            // Tombol Aksi: DuplicateOwnershipGuard (design.md §5 & §8.5)
            Expanded(
              child: isAlreadyOwned
                  ? Semantics(
                      button: true,
                      label: 'Buka di perpustakaan',
                      child: InkWell(
                        key: const Key('detail_open_in_library_button'),
                        onTap: () {
                          Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (_) => const LibraryScreen(),
                            ),
                          );
                        },
                        child: Container(
                          height: 44,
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
                                  Icons.local_library_outlined,
                                  size: 18,
                                  color: AppColors.nbBlack,
                                ),
                                const SizedBox(width: 6),
                                Text(
                                  'BUKA DI PERPUSTAKAAN',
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
                    )
                  : Semantics(
                      button: true,
                      label: 'Tambah ${book.title} ke keranjang belanja',
                      child: InkWell(
                        key: const Key('detail_add_to_cart_button'),
                        onTap: () {
                          if (!isAuthenticated) {
                            showGuestAccessBlockedSheet(
                              context: context,
                              featureName: 'Keranjang Belanja',
                              description:
                                  'Masuk dengan akun pelanggan BUKUKITA terlebih dahulu untuk menambahkan "${book.title}" ke keranjang belanja.',
                              onAuthenticated: () =>
                                  _addBookAndShowSnackBar(context, ref, book),
                            );
                            return;
                          }
                          _addBookAndShowSnackBar(context, ref, book);
                        },
                        child: Container(
                          height: 44,
                          alignment: Alignment.center,
                          decoration: AppTheme.brutalBox(
                            color: AppColors.nbYellow,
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
                                  Icons.add_shopping_cart,
                                  size: 18,
                                  color: AppColors.nbBlack,
                                ),
                                const SizedBox(width: 6),
                                Text(
                                  '+ KERANJANG',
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
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildDetailContent(
    BuildContext context,
    WidgetRef ref,
    CatalogEbook book, {
    bool isAlreadyOwned = false,
  }) {
    final reviewsState = ref.watch(ebookReviewsProvider(book.id));
    final hasLiveReviewSummary =
        reviewsState.status == ReviewLoadStatus.ready &&
        reviewsState.summary.totalReviews > 0;
    final effectiveRating = hasLiveReviewSummary
        ? reviewsState.summary.averageRating
        : book.ratingAvg;
    final hasEffectiveRating = effectiveRating > 0;

    return SingleChildScrollView(
      key: const Key('ebook_detail_scroll_view'),
      padding: const EdgeInsets.all(AppTheme.marginMobile),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          // Cover besar berbingkai (2:3) selaras pengunjung-web
          Center(
            child: SizedBox(
              width: 170,
              child: AspectRatio(
                aspectRatio: 2 / 3,
                child: StorefrontBookCover(
                  bookId: book.id,
                  title: book.title,
                  author: book.author,
                  coverUrl: book.coverUrl,
                  compact: false,
                  shadowOffset: 4,
                ),
              ),
            ),
          ),
          const SizedBox(height: 20),

          // Kategori Chip (warna & ikon identik pengunjung-web)
          if ((book.categoryName ?? '').isNotEmpty) ...<Widget>[
            StorefrontCategoryBadge(
              categoryId: book.categoryId,
              categoryName: book.categoryName,
              compact: false,
            ),
            const SizedBox(height: 8),
          ],

          // Judul E-Book
          Text(book.title, style: AppTheme.headlineLgMobile(AppColors.nbBlack)),
          const SizedBox(height: 6),

          // Penulis
          Text(
            'Penulis: ${book.author}',
            style: AppTheme.bodyMd(AppColors.nbTextMuted),
          ),
          const SizedBox(height: 12),

          // Rating & Harga Row
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: <Widget>[
              // Price Tag (Space Mono)
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 5,
                ),
                decoration: AppTheme.brutalBox(
                  color: AppColors.nbYellow,
                  borderColor: AppColors.nbBlack,
                  borderWidth: AppTheme.borderDefault,
                  shadowOffset: 2,
                ),
                child: Text(
                  book.formattedPrice,
                  style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 16),
                ),
              ),
              // Rating box (sinkron langsung dengan summary ulasan terbaru)
              if (hasEffectiveRating)
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 4,
                  ),
                  decoration: AppTheme.brutalBox(
                    color: AppColors.nbWhite,
                    borderColor: AppColors.nbBlack,
                    borderWidth: AppTheme.borderDefault,
                    shadowOffset: 2,
                  ),
                  child: Row(
                    children: <Widget>[
                      const Text(
                        '★',
                        style: TextStyle(
                          color: AppColors.nbYellow,
                          fontSize: 16,
                          height: 1,
                        ),
                      ),
                      const SizedBox(width: 4),
                      Text(
                        formatRating(effectiveRating),
                        style: AppTheme.dataMono(
                          AppColors.nbBlack,
                          fontSize: 13,
                        ),
                      ),
                      if (hasLiveReviewSummary) ...<Widget>[
                        const SizedBox(width: 4),
                        Text(
                          '(${reviewsState.summary.totalReviews})',
                          style: AppTheme.dataMono(
                            AppColors.nbTextMuted,
                            fontSize: 11,
                          ),
                        ),
                      ] else if (book.salesCount > 0) ...<Widget>[
                        const SizedBox(width: 4),
                        Text(
                          '(${book.salesCount})',
                          style: AppTheme.dataMono(
                            AppColors.nbTextMuted,
                            fontSize: 11,
                          ),
                        ),
                      ],
                    ],
                  ),
                )
              else
                Text(
                  'Belum ada rating',
                  style: AppTheme.bodySm(
                    AppColors.nbDisabledText,
                    fontSize: 12,
                  ),
                ),
            ],
          ),
          const SizedBox(height: 20),

          // Metadata Grid (halaman, tahun terbit, penjualan - jika ada data)
          _buildMetadataRow(book),
          const SizedBox(height: 20),

          // Deskripsi / Sinopsis
          Text(
            'Sinopsis E-Book',
            style: AppTheme.headlineSmMobile(AppColors.nbBlack),
          ),
          const SizedBox(height: 8),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(14),
            decoration: AppTheme.brutalBox(
              color: AppColors.nbWhite,
              borderColor: AppColors.nbBlack,
              borderWidth: AppTheme.borderDefault,
              shadowOffset: 2,
            ),
            child: Text(
              (book.description ?? '').trim().isNotEmpty
                  ? book.description!
                  : 'Belum ada deskripsi yang ditambahkan untuk e-book ini.',
              style: AppTheme.bodySm(AppColors.nbBlack, fontSize: 14),
            ),
          ),
          const SizedBox(height: 24),

          // Seksi Rating & Ulasan Pembeli (berkesinambungan dengan pengunjung-web)
          EbookReviewsSection(
            book: book,
            isVerifiedOwner: isAlreadyOwned,
            onReviewMutated: () {
              ref.invalidate(ebookDetailProvider(book.id));
              ref.invalidate(catalogProvider);
              ref.invalidate(homeProvider);
            },
          ),
          const SizedBox(height: 24),
        ],
      ),
    );
  }

  Widget _buildMetadataRow(CatalogEbook book) {
    final items = <Widget>[];

    if (book.pageCount != null && book.pageCount! > 0) {
      items.add(
        _buildMetaItem(label: 'Halaman', value: '${book.pageCount} Hal'),
      );
    }

    if (book.publishedYear != null && book.publishedYear! > 0) {
      items.add(
        _buildMetaItem(label: 'Tahun Terbit', value: '${book.publishedYear}'),
      );
    }

    if (book.salesCount > 0) {
      items.add(_buildMetaItem(label: 'Terjual', value: '${book.salesCount}x'));
    }

    if (items.isEmpty) {
      return const SizedBox.shrink();
    }

    return Row(
      children: [
        for (int i = 0; i < items.length; i++) ...[
          if (i > 0) const SizedBox(width: 8),
          Expanded(child: items[i]),
        ],
      ],
    );
  }

  Widget _buildMetaItem({required String label, required String value}) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      decoration: AppTheme.brutalBox(
        color: AppColors.surfaceContainer,
        borderColor: AppColors.nbBlack,
        borderWidth: AppTheme.borderThin,
        shadowOffset: 1,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          Text(
            label,
            style: AppTheme.labelSm(AppColors.nbTextMuted, fontSize: 10),
          ),
          const SizedBox(height: 2),
          Text(
            value,
            style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 12),
          ),
        ],
      ),
    );
  }
}
