import 'package:ebook_store/features/catalog/presentation/pages/ebook_detail_screen.dart';
import 'package:ebook_store/features/reviews/domain/entities/ebook_review.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'helpers/test_fakes.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  final sampleReviews = <EbookReview>[
    EbookReview(
      id: 'rev-1',
      ebookId: 'eb-001',
      userId: 'other-user-1',
      reviewerName: 'Siti Rahma',
      rating: 5,
      title: 'Materi sangat aplikatif',
      comment:
          'Penjelasan arsitektur cloud mudah dipahami dan langsung bisa dipraktikkan.',
      isVerifiedPurchase: true,
      createdAt: DateTime(2026, 11, 20, 10, 0),
      updatedAt: DateTime(2026, 11, 20, 10, 0),
    ),
    EbookReview(
      id: 'rev-2',
      ebookId: 'eb-001',
      userId: 'other-user-2',
      reviewerName: 'Budi Pratama',
      rating: 4,
      title: 'Bagus untuk pemula sampai menengah',
      comment:
          'Contoh studi kasusnya membantu memahami konsep dasar hingga produksi.',
      isVerifiedPurchase: false,
      createdAt: DateTime(2026, 11, 21, 14, 0),
      updatedAt: DateTime(2026, 11, 21, 14, 0),
    ),
  ];

  group('Fitur Rating & Ulasan E-Book (Sinkron dengan pengunjung-web)', () {
    testWidgets(
      '1. Menampilkan ringkasan rating, distribusi, daftar ulasan, dan filter/sort',
      (tester) async {
        await tester.binding.setSurfaceSize(const Size(390, 884));
        final reviewRepo = TestReviewRepository(
          initialReviews: <String, List<EbookReview>>{'eb-001': sampleReviews},
        );

        await tester.pumpWidget(
          ProviderScope(
            overrides: buildTestProviderOverrides(reviewRepo: reviewRepo),
            child: const MaterialApp(
              home: EbookDetailScreen(ebookId: 'eb-001'),
            ),
          ),
        );
        await tester.pumpAndSettle();

        final reviewSection = find.byKey(const Key('ebook_reviews_section'));
        await tester.ensureVisible(reviewSection);
        await tester.pumpAndSettle();

        expect(find.byKey(const Key('review_summary_card')), findsOneWidget);
        expect(find.text('4,50'), findsOneWidget);
        expect(find.text('Siti Rahma'), findsOneWidget);
        expect(find.text('Budi Pratama'), findsOneWidget);
        // Pengunjung melihat tombol masuk untuk memberi ulasan
        expect(
          find.byKey(const Key('review_login_prompt_button')),
          findsOneWidget,
        );

        // Saring hanya Pembeli Terverifikasi
        final verifiedFilter = find.byKey(const Key('review_filter_verified'));
        await tester.ensureVisible(verifiedFilter);
        await tester.tap(verifiedFilter);
        await tester.pumpAndSettle();

        expect(find.text('Siti Rahma'), findsOneWidget);
        expect(find.text('Budi Pratama'), findsNothing);
      },
    );

    testWidgets(
      '2. Pelanggan login dapat menulis, mengedit, dan menghapus ulasannya',
      (tester) async {
        await tester.binding.setSurfaceSize(const Size(390, 884));
        final reviewRepo = TestReviewRepository();

        await tester.pumpWidget(
          ProviderScope(
            overrides: buildTestProviderOverrides(
              reviewRepo: reviewRepo,
              authenticatedUser: testAuthenticatedCustomer,
            ),
            child: const MaterialApp(
              home: EbookDetailScreen(ebookId: 'eb-001'),
            ),
          ),
        );
        await tester.pumpAndSettle();

        // Awalnya kosong
        final emptyState = find.byKey(const Key('reviews_empty_state'));
        await tester.ensureVisible(emptyState);
        expect(emptyState, findsOneWidget);

        // Buka form tulis ulasan
        final toggleBtn = find.byKey(const Key('review_toggle_form_button'));
        await tester.ensureVisible(toggleBtn);
        await tester.tap(toggleBtn);
        await tester.pumpAndSettle();

        expect(find.byKey(const Key('review_form_card')), findsOneWidget);

        // Validasi jika terlalu pendek
        final submitBtn = find.byKey(const Key('review_submit_button'));
        await tester.ensureVisible(submitBtn);
        await tester.tap(submitBtn);
        await tester.pumpAndSettle();
        expect(find.byKey(const Key('review_form_error_banner')), findsOneWidget);

        // Isi bintang 4 + judul + komentar valid
        final star4 = find.byKey(const Key('review_star_button_4'));
        await tester.ensureVisible(star4);
        await tester.tap(star4);
        await tester.enterText(
          find.byKey(const Key('review_title_field')),
          'Sangat Direkomendasikan',
        );
        await tester.enterText(
          find.byKey(const Key('review_comment_field')),
          'Penjelasan sistematis dan contoh implementasinya sangat jelas dibaca.',
        );
        await tester.ensureVisible(submitBtn);
        await tester.tap(submitBtn);
        await tester.pumpAndSettle();

        // Ulasan tersimpan dan muncul dengan badge "Ulasan Anda"
        expect(find.byKey(const Key('review_feedback_banner')), findsOneWidget);
        expect(find.text('Sangat Direkomendasikan'), findsOneWidget);
        expect(find.text('Ulasan Anda'), findsOneWidget);
        expect(find.text('4,00'), findsOneWidget);

        // Edit ulasan sendiri
        final editBtn = find.byKey(const Key('review_edit_own_button'));
        await tester.ensureVisible(editBtn);
        await tester.tap(editBtn);
        await tester.pumpAndSettle();

        final star5 = find.byKey(const Key('review_star_button_5'));
        await tester.ensureVisible(star5);
        await tester.tap(star5);
        await tester.pumpAndSettle();
        await tester.enterText(
          find.byKey(const Key('review_title_field')),
          'Luar Biasa Lengkap',
        );
        final updateSubmitBtn = find.byKey(const Key('review_submit_button'));
        await tester.ensureVisible(updateSubmitBtn);
        await tester.tap(updateSubmitBtn);
        await tester.pumpAndSettle();

        expect(find.text('Luar Biasa Lengkap'), findsOneWidget);
        expect(find.text('5,00'), findsOneWidget);

        // Hapus ulasan sendiri
        final deleteBtn = find.byKey(const Key('review_delete_own_button'));
        await tester.ensureVisible(deleteBtn);
        await tester.tap(deleteBtn);
        await tester.pumpAndSettle();

        await tester.tap(
          find.byKey(const Key('confirm_delete_review_button')),
        );
        await tester.pumpAndSettle();

        expect(find.text('Luar Biasa Lengkap'), findsNothing);
        expect(find.byKey(const Key('reviews_empty_state')), findsOneWidget);
      },
    );

    testWidgets(
      '3. Menampilkan state error dengan tombol Muat Ulang saat API gagal',
      (tester) async {
        await tester.binding.setSurfaceSize(const Size(390, 884));
        final reviewRepo = TestReviewRepository(shouldFail: true);

        await tester.pumpWidget(
          ProviderScope(
            overrides: buildTestProviderOverrides(reviewRepo: reviewRepo),
            child: const MaterialApp(
              home: EbookDetailScreen(ebookId: 'eb-001'),
            ),
          ),
        );
        await tester.pumpAndSettle();

        final errorState = find.byKey(const Key('reviews_error_state'));
        await tester.ensureVisible(errorState);
        expect(errorState, findsOneWidget);

        reviewRepo.shouldFail = false;
        final retryBtn = find.byKey(const Key('reviews_retry_button'));
        await tester.ensureVisible(retryBtn);
        await tester.tap(retryBtn);
        await tester.pumpAndSettle();

        expect(find.byKey(const Key('reviews_empty_state')), findsOneWidget);
      },
    );
  });
}
