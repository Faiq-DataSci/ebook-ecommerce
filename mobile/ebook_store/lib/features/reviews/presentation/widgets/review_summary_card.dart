import 'package:flutter/material.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';
import '../../domain/entities/ebook_review.dart';

/// Kartu ringkasan rating dan distribusi bintang 5★ s/d 1★,
/// selaras dengan `ReviewSummaryCard.tsx` pada `pengunjung-web`.
class ReviewSummaryCard extends StatelessWidget {
  final EbookReviewSummary summary;

  const ReviewSummaryCard({super.key, required this.summary});

  Color _barColorForStar(int star) {
    switch (star) {
      case 5:
        return AppColors.nbYellow;
      case 4:
        return AppColors.nbGreen;
      case 3:
        return AppColors.nbBlue;
      case 2:
        return AppColors.nbOrange;
      default:
        return AppColors.nbPink;
    }
  }

  @override
  Widget build(BuildContext context) {
    final hasReviews = summary.totalReviews > 0;
    final formattedAvg = hasReviews
        ? summary.averageRating.toStringAsFixed(2).replaceAll('.', ',')
        : '0,00';

    return Container(
      key: const Key('review_summary_card'),
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: AppTheme.brutalBox(
        color: AppColors.nbWhite,
        borderColor: AppColors.nbBlack,
        borderWidth: AppTheme.borderDefault,
        shadowOffset: 3,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          // Panel Skor Utama
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(12),
            decoration: AppTheme.brutalBox(
              color: AppColors.nbPaper,
              borderColor: AppColors.nbBlack,
              borderWidth: AppTheme.borderDefault,
              shadowOffset: 2,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Row(
                  crossAxisAlignment: CrossAxisAlignment.baseline,
                  textBaseline: TextBaseline.alphabetic,
                  children: <Widget>[
                    Text(
                      formattedAvg,
                      key: const Key('review_summary_average_text'),
                      style: AppTheme.dataMono(
                        AppColors.nbBlack,
                        fontSize: 30,
                      ).copyWith(height: 1.0),
                    ),
                    const SizedBox(width: 6),
                    Text(
                      '/ 5,00',
                      style: AppTheme.dataMono(
                        AppColors.nbTextMuted,
                        fontSize: 14,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                _SquareStarRow(
                  rating: hasReviews ? summary.averageRating : 0,
                  boxSize: 22,
                ),
                const SizedBox(height: 8),
                Text(
                  hasReviews
                      ? 'Berdasarkan ${summary.totalReviews} ulasan pembaca'
                      : 'Belum ada ulasan pembaca untuk e-book ini',
                  style: AppTheme.bodySm(
                    AppColors.nbBlack,
                    fontSize: 12.5,
                  ).copyWith(fontWeight: FontWeight.w600),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),

          // Distribusi Penilaian 5★ s/d 1★
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: <Widget>[
              Expanded(
                child: Text(
                  'Distribusi Penilaian Pembaca',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 12),
                ),
              ),
              const SizedBox(width: 8),
              Text(
                '${summary.totalReviews} Total Ulasan',
                style: AppTheme.dataMono(AppColors.nbTextMuted, fontSize: 10.5),
              ),
            ],
          ),
          const SizedBox(height: 10),
          for (final row in summary.distribution) ...<Widget>[
            Padding(
              padding: const EdgeInsets.only(bottom: 7),
              child: Row(
                children: <Widget>[
                  SizedBox(
                    width: 40,
                    child: Text(
                      '${row.star} ★',
                      maxLines: 1,
                      softWrap: false,
                      style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 11),
                    ),
                  ),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Container(
                      height: 14,
                      decoration: BoxDecoration(
                        color: AppColors.nbPaper,
                        border: Border.all(
                          color: AppColors.nbBlack,
                          width: 1.5,
                        ),
                      ),
                      child: row.percent > 0
                          ? FractionallySizedBox(
                              alignment: Alignment.centerLeft,
                              widthFactor: (row.percent / 100).clamp(0.0, 1.0),
                              child: Container(
                                decoration: BoxDecoration(
                                  color: _barColorForStar(row.star),
                                  border: row.percent < 100
                                      ? const Border(
                                          right: BorderSide(
                                            color: AppColors.nbBlack,
                                            width: 1.5,
                                          ),
                                        )
                                      : null,
                                ),
                              ),
                            )
                          : const SizedBox.shrink(),
                    ),
                  ),
                  const SizedBox(width: 6),
                  SizedBox(
                    width: 74,
                    child: Text(
                      '${row.percent}% (${row.count})',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      textAlign: TextAlign.right,
                      style: AppTheme.dataMono(
                        AppColors.nbTextMuted,
                        fontSize: 10,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _SquareStarRow extends StatelessWidget {
  final double rating;
  final double boxSize;

  const _SquareStarRow({required this.rating, this.boxSize = 20});

  @override
  Widget build(BuildContext context) {
    final filledCount = rating.round().clamp(0, 5);
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: List<Widget>.generate(5, (index) {
        final isFilled = index < filledCount;
        return Container(
          width: boxSize,
          height: boxSize,
          margin: EdgeInsets.only(right: index < 4 ? 4 : 0),
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: isFilled ? AppColors.nbYellow : AppColors.nbWhite,
            border: Border.all(color: AppColors.nbBlack, width: 1.5),
          ),
          child: Text(
            '★',
            style: TextStyle(
              fontSize: boxSize * 0.62,
              height: 1.0,
              color: isFilled ? AppColors.nbBlack : AppColors.nbDisabledText,
            ),
          ),
        );
      }),
    );
  }
}
