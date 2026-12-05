import 'package:ebook_store/features/home/presentation/pages/home_screen.dart';
import 'package:ebook_store/features/recommendations/presentation/pages/best_recommendations_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'helpers/test_fakes.dart';

Future<void> _pumpHome(
  WidgetTester tester, {
  Size size = const Size(390, 884),
  List<Override>? overrides,
}) async {
  tester.view.physicalSize = size;
  tester.view.devicePixelRatio = 1.0;
  addTearDown(() {
    tester.view.resetPhysicalSize();
    tester.view.resetDevicePixelRatio();
  });

  await tester.pumpWidget(
    ProviderScope(
      overrides: overrides ?? buildTestProviderOverrides(),
      child: const MaterialApp(home: HomeScreen()),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  group('Beranda Mobile (Neubrutalism) - Backend-Driven & Responsive Tests', () {
    testWidgets(
      'Renders Rekomendasi E-Book Terbaik without SPK SAW, Tingkat Kecocokan, or Skor at 390x884',
      (WidgetTester tester) async {
        await _pumpHome(tester);

        expect(find.text('BUKUKITA'), findsOneWidget);
        expect(find.text('Halo, Pengunjung'), findsOneWidget);
        expect(find.text('Bingung Pilih Buku?'), findsOneWidget);
        expect(find.text('LIHAT REKOMENDASI E-BOOK TERBAIK'), findsOneWidget);

        expect(find.text('KATEGORI PILIHAN'), findsOneWidget);
        expect(find.text('Semua'), findsOneWidget);
        expect(find.text('Teknologi & AI'), findsOneWidget);

        expect(find.text('Rekomendasi E-Book Terbaik'), findsOneWidget);
        expect(find.text('Desain Sistem Modern'), findsWidgets);

        // Pastikan tidak ada label SPK SAW, Tingkat Kecocokan, maupun Skor
        expect(find.textContaining('SPK SAW'), findsNothing);
        expect(find.textContaining('Tingkat Kecocokan'), findsNothing);
        expect(find.textContaining('Skor'), findsNothing);
        expect(find.textContaining('COCOK'), findsNothing);

        await tester.drag(
          find.byKey(const Key('home_scroll_view')),
          const Offset(0, -600),
        );
        await tester.pumpAndSettle();

        expect(find.text('Rilisan Terbaru'), findsOneWidget);
        expect(find.text('FLASH SALE & BUNDEL HEMAT'), findsNothing);
        expect(find.text('DATA SIMULASI'), findsNothing);

        expect(find.text('Beranda'), findsOneWidget);
        expect(find.text('Katalog'), findsOneWidget);
        expect(find.text('Pustaka'), findsOneWidget);
        expect(find.text('Akun'), findsOneWidget);
        expect(find.byKey(const Key('header_login_button')), findsOneWidget);
        expect(find.byKey(const Key('cart_locked_badge')), findsOneWidget);
        expect(find.byKey(const Key('bottom_nav_lock_pustaka')), findsOneWidget);
        expect(find.byKey(const Key('bottom_nav_lock_akun')), findsOneWidget);
      },
    );

    testWidgets('Renders without overflow on compact 360x800 and 412x915', (
      WidgetTester tester,
    ) async {
      await _pumpHome(tester, size: const Size(360, 800));
      expect(find.text('BUKUKITA'), findsOneWidget);
      expect(tester.takeException(), isNull);

      await _pumpHome(tester, size: const Size(412, 915));
      expect(find.text('BUKUKITA'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets(
      'Interactive controls: CTA opens BestRecommendationsScreen without SAW/skor/kecocokan, search filters to empty state, and error state retries',
      (WidgetTester tester) async {
        await _pumpHome(tester);

        // 1. Tap HomeBanner CTA -> BestRecommendationsScreen
        final ctaBtn = find.byKey(const Key('best_recommendations_cta_button'));
        await tester.ensureVisible(ctaBtn);
        await tester.tap(ctaBtn);
        await tester.pumpAndSettle();

        expect(find.byType(BestRecommendationsScreen), findsOneWidget);
        expect(find.text('REKOMENDASI E-BOOK TERBAIK'), findsOneWidget);
        expect(find.text('Desain Sistem Modern'), findsOneWidget);
        expect(find.textContaining('SPK SAW'), findsNothing);
        expect(find.textContaining('Tingkat Kecocokan'), findsNothing);
        expect(find.textContaining('Skor'), findsNothing);

        await tester.tap(
          find.byKey(const Key('best_recommendations_back_button')),
        );
        await tester.pumpAndSettle();

        // 2. Search filtering into empty state and reset
        final searchInput = find.byKey(const Key('home_search_input'));
        await tester.enterText(searchInput, 'JudulTidakAda999');
        await tester.pumpAndSettle();
        expect(find.byKey(const Key('home_empty_state')), findsOneWidget);

        await tester.tap(find.byKey(const Key('home_empty_reset_button')));
        await tester.pumpAndSettle();
        expect(find.text('Rekomendasi E-Book Terbaik'), findsOneWidget);

        // 3. Error state when backend fails (no fallback dummy data)
        final failingCatalog = TestCatalogRepository(shouldFail: true);
        await _pumpHome(
          tester,
          overrides: buildTestProviderOverrides(catalogRepo: failingCatalog),
        );
        expect(find.byKey(const Key('home_error_state')), findsOneWidget);

        failingCatalog.shouldFail = false;
        await tester.tap(find.byKey(const Key('home_error_retry_button')));
        await tester.pumpAndSettle();
        expect(find.text('Rekomendasi E-Book Terbaik'), findsOneWidget);
      },
    );
  });
}
