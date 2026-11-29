import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ebook_store/features/catalog/data/datasources/wishlist_local_datasource.dart';
import 'package:ebook_store/features/catalog/domain/entities/catalog_ebook.dart';
import 'package:ebook_store/features/catalog/presentation/pages/ebook_detail_screen.dart';
import 'package:ebook_store/features/catalog/presentation/providers/catalog_provider.dart';
import 'package:ebook_store/features/catalog/presentation/providers/wishlist_provider.dart';
import 'helpers/test_fakes.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  const sampleDetail = CatalogEbook(
    id: 'ebook-test-01',
    title: 'Clean Architecture Flutter',
    author: 'Uncle Bob',
    description: 'Buku panduan arsitektur bersih mobile.',
    price: 150000,
    coverUrl: 'https://example.com/cover.jpg',
    categoryName: 'Teknologi & Software',
    publishedYear: 2024,
    ratingAvg: 4.8,
    salesCount: 140,
    pageCount: 280,
  );

  group('Wishlist Feature Tests', () {
    test('WishlistNotifier toggles IDs in and out correctly', () {
      final localDs = WishlistLocalDataSourceImpl();
      final notifier = WishlistNotifier(
        localDataSource: localDs,
        initialWishlist: const <String>{},
        autoLoad: false,
      );

      expect(notifier.isWishlisted('ebook-test-01'), isFalse);

      final added = notifier.toggleWishlist('ebook-test-01');
      expect(added, isTrue);
      expect(notifier.isWishlisted('ebook-test-01'), isTrue);

      final removed = notifier.toggleWishlist('ebook-test-01');
      expect(removed, isFalse);
      expect(notifier.isWishlisted('ebook-test-01'), isFalse);
    });

    testWidgets(
      'EbookDetailScreen toggles bookmark button and shows SnackBar feedback',
      (WidgetTester tester) async {
        tester.view.physicalSize = const Size(400, 900);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(() => tester.view.resetPhysicalSize());

        final localDs = WishlistLocalDataSourceImpl();
        final notifier = WishlistNotifier(
          localDataSource: localDs,
          initialWishlist: const <String>{},
          autoLoad: false,
        );

        await tester.pumpWidget(
          ProviderScope(
            overrides: [
              ...buildTestProviderOverrides(),
              ebookDetailProvider(
                'ebook-test-01',
              ).overrideWith((ref) => sampleDetail),
              wishlistProvider.overrideWith((ref) => notifier),
            ],
            child: const MaterialApp(
              home: Scaffold(body: EbookDetailScreen(ebookId: 'ebook-test-01')),
            ),
          ),
        );

        await tester.pumpAndSettle();

        final wishlistBtn = find.byKey(
          const Key('ebook_detail_wishlist_button'),
        );
        expect(wishlistBtn, findsOneWidget);

        await tester.tap(wishlistBtn);
        await tester.pumpAndSettle();
        expect(find.text('E-book ditambahkan ke Wishlist!'), findsOneWidget);
        expect(notifier.isWishlisted('ebook-test-01'), isTrue);

        await tester.tap(wishlistBtn);
        await tester.pumpAndSettle();
        expect(find.text('E-book dihapus dari Wishlist.'), findsOneWidget);
        expect(notifier.isWishlisted('ebook-test-01'), isFalse);
      },
    );
  });
}
