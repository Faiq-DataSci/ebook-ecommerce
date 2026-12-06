import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/network/dio_client.dart';
import '../../data/datasources/review_remote_datasource.dart';
import '../../data/repositories/review_repository_impl.dart';
import '../../domain/entities/ebook_review.dart';
import '../../domain/repositories/review_repository.dart';

enum ReviewLoadStatus { loading, ready, error }

enum ReviewFilterOption { all, fiveStars, fourStars, verified }

enum ReviewSortOption { newest, highest, lowest }

final reviewRemoteDataSourceProvider = Provider<ReviewRemoteDataSource>((ref) {
  return ReviewRemoteDataSourceImpl(dio: ref.watch(dioClientProvider));
});

final reviewRepositoryProvider = Provider<ReviewRepository>((ref) {
  return ReviewRepositoryImpl(
    remoteDataSource: ref.watch(reviewRemoteDataSourceProvider),
  );
});

class EbookReviewsState {
  final ReviewLoadStatus status;
  final EbookReviewSummary summary;
  final List<EbookReview> items;
  final ReviewFilterOption filter;
  final ReviewSortOption sort;
  final String? errorMessage;
  final bool isSubmitting;
  final bool isDeleting;

  const EbookReviewsState({
    this.status = ReviewLoadStatus.loading,
    this.summary = EbookReviewSummary.empty,
    this.items = const <EbookReview>[],
    this.filter = ReviewFilterOption.all,
    this.sort = ReviewSortOption.newest,
    this.errorMessage,
    this.isSubmitting = false,
    this.isDeleting = false,
  });

  bool get isLoading => status == ReviewLoadStatus.loading;
  bool get hasError => status == ReviewLoadStatus.error;

  EbookReview? findUserReview(String? userId) {
    if (userId == null || userId.isEmpty) return null;
    for (final item in items) {
      if (item.userId == userId) return item;
    }
    return null;
  }

  List<EbookReview> get visibleItems {
    final filtered = items.where((rev) {
      switch (filter) {
        case ReviewFilterOption.fiveStars:
          return rev.rating == 5;
        case ReviewFilterOption.fourStars:
          return rev.rating == 4;
        case ReviewFilterOption.verified:
          return rev.isVerifiedPurchase;
        case ReviewFilterOption.all:
          return true;
      }
    }).toList();

    filtered.sort((a, b) {
      if (sort == ReviewSortOption.highest && b.rating != a.rating) {
        return b.rating.compareTo(a.rating);
      }
      if (sort == ReviewSortOption.lowest && a.rating != b.rating) {
        return a.rating.compareTo(b.rating);
      }
      return b.updatedAt.compareTo(a.updatedAt);
    });
    return filtered;
  }

  EbookReviewsState copyWith({
    ReviewLoadStatus? status,
    EbookReviewSummary? summary,
    List<EbookReview>? items,
    ReviewFilterOption? filter,
    ReviewSortOption? sort,
    String? errorMessage,
    bool clearError = false,
    bool? isSubmitting,
    bool? isDeleting,
  }) {
    return EbookReviewsState(
      status: status ?? this.status,
      summary: summary ?? this.summary,
      items: items ?? this.items,
      filter: filter ?? this.filter,
      sort: sort ?? this.sort,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
      isSubmitting: isSubmitting ?? this.isSubmitting,
      isDeleting: isDeleting ?? this.isDeleting,
    );
  }
}

class EbookReviewsNotifier extends StateNotifier<EbookReviewsState> {
  final ReviewRepository _repository;
  final String ebookId;

  EbookReviewsNotifier(this._repository, {required this.ebookId})
    : super(const EbookReviewsState()) {
    loadReviews();
  }

  Future<void> loadReviews() async {
    state = state.copyWith(status: ReviewLoadStatus.loading, clearError: true);
    try {
      final data = await _repository.getEbookReviews(ebookId);
      if (!mounted) return;
      state = state.copyWith(
        status: ReviewLoadStatus.ready,
        summary: data.summary,
        items: data.items,
        clearError: true,
      );
    } on ReviewFailure catch (e) {
      if (!mounted) return;
      state = state.copyWith(
        status: ReviewLoadStatus.error,
        errorMessage: e.message,
      );
    } catch (_) {
      if (!mounted) return;
      state = state.copyWith(
        status: ReviewLoadStatus.error,
        errorMessage: 'Gagal memuat rating dan ulasan pembaca.',
      );
    }
  }

  void setFilter(ReviewFilterOption filter) {
    state = state.copyWith(filter: filter);
  }

  void setSort(ReviewSortOption sort) {
    state = state.copyWith(sort: sort);
  }

  Future<({UpsertReviewResult? result, ReviewFailure? failure})> submitReview({
    required int rating,
    required String title,
    required String comment,
  }) async {
    if (state.isSubmitting) {
      return (result: null, failure: null);
    }
    state = state.copyWith(isSubmitting: true);
    try {
      final res = await _repository.upsertReview(
        ebookId: ebookId,
        rating: rating,
        title: title,
        comment: comment,
      );
      if (!mounted) return (result: res, failure: null);

      final exists = state.items.any(
        (item) =>
            item.id == res.review.id ||
            (res.review.userId.isNotEmpty &&
                item.userId == res.review.userId),
      );
      final nextItems = exists
          ? state.items
                .map(
                  (item) =>
                      (item.id == res.review.id ||
                          (res.review.userId.isNotEmpty &&
                              item.userId == res.review.userId))
                      ? res.review
                      : item,
                )
                .toList()
          : <EbookReview>[res.review, ...state.items];

      state = state.copyWith(
        status: ReviewLoadStatus.ready,
        summary: res.summary,
        items: nextItems,
        isSubmitting: false,
        clearError: true,
      );
      return (result: res, failure: null);
    } on ReviewFailure catch (f) {
      if (mounted) state = state.copyWith(isSubmitting: false);
      return (result: null, failure: f);
    } catch (_) {
      if (mounted) state = state.copyWith(isSubmitting: false);
      return (
        result: null,
        failure: const ReviewFailure(
          message: 'Gagal menyimpan rating dan ulasan Anda.',
        ),
      );
    }
  }

  Future<({DeleteReviewResult? result, ReviewFailure? failure})> deleteMyReview({
    required String userId,
  }) async {
    if (state.isDeleting) {
      return (result: null, failure: null);
    }
    state = state.copyWith(isDeleting: true);
    try {
      final res = await _repository.deleteMyReview(ebookId);
      if (!mounted) return (result: res, failure: null);

      final nextItems = state.items
          .where(
            (item) =>
                item.id != res.deletedReviewId && item.userId != userId,
          )
          .toList();

      state = state.copyWith(
        status: ReviewLoadStatus.ready,
        summary: res.summary,
        items: nextItems,
        isDeleting: false,
        clearError: true,
      );
      return (result: res, failure: null);
    } on ReviewFailure catch (f) {
      if (mounted) state = state.copyWith(isDeleting: false);
      return (result: null, failure: f);
    } catch (_) {
      if (mounted) state = state.copyWith(isDeleting: false);
      return (
        result: null,
        failure: const ReviewFailure(message: 'Gagal menghapus ulasan Anda.'),
      );
    }
  }
}

final ebookReviewsProvider = StateNotifierProvider.autoDispose
    .family<EbookReviewsNotifier, EbookReviewsState, String>((ref, ebookId) {
      final repo = ref.watch(reviewRepositoryProvider);
      return EbookReviewsNotifier(repo, ebookId: ebookId);
    });
