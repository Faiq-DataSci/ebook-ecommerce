import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/network/dio_client.dart';
import '../../../catalog/domain/entities/catalog_filter.dart';
import '../../../catalog/domain/repositories/catalog_repository.dart';
import '../../../catalog/presentation/providers/catalog_provider.dart';
import '../../data/datasources/recommendation_remote_datasource.dart';
import '../../data/repositories/recommendation_repository_impl.dart';
import '../../domain/models/category.dart';
import '../../domain/models/ebook.dart';
import '../../domain/repositories/recommendation_repository.dart';

/// UI loading/data states required by `mobile/AGENTS.md`.
enum HomeLoadStatus { loaded, loading, empty, error }

/// Immutable state for `Beranda Mobile (Neubrutalism)`.
/// Seluruh data operasional bersumber dari backend REST API tanpa dummy data.
class HomeState {
  final HomeLoadStatus status;
  final String searchQuery;
  final String selectedCategoryId;
  final int selectedNavIndex;
  final List<Category> categories;
  final Ebook? featuredRecommendedBook;
  final List<Ebook> latestReleases;
  final String? errorMessage;

  const HomeState({
    this.status = HomeLoadStatus.loading,
    this.searchQuery = '',
    this.selectedCategoryId = 'semua',
    this.selectedNavIndex = 0,
    this.categories = const <Category>[Category(id: 'semua', label: 'Semua')],
    this.featuredRecommendedBook,
    this.latestReleases = const <Ebook>[],
    this.errorMessage,
  });

  bool get isFeaturedVisible {
    final featured = featuredRecommendedBook;
    if (featured == null) return false;
    final query = searchQuery.trim().toLowerCase();
    final matchesCategory =
        selectedCategoryId == 'semua' ||
        _matchesCategory(featured.category, selectedCategoryId, categories);
    final matchesQuery =
        query.isEmpty ||
        featured.title.toLowerCase().contains(query) ||
        featured.author.toLowerCase().contains(query) ||
        featured.badgeLabel.toLowerCase().contains(query);
    return matchesCategory && matchesQuery;
  }

  List<Ebook> get filteredLatestReleases {
    final query = searchQuery.trim().toLowerCase();
    return latestReleases.where((book) {
      final matchesCategory =
          selectedCategoryId == 'semua' ||
          _matchesCategory(book.category, selectedCategoryId, categories);
      final matchesQuery =
          query.isEmpty ||
          book.title.toLowerCase().contains(query) ||
          book.author.toLowerCase().contains(query) ||
          book.badgeLabel.toLowerCase().contains(query);
      return matchesCategory && matchesQuery;
    }).toList();
  }

  static bool _matchesCategory(
    String bookCategory,
    String selectedId,
    List<Category> availableCategories,
  ) {
    final selected = availableCategories
        .where((c) => c.id == selectedId)
        .firstOrNull;
    if (selected == null) return true;
    return bookCategory.toLowerCase() == selected.label.toLowerCase();
  }

  HomeState copyWith({
    HomeLoadStatus? status,
    String? searchQuery,
    String? selectedCategoryId,
    int? selectedNavIndex,
    List<Category>? categories,
    Ebook? featuredRecommendedBook,
    bool clearFeaturedBook = false,
    List<Ebook>? latestReleases,
    String? errorMessage,
    bool clearErrorMessage = false,
  }) {
    return HomeState(
      status: status ?? this.status,
      searchQuery: searchQuery ?? this.searchQuery,
      selectedCategoryId: selectedCategoryId ?? this.selectedCategoryId,
      selectedNavIndex: selectedNavIndex ?? this.selectedNavIndex,
      categories: categories ?? this.categories,
      featuredRecommendedBook: clearFeaturedBook
          ? null
          : (featuredRecommendedBook ?? this.featuredRecommendedBook),
      latestReleases: latestReleases ?? this.latestReleases,
      errorMessage: clearErrorMessage
          ? null
          : (errorMessage ?? this.errorMessage),
    );
  }
}

class HomeNotifier extends StateNotifier<HomeState> {
  final CatalogRepository catalogRepository;
  final RecommendationRepository recommendationRepository;

  HomeNotifier({
    required this.catalogRepository,
    required this.recommendationRepository,
    bool autoLoad = true,
  }) : super(const HomeState()) {
    if (autoLoad) {
      loadHomeData();
    }
  }

  /// Memuat kategori, rilisan e-book terbaru, dan e-book rekomendasi terbaik dari backend.
  Future<void> loadHomeData() async {
    state = state.copyWith(
      status: HomeLoadStatus.loading,
      clearErrorMessage: true,
    );

    try {
      final results = await Future.wait<dynamic>([
        catalogRepository.getCategories(),
        catalogRepository.getEbooks(
          filter: const CatalogFilter(),
          page: 1,
          limit: 10,
        ),
        recommendationRepository
            .getFeaturedBestEbook()
            .then<Ebook?>((v) => v)
            .catchError((_) => null),
      ]);

      if (!mounted) return;

      final remoteCategories = results[0] as List;
      final remotePage = results[1];
      final featuredBook = results[2] as Ebook?;

      final mappedCategories = <Category>[
        const Category(id: 'semua', label: 'Semua'),
        ...remoteCategories.map((c) => Category(id: c.id, label: c.name)),
      ];

      final mappedBooks = (remotePage.items as List).map<Ebook>((item) {
        final catName = (item.categoryName as String?) ?? 'Umum';
        return Ebook(
          id: item.id as String,
          title: item.title as String,
          author: item.author as String,
          categoryId: item.categoryId as String?,
          category: catName,
          badgeLabel: catName.toUpperCase(),
          coverAsset: (item.coverUrl as String?) ?? '',
          price: item.price as int,
          rating: item.ratingAvg as double,
          salesCount: item.salesCount as int,
          pageCount: item.pageCount as int?,
          publishedYear: item.publishedYear as int?,
          description: item.description as String?,
        );
      }).toList();

      state = state.copyWith(
        status: (mappedBooks.isEmpty && featuredBook == null)
            ? HomeLoadStatus.empty
            : HomeLoadStatus.loaded,
        categories: mappedCategories,
        featuredRecommendedBook: featuredBook,
        clearFeaturedBook: featuredBook == null,
        latestReleases: mappedBooks,
        clearErrorMessage: true,
      );
    } catch (_) {
      if (!mounted) return;
      state = state.copyWith(
        status: HomeLoadStatus.error,
        errorMessage:
            'Gagal memuat katalog dari server. Periksa koneksi internet dan coba lagi.',
      );
    }
  }

  /// Memuat ulang seluruh data beranda (pull-to-refresh / app resume).
  Future<void> refresh() async {
    await loadHomeData();
  }

  void updateSearchQuery(String query) {
    state = state.copyWith(searchQuery: query);
  }

  void selectCategory(String categoryId) {
    state = state.copyWith(selectedCategoryId: categoryId);
  }

  void resetFilters() {
    state = state.copyWith(searchQuery: '', selectedCategoryId: 'semua');
  }

  void selectNavIndex(int index) {
    state = state.copyWith(selectedNavIndex: index);
  }

  Future<void> retryLoad() async {
    state = state.copyWith(
      searchQuery: '',
      selectedCategoryId: 'semua',
      clearErrorMessage: true,
    );
    await loadHomeData();
  }
}

final recommendationRemoteDataSourceProvider =
    Provider<RecommendationRemoteDataSource>((ref) {
      final dio = ref.watch(dioClientProvider);
      return RecommendationRemoteDataSourceImpl(dio: dio);
    });

final recommendationRepositoryProvider = Provider<RecommendationRepository>((
  ref,
) {
  final remoteDs = ref.watch(recommendationRemoteDataSourceProvider);
  return RecommendationRepositoryImpl(remoteDataSource: remoteDs);
});

final homeProvider = StateNotifierProvider<HomeNotifier, HomeState>((ref) {
  final catalogRepo = ref.watch(catalogRepositoryProvider);
  final recommendationRepo = ref.watch(recommendationRepositoryProvider);
  return HomeNotifier(
    catalogRepository: catalogRepo,
    recommendationRepository: recommendationRepo,
  );
});
