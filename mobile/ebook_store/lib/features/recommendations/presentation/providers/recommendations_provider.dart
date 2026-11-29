import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../home/data/models/recommended_ebook_model.dart';
import '../../../home/domain/repositories/recommendation_repository.dart';
import '../../../home/presentation/providers/home_provider.dart';

class RecommendationsState {
  final bool isLoading;
  final String? errorMessage;
  final List<RecommendedEbookModel> items;
  final String selectedCategoryId;

  const RecommendationsState({
    this.isLoading = false,
    this.errorMessage,
    this.items = const <RecommendedEbookModel>[],
    this.selectedCategoryId = 'semua',
  });

  RecommendationsState copyWith({
    bool? isLoading,
    String? errorMessage,
    bool clearError = false,
    List<RecommendedEbookModel>? items,
    String? selectedCategoryId,
  }) {
    return RecommendationsState(
      isLoading: isLoading ?? this.isLoading,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
      items: items ?? this.items,
      selectedCategoryId: selectedCategoryId ?? this.selectedCategoryId,
    );
  }
}

class RecommendationsNotifier extends StateNotifier<RecommendationsState> {
  final RecommendationRepository repository;

  RecommendationsNotifier({required this.repository, bool autoLoad = true})
    : super(const RecommendationsState()) {
    if (autoLoad) {
      fetchRecommendations();
    }
  }

  Future<void> fetchRecommendations({String? categoryId}) async {
    final targetCat = categoryId ?? state.selectedCategoryId;
    state = state.copyWith(
      isLoading: true,
      clearError: true,
      selectedCategoryId: targetCat,
    );

    try {
      final result = await repository.getBestRecommendations(
        categoryId: targetCat == 'semua' ? null : targetCat,
        limit: 10,
      );

      if (!mounted) return;
      state = state.copyWith(isLoading: false, items: result, clearError: true);
    } catch (_) {
      if (!mounted) return;
      state = state.copyWith(
        isLoading: false,
        errorMessage:
            'Gagal memuat daftar rekomendasi e-book terbaik. Periksa koneksi internet dan coba lagi.',
      );
    }
  }

  Future<void> selectCategory(String categoryId) async {
    if (state.selectedCategoryId == categoryId && state.items.isNotEmpty) {
      return;
    }
    await fetchRecommendations(categoryId: categoryId);
  }
}

final recommendationsProvider =
    StateNotifierProvider<RecommendationsNotifier, RecommendationsState>((ref) {
      final repository = ref.watch(recommendationRepositoryProvider);
      return RecommendationsNotifier(repository: repository);
    });
