import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/network/dio_client.dart';
import '../../data/datasources/catalog_remote_datasource.dart';
import '../../data/repositories/catalog_repository_impl.dart';
import '../../domain/entities/catalog_category.dart';
import '../../domain/entities/catalog_ebook.dart';
import '../../domain/entities/catalog_failure.dart';
import '../../domain/entities/catalog_filter.dart';
import '../../domain/repositories/catalog_repository.dart';

enum CatalogViewMode { grid, list }

enum CatalogStatus { initial, loading, loaded, empty, error }

class CatalogState {
  final CatalogStatus status;
  final List<CatalogEbook> ebooks;
  final List<CatalogCategory> categories;
  final CatalogFilter filter;
  final int page;
  final int totalCount;
  final bool hasMore;
  final bool isLoadingMore;
  final String? loadMoreError;
  final String? errorMessage;
  final CatalogViewMode viewMode;

  const CatalogState({
    this.status = CatalogStatus.initial,
    this.ebooks = const [],
    this.categories = const [],
    this.filter = const CatalogFilter(),
    this.page = 1,
    this.totalCount = 0,
    this.hasMore = false,
    this.isLoadingMore = false,
    this.loadMoreError,
    this.errorMessage,
    this.viewMode = CatalogViewMode.grid,
  });

  /// Menunjukkan apakah hasil pencarian/filter kosong saat katalog induk ada isinya.
  bool get isNoResult =>
      status == CatalogStatus.loaded &&
      ebooks.isEmpty &&
      (filter.hasActiveFilters || filter.hasSearchQuery);

  CatalogState copyWith({
    CatalogStatus? status,
    List<CatalogEbook>? ebooks,
    List<CatalogCategory>? categories,
    CatalogFilter? filter,
    int? page,
    int? totalCount,
    bool? hasMore,
    bool? isLoadingMore,
    String? loadMoreError,
    bool clearLoadMoreError = false,
    String? errorMessage,
    bool clearErrorMessage = false,
    CatalogViewMode? viewMode,
  }) {
    return CatalogState(
      status: status ?? this.status,
      ebooks: ebooks ?? this.ebooks,
      categories: categories ?? this.categories,
      filter: filter ?? this.filter,
      page: page ?? this.page,
      totalCount: totalCount ?? this.totalCount,
      hasMore: hasMore ?? this.hasMore,
      isLoadingMore: isLoadingMore ?? this.isLoadingMore,
      loadMoreError: clearLoadMoreError
          ? null
          : (loadMoreError ?? this.loadMoreError),
      errorMessage: clearErrorMessage
          ? null
          : (errorMessage ?? this.errorMessage),
      viewMode: viewMode ?? this.viewMode,
    );
  }
}

// ---------------------------------------------------------------------------
// Dependency Injection Providers
// ---------------------------------------------------------------------------

final catalogRemoteDataSourceProvider = Provider<CatalogRemoteDataSource>((
  ref,
) {
  final dio = ref.watch(dioClientProvider);
  return CatalogRemoteDataSourceImpl(dio: dio);
});

final catalogRepositoryProvider = Provider<CatalogRepository>((ref) {
  final remote = ref.watch(catalogRemoteDataSourceProvider);
  return CatalogRepositoryImpl(remoteDataSource: remote);
});

// ---------------------------------------------------------------------------
// State Notifier & Controller
// ---------------------------------------------------------------------------

class CatalogNotifier extends StateNotifier<CatalogState> {
  final CatalogRepository repository;

  CatalogNotifier({required this.repository}) : super(const CatalogState()) {
    loadInitial();
  }

  /// Memuat ulang katalog dari halaman awal (pull-to-refresh)
  Future<void> refresh() async {
    await loadInitial();
  }

  /// Memuat kategori dan halaman pertama e-book
  Future<void> loadInitial() async {
    state = state.copyWith(
      status: CatalogStatus.loading,
      clearErrorMessage: true,
      page: 1,
    );

    try {
      final categories = await repository.getCategories();
      final catalogPage = await repository.getEbooks(
        filter: state.filter,
        page: 1,
        limit: 10,
      );

      if (!mounted) return;
      final nextStatus =
          catalogPage.total == 0 &&
              !state.filter.hasActiveFilters &&
              !state.filter.hasSearchQuery
          ? CatalogStatus.empty
          : CatalogStatus.loaded;

      state = state.copyWith(
        status: nextStatus,
        categories: categories,
        ebooks: catalogPage.items,
        page: catalogPage.page,
        totalCount: catalogPage.total,
        hasMore: catalogPage.hasMore,
        clearErrorMessage: true,
      );
    } on CatalogFailure catch (e) {
      if (!mounted) return;
      state = state.copyWith(
        status: CatalogStatus.error,
        errorMessage: e.message,
      );
    } catch (_) {
      if (!mounted) return;
      state = state.copyWith(
        status: CatalogStatus.error,
        errorMessage: 'Katalog gagal dimuat. Periksa koneksi dan coba lagi.',
      );
    }
  }

  /// Memperbarui kata kunci pencarian (FR-C04)
  Future<void> setSearchQuery(String query) async {
    if (state.filter.searchQuery == query) return;
    final newFilter = state.filter.copyWith(searchQuery: query);
    await _applyFilterInternal(newFilter);
  }

  /// Memilih kategori lewat pill horizontal atau modal
  Future<void> selectCategory(
    String? categoryId, [
    String? categoryName,
  ]) async {
    final cleanId = (categoryId == null || categoryId == 'semua')
        ? null
        : categoryId;
    final newFilter = state.filter.copyWith(
      categoryId: cleanId,
      clearCategoryId: cleanId == null,
      categoryName: categoryName,
      clearCategoryName: cleanId == null,
    );
    await _applyFilterInternal(newFilter);
  }

  Future<void> removeCategoryFilter() async {
    final newFilter = state.filter.copyWith(
      clearCategoryId: true,
      clearCategoryName: true,
    );
    await _applyFilterInternal(newFilter);
  }

  Future<void> removeAuthorFilter() async {
    final newFilter = state.filter.copyWith(clearAuthor: true);
    await _applyFilterInternal(newFilter);
  }

  Future<void> removePriceFilter() async {
    final newFilter = state.filter.copyWith(
      clearMinPrice: true,
      clearMaxPrice: true,
    );
    await _applyFilterInternal(newFilter);
  }

  Future<void> removeRatingFilter() async {
    final newFilter = state.filter.copyWith(clearMinRating: true);
    await _applyFilterInternal(newFilter);
  }

  Future<void> applyFilter(CatalogFilter filter) async {
    await _applyFilterInternal(filter);
  }

  Future<void> setSortOption(CatalogSortOption sort) async {
    if (state.filter.sort == sort) return;
    final newFilter = state.filter.copyWith(sort: sort);
    await _applyFilterInternal(newFilter);
  }

  void setViewMode(CatalogViewMode mode) {
    state = state.copyWith(viewMode: mode);
  }

  void toggleViewMode() {
    state = state.copyWith(
      viewMode: state.viewMode == CatalogViewMode.grid
          ? CatalogViewMode.list
          : CatalogViewMode.grid,
    );
  }

  Future<void> resetFiltersOnly() async {
    final newFilter = state.filter.resetFiltersOnly();
    await _applyFilterInternal(newFilter);
  }

  Future<void> resetAll() async {
    final newFilter = state.filter.resetAll();
    await _applyFilterInternal(newFilter);
  }

  Future<void> loadMore() async {
    if (state.isLoadingMore ||
        !state.hasMore ||
        state.status != CatalogStatus.loaded) {
      return;
    }

    state = state.copyWith(isLoadingMore: true, clearLoadMoreError: true);

    try {
      final nextPage = state.page + 1;
      final catalogPage = await repository.getEbooks(
        filter: state.filter,
        page: nextPage,
        limit: 10,
      );

      if (!mounted) return;
      final combined = List<CatalogEbook>.from(state.ebooks)
        ..addAll(catalogPage.items);

      state = state.copyWith(
        ebooks: combined,
        page: catalogPage.page,
        totalCount: catalogPage.total,
        hasMore: catalogPage.hasMore,
        isLoadingMore: false,
        clearLoadMoreError: true,
      );
    } catch (_) {
      if (!mounted) return;
      state = state.copyWith(
        isLoadingMore: false,
        loadMoreError: 'Gagal memuat halaman berikutnya.',
      );
    }
  }

  Future<void> _applyFilterInternal(CatalogFilter newFilter) async {
    state = state.copyWith(
      filter: newFilter,
      status: CatalogStatus.loading,
      page: 1,
      clearErrorMessage: true,
    );

    try {
      final catalogPage = await repository.getEbooks(
        filter: newFilter,
        page: 1,
        limit: 10,
      );

      if (!mounted) return;
      state = state.copyWith(
        status: CatalogStatus.loaded,
        ebooks: catalogPage.items,
        page: catalogPage.page,
        totalCount: catalogPage.total,
        hasMore: catalogPage.hasMore,
        clearErrorMessage: true,
      );
    } on CatalogFailure catch (e) {
      if (!mounted) return;
      state = state.copyWith(
        status: CatalogStatus.error,
        errorMessage: e.message,
      );
    } catch (_) {
      if (!mounted) return;
      state = state.copyWith(
        status: CatalogStatus.error,
        errorMessage: 'Gagal menyaring katalog. Silakan coba lagi.',
      );
    }
  }
}

final catalogProvider = StateNotifierProvider<CatalogNotifier, CatalogState>((
  ref,
) {
  final repo = ref.watch(catalogRepositoryProvider);
  return CatalogNotifier(repository: repo);
});

final ebookDetailProvider = FutureProvider.family<CatalogEbook, String>((
  ref,
  ebookId,
) async {
  final repo = ref.watch(catalogRepositoryProvider);
  return repo.getEbookById(ebookId);
});
