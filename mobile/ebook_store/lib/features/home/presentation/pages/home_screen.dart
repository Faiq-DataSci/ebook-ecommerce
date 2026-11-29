import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';
import '../../../auth/presentation/providers/auth_provider.dart';
import '../../../cart/domain/entities/cart_item.dart';
import '../../../cart/presentation/pages/cart_screen.dart';
import '../../../cart/presentation/providers/cart_provider.dart';
import '../../../catalog/presentation/pages/catalog_screen.dart';
import '../../../catalog/presentation/pages/ebook_detail_screen.dart';
import '../../../library/presentation/pages/library_screen.dart';
import '../../../profile_transactions/presentation/pages/profile_transactions_screen.dart';
import '../../../recommendations/presentation/pages/best_recommendations_screen.dart';
import '../../domain/models/ebook.dart';
import '../providers/home_provider.dart';
import '../widgets/book_card.dart';
import '../widgets/category_section.dart';
import '../widgets/featured_books_section.dart';
import '../widgets/home_banner.dart';
import '../widgets/home_bottom_navigation.dart';
import '../widgets/home_header.dart';
import '../widgets/home_search_bar.dart';
import '../widgets/section_header.dart';

/// Main Homepage Screen (`Beranda Mobile - Neubrutalism`, `design.md §8.3`).
class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  late final TextEditingController _searchController;

  @override
  void initState() {
    super.initState();
    _searchController = TextEditingController();
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  void _showNeubrutalistSnackBar(NbPalette palette, String message) {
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
            color: palette.yellow,
            borderColor: palette.ink,
            borderWidth: AppTheme.borderDefault,
            shadowOffset: 3,
          ),
          child: Row(
            children: <Widget>[
              const Icon(
                Icons.check_box_outlined,
                size: 18,
                color: AppColors.nbBlack,
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  message,
                  style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 12),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _openBookDetail(String ebookId) {
    Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => EbookDetailScreen(ebookId: ebookId)),
    );
  }

  void _addBookToCart(NbPalette palette, Ebook book) {
    ref
        .read(cartProvider.notifier)
        .addItem(
          CartItem(
            id: book.id,
            title: book.title,
            author: book.author,
            pageCount: book.pageCount ?? 0,
            category: book.category,
            coverUrl: book.coverAsset.isNotEmpty ? book.coverAsset : null,
            price: book.price,
            ratingAvg: book.rating,
          ),
        );
    _showNeubrutalistSnackBar(
      palette,
      '${book.title} ditambahkan ke keranjang.',
    );
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(homeProvider);
    final notifier = ref.read(homeProvider.notifier);
    final authState = ref.watch(authNotifierProvider);
    final cartCount = ref.watch(cartProvider).totalItemsCount;
    const palette = NbPalette(isDark: false);

    final greetingName =
        (authState.user?.fullName != null &&
            authState.user!.fullName.trim().isNotEmpty)
        ? authState.user!.fullName.trim()
        : 'Pengunjung';

    if (_searchController.text != state.searchQuery) {
      _searchController.value = TextEditingValue(
        text: state.searchQuery,
        selection: TextSelection.collapsed(offset: state.searchQuery.length),
      );
    }

    return PopScope(
      canPop: state.selectedNavIndex == 0,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && state.selectedNavIndex != 0) {
          notifier.selectNavIndex(0);
        }
      },
      child: Scaffold(
        backgroundColor: palette.background,
        body: SafeArea(
          bottom: false,
          child: Column(
            children: <Widget>[
              HomeHeader(
                palette: palette,
                cartCount: cartCount,
                onCartTap: () {
                  Navigator.of(
                    context,
                  ).push(MaterialPageRoute(builder: (_) => const CartScreen()));
                },
                onProfileTap: () {
                  notifier.selectNavIndex(3);
                },
              ),
              if (state.selectedNavIndex == 1)
                const Expanded(child: CatalogScreen(isEmbedded: true))
              else if (state.selectedNavIndex == 2)
                const Expanded(child: LibraryScreen(isEmbedded: true))
              else if (state.selectedNavIndex == 3)
                const Expanded(
                  child: ProfileTransactionsScreen(isEmbedded: true),
                )
              else
                Expanded(
                  child: RefreshIndicator(
                    color: AppColors.nbBlack,
                    backgroundColor: AppColors.nbYellow,
                    onRefresh: notifier.refresh,
                    child: SingleChildScrollView(
                      key: const Key('home_scroll_view'),
                      physics: const AlwaysScrollableScrollPhysics(),
                      padding: const EdgeInsets.fromLTRB(
                        AppTheme.marginMobile,
                        16,
                        AppTheme.marginMobile,
                        24,
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: <Widget>[
                          _buildGreetingSection(palette, greetingName),
                          const SizedBox(height: 16),
                          HomeSearchBar(
                            palette: palette,
                            controller: _searchController,
                            onChanged: notifier.updateSearchQuery,
                            onClear: () {
                              _searchController.clear();
                              notifier.resetFilters();
                            },
                            onFilterTap: () => notifier.selectNavIndex(1),
                          ),
                          const SizedBox(height: 20),
                          if (state.status == HomeLoadStatus.loading)
                            _buildLoadingState(palette)
                          else if (state.status == HomeLoadStatus.error)
                            _buildErrorState(
                              palette: palette,
                              message:
                                  state.errorMessage ??
                                  'Gagal memuat katalog dari server.',
                              onRetry: notifier.retryLoad,
                            )
                          else if (state.status == HomeLoadStatus.empty ||
                              (state.filteredLatestReleases.isEmpty &&
                                  !state.isFeaturedVisible))
                            _buildEmptyState(
                              palette: palette,
                              onReset: () {
                                _searchController.clear();
                                notifier.retryLoad();
                              },
                            )
                          else ...<Widget>[
                            HomeBanner(
                              palette: palette,
                              onExploreRecommendationsTap: () {
                                Navigator.of(context).push(
                                  MaterialPageRoute(
                                    builder: (_) =>
                                        const BestRecommendationsScreen(),
                                  ),
                                );
                              },
                            ),
                            const SizedBox(height: 20),
                            CategorySection(
                              categories: state.categories,
                              selectedCategoryId: state.selectedCategoryId,
                              palette: palette,
                              onSelectCategory: notifier.selectCategory,
                            ),
                            if (state.isFeaturedVisible &&
                                state.featuredRecommendedBook !=
                                    null) ...<Widget>[
                              const SizedBox(height: 24),
                              FeaturedBooksSection(
                                book: state.featuredRecommendedBook!,
                                palette: palette,
                                onDetailTap: () => _openBookDetail(
                                  state.featuredRecommendedBook!.id,
                                ),
                                onAddToCartTap: () => _addBookToCart(
                                  palette,
                                  state.featuredRecommendedBook!,
                                ),
                                onSeeAllTap: () {
                                  Navigator.of(context).push(
                                    MaterialPageRoute(
                                      builder: (_) =>
                                          const BestRecommendationsScreen(),
                                    ),
                                  );
                                },
                              ),
                            ],
                            const SizedBox(height: 24),
                            _buildLatestReleasesSection(
                              palette: palette,
                              books: state.filteredLatestReleases,
                              onAddBookToCart: (book) =>
                                  _addBookToCart(palette, book),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
        bottomNavigationBar: HomeBottomNavigation(
          currentIndex: state.selectedNavIndex,
          palette: palette,
          onTap: notifier.selectNavIndex,
        ),
      ),
    );
  }

  Widget _buildGreetingSection(NbPalette palette, String greetingName) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        Text(
          'Halo, $greetingName',
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: AppTheme.headlineMdMobile(palette.textPrimary),
        ),
        const SizedBox(height: 2),
        Text(
          'Temukan e-book pilihan dari katalog resmi BUKUKITA.',
          style: AppTheme.bodySm(palette.textMuted, fontSize: 14),
        ),
      ],
    );
  }

  Widget _buildLatestReleasesSection({
    required NbPalette palette,
    required List<Ebook> books,
    required ValueChanged<Ebook> onAddBookToCart,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        SectionHeader(
          title: 'Rilisan Terbaru',
          palette: palette,
          actionLabel: 'Lihat Semua',
          onActionTap: () {
            ref.read(homeProvider.notifier).selectNavIndex(1);
          },
        ),
        const SizedBox(height: 12),
        if (books.isEmpty)
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(14),
            decoration: AppTheme.brutalBox(
              color: palette.surface,
              borderColor: palette.ink,
              borderWidth: AppTheme.borderDefault,
              shadowOffset: 3,
            ),
            child: Text(
              'Belum ada rilisan terbaru pada kategori ini.',
              style: AppTheme.bodySm(palette.textMuted, fontSize: 13),
            ),
          )
        else
          _buildTwoColumnGrid(
            palette: palette,
            books: books,
            onAddBookToCart: onAddBookToCart,
          ),
      ],
    );
  }

  Widget _buildTwoColumnGrid({
    required NbPalette palette,
    required List<Ebook> books,
    required ValueChanged<Ebook> onAddBookToCart,
  }) {
    final rows = <Widget>[];
    for (int i = 0; i < books.length; i += 2) {
      if (i > 0) {
        rows.add(const SizedBox(height: 12));
      }
      final first = books[i];
      final second = (i + 1 < books.length) ? books[i + 1] : null;
      rows.add(
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Expanded(
              child: BookCard(
                book: first,
                palette: palette,
                onCardTap: () => _openBookDetail(first.id),
                onAddToCartTap: () => onAddBookToCart(first),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: second != null
                  ? BookCard(
                      book: second,
                      palette: palette,
                      onCardTap: () => _openBookDetail(second.id),
                      onAddToCartTap: () => onAddBookToCart(second),
                    )
                  : const SizedBox.shrink(),
            ),
          ],
        ),
      );
    }
    return Column(children: rows);
  }

  Widget _buildLoadingState(NbPalette palette) {
    return Container(
      key: const Key('home_loading_state'),
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: AppTheme.brutalBox(
        color: palette.surface,
        borderColor: palette.ink,
        borderWidth: AppTheme.borderDefault,
        shadowOffset: 4,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
            decoration: AppTheme.brutalBox(
              color: palette.yellow,
              borderColor: palette.ink,
              borderWidth: AppTheme.borderThin,
              shadowOffset: 1,
            ),
            child: Text(
              'MEMUAT DATA...',
              style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 11),
            ),
          ),
          const SizedBox(height: 12),
          Text(
            'Menyinkronkan katalog e-book...',
            style: AppTheme.labelMd(palette.textPrimary),
          ),
          const SizedBox(height: 12),
          LinearProgressIndicator(
            backgroundColor: palette.mutedSurface,
            color: palette.ink,
            minHeight: 8,
          ),
        ],
      ),
    );
  }

  Widget _buildEmptyState({
    required NbPalette palette,
    required VoidCallback onReset,
  }) {
    return Container(
      key: const Key('home_empty_state'),
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: AppTheme.brutalBox(
        color: palette.surface,
        borderColor: palette.ink,
        borderWidth: AppTheme.borderDefault,
        shadowOffset: 4,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
            decoration: AppTheme.brutalBox(
              color: palette.blue,
              borderColor: palette.ink,
              borderWidth: AppTheme.borderThin,
              shadowOffset: 1,
            ),
            child: Text(
              'TIDAK ADA HASIL',
              style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 11),
            ),
          ),
          const SizedBox(height: 10),
          Text(
            'Belum ada e-book yang sesuai dengan pencarian atau kategori saat ini.',
            style: AppTheme.bodySm(palette.textPrimary, fontSize: 13),
          ),
          const SizedBox(height: 14),
          InkWell(
            key: const Key('home_empty_reset_button'),
            onTap: onReset,
            child: Container(
              height: 44,
              padding: const EdgeInsets.symmetric(horizontal: 14),
              alignment: Alignment.center,
              decoration: AppTheme.brutalBox(
                color: palette.yellow,
                borderColor: palette.ink,
                borderWidth: AppTheme.borderDefault,
                shadowOffset: 2,
              ),
              child: Text(
                'MUAT ULANG BERANDA',
                style: AppTheme.labelMd(AppColors.nbBlack),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildErrorState({
    required NbPalette palette,
    required String message,
    required VoidCallback onRetry,
  }) {
    return Container(
      key: const Key('home_error_state'),
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: AppTheme.brutalBox(
        color: palette.surface,
        borderColor: palette.ink,
        borderWidth: AppTheme.borderDefault,
        shadowOffset: 4,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
            decoration: AppTheme.brutalBox(
              color: palette.pink,
              borderColor: palette.ink,
              borderWidth: AppTheme.borderThin,
              shadowOffset: 1,
            ),
            child: Text(
              'GAGAL MEMUAT DATA',
              style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 11),
            ),
          ),
          const SizedBox(height: 10),
          Text(
            message,
            style: AppTheme.bodySm(palette.textPrimary, fontSize: 13),
          ),
          const SizedBox(height: 14),
          InkWell(
            key: const Key('home_error_retry_button'),
            onTap: onRetry,
            child: Container(
              height: 44,
              padding: const EdgeInsets.symmetric(horizontal: 14),
              alignment: Alignment.center,
              decoration: AppTheme.brutalBox(
                color: palette.yellow,
                borderColor: palette.ink,
                borderWidth: AppTheme.borderDefault,
                shadowOffset: 2,
              ),
              child: Text(
                'COBA LAGI',
                style: AppTheme.labelMd(AppColors.nbBlack),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
