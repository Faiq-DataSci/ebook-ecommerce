import 'package:flutter/material.dart';
import '../../../../core/utils/date_formatter.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';
import '../../domain/entities/ebook_review.dart';

/// Kartu satu ulasan pembaca, selaras dengan `ReviewItemCard.tsx` pada `pengunjung-web`.
class ReviewItemCard extends StatelessWidget {
  final EbookReview review;
  final bool isOwnReview;
  final bool isDeleting;
  final VoidCallback? onEditOwnReview;
  final VoidCallback? onDeleteOwnReview;

  const ReviewItemCard({
    super.key,
    required this.review,
    this.isOwnReview = false,
    this.isDeleting = false,
    this.onEditOwnReview,
    this.onDeleteOwnReview,
  });

  static const List<Color> _accentCycle = <Color>[
    AppColors.nbYellow,
    AppColors.nbBlue,
    AppColors.nbGreen,
    AppColors.nbLavender,
    AppColors.nbOrange,
  ];

  Color _avatarAccentColor() {
    if (!review.isVerifiedPurchase) return AppColors.nbBlue;
    var hash = 0;
    for (var i = 0; i < review.id.length; i++) {
      hash = ((hash * 31) + review.id.codeUnitAt(i)) & 0x7fffffff;
    }
    return _accentCycle[hash % _accentCycle.length];
  }

  @override
  Widget build(BuildContext context) {
    final initial = review.reviewerName.trim().isNotEmpty
        ? review.reviewerName.trim()[0].toUpperCase()
        : 'P';

    return Container(
      key: Key('review_item_card_${review.id}'),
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
          // Baris Atas: Avatar, Nama, Role
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Container(
                width: 38,
                height: 38,
                alignment: Alignment.center,
                decoration: AppTheme.brutalBox(
                  color: _avatarAccentColor(),
                  borderColor: AppColors.nbBlack,
                  borderWidth: AppTheme.borderDefault,
                  shadowOffset: 2,
                ),
                child: Text(
                  initial,
                  style: AppTheme.headlineSmMobile(AppColors.nbBlack),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      review.reviewerName,
                      style: AppTheme.labelMd(AppColors.nbBlack),
                    ),
                    Text(
                      review.reviewerRole,
                      style: AppTheme.bodySm(
                        AppColors.nbTextMuted,
                        fontSize: 11.5,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),

          // Badges Status
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: <Widget>[
              if (isOwnReview)
                _ReviewBadge(
                  label: 'Ulasan Anda',
                  color: AppColors.nbYellow,
                ),
              if (review.isVerifiedPurchase)
                _ReviewBadge(
                  label: 'Pembeli Terverifikasi',
                  color: AppColors.nbGreen,
                  icon: Icons.verified_user_outlined,
                )
              else
                _ReviewBadge(
                  label: 'Ulasan Pelanggan',
                  color: AppColors.nbBlue,
                  icon: Icons.person_outline,
                ),
            ],
          ),
          const SizedBox(height: 10),
          Container(height: 1.5, color: AppColors.nbBlack),
          const SizedBox(height: 10),

          // Rating Bintang & Tanggal
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: <Widget>[
              Row(
                mainAxisSize: MainAxisSize.min,
                children: List<Widget>.generate(5, (i) {
                  final filled = i < review.rating;
                  return Container(
                    width: 18,
                    height: 18,
                    margin: EdgeInsets.only(right: i < 4 ? 3 : 0),
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      color: filled ? AppColors.nbYellow : AppColors.nbWhite,
                      border: Border.all(color: AppColors.nbBlack, width: 1.2),
                    ),
                    child: Text(
                      '★',
                      style: TextStyle(
                        fontSize: 11,
                        height: 1.0,
                        color: filled
                            ? AppColors.nbBlack
                            : AppColors.nbDisabledText,
                      ),
                    ),
                  );
                }),
              ),
              const SizedBox(width: 8),
              Flexible(
                child: Text(
                  '${formatDateTimeId(review.updatedAt)}${review.wasEdited ? ' (Diperbarui)' : ''}',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: AppTheme.dataMono(
                    AppColors.nbTextMuted,
                    fontSize: 10,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),

          // Judul & Isi Ulasan
          Text(
            review.title,
            style: AppTheme.labelMd(AppColors.nbBlack),
          ),
          const SizedBox(height: 4),
          Text(
            review.comment,
            style: AppTheme.bodySm(AppColors.nbBlack, fontSize: 13),
          ),

          // Aksi Edit & Hapus khusus Ulasan Sendiri
          if (isOwnReview &&
              (onEditOwnReview != null || onDeleteOwnReview != null)) ...<Widget>[
            const SizedBox(height: 12),
            Container(height: 1.5, color: AppColors.nbBlack),
            const SizedBox(height: 10),
            Row(
              mainAxisAlignment: MainAxisAlignment.end,
              children: <Widget>[
                if (onEditOwnReview != null)
                  InkWell(
                    key: const Key('review_edit_own_button'),
                    onTap: isDeleting ? null : onEditOwnReview,
                    child: Container(
                      height: 36,
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      alignment: Alignment.center,
                      decoration: AppTheme.brutalBox(
                        color: AppColors.nbPaper,
                        borderColor: AppColors.nbBlack,
                        borderWidth: 1.5,
                        shadowOffset: 2,
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: <Widget>[
                          const Icon(
                            Icons.edit_outlined,
                            size: 14,
                            color: AppColors.nbBlack,
                          ),
                          const SizedBox(width: 4),
                          Text(
                            'Edit Ulasan',
                            style: AppTheme.labelSm(
                              AppColors.nbBlack,
                              fontSize: 11,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                if (onEditOwnReview != null && onDeleteOwnReview != null)
                  const SizedBox(width: 8),
                if (onDeleteOwnReview != null)
                  InkWell(
                    key: const Key('review_delete_own_button'),
                    onTap: isDeleting ? null : onDeleteOwnReview,
                    child: Container(
                      height: 36,
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      alignment: Alignment.center,
                      decoration: AppTheme.brutalBox(
                        color: AppColors.nbPink,
                        borderColor: AppColors.nbBlack,
                        borderWidth: 1.5,
                        shadowOffset: 2,
                      ),
                      child: isDeleting
                          ? const SizedBox(
                              width: 14,
                              height: 14,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: AppColors.nbBlack,
                              ),
                            )
                          : Row(
                              mainAxisSize: MainAxisSize.min,
                              children: <Widget>[
                                const Icon(
                                  Icons.delete_outline,
                                  size: 14,
                                  color: AppColors.nbBlack,
                                ),
                                const SizedBox(width: 4),
                                Text(
                                  'Hapus',
                                  style: AppTheme.labelSm(
                                    AppColors.nbBlack,
                                    fontSize: 11,
                                  ),
                                ),
                              ],
                            ),
                    ),
                  ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}

class _ReviewBadge extends StatelessWidget {
  final String label;
  final Color color;
  final IconData? icon;

  const _ReviewBadge({required this.label, required this.color, this.icon});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
      decoration: BoxDecoration(
        color: color,
        border: Border.all(color: AppColors.nbBlack, width: 1.5),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          if (icon != null) ...<Widget>[
            Icon(icon, size: 12, color: AppColors.nbBlack),
            const SizedBox(width: 4),
          ],
          Text(
            label,
            style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 9.5),
          ),
        ],
      ),
    );
  }
}
