import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';
import '../../../auth/presentation/providers/auth_provider.dart';
import '../../../auth/presentation/widgets/guest_auth_guard.dart';
import '../../../cart/domain/entities/cart_item.dart';
import '../../../cart/presentation/pages/cart_screen.dart';
import '../../../cart/presentation/providers/cart_provider.dart';
import '../../../checkout/presentation/pages/checkout_screen.dart';
import '../../../home/presentation/pages/home_screen.dart';
import '../../../home/presentation/widgets/home_bottom_navigation.dart';
import '../../../home/presentation/widgets/home_header.dart';
import '../../../library/presentation/pages/in_app_pdf_reader_screen.dart';
import '../../../library/presentation/pages/library_screen.dart';
import '../../../library/presentation/providers/library_provider.dart';
import '../../../profile_transactions/presentation/pages/profile_transactions_screen.dart';
import '../../domain/entities/catalog_category.dart';
import '../../domain/entities/catalog_ebook.dart';
import '../providers/catalog_provider.dart';
import '../widgets/active_filter_chips.dart';
import '../widgets/catalog_result_bar.dart';
import '../widgets/catalog_search_bar.dart';
import '../widgets/catalog_state_views.dart';
import '../widgets/catalog_toolbar.dart';
import '../widgets/category_pills_bar.dart';
import '../widgets/ebook_card.dart';
import '../widgets/price_filter_sheet.dart';
import 'ebook_detail_screen.dart';

/// Halaman Katalog & Filter E-Book Mobile (Google Stitch Neubrutalism + design.md §8.4).
class CatalogScreen extends ConsumerStatefulWidget {
  /// Bila `true`, katalog disematkan langsung di dalam navigasi tab (misalnya di [HomeScreen])
  /// sehingga tidak membuat layer Scaffold atau Header ganda.
  final bool isEmbedded;

  const CatalogScreen({super.key, this.isEmbedded = false});

  @override
  ConsumerState<CatalogScreen> createState() => _CatalogScreenState();
}

class _CatalogScreenState extends ConsumerState<CatalogScreen> {
  late final TextEditingController _searchController;
  late final ScrollController _scrollController;

  @override
  void initState() {
    super.initState();
    _searchController = TextEditingController();
    _scrollController = ScrollController();
    _scrollController.addListener(_onScroll);
  }

  @override
  void dispose() {
    _scrollController.removeListener(_onScroll);
    _scrollController.dispose();
    _searchController.dispose();
    super.dispose();
  }

  void _onScroll() {
    if (_scrollController.hasClients &&
        _scrollController.position.pixels >=
            _scrollController.position.maxScrollExtent - 200) {
      ref.read(catalogProvider.notifier).loadMore();
    }
  }

  void _showFilterSheet(BuildContext context, CatalogState state) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) {
        return PriceFilterSheet(
          initialFilter: state.filter,
          categories: state.categories,
          previewBookCount: state.totalCount,
          onApply: (newFilter) {
            ref.read(catalogProvider.notifier).applyFilter(newFilter);
          },
          onReset: () {
            ref.read(catalogProvider.notifier).resetFiltersOnly();
          },
        );
      },
    );
  }

  CartItem _toCartItem(CatalogEbook book) {
    return CartItem(
      id: book.id,
      title: book.title,
      author: book.author,
      pageCount: book.pageCount ?? 0,
      category: book.categoryName ?? 'Umum',
      coverUrl: book.coverUrl,
      price: book.price,
      ratingAvg: book.ratingAvg,
    );
  }

  void _openOwnedBookReader(CatalogEbook book) {
    final access = ref.read(ownedEbookAccessMapProvider)[book.id];
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => InAppPdfReaderScreen(
          ebookId: book.id,
          title: book.title,
          totalPages: access?.totalPages ?? book.pageCount ?? 0,
        ),
      ),
    );
  }

  void _showAlreadyOwnedSnackBar(CatalogEbook book) {
    final messenger = ScaffoldMessenger.maybeOf(context);
    if (messenger == null) return;
    messenger.hideCurrentSnackBar();
    messenger.showSnackBar(
      SnackBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        behavior: SnackBarBehavior.floating,
        duration: const Duration(seconds: 2),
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
                color: AppColors.nbBlack,
                size: 18,
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  '"${book.title}" sudah Anda beli. Membuka e-book...',
                  style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 12),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<bool> _handleAlreadyOwnedAfterLogin(CatalogEbook book) async {
    await ref.read(libraryProvider.notifier).refresh();
    if (!mounted) return true;
    if (ref.read(ownedEbookIdsProvider).contains(book.id)) {
      _showAlreadyOwnedSnackBar(book);
      _openOwnedBookReader(book);
      return true;
    }
    return false;
  }

  void _performAddToCart(CatalogEbook book) {
    if (ref.read(ownedEbookIdsProvider).contains(book.id)) {
      _showAlreadyOwnedSnackBar(book);
      _openOwnedBookReader(book);
      return;
    }

    final cartState = ref.read(cartProvider);
    final alreadyInCart = cartState.items.any((item) => item.id == book.id);
    if (alreadyInCart) {
      Navigator.of(
        context,
      ).push(MaterialPageRoute(builder: (_) => const CartScreen()));
      return;
    }

    ref.read(cartProvider.notifier).addCatalogEbook(book);
    final messenger = ScaffoldMessenger.maybeOf(context);
    if (messenger == null) return;
    messenger.hideCurrentSnackBar();
    messenger.showSnackBar(
      SnackBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        behavior: SnackBarBehavior.floating,
        duration: const Duration(seconds: 2),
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
              Container(
                width: 26,
                height: 26,
                decoration: BoxDecoration(
                  color: AppColors.nbBlack,
                  border: Border.all(color: AppColors.nbBlack),
                ),
                alignment: Alignment.center,
                child: const Icon(
                  Icons.check,
                  color: AppColors.nbWhite,
                  size: 16,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: <Widget>[
                    Text(
                      'BERHASIL DITAMBAHKAN',
                      style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 10),
                    ),
                    Text(
                      book.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: AppTheme.bodySm(AppColors.nbBlack, fontSize: 12),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _openQuickCheckout(CatalogEbook book) {
    if (ref.read(ownedEbookIdsProvider).contains(book.id)) {
      _showAlreadyOwnedSnackBar(book);
      _openOwnedBookReader(book);
      return;
    }

    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) =>
            CheckoutScreen(checkoutItems: <CartItem>[_toCartItem(book)]),
      ),
    );
  }

  void _handleBuyNow(CatalogEbook book, {required bool isAuthenticated}) {
    if (!isAuthenticated) {
      showGuestAccessBlockedSheet(
        context: context,
        featureName: 'Pembelian E-Book',
        description:
            'Masuk dengan akun pelanggan BUKUKITA terlebih dahulu untuk membeli "${book.title}".',
        onAuthenticated: () async {
          final owned = await _handleAlreadyOwnedAfterLogin(book);
          if (!owned && mounted) {
            _openQuickCheckout(book);
          }
        },
      );
      return;
    }
    _openQuickCheckout(book);
  }

  void _handleAddToCart(CatalogEbook book, {required bool isAuthenticated}) {
    if (!isAuthenticated) {
      showGuestAccessBlockedSheet(
        context: context,
        featureName: 'Keranjang Belanja',
        description:
            'Masuk dengan akun pelanggan BUKUKITA terlebih dahulu untuk menambahkan "${book.title}" ke keranjang belanja.',
        onAuthenticated: () async {
          final owned = await _handleAlreadyOwnedAfterLogin(book);
          if (!owned && mounted) {
            _performAddToCart(book);
          }
        },
      );
      return;
    }
    _performAddToCart(book);
  }

  void _navigateToDetail(String ebookId) {
    Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => EbookDetailScreen(ebookId: ebookId)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(catalogProvider);
    final notifier = ref.read(catalogProvider.notifier);
    final authState = ref.watch(authNotifierProvider);
    final isAuthenticated = authState.isAuthenticated && authState.user != null;
    final ownedBookIds = ref.watch(ownedEbookIdsProvider);
    final cartState = ref.watch(cartProvider);
    final cartCount = isAuthenticated ? cartState.totalItemsCount : 0;
    final cartBookIds = isAuthenticated
        ? cartState.items.map((i) => i.id).toSet()
        : const <String>{};
    const palette = NbPalette(isDark: false);

    if (_searchController.text != state.filter.searchQuery) {
      _searchController.value = TextEditingValue(
        text: state.filter.searchQuery,
        selection: TextSelection.collapsed(
          offset: state.filter.searchQuery.length,
        ),
      );
    }

    final content = RefreshIndicator(
      key: const Key('catalog_refresh_indicator'),
      color: AppColors.nbBlack,
      backgroundColor: AppColors.nbYellow,
      onRefresh: () async {
        await Future.wait<void>(<Future<void>>[
          ref.read(catalogProvider.notifier).refresh(),
          if (isAuthenticated) ref.read(libraryProvider.notifier).refresh(),
        ]);
      },
      child: SingleChildScrollView(
        key: const Key('catalog_scroll_view'),
        controller: _scrollController,
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(
          AppTheme.marginMobile,
          12,
          AppTheme.marginMobile,
          24,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            // A. Sticky Zone B: Search Bar + Filter Trigger
            CatalogSearchBar(
              controller: _searchController,
              onChanged: notifier.setSearchQuery,
              onClear: () {
                _searchController.clear();
                notifier.setSearchQuery('');
              },
              onFilterTap: () => _showFilterSheet(context, state),
              activeFilterCount: state.filter.activeFilterCount,
            ),
            const SizedBox(height: 10),

            // B. Secondary Row: Urutkan + Grid/List Toggle
            CatalogToolbar(
              currentSort: state.filter.sort,
              onSortChanged: notifier.setSortOption,
              currentViewMode: state.viewMode,
              onViewModeChanged: notifier.setViewMode,
            ),
            const SizedBox(height: 12),

            // C. Active Filter Chips Row (design.md §5.9)
            if (state.filter.hasActiveFilters) ...<Widget>[
              ActiveFilterChips(
                filter: state.filter,
                onRemoveCategory: notifier.removeCategoryFilter,
                onRemoveAuthor: notifier.removeAuthorFilter,
                onRemovePrice: notifier.removePriceFilter,
                onRemoveRating: notifier.removeRatingFilter,
                onResetFilters: notifier.resetFiltersOnly,
              ),
              const SizedBox(height: 12),
            ],

            // D. Category Pills Horizontal Scroll
            CategoryPillsBar(
              categories: state.categories,
              selectedCategoryId: state.filter.categoryId,
              onSelectCategory: (CatalogCategory? cat) {
                notifier.selectCategory(cat?.id, cat?.name);
              },
            ),
            const SizedBox(height: 12),

            // E. Results Count Bar
            CatalogResultBar(totalCount: state.totalCount),
            const SizedBox(height: 14),

            // F. State-Driven Catalog List / Grid
            if (state.status == CatalogStatus.loading)
              CatalogStateViews.buildLoadingSkeleton()
            else if (state.status == CatalogStatus.error)
              CatalogStateViews.buildError(
                message:
                    state.errorMessage ??
                    'Gagal memuat katalog e-book dari server.',
                onRetry: notifier.loadInitial,
              )
            else if (state.status == CatalogStatus.empty)
              CatalogStateViews.buildEmptyCatalog()
            else if (state.isNoResult)
              CatalogStateViews.buildNoResult(
                onResetFilter: () {
                  _searchController.clear();
                  notifier.resetAll();
                },
              )
            else ...<Widget>[
              if (state.viewMode == CatalogViewMode.grid)
                _buildTwoColumnGrid(
                  state.ebooks,
                  isAuthenticated: isAuthenticated,
                  cartBookIds: cartBookIds,
                  ownedBookIds: ownedBookIds,
                )
              else
                _buildListColumn(
                  state.ebooks,
                  isAuthenticated: isAuthenticated,
                  cartBookIds: cartBookIds,
                  ownedBookIds: ownedBookIds,
                ),

              // Footer Infinite Scroll
              CatalogStateViews.buildInfiniteScrollFooter(
                isLoadingMore: state.isLoadingMore,
                hasMore: state.hasMore,
                loadMoreError: state.loadMoreError,
                onRetryLoadMore: notifier.loadMore,
              ),
            ],
          ],
        ),
      ),
    );

    if (widget.isEmbedded) {
      return Material(color: AppColors.nbPaper, child: content);
    }

    return Scaffold(
      backgroundColor: AppColors.nbPaper,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: <Widget>[
            // 1. Header BUKUKITA (sama seperti Beranda)
            HomeHeader(
              palette: palette,
              cartCount: cartCount,
              isAuthenticated: isAuthenticated,
              onCartTap: () {
                if (!isAuthenticated) {
                  showGuestAccessBlockedSheet(
                    context: context,
                    featureName: 'Keranjang Belanja',
                    description:
                        'Masuk dengan akun pelanggan BUKUKITA untuk membuka keranjang belanja dan melakukan pembelian e-book.',
                    onAuthenticated: () {
                      Navigator.of(context).push(
                        MaterialPageRoute(builder: (_) => const CartScreen()),
                      );
                    },
                  );
                  return;
                }
                Navigator.of(
                  context,
                ).push(MaterialPageRoute(builder: (_) => const CartScreen()));
              },
              onProfileTap: () {
                if (!isAuthenticated) {
                  showGuestAccessBlockedSheet(
                    context: context,
                    featureName: 'Akun Pelanggan',
                    description:
                        'Masuk dengan akun pelanggan BUKUKITA untuk melihat profil dan riwayat transaksi Anda.',
                    onAuthenticated: () {
                      Navigator.of(context).push(
                        MaterialPageRoute(
                          builder: (_) => const ProfileTransactionsScreen(),
                        ),
                      );
                    },
                  );
                  return;
                }
                Navigator.of(context).push(
                  MaterialPageRoute(
                    builder: (_) => const ProfileTransactionsScreen(),
                  ),
                );
              },
              onLoginTap: () {
                openGuestLoginFlow(context);
              },
            ),

            // 2. Konten Utama
            Expanded(child: content),
          ],
        ),
      ),
      bottomNavigationBar: HomeBottomNavigation(
        currentIndex: 1, // 1 = Katalog aktif
        palette: palette,
        isAuthenticated: isAuthenticated,
        onTap: (index) {
          if (index == 0) {
            // Beranda
            if (Navigator.of(context).canPop()) {
              Navigator.of(context).pop();
            } else {
              Navigator.of(context).pushReplacement(
                MaterialPageRoute(builder: (_) => const HomeScreen()),
              );
            }
          } else if (index == 1) {
            // Sudah di Katalog, scroll ke atas
            if (_scrollController.hasClients) {
              _scrollController.animateTo(
                0,
                duration: const Duration(milliseconds: 300),
                curve: Curves.easeOut,
              );
            }
          } else if (index == 2) {
            if (!isAuthenticated) {
              showGuestAccessBlockedSheet(
                context: context,
                featureName: 'Pustaka E-Book',
                description:
                    'Pengunjung hanya dapat menjelajahi Beranda dan Katalog. Masuk akun untuk membuka koleksi e-book PDF di Pustaka Anda.',
                onAuthenticated: () {
                  Navigator.of(context).pushReplacement(
                    MaterialPageRoute(builder: (_) => const LibraryScreen()),
                  );
                },
              );
              return;
            }
            // Pustaka
            Navigator.of(context).pushReplacement(
              MaterialPageRoute(builder: (_) => const LibraryScreen()),
            );
          } else if (index == 3) {
            if (!isAuthenticated) {
              showGuestAccessBlockedSheet(
                context: context,
                featureName: 'Akun Pelanggan',
                description:
                    'Pengunjung hanya dapat menjelajahi Beranda dan Katalog. Masuk akun untuk melihat profil dan riwayat transaksi Anda.',
                onAuthenticated: () {
                  Navigator.of(context).pushReplacement(
                    MaterialPageRoute(
                      builder: (_) => const ProfileTransactionsScreen(),
                    ),
                  );
                },
              );
              return;
            }
            // Akun & Transaksi
            Navigator.of(context).pushReplacement(
              MaterialPageRoute(
                builder: (_) => const ProfileTransactionsScreen(),
              ),
            );
          }
        },
      ),
    );
  }

  Widget _buildTwoColumnGrid(
    List<CatalogEbook> books, {
    required bool isAuthenticated,
    required Set<String> cartBookIds,
    required Set<String> ownedBookIds,
  }) {
    final rows = <Widget>[];
    for (var i = 0; i < books.length; i += 2) {
      if (i > 0) {
        rows.add(const SizedBox(height: 14));
      }
      final first = books[i];
      final second = (i + 1 < books.length) ? books[i + 1] : null;

      rows.add(
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Expanded(
              child: EbookCard(
                book: first,
                mode: CatalogViewMode.grid,
                isInCart: cartBookIds.contains(first.id),
                isOwned: ownedBookIds.contains(first.id),
                onTap: () => _navigateToDetail(first.id),
                onAddToCartTap: () =>
                    _handleAddToCart(first, isAuthenticated: isAuthenticated),
                onBuyTap: () =>
                    _handleBuyNow(first, isAuthenticated: isAuthenticated),
                onReadTap: () => _openOwnedBookReader(first),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: second != null
                  ? EbookCard(
                      book: second,
                      mode: CatalogViewMode.grid,
                      isInCart: cartBookIds.contains(second.id),
                      isOwned: ownedBookIds.contains(second.id),
                      onTap: () => _navigateToDetail(second.id),
                      onAddToCartTap: () => _handleAddToCart(
                        second,
                        isAuthenticated: isAuthenticated,
                      ),
                      onBuyTap: () => _handleBuyNow(
                        second,
                        isAuthenticated: isAuthenticated,
                      ),
                      onReadTap: () => _openOwnedBookReader(second),
                    )
                  : const SizedBox.shrink(),
            ),
          ],
        ),
      );
    }

    return Column(children: rows);
  }

  Widget _buildListColumn(
    List<CatalogEbook> books, {
    required bool isAuthenticated,
    required Set<String> cartBookIds,
    required Set<String> ownedBookIds,
  }) {
    return Column(
      children: [
        for (final book in books) ...[
          EbookCard(
            book: book,
            mode: CatalogViewMode.list,
            isInCart: cartBookIds.contains(book.id),
            isOwned: ownedBookIds.contains(book.id),
            onTap: () => _navigateToDetail(book.id),
            onAddToCartTap: () =>
                _handleAddToCart(book, isAuthenticated: isAuthenticated),
            onBuyTap: () =>
                _handleBuyNow(book, isAuthenticated: isAuthenticated),
            onReadTap: () => _openOwnedBookReader(book),
          ),
          const SizedBox(height: 12),
        ],
      ],
    );
  }
}
