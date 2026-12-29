import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';
import '../../../auth/presentation/providers/auth_provider.dart';
import '../../../home/presentation/providers/home_provider.dart';
import '../../../library/presentation/providers/library_provider.dart';
import '../providers/recommendations_provider.dart';
import '../widgets/recommended_ebook_card.dart';

/// Halaman `Rekomendasi E-Book Terbaik` untuk pengunjung/pelanggan.
/// Menampilkan daftar e-book terbaik dari backend tanpa istilah SPK SAW,
/// tingkat kecocokan, maupun skor.
class BestRecommendationsScreen extends ConsumerWidget {
  const BestRecommendationsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(recommendationsProvider);
    final notifier = ref.read(recommendationsProvider.notifier);
    final homeCategories = ref.watch(homeProvider).categories;
    final authState = ref.watch(authNotifierProvider);
    final isAuthenticated = authState.isAuthenticated && authState.user != null;

    return Scaffold(
      backgroundColor: AppColors.nbPaper,
      body: SafeArea(
        child: Column(
          children: <Widget>[
            _buildTopHeader(context),
            Expanded(
              child: RefreshIndicator(
                color: AppColors.nbBlack,
                backgroundColor: AppColors.nbYellow,
                onRefresh: () async {
                  await Future.wait<void>(<Future<void>>[
                    notifier.fetchRecommendations(),
                    if (isAuthenticated)
                      ref.read(libraryProvider.notifier).refresh(),
                  ]);
                },
                child: SingleChildScrollView(
                  physics: const AlwaysScrollableScrollPhysics(),
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      _buildCategoryFilterRow(
                        homeCategories: homeCategories,
                        state: state,
                        notifier: notifier,
                      ),
                      const SizedBox(height: 16),
                      _buildContent(state, notifier),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildTopHeader(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: AppColors.nbWhite,
        border: Border(
          bottom: BorderSide(
            color: AppColors.nbBlack,
            width: AppTheme.borderDefault,
          ),
        ),
      ),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
      child: Row(
        children: <Widget>[
          InkWell(
            key: const Key('best_recommendations_back_button'),
            onTap: () => Navigator.of(context).maybePop(),
            child: Container(
              width: 38,
              height: 38,
              alignment: Alignment.center,
              decoration: AppTheme.brutalBox(
                color: AppColors.nbPaper,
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
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Text(
                  'REKOMENDASI E-BOOK TERBAIK',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 13),
                ),
                Text(
                  'PILIHAN KURASI UNTUKMU',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: AppTheme.dataMono(AppColors.nbTextMuted, fontSize: 10),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCategoryFilterRow({
    required List homeCategories,
    required RecommendationsState state,
    required RecommendationsNotifier notifier,
  }) {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        children: homeCategories.map<Widget>((cat) {
          final isSelected = state.selectedCategoryId == cat.id;
          return Padding(
            padding: const EdgeInsets.only(right: 8),
            child: InkWell(
              onTap: () => notifier.selectCategory(cat.id as String),
              child: Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 8,
                ),
                decoration: AppTheme.brutalBox(
                  color: isSelected ? AppColors.nbYellow : AppColors.nbWhite,
                  borderColor: AppColors.nbBlack,
                  borderWidth: AppTheme.borderDefault,
                  shadowOffset: isSelected ? 3 : 2,
                ),
                child: Text(
                  cat.label as String,
                  style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 12),
                ),
              ),
            ),
          );
        }).toList(),
      ),
    );
  }

  Widget _buildContent(
    RecommendationsState state,
    RecommendationsNotifier notifier,
  ) {
    if (state.isLoading) {
      return Container(
        key: const Key('best_recommendations_loading'),
        width: double.infinity,
        padding: const EdgeInsets.all(20),
        decoration: AppTheme.brutalBox(
          color: AppColors.nbWhite,
          borderColor: AppColors.nbBlack,
          borderWidth: AppTheme.borderDefault,
          shadowOffset: 4,
        ),
        child: Column(
          children: <Widget>[
            const LinearProgressIndicator(
              color: AppColors.nbBlack,
              backgroundColor: AppColors.nbPaper,
              minHeight: 8,
            ),
            const SizedBox(height: 12),
            Text(
              'Memuat rekomendasi e-book terbaik...',
              style: AppTheme.bodySm(AppColors.nbBlack, fontSize: 13),
            ),
          ],
        ),
      );
    }

    if (state.errorMessage != null) {
      return Container(
        key: const Key('best_recommendations_error'),
        width: double.infinity,
        padding: const EdgeInsets.all(16),
        decoration: AppTheme.brutalBox(
          color: AppColors.nbWhite,
          borderColor: AppColors.nbBlack,
          borderWidth: AppTheme.borderDefault,
          shadowOffset: 4,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Text(
              'GAGAL MEMUAT REKOMENDASI',
              style: AppTheme.labelMd(AppColors.nbBlack),
            ),
            const SizedBox(height: 8),
            Text(
              state.errorMessage!,
              style: AppTheme.bodySm(AppColors.nbTextMuted, fontSize: 13),
            ),
            const SizedBox(height: 14),
            InkWell(
              key: const Key('best_recommendations_retry_button'),
              onTap: () => notifier.fetchRecommendations(),
              child: Container(
                height: 42,
                alignment: Alignment.center,
                decoration: AppTheme.brutalBox(
                  color: AppColors.nbYellow,
                  borderColor: AppColors.nbBlack,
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

    if (state.items.isEmpty) {
      return Container(
        key: const Key('best_recommendations_empty'),
        width: double.infinity,
        padding: const EdgeInsets.all(20),
        decoration: AppTheme.brutalBox(
          color: AppColors.nbWhite,
          borderColor: AppColors.nbBlack,
          borderWidth: AppTheme.borderDefault,
          shadowOffset: 4,
        ),
        child: Text(
          'Belum ada rekomendasi e-book terbaik untuk kategori ini.',
          style: AppTheme.bodySm(AppColors.nbTextMuted, fontSize: 13),
        ),
      );
    }

    return Column(
      children: state.items
          .map((item) => RecommendedEbookCard(item: item))
          .toList(),
    );
  }
}
