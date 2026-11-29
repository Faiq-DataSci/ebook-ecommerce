import 'package:flutter/material.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';

/// Hero Promotional Banner (Zona A - Ekspresif Tinggi) menuju halaman
/// `Rekomendasi E-Book Terbaik`.
class HomeBanner extends StatelessWidget {
  final NbPalette palette;
  final VoidCallback onExploreRecommendationsTap;

  const HomeBanner({
    super.key,
    required this.palette,
    required this.onExploreRecommendationsTap,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: AppTheme.brutalBox(
        color: AppColors.nbYellow,
        borderColor: AppColors.nbBlack,
        borderWidth: AppTheme.borderDefault,
        shadowOffset: 5,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          Padding(
            padding: const EdgeInsets.only(right: 48),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 2,
                  ),
                  decoration: AppTheme.brutalBox(
                    color: AppColors.nbWhite,
                    borderColor: AppColors.nbBlack,
                    borderWidth: AppTheme.borderThin,
                    shadowOffset: 1,
                  ),
                  child: Text(
                    'PILIHAN KURASI',
                    style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 12),
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  'Bingung Pilih Buku?',
                  style: AppTheme.headlineLgMobile(AppColors.nbBlack),
                ),
              ],
            ),
          ),
          const SizedBox(height: 8),
          Text(
            'Jelajahi daftar e-book terbaik berdasarkan rating pembaca, popularitas, dan kategori favoritmu.',
            style: AppTheme.bodySm(AppColors.nbBlack, fontSize: 14),
          ),
          const SizedBox(height: 12),
          Semantics(
            button: true,
            label: 'Lihat Rekomendasi E-Book Terbaik',
            child: InkWell(
              key: const Key('best_recommendations_cta_button'),
              onTap: onExploreRecommendationsTap,
              child: Container(
                width: double.infinity,
                constraints: const BoxConstraints(minHeight: 42),
                padding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 10,
                ),
                decoration: AppTheme.brutalBox(
                  color: AppColors.nbLavender,
                  borderColor: AppColors.nbBlack,
                  borderWidth: AppTheme.borderDefault,
                  shadowOffset: 3,
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: <Widget>[
                    const Icon(
                      Icons.auto_awesome,
                      size: 18,
                      color: AppColors.nbBlack,
                    ),
                    const SizedBox(width: 6),
                    Flexible(
                      child: Text(
                        'LIHAT REKOMENDASI E-BOOK TERBAIK',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: AppTheme.labelMd(
                          AppColors.nbBlack,
                        ).copyWith(letterSpacing: 0.4),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
