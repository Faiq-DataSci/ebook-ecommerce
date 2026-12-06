import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../data/datasources/library_remote_datasource.dart';
import '../../data/datasources/reader_local_datasource.dart';
import '../../domain/entities/signed_url_entity.dart';
import '../../domain/usecases/get_signed_access_url_usecase.dart';
import 'library_provider.dart';

export 'library_provider.dart' show readerLocalDataSourceProvider;

class ReaderState {
  final String ebookId;
  final String title;
  final bool isLoading;
  final bool isRefreshing;
  final SignedUrlEntity? signedUrl;
  final bool isExpired;
  final bool isRevoked;
  final bool isUnauthenticated;
  final String? errorMessage;
  final int currentPage;
  final int totalPages;
  final double zoomLevel;
  final int? initialSavedPage;
  final bool showResumeNotice;

  const ReaderState({
    required this.ebookId,
    required this.title,
    this.isLoading = false,
    this.isRefreshing = false,
    this.signedUrl,
    this.isExpired = false,
    this.isRevoked = false,
    this.isUnauthenticated = false,
    this.errorMessage,
    this.currentPage = 1,
    this.totalPages = 48,
    this.zoomLevel = 1.0,
    this.initialSavedPage,
    this.showResumeNotice = false,
  });

  ReaderState copyWith({
    String? ebookId,
    String? title,
    bool? isLoading,
    bool? isRefreshing,
    SignedUrlEntity? signedUrl,
    bool? isExpired,
    bool? isRevoked,
    bool? isUnauthenticated,
    String? errorMessage,
    int? currentPage,
    int? totalPages,
    double? zoomLevel,
    int? initialSavedPage,
    bool? showResumeNotice,
  }) {
    return ReaderState(
      ebookId: ebookId ?? this.ebookId,
      title: title ?? this.title,
      isLoading: isLoading ?? this.isLoading,
      isRefreshing: isRefreshing ?? this.isRefreshing,
      signedUrl: signedUrl ?? this.signedUrl,
      isExpired: isExpired ?? this.isExpired,
      isRevoked: isRevoked ?? this.isRevoked,
      isUnauthenticated: isUnauthenticated ?? this.isUnauthenticated,
      errorMessage: errorMessage,
      currentPage: currentPage ?? this.currentPage,
      totalPages: totalPages ?? this.totalPages,
      zoomLevel: zoomLevel ?? this.zoomLevel,
      initialSavedPage: initialSavedPage ?? this.initialSavedPage,
      showResumeNotice: showResumeNotice ?? this.showResumeNotice,
    );
  }
}

class ReaderNotifier extends StateNotifier<ReaderState> {
  final GetSignedAccessUrlUseCase getSignedAccessUrlUseCase;
  final ReaderLocalDataSource? localDataSource;
  final void Function(int currentPage, int totalPages)? onProgressUpdated;

  ReaderNotifier({
    required this.getSignedAccessUrlUseCase,
    this.localDataSource,
    this.onProgressUpdated,
    required String ebookId,
    String title = 'E-Book Digital',
    int totalPages = 48,
    bool autoLoad = true,
  }) : super(
         ReaderState(
           ebookId: ebookId,
           title: title,
           totalPages: totalPages > 0 ? totalPages : 0,
           isLoading: autoLoad,
         ),
       ) {
    if (autoLoad) {
      loadAccessUrl();
    }
  }

  void _persistAndSyncProgress(int currentPage, {int? totalPages}) {
    final resolvedTotal = (totalPages != null && totalPages > 0)
        ? totalPages
        : state.totalPages;
    localDataSource?.saveLastPage(state.ebookId, currentPage);
    if (resolvedTotal > 0) {
      localDataSource?.saveTotalPages(state.ebookId, resolvedTotal);
    }
    onProgressUpdated?.call(currentPage, resolvedTotal);
  }

  /// Meminta signed URL awal dari backend (`GET /api/v1/ebooks/:id/access-url`)
  /// dan memulihkan halaman baca terakhir yang tersimpan (Resume Reading).
  Future<void> loadAccessUrl() async {
    state = state.copyWith(
      isLoading: true,
      errorMessage: null,
      isRevoked: false,
      isUnauthenticated: false,
    );
    try {
      final signedUrl = await getSignedAccessUrlUseCase(state.ebookId);
      final expired = signedUrl.isExpired;

      int? savedPage;
      int? savedTotalPages;
      if (localDataSource != null) {
        savedPage = await localDataSource!.getLastPage(state.ebookId);
        savedTotalPages = await localDataSource!.getTotalPages(state.ebookId);
      }
      final resolvedTotal = (savedTotalPages != null && savedTotalPages > 0)
          ? savedTotalPages
          : state.totalPages;
      final bool hasResume = savedPage != null && savedPage > 1;
      final resolvedPage = hasResume
          ? (resolvedTotal > 0 ? savedPage.clamp(1, resolvedTotal) : savedPage)
          : (resolvedTotal > 0
                ? state.currentPage.clamp(1, resolvedTotal)
                : state.currentPage);

      state = state.copyWith(
        isLoading: false,
        signedUrl: signedUrl,
        title: signedUrl.title.isNotEmpty ? signedUrl.title : state.title,
        isExpired: expired,
        totalPages: resolvedTotal,
        currentPage: resolvedPage,
        initialSavedPage: hasResume ? resolvedPage : null,
        showResumeNotice: hasResume,
      );
      if (!expired && resolvedTotal > 0) {
        _persistAndSyncProgress(resolvedPage, totalPages: resolvedTotal);
      } else if (!expired) {
        localDataSource?.saveLastPage(state.ebookId, resolvedPage);
        onProgressUpdated?.call(resolvedPage, resolvedTotal);
      }
    } on UnauthenticatedException catch (e) {
      state = state.copyWith(
        isLoading: false,
        isUnauthenticated: true,
        errorMessage: e.message,
      );
    } on EbookAccessDeniedException catch (e) {
      state = state.copyWith(
        isLoading: false,
        isRevoked: true,
        errorMessage: e.message,
      );
    } on SignedUrlGenerationFailedException catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: e.message);
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: e.toString().replaceFirst('Exception: ', ''),
      );
    }
  }

  /// Meminta signed URL baru ketika tautan lama kedaluwarsa (SignedUrlRecoveryBanner)
  Future<void> refreshSignedUrl() async {
    state = state.copyWith(isRefreshing: true, errorMessage: null);
    try {
      final signedUrl = await getSignedAccessUrlUseCase(state.ebookId);
      state = state.copyWith(
        isRefreshing: false,
        signedUrl: signedUrl,
        isExpired:
            false, // Reset status kedaluwarsa setelah dapat signed URL baru
        title: signedUrl.title.isNotEmpty ? signedUrl.title : state.title,
      );
    } on UnauthenticatedException catch (e) {
      state = state.copyWith(
        isRefreshing: false,
        isUnauthenticated: true,
        errorMessage: e.message,
      );
    } on EbookAccessDeniedException catch (e) {
      state = state.copyWith(
        isRefreshing: false,
        isRevoked: true,
        errorMessage: e.message,
      );
    } catch (e) {
      state = state.copyWith(
        isRefreshing: false,
        errorMessage: e.toString().replaceFirst('Exception: ', ''),
      );
    }
  }

  void simulateExpire() {
    state = state.copyWith(isExpired: true);
  }

  void simulateRevoke([String? message]) {
    state = state.copyWith(
      isRevoked: true,
      errorMessage:
          message ?? 'Hak akses e-book Anda telah dicabut oleh Administrator',
    );
  }

  void nextPage() {
    if (state.currentPage < state.totalPages) {
      final next = state.currentPage + 1;
      state = state.copyWith(currentPage: next);
      _persistAndSyncProgress(next);
    }
  }

  void previousPage() {
    if (state.currentPage > 1) {
      final prev = state.currentPage - 1;
      state = state.copyWith(currentPage: prev);
      _persistAndSyncProgress(prev);
    }
  }

  void goToPage(int page) {
    if (page >= 1 && page <= state.totalPages) {
      state = state.copyWith(currentPage: page);
      _persistAndSyncProgress(page);
    }
  }

  /// Menyesuaikan jumlah halaman dengan jumlah halaman PDF asli
  /// serta mencatat progres halaman aktif ke penyimpanan & Pustaka.
  void setTotalPages(int totalPages) {
    if (totalPages <= 0) return;
    final clampedPage = state.currentPage.clamp(1, totalPages);
    if (totalPages != state.totalPages || clampedPage != state.currentPage) {
      state = state.copyWith(
        totalPages: totalPages,
        currentPage: clampedPage,
      );
    }
    _persistAndSyncProgress(clampedPage, totalPages: totalPages);
  }

  /// Sinkronisasi nomor halaman saat pembaca PDF menggulir halaman.
  void setCurrentPage(int page) {
    if (page >= 1 && page <= state.totalPages && page != state.currentPage) {
      state = state.copyWith(currentPage: page);
      _persistAndSyncProgress(page);
    }
  }

  Future<void> resetProgressToBeginning() async {
    state = state.copyWith(currentPage: 1, showResumeNotice: false);
    await localDataSource?.saveLastPage(state.ebookId, 1);
    if (state.totalPages > 0) {
      await localDataSource?.saveTotalPages(state.ebookId, state.totalPages);
    }
    onProgressUpdated?.call(1, state.totalPages);
  }

  void dismissResumeNotice() {
    state = state.copyWith(showResumeNotice: false);
  }

  void zoomIn() {
    if (state.zoomLevel < 2.0) {
      state = state.copyWith(
        zoomLevel: (state.zoomLevel + 0.1).clamp(0.8, 2.0),
      );
    }
  }

  void zoomOut() {
    if (state.zoomLevel > 0.8) {
      state = state.copyWith(
        zoomLevel: (state.zoomLevel - 0.1).clamp(0.8, 2.0),
      );
    }
  }

  void resetZoom() {
    state = state.copyWith(zoomLevel: 1.0);
  }
}

class ReaderParams {
  final String ebookId;
  final String title;
  final int totalPages;

  const ReaderParams({
    required this.ebookId,
    this.title = 'E-Book Digital',
    this.totalPages = 48,
  });

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ReaderParams &&
          runtimeType == other.runtimeType &&
          ebookId == other.ebookId;

  @override
  int get hashCode => ebookId.hashCode;
}

final readerNotifierProvider =
    StateNotifierProvider.family<ReaderNotifier, ReaderState, ReaderParams>((
      ref,
      params,
    ) {
      final useCase = ref.watch(getSignedAccessUrlUseCaseProvider);
      final localDataSource = ref.watch(readerLocalDataSourceProvider);
      return ReaderNotifier(
        getSignedAccessUrlUseCase: useCase,
        localDataSource: localDataSource,
        onProgressUpdated: (currentPage, totalPages) {
          ref
              .read(libraryProvider.notifier)
              .updateReadingProgress(
                ebookId: params.ebookId,
                currentPage: currentPage,
                totalPages: totalPages,
              );
        },
        ebookId: params.ebookId,
        title: params.title,
        totalPages: params.totalPages,
      );
    });
