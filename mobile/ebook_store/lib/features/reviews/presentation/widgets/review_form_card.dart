import 'package:flutter/material.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';

/// Formulir tulis / edit ulasan e-book selaras dengan `ReviewForm.tsx` pada `pengunjung-web`.
class ReviewFormCard extends StatelessWidget {
  final String bookTitle;
  final String reviewerName;
  final bool isVerifiedOwner;
  final bool isEditingExisting;
  final int rating;
  final ValueChanged<int> onRatingChanged;
  final TextEditingController titleController;
  final TextEditingController commentController;
  final String? formError;
  final bool isSubmitting;
  final VoidCallback onSubmit;
  final VoidCallback onCancel;

  const ReviewFormCard({
    super.key,
    required this.bookTitle,
    required this.reviewerName,
    required this.isVerifiedOwner,
    required this.isEditingExisting,
    required this.rating,
    required this.onRatingChanged,
    required this.titleController,
    required this.commentController,
    this.formError,
    required this.isSubmitting,
    required this.onSubmit,
    required this.onCancel,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      key: const Key('review_form_card'),
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: AppTheme.brutalBox(
        color: AppColors.nbPaper,
        borderColor: AppColors.nbBlack,
        borderWidth: AppTheme.borderDefault,
        shadowOffset: 4,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          Text(
            isEditingExisting
                ? 'Perbarui Ulasan untuk "$bookTitle"'
                : 'Beri Rating & Ulasan untuk "$bookTitle"',
            style: AppTheme.headlineSmMobile(AppColors.nbBlack),
          ),
          const SizedBox(height: 4),
          Text(
            'Mengirim sebagai $reviewerName (${isVerifiedOwner ? 'Pembeli Terverifikasi' : 'Pelanggan Terdaftar'})',
            style: AppTheme.bodySm(AppColors.nbTextMuted, fontSize: 12),
          ),
          const SizedBox(height: 12),

          if (formError != null && formError!.isNotEmpty) ...<Widget>[
            Container(
              key: const Key('review_form_error_banner'),
              width: double.infinity,
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: AppColors.nbPink,
                border: Border.all(color: AppColors.nbBlack, width: 2),
              ),
              child: Text(
                formError!,
                style: AppTheme.bodySm(
                  AppColors.nbBlack,
                  fontSize: 12,
                ).copyWith(fontWeight: FontWeight.w700),
              ),
            ),
            const SizedBox(height: 12),
          ],

          // Pemilih Bintang Interaktif 1-5
          Text(
            'Pilih Rating Kepuasan (1 sampai 5 Bintang):',
            style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 12),
          ),
          const SizedBox(height: 8),
          Row(
            children: List<Widget>.generate(5, (index) {
              final starValue = index + 1;
              final active = starValue <= rating;
              return Padding(
                padding: EdgeInsets.only(right: index < 4 ? 8 : 0),
                child: Semantics(
                  button: true,
                  selected: starValue == rating,
                  label: 'Pilih $starValue bintang',
                  child: InkWell(
                    key: Key('review_star_button_$starValue'),
                    onTap: isSubmitting
                        ? null
                        : () => onRatingChanged(starValue),
                    child: Container(
                      width: 44,
                      height: 44,
                      alignment: Alignment.center,
                      decoration: AppTheme.brutalBox(
                        color: active ? AppColors.nbYellow : AppColors.nbWhite,
                        borderColor: AppColors.nbBlack,
                        borderWidth: AppTheme.borderDefault,
                        shadowOffset: active ? 2 : 0,
                      ),
                      child: Text(
                        '★',
                        style: TextStyle(
                          fontSize: 22,
                          height: 1.0,
                          color: active
                              ? AppColors.nbBlack
                              : AppColors.nbDisabledText,
                        ),
                      ),
                    ),
                  ),
                ),
              );
            }),
          ),
          const SizedBox(height: 4),
          Text(
            '$rating / 5 Bintang',
            style: AppTheme.dataMono(AppColors.nbTextMuted, fontSize: 11),
          ),
          const SizedBox(height: 12),

          // Input Judul Ringkas Ulasan
          Text(
            'Judul Ringkas Ulasan',
            style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 12),
          ),
          const SizedBox(height: 6),
          TextField(
            key: const Key('review_title_field'),
            controller: titleController,
            enabled: !isSubmitting,
            maxLength: 120,
            decoration: InputDecoration(
              filled: true,
              fillColor: AppColors.nbWhite,
              counterText: '',
              hintText: 'Contoh: Pembahasan materi sangat jelas dan terstruktur',
              hintStyle: AppTheme.bodySm(AppColors.nbDisabledText, fontSize: 12.5),
              contentPadding: const EdgeInsets.symmetric(
                horizontal: 12,
                vertical: 12,
              ),
              border: const OutlineInputBorder(
                borderRadius: BorderRadius.zero,
                borderSide: BorderSide(
                  color: AppColors.nbBlack,
                  width: AppTheme.borderDefault,
                ),
              ),
              enabledBorder: const OutlineInputBorder(
                borderRadius: BorderRadius.zero,
                borderSide: BorderSide(
                  color: AppColors.nbBlack,
                  width: AppTheme.borderDefault,
                ),
              ),
              focusedBorder: const OutlineInputBorder(
                borderRadius: BorderRadius.zero,
                borderSide: BorderSide(color: AppColors.nbBlack, width: 2.5),
              ),
            ),
            style: AppTheme.bodySm(AppColors.nbBlack, fontSize: 13.5),
          ),
          const SizedBox(height: 12),

          // Input Isi Ulasan Lengkap
          Text(
            'Isi Ulasan Lengkap',
            style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 12),
          ),
          const SizedBox(height: 6),
          TextField(
            key: const Key('review_comment_field'),
            controller: commentController,
            enabled: !isSubmitting,
            maxLines: 4,
            maxLength: 2000,
            decoration: InputDecoration(
              filled: true,
              fillColor: AppColors.nbWhite,
              counterText: '',
              hintText:
                  'Bagikan pengalaman Anda membaca materi, kualitas pembahasan, atau manfaat e-book ini...',
              hintStyle: AppTheme.bodySm(AppColors.nbDisabledText, fontSize: 12.5),
              contentPadding: const EdgeInsets.all(12),
              border: const OutlineInputBorder(
                borderRadius: BorderRadius.zero,
                borderSide: BorderSide(
                  color: AppColors.nbBlack,
                  width: AppTheme.borderDefault,
                ),
              ),
              enabledBorder: const OutlineInputBorder(
                borderRadius: BorderRadius.zero,
                borderSide: BorderSide(
                  color: AppColors.nbBlack,
                  width: AppTheme.borderDefault,
                ),
              ),
              focusedBorder: const OutlineInputBorder(
                borderRadius: BorderRadius.zero,
                borderSide: BorderSide(color: AppColors.nbBlack, width: 2.5),
              ),
            ),
            style: AppTheme.bodySm(AppColors.nbBlack, fontSize: 13.5),
          ),
          const SizedBox(height: 14),

          // Tombol Aksi Form
          Row(
            children: <Widget>[
              InkWell(
                key: const Key('review_cancel_button'),
                onTap: isSubmitting ? null : onCancel,
                child: Container(
                  height: 44,
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  alignment: Alignment.center,
                  decoration: AppTheme.brutalBox(
                    color: AppColors.nbWhite,
                    borderColor: AppColors.nbBlack,
                    borderWidth: AppTheme.borderDefault,
                    shadowOffset: 2,
                  ),
                  child: Text(
                    'BATAL',
                    style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 12),
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: InkWell(
                  key: const Key('review_submit_button'),
                  onTap: isSubmitting ? null : onSubmit,
                  child: Container(
                    height: 44,
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    alignment: Alignment.center,
                    decoration: AppTheme.brutalBox(
                      color: isSubmitting
                          ? AppColors.nbMuted
                          : AppColors.nbYellow,
                      borderColor: AppColors.nbBlack,
                      borderWidth: AppTheme.borderDefault,
                      shadowOffset: isSubmitting ? 0 : 2,
                    ),
                    child: isSubmitting
                        ? const SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: AppColors.nbBlack,
                            ),
                          )
                        : Text(
                            isEditingExisting
                                ? 'PERBARUI ULASAN'
                                : 'KIRIM RATING & ULASAN',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: AppTheme.labelSm(
                              AppColors.nbBlack,
                              fontSize: 12,
                            ),
                          ),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
