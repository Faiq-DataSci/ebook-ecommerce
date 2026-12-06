import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../theme/app_colors.dart';
import '../../../../theme/app_theme.dart';
import '../../../auth/presentation/providers/auth_provider.dart';
import '../../../auth/presentation/widgets/guest_auth_guard.dart';
import '../../../catalog/domain/entities/catalog_ebook.dart';
import '../../domain/entities/ebook_review.dart';
import '../providers/review_provider.dart';
import 'review_form_card.dart';
import 'review_item_card.dart';
import 'review_summary_card.dart';

/// Seksi Rating & Ulasan Pembeli untuk halaman Detail E-Book,
/// selaras dan berkesinambungan dengan `BookReviewsSection.tsx` pada `pengunjung-web`.
class EbookReviewsSection extends ConsumerStatefulWidget {
  final CatalogEbook book;
  final bool isVerifiedOwner;
  final VoidCallback? onReviewMutated;

  const EbookReviewsSection({
    super.key,
    required this.book,
    required this.isVerifiedOwner,
    this.onReviewMutated,
  });

  @override
  ConsumerState<EbookReviewsSection> createState() =>
      _EbookReviewsSectionState();
}

class _EbookReviewsSectionState extends ConsumerState<EbookReviewsSection> {
  bool _showForm = false;
  int _selectedRating = 5;
  final TextEditingController _titleController = TextEditingController();
  final TextEditingController _commentController = TextEditingController();
  String? _formError;
  String? _feedbackMessage;

  @override
  void dispose() {
    _titleController.dispose();
    _commentController.dispose();
    super.dispose();
  }

  void _openForm(EbookReview? existing) {
    setState(() {
      _formError = null;
      _feedbackMessage = null;
      if (existing != null) {
        _selectedRating = existing.rating;
        _titleController.text = existing.title;
        _commentController.text = existing.comment;
      } else {
        _selectedRating = 5;
        _titleController.clear();
        _commentController.clear();
      }
      _showForm = true;
    });
  }

  void _toggleForm(EbookReview? existing) {
    if (_showForm) {
      setState(() {
        _showForm = false;
        _formError = null;
      });
      return;
    }
    _openForm(existing);
  }

  Future<void> _handleSubmit() async {
    final title = _titleController.text.trim();
    final comment = _commentController.text.trim();

    if (title.length < 3) {
      setState(() {
        _formError = 'Judul ringkas ulasan minimal terdiri dari 3 karakter.';
      });
      return;
    }
    if (comment.length < 10) {
      setState(() {
        _formError = 'Isi ulasan produk minimal terdiri dari 10 karakter.';
      });
      return;
    }

    setState(() {
      _formError = null;
      _feedbackMessage = null;
    });

    final outcome = await ref
        .read(ebookReviewsProvider(widget.book.id).notifier)
        .submitReview(
          rating: _selectedRating,
          title: title,
          comment: comment,
        );

    if (!mounted) return;
    if (outcome.failure != null) {
      setState(() {
        _formError = outcome.failure!.message;
      });
      return;
    }

    if (outcome.result != null) {
      setState(() {
        _showForm = false;
        _feedbackMessage = outcome.result!.isUpdated
            ? 'Rating dan ulasan Anda telah diperbarui.'
            : 'Rating dan ulasan Anda telah disimpan. Terima kasih atas penilaian Anda.';
      });
      widget.onReviewMutated?.call();
    }
  }

  Future<void> _handleDeleteOwnReview(String userId) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.nbPaper,
        shape: const RoundedRectangleBorder(
          side: BorderSide(color: AppColors.nbBlack, width: 2.5),
        ),
        title: Text(
          'Hapus Ulasan Anda?',
          style: AppTheme.headlineSmMobile(AppColors.nbBlack),
        ),
        content: Text(
          'Ulasan dan rating Anda untuk "${widget.book.title}" akan dihapus secara permanen.',
          style: AppTheme.bodySm(AppColors.nbBlack, fontSize: 13),
        ),
        actions: <Widget>[
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: Text(
              'BATAL',
              style: AppTheme.labelSm(AppColors.nbBlack),
            ),
          ),
          TextButton(
            key: const Key('confirm_delete_review_button'),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: Text(
              'YA, HAPUS',
              style: AppTheme.labelSm(AppColors.nbPink),
            ),
          ),
        ],
      ),
    );

    if (confirmed != true || !mounted) return;

    final outcome = await ref
        .read(ebookReviewsProvider(widget.book.id).notifier)
        .deleteMyReview(userId: userId);

    if (!mounted) return;
    if (outcome.failure != null) {
      setState(() {
        _formError = outcome.failure!.message;
      });
      return;
    }
    if (outcome.result != null) {
      setState(() {
        _showForm = false;
        _feedbackMessage = 'Ulasan Anda telah dihapus.';
      });
      widget.onReviewMutated?.call();
    }
  }

  @override
  Widget build(BuildContext context) {
    final reviewsState = ref.watch(ebookReviewsProvider(widget.book.id));
    final notifier = ref.read(ebookReviewsProvider(widget.book.id).notifier);
    final authState = ref.watch(authNotifierProvider);
    final isAuthenticated = authState.isAuthenticated && authState.user != null;
    final currentUser = authState.user;
    final myReview = isAuthenticated
        ? reviewsState.findUserReview(currentUser?.id)
        : null;
    final visibleReviews = reviewsState.visibleItems;

    return Container(
      key: const Key('ebook_reviews_section'),
      padding: const EdgeInsets.only(top: 20),
      decoration: const BoxDecoration(
        border: Border(
          top: BorderSide(
            color: AppColors.nbBlack,
            width: AppTheme.borderDefault,
          ),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          // Header Badges
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: <Widget>[
              _HeaderChip(label: 'Rating & Ulasan Pembeli', color: AppColors.nbYellow),
              _HeaderChip(label: 'Penilaian Pembaca', color: AppColors.nbLavender),
            ],
          ),
          const SizedBox(height: 8),
          Text(
            'Rating & Ulasan Pembeli',
            style: AppTheme.headlineMdMobile(AppColors.nbBlack),
          ),
          const SizedBox(height: 4),
          Text(
            isAuthenticated
                ? 'Lihat penilaian pembaca lain atau bagikan rating dan ulasan Anda untuk e-book ini.'
                : 'Tinjau hasil rating dan ulasan pembaca. Masuk ke akun pelanggan untuk ikut memberi rating dan ulasan.',
            style: AppTheme.bodySm(AppColors.nbTextMuted, fontSize: 12.5),
          ),
          const SizedBox(height: 12),

          // Tombol Utama Tulis/Edit Ulasan atau Masuk Akun
          SizedBox(
            width: double.infinity,
            child: InkWell(
              key: Key(
                isAuthenticated
                    ? 'review_toggle_form_button'
                    : 'review_login_prompt_button',
              ),
              onTap: () {
                if (!isAuthenticated) {
                  showGuestAccessBlockedSheet(
                    context: context,
                    featureName: 'Rating & Ulasan E-Book',
                    description:
                        'Masuk dengan akun pelanggan BUKUKITA untuk memberi rating dan ulasan pada "${widget.book.title}".',
                    onAuthenticated: () {
                      final latestMyReview = ref
                          .read(ebookReviewsProvider(widget.book.id))
                          .findUserReview(
                            ref.read(authNotifierProvider).user?.id,
                          );
                      _openForm(latestMyReview);
                    },
                  );
                  return;
                }
                _toggleForm(myReview);
              },
              child: Container(
                height: 44,
                padding: const EdgeInsets.symmetric(horizontal: 14),
                alignment: Alignment.center,
                decoration: AppTheme.brutalBox(
                  color: _showForm ? AppColors.nbWhite : AppColors.nbYellow,
                  borderColor: AppColors.nbBlack,
                  borderWidth: AppTheme.borderDefault,
                  shadowOffset: 2,
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: <Widget>[
                    Icon(
                      !isAuthenticated
                          ? Icons.login
                          : _showForm
                          ? Icons.close
                          : myReview != null
                          ? Icons.edit_outlined
                          : Icons.rate_review_outlined,
                      size: 17,
                      color: AppColors.nbBlack,
                    ),
                    const SizedBox(width: 8),
                    Flexible(
                      child: Text(
                        !isAuthenticated
                            ? 'MASUK UNTUK BERI ULASAN'
                            : _showForm
                            ? 'TUTUP FORMULIR ULASAN'
                            : myReview != null
                            ? 'EDIT ULASAN SAYA'
                            : 'BERI RATING & ULASAN',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 12),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),

          // Notifikasi Sukses
          if (_feedbackMessage != null) ...<Widget>[
            const SizedBox(height: 12),
            Container(
              key: const Key('review_feedback_banner'),
              width: double.infinity,
              padding: const EdgeInsets.all(12),
              decoration: AppTheme.brutalBox(
                color: AppColors.nbGreen,
                borderColor: AppColors.nbBlack,
                borderWidth: AppTheme.borderDefault,
                shadowOffset: 2,
              ),
              child: Row(
                children: <Widget>[
                  const Icon(
                    Icons.check_circle_outline,
                    size: 18,
                    color: AppColors.nbBlack,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      _feedbackMessage!,
                      style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 12),
                    ),
                  ),
                ],
              ),
            ),
          ],

          const SizedBox(height: 14),

          // Loading / Error / Content
          if (reviewsState.isLoading)
            Container(
              key: const Key('reviews_loading_state'),
              width: double.infinity,
              padding: const EdgeInsets.all(20),
              decoration: AppTheme.brutalBox(
                color: AppColors.nbWhite,
                borderColor: AppColors.nbBlack,
                borderWidth: AppTheme.borderDefault,
                shadowOffset: 3,
              ),
              child: const Column(
                children: <Widget>[
                  CircularProgressIndicator(
                    strokeWidth: 2.5,
                    color: AppColors.nbBlack,
                  ),
                  SizedBox(height: 10),
                  Text('Memuat rating dan ulasan pembaca...'),
                ],
              ),
            )
          else if (reviewsState.hasError)
            Container(
              key: const Key('reviews_error_state'),
              width: double.infinity,
              padding: const EdgeInsets.all(14),
              decoration: AppTheme.brutalBox(
                color: AppColors.nbPink,
                borderColor: AppColors.nbBlack,
                borderWidth: AppTheme.borderDefault,
                shadowOffset: 3,
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Text(
                    'Gagal Memuat Ulasan Pembeli',
                    style: AppTheme.labelMd(AppColors.nbBlack),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    reviewsState.errorMessage ??
                        'Terjadi kendala saat mengambil ulasan.',
                    style: AppTheme.bodySm(AppColors.nbBlack, fontSize: 12.5),
                  ),
                  const SizedBox(height: 10),
                  InkWell(
                    key: const Key('reviews_retry_button'),
                    onTap: notifier.loadReviews,
                    child: Container(
                      height: 38,
                      padding: const EdgeInsets.symmetric(horizontal: 14),
                      alignment: Alignment.center,
                      decoration: AppTheme.brutalBox(
                        color: AppColors.nbWhite,
                        borderColor: AppColors.nbBlack,
                        borderWidth: AppTheme.borderDefault,
                        shadowOffset: 2,
                      ),
                      child: Text(
                        'MUAT ULANG',
                        style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 11.5),
                      ),
                    ),
                  ),
                ],
              ),
            )
          else ...<Widget>[
            // Form Tulis/Edit Ulasan
            if (_showForm && isAuthenticated && currentUser != null) ...<Widget>[
              ReviewFormCard(
                bookTitle: widget.book.title,
                reviewerName: currentUser.fullName,
                isVerifiedOwner: widget.isVerifiedOwner,
                isEditingExisting: myReview != null,
                rating: _selectedRating,
                onRatingChanged: (val) => setState(() => _selectedRating = val),
                titleController: _titleController,
                commentController: _commentController,
                formError: _formError,
                isSubmitting: reviewsState.isSubmitting,
                onSubmit: _handleSubmit,
                onCancel: () => setState(() {
                  _showForm = false;
                  _formError = null;
                }),
              ),
              const SizedBox(height: 14),
            ],

            // Ringkasan Rating & Distribusi Bintang
            ReviewSummaryCard(summary: reviewsState.summary),
            const SizedBox(height: 14),

            // Filter & Sort Bar bila ada ulasan
            if (reviewsState.items.isNotEmpty) ...<Widget>[
              _buildFilterAndSortBar(reviewsState, notifier),
              const SizedBox(height: 12),
            ],

            // Daftar Ulasan atau Empty State
            if (reviewsState.items.isEmpty)
              Container(
                key: const Key('reviews_empty_state'),
                width: double.infinity,
                padding: const EdgeInsets.all(16),
                decoration: AppTheme.brutalBox(
                  color: AppColors.nbWhite,
                  borderColor: AppColors.nbBlack,
                  borderWidth: AppTheme.borderDefault,
                  shadowOffset: 3,
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      'Belum Ada Ulasan Pembeli',
                      style: AppTheme.headlineSmMobile(AppColors.nbBlack),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      isAuthenticated
                          ? 'Jadilah pembaca pertama yang memberikan rating dan ulasan untuk e-book ini.'
                          : 'Belum ada ulasan untuk e-book ini. Masuk ke akun pelanggan untuk menjadi pengulas pertama.',
                      style: AppTheme.bodySm(
                        AppColors.nbTextMuted,
                        fontSize: 12.5,
                      ),
                    ),
                  ],
                ),
              )
            else if (visibleReviews.isEmpty)
              Container(
                key: const Key('reviews_filtered_empty_state'),
                width: double.infinity,
                padding: const EdgeInsets.all(14),
                decoration: AppTheme.brutalBox(
                  color: AppColors.nbWhite,
                  borderColor: AppColors.nbBlack,
                  borderWidth: AppTheme.borderDefault,
                  shadowOffset: 2,
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      'Tidak ada ulasan yang cocok dengan filter yang dipilih.',
                      style: AppTheme.bodySm(AppColors.nbBlack, fontSize: 12.5),
                    ),
                    const SizedBox(height: 10),
                    InkWell(
                      onTap: () => notifier.setFilter(ReviewFilterOption.all),
                      child: Container(
                        height: 36,
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                        alignment: Alignment.center,
                        decoration: AppTheme.brutalBox(
                          color: AppColors.nbYellow,
                          borderColor: AppColors.nbBlack,
                          borderWidth: 1.5,
                          shadowOffset: 2,
                        ),
                        child: Text(
                          'TAMPILKAN SEMUA ULASAN',
                          style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 11),
                        ),
                      ),
                    ),
                  ],
                ),
              )
            else
              Column(
                children: <Widget>[
                  for (final review in visibleReviews) ...<Widget>[
                    ReviewItemCard(
                      review: review,
                      isOwnReview:
                          isAuthenticated &&
                          currentUser != null &&
                          review.userId == currentUser.id,
                      isDeleting:
                          isAuthenticated &&
                          currentUser != null &&
                          review.userId == currentUser.id &&
                          reviewsState.isDeleting,
                      onEditOwnReview:
                          isAuthenticated &&
                              currentUser != null &&
                              review.userId == currentUser.id
                          ? () => _openForm(review)
                          : null,
                      onDeleteOwnReview:
                          isAuthenticated &&
                              currentUser != null &&
                              review.userId == currentUser.id
                          ? () => _handleDeleteOwnReview(currentUser.id)
                          : null,
                    ),
                    const SizedBox(height: 12),
                  ],
                ],
              ),
          ],
        ],
      ),
    );
  }

  Widget _buildFilterAndSortBar(
    EbookReviewsState state,
    EbookReviewsNotifier notifier,
  ) {
    final filters = <(ReviewFilterOption, String)>[
      (ReviewFilterOption.all, 'Semua (${state.items.length})'),
      (ReviewFilterOption.fiveStars, '5 Bintang'),
      (ReviewFilterOption.fourStars, '4 Bintang'),
      (ReviewFilterOption.verified, 'Pembeli Terverifikasi'),
    ];

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: AppColors.nbWhite,
        border: Border.all(
          color: AppColors.nbBlack,
          width: AppTheme.borderDefault,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          Text(
            'Saring Ulasan:',
            style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 11),
          ),
          const SizedBox(height: 6),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: filters.map((entry) {
              final active = state.filter == entry.$1;
              return InkWell(
                key: Key('review_filter_${entry.$1.name}'),
                onTap: () => notifier.setFilter(entry.$1),
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 7,
                  ),
                  decoration: AppTheme.brutalBox(
                    color: active ? AppColors.nbYellow : AppColors.nbPaper,
                    borderColor: AppColors.nbBlack,
                    borderWidth: 1.5,
                    shadowOffset: active ? 2 : 0,
                  ),
                  child: Text(
                    entry.$2,
                    style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 11),
                  ),
                ),
              );
            }).toList(),
          ),
          const SizedBox(height: 10),
          Row(
            children: <Widget>[
              Text(
                'Urutkan:',
                style: AppTheme.labelSm(AppColors.nbBlack, fontSize: 11),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: <(ReviewSortOption, String)>[
                      (ReviewSortOption.newest, 'Terbaru'),
                      (ReviewSortOption.highest, 'Tertinggi'),
                      (ReviewSortOption.lowest, 'Terendah'),
                    ].map((entry) {
                      final active = state.sort == entry.$1;
                      return Padding(
                        padding: const EdgeInsets.only(right: 6),
                        child: InkWell(
                          key: Key('review_sort_${entry.$1.name}'),
                          onTap: () => notifier.setSort(entry.$1),
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 6,
                            ),
                            decoration: BoxDecoration(
                              color: active
                                  ? AppColors.nbLavender
                                  : AppColors.nbWhite,
                              border: Border.all(
                                color: AppColors.nbBlack,
                                width: 1.5,
                              ),
                            ),
                            child: Text(
                              entry.$2,
                              style: AppTheme.labelSm(
                                AppColors.nbBlack,
                                fontSize: 11,
                              ),
                            ),
                          ),
                        ),
                      );
                    }).toList(),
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

class _HeaderChip extends StatelessWidget {
  final String label;
  final Color color;

  const _HeaderChip({required this.label, required this.color});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: color,
        border: Border.all(color: AppColors.nbBlack, width: 1.5),
      ),
      child: Text(
        label,
        style: AppTheme.dataMono(AppColors.nbBlack, fontSize: 9.5),
      ),
    );
  }
}
